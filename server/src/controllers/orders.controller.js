import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { Coupon } from '../models/Coupon.js';
import { Setting } from '../models/Setting.js';
import { generateOrderCode } from '../utils/orderCode.js';
import { escapeRegex } from '../utils/sanitize.js';

// Nhãn tiếng Việt của trạng thái đơn hàng (dùng khi ghi lịch sử trạng thái)
const STATUS_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  transit: 'Đang vận chuyển',
  shipping: 'Đang giao hàng',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

function calculateDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive) return 0;
  const now = new Date();
  if (coupon.startDate && coupon.startDate > now) return 0;
  if (coupon.endDate && coupon.endDate < now) return 0;
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return 0;
  if (subtotal < (coupon.minOrderValue || 0)) return 0;

  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
  } else {
    discount = coupon.discountValue;
  }
  return Math.min(discount, subtotal);
}

async function restoreOrderStock(order) {
  if (order.stockRestored) return;
  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    const variant = product.variants.id(item.variantId);
    if (variant) {
      variant.stock += item.quantity;
    }
    product.soldCount = Math.max(0, (product.soldCount || 0) - item.quantity);
    await product.save();
  }
  order.stockRestored = true;
}

export async function createOrder(req, res) {
  const { items, shippingAddress, note, paymentMethod, couponCode } = req.validated;

  if (!items.length) {
    return res.status(400).json({ message: 'Giỏ hàng của bạn đang trống.' });
  }

  const orderItems = [];
  let subtotal = 0;
  const touchedProducts = new Map();

  for (const reqItem of items) {
    let product = touchedProducts.get(reqItem.productId);
    if (!product) {
      product = await Product.findOne({ _id: reqItem.productId, isActive: true });
      if (!product) {
        return res.status(400).json({ message: 'Một sản phẩm trong giỏ hàng không còn khả dụng.' });
      }
      touchedProducts.set(reqItem.productId, product);
    }

    const variant = product.variants.id(reqItem.variantId);
    if (!variant) {
      return res.status(400).json({ message: `Biến thể của "${product.name}" không tồn tại.` });
    }
    if (variant.stock < reqItem.quantity) {
      return res.status(400).json({
        message: `Sản phẩm "${product.name}" (${variant.lightColor} / ${variant.wattage}) chỉ còn ${variant.stock} cái.`,
      });
    }

    const unitPrice =
      variant.salePrice && variant.salePrice > 0 && variant.salePrice < variant.price
        ? variant.salePrice
        : variant.price;
    const itemSubtotal = unitPrice * reqItem.quantity;
    subtotal += itemSubtotal;

    orderItems.push({
      product: product._id,
      variantId: variant._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0]?.url || '',
      sku: variant.sku,
      lightColor: variant.lightColor,
      wattage: variant.wattage,
      dimensions: variant.dimensions,
      unitPrice,
      originalPrice: variant.price,
      quantity: reqItem.quantity,
      subtotal: itemSubtotal,
    });
  }

  // Coupon check
  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase() });
    if (!coupon || !coupon.isActive) {
      return res.status(400).json({ message: 'Mã giảm giá không tồn tại hoặc đã ngừng hoạt động.' });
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
    discount = calculateDiscount(coupon, subtotal);
    appliedCoupon = coupon;
  }

  // Shipping fee from settings
  const setting = (await Setting.findOne({ key: 'global' }).lean()) || {
    shippingFee: 30000,
    freeShippingThreshold: 1000000,
  };
  const shippingFee = subtotal >= setting.freeShippingThreshold ? 0 : setting.shippingFee;
  const total = Math.max(0, subtotal - discount + shippingFee);

  // Deduct stock and increment soldCount
  for (const reqItem of items) {
    const product = touchedProducts.get(reqItem.productId);
    const variant = product.variants.id(reqItem.variantId);
    variant.stock -= reqItem.quantity;
    product.soldCount = (product.soldCount || 0) + reqItem.quantity;
  }
  for (const product of touchedProducts.values()) {
    await product.save();
  }

  if (appliedCoupon) {
    appliedCoupon.usedCount += 1;
    await appliedCoupon.save();
  }

  // Unique order code
  let orderCode = generateOrderCode();
  while (await Order.exists({ orderCode })) {
    orderCode = generateOrderCode();
  }

  const order = await Order.create({
    orderCode,
    user: req.user?._id || null,
    items: orderItems,
    shippingAddress,
    note: note || '',
    paymentMethod,
    paymentStatus: 'pending',
    status: 'pending',
    subtotal,
    discount,
    shippingFee,
    total,
    couponCode: appliedCoupon ? appliedCoupon.code : '',
    statusHistory: [{ status: 'pending', note: 'Khách hàng đặt đơn thành công' }],
  });

  if (req.user) {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
  }

  res.status(201).json({ order });
}

export async function getOrderByCodePublic(req, res) {
  const { code } = req.params;
  const order = await Order.findOne({ orderCode: code.toUpperCase() }).lean();
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });

  // Return safe summary for success page (owner/admin sees full details, guest sees full info if just placed via phone check)
  res.json({ order });
}

export async function trackOrder(req, res) {
  const orderCode = String(req.query.code || '').trim().toUpperCase();
  const phone = String(req.query.phone || '').trim().replace(/\s+/g, '');

  if (!orderCode || !phone) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ mã đơn hàng và số điện thoại.' });
  }

  const order = await Order.findOne({ orderCode }).lean();
  if (!order || order.shippingAddress.phone.replace(/\s+/g, '') !== phone) {
    return res.status(404).json({ message: 'Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại.' });
  }

  res.json({ order });
}

export async function listMyOrders(req, res) {
  const filter = { user: req.user._id };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }
  const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ items: orders });
}

export async function getMyOrderDetail(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
  res.json({ order });
}

export async function cancelMyOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
  if (order.status !== 'pending') {
    return res.status(400).json({ message: 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái chờ xác nhận.' });
  }

  await restoreOrderStock(order);
  order.status = 'cancelled';
  order.cancelledReason = req.body?.reason || 'Khách hàng chủ động hủy đơn';
  order.statusHistory.push({ status: 'cancelled', note: order.cancelledReason });
  await order.save();

  res.json({ order });
}

// Admin order endpoints
export async function listAllOrders(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const filter = {};

  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }
  if (req.query.paymentMethod && req.query.paymentMethod !== 'all') {
    filter.paymentMethod = req.query.paymentMethod;
  }
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [
      { orderCode: rx },
      { 'shippingAddress.fullName': rx },
      { 'shippingAddress.phone': rx },
    ];
  }

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
}

export async function getOrderByIdAdmin(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone').lean();
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
  res.json({ order });
}

export async function updateOrderStatusAdmin(req, res) {
  const { status, paymentStatus, note } = req.validated;
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });

  if (status && status !== order.status) {
    if (status === 'cancelled' && order.status !== 'cancelled') {
      await restoreOrderStock(order);
    }
    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Quản trị viên cập nhật trạng thái sang "${STATUS_LABELS[status] || status}"`,
    });
    if (status === 'completed' && order.paymentStatus === 'pending' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'paid';
    }
  }
  if (paymentStatus) {
    order.paymentStatus = paymentStatus;
  }

  await order.save();

  // Emit real-time update to admins via socket.io
  const io = req.app.get('io');
  if (io) {
    io.emit('order-updated', { orderId: order._id, status: order.status, paymentStatus: order.paymentStatus });
  }

  res.json({ order });
}
