import { Heart, ShoppingCart, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatVND, getDiscountPercent, getLightColorSwatch } from '../../lib/format';
import { useWishlist } from '../../contexts/WishlistContext';
import { useCart } from '../../contexts/CartContext';
import { StarRating } from '../ui/StarRating';

export function ProductCard({ product }) {
  const { isWished, toggleWishlist } = useWishlist();
  const { addItem } = useCart();

  const defaultVariant =
    product.variants?.find((v) => v.stock > 0) || product.variants?.[0] || null;
  const price = defaultVariant?.price ?? product.minPrice ?? 0;
  const salePrice =
    defaultVariant?.salePrice && defaultVariant.salePrice < price ? defaultVariant.salePrice : null;
  const discountPct = getDiscountPercent(price, salePrice);
  const wished = isWished(product._id);
  const imageUrl = product.images?.[0]?.url;

  return (
    <div className="surface group relative flex h-full flex-col overflow-hidden rounded-2xl transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/50 hover:shadow-lg">
      {/* Image */}
      <Link to={`/products/${product.slug}`} className="relative aspect-square overflow-hidden bg-[var(--bg-muted)]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <Package className="h-10 w-10" />
          </div>
        )}

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-lg bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white shadow-xs">
              -{discountPct}%
            </span>
          )}
          {product.totalStock <= 0 && (
            <span className="rounded-lg bg-stone-800/85 px-2 py-0.5 text-xs font-medium text-white">
              Hết hàng
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product._id);
          }}
          aria-label="Yêu thích"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--text-secondary)] backdrop-blur-xs transition hover:scale-105 hover:text-rose-500"
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="mb-1 flex items-center justify-between gap-1.5 text-[11px] text-[var(--text-muted)] sm:gap-2 sm:text-xs">
          <span className="truncate">{product.category?.name || 'Đèn LED'}</span>
          {product.brand?.name && <span className="hidden shrink-0 font-medium sm:inline">{product.brand.name}</span>}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="line-clamp-2 text-xs font-semibold text-[var(--text-primary)] transition hover:text-[var(--accent)] sm:text-sm"
        >
          {product.name}
        </Link>

        {/* Quick spec chips: wattage and light color */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
          {product.wattages?.slice(0, 2).map((w) => (
            <span key={w} className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 font-medium">
              {w}
            </span>
          ))}
          {product.lightColors?.length > 0 && (
            <span className="inline-flex items-center gap-1 pl-0.5">
              {product.lightColors.slice(0, 4).map((c) => (
                <span
                  key={c}
                  title={c}
                  className="h-3 w-3 rounded-full border border-black/15 dark:border-white/25"
                  style={{ background: getLightColorSwatch(c) }}
                />
              ))}
            </span>
          )}
        </div>

        {product.ratingCount > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <StarRating value={product.ratingAvg} size={12} />
            <span>({product.ratingCount})</span>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-1.5 pt-2.5 sm:gap-2 sm:pt-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[var(--accent)] sm:text-base">
              {formatVND(salePrice || product.minPrice || price)}
            </div>
            {salePrice ? (
              <div className="text-[11px] text-[var(--text-muted)] line-through sm:text-xs">{formatVND(price)}</div>
            ) : product.maxPrice > product.minPrice ? (
              <div className="truncate text-[10px] text-[var(--text-muted)] sm:text-[11px]">Đến {formatVND(product.maxPrice)}</div>
            ) : null}
          </div>

          <button
            type="button"
            disabled={!defaultVariant || defaultVariant.stock <= 0}
            onClick={() => defaultVariant && addItem(product, defaultVariant, 1)}
            title="Thêm nhanh vào giỏ hàng"
            className="btn-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9"
          >
            <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
