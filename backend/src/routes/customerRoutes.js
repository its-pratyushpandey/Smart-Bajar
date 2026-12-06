import { Router } from 'express';
import * as customer from '../controllers/customerController.js';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

router.get('/dashboard', authorize(ROLES.CUSTOMER, ROLES.ADMIN), customer.myDashboard);
router.get('/analytics', authorize(ROLES.ADMIN, ROLES.SHOP_OWNER, ROLES.CUSTOMER), customer.customerAnalytics);
router.put('/preferences', customer.updatePreferences);
router.post('/search', customer.recordSearch);
router.get('/', authorize(ROLES.ADMIN), customer.listCustomers);
router.get('/:id', customer.getCustomer);

export default router;
