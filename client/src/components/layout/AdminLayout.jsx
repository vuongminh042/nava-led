import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Lightbulb,
  FolderTree,
  Award,
  ShoppingBag,
  Boxes,
  Ticket,
  Users,
  MessageSquare,
  MessageCircle,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Newspaper,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { ThemeToggle } from '../ui/ThemeToggle';

const adminNav = [
  { to: '/admin', end: true, label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Sản phẩm', icon: Lightbulb },
  { to: '/admin/categories', label: 'Danh mục', icon: FolderTree },
  { to: '/admin/brands', label: 'Thương hiệu', icon: Award },
  { to: '/admin/orders', label: 'Đơn hàng', icon: ShoppingBag },
  { to: '/admin/inventory', label: 'Tồn kho', icon: Boxes },
  { to: '/admin/coupons', label: 'Mã giảm giá', icon: Ticket },
  { to: '/admin/users', label: 'Khách hàng', icon: Users },
  { to: '/admin/reviews', label: 'Đánh giá', icon: MessageSquare },
  { to: '/admin/chat', label: 'Tin nhắn', icon: MessageCircle },
  { to: '/admin/posts', label: 'Bài viết', icon: Newspaper },
  { to: '/admin/settings', label: 'Cài đặt', icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <Link to="/admin" className="flex items-center gap-2.5">
          {settings.logo?.url ? (
            <img src={settings.logo.url} alt={settings.storeName || 'Logo'} className="h-8 max-w-28 object-contain" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-white dark:text-slate-950">
              <Lightbulb className="h-4 w-4" />
            </span>
          )}
          <div>
            <div className="text-sm font-extrabold leading-none text-[var(--text-primary)]">{settings.storeName || 'NAVA LED'}</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Admin Panel</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-[var(--text-muted)] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {adminNav.map(({ to, end, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[var(--accent)] text-white shadow-sm dark:text-slate-950'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--border-subtle)] p-3 space-y-1.5">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
        >
          <ExternalLink className="h-4 w-4" />
          Xem cửa hàng
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/admin/login');
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-page)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block no-print">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 backdrop-blur-md sm:px-6 no-print">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl border border-[var(--border-subtle)] p-2 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 px-3 py-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-white dark:text-slate-950">
                {user?.name?.charAt(0)?.toUpperCase() || 'A'}
              </span>
              <span className="hidden text-sm font-medium text-[var(--text-primary)] sm:inline">{user?.name}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
