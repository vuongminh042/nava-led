import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Trash2, MessageSquareReply, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { StarRating } from '../../components/ui/StarRating';
import { ConfirmDialog, Modal, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyModal, setReplyModal] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/reviews').then(({ data }) => setReviews(data.items || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh reviews when new reviews arrive
  useRealtime(['reviews'], load);

  const toggleApprove = async (r) => {
    try {
      await api.put(`/reviews/${r._id}`, { isApproved: !r.isApproved });
      toast.success(r.isApproved ? 'Đã ẩn đánh giá' : 'Đã hiển thị đánh giá');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/reviews/${replyModal._id}`, { adminReply: replyText });
      toast.success('Đã gửi phản hồi');
      setReplyModal(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/reviews/${deleteTarget._id}`);
      toast.success('Đã xóa đánh giá');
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
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý đánh giá</h1>
        <p className="text-sm text-[var(--text-muted)]">Duyệt, ẩn/hiện và phản hồi đánh giá từ khách hàng</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r._id} className="surface rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold">{r.user?.name || 'Khách hàng'}</span>
                    <StarRating value={r.rating} size={13} />
                    <span className="text-xs text-[var(--text-muted)]">· {formatDate(r.createdAt)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.isApproved ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-stone-200 text-stone-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                      {r.isApproved ? 'Hiển thị' : 'Đang ẩn'}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[var(--accent)]">{r.product?.name}</div>
                  <p className="text-sm text-[var(--text-secondary)]">{r.comment}</p>
                  {r.adminReply && (
                    <div className="mt-2 rounded-xl bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                      <strong>Phản hồi shop:</strong> {r.adminReply}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyModal(r);
                      setReplyText(r.adminReply || '');
                    }}
                    title="Phản hồi"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"
                  >
                    <MessageSquareReply className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleApprove(r)}
                    title={r.isApproved ? 'Ẩn đánh giá' : 'Hiện đánh giá'}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)]"
                  >
                    {r.isApproved ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(r)}
                    title="Xóa"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(replyModal)} onClose={() => setReplyModal(null)} title="Phản hồi đánh giá khách hàng">
        <form onSubmit={handleReply} className="space-y-4">
          <div className="rounded-xl bg-[var(--bg-muted)] p-3 text-xs text-[var(--text-secondary)]">
            “{replyModal?.comment}”
          </div>
          <textarea
            required
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Nhập câu trả lời của cửa hàng..."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReplyModal(null)} className="btn-secondary rounded-xl px-4 py-2 text-sm">Hủy</button>
            <button type="submit" className="btn-primary rounded-xl px-5 py-2 text-sm font-semibold">Gửi phản hồi</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={confirmDelete}
        loading={deleting}
        icon={AlertTriangle}
        title="Xóa đánh giá?"
        message="Đánh giá này sẽ bị xóa vĩnh viễn khỏi sản phẩm và không thể khôi phục."
        confirmText="Xóa đánh giá"
        cancelText="Hủy"
      />
    </div>
  );
}
