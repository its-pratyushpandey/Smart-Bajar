import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { ROLES, NOTIFICATION_TYPES } from '../config/constants.js';
import { createNotification } from '../services/notificationService.js';
import * as aiService from '../services/aiService.js';

export const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, title = '', comment, images = [] } = req.body;
  const product = await Product.findById(productId).populate('shop', 'owner name');
  if (!product) throw ApiError.notFound('Product not found.');

  const existing = await Review.findOne({ product: productId, customer: req.user._id });
  if (existing) throw ApiError.conflict('You have already reviewed this product.');

  const purchased = await Order.findOne({
    customer: req.user._id,
    'items.product': productId,
    status: 'delivered',
  });

  const review = new Review({
    product: product._id,
    shop: product.shop?._id,
    customer: req.user._id,
    customerName: req.user.name,
    customerAvatar: req.user.avatar,
    order: purchased?._id,
    rating,
    title,
    comment,
    images,
    isVerifiedPurchase: Boolean(purchased),
  });

  await aiService.enrichReview(review).catch(() => null);
  await review.save();
  await Review.recalcProductRating(product._id);

  if (product.shop?.owner) {
    await createNotification({
      user: product.shop.owner,
      role: 'shop_owner',
      title: 'New product review',
      message: `${req.user.name} left a ${rating}★ review on "${product.name}".`,
      type: NOTIFICATION_TYPES.REVIEW,
      link: `/shop-owner/reviews`,
      meta: { reviewId: review._id, productId: product._id },
    });
  }

  return sendCreated(res, review, 'Thank you for your review!');
});

export const listProductReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = { product: req.params.productId, status: 'published' };
  if (req.query.rating) filter.rating = Number(req.query.rating);
  if (req.query.sentiment) filter.sentiment = req.query.sentiment;
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('customer', 'name avatar').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  return sendPaginated(res, reviews, buildPaginationMeta({ page, limit, total }));
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ customer: req.user._id }).populate('product', 'name images').sort({ createdAt: -1 });
  return sendSuccess(res, reviews);
});

export const listShopReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const shops = await Shop.find({ owner: req.user._id }).select('_id');
  const filter = { shop: { $in: shops.map((s) => s._id) } };
  if (req.query.sentiment) filter.sentiment = req.query.sentiment;
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('product', 'name images').populate('customer', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  return sendPaginated(res, reviews, buildPaginationMeta({ page, limit, total }));
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound('Review not found.');
  if (String(review.customer) !== String(req.user._id)) throw ApiError.forbidden('You can only edit your own review.');
  ['rating', 'title', 'comment', 'images'].forEach((key) => {
    if (req.body[key] !== undefined) review[key] = req.body[key];
  });
  await aiService.enrichReview(review).catch(() => null);
  await review.save();
  await Review.recalcProductRating(review.product);
  return sendSuccess(res, review, 'Review updated.');
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound('Review not found.');
  if (String(review.customer) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete your own review.');
  }
  const productId = review.product;
  await review.deleteOne();
  await Review.recalcProductRating(productId);
  return sendSuccess(res, null, 'Review deleted.');
});

export const respondToReview = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) throw ApiError.badRequest('Response text is required.');
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound('Review not found.');

  if (req.user.role === ROLES.SHOP_OWNER) {
    const shops = await Shop.find({ owner: req.user._id }).select('_id');
    if (!shops.some((s) => String(s._id) === String(review.shop))) {
      throw ApiError.forbidden('You can only respond to reviews on your own products.');
    }
  }
  review.ownerResponse = { text, respondedBy: req.user._id, respondedAt: new Date() };
  await review.save();

  await createNotification({
    user: review.customer,
    role: 'customer',
    title: 'Shop replied to your review',
    message: `The shop responded to your review on "${review.title || 'a product'}".`,
    type: NOTIFICATION_TYPES.REVIEW,
    link: `/products/${review.product}`,
    meta: { reviewId: review._id },
  });
  return sendSuccess(res, review, 'Response posted.');
});

export const markHelpful = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, { $inc: { helpfulCount: 1 } }, { new: true });
  if (!review) throw ApiError.notFound('Review not found.');
  return sendSuccess(res, { helpfulCount: review.helpfulCount }, 'Marked as helpful.');
});

export const reviewAiSummary = asyncHandler(async (req, res) => {
  const summary = await aiService.reviewSummary({ productId: req.params.productId });
  return sendSuccess(res, summary);
});

export const analyzeSentimentText = asyncHandler(async (req, res) => {
  const { text, reviewId } = req.body;
  if (!text && !reviewId) throw ApiError.badRequest('Provide text or reviewId.');
  const result = await aiService.analyzeSentiment({ text, reviewId });
  return sendSuccess(res, result);
});

export default {
  createReview,
  listProductReviews,
  listMyReviews,
  listShopReviews,
  updateReview,
  deleteReview,
  respondToReview,
  markHelpful,
  reviewAiSummary,
  analyzeSentimentText,
};
