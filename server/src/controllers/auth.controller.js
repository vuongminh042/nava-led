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

const EMAIL_VERIFICATION_TTL_MS = 10 * 60 * 1000;
const EMAIL_VERIFICATION_RESEND_DELAY_MS = 60 * 1000;
const MAX_EMAIL_VERIFICATION_ATTEMPTS = 5;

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

function hashEmailVerificationCode(code) {
  return crypto.createHmac('sha256', env.jwtAccessSecret).update(code).digest('hex');
}

async function sendEmailVerificationCode(user) {
  const code = crypto.randomInt(100000, 1000000).toString();
  user.emailVerificationCodeHash = hashEmailVerificationCode(code);
  user.emailVerificationExpiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);
  user.emailVerificationAttempts = 0;
  user.emailVerificationSentAt = new Date();
  await user.save();

  let mailResult;
  try {
    mailResult = await sendMail({
      to: user.email,
      subject: 'Xác nhận email - LuminaLED',
      text: `Mã xác nhận email LuminaLED của bạn là ${code}. Mã có hiệu lực trong 10 phút.`,
      html: `<p>Mã xác nhận email LuminaLED của bạn là:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.</p>`,
    });
  } catch (error) {
    user.emailVerificationCodeHash = null;
    user.emailVerificationExpiresAt = null;
    user.emailVerificationAttempts = 0;
    user.emailVerificationSentAt = null;
    await user.save();
    throw error;
  }

  return env.isDev && mailResult?.skipped ? code : undefined;
}

export async function register(req, res) {
  const { name, email, phone, password } = req.validated;
  const normalizedEmail = email.toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });
  if (user?.emailVerified) {
    return res.status(409).json({ message: 'Email này đã được đăng ký.' });
  }

  if (!user) {
    const passwordHash = await bcrypt.hash(password, 10);
    user = await User.create({
      name,
      email: normalizedEmail,
      phone: phone || '',
      passwordHash,
      role: 'user',
      emailVerified: false,
    });
  } else if (
    user.emailVerificationSentAt &&
    Date.now() - user.emailVerificationSentAt.getTime() < EMAIL_VERIFICATION_RESEND_DELAY_MS
  ) {
    return res.json({
      message: 'Tài khoản đã đăng ký nhưng email chưa xác nhận. Hãy nhập mã đã gửi hoặc yêu cầu gửi lại.',
      email: user.email,
    });
  }

  const devVerificationCode = await sendEmailVerificationCode(user);
  res.status(201).json({
    message: 'Mã xác nhận đã được gửi đến email của bạn.',
    email: user.email,
    ...(devVerificationCode ? { devVerificationCode } : {}),
  });
}

export async function verifyEmail(req, res) {
  const { email, code } = req.validated;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.emailVerified) {
    return res.status(400).json({ message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' });
  }

  if (
    !user.emailVerificationCodeHash ||
    !user.emailVerificationExpiresAt ||
    user.emailVerificationExpiresAt <= new Date()
  ) {
    return res.status(400).json({ message: 'Mã xác nhận không hợp lệ hoặc đã hết hạn. Hãy gửi mã mới.' });
  }

  if (user.emailVerificationAttempts >= MAX_EMAIL_VERIFICATION_ATTEMPTS) {
    return res.status(429).json({ message: 'Bạn đã nhập sai mã quá nhiều lần. Hãy gửi mã xác nhận mới.' });
  }

  const storedHash = Buffer.from(user.emailVerificationCodeHash, 'hex');
  const submittedHash = Buffer.from(hashEmailVerificationCode(code), 'hex');
  if (storedHash.length !== submittedHash.length || !crypto.timingSafeEqual(storedHash, submittedHash)) {
    user.emailVerificationAttempts += 1;
    await user.save();
    return res.status(400).json({ message: 'Mã xác nhận không chính xác.' });
  }

  user.emailVerified = true;
  user.emailVerificationCodeHash = null;
  user.emailVerificationExpiresAt = null;
  user.emailVerificationAttempts = 0;
  user.emailVerificationSentAt = null;
  await user.save();

  res.json({ message: 'Xác nhận email thành công. Bạn có thể đăng nhập.' });
}

export async function resendVerification(req, res) {
  const { email } = req.validated;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.emailVerified) {
    return res.json({ message: 'Nếu email chưa xác nhận, mã mới sẽ được gửi đến hộp thư của bạn.' });
  }

  if (
    user.emailVerificationSentAt &&
    Date.now() - user.emailVerificationSentAt.getTime() < EMAIL_VERIFICATION_RESEND_DELAY_MS
  ) {
    return res.status(429).json({ message: 'Vui lòng đợi 1 phút trước khi yêu cầu gửi mã mới.' });
  }

  const devVerificationCode = await sendEmailVerificationCode(user);
  res.json({
    message: 'Nếu email chưa xác nhận, mã mới sẽ được gửi đến hộp thư của bạn.',
    ...(devVerificationCode ? { devVerificationCode } : {}),
  });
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
  if (!user.emailVerified) {
    return res.status(403).json({
      message: 'Vui lòng xác nhận email trước khi đăng nhập.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.json({ accessToken, user: publicUser(user) });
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
  if (!user.emailVerified) {
    return res.status(403).json({
      message: 'Vui lòng xác nhận email trước khi đăng nhập.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.json({ accessToken, user: publicUser(user) });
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
