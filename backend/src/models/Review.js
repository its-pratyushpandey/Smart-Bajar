import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, trim: true },
    customerAvatar: { type: String, default: '' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 140 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    images: { type: [String], default: [] },
    isVerifiedPurchase: { type: Boolean, default: false },
    helpfulCount: { type: Number, default: 0, min: 0 },

    // AI enriched fields
    sentiment: { type: String, enum: ['positive', 'neutral', 'negative', 'unknown'], default: 'unknown', index: true },
    sentimentScore: { type: Number, default: 0 },
    aiSummary: { type: String, default: '' },
    keywords: { type: [String], default: [] },

    status: { type: String, enum: ['pending', 'published', 'rejected'], default: 'published', index: true },
    ownerResponse: {
      text: { type: String, trim: true, maxlength: 1000 },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      respondedAt: { type: Date },
    },
  },
  { timestamps: true }
);

// One review per customer per product
reviewSchema.index({ product: 1, customer: 1 }, { unique: true });
reviewSchema.index({ rating: -1 });

reviewSchema.statics.recalcProductRating = async function recalcProductRating(productId) {
  const Product = mongoose.model('Product');
  const Shop = mongoose.model('Shop');
  const stats = await this.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId), status: 'published' } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (stats.length) {
    await Product.findByIdAndUpdate(productId, {
      rating: Math.round(stats[0].avg * 10) / 10,
      numReviews: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, { rating: 0, numReviews: 0 });
  }
  const product = await Product.findById(productId).select('shop');
  if (product?.shop) {
    const shopStats = await this.aggregate([
      { $match: { shop: product.shop, status: 'published' } },
      { $group: { _id: '$shop', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await Shop.findByIdAndUpdate(product.shop, {
      rating: shopStats.length ? Math.round(shopStats[0].avg * 10) / 10 : 0,
      numReviews: shopStats.length ? shopStats[0].count : 0,
    });
  }
};

const Review = mongoose.model('Review', reviewSchema);
export default Review;
