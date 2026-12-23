import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';

export async function getDashboardStats(req, res) {
  const range = req.query.range || '30d'; // 7d | 30d | 12m
  const now = new Date();
  let startDate = new Date(now);
  let dateFormat = '%Y-%m-%d';

  if (range === '7d') {
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
  } else if (range === '12m') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    dateFormat = '%Y-%m';
  } else {
    startDate.setDate(now.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
  }

  const [
    totalRevenueAgg,
    totalOrders,
    pendingOrders,
    totalProducts,
    totalCustomers,
    statusCounts,
    revenueSeries,
    topProducts,
    lowStockProducts,
    recentOrders,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, revenue: { $sum: '$total' } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Product.countDocuments(),
    User.countDocuments({ role: 'user' }),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: startDate }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.find({ isActive: true })
      .sort({ soldCount: -1 })
      .limit(5)
      .select('name slug images minPrice soldCount totalStock')
      .lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$variants' },
      { $match: { 'variants.stock': { $lte: 5 } } },
      { $sort: { 'variants.stock': 1, name: 1 } },
      { $limit: 6 },
      {
        $project: {
          name: 1,
          slug: 1,
          variantId: '$variants._id',
          sku: '$variants.sku',
          stock: '$variants.stock',
        },
      },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('orderCode shippingAddress total status paymentMethod paymentStatus createdAt')
      .lean(),
  ]);

  res.json({
    summary: {
      totalRevenue: totalRevenueAgg[0]?.revenue || 0,
      totalOrders,
      pendingOrders,
      totalProducts,
      totalCustomers,
    },
    statusCounts: statusCounts.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {}),
    revenueSeries: revenueSeries.map((r) => ({
      date: r._id,
      revenue: r.revenue,
      orders: r.orders,
    })),
    topProducts,
    lowStockProducts,
    recentOrders,
  });
}
