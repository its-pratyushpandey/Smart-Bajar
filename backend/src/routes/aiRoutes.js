import { Router } from 'express';
import * as ai from '../controllers/aiController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.get('/status', ai.status);
router.get('/features', ai.featureIndex);

// Customer-facing AI
router.post('/assistant', protect, aiLimiter, ai.assistant);
router.get('/recommendations', protect, ai.recommendations);
router.get('/navigator', optionalAuth, ai.navigator);
router.post('/navigator', optionalAuth, ai.navigator);
router.post('/visual-search', protect, aiLimiter, uploadImage.single('image'), ai.visual);
router.get('/price-comparison', optionalAuth, ai.priceComparison);
router.get('/discounts', protect, ai.discounts);
router.get('/personalized', protect, ai.personalized);
router.post('/support', protect, aiLimiter, ai.support);

// Analytics AI (shop owners + admins)
router.get('/demand', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ai.demand);
router.get('/inventory', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ai.inventoryIntelligence);
router.get('/sales-forecast', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ai.salesForecast);
router.get('/behavior', protect, authorize(ROLES.ADMIN, ROLES.SHOP_OWNER), ai.behavior);
router.get('/returns', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ai.returns);

// Shared
router.post('/sentiment', protect, ai.sentiment);
router.get('/review-summary/:productId', optionalAuth, ai.reviewSummary);

export default router;
