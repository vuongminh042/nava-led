import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { postSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/posts.controller.js';

const router = Router();

// Public
router.get('/', asyncHandler(ctrl.listPosts));
router.get('/slug/:slug', asyncHandler(ctrl.getPostBySlug));

// Admin
router.get('/admin/all', requireAuth, requireAdmin, asyncHandler(ctrl.listAllPosts));
router.get('/admin/:id', requireAuth, requireAdmin, asyncHandler(ctrl.getPostByIdAdmin));
router.post('/', requireAuth, requireAdmin, validateBody(postSchema), asyncHandler(ctrl.createPost));
router.put('/:id', requireAuth, requireAdmin, validateBody(postSchema.partial()), asyncHandler(ctrl.updatePost));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.deletePost));

export default router;
