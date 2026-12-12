const db = require('../db');

async function withProgressTransaction(userId, update) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout = '3s'");
    await client.query("SET LOCAL statement_timeout = '8s'");
    await client.query('SELECT pg_advisory_xact_lock(3101, hashtext($1))', [String(userId)]);
    const result = await update(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function mergeVocabularyProgress(client, userId, progress) {
  const records = new Map();
  const now = Date.now();
  for (const [key, value] of Object.entries(progress || {})) {
    const id = Number(key);
    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647 ||
        typeof value?.status !== 'string' || value.status.length > 50 || !value.status.trim()) continue;
    const parsed = typeof value.updated_at === 'string' ? Date.parse(value.updated_at) : NaN;
    const updated = new Date(Number.isFinite(parsed) ? Math.min(parsed, now) : 0).toISOString();
    const previous = records.get(id);
    if (!previous || updated > previous.updated) records.set(id, { id, status: value.status, updated });
  }
  if (!records.size) return;
  await client.query(`
    INSERT INTO user_progress (user_id, vocabulary_id, status, last_studied_at)
    SELECT $1, entry.id, entry.status, entry.updated
    FROM jsonb_to_recordset($2::jsonb) AS entry(id integer, status text, updated timestamptz)
    ON CONFLICT (user_id, vocabulary_id) DO UPDATE
    SET status = EXCLUDED.status, last_studied_at = EXCLUDED.last_studied_at
    WHERE user_progress.last_studied_at IS NULL
       OR EXCLUDED.last_studied_at > user_progress.last_studied_at
  `, [userId, JSON.stringify([...records.values()])]);
}

module.exports = { withProgressTransaction, mergeVocabularyProgress };
