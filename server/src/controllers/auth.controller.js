import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { sendMail } from '../utils/mailer.js';
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    role: user.role,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    addresses: user.addresses,
    createdAt: user.createdAt,
  };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Cấp phiên đăng nhập (access token + refresh cookie) — dùng chung cho login/register/adminLogin
async function issueSession(user, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  return { accessToken, user: publicUser(user) };
}

export async function register(req, res) {
  const { name, email, phone, password } = req.validated;
  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ message: 'Email này đã được đăng ký.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: normalizedEmail,
    phone: phone || '',
    passwordHash,
    role: 'user',
    emailVerified: true,
  });

  // Đăng ký xong KHÔNG tự đăng nhập — người dùng chuyển sang trang Đăng nhập để vào hệ thống
  res.status(201).json({
    message: 'Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.',
    email: user.email,
  });
}

export async function verifyEmail(req, res) {
  const { email } = req.validated;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.emailVerified) {
    return res.status(400).json({ message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' });
  }

  user.emailVerificationCodeHash = null;
  user.emailVerificationExpiresAt = null;
  user.emailVerificationAttempts = 0;
  user.emailVerificationSentAt = null;
  user.emailVerified = true;
  await user.save();

  res.json({ message: 'Xác nhận email thành công. Bạn có thể đăng nhập.' });
}

export async function resendVerification(req, res) {
  res.json({ message: 'Tính năng xác nhận email đã được tắt. Bạn có thể đăng nhập trực tiếp.' });
}

export async function login(req, res) {
  const { email, password } = req.validated;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
  }
  if (!user.isActive) {
    return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
  }

  const session = await issueSession(user, res);
  res.json(session);
}

export async function adminLogin(req, res) {
  const { email, password } = req.validated;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.role !== 'admin') {
    return res.status(401).json({ message: 'Thông tin đăng nhập quản trị không hợp lệ.' });
  }
  if (!user.isActive) {
    return res.status(403).json({ message: 'Tài khoản quản trị đã bị khóa.' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: 'Thông tin đăng nhập quản trị không hợp lệ.' });
  }

  const session = await issueSession(user, res);
  res.json(session);
}

export async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ message: 'Không tìm thấy phiên làm mới.' });
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn.' });
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.refreshTokenHash !== hashToken(token)) {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    return res.status(401).json({ message: 'Phiên làm mới không hợp lệ.' });
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, getRefreshCookieOptions());
  res.json({ accessToken: newAccessToken, user: publicUser(user) });
}

export async function logout(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.findByIdAndUpdate(payload.sub, { refreshTokenHash: null });
    } catch {
      // ignore expired token on logout
    }
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
  res.json({ message: 'Đăng xuất thành công.' });
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function forgotPassword(req, res) {
  const { email } = req.validated;
  const user = await User.findOne({ email: email.toLowerCase() });
  let devResetLink = undefined;

  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 mins
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
    let mailResult;
    try {
      mailResult = await sendMail({
        to: user.email,
        subject: 'Đặt lại mật khẩu - NAVA LED',
        text: `Nhấn vào liên kết sau để đặt lại mật khẩu (hiệu lực 30 phút): ${resetUrl}`,
        html: `<p>Xin chào <strong>${user.name}</strong>,</p><p>Nhấn vào liên kết dưới đây để đặt lại mật khẩu NAVA LED (có hiệu lực trong 30 phút):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    } catch (error) {
      // Không để request treo vô hạn khi dịch vụ email lỗi/timeout
      console.error('[FORGOT PASSWORD] Gửi email thất bại:', error?.message || error);
      user.resetPasswordTokenHash = null;
      user.resetPasswordExpiresAt = null;
      await user.save();
      const mailError = new Error(
        'Không thể gửi email đặt lại mật khẩu lúc này. Vui lòng thử lại sau ít phút.'
      );
      mailError.statusCode = 503;
      throw mailError;
    }

    if (env.isDev && mailResult?.skipped) {
      devResetLink = resetUrl;
    }
  }

  res.json({
    message: 'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.',
    ...(devResetLink ? { devResetLink } : {}),
  });
}

export async function resetPassword(req, res) {
  const { token, password } = req.validated;
  const user = await User.findOne({
    resetPasswordTokenHash: hashToken(token),
    resetPasswordExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    return res.status(400).json({ message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  user.refreshTokenHash = null;
  await user.save();

  res.json({ message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' });
}
