import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES, LOW_STOCK_THRESHOLD } from '../config/constants.js';

const assertShopAccess = async (shopId, user) => {
  const shop = await Shop.findById(shopId);
  if (!shop) throw ApiError.notFound('Shop not found.');
  if (user.role !== ROLES.ADMIN && String(shop.owner) !== String(user._id)) {
    throw ApiError.forbidden('You can only manage your own shops.');
  }
  return shop;
};

export const listShops = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 12 });
  const filter = {};
  if (req.query.mine === 'true' && req.user) filter.owner = req.user._id;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) filter.$text = { $search: req.query.q };
  if (req.user?.role !== ROLES.ADMIN && !req.query.mine) filter.isActive = true;

  const [shops, total] = await Promise.all([
    Shop.find(filter).populate('owner', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Shop.countDocuments(filter),
  ]);
  const shopIds = shops.map((s) => s._id);
  const counts = shopIds.length
    ? await Product.aggregate([
        { $match: { shop: { $in: shopIds } } },
        { $group: { _id: '$shop', count: { $sum: 1 } } },
      ])
    : [];
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const enriched = shops.map((s) => ({ ...s, productsCount: countMap.get(String(s._id)) || 0 }));
  return sendPaginated(res, enriched, buildPaginationMeta({ page, limit, total }));
});

export const getShop = asyncHandler(async (req, res) => {
  const shop = await Shop.findById(req.params.id).populate('owner', 'name email phone');
  if (!shop) throw ApiError.notFound('Shop not found.');
  const [productCount, lowStockCount] = await Promise.all([
    Product.countDocuments({ shop: shop._id, isActive: true }),
    Product.countDocuments({ shop: shop._id, isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }),
  ]);
  return sendSuccess(res, { shop, stats: { productCount, lowStockCount } });
});

export const createShop = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.owner = req.user.role === ROLES.ADMIN && payload.owner ? payload.owner : req.user._id;
  const shop = await Shop.create(payload);
  return sendCreated(res, shop, 'Shop created successfully.');
});

export const updateShop = asyncHandler(async (req, res) => {
  const shop = await assertShopAccess(req.params.id, req.user);
  const allowed = ['name', 'description', 'category', 'mallName', 'floor', 'unitNumber', 'locationTag', 'logo', 'coverImage', 'contact', 'address', 'openingHours', 'isActive', 'status'];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) shop[key] = req.body[key];
  });
  await shop.save();
  return sendSuccess(res, shop, 'Shop updated successfully.');
});

export const deleteShop = asyncHandler(async (req, res) => {
  const shop = await assertShopAccess(req.params.id, req.user);
  const productCount = await Product.countDocuments({ shop: shop._id });
  if (productCount > 0) {
    shop.isActive = false;
    shop.status = 'inactive';
    await shop.save();
    return sendSuccess(res, shop, 'Shop has products, so it was deactivated instead of deleted.');
  }
  await shop.deleteOne();
  return sendSuccess(res, null, 'Shop deleted successfully.');
});

export const getMyShop = asyncHandler(async (req, res) => {
  const shop = await Shop.findOne({ owner: req.user._id });
  if (!shop) return sendSuccess(res, null, 'No shop yet.');
  return sendSuccess(res, shop);
});

export const shopOverview = asyncHandler(async (req, res) => {
  const shop = await assertShopAccess(req.params.id, req.user);
  const [productCount, lowStock, pending, revenueAgg, customers] = await Promise.all([
    Product.countDocuments({ shop: shop._id, isActive: true }),
    Product.find({ shop: shop._id, isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).select('name stock').limit(10),
    Order.countDocuments({ shops: shop._id, status: 'pending' }),
    Order.aggregate([
      { $match: { shops: shop._id, status: { $in: ['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'] } } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' }, orders: { $sum: 1 } } },
    ]),
    Customer.countDocuments(),
  ]);
  return sendSuccess(res, {
    shop,
    stats: {
      productCount,
      lowStockCount: lowStock.length,
      lowStock,
      pendingOrders: pending,
      revenue: revenueAgg[0]?.revenue || 0,
      orders: revenueAgg[0]?.orders || 0,
      customers,
    },
  });
});

export const shopCategories = asyncHandler(async (_req, res) => {
  const categories = await Shop.distinct('category');
  return sendSuccess(res, categories.filter(Boolean).sort());
});

export { assertShopAccess };

export default {
  listShops,
  getShop,
  createShop,
  updateShop,
  deleteShop,
  getMyShop,
  shopOverview,
  shopCategories,
};
