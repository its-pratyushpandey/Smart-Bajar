import mongoose from 'mongoose';
import { RETURN_STATUS, RETURN_REASONS } from '../config/constants.js';

const returnStatusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const returnRequestSchema = new mongoose.Schema(
  {
    returnNumber: { type: String, unique: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderNumber: { type: String },
    orderItemId: { type: mongoose.Schema.Types.ObjectId },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    productName: { type: String },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    quantity: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, enum: RETURN_REASONS },
    description: { type: String, trim: true, maxlength: 1500, default: '' },
    images: { type: [String], default: [] },

    status: { type: String, enum: Object.values(RETURN_STATUS), default: RETURN_STATUS.REQUESTED, index: true },
    statusHistory: { type: [returnStatusHistorySchema], default: [] },

    refundAmount: { type: Number, default: 0, min: 0 },
    refundMethod: { type: String, default: 'original' },
    refundTransactionId: { type: String, default: '' },

    resolutionNote: { type: String, default: '' },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    processedAt: { type: Date },

    // AI insight flags
    aiRiskScore: { type: Number, default: 0 },
    aiFlags: { type: [String], default: [] },
    isSuspicious: { type: Boolean, default: false },
  },
  { timestamps: true }
);

returnRequestSchema.index({ createdAt: -1 });
returnRequestSchema.index({ customer: 1, status: 1 });

returnRequestSchema.pre('save', function generateReturnNumber(next) {
  if (!this.returnNumber) {
    this.returnNumber = `RET-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;
  }
  next();
});

const ReturnRequest = mongoose.model('ReturnRequest', returnRequestSchema);
export default ReturnRequest;
