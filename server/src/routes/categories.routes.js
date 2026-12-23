import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { categorySchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/categories.controller.js';

const router = Router();
router.get('/', asyncHandler(ctrl.listCategories));
router.post('/', requireAuth, requireAdmin, validateBody(categorySchema), asyncHandler(ctrl.createCategory));
router.put('/:id', requireAuth, requireAdmin, validateBody(categorySchema.partial()), asyncHandler(ctrl.updateCategory));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.deleteCategory));

export default router;
