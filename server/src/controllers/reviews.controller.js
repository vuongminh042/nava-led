import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';

async function recomputeProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId, isApproved: true } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      ratingAvg: Math.round(stats[0].avg * 10) / 10,
      ratingCount: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, { ratingAvg: 0, ratingCount: 0 });
  }
}

export async function listProductReviews(req, res) {
  const reviews = await Review.find({ product: req.params.productId, isApproved: true })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  let canReview = false;
  if (req.user) {
    const purchased = await Order.exists({
      user: req.user._id,
      status: 'completed',
      'items.product': req.params.productId,
    });
    const alreadyReviewed = await Review.exists({
      product: req.params.productId,
      user: req.user._id,
    });
    canReview = Boolean(purchased && !alreadyReviewed);
  }

  res.json({ items: reviews, canReview });
}

export async function createReview(req, res) {
  const { productId, rating, comment } = req.validated;
  const order = await Order.findOne({
    user: req.user._id,
    status: 'completed',
    'items.product': productId,
  });

  if (!order) {
    return res.status(403).json({ message: 'Chỉ khách hàng đã mua và nhận hàng thành công mới có thể đánh giá.' });
  }

  const existing = await Review.findOne({ product: productId, user: req.user._id });
  if (existing) {
    return res.status(409).json({ message: 'Bạn đã đánh giá sản phẩm này rồi.' });
  }

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    order: order._id,
    rating,
    comment,
    isApproved: true,
  });

  await recomputeProductRating(review.product);
  const populated = await review.populate('user', 'name avatar');
  res.status(201).json({ review: populated });
}

// Admin
export async function listAllReviewsAdmin(req, res) {
  const filter = {};
  if (req.query.status === 'approved') filter.isApproved = true;
  if (req.query.status === 'hidden') filter.isApproved = false;

  const items = await Review.find(filter)
    .populate('user', 'name email')
    .populate('product', 'name slug images')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ items });
}

export async function updateReviewAdmin(req, res) {
  const { isApproved, adminReply } = req.validated;
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Không tìm thấy đánh giá.' });

  if (isApproved !== undefined) review.isApproved = isApproved;
  if (adminReply !== undefined) review.adminReply = adminReply;
  await review.save();
  await recomputeProductRating(review.product);
  res.json({ review });
}

export async function deleteReviewAdmin(req, res) {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) return res.status(404).json({ message: 'Không tìm thấy đánh giá.' });
  await recomputeProductRating(review.product);
  res.json({ message: 'Đã xóa đánh giá.' });
}
