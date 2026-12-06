import { connectDB, disconnectDB } from '../config/db.js';
import env from '../config/env.js';
import {
  NOTIFICATION_TYPES,
  ORDER_STATUS,
  PAYMENT_METHODS,
  RETURN_REASONS,
  RETURN_STATUS,
  ROLES,
} from '../config/constants.js';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import ReturnRequest from '../models/ReturnRequest.js';
import Notification from '../models/Notification.js';
import * as orderService from '../services/orderService.js';
import { CATEGORY_PRODUCTS, DEMO_PRODUCTS, getShopAssets } from './catalogData.js';

const SHOP_NAME = 'TechNova Demo Store';
const ORDER_MARKER = 'smart-mall-demo-data-v1';
const RETURN_MARKER = 'Sample development return request.';
const PORTFOLIO_ORDER_MARKER = 'smart-mall-demo-data-v2';
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const SHOP_FIXTURES = [
  {
    key: 'urban-threads',
    name: 'UrbanThreads Fashion',
    category: 'Fashion',
    ownerName: 'Rohan Mehta',
    ownerEmail: 'rohan@urbanthreads.com',
    floor: 'First Floor',
    unitNumber: 'F-08',
    locationTag: 'Opposite food court',
    description: 'Trend-forward apparel and accessories for every occasion.',
  },
  {
    key: 'home-craft',
    name: 'HomeCraft Living',
    category: 'Home & Kitchen',
    ownerName: 'Priya Nair',
    ownerEmail: 'priya@homecraft.com',
    floor: 'First Floor',
    unitNumber: 'F-21',
    locationTag: 'Beside kids zone',
    description: 'Furniture, decor and kitchen essentials for modern homes.',
  },
  {
    key: 'sport-zone',
    name: 'SportZone Athletics',
    category: 'Sports & Fitness',
    ownerName: 'Vikram Singh',
    ownerEmail: 'vikram@sportzone.com',
    floor: 'Second Floor',
    unitNumber: 'S-05',
    locationTag: 'Next to gym entrance',
    description: 'Performance footwear, activewear and fitness gear.',
  },
  {
    key: 'glow-up',
    name: 'GlowUp Beauty',
    category: 'Beauty & Personal Care',
    ownerName: 'Neha Gupta',
    ownerEmail: 'neha@glowup.com',
    floor: 'Ground Floor',
    unitNumber: 'G-30',
    locationTag: 'Near central escalator',
    description: 'Skincare, makeup and wellness products from trusted brands.',
  },
];

const CUSTOMER_NAMES = [
  'Aarav Sharma',
  'Diya Patel',
  'Kabir Rao',
  'Isha Nair',
  'Arjun Verma',
  'Saanvi Iyer',
  'Rehan Ali',
  'Meera Joshi',
  'Vivaan Kapoor',
  'Ananya Desai',
  'Dev Malhotra',
  'Tara Bose',
];

const CUSTOMER_PREFERENCES = [
  ['Electronics', 'Sports & Fitness'],
  ['Fashion', 'Beauty & Personal Care'],
  ['Home & Kitchen', 'Electronics'],
  ['Sports & Fitness', 'Fashion'],
  ['Beauty & Personal Care', 'Home & Kitchen'],
];

const getDemoUser = async (email, role) => {
  const user = await User.findOne({ email, role, isActive: true });
  if (!user) throw new Error(`Missing active ${role} demo account. Run "npm run seed" first.`);
  return user;
};

const getOrCreateUser = async ({ name, email, role, password, index }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== role || !existing.isActive) {
      throw new Error(`Existing account ${email} is inactive or has a different role; refusing to modify it.`);
    }
    if (existing.avatar?.includes('picsum.photos')) {
      existing.avatar = '';
      await existing.save();
    }
    return { user: existing, created: false };
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    phone: `+91 ${role === ROLES.CUSTOMER ? '97' : '98'}${String(10000000 + index).slice(-8)}`,
    avatar: '',
    ...(role === ROLES.CUSTOMER
      ? {
          addresses: [{
            label: 'Home',
            line1: `${index + 1} Demo Residency`,
            city: ['Mumbai', 'Pune', 'Bengaluru'][index % 3],
            state: 'Maharashtra',
            postalCode: `400${String(index + 1).padStart(3, '0')}`,
            country: 'India',
            phone: `+91 97${String(10000000 + index).slice(-8)}`,
            isDefault: true,
          }],
        }
      : {}),
  });
  return { user, created: true };
};

const getOrCreateShop = async (owner, fixture = null) => {
  const name = fixture?.name || SHOP_NAME;
  const category = fixture?.category || 'Electronics';
  const shopAssets = getShopAssets(category);
  const existing = await Shop.findOne({ name, owner: owner._id });
  if (existing) {
    let dirty = false;
    if (!existing.logo || existing.logo.includes('picsum.photos')) {
      existing.logo = shopAssets.logo;
      dirty = true;
    }
    if (!existing.coverImage || existing.coverImage.includes('picsum.photos')) {
      existing.coverImage = shopAssets.coverImage;
      dirty = true;
    }
    if (dirty) await existing.save();
    return { shop: existing, created: false };
  }

  const shop = await Shop.create({
    name,
    description: fixture?.description || 'Sample electronics shop with seeded inventory and activity for the demo dashboards.',
    category,
    owner: owner._id,
    mallName: 'Grand Smart Mall',
    floor: fixture?.floor || 'Ground Floor',
    unitNumber: fixture?.unitNumber || 'G-D01',
    locationTag: fixture?.locationTag || 'Near the main atrium',
    logo: shopAssets.logo,
    coverImage: shopAssets.coverImage,
    contact: {
      phone: '+91 99000 12345',
      email: fixture ? `hello@${fixture.key}.example` : 'demo@technova.example',
    },
    address: { line1: 'Grand Smart Mall', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', country: 'India' },
    status: 'active',
  });
  return { shop, created: true };
};

const isManagedOrStaleProductImages = (imgs = []) =>
  !imgs.length || imgs.some((u) => u.includes('picsum.photos') || u.startsWith('/images/products/'));

const getOrCreateProducts = async (shop, owner, fixtures = DEMO_PRODUCTS) => {
  const products = [];
  let created = 0;
  for (const [index, fixture] of fixtures.entries()) {
    const { image, ...productFields } = fixture;
    let product = await Product.findOne({ shop: shop._id, name: fixture.name });
    if (!product) {
      product = await Product.create({
        ...productFields,
        category: productFields.category || shop.category,
        description: `${fixture.name}: a demo listing for the Smart Mall development environment.`,
        shop: shop._id,
        owner: owner._id,
        taxPercent: 5,
        discountPercent: Math.round(((fixture.mrp - fixture.price) / fixture.mrp) * 100),
        stock: [3, 8, 18, 45, 95, 160][index % 6],
        lowStockThreshold: 8,
        images: [image],
        isFeatured: index === 0,
      });
      created += 1;
    } else if (isManagedOrStaleProductImages(product.images)) {
      let dirty = false;
      if (product.images.length !== 1 || product.images[0] !== image) {
        product.images = [image];
        dirty = true;
      }
      if (productFields.color && product.color !== productFields.color) {
        product.color = productFields.color;
        dirty = true;
      }
      if (dirty) await product.save();
    }
    products.push(product);
  }
  return { products, created };
};

const getOrCreateCustomerProfiles = async (customers) => {
  let created = 0;
  for (const [index, user] of customers.entries()) {
    let profile = await Customer.findOne({ user: user._id });
    if (!profile) {
      profile = await Customer.create({
        user: user._id,
        loyaltyPoints: 250 + (index * 175),
        lifetimePoints: 250 + (index * 175),
        loyaltyTier: index > 8 ? 'silver' : 'bronze',
        preferences: {
          favoriteCategories: CUSTOMER_PREFERENCES[index % CUSTOMER_PREFERENCES.length],
          favoriteBrands: ['SoundCore', 'UrbanEdge', 'HomeCraft'],
          priceRange: { min: 500, max: 25000 + (index * 5000) },
        },
      });
      created += 1;
    } else if (!profile.preferences?.favoriteCategories?.length) {
      profile.preferences = {
        ...profile.preferences?.toObject?.(),
        favoriteCategories: CUSTOMER_PREFERENCES[index % CUSTOMER_PREFERENCES.length],
        favoriteBrands: ['SoundCore', 'UrbanEdge', 'HomeCraft'],
        priceRange: { min: 500, max: 25000 + (index * 5000) },
      };
      await profile.save();
    }
  }
  return created;
};

const getOrCreateOrders = async ({ admin, customer, products }) => {
  const fixtures = [
    { key: 'delivered', productIndex: 0, status: ORDER_STATUS.DELIVERED, paymentMethod: PAYMENT_METHODS.UPI },
    { key: 'processing', productIndex: 1, status: ORDER_STATUS.PROCESSING, paymentMethod: PAYMENT_METHODS.CARD },
    { key: 'pending', productIndex: 2, status: ORDER_STATUS.PENDING, paymentMethod: PAYMENT_METHODS.CASH },
  ];
  const orders = {};
  let created = 0;

  for (const fixture of fixtures) {
    const marker = `${ORDER_MARKER}:${fixture.key}`;
    let order = await Order.findOne({ customer: customer._id, notes: marker });
    if (!order) {
      order = await orderService.placeOrder({
        user: customer,
        payload: {
          items: [{ product: products[fixture.productIndex]._id, quantity: randomInt(1, 2) }],
          shippingAddress: customer.addresses?.[0] || {
            label: 'Home',
            line1: '1 Demo Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            postalCode: '400001',
            country: 'India',
            phone: customer.phone || '',
          },
          paymentMethod: fixture.paymentMethod,
          notes: marker,
        },
      });
      if (fixture.status !== ORDER_STATUS.PENDING) {
        await orderService.updateOrderStatus(order, fixture.status, {
          by: admin._id,
          note: 'Sample development data.',
        });
      }
      created += 1;
    }
    orders[fixture.key] = order;
  }

  return { orders, created };
};

const getOrCreatePortfolioOrders = async ({ admin, customers, shopEntries }) => {
  const statuses = [
    ORDER_STATUS.PENDING,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.DELIVERED,
  ];
  const paymentMethods = [
    PAYMENT_METHODS.UPI,
    PAYMENT_METHODS.CARD,
    PAYMENT_METHODS.CASH,
    PAYMENT_METHODS.NET_BANKING,
    PAYMENT_METHODS.WALLET,
    PAYMENT_METHODS.UPI,
  ];
  const deliveredOrders = [];
  let created = 0;

  for (const [shopIndex, entry] of shopEntries.entries()) {
    for (let orderIndex = 0; orderIndex < 6; orderIndex += 1) {
      const customer = customers[(shopIndex * 6 + orderIndex) % customers.length];
      const marker = `${PORTFOLIO_ORDER_MARKER}:${entry.fixture.key}:${orderIndex + 1}`;
      let order = await Order.findOne({ customer: customer._id, notes: marker });
      if (!order) {
        order = await orderService.placeOrder({
          user: customer,
          payload: {
            items: [{
              product: entry.products[orderIndex % entry.products.length]._id,
              quantity: orderIndex % 3 === 0 ? 2 : 1,
            }],
            shippingAddress: customer.addresses?.[0] || {
              label: 'Home',
              line1: '1 Demo Street',
              city: 'Mumbai',
              state: 'Maharashtra',
              postalCode: '400001',
              country: 'India',
              phone: customer.phone || '',
            },
            paymentMethod: paymentMethods[orderIndex],
            notes: marker,
          },
        });
        if (statuses[orderIndex] !== ORDER_STATUS.PENDING) {
          await orderService.updateOrderStatus(order, statuses[orderIndex], {
            by: admin._id,
            note: 'Sample development data.',
          });
        }
        created += 1;
      }

      if (order.status === ORDER_STATUS.DELIVERED) deliveredOrders.push({ order, customer, shop: entry.shop });
    }
  }

  return { deliveredOrders, created };
};

const getOrCreatePortfolioReviews = async (deliveredOrders) => {
  const ratings = [5, 4, 3, 2, 5, 4, 1, 5, 3, 4];
  const comments = [
    'Excellent quality and quick delivery. Exactly what I needed.',
    'Good value for money and works just as described.',
    'Decent product overall; the packaging could be improved.',
    'The item did not meet my expectations, but support was helpful.',
    'Great design, comfortable to use, and worth the price.',
    'A reliable everyday product. I would recommend it.',
    'Arrived later than expected and the quality was disappointing.',
    'Very happy with this purchase. I plan to order again.',
    'It does the job, although there is room for improvement.',
    'Nice product and a smooth shopping experience.',
  ];
  let created = 0;

  for (const [index, { order, customer, shop }] of deliveredOrders.entries()) {
    const item = order.items[0];
    if (!item || await Review.exists({ product: item.product, customer: customer._id })) continue;

    await Review.create({
      product: item.product,
      shop: shop._id,
      customer: customer._id,
      customerName: customer.name,
      customerAvatar: customer.avatar,
      order: order._id,
      rating: ratings[index % ratings.length],
      title: ['Excellent purchase', 'Good product', 'Honest feedback', 'Worth considering'][index % 4],
      comment: comments[index % comments.length],
      isVerifiedPurchase: true,
      sentiment: ratings[index % ratings.length] >= 4 ? 'positive' : ratings[index % ratings.length] <= 2 ? 'negative' : 'neutral',
      sentimentScore: ratings[index % ratings.length] >= 4 ? 0.75 : ratings[index % ratings.length] <= 2 ? -0.65 : 0.1,
      keywords: ['quality', 'value', 'delivery'],
      status: index % 5 === 0 ? 'pending' : 'published',
    });
    await Review.recalcProductRating(item.product);
    created += 1;
  }

  return created;
};

const getOrCreatePortfolioReturns = async (deliveredOrders, admin) => {
  const returnStatuses = [
    RETURN_STATUS.REQUESTED,
    RETURN_STATUS.APPROVED,
    RETURN_STATUS.PICKED_UP,
    RETURN_STATUS.REFUND_INITIATED,
    RETURN_STATUS.COMPLETED,
  ];
  let created = 0;

  for (const [index, { order, customer, shop }] of deliveredOrders.entries()) {
    if (index % 2 !== 0) continue;
    const item = order.items[0];
    if (!item) continue;
    const marker = `${PORTFOLIO_ORDER_MARKER}:return:${order._id}`;
    if (await ReturnRequest.exists({ order: order._id, description: marker })) continue;

    const status = returnStatuses[(index / 2) % returnStatuses.length];
    await ReturnRequest.create({
      order: order._id,
      orderNumber: order.orderNumber,
      orderItemId: item._id,
      product: item.product,
      productName: item.name,
      shop: shop._id,
      customer: customer._id,
      quantity: 1,
      reason: RETURN_REASONS[index % RETURN_REASONS.length],
      description: marker,
      status,
      statusHistory: [{ status, note: 'Sample development return data.', by: customer._id }],
      refundAmount: item.lineTotal,
      processedBy: status === RETURN_STATUS.REQUESTED ? undefined : admin._id,
    });
    created += 1;
  }

  return created;
};

const getOrCreateNotifications = async ({ admin, owners, customers }) => {
  const recipients = [
    { user: admin, role: ROLES.ADMIN, messages: ['Review mall activity', 'Demo analytics are ready'] },
    ...owners.map((user) => ({ user, role: ROLES.SHOP_OWNER, messages: ['Inventory needs attention', 'New customer order received'] })),
    ...customers.map((user) => (    { user, role: ROLES.CUSTOMER, messages: ['Your demo order is being processed', 'Explore this week\'s mall offers'] })),
  ];
  let created = 0;

  for (const { user, role, messages } of recipients) {
    for (const [index, message] of messages.entries()) {
      const demoSeedKey = `smart-mall-demo-notification:${user._id}:${index + 1}`;
      if (await Notification.exists({ user: user._id, 'meta.demoSeedKey': demoSeedKey })) continue;
      await Notification.create({
        user: user._id,
        role,
        title: index === 0 ? 'Smart Mall demo update' : 'A new demo activity is ready',
        message,
        type: index === 0 ? NOTIFICATION_TYPES.SYSTEM : NOTIFICATION_TYPES.ORDER,
        priority: index === 0 ? 'medium' : 'low',
        meta: { demoSeedKey },
      });
      created += 1;
    }
  }

  return created;
};

const seedDemoData = async () => {
  if (env.isProd) throw new Error('Refusing to add demo data in production.');

  await connectDB();
  try {
    const [admin, primaryOwner, primaryCustomer] = await Promise.all([
      getDemoUser('admin@smartmall.com', ROLES.ADMIN),
      getDemoUser('aisha@technova.com', ROLES.SHOP_OWNER),
      getDemoUser('customer1@example.com', ROLES.CUSTOMER),
    ]);

    const owners = [primaryOwner];
    let usersCreated = 0;
    for (const [index, fixture] of SHOP_FIXTURES.entries()) {
      const { user, created } = await getOrCreateUser({
        name: fixture.ownerName,
        email: fixture.ownerEmail,
        role: ROLES.SHOP_OWNER,
        password: 'Owner@123',
        index: index + 1,
      });
      owners.push(user);
      if (created) usersCreated += 1;
    }

    const customers = [primaryCustomer];
    for (let index = 1; index < CUSTOMER_NAMES.length; index += 1) {
      const { user, created } = await getOrCreateUser({
        name: CUSTOMER_NAMES[index],
        email: `customer${index + 1}@example.com`,
        role: ROLES.CUSTOMER,
        password: 'Customer@123',
        index,
      });
      customers.push(user);
      if (created) usersCreated += 1;
    }
    const customerProfilesCreated = await getOrCreateCustomerProfiles(customers);

    const primaryShopFixture = {
      key: 'technova',
      name: SHOP_NAME,
      category: 'Electronics',
      floor: 'Ground Floor',
      unitNumber: 'G-D01',
      locationTag: 'Near the main atrium',
    };
    const { shop: primaryShop, created: primaryShopCreated } = await getOrCreateShop(primaryOwner);
    const { products: primaryProducts, created: primaryProductsCreated } =
      await getOrCreateProducts(primaryShop, primaryOwner);
    const shopEntries = [{
      fixture: primaryShopFixture,
      shop: primaryShop,
      owner: primaryOwner,
      products: primaryProducts,
    }];
    let shopsCreated = primaryShopCreated ? 1 : 0;
    let productsCreated = primaryProductsCreated;

    for (const [index, fixture] of SHOP_FIXTURES.entries()) {
      const owner = owners[index + 1];
      const { shop, created: shopCreated } = await getOrCreateShop(owner, fixture);
      const { products, created: createdProducts } =
        await getOrCreateProducts(shop, owner, CATEGORY_PRODUCTS[fixture.category]);
      shopEntries.push({ fixture, shop, owner, products });
      if (shopCreated) shopsCreated += 1;
      productsCreated += createdProducts;
    }

    const { orders: originalOrders, created: originalOrdersCreated } =
      await getOrCreateOrders({ admin, customer: primaryCustomer, products: primaryProducts });
    const {
      deliveredOrders,
      created: portfolioOrdersCreated,
    } = await getOrCreatePortfolioOrders({ admin, customers, shopEntries });

    let originalReviewsCreated = 0;
    if (!(await Review.exists({ product: primaryProducts[0]._id, customer: primaryCustomer._id }))) {
      await Review.create({
        product: primaryProducts[0]._id,
        shop: primaryShop._id,
        customer: primaryCustomer._id,
        customerName: primaryCustomer.name,
        customerAvatar: primaryCustomer.avatar,
        order: originalOrders.delivered._id,
        rating: 5,
        title: 'Great sound for the price',
        comment: 'Clear sound, comfortable fit, and easy to pair. Great value for everyday use.',
        isVerifiedPurchase: true,
        sentiment: 'positive',
        sentimentScore: 0.9,
        keywords: ['clear sound', 'comfortable', 'great value'],
        status: 'published',
      });
      await Review.recalcProductRating(primaryProducts[0]._id);
      originalReviewsCreated += 1;
    }

    let originalReturnsCreated = 0;
    const deliveredItem = originalOrders.delivered.items[0];
    if (
      deliveredItem &&
      !(await ReturnRequest.exists({ order: originalOrders.delivered._id, description: RETURN_MARKER }))
    ) {
      await ReturnRequest.create({
        order: originalOrders.delivered._id,
        orderNumber: originalOrders.delivered.orderNumber,
        orderItemId: deliveredItem._id,
        product: deliveredItem.product,
        productName: deliveredItem.name,
        shop: primaryShop._id,
        customer: primaryCustomer._id,
        quantity: 1,
        reason: RETURN_REASONS[4],
        description: RETURN_MARKER,
        status: RETURN_STATUS.REQUESTED,
        statusHistory: [{ status: RETURN_STATUS.REQUESTED, note: 'Sample development request.', by: primaryCustomer._id }],
        refundAmount: deliveredItem.lineTotal,
      });
      originalReturnsCreated += 1;
    }

    const portfolioReviewsCreated = await getOrCreatePortfolioReviews(deliveredOrders);
    const portfolioReturnsCreated = await getOrCreatePortfolioReturns(deliveredOrders, admin);
    const notificationsCreated = await getOrCreateNotifications({ admin, owners, customers });

    console.log(
      `[demo-seed] Complete. Created ${usersCreated} users, ${customerProfilesCreated} customer profiles, ` +
        `${shopsCreated} shops, ${productsCreated} products, ${originalOrdersCreated + portfolioOrdersCreated} orders, ` +
        `${originalReviewsCreated + portfolioReviewsCreated} reviews, ` +
        `${originalReturnsCreated + portfolioReturnsCreated} return requests, and ${notificationsCreated} notifications.`
    );
    console.log('[demo-seed] Demo accounts: admin@smartmall.com, aisha@technova.com, customer1@example.com.');
    console.log('[demo-seed] Existing records were retained; rerunning this command will not duplicate demo records.');
  } finally {
    await disconnectDB();
  }
};

seedDemoData().catch((error) => {
  console.error('[demo-seed] Failed:', error);
  process.exitCode = 1;
});
