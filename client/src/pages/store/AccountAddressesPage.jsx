import { useState } from 'react';
import { MapPin, Plus, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { ConfirmDialog, EmptyState, Modal } from '../../components/ui/Common';

const EMPTY = { fullName: '', phone: '', province: '', district: '', ward: '', street: '', isDefault: false };

export function AccountAddressesPage() {
  const { user, setUser } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const addresses = user?.addresses || [];

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY, fullName: user?.name || '', phone: user?.phone || '' });
    setModalOpen(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr._id);
    setForm({
      fullName: addr.fullName,
      phone: addr.phone,
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      street: addr.street,
      isDefault: addr.isDefault,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editingId
        ? await api.put(`/users/addresses/${editingId}`, form)
        : await api.post('/users/addresses', form);
      setUser({ ...user, addresses: res.data.addresses });
      setModalOpen(false);
      toast.success(editingId ? 'Đã cập nhật địa chỉ' : 'Đã thêm địa chỉ mới');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/users/addresses/${deleteTarget._id}`);
      setUser({ ...user, addresses: data.addresses });
      toast.success('Đã xóa địa chỉ');
      setDeleteTarget(null);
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
          <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Sổ địa chỉ giao hàng</h1>
          <p className="text-sm text-[var(--text-muted)]">Lưu sẵn địa chỉ để thanh toán nhanh chóng</p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Thêm địa chỉ
        </button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="Chưa có địa chỉ giao hàng"
          description="Thêm địa chỉ mặc định để đặt hàng thuận tiện hơn."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr._id} className="surface rounded-2xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                    {addr.fullName}
                    {addr.isDefault && (
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-text)]">
                        Mặc định
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">{addr.phone}</div>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEdit(addr)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]">
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(addr)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">
                {addr.street}, {addr.ward}, {addr.district}, {addr.province}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}>
        <form onSubmit={handleSave} className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Họ và tên *</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số điện thoại *</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tỉnh / Thành phố *</label>
            <input required value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Quận / Huyện *</label>
            <input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Phường / Xã *</label>
            <input required value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số nhà / Đường *</label>
            <input required value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className="input-field" />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              className="accent-amber-600"
            />
            Đặt làm địa chỉ giao hàng mặc định
          </label>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary rounded-xl px-4 py-2 text-sm">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="btn-primary rounded-xl px-5 py-2 text-sm font-semibold">
              {saving ? 'Đang lưu...' : 'Lưu địa chỉ'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
        loading={deleting}
        icon={AlertTriangle}
        title="Xóa địa chỉ?"
        message={
          deleteTarget ? (
            <>
              Địa chỉ nhận hàng của <strong className="text-[var(--text-primary)]">{deleteTarget.fullName}</strong> sẽ bị xóa khỏi sổ địa chỉ.
            </>
          ) : null
        }
        confirmText="Xóa địa chỉ"
        cancelText="Hủy"
      />
    </div>
  );
}
