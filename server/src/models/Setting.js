import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: '' },
    badge: { type: String, trim: true, default: '' },
    ctaText: { type: String, trim: true, default: 'Khám phá ngay' },
    ctaLink: { type: String, trim: true, default: '/products' },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    storeName: { type: String, default: 'NAVA LED' },
    logo: {
      url: { type: String, default: '/logo.svg' },
      publicId: { type: String, default: '' },
    },
    tagline: { type: String, default: 'Giải pháp chiếu sáng LED hiện đại cho mọi không gian' },
    hotline: { type: String, default: '0373256336' },
    email: { type: String, default: 'lienhe@navaled.vn' },
    address: { type: String, default: '246 Ỷ La - Dương Nội - Hà Đông - Hà Nội' },
    openingHours: { type: String, default: '08:00 - 17:00 (Thứ 2 - Thứ 7)' },
    shippingFee: { type: Number, default: 30000, min: 0 },
    freeShippingThreshold: { type: Number, default: 1000000, min: 0 },
    bankInfo: {
      bankId: { type: String, default: 'VCB' },
      bankName: { type: String, default: 'Vietcombank' },
      accountNo: { type: String, default: '0123456789' },
      accountName: { type: String, default: 'CONG TY TNHH NAVALED' },
    },
    banners: { type: [bannerSchema], default: [] },
  },
  { timestamps: true }
);

export const Setting = mongoose.model('Setting', settingSchema);
