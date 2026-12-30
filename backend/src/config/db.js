import mysql from 'mysql2/promise';
import { env } from './env.js';

// Connection pool with parameterized query safety and exact DECIMAL strings
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
  decimalNumbers: false, // Keep DECIMAL(14,2) exact; convert safely for JSON responses
});

export async function testDatabaseConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}
