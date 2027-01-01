import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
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

type ObserverEntryCallback = (entry: IntersectionObserverEntry) => void;

interface SharedObserverBucket {
  observer: IntersectionObserver;
  listeners: Map<Element, ObserverEntryCallback>;
}

const observerBuckets = new WeakMap<Element, SharedObserverBucket>();
let viewportBucket: SharedObserverBucket | null = null;

function findScrollRoot(el: HTMLElement): Element | null {
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function getSharedBucket(root: Element | null): SharedObserverBucket {
  if (root) {
    const existing = observerBuckets.get(root);
    if (existing) return existing;
  } else if (viewportBucket) {
    return viewportBucket;
  }

  const listeners = new Map<Element, ObserverEntryCallback>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const cb = listeners.get(entry.target);
        if (cb) cb(entry);
      }
    },
    {
      root,
      threshold: [0, REVEAL_THRESHOLD],
      rootMargin: REVEAL_ROOT_MARGIN,
    }
  );

  const bucket: SharedObserverBucket = { observer, listeners };
  if (root) {
    observerBuckets.set(root, bucket);
  } else {
    viewportBucket = bucket;
  }
  return bucket;
}

function observeShared(el: Element, root: Element | null, cb: ObserverEntryCallback): () => void {
  const bucket = getSharedBucket(root);
  bucket.listeners.set(el, cb);
  bucket.observer.observe(el);

  return () => {
    bucket.listeners.delete(el);
    bucket.observer.unobserve(el);
    if (bucket.listeners.size === 0) {
      bucket.observer.disconnect();
      if (root) {
        observerBuckets.delete(root);
      } else if (viewportBucket === bucket) {
        viewportBucket = null;
      }
    }
  };
}

function getRootBounds(root: Element | null): { top: number; bottom: number } {
  if (root) {
    const r = root.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  }
  return { top: 0, bottom: window.innerHeight || 0 };
}

function isRectNearViewport(rect: DOMRect, bounds: { top: number; bottom: number }): boolean {
  const height = Math.max(0, bounds.bottom - bounds.top);
  const pad = height * 0.08;
  return rect.bottom >= bounds.top - pad && rect.top <= bounds.bottom + pad;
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
  const isReduced = usePrefersReducedMotion();
  const hasInteractedRef = useRef(false);
  const rootRef = useRef<Element | null>(null);

  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (!('IntersectionObserver' in window)) return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return true;
    return true;
  });

  const [exitOffsetPx, setExitOffsetPx] = useState<number>(REVEAL_OFFSET_PX);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [transitionDelayMs, setTransitionDelayMs] = useState<number>(0);

  const computedInitialDelay = isReduced
    ? 0
    : typeof delay === 'number'
    ? Math.min(Math.max(0, delay), REVEAL_MAX_DELAY_MS)
    : typeof index === 'number'
    ? index >= REVEAL_GROUP_CAP
      ? 0
      : Math.min(Math.max(0, index) * REVEAL_STAGGER_MS, REVEAL_MAX_DELAY_MS)
    : 0;

  useLayoutEffect(() => {
    if (isReduced) {
      setIsVisible(true);
      setIsAnimating(false);
      setTransitionDelayMs(0);
      return;
    }

    const el = localRef.current;
    if (!el || typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      setIsAnimating(false);
      return;
    }

    const root = findScrollRoot(el);
    rootRef.current = root;

    // Synchronous initial check: above-the-fold and restored-scroll elements stay immediately visible.
    const bounds = getRootBounds(root);
    const rect = el.getBoundingClientRect();
    const nearNow = isRectNearViewport(rect, bounds);

    if (nearNow) {
      setIsVisible(true);
      setIsAnimating(false);
      setTransitionDelayMs(0);
    } else {
      setIsVisible(false);
      setExitOffsetPx(rect.top < bounds.top ? -REVEAL_OFFSET_PX : REVEAL_OFFSET_PX);
      setIsAnimating(false);
      setTransitionDelayMs(0);
    }

    const unsubscribe = observeShared(el, root, (entry) => {
      const currentBounds = entry.rootBounds
        ? { top: entry.rootBounds.top, bottom: entry.rootBounds.bottom }
        : getRootBounds(rootRef.current);

      if (entry.isIntersecting || entry.intersectionRatio >= REVEAL_THRESHOLD) {
        const nextDelay = hasInteractedRef.current ? 0 : Math.min(computedInitialDelay, REVEAL_STAGGER_MS);
        hasInteractedRef.current = true;
        setTransitionDelayMs(nextDelay);
        setIsAnimating(true);
        setIsVisible(true);
      } else {
        hasInteractedRef.current = true;
        const offset = entry.boundingClientRect.top < currentBounds.top ? -REVEAL_OFFSET_PX : REVEAL_OFFSET_PX;
        setTransitionDelayMs(0);
        setExitOffsetPx(offset);
        setIsAnimating(true);
        setIsVisible(false);
      }
    });

    // Safety fallback: never leave an in-viewport element stuck hidden after rapid scroll/restore.
    const safetyTimer = window.setTimeout(() => {
      const node = localRef.current;
      if (!node) return;
      const b = getRootBounds(rootRef.current);
      const r = node.getBoundingClientRect();
      if (isRectNearViewport(r, b)) {
        setTransitionDelayMs(0);
        setIsVisible(true);
        setIsAnimating(false);
      }
    }, 900);

    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, [isReduced, computedInitialDelay]);

  useEffect(() => {
    if (!isAnimating || isReduced) return;
    const timer = window.setTimeout(() => {
      setIsAnimating(false);
    }, REVEAL_DURATION_MS + transitionDelayMs + 60);
    return () => window.clearTimeout(timer);
  }, [isAnimating, isReduced, transitionDelayMs, isVisible]);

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
      setIsAnimating(false);
    }
    onTransitionEnd?.(e);
  };

  const style: React.CSSProperties = {
    ...propStyle,
    opacity: isReduced || isVisible ? 1 : 0,
    transform: isReduced
      ? 'none'
      : isVisible
      ? 'translate3d(0, 0, 0)'
      : `translate3d(0, ${exitOffsetPx}px, 0)`,
    transitionProperty: isReduced ? 'none' : 'opacity, transform',
    transitionDuration: isReduced ? '0ms' : `${REVEAL_DURATION_MS}ms`,
    transitionTimingFunction: isReduced ? undefined : MOTION_EASE_CSS,
    transitionDelay: !isReduced && transitionDelayMs > 0 ? `${transitionDelayMs}ms` : '0ms',
    willChange: !isReduced && isAnimating ? 'transform, opacity' : undefined,
  };

  const Tag = Component as any;

  return (
    <Tag ref={setRefs} className={className} style={style} onTransitionEnd={handleTransitionEnd} {...rest}>
      {children}
    </Tag>
  );
});
