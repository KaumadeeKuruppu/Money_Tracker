import { Router } from 'express';
import {
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  updateThemePreference,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/logout', logout);
router.post('/forgot-password', authRateLimiter, forgotPassword);
router.get('/me', requireAuth, getMe);
router.patch('/theme', requireAuth, updateThemePreference);

export default router;
