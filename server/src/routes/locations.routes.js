import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as ctrl from '../controllers/locations.controller.js';

const router = Router();

// Danh mục địa danh công khai (Tỉnh/Thành phố -> Phường/Xã)
router.get('/provinces', asyncHandler(ctrl.listProvinces));
router.get('/provinces/:code/wards', asyncHandler(ctrl.listWards));

export default router;
