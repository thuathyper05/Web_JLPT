const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { autoInitDatabase } = require('./init_db');

// Versioned study content is shared across PostgreSQL and offline mode.
const allVocabularies = require('./data/all_vocabularies.json');
const allLessons = require('./data/all_lessons.json');
const allKanji = require('./data/all_kanji.json');
const allGrammar = require('./data/all_grammar.json');
const allParticles = require('./data/all_particles.json');
const allParticleExercises = require('./data/all_particle_exercises.json');

let pool = null;
let isDbConnected = false;

if (process.env.DATABASE_URL) {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000
    });

    pool.query('SELECT 1', async (err) => {
      if (!err) {
        console.log('[PostgreSQL] Connected to Cloud database successfully via DATABASE_URL.');
        try {
          await autoInitDatabase(pool);
          isDbConnected = true;
        } catch (initErr) {
          console.warn('[PostgreSQL Auto-Init] Warning:', initErr.message);
        }
      } else {
        console.warn('[PostgreSQL] Database not reachable. Operating in High-Speed In-Memory Mode.');
      }
    });
  } catch (e) {
    console.warn('[PostgreSQL] Cloud Pool initialization error, using in-memory engine:', e.message);
  }
} else if (process.env.DB_HOST) {
  try {
    pool = new Pool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || '5432'),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '123456',
      database: process.env.DB_NAME || 'jlpt_n5',
      connectionTimeoutMillis: 5000,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    });

    pool.query('SELECT 1', async (err) => {
      if (!err) {
        console.log('[PostgreSQL] Connected to database successfully.');
        try {
          await autoInitDatabase(pool);
          isDbConnected = true;
        } catch (initErr) {
          console.warn('[PostgreSQL Auto-Init] Warning:', initErr.message);
        }
      } else {
        console.warn('[PostgreSQL] Database not reachable. Operating in High-Speed In-Memory Mode.');
      }
    });
  } catch (e) {
    console.warn('[PostgreSQL] Pool initialization error, using in-memory engine:', e.message);
  }
} else {
  console.log(`[Data Engine] Running in In-Memory Mode with ${allVocabularies.length} vocabularies, ${allGrammar.length} grammar, ${allKanji.length} kanji.`);
}

module.exports = {
  pool,
  isDbConnected: () => isDbConnected,
  data: {
    lessons: allVocabularies,
    lessonList: allLessons,
    grammar: allGrammar,
    kanji: allKanji,
    particles: allParticles,
    particleExercises: allParticleExercises
  }
};
