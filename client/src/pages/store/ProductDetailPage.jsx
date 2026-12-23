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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Sản phẩm', to: '/products' },
          ...(product.category
            ? [{ label: product.category.name, to: `/products?category=${product.category.slug}` }]
            : []),
          { label: product.name },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="surface aspect-square overflow-hidden rounded-3xl bg-[var(--bg-muted)]">
            {images[activeImage]?.url ? (
              <img
                src={images[activeImage].url}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                <Package className="h-16 w-16" />
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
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
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            {product.category && (
              <Link to={`/products?category=${product.category.slug}`} className="rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]">
                {product.category.name}
              </Link>
            )}
            {product.brand && (
              <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent-text)]">
                {product.brand.name}
              </span>
            )}
            {selectedVariant?.sku && <span>SKU: <strong className="text-[var(--text-primary)]">{selectedVariant.sku}</strong></span>}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5">
              <StarRating value={product.ratingAvg} size={15} />
              <span>({product.ratingCount || 0} đánh giá)</span>
            </div>
            <span>•</span>
            <span>Đã bán <strong className="text-[var(--text-primary)]">{product.soldCount || 0}</strong></span>
          </div>

          {/* Price */}
          <div className="surface mt-5 flex items-baseline gap-3 rounded-2xl p-4">
            <span className="text-3xl font-extrabold text-[var(--accent)]">{formatVND(effectivePrice)}</span>
            {discountPct > 0 && (
              <>
                <span className="text-base text-[var(--text-muted)] line-through">
                  {formatVND(selectedVariant.price)}
                </span>
                <span className="rounded-lg bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
                  -{discountPct}%
                </span>
              </>
            )}
          </div>

          {product.shortDescription && (
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
              {product.shortDescription}
            </p>
          )}

          {/* Variant Selector */}
          <div className="mt-6">
            <h3 className="mb-2.5 text-sm font-bold text-[var(--text-primary)]">
              Chọn phân loại (Màu ánh sáng · Công suất)
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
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
                    className={`flex items-start justify-between gap-2 rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 ring-1 ring-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    } ${v.stock <= 0 ? 'opacity-55' : ''}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/25"
                          style={{ background: getLightColorSwatch(v.lightColor) }}
                        />
                        <span>{v.wattage}</span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">{v.lightColor}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">KT: {v.dimensions}</div>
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
            <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
              <div className="grid grid-cols-2 divide-y divide-[var(--border-subtle)] text-sm sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                {[
                  { label: 'Giá', value: formatVND(effectivePrice) },
                  { label: 'Kích thước', value: selectedVariant.dimensions },
                  { label: 'Màu ánh sáng', value: selectedVariant.lightColor },
                  { label: 'Công suất', value: selectedVariant.wattage },
                ].map((spec) => (
                  <div key={spec.label} className="bg-[var(--bg-surface)] p-3">
                    <div className="text-[11px] text-[var(--text-muted)]">{spec.label}</div>
                    <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-11 w-10 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(selectedVariant?.stock || 1, q + 1))}
                className="flex h-11 w-10 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedVariant || selectedVariant.stock <= 0}
              onClick={() => selectedVariant && addItem(product, selectedVariant, quantity)}
              className="btn-secondary flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <ShoppingCart className="h-4 w-4" />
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
              className="btn-primary flex flex-1 items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold"
            >
              Mua ngay
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product._id)}
              className="btn-secondary flex h-11 w-11 items-center justify-center rounded-xl"
              title="Lưu yêu thích"
            >
              <Heart className={`h-5 w-5 ${wished ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          </div>

          <div className="mt-5 grid gap-3 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-muted)] px-3 py-2.5">
              <Truck className="h-4 w-4 text-[var(--accent)]" />
              Giao hàng toàn quốc, kiểm tra trước khi nhận
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-muted)] px-3 py-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
              Đổi mới miễn phí nếu lỗi từ nhà sản xuất
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      {product.description && (
        <section className="surface mt-12 rounded-3xl p-6 sm:p-8">
          <h2 className="mb-3 text-xl font-bold text-[var(--text-primary)]">Mô tả sản phẩm</h2>
          <p className="whitespace-pre-line text-sm leading-7 text-[var(--text-secondary)]">
            {product.description}
          </p>
        </section>
      )}

      {/* Reviews */}
      <section className="surface mt-8 rounded-3xl p-6 sm:p-8">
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
        <section className="mt-12">
          <h2 className="mb-5 text-xl font-bold text-[var(--text-primary)]">Sản phẩm liên quan</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
