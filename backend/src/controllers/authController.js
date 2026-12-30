import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  forgotPasswordSchema,
  loginSchema,
  parseOrThrow,
  registerSchema,
  themeSchema,
} from '../utils/validators.js';

const SALT_ROUNDS = 12;

function setSessionCookie(res, user, rememberMe = false) {
  const expiresIn = rememberMe ? env.jwtExpiresRemember : env.jwtExpiresShort;
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

  const token = jwt.sign({ sub: user.id, uuid: user.uuid }, env.jwtSecret, { expiresIn });

  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge,
    path: '/',
  });
}

function formatPublicUser(user) {
  return {
    id: user.id,
    uuid: user.uuid,
    fullName: user.full_name,
    email: user.email,
    currencyCode: user.currency_code || 'LKR',
    timezone: user.timezone || 'Asia/Colombo',
    themePreference: user.theme_preference || 'system',
    lastLoginAt: user.last_login_at,
    createdAt: user.created_at,
  };
}

export async function register(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const data = parseOrThrow(registerSchema, req.body);

    const [existing] = await connection.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [data.email]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const userUuid = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    await connection.beginTransaction();

    const [result] = await connection.execute(
      `INSERT INTO users (uuid, full_name, email, password_hash, currency_code, timezone, theme_preference)
       VALUES (?, ?, ?, ?, 'LKR', 'Asia/Colombo', 'system')`,
      [userUuid, data.fullName, data.email, passwordHash]
    );

    const userId = result.insertId;

    // Provision starter accounts (Bank + Cash Wallet) with zero balance for immediate onboarding
    await connection.execute(
      `INSERT INTO accounts (uuid, user_id, name, provider_name, account_type, label, opening_balance, current_balance, is_spendable, status)
       VALUES
         (?, ?, 'Main Bank Account', 'Primary Bank', 'bank', 'Primary', 0.00, 0.00, 1, 'active'),
         (?, ?, 'Cash Wallet', 'Cash', 'cash', 'Daily Cash', 0.00, 0.00, 1, 'active'),
         (?, ?, 'Savings Account', 'Primary Bank', 'savings', 'Locked Savings', 0.00, 0.00, 0, 'active')`,
      [crypto.randomUUID(), userId, crypto.randomUUID(), userId, crypto.randomUUID(), userId]
    );

    await connection.commit();

    const user = {
      id: userId,
      uuid: userUuid,
      full_name: data.fullName,
      email: data.email,
      currency_code: 'LKR',
      timezone: 'Asia/Colombo',
      theme_preference: 'system',
    };

    setSessionCookie(res, user, false);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { user: formatPublicUser(user) },
    });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}

export async function login(req, res, next) {
  try {
    const data = parseOrThrow(loginSchema, req.body);

    const [rows] = await pool.execute(
      `SELECT id, uuid, full_name, email, password_hash, currency_code, timezone, theme_preference, is_active, last_login_at, created_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [data.email]
    );

    // Use a consistent generic message so attackers cannot enumerate registered emails
    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const user = rows[0];
    const passwordMatches = await bcrypt.compare(data.password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    await pool.execute('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
    setSessionCookie(res, user, data.rememberMe);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: { user: formatPublicUser(user) },
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(req, res) {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: formatPublicUser(req.user) },
  });
}

export async function forgotPassword(req, res, next) {
  try {
    const data = parseOrThrow(forgotPasswordSchema, req.body);

    const [rows] = await pool.execute('SELECT id FROM users WHERE email = ? AND is_active = 1 LIMIT 1', [
      data.email,
    ]);

    if (rows.length > 0) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      await pool.execute(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))`,
        [rows[0].id, tokenHash]
      );
      // Note: Email transport (SMTP / Resend) will be connected in a future phase.
    }

    // Always return the same success message to avoid leaking whether an email exists
    return res.status(200).json({
      success: true,
      message:
        'If an account exists for that email address, a password reset link will be sent once email delivery is configured.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateThemePreference(req, res, next) {
  try {
    const data = parseOrThrow(themeSchema, req.body);
    await pool.execute('UPDATE users SET theme_preference = ? WHERE id = ?', [data.theme, req.user.id]);
    return res.status(200).json({
      success: true,
      data: { themePreference: data.theme },
    });
  } catch (err) {
    return next(err);
  }
}
