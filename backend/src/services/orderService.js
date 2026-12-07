import mongoose from 'mongoose';
import env from '../config/env.js';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Payment from '../models/Payment.js';
import Customer from '../models/Customer.js';
import ApiError from '../utils/ApiError.js';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS, NOTIFICATION_TYPES } from '../config/constants.js';
import { createNotification } from './notificationService.js';
import * as loyalty from './loyaltyService.js';
import { emitToUser, emitToRole } from '../realtime.js';

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const sum = (arr, key) => round(arr.reduce((a, b) => a + (Number(b[key]) || 0), 0));

// Detects whether the connected MongoDB deployment supports multi-document
// transactions (replica set / mongos). Standalone servers fall back gracefully.
const TXN_UNSUPPORTED = /Transaction numbers|replica set|mongos|does not support transactions|Sessions are not supported|IllegalOperation/i;

/** Build order line items, validate stock, and compute the full money breakdown. */
export const buildOrderDraft = async ({
  items = [],
  loyaltyPointsRedeemed = 0,
  shippingFee = 0,
  couponDiscount = 0,
}) => {
  if (!Array.isArray(items) || items.length === 0) throw ApiError.badRequest('Your cart is empty.');
  const productIds = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } }).populate('shop', 'name owner floor unitNumber');
  const map = new Map(products.map((p) => [String(p._id), p]));

  const lineItems = [];
  for (const item of items) {
    const product = map.get(String(item.product));
    if (!product) throw ApiError.badRequest('One of the products in your cart is no longer available.');
    if (!product.isActive) throw ApiError.badRequest(`"${product.name}" is no longer available.`);
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    if (product.stock < qty) {
      throw ApiError.conflict(`Only ${product.stock} unit(s) of "${product.name}" left in stock.`);
    }
    const price = product.price;
    const mrp = product.mrp && product.mrp > price ? product.mrp : price;
    const lineSubtotal = round(price * qty);
    const lineDiscount = round((mrp - price) * qty);
    const lineTax = round((lineSubtotal * (product.taxPercent || 0)) / 100);
    lineItems.push({
      product: product._id,
      shop: product.shop?._id || product.shop,
      name: product.name,
      sku: product.sku,
      image: product.images?.[0] || '',
      brand: product.brand,
      category: product.category,
      price,
      mrp,
      quantity: qty,
      discountPercent: product.discountPercent || 0,
      taxPercent: product.taxPercent || 0,
      lineSubtotal,
      lineDiscount,
      lineTax,
      lineTotal: round(lineSubtotal + lineTax),
    });
  }

  const safeShippingFee = Math.max(0, Number(shippingFee) || 0);
  const safeCouponDiscount = 0; // Do not trust client-supplied discounts without server coupon validation.
  const subtotal = sum(lineItems, 'lineSubtotal');
  const discountTotal = sum(lineItems, 'lineDiscount');
  const taxTotal = sum(lineItems, 'lineTax');
  const loyaltyDiscount = round(loyalty.pointsToCurrency(loyaltyPointsRedeemed));
  const grandTotal = Math.max(0, round(subtotal + taxTotal + safeShippingFee - loyaltyDiscount - safeCouponDiscount));

  return {
    lineItems,
    subtotal,
    discountTotal,
    taxTotal,
    shippingFee: safeShippingFee,
    loyaltyDiscount,
    couponDiscount: safeCouponDiscount,
    grandTotal,
  };
};

const isDigital = (method) => method !== PAYMENT_METHODS.CASH;

export const placeOrder = async ({ user, payload }) => {
  const {
    items = [],
    shippingAddress = {},
    paymentMethod = PAYMENT_METHODS.CASH,
    loyaltyPointsToRedeem = 0,
    couponCode = '',
    shippingFee = 0,
    notes = '',
  } = payload;

  const customer = await loyalty.getOrCreateCustomer(user._id);
  const requestedPoints = Math.max(0, parseInt(loyaltyPointsToRedeem, 10) || 0);
  const pointsToRedeem = Math.min(requestedPoints, customer.loyaltyPoints || 0);

  const draft = await buildOrderDraft({
    items,
    loyaltyPointsRedeemed: pointsToRedeem,
    shippingFee: Math.max(0, Number(shippingFee) || 0),
    couponDiscount: 0,
  });

  const shopIds = [...new Set(draft.lineItems.map((li) => String(li.shop)).filter(Boolean))];

  const execute = async (session) => {
    const lowStockAlerts = [];

    const [order] = await Order.create(
      [
        {
          customer: user._id,
          customerSnapshot: { name: user.name, email: user.email, phone: user.phone },
          shops: shopIds,
          items: draft.lineItems,
          shippingAddress,
          subtotal: draft.subtotal,
          discountTotal: draft.discountTotal,
          taxTotal: draft.taxTotal,
          shippingFee: draft.shippingFee,
          loyaltyRedeemedPoints: pointsToRedeem,
          loyaltyDiscount: draft.loyaltyDiscount,
          couponCode: couponCode ? String(couponCode).toUpperCase() : undefined,
          couponDiscount: draft.couponDiscount,
          grandTotal: draft.grandTotal,
          loyaltyPointsEarned: 0,
          paymentMethod,
          paymentStatus: isDigital(paymentMethod) ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
          status: ORDER_STATUS.PENDING,
          statusHistory: [{ status: ORDER_STATUS.PENDING, note: 'Order placed', by: user._id }],
          estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          notes,
        },
      ],
      session ? { session } : {}
    );

    // Atomic stock decrement (prevents overselling under concurrency).
    for (const li of draft.lineItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: li.product, stock: { $gte: li.quantity } },
        { $inc: { stock: -li.quantity, soldCount: li.quantity } },
        { new: true, session: session || undefined }
      );
      if (!updated) throw ApiError.conflict(`Stock changed for "${li.name}". Please review your cart.`);
      if (updated.stock <= (updated.lowStockThreshold ?? 10)) lowStockAlerts.push(updated);
    }

    await OrderItem.insertMany(
      draft.lineItems.map((li) => ({
        order: order._id,
        orderNumber: order.orderNumber,
        product: li.product,
        shop: li.shop,
        customer: user._id,
        name: li.name,
        sku: li.sku,
        brand: li.brand,
        category: li.category,
        price: li.price,
        quantity: li.quantity,
        discountPercent: li.discountPercent,
        lineTotal: li.lineTotal,
        orderStatus: order.status,
        orderedAt: order.placedAt,
      })),
      session ? { session } : {}
    );

    const [payment] = await Payment.create(
      [
        {
          order: order._id,
          orderNumber: order.orderNumber,
          customer: user._id,
          amount: draft.grandTotal,
          method: paymentMethod,
          status: isDigital(paymentMethod) ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
          transactionId: isDigital(paymentMethod) ? `TXN-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}` : '',
          gateway: isDigital(paymentMethod) ? 'sandbox' : 'in_store',
          breakdown: {
            subtotal: draft.subtotal,
            discount: draft.discountTotal,
            tax: draft.taxTotal,
            shipping: draft.shippingFee,
            loyaltyDiscount: draft.loyaltyDiscount,
            total: draft.grandTotal,
          },
          paidAt: isDigital(paymentMethod) ? new Date() : undefined,
        },
      ],
      session ? { session } : {}
    );

    if (pointsToRedeem > 0) {
      await loyalty.redeemPoints(user._id, pointsToRedeem, {
        order,
        description: `Redeemed on order ${order.orderNumber}`,
        session,
      });
    }

    await Customer.updateOne(
      { user: user._id },
      { $inc: { ordersCount: 1, totalSpent: draft.grandTotal }, $set: { lastOrderAt: new Date() } },
      session ? { session } : {}
    );

    return { order, payment, lowStockAlerts };
  };

  let result;
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    result = await execute(session);
    await session.commitTransaction();
  } catch (err) {
    try {
      await session.abortTransaction();
    } catch (abortErr) {
      /* ignore */
    }
    if (TXN_UNSUPPORTED.test(err.message || '')) {
      // Standalone MongoDB: run without a transaction (best-effort atomicity).
      result = await execute(null);
    } else {
      await session.endSession();
      throw err;
    }
  } finally {
    await session.endSession();
  }

  const { order, lowStockAlerts } = result;

  // Side effects (notifications / realtime) after commit.
  await createNotification({
    user: user._id,
    role: 'customer',
    title: 'Order placed successfully',
    message: `Your order ${order.orderNumber} for ${env.business.currencySymbol}${order.grandTotal} has been placed.`,
    type: NOTIFICATION_TYPES.ORDER,
    priority: 'high',
    link: `/orders/${order._id}`,
    meta: { orderId: order._id, orderNumber: order.orderNumber },
  });

  const shops = await Shop.find({ _id: { $in: shopIds } }).select('owner name');
  const ownerIds = [...new Set(shops.map((s) => String(s.owner)))];
  await Promise.all(
    ownerIds.map((ownerId) =>
      createNotification({
        user: ownerId,
        role: 'shop_owner',
        title: 'New order received',
        message: `Order ${order.orderNumber} includes products from your shop.`,
        type: NOTIFICATION_TYPES.ORDER,
        priority: 'high',
        link: `/shop-owner/orders`,
        meta: { orderId: order._id },
      })
    )
  );
  emitToRole('admin', 'order:new', { orderId: order._id, orderNumber: order.orderNumber, total: order.grandTotal });

  await Promise.all(
    lowStockAlerts.map((p) =>
      createNotification({
        user: p.owner || shops.find((s) => String(s._id) === String(p.shop))?.owner,
        role: 'shop_owner',
        title: 'Low stock alert',
        message: `"${p.name}" is low on stock (${p.stock} left).`,
        type: NOTIFICATION_TYPES.INVENTORY,
        priority: 'high',
        link: `/shop-owner/inventory`,
        meta: { productId: p._id },
      }).catch(() => null)
    )
  );

  return order;
};

export const updateOrderStatus = async (order, nextStatus, { by, note = '' } = {}) => {
  const validStatuses = Object.values(ORDER_STATUS);
  if (!validStatuses.includes(nextStatus)) throw ApiError.badRequest('Invalid order status');

  const previous = order.status;
  order.status = nextStatus;
  order.statusHistory.push({ status: nextStatus, note, by, at: new Date() });

  if (nextStatus === ORDER_STATUS.DELIVERED) {
    order.deliveredAt = new Date();
    if (order.paymentStatus === PAYMENT_STATUS.PENDING) order.paymentStatus = PAYMENT_STATUS.PAID;
    const points = loyalty.amountToPoints(order.grandTotal);
    order.loyaltyPointsEarned = points;
  }
  if (nextStatus === ORDER_STATUS.CANCELLED) order.cancelledAt = new Date();

  await order.save();

  // Restock + reverse on cancellation
  if (nextStatus === ORDER_STATUS.CANCELLED && previous !== ORDER_STATUS.CANCELLED) {
    await Promise.all(
      order.items.map((li) =>
        Product.updateOne({ _id: li.product }, { $inc: { stock: li.quantity, soldCount: -li.quantity } })
      )
    );
    await OrderItem.updateMany({ order: order._id }, { $set: { orderStatus: ORDER_STATUS.CANCELLED } });
    await Payment.updateOne({ order: order._id }, { $set: { status: PAYMENT_STATUS.REFUNDED } });
    if (order.loyaltyRedeemedPoints > 0) {
      await loyalty.refundLoyaltyDiscount(order.customer, order.loyaltyRedeemedPoints, {
        order,
        description: `Order ${order.orderNumber} cancelled`,
      });
    }
  }

  if (nextStatus === ORDER_STATUS.DELIVERED && previous !== ORDER_STATUS.DELIVERED) {
    await OrderItem.updateMany({ order: order._id }, { $set: { orderStatus: ORDER_STATUS.DELIVERED } });
    if (order.loyaltyPointsEarned > 0) {
      await loyalty.awardPoints(order.customer, order.loyaltyPointsEarned, {
        order,
        description: `Points earned on order ${order.orderNumber}`,
      });
      await loyalty.notifyLoyalty(order.customer, order.loyaltyPointsEarned);
    }
  } else {
    await OrderItem.updateMany({ order: order._id }, { $set: { orderStatus: nextStatus } });
  }

  await createNotification({
    user: order.customer,
    role: 'customer',
    title: `Order ${nextStatus.replace(/_/g, ' ')}`,
    message: `Your order ${order.orderNumber} is now ${nextStatus.replace(/_/g, ' ')}.`,
    type: NOTIFICATION_TYPES.ORDER,
    link: `/orders/${order._id}`,
    meta: { orderId: order._id, status: nextStatus },
  });

  emitToUser(String(order.customer), 'order:updated', { orderId: order._id, status: nextStatus });
  return order;
};

export default {
  buildOrderDraft,
  placeOrder,
  updateOrderStatus,
};
