const { setTimeout: delay } = require('node:timers/promises');
const db = require('../db');

async function verifyAdminSchema() {
  if (!db.pool) throw new Error('Configure DATABASE_URL or DB_HOST first.');
  const deadline = Date.now() + 60000;
  while (!db.isDbConnected() && Date.now() < deadline) await delay(250);
  if (!db.isDbConnected()) throw new Error('Automatic database initialization did not complete.');
  await db.pool.query('SELECT status, lock_reason, last_login_at, last_ip, last_device FROM users LIMIT 0');
  await db.pool.query('SELECT id FROM user_activity_logs LIMIT 0');
  await db.pool.query('SELECT id FROM system_notifications LIMIT 0');
  console.log('[Admin DB] Schema is ready.');
}

verifyAdminSchema()
  .catch(error => {
    console.error('[Admin DB]', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.pool?.end());
