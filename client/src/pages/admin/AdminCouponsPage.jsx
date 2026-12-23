import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDate, formatVND } from '../../lib/format';
import { ConfirmDialog, Modal, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

const EMPTY = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: 10,
  maxDiscount: '',
  minOrderValue: 0,
  usageLimit: '',
  endDate: '',
  isActive: true,
};

export function AdminCouponsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/coupons').then(({ data }) => setItems(data.items || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh coupons when they change (e.g. usage counter)
  useRealtime(['coupons'], load);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      discountValue: Number(form.discountValue),
      minOrderValue: Number(form.minOrderValue || 0),
      maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
      usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
      endDate: form.endDate || null,
    };
    try {
      if (editing) {
        await api.put(`/coupons/${editing._id}`, payload);
        toast.success('Đã cập nhật mã giảm giá');
      } else {
        await api.post('/coupons', payload);
        toast.success('Đã tạo mã giảm giá');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/coupons/${deleteTarget._id}`);
      toast.success('Đã xóa mã giảm giá');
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
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý mã giảm giá</h1>
          <p className="text-sm text-[var(--text-muted)]">Tạo voucher giảm theo % hoặc số tiền cố định</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm(EMPTY);
            setModalOpen(true);
          }}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" /> Tạo mã giảm giá
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Mã</th>
                <th className="px-4 py-3">Mức giảm</th>
                <th className="px-4 py-3">Đơn tối thiểu</th>
                <th className="px-4 py-3">Lượt dùng</th>
                <th className="px-4 py-3">Hết hạn</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {items.map((c) => (
                <tr key={c._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-[var(--accent)]">{c.code}</div>
                    <div className="text-xs text-[var(--text-muted)]">{c.description}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {c.discountType === 'percent' ? `${c.discountValue}%` : formatVND(c.discountValue)}
                    {c.maxDiscount && <span className="block text-[10px] font-normal text-[var(--text-muted)]">Tối đa {formatVND(c.maxDiscount)}</span>}
                  </td>
                  <td className="px-4 py-3">{formatVND(c.minOrderValue)}</td>
                  <td className="px-4 py-3">{c.usedCount} / {c.usageLimit || '∞'}</td>
                  <td className="px-4 py-3 text-xs">{c.endDate ? formatDate(c.endDate) : 'Không giới hạn'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                      {c.isActive ? 'Đang bật' : 'Đã tắt'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setForm({
                          code: c.code,
                          description: c.description || '',
                          discountType: c.discountType,
                          discountValue: c.discountValue,
                          maxDiscount: c.maxDiscount ?? '',
                          minOrderValue: c.minOrderValue || 0,
                          usageLimit: c.usageLimit ?? '',
                          endDate: c.endDate ? c.endDate.slice(0, 10) : '',
                          isActive: c.isActive,
                        });
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(c)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}>
        <form onSubmit={handleSave} className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mã code *</label>
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input-field uppercase" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Loại giảm *</label>
            <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="input-field">
              <option value="percent">Phần trăm (%)</option>
              <option value="fixed">Số tiền cố định (₫)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mô tả</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Giá trị giảm *</label>
            <input required type="number" min="1" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Giảm tối đa (₫)</label>
            <input type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className="input-field" placeholder="Chỉ dùng cho %" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Đơn tối thiểu (₫)</label>
            <input type="number" min="0" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Giới hạn lượt dùng</label>
            <input type="number" min="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="input-field" placeholder="Không giới hạn" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Ngày hết hạn</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="input-field" />
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-amber-600" />
            Kích hoạt
          </label>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary rounded-xl px-4 py-2 text-sm">Hủy</button>
            <button type="submit" className="btn-primary rounded-xl px-5 py-2 text-sm font-semibold">Lưu</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
        loading={deleting}
        icon={AlertTriangle}
        title="Xóa mã giảm giá?"
        message={
          deleteTarget ? (
            <>
              Mã <strong className="font-mono text-[var(--text-primary)]">{deleteTarget.code}</strong> sẽ bị xóa vĩnh viễn và không thể dùng lại.
            </>
          ) : null
        }
        confirmText="Xóa mã"
        cancelText="Hủy"
      />
    </div>
  );
}
