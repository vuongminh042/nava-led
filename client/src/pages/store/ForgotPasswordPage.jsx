import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devResetLink, setDevResetLink] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.devResetLink) setDevResetLink(data.devResetLink);
      toast.success('Đã gửi yêu cầu đặt lại mật khẩu');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="surface rounded-3xl p-7 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Quên mật khẩu</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Nhập email để nhận liên kết đặt lại mật khẩu</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email đã đăng ký"
            className="input-field"
          />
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
