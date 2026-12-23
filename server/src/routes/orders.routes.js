import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/orders.controller.js';

const router = Router();

// Yêu cầu đăng nhập để tạo đơn hàng
router.post('/', requireAuth, validateBody(createOrderSchema), asyncHandler(ctrl.createOrder));
router.get('/track', asyncHandler(ctrl.trackOrder));
router.get('/code/:code', asyncHandler(ctrl.getOrderByCodePublic));

// Logged-in customer
router.get('/my', requireAuth, asyncHandler(ctrl.listMyOrders));
router.get('/my/:id', requireAuth, asyncHandler(ctrl.getMyOrderDetail));
router.post('/my/:id/cancel', requireAuth, asyncHandler(ctrl.cancelMyOrder));

// Admin
router.get('/', requireAuth, requireAdmin, asyncHandler(ctrl.listAllOrders));
router.get('/:id', requireAuth, requireAdmin, asyncHandler(ctrl.getOrderByIdAdmin));
router.put('/:id/status', requireAuth, requireAdmin, validateBody(updateOrderStatusSchema), asyncHandler(ctrl.updateOrderStatusAdmin));

export default router;
