import mongoose from 'mongoose';
import { InventoryMovement } from '../models/InventoryMovement.js';
import { Product } from '../models/Product.js';
import { escapeRegex } from '../utils/sanitize.js';

const LOW_STOCK_THRESHOLD = 5;

export async function listInventory(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const productMatch = {};
  const variantMatch = {};

  if (req.query.category) {
    if (!mongoose.Types.ObjectId.isValid(req.query.category)) {
      return res.status(400).json({ message: 'Danh mục không hợp lệ.' });
    }
    productMatch.category = new mongoose.Types.ObjectId(req.query.category);
  }

  if (req.query.search) {
    const search = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    variantMatch.$or = [
      { name: search },
      { 'variants.sku': search },
      { 'variants.lightColor': search },
      { 'variants.wattage': search },
      { 'variants.dimensions': search },
    ];
  }
  if (req.query.lowStock === 'true') {
    variantMatch['variants.stock'] = { $lte: LOW_STOCK_THRESHOLD };
  }

  const [result] = await Product.aggregate([
    { $match: productMatch },
    { $unwind: '$variants' },
    ...(Object.keys(variantMatch).length ? [{ $match: variantMatch }] : []),
    { $sort: { name: 1, 'variants.sku': 1 } },
    {
      $facet: {
        items: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $lookup: {
              from: 'categories',
              localField: 'category',
              foreignField: '_id',
              as: 'category',
            },
          },
          { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              productId: '$_id',
              name: 1,
              image: { $ifNull: [{ $arrayElemAt: ['$images.url', 0] }, ''] },
              category: '$category.name',
              isActive: 1,
              variantId: '$variants._id',
              sku: '$variants.sku',
              lightColor: '$variants.lightColor',
              wattage: '$variants.wattage',
              dimensions: '$variants.dimensions',
              stock: '$variants.stock',
              totalStock: 1,
            },
          },
        ],
        metadata: [{ $count: 'total' }],
      },
    },
  ]);
  const total = result?.metadata[0]?.total || 0;

  res.json({
    items: result?.items || [],
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    lowStockThreshold: LOW_STOCK_THRESHOLD,
  });
}

export async function adjustInventory(req, res) {
  const { productId, variantId, type, quantity, reason } = req.validated;
  if (!mongoose.Types.ObjectId.isValid(productId) || !mongoose.Types.ObjectId.isValid(variantId)) {
    return res.status(400).json({ message: 'Sản phẩm hoặc biến thể không hợp lệ.' });
  }

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

  const variant = product.variants.id(variantId);
  if (!variant) return res.status(404).json({ message: 'Không tìm thấy biến thể sản phẩm.' });

  const previousStock = variant.stock;
  let newStock;
  if (type === 'inbound') {
    newStock = previousStock + quantity;
  } else if (type === 'outbound') {
    if (quantity > previousStock) {
      return res.status(400).json({ message: `Chỉ còn ${previousStock} sản phẩm trong kho.` });
    }
    newStock = previousStock - quantity;
  } else {
    newStock = quantity;
  }

  if (newStock === previousStock) {
    return res.status(400).json({ message: 'Số lượng mới không thay đổi tồn kho hiện tại.' });
  }

  variant.stock = newStock;
  await product.save();

  const [movement] = await InventoryMovement.create([
    {
      product: product._id,
      variantId: variant._id,
      sku: variant.sku,
      type,
      quantity,
      change: newStock - previousStock,
      previousStock,
      newStock,
      reason,
      changedBy: req.user._id,
    },
  ]);

  res.status(201).json({ movement, stock: newStock });
}

export async function listInventoryMovements(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.productId) || !mongoose.Types.ObjectId.isValid(req.params.variantId)) {
    return res.status(400).json({ message: 'Sản phẩm hoặc biến thể không hợp lệ.' });
  }

  const items = await InventoryMovement.find({
    product: req.params.productId,
    variantId: req.params.variantId,
  })
    .populate('changedBy', 'name')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({ items });
}
