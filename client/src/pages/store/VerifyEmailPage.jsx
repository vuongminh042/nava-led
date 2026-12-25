import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState(location.state?.devVerificationCode || '');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-email', { email, code });
      toast.success(data.message);
      navigate(`/login?email=${encodeURIComponent(email)}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const { data } = await api.post('/auth/resend-verification', { email });
      setDevCode(data.devVerificationCode || '');
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
      <div className="surface rounded-3xl p-5 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Xác nhận email</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Nhập mã 6 chữ số đã gửi đến email của bạn. Mã có hiệu lực trong 10 phút.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="Email đăng ký"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mã xác nhận</label>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="input-field text-center text-lg tracking-[0.5em]"
              placeholder="••••••"
            />
          </div>
          {devCode && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              Mã xác nhận phát triển: <strong className="font-mono">{devCode}</strong>
            </p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold">
            {loading ? 'Đang xác nhận...' : 'Xác nhận email'}
          </button>
        </form>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || !email}
          className="mt-4 w-full text-sm font-semibold text-[var(--accent)] hover:underline disabled:opacity-50"
        >
          {resending ? 'Đang gửi lại...' : 'Gửi lại mã xác nhận'}
        </button>

        <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
          <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
            ← Quay lại đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
