import { Router } from 'express';
import * as order from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

router.post('/preview', validateBody({ items: { required: true, type: 'array' } }), order.previewOrder);
router.post('/', authorize(ROLES.CUSTOMER, ROLES.ADMIN), validateBody({ items: { required: true, type: 'array' } }), order.placeOrder);

router.get('/my', authorize(ROLES.CUSTOMER, ROLES.ADMIN), order.listMyOrders);
router.get('/shop', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), order.listShopOrders);
router.get('/all', authorize(ROLES.ADMIN), order.listAllOrders);

router.get('/:id', order.getOrder);
router.get('/:id/timeline', order.orderTimeline);
router.post('/:id/cancel', order.cancelOrder);
router.put('/:id/status', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), order.updateOrderStatus);

export default router;
