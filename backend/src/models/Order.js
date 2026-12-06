import mongoose from 'mongoose';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } from '../config/constants.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
    name: { type: String, required: true },
    sku: { type: String },
    image: { type: String },
    brand: { type: String },
    category: { type: String },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number },
    quantity: { type: Number, required: true, min: 1 },
    discountPercent: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 0 },
    lineSubtotal: { type: Number, required: true },
    lineDiscount: { type: Number, default: 0 },
    lineTax: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true },
    returnedQuantity: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const statusEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerSnapshot: {
      name: String,
      email: String,
      phone: String,
    },
    shops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Shop', index: true }],
    items: { type: [orderItemSchema], validate: (v) => Array.isArray(v) && v.length > 0 },

    shippingAddress: {
      label: String,
      line1: String,
      line2: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
      phone: String,
    },

    // Money breakdown
    subtotal: { type: Number, required: true, default: 0, min: 0 },
    discountTotal: { type: Number, default: 0, min: 0 },
    taxTotal: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    loyaltyRedeemedPoints: { type: Number, default: 0, min: 0 },
    loyaltyDiscount: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, default: 0, min: 0 },
    loyaltyPointsEarned: { type: Number, default: 0, min: 0 },

    couponCode: { type: String, trim: true, uppercase: true },
    couponDiscount: { type: Number, default: 0, min: 0 },

    paymentMethod: { type: String, enum: Object.values(PAYMENT_METHODS), default: PAYMENT_METHODS.CASH },
    paymentStatus: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING, index: true },

    status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING, index: true },
    statusHistory: { type: [statusEntrySchema], default: [] },

    placedAt: { type: Date, default: Date.now },
    estimatedDelivery: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, default: '' },
    notes: { type: String, default: '' },
    aiInsight: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ customer: 1, status: 1 });

orderSchema.virtual('itemCount').get(function itemCount() {
  return (this.items || []).reduce((sum, i) => sum + i.quantity, 0);
});

orderSchema.pre('save', function generateOrderNumber(next) {
  if (!this.orderNumber) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const stamp = Date.now().toString().slice(-8);
    this.orderNumber = `ORD-${stamp}-${rand}`;
  }
  next();
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
