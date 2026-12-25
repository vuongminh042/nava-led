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
import { HorizontalSlider } from '../../components/ui/HorizontalSlider';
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

        <div className="relative mx-auto flex min-h-[340px] max-w-7xl items-center px-4 pt-10 pb-16 sm:min-h-[460px] sm:px-6 sm:pt-16 sm:pb-24 lg:min-h-[540px] lg:px-8">
          <div className="max-w-2xl">
            {activeBanner.badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-300 backdrop-blur-xs sm:px-3.5 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {activeBanner.badge}
              </span>
            )}
            <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:mt-5 sm:text-5xl">
              {bannerTitle}
            </h1>
            <p className="mt-3 max-w-xl text-xs leading-relaxed text-white/90 sm:mt-4 sm:text-base">
              {bannerSubtitle}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
              <Link
                to={activeBanner.ctaLink || '/products'}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 sm:px-6 sm:py-3 sm:text-sm"
              >
                {activeBanner.ctaText || 'Khám phá ngay'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?onSale=true"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20 sm:px-6 sm:py-3 sm:text-sm"
              >
                Ưu đãi hôm nay
              </Link>
            </div>
          </div>

          {banners.length > 1 && (
            <div className="absolute bottom-12 right-4 flex items-center gap-2 sm:bottom-14 sm:right-6">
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
      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 sm:-mt-10 sm:px-6 lg:px-8">
        <div className="surface led-glow grid grid-cols-2 gap-3 rounded-2xl p-3.5 shadow-lg sm:gap-4 sm:p-5 lg:grid-cols-4">
          {[
            { icon: Truck, title: 'Miễn phí ship', desc: `Đơn từ ${formatVND(settings.freeShippingThreshold || 1000000)}` },
            { icon: ShieldCheck, title: 'Bảo hành chính hãng', desc: 'Cam kết 1 đổi 1' },
            { icon: Sparkles, title: 'Lọc nhanh', desc: 'Giá, KT, ánh sáng, W' },
            { icon: Headphones, title: 'Tư vấn tận tâm', desc: `Hotline ${settings.hotline || '1900 6868'}` },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-2.5 sm:gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] sm:h-11 sm:w-11">
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)] sm:text-sm">{title}</div>
                <div className="truncate text-[11px] text-[var(--text-muted)] sm:text-xs">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick light-color selector */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <HorizontalSlider
          title="Chọn theo màu ánh sáng"
          subtitle="Tìm nhanh tông sáng hợp với không gian phòng"
          itemClassName="w-[68%] sm:w-[46%] shrink-0 snap-start"
          desktopGridClassName="md:grid-cols-2 lg:grid-cols-4"
          gapClassName="gap-3"
        >
          {[
            { label: 'Vàng 3000K', desc: 'Ấm cúng, thư giãn', color: 'from-amber-400 to-orange-500' },
            { label: 'Trung tính 4000K', desc: 'Tự nhiên, dễ chịu', color: 'from-amber-200 to-yellow-400' },
            { label: 'Trắng 6500K', desc: 'Sáng rõ, tập trung', color: 'from-sky-100 to-blue-300' },
            { label: 'Đổi 3 màu', desc: 'Linh hoạt mọi dịp', color: 'from-amber-400 via-yellow-200 to-sky-300' },
          ].map((item) => (
            <Link
              key={item.label}
              to={`/products?lightColor=${encodeURIComponent(item.label)}`}
              className="surface group flex h-full items-center gap-3.5 rounded-2xl p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/60 sm:gap-4 sm:p-4"
            >
              <span className={`h-11 w-11 shrink-0 rounded-full bg-gradient-to-br ${item.color} shadow-inner ring-4 ring-black/5 dark:ring-white/10 sm:h-12 sm:w-12`} />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">{item.label}</div>
                <div className="truncate text-xs text-[var(--text-muted)]">{item.desc}</div>
              </div>
            </Link>
          ))}
        </HorizontalSlider>
      </section>

          {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        <HorizontalSlider
          title="Danh mục sản phẩm"
          subtitle="Đa dạng dòng đèn cho gia đình, văn phòng và cửa hàng"
          action={
            <Link to="/categories" className="hidden items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline sm:inline-flex">
              Xem tất cả <ArrowRight className="h-4 w-4" />
            </Link>
          }
          itemClassName="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-2rem)/3)] md:w-[calc((100%-3rem)/4)] lg:w-[calc((100%-5rem)/6)] shrink-0 snap-start"
          gapClassName="gap-3 sm:gap-4"
          alwaysShowArrows
        >
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/products?category=${cat.slug}`}
              className="surface group block h-full overflow-hidden rounded-2xl p-2.5 text-center transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50"
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                {cat.image?.url ? (
                  <img src={cat.image.url} alt={cat.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                ) : (
                  <Lightbulb className="h-10 w-10 transition duration-300 group-hover:scale-110" />
                )}
              </div>
              <div className="mt-2 truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:mt-2.5 sm:text-sm">
                {cat.name}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] sm:text-xs">{cat.productCount || 0} sản phẩm</div>
            </Link>
          ))}
        </HorizontalSlider>
        <div className="mt-3 text-right sm:hidden">
          <Link to="/categories" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
            Xem tất cả danh mục <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        {loading ? (
          <Spinner />
        ) : (
          <HorizontalSlider
            title="Sản phẩm nổi bật"
            subtitle="Các mẫu đèn LED được yêu thích nhất tại showroom"
            action={
              <Link to="/products?featured=true" className="hidden items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline sm:inline-flex">
                Xem thêm <ArrowRight className="h-4 w-4" />
              </Link>
            }
            itemClassName="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)] shrink-0 snap-start"
            gapClassName="gap-3 sm:gap-5"
            alwaysShowArrows
          >
            {featured.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </HorizontalSlider>
        )}
        <div className="mt-3 text-right sm:hidden">
          <Link to="/products?featured=true" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
            Xem thêm sản phẩm <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Active Coupons */}
      {coupons.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
          <div className="surface rounded-3xl p-4 sm:p-8">
            <HorizontalSlider
              title={
                <span className="inline-flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-[var(--accent)]" />
                  Mã giảm giá đang áp dụng
                </span>
              }
              itemClassName="w-[82%] shrink-0 snap-start"
              desktopGridClassName="md:grid-cols-3"
              gapClassName="gap-3 sm:gap-4"
            >
              {coupons.slice(0, 3).map((c) => (
                <div
                  key={c._id}
                  className="flex h-full items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--accent-soft)]/50 p-3.5 sm:p-4"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-sm font-extrabold text-[var(--accent-text)] sm:text-base">{c.code}</div>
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
            </HorizontalSlider>
          </div>
        </section>
      )}

      {/* Bestsellers */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        <HorizontalSlider
          title="Bán chạy nhất"
          subtitle="Lựa chọn phổ biến của hàng nghìn gia đình & công trình"
          action={
            <Link to="/products?sort=bestseller" className="hidden items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline sm:inline-flex">
              Xem tất cả <ArrowRight className="h-4 w-4" />
            </Link>
          }
          itemClassName="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)] shrink-0 snap-start"
          gapClassName="gap-3 sm:gap-5"
          alwaysShowArrows
        >
          {bestsellers.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </HorizontalSlider>
        <div className="mt-3 text-right sm:hidden">
          <Link to="/products?sort=bestseller" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
            Xem tất cả bán chạy <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
