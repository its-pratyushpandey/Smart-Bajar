import { Router } from 'express';
import * as report from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect, authorize(ROLES.ADMIN, ROLES.SHOP_OWNER));

router.get('/dashboard', report.dashboard);
router.get('/sales', report.sales);
router.get('/top-products', report.topProducts);
router.get('/categories', report.categories);
router.get('/order-status', report.orderStatus);
router.get('/payments', report.paymentMethods);
router.get('/inventory', report.inventory);
router.get('/low-stock', report.lowStock);
router.get('/shop-performance', authorize(ROLES.ADMIN), report.shopPerformance);
router.get('/customers', authorize(ROLES.ADMIN), report.customerActivity);

export default router;
