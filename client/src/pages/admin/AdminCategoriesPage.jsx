import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { ConfirmDialog, Modal, Spinner } from '../../components/ui/Common';
import { ImageUploader } from '../../components/product/ImageUploader';
import { useRealtime } from '../../hooks/useRealtime';

const EMPTY = { name: '', description: '', image: { url: '', publicId: '' }, sortOrder: 0, isActive: true };

export function AdminCategoriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/categories?includeInactive=true').then(({ data }) => setItems(data.items || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh categories when they change
  useRealtime(['categories'], load);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description || '',
      image: cat.image || { url: '', publicId: '' },
      sortOrder: cat.sortOrder || 0,
      isActive: cat.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/categories/${editing._id}`, form);
        toast.success('Đã cập nhật danh mục');
      } else {
        await api.post('/categories', form);
        toast.success('Đã tạo danh mục');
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
      await api.delete(`/categories/${deleteTarget._id}`);
      toast.success('Đã xóa danh mục');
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
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý danh mục</h1>
          <p className="text-sm text-[var(--text-muted)]">Phân loại các dòng đèn LED trên cửa hàng</p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Thêm danh mục
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Số SP</th>
                <th className="px-4 py-3">Thứ tự</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {items.map((c) => (
                <tr key={c._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3">
                    <span className="font-semibold">{c.name}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--text-muted)]">{c.slug}</td>
                  <td className="px-4 py-3">{c.productCount || 0}</td>
                  <td className="px-4 py-3">{c.sortOrder}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                      {c.isActive ? 'Hiển thị' : 'Ẩn'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"><Edit2 className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setDeleteTarget(c)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Sửa danh mục' : 'Thêm danh mục mới'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tên danh mục *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mô tả</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Ảnh danh mục</label>
            <ImageUploader
              images={form.image}
              onChange={(image) => setForm({ ...form, image })}
              folder="categories"
              multiple={false}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Thứ tự hiển thị</label>
              <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="input-field" />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-amber-600" />
              Đang hiển thị
            </label>
          </div>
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
        title="Xóa danh mục?"
        message={
          deleteTarget ? (
            <>
              Danh mục <strong className="text-[var(--text-primary)]">"{deleteTarget.name}"</strong> sẽ bị xóa. Các sản phẩm thuộc danh mục này có thể bị ảnh hưởng.
            </>
          ) : null
        }
        confirmText="Xóa danh mục"
        cancelText="Hủy"
      />
    </div>
  );
}
