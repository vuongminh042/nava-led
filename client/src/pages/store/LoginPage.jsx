import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Lightbulb } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/api';
import { validateEmailStrict, validatePasswordLogin } from '../../lib/validation';
import { TermsCheckbox } from '../../components/ui/TermsCheckbox';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ email: searchParams.get('email') || '', password: '' });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white dark:text-slate-950">
            <Lightbulb className="h-6 w-6" />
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
      </div>
    </div>
  );
}
