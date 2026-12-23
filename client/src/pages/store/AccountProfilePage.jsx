import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useRealtime } from '../../hooks/useRealtime';

export function AccountProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const [vouchers, setVouchers] = useState([]);
  const [loadingVouchers, setLoadingVouchers] = useState(true);

  const loadVouchers = useCallback(() => {
    api.get('/coupons/active')
      .then(({ data }) => {
        setVouchers(data.items || []);
      })
      .catch(() => setVouchers([]))
      .finally(() => setLoadingVouchers(false));
  }, []);

  useEffect(() => {
    loadVouchers();
  }, [loadVouchers]);

  // Realtime: refresh voucher list when coupons change (admin creates/expires, usage counters)
  useRealtime(['coupons'], loadVouchers);

  const handleProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/profile', profile);
      setUser(data.user);
      toast.success('Đã cập nhật hồ sơ cá nhân');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/users/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Đã đổi mật khẩu thành công');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const copyVoucher = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Đã sao chép mã ${code}`);
    } catch {
      toast.error('Không thể sao chép, vui lòng chép tay mã ' + code);
    }
  };

  const useVoucher = (code) => {
    try {
      localStorage.setItem('selected-coupon', code);
    } catch {
      // ignore storage errors
    }
    toast.success(`Đã chọn mã ${code}, chuyển đến giỏ hàng để áp dụng`);
    navigate('/cart');
  };

  const discountText = (v) => {
    if (v.discountType === 'percent') {
      const max =
        v.maxDiscount && v.maxDiscount > 0
          ? ` (tối đa ${Number(v.maxDiscount).toLocaleString('vi-VN')}₫)`
          : '';
      return `Giảm ${v.discountValue}%${max}`;
    }
    return `Giảm ${Number(v.discountValue).toLocaleString('vi-VN')}₫`;
  };

  return (
    <div className="space-y-6">
      <div className="surface rounded-2xl p-6">
        <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Hồ sơ cá nhân</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Quản lý thông tin liên hệ của bạn</p>

        <form onSubmit={handleProfile} className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              Email
              {user?.emailVerified && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                  Đã xác nhận
                </span>
              )}
            </label>
            <input disabled value={user?.email || ''} className="input-field opacity-65" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Họ và tên</label>
            <input
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số điện thoại</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={savingProfile} className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold">
              {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>

      <div className="surface rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">Đổi mật khẩu</h2>
        <form onSubmit={handlePassword} className="mt-4 max-w-md space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu hiện tại</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu mới</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Xác nhận mật khẩu mới</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={savingPassword} className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-semibold">
            {savingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </div>

      {/* Voucher Section */}
      <div className="surface rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">Kho voucher giảm giá</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Chọn mã ưu đãi đang diễn ra để dùng khi thanh toán</p>

        {loadingVouchers ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">Đang tải voucher...</p>
        ) : vouchers.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">Hiện chưa có mã giảm giá nào đang diễn ra.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {vouchers.map((voucher) => (
              <div key={voucher.code} className="rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--accent-soft)]/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-base font-extrabold tracking-wide text-[var(--accent)]">{voucher.code}</div>
                    {voucher.description && (
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{voucher.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-bold text-white dark:text-slate-950">
                    {voucher.discountType === 'percent'
                      ? `-${voucher.discountValue}%`
                      : `-${Number(voucher.discountValue).toLocaleString('vi-VN')}₫`}
                  </span>
                </div>
                <div className="mt-2 space-y-0.5 text-xs text-[var(--text-muted)]">
                  <p>{discountText(voucher)}</p>
                  {voucher.minOrderValue > 0 && (
                    <p>Đơn tối thiểu: {Number(voucher.minOrderValue).toLocaleString('vi-VN')}₫</p>
                  )}
                  {voucher.endDate && (
                    <p>Hết hạn: {new Date(voucher.endDate).toLocaleDateString('vi-VN')}</p>
                  )}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => copyVoucher(voucher.code)}
                    className="btn-secondary flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    Sao chép mã
                  </button>
                  <button
                    type="button"
                    onClick={() => useVoucher(voucher.code)}
                    className="btn-primary flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    Dùng ngay
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
