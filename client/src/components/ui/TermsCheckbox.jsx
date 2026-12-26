import { Link } from 'react-router-dom';

export function TermsCheckbox({ checked, onChange, id = 'terms-agree' }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs leading-relaxed text-[var(--text-secondary)] transition hover:border-[var(--accent)]"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
      />
      <span>
        Tôi đã đọc và đồng ý với{' '}
        <Link
          to="/dieu-khoan-su-dung"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[var(--accent)] hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          Điều khoản sử dụng
        </Link>{' '}
        và{' '}
        <Link
          to="/chinh-sach-bao-mat"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[var(--accent)] hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          Chính sách bảo mật
        </Link>{' '}
        của NAVA LED.
      </span>
    </label>
  );
}
