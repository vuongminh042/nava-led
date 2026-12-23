import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lightbulb } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }
    setLoading(true);
    try {
      const result = await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      toast.success(result.message || 'Mã xác nhận đã được gửi đến email của bạn.');
      navigate(`/verify-email?email=${encodeURIComponent(result.email || form.email)}`, {
        state: { devVerificationCode: result.devVerificationCode },
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <div className="surface rounded-3xl p-7 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white dark:text-slate-950">
            <Lightbulb className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--text-primary)]">Tạo tài khoản</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Xác nhận email để kích hoạt tài khoản và theo dõi đơn hàng</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Họ và tên *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Nguyễn Văn A" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="ban@example.com" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số điện thoại</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="09xx xxx xxx" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mật khẩu *</label>
            <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" placeholder="Tối thiểu 6 ký tự" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Xác nhận mật khẩu *</label>
            <input type="password" required minLength={6} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="input-field" placeholder="Nhập lại mật khẩu" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold">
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
