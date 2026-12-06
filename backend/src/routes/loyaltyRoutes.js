import { Router } from 'express';
import * as loyalty from '../controllers/loyaltyController.js';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

router.get('/balance', loyalty.balance);
router.get('/history', loyalty.history);
router.get('/value', loyalty.valuePreview);
router.get('/leaderboard', authorize(ROLES.ADMIN), loyalty.leaderboard);
router.post('/adjust', authorize(ROLES.ADMIN), loyalty.adjustPoints);

export default router;
