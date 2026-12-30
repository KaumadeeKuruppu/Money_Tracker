import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';

export function requireAuth(req, res, next) {
  const token = req.cookies?.[env.cookieName];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.',
    });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.auth = {
      userId: payload.sub,
      uuid: payload.uuid,
    };
    return attachActiveUser(req, res, next);
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Your session has expired or is invalid. Please log in again.',
    });
  }
}

async function attachActiveUser(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, uuid, full_name, email, currency_code, timezone, theme_preference, is_active, last_login_at, created_at
       FROM users
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [req.auth.userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Account not found or inactive.',
      });
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    return next(err);
  }
}
