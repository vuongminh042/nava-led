import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Brand } from '../models/Brand.js';
import { slugify } from '../utils/slugify.js';
import { escapeRegex } from '../utils/sanitize.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';

function parseListParam(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

export async function listProducts(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
  const filter = {};

  if (req.query.includeInactive !== 'true' || req.user?.role !== 'admin') {
    filter.isActive = true;
  }

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { shortDescription: rx }, { 'variants.sku': rx }];
  }

  if (req.query.category) {
    const catParam = String(req.query.category).trim();
    if (mongoose.Types.ObjectId.isValid(catParam)) {
      filter.category = catParam;
    } else {
      const cat = await Category.findOne({ slug: catParam }).lean();
      if (cat) {
        const subCats = await Category.find({ parent: cat._id }).select('_id').lean();
        filter.category = { $in: [cat._id, ...subCats.map((s) => s._id)] };
      } else {
        return res.json({ items: [], total: 0, page, limit, totalPages: 0 });
      }
    }
  }

  if (req.query.brand) {
    const brandParam = String(req.query.brand).trim();
    if (mongoose.Types.ObjectId.isValid(brandParam)) {
      filter.brand = brandParam;
    } else {
      const brand = await Brand.findOne({ slug: brandParam }).lean();
      if (brand) filter.brand = brand._id;
      else return res.json({ items: [], total: 0, page, limit, totalPages: 0 });
    }
  }

  // LED filters: price, dimensions, light color, and wattage
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  if (!Number.isNaN(minPrice) && req.query.minPrice !== undefined && req.query.minPrice !== '') {
    filter.maxPrice = { ...(filter.maxPrice || {}), $gte: minPrice };
  }
  if (!Number.isNaN(maxPrice) && req.query.maxPrice !== undefined && req.query.maxPrice !== '') {
    filter.minPrice = { ...(filter.minPrice || {}), $lte: maxPrice };
  }

  const lightColors = parseListParam(req.query.lightColor);
  if (lightColors.length) filter.lightColors = { $in: lightColors };

  const wattages = parseListParam(req.query.wattage);
  if (wattages.length) filter.wattages = { $in: wattages };

  const dimensionsList = parseListParam(req.query.dimensions);
  if (dimensionsList.length) filter.dimensionsList = { $in: dimensionsList };

  if (req.query.inStock === 'true') filter.totalStock = { $gt: 0 };
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.onSale === 'true') {
    filter.variants = {
      $elemMatch: { salePrice: { $gt: 0 } },
    };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    bestseller: { soldCount: -1, createdAt: -1 },
    price_asc: { minPrice: 1, createdAt: -1 },
    price_desc: { maxPrice: -1, createdAt: -1 },
    rating: { ratingAvg: -1, ratingCount: -1 },
  };
  const sort = sortMap[req.query.sort] || { createdAt: -1 };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
}

export async function getFilterOptions(_req, res) {
  const [agg] = await Product.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        lightColors: { $addToSet: '$lightColors' },
        wattages: { $addToSet: '$wattages' },
        dimensions: { $addToSet: '$dimensionsList' },
        minPrice: { $min: '$minPrice' },
        maxPrice: { $max: '$maxPrice' },
      },
    },
  ]);

  const flattenUnique = (arr = []) => [...new Set(arr.flat().filter(Boolean))].sort((a, b) => {
    const na = parseFloat(a);
    const nb = parseFloat(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
    return String(a).localeCompare(String(b), 'vi');
  });

  res.json({
    lightColors: flattenUnique(agg?.lightColors),
    wattages: flattenUnique(agg?.wattages),
    dimensions: flattenUnique(agg?.dimensions),
    minPrice: agg?.minPrice ?? 0,
    maxPrice: agg?.maxPrice ?? 5000000,
  });
}

export async function searchSuggestions(req, res) {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ items: [] });

  const rx = new RegExp(escapeRegex(q), 'i');
  const items = await Product.find({
    isActive: true,
    $or: [{ name: rx }, { 'variants.sku': rx }],
  })
    .select('name slug images minPrice maxPrice category')
    .populate('category', 'name')
    .limit(6)
    .lean();

  res.json({ items });
}

export async function getProductBySlug(req, res) {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true })
    .populate('category', 'name slug')
    .populate('brand', 'name slug origin logo')
    .lean();

  if (!product) {
    return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
  }

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category?._id,
    isActive: true,
  })
    .select('name slug images variants minPrice maxPrice ratingAvg ratingCount soldCount brand category')
    .populate('brand', 'name')
    .limit(4)
    .lean();

  res.json({ product, related });
}

export async function getProductById(req, res) {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .lean();
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
  res.json({ product });
}

export async function createProduct(req, res) {
  const data = req.validated;
  const baseSlug = data.slug ? slugify(data.slug) : slugify(data.name);
  const exists = await Product.findOne({ slug: baseSlug });
  const finalSlug = exists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const product = new Product({
    ...data,
    slug: finalSlug,
    brand: data.brand || null,
  });
  await product.save();
  res.status(201).json({ product });
}

export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

  const data = req.validated;
  if (data.variants) {
    const stockChanged = data.variants.some((inputVariant) => {
      if (!inputVariant._id) return false;
      const currentVariant = product.variants.id(inputVariant._id);
      return currentVariant && inputVariant.stock !== currentVariant.stock;
    });
    if (stockChanged) {
      return res.status(400).json({ message: 'Hãy cập nhật tồn kho tại mục Quản lý tồn kho để lưu lịch sử điều chỉnh.' });
    }
  }

  const oldPublicIds = (product.images || []).map((img) => img.publicId).filter(Boolean);
  const newPublicIds = (data.images || product.images || []).map((img) => img.publicId).filter(Boolean);

  Object.assign(product, {
    ...data,
    slug: data.slug ? slugify(data.slug) : product.slug,
    brand: data.brand === '' ? null : data.brand ?? product.brand,
  });
  await product.save();

  // Clean up removed images from Cloudinary
  const removed = oldPublicIds.filter((id) => !newPublicIds.includes(id));
  removed.forEach((id) => deleteFromCloudinary(id).catch(() => {}));

  res.json({ product });
}

export async function toggleProductActive(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
  product.isActive = !product.isActive;
  await product.save();
  res.json({ product });
}

export async function deleteProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

  (product.images || []).forEach((img) => {
    if (img.publicId) deleteFromCloudinary(img.publicId).catch(() => {});
  });
  await product.deleteOne();
  res.json({ message: 'Đã xóa sản phẩm.' });
}
