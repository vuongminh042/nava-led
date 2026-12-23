import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const variantImageSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true },
    lightColor: { type: String, required: true, trim: true }, // vd: Vàng 3000K, Trung tính 4000K, Trắng 6500K, Đổi 3 màu
    wattage: { type: String, required: true, trim: true }, // vd: 7W, 9W, 12W, 18W
    dimensions: { type: String, required: true, trim: true }, // vd: Ø110 × 40 mm
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, default: null, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    image: { type: variantImageSchema, default: () => ({ url: '', publicId: '', alt: '' }) },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    shortDescription: { type: String, trim: true, default: '' },
    description: { type: String, default: '' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', default: null },
    images: { type: [imageSchema], default: [] },
    variants: { type: [variantSchema], default: [] },

    // Indexed summary fields auto-computed from variants for fast 5-criteria filtering
    minPrice: { type: Number, default: 0, index: true },
    maxPrice: { type: Number, default: 0 },
    totalStock: { type: Number, default: 0, index: true },
    lightColors: { type: [String], default: [], index: true },
    wattages: { type: [String], default: [], index: true },
    dimensionsList: { type: [String], default: [], index: true },

    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    soldCount: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.pre('save', function (next) {
  if (this.variants && this.variants.length > 0) {
    const effectivePrices = this.variants.map((v) =>
      v.salePrice !== null && v.salePrice !== undefined && v.salePrice > 0 && v.salePrice < v.price
        ? v.salePrice
        : v.price
    );
    this.minPrice = Math.min(...effectivePrices);
    this.maxPrice = Math.max(...effectivePrices);
    this.totalStock = this.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
    this.lightColors = [...new Set(this.variants.map((v) => v.lightColor).filter(Boolean))];
    this.wattages = [...new Set(this.variants.map((v) => v.wattage).filter(Boolean))];
    this.dimensionsList = [...new Set(this.variants.map((v) => v.dimensions).filter(Boolean))];
  } else {
    this.minPrice = 0;
    this.maxPrice = 0;
    this.totalStock = 0;
    this.lightColors = [];
    this.wattages = [];
    this.dimensionsList = [];
  }
  next();
});

productSchema.index({ name: 'text', shortDescription: 'text', 'variants.sku': 'text' });

export const Product = mongoose.model('Product', productSchema);
