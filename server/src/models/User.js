import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    province: { type: String, required: true, trim: true },
    // Từ 01/07/2025 Việt Nam bỏ cấp huyện (chỉ còn Tỉnh/Thành phố -> Phường/Xã)
    // nên district chỉ còn dùng cho dữ liệu cũ, không bắt buộc.
    district: { type: String, default: '', trim: true },
    ward: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    passwordHash: { type: String, required: true },
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: true },
    emailVerificationCodeHash: { type: String, default: null },
    emailVerificationExpiresAt: { type: Date, default: null },
    emailVerificationAttempts: { type: Number, default: 0 },
    emailVerificationSentAt: { type: Date, default: null },
    addresses: { type: [addressSchema], default: [] },
    refreshTokenHash: { type: String, default: null },
    resetPasswordTokenHash: { type: String, default: null },
    resetPasswordExpiresAt: { type: Date, default: null },
    // Google OAuth fields
    googleId: { type: String, default: null },
    googleToken: { type: String, default: null }, // Refresh token from Google
  },
  { timestamps: true }
);

// Chỉ unique khi googleId là chuỗi (nhiều user đăng ký thường có googleId = null)
userSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } }
);

export const User = mongoose.model('User', userSchema);
