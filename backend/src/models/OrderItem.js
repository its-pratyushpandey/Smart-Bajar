import mongoose from 'mongoose';

/**
 * OrderItem - normalised per-line projection of an Order.
 * Kept in sync with Order.items at checkout time and used for the
 * reporting / analytics / AI pipelines that need to slice sales by
 * product, shop, brand or customer without unwinding embedded arrays.
 */
const orderItemSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderNumber: { type: String, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true },
    sku: { type: String },
    brand: { type: String },
    category: { type: String, index: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    discountPercent: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    returnedQuantity: { type: Number, default: 0, min: 0 },
    orderStatus: { type: String, index: true },
    orderedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

orderItemSchema.index({ product: 1, orderedAt: -1 });
orderItemSchema.index({ shop: 1, orderedAt: -1 });

const OrderItem = mongoose.model('OrderItem', orderItemSchema);
export default OrderItem;
