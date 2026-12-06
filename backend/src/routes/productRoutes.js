import { Router } from 'express';
import * as product from '../controllers/productController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.get('/', optionalAuth, product.listProducts);
router.get('/filters', product.getFilters);
router.get('/low-stock', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), product.bulkLowStock);
router.get('/compare', product.compareProducts);
router.post('/visual-search', protect, uploadImage.single('image'), product.visualSearchProxy);
router.get('/:id', optionalAuth, product.getProduct);
router.get('/:id/similar', product.getSimilar);

router.post(
  '/',
  protect,
  authorize(ROLES.SHOP_OWNER, ROLES.ADMIN),
  validateBody({
    name: { required: true, type: 'string' },
    shop: { required: true },
    category: { required: true, type: 'string' },
    price: { required: true, type: 'number', min: 0 },
    stock: { required: true, type: 'number', min: 0 },
  }),
  product.createProduct
);
router.put('/:id', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), product.updateProduct);
router.delete('/:id', protect, authorize(ROLES.SHOP_OWNER, ROLES.ADMIN), product.deleteProduct);

export default router;
