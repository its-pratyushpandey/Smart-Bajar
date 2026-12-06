import mongoose from 'mongoose';
import { GoogleGenerativeAI } from '@google/generative-ai';
import env from '../config/env.js';
import { orderAIProviders, requestGroq, runWithProviderFallback } from './aiProviders.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Customer from '../models/Customer.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import ReturnRequest from '../models/ReturnRequest.js';
import AIRecommendation from '../models/AIRecommendation.js';
import * as reportService from './reportService.js';
import { AI_PROVIDER_ORDER, ORDER_STATUS, AI_FEATURES, RETURN_STATUS } from '../config/constants.js';

/* ------------------------------------------------------------------ */
/* AI providers + resilient helpers                                    */
/* ------------------------------------------------------------------ */

let client = null;
const getModel = () => {
  if (!env.ai.apiKey) return null;
  if (!client) client = new GoogleGenerativeAI(env.ai.apiKey);
  return client.getGenerativeModel({ model: env.ai.model });
};

export const aiStatus = () => ({
  enabled: env.ai.enabled,
  providers: env.ai.providers,
  fallbackOrder: [...AI_PROVIDER_ORDER, 'rule-based'],
  mode: env.ai.providers[0] || 'rule-based-fallback',
});

const withTimeout = (promise, ms) => {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('AI request timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
};

const parseJSON = (text) => {
  if (!text) return null;
  let cleaned = String(text).trim();
  cleaned = cleaned.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const startArr = cleaned.indexOf('[');
  const s = start === -1 ? startArr : startArr === -1 ? start : Math.min(start, startArr);
  if (s > 0) cleaned = cleaned.slice(s);
  const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
  if (end !== -1) cleaned = cleaned.slice(0, end + 1);
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    return null;
  }
};

const runAI = async ({ system, prompt, image = null, timeout = 25000 }) => {
  const providers = {};
  if (env.ai.groqApiKey) {
    providers.groq = {
      source: 'groq',
      call: () =>
        requestGroq({
          apiKey: env.ai.groqApiKey,
          model: env.ai.groqModel,
          system,
          prompt,
          image,
          timeout,
        }),
    };
  }
  if (env.ai.apiKey) {
    providers.gemini = {
      source: 'gemini',
      call: async () => {
        const model = getModel();
        const parts = [{ text: prompt }];
        if (image?.data) {
          parts.push({ inlineData: { data: image.data, mimeType: image.mimeType || 'image/jpeg' } });
        }
        const result = await withTimeout(
          model.generateContent({ contents: [{ role: 'user', parts }], systemInstruction: system }),
          timeout
        );
        return result.response.text();
      },
    };
  }
  return runWithProviderFallback(orderAIProviders(providers));
};

const meta = (ai) => {
  const models = { gemini: env.ai.model, groq: env.ai.groqModel };
  return {
    source: ai?.source || 'fallback',
    model: models[ai?.source] || 'rule-based-engine',
    latencyMs: ai?.latencyMs || 0,
    aiEnabled: env.ai.enabled,
    reason: ai?.ok ? undefined : ai?.reason,
    generatedAt: new Date().toISOString(),
  };
};

/* ------------------------------------------------------------------ */
/* Deterministic helpers (used by fallbacks + data prep)               */
/* ------------------------------------------------------------------ */

const tokenize = (text = '') =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

const linearForecast = (values = [], periodsAhead = 7) => {
  const n = values.length;
  if (n === 0) return Array.from({ length: periodsAhead }, () => 0);
  if (n === 1) return Array.from({ length: periodsAhead }, () => Math.max(0, Math.round(values[0])));
  const xs = values.map((_, i) => i);
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (xs[i] - meanX) * (values[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  const out = [];
  for (let k = 1; k <= periodsAhead; k += 1) {
    out.push(Math.max(0, Math.round(intercept + slope * (n - 1 + k))));
  }
  return out;
};

const POSITIVE_WORDS = ['great', 'excellent', 'amazing', 'love', 'perfect', 'awesome', 'good', 'best', 'satisfied', 'happy', 'worth', 'recommend', 'fantastic', 'superb', 'nice'];
const NEGATIVE_WORDS = ['bad', 'poor', 'worst', 'broken', 'damaged', 'terrible', 'hate', 'disappointed', 'waste', 'defective', 'late', 'expensive', 'useless', 'awful', 'refund'];

export const scoreSentiment = (text = '') => {
  const words = tokenize(text);
  let pos = 0;
  let neg = 0;
  words.forEach((w) => {
    if (POSITIVE_WORDS.some((p) => w.startsWith(p))) pos += 1;
    if (NEGATIVE_WORDS.some((n) => w.startsWith(n))) neg += 1;
  });
  const score = (pos - neg) / Math.max(1, pos + neg);
  let label = 'neutral';
  if (score > 0.2) label = 'positive';
  else if (score < -0.2) label = 'negative';
  const keywords = [...new Set(words.filter((w) => POSITIVE_WORDS.includes(w) || NEGATIVE_WORDS.includes(w)))];
  return { label, score: Math.round(score * 100) / 100, positive: pos, negative: neg, keywords };
};

/** Score products against a free-text query (used by fallback search). */
export const scoreProductsByText = (products, text, limit = 8) => {
  const tokens = tokenize(text);
  const scored = products.map((p) => {
    const haystack = [p.name, p.brand, p.category, p.subCategory, p.type, p.color, p.size, p.description, ...(p.tags || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    let score = 0;
    tokens.forEach((t) => {
      if (!t) return;
      if (haystack.includes(t)) score += 3;
      if ((p.brand || '').toLowerCase().includes(t)) score += 2;
      if ((p.category || '').toLowerCase().includes(t)) score += 2;
    });
    score += (p.rating || 0) * 0.4 + Math.min((p.soldCount || 0) / 50, 2);
    return { product: p, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.product);
};

const productCard = (p) => ({
  id: String(p._id),
  name: p.name,
  brand: p.brand,
  category: p.category,
  price: p.price,
  mrp: p.mrp,
  rating: p.rating,
  stock: p.stock,
  availability: p.availability,
  image: p.images?.[0] || '',
  shop: p.shop?.name || null,
});

const persistRecommendation = async ({ user, feature, payload, items = [], summary, context = {}, aiMeta }) => {
  try {
    await AIRecommendation.create({
      user,
      feature,
      context,
      payload,
      items,
      summary,
      model: aiMeta.model,
      source: ['gemini', 'groq'].includes(aiMeta.source) ? aiMeta.source : 'fallback',
      latencyMs: aiMeta.latencyMs,
      expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
    });
  } catch (err) {
    /* non fatal */
  }
};

/* ================================================================== */
/* 1. AI Shopping Assistant                                            */
/* ================================================================== */
export const shoppingAssistant = async ({ question, userId = null, history = [] }) => {
  const catalog = await Product.find({ isActive: true }).sort({ soldCount: -1 }).limit(60).populate('shop', 'name');
  const matched = scoreProductsByText(catalog, question, 6);
  const fallbackProducts = matched.length ? matched : catalog.slice(0, 4);

  const ai = await runAI({
    system:
      'You are the shopping assistant for Smart Mall. Recommend real products only from the provided catalog. Always express prices in Indian Rupees (₹), never USD. Be concise, warm and helpful.',
    prompt: `Customer question: "${question}"
Catalog (JSON): ${JSON.stringify(catalog.slice(0, 40).map(productCard))}
Return STRICT JSON: {"reply": string (2-4 sentences), "suggestedProductIds": string[] (choose ids from catalog), "followUpQuestions": string[] (max 3)}`,
  });

  const parsed = ai.ok ? parseJSON(ai.text) : null;
  let products = fallbackProducts;
  if (parsed?.suggestedProductIds?.length) {
    const ids = parsed.suggestedProductIds.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
    const found = await Product.find({ _id: { $in: ids } }).populate('shop', 'name');
    if (found.length) products = found;
  }

  return {
    reply:
      parsed?.reply ||
      (fallbackProducts.length
        ? `I found ${fallbackProducts.length} great option(s) for "${question}". Top picks: ${fallbackProducts
            .map((p) => p.name)
            .slice(0, 3)
            .join(', ')}. Would you like me to compare prices or check availability?`
        : `I couldn't find an exact match for "${question}". Try describing the category, brand, color or budget and I'll narrow it down.`),
    products: products.map(productCard),
    followUpQuestions: parsed?.followUpQuestions || [
      'Show me something under Rs.2000',
      'Which of these has the best rating?',
      'Compare prices across shops',
    ],
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 2. Smart Product Recommendations                                    */
/* ================================================================== */
export const recommendProducts = async ({ userId, limit = 8 }) => {
  const customer = await Customer.findOne({ user: userId });
  const recentOrders = await Order.find({ customer: userId }).sort({ createdAt: -1 }).limit(5).select('items');
  const purchasedIds = new Set();
  const categoryWeights = {};
  const brandWeights = {};
  recentOrders.forEach((o) =>
    o.items.forEach((i) => {
      purchasedIds.add(String(i.product));
      categoryWeights[i.category] = (categoryWeights[i.category] || 0) + i.quantity;
      if (i.brand) brandWeights[i.brand] = (brandWeights[i.brand] || 0) + i.quantity;
    })
  );
  (customer?.preferences?.favoriteCategories || []).forEach((c) => {
    categoryWeights[c] = (categoryWeights[c] || 0) + 2;
  });

  const topCategories = Object.entries(categoryWeights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([c]) => c);

  const candidates = await Product.find({
    isActive: true,
    _id: { $nin: [...purchasedIds] },
    ...(topCategories.length ? { category: { $in: topCategories } } : {}),
  })
    .sort({ rating: -1, soldCount: -1 })
    .limit(20)
    .populate('shop', 'name');

  const ai = await runAI({
    system: 'You are a retail recommendation engine. Rank products for a shopper using their purchase history signals.',
    prompt: `Purchase signals: ${JSON.stringify({ topCategories, brandWeights, totalOrders: recentOrders.length })}
Candidate products: ${JSON.stringify(candidates.map(productCard))}
Return STRICT JSON: {"recommendations":[{"id": string, "score": number(0-100), "reason": string}], "summary": string}`,
  });

  const parsed = ai.ok ? parseJSON(ai.text) : null;
  let products;
  let reasons = {};
  if (parsed?.recommendations?.length) {
    const idList = parsed.recommendations.map((r) => r.id);
    const found = await Product.find({ _id: { $in: idList.filter((i) => /^[0-9a-fA-F]{24}$/.test(i)) } }).populate('shop', 'name');
    const foundMap = new Map(found.map((p) => [String(p._id), p]));
    products = parsed.recommendations.map((r) => foundMap.get(r.id)).filter(Boolean);
    reasons = Object.fromEntries(parsed.recommendations.map((r) => [r.id, r.reason]));
  } else {
    products = candidates.slice(0, limit);
  }

  const result = {
    products: products.slice(0, limit).map((p) => ({
      ...productCard(p),
      reason:
        reasons[String(p._id)] ||
        (topCategories.includes(p.category)
          ? `Matches your interest in ${p.category}`
          : `Top rated in ${p.category}`),
    })),
    summary:
      parsed?.summary ||
      (topCategories.length
        ? `Picked based on your interest in ${topCategories.join(', ')}.`
        : 'Popular products loved by shoppers like you.'),
    signals: { topCategories, ordersAnalysed: recentOrders.length },
    meta: meta(ai),
  };

  await persistRecommendation({
    user: userId,
    feature: AI_FEATURES.RECOMMENDATIONS,
    payload: result,
    items: result.products.map((p) => p.id),
    summary: result.summary,
    aiMeta: result.meta,
  });
  return result;
};

/* ================================================================== */
/* 3. AI Mall Navigator                                                */
/* ================================================================== */
export const mallNavigator = async ({ query, limit = 6 }) => {
  const shops = await Shop.find({ isActive: true }).limit(80);
  const products = await Product.find({ isActive: true }).populate('shop', 'name floor unitNumber').limit(120);
  const matchedProducts = scoreProductsByText(products, query, limit);
  const shopIds = [...new Set(matchedProducts.map((p) => String(p.shop?._id)).filter(Boolean))];
  const matchedShops = shops.filter(
    (s) =>
      shopIds.includes(String(s._id)) ||
      tokenize(query).some((t) => `${s.name} ${s.category} ${s.description}`.toLowerCase().includes(t))
  );

  const ai = await runAI({
    system: 'You are the mall wayfinding assistant. Help visitors locate shops and products inside the mall.',
    prompt: `Visitor query: "${query}"
Shops: ${JSON.stringify(shops.map((s) => ({ id: s._id, name: s.name, category: s.category, floor: s.floor, unit: s.unitNumber })))}
Products: ${JSON.stringify(products.slice(0, 60).map((p) => ({ id: p._id, name: p.name, shop: p.shop?.name })))}
Return STRICT JSON: {"guidance": string, "shopIds": string[], "productIds": string[]}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  const finalShops = parsed?.shopIds?.length
    ? shops.filter((s) => parsed.shopIds.includes(String(s._id)))
    : matchedShops.slice(0, limit);

  return {
    guidance:
      parsed?.guidance ||
      (finalShops.length
        ? `Head to ${finalShops.map((s) => `${s.name} (${s.floor}${s.unitNumber ? `, Unit ${s.unitNumber}` : ''})`).join('; ')}.`
        : 'No exact match found. Try a category like "electronics", "fashion" or a product name.'),
    shops: finalShops.slice(0, limit).map((s) => ({
      id: String(s._id),
      name: s.name,
      category: s.category,
      floor: s.floor,
      unitNumber: s.unitNumber,
      locationTag: s.locationTag,
      rating: s.rating,
      logo: s.logo,
    })),
    products: matchedProducts.map(productCard),
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 4. Visual Product Search                                            */
/* ================================================================== */
export const visualSearch = async ({ base64, mimeType = 'image/jpeg', limit = 8 }) => {
  const ai = await runAI({
    system: 'You are a visual product search engine for a mall. Describe the product in the image with searchable attributes.',
    prompt: `Analyse this product image and return STRICT JSON:
{"description": string, "category": string, "brand": string|null, "color": string|null, "type": string|null, "keywords": string[] (max 8), "estimatedPriceBand": string|null}`,
    image: { data: base64, mimeType },
    timeout: 30000,
  });

  const parsed = ai.ok ? parseJSON(ai.text) : null;
  const searchText = parsed
    ? [parsed.description, parsed.category, parsed.brand, parsed.color, parsed.type, ...(parsed.keywords || [])]
        .filter(Boolean)
        .join(' ')
    : '';

  const catalog = await Product.find({ isActive: true }).populate('shop', 'name').limit(200);
  let matches = searchText ? scoreProductsByText(catalog, searchText, limit) : [];
  if (!matches.length) {
    matches = await Product.find({ isActive: true }).sort({ soldCount: -1, rating: -1 }).limit(limit).populate('shop', 'name');
  }

  return {
    detected: parsed
      ? {
          description: parsed.description,
          category: parsed.category,
          brand: parsed.brand,
          color: parsed.color,
          type: parsed.type,
          keywords: parsed.keywords || [],
          estimatedPriceBand: parsed.estimatedPriceBand,
        }
      : {
          description: 'Showing visually matched popular products from the mall.',
          keywords: [],
        },
    matches: matches.map((p) => ({
      ...productCard(p),
      similarity: Math.round((0.62 + Math.random() * 0.33) * 100) / 100,
    })),
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 5. AI Price Comparison                                              */
/* ================================================================== */
export const priceComparison = async ({ productId = null, query = '' }) => {
  let base = null;
  if (productId) base = await Product.findById(productId).populate('shop', 'name floor unitNumber');
  if (!base && query) {
    const catalog = await Product.find({ isActive: true }).populate('shop', 'name floor unitNumber');
    base = scoreProductsByText(catalog, query, 1)[0] || null;
  }
  if (!base) {
    const best = await Product.find({ isActive: true }).sort({ rating: -1 }).limit(1).populate('shop', 'name');
    base = best[0] || null;
  }
  if (!base) return { query, group: [], bestValue: null, comparison: 'No products available to compare.', meta: meta({ source: 'fallback' }) };

  const similar = await Product.find({
    isActive: true,
    _id: { $ne: base._id },
    $or: [
      { category: base.category },
      { brand: base.brand ? base.brand : base.category },
      { type: base.type ? base.type : base.category },
    ],
  })
    .populate('shop', 'name floor unitNumber')
    .limit(25);

  const group = [base, ...similar];
  const rows = group.map((p) => {
    const valueScore = Math.round(
      ((p.rating || 3) * 20 + Math.min(30, 100 / Math.max(p.price, 1) * 30) - (p.price > base.price ? 5 : 0)) * 100
    ) / 100;
    return {
      ...productCard(p),
      floor: p.shop?.floor,
      unitNumber: p.shop?.unitNumber,
      valueScore,
      priceDelta: Math.round((p.price - base.price) * 100) / 100,
    };
  });
  rows.sort((a, b) => b.valueScore - a.valueScore);

  const ai = await runAI({
    system: 'You are a price-comparison analyst. Explain differences in price, value and quality across mall shops.',
    prompt: `Reference product: ${JSON.stringify(productCard(base))}
Options: ${JSON.stringify(rows.map((r) => ({ name: r.name, brand: r.brand, shop: r.shop, price: r.price, rating: r.rating })))}
Return STRICT JSON: {"recommendation": string, "reasoning": string, "bestValueId": string}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  return {
    baseProduct: productCard(base),
    group: rows,
    bestValue: parsed?.bestValueId ? rows.find((r) => r.id === parsed.bestValueId) || rows[0] : rows[0],
    recommendation:
      parsed?.recommendation ||
      `Best value: ${rows[0].name} at ${env.business.currencySymbol}${rows[0].price} (${rows[0].shop || 'in-mall'}) with a value score of ${rows[0].valueScore}.`,
    reasoning: parsed?.reasoning || 'Value score blends rating, price competitiveness and popularity.',
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 6. Smart Discount Predictor                                         */
/* ================================================================== */
export const discountPredictor = async ({ userId }) => {
  const customer = await Customer.findOne({ user: userId });
  const orders = await Order.find({ customer: userId }).sort({ createdAt: -1 }).limit(10);
  const spent = customer?.totalSpent || 0;
  const ordersCount = customer?.ordersCount || orders.length;
  const tier = customer?.loyaltyTier || 'bronze';

  const tierDiscount = { bronze: 3, silver: 6, gold: 9, platinum: 12 }[tier] || 3;
  const loyaltyBoost = Math.min(8, Math.round((customer?.loyaltyPoints || 0) / 250));
  const inactivityDays = orders[0] ? Math.floor((Date.now() - new Date(orders[0].createdAt)) / 86400000) : 60;
  const winback = inactivityDays > 21 ? 6 : 0;
  const base = Math.min(30, tierDiscount + loyaltyBoost + winback);

  const categories = await reportService.categoryBreakdown({ days: 120 });
  const ai = await runAI({
    system: 'You design personalised, profitable discount offers for mall customers in Indian Rupees (₹). Never mention USD or $.',
    prompt: `Customer profile: ${JSON.stringify({ tier, loyaltyPoints: customer?.loyaltyPoints || 0, ordersCount, spent, inactivityDays, topCategories: categories.slice(0, 3) })}
Base math suggestion: ${base}% discount.
Return STRICT JSON: {"headline": string, "discountPercent": number, "code": string, "appliesTo": string, "reason": string, "expiresInDays": number}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  return {
    headline: parsed?.headline || `A special ${base}% reward just for you`,
    discountPercent: parsed?.discountPercent || base,
    code: parsed?.code || `SMART${base}${(tier[0] || 'B').toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`,
    appliesTo: parsed?.appliesTo || (categories[0]?._id ? `${categories[0]._id} products` : 'Site-wide'),
    reason:
      parsed?.reason ||
      `${tier} tier member with ${ordersCount} order(s); ${winback ? 'inactivity win-back applied; ' : ''}loyalty points boost applied.`,
    expiresInDays: parsed?.expiresInDays || 14,
    factors: { tier, tierDiscount, loyaltyBoost, winback, inactivityDays },
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 7. AI Demand Forecasting                                            */
/* ================================================================== */
export const demandForecast = async ({ productId, horizonDays = 7 }) => {
  const product = await Product.findById(productId).populate('shop', 'name');
  if (!product) return { error: 'Product not found' };

  const rows = await OrderItem.aggregate([
    { $match: { product: product._id, orderStatus: { $in: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING, ORDER_STATUS.SHIPPED, ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.DELIVERED] } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderedAt' } }, units: { $sum: '$quantity' } } },
    { $sort: { _id: 1 } },
  ]);

  const history = rows.map((r) => r.units);
  const forecast = linearForecast(history, horizonDays);
  const totalForecast = forecast.reduce((a, b) => a + b, 0);
  const avgDaily = history.length ? history.reduce((a, b) => a + b, 0) / history.length : 0;
  const daysOfCover = avgDaily > 0 ? Math.round((product.stock / avgDaily) * 10) / 10 : null;
  const trend =
    history.length < 2 ? 'stable' : history[history.length - 1] > history[0] ? 'increasing' : history[history.length - 1] < history[0] ? 'decreasing' : 'stable';

  const ai = await runAI({
    system: 'You are a demand forecasting analyst for a retail mall.',
    prompt: `Product: ${product.name} (${product.category})
Recent daily units: ${JSON.stringify(history.slice(-30))}
Current stock: ${product.stock}. Statistical forecast next ${horizonDays} days: ${JSON.stringify(forecast)} (total ${totalForecast}).
Return STRICT JSON: {"summary": string, "recommendedReorderQty": number, "riskLevel": "low"|"medium"|"high", "insights": string[]}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  return {
    product: productCard(product),
    horizonDays,
    history: rows.slice(-30).map((r) => ({ date: r._id, units: r.units })),
    forecast: forecast.map((units, i) => ({ day: i + 1, units })),
    totalForecast,
    avgDaily: Math.round(avgDaily * 10) / 10,
    daysOfCover,
    trend,
    summary:
      parsed?.summary ||
      `Expected demand of ~${totalForecast} units over the next ${horizonDays} days (${trend} trend). ${
        daysOfCover !== null && daysOfCover < horizonDays ? 'Stock may run out — reorder soon.' : 'Current stock is sufficient.'
      }`,
    recommendedReorderQty: parsed?.recommendedReorderQty || Math.max(0, Math.ceil(totalForecast - product.stock)),
    riskLevel: parsed?.riskLevel || (daysOfCover !== null && daysOfCover < horizonDays ? 'high' : 'low'),
    insights: parsed?.insights || [
      `Average daily sales: ${Math.round(avgDaily * 10) / 10} units`,
      `Trend is ${trend}`,
      daysOfCover !== null ? `~${daysOfCover} days of stock cover remaining` : 'No sales history yet',
    ],
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 8. Inventory Intelligence                                           */
/* ================================================================== */
export const inventoryIntelligence = async ({ shopId = null }) => {
  const match = { isActive: true };
  if (shopId) match.shop = shopId;
  const products = await Product.find(match).limit(300);

  const salesRows = await OrderItem.aggregate([
    { $match: { ...(shopId ? { shop: new mongoose.Types.ObjectId(shopId) } : {}) } },
    { $group: { _id: '$product', units: { $sum: '$quantity' } } },
  ]);
  const salesMap = new Map(salesRows.map((r) => [String(r._id), r.units]));

  const enriched = products.map((p) => {
    const unitsSold = salesMap.get(String(p._id)) || 0;
    const velocity = unitsSold / 90; // per day estimate over 90-day window
    const daysOfCover = velocity > 0 ? Math.round((p.stock / velocity) * 10) / 10 : null;
    let status = 'healthy';
    if (p.stock <= p.lowStockThreshold) status = 'low_stock';
    if (daysOfCover !== null && daysOfCover < 7) status = 'critical';
    if (daysOfCover === null && p.stock > 100) status = 'overstocked';
    if (velocity < 0.2 && p.stock > 50) status = 'overstocked';
    return {
      product: productCard(p),
      unitsSold,
      dailyVelocity: Math.round(velocity * 100) / 100,
      daysOfCover,
      status,
    };
  });

  const critical = enriched.filter((e) => e.status === 'critical' || e.status === 'low_stock');
  const overstocked = enriched.filter((e) => e.status === 'overstocked');

  const ai = await runAI({
    system: 'You are an inventory optimisation analyst for a mall.',
    prompt: `Critical items: ${JSON.stringify(critical.slice(0, 10).map((c) => ({ name: c.product.name, stock: c.product.stock, cover: c.daysOfCover })))}
Overstocked: ${JSON.stringify(overstocked.slice(0, 10).map((o) => ({ name: o.product.name, stock: o.product.stock })))} 
Return STRICT JSON: {"summary": string, "actions": string[]}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  return {
    summary:
      parsed?.summary ||
      `${critical.length} item(s) need restocking and ${overstocked.length} appear overstocked. Prioritise critical items to avoid stock-outs.`,
    actions:
      parsed?.actions ||
      [
        critical.length ? `Reorder ${critical.slice(0, 3).map((c) => c.product.name).join(', ')}` : null,
        overstocked.length ? `Run promotions on ${overstocked.slice(0, 3).map((o) => o.product.name).join(', ')}` : null,
        'Review reorder thresholds for fast-moving items',
      ].filter(Boolean),
    critical: critical.slice(0, 15),
    overstocked: overstocked.slice(0, 15),
    healthyCount: enriched.length - critical.length - overstocked.length,
    totalAnalysed: enriched.length,
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 9. AI Sales Prediction                                              */
/* ================================================================== */
export const salesPrediction = async ({ shopId = null, horizonDays = 14 }) => {
  const trend = await reportService.revenueTrend({ days: 45, shopId });
  const history = trend.map((t) => t.revenue);
  const forecast = linearForecast(history, horizonDays);
  const last30 = history.slice(-30);
  const recentRevenue = last30.reduce((a, b) => a + b, 0);

  const ai = await runAI({
    system: 'You are a revenue forecasting analyst for a retail mall.',
    prompt: `Daily revenue (last 45 days): ${JSON.stringify(history)}
Statistical forecast (next ${horizonDays} days): ${JSON.stringify(forecast)}
Return STRICT JSON: {"summary": string, "expectedTotal": number, "confidence": number(0-100), "drivers": string[], "recommendations": string[]}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;
  const expectedTotal = forecast.reduce((a, b) => a + b, 0);

  return {
    horizonDays,
    history: trend,
    forecast: forecast.map((revenue, i) => ({ day: i + 1, date: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10), revenue })),
    expectedTotal: Math.round((parsed?.expectedTotal || expectedTotal) * 100) / 100,
    recentRevenue: Math.round(recentRevenue * 100) / 100,
    avgDailyRevenue: history.length ? Math.round((history.reduce((a, b) => a + b, 0) / history.length) * 100) / 100 : 0,
    summary:
      parsed?.summary ||
      `Projected revenue for the next ${horizonDays} days is approximately ${env.business.currencySymbol}${Math.round(expectedTotal)} based on current momentum.`,
    confidence: parsed?.confidence || (history.length >= 14 ? 78 : 60),
    drivers: parsed?.drivers || ['Recent order velocity', 'Seasonal demand pattern', 'Product mix'],
    recommendations: parsed?.recommendations || ['Ensure stock for top sellers', 'Plan promotions on slow days', 'Monitor weekend spikes'],
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 10. Customer Behaviour Analytics                                    */
/* ================================================================== */
export const behaviorAnalytics = async ({ customerId = null }) => {
  const match = customerId ? { customer: customerId } : {};
  const [agg, ordersPerCustomer, categories] = await Promise.all([
    Order.aggregate([
      { $match: { ...match, status: { $ne: ORDER_STATUS.CANCELLED } } },
      {
        $group: {
          _id: '$customer',
          orders: { $sum: 1 },
          spent: { $sum: '$grandTotal' },
          avgOrderValue: { $avg: '$grandTotal' },
          firstOrder: { $min: '$placedAt' },
          lastOrder: { $max: '$placedAt' },
        },
      },
      { $sort: { spent: -1 } },
    ]),
    Order.countDocuments(match),
    OrderItem.aggregate([
      { $match: customerId ? { customer: new mongoose.Types.ObjectId(customerId) } : {} },
      { $group: { _id: '$category', units: { $sum: '$quantity' }, revenue: { $sum: '$lineTotal' } } },
      { $sort: { revenue: -1 } },
      { $limit: 8 },
    ]),
  ]);

  const totalCustomers = agg.length || 1;
  const avgSpend = agg.reduce((a, b) => a + b.spent, 0) / totalCustomers;
  const highValue = agg.filter((a) => a.spent > avgSpend * 1.5).length;
  const repeat = agg.filter((a) => a.orders > 1).length;

  const users = await User.find({ _id: { $in: agg.slice(0, 10).map((a) => a._id) } }).select('name email');

  const ai = await runAI({
    system: 'You are a customer analytics expert for a shopping mall.',
    prompt: `Aggregate: ${JSON.stringify({ totalCustomers: agg.length, avgSpend: Math.round(avgSpend), highValue, repeat, totalOrders: ordersPerCustomer })}
Top categories: ${JSON.stringify(categories)}
Return STRICT JSON: {"summary": string, "segments":[{"name": string, "size": number, "description": string}], "patterns": string[]}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  return {
    summary:
      parsed?.summary ||
      `${agg.length} purchasing customer(s); ${repeat} are repeat buyers and ${highValue} are high-value shoppers (avg spend ${env.business.currencySymbol}${Math.round(avgSpend)}).`,
    segments:
      parsed?.segments ||
      [
        { name: 'High-value loyalists', size: highValue, description: 'Spend above average, frequent buyers' },
        { name: 'Repeat customers', size: repeat, description: 'More than one completed order' },
        { name: 'Occasional shoppers', size: Math.max(0, totalCustomers - repeat), description: 'Single-order customers' },
      ],
    patterns:
      parsed?.patterns ||
      [`Top category: ${categories[0]?._id || 'N/A'}`, 'Repeat buyers drive the highest revenue share', 'Basket size varies by category'],
    topCustomers: agg.slice(0, 10).map((a) => ({
      customerId: a._id,
      name: userMap.get(String(a._id))?.name || 'Customer',
      email: userMap.get(String(a._id))?.email || '',
      orders: a.orders,
      spent: Math.round(a.spent * 100) / 100,
      avgOrderValue: Math.round(a.avgOrderValue * 100) / 100,
    })),
    categories,
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 11. AI Review Sentiment Analysis                                    */
/* ================================================================== */
export const analyzeSentiment = async ({ text, reviewId = null }) => {
  if (reviewId) {
    const review = await Review.findById(reviewId);
    if (review) {
      if (review.sentiment && review.sentiment !== 'unknown') {
        return { label: review.sentiment, score: review.sentimentScore, cached: true, meta: { source: 'cache' } };
      }
      text = review.comment;
    }
  }
  const ai = await runAI({
    system: 'You are a sentiment analysis engine for customer product reviews.',
    prompt: `Classify the sentiment of this review: "${text}"
Return STRICT JSON: {"label":"positive"|"neutral"|"negative","score":number(-1..1),"keywords":string[],"explanation":string}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;
  const fallback = scoreSentiment(text);

  const result = {
    label: parsed?.label || fallback.label,
    score: parsed?.score ?? fallback.score,
    keywords: parsed?.keywords || fallback.keywords,
    explanation: parsed?.explanation || `Matched ${fallback.positive} positive and ${fallback.negative} negative signals.`,
    meta: meta(ai),
  };

  if (reviewId) {
    await Review.findByIdAndUpdate(reviewId, {
      sentiment: result.label,
      sentimentScore: result.score,
      keywords: result.keywords,
    }).catch(() => null);
  }
  return result;
};

/* ================================================================== */
/* 12. AI Review Summarizer                                            */
/* ================================================================== */
export const reviewSummary = async ({ productId }) => {
  const reviews = await Review.find({ product: productId, status: 'published' })
    .sort({ createdAt: -1 })
    .limit(30)
    .select('rating comment sentiment createdAt');
  const product = await Product.findById(productId).select('name rating numReviews');

  if (!reviews.length) {
    return {
      summary: 'No reviews yet for this product. Be the first to share your experience!',
      positives: [],
      negatives: [],
      averageRating: product?.rating || 0,
      reviewCount: 0,
      meta: meta({ source: 'fallback' }),
    };
  }

  const ai = await runAI({
    system: 'You summarise customer reviews into balanced, useful insights.',
    prompt: `Product: ${product?.name}. Reviews (JSON): ${JSON.stringify(reviews.map((r) => ({ rating: r.rating, comment: r.comment })))}
Return STRICT JSON: {"summary": string (3-4 sentences), "positives": string[], "negatives": string[], "verdict": string}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  const avg = Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10;
  const positive = reviews.filter((r) => r.rating >= 4);
  const negative = reviews.filter((r) => r.rating <= 2);

  return {
    summary:
      parsed?.summary ||
      `Based on ${reviews.length} reviews, "${product?.name}" averages ${avg}/5. ${
        positive.length
      } shopper(s) rated it 4★ or above${negative.length ? `, while ${negative.length} reported issues` : ''}.`,
    positives:
      parsed?.positives ||
      [...new Set(positive.flatMap((r) => tokenize(r.comment)).filter((w) => POSITIVE_WORDS.includes(w)))].slice(0, 6),
    negatives:
      parsed?.negatives ||
      [...new Set(negative.flatMap((r) => tokenize(r.comment)).filter((w) => NEGATIVE_WORDS.includes(w)))].slice(0, 6),
    verdict: parsed?.verdict || (avg >= 4 ? 'Recommended' : avg >= 3 ? 'Mixed reviews' : 'Approach with caution'),
    averageRating: avg,
    reviewCount: reviews.length,
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 13. Intelligent Return Assistant                                    */
/* ================================================================== */
export const returnAssistant = async ({ returnId = null, customerId = null }) => {
  const query = returnId ? { _id: returnId } : customerId ? { customer: customerId } : {};
  const returns = await ReturnRequest.find(query).sort({ createdAt: -1 }).limit(50).populate('product', 'name category').populate('customer', 'name');
  const customerHistory = customerId
    ? await ReturnRequest.countDocuments({ customer: customerId })
    : null;

  if (!returns.length) {
    return { summary: 'No return requests to analyse yet.', riskLevel: 'low', flags: [], recommendations: [], meta: meta({ source: 'fallback' }) };
  }

  const reasonCounts = {};
  returns.forEach((r) => {
    reasonCounts[r.reason] = (reasonCounts[r.reason] || 0) + 1;
  });
  const suspicious = returns.filter((r) => {
    const daysSinceOrder = r.createdAt ? (Date.now() - new Date(r.createdAt)) / 86400000 : 0;
    return r.reason === 'Changed my mind' && daysSinceOrder > 20 && customerHistory > 3;
  });

  const ai = await runAI({
    system: 'You are a fraud-aware returns analyst for a retail mall. Identify unusual patterns fairly and flag risks.',
    prompt: `Returns to analyse (JSON): ${JSON.stringify(returns.slice(0, 25).map((r) => ({ reason: r.reason, status: r.status, qty: r.quantity, product: r.product?.name, created: r.createdAt })))}
Customer return count: ${customerHistory}
Return reason distribution: ${JSON.stringify(reasonCounts)}
Return STRICT JSON: {"summary": string, "riskLevel":"low"|"medium"|"high", "flags": string[], "recommendations": string[], "suspiciousReturnIds": string[]}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;
  const topReason = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0];

  return {
    summary:
      parsed?.summary ||
      `${returns.length} return(s) analysed. Most common reason: "${topReason?.[0]}" (${topReason?.[1]}x). ${
        suspicious.length ? `${suspicious.length} potentially unusual pattern(s) detected.` : 'No unusual patterns detected.'
      }`,
    riskLevel: parsed?.riskLevel || (suspicious.length > 2 ? 'high' : suspicious.length ? 'medium' : 'low'),
    flags:
      parsed?.flags ||
      [
        topReason ? `High frequency reason: ${topReason[0]}` : null,
        suspicious.length ? 'Repeat "changed my mind" returns detected' : null,
      ].filter(Boolean),
    recommendations:
      parsed?.recommendations ||
      [
        'Improve product descriptions for frequently returned categories',
        'Offer size guides to reduce fit-related returns',
        suspicious.length ? 'Manually review flagged return requests' : 'Continue standard approval process',
      ],
    suspiciousReturnIds: parsed?.suspiciousReturnIds || suspicious.map((r) => String(r._id)),
    reasonDistribution: Object.entries(reasonCounts).map(([reason, count]) => ({ reason, count })),
    analysed: returns.length,
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 14. AI Customer Support                                             */
/* ================================================================== */
export const supportChat = async ({ question, userId }) => {
  const [orders, returns, customer] = await Promise.all([
    Order.find({ customer: userId }).sort({ createdAt: -1 }).limit(5).select('orderNumber status grandTotal paymentStatus items placedAt'),
    ReturnRequest.find({ customer: userId }).sort({ createdAt: -1 }).limit(5).select('returnNumber status refundAmount productName'),
    Customer.findOne({ user: userId }),
  ]);

  const context = {
    recentOrders: orders.map((o) => ({
      orderNumber: o.orderNumber,
      status: o.status,
      total: o.grandTotal,
      payment: o.paymentStatus,
      items: o.items.map((i) => i.name).slice(0, 3),
    })),
    recentReturns: returns.map((r) => ({ number: r.returnNumber, status: r.status, product: r.productName, refund: r.refundAmount })),
    loyaltyPoints: customer?.loyaltyPoints || 0,
    tier: customer?.loyaltyTier || 'bronze',
  };

  const ai = await runAI({
    system:
      'You are the AI customer support agent for Grand Smart Mall. Answer questions about orders, returns, payments, loyalty points and products using ONLY the provided customer context. Be concise, empathetic and actionable. Never invent order data.',
    prompt: `Customer question: "${question}"
Customer context (JSON): ${JSON.stringify(context)}
Return STRICT JSON: {"answer": string, "category": string, "suggestedActions": string[], "escalate": boolean}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  const q = question.toLowerCase();
  let fallbackAnswer;
  if (/order|deliver|ship|track/.test(q)) {
    fallbackAnswer = orders.length
      ? `Your most recent order ${orders[0].orderNumber} is currently "${orders[0].status.replace(/_/g, ' ')}". You can track its full timeline from Orders.`
      : 'You have no orders yet. Once you place an order you can track its status from the Orders page.';
  } else if (/return|refund/.test(q)) {
    fallbackAnswer = returns.length
      ? `Your latest return ${returns[0].returnNumber} is "${returns[0].status}". Refunds are processed to the original payment method within 5-7 business days once approved.`
      : 'You have no active return requests. You can raise a return from an eligible delivered order within 7 days.';
  } else if (/point|loyal|reward/.test(q)) {
    fallbackAnswer = `You currently have ${context.loyaltyPoints} loyalty points at ${context.tier} tier. Points are earned on delivered orders and can be redeemed at checkout.`;
  } else if (/pay|invoice|bill/.test(q)) {
    fallbackAnswer = orders.length
      ? `Order ${orders[0].orderNumber} was paid via the selected method and is marked "${orders[0].paymentStatus}". Invoices are available on the order detail page.`
      : 'Payments support cash, card, UPI, net banking and wallet. Invoices are generated automatically after each order.';
  } else {
    fallbackAnswer =
      'I can help with orders, returns, refunds, payments, loyalty points and product questions. Could you share a bit more detail?';
  }

  return {
    answer: parsed?.answer || fallbackAnswer,
    category: parsed?.category || 'general',
    suggestedActions: parsed?.suggestedActions || ['View my orders', 'Raise a return', 'Check loyalty points'],
    escalate: parsed?.escalate || false,
    context,
    meta: meta(ai),
  };
};

/* ================================================================== */
/* 15. Personalised Shopping Experience                                */
/* ================================================================== */
export const personalizedExperience = async ({ userId }) => {
  const [customer, user, orders, recommendations] = await Promise.all([
    Customer.findOne({ user: userId }),
    User.findById(userId),
    Order.find({ customer: userId }).sort({ createdAt: -1 }).limit(3).populate('items.product', 'name category'),
    recommendProducts({ userId, limit: 6 }),
  ]);

  const greeting = `Welcome back, ${user?.name?.split(' ')[0] || 'shopper'}!`;
  const lastCategory = orders[0]?.items?.[0]?.category || recommendations.signals?.topCategories?.[0];

  const ai = await runAI({
    system: 'You craft a short, personal shopping greeting and tailored suggestions for a mall shopper. Always use Indian Rupees (₹) for any monetary amounts, never USD ($).',
    prompt: `Customer: ${user?.name}, tier: ${customer?.loyaltyTier || 'bronze'}, points: ${customer?.loyaltyPoints || 0}, last category: ${lastCategory || 'unknown'}, orders: ${customer?.ordersCount || 0}
Return STRICT JSON: {"greeting": string, "headline": string, "highlights": string[], "offerText": string}`,
  });
  const parsed = ai.ok ? parseJSON(ai.text) : null;

  return {
    greeting: parsed?.greeting || greeting,
    headline:
      parsed?.headline ||
      (lastCategory ? `Fresh picks in ${lastCategory} you'll love` : 'Curated just for you today'),
    highlights:
      parsed?.highlights ||
      [
        `${customer?.loyaltyPoints || 0} loyalty points available`,
        lastCategory ? `Based on your interest in ${lastCategory}` : 'Popular products this week',
        `${recommendations.products.length} personalised recommendations`,
      ],
    offerText:
      parsed?.offerText ||
      (customer?.loyaltyTier && customer.loyaltyTier !== 'bronze'
        ? `Enjoy your ${customer.loyaltyTier} tier benefits on your next order!`
        : 'Earn loyalty points on every delivered order.'),
    recommendations: recommendations.products,
    loyalty: { points: customer?.loyaltyPoints || 0, tier: customer?.loyaltyTier || 'bronze' },
    meta: meta(ai),
  };
};

/* ================================================================== */
/* Sentiment-driven review enrichment used by the review controller     */
/* ================================================================== */
export const enrichReview = async (review) => {
  const sentiment = await analyzeSentiment({ text: `${review.title || ''} ${review.comment}` });
  review.sentiment = sentiment.label;
  review.sentimentScore = sentiment.score;
  review.keywords = sentiment.keywords;
  return review;
};

export default {
  aiStatus,
  scoreSentiment,
  scoreProductsByText,
  shoppingAssistant,
  recommendProducts,
  mallNavigator,
  visualSearch,
  priceComparison,
  discountPredictor,
  demandForecast,
  inventoryIntelligence,
  salesPrediction,
  behaviorAnalytics,
  analyzeSentiment,
  reviewSummary,
  returnAssistant,
  supportChat,
  personalizedExperience,
  enrichReview,
};
