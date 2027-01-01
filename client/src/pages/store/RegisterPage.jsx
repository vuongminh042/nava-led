import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/api';
import {
  normalizePhone,
  validateConfirmPassword,
  validateEmailStrict,
  validateNameStrict,
  validatePasswordStrict,
  validatePhoneVN,
} from '../../lib/validation';
import { PasswordChecklist } from '../../components/ui/PasswordChecklist';
import { TermsCheckbox } from '../../components/ui/TermsCheckbox';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useSettings } from '../../contexts/SettingsContext';

export function RegisterPage() {
  const { settings } = useSettings();
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);

  const validateField = (field, value, allValues = form) => {
    switch (field) {
      case 'name':
        return validateNameStrict(value);
      case 'email':
        return validateEmailStrict(value);
      case 'phone':
        return validatePhoneVN(value, { required: false });
      case 'password':
        return validatePasswordStrict(value);
      case 'confirmPassword':
        return validateConfirmPassword(allValues.password, value);
      default:
        return '';
    }
  };

  const validateAll = (values = form) => ({
    name: validateNameStrict(values.name),
    email: validateEmailStrict(values.email),
    phone: validatePhoneVN(values.phone, { required: false }),
    password: validatePasswordStrict(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  });

  const handleChange = (field, value) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (touched[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, value, updated) }));
    }
    if (field === 'password' && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateConfirmPassword(value, updated.confirmPassword),
      }));
    }
    if (serverError) setServerError('');
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, form[field], form) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fieldErrors = validateAll();
    setTouched({ name: true, email: true, phone: true, password: true, confirmPassword: true });
    setErrors(fieldErrors);
    if (!agreed) setAgreeError(true);
    if (Object.values(fieldErrors).some(Boolean) || !agreed) return;

    setLoading(true);
    setServerError('');
    try {
      const result = await register({
        name: form.name.trim().replace(/\s+/g, ' '),
        email: form.email.trim(),
        phone: normalizePhone(form.phone),
        password: form.password,
      });
      toast.success(result.message || 'Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.');
      // Chuyển sang trang đăng nhập, điền sẵn email vừa đăng ký
      navigate(`/login?email=${encodeURIComponent(result.email || form.email.trim())}`, {
        replace: true,
        state: { registered: true, from: location.state?.from },
      });
    } catch (err) {
      const details = err.response?.data?.details;
      if (Array.isArray(details) && details.length > 0) {
        const mapped = {};
        details.forEach((d) => {
          if (d.field) mapped[d.field] = d.message;
        });
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
      const msg = getErrorMessage(err);
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const renderError = (field) =>
    errors[field] ? (
      <p className="field-error">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        {errors[field]}
      </p>
    ) : null;

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-8 sm:py-12">
      <div className="surface rounded-3xl p-5 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto inline-flex">
            <BrandLogo linkTo={null} logoUrl={settings.logo?.url} markClassName="h-12 w-12" showText={false} />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Tạo tài khoản</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Xác nhận email để kích hoạt tài khoản và theo dõi đơn hàng</p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {serverError && (
            <div className="form-error-banner flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Họ và tên *</label>
            <input
              maxLength={80}
              autoComplete="name"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              aria-invalid={Boolean(errors.name)}
              className={`input-field ${errors.name ? 'input-field-error' : ''}`}
              placeholder="Nguyễn Văn A"
            />
            {renderError('name')}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email *</label>
            <input
              type="email"
              maxLength={120}
              autoComplete="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              aria-invalid={Boolean(errors.email)}
              className={`input-field ${errors.email ? 'input-field-error' : ''}`}
              placeholder="ban@example.com"
            />
            {renderError('email')}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số điện thoại (tùy chọn)</label>
            <input
              type="tel"
              maxLength={15}
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              onBlur={() => handleBlur('phone')}
              aria-invalid={Boolean(errors.phone)}
              className={`input-field ${errors.phone ? 'input-field-error' : ''}`}
              placeholder="0912345678"
            />
            {renderError('phone')}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu *</label>
            <input
              type="password"
              maxLength={64}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              onBlur={() => handleBlur('password')}
              aria-invalid={Boolean(errors.password)}
              className={`input-field ${errors.password ? 'input-field-error' : ''}`}
              placeholder="Tối thiểu 8 ký tự mạnh"
            />
            {renderError('password')}
            <PasswordChecklist password={form.password} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Xác nhận mật khẩu *</label>
            <input
              type="password"
              maxLength={64}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
              onBlur={() => handleBlur('confirmPassword')}
              aria-invalid={Boolean(errors.confirmPassword)}
              className={`input-field ${errors.confirmPassword ? 'input-field-error' : ''}`}
              placeholder="Nhập lại mật khẩu"
            />
            {renderError('confirmPassword')}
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
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
