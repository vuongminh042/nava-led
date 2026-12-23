import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatVND } from '../../lib/format';
import { ConfirmDialog, Pagination, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/products', {
        params: {
          includeInactive: 'true',
          page,
          limit: 12,
          ...(search ? { search } : {}),
          ...(category ? { category } : {}),
        },
      })
      .then(({ data }) => {
        setProducts(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [page, category, search]);

  useEffect(() => {
    api.get('/categories?includeInactive=true').then(({ data }) => setCategories(data.items || []));
  }, []);

  useEffect(() => {
    load();
  }, [page, category]);

  // Realtime: refresh product table when products/inventory change
  useRealtime(['products', 'admin'], load);

  const handleToggle = async (p) => {
    try {
      await api.patch(`/products/${p._id}/toggle`);
      toast.success(p.isActive ? 'Đã ẩn sản phẩm' : 'Đã hiện sản phẩm');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      toast.success('Đã xóa sản phẩm');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý sản phẩm</h1>
          <p className="text-sm text-[var(--text-muted)]">Thêm, sửa, ẩn/hiện sản phẩm đèn LED và các biến thể</p>
        </div>
        <Link to="/admin/products/new" className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Thêm sản phẩm
        </Link>
      </div>

      {/* Filters */}
      <div className="surface flex flex-wrap gap-3 rounded-2xl p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="relative flex-1 min-w-56"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên sản phẩm hoặc mã SKU..."
            className="input-field pl-9"
          />
        </form>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="input-field w-auto min-w-48"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Giá</th>
                <th className="px-4 py-3">Biến thể</th>
                <th className="px-4 py-3">Tồn kho</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={p.images?.[0]?.url || ''} alt="" className="h-11 w-11 shrink-0 rounded-xl bg-[var(--bg-muted)] object-cover" />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--text-primary)]">{p.name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{p.brand?.name || '—'} · Đã bán {p.soldCount}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{p.category?.name || '—'}</td>
                  <td className="px-4 py-3 font-semibold text-[var(--accent)]">
                    {formatVND(p.minPrice)}
                    {p.maxPrice > p.minPrice && <span className="block text-[10px] font-normal text-[var(--text-muted)]">đến {formatVND(p.maxPrice)}</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{p.variants?.length || 0} biến thể</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-bold ${p.totalStock <= 10 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--text-primary)]'}`}>
                      {p.totalStock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                      {p.isActive ? 'Đang bán' : 'Đang ẩn'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => handleToggle(p)} title={p.isActive ? 'Ẩn' : 'Hiện'} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]">
                        {p.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <Link to={`/admin/products/${p._id}/edit`} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]">
                        <Edit2 className="h-4 w-4" />
                      </Link>
                      <button type="button" onClick={() => setDeleteTarget(p)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
        loading={deleting}
        icon={AlertTriangle}
        title="Xóa sản phẩm?"
        message={
          deleteTarget ? (
            <>
              Sản phẩm <strong className="text-[var(--text-primary)]">"{deleteTarget.name}"</strong> sẽ bị xóa vĩnh viễn cùng các biến thể và ảnh của nó. Hành động này không thể hoàn tác.
            </>
          ) : null
        }
        confirmText="Xóa sản phẩm"
        cancelText="Hủy"
      />
    </div>
  );
}
