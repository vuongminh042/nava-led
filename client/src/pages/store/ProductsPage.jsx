import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { getLightColorSwatch } from '../../lib/format';
import { ProductCard } from '../../components/product/ProductCard';
import { Breadcrumbs, EmptyState, Pagination, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filterOpts, setFilterOpts] = useState({
    lightColors: [],
    wattages: [],
    dimensions: [],
  });
  const [mobileFilter, setMobileFilter] = useState(false);

  const page = Number(searchParams.get('page')) || 1;
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const lightColor = searchParams.get('lightColor') || '';
  const wattage = searchParams.get('wattage') || '';
  const dimensions = searchParams.get('dimensions') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const onSale = searchParams.get('onSale') === 'true';

  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });

  useEffect(() => {
    setPriceDraft({ min: minPrice, max: maxPrice });
  }, [minPrice, maxPrice]);

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/brands'),
      api.get('/products/filters'),
    ]).then(([c, b, f]) => {
      setCategories(c.data.items || []);
      setBrands(b.data.items || []);
      setFilterOpts(f.data || {});
    });
  }, []);

  const loadProducts = useCallback(() => {
    setLoading(true);
    const params = Object.fromEntries(searchParams.entries());
    params.limit = 12;
    api
      .get('/products', { params })
      .then(({ data }) => {
        setProducts(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Realtime: refresh product list when products change (admin edits, stock updates...)
  useRealtime(['products'], loadProducts);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === false || value === null || value === undefined) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const toggleMulti = (key, val) => {
    const current = (searchParams.get(key) || '').split(',').filter(Boolean);
    const exists = current.includes(val);
    const updated = exists ? current.filter((x) => x !== val) : [...current, val];
    updateParam(key, updated.join(','));
  };

  const clearAll = () => {
    setSearchParams({});
  };

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const selectedLightColors = lightColor ? lightColor.split(',').filter(Boolean) : [];
  const selectedWattages = wattage ? wattage.split(',').filter(Boolean) : [];
  const selectedDimensions = dimensions ? dimensions.split(',').filter(Boolean) : [];

  const filterPanel = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <span className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
          Bộ lọc sản phẩm
        </span>
        <button type="button" onClick={clearAll} className="text-xs font-medium text-[var(--accent)] hover:underline">
          Xóa lọc
        </button>
      </div>

      {/* Category */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Danh mục</h4>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`w-full rounded-lg px-2.5 py-1.5 text-left text-sm transition ${
              !category ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
            }`}
          >
            Tất cả danh mục
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => updateParam('category', c.slug)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition ${
                category === c.slug
                  ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
              }`}
            >
              <span>{c.name}</span>
              <span className="text-xs opacity-70">{c.productCount || 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 1. Giá */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Giá (₫)</h4>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Từ"
            value={priceDraft.min}
            onChange={(e) => setPriceDraft((p) => ({ ...p, min: e.target.value }))}
            className="input-field py-1.5 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Đến"
            value={priceDraft.max}
            onChange={(e) => setPriceDraft((p) => ({ ...p, max: e.target.value }))}
            className="input-field py-1.5 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            const next = new URLSearchParams(searchParams);
            if (priceDraft.min) next.set('minPrice', priceDraft.min);
            else next.delete('minPrice');
            if (priceDraft.max) next.set('maxPrice', priceDraft.max);
            else next.delete('maxPrice');
            next.delete('page');
            setSearchParams(next);
          }}
          className="btn-secondary mt-2 w-full rounded-xl py-1.5 text-xs font-semibold"
        >
          Áp dụng khoảng giá
        </button>
      </div>

      {/* 2. Màu ánh sáng */}
      {filterOpts.lightColors?.length > 0 && (
        <div>
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Màu ánh sáng</h4>
          <div className="space-y-1.5">
            {filterOpts.lightColors.map((lc) => {
              const active = selectedLightColors.includes(lc);
              return (
                <button
                  key={lc}
                  type="button"
                  onClick={() => toggleMulti('lightColor', lc)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15 dark:border-white/25"
                    style={{ background: getLightColorSwatch(lc) }}
                  />
                  <span>{lc}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Công suất */}
      {filterOpts.wattages?.length > 0 && (
        <div>
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Công suất</h4>
          <div className="flex flex-wrap gap-1.5">
            {filterOpts.wattages.map((w) => {
              const active = selectedWattages.includes(w);
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => toggleMulti('wattage', w)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                  }`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Kích thước */}
      {filterOpts.dimensions?.length > 0 && (
        <div>
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Kích thước</h4>
          <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
            {filterOpts.dimensions.map((d) => {
              const active = selectedDimensions.includes(d);
              return (
                <label
                  key={d}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleMulti('dimensions', d)}
                    className="accent-amber-600"
                  />
                  <span>{d}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Brand */}
      {brands.length > 0 && (
        <div>
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Thương hiệu</h4>
          <select
            value={brand}
            onChange={(e) => updateParam('brand', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="">Tất cả thương hiệu</option>
            {brands.map((b) => (
              <option key={b._id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Toggles */}
      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-amber-600"
          />
          Chỉ hiển thị còn hàng
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => updateParam('onSale', e.target.checked ? 'true' : '')}
            className="accent-amber-600"
          />
          Đang giảm giá
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Sản phẩm', to: category || search ? '/products' : undefined },
          ...(activeCategoryObj ? [{ label: activeCategoryObj.name }] : []),
        ]}
      />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            {activeCategoryObj ? activeCategoryObj.name : search ? `Kết quả cho “${search}”` : 'Tất cả sản phẩm đèn LED'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Tìm thấy {total} sản phẩm phù hợp</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFilter(true)}
            className="btn-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Bộ lọc
          </button>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="input-field w-auto py-2 text-sm"
          >
            <option value="newest">Mới nhất</option>
            <option value="bestseller">Bán chạy nhất</option>
            <option value="price_asc">Giá tăng dần</option>
            <option value="price_desc">Giá giảm dần</option>
            <option value="rating">Đánh giá cao</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="surface hidden h-fit rounded-2xl p-5 lg:block">{filterPanel}</aside>

        {/* Product grid */}
        <div>
          {loading ? (
            <Spinner />
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Không tìm thấy sản phẩm phù hợp"
              description=""
              action={
                <button type="button" onClick={clearAll} className="btn-primary rounded-xl px-5 py-2.5 text-sm font-medium">
                  Xem tất cả sản phẩm
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
              <Pagination page={page} totalPages={totalPages} onChange={(p) => updateParam('page', p)} />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilter && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileFilter(false)} />
          <div className="relative z-10 h-full w-80 max-w-[88vw] overflow-y-auto bg-[var(--bg-surface)] p-5 shadow-2xl">
            <div className="mb-3 flex justify-end">
              <button type="button" onClick={() => setMobileFilter(false)} className="rounded-lg p-1 hover:bg-[var(--bg-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
