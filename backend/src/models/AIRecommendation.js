import mongoose from 'mongoose';
import { AI_FEATURES } from '../config/constants.js';

const aiRecommendationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    role: { type: String, default: 'customer' },
    feature: {
      type: String,
      enum: Object.values(AI_FEATURES),
      required: true,
      index: true,
    },
    // Context (e.g. product being viewed, shop being browsed, order being returned)
    context: {
      type: { type: String, default: '' },
      refId: { type: mongoose.Schema.Types.ObjectId },
      query: { type: String, default: '' },
    },
    // Structured result payload produced by the AI layer
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    items: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    score: { type: Number, default: 0 },
    summary: { type: String, default: '' },
    model: { type: String, default: '' },
    source: { type: String, enum: ['gemini', 'groq', 'fallback', 'hybrid'], default: 'fallback' },
    tokensUsed: { type: Number, default: 0 },
    latencyMs: { type: Number, default: 0 },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

aiRecommendationSchema.index({ user: 1, feature: 1, createdAt: -1 });
aiRecommendationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AIRecommendation = mongoose.model('AIRecommendation', aiRecommendationSchema);
export default AIRecommendation;
