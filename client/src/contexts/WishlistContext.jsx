import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from './AuthContext';
import { useRealtime } from '../hooks/useRealtime';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);

  const reloadWishlist = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/wishlist');
      setItems(data.items || []);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setItems([]);
      return;
    }
    reloadWishlist();
  }, [user, authLoading, reloadWishlist]);

  // Realtime: refresh wishlist when it changes anywhere (e.g. other tab/device)
  useRealtime(['wishlist'], reloadWishlist);

  const isWished = (productId) => items.some((p) => p._id === productId);

  const toggleWishlist = async (productId) => {
    if (!user) {
      toast.error('Vui lòng đăng nhập để lưu sản phẩm yêu thích.');
      return false;
    }
    try {
      const { data } = await api.post(`/wishlist/${productId}/toggle`);
      setItems(data.items || []);
      toast.success(data.added ? 'Đã thêm vào yêu thích' : 'Đã bỏ khỏi yêu thích');
      return data.added;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  };

  const removeFromWishlist = async (productId) => {
    if (!user) {
      toast.error('Vui lòng đăng nhập để xóa sản phẩm.');
      return false;
    }
    try {
      const { data } = await api.delete(`/wishlist/${productId}`);
      setItems(data.items || []);
      toast.success('Đã xóa khỏi yêu thích');
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  };

  return (
    <WishlistContext.Provider value={{ items, isWished, toggleWishlist, removeFromWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}