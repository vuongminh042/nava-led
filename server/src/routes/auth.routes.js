import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
} from '../validators/schemas.js';
import * as ctrl from '../controllers/auth.controller.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { message: 'Quá nhiều yêu cầu xác thực, vui lòng thử lại sau.' },
});
const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Quá nhiều yêu cầu xác nhận email, vui lòng thử lại sau.' },
});

router.post('/register', authLimiter, validateBody(registerSchema), asyncHandler(ctrl.register));
router.post('/verify-email', verificationLimiter, validateBody(verifyEmailSchema), asyncHandler(ctrl.verifyEmail));
router.post('/resend-verification', verificationLimiter, validateBody(resendVerificationSchema), asyncHandler(ctrl.resendVerification));
router.post('/login', authLimiter, validateBody(loginSchema), asyncHandler(ctrl.login));
router.post('/admin/login', authLimiter, validateBody(loginSchema), asyncHandler(ctrl.adminLogin));
router.post('/refresh', asyncHandler(ctrl.refresh));
router.post('/logout', asyncHandler(ctrl.logout));
router.get('/me', requireAuth, asyncHandler(ctrl.me));
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), asyncHandler(ctrl.forgotPassword));
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), asyncHandler(ctrl.resetPassword));

// Google OAuth routes
router.get('/google/login', ctrl.googleLogin);
router.get('/google/callback', ctrl.googleCallback);

export default router;
