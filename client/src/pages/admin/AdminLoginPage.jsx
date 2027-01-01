import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lightbulb } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/api';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useSettings } from '../../contexts/SettingsContext';

export function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await adminLogin(form.email, form.password);
      toast.success('Đăng nhập trang quản trị thành công!');
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>
      <div className="surface w-full max-w-md rounded-3xl p-8 shadow-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto inline-flex">
            <BrandLogo linkTo={null} logoUrl={settings.logo?.url} markClassName="h-12 w-12" showText={false} />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Quản trị NAVA LED</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Đăng nhập bằng tài khoản quản trị viên</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email quản trị</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@navaled.vn"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold">
            {loading ? 'Đang xác thực...' : 'Đăng nhập Admin'}
          </button>
        </form>

        <Link to="/" className="mt-5 flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]">
          <Lightbulb className="h-3.5 w-3.5" /> Quay về cửa hàng
        </Link>
      </div>
    </div>
  );
}
