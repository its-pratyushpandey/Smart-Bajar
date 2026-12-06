import { Router } from 'express';
import * as ret from '../controllers/returnController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES, RETURN_REASONS } from '../config/constants.js';

const router = Router();
router.use(protect);

router.post(
  '/',
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  validateBody({
    orderId: { required: true },
    quantity: { type: 'number', min: 1 },
    reason: { required: true, enum: RETURN_REASONS },
  }),
  ret.createReturn
);

router.get('/my', ret.listMyReturns);
router.get('/', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ret.listAllReturns);
router.get('/ai/analyze', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ret.aiAnalyzeReturns);
router.get('/:id', ret.getReturn);
router.put('/:id/status', authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), ret.updateReturnStatus);

export default router;
