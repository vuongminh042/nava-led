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
  const [activeBanner, setActiveBanner] = useState(0);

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

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast.success(`Đã sao chép mã ${code}`);
  };

  const banners = (settings.banners || [])
    .filter((banner) => banner.isActive !== false)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const slides = banners.length
    ? banners
    : [1, 2, 3, 4].map((number) => ({
      title: '',
      subtitle: '',
      badge: '',
      ctaText: '',
      ctaLink: '/products',
      image: { url: `/seed-images/banner-${number}.png`, publicId: '' },
    }));

  useEffect(() => {
    if (activeBanner >= slides.length) setActiveBanner(0);
  }, [activeBanner, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveBanner((current) => (current + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeBanner] || slides[0];
  const changeBanner = (direction) => {
    setActiveBanner((current) => (current + direction + slides.length) % slides.length);
  };

  return (
    <div>
      {/* Tiêu đề ẩn — giữ 1 thẻ h1 cho SEO/trợ năng */}
      <h1 className="sr-only">
        {settings.storeName || 'NAVA LED'} — {settings.tagline || 'Giải pháp chiếu sáng LED hiện đại cho mọi không gian'}
      </h1>

      {/* Hero banner */}
      <section className="relative left-1/2 w-screen -translate-x-1/2">
        <div className="relative isolate min-h-[390px] overflow-hidden bg-[#17130f] sm:min-h-[460px] lg:min-h-[520px]">
          {currentSlide.image?.url && (
            <img
              key={currentSlide.image.url}
              src={currentSlide.image.url}
              alt={currentSlide.title}
              className="absolute inset-0 h-full w-full object-cover object-[68%_center] sm:object-[58%_center]"
            />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(20,17,14,.96)_0%,rgba(20,17,14,.82)_42%,rgba(20,17,14,.16)_72%,rgba(20,17,14,.08)_100%)]" />
          <div className="relative z-10 flex min-h-[390px] max-w-[620px] flex-col justify-center px-6 py-10 sm:min-h-[460px] sm:px-10 lg:min-h-[520px] lg:px-14">
            {currentSlide.badge && (
              <div className="mb-5 w-fit rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm sm:text-xs">
                {currentSlide.badge}
              </div>
            )}
            {currentSlide.title && (
              <h2 className="max-w-[560px] text-3xl font-extrabold leading-[1.12] text-white sm:text-5xl lg:text-[56px]">
                {currentSlide.title}
              </h2>
            )}
            {currentSlide.subtitle && (
              <p className="mt-5 max-w-[500px] text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
                {currentSlide.subtitle}
              </p>
            )}
            {currentSlide.ctaText && (
              <div className="mt-7">
                <Link
                  to={currentSlide.ctaLink || '/products'}
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
                >
                  {currentSlide.ctaText}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => changeBanner(-1)}
                aria-label="Banner trước"
                className="absolute bottom-5 right-16 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white hover:text-[#17130f]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => changeBanner(1)}
                aria-label="Banner tiếp theo"
                className="absolute bottom-5 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white hover:text-[#17130f]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 sm:left-auto sm:right-32 sm:translate-x-0">
                {slides.map((slide, index) => (
                  <button
                    key={slide._id || `${slide.title}-${index}`}
                    type="button"
                    onClick={() => setActiveBanner(index)}
                    aria-label={`Chuyển đến banner ${index + 1}`}
                    className={`h-1.5 rounded-full transition-all ${index === activeBanner ? 'w-7 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Value strip */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="surface led-glow grid grid-cols-2 gap-3 rounded-2xl p-3.5 shadow-lg sm:gap-4 sm:p-5 lg:grid-cols-4">
          {[
            { icon: Truck, title: 'Miễn phí ship', desc: `Đơn từ ${formatVND(settings.freeShippingThreshold || 1999000)}` },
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
