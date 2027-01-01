import React, { useState, useEffect, useRef } from 'react';
import {
  MOTION_EASE_CSS,
  REVEAL_DURATION_MS,
  REVEAL_GROUP_CAP,
  REVEAL_MAX_DELAY_MS,
  REVEAL_OFFSET_PX,
  REVEAL_ROOT_MARGIN,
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
  { children, className, index, delay, as: Component = 'div', style: propStyle, onTransitionEnd, ...rest },
  forwardedRef
) {
  const localRef = useRef<HTMLElement | null>(null);
  const mountedAtRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : Date.now());
  const isReduced = usePrefersReducedMotion();

  const [isRevealed, setIsRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (!('IntersectionObserver' in window)) return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return true;
    return false;
  });

  const [isSettled, setIsSettled] = useState<boolean>(() => isRevealed || isReduced);
  const [scrolledIn, setScrolledIn] = useState<boolean>(false);

  const rawDelayMs = isReduced
    ? 0
    : scrolledIn
    ? 0
    : typeof delay === 'number'
    ? Math.min(delay, REVEAL_MAX_DELAY_MS)
    : typeof index === 'number'
    ? index >= REVEAL_GROUP_CAP
      ? REVEAL_MAX_DELAY_MS
      : Math.min(index * REVEAL_STAGGER_MS, REVEAL_MAX_DELAY_MS)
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
            const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
            if (now - mountedAtRef.current > 180) {
              setScrolledIn(true);
            }
            setIsRevealed(true);
            observer.unobserve(entry.target);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: REVEAL_THRESHOLD,
        rootMargin: REVEAL_ROOT_MARGIN,
      }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [isRevealed, isReduced]);

  useEffect(() => {
    if (!isRevealed || isSettled || isReduced) return;
    const timer = window.setTimeout(() => {
      setIsSettled(true);
    }, REVEAL_DURATION_MS + rawDelayMs + 60);
    return () => window.clearTimeout(timer);
  }, [isRevealed, isSettled, isReduced, rawDelayMs]);

  const setRefs = (node: HTMLElement | null) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      (forwardedRef as React.MutableRefObject<HTMLElement | null>).current = node;
    }
  };

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLElement>) => {
    if (e.target === e.currentTarget && (e.propertyName === 'opacity' || e.propertyName === 'transform')) {
      setIsSettled(true);
    }
    onTransitionEnd?.(e);
  };

  const style: React.CSSProperties = {
    ...propStyle,
    opacity: isRevealed || isReduced ? 1 : 0,
    transform: isReduced
      ? 'none'
      : isRevealed
      ? 'translate3d(0, 0, 0)'
      : `translate3d(0, ${REVEAL_OFFSET_PX}px, 0)`,
    transition: isReduced
      ? 'none'
      : `opacity ${REVEAL_DURATION_MS}ms ${MOTION_EASE_CSS}, transform ${REVEAL_DURATION_MS}ms ${MOTION_EASE_CSS}`,
    transitionDelay: !isReduced && rawDelayMs > 0 ? `${rawDelayMs}ms` : '0ms',
    willChange: !isReduced && !isSettled ? 'transform, opacity' : undefined,
  };

  const Tag = Component as any;

  return (
    <Tag ref={setRefs} className={className} style={style} onTransitionEnd={handleTransitionEnd} {...rest}>
      {children}
    </Tag>
  );
});
