import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from './AuthContext';
import { useRealtime } from '../hooks/useRealtime';

const CartContext = createContext(null);
const GUEST_KEY = 'luminaled_guest_cart';

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const prevUserId = useRef(null);

  const syncAfterLogin = useCallback(async () => {
    setLoading(true);
    try {
      const guest = loadGuestCart();
      if (guest.length > 0) {
        const { data } = await api.post('/cart/merge', {
          items: guest.map((g) => ({
            productId: g.productId,
            variantId: g.variantId,
            quantity: g.quantity,
          })),
        });
        setItems(data.items || []);
        saveGuestCart([]);
      } else {
        const { data } = await api.get('/cart');
        setItems(data.items || []);
      }
    } catch {
      // ignore initial cart fetch error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user) {
      if (prevUserId.current !== user._id) {
        prevUserId.current = user._id;
        syncAfterLogin();
      }
    } else {
      prevUserId.current = null;
      setItems(loadGuestCart());
    }
  }, [user, authLoading, syncAfterLogin]);

  // Realtime: refresh the cart when it changes elsewhere (e.g. another tab/device)
  const reloadCart = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/cart');
      setItems(data.items || []);
    } catch {
      // ignore
    }
  }, [user]);
  useRealtime(['cart', 'products'], reloadCart);

  // Realtime: đồng bộ giỏ của khách chưa đăng nhập giữa các tab (localStorage 'storage' event)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== GUEST_KEY) return;
      setItems(loadGuestCart());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addItem = async (product, variant, quantity = 1) => {
    if (!product || !variant) return;
    const unitPrice =
      variant.salePrice && variant.salePrice > 0 && variant.salePrice < variant.price
        ? variant.salePrice
        : variant.price;

    if (user) {
      try {
        const { data } = await api.post('/cart/items', {
          productId: product._id,
          variantId: variant._id,
          quantity,
        });
        setItems(data.items || []);
        toast.success('Đã thêm vào giỏ hàng');
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
      return;
    }

    setItems((prev) => {
      const next = [...prev];
      const idx = next.findIndex((i) => i.productId === product._id && i.variantId === variant._id);
      if (idx >= 0) {
        next[idx] = {
          ...next[idx],
          quantity: Math.min(variant.stock, next[idx].quantity + quantity),
        };
      } else {
        next.push({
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
          quantity: Math.min(variant.stock, quantity),
        });
      }
      saveGuestCart(next);
      return next;
    });
    toast.success('Đã thêm vào giỏ hàng');
  };

  const updateQuantity = async (productId, variantId, quantity) => {
    if (user) {
      try {
        const { data } = await api.put('/cart/items', { productId, variantId, quantity });
        setItems(data.items || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
      return;
    }

    setItems((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
          : prev.map((i) =>
              i.productId === productId && i.variantId === variantId
                ? { ...i, quantity: Math.min(i.stock || 99, quantity) }
                : i
            );
      saveGuestCart(next);
      return next;
    });
  };

  const removeItem = async (productId, variantId) => {
    if (user) {
      try {
        const { data } = await api.delete(`/cart/items/${productId}/${variantId}`);
        setItems(data.items || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
      return;
    }

    setItems((prev) => {
      const next = prev.filter((i) => !(i.productId === productId && i.variantId === variantId));
      saveGuestCart(next);
      return next;
    });
  };

  const clearCart = async () => {
    if (user) {
      try {
        await api.delete('/cart');
      } catch {
        // ignore
      }
    } else {
      saveGuestCart([]);
    }
    setItems([]);
  };

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    return { itemCount, subtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{ items, loading, addItem, updateQuantity, removeItem, clearCart, ...summary }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
