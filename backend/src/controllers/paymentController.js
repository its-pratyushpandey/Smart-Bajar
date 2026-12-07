import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES, PAYMENT_STATUS } from '../config/constants.js';
import { createNotification } from '../services/notificationService.js';

export const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.user.role === ROLES.CUSTOMER) filter.customer = req.user._id;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.method) filter.method = req.query.method;

  if (req.user.role === ROLES.SHOP_OWNER) {
    const shops = await Shop.find({ owner: req.user._id }).select('_id');
    const orders = await Order.find({ shops: { $in: shops.map((s) => s._id) } }).select('_id');
    filter.order = { $in: orders.map((o) => o._id) };
  }

  const [payments, total] = await Promise.all([
    Payment.find(filter).populate('customer', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Payment.countDocuments(filter),
  ]);
  return sendPaginated(res, payments, buildPaginationMeta({ page, limit, total }));
});

const assertPaymentAccess = async (payment, user) => {
  if (user.role === ROLES.ADMIN) return;
  if (user.role === ROLES.CUSTOMER) {
    const customerId = payment.customer?._id || payment.customer;
    if (String(customerId) === String(user._id)) return;
    throw ApiError.forbidden('You can only view your own payments.');
  }
  if (user.role === ROLES.SHOP_OWNER) {
    const [shops, order] = await Promise.all([
      Shop.find({ owner: user._id }).select('_id'),
      Order.findById(payment.order).select('shops'),
    ]);
    const ownedIds = new Set(shops.map((s) => String(s._id)));
    const hasShop = order?.shops?.some((s) => ownedIds.has(String(s)));
    if (hasShop) return;
  }
  throw ApiError.forbidden('You cannot access this payment.');
};

export const getPaymentByOrder = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ order: req.params.orderId }).populate('customer', 'name email');
  if (!payment) throw ApiError.notFound('Payment not found for this order.');
  await assertPaymentAccess(payment, req.user);
  return sendSuccess(res, payment);
});

export const markAsPaid = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw ApiError.notFound('Payment not found.');
  await assertPaymentAccess(payment, req.user);
  if (payment.status === PAYMENT_STATUS.PAID) throw ApiError.badRequest('Payment is already marked as paid.');
  payment.status = PAYMENT_STATUS.PAID;
  payment.paidAt = new Date();
  payment.transactionId = payment.transactionId || `CASH-${Date.now()}`;
  await payment.save();
  await Order.findByIdAndUpdate(payment.order, { paymentStatus: PAYMENT_STATUS.PAID });
  await createNotification({
    user: payment.customer,
    role: 'customer',
    title: 'Payment received',
    message: `Payment of ${payment.amount} for order ${payment.orderNumber} has been received.`,
    type: 'order',
    link: `/orders/${payment.order}`,
  });
  return sendSuccess(res, payment, 'Payment marked as paid.');
});

export const refundPayment = asyncHandler(async (req, res) => {
  const { amount, reason = 'Refund issued', method } = req.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw ApiError.notFound('Payment not found.');
  await assertPaymentAccess(payment, req.user);

  const remaining = Math.round((payment.amount - payment.refundedAmount) * 100) / 100;
  const hasExplicitAmount = amount !== undefined && amount !== null && amount !== '';
  const refundAmount = hasExplicitAmount ? Number(amount) : remaining;
  if (!Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > remaining) {
    throw ApiError.badRequest(`Refund must be between 0 and ${remaining}.`);
  }

  payment.refunds.push({
    amount: refundAmount,
    reason,
    status: 'completed',
    method: method || payment.method,
    transactionId: `RFD-${Date.now()}`,
    processedAt: new Date(),
  });
  payment.refundedAmount += refundAmount;
  payment.status = payment.refundedAmount >= payment.amount ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIALLY_REFUNDED;
  await payment.save();
  await Order.findByIdAndUpdate(payment.order, { paymentStatus: payment.status });

  await createNotification({
    user: payment.customer,
    role: 'customer',
    title: 'Refund processed',
    message: `A refund of ${refundAmount} for order ${payment.orderNumber} has been processed.`,
    type: 'refund',
    priority: 'high',
    link: `/orders/${payment.order}`,
  });
  return sendSuccess(res, payment, 'Refund processed successfully.');
});

export const paymentSummary = asyncHandler(async (req, res) => {
  const match = {};
  if (req.user.role === ROLES.CUSTOMER) match.customer = req.user._id;
  if (req.user.role === ROLES.SHOP_OWNER) {
    const shops = await Shop.find({ owner: req.user._id }).select('_id');
    const orders = await Order.find({ shops: { $in: shops.map((s) => s._id) } }).select('_id');
    match.order = { $in: orders.map((o) => o._id) };
  }
  const rows = await Payment.aggregate([
    { $match: match },
    {
      $group: {
        _id: { method: '$method', status: '$status' },
        count: { $sum: 1 },
        amount: { $sum: '$amount' },
        refunded: { $sum: '$refundedAmount' },
      },
    },
  ]);
  const byMethod = {};
  let totalCollected = 0;
  let totalRefunded = 0;
  rows.forEach((r) => {
    byMethod[r._id.method] = (byMethod[r._id.method] || 0) + r.amount;
    totalCollected += r.amount;
    totalRefunded += r.refunded;
  });
  return sendSuccess(res, { byMethod, totalCollected, totalRefunded, breakdown: rows });
});

export default {
  listPayments,
  getPaymentByOrder,
  markAsPaid,
  refundPayment,
  paymentSummary,
};
