import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    slug: { type: String, default: '' },
    image: { type: String, default: '' },
    sku: { type: String, default: '' },
    lightColor: { type: String, default: '' },
    wattage: { type: String, default: '' },
    dimensions: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, default: '' },
      province: { type: String, required: true },
      // Từ 01/07/2025 bỏ cấp huyện — district chỉ giữ cho dữ liệu cũ
      district: { type: String, default: '' },
      ward: { type: String, required: true },
      street: { type: String, required: true },
    },
    note: { type: String, default: '', maxlength: 500 },
    paymentMethod: { type: String, enum: ['COD', 'VIETQR'], default: 'COD' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'transit', 'shipping', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: '' },
    statusHistory: {
      type: [
        {
          status: String,
          note: String,
          at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    cancelledReason: { type: String, default: '' },
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
