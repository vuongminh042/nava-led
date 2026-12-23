import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';

async function hydrateCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name slug images variants isActive',
  });
  if (!cart) return { items: [] };

  const validItems = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) continue;
    const variant = product.variants.id(item.variantId);
    if (!variant) continue;
    const unitPrice =
      variant.salePrice && variant.salePrice > 0 && variant.salePrice < variant.price
        ? variant.salePrice
        : variant.price;
    validItems.push({
      productId: product._id,
      variantId: variant._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0]?.url || '',
      sku: variant.sku,
      lightColor: variant.lightColor,
      wattage: variant.wattage,
      dimensions: variant.dimensions,
      price: variant.price,
      salePrice: variant.salePrice,
      unitPrice,
      stock: variant.stock,
      quantity: Math.min(item.quantity, Math.max(1, variant.stock)),
    });
  }
  return { items: validItems };
}

export async function getCart(req, res) {
  const data = await hydrateCart(req.user._id);
  res.json(data);
}

export async function addToCart(req, res) {
  const { productId, variantId, quantity } = req.validated;
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

  const variant = product.variants.id(variantId);
  if (!variant) return res.status(404).json({ message: 'Không tìm thấy biến thể sản phẩm.' });
  if (variant.stock <= 0) return res.status(400).json({ message: 'Sản phẩm đã hết hàng.' });

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existing = cart.items.find(
    (i) => i.product.toString() === productId && i.variantId.toString() === variantId
  );
  if (existing) {
    existing.quantity = Math.min(variant.stock, existing.quantity + quantity);
  } else {
    cart.items.push({ product: productId, variantId, quantity: Math.min(variant.stock, quantity) });
  }

  await cart.save();
  res.json(await hydrateCart(req.user._id));
}

export async function updateCartItem(req, res) {
  const { productId, variantId, quantity } = req.validated;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) return res.json({ items: [] });

  if (quantity <= 0) {
    cart.items = cart.items.filter(
      (i) => !(i.product.toString() === productId && i.variantId.toString() === variantId)
    );
  } else {
    const product = await Product.findById(productId);
    const variant = product?.variants.id(variantId);
    if (!variant) return res.status(404).json({ message: 'Không tìm thấy biến thể.' });
    const existing = cart.items.find(
      (i) => i.product.toString() === productId && i.variantId.toString() === variantId
    );
    if (existing) existing.quantity = Math.min(variant.stock, quantity);
  }

  await cart.save();
  res.json(await hydrateCart(req.user._id));
}

export async function removeCartItem(req, res) {
  const { productId, variantId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) return res.json({ items: [] });

  cart.items = cart.items.filter(
    (i) => !(i.product.toString() === productId && i.variantId.toString() === variantId)
  );
  await cart.save();
  res.json(await hydrateCart(req.user._id));
}

export async function mergeCart(req, res) {
  const { items } = req.validated;
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  for (const incoming of items) {
    const product = await Product.findOne({ _id: incoming.productId, isActive: true });
    if (!product) continue;
    const variant = product.variants.id(incoming.variantId);
    if (!variant || variant.stock <= 0) continue;

    const existing = cart.items.find(
      (i) => i.product.toString() === incoming.productId && i.variantId.toString() === incoming.variantId
    );
    if (existing) {
      existing.quantity = Math.min(variant.stock, existing.quantity + incoming.quantity);
    } else {
      cart.items.push({
        product: product._id,
        variantId: variant._id,
        quantity: Math.min(variant.stock, incoming.quantity),
      });
    }
  }

  await cart.save();
  res.json(await hydrateCart(req.user._id));
}

export async function clearCart(req, res) {
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
  res.json({ items: [] });
}
