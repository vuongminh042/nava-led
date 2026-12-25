import { X, Loader2, ChevronLeft, ChevronRight, AlertTriangle, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Spinner({ label = 'Đang tải...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-[var(--text-muted)]">
      <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="surface flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-[var(--text-muted)]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, icon: Icon, children, footer, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-[fadeIn_0.15s_ease-out]" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl animate-[modalIn_0.18s_ease-out]`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Icon className="h-5 w-5" />
              </span>
            )}
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">{title}</h3>
              {subtitle && <p className="mt-0.5 text-sm text-[var(--text-muted)]">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Xác nhận',
  message,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  tone = 'danger', // 'danger' | 'primary'
  loading = false,
}) {
  if (!open) return null;
  const isDanger = tone === 'danger';
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-[fadeIn_0.15s_ease-out]" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl animate-[modalIn_0.18s_ease-out]"
        role="alertdialog"
        aria-modal="true"
      >
        <div className="p-6">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                isDanger
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                  : 'bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              {isDanger ? <AlertTriangle className="h-6 w-6" /> : <HelpCircle className="h-6 w-6" />}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
              {message && <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{message}</p>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="btn-secondary rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 dark:text-slate-950 ${
              isDanger ? 'bg-rose-600 hover:bg-rose-700 dark:text-white' : 'bg-[var(--accent)] hover:brightness-95'
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...');
    }
  }

  return (
    <div className="mt-8 flex items-center justify-center gap-1.5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, idx) =>
        p === '...' ? (
          <span key={`ellipsis-${idx}`} className="px-2 text-sm text-[var(--text-muted)]">
            ...
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`h-9 min-w-9 rounded-xl px-3 text-sm font-medium transition ${
              p === page
                ? 'bg-[var(--accent)] text-white dark:text-slate-950'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
            }`}
          >
            {p}
          </button>
        )
      )}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Breadcrumbs({ items = [] }) {
  return (
    <nav className="mb-3 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs text-[var(--text-muted)] no-scrollbar sm:mb-6 sm:flex-wrap sm:text-sm">
      <Link to="/" className="shrink-0 hover:text-[var(--accent)]">
        Trang chủ
      </Link>
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex shrink-0 items-center gap-1.5">
          <span>/</span>
          {item.to ? (
            <Link to={item.to} className="hover:text-[var(--accent)]">
              {item.label}
            </Link>
          ) : (
            <span className="max-w-[200px] truncate font-medium text-[var(--text-primary)] sm:max-w-none">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
