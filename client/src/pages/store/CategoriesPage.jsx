import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lightbulb, RotateCw } from 'lucide-react';
import { api, getErrorMessage } from '../../lib/api';
import { Breadcrumbs, EmptyState, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCategories = useCallback(() => {
    setLoading(true);
    setError('');
    api.get('/categories')
      .then(({ data }) => setCategories(data.items || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Realtime: refresh categories when they change
  useRealtime(['categories'], loadCategories);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Danh mục sản phẩm' }]} />

      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">Danh mục sản phẩm</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Khám phá các dòng đèn LED theo nhu cầu của bạn</p>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <EmptyState
          icon={Lightbulb}
          title="Không tải được danh mục"
          description={error}
          action={
            <button type="button" onClick={loadCategories} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium">
              <RotateCw className="h-4 w-4" /> Thử lại
            </button>
          }
        />
      ) : categories.length === 0 ? (
        <EmptyState icon={Lightbulb} title="Chưa có danh mục sản phẩm" />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {categories.map((category) => (
            <Link
              key={category._id}
              to={`/products?category=${category.slug}`}
              className="surface group overflow-hidden rounded-2xl p-2.5 text-center transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50"
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                {category.image?.url ? (
                  <img src={category.image.url} alt={category.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                ) : (
                  <Lightbulb className="h-10 w-10 transition duration-300 group-hover:scale-110" />
                )}
              </div>
              <div className="mt-2.5 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                {category.name}
              </div>
              {category.description && (
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">{category.description}</p>
              )}
              <div className="text-xs text-[var(--text-muted)]">{category.productCount || 0} sản phẩm</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
