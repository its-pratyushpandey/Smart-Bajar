import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ROLES, AI_FEATURES } from '../config/constants.js';
import * as aiService from '../services/aiService.js';

const resolveShopId = async (req) => {
  if (req.user.role === ROLES.SHOP_OWNER) {
    const shop = await Shop.findOne({ owner: req.user._id }).select('_id');
    return shop?._id || null;
  }
  return req.body.shopId || req.query.shopId || null;
};

export const status = asyncHandler(async (_req, res) => sendSuccess(res, aiService.aiStatus()));

export const featureIndex = asyncHandler(async (_req, res) =>
  sendSuccess(res, [
    { key: AI_FEATURES.SHOPPING_ASSISTANT, title: 'AI Shopping Assistant', description: 'Conversational product recommendations', roles: ['customer'] },
    { key: AI_FEATURES.RECOMMENDATIONS, title: 'Smart Recommendations', description: 'Personalised picks from your history', roles: ['customer'] },
    { key: AI_FEATURES.MALL_NAVIGATOR, title: 'Mall Navigator', description: 'Find shops & products in the mall', roles: ['customer'] },
    { key: AI_FEATURES.VISUAL_SEARCH, title: 'Visual Product Search', description: 'Search products using an image', roles: ['customer'] },
    { key: AI_FEATURES.PRICE_COMPARISON, title: 'AI Price Comparison', description: 'Compare price & value across shops', roles: ['customer', 'shop_owner', 'admin'] },
    { key: AI_FEATURES.DISCOUNT_PREDICTOR, title: 'Smart Discount Predictor', description: 'Personalised discount offers', roles: ['customer'] },
    { key: AI_FEATURES.DEMAND_FORECAST, title: 'Demand Forecasting', description: 'Predict product demand', roles: ['shop_owner', 'admin'] },
    { key: AI_FEATURES.INVENTORY_INTELLIGENCE, title: 'Inventory Intelligence', description: 'Detect shortages & overstock', roles: ['shop_owner', 'admin'] },
    { key: AI_FEATURES.SALES_PREDICTION, title: 'Sales Prediction', description: 'Forecast shop & mall revenue', roles: ['shop_owner', 'admin'] },
    { key: AI_FEATURES.BEHAVIOR_ANALYTICS, title: 'Customer Behaviour Analytics', description: 'Discover buying patterns', roles: ['admin', 'shop_owner'] },
    { key: AI_FEATURES.SENTIMENT_ANALYSIS, title: 'Review Sentiment Analysis', description: 'Classify review sentiment', roles: ['customer', 'shop_owner', 'admin'] },
    { key: AI_FEATURES.REVIEW_SUMMARY, title: 'Review Summariser', description: 'Concise review summaries', roles: ['customer', 'shop_owner', 'admin'] },
    { key: AI_FEATURES.RETURN_ASSISTANT, title: 'Intelligent Return Assistant', description: 'Analyse return reasons & patterns', roles: ['shop_owner', 'admin'] },
    { key: AI_FEATURES.SUPPORT_CHAT, title: 'AI Customer Support', description: 'Answer order/return/payment questions', roles: ['customer'] },
    { key: AI_FEATURES.PERSONALIZED_EXPERIENCE, title: 'Personalised Experience', description: 'Tailored shopping suggestions', roles: ['customer'] },
  ])
);

export const assistant = asyncHandler(async (req, res) => {
  const { question, history = [] } = req.body;
  if (!question) throw ApiError.badRequest('A question is required.');
  const result = await aiService.shoppingAssistant({ question, userId: req.user?._id || null, history });
  return sendSuccess(res, result);
});

export const recommendations = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 8;
  const result = await aiService.recommendProducts({ userId: req.user._id, limit });
  return sendSuccess(res, result);
});

export const navigator = asyncHandler(async (req, res) => {
  const query = req.query.q || req.body.query;
  if (!query) throw ApiError.badRequest('A search query is required.');
  const result = await aiService.mallNavigator({ query });
  return sendSuccess(res, result);
});

export const visual = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Please upload an image.');
  const base64 = req.file.buffer.toString('base64');
  const result = await aiService.visualSearch({ base64, mimeType: req.file.mimetype });
  return sendSuccess(res, result);
});

export const priceComparison = asyncHandler(async (req, res) => {
  const { productId, query } = { ...req.query, ...req.body };
  const result = await aiService.priceComparison({ productId, query });
  return sendSuccess(res, result);
});

export const discounts = asyncHandler(async (req, res) => {
  const result = await aiService.discountPredictor({ userId: req.user._id });
  return sendSuccess(res, result);
});

export const demand = asyncHandler(async (req, res) => {
  const { productId } = { ...req.query, ...req.body };
  if (!productId) throw ApiError.badRequest('productId is required.');
  const result = await aiService.demandForecast({ productId, horizonDays: Number(req.query.days) || 7 });
  if (result.error) throw ApiError.notFound(result.error);
  return sendSuccess(res, result);
});

export const inventoryIntelligence = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const result = await aiService.inventoryIntelligence({ shopId });
  return sendSuccess(res, result);
});

export const salesForecast = asyncHandler(async (req, res) => {
  const shopId = await resolveShopId(req);
  const result = await aiService.salesPrediction({ shopId, horizonDays: Number(req.query.days) || 14 });
  return sendSuccess(res, result);
});

export const behavior = asyncHandler(async (req, res) => {
  const customerId = req.user.role === ROLES.CUSTOMER ? req.user._id : req.query.customerId || null;
  const result = await aiService.behaviorAnalytics({ customerId });
  return sendSuccess(res, result);
});

export const sentiment = asyncHandler(async (req, res) => {
  const { text, reviewId } = req.body;
  if (!text && !reviewId) throw ApiError.badRequest('Provide text or reviewId.');
  const result = await aiService.analyzeSentiment({ text, reviewId });
  return sendSuccess(res, result);
});

export const reviewSummary = asyncHandler(async (req, res) => {
  const productId = req.params.productId || req.query.productId;
  if (!productId) throw ApiError.badRequest('productId is required.');
  const result = await aiService.reviewSummary({ productId });
  return sendSuccess(res, result);
});

export const returns = asyncHandler(async (req, res) => {
  const result = await aiService.returnAssistant({
    returnId: req.query.returnId || null,
    customerId: req.user.role === ROLES.CUSTOMER ? req.user._id : req.query.customerId || null,
  });
  return sendSuccess(res, result);
});

export const support = asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question) throw ApiError.badRequest('A question is required.');
  const result = await aiService.supportChat({ question, userId: req.user._id });
  return sendSuccess(res, result);
});

export const personalized = asyncHandler(async (req, res) => {
  const result = await aiService.personalizedExperience({ userId: req.user._id });
  return sendSuccess(res, result);
});

export default {
  status,
  featureIndex,
  assistant,
  recommendations,
  navigator,
  visual,
  priceComparison,
  discounts,
  demand,
  inventoryIntelligence,
  salesForecast,
  behavior,
  sentiment,
  reviewSummary,
  returns,
  support,
  personalized,
};
