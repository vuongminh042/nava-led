import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import { useWishlist } from '../../contexts/WishlistContext';
import { ProductCard } from '../../components/product/ProductCard';
import { EmptyState } from '../../components/ui/Common';
import { HorizontalSlider } from '../../components/ui/HorizontalSlider';

export function AccountWishlistPage() {
  const { items, removeFromWishlist } = useWishlist();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Sản phẩm yêu thích ({items.length})</h1>
        <p className="text-sm text-[var(--text-muted)]">Lưu lại các mẫu đèn bạn quan tâm để dễ dàng so sánh và mua sau</p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Chưa có sản phẩm yêu thích"
          description="Nhấn biểu tượng trái tim trên bất kỳ mẫu đèn nào để lưu vào đây."
          action={
            <Link to="/products" className="btn-primary rounded-xl px-5 py-2 text-sm font-semibold">
              Khám phá sản phẩm
            </Link>
          }/>
      ) : (
        <HorizontalSlider
          subtitle="Vuốt ngang hoặc bấm mũi tên để xem danh sách"
          itemClassName="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.25rem)/2)] shrink-0 snap-start"
          desktopGridClassName="md:grid-cols-2 xl:grid-cols-3"
          gapClassName="gap-3 sm:gap-5"
          alwaysShowArrows
        >
          {items.map((p) => (
            <div key={p._id} className="flex h-full flex-col gap-2">
              <ProductCard product={p} />
              <button
                type="button"
                onClick={() => removeFromWishlist(p._id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                title="Xóa khỏi yêu thích"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa khỏi yêu thích
              </button>
            </div>
          ))}
        </HorizontalSlider>
      )}
    </div>
  );
}