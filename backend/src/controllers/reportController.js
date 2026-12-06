import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';
import * as reportService from '../services/reportService.js';

/** Resolve which shop a report should be scoped to. */
const resolveShopId = async (req) => {
  if (req.user.role === ROLES.SHOP_OWNER) {
    const shop = await Shop.findOne({ owner: req.user._id }).select('_id');
    if (!shop) throw ApiError.notFound('You do not own any shop yet.');
    return shop._id;
  }
  return req.query.shopId || null;
};

export const dashboard = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const days = Number(req.query.days) || 30;
  const summary = await reportService.dashboardSummary({ shopId, days });
  return sendSuccess(res, summary);
});

export const sales = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const days = Number(req.query.days) || 30;
  const trend = await reportService.revenueTrend({ days, shopId });
  const total = trend.reduce((a, t) => a + t.revenue, 0);
  const orders = trend.reduce((a, t) => a + t.orders, 0);
  return sendSuccess(res, { trend, total: Math.round(total * 100) / 100, orders });
});

export const topProducts = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const data = await reportService.topProducts({ limit: Number(req.query.limit) || 8, shopId });
  return sendSuccess(res, data);
});

export const categories = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const data = await reportService.categoryBreakdown({ shopId });
  return sendSuccess(res, data);
});

export const shopPerformance = asyncHandler(async (_req, res) => {
  const data = await reportService.shopPerformance({});
  return sendSuccess(res, data);
});

export const orderStatus = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const data = await reportService.orderStatusBreakdown({ shopId });
  return sendSuccess(res, data);
});

export const paymentMethods = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const data = await reportService.paymentMethodBreakdown({ shopId });
  return sendSuccess(res, data);
});

export const inventory = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const data = await reportService.inventorySummary({ shopId });
  return sendSuccess(res, data);
});

export const lowStock = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const data = await reportService.lowStockProducts({ shopId, limit: Number(req.query.limit) || 20 });
  return sendSuccess(res, data);
});

export const customerActivity = asyncHandler(async (req, res) => {
  const data = await reportService.customerActivity({ limit: Number(req.query.limit) || 10 });
  return sendSuccess(res, data);
});

export default {
  dashboard,
  sales,
  topProducts,
  categories,
  shopPerformance,
  orderStatus,
  paymentMethods,
  inventory,
  lowStock,
  customerActivity,
};
