import { Check, X } from 'lucide-react';
import { getPasswordRules } from '../../lib/validation';

export function PasswordChecklist({ password = '' }) {
  const rules = getPasswordRules(password);
  return (
    <ul className="mt-2 grid gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-2.5 text-[11px]">
      {rules.map((r) => (
        <li
          key={r.key}
          className={`flex items-center gap-1.5 ${
            r.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-muted)]'
          }`}
        >
          {r.ok ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          ) : (
            <X className="h-3.5 w-3.5 shrink-0 text-rose-500/70" />
          )}
          <span>{r.label}</span>
        </li>
      ))}
    </ul>
  );
}
