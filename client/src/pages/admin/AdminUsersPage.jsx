import { useCallback, useEffect, useState } from 'react';
import { Search, Lock, Unlock, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDate, formatVND } from '../../lib/format';
import { Pagination, Spinner, Modal } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [previewUser, setPreviewUser] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/users', { params: { page, limit: 15, ...(search ? { search } : {}) } })
      .then(({ data }) => {
        setUsers(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    load();
  }, [page]);

  // Realtime: refresh users list when accounts change
  useRealtime(['users'], load);

  const updateUser = async (id, payload, msg) => {
    try {
      await api.put(`/users/${id}`, payload);
      toast.success(msg);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý khách hàng</h1>
        <p className="text-sm text-[var(--text-muted)]">Xem lịch sử chi tiêu, khóa/mở tài khoản và phân quyền</p>
      </div>

      <div className="surface rounded-2xl p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="relative max-w-md"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên, email hoặc SĐT..." className="input-field pl-9" />
        </form>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[840px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Avatar</th>
                <th className="px-4 py-3">Người dùng</th>
                <th className="px-4 py-3">SĐT</th>
                <th className="px-4 py-3">Đơn / Chi tiêu</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Ngày tạo</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3">
                    {u.avatar?.url ? (
                      <button
                        type="button"
                        onClick={() => setPreviewUser(u)}
                        className="block h-10 w-10 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] transition hover:scale-105 hover:border-[var(--accent)]"
                        title="Xem ảnh đại diện"
                      >
                        <img src={u.avatar.url} alt={u.name} className="h-full w-full object-cover" />
                      </button>
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent-text)]">
                        {u.name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{u.phone || '—'}</td>
                  <td className="px-4 py-3 text-xs">
                    <strong>{u.orderCount || 0} đơn</strong>
                    <div className="text-[var(--accent)]">{formatVND(u.totalSpent || 0)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.role === 'admin' ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]' : 'bg-[var(--bg-muted)] text-[var(--text-secondary)]'}`}>
                      {u.role === 'admin' && <Shield className="h-3 w-3" />}
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'}`}>
                      {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-muted)]">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(
                            u._id,
                            { role: u.role === 'admin' ? 'user' : 'admin' },
                            `Đã đổi quyền thành ${u.role === 'admin' ? 'user' : 'admin'}`
                          )
                        }
                        className="btn-secondary rounded-lg px-2.5 py-1 text-xs font-medium"
                      >
                        Đổi quyền
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(u._id, { isActive: !u.isActive }, u.isActive ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản')
                        }
                        title={u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"
                      >
                        {u.isActive ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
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

      <Modal open={Boolean(previewUser)} onClose={() => setPreviewUser(null)} title={`Ảnh đại diện — ${previewUser?.name || ''}`}>
        {previewUser?.avatar?.url && (
          <div className="flex flex-col items-center gap-3">
            <img
              src={previewUser.avatar.url}
              alt={previewUser.name}
              className="max-h-[60vh] w-auto rounded-2xl object-contain"
            />
            <p className="text-xs text-[var(--text-muted)]">{previewUser.email}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
