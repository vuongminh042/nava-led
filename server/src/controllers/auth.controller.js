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
import { OAuth2Client } from 'google-auth-library';

// Google OAuth credentials from environment variables
const googleClientId = process.env.GOOGLE_CLIENT_ID || env.googleClientId;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || env.googleClientSecret;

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

// --- Google OAuth ---

const GOOGLE_OAUTH_STATE_COOKIE = 'google_oauth_state';

// redirect_uri gửi lên Google phải TRÙNG TUYỆT ĐỐI với 1 trong các
// "Authorized redirect URIs" của OAuth 2.0 Client ID trong Google Cloud Console,
// nếu không Google sẽ trả về: Error 400: redirect_uri_mismatch.
// Đồng thời nó cũng phải là URL công khai của server (cùng domain với client).
function googleRedirectUri() {
  const fallback = `${env.clientUrl}/api/auth/google/callback`;
  const configured = (env.googleRedirectUri || process.env.GOOGLE_REDIRECT_URI || '').trim();
  if (!configured) return fallback;

  // Chặn trường hợp copy nguyên .env local (localhost) lên môi trường production:
  // Google vẫn báo redirect_uri_mismatch, còn nếu Google cho qua thì trình duyệt
  // sẽ bị đẩy về localhost và đăng nhập hỏng.
  const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(configured);
  if (!env.isDev && isLocalhost) {
    console.error(
      `[GOOGLE OAuth] GOOGLE_REDIRECT_URI="${configured}" là địa chỉ localhost nhưng NODE_ENV=production. ` +
        `Bỏ qua giá trị này và dùng "${fallback}". Hãy sửa lại biến môi trường GOOGLE_REDIRECT_URI.`
    );
    return fallback;
  }

  return configured;
}

// Hiển thị lỗi đăng nhập Google trên trang Login của client
function redirectGoogleError(res, message) {
  const url = new URL(`${env.clientUrl}/login`);
  url.searchParams.set('googleError', message);
  return res.redirect(url.toString());
}

// Step 1: Redirect user to Google consent screen
export function googleLogin(req, res) {
  if (!googleClientId || !googleClientSecret) {
    return redirectGoogleError(res, 'Google OAuth chưa được cấu hình.');
  }

  const state = crypto.randomBytes(16).toString('hex');
  res.cookie(GOOGLE_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: !env.isDev,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000, // 10 phút
    path: '/api/auth/google',
  });

  const params = new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'profile email',
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

// Step 2: Google callback handler - exchange code for tokens
export async function googleCallback(req, res) {
  const { code, state, error } = req.query;

  // Người dùng từ chối cấp quyền trên màn hình Google
  if (error) {
    return redirectGoogleError(res, 'Bạn đã hủy đăng nhập Google.');
  }
  if (!code) {
    return redirectGoogleError(res, 'Thiếu mã xác thực từ Google.');
  }

  // Kiểm tra state để chống CSRF
  const savedState = req.cookies?.[GOOGLE_OAUTH_STATE_COOKIE];
  res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE, { path: '/api/auth/google' });
  if (!state || !savedState || state !== savedState) {
    return redirectGoogleError(res, 'Phiên đăng nhập Google không hợp lệ, vui lòng thử lại.');
  }

  try {
    // Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        client_id: googleClientId,
        client_secret: googleClientSecret,
        redirect_uri: googleRedirectUri(),
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}));
      console.error('[GOOGLE OAuth] Token exchange error:', errorData);
      return redirectGoogleError(res, 'Không thể xác thực với Google, vui lòng thử lại.');
    }

    const tokens = await tokenResponse.json();
    const { id_token: idToken, refresh_token: googleRefreshToken } = tokens;

    // Verify the ID token with Google
    const client = new OAuth2Client(googleClientId);
    const ticket = await client.verifyIdToken({
      idToken,
      audience: googleClientId,
    });

    const payload = ticket.getPayload();
    const googleId = payload.sub;
    const email = payload.email?.toLowerCase();
    const name = payload.name || payload.given_name || 'Google User';
    const picture = payload.picture || '';

    if (!email) {
      return redirectGoogleError(res, 'Tài khoản Google không có email.');
    }

    // Find or create user
    let user = await User.findOne({ googleId });

    if (user) {
      // User exists - cập nhật token Google
      if (googleRefreshToken) user.googleToken = googleRefreshToken;
      user.emailVerified = true;
      await user.save();
    } else {
      // Chưa có googleId - kiểm tra email đã đăng ký bằng mật khẩu chưa
      const existingByEmail = await User.findOne({ email });

      if (existingByEmail) {
        // Email đã tồn tại - liên kết tài khoản Google
        existingByEmail.googleId = googleId;
        if (googleRefreshToken) existingByEmail.googleToken = googleRefreshToken;
        existingByEmail.emailVerified = true;
        if (!existingByEmail.avatar?.url && picture) {
          existingByEmail.avatar = { url: picture, publicId: '' };
        }
        await existingByEmail.save();
        user = existingByEmail;
      } else {
        // New user - tạo tài khoản mới bằng thông tin Google
        const randomPassword = crypto.randomBytes(32).toString('hex');
        user = await User.create({
          name,
          email,
          phone: '',
          passwordHash: await bcrypt.hash(randomPassword, 10),
          avatar: { url: picture, publicId: '' },
          role: 'user',
          isActive: true,
          emailVerified: true,
          googleId,
          googleToken: googleRefreshToken || null,
        });
      }
    }

    // Issue session (refresh cookie) - client sẽ tự gọi /auth/refresh để lấy access token
    const refreshToken = signRefreshToken(user);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

    // Chuyển hướng về trang chủ - AuthContext sẽ khôi phục phiên đăng nhập
    res.redirect(`${env.clientUrl}/`);
  } catch (error) {
    console.error('[GOOGLE OAuth] Lỗi:', error.message);
    return redirectGoogleError(res, 'Lỗi hệ thống khi đăng nhập Google, vui lòng thử lại.');
  }
}
