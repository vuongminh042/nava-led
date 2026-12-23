import { Wishlist } from '../models/Wishlist.js';

export async function getWishlist(req, res) {
  const doc = await Wishlist.findOne({ user: req.user._id })
    .populate({
      path: 'products',
      match: { isActive: true },
      populate: [
        { path: 'brand', select: 'name' },
        { path: 'category', select: 'name slug' },
      ],
    })
    .lean();
  res.json({ items: doc?.products || [] });
}

export async function toggleWishlist(req, res) {
  const { productId } = req.params;
  let doc = await Wishlist.findOne({ user: req.user._id });
  if (!doc) {
    doc = new Wishlist({ user: req.user._id, products: [] });
  }

  const idx = doc.products.findIndex((p) => p.toString() === productId);
  let added = false;
  if (idx >= 0) {
    doc.products.splice(idx, 1);
  } else {
    doc.products.push(productId);
    added = true;
  }
  await doc.save();

  const populated = await Wishlist.findById(doc._id)
    .populate({
      path: 'products',
      match: { isActive: true },
      populate: [
        { path: 'brand', select: 'name' },
        { path: 'category', select: 'name slug' },
      ],
    })
    .lean();

  res.json({ added, items: populated?.products || [] });
}

export async function removeFromWishlist(req, res) {
  const { productId } = req.params;
  const doc = await Wishlist.findOne({ user: req.user._id });
  if (doc) {
    doc.products = doc.products.filter((p) => p.toString() !== productId);
    await doc.save();
  }

  const populated = await Wishlist.findOne({ user: req.user._id })
    .populate({
      path: 'products',
      match: { isActive: true },
      populate: [
        { path: 'brand', select: 'name' },
        { path: 'category', select: 'name slug' },
      ],
    })
    .lean();

  res.json({ items: populated?.products || [] });
}
