import { NavLink, Outlet } from 'react-router-dom';
import { User, MapPin, Package, Heart } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
  { to: '/account/profile', label: 'Hồ sơ cá nhân', icon: User },
  { to: '/account/addresses', label: 'Sổ địa chỉ', icon: MapPin },
  { to: '/account/orders', label: 'Đơn hàng của tôi', icon: Package },
  { to: '/account/wishlist', label: 'Sản phẩm yêu thích', icon: Heart },
];

export function AccountLayout() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="surface h-fit rounded-2xl p-4">
          <div className="mb-4 flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-base font-bold text-[var(--accent-text)]">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[var(--text-primary)]">{user?.name}</div>
              <div className="truncate text-xs text-[var(--text-muted)]">{user?.email}</div>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
