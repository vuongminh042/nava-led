import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Copy, ArrowRight, PackageSearch } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';
import { buildVietQrUrl } from '../../lib/vietqr';
import { formatDateTime, formatVND } from '../../lib/format';
import { Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function OrderSuccessPage() {
  const { code } = useParams();
  const location = useLocation();
  const { settings } = useSettings();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  const loadOrder = useCallback((silent = false) => {
    if (!code) return;
    if (!silent && !order) setLoading(true);
    api
      .get(`/orders/code/${code}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [code, order]);

  useEffect(() => {
    if (!order && code) loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Realtime: refresh order status when admin updates it (confirmed / paid / shipping...)
  useRealtime(['orders'], () => loadOrder(true));

  if (loading) return <Spinner />;
  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-xl font-bold">Không tìm thấy đơn hàng</h1>
        <Link to="/" className="btn-primary mt-5 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold">
          Về trang chủ
        </Link>
      </div>
    );
  }

  const qrUrl =
    order.paymentMethod === 'VIETQR'
      ? buildVietQrUrl({
          bankId: settings.bankInfo?.bankId,
          accountNo: settings.bankInfo?.accountNo,
          accountName: settings.bankInfo?.accountName,
          amount: order.total,
          orderCode: order.orderCode,
        })
      : '';

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    toast.success(`Đã sao chép ${label}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-12">
      <div className="surface rounded-3xl p-5 text-center sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Đặt hàng thành công!
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Cảm ơn bạn đã mua sắm tại {settings.storeName}. Đơn hàng của bạn đã được ghi nhận lúc{' '}
          {formatDateTime(order.createdAt)}.
        </p>

        <div className="mx-auto mt-5 inline-flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-5 py-2.5">
          <span className="text-xs text-[var(--text-muted)]">Mã đơn hàng:</span>
          <strong className="font-mono text-base font-extrabold text-[var(--accent)]">{order.orderCode}</strong>
          <button type="button" onClick={() => copyText(order.orderCode, 'mã đơn hàng')} className="text-[var(--text-muted)] hover:text-[var(--accent)]">
            <Copy className="h-4 w-4" />
          </button>
        </div>

        {/* VietQR Payment Block */}
        {qrUrl && (
          <div className="mt-8 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/40 p-5 text-left sm:flex sm:items-center sm:gap-6">
            <div className="mx-auto mb-4 w-48 shrink-0 overflow-hidden rounded-xl bg-white p-2 shadow-sm sm:mx-0 sm:mb-0">
              <img src={qrUrl} alt="Mã VietQR thanh toán" className="h-auto w-full" />
            </div>
            <div className="flex-1 space-y-2 text-sm">
              <h3 className="text-base font-bold text-[var(--text-primary)]">Quét mã VietQR để thanh toán</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Mở ứng dụng ngân hàng và quét mã QR bên cạnh. Hệ thống sẽ tự điền đúng số tiền và nội dung chuyển khoản.
              </p>
              <div className="space-y-1 rounded-xl bg-[var(--bg-surface)] p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Ngân hàng:</span>
                  <strong>{settings.bankInfo?.bankName}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Số tài khoản:</span>
                  <button type="button" onClick={() => copyText(settings.bankInfo?.accountNo, 'số tài khoản')} className="inline-flex items-center gap-1 font-bold text-[var(--accent)]">
                    {settings.bankInfo?.accountNo} <Copy className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Chủ tài khoản:</span>
                  <strong>{settings.bankInfo?.accountName}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Số tiền:</span>
                  <strong className="text-rose-600 dark:text-rose-400">{formatVND(order.total)}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Nội dung CK:</span>
                  <strong className="font-mono">THANH TOAN {order.orderCode}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Order items summary */}
        <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] p-5 text-left">
          <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Chi tiết đơn hàng</h3>
          <div className="divide-y divide-[var(--border-subtle)]">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[var(--text-primary)]">{item.name}</div>
                  <div className="text-[var(--text-muted)]">
                    {item.lightColor} · {item.wattage} · {item.dimensions} · x{item.quantity}
                  </div>
                </div>
                <span className="shrink-0 font-semibold">{formatVND(item.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-[var(--border-subtle)] pt-3 text-sm font-bold">
            <span>Tổng cộng ({order.paymentMethod})</span>
            <span className="text-[var(--accent)]">{formatVND(order.total)}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/track-order" className="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
            <PackageSearch className="h-4 w-4" />
            Tra cứu đơn hàng
          </Link>
          <Link to="/products" className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
            Tiếp tục mua sắm <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
