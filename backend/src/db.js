const { Pool } = require('pg');
require('dotenv').config();

// Supports both DATABASE_URL (Render/Supabase/Heroku style)
// and individual DB_* env vars (local development)
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }, // required for Supabase/Render
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    })
  : new Pool({
      host:     process.env.DB_HOST     || 'localhost',
      port:     parseInt(process.env.DB_PORT) || 5434,
      database: process.env.DB_NAME     || 'esic_campus_db',
      user:     process.env.DB_USER     || 'esic_nav',
      password: process.env.DB_PASSWORD || 'esic_nav_secure_2024',
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err.message);
});

module.exports = pool;
