import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime, formatVND, ORDER_STATUS } from '../../lib/format';
import { EmptyState, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

const TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xác nhận' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'shipping', label: 'Đang giao' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã hủy' },
];

export function AccountOrdersPage() {
  const [status, setStatus] = useState('all');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    api
      .get('/orders/my', { params: { status } })
      .then(({ data }) => setOrders(data.items || []))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Realtime: refresh my orders when admin updates status
  useRealtime(['orders'], () => loadOrders(true));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Đơn hàng của tôi</h1>
        <p className="text-sm text-[var(--text-muted)]">Theo dõi và quản lý tất cả đơn hàng đã đặt</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatus(t.key)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              status === t.key
                ? 'bg-[var(--accent)] text-white dark:text-slate-950'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Chưa có đơn hàng nào"
          description="Khi bạn đặt mua đèn LED, lịch sử đơn hàng sẽ hiển thị tại đây."
          action={
            <Link to="/products" className="btn-primary rounded-xl px-5 py-2 text-sm font-semibold">
              Mua sắm ngay
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order._id}
              to={`/account/orders/${order._id}`}
              className="surface block rounded-2xl p-5 transition hover:border-[var(--accent)]/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-extrabold text-[var(--accent)]">{order.orderCode}</span>
                  <span className="text-xs text-[var(--text-muted)]">{formatDateTime(order.createdAt)}</span>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS[order.status]?.className}`}>
                  {ORDER_STATUS[order.status]?.label}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  {order.items?.[0]?.image && (
                    <img src={order.items[0].image} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-[var(--bg-muted)] object-cover" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--text-primary)]">{order.items?.[0]?.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {order.items?.length > 1
                        ? `và ${order.items.length - 1} sản phẩm khác`
                        : `${order.items?.[0]?.lightColor} · ${order.items?.[0]?.wattage}`}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--text-muted)]">Tổng cộng</div>
                    <div className="text-base font-extrabold text-[var(--accent)]">{formatVND(order.total)}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
