const db = require('../db');

async function setupAdminDb() {
  if (!db.pool) {
    console.error('No database pool available.');
    process.exit(1);
  }

  try {
    console.log('[PostgreSQL] Connecting to run Admin migrations...');

    // 1. Ensure columns in users table
    await db.pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_ip VARCHAR(100);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_device VARCHAR(255);
    `);

    // 2. Ensure columns in support_feedbacks table
    await db.pool.query(`
      ALTER TABLE support_feedbacks ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'pending';
      ALTER TABLE support_feedbacks ADD COLUMN IF NOT EXISTS admin_reply TEXT;
      ALTER TABLE support_feedbacks ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
    `);

    // 3. Create user_activity_logs table
    await db.pool.query(`
      CREATE TABLE IF NOT EXISTS user_activity_logs (
        id SERIAL PRIMARY KEY,
        user_id INT,
        user_email VARCHAR(255),
        user_name VARCHAR(255),
        action VARCHAR(100) NOT NULL,
        device_type VARCHAR(100),
        os_name VARCHAR(100),
        browser_name VARCHAR(100),
        ip_address VARCHAR(100),
        user_agent TEXT,
        details JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON user_activity_logs(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_activity_logs_user_email ON user_activity_logs(user_email);
    `);

    // 4. Create system_notifications table
    await db.pool.query(`
      CREATE TABLE IF NOT EXISTS system_notifications (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        target_level VARCHAR(20) DEFAULT 'all',
        author VARCHAR(100) DEFAULT 'Admin',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    console.log('[Admin DB] All setup migrations completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('[Admin DB] Setup error:', err);
    process.exit(1);
  }
}

setupAdminDb();
