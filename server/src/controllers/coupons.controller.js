import { Coupon } from '../models/Coupon.js';

export async function validateCoupon(req, res) {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;
  if (!code) return res.status(400).json({ message: 'Vui lòng nhập mã giảm giá.' });

  const coupon = await Coupon.findOne({ code });
  if (!coupon || !coupon.isActive) {
    return res.status(404).json({ message: 'Mã giảm giá không tồn tại hoặc đã ngừng áp dụng.' });
  }
  const now = new Date();
  if (coupon.startDate && coupon.startDate > now) {
    return res.status(400).json({ message: 'Mã giảm giá chưa đến thời gian sử dụng.' });
  }
  if (coupon.endDate && coupon.endDate < now) {
    return res.status(400).json({ message: 'Mã giảm giá đã hết hạn.' });
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return res.status(400).json({ message: 'Mã giảm giá đã hết lượt sử dụng.' });
  }
  if (subtotal < (coupon.minOrderValue || 0)) {
    return res.status(400).json({
      message: `Đơn hàng tối thiểu ${coupon.minOrderValue.toLocaleString('vi-VN')}₫ để áp dụng mã này.`,
    });
  }

  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
  } else {
    discount = coupon.discountValue;
  }
  discount = Math.min(discount, subtotal);

  res.json({
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      maxDiscount: coupon.maxDiscount,
      minOrderValue: coupon.minOrderValue,
    },
    discount,
  });
}

export async function listActiveCoupons(_req, res) {
  const now = new Date();
  const items = await Coupon.find({
    isActive: true,
    $and: [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ],
  })
    .select('code description discountType discountValue maxDiscount minOrderValue endDate')
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();
  res.json({ items });
}

// Admin
export async function listAllCoupons(_req, res) {
  const items = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ items });
}

export async function createCoupon(req, res) {
  const data = req.validated;
  const coupon = await Coupon.create({
    ...data,
    code: data.code.toUpperCase(),
    startDate: data.startDate ? new Date(data.startDate) : null,
    endDate: data.endDate ? new Date(data.endDate) : null,
  });
  res.status(201).json({ coupon });
}

export async function updateCoupon(req, res) {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) return res.status(404).json({ message: 'Không tìm thấy mã giảm giá.' });

  const data = req.validated;
  Object.assign(coupon, {
    ...data,
    ...(data.code ? { code: data.code.toUpperCase() } : {}),
    ...(data.startDate !== undefined ? { startDate: data.startDate ? new Date(data.startDate) : null } : {}),
    ...(data.endDate !== undefined ? { endDate: data.endDate ? new Date(data.endDate) : null } : {}),
  });
  await coupon.save();
  res.json({ coupon });
}

export async function deleteCoupon(req, res) {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) return res.status(404).json({ message: 'Không tìm thấy mã giảm giá.' });
  res.json({ message: 'Đã xóa mã giảm giá.' });
}
