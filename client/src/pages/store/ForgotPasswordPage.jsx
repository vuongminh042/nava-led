import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { validateEmailStrict } from '../../lib/validation';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devResetLink, setDevResetLink] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateEmailStrict(email);
    setTouched(true);
    setEmailError(err);
    if (err) return;

    setLoading(true);
    setServerError('');
    setMessage('');
    try {
      const { data } = await api.post(
        '/auth/forgot-password',
        { email: email.trim() },
        { timeout: 25000 }
      );
      setMessage(data.message);
      if (data.devResetLink) setDevResetLink(data.devResetLink);
      toast.success('Đã gửi yêu cầu đặt lại mật khẩu');
    } catch (e2) {
      const msg =
        e2?.code === 'ECONNABORTED'
          ? 'Máy chủ phản hồi quá lâu. Vui lòng thử lại sau ít phút.'
          : getErrorMessage(e2);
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
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Quên mật khẩu</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Nhập email để nhận liên kết đặt lại mật khẩu</p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (touched) setEmailError(validateEmailStrict(e.target.value));
                if (serverError) setServerError('');
              }}
              onBlur={() => {
                setTouched(true);
                setEmailError(validateEmailStrict(email));
              }}
              placeholder="Email đã đăng ký"
              aria-invalid={Boolean(emailError)}
              className={`input-field ${emailError ? 'input-field-error' : ''}`}
            />
            {emailError && (
              <p className="field-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {emailError}
              </p>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold">
            {loading ? 'Đang gửi...' : 'Gửi liên kết đặt lại'}
          </button>
        </form>

        {message && (
          <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            <p>{message}</p>
            {devResetLink && (
              <p className="mt-2">
                <strong>Liên kết dev (chưa cấu hình SMTP):</strong>{' '}
                <a href={devResetLink} className="break-all underline font-semibold">
                  {devResetLink}
                </a>
              </p>
            )}
          </div>
        )}

        <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
          <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
            ← Quay lại đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
