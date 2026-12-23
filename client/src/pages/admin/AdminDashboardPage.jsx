import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  ShoppingBag,
  Clock,
  Lightbulb,
  Users,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../../lib/api';
import { formatDateTime, formatVND, ORDER_STATUS } from '../../lib/format';
import { Spinner } from '../../components/ui/Common';
import { useTheme } from '../../contexts/ThemeContext';
import { useRealtime } from '../../hooks/useRealtime';

export function AdminDashboardPage() {
  const { isDark } = useTheme();
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    api
      .get('/admin/dashboard', { params: { range } })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [range]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Realtime: refresh stats when orders/products/users change
  useRealtime(['orders', 'products', 'users', 'admin'], () => loadDashboard(true));

  if (loading && !data) return <Spinner />;

  const summary = data?.summary || {};
  const cards = [
    { label: 'Doanh thu', value: formatVND(summary.totalRevenue), icon: DollarSign, color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400' },
    { label: 'Tổng đơn hàng', value: summary.totalOrders || 0, icon: ShoppingBag, color: 'text-blue-600 bg-blue-100 dark:bg-blue-500/15 dark:text-blue-400' },
    { label: 'Chờ xác nhận', value: summary.pendingOrders || 0, icon: Clock, color: 'text-amber-600 bg-amber-100 dark:bg-amber-500/15 dark:text-amber-400' },
    { label: 'Sản phẩm', value: summary.totalProducts || 0, icon: Lightbulb, color: 'text-violet-600 bg-violet-100 dark:bg-violet-500/15 dark:text-violet-400' },
    { label: 'Khách hàng', value: summary.totalCustomers || 0, icon: Users, color: 'text-rose-600 bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Tổng quan hệ thống</h1>
          <p className="text-sm text-[var(--text-muted)]">Theo dõi doanh thu, đơn hàng và tồn kho theo thời gian thực</p>
        </div>

        <div className="flex gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {[
            { key: '7d', label: '7 ngày' },
            { key: '30d', label: '30 ngày' },
            { key: '12m', label: '12 tháng' },
          ].map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                range === r.key
                  ? 'bg-[var(--accent)] text-white dark:text-slate-950'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="surface rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">{label}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 text-xl font-extrabold text-[var(--text-primary)]">{value}</div>
          </div>
        ))}
      </div>

      {/* Chart + Order status */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="surface rounded-2xl p-5">
          <h2 className="mb-4 text-base font-bold text-[var(--text-primary)]">Biểu đồ doanh thu</h2>
          <div className="h-72">
            {data?.revenueSeries?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.revenueSeries}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#262d3d' : '#e7e5e4'} />
                  <XAxis dataKey="date" tick={{ fill: isDark ? '#94a3b8' : '#78716c', fontSize: 11 }} />
                  <YAxis
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                    tick={{ fill: isDark ? '#94a3b8' : '#78716c', fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val) => [formatVND(val), 'Doanh thu']}
                    contentStyle={{
                      backgroundColor: isDark ? '#131720' : '#ffffff',
                      border: `1px solid ${isDark ? '#262d3d' : '#e7e5e4'}`,
                      borderRadius: 12,
                      color: isDark ? '#f5f5f4' : '#1c1917',
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2.5} fill="url(#revGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
                Chưa có dữ liệu doanh thu trong khoảng thời gian này.
              </div>
            )}
          </div>
        </div>

        <div className="surface rounded-2xl p-5">
          <h2 className="mb-4 text-base font-bold text-[var(--text-primary)]">Trạng thái đơn hàng</h2>
          <div className="space-y-3">
            {Object.entries(ORDER_STATUS).map(([key, meta]) => {
              const count = data?.statusCounts?.[key] || 0;
              const pct = summary.totalOrders ? Math.round((count / summary.totalOrders) * 100) : 0;
              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${meta.className}`}>{meta.label}</span>
                    <span className="font-bold text-[var(--text-primary)]">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent orders */}
        <div className="surface rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">Đơn hàng gần đây</h2>
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline">
              Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {data?.recentOrders?.map((o) => (
              <Link
                key={o._id}
                to={`/admin/orders/${o._id}`}
                className="flex items-center justify-between gap-3 py-3 transition hover:opacity-80"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-[var(--accent)]">{o.orderCode}</div>
                  <div className="truncate text-xs text-[var(--text-secondary)]">
                    {o.shippingAddress?.fullName} · {formatDateTime(o.createdAt)}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs font-bold text-[var(--text-primary)]">{formatVND(o.total)}</div>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${ORDER_STATUS[o.status]?.className}`}>
                    {ORDER_STATUS[o.status]?.label}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Low stock & top selling */}
        <div className="space-y-6">
          <div className="surface rounded-2xl p-5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Cảnh báo sắp hết hàng
            </h2>
            {data?.lowStockProducts?.length ? (
              <div className="divide-y divide-[var(--border-subtle)]">
                {data.lowStockProducts.map((p) => (
                  <Link key={`${p._id}-${p.variantId}`} to="/admin/inventory" className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-[var(--accent)]">
                    <span className="min-w-0 truncate font-medium">{p.name} <span className="font-mono text-xs text-[var(--text-muted)]">· {p.sku}</span></span>
                    <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
                      Còn {p.stock}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">Tồn kho tất cả sản phẩm đều ổn định.</p>
            )}
          </div>

          <div className="surface rounded-2xl p-5">
            <h2 className="mb-3 text-base font-bold text-[var(--text-primary)]">Top sản phẩm bán chạy</h2>
            <div className="divide-y divide-[var(--border-subtle)]">
              {data?.topProducts?.map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <img src={p.images?.[0]?.url || ''} alt="" className="h-9 w-9 rounded-lg bg-[var(--bg-muted)] object-cover" />
                    <span className="truncate font-medium">{p.name}</span>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[var(--accent)]">Đã bán {p.soldCount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
