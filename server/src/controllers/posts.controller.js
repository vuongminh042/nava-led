import { Post } from '../models/Post.js';
import { slugify } from '../utils/slugify.js';
import { escapeRegex } from '../utils/sanitize.js';

async function uniqueSlug(title, excludeId = null) {
  let base = slugify(title) || 'bai-viet';
  let slug = base;
  let i = 2;
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Post.exists(query);
    if (!exists) return slug;
    slug = `${base}-${i}`;
    i += 1;
  }
}

// Public: list published posts
export async function listPosts(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 9));
  const filter = { isPublished: true };

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ title: rx }, { excerpt: rx }, { content: rx }];
  }
  if (req.query.tag) {
    filter.tags = String(req.query.tag).trim();
  }
  if (req.query.featured === 'true') {
    filter.isFeatured = true;
  }

  const [items, total] = await Promise.all([
    Post.find(filter)
      .select('-content')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter),
  ]);

  res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
}

// Public: get single published post by slug (also increments views)
export async function getPostBySlug(req, res) {
  const { slug } = req.params;
  const post = await Post.findOneAndUpdate(
    { slug: String(slug).toLowerCase(), isPublished: true },
    { $inc: { views: 1 } },
    { new: true }
  )
    .populate('author', 'name')
    .lean();
  if (!post) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });

  res.json({ post });
}

// Admin: list all posts (incl. drafts)
export async function listAllPosts(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15));
  const filter = {};

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ title: rx }, { excerpt: rx }];
  }
  if (req.query.status === 'published') filter.isPublished = true;
  if (req.query.status === 'draft') filter.isPublished = false;

  const [items, total] = await Promise.all([
    Post.find(filter)
      .select('-content')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter),
  ]);

  res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
}

// Admin: get post by id
export async function getPostByIdAdmin(req, res) {
  const post = await Post.findById(req.params.id).lean();
  if (!post) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  res.json({ post });
}

export async function createPost(req, res) {
  const data = req.validated;
  const slug = await uniqueSlug(data.title);
  const post = await Post.create({
    ...data,
    slug,
    author: req.user?._id || null,
    coverImage: data.coverImage?.url ? data.coverImage : null,
  });
  res.status(201).json({ post });
}

export async function updatePost(req, res) {
  const data = req.validated;
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });

  if (data.title && data.title !== post.title) {
    post.slug = await uniqueSlug(data.title, post._id);
  }
  Object.assign(post, data, {
    coverImage: data.coverImage !== undefined ? (data.coverImage?.url ? data.coverImage : null) : post.coverImage,
  });
  await post.save();
  res.json({ post });
}

export async function deletePost(req, res) {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  res.json({ message: 'Đã xóa bài viết.' });
}
