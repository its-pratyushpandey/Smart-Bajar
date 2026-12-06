import Customer from '../models/Customer.js';
import User from '../models/User.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, sendCreated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES } from '../config/constants.js';
import * as loyalty from '../services/loyaltyService.js';

export const balance = asyncHandler(async (req, res) => {
  const customer = await loyalty.getOrCreateCustomer(req.user._id);
  return sendSuccess(res, {
    points: customer.loyaltyPoints,
    lifetimePoints: customer.lifetimePoints,
    tier: customer.loyaltyTier,
    monetaryValue: loyalty.pointsToCurrency(customer.loyaltyPoints),
    tiers: [
      { name: 'bronze', threshold: 0 },
      { name: 'silver', threshold: 1500 },
      { name: 'gold', threshold: 5000 },
      { name: 'platinum', threshold: 10000 },
    ],
  });
});

export const history = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 15 });
  const filter = { customer: req.user._id };
  if (req.query.type) filter.type = req.query.type;
  const [transactions, total] = await Promise.all([
    LoyaltyTransaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    LoyaltyTransaction.countDocuments(filter),
  ]);
  return sendPaginated(res, transactions, buildPaginationMeta({ page, limit, total }));
});

export const valuePreview = asyncHandler(async (req, res) => {
  const points = Number(req.query.points) || 0;
  return sendSuccess(res, {
    points,
    monetaryValue: loyalty.pointsToCurrency(points),
    pointsPerUnit: loyalty.amountToPoints(1),
  });
});

export const leaderboard = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 15 });
  const [customers, total] = await Promise.all([
    Customer.find().populate('user', 'name email avatar').sort({ lifetimePoints: -1 }).skip(skip).limit(limit),
    Customer.countDocuments(),
  ]);
  const data = customers
    .filter((c) => c.user)
    .map((c) => ({
      customerId: c.user._id,
      name: c.user.name,
      email: c.user.email,
      avatar: c.user.avatar,
      points: c.loyaltyPoints,
      lifetimePoints: c.lifetimePoints,
      tier: c.loyaltyTier,
      totalSpent: c.totalSpent,
      ordersCount: c.ordersCount,
    }));
  return sendPaginated(res, data, buildPaginationMeta({ page, limit, total }));
});

export const adjustPoints = asyncHandler(async (req, res) => {
  const { userId, points, action = 'earn', description = 'Manual adjustment' } = req.body;
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found.');
  const amount = Math.abs(Number(points) || 0);
  if (!amount) throw ApiError.badRequest('Points must be greater than zero.');

  let tx;
  if (action === 'earn') {
    tx = await loyalty.awardPoints(userId, amount, { description });
  } else if (action === 'redeem') {
    tx = await loyalty.revokePoints(userId, amount, { description });
  } else {
    throw ApiError.badRequest('Action must be "earn" or "redeem".');
  }
  const customer = await loyalty.getOrCreateCustomer(userId);
  return sendCreated(res, { transaction: tx, balance: customer.loyaltyPoints, tier: customer.loyaltyTier }, 'Loyalty points adjusted.');
});

export default { balance, history, valuePreview, leaderboard, adjustPoints };
