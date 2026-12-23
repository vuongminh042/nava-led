import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDateTime, formatVND, ORDER_STATUS, PAYMENT_STATUS } from '../../lib/format';
import { Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    api
      .get(`/orders/${id}`)
      .then(({ data }) => {
        setOrder(data.order);
        setStatus(data.order.status);
        setPaymentStatus(data.order.paymentStatus);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh this order when it changes (customer cancel, other admin)
  useRealtime(['orders'], () => load(true));

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/orders/${id}/status`, { status, paymentStatus, note });
      setOrder(data.order);
      setNote('');
      toast.success('Đã cập nhật đơn hàng');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (!order) return <div className="surface rounded-2xl p-8 text-center">Không tìm thấy đơn hàng.</div>;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]">
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách đơn
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold">
          <Printer className="h-4 w-4" /> In hóa đơn
        </button>
      </div>

      <div className="surface rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Hóa đơn / Đơn hàng</div>
            <h1 className="font-mono text-2xl font-extrabold text-[var(--accent)]">{order.orderCode}</h1>
            <div className="text-xs text-[var(--text-muted)]">Ngày đặt: {formatDateTime(order.createdAt)}</div>
          </div>
          <div className="flex gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS[order.status]?.className}`}>
              {ORDER_STATUS[order.status]?.label}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS[order.paymentStatus]?.className}`}>
              {PAYMENT_STATUS[order.paymentStatus]?.label}
            </span>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-bold">Thông tin khách hàng</h3>
            <p className="text-sm font-semibold">{order.shippingAddress?.fullName}</p>
            <p className="text-sm text-[var(--text-secondary)]">SĐT: {order.shippingAddress?.phone}</p>
            {order.shippingAddress?.email && <p className="text-sm text-[var(--text-secondary)]">Email: {order.shippingAddress.email}</p>}
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {order.shippingAddress?.street}, {order.shippingAddress?.ward}, {order.shippingAddress?.district}, {order.shippingAddress?.province}
            </p>
            {order.note && <p className="mt-2 rounded-lg bg-[var(--bg-muted)] p-2.5 text-xs">Ghi chú: {order.note}</p>}
          </div>

          <form onSubmit={handleUpdate} className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 p-4 no-print">
            <h3 className="text-sm font-bold">Cập nhật trạng thái</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-muted)]">Trạng thái đơn</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field py-2 text-xs">
                  {Object.entries(ORDER_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-muted)]">Thanh toán ({order.paymentMethod})</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="input-field py-2 text-xs">
                  {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú cập nhật (tùy chọn)"
              className="input-field py-2 text-xs"
            />
            <button type="submit" disabled={saving} className="btn-primary w-full rounded-xl py-2 text-xs font-semibold">
              {saving ? 'Đang lưu...' : 'Lưu cập nhật'}
            </button>
          </form>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold">Chi tiết sản phẩm</h3>
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-muted)]/70 uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2.5">Sản phẩm</th>
                  <th className="px-3 py-2.5">Thông số sản phẩm</th>
                  <th className="px-3 py-2.5 text-right">Đơn giá</th>
                  <th className="px-3 py-2.5 text-center">SL</th>
                  <th className="px-3 py-2.5 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {order.items?.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-3 font-semibold">{item.name}</td>
                    <td className="px-3 py-3 text-[var(--text-muted)]">
                      {item.lightColor} · {item.wattage} · {item.dimensions}
                    </td>
                    <td className="px-3 py-3 text-right">{formatVND(item.unitPrice)}</td>
                    <td className="px-3 py-3 text-center">{item.quantity}</td>
                    <td className="px-3 py-3 text-right font-bold">{formatVND(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between"><span>Tạm tính</span><span>{formatVND(order.subtotal)}</span></div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Giảm giá ({order.couponCode})</span><span>-{formatVND(order.discount)}</span></div>
            )}
            <div className="flex justify-between"><span>Phí vận chuyển</span><span>{formatVND(order.shippingFee)}</span></div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-base font-extrabold"><span>Tổng cộng</span><span className="text-[var(--accent)]">{formatVND(order.total)}</span></div>
          </div>
        </div>

        <div className="border-t border-[var(--border-subtle)] pt-4 no-print">
          <h3 className="mb-2 text-sm font-bold">Lịch sử xử lý</h3>
          <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {order.statusHistory?.map((h, i) => (
              <div key={i}>
                <strong>{ORDER_STATUS[h.status]?.label || h.status}</strong> — {h.note} ({formatDateTime(h.at)})
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
