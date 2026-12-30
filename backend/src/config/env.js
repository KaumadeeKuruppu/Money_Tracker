import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  appTimezone: process.env.APP_TIMEZONE || 'Asia/Colombo',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'money_tracker',
  },
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresShort: process.env.JWT_EXPIRES_SHORT || '1d',
  jwtExpiresRemember: process.env.JWT_EXPIRES_REMEMBER || '30d',
  cookieName: process.env.COOKIE_NAME || 'mt_session',
};

export function validateEnv() {
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    console.warn(
      '[WARN] JWT_SECRET is missing or too short. Copy backend/.env.example to backend/.env and set a strong random secret before production use.'
    );
  }
}
