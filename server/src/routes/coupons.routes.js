import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { couponSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/coupons.controller.js';

const router = Router();
router.post('/validate', asyncHandler(ctrl.validateCoupon));
router.get('/active', asyncHandler(ctrl.listActiveCoupons));

// Admin
router.get('/', requireAuth, requireAdmin, asyncHandler(ctrl.listAllCoupons));
router.post('/', requireAuth, requireAdmin, validateBody(couponSchema), asyncHandler(ctrl.createCoupon));
router.put('/:id', requireAuth, requireAdmin, validateBody(couponSchema.partial()), asyncHandler(ctrl.updateCoupon));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.deleteCoupon));

export default router;
