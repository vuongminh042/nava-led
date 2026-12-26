import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Camera, Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useRealtime } from '../../hooks/useRealtime';
import {
  normalizePhone,
  validateAvatarFile,
  validateConfirmPassword,
  validateNameStrict,
  validatePasswordStrict,
  validatePhoneVN,
} from '../../lib/validation';
import { PasswordChecklist } from '../../components/ui/PasswordChecklist';

export function AccountProfilePage() {
  const { user, setUser, refreshUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileTouched, setProfileTouched] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwTouched, setPwTouched] = useState({});
  const [pwServerError, setPwServerError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [vouchers, setVouchers] = useState([]);
  const [loadingVouchers, setLoadingVouchers] = useState(true);

  useEffect(() => {
    setProfile({ name: user?.name || '', phone: user?.phone || '' });
  }, [user?.name, user?.phone]);

  const loadVouchers = useCallback(() => {
    api
      .get('/coupons/active')
      .then(({ data }) => setVouchers(data.items || []))
      .catch(() => setVouchers([]))
      .finally(() => setLoadingVouchers(false));
  }, []);

  useEffect(() => {
    loadVouchers();
  }, [loadVouchers]);

  // Realtime: refresh voucher list when coupons change
  useRealtime(['coupons'], loadVouchers);
  // Realtime: hồ sơ/địa chỉ thay đổi từ thiết bị khác -> đồng bộ lại user
  useRealtime(['users'], refreshUser);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;

    const fileErr = validateAvatarFile(file);
    if (fileErr) {
      setAvatarError(fileErr);
      toast.error(fileErr);
      return;
    }

    setAvatarError('');
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const upRes = await api.post('/uploads/avatar?folder=avatars', formData);
      const uploaded = {
        url: upRes.data.image.url,
        publicId: upRes.data.image.publicId || '',
      };
      const { data } = await api.put('/users/profile', { avatar: uploaded });
      setUser(data.user);
      toast.success('Đã cập nhật ảnh đại diện!');
    } catch (err) {
      const msg = getErrorMessage(err);
      setAvatarError(msg);
      toast.error(msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user?.avatar?.url) return;
    setUploadingAvatar(true);
    setAvatarError('');
    try {
      const { data } = await api.put('/users/profile', { avatar: { url: '', publicId: '' } });
      setUser(data.user);
      toast.success('Đã xóa ảnh đại diện');
    } catch (err) {
      const msg = getErrorMessage(err);
      setAvatarError(msg);
      toast.error(msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleProfile = async (e) => {
    e.preventDefault();
    const errs = {
      name: validateNameStrict(profile.name),
      phone: validatePhoneVN(profile.phone, { required: false }),
    };
    setProfileTouched({ name: true, phone: true });
    setProfileErrors(errs);
    if (errs.name || errs.phone) return;

    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/profile', {
        name: profile.name.trim().replace(/\s+/g, ' '),
        phone: normalizePhone(profile.phone),
      });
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
    const errs = {
      currentPassword: passwords.currentPassword ? '' : 'Vui lòng nhập mật khẩu hiện tại.',
      newPassword: validatePasswordStrict(passwords.newPassword),
      confirmPassword: validateConfirmPassword(passwords.newPassword, passwords.confirmPassword),
    };
    if (!errs.newPassword && passwords.newPassword === passwords.currentPassword) {
      errs.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    }
    setPwTouched({ currentPassword: true, newPassword: true, confirmPassword: true });
    setPwErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    setSavingPassword(true);
    setPwServerError('');
    try {
      await api.put('/users/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwTouched({});
      setPwErrors({});
      toast.success('Đã đổi mật khẩu thành công');
    } catch (err) {
      const msg = getErrorMessage(err);
      setPwServerError(msg);
      toast.error(msg);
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
      <div className="surface rounded-2xl p-5 sm:p-6">
        <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Hồ sơ cá nhân</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Quản lý ảnh đại diện và thông tin liên hệ của bạn</p>

        {/* Avatar upload section (Cloudinary) */}
        <div className="mt-5 flex flex-col items-start gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[var(--accent)]/40 bg-[var(--accent-soft)] sm:h-24 sm:w-24">
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt={user.name || 'Avatar'} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-extrabold text-[var(--accent-text)] sm:text-3xl">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            {uploadingAvatar && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold sm:text-sm"
              >
                <Camera className="h-4 w-4 text-[var(--accent)]" />
                {uploadingAvatar ? 'Đang tải lên...' : 'Tải ảnh đại diện'}
              </button>
              {user?.avatar?.url && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10 sm:text-sm"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa ảnh
                </button>
              )}
            </div>

            {avatarError && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {avatarError}
              </p>
            )}
          </div>
        </div>

        <form noValidate onSubmit={handleProfile} className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2">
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
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Họ và tên *</label>
            <input
              maxLength={80}
              value={profile.name}
              onChange={(e) => {
                const v = e.target.value;
                setProfile({ ...profile, name: v });
                if (profileTouched.name) setProfileErrors((p) => ({ ...p, name: validateNameStrict(v) }));
              }}
              onBlur={() => {
                setProfileTouched((p) => ({ ...p, name: true }));
                setProfileErrors((p) => ({ ...p, name: validateNameStrict(profile.name) }));
              }}
              className={`input-field ${profileErrors.name ? 'input-field-error' : ''}`}
            />
            {profileErrors.name && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {profileErrors.name}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số điện thoại</label>
            <input
              type="tel"
              maxLength={15}
              value={profile.phone}
              onChange={(e) => {
                const v = e.target.value;
                setProfile({ ...profile, phone: v });
                if (profileTouched.phone) {
                  setProfileErrors((p) => ({ ...p, phone: validatePhoneVN(v, { required: false }) }));
                }
              }}
              onBlur={() => {
                setProfileTouched((p) => ({ ...p, phone: true }));
                setProfileErrors((p) => ({ ...p, phone: validatePhoneVN(profile.phone, { required: false }) }));
              }}
              placeholder="0912345678"
              className={`input-field ${profileErrors.phone ? 'input-field-error' : ''}`}
            />
            {profileErrors.phone && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {profileErrors.phone}
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={savingProfile} className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold">
              {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>

      <div className="surface rounded-2xl p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">Đổi mật khẩu</h2>
        <form noValidate onSubmit={handlePassword} className="mt-4 max-w-md space-y-3.5">
          {pwServerError && (
            <div className="form-error-banner flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{pwServerError}</span>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu hiện tại *</label>
            <input
              type="password"
              value={passwords.currentPassword}
              onChange={(e) => {
                const v = e.target.value;
                setPasswords({ ...passwords, currentPassword: v });
                if (pwTouched.currentPassword) {
                  setPwErrors((p) => ({ ...p, currentPassword: v ? '' : 'Vui lòng nhập mật khẩu hiện tại.' }));
                }
                if (pwServerError) setPwServerError('');
              }}
              onBlur={() => {
                setPwTouched((p) => ({ ...p, currentPassword: true }));
                setPwErrors((p) => ({
                  ...p,
                  currentPassword: passwords.currentPassword ? '' : 'Vui lòng nhập mật khẩu hiện tại.',
                }));
              }}
              className={`input-field ${pwErrors.currentPassword ? 'input-field-error' : ''}`}
            />
            {pwErrors.currentPassword && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {pwErrors.currentPassword}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu mới *</label>
            <input
              type="password"
              maxLength={64}
              value={passwords.newPassword}
              onChange={(e) => {
                const v = e.target.value;
                setPasswords({ ...passwords, newPassword: v });
                if (pwTouched.newPassword) {
                  const err =
                    validatePasswordStrict(v) ||
                    (v && v === passwords.currentPassword ? 'Mật khẩu mới phải khác mật khẩu hiện tại.' : '');
                  setPwErrors((p) => ({ ...p, newPassword: err }));
                }
                if (pwTouched.confirmPassword) {
                  setPwErrors((p) => ({ ...p, confirmPassword: validateConfirmPassword(v, passwords.confirmPassword) }));
                }
              }}
              onBlur={() => {
                setPwTouched((p) => ({ ...p, newPassword: true }));
                const err =
                  validatePasswordStrict(passwords.newPassword) ||
                  (passwords.newPassword && passwords.newPassword === passwords.currentPassword
                    ? 'Mật khẩu mới phải khác mật khẩu hiện tại.'
                    : '');
                setPwErrors((p) => ({ ...p, newPassword: err }));
              }}
              className={`input-field ${pwErrors.newPassword ? 'input-field-error' : ''}`}
            />
            {pwErrors.newPassword && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {pwErrors.newPassword}
              </p>
            )}
            <PasswordChecklist password={passwords.newPassword} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Xác nhận mật khẩu mới *</label>
            <input
              type="password"
              maxLength={64}
              value={passwords.confirmPassword}
              onChange={(e) => {
                const v = e.target.value;
                setPasswords({ ...passwords, confirmPassword: v });
                if (pwTouched.confirmPassword) {
                  setPwErrors((p) => ({ ...p, confirmPassword: validateConfirmPassword(passwords.newPassword, v) }));
                }
              }}
              onBlur={() => {
                setPwTouched((p) => ({ ...p, confirmPassword: true }));
                setPwErrors((p) => ({
                  ...p,
                  confirmPassword: validateConfirmPassword(passwords.newPassword, passwords.confirmPassword),
                }));
              }}
              className={`input-field ${pwErrors.confirmPassword ? 'input-field-error' : ''}`}
            />
            {pwErrors.confirmPassword && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {pwErrors.confirmPassword}
              </p>
            )}
          </div>
          <button type="submit" disabled={savingPassword} className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-semibold">
            {savingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </div>

      {/* Voucher Section */}
      <div className="surface rounded-2xl p-5 sm:p-6">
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
