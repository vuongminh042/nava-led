import { NavLink, Outlet } from 'react-router-dom';
import { User, MapPin, Package, Heart, MessageSquare } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useChat } from '../../contexts/ChatContext';

const navItems = [
  { to: '/account/profile', label: 'Hồ sơ cá nhân', icon: User },
  { to: '/account/addresses', label: 'Sổ địa chỉ', icon: MapPin },
  { to: '/account/orders', label: 'Đơn hàng của tôi', icon: Package },
  { to: '/account/wishlist', label: 'Sản phẩm yêu thích', icon: Heart },
];

export function AccountLayout() {
  const { user } = useAuth();
  const { openChat } = useChat();
  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="grid gap-5 lg:grid-cols-[260px_1fr] lg:gap-6">
        <aside className="surface h-fit min-w-0 rounded-2xl p-3 sm:p-4">
          <div className="mb-3 flex items-center gap-3 border-b border-[var(--border-subtle)] pb-3 sm:mb-4 sm:pb-4">
            {user?.avatar?.url ? (
              <img
                src={user.avatar.url}
                alt={user.name || 'Avatar'}
                className="h-10 w-10 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover sm:h-11 sm:w-11"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent-text)] sm:h-11 sm:w-11 sm:text-base">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[var(--text-primary)]">{user?.name}</div>
              <div className="truncate text-xs text-[var(--text-muted)]">{user?.email}</div>
            </div>
          </div>
          <nav className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar lg:flex-col lg:gap-1 lg:overflow-visible">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition sm:text-sm lg:gap-2.5 lg:py-2.5 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => openChat()}
            className="mt-1.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)] sm:text-sm lg:gap-2.5 lg:py-2.5"
          >
            <MessageSquare className="h-4 w-4 shrink-0" />
            Tin nhắn hỗ trợ
          </button>
        </aside>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
