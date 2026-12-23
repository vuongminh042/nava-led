import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  Sparkles,
  Headphones,
  Ticket,
  Lightbulb,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';
import { ProductCard } from '../../components/product/ProductCard';
import { formatVND } from '../../lib/format';
import { Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function HomePage() {
  const { settings } = useSettings();
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);

  const banners = (settings.banners || []).filter((b) => b.isActive !== false);
  const activeBanner = banners[slide] || {
    title: 'Thắp sáng không gian sống với ánh sáng LED tinh tế',
    subtitle: 'Khám phá đèn LED hiện đại, đa dạng mẫu mã cùng giải pháp chiếu sáng phù hợp cho mọi không gian.',
    badge: 'LuminaLED 2026',
    ctaText: 'Khám phá ngay',
    ctaLink: '/products',
    image: { url: '/seed-images/hero-banner.jpg' },
  };
  const bannerTitle = activeBanner.title === 'Banner mới'
    ? 'Thắp sáng không gian sống theo cách riêng'
    : activeBanner.title;
  const bannerSubtitle = activeBanner.subtitle?.trim()
    || 'Khám phá đèn LED hiện đại, đa dạng mẫu mã cùng giải pháp chiếu sáng phù hợp cho mọi không gian.';

  const loadHome = useCallback(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/products', { params: { featured: 'true', limit: 8 } }),
      api.get('/products', { params: { sort: 'bestseller', limit: 4 } }),
      api.get('/coupons/active'),
    ])
      .then(([catRes, featRes, bestRes, coupRes]) => {
        setCategories(catRes.data.items || []);
        setFeatured(featRes.data.items || []);
        setBestsellers(bestRes.data.items || []);
        setCoupons(coupRes.data.items || []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  // Realtime: refresh home content when products/categories/coupons change
  useRealtime(['products', 'categories', 'coupons'], loadHome);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % banners.length), 6000);
    return () => clearInterval(t);
  }, [banners.length]);

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast.success(`Đã sao chép mã ${code}`);
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <div className="absolute inset-0">
          {activeBanner.image?.url && (
            <img
              src={activeBanner.image.url}
              alt={bannerTitle}
              className="h-full w-full object-cover transition duration-700"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-stone-950/55 via-stone-950/20 to-stone-950/5" />
        </div>

        <div className="relative mx-auto flex min-h-[460px] max-w-7xl items-center px-4 pt-16 pb-24 sm:px-6 lg:min-h-[540px] lg:px-8">
          <div className="max-w-2xl">
            {activeBanner.badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-300 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {activeBanner.badge}
              </span>
            )}
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {bannerTitle}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
              {bannerSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={activeBanner.ctaLink || '/products'}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
              >
                {activeBanner.ctaText || 'Khám phá ngay'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?onSale=true"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                Ưu đãi hôm nay
              </Link>
            </div>
          </div>

          {banners.length > 1 && (
            <div className="absolute bottom-14 right-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlide((s) => (s - 1 + banners.length) % banners.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-xs hover:bg-black/70"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlide((s) => (s + 1) % banners.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-xs hover:bg-black/70"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Value strip */}
      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="surface led-glow grid gap-4 rounded-2xl p-5 shadow-lg sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Truck, title: 'Miễn phí vận chuyển', desc: `Đơn từ ${formatVND(settings.freeShippingThreshold || 1000000)}` },
            { icon: ShieldCheck, title: 'Bảo hành chính hãng', desc: 'Cam kết 1 đổi 1 theo chính sách' },
            { icon: Sparkles, title: 'Lọc sản phẩm nhanh', desc: 'Giá, kích thước, màu ánh sáng, công suất' },
            { icon: Headphones, title: 'Tư vấn tận tâm', desc: `Hotline ${settings.hotline || '1900 6868'}` },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">{title}</div>
                <div className="text-xs text-[var(--text-muted)]">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick light-color selector */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">Chọn theo màu ánh sáng</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Tìm nhanh tông sáng hợp với không gian phòng</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Vàng 3000K', desc: 'Ấm cúng, thư giãn', color: 'from-amber-400 to-orange-500' },
            { label: 'Trung tính 4000K', desc: 'Tự nhiên, dễ chịu', color: 'from-amber-200 to-yellow-400' },
            { label: 'Trắng 6500K', desc: 'Sáng rõ, tập trung', color: 'from-sky-100 to-blue-300' },
            { label: 'Đổi 3 màu', desc: 'Linh hoạt mọi dịp', color: 'from-amber-400 via-yellow-200 to-sky-300' },
          ].map((item) => (
            <Link
              key={item.label}
              to={`/products?lightColor=${encodeURIComponent(item.label)}`}
              className="surface group flex items-center gap-4 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/60"
            >
              <span className={`h-12 w-12 shrink-0 rounded-full bg-gradient-to-br ${item.color} shadow-inner ring-4 ring-black/5 dark:ring-white/10`} />
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">{item.label}</div>
                <div className="text-xs text-[var(--text-muted)]">{item.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">Danh mục sản phẩm</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Đa dạng dòng đèn cho gia đình, văn phòng và cửa hàng</p>
          </div>
          <Link to="/categories" className="hidden items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline sm:inline-flex">
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/products?category=${cat.slug}`}
              className="surface group overflow-hidden rounded-2xl p-2.5 text-center transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50"
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                {cat.image?.url ? (
                  <img src={cat.image.url} alt={cat.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                ) : (
                  <Lightbulb className="h-10 w-10 transition duration-300 group-hover:scale-110" />
                )}
              </div>
              <div className="mt-2.5 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                {cat.name}
              </div>
              <div className="text-xs text-[var(--text-muted)]">{cat.productCount || 0} sản phẩm</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">Sản phẩm nổi bật</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Các mẫu đèn LED được yêu thích nhất tại showroom</p>
          </div>
          <Link to="/products?featured=true" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline">
            Xem thêm <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <Spinner />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Active Coupons */}
      {coupons.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="surface rounded-3xl p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-2.5">
              <Ticket className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Mã giảm giá đang áp dụng</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {coupons.slice(0, 3).map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--accent-soft)]/50 p-4"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-base font-extrabold text-[var(--accent-text)]">{c.code}</div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">{c.description}</p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Đơn tối thiểu {formatVND(c.minOrderValue)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCoupon(c.code)}
                    className="btn-primary shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    Lưu mã
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bestsellers */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">Bán chạy nhất</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Lựa chọn phổ biến của hàng nghìn gia đình & công trình</p>
          </div>
          <Link to="/products?sort=bestseller" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline">
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bestsellers.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
