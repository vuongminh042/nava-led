import { Router } from 'express';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import categoriesRoutes from './categories.routes.js';
import brandsRoutes from './brands.routes.js';
import productsRoutes from './products.routes.js';
import cartRoutes from './cart.routes.js';
import ordersRoutes from './orders.routes.js';
import couponsRoutes from './coupons.routes.js';
import reviewsRoutes from './reviews.routes.js';
import wishlistRoutes from './wishlist.routes.js';
import settingsRoutes from './settings.routes.js';
import uploadsRoutes from './uploads.routes.js';
import adminRoutes from './admin.routes.js';
import postsRoutes from './posts.routes.js';
import locationsRoutes from './locations.routes.js';
import chatRoutes from './chat.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'LuminaLED API', time: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/categories', categoriesRoutes);
router.use('/brands', brandsRoutes);
router.use('/products', productsRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', ordersRoutes);
router.use('/coupons', couponsRoutes);
router.use('/reviews', reviewsRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/settings', settingsRoutes);
router.use('/uploads', uploadsRoutes);
router.use('/admin', adminRoutes);
router.use('/posts', postsRoutes);
router.use('/locations', locationsRoutes);
router.use('/chat', chatRoutes);

export default router;
