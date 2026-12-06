import mongoose from 'mongoose';
import { PAYMENT_STATUS, PAYMENT_METHODS } from '../config/constants.js';

const refundSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    reason: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
    method: { type: String, enum: Object.values(PAYMENT_METHODS), default: PAYMENT_METHODS.CASH },
    transactionId: { type: String, default: '' },
    returnRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ReturnRequest' },
    processedAt: { type: Date },
  },
  { timestamps: true, _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderNumber: { type: String, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: Object.values(PAYMENT_METHODS), required: true },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING, index: true },
    transactionId: { type: String, default: '' },
    gateway: { type: String, default: 'in_store' },
    breakdown: {
      subtotal: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      shipping: { type: Number, default: 0 },
      loyaltyDiscount: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    refunds: { type: [refundSchema], default: [] },
    refundedAmount: { type: Number, default: 0, min: 0 },
    paidAt: { type: Date },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ method: 1, status: 1 });

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
