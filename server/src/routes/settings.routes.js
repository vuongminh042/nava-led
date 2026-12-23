import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { settingsSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/settings.controller.js';

const router = Router();
router.get('/', asyncHandler(ctrl.getPublicSettings));
router.put('/', requireAuth, requireAdmin, validateBody(settingsSchema), asyncHandler(ctrl.updateSettings));

export default router;
