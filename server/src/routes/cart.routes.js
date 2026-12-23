import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { cartItemSchema, cartUpdateSchema, cartMergeSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/cart.controller.js';

const router = Router();
router.use(requireAuth);
router.get('/', asyncHandler(ctrl.getCart));
router.post('/items', validateBody(cartItemSchema), asyncHandler(ctrl.addToCart));
router.put('/items', validateBody(cartUpdateSchema), asyncHandler(ctrl.updateCartItem));
router.delete('/items/:productId/:variantId', asyncHandler(ctrl.removeCartItem));
router.post('/merge', validateBody(cartMergeSchema), asyncHandler(ctrl.mergeCart));
router.delete('/', asyncHandler(ctrl.clearCart));

export default router;
