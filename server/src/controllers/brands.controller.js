import { Brand } from '../models/Brand.js';
import { Product } from '../models/Product.js';
import { slugify } from '../utils/slugify.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';

export async function listBrands(req, res) {
  const filter = {};
  if (req.query.includeInactive !== 'true') {
    filter.isActive = true;
  }
  const brands = await Brand.find(filter).sort({ name: 1 }).lean();

  const counts = await Product.aggregate([
    { $match: { isActive: true, brand: { $ne: null } } },
    { $group: { _id: '$brand', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id?.toString(), c.count]));

  res.json({
    items: brands.map((b) => ({ ...b, productCount: countMap.get(b._id.toString()) || 0 })),
  });
}

export async function createBrand(req, res) {
  const { name, description, logo, origin, isActive } = req.validated;
  const slug = req.validated.slug ? slugify(req.validated.slug) : slugify(name);
  const exists = await Brand.findOne({ slug });
  const finalSlug = exists ? `${slug}-${Date.now().toString(36)}` : slug;

  const brand = await Brand.create({
    name,
    slug: finalSlug,
    description: description || '',
    logo: logo || { url: '', publicId: '' },
    origin: origin || '',
    isActive: isActive ?? true,
  });
  res.status(201).json({ brand });
}

export async function updateBrand(req, res) {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Không tìm thấy thương hiệu.' });

  const data = req.validated;
  if (data.name !== undefined) brand.name = data.name;
  if (data.slug !== undefined) brand.slug = slugify(data.slug);
  if (data.description !== undefined) brand.description = data.description;
  if (data.origin !== undefined) brand.origin = data.origin;
  if (data.isActive !== undefined) brand.isActive = data.isActive;
  if (data.logo !== undefined) {
    if (brand.logo?.publicId && brand.logo.publicId !== data.logo.publicId) {
      deleteFromCloudinary(brand.logo.publicId).catch(() => {});
    }
    brand.logo = data.logo;
  }

  await brand.save();
  res.json({ brand });
}

export async function deleteBrand(req, res) {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return res.status(404).json({ message: 'Không tìm thấy thương hiệu.' });

  const usedCount = await Product.countDocuments({ brand: brand._id });
  if (usedCount > 0) {
    return res.status(400).json({ message: `Không thể xóa thương hiệu đang có ${usedCount} sản phẩm.` });
  }

  if (brand.logo?.publicId) {
    deleteFromCloudinary(brand.logo.publicId).catch(() => {});
  }
  await brand.deleteOne();
  res.json({ message: 'Đã xóa thương hiệu.' });
}
