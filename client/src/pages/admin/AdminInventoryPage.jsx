import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, History, Package, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { EmptyState, Modal, Pagination, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

const EMPTY_FORM = { type: 'inbound', quantity: 1, reason: '' };
const MOVEMENT_LABELS = {
  inbound: 'Nhập kho',
  outbound: 'Xuất kho',
  adjustment: 'Điều chỉnh',
};

export function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [adjusting, setAdjusting] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [historyFor, setHistoryFor] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    api.get('/categories?includeInactive=true')
      .then(({ data }) => setCategories(data.items || []))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  const loadInventory = useCallback(() => {
    setLoading(true);
    api.get('/admin/inventory', {
      params: {
        page,
        limit: 20,
        ...(search ? { search } : {}),
        ...(category ? { category } : {}),
        ...(lowStockOnly ? { lowStock: 'true' } : {}),
      },
    })
      .then(({ data }) => {
        setItems(data.items || []);
        setTotalPages(data.totalPages || 1);
        setLowStockThreshold(data.lowStockThreshold || 5);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [page, search, category, lowStockOnly]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory, refreshKey]);

  // Realtime: refresh inventory when stock changes (orders, adjustments, product edits)
  useRealtime(['admin', 'products', 'orders'], () => setRefreshKey((k) => k + 1));

  const applyFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const openAdjust = (item) => {
    setAdjusting(item);
    setForm(EMPTY_FORM);
  };

  const submitAdjustment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/inventory/adjustments', {
        productId: adjusting.productId,
        variantId: adjusting.variantId,
        ...form,
        quantity: Number(form.quantity),
      });
      toast.success('Đã cập nhật tồn kho');
      setAdjusting(null);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openHistory = async (item) => {
    setHistoryFor(item);
    setHistory([]);
    setHistoryError('');
    setHistoryLoading(true);
    try {
      const { data } = await api.get(`/admin/inventory/${item.productId}/${item.variantId}/movements`);
      setHistory(data.items || []);
    } catch (err) {
      setHistoryError(getErrorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý tồn kho</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Theo dõi số lượng theo từng SKU. Cảnh báo sắp hết khi còn {lowStockThreshold} sản phẩm trở xuống.
        </p>
      </div>

      <div className="surface flex flex-wrap gap-3 rounded-2xl p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilter(setSearch, searchInput.trim());
          }}
          className="relative min-w-56 flex-1"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm sản phẩm, SKU hoặc thuộc tính..."
            className="input-field pl-9"
          />
        </form>
        <select
          value={category}
          onChange={(e) => applyFilter(setCategory, e.target.value)}
          className="input-field w-auto min-w-48"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((item) => (
            <option key={item._id} value={item._id}>{item.name}</option>
          ))}
        </select>
        <select
          value={lowStockOnly ? 'low' : 'all'}
          onChange={(e) => applyFilter(setLowStockOnly, e.target.value === 'low')}
          className="input-field w-auto min-w-44"
        >
          <option value="all">Tất cả tình trạng</option>
          <option value="low">Sắp hết hàng</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={lowStockOnly ? AlertTriangle : Package}
          title={lowStockOnly ? 'Không có SKU sắp hết hàng' : 'Không tìm thấy sản phẩm tồn kho'}
          description="Thử thay đổi từ khóa hoặc bộ lọc."
        />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Biến thể / SKU</th>
                <th className="px-4 py-3">Tồn kho</th>
                <th className="px-4 py-3">Tình trạng</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {items.map((item) => {
                const lowStock = item.stock <= lowStockThreshold;
                return (
                  <tr key={`${item.productId}-${item.variantId}`} className="hover:bg-[var(--bg-muted)]/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.image ? (
                          <img src={item.image} alt="" className="h-11 w-11 shrink-0 rounded-xl bg-[var(--bg-muted)] object-cover" />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[var(--text-primary)]">{item.name}</div>
                          <div className="text-xs text-[var(--text-muted)]">{item.category || 'Chưa phân loại'}{item.isActive ? '' : ' · Đang ẩn'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold">{item.sku}</div>
                      <div className="mt-1 text-xs text-[var(--text-muted)]">
                        {[item.wattage, item.lightColor, item.dimensions].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-base font-bold">{item.stock}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${lowStock ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'}`}>
                        {lowStock && <AlertTriangle className="h-3.5 w-3.5" />}
                        {lowStock ? (item.stock === 0 ? 'Hết hàng' : 'Sắp hết') : 'Đủ hàng'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openHistory(item)}
                          title="Lịch sử điều chỉnh"
                          className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjust(item)}
                          className="btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          Cập nhật kho
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      <Modal
        open={Boolean(adjusting)}
        onClose={() => setAdjusting(null)}
        title={adjusting ? `Cập nhật tồn kho · ${adjusting.sku}` : 'Cập nhật tồn kho'}
      >
        {adjusting && (
          <form onSubmit={submitAdjustment} className="space-y-4">
            <div className="rounded-xl bg-[var(--bg-muted)] p-3 text-sm">
              <div className="font-semibold text-[var(--text-primary)]">{adjusting.name}</div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                Tồn hiện tại: <strong className="text-[var(--text-primary)]">{adjusting.stock}</strong>
                {' · '}{[adjusting.wattage, adjusting.lightColor].filter(Boolean).join(' · ')}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Loại thao tác</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="input-field"
              >
                <option value="inbound">Nhập kho — cộng số lượng</option>
                <option value="outbound">Xuất kho — trừ số lượng</option>
                <option value="adjustment">Điều chỉnh — đặt tồn thực tế</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                {form.type === 'adjustment' ? 'Tồn kho thực tế mới' : 'Số lượng'}
              </label>
              <input
                type="number"
                min={form.type === 'adjustment' ? 0 : 1}
                step="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Lý do *</label>
              <input
                required
                minLength={2}
                maxLength={200}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Ví dụ: Nhập hàng từ nhà cung cấp"
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdjusting(null)} className="btn-secondary rounded-xl px-4 py-2 text-sm">Hủy</button>
              <button type="submit" className="btn-primary rounded-xl px-5 py-2 text-sm font-semibold">Lưu thay đổi</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(historyFor)}
        onClose={() => setHistoryFor(null)}
        title={historyFor ? `Lịch sử kho · ${historyFor.sku}` : 'Lịch sử kho'}
        maxWidth="max-w-2xl"
      >
        {historyLoading ? (
          <Spinner />
        ) : historyError ? (
          <EmptyState icon={History} title="Không tải được lịch sử" description={historyError} />
        ) : history.length === 0 ? (
          <EmptyState icon={History} title="Chưa có lịch sử điều chỉnh" />
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="sticky top-0 bg-[var(--bg-surface)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2">Thời gian</th>
                  <th className="px-3 py-2">Loại</th>
                  <th className="px-3 py-2">Thay đổi</th>
                  <th className="px-3 py-2">Lý do / Người thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {history.map((movement) => (
                  <tr key={movement._id}>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-[var(--text-muted)]">
                      {new Date(movement.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-3 py-3">{MOVEMENT_LABELS[movement.type]}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold">
                      <span className={movement.change > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        {movement.change > 0 ? '+' : ''}{movement.change}
                      </span>
                      <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                        {movement.previousStock} → {movement.newStock}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div>{movement.reason}</div>
                      <div className="text-xs text-[var(--text-muted)]">{movement.changedBy?.name || 'Admin'}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
