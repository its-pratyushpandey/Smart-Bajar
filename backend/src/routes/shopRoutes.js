import { Router } from 'express';
import * as shop from '../controllers/shopController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.get('/', optionalAuth, shop.listShops);
router.get('/categories', shop.shopCategories);
router.get('/mine', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), shop.getMyShop);
router.get('/:id', shop.getShop);
router.get('/:id/overview', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), shop.shopOverview);

router.post(
  '/',
  protect,
  authorize(ROLES.SHOP_OWNER, ROLES.ADMIN),
  validateBody({ name: { required: true, type: 'string' }, category: { required: true, type: 'string' } }),
  shop.createShop
);
router.put('/:id', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), shop.updateShop);
router.delete('/:id', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), shop.deleteShop);

export default router;
