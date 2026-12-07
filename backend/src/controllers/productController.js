import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Review from '../models/Review.js';
import Customer from '../models/Customer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta, parseSort } from '../utils/paginate.js';
import { ROLES } from '../config/constants.js';
import { assertShopAccess } from './shopController.js';
import * as aiService from '../services/aiService.js';

const SORTABLE = ['createdAt', 'price', 'rating', 'soldCount', 'name', 'stock'];

const buildFilter = (query) => {
  const filter = {};
  if (query.q) filter.$text = { $search: query.q };
  if (query.category) filter.category = { $in: String(query.category).split(',') };
  if (query.brand) filter.brand = { $in: String(query.brand).split(',') };
  if (query.type) filter.type = { $in: String(query.type).split(',') };
  if (query.color) filter.color = { $in: String(query.color).split(',') };
  if (query.size) filter.size = { $in: String(query.size).split(',') };
  if (query.shop) filter.shop = query.shop;
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }
  if (query.minRating) filter.rating = { $gte: Number(query.minRating) };
  if (query.saleStatus) filter.saleStatus = query.saleStatus;
  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (query.featured === 'true') filter.isFeatured = true;
  if (query.status === 'all') {
    /* include inactive (owner/admin dashboards) */
  } else if (query.status === 'inactive') {
    filter.isActive = false;
  } else {
    filter.isActive = true;
  }
  return filter;
};

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 12 });
  const filter = buildFilter(req.query);

  // Shop owners scoped to their shops unless explicitly querying everything (admin)
  if (req.query.mine === 'true' && req.user) {
    const shops = await Shop.find({ owner: req.user._id }).select('_id');
    filter.shop = { $in: shops.map((s) => s._id) };
  }

  const sort = parseSort(req.query.sort, SORTABLE, '-createdAt');
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('shop', 'name floor unitNumber category')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  return sendPaginated(res, products, buildPaginationMeta({ page, limit, total }));
});

export const getFilters = asyncHandler(async (_req, res) => {
  const [categories, brands, colors, sizes, types, priceRange] = await Promise.all([
    Product.distinct('category', { isActive: true }),
    Product.distinct('brand', { isActive: true }),
    Product.distinct('color', { isActive: true }),
    Product.distinct('size', { isActive: true }),
    Product.distinct('type', { isActive: true }),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } },
    ]),
  ]);
  return sendSuccess(res, {
    categories: categories.filter(Boolean).sort(),
    brands: brands.filter(Boolean).sort(),
    colors: colors.filter(Boolean).sort(),
    sizes: sizes.filter(Boolean).sort(),
    types: types.filter(Boolean).sort(),
    priceRange: priceRange[0] ? { min: priceRange[0].min, max: priceRange[0].max } : { min: 0, max: 0 },
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $inc: { viewCount: 1 } },
    { new: true }
  ).populate('shop', 'name floor unitNumber logo rating owner contact');
  if (!product) throw ApiError.notFound('Product not found.');

  // Track recently viewed for personalised recommendations
  if (req.user) {
    await Customer.updateOne(
      { user: req.user._id },
      { $pull: { recentlyViewed: product._id } }
    ).catch(() => null);
    await Customer.updateOne(
      { user: req.user._id },
      { $push: { recentlyViewed: { $each: [product._id], $slice: -20 } } }
    ).catch(() => null);
  }

  const [reviews, related] = await Promise.all([
    Review.find({ product: product._id, status: 'published' })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('customer', 'name avatar'),
    Product.find({
      isActive: true,
      _id: { $ne: product._id },
      $or: [{ category: product.category }, { brand: product.brand || product.category }],
    })
      .limit(8)
      .populate('shop', 'name'),
  ]);

  return sendSuccess(res, { product, reviews, related });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { shop: shopId } = req.body;
  if (!shopId) throw ApiError.badRequest('A shop is required to create a product.');
  const shop = await assertShopAccess(shopId, req.user);
  const product = await Product.create({ ...req.body, owner: shop.owner });
  return sendCreated(res, product, 'Product created successfully.');
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found.');
  if (req.user.role !== ROLES.ADMIN && String(product.owner) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only edit products from your own shops.');
  }
  if (req.body.shop && String(req.body.shop) !== String(product.shop)) {
    const targetShop = await assertShopAccess(req.body.shop, req.user);
    product.owner = targetShop.owner;
  }
  const blocked = ['_id', 'owner', 'soldCount', 'viewCount', 'rating', 'numReviews'];
  Object.entries(req.body).forEach(([key, value]) => {
    if (!blocked.includes(key)) product[key] = value;
  });
  await product.save();
  return sendSuccess(res, product, 'Product updated successfully.');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found.');
  if (req.user.role !== ROLES.ADMIN && String(product.owner) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only delete products from your own shops.');
  }
  await product.deleteOne();
  return sendSuccess(res, null, 'Product deleted successfully.');
});

export const compareProducts = asyncHandler(async (req, res) => {
  const ids = String(req.query.ids || '').split(',').filter(Boolean);
  if (ids.length < 2) throw ApiError.badRequest('Provide at least two product ids to compare.');
  const products = await Product.find({ _id: { $in: ids } }).populate('shop', 'name floor unitNumber');
  if (products.length < 2) throw ApiError.notFound('Could not find enough products to compare.');

  const attributes = ['price', 'mrp', 'discountPercent', 'brand', 'type', 'color', 'size', 'material', 'rating', 'stock'];
  const rows = attributes.map((attr) => {
    const values = products.map((p) => p[attr]);
    const numeric = values.every((v) => typeof v === 'number');
    let bestIndex = -1;
    if (numeric) {
      const target = ['price', 'mrp'].includes(attr) ? Math.min(...values) : Math.max(...values);
      bestIndex = values.indexOf(target);
    } else if (attr === 'rating') {
      bestIndex = values.indexOf(Math.max(...values));
    }
    return { attribute: attr, values, bestIndex };
  });

  return sendSuccess(res, { products, comparison: rows });
});

export const getSimilar = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found.');
  const similar = await Product.find({
    isActive: true,
    _id: { $ne: product._id },
    $or: [{ category: product.category }, { brand: product.brand || product.category }],
  })
    .limit(12)
    .populate('shop', 'name');
  return sendSuccess(res, similar);
});

export const bulkLowStock = asyncHandler(async (req, res) => {
  const filter = { isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } };
  if (req.user?.role === ROLES.SHOP_OWNER) {
    if (req.query.shop) {
      await assertShopAccess(req.query.shop, req.user);
      filter.shop = req.query.shop;
    } else {
      const shops = await Shop.find({ owner: req.user._id }).select('_id');
      filter.shop = { $in: shops.map((s) => s._id) };
    }
  } else if (req.query.shop) {
    filter.shop = req.query.shop;
  }
  const products = await Product.find(filter).sort({ stock: 1 }).populate('shop', 'name').limit(50);
  return sendSuccess(res, products);
});

export const visualSearchProxy = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Please upload an image to search.');
  const base64 = req.file.buffer.toString('base64');
  const result = await aiService.visualSearch({ base64, mimeType: req.file.mimetype });
  return sendSuccess(res, result);
});

export default {
  listProducts,
  getFilters,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  compareProducts,
  getSimilar,
  bulkLowStock,
  visualSearchProxy,
};
