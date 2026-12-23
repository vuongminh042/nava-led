import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createReviewSchema, adminUpdateReviewSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/reviews.controller.js';

const router = Router();
router.get('/product/:productId', optionalAuth, asyncHandler(ctrl.listProductReviews));
router.post('/', requireAuth, validateBody(createReviewSchema), asyncHandler(ctrl.createReview));

// Admin
router.get('/', requireAuth, requireAdmin, asyncHandler(ctrl.listAllReviewsAdmin));
router.put('/:id', requireAuth, requireAdmin, validateBody(adminUpdateReviewSchema), asyncHandler(ctrl.updateReviewAdmin));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.deleteReviewAdmin));

export default router;
