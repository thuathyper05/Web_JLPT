const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

async function autoInitDatabase(pool) {
  if (!pool) return;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(74054650)');
    // 1. Create Core Schema if not exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        auth_provider VARCHAR(50) DEFAULT 'local',
        role VARCHAR(50) DEFAULT 'user',
        avatar_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS lessons (
        id SERIAL PRIMARY KEY,
        level VARCHAR(10) DEFAULT 'N5',
        lesson_number INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS vocabularies (
        id SERIAL PRIMARY KEY,
        lesson_id INT REFERENCES lessons(id) ON DELETE CASCADE,
        level VARCHAR(10) DEFAULT 'N5',
        lesson_number INT NOT NULL,
        order_num INT NOT NULL,
        kanji VARCHAR(150),
        kana VARCHAR(200) NOT NULL,
        clean_kana VARCHAR(200),
        romaji VARCHAR(200) NOT NULL,
        vietnamese TEXT NOT NULL,
        clean_vietnamese TEXT,
        example_jp TEXT,
        example_vi TEXT,
        usage_note TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS kanji (
        id SERIAL PRIMARY KEY,
        level VARCHAR(10) DEFAULT 'N5',
        lesson_number INT DEFAULT 1,
        kanji VARCHAR(20) NOT NULL,
        onyomi VARCHAR(200),
        kunyomi VARCHAR(200),
        han_viet VARCHAR(100),
        meaning VARCHAR(255),
        stroke_count INT,
        examples JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS grammar_points (
        id SERIAL PRIMARY KEY,
        level VARCHAR(10) DEFAULT 'N5',
        lesson_number INT DEFAULT 1,
        order_num INT DEFAULT 1,
        title VARCHAR(255) NOT NULL,
        structure TEXT,
        meaning TEXT,
        usage_notes TEXT,
        examples JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS particles (
        id SERIAL PRIMARY KEY,
        level VARCHAR(10) DEFAULT 'N5',
        particle VARCHAR(50) NOT NULL,
        role TEXT,
        meaning TEXT,
        example TEXT,
        translation TEXT,
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS particle_exercises (
        id SERIAL PRIMARY KEY,
        level VARCHAR(10) DEFAULT 'N5',
        sentence_jp TEXT NOT NULL,
        sentence_vi TEXT NOT NULL,
        options JSONB DEFAULT '[]'::jsonb,
        correct_answer VARCHAR(50) NOT NULL,
        explanation TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_progress (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        vocabulary_id INT NOT NULL,
        status VARCHAR(50) DEFAULT 'learning',
        correct_count INT DEFAULT 0,
        wrong_count INT DEFAULT 0,
        last_studied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, vocabulary_id)
      );

      CREATE TABLE IF NOT EXISTS favorites (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        vocabulary_id INT REFERENCES vocabularies(id) ON DELETE CASCADE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, vocabulary_id)
      );

      CREATE TABLE IF NOT EXISTS notes (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        vocabulary_id INT REFERENCES vocabularies(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, vocabulary_id)
      );

      CREATE TABLE IF NOT EXISTS study_sessions (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        session_type VARCHAR(50) NOT NULL,
        lesson_number INT,
        total_questions INT NOT NULL,
        correct_answers INT NOT NULL,
        score_percentage NUMERIC(5,2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_gamification (
        user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        total_xp INT DEFAULT 0,
        current_streak INT DEFAULT 0,
        longest_streak INT DEFAULT 0,
        today_words_count INT DEFAULT 0,
        last_active_date DATE DEFAULT CURRENT_DATE,
        level_tier VARCHAR(50) DEFAULT 'Tân Thủ N5',
        daily_study_counts JSONB DEFAULT '{}'::jsonb,
        target_per_day INT DEFAULT 10,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_badges (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        badge_key VARCHAR(50) NOT NULL,
        unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, badge_key)
      );

      CREATE TABLE IF NOT EXISTS srs_progress (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        vocabulary_id INT REFERENCES vocabularies(id) ON DELETE CASCADE,
        interval_days INT DEFAULT 1,
        ease_factor NUMERIC(3,2) DEFAULT 2.50,
        repetition_count INT DEFAULT 0,
        next_review_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, vocabulary_id)
      );

      CREATE TABLE IF NOT EXISTS forum_comments (
        id SERIAL PRIMARY KEY,
        article_id VARCHAR(100) NOT NULL,
        author_name VARCHAR(100) NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS forum_reviews (
        id SERIAL PRIMARY KEY,
        center_name VARCHAR(150) NOT NULL,
        author_name VARCHAR(100) NOT NULL,
        rating INT DEFAULT 5,
        review_text TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS support_feedbacks (
        id SERIAL PRIMARY KEY,
        user_name VARCHAR(100) NOT NULL,
        user_email VARCHAR(150) NOT NULL,
        category VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Safe schema migrations for existing un-upgraded databases (e.g. Supabase jlpt-n5)
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(50) DEFAULT 'local';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'user';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS lock_reason TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_ip VARCHAR(100);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_device VARCHAR(255);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_digest TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMPTZ;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_attempts INTEGER NOT NULL DEFAULT 0;

      CREATE TABLE IF NOT EXISTS user_activity_logs (
        id SERIAL PRIMARY KEY, user_id INT, user_email VARCHAR(255), user_name VARCHAR(255),
        action VARCHAR(100) NOT NULL, device_type VARCHAR(100), os_name VARCHAR(100),
        browser_name VARCHAR(100), ip_address VARCHAR(100), user_agent TEXT, details JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON user_activity_logs(created_at DESC);
      CREATE TABLE IF NOT EXISTS system_notifications (
        id SERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, content TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info', target_level VARCHAR(20) DEFAULT 'all',
        author VARCHAR(100) DEFAULT 'Admin', is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE lessons ADD COLUMN IF NOT EXISTS level VARCHAR(10) DEFAULT 'N5';
      ALTER TABLE lessons DROP CONSTRAINT IF EXISTS lessons_lesson_number_key;
      ALTER TABLE lessons DROP CONSTRAINT IF EXISTS uq_lessons_lesson_number;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_lessons_level_lesson ON lessons (level, lesson_number);

      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS level VARCHAR(10) DEFAULT 'N5';
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS lesson_number INT DEFAULT 1;
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS order_num INT DEFAULT 1;
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS clean_kana VARCHAR(200);
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS clean_vietnamese TEXT;
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS example_jp TEXT;
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS example_vi TEXT;
      ALTER TABLE vocabularies ADD COLUMN IF NOT EXISTS usage_note TEXT;

      ALTER TABLE kanji ADD COLUMN IF NOT EXISTS level VARCHAR(10) DEFAULT 'N5';
      ALTER TABLE kanji ADD COLUMN IF NOT EXISTS lesson_number INT DEFAULT 1;
      ALTER TABLE kanji ADD COLUMN IF NOT EXISTS stroke_count INT DEFAULT 5;
      ALTER TABLE kanji ADD COLUMN IF NOT EXISTS examples JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE kanji DROP CONSTRAINT IF EXISTS kanji_kanji_key;
      ALTER TABLE kanji DROP CONSTRAINT IF EXISTS uq_kanji_character;
      DROP INDEX IF EXISTS uq_kanji_char;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_kanji_level_char ON kanji (level, kanji);

      -- Drop old legacy single-level indexes that conflict with multi-level (N5-N1)
      DROP INDEX IF EXISTS uq_vocab_lesson_order;
      DROP INDEX IF EXISTS idx_vocab_order;
      DROP INDEX IF EXISTS idx_vocab_lesson;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_vocab_level_lesson_order ON vocabularies (level, lesson_number, order_num);

      CREATE INDEX IF NOT EXISTS idx_vocab_level_lesson ON vocabularies (level, lesson_number);
      CREATE INDEX IF NOT EXISTS idx_lessons_level ON lessons (level);
      ALTER TABLE user_progress DROP CONSTRAINT IF EXISTS user_progress_vocabulary_id_fkey;
      ALTER TABLE user_gamification ADD COLUMN IF NOT EXISTS daily_study_counts JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE user_gamification ADD COLUMN IF NOT EXISTS target_per_day INT DEFAULT 10;
    `);

    const { rows: [emptyTables] } = await client.query(`
      SELECT NOT EXISTS (SELECT 1 FROM particles) AS particles,
             NOT EXISTS (SELECT 1 FROM particle_exercises) AS particle_exercises
    `);

    // The bundled catalog drives reads. Mirror vocabulary IDs for progress foreign keys.
    const lessonsData = fs.readFileSync(path.join(DATA_DIR, 'all_lessons.json'), 'utf8');
    const vocabData = fs.readFileSync(path.join(DATA_DIR, 'all_vocabularies.json'), 'utf8');
    await client.query(`
      INSERT INTO lessons (level, lesson_number, title, description)
      SELECT level, lesson_number, title, description
      FROM jsonb_to_recordset($1::jsonb)
        AS item(level text, lesson_number int, title text, description text)
      ON CONFLICT (level, lesson_number) DO UPDATE
      SET title = EXCLUDED.title, description = EXCLUDED.description
      WHERE (lessons.title, lessons.description) IS DISTINCT FROM (EXCLUDED.title, EXCLUDED.description)
    `, [lessonsData]);

    // Archive legacy positions while keeping their IDs and progress references valid.
    await client.query('UPDATE vocabularies SET order_num = -id WHERE id < 1000000000 AND order_num > 0');
    // Free changed or retired catalog positions before applying the new order.
    await client.query(`
      WITH catalog AS (
        SELECT id, level, lesson_number, order_num
        FROM jsonb_to_recordset($1::jsonb) AS item(id int, level text, lesson_number int, order_num int)
      )
      UPDATE vocabularies AS old SET order_num = -old.id
      WHERE old.id >= 1000000000 AND old.order_num > 0 AND NOT EXISTS (
        SELECT 1 FROM catalog
        WHERE catalog.id = old.id AND (catalog.level, catalog.lesson_number, catalog.order_num)
          = (old.level, old.lesson_number, old.order_num)
      )
    `, [vocabData]);
    await client.query(`
      INSERT INTO vocabularies (
        id, lesson_id, level, lesson_number, order_num, kanji, kana, clean_kana,
        romaji, vietnamese, clean_vietnamese, example_jp, example_vi, usage_note
      )
      SELECT v.id, l.id, v.level, v.lesson_number, v.order_num, v.kanji, v.kana, v.clean_kana,
             v.romaji, v.vietnamese, v.clean_vietnamese, v.example_jp, v.example_vi, v.usage_note
      FROM jsonb_to_recordset($1::jsonb) AS v(
        id int, level text, lesson_number int, order_num int, kanji text, kana text,
        clean_kana text, romaji text, vietnamese text, clean_vietnamese text,
        example_jp text, example_vi text, usage_note text
      )
      LEFT JOIN lessons l ON l.level = v.level AND l.lesson_number = v.lesson_number AND v.lesson_number > 0
      ON CONFLICT (id) DO UPDATE SET
        lesson_id = EXCLUDED.lesson_id, level = EXCLUDED.level, lesson_number = EXCLUDED.lesson_number,
        order_num = EXCLUDED.order_num, kanji = EXCLUDED.kanji, kana = EXCLUDED.kana,
        clean_kana = EXCLUDED.clean_kana, romaji = EXCLUDED.romaji, vietnamese = EXCLUDED.vietnamese,
        clean_vietnamese = EXCLUDED.clean_vietnamese, example_jp = EXCLUDED.example_jp,
        example_vi = EXCLUDED.example_vi, usage_note = EXCLUDED.usage_note
    `, [vocabData]);

    // Seed Particles
    const particlesFile = path.join(DATA_DIR, 'all_particles.json');
    if (emptyTables.particles && fs.existsSync(particlesFile)) {
      const particlesData = JSON.parse(fs.readFileSync(particlesFile, 'utf8'));
      for (const p of particlesData) {
        await client.query(`
          INSERT INTO particles (level, particle, role, meaning, example, translation, notes)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [p.level, p.particle, p.role, p.meaning, p.example, p.translation, p.notes]);
      }
      console.log(`[Auto Seed] Seeded ${particlesData.length} particles.`);
    }

    // Seed Particle Exercises
    const exercisesFile = path.join(DATA_DIR, 'all_particle_exercises.json');
    if (emptyTables.particle_exercises && fs.existsSync(exercisesFile)) {
      const exercisesData = JSON.parse(fs.readFileSync(exercisesFile, 'utf8'));
      for (const e of exercisesData) {
        await client.query(`
          INSERT INTO particle_exercises (level, sentence_jp, sentence_vi, options, correct_answer, explanation)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [
          e.level || 'N5',
          e.sentence_jp || e.question || '',
          e.sentence_vi || e.explanation || '',
          JSON.stringify(e.options || []),
          e.correct_answer || e.answer || '',
          e.explanation || ''
        ]);
      }
      console.log(`[Auto Seed] Seeded ${exercisesData.length} particle exercises.`);
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[Database Auto-Init] Error:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  autoInitDatabase
};
