import { Router } from 'express';
import * as payment from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

router.get('/', payment.listPayments);
router.get('/summary', payment.paymentSummary);
router.get('/order/:orderId', payment.getPaymentByOrder);
router.post('/:id/paid', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), payment.markAsPaid);
router.post('/:id/refund', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), payment.refundPayment);

export default router;
