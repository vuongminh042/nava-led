import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/api';
import { validateEmailStrict, validatePasswordLogin } from '../../lib/validation';
import { TermsCheckbox } from '../../components/ui/TermsCheckbox';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useSettings } from '../../contexts/SettingsContext';

export function LoginPage() {
  const { login } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ email: searchParams.get('email') || '', password: '' });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(searchParams.get('googleError') || '');
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);

  const validateField = (field, value) => {
    if (field === 'email') return validateEmailStrict(value);
    if (field === 'password') return validatePasswordLogin(value);
    return '';
  };

  const validateAll = (values = form) => ({
    email: validateEmailStrict(values.email),
    password: validatePasswordLogin(values.password),
  });

  const handleChange = (field, value) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (touched[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
    if (serverError) setServerError('');
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, form[field]) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fieldErrors = validateAll();
    setTouched({ email: true, password: true });
    setErrors(fieldErrors);
    if (!agreed) setAgreeError(true);
    if (fieldErrors.email || fieldErrors.password || !agreed) return;

    setLoading(true);
    setServerError('');
    try {
      await login(form.email.trim(), form.password);
      toast.success('Đăng nhập thành công!');
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err);
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-8 sm:py-14">
      <div className="surface rounded-3xl p-5 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto inline-flex">
            <BrandLogo linkTo={null} logoUrl={settings.logo?.url} markClassName="h-12 w-12" showText={false} />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Đăng nhập</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Chào mừng bạn quay lại NAVA LED</p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {location.state?.registered && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
              Đăng ký tài khoản thành công! Vui lòng đăng nhập bằng email và mật khẩu vừa tạo.
            </div>
          )}

          {serverError && (
            <div className="form-error-banner flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email *</label>
            <input
              type="email"
              maxLength={120}
              autoComplete="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              placeholder="ban@example.com"
              aria-invalid={Boolean(errors.email)}
              className={`input-field ${errors.email ? 'input-field-error' : ''}`}
            />
            {errors.email && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Mật khẩu *</label>
              <Link to="/forgot-password" className="text-xs font-medium text-[var(--accent)] hover:underline">
                Quên mật khẩu?
              </Link>
            </div>
            <input
              type="password"
              maxLength={100}
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              onBlur={() => handleBlur('password')}
              placeholder="••••••••"
              aria-invalid={Boolean(errors.password)}
              className={`input-field ${errors.password ? 'input-field-error' : ''}`}
            />
            {errors.password && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors.password}
              </p>
            )}
          </div>

          <div>
            <TermsCheckbox
              checked={agreed}
              onChange={(value) => {
                setAgreed(value);
                if (value) setAgreeError(false);
              }}
            />
            {agreeError && !agreed && (
              <p className="field-error mt-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật để tiếp tục
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !agreed}
            className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold text-[var(--accent)] hover:underline">
            Đăng ký ngay
          </Link>
        </p>

        {/* Google OAuth Login */}
        <div className="mt-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-xs text-[var(--text-muted)]">hoặc</span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>
          <button
            type="button"
            onClick={() => {
              window.location.href = '/api/auth/google/login';
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-soft)]"
            aria-label="Đăng nhập với Google"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.82 6.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Đăng nhập với Google
          </button>
        </div>
      </div>
    </div>
  );
}
