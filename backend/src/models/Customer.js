import mongoose from 'mongoose';

const LOYALTY_TIERS = ['bronze', 'silver', 'gold', 'platinum'];

const customerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    // Loyalty
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    lifetimePoints: { type: Number, default: 0, min: 0 },
    loyaltyTier: { type: String, enum: LOYALTY_TIERS, default: 'bronze' },

    // Activity aggregates
    totalSpent: { type: Number, default: 0, min: 0 },
    ordersCount: { type: Number, default: 0, min: 0 },
    returnsCount: { type: Number, default: 0, min: 0 },
    engagementScore: { type: Number, default: 0, min: 0 },

    // Personalisation signals
    preferences: {
      favoriteCategories: { type: [String], default: [] },
      favoriteBrands: { type: [String], default: [] },
      priceRange: {
        min: { type: Number, default: 0 },
        max: { type: Number, default: 0 },
      },
    },
    recentlyViewed: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    searchHistory: [
      {
        query: String,
        at: { type: Date, default: Date.now },
      },
    ],
    lastOrderAt: { type: Date },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

customerSchema.methods.recomputeTier = function recomputeTier() {
  const pts = this.lifetimePoints || 0;
  if (pts >= 10000) this.loyaltyTier = 'platinum';
  else if (pts >= 5000) this.loyaltyTier = 'gold';
  else if (pts >= 1500) this.loyaltyTier = 'silver';
  else this.loyaltyTier = 'bronze';
  return this.loyaltyTier;
};

customerSchema.index({ loyaltyPoints: -1 });
customerSchema.index({ totalSpent: -1 });

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
