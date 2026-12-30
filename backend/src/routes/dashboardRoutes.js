import { Router } from 'express';
import {
  createQuickTransaction,
  getDashboardSummary,
} from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// All dashboard endpoints require an authenticated user and isolate data strictly by user_id
router.use(requireAuth);

router.get('/summary', getDashboardSummary);
router.post('/transactions', createQuickTransaction);

export default router;
