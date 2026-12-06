import Customer from '../models/Customer.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import ReturnRequest from '../models/ReturnRequest.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES, ORDER_STATUS } from '../config/constants.js';
import * as loyalty from '../services/loyaltyService.js';
import * as aiService from '../services/aiService.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 12 });
  const userFilter = { role: ROLES.CUSTOMER };
  if (req.query.q) {
    userFilter.$or = [
      { name: { $regex: req.query.q, $options: 'i' } },
      { email: { $regex: req.query.q, $options: 'i' } },
    ];
  }
  const users = await User.find(userFilter).select('name email phone avatar isActive createdAt').skip(skip).limit(limit).sort({ createdAt: -1 });
  const total = await User.countDocuments(userFilter);
  const customers = await Customer.find({ user: { $in: users.map((u) => u._id) } });

  const data = users.map((u) => {
    const c = customers.find((x) => String(x.user) === String(u._id));
    return {
      id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      avatar: u.avatar,
      isActive: u.isActive,
      createdAt: u.createdAt,
      loyaltyPoints: c?.loyaltyPoints || 0,
      lifetimePoints: c?.lifetimePoints || 0,
      tier: c?.loyaltyTier || 'bronze',
      ordersCount: c?.ordersCount || 0,
      totalSpent: c?.totalSpent || 0,
    };
  });
  return sendPaginated(res, data, buildPaginationMeta({ page, limit, total }));
});

export const getCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user.role === ROLES.CUSTOMER && String(req.user._id) !== String(id)) {
    throw ApiError.forbidden('You can only view your own profile.');
  }
  const user = await User.findById(id).select('name email phone avatar addresses wishlist createdAt');
  if (!user) throw ApiError.notFound('Customer not found.');

  const [customer, orders, returns] = await Promise.all([
    Customer.findOne({ user: id }),
    Order.find({ customer: id }).sort({ createdAt: -1 }).limit(5),
    ReturnRequest.find({ customer: id }).sort({ createdAt: -1 }).limit(5),
  ]);

  return sendSuccess(res, {
    user,
    loyalty: customer
      ? {
          points: customer.loyaltyPoints,
          lifetimePoints: customer.lifetimePoints,
          tier: customer.loyaltyTier,
          ordersCount: customer.ordersCount,
          totalSpent: customer.totalSpent,
          preferences: customer.preferences,
        }
      : null,
    recentOrders: orders,
    recentReturns: returns,
  });
});

export const myDashboard = asyncHandler(async (req, res) => {
  const [customer, orders, returns, recommendations, personalized] = await Promise.all([
    loyalty.getOrCreateCustomer(req.user._id),
    Order.find({ customer: req.user._id }).sort({ createdAt: -1 }).limit(5).populate('items.product', 'name images'),
    ReturnRequest.find({ customer: req.user._id }).sort({ createdAt: -1 }).limit(4),
    aiService.recommendProducts({ userId: req.user._id, limit: 6 }).catch(() => ({ products: [], summary: '' })),
    aiService.personalizedExperience({ userId: req.user._id }).catch(() => null),
  ]);

  const spendAgg = await Order.aggregate([
    { $match: { customer: req.user._id, status: ORDER_STATUS.DELIVERED } },
    { $group: { _id: null, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
  ]);

  return sendSuccess(res, {
    loyalty: {
      points: customer.loyaltyPoints,
      lifetimePoints: customer.lifetimePoints,
      tier: customer.loyaltyTier,
      monetaryValue: loyalty.pointsToCurrency(customer.loyaltyPoints),
    },
    stats: {
      ordersCount: customer.ordersCount,
      totalSpent: customer.totalSpent,
      deliveredOrders: spendAgg[0]?.count || 0,
      activeReturns: returns.filter((r) => !['rejected', 'completed'].includes(r.status)).length,
    },
    recentOrders: orders,
    recentReturns: returns,
    recommendations: recommendations.products,
    recommendationSummary: recommendations.summary,
    personalized,
  });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const { favoriteCategories, favoriteBrands, priceRange } = req.body;
  const customer = await loyalty.getOrCreateCustomer(req.user._id);
  if (favoriteCategories) customer.preferences.favoriteCategories = favoriteCategories;
  if (favoriteBrands) customer.preferences.favoriteBrands = favoriteBrands;
  if (priceRange) customer.preferences.priceRange = priceRange;
  await customer.save();
  return sendSuccess(res, customer.preferences, 'Preferences updated.');
});

export const recordSearch = asyncHandler(async (req, res) => {
  const { query } = req.body;
  if (!query) throw ApiError.badRequest('Search query is required.');
  const customer = await loyalty.getOrCreateCustomer(req.user._id);
  customer.searchHistory.push({ query });
  if (customer.searchHistory.length > 50) customer.searchHistory = customer.searchHistory.slice(-50);
  await customer.save();
  return sendSuccess(res, null, 'Search recorded.');
});

export const customerAnalytics = asyncHandler(async (req, res) => {
  const analytics = await aiService.behaviorAnalytics({
    customerId: req.user.role === ROLES.CUSTOMER ? req.user._id : req.query.customerId || null,
  });
  return sendSuccess(res, analytics);
});

export default {
  listCustomers,
  getCustomer,
  myDashboard,
  updatePreferences,
  recordSearch,
  customerAnalytics,
};
