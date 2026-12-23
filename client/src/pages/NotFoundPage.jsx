import { Link } from 'react-router-dom';
import { LightbulbOff } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
        <LightbulbOff className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-5xl font-extrabold text-[var(--text-primary)]">404</h1>
      <p className="mt-2 text-base font-medium text-[var(--text-secondary)]">Trang bạn tìm kiếm không tồn tại.</p>
      <Link to="/" className="btn-primary mt-6 rounded-xl px-6 py-2.5 text-sm font-semibold">
        Quay về trang chủ
      </Link>
    </div>
  );
}
