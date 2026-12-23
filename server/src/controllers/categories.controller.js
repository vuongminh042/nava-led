import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { slugify } from '../utils/slugify.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';

export async function listCategories(req, res) {
  const filter = {};
  if (req.query.includeInactive !== 'true') {
    filter.isActive = true;
  }
  const categories = await Category.find(filter)
    .populate('parent', 'name slug')
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id?.toString(), c.count]));

  res.json({
    items: categories.map((c) => ({ ...c, productCount: countMap.get(c._id.toString()) || 0 })),
  });
}

export async function createCategory(req, res) {
  const { name, description, image, parent, sortOrder, isActive } = req.validated;
  const slug = req.validated.slug ? slugify(req.validated.slug) : slugify(name);
  const exists = await Category.findOne({ slug });
  const finalSlug = exists ? `${slug}-${Date.now().toString(36)}` : slug;

  const category = await Category.create({
    name,
    slug: finalSlug,
    description: description || '',
    image: image || { url: '', publicId: '' },
    parent: parent || null,
    sortOrder: sortOrder ?? 0,
    isActive: isActive ?? true,
  });
  res.status(201).json({ category });
}

export async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Không tìm thấy danh mục.' });

  const data = req.validated;
  if (data.name !== undefined) category.name = data.name;
  if (data.slug !== undefined) category.slug = slugify(data.slug);
  if (data.description !== undefined) category.description = data.description;
  if (data.parent !== undefined) category.parent = data.parent || null;
  if (data.sortOrder !== undefined) category.sortOrder = data.sortOrder;
  if (data.isActive !== undefined) category.isActive = data.isActive;
  if (data.image !== undefined) {
    if (category.image?.publicId && category.image.publicId !== data.image.publicId) {
      deleteFromCloudinary(category.image.publicId).catch(() => {});
    }
    category.image = data.image;
  }

  await category.save();
  res.json({ category });
}

export async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Không tìm thấy danh mục.' });

  const usedCount = await Product.countDocuments({ category: category._id });
  if (usedCount > 0) {
    return res.status(400).json({ message: `Không thể xóa danh mục đang có ${usedCount} sản phẩm.` });
  }

  if (category.image?.publicId) {
    deleteFromCloudinary(category.image.publicId).catch(() => {});
  }
  await category.deleteOne();
  res.json({ message: 'Đã xóa danh mục.' });
}
