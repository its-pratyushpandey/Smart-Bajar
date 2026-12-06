import mongoose from 'mongoose';

const SHOP_STATUS = ['active', 'inactive', 'suspended', 'pending'];

const shopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      maxlength: 120,
    },
    slug: { type: String, trim: true, lowercase: true, index: true },
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    category: {
      type: String,
      required: [true, 'Shop category is required'],
      trim: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Mall-level placement information
    mallName: { type: String, trim: true, default: 'Grand Smart Mall' },
    floor: { type: String, trim: true, default: 'Ground Floor' },
    unitNumber: { type: String, trim: true, default: '' },
    locationTag: { type: String, trim: true, default: '' },
    logo: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    contact: {
      phone: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
      website: { type: String, trim: true },
    },
    address: {
      line1: String,
      city: String,
      state: String,
      postalCode: String,
      country: { type: String, default: 'India' },
    },
    openingHours: { type: String, trim: true, default: '10:00 AM - 10:00 PM' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0, min: 0 },
    totalSales: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: SHOP_STATUS, default: 'active', index: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

shopSchema.index({ name: 'text', description: 'text', category: 'text' });
shopSchema.index({ owner: 1, status: 1 });

shopSchema.pre('save', function setSlug(next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

const Shop = mongoose.model('Shop', shopSchema);
export default Shop;
