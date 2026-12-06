/* eslint-disable no-console */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Payment from '../models/Payment.js';
import Review from '../models/Review.js';
import ReturnRequest from '../models/ReturnRequest.js';
import Notification from '../models/Notification.js';
import LoyaltyTransaction from '../models/LoyaltyTransaction.js';
import AIRecommendation from '../models/AIRecommendation.js';
import { ROLES, ORDER_STATUS, RETURN_STATUS, NOTIFICATION_TYPES } from '../config/constants.js';
import * as orderService from '../services/orderService.js';
import * as loyalty from '../services/loyaltyService.js';
import * as aiService from '../services/aiService.js';
import { CATALOG, getShopAssets } from './catalogData.js';

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const OWNERS = [
  { name: 'Aisha Khan', email: 'aisha@technova.com' },
  { name: 'Rohan Mehta', email: 'rohan@urbanthreads.com' },
  { name: 'Priya Nair', email: 'priya@homecraft.com' },
  { name: 'Vikram Singh', email: 'vikram@sportzone.com' },
  { name: 'Neha Gupta', email: 'neha@glowup.com' },
];

const SHOP_DEFS = [
  { name: 'TechNova Electronics', category: 'Electronics', floor: 'Ground Floor', unitNumber: 'G-12', locationTag: 'Near main atrium', ownerIndex: 0, description: 'Latest gadgets, audio and smart devices with expert guidance.' },
  { name: 'UrbanThreads Fashion', category: 'Fashion', floor: 'First Floor', unitNumber: 'F-08', locationTag: 'Opposite food court', ownerIndex: 1, description: 'Trend-forward apparel and accessories for every occasion.' },
  { name: 'HomeCraft Living', category: 'Home & Kitchen', floor: 'First Floor', unitNumber: 'F-21', locationTag: 'Beside kids zone', ownerIndex: 2, description: 'Furniture, décor and kitchen essentials for modern homes.' },
  { name: 'SportZone Athletics', category: 'Sports & Fitness', floor: 'Second Floor', unitNumber: 'S-05', locationTag: 'Next to gym entrance', ownerIndex: 3, description: 'Performance footwear, activewear and fitness gear.' },
  { name: 'GlowUp Beauty', category: 'Beauty & Personal Care', floor: 'Ground Floor', unitNumber: 'G-30', locationTag: 'Near central escalator', ownerIndex: 4, description: 'Skincare, makeup and wellness products from top brands.' },
];

const CUSTOMERS = [
  'Aarav Sharma', 'Diya Patel', 'Kabir Rao', 'Isha Nair', 'Arjun Verma', 'Saanvi Iyer',
  'Rehan Ali', 'Meera Joshi', 'Vivaan Kapoor', 'Ananya Desai', 'Dev Malhotra', 'Tara Bose',
];

const DEMO_ACCOUNTS = [
  { name: 'Mall Administrator', email: 'admin@smartmall.com', password: 'Admin@123', role: ROLES.ADMIN },
  { name: 'Aisha Khan', email: 'aisha@technova.com', password: 'Owner@123', role: ROLES.SHOP_OWNER },
  { name: 'Aarav Sharma', email: 'customer1@example.com', password: 'Customer@123', role: ROLES.CUSTOMER },
];

const REVIEW_TEXTS = [
  { rating: 5, comment: 'Absolutely love this product! Great quality and fast delivery. Highly recommend.', title: 'Excellent purchase' },
  { rating: 4, comment: 'Good value for money. Works as described, would buy again.', title: 'Good product' },
  { rating: 5, comment: 'Amazing quality, exceeded my expectations. The best in this price range.', title: 'Superb' },
  { rating: 3, comment: 'It is okay. Nothing special but does the job. Packaging could be better.', title: 'Average' },
  { rating: 2, comment: 'Disappointed with the quality. It stopped working after a few days.', title: 'Poor quality' },
  { rating: 4, comment: 'Nice design and comfortable. Slightly expensive but worth it.', title: 'Nice buy' },
  { rating: 1, comment: 'Worst experience. Item arrived damaged and support was slow.', title: 'Very disappointed' },
  { rating: 5, comment: 'Perfect fit and lovely colour. Very happy with this purchase!', title: 'Perfect' },
  { rating: 3, comment: 'Decent product. Delivery was a bit late but product is fine.', title: 'Decent' },
  { rating: 5, comment: 'Fantastic! My family loves it. Will definitely order more.', title: 'Fantastic' },
];

const clearCollections = async () => {
  await Promise.all([
    User.deleteMany({}), Shop.deleteMany({}), Product.deleteMany({}), Customer.deleteMany({}),
    Order.deleteMany({}), OrderItem.deleteMany({}), Payment.deleteMany({}), Review.deleteMany({}),
    ReturnRequest.deleteMany({}), Notification.deleteMany({}), LoyaltyTransaction.deleteMany({}),
    AIRecommendation.deleteMany({}),
  ]);
};

const seed = async () => {
  const fresh = process.argv.includes('--fresh');
  await connectDB();
  console.log('\n[seed] Connected to MongoDB');

  const existing = await User.countDocuments();
  if (existing > 0 && !fresh) {
    let created = 0;
    for (const account of DEMO_ACCOUNTS) {
      if (await User.exists({ email: account.email })) continue;
      await User.create(account);
      created += 1;
    }
    console.log(
      created
        ? `[seed] Added ${created} missing demo account${created === 1 ? '' : 's'} without changing existing data.`
        : '[seed] Demo accounts already exist; no data was changed.'
    );
    await disconnectDB();
    return;
  }
  if (fresh) {
    await clearCollections();
    console.log('[seed] Cleared existing collections');
  }

  /* ---------------- Users ---------------- */
  const admin = await User.create({
    name: 'Mall Administrator',
    email: 'admin@smartmall.com',
    password: 'Admin@123',
    role: ROLES.ADMIN,
    phone: '+91 98000 11111',
    avatar: '',
  });

  const ownerDocs = [];
  for (const owner of OWNERS) {
    // eslint-disable-next-line no-await-in-loop
    const doc = await User.create({ ...owner, password: 'Owner@123', role: ROLES.SHOP_OWNER, phone: `+91 98${rand(10000000, 99999999)}`, avatar: '' });
    ownerDocs.push(doc);
  }

  const customerDocs = [];
  for (let i = 0; i < CUSTOMERS.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const doc = await User.create({
      name: CUSTOMERS[i],
      email: `customer${i + 1}@example.com`,
      password: 'Customer@123',
      role: ROLES.CUSTOMER,
      phone: `+91 97${rand(10000000, 99999999)}`,
      avatar: '',
      addresses: [
        {
          label: 'Home',
          line1: `${rand(1, 99)} Palm Residency`,
          line2: `Sector ${rand(1, 30)}`,
          city: pick(['Mumbai', 'Pune', 'Bengaluru']),
          state: 'Maharashtra',
          postalCode: `${rand(400001, 411099)}`,
          country: 'India',
          phone: `+91 97${rand(10000000, 99999999)}`,
          isDefault: true,
        },
      ],
    });
    customerDocs.push(doc);
    // eslint-disable-next-line no-await-in-loop
    await loyalty.getOrCreateCustomer(doc._id);
  }
  console.log(`[seed] Created ${1 + ownerDocs.length + customerDocs.length} users`);

  /* ---------------- Shops ---------------- */
  const shops = [];
  for (const def of SHOP_DEFS) {
    const shopAssets = getShopAssets(def.category);
    // eslint-disable-next-line no-await-in-loop
    const shop = await Shop.create({
      name: def.name,
      description: def.description,
      category: def.category,
      owner: ownerDocs[def.ownerIndex]._id,
      floor: def.floor,
      unitNumber: def.unitNumber,
      locationTag: def.locationTag,
      mallName: 'Grand Smart Mall',
      logo: shopAssets.logo,
      coverImage: shopAssets.coverImage,
      contact: { phone: `+91 99${rand(10000000, 99999999)}`, email: `hello@${def.name.split(' ')[0].toLowerCase()}.com` },
      address: { line1: 'Grand Smart Mall', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', country: 'India' },
      rating: 0,
      status: 'active',
    });
    shops.push({ doc: shop, category: def.category, def });
  }
  console.log(`[seed] Created ${shops.length} shops`);

  /* ---------------- Products ---------------- */
  const products = [];
  for (const { doc: shop, category, def } of shops) {
    const list = CATALOG[category] || [];
    for (const item of list) {
      const stock = Math.random() < 0.18 ? rand(2, 8) : rand(30, 220);
      // eslint-disable-next-line no-await-in-loop
      const product = await Product.create({
        name: item.name,
        description: `${item.name} from ${item.brand}. A premium ${item.type.toLowerCase()} available exclusively at ${def.name}. ${def.description}`,
        shop: shop._id,
        owner: shop.owner,
        category,
        subCategory: item.type,
        brand: item.brand,
        type: item.type,
        color: item.color,
        size: item.size || '',
        material: item.material || '',
        gender: item.gender || 'unisex',
        tags: item.tags || [],
        price: item.price,
        mrp: item.mrp,
        taxPercent: 18,
        discountPercent: Math.round(((item.mrp - item.price) / item.mrp) * 100),
        stock,
        lowStockThreshold: 10,
        images: [item.image],
        saleStatus: item.mrp > item.price ? 'on_sale' : 'not_on_sale',
        isFeatured: Math.random() < 0.25,
      });
      products.push(product);
    }
  }
  console.log(`[seed] Created ${products.length} products`);

  /* ---------------- Orders (through real checkout logic) ---------------- */
  const methods = ['cash', 'card', 'upi', 'net_banking', 'wallet'];
  let orderCount = 0;
  const deliveredOrders = [];
  const allOrders = [];

  for (let i = 0; i < 60; i += 1) {
    const customer = pick(customerDocs);
    const itemCount = rand(1, 3);
    const chosen = [];
    for (let j = 0; j < itemCount; j += 1) {
      const p = pick(products);
      if (!chosen.find((c) => String(c.product) === String(p._id))) {
        chosen.push({ product: p._id, quantity: rand(1, 2) });
      }
    }
    if (!chosen.length) continue;

    try {
      // eslint-disable-next-line no-await-in-loop
      const order = await orderService.placeOrder({
        user: customer,
        payload: {
          items: chosen,
          shippingAddress: customer.addresses?.[0] || {},
          paymentMethod: pick(methods),
          loyaltyPointsToRedeem: Math.random() < 0.15 ? rand(50, 300) : 0,
        },
      });

      const daysBack = rand(0, 58);
      const placedAt = daysAgo(daysBack);

      let finalStatus;
      if (daysBack > 12) finalStatus = ORDER_STATUS.DELIVERED;
      else if (daysBack > 7) finalStatus = pick([ORDER_STATUS.DELIVERED, ORDER_STATUS.SHIPPED, ORDER_STATUS.OUT_FOR_DELIVERY]);
      else if (daysBack > 3) finalStatus = pick([ORDER_STATUS.SHIPPED, ORDER_STATUS.PROCESSING, ORDER_STATUS.CONFIRMED]);
      else finalStatus = pick([ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING]);

      // eslint-disable-next-line no-await-in-loop
      await Order.updateOne({ _id: order._id }, { $set: { placedAt, createdAt: placedAt, updatedAt: placedAt } });
      // eslint-disable-next-line no-await-in-loop
      await OrderItem.updateMany({ order: order._id }, { $set: { orderedAt: placedAt, orderStatus: finalStatus } });
      // eslint-disable-next-line no-await-in-loop
      await Payment.updateOne({ order: order._id }, { $set: { createdAt: placedAt, updatedAt: placedAt, paidAt: placedAt } });

      if (finalStatus !== ORDER_STATUS.PENDING) {
        // eslint-disable-next-line no-await-in-loop
        await orderService.updateOrderStatus(order, finalStatus, { by: admin._id, note: 'Seeded order progression' });
        if (finalStatus === ORDER_STATUS.DELIVERED) deliveredOrders.push(order);
      }
      allOrders.push(order);
      orderCount += 1;
    } catch (err) {
      // skip failed order silently
    }
  }
  console.log(`[seed] Created ${orderCount} orders (${deliveredOrders.length} delivered)`);

  /* ---------------- Returns ---------------- */
  let returnCount = 0;
  const returnStatusPool = [RETURN_STATUS.REQUESTED, RETURN_STATUS.APPROVED, RETURN_STATUS.PICKED_UP, RETURN_STATUS.REFUNDED];
  for (const order of deliveredOrders.slice(0, 14)) {
    const item = order.items[0];
    if (!item) continue;
    const status = pick(returnStatusPool);
    // eslint-disable-next-line no-await-in-loop
    const rr = await ReturnRequest.create({
      order: order._id,
      orderNumber: order.orderNumber,
      orderItemId: item._id,
      product: item.product,
      productName: item.name,
      shop: item.shop,
      customer: order.customer,
      quantity: 1,
      reason: pick(['Damaged / defective item', 'Wrong item delivered', 'Size / fit issue', 'Changed my mind', 'Item does not match description', 'Better price elsewhere', 'Late delivery']),
      description: 'Seeded return request for demonstration purposes.',
      status,
      refundAmount: Math.round((item.lineTotal / item.quantity) * 100) / 100,
      statusHistory: [{ status: RETURN_STATUS.REQUESTED, note: 'Return requested', by: order.customer }],
      processedBy: status !== RETURN_STATUS.REQUESTED ? admin._id : undefined,
      processedAt: status !== RETURN_STATUS.REQUESTED ? new Date() : undefined,
    });
    if (status !== RETURN_STATUS.REQUESTED) {
      rr.statusHistory.push({ status, note: 'Processed during seeding', by: admin._id });
      rr.refundTransactionId = status === RETURN_STATUS.REFUNDED ? `RFD-SEED-${rand(1000, 9999)}` : '';
      // eslint-disable-next-line no-await-in-loop
      await rr.save();
    }
    returnCount += 1;
  }
  console.log(`[seed] Created ${returnCount} return requests`);

  /* ---------------- Reviews ---------------- */
  let reviewCount = 0;
  for (const product of products) {
    const n = rand(0, 4);
    const used = new Set();
    for (let i = 0; i < n; i += 1) {
      const customer = pick(customerDocs);
      if (used.has(String(customer._id))) continue;
      used.add(String(customer._id));
      const tpl = pick(REVIEW_TEXTS);
      const delivered = deliveredOrders.find(
        (o) => String(o.customer) === String(customer._id) && o.items.some((it) => String(it.product) === String(product._id))
      );
      try {
        const review = new Review({
          product: product._id,
          shop: product.shop,
          customer: customer._id,
          customerName: customer.name,
          customerAvatar: customer.avatar,
          order: delivered?._id,
          rating: tpl.rating,
          title: tpl.title,
          comment: tpl.comment,
          isVerifiedPurchase: Boolean(delivered),
        });
        // eslint-disable-next-line no-await-in-loop
        await aiService.enrichReview(review).catch(() => null);
        // eslint-disable-next-line no-await-in-loop
        await review.save();
        reviewCount += 1;
      } catch (err) {
        /* duplicate skip */
      }
    }
    // eslint-disable-next-line no-await-in-loop
    await Review.recalcProductRating(product._id).catch(() => null);
  }
  console.log(`[seed] Created ${reviewCount} reviews`);

  /* ---------------- Notifications (marketing broadcasts) ---------------- */
  const broadcastPayloads = [
    { title: 'Mega Weekend Sale is live!', message: 'Up to 60% off across Electronics and Fashion. Hurry, ends Sunday!', type: NOTIFICATION_TYPES.SALE },
    { title: 'Festive discount unlocked', message: 'Use code SMART10 for an extra 10% off your next order.', type: NOTIFICATION_TYPES.DISCOUNT },
    { title: 'Earn double loyalty points', message: 'Get 2x loyalty points on all Beauty & Personal Care purchases this week.', type: NOTIFICATION_TYPES.LOYALTY },
  ];
  let notifCount = 0;
  for (const cust of customerDocs) {
    for (const p of broadcastPayloads) {
      // eslint-disable-next-line no-await-in-loop
      await Notification.create({ user: cust._id, role: 'customer', ...p, priority: 'medium', icon: p.type === 'sale' ? 'tag' : p.type === 'discount' ? 'percent' : 'award' });
      notifCount += 1;
    }
  }
  await Notification.create({ user: admin._id, role: 'admin', title: 'Welcome to Smart Mall Admin', message: 'Your mall management console is ready. Explore reports and AI insights.', type: NOTIFICATION_TYPES.SYSTEM, priority: 'low', icon: 'bell' });
  console.log(`[seed] Created ${notifCount + 1} marketing notifications`);

  /* ---------------- Loyalty bonus for engagement ---------------- */
  for (const cust of customerDocs.slice(0, 5)) {
    // eslint-disable-next-line no-await-in-loop
    await loyalty.awardPoints(cust._id, rand(200, 1200), { description: 'Welcome bonus (seeded)' }).catch(() => null);
  }

  console.log('\n[seed] ==================== DEMO CREDENTIALS ====================');
  console.log('  Admin      : admin@smartmall.com    / Admin@123');
  console.log('  Shop Owner : aisha@technova.com     / Owner@123');
  console.log('  Customer   : customer1@example.com  / Customer@123');
  console.log('  (also: rohan@urbanthreads.com, priya@homecraft.com, vikram@sportzone.com, neha@glowup.com)');
  console.log('  (customers: customer1..12@example.com / Customer@123)');
  console.log('[seed] =========================================================\n');

  await disconnectDB();
};

seed()
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('[seed] Failed:', err);
    try {
      await disconnectDB();
    } catch (e) { /* ignore */ }
    process.exit(1);
  });
