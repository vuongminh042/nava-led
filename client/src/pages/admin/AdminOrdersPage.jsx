import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime, formatVND, ORDER_STATUS, PAYMENT_STATUS } from '../../lib/format';
import { Pagination, Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/orders', { params: { page, limit: 15, status, ...(search ? { search } : {}) } })
      .then(({ data }) => {
        setOrders(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [page, status, search]);

  useEffect(() => {
    load();
  }, [page, status]);

  // Realtime: refresh order list when new orders arrive or statuses change
  useRealtime(['orders'], load);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Quản lý đơn hàng</h1>
        <p className="text-sm text-[var(--text-muted)]">Tìm kiếm, lọc và xử lý đơn đặt hàng từ khách</p>
      </div>

      <div className="surface flex flex-wrap gap-3 rounded-2xl p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="relative flex-1 min-w-56"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên khách hoặc SĐT..."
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
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Thanh toán</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Ngày đặt</th>
                <th className="px-4 py-3 text-right">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {orders.map((o) => (
                <tr key={o._id} className="hover:bg-[var(--bg-muted)]/40">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--accent)]">{o.orderCode}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[var(--text-primary)]">{o.shippingAddress?.fullName}</div>
                    <div className="text-xs text-[var(--text-muted)]">{o.shippingAddress?.phone}</div>
                  </td>
                  <td className="px-4 py-3 font-bold">{formatVND(o.total)}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-medium">{o.paymentMethod}</div>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${PAYMENT_STATUS[o.paymentStatus]?.className}`}>
                      {PAYMENT_STATUS[o.paymentStatus]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ORDER_STATUS[o.status]?.className}`}>
                      {ORDER_STATUS[o.status]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-muted)]">{formatDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/orders/${o._id}`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
                      <Eye className="h-3.5 w-3.5" /> Xử lý
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
