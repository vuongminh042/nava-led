import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import * as ctrl from '../controllers/uploads.controller.js';

const router = Router();
router.get('/status', requireAuth, requireAdmin, asyncHandler(ctrl.getUploadStatus));
router.post('/avatar', requireAuth, uploadImage.single('image'), asyncHandler(ctrl.uploadSingleImage));
router.post('/image', requireAuth, requireAdmin, uploadImage.single('image'), asyncHandler(ctrl.uploadSingleImage));
router.post('/images', requireAuth, requireAdmin, uploadImage.array('images', 10), asyncHandler(ctrl.uploadMultipleImages));
router.delete('/', requireAuth, requireAdmin, asyncHandler(ctrl.removeImage));

export default router;
