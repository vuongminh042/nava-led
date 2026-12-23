import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  updateProfileSchema,
  changePasswordSchema,
  addressSchema,
  adminUpdateUserSchema,
} from '../validators/schemas.js';
import * as ctrl from '../controllers/users.controller.js';

const router = Router();

router.put('/profile', requireAuth, validateBody(updateProfileSchema), asyncHandler(ctrl.updateProfile));
router.put('/password', requireAuth, validateBody(changePasswordSchema), asyncHandler(ctrl.changePassword));
router.post('/addresses', requireAuth, validateBody(addressSchema), asyncHandler(ctrl.addAddress));
router.put('/addresses/:addressId', requireAuth, validateBody(addressSchema), asyncHandler(ctrl.updateAddress));
router.delete('/addresses/:addressId', requireAuth, asyncHandler(ctrl.deleteAddress));

// Admin routes
router.get('/', requireAuth, requireAdmin, asyncHandler(ctrl.listUsers));
router.put('/:id', requireAuth, requireAdmin, validateBody(adminUpdateUserSchema), asyncHandler(ctrl.updateUserByAdmin));
router.get('/:id/orders', requireAuth, requireAdmin, asyncHandler(ctrl.getUserOrdersByAdmin));

export default router;
