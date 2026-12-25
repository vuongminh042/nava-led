import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Heart, ShoppingCart, Minus, Plus, CheckCircle2, Package, ShieldCheck, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDate, formatVND, getDiscountPercent, getEffectivePrice, getLightColorSwatch } from '../../lib/format';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useAuth } from '../../contexts/AuthContext';
import { Breadcrumbs, Spinner } from '../../components/ui/Common';
import { HorizontalSlider } from '../../components/ui/HorizontalSlider';
import { StarRating } from '../../components/ui/StarRating';
import { ProductCard } from '../../components/product/ProductCard';
import { useRealtime } from '../../hooks/useRealtime';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isWished, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const refreshDetail = useCallback((resetSelection = true) => {
    if (resetSelection) {
      setLoading(true);
      setActiveImage(0);
      setQuantity(1);
    }
    api
      .get(`/products/${slug}`)
      .then(({ data }) => {
        setProduct(data.product);
        setRelated(data.related || []);
        setSelectedVariantId((prev) => {
          if (!resetSelection && prev && data.product?.variants?.some((v) => v._id === prev)) {
            return prev;
          }
          const first = data.product?.variants?.find((v) => v.stock > 0) || data.product?.variants?.[0];
          return first?._id || null;
        });
        return api.get(`/reviews/product/${data.product._id}`);
      })
      .then(({ data }) => {
        setReviews(data.items || []);
        setCanReview(Boolean(data.canReview));
      })
      .catch(() => {
        if (resetSelection) setProduct(null);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    refreshDetail(true);
  }, [slug, isAuthenticated, refreshDetail]);

  // Realtime: refresh product detail (stock, price, reviews) when data changes
  useRealtime(['products', 'reviews'], () => refreshDetail(false));

  const selectedVariant = useMemo(
    () => product?.variants?.find((v) => v._id === selectedVariantId) || product?.variants?.[0],
    [product, selectedVariantId]
  );

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        productId: product._id,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      setReviews((prev) => [data.review, ...prev]);
      setCanReview(false);
      setReviewForm({ rating: 5, comment: '' });
      toast.success('Cảm ơn bạn đã đánh giá sản phẩm!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <Spinner />;
  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Không tìm thấy sản phẩm</h1>
        <Link to="/products" className="btn-primary mt-5 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold">
          Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const effectivePrice = getEffectivePrice(selectedVariant);
  const discountPct = getDiscountPercent(selectedVariant?.price, selectedVariant?.salePrice);
  // Build gallery: main product images + the selected variant's own image (if any, deduped by url)
  // NOTE: computed as a plain value (not a hook) because it appears after early returns.
  const images = (() => {
    const list = product.images?.length ? [...product.images] : [];
    const variantUrl = selectedVariant?.image?.url;
    if (variantUrl && !list.some((img) => img.url === variantUrl)) {
      list.unshift({ url: variantUrl, publicId: selectedVariant.image.publicId || '', alt: '' });
    }
    return list;
  })();
  const wished = isWished(product._id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Sản phẩm', to: '/products' },
          ...(product.category
            ? [{ label: product.category.name, to: `/products?category=${product.category.slug}` }]
            : []),
          { label: product.name },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:gap-10">
        {/* Image Gallery */}
        <div className="min-w-0 space-y-2.5 sm:space-y-3">
          <div className="surface aspect-[4/3] max-h-[290px] w-full overflow-hidden rounded-2xl bg-[var(--bg-muted)] sm:aspect-square sm:max-h-[420px] lg:max-h-none lg:rounded-3xl">
            {images[activeImage]?.url ? (
              <img
                src={images[activeImage].url}
                alt={product.name}
                className="h-full w-full object-contain lg:object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                <Package className="h-12 w-12 sm:h-16 sm:w-16" />
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:gap-2.5">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-16 sm:w-16 lg:h-20 lg:w-20 ${
                    activeImage === idx ? 'border-[var(--accent)]' : 'border-[var(--border-subtle)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Variant Selector */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)] sm:gap-2 sm:text-xs">
            {product.category && (
              <Link to={`/products?category=${product.category.slug}`} className="rounded-lg bg-[var(--bg-muted)] px-2 py-0.5 font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] sm:px-2.5 sm:py-1">
                {product.category.name}
              </Link>
            )}
            {product.brand && (
              <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent-text)] sm:px-2.5 sm:py-1">
                {product.brand.name}
              </span>
            )}
            {selectedVariant?.sku && <span>SKU: <strong className="text-[var(--text-primary)]">{selectedVariant.sku}</strong></span>}
          </div>

          <h1 className="mt-2 text-lg font-extrabold leading-snug text-[var(--text-primary)] sm:mt-3 sm:text-2xl lg:text-3xl">
            {product.name}
          </h1>

          <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-muted)] sm:mt-3 sm:gap-4 sm:text-sm">
            <div className="flex items-center gap-1.5">
              <StarRating value={product.ratingAvg} size={13} />
              <span>({product.ratingCount || 0} đánh giá)</span>
            </div>
            <span>•</span>
            <span>Đã bán <strong className="text-[var(--text-primary)]">{product.soldCount || 0}</strong></span>
          </div>

          {/* Price */}
          <div className="surface mt-3 flex items-baseline gap-2.5 rounded-xl px-3.5 py-2.5 sm:mt-5 sm:gap-3 sm:rounded-2xl sm:p-4">
            <span className="text-2xl font-extrabold text-[var(--accent)] sm:text-3xl">{formatVND(effectivePrice)}</span>
            {discountPct > 0 && (
              <>
                <span className="text-sm text-[var(--text-muted)] line-through sm:text-base">
                  {formatVND(selectedVariant.price)}
                </span>
                <span className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white sm:text-xs">
                  -{discountPct}%
                </span>
              </>
            )}
          </div>

          {product.shortDescription && (
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:mt-4 sm:text-sm">
              {product.shortDescription}
            </p>
          )}

          {/* Variant Selector */}
          <div className="mt-4 sm:mt-6">
            <h3 className="mb-2 text-xs font-bold text-[var(--text-primary)] sm:mb-2.5 sm:text-sm">
              Chọn phân loại (Màu ánh sáng · Công suất)
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-2.5">
              {product.variants?.map((v) => {
                const active = selectedVariant?._id === v._id;
                const vPrice = getEffectivePrice(v);
                return (
                  <button
                    key={v._id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v._id);
                      setQuantity(1);
                      setActiveImage(0);
                    }}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition sm:rounded-2xl sm:p-3 ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 ring-1 ring-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    } ${v.stock <= 0 ? 'opacity-55' : ''}`}
                  >
                    <div className="space-y-0.5 sm:space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-black/15 dark:border-white/25 sm:h-3.5 sm:w-3.5"
                          style={{ background: getLightColorSwatch(v.lightColor) }}
                        />
                        <span>{v.wattage}</span>
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] sm:text-xs">{v.lightColor}</div>
                      <div className="text-[10px] text-[var(--text-muted)] sm:text-[11px]">KT: {v.dimensions}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-xs font-bold text-[var(--accent)]">{formatVND(vPrice)}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {v.stock > 0 ? `Còn ${v.stock}` : 'Hết hàng'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product specifications */}
          {selectedVariant && (
            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-subtle)] sm:mt-5 sm:rounded-2xl">
              <div className="grid grid-cols-2 divide-y divide-[var(--border-subtle)] text-sm sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                {[
                  { label: 'Giá', value: formatVND(effectivePrice) },
                  { label: 'Kích thước', value: selectedVariant.dimensions },
                  { label: 'Màu ánh sáng', value: selectedVariant.lightColor },
                  { label: 'Công suất', value: selectedVariant.wattage },
                ].map((spec) => (
                  <div key={spec.label} className="bg-[var(--bg-surface)] p-2.5 sm:p-3">
                    <div className="text-[10px] text-[var(--text-muted)] sm:text-[11px]">{spec.label}</div>
                    <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3">
            <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-9 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)] sm:h-11 sm:w-10"
              >
                <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
              <span className="w-8 text-center text-xs font-semibold sm:w-9 sm:text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(selectedVariant?.stock || 1, q + 1))}
                className="flex h-10 w-9 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)] sm:h-11 sm:w-10"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleWishlist(product._id)}
              className="btn-secondary flex h-10 w-10 items-center justify-center rounded-xl sm:order-last sm:h-11 sm:w-11"
              title="Lưu yêu thích"
            >
              <Heart className={`h-4 w-4 sm:h-5 sm:w-5 ${wished ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>

            <div className="flex w-full gap-2 sm:w-auto sm:flex-1 sm:gap-3">
              <button
                type="button"
                disabled={!selectedVariant || selectedVariant.stock <= 0}
                onClick={() => selectedVariant && addItem(product, selectedVariant, quantity)}
                className="btn-secondary flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
              >
                <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Thêm vào giỏ
              </button>

              <button
                type="button"
                disabled={!selectedVariant || selectedVariant.stock <= 0}
                onClick={async () => {
                  if (!selectedVariant) return;
                  await addItem(product, selectedVariant, quantity);
                  navigate('/checkout');
                }}
                className="btn-primary flex flex-1 items-center justify-center rounded-xl px-3 py-2.5 text-xs font-semibold sm:px-5 sm:py-3 sm:text-sm"
              >
                Mua ngay
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-2 text-[11px] text-[var(--text-secondary)] sm:mt-5 sm:grid-cols-2 sm:gap-3 sm:text-xs">
            <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-muted)] px-3 py-2">
              <Truck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              Giao hàng toàn quốc, kiểm tra trước khi nhận
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-muted)] px-3 py-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              Đổi mới miễn phí nếu lỗi từ nhà sản xuất
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      {product.description && (
        <section className="surface mt-7 rounded-2xl p-4 sm:mt-12 sm:rounded-3xl sm:p-8">
          <h2 className="mb-2 text-base font-bold text-[var(--text-primary)] sm:mb-3 sm:text-xl">Mô tả sản phẩm</h2>
          <p className="whitespace-pre-line text-xs leading-6 text-[var(--text-secondary)] sm:text-sm sm:leading-7">
            {product.description}
          </p>
        </section>
      )}

      {/* Reviews */}
      <section className="surface mt-5 rounded-2xl p-4 sm:mt-8 sm:rounded-3xl sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Đánh giá từ khách hàng ({reviews.length})
            </h2>
            <div className="mt-1 flex items-center gap-2 text-sm text-[var(--text-muted)]">
              <StarRating value={product.ratingAvg} size={15} />
              <span>{product.ratingAvg || 0}/5 sao</span>
            </div>
          </div>
        </div>

        {canReview && (
          <form onSubmit={handleReviewSubmit} className="mb-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-5">
            <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Viết đánh giá của bạn</h3>
            <div className="mb-3 flex items-center gap-2">
              <span className="text-sm text-[var(--text-secondary)]">Chọn số sao:</span>
              <StarRating value={reviewForm.rating} size={22} interactive onChange={(r) => setReviewForm((f) => ({ ...f, rating: r }))} />
            </div>
            <textarea
              required
              minLength={5}
              rows={3}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="Chia sẻ trải nghiệm ánh sáng, kích thước và chất lượng đèn..."
              className="input-field"
            />
            <button type="submit" disabled={submittingReview} className="btn-primary mt-3 rounded-xl px-5 py-2 text-sm font-semibold">
              {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Chưa có đánh giá nào cho sản phẩm này.</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {reviews.map((r) => (
              <div key={r._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-text)]">
                      {r.user?.name?.charAt(0)?.toUpperCase() || 'K'}
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        {r.user?.name || 'Khách hàng'}
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" title="Đã mua hàng" />
                      </div>
                      <StarRating value={r.rating} size={12} />
                    </div>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{formatDate(r.createdAt)}</span>
                </div>
                <p className="mt-2.5 text-sm text-[var(--text-secondary)]">{r.comment}</p>
                {r.adminReply && (
                  <div className="mt-2.5 rounded-xl bg-[var(--bg-muted)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--accent)]">Phản hồi từ Nava Led:</strong> {r.adminReply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-10 sm:mt-12">
          <HorizontalSlider
            title="Sản phẩm liên quan"
            itemClassName="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)] shrink-0 snap-start"
            gapClassName="gap-3 sm:gap-5"
            alwaysShowArrows
          >
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </HorizontalSlider>
        </section>
      )}
    </div>
  );
}
