import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { validateConfirmPassword, validatePasswordStrict } from '../../lib/validation';
import { PasswordChecklist } from '../../components/ui/PasswordChecklist';

export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {
      password: validatePasswordStrict(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };
    setTouched({ password: true, confirmPassword: true });
    setErrors(next);
    if (next.password || next.confirmPassword) return;

    setLoading(true);
    setServerError('');
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.');
      navigate('/login');
    } catch (err) {
      const msg = getErrorMessage(err);
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
      <div className="surface rounded-3xl p-5 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Đặt lại mật khẩu</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Thiết lập mật khẩu mới cho tài khoản của bạn</p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {serverError && (
            <div className="form-error-banner flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu mới *</label>
            <input
              type="password"
              maxLength={64}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                const v = e.target.value;
                setPassword(v);
                if (touched.password) setErrors((p) => ({ ...p, password: validatePasswordStrict(v) }));
                if (touched.confirmPassword) {
                  setErrors((p) => ({ ...p, confirmPassword: validateConfirmPassword(v, confirmPassword) }));
                }
                if (serverError) setServerError('');
              }}
              onBlur={() => {
                setTouched((p) => ({ ...p, password: true }));
                setErrors((p) => ({ ...p, password: validatePasswordStrict(password) }));
              }}
              placeholder="Tối thiểu 8 ký tự mạnh"
              aria-invalid={Boolean(errors.password)}
              className={`input-field ${errors.password ? 'input-field-error' : ''}`}
            />
            {errors.password && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.password}
              </p>
            )}
            <PasswordChecklist password={password} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Xác nhận mật khẩu *</label>
            <input
              type="password"
              maxLength={64}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                const v = e.target.value;
                setConfirmPassword(v);
                if (touched.confirmPassword) {
                  setErrors((p) => ({ ...p, confirmPassword: validateConfirmPassword(password, v) }));
                }
                if (serverError) setServerError('');
              }}
              onBlur={() => {
                setTouched((p) => ({ ...p, confirmPassword: true }));
                setErrors((p) => ({ ...p, confirmPassword: validateConfirmPassword(password, confirmPassword) }));
              }}
              placeholder="Xác nhận mật khẩu mới"
              aria-invalid={Boolean(errors.confirmPassword)}
              className={`input-field ${errors.confirmPassword ? 'input-field-error' : ''}`}
            />
            {errors.confirmPassword && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold">
            {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm">
          <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
            Về trang đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
