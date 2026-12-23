import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { ConfirmDialog, Modal, Spinner } from '../../components/ui/Common';
import { ImageUploader } from '../../components/product/ImageUploader';
import { useRealtime } from '../../hooks/useRealtime';

const EMPTY = { name: '', origin: '', description: '', logo: { url: '', publicId: '' }, isActive: true };

export function AdminBrandsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/brands?includeInactive=true').then(({ data }) => setItems(data.items || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh brands when they change
  useRealtime(['brands'], load);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/brands/${editing._id}`, form);
        toast.success('Đã cập nhật thương hiệu');
      } else {
        await api.post('/brands', form);
        toast.success('Đã tạo thương hiệu');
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
      await api.delete(`/brands/${deleteTarget._id}`);
      toast.success('Đã xóa thương hiệu');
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
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý thương hiệu</h1>
          <p className="text-sm text-[var(--text-muted)]">Quản lý các hãng đèn LED phân phối</p>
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
          <Plus className="h-4 w-4" /> Thêm thương hiệu
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Thương hiệu</th>
                <th className="px-4 py-3">Xuất xứ</th>
                <th className="px-4 py-3">Số SP</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {items.map((b) => (
                <tr key={b._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3 font-semibold">{b.name}</td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{b.origin || '—'}</td>
                  <td className="px-4 py-3">{b.productCount || 0}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                      {b.isActive ? 'Hiển thị' : 'Ẩn'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(b);
                        setForm({ name: b.name, origin: b.origin || '', description: b.description || '', logo: b.logo || { url: '', publicId: '' }, isActive: b.isActive });
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(b)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Sửa thương hiệu' : 'Thêm thương hiệu'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tên thương hiệu *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Xuất xứ</label>
            <input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mô tả</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Logo</label>
            <ImageUploader images={form.logo} onChange={(logo) => setForm({ ...form, logo })} folder="brands" multiple={false} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-amber-600" />
            Đang hiển thị
          </label>
          <div className="flex justify-end gap-2 pt-2">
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
        title="Xóa thương hiệu?"
        message={
          deleteTarget ? (
            <>
              Thương hiệu <strong className="text-[var(--text-primary)]">"{deleteTarget.name}"</strong> sẽ bị xóa khỏi hệ thống.
            </>
          ) : null
        }
        confirmText="Xóa thương hiệu"
        cancelText="Hủy"
      />
    </div>
  );
}
