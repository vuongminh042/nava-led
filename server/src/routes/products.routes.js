import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { productSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/products.controller.js';

const router = Router();
router.get('/', optionalAuth, asyncHandler(ctrl.listProducts));
router.get('/filters', asyncHandler(ctrl.getFilterOptions));
router.get('/suggestions', asyncHandler(ctrl.searchSuggestions));
router.get('/id/:id', requireAuth, requireAdmin, asyncHandler(ctrl.getProductById));
router.get('/:slug', asyncHandler(ctrl.getProductBySlug));

router.post('/', requireAuth, requireAdmin, validateBody(productSchema), asyncHandler(ctrl.createProduct));
router.put('/:id', requireAuth, requireAdmin, validateBody(productSchema.partial()), asyncHandler(ctrl.updateProduct));
router.patch('/:id/toggle', requireAuth, requireAdmin, asyncHandler(ctrl.toggleProductActive));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.deleteProduct));

export default router;
