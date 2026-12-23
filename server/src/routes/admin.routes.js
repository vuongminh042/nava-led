import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { getDashboardStats } from '../controllers/admin.controller.js';
import { adjustInventory, listInventory, listInventoryMovements } from '../controllers/inventory.controller.js';
import { validateBody } from '../middleware/validate.js';
import { inventoryAdjustmentSchema } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/dashboard', asyncHandler(getDashboardStats));
router.get('/inventory', asyncHandler(listInventory));
router.post('/inventory/adjustments', validateBody(inventoryAdjustmentSchema), asyncHandler(adjustInventory));
router.get('/inventory/:productId/:variantId/movements', asyncHandler(listInventoryMovements));

export default router;
