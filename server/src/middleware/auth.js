import { User } from '../models/User.js';
import { verifyAccessToken } from '../utils/tokens.js';

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục.' });
    }
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select(
      '-passwordHash -refreshTokenHash -resetPasswordTokenHash -emailVerificationCodeHash -emailVerificationExpiresAt -emailVerificationAttempts -emailVerificationSentAt'
    );
    if (!user) {
      return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearer(req);
    if (!token) return next();
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select(
      '-passwordHash -refreshTokenHash -resetPasswordTokenHash -emailVerificationCodeHash -emailVerificationExpiresAt -emailVerificationAttempts -emailVerificationSentAt'
    );
    if (user && user.isActive) req.user = user;
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền truy cập khu vực quản trị.' });
  }
  return next();
}
