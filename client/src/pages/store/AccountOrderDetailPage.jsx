import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, XCircle, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';
import { buildVietQrUrl } from '../../lib/vietqr';
import { formatDateTime, formatVND, ORDER_STATUS, PAYMENT_STATUS } from '../../lib/format';
import { ConfirmDialog, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AccountOrderDetailPage() {
  const { id } = useParams();
  const { settings } = useSettings();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    api
      .get(`/orders/my/${id}`)
      .then(({ data }) => setOrder(data.order))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Realtime: refresh order status when admin updates it
  useRealtime(['orders'], () => load(true));

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const { data } = await api.post(`/orders/my/${id}/cancel`, { reason: 'Khách hàng chủ động hủy đơn' });
      setOrder(data.order);
      toast.success('Đã hủy đơn hàng');
      setConfirmCancel(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Spinner />;
  if (!order) return <div className="surface rounded-2xl p-8 text-center">Không tìm thấy đơn hàng.</div>;

  const qrUrl =
    order.paymentMethod === 'VIETQR' && order.paymentStatus === 'pending' && order.status !== 'cancelled'
      ? buildVietQrUrl({
          bankId: settings.bankInfo?.bankId,
          accountNo: settings.bankInfo?.accountNo,
          accountName: settings.bankInfo?.accountName,
          amount: order.total,
          orderCode: order.orderCode,
        })
      : '';

  return (
    <div className="space-y-5">
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]">
        <ArrowLeft className="h-4 w-4" /> Quay lại danh sách đơn hàng
      </Link>

      <div className="surface rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Mã đơn hàng</div>
            <h1 className="font-mono text-xl font-extrabold text-[var(--accent)]">{order.orderCode}</h1>
            <div className="mt-1 text-xs text-[var(--text-muted)]">Đặt lúc {formatDateTime(order.createdAt)}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS[order.status]?.className}`}>
              {ORDER_STATUS[order.status]?.label}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS[order.paymentStatus]?.className}`}>
              {PAYMENT_STATUS[order.paymentStatus]?.label}
            </span>
            {order.status === 'pending' && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <XCircle className="h-3.5 w-3.5" /> Hủy đơn
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">Địa chỉ nhận hàng</h3>
            <p className="text-sm font-semibold">{order.shippingAddress?.fullName} · {order.shippingAddress?.phone}</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {order.shippingAddress?.street}, {order.shippingAddress?.ward}, {order.shippingAddress?.district}, {order.shippingAddress?.province}
            </p>
            {order.note && <p className="mt-2 text-xs text-[var(--text-muted)]">Ghi chú: {order.note}</p>}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">Tiến trình đơn hàng</h3>
            <div className="space-y-2 border-l-2 border-[var(--accent)]/40 pl-3.5">
              {order.statusHistory?.map((h, i) => (
                <div key={i} className="text-xs">
                  <div className="font-semibold">{ORDER_STATUS[h.status]?.label || h.status}</div>
                  <div className="text-[var(--text-muted)]">{h.note} · {formatDateTime(h.at)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {qrUrl && (
          <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/40 p-4 sm:flex-row">
            <img src={qrUrl} alt="VietQR" className="h-40 w-40 rounded-xl bg-white p-1.5" />
            <div className="text-xs space-y-1">
              <div className="text-sm font-bold text-[var(--text-primary)]">Chưa thanh toán — Quét mã VietQR</div>
              <div>Ngân hàng: <strong>{settings.bankInfo?.bankName}</strong> · STK: <strong>{settings.bankInfo?.accountNo}</strong></div>
              <div>Nội dung: <strong className="font-mono">THANH TOAN {order.orderCode}</strong></div>
              <div>Số tiền: <strong className="text-[var(--accent)]">{formatVND(order.total)}</strong></div>
            </div>
          </div>
        )}

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Sản phẩm</h3>
          <div className="divide-y divide-[var(--border-subtle)]">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 py-3 text-sm">
                <img src={item.image} alt="" className="h-14 w-14 rounded-xl bg-[var(--bg-muted)] object-cover" />
                <div className="min-w-0 flex-1">
                  <Link to={`/products/${item.slug}`} className="font-semibold hover:text-[var(--accent)]">{item.name}</Link>
                  <div className="text-xs text-[var(--text-muted)]">
                    {item.lightColor} · {item.wattage} · {item.dimensions} · SL: {item.quantity}
                  </div>
                </div>
                <div className="shrink-0 font-bold">{formatVND(item.subtotal)}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-[var(--text-secondary)]"><span>Tạm tính</span><span>{formatVND(order.subtotal)}</span></div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Giảm giá ({order.couponCode})</span><span>-{formatVND(order.discount)}</span></div>
            )}
            <div className="flex justify-between text-[var(--text-secondary)]"><span>Phí vận chuyển</span><span>{order.shippingFee === 0 ? 'Miễn phí' : formatVND(order.shippingFee)}</span></div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-base font-extrabold"><span>Tổng cộng</span><span className="text-[var(--accent)]">{formatVND(order.total)}</span></div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => (cancelling ? null : setConfirmCancel(false))}
        onConfirm={handleCancel}
        loading={cancelling}
        icon={AlertTriangle}
        title="Hủy đơn hàng?"
        message={
          <>
            Đơn hàng <strong className="font-mono text-[var(--text-primary)]">{order.orderCode}</strong> sẽ bị hủy. Tồn kho sản phẩm sẽ được hoàn lại. Bạn sẽ cần đặt lại đơn nếu muốn mua tiếp.
          </>
        }
        confirmText="Hủy đơn hàng"
        cancelText="Giữ đơn"
      />
    </div>
  );
}
