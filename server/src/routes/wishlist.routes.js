import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import * as ctrl from '../controllers/wishlist.controller.js';

const router = Router();
router.use(requireAuth);
router.get('/', asyncHandler(ctrl.getWishlist));
router.post('/:productId/toggle', asyncHandler(ctrl.toggleWishlist));
router.delete('/:productId', asyncHandler(ctrl.removeFromWishlist));

export default router;
