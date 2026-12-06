import mongoose from 'mongoose';
import { LOYALTY_TYPES } from '../config/constants.js';

const loyaltyTransactionSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: Object.values(LOYALTY_TYPES), required: true, index: true },
    points: { type: Number, required: true }, // positive for earn, negative for redeem/expire
    balanceAfter: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    orderNumber: { type: String },
    returnRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ReturnRequest' },
    monetaryValue: { type: Number, default: 0 },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

loyaltyTransactionSchema.index({ customer: 1, createdAt: -1 });

const LoyaltyTransaction = mongoose.model('LoyaltyTransaction', loyaltyTransactionSchema);
export default LoyaltyTransaction;
