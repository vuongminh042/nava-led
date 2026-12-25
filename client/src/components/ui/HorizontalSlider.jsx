import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function HorizontalSlider({
  children,
  title,
  subtitle,
  action,
  itemClassName = 'w-[calc((100%-0.75rem)/2)] sm:w-[46%] lg:w-[24%] shrink-0 snap-start',
  desktopGridClassName = '',
  gapClassName = 'gap-3 sm:gap-5',
  alwaysShowArrows = false,
  className = '',
}) {
  const scrollerRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollerRef.current;
    if (!el) return;
    const onResize = () => checkScroll();
    window.addEventListener('resize', onResize);
    el.addEventListener('scroll', checkScroll, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkScroll) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener('resize', onResize);
      el.removeEventListener('scroll', checkScroll);
      ro?.disconnect();
    };
  }, [checkScroll, children]);

  const scrollByDir = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Scroll cleanly by one full viewport width + flex gap so pairs of 2 cards page smoothly
    const styles = window.getComputedStyle(el);
    const gap = parseFloat(styles.columnGap || styles.gap || '12') || 12;
    const step = Math.max(200, el.clientWidth + gap);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const hasOverflow = canPrev || canNext;
  const showArrows = hasOverflow;

  const arrowButtons = showArrows && (
    <div className={`flex shrink-0 items-center gap-1.5 ${desktopGridClassName ? 'md:hidden' : ''}`}>
      <button
        type="button"
        onClick={() => scrollByDir(-1)}
        disabled={!canPrev}
        aria-label="Trượt sang trái"
        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => scrollByDir(1)}
        disabled={!canNext}
        aria-label="Trượt sang phải"
        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className={`min-w-0 w-full ${className}`}>
      {(title || subtitle || action || showArrows) && (
        <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
          <div className="min-w-0">
            {title && (
              <h2 className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)] sm:mt-1 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {action}
            {arrowButtons}
          </div>
        </div>
      )}

      <div className="relative">
        <div
          ref={scrollerRef}
          className={`flex snap-x snap-mandatory overflow-x-auto pb-2 no-scrollbar ${gapClassName} ${
            desktopGridClassName ? `md:grid md:overflow-visible md:pb-0 ${desktopGridClassName}` : ''
          }`}
        >
          {Array.isArray(children)
            ? children.map((child, idx) => (
                <div
                  key={child?.key ?? idx}
                  className={`${itemClassName} ${desktopGridClassName ? 'md:w-auto md:shrink' : ''}`}
                >
                  {child}
                </div>
              ))
            : children}
        </div>
      </div>
    </div>
  );
}
