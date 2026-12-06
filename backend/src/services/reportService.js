import mongoose from 'mongoose';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Customer from '../models/Customer.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import ReturnRequest from '../models/ReturnRequest.js';
import { ORDER_STATUS, PAYMENT_STATUS, LOW_STOCK_THRESHOLD } from '../config/constants.js';

const REVENUE_STATUSES = [
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.OUT_FOR_DELIVERY,
  ORDER_STATUS.DELIVERED,
];

const daysAgo = (n) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
};

export const revenueTrend = async ({ days = 30, shopId = null } = {}) => {
  const match = {
    status: { $in: REVENUE_STATUSES },
    placedAt: { $gte: daysAgo(days - 1) },
  };
  if (shopId) match.shops = new mongoose.Types.ObjectId(shopId);

  const rows = await Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$placedAt' } },
        revenue: { $sum: '$grandTotal' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const map = new Map(rows.map((r) => [r._id, r]));
  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = daysAgo(i);
    const key = d.toISOString().slice(0, 10);
    const row = map.get(key);
    series.push({ date: key, revenue: row?.revenue || 0, orders: row?.orders || 0 });
  }
  return series;
};

export const topProducts = async ({ limit = 8, shopId = null, days = 90 } = {}) => {
  const match = { orderStatus: { $in: REVENUE_STATUSES }, orderedAt: { $gte: daysAgo(days) } };
  if (shopId) match.shop = new mongoose.Types.ObjectId(shopId);
  return OrderItem.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$product',
        name: { $first: '$name' },
        brand: { $first: '$brand' },
        category: { $first: '$category' },
        unitsSold: { $sum: '$quantity' },
        revenue: { $sum: '$lineTotal' },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: limit },
  ]);
};

export const categoryBreakdown = async ({ shopId = null, days = 90 } = {}) => {
  const match = { orderStatus: { $in: REVENUE_STATUSES }, orderedAt: { $gte: daysAgo(days) } };
  if (shopId) match.shop = new mongoose.Types.ObjectId(shopId);
  return OrderItem.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$category',
        revenue: { $sum: '$lineTotal' },
        units: { $sum: '$quantity' },
      },
    },
    { $sort: { revenue: -1 } },
  ]);
};

export const shopPerformance = async ({ days = 90 } = {}) => {
  const items = await OrderItem.aggregate([
    { $match: { orderStatus: { $in: REVENUE_STATUSES }, orderedAt: { $gte: daysAgo(days) } } },
    {
      $group: {
        _id: '$shop',
        revenue: { $sum: '$lineTotal' },
        units: { $sum: '$quantity' },
        orders: { $addToSet: '$order' },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: 20 },
  ]);
  const shops = await Shop.find({ _id: { $in: items.map((i) => i._id) } }).select('name category floor unitNumber');
  const shopMap = new Map(shops.map((s) => [String(s._id), s]));
  return items.map((i) => ({
    shopId: i._id,
    name: shopMap.get(String(i._id))?.name || 'Unknown shop',
    category: shopMap.get(String(i._id))?.category || '',
    floor: shopMap.get(String(i._id))?.floor || '',
    revenue: i.revenue,
    units: i.units,
    orders: i.orders.length,
  }));
};

export const orderStatusBreakdown = async ({ shopId = null } = {}) => {
  const match = {};
  if (shopId) match.shops = new mongoose.Types.ObjectId(shopId);
  return Order.aggregate([
    { $match: match },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
};

export const paymentMethodBreakdown = async ({ shopId = null, days = 90 } = {}) => {
  const match = { placedAt: { $gte: daysAgo(days) }, status: { $in: REVENUE_STATUSES } };
  if (shopId) match.shops = new mongoose.Types.ObjectId(shopId);
  return Order.aggregate([
    { $match: match },
    { $group: { _id: '$paymentMethod', count: { $sum: 1 }, revenue: { $sum: '$grandTotal' } } },
  ]);
};

export const lowStockProducts = async ({ shopId = null, limit = 20 } = {}) => {
  const match = { isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } };
  if (shopId) match.shop = new mongoose.Types.ObjectId(shopId);
  return Product.find(match)
    .sort({ stock: 1 })
    .limit(limit)
    .populate('shop', 'name')
    .select('name stock lowStockThreshold price images category shop sku');
};

export const inventorySummary = async ({ shopId = null } = {}) => {
  const match = { isActive: true };
  if (shopId) match.shop = new mongoose.Types.ObjectId(shopId);
  const rows = await Product.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalStock: { $sum: '$stock' },
        inventoryValue: { $sum: { $multiply: ['$stock', '$price'] } },
        outOfStock: { $sum: { $cond: [{ $lte: ['$stock', 0] }, 1, 0] } },
        lowStock: {
          $sum: {
            $cond: [
              { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);
  return (
    rows[0] || { totalProducts: 0, totalStock: 0, inventoryValue: 0, outOfStock: 0, lowStock: 0 }
  );
};

export const customerActivity = async ({ days = 30, limit = 10 } = {}) => {
  const activeCustomers = await Order.aggregate([
    { $match: { placedAt: { $gte: daysAgo(days) } } },
    { $group: { _id: '$customer', orders: { $sum: 1 }, spent: { $sum: '$grandTotal' } } },
    { $sort: { spent: -1 } },
    { $limit: limit },
  ]);
  const users = await User.find({ _id: { $in: activeCustomers.map((c) => c._id) } }).select('name email');
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  return activeCustomers.map((c) => ({
    customerId: c._id,
    name: userMap.get(String(c._id))?.name || 'Customer',
    email: userMap.get(String(c._id))?.email || '',
    orders: c.orders,
    spent: c.spent,
  }));
};

export const dashboardSummary = async ({ shopId = null, days = 30 } = {}) => {
  const orderMatch = { placedAt: { $gte: daysAgo(days) } };
  if (shopId) orderMatch.shops = new mongoose.Types.ObjectId(shopId);

  const [allTime, recent, revenueRows, customers, inventory, returns, reviews] = await Promise.all([
    Order.aggregate([
      { $match: shopId ? { shops: new mongoose.Types.ObjectId(shopId) } : {} },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $in: ['$status', REVENUE_STATUSES] }, '$grandTotal', 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.PENDING] }, 1, 0] } },
        },
      },
    ]),
    Order.countDocuments(orderMatch),
    revenueTrend({ days, shopId }),
    Customer.countDocuments(),
    inventorySummary({ shopId }),
    ReturnRequest.aggregate([
      { $match: shopId ? { shop: new mongoose.Types.ObjectId(shopId) } : {} },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: shopId ? { shop: new mongoose.Types.ObjectId(shopId) } : {} },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  const totals = allTime[0] || { orders: 0, revenue: 0, pending: 0 };
  const totalRevenue = revenueRows.reduce((a, r) => a + r.revenue, 0);
  const avgOrderValue = totals.orders ? Math.round((totals.revenue / totals.orders) * 100) / 100 : 0;

  const returnMap = {};
  returns.forEach((r) => {
    returnMap[r._id] = r.count;
  });

  return {
    kpis: {
      totalRevenue: Math.round(totals.revenue * 100) / 100,
      periodRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders: totals.orders,
      periodOrders: recent,
      pendingOrders: totals.pending,
      avgOrderValue,
      totalCustomers: customers,
      inventoryValue: Math.round(inventory.inventoryValue * 100) / 100,
      lowStock: inventory.lowStock,
      outOfStock: inventory.outOfStock,
      totalProducts: inventory.totalProducts,
      returns: returns.reduce((a, r) => a + r.count, 0),
      pendingReturns: returnMap.requested || 0,
      avgRating: reviews[0] ? Math.round(reviews[0].avg * 10) / 10 : 0,
      totalReviews: reviews[0]?.count || 0,
    },
    revenueTrend: revenueRows,
    orderStatus: await orderStatusBreakdown({ shopId }),
    paymentMethods: await paymentMethodBreakdown({ shopId, days }),
    categories: await categoryBreakdown({ shopId, days }),
    topProducts: await topProducts({ shopId, limit: 5, days }),
  };
};

export default {
  revenueTrend,
  topProducts,
  categoryBreakdown,
  shopPerformance,
  orderStatusBreakdown,
  paymentMethodBreakdown,
  lowStockProducts,
  inventorySummary,
  customerActivity,
  dashboardSummary,
};
