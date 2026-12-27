import { z } from 'zod';

const imageObj = z.object({
  url: z.string().min(1),
  publicId: z.string().optional().default(''),
  alt: z.string().optional().default(''),
});

const strictName = z
  .string()
  .trim()
  .min(2, 'Họ tên tối thiểu 2 ký tự')
  .max(80, 'Họ tên tối đa 80 ký tự')
  .regex(/^[\p{L}\s'-]+$/u, 'Họ tên chỉ được chứa chữ cái, khoảng trắng và dấu gạch nối');

const strictEmail = z
  .string()
  .trim()
  .max(120, 'Email tối đa 120 ký tự')
  .email('Email không hợp lệ')
  .refine((v) => !v.includes('..') && !/\s/.test(v), 'Email không hợp lệ');

const optionalVnPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .refine((v) => v === '' || /^(0|\+84)(3|5|7|8|9)\d{8}$/.test(v), 'Số điện thoại VN không hợp lệ')
  .optional()
  .default('');

const strictPassword = z
  .string()
  .min(8, 'Mật khẩu tối thiểu 8 ký tự')
  .max(64, 'Mật khẩu tối đa 64 ký tự')
  .refine((v) => !/\s/.test(v), 'Mật khẩu không được chứa khoảng trắng')
  .refine((v) => /[A-Z]/.test(v), 'Mật khẩu phải có ít nhất 1 chữ in hoa (A-Z)')
  .refine((v) => /[a-z]/.test(v), 'Mật khẩu phải có ít nhất 1 chữ thường (a-z)')
  .refine((v) => /\d/.test(v), 'Mật khẩu phải có ít nhất 1 chữ số (0-9)')
  .refine((v) => /[^A-Za-z0-9\s]/.test(v), 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt');

export const registerSchema = z.object({
  name: strictName,
  email: strictEmail,
  phone: optionalVnPhone,
  password: strictPassword,
});

export const verifyEmailSchema = z.object({
  email: strictEmail,
  // Bước xác nhận email đã được tắt (đăng ký xong dùng ngay) — giữ endpoint cũ cho tương thích
  code: z.string().trim().optional(),
});

export const resendVerificationSchema = z.object({
  email: strictEmail,
});

export const loginSchema = z.object({
  email: strictEmail,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(100),
});

export const forgotPasswordSchema = z.object({
  email: strictEmail,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Token không hợp lệ'),
  password: strictPassword,
});

export const updateProfileSchema = z.object({
  name: strictName.optional(),
  phone: optionalVnPhone.optional(),
  avatar: z.object({ url: z.string(), publicId: z.string().optional().default('') }).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
  newPassword: strictPassword,
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên người nhận'),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20),
  province: z.string().trim().min(1, 'Vui lòng nhập tỉnh/thành phố'),
  district: z.string().trim().optional().default(''),
  ward: z.string().trim().min(1, 'Vui lòng nhập phường/xã'),
  street: z.string().trim().min(2, 'Vui lòng nhập số nhà/tên đường'),
  isDefault: z.boolean().optional().default(false),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  isActive: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Tên danh mục tối thiểu 2 ký tự'),
  slug: z.string().trim().optional(),
  description: z.string().trim().optional().default(''),
  image: z.object({ url: z.string(), publicId: z.string().optional().default('') }).optional(),
  parent: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const brandSchema = z.object({
  name: z.string().trim().min(2, 'Tên thương hiệu tối thiểu 2 ký tự'),
  slug: z.string().trim().optional(),
  description: z.string().trim().optional().default(''),
  origin: z.string().trim().optional().default(''),
  logo: z.object({ url: z.string(), publicId: z.string().optional().default('') }).optional(),
  isActive: z.boolean().optional().default(true),
});

const variantInput = z.object({
  _id: z.string().optional(),
  sku: z.string().trim().min(1, 'Vui lòng nhập mã SKU'),
  lightColor: z.string().trim().min(1, 'Vui lòng nhập Màu ánh sáng'),
  wattage: z.string().trim().min(1, 'Vui lòng nhập Công suất'),
  dimensions: z.string().trim().min(1, 'Vui lòng nhập Kích thước'),
  price: z.coerce.number().min(0, 'Giá phải >= 0'),
  salePrice: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).nullable().optional()
  ),
  stock: z.coerce.number().int().min(0, 'Tồn kho phải >= 0'),
  image: z
    .object({
      url: z.string().trim().optional().default(''),
      publicId: z.string().trim().optional().default(''),
      alt: z.string().trim().optional().default(''),
    })
    .optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Tên sản phẩm tối thiểu 2 ký tự'),
  slug: z.string().trim().optional(),
  shortDescription: z.string().trim().optional().default(''),
  description: z.string().optional().default(''),
  category: z.string().min(1, 'Vui lòng chọn danh mục'),
  brand: z.string().nullable().optional(),
  images: z.array(imageObj).optional().default([]),
  variants: z.array(variantInput).min(1, 'Cần ít nhất 1 biến thể sản phẩm'),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const inventoryAdjustmentSchema = z.object({
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Sản phẩm không hợp lệ'),
  variantId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Biến thể không hợp lệ'),
  type: z.enum(['inbound', 'outbound', 'adjustment']),
  quantity: z.coerce.number().int().min(0, 'Số lượng phải từ 0 trở lên'),
  reason: z.string().trim().min(2, 'Vui lòng nhập lý do').max(200),
}).refine((data) => data.type === 'adjustment' || data.quantity >= 1, {
  message: 'Số lượng nhập hoặc xuất phải lớn hơn 0',
  path: ['quantity'],
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(999),
});

export const cartUpdateSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(0).max(999),
});

export const cartMergeSchema = z.object({
  items: z.array(cartItemSchema).default([]),
});

export const createOrderSchema = z.object({
  items: z.array(cartItemSchema).min(1, 'Giỏ hàng trống'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên'),
    phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20),
    email: z.string().trim().email('Email không hợp lệ').or(z.literal('')).optional().default(''),
    province: z.string().trim().min(1, 'Vui lòng nhập tỉnh/thành phố'),
    district: z.string().trim().optional().default(''),
    ward: z.string().trim().min(1, 'Vui lòng nhập phường/xã'),
    street: z.string().trim().min(2, 'Vui lòng nhập địa chỉ cụ thể'),
  }),
  note: z.string().trim().max(500).optional().default(''),
  paymentMethod: z.enum(['COD', 'VIETQR']).default('COD'),
  couponCode: z.string().trim().optional().default(''),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'transit', 'shipping', 'completed', 'cancelled']).optional(),
  paymentStatus: z.enum(['pending', 'paid', 'refunded']).optional(),
  note: z.string().trim().max(300).optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(2, 'Mã giảm giá tối thiểu 2 ký tự').max(30),
  description: z.string().trim().optional().default(''),
  discountType: z.enum(['percent', 'fixed']),
  discountValue: z.coerce.number().positive('Giá trị giảm phải > 0'),
  maxDiscount: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).nullable().optional()
  ),
  minOrderValue: z.coerce.number().min(0).optional().default(0),
  usageLimit: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(1).nullable().optional()
  ),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const createReviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Nội dung đánh giá tối thiểu 5 ký tự').max(1000),
});

export const adminUpdateReviewSchema = z.object({
  isApproved: z.boolean().optional(),
  adminReply: z.string().trim().max(1000).optional(),
});

export const settingsSchema = z.object({
  storeName: z.string().trim().min(1).optional(),
  logo: z.object({ url: z.string(), publicId: z.string().optional().default('') }).optional(),
  tagline: z.string().trim().optional(),
  hotline: z.string().trim().optional(),
  email: z.string().trim().optional(),
  address: z.string().trim().optional(),
  openingHours: z.string().trim().optional(),
  shippingFee: z.coerce.number().min(0).optional(),
  freeShippingThreshold: z.coerce.number().min(0).optional(),
  bankInfo: z
    .object({
      bankId: z.string().trim(),
      bankName: z.string().trim(),
      accountNo: z.string().trim(),
      accountName: z.string().trim(),
    })
    .optional(),
  banners: z
    .array(
      z.object({
        _id: z.string().optional(),
        title: z.string().trim().min(1),
        subtitle: z.string().trim().optional().default(''),
        badge: z.string().trim().optional().default(''),
        ctaText: z.string().trim().optional().default('Khám phá ngay'),
        ctaLink: z.string().trim().optional().default('/products'),
        image: z.object({ url: z.string(), publicId: z.string().optional().default('') }).optional(),
        isActive: z.boolean().optional().default(true),
        sortOrder: z.coerce.number().int().optional().default(0),
      })
    )
    .optional(),
});

// Blog / Posts
const postImage = z.object({
  url: z.string().trim().min(1),
  publicId: z.string().trim().optional().default(''),
  alt: z.string().trim().optional().default(''),
});

export const postSchema = z.object({
  title: z.string().trim().min(1, 'Tiêu đề là bắt buộc').max(300),
  excerpt: z.string().trim().optional().default(''),
  content: z.string().optional().default(''),
  coverImage: z
    .object({ url: z.string().trim().optional().default(''), publicId: z.string().trim().optional().default('') })
    .nullable()
    .optional(),
  images: z.array(postImage).optional().default([]),
  tags: z.array(z.string().trim().min(1)).optional().default([]),
  isPublished: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
});

// ---------- Chat ----------
export const chatConversationSchema = z.object({
  userId: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => v === '' || /^[0-9a-fA-F]{24}$/.test(v), 'Người dùng không hợp lệ'),
});

export const chatMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập nội dung tin nhắn')
    .max(2000, 'Tin nhắn tối đa 2000 ký tự'),
});

export const chatReactionSchema = z.object({
  emoji: z.string().trim().min(1, 'Emoji không hợp lệ').max(16, 'Emoji không hợp lệ'),
});
