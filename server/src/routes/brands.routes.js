import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { brandSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/brands.controller.js';

const router = Router();
router.get('/', asyncHandler(ctrl.listBrands));
router.post('/', requireAuth, requireAdmin, validateBody(brandSchema), asyncHandler(ctrl.createBrand));
router.put('/:id', requireAuth, requireAdmin, validateBody(brandSchema.partial()), asyncHandler(ctrl.updateBrand));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.deleteBrand));

export default router;
