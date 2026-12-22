/**
 * Database Initialization Helper Script
 * Run: npm run init-db (inside backend/)
 *
 * Reads ../database/schema.sql and ../database/seed.sql and executes them
 * against your configured MySQL server in .env.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  const host = process.env.DB_HOST || 'localhost';
  const isLocal = host === 'localhost' || host === '127.0.0.1';

  const conn = await mysql.createConnection({
    host,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    // Required by MySQL 8.0 caching_sha2_password on local non-TLS connections
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL
      ? process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'
      : isLocal
  });

  try {
    console.log('[INIT-DB] Connected to MySQL server.');
    console.log('[INIT-DB] Running schema.sql...');
    await conn.query(schemaSql);
    console.log('[INIT-DB] Running seed.sql...');
    await conn.query(seedSql);
    console.log('[INIT-DB] Database "fridgechef" initialized and seeded successfully!');
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error('[INIT-DB] Error:', err.message);
  process.exit(1);
});
