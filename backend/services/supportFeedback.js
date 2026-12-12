const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const localDir = path.resolve(__dirname, '../runtime/feedback');
let schemaReady;

function prepareFeedbackTable(pool) {
  if (!schemaReady) {
    schemaReady = pool.query(`
      CREATE TABLE IF NOT EXISTS support_feedbacks (
        id SERIAL PRIMARY KEY,
        user_name VARCHAR(100), user_email VARCHAR(150),
        category VARCHAR(100) NOT NULL, message TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE support_feedbacks
        ADD COLUMN IF NOT EXISTS user_name VARCHAR(100),
        ADD COLUMN IF NOT EXISTS user_email VARCHAR(150),
        ADD COLUMN IF NOT EXISTS name VARCHAR(255),
        ADD COLUMN IF NOT EXISTS email VARCHAR(255),
        ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
        ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'pending',
        ADD COLUMN IF NOT EXISTS admin_reply TEXT;
    `).catch(error => {
      schemaReady = undefined;
      throw error;
    });
  }
  return schemaReady;
}

function localFeedbackEnabled() {
  return process.env.NODE_ENV !== 'production' && !process.env.RENDER;
}

async function saveLocalFeedback(record) {
  await fs.mkdir(localDir, { recursive: true });
  const id = randomUUID();
  await writeLocalFeedback({ ...record, id, status: 'pending', created_at: new Date().toISOString() });
}

async function writeLocalFeedback(record) {
  const target = path.join(localDir, record.id + '.json');
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(temporary, JSON.stringify(record), { flag: 'wx', mode: 0o600 });
    await fs.rename(temporary, target);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

async function listLocalFeedback() {
  const names = await fs.readdir(localDir).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const rows = await Promise.all(names.filter(name => /^[a-f0-9-]{36}\.json$/.test(name))
    .map(async name => JSON.parse(await fs.readFile(path.join(localDir, name), 'utf8'))));
  return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function updateLocalFeedback(id, status, admin_reply) {
  if (!/^[a-f0-9-]{36}$/.test(id)) return false;
  try {
    const record = JSON.parse(await fs.readFile(path.join(localDir, id + '.json'), 'utf8'));
    await writeLocalFeedback({ ...record, status, admin_reply });
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

module.exports = { prepareFeedbackTable, localFeedbackEnabled, saveLocalFeedback, listLocalFeedback, updateLocalFeedback };
