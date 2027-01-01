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
  role,
  ariaLabel,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateFades = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const nextLeft = el.scrollLeft > 2;
    const nextRight = maxScroll > 2 && el.scrollLeft < maxScroll - 2;
    setCanScrollLeft((prev) => (prev === nextLeft ? prev : nextLeft));
    setCanScrollRight((prev) => (prev === nextRight ? prev : nextRight));
  }, []);

  const scheduleUpdateFades = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      updateFades();
    });
  }, [updateFades]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateFades();

    const initRaf = window.requestAnimationFrame(updateFades);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleUpdateFades);
      ro.observe(el);
      if (el.firstElementChild) {
        ro.observe(el.firstElementChild);
      }
    }

    return () => {
      window.cancelAnimationFrame(initRaf);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      ro?.disconnect();
    };
  }, [children, updateFades, scheduleUpdateFades]);

  const maskGradient =
    canScrollLeft && canScrollRight
      ? 'linear-gradient(to right, transparent 0px, black 22px, black calc(100% - 22px), transparent 100%)'
      : canScrollLeft
      ? 'linear-gradient(to right, transparent 0px, black 22px, black 100%)'
      : canScrollRight
      ? 'linear-gradient(to right, black 0px, black calc(100% - 22px), transparent 100%)'
      : undefined;

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        ref={scrollerRef}
        role={role}
        aria-label={ariaLabel}
        onScroll={scheduleUpdateFades}
        style={
          maskGradient
            ? {
                WebkitMaskImage: maskGradient,
                maskImage: maskGradient,
              }
            : undefined
        }
        className={cn('overflow-x-auto no-scrollbar', scrollerClassName)}
      >
        {children}
      </div>
    </div>
  );
};
