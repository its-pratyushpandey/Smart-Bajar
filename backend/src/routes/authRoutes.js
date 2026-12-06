import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.post(
  '/register',
  authLimiter,
  validateBody({
    name: { required: true, type: 'string', minLength: 2, maxLength: 80 },
    email: { required: true, type: 'string', email: true },
    password: { required: true, type: 'string', minLength: 6 },
    role: { type: 'string', enum: [ROLES.CUSTOMER, ROLES.SHOP_OWNER] },
  }),
  auth.register
);

router.post(
  '/login',
  authLimiter,
  validateBody({ email: { required: true, email: true }, password: { required: true } }),
  auth.login
);

router.post('/refresh', auth.refresh);
router.get('/me', protect, auth.me);
router.put('/profile', protect, auth.updateProfile);
router.put('/password', protect, auth.changePassword);

router.get('/wishlist', protect, auth.getWishlist);
router.post('/wishlist/:productId', protect, auth.toggleWishlist);

router.post('/addresses', protect, auth.addAddress);
router.put('/addresses/:addressId', protect, auth.updateAddress);
router.delete('/addresses/:addressId', protect, auth.deleteAddress);

export default router;
