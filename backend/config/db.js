const mysql = require('mysql2/promise');
require('dotenv').config();

const dbHost = process.env.DB_HOST || 'localhost';
const isLocalHost = dbHost === 'localhost' || dbHost === '127.0.0.1';

// Create a MySQL connection pool for efficient and reliable query handling
const pool = mysql.createPool({
  host: dbHost,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'fridgechef',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // Return DATE fields as 'YYYY-MM-DD' strings without timezone shift
  // Required by MySQL 8.0 caching_sha2_password on local non-TLS connections
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL
    ? process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'
    : isLocalHost
});

async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log(`[DB] Connected to MySQL database "${process.env.DB_NAME || 'fridgechef'}"`);
    conn.release();
    return true;
  } catch (err) {
    const msg = err.message || err.code || 'Unable to reach MySQL server';
    console.error(`[DB] MySQL connection error (${msg}). Verify MySQL 8.0 is running and check DB_USER / DB_PASSWORD in backend/.env`);
    return false;
  }
}

module.exports = { pool, testConnection };
