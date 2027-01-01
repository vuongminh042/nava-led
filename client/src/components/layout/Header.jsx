import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  LogOut,
  Shield,
  Package,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useSettings } from '../../contexts/SettingsContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { api } from '../../lib/api';
import { formatVND } from '../../lib/format';
import { BrandLogo } from '../ui/BrandLogo';

export function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const { items: wishItems } = useWishlist();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get('/products/suggestions', { params: { q: trimmed } })
        .then(({ data }) => setSuggestions(data.items || []))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggest(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    setShowSuggest(false);
    setMobileOpen(false);
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md no-print">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:gap-4 lg:px-8">
        {/* Logo */}
        <div className="min-w-0 shrink-0">
          <BrandLogo
            storeName={settings.storeName || 'NAVA LED'}
            logoUrl={settings.logo?.url}
            markClassName="h-10 w-10 sm:h-12 sm:w-12"
            textClassName="text-base sm:text-lg"
          />
        </div>

        <div className="flex min-w-0 max-w-[760px] flex-1 items-center justify-center gap-3 xl:gap-4">
          {/* Desktop Nav */}
          <nav className="hidden shrink-0 items-center gap-3 whitespace-nowrap lg:flex xl:gap-4">
            <Link to="/" className="whitespace-nowrap text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]">
              Trang chủ
            </Link>
            <Link to="/products" className="whitespace-nowrap text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]">
              Sản phẩm
            </Link>
            <Link
              to="/products?onSale=true"
              className="whitespace-nowrap text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Khuyến mãi
            </Link>
            <Link
              to="/track-order"
              className="whitespace-nowrap text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Tra cứu đơn
            </Link>
            <Link to="/posts" className="whitespace-nowrap text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]">
              Bài viết
            </Link>
          </nav>

          {/* Search */}
          <div ref={searchRef} className="relative hidden min-w-0 max-w-[22rem] flex-1 md:block">
            <form onSubmit={handleSearch} className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onFocus={() => setShowSuggest(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggest(true);
                }}
                placeholder="Tìm kiếm..."
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
              />
            </form>

            {showSuggest && suggestions.length > 0 && (
              <div className="surface absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl shadow-xl">
                {suggestions.map((p) => (
                  <Link
                    key={p._id}
                    to={`/products/${p.slug}`}
                    onClick={() => {
                      setShowSuggest(false);
                      setQuery('');
                    }}
                    className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-[var(--bg-muted)]"
                  >
                    <img
                      src={p.images?.[0]?.url || ''}
                      alt={p.name}
                      className="h-10 w-10 rounded-lg bg-[var(--bg-muted)] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-[var(--text-primary)]">{p.name}</div>
                      <div className="text-xs text-[var(--accent)] font-semibold">{formatVND(p.minPrice)}</div>
                    </div>
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={handleSearch}
                  className="w-full border-t border-[var(--border-subtle)] px-3.5 py-2 text-center text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-muted)]"
                >
                  Xem tất cả kết quả cho “{query}”
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="h-10 w-10" />

          <Link
            to="/account/wishlist"
            title="Yêu thích"
            className="relative hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] sm:inline-flex"
          >
            <Heart className="h-4 w-4" />
            {wishItems.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {wishItems.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            title="Giỏ hàng"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white dark:text-slate-950">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div ref={userRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {user.avatar?.url ? (
                  <img
                    src={user.avatar.url}
                    alt={user.name || 'Avatar'}
                    className="h-6 w-6 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-text)]">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                )}
                <span className="hidden max-w-28 truncate xl:inline">{user.name}</span>
              </button>

              {userMenuOpen && (
                <div className="surface absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-2xl p-1.5 shadow-xl">
                  <div className="border-b border-[var(--border-subtle)] px-3 py-2">
                    <div className="truncate text-sm font-semibold text-[var(--text-primary)]">{user.name}</div>
                    <div className="truncate text-xs text-[var(--text-muted)]">{user.email}</div>
                  </div>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    >
                      <Shield className="h-4 w-4" />
                      Trang quản trị
                    </Link>
                  )}
                  <Link
                    to="/account/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  >
                    <User className="h-4 w-4" />
                    Hồ sơ cá nhân
                  </Link>
                  <Link
                    to="/account/orders"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  >
                    <Package className="h-4 w-4" />
                    Đơn hàng của tôi
                  </Link>
                  <Link
                    to="/account/addresses"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  >
                    <MapPin className="h-4 w-4" />
                    Sổ địa chỉ
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setUserMenuOpen(false);
                      await logout();
                      navigate('/');
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-[var(--border-subtle)] px-3 py-2 pt-2.5 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-primary hidden h-10 items-center rounded-xl px-3.5 text-sm font-medium sm:inline-flex">
              Đăng nhập
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 lg:hidden">
          <form onSubmit={handleSearch} className="relative mb-3 md:hidden">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm sản phẩm đèn LED..."
              className="input-field pl-10"
            />
          </form>
          <div className="flex flex-col gap-1">
            {[
              { to: '/', label: 'Trang chủ' },
              { to: '/products', label: 'Tất cả sản phẩm' },
              { to: '/products?onSale=true', label: 'Khuyến mãi' },
              { to: '/track-order', label: 'Tra cứu đơn hàng' },
              { to: '/posts', label: 'Bài viết' },
              { to: '/account/wishlist', label: 'Sản phẩm yêu thích' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              >
                {item.label}
              </Link>
            ))}
            {!user && (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="btn-primary mt-2 rounded-xl px-4 py-2.5 text-center text-sm font-medium"
              >
                Đăng nhập / Đăng ký
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
