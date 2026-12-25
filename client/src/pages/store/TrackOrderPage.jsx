import { useState, useEffect } from 'react';
import { PackageSearch, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { formatDateTime, formatVND, ORDER_STATUS, PAYMENT_STATUS } from '../../lib/format';
import { Breadcrumbs } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function TrackOrderPage() {
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem('track-order-code') || '';
    } catch {
      return '';
    }
  });
  const [phone, setPhone] = useState(() => {
    try {
      return localStorage.getItem('track-order-phone') || '';
    } catch {
      return '';
    }
  });
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const track = async (nextCode, nextPhone, { silent = false } = {}) => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders/track', {
        params: { code: String(nextCode).trim(), phone: String(nextPhone).trim() },
      });
      setOrder(data.order);
    } catch (err) {
      if (!silent) {
        setOrder(null);
        toast.error(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  // Save to localStorage when code or phone changes
  useEffect(() => {
    try {
      localStorage.setItem('track-order-code', code);
      localStorage.setItem('track-order-phone', phone);
    } catch {
      // ignore storage errors
    }
  }, [code, phone]);

  // On mount: if there is saved tracking info, re-fetch silently so reload keeps the tracking result
  useEffect(() => {
    if (code && phone) {
      track(code, phone, { silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await track(code, phone);
  };

  // Realtime: when the currently tracked order changes, refresh its status silently
  useRealtime(
    ['orders'],
    () => {
      if (order && code && phone) {
        track(code, phone, { silent: true });
      }
    }
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: 'Tra cứu đơn hàng' }]} />

      <div className="surface rounded-3xl p-5 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <PackageSearch className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Tra cứu đơn hàng</h1>
            <p className="text-sm text-[var(--text-muted)]">Nhập mã đơn hàng và số điện thoại đặt hàng để kiểm tra tiến trình</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Mã đơn (vd: LED-20261219-G7H8)"
            className="input-field uppercase"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Số điện thoại nhận hàng"
            className="input-field"
          />
          <button type="submit" disabled={loading} className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
            <Search className="h-4 w-4" />
            {loading ? 'Đang tra...' : 'Tra cứu'}
          </button>
        </form>
      </div>

      {order && (
        <div className="surface mt-6 space-y-6 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="text-xs text-[var(--text-muted)]">Mã đơn hàng</div>
              <div className="font-mono text-lg font-extrabold text-[var(--accent)]">{order.orderCode}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS[order.status]?.className}`}>
                {ORDER_STATUS[order.status]?.label}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS[order.paymentStatus]?.className}`}>
                {PAYMENT_STATUS[order.paymentStatus]?.label}
              </span>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Lịch sử trạng thái</h3>
            <div className="space-y-2.5 border-l-2 border-[var(--accent)]/40 pl-4">
              {order.statusHistory?.map((h, i) => (
                <div key={i} className="text-xs">
                  <div className="font-semibold text-[var(--text-primary)]">{ORDER_STATUS[h.status]?.label || h.status}</div>
                  <div className="text-[var(--text-muted)]">{h.note} · {formatDateTime(h.at)}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">Sản phẩm đã đặt</h3>
            <div className="divide-y divide-[var(--border-subtle)]">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 py-3 text-sm">
                  <img src={item.image} alt="" className="h-14 w-14 rounded-xl bg-[var(--bg-muted)] object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-[var(--text-primary)]">{item.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {item.lightColor} · {item.wattage} · {item.dimensions} · x{item.quantity}
                    </div>
                  </div>
                  <div className="shrink-0 font-bold text-[var(--accent)]">{formatVND(item.subtotal)}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-extrabold">
              <span>Tổng thanh toán</span>
              <span className="text-[var(--accent)]">{formatVND(order.total)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
