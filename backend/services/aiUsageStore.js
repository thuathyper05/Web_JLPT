const { createHmac } = require('node:crypto');
const db = require('../db');
const secret = require('./authConfig');
const memory = new Map();
let schema;

function databaseReady() {
  return db.pool && db.isDbConnected();
}

function ensureSchema() {
  schema ||= db.pool.query(`
    CREATE TABLE IF NOT EXISTS ai_weekly_usage (
      caller text NOT NULL,
      week text NOT NULL,
      chat integer NOT NULL DEFAULT 0,
      analysis integer NOT NULL DEFAULT 0,
      PRIMARY KEY (caller, week)
    )
  `).catch(error => {
    schema = undefined;
    throw error;
  });
  return schema;
}

function callerKey(userKey) {
  return createHmac('sha256', secret).update(userKey).digest('hex');
}

function usageKeys(identity) {
  return [...new Set([identity].flat().map(callerKey))].sort();
}

function combinedUsage(rows, week) {
  return rows.reduce((usage, row) => ({
    week,
    chat: Math.max(usage.chat, row.chat),
    analysis: Math.max(usage.analysis, row.analysis)
  }), { week, chat: 0, analysis: 0 });
}

function checkMemoryAllowed(identity) {
  if (process.env.NODE_ENV === 'production' &&
      (Array.isArray(identity) || process.env.ALLOW_EPHEMERAL_AI_QUOTA !== 'true')) {
    const error = new Error('AI quota storage unavailable');
    error.code = 'AI_STORAGE_UNAVAILABLE';
    throw error;
  }
}

function readMemory(keys, week) {
  return combinedUsage(keys.map(key => memory.get(key)).filter(row => row?.week === week), week);
}

async function readUsage(identity, week) {
  const keys = usageKeys(identity);
  if (!databaseReady()) {
    if (Array.isArray(identity)) checkMemoryAllowed(identity);
    return readMemory(keys, week);
  }
  await ensureSchema();
  const result = await db.pool.query(
    'SELECT week, chat, analysis FROM ai_weekly_usage WHERE caller = ANY($1::text[]) AND week = $2',
    [keys, week]
  );
  return combinedUsage(result.rows, week);
}

async function reserveUsage(identity, week, kind, limit) {
  if (limit === 0) return { allowed: false, usage: await readUsage(identity, week) };
  const keys = usageKeys(identity);
  if (!databaseReady()) {
    checkMemoryAllowed(identity);
    const usage = readMemory(keys, week);
    if (usage[kind] >= limit) return { allowed: false, usage };
    if (memory.size + keys.length > 10000) {
      for (const [key, row] of memory) {
        if (row.week !== week) memory.delete(key);
      }
      if (memory.size + keys.filter(key => !memory.has(key)).length > 10000) return { allowed: false, usage };
    }
    for (const key of keys) {
      const existing = memory.get(key);
      const row = existing?.week === week ? existing : { week, chat: 0, analysis: 0 };
      row[kind]++;
      memory.set(key, row);
    }
    return { allowed: true, usage: readMemory(keys, week) };
  }
  await ensureSchema();
  const column = kind === 'chat' ? 'chat' : 'analysis';
  if (keys.length > 1) return reserveSharedUsage(keys, week, column, limit);
  const result = await db.pool.query(`
    INSERT INTO ai_weekly_usage (caller, week, ${column}) VALUES ($1, $2, 1)
    ON CONFLICT (caller, week) DO UPDATE SET ${column} = ai_weekly_usage.${column} + 1
    WHERE ai_weekly_usage.${column} < $3
    RETURNING week, chat, analysis
  `, [keys[0], week, limit]);
  return result.rows[0]
    ? { allowed: true, usage: result.rows[0] }
    : { allowed: false, usage: await readUsage(identity, week) };
}

async function reserveSharedUsage(keys, week, column, limit) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    // Insert and lock in the same order for overlapping requests from different devices.
    await client.query(`
      INSERT INTO ai_weekly_usage (caller, week)
      SELECT caller, $2 FROM unnest($1::text[]) AS callers(caller) ORDER BY caller
      ON CONFLICT (caller, week) DO NOTHING
    `, [keys, week]);
    const locked = await client.query(`
      SELECT week, chat, analysis FROM ai_weekly_usage
      WHERE caller = ANY($1::text[]) AND week = $2 ORDER BY caller FOR UPDATE
    `, [keys, week]);
    const usage = combinedUsage(locked.rows, week);
    if (usage[column] >= limit) {
      await client.query('ROLLBACK');
      return { allowed: false, usage };
    }
    const updated = await client.query(`
      UPDATE ai_weekly_usage SET ${column} = ${column} + 1
      WHERE caller = ANY($1::text[]) AND week = $2 RETURNING week, chat, analysis
    `, [keys, week]);
    await client.query('COMMIT');
    return { allowed: true, usage: combinedUsage(updated.rows, week) };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { readUsage, reserveUsage };
