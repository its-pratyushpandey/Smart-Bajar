import mongoose from 'mongoose';
import { LOW_STOCK_THRESHOLD } from '../config/constants.js';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 180 },
    slug: { type: String, trim: true, lowercase: true, index: true },
    description: { type: String, trim: true, default: '', maxlength: 4000 },
    sku: { type: String, trim: true, uppercase: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    // Classification / comparison attributes
    category: { type: String, required: true, trim: true, index: true },
    subCategory: { type: String, trim: true, default: '' },
    brand: { type: String, trim: true, default: '', index: true },
    type: { type: String, trim: true, default: '' },
    color: { type: String, trim: true, default: '', index: true },
    size: { type: String, trim: true, default: '' },
    material: { type: String, trim: true, default: '' },
    gender: { type: String, trim: true, default: 'unisex' },
    attributes: { type: Map, of: String, default: {} },

    // Pricing
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    mrp: { type: Number, min: 0 },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    discountPercent: { type: Number, default: 0, min: 0, max: 90 },

    // Inventory
    stock: { type: Number, required: true, default: 0, min: [0, 'Stock cannot be negative'] },
    lowStockThreshold: { type: Number, default: LOW_STOCK_THRESHOLD, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },

    images: { type: [String], default: [] },
    tags: { type: [String], default: [], index: true },
    saleStatus: {
      type: String,
      enum: ['on_sale', 'not_on_sale', 'scheduled'],
      default: 'not_on_sale',
      index: true,
    },
    saleEndsAt: { type: Date },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    viewCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text', category: 'text' });
productSchema.index({ shop: 1, isActive: 1, category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });

productSchema.virtual('availability').get(function availability() {
  if (this.stock <= 0) return 'out_of_stock';
  if (this.stock <= (this.lowStockThreshold ?? LOW_STOCK_THRESHOLD)) return 'low_stock';
  return 'in_stock';
});

productSchema.virtual('effectivePrice').get(function effectivePrice() {
  if (this.mrp && this.mrp > this.price) {
    return Math.round((this.price - (this.price * (this.discountPercent || 0)) / 100) * 100) / 100;
  }
  return this.price;
});

productSchema.pre('save', function setSlugAndSku(next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = `${this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${String(this._id || '').slice(-4)}`;
  }
  if (!this.sku) {
    this.sku = `SKU-${String(this._id || Date.now()).slice(-6).toUpperCase()}`;
  }
  next();
});

const Product = mongoose.model('Product', productSchema);
export default Product;
