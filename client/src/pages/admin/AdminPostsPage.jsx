import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, Eye, EyeOff, Newspaper, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { ConfirmDialog, Pagination, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminPostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/posts/admin/all', {
        params: {
          page,
          limit: 15,
          ...(search ? { search } : {}),
          ...(status !== 'all' ? { status } : {}),
        },
      })
      .then(({ data }) => {
        setPosts(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [page, search, status]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh list when posts change
  useRealtime(['posts'], load);

  const handleToggle = async (post) => {
    try {
      await api.put(`/posts/${post._id}`, { isPublished: !post.isPublished });
      toast.success(post.isPublished ? 'Đã ẩn bài viết' : 'Đã đăng bài viết');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/posts/${deleteTarget._id}`);
      toast.success('Đã xóa bài viết');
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
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý bài viết</h1>
          <p className="text-sm text-[var(--text-muted)]">Soạn thảo, đăng/ẩn và chỉnh sửa bài viết cho website</p>
        </div>
        <Link to="/admin/posts/new" className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Thêm bài viết
        </Link>
      </div>

      <div className="surface flex flex-wrap gap-3 rounded-2xl p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="relative flex-1 min-w-56"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm tiêu đề bài viết..."
            className="input-field pl-9"
          />
        </form>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input-field w-auto min-w-44"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="published">Đang đăng</option>
          <option value="draft">Đang ẩn (nháp)</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : posts.length === 0 ? (
        <div className="surface rounded-2xl p-10 text-center">
          <Newspaper className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <p className="mt-3 text-sm text-[var(--text-muted)]">Chưa có bài viết nào. Nhấn "Thêm bài viết" để bắt đầu.</p>
        </div>
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Bài viết</th>
                <th className="px-4 py-3">Ngày tạo</th>
                <th className="px-4 py-3">Lượt xem</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {posts.map((post) => (
                <tr key={post._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-muted)]">
                        {post.coverImage?.url ? (
                          <img src={post.coverImage.url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                            <Newspaper className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--text-primary)]">{post.title}</div>
                        <div className="truncate text-xs text-[var(--text-muted)]">{post.excerpt || post.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{formatDate(post.createdAt)}</td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{post.views || 0}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${post.isPublished ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                      {post.isPublished ? 'Đang đăng' : 'Đang ẩn'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => handleToggle(post)} title={post.isPublished ? 'Ẩn' : 'Đăng'} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]">
                        {post.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <Link to={`/admin/posts/${post._id}/edit`} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]">
                        <Edit2 className="h-4 w-4" />
                      </Link>
                      <button type="button" onClick={() => setDeleteTarget(post)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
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
        title="Xóa bài viết?"
        message={
          deleteTarget ? (
            <>
              Bài viết <strong className="text-[var(--text-primary)]">"{deleteTarget.title}"</strong> sẽ bị xóa vĩnh viễn.
            </>
          ) : null
        }
        confirmText="Xóa bài viết"
        cancelText="Hủy"
      />
    </div>
  );
}
