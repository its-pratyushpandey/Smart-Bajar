import Order from '../models/Order.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES, ORDER_STATUS, ORDER_STATUS_FLOW } from '../config/constants.js';
import * as orderService from '../services/orderService.js';
import * as loyalty from '../services/loyaltyService.js';

const ownerShopIds = async (userId) => {
  const shops = await Shop.find({ owner: userId }).select('_id');
  return shops.map((s) => s._id);
};

export const previewOrder = asyncHandler(async (req, res) => {
  const { items = [], loyaltyPointsToRedeem = 0, shippingFee = 0 } = req.body;
  const draft = await orderService.buildOrderDraft({ items, loyaltyPointsRedeemed: loyaltyPointsToRedeem, shippingFee });
  const customer = await loyalty.getOrCreateCustomer(req.user._id);
  return sendSuccess(res, { ...draft, availablePoints: customer.loyaltyPoints });
});

export const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder({ user: req.user, payload: req.body });
  return sendCreated(res, order, 'Order placed successfully.');
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = { customer: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  return sendPaginated(res, orders, buildPaginationMeta({ page, limit, total }));
});

const assertOrderAccess = async (order, user) => {
  const isOwner = String(order.customer?._id || order.customer) === String(user._id);
  const isAdmin = user.role === ROLES.ADMIN;
  let isShopOwner = false;
  if (user.role === ROLES.SHOP_OWNER) {
    const ids = (await ownerShopIds(user._id)).map(String);
    isShopOwner = (order.shops || []).some((s) => ids.includes(String(s)));
  }
  if (!isOwner && !isAdmin && !isShopOwner) {
    throw ApiError.forbidden('You cannot view this order.');
  }
};

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customer', 'name email phone')
    .populate('items.product', 'name images slug')
    .populate('items.shop', 'name floor');
  if (!order) throw ApiError.notFound('Order not found.');

  await assertOrderAccess(order, req.user);

  return sendSuccess(res, order);
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw ApiError.notFound('Order not found.');
  if (String(order.customer) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only cancel your own orders.');
  }
  if (![ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED].includes(order.status)) {
    throw ApiError.badRequest('Only pending or confirmed orders can be cancelled. Please raise a return instead.');
  }
  await orderService.updateOrderStatus(order, ORDER_STATUS.CANCELLED, {
    by: req.user._id,
    note: req.body.reason || 'Cancelled by customer',
  });
  return sendSuccess(res, order, 'Order cancelled successfully.');
});

export const listShopOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const ids = await ownerShopIds(req.user._id);
  const filter = { shops: { $in: ids } };
  if (req.query.status) filter.status = req.query.status;
  const [orders, total] = await Promise.all([
    Order.find(filter).populate('customer', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  return sendPaginated(res, orders, buildPaginationMeta({ page, limit, total }));
});

export const listAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.shop) filter.shops = req.query.shop;
  if (req.query.q) filter.orderNumber = { $regex: req.query.q, $options: 'i' };
  const [orders, total] = await Promise.all([
    Order.find(filter).populate('customer', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  return sendPaginated(res, orders, buildPaginationMeta({ page, limit, total }));
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw ApiError.notFound('Order not found.');

  if (req.user.role === ROLES.SHOP_OWNER) {
    const ids = (await ownerShopIds(req.user._id)).map(String);
    const ownsShop = (order.shops || []).some((s) => ids.includes(String(s)));
    if (!ownsShop) throw ApiError.forbidden('You cannot update this order.');
  }

  if (status === ORDER_STATUS.CANCELLED) {
    throw ApiError.badRequest('Use the cancel endpoint to cancel orders.');
  }
  await orderService.updateOrderStatus(order, status, { by: req.user._id, note });
  return sendSuccess(res, order, `Order marked as ${status.replace(/_/g, ' ')}.`);
});

export const orderTimeline = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).select('customer shops status statusHistory items returnedQuantity placedAt');
  if (!order) throw ApiError.notFound('Order not found.');
  await assertOrderAccess(order, req.user);
  return sendSuccess(res, {
    currentStatus: order.status,
    flow: ORDER_STATUS_FLOW,
    history: order.statusHistory,
  });
});

export default {
  previewOrder,
  placeOrder,
  listMyOrders,
  getOrder,
  cancelOrder,
  listShopOrders,
  listAllOrders,
  updateOrderStatus,
  orderTimeline,
};
