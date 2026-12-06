import { Router } from 'express';
import * as review from '../controllers/reviewController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.get('/product/:productId', optionalAuth, review.listProductReviews);
router.get('/product/:productId/ai-summary', review.reviewAiSummary);
router.post('/sentiment', optionalAuth, review.analyzeSentimentText);

router.get('/my', protect, review.listMyReviews);
router.get('/shop', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), review.listShopReviews);

router.post(
  '/',
  protect,
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  validateBody({
    productId: { required: true },
    rating: { required: true, type: 'number', min: 1, max: 5 },
    comment: { required: true, type: 'string', minLength: 3, maxLength: 2000 },
  }),
  review.createReview
);
router.put('/:id', protect, review.updateReview);
router.delete('/:id', protect, review.deleteReview);
router.post('/:id/respond', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), review.respondToReview);
router.post('/:id/helpful', optionalAuth, review.markHelpful);

export default router;
