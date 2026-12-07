import ReturnRequest from '../models/ReturnRequest.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Payment from '../models/Payment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES, RETURN_STATUS, NOTIFICATION_TYPES, PAYMENT_STATUS, ORDER_STATUS } from '../config/constants.js';
import { createNotification } from '../services/notificationService.js';
import * as loyalty from '../services/loyaltyService.js';
import * as aiService from '../services/aiService.js';

const ownerShopIds = async (userId) => (await Shop.find({ owner: userId }).select('_id')).map((s) => s._id);
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

const REFUNDABLE_STATUSES = [ORDER_STATUS.DELIVERED, ORDER_STATUS.SHIPPED, ORDER_STATUS.OUT_FOR_DELIVERY];

export const createReturn = asyncHandler(async (req, res) => {
  const { orderId, orderItemId, productId, quantity = 1, reason, description = '', images = [] } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found.');
  if (String(order.customer) !== String(req.user._id)) throw ApiError.forbidden('You can only return your own orders.');
  if (!REFUNDABLE_STATUSES.includes(order.status)) {
    throw ApiError.badRequest('This order is not eligible for a return yet.');
  }

  const item = order.items.find((i) => String(i._id) === String(orderItemId)) || order.items.find((i) => String(i.product) === String(productId));
  if (!item) throw ApiError.badRequest('Selected product is not part of this order.');

  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  const returnableQty = item.quantity - (item.returnedQuantity || 0);
  if (qty > returnableQty) throw ApiError.badRequest(`You can return at most ${returnableQty} unit(s) of this item.`);

  const unitRefund = item.lineTotal / item.quantity;
  const refundAmount = round(unitRefund * qty);

  const returnRequest = await ReturnRequest.create({
    order: order._id,
    orderNumber: order.orderNumber,
    orderItemId: item._id,
    product: item.product,
    productName: item.name,
    shop: item.shop,
    customer: req.user._id,
    quantity: qty,
    reason,
    description,
    images,
    refundAmount,
    status: RETURN_STATUS.REQUESTED,
    statusHistory: [{ status: RETURN_STATUS.REQUESTED, note: 'Return requested by customer', by: req.user._id }],
  });

  // Run a quick AI risk assessment (non-blocking failure-safe)
  try {
    const analysis = await aiService.returnAssistant({ customerId: req.user._id });
    returnRequest.aiRiskScore = analysis.riskLevel === 'high' ? 80 : analysis.riskLevel === 'medium' ? 50 : 15;
    returnRequest.aiFlags = analysis.flags || [];
    returnRequest.isSuspicious = (analysis.suspiciousReturnIds || []).includes(String(returnRequest._id));
    await returnRequest.save();
  } catch (err) {
    /* AI optional */
  }

  await createNotification({
    user: req.user._id,
    role: 'customer',
    title: 'Return request submitted',
    message: `Your return request ${returnRequest.returnNumber} for "${item.name}" is being reviewed.`,
    type: NOTIFICATION_TYPES.RETURN,
    priority: 'medium',
    link: `/returns`,
    meta: { returnId: returnRequest._id },
  });

  const shop = await Shop.findById(item.shop).select('owner name');
  if (shop?.owner) {
    await createNotification({
      user: shop.owner,
      role: 'shop_owner',
      title: 'New return request',
      message: `Return ${returnRequest.returnNumber} for "${item.name}" needs your approval.`,
      type: NOTIFICATION_TYPES.RETURN,
      priority: 'high',
      link: `/shop-owner/returns`,
      meta: { returnId: returnRequest._id },
    });
  }

  return sendCreated(res, returnRequest, 'Return request submitted successfully.');
});

export const listMyReturns = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = { customer: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const [returns, total] = await Promise.all([
    ReturnRequest.find(filter).populate('product', 'name images').sort({ createdAt: -1 }).skip(skip).limit(limit),
    ReturnRequest.countDocuments(filter),
  ]);
  return sendPaginated(res, returns, buildPaginationMeta({ page, limit, total }));
});

export const listAllReturns = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.user.role === ROLES.SHOP_OWNER) {
    filter.shop = { $in: await ownerShopIds(req.user._id) };
  }
  const [returns, total] = await Promise.all([
    ReturnRequest.find(filter)
      .populate('product', 'name images')
      .populate('customer', 'name email')
      .populate('order', 'orderNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ReturnRequest.countDocuments(filter),
  ]);
  return sendPaginated(res, returns, buildPaginationMeta({ page, limit, total }));
});

export const getReturn = asyncHandler(async (req, res) => {
  const returnRequest = await ReturnRequest.findById(req.params.id)
    .populate('product', 'name images price')
    .populate('customer', 'name email')
    .populate('order', 'orderNumber grandTotal status');
  if (!returnRequest) throw ApiError.notFound('Return request not found.');

  const isOwner = String(returnRequest.customer?._id || returnRequest.customer) === String(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;
  let isShopOwner = false;
  if (req.user.role === ROLES.SHOP_OWNER) {
    const ids = (await ownerShopIds(req.user._id)).map(String);
    isShopOwner = ids.includes(String(returnRequest.shop));
  }
  if (!isOwner && !isAdmin && !isShopOwner) throw ApiError.forbidden('You cannot view this return request.');
  return sendSuccess(res, returnRequest);
});

const TRANSITIONS = {
  [RETURN_STATUS.APPROVED]: [RETURN_STATUS.REQUESTED],
  [RETURN_STATUS.REJECTED]: [RETURN_STATUS.REQUESTED, RETURN_STATUS.APPROVED],
  [RETURN_STATUS.PICKED_UP]: [RETURN_STATUS.APPROVED],
  [RETURN_STATUS.REFUND_INITIATED]: [RETURN_STATUS.PICKED_UP],
  [RETURN_STATUS.REFUNDED]: [RETURN_STATUS.REFUND_INITIATED, RETURN_STATUS.PICKED_UP],
  [RETURN_STATUS.COMPLETED]: [RETURN_STATUS.REFUNDED],
};

export const updateReturnStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!Object.values(RETURN_STATUS).includes(status)) {
    throw ApiError.badRequest('Invalid return status.');
  }
  const returnRequest = await ReturnRequest.findById(req.params.id);
  if (!returnRequest) throw ApiError.notFound('Return request not found.');

  if (req.user.role === ROLES.SHOP_OWNER) {
    const ids = (await ownerShopIds(req.user._id)).map(String);
    if (!ids.includes(String(returnRequest.shop))) throw ApiError.forbidden('You cannot manage this return.');
  }

  const allowed = TRANSITIONS[status] || [];
  if (allowed.length && !allowed.includes(returnRequest.status)) {
    throw ApiError.badRequest(`Cannot move return from "${returnRequest.status}" to "${status}".`);
  }

  returnRequest.status = status;
  returnRequest.processedBy = req.user._id;
  returnRequest.processedAt = new Date();
  if (note) returnRequest.resolutionNote = note;
  returnRequest.statusHistory.push({ status, note, by: req.user._id });

  // On refund: restock items, update order, process refund + loyalty adjustments
  if (status === RETURN_STATUS.REFUNDED) {
    await Product.updateOne(
      { _id: returnRequest.product },
      { $inc: { stock: returnRequest.quantity, soldCount: -returnRequest.quantity } }
    );
    await Order.updateOne(
      { _id: returnRequest.order, 'items._id': returnRequest.orderItemId },
      { $inc: { 'items.$.returnedQuantity': returnRequest.quantity } }
    );
    returnRequest.refundTransactionId = `RFD-${Date.now()}`;
    const payment = await Payment.findOne({ order: returnRequest.order });
    if (payment) {
      payment.refunds.push({
        amount: returnRequest.refundAmount,
        reason: `Return ${returnRequest.returnNumber}`,
        status: 'completed',
        method: payment.method,
        transactionId: returnRequest.refundTransactionId,
        returnRequest: returnRequest._id,
        processedAt: new Date(),
      });
      payment.refundedAmount += returnRequest.refundAmount;
      payment.status = payment.refundedAmount >= payment.amount ? PAYMENT_STATUS.REFUNDED : PAYMENT_STATUS.PARTIALLY_REFUNDED;
      await payment.save();
      await Order.updateOne({ _id: returnRequest.order }, { paymentStatus: payment.status });
    }
    // Reverse loyalty points proportional to refunded amount
    const pointsToReverse = loyalty.amountToPoints(returnRequest.refundAmount);
    if (pointsToReverse > 0) {
      await loyalty.revokePoints(returnRequest.customer, pointsToReverse, {
        description: `Reversed for return ${returnRequest.returnNumber}`,
      });
    }
  }

  if (status === RETURN_STATUS.REJECTED && !note) {
    throw ApiError.badRequest('A reason is required when rejecting a return.');
  }

  await returnRequest.save();

  await createNotification({
    user: returnRequest.customer,
    role: 'customer',
    title: `Return ${status.replace(/_/g, ' ')}`,
    message: `Your return request ${returnRequest.returnNumber} is now "${status.replace(/_/g, ' ')}".${note ? ` Note: ${note}` : ''}`,
    type: status === RETURN_STATUS.REFUNDED ? NOTIFICATION_TYPES.REFUND : NOTIFICATION_TYPES.RETURN,
    priority: 'high',
    link: `/returns`,
    meta: { returnId: returnRequest._id, status },
  });

  return sendSuccess(res, returnRequest, `Return marked as ${status.replace(/_/g, ' ')}.`);
});

export const aiAnalyzeReturns = asyncHandler(async (req, res) => {
  const analysis = await aiService.returnAssistant({
    returnId: req.query.returnId || null,
    customerId: req.query.mine === 'true' ? req.user._id : null,
  });
  return sendSuccess(res, analysis);
});

export default {
  createReturn,
  listMyReturns,
  listAllReturns,
  getReturn,
  updateReturnStatus,
  aiAnalyzeReturns,
};
