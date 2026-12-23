import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';
import { escapeRegex } from '../utils/sanitize.js';

export async function updateProfile(req, res) {
  const { name, phone, avatar } = req.validated;
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) {
    if (user.avatar?.publicId && user.avatar.publicId !== avatar.publicId) {
      deleteFromCloudinary(user.avatar.publicId).catch(() => {});
    }
    user.avatar = avatar;
  }

  await user.save();
  res.json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      addresses: user.addresses,
    },
  });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.validated;
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) {
    return res.status(400).json({ message: 'Mật khẩu hiện tại không chính xác.' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: 'Đổi mật khẩu thành công.' });
}

export async function addAddress(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  const data = req.validated;
  if (data.isDefault || user.addresses.length === 0) {
    user.addresses.forEach((a) => (a.isDefault = false));
    data.isDefault = true;
  }
  user.addresses.push(data);
  await user.save();
  res.status(201).json({ addresses: user.addresses });
}

export async function updateAddress(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  const addr = user.addresses.id(req.params.addressId);
  if (!addr) return res.status(404).json({ message: 'Không tìm thấy địa chỉ.' });

  const data = req.validated;
  if (data.isDefault) {
    user.addresses.forEach((a) => (a.isDefault = false));
  }
  Object.assign(addr, data);
  await user.save();
  res.json({ addresses: user.addresses });
}

export async function deleteAddress(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  const addr = user.addresses.id(req.params.addressId);
  if (!addr) return res.status(404).json({ message: 'Không tìm thấy địa chỉ.' });

  const wasDefault = addr.isDefault;
  addr.deleteOne();
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }
  await user.save();
  res.json({ addresses: user.addresses });
}

// Admin endpoints
export async function listUsers(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (req.query.role && ['user', 'admin'].includes(req.query.role)) {
    filter.role = req.query.role;
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(
        '-passwordHash -refreshTokenHash -resetPasswordTokenHash -emailVerificationCodeHash -emailVerificationExpiresAt -emailVerificationAttempts -emailVerificationSentAt'
      )
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const orderStats = await Order.aggregate([
    { $match: { user: { $in: userIds }, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$user', orderCount: { $sum: 1 }, totalSpent: { $sum: '$total' } } },
  ]);
  const statsMap = new Map(orderStats.map((s) => [s._id.toString(), s]));

  const items = users.map((u) => ({
    ...u,
    orderCount: statsMap.get(u._id.toString())?.orderCount || 0,
    totalSpent: statsMap.get(u._id.toString())?.totalSpent || 0,
  }));

  res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
}

export async function updateUserByAdmin(req, res) {
  const { role, isActive } = req.validated;
  const user = await User.findById(req.params.id).select(
    '-passwordHash -refreshTokenHash -resetPasswordTokenHash -emailVerificationCodeHash -emailVerificationExpiresAt -emailVerificationAttempts -emailVerificationSentAt'
  );
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

  if (user._id.toString() === req.user._id.toString() && isActive === false) {
    return res.status(400).json({ message: 'Bạn không thể tự khóa tài khoản của chính mình.' });
  }
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) {
    user.isActive = isActive;
    if (!isActive) user.refreshTokenHash = null;
  }
  await user.save();
  res.json({ user });
}

export async function getUserOrdersByAdmin(req, res) {
  const orders = await Order.find({ user: req.params.id }).sort({ createdAt: -1 }).lean();
  res.json({ items: orders });
}
