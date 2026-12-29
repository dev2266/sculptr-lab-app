import React, { useState, useEffect, useRef } from 'react';
import {
  MOTION_EASE_CSS,
  REVEAL_DURATION_MS,
  REVEAL_MAX_DELAY_MS,
  REVEAL_OFFSET_PX,
  REVEAL_STAGGER_MS,
  REVEAL_THRESHOLD,
} from '../lib/motion';

export function usePrefersReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  return reducedMotion;
}

export interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  className?: string;
  index?: number;
  delay?: number;
  as?: React.ElementType;
}

export const Reveal = React.forwardRef<HTMLElement, RevealProps>(function Reveal(
  { children, className, index, delay, as: Component = 'div', style: propStyle, ...rest },
  forwardedRef
) {
  const localRef = useRef<HTMLElement | null>(null);
  const isReduced = usePrefersReducedMotion();

  const [isRevealed, setIsRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (!('IntersectionObserver' in window)) return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return true;
    return false;
  });

  const delayMs = isReduced
    ? 0
    : typeof delay === 'number'
    ? Math.min(delay, REVEAL_MAX_DELAY_MS)
    : typeof index === 'number'
    ? Math.min(index * REVEAL_STAGGER_MS, REVEAL_MAX_DELAY_MS)
    : 0;

  useEffect(() => {
    if (isRevealed || isReduced) return;
    const el = localRef.current;
    if (!el) return;

    if (!('IntersectionObserver' in window)) {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio >= REVEAL_THRESHOLD) {
            setIsRevealed(true);
            observer.unobserve(entry.target);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: REVEAL_THRESHOLD,
      }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [isRevealed, isReduced]);

  const setRefs = (node: HTMLElement | null) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      (forwardedRef as React.MutableRefObject<HTMLElement | null>).current = node;
    }
  };

  const style: React.CSSProperties = {
    ...propStyle,
    opacity: isRevealed || isReduced ? 1 : 0,
    transform: isReduced
      ? 'none'
      : isRevealed
      ? 'translateY(0)'
      : `translateY(${REVEAL_OFFSET_PX}px)`,
    transition: isReduced
      ? 'none'
      : `opacity ${REVEAL_DURATION_MS}ms ${MOTION_EASE_CSS}, transform ${REVEAL_DURATION_MS}ms ${MOTION_EASE_CSS}`,
    transitionDelay: !isReduced && delayMs > 0 ? `${delayMs}ms` : '0ms',
  };

  const Tag = Component as any;

  return (
    <Tag ref={setRefs} className={className} style={style} {...rest}>
      {children}
    </Tag>
  );
});
