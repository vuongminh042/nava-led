import { Star } from 'lucide-react';

export function StarRating({ value = 0, size = 14, interactive = false, onChange }) {
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Math.round(value);
        if (interactive) {
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange?.(n)}
              className="p-0.5 transition hover:scale-110"
              aria-label={`${n} sao`}
            >
              <Star
                style={{ width: size, height: size }}
                className={filled ? 'fill-amber-400 text-amber-400' : 'text-[var(--border-strong)]'}
              />
            </button>
          );
        }
        return (
          <Star
            key={n}
            style={{ width: size, height: size }}
            className={filled ? 'fill-amber-400 text-amber-400' : 'text-[var(--border-strong)]'}
          />
        );
      })}
    </div>
  );
}
