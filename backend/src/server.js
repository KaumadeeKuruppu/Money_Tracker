import app from './app.js';
import { env, validateEnv } from './config/env.js';
import { testDatabaseConnection } from './config/db.js';

validateEnv();

const server = app.listen(env.port, async () => {
  console.log(`[SERVER] Money Tracker API running at http://localhost:${env.port}`);
  try {
    await testDatabaseConnection();
    console.log(`[DB] Connected to MySQL database "${env.db.name}" successfully.`);
  } catch (err) {
    console.warn(`[DB] Could not connect to MySQL yet: ${err.message}`);
    console.warn('[DB] Make sure MySQL is running, schema.sql is imported, and backend/.env is configured.');
  }
});

function shutdown() {
  console.log('[SERVER] Shutting down gracefully...');
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
