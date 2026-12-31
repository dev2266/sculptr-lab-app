import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/utils';

interface ScrollFadeStripProps {
  children: React.ReactNode;
  className?: string;
  scrollerClassName?: string;
  fadeColor?: string;
  fadeWidthClassName?: string;
  role?: React.AriaRole;
  ariaLabel?: string;
}

export const ScrollFadeStrip: React.FC<ScrollFadeStripProps> = ({
  children,
  className,
  scrollerClassName,
  fadeColor = '#0E0F10',
  fadeWidthClassName = 'w-6',
  role,
  ariaLabel,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateFades = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll > 2 && el.scrollLeft < maxScroll - 2);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateFades();

    const rafId = window.requestAnimationFrame(updateFades);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateFades);
      ro.observe(el);
      if (el.firstElementChild) {
        ro.observe(el.firstElementChild);
      }
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [children, updateFades]);

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        ref={scrollerRef}
        role={role}
        aria-label={ariaLabel}
        onScroll={updateFades}
        className={cn('overflow-x-auto no-scrollbar', scrollerClassName)}
      >
        {children}
      </div>

      <div
        aria-hidden="true"
        style={{ backgroundImage: `linear-gradient(to right, ${fadeColor}, transparent)` }}
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 z-10 transition-opacity duration-150',
          fadeWidthClassName,
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        )}
      />

      <div
        aria-hidden="true"
        style={{ backgroundImage: `linear-gradient(to left, ${fadeColor}, transparent)` }}
        className={cn(
          'pointer-events-none absolute inset-y-0 right-0 z-10 transition-opacity duration-150',
          fadeWidthClassName,
          canScrollRight ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
};
