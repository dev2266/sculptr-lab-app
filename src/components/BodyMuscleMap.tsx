import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SubMuscleId, SubMuscleStatus } from '../lib/subMuscles';
import { SUB_MUSCLE_DIVIDERS, SUB_MUSCLE_FACES, SubMuscleFaceSpec } from '../lib/subMuscleGeometry';
import { cn } from '../lib/utils';
import { Settings, Play } from 'lucide-react';
import { useScrollContainerRef } from './Layout';

type MapView = 'front' | 'back';

interface BodyMuscleMapProps {
  statuses: Record<SubMuscleId, SubMuscleStatus>;
  selectedSubMuscleId: SubMuscleId | null;
  onSelectSubMuscle: (subId: SubMuscleId) => void;
  onOpenSettings?: () => void;
  todayWorkoutName?: string;
  isRestDay?: boolean;
  weekCountText?: string;
  startLabel?: string;
  startAriaLabel?: string;
  onStartToday?: () => void;
}

const VIEWBOX_HALF_WIDTH = 600;
const VIEWBOX_HEIGHT = 1352;
const FRONT_CONTOUR_PATH =
  'M313,112 L330,112 L347,117 L359,126 L371,142 L373,142 L377,161 L376,190 L384,190 L386,202 L378,229 L369,235 L364,264 L364,282 L367,287 L389,302 L403,307 L431,322 L441,322 L450,329 L464,334 L478,346 L488,366 L497,402 L494,439 L503,462 L505,463 L510,508 L515,525 L530,558 L538,599 L547,693 L552,710 L552,732 L560,775 L560,783 L554,797 L549,819 L532,835 L518,844 L512,841 L510,832 L513,825 L517,822 L515,817 L521,809 L526,808 L532,796 L530,778 L520,771 L517,790 L513,800 L504,802 L500,798 L501,784 L504,775 L505,746 L517,724 L515,710 L512,702 L510,703 L511,699 L503,679 L483,641 L473,617 L461,568 L461,546 L453,529 L439,488 L437,488 L433,506 L423,532 L420,567 L427,607 L424,629 L428,637 L430,653 L436,673 L439,704 L447,750 L450,802 L448,805 L449,833 L445,886 L440,917 L430,952 L429,962 L430,984 L428,1011 L438,1065 L439,1103 L419,1218 L417,1251 L420,1262 L418,1280 L432,1307 L449,1324 L455,1335 L454,1343 L447,1349 L441,1351 L394,1351 L384,1340 L384,1323 L375,1319 L370,1311 L370,1299 L373,1291 L373,1273 L370,1260 L376,1237 L376,1218 L368,1169 L367,1150 L358,1121 L356,1103 L363,1033 L353,1005 L350,990 L345,952 L343,910 L329,842 L330,820 L336,800 L335,786 L322,782 L308,786 L308,800 L314,820 L312,856 L300,913 L299,943 L293,992 L281,1030 L281,1045 L287,1090 L287,1109 L283,1130 L277,1147 L268,1218 L268,1237 L273,1256 L273,1268 L270,1274 L270,1288 L274,1301 L273,1314 L266,1321 L260,1323 L259,1341 L250,1351 L202,1351 L190,1345 L189,1342 L190,1331 L198,1319 L213,1305 L225,1281 L223,1264 L226,1255 L224,1214 L215,1170 L204,1097 L206,1063 L215,1014 L214,955 L205,925 L199,891 L195,848 L195,804 L193,802 L196,750 L205,697 L208,666 L213,652 L215,635 L218,633 L219,627 L217,597 L224,565 L221,533 L213,513 L207,488 L204,488 L192,526 L183,546 L183,565 L169,624 L145,670 L128,713 L127,725 L136,739 L139,750 L139,773 L142,780 L144,797 L140,802 L134,802 L130,798 L123,772 L114,778 L111,791 L113,801 L118,808 L126,811 L128,814 L129,820 L127,822 L134,830 L132,841 L129,844 L125,843 L112,835 L95,819 L89,794 L84,785 L84,774 L92,727 L91,713 L96,695 L104,607 L113,559 L130,521 L136,493 L137,472 L150,437 L147,422 L147,399 L152,375 L159,358 L172,339 L185,331 L195,328 L199,324 L216,321 L220,317 L263,298 L279,284 L279,252 L275,244 L274,233 L267,230 L262,220 L257,197 L261,189 L268,191 L266,176 L267,158 L274,138 L291,121 Z';
const BACK_CONTOUR_PATH =
  'M870,112 L886,112 L897,115 L914,124 L925,138 L931,150 L933,164 L932,190 L936,188 L942,190 L942,203 L933,230 L925,234 L925,242 L920,262 L921,280 L935,291 L983,314 L985,317 L1002,321 L1011,328 L1025,334 L1038,349 L1049,374 L1054,396 L1054,419 L1051,435 L1063,468 L1065,496 L1070,520 L1081,543 L1089,575 L1097,636 L1100,690 L1105,712 L1104,728 L1112,774 L1112,781 L1106,794 L1101,815 L1084,833 L1070,842 L1066,840 L1065,827 L1070,823 L1070,815 L1076,811 L1082,801 L1083,790 L1081,775 L1073,771 L1066,795 L1062,798 L1056,798 L1053,795 L1059,742 L1069,726 L1067,708 L1058,683 L1028,617 L1018,570 L1018,551 L1004,513 L997,480 L994,481 L992,494 L982,522 L977,553 L977,572 L983,607 L980,633 L983,636 L992,677 L995,711 L1003,759 L1005,802 L1003,804 L1004,832 L1000,886 L994,922 L985,958 L986,1027 L995,1067 L997,1113 L988,1174 L978,1224 L974,1270 L978,1295 L990,1304 L995,1304 L998,1308 L1003,1309 L1006,1316 L1000,1329 L982,1336 L967,1347 L959,1349 L939,1349 L933,1347 L927,1338 L929,1294 L926,1283 L926,1273 L932,1253 L932,1221 L925,1187 L922,1154 L913,1122 L913,1092 L919,1039 L906,993 L901,956 L899,911 L889,867 L889,835 L892,816 L900,796 L898,786 L884,783 L868,786 L866,796 L870,816 L870,835 L866,865 L856,908 L854,951 L849,991 L843,1017 L836,1036 L836,1050 L842,1093 L842,1120 L832,1159 L822,1230 L823,1258 L828,1273 L828,1284 L825,1294 L827,1339 L825,1344 L818,1348 L791,1348 L785,1346 L776,1338 L755,1329 L749,1317 L750,1310 L753,1307 L757,1308 L760,1303 L765,1304 L768,1300 L775,1297 L778,1292 L777,1285 L780,1275 L778,1232 L770,1193 L758,1113 L758,1080 L769,1025 L769,954 L756,895 L752,856 L752,804 L750,802 L753,746 L761,699 L762,680 L765,664 L769,655 L771,638 L775,633 L772,602 L778,573 L778,556 L774,526 L761,487 L761,481 L759,481 L749,520 L738,547 L737,570 L729,609 L719,637 L695,688 L687,714 L686,724 L697,742 L699,751 L699,770 L703,782 L703,796 L701,798 L694,798 L690,794 L683,771 L675,775 L673,791 L674,801 L679,811 L686,817 L686,823 L691,830 L690,840 L684,841 L679,836 L671,833 L656,817 L644,779 L651,732 L651,710 L656,687 L659,622 L665,589 L665,578 L668,561 L684,521 L688,505 L693,459 L695,458 L704,434 L701,417 L701,398 L709,367 L716,350 L731,333 L746,327 L754,321 L770,317 L785,307 L820,291 L834,280 L835,261 L830,243 L830,234 L821,229 L817,220 L812,199 L813,190 L819,187 L823,190 L822,164 L824,151 L830,137 L848,120 Z';
const DIVIDER_STROKE = 'rgba(0,0,0,0.55)';
const HORIZONTAL_LOCK_PX = 10;
const VERTICAL_LOCK_PX = 12;
const COLLAPSED_VH_RATIO = 0.62;
const EXPANDED_VH_RATIO = 0.82;
const VERTICAL_SNAP_DISTANCE_PX = 40;
const VERTICAL_VELOCITY_PX_PER_MS = 0.3;
const VELOCITY_WINDOW_MS = 100;
const VELOCITY_STALE_MS = 80;
const SNAP_TRANSITION_MS = 280;
const SNAP_TRANSITION_EASING = 'cubic-bezier(0.22,1,0.36,1)';
const DIRECTION_DOMINANCE_RATIO = 1.2;
const MOBILE_BREAKPOINT_PX = 640;
const EXCLUDED_DRAG_SELECTOR =
  'button, input, textarea, select, a, [role="button"], nav, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-hero-control="true"]';

function isExcludedDragTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  // Interactive SVG muscle paths carry role="button" for tap/keyboard access,
  // but dragging vertically on the figure must still resize the hero while taps select the muscle.
  if (target.closest('[data-muscle-face="true"]')) {
    return false;
  }
  return Boolean(target.closest(EXCLUDED_DRAG_SELECTOR));
}

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX;
}

function getHeroBoundsPx(): { minPx: number; maxPx: number } {
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  return {
    minPx: vh * COLLAPSED_VH_RATIO,
    maxPx: vh * EXPANDED_VH_RATIO,
  };
}

function clampHeroHeightPx(value: number, minPx: number, maxPx: number): number {
  return Math.max(minPx, Math.min(maxPx, value));
}

interface FacePaint {
  fill: string;
  fillOpacity: number;
  outline: string | null;
  outlineWidth: number;
  outlineOpacity: number;
}

function getFacePaint(status: SubMuscleStatus | undefined): FacePaint {
  const state = status?.status ?? 'no-data';
  if (state === 'trained') {
    return {
      fill: '#B91C1C',
      fillOpacity: 0.55,
      outline: '#F87171',
      outlineWidth: 1.5,
      outlineOpacity: 0.95,
    };
  }
  if (state === 'recovering') {
    return {
      fill: '#7C3AED',
      fillOpacity: 0.50,
      outline: '#A78BFA',
      outlineWidth: 1.5,
      outlineOpacity: 0.95,
    };
  }
  // Secondary contribution only lights up when this sub-muscle is NOT already primary trained/recovering.
  if (status?.isSecondaryActive) {
    return {
      fill: '#7C3AED',
      fillOpacity: 0.28,
      outline: null,
      outlineWidth: 0,
      outlineOpacity: 0,
    };
  }
  return {
    fill: 'transparent',
    fillOpacity: 0,
    outline: null,
    outlineWidth: 0,
    outlineOpacity: 0,
  };
}

function getEdgeMidX(d: string): number {
  const match = d.match(/^M\s+([\d.]+)/);
  return match ? Number(match[1]) : 0;
}

export const BodyMuscleMap: React.FC<BodyMuscleMapProps> = ({
  statuses,
  selectedSubMuscleId,
  onSelectSubMuscle,
  onOpenSettings,
  todayWorkoutName,
  weekCountText,
  startLabel,
  startAriaLabel,
  onStartToday,
}) => {
  const [view, setView] = useState<MapView>('front');
  const [expanded, setExpanded] = useState(false);
  const [hoveredSubId, setHoveredSubId] = useState<SubMuscleId | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const scrollContainerRef = useScrollContainerRef();
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const frontTabRef = useRef<HTMLButtonElement>(null);
  const backTabRef = useRef<HTMLButtonElement>(null);
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;

  const rafIdRef = useRef<number | null>(null);
  const pendingHeightPxRef = useRef<number | null>(null);
  const snapCleanupTimerRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);

  // Horizontal Front/Back swipe gesture (hero viewport only)
  const horizontalGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lockedAxis: 'x' | null;
    aborted: boolean;
    didDrag: boolean;
    captured: boolean;
  } | null>(null);

  // Vertical expand/collapse hero drag gesture (whole mobile Home page when scrollTop <= 0)
  const verticalGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    startHeight: number;
    startExpanded: boolean;
    locked: boolean;
    aborted: boolean;
    samples: Array<{ y: number; t: number }>;
  } | null>(null);

  const touchStateRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startExpanded: boolean;
    aborted: boolean;
  } | null>(null);

  const { frontFaces, backFaces, frontDividers, backDividers } = useMemo(() => {
    const fFaces: SubMuscleFaceSpec[] = [];
    const bFaces: SubMuscleFaceSpec[] = [];
    for (const face of SUB_MUSCLE_FACES) {
      if (face.view === 'front') fFaces.push(face);
      else bFaces.push(face);
    }
    const fDivs: string[] = [];
    const bDivs: string[] = [];
    for (const d of SUB_MUSCLE_DIVIDERS) {
      if (getEdgeMidX(d) < VIEWBOX_HALF_WIDTH) fDivs.push(d);
      else bDivs.push(d);
    }
    return {
      frontFaces: fFaces,
      backFaces: bFaces,
      frontDividers: fDivs,
      backDividers: bDivs,
    };
  }, []);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const handleViewChange = (next: MapView) => {
    setView(next);
    setDragOffsetPx(0);
    setIsDragging(false);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: MapView = view === 'front' ? 'back' : 'front';
      handleViewChange(next);
      (next === 'front' ? frontTabRef.current : backTabRef.current)?.focus();
    }
  };

  const cancelPendingRaf = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pendingHeightPxRef.current = null;
  };

  const clearSnapCleanup = () => {
    if (snapCleanupTimerRef.current !== null) {
      window.clearTimeout(snapCleanupTimerRef.current);
      snapCleanupTimerRef.current = null;
    }
  };

  const clearHeroInlineStyles = () => {
    const section = sectionRef.current;
    if (!section) return;
    section.style.height = '';
    section.style.maxHeight = '';
    section.style.transition = '';
    delete section.dataset.dragging;
  };

  const applyDraggedHeight = (heightPx: number) => {
    const section = sectionRef.current;
    if (!section) return;
    section.style.transition = 'none';
    section.style.maxHeight = 'none';
    section.style.height = `${heightPx}px`;
    section.dataset.dragging = 'true';
  };

  const scheduleDraggedHeight = (heightPx: number) => {
    pendingHeightPxRef.current = heightPx;
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const next = pendingHeightPxRef.current;
      pendingHeightPxRef.current = null;
      if (next !== null) {
        applyDraggedHeight(next);
      }
    });
  };

  const releaseCaptureSafely = (pointerId: number) => {
    const el = viewportRef.current;
    if (!el) return;
    try {
      if (el.hasPointerCapture?.(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore synthetic or already-released pointer capture errors
    }
  };

  const capturePointerSafely = (pointerId: number): boolean => {
    const el = viewportRef.current;
    if (!el || !el.setPointerCapture) return false;
    try {
      el.setPointerCapture(pointerId);
      return true;
    } catch {
      return false;
    }
  };

  const snapHeroTo = (nextExpanded: boolean) => {
    const section = sectionRef.current;
    clearSnapCleanup();

    // Flush any queued rAF height before snapping so we animate from the exact live finger position.
    if (pendingHeightPxRef.current !== null) {
      const latestPx = pendingHeightPxRef.current;
      cancelPendingRaf();
      applyDraggedHeight(latestPx);
    } else {
      cancelPendingRaf();
    }

    setExpanded(nextExpanded);

    if (!section) {
      clearHeroInlineStyles();
      return;
    }

    if (prefersReducedMotion) {
      clearHeroInlineStyles();
      return;
    }

    const { minPx, maxPx } = getHeroBoundsPx();
    const targetPx = nextExpanded ? maxPx : minPx;

    // Ensure the starting pixel height is committed before re-enabling the snap transition.
    section.style.transition = 'none';
    section.style.maxHeight = 'none';
    delete section.dataset.dragging;
    void section.offsetHeight;

    section.style.transition = `height ${SNAP_TRANSITION_MS}ms ${SNAP_TRANSITION_EASING}`;
    section.style.height = `${targetPx}px`;

    const finish = () => {
      section.removeEventListener('transitionend', onTransitionEnd);
      clearSnapCleanup();
      clearHeroInlineStyles();
    };

    const onTransitionEnd = (ev: TransitionEvent) => {
      if (ev.target === section && ev.propertyName === 'height') {
        finish();
      }
    };

    section.addEventListener('transitionend', onTransitionEnd);
    snapCleanupTimerRef.current = window.setTimeout(finish, SNAP_TRANSITION_MS + 60);
  };

  useEffect(() => {
    return () => {
      cancelPendingRaf();
      clearSnapCleanup();
    };
  }, []);

  // Home vertical drag gesture (expand 62vh -> 82vh, collapse 82vh -> 62vh) on mobile & desktop hero
  useEffect(() => {
    const getScrollEl = (): HTMLElement | null => {
      if (scrollContainerRef.current) return scrollContainerRef.current;
      const closest = sectionRef.current?.closest('.overflow-y-auto');
      return closest instanceof HTMLElement ? closest : null;
    };

    const scrollEl = getScrollEl();
    if (!scrollEl) return;

    let savedOverflowY: string | null = null;
    let savedUserSelect: string | null = null;
    let windowListenersAttached = false;

    const lockScrollOverflow = () => {
      if (savedOverflowY === null) {
        savedOverflowY = scrollEl.style.overflowY;
        scrollEl.style.overflowY = 'hidden';
      }
      if (savedUserSelect === null) {
        savedUserSelect = scrollEl.style.userSelect;
        scrollEl.style.userSelect = 'none';
      }
      try {
        window.getSelection?.()?.removeAllRanges();
      } catch {
        // Ignore selection clearing errors
      }
    };

    const restoreScrollOverflow = () => {
      if (savedOverflowY !== null) {
        scrollEl.style.overflowY = savedOverflowY;
        savedOverflowY = null;
      }
      if (savedUserSelect !== null) {
        scrollEl.style.userSelect = savedUserSelect;
        savedUserSelect = null;
      }
    };

    const computeRecentVelocity = (
      samples: Array<{ y: number; t: number }>,
      releaseY: number,
      releaseT: number
    ): number => {
      if (samples.length === 0) return 0;
      const last = samples[samples.length - 1];
      if (releaseT - last.t > VELOCITY_STALE_MS) {
        return 0;
      }
      let ref = last;
      for (let i = samples.length - 1; i >= 0; i--) {
        const s = samples[i];
        ref = s;
        if (releaseT - s.t >= VELOCITY_WINDOW_MS) break;
      }
      const dt = Math.max(1, releaseT - ref.t);
      return (releaseY - ref.y) / dt; // px/ms (+ downward, - upward)
    };

    const detachWindowListeners = () => {
      if (!windowListenersAttached) return;
      windowListenersAttached = false;
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
      window.removeEventListener('blur', onWindowBlur);
    };

    const cleanupVerticalGesture = () => {
      verticalGestureRef.current = null;
      detachWindowListeners();
      restoreScrollOverflow();
    };

    const onWindowPointerMove = (event: PointerEvent) => {
      const g = verticalGestureRef.current;
      if (!g || g.pointerId !== event.pointerId || g.aborted) return;

      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (!g.locked) {
        if (event.pointerType !== 'mouse' && scrollEl.scrollTop > 0) {
          g.aborted = true;
          cleanupVerticalGesture();
          return;
        }
        // Abort if horizontal-dominant first so Front/Back swipe continues unimpeded.
        if (
          (absDx > absDy && absDx > VERTICAL_LOCK_PX) ||
          (absDx >= HORIZONTAL_LOCK_PX && absDx > absDy * DIRECTION_DOMINANCE_RATIO)
        ) {
          g.aborted = true;
          cleanupVerticalGesture();
          return;
        }
        // Require vertical dominance AND strictly > 12px before locking.
        if (!(absDy > absDx && absDy > VERTICAL_LOCK_PX)) {
          return;
        }
        const canExpand = !g.startExpanded && dy > 0;
        const canCollapse = g.startExpanded && dy < 0;
        if (!canExpand && !canCollapse) {
          // Collapsed dragging up = normal page scroll down; expanded dragging down = already max height.
          g.aborted = true;
          cleanupVerticalGesture();
          return;
        }

        // Lock vertical hero drag and cancel any competing horizontal tracking.
        g.locked = true;
        horizontalGestureRef.current = null;
        setDragOffsetPx(0);
        setIsDragging(false);
        lockScrollOverflow();
        clearSnapCleanup();
        applyDraggedHeight(g.startHeight);
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      const now = event.timeStamp;
      g.samples.push({ y: event.clientY, t: now });
      while (g.samples.length > 2 && now - g.samples[0].t > VELOCITY_WINDOW_MS * 2) {
        g.samples.shift();
      }

      const { minPx, maxPx } = getHeroBoundsPx();
      const clampedHeight = clampHeroHeightPx(g.startHeight + dy, minPx, maxPx);
      scheduleDraggedHeight(clampedHeight);
    };

    const onWindowPointerUp = (event: PointerEvent) => {
      const g = verticalGestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      const { locked, startExpanded, startY, samples } = g;
      const dy = event.clientY - startY;
      cleanupVerticalGesture();

      if (!locked) return;

      const velocity = computeRecentVelocity(samples, event.clientY, event.timeStamp);
      let nextExpanded = startExpanded;
      if (!startExpanded) {
        nextExpanded = dy > VERTICAL_SNAP_DISTANCE_PX || velocity > VERTICAL_VELOCITY_PX_PER_MS;
      } else {
        nextExpanded = !(dy < -VERTICAL_SNAP_DISTANCE_PX || velocity < -VERTICAL_VELOCITY_PX_PER_MS);
      }

      suppressClickUntilRef.current = Date.now() + 260;
      snapHeroTo(nextExpanded);
    };

    const onWindowPointerCancel = (event: PointerEvent) => {
      const g = verticalGestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      const { locked, startExpanded } = g;
      cleanupVerticalGesture();

      if (locked) {
        suppressClickUntilRef.current = Date.now() + 260;
        snapHeroTo(startExpanded);
      }
    };

    const onWindowBlur = () => {
      const g = verticalGestureRef.current;
      if (!g) return;
      const { locked, startExpanded } = g;
      cleanupVerticalGesture();
      if (locked) {
        snapHeroTo(startExpanded);
      }
    };

    const onContainerPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (event.pointerType !== 'mouse' && scrollEl.scrollTop > 0) return;
      const targetNode = event.target instanceof Node ? event.target : null;
      if (!isMobileViewport() && (!targetNode || !sectionRef.current?.contains(targetNode))) return;
      if (isExcludedDragTarget(event.target)) return;
      if (verticalGestureRef.current) return;

      const { minPx, maxPx } = getHeroBoundsPx();
      const startExpanded = expandedRef.current;
      const renderedHeight = sectionRef.current?.getBoundingClientRect().height;
      const baseHeight =
        renderedHeight && Number.isFinite(renderedHeight)
          ? clampHeroHeightPx(renderedHeight, minPx, maxPx)
          : startExpanded
            ? maxPx
            : minPx;

      verticalGestureRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: event.timeStamp,
        startHeight: baseHeight,
        startExpanded,
        locked: false,
        aborted: false,
        samples: [{ y: event.clientY, t: event.timeStamp }],
      };

      if (!windowListenersAttached) {
        windowListenersAttached = true;
        window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
        window.addEventListener('pointerup', onWindowPointerUp);
        window.addEventListener('pointercancel', onWindowPointerCancel);
        window.addEventListener('blur', onWindowBlur);
      }
    };

    // Non-passive touchmove stops native scroll / pull-to-refresh on actionable vertical drags at scrollTop <= 0.
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        touchStateRef.current = null;
        return;
      }
      const targetNode = event.target instanceof Node ? event.target : null;
      if (!isMobileViewport() && (!targetNode || !sectionRef.current?.contains(targetNode))) {
        touchStateRef.current = null;
        return;
      }
      if (scrollEl.scrollTop > 0 || isExcludedDragTarget(event.target)) {
        touchStateRef.current = null;
        return;
      }
      const touch = event.touches[0];
      touchStateRef.current = {
        id: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        startExpanded: expandedRef.current,
        aborted: false,
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      const s = touchStateRef.current;
      if (!s || s.aborted) return;

      let touch: Touch | null = null;
      for (let i = 0; i < event.touches.length; i++) {
        if (event.touches[i].identifier === s.id) {
          touch = event.touches[i];
          break;
        }
      }
      if (!touch) return;

      const g = verticalGestureRef.current;
      if (g?.locked) {
        if (event.cancelable) event.preventDefault();
        return;
      }

      if (scrollEl.scrollTop > 0) {
        s.aborted = true;
        return;
      }

      const dx = touch.clientX - s.startX;
      const dy = touch.clientY - s.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (absDx > absDy && absDx > HORIZONTAL_LOCK_PX) {
        s.aborted = true;
        return;
      }

      const isVerticalDominant = absDy > absDx && absDy > 4;
      const isActionableExpand = !s.startExpanded && dy > 0;
      const isActionableCollapse = s.startExpanded && dy < 0;

      if (isVerticalDominant && (isActionableExpand || isActionableCollapse) && event.cancelable) {
        event.preventDefault();
      }
    };

    const onTouchEndOrCancel = () => {
      touchStateRef.current = null;
    };

    const onClickCapture = (event: MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    scrollEl.addEventListener('pointerdown', onContainerPointerDown);
    scrollEl.addEventListener('touchstart', onTouchStart, { passive: true });
    scrollEl.addEventListener('touchmove', onTouchMove, { passive: false });
    scrollEl.addEventListener('touchend', onTouchEndOrCancel, { passive: true });
    scrollEl.addEventListener('touchcancel', onTouchEndOrCancel, { passive: true });
    scrollEl.addEventListener('click', onClickCapture, true);

    return () => {
      scrollEl.removeEventListener('pointerdown', onContainerPointerDown);
      scrollEl.removeEventListener('touchstart', onTouchStart);
      scrollEl.removeEventListener('touchmove', onTouchMove);
      scrollEl.removeEventListener('touchend', onTouchEndOrCancel);
      scrollEl.removeEventListener('touchcancel', onTouchEndOrCancel);
      scrollEl.removeEventListener('click', onClickCapture, true);
      cleanupVerticalGesture();
      cancelPendingRaf();
      clearSnapCleanup();
      clearHeroInlineStyles();
    };
  }, [scrollContainerRef]);

  // Hero-only horizontal Front/Back swipe gesture (preserved across mobile & desktop)
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as Element | null;
    if (target?.closest?.('[data-hero-control="true"]')) return;

    horizontalGestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lockedAxis: null,
      aborted: false,
      didDrag: false,
      captured: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = horizontalGestureRef.current;
    if (!g || g.pointerId !== event.pointerId || g.aborted) return;

    if (verticalGestureRef.current?.locked) {
      g.aborted = true;
      if (g.captured) {
        releaseCaptureSafely(event.pointerId);
        g.captured = false;
      }
      setDragOffsetPx(0);
      setIsDragging(false);
      return;
    }

    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (!g.lockedAxis) {
      if (absDx < HORIZONTAL_LOCK_PX && absDy < VERTICAL_LOCK_PX) return;
      if (absDy > absDx && absDy > VERTICAL_LOCK_PX) {
        g.aborted = true;
        return;
      }
      if (absDx >= HORIZONTAL_LOCK_PX && absDx > absDy * DIRECTION_DOMINANCE_RATIO) {
        g.lockedAxis = 'x';
        g.didDrag = true;
        g.captured = capturePointerSafely(event.pointerId);
        setIsDragging(true);
      } else {
        return;
      }
    }

    if (g.lockedAxis === 'x') {
      const width = viewportRef.current?.clientWidth || 320;
      const maxEdge = width * 0.25;
      // Slight resistance when pulling past the outer edge
      if ((view === 'front' && dx > 0) || (view === 'back' && dx < 0)) {
        setDragOffsetPx(Math.max(-maxEdge, Math.min(maxEdge, dx * 0.35)));
      } else {
        setDragOffsetPx(Math.max(-width, Math.min(width, dx)));
      }
    }
  };

  const handlePointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = horizontalGestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    horizontalGestureRef.current = null;
    if (g.captured) {
      releaseCaptureSafely(event.pointerId);
    }
    setDragOffsetPx(0);
    setIsDragging(false);
    if (g.didDrag) {
      suppressClickUntilRef.current = Date.now() + 240;
    }
  };

  const finishGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = horizontalGestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    horizontalGestureRef.current = null;

    if (g.captured) {
      releaseCaptureSafely(event.pointerId);
    }

    const dx = event.clientX - g.startX;
    if (g.lockedAxis === 'x') {
      const width = viewportRef.current?.clientWidth || 320;
      const threshold = Math.min(72, width * 0.18);
      if (view === 'front' && dx <= -threshold) {
        setView('back');
      } else if (view === 'back' && dx >= threshold) {
        setView('front');
      }
    }
    setDragOffsetPx(0);
    setIsDragging(false);

    if (g.didDrag) {
      suppressClickUntilRef.current = Date.now() + 240;
    }
  };

  const handleFaceClick = (subId: SubMuscleId) => {
    if (Date.now() < suppressClickUntilRef.current) return;
    onSelectSubMuscle(subId);
  };

  const handleFaceKeyDown = (
    event: React.KeyboardEvent<SVGPathElement>,
    subId: SubMuscleId
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectSubMuscle(subId);
    }
  };

  const renderSlide = (slideView: MapView) => {
    const faces = slideView === 'front' ? frontFaces : backFaces;
    const dividers = slideView === 'front' ? frontDividers : backDividers;
    const contourPath = slideView === 'front' ? FRONT_CONTOUR_PATH : BACK_CONTOUR_PATH;
    const viewBox =
      slideView === 'front'
        ? `0 0 ${VIEWBOX_HALF_WIDTH} ${VIEWBOX_HEIGHT}`
        : `${VIEWBOX_HALF_WIDTH} 0 ${VIEWBOX_HALF_WIDTH} ${VIEWBOX_HEIGHT}`;

    const highlightedFaces = faces.filter((face) => {
      const paint = getFacePaint(statuses[face.subId]);
      const isSelected = selectedSubMuscleId === face.subId;
      const isHovered = hoveredSubId === face.subId;
      return isSelected || isHovered || paint.outline !== null;
    });

    return (
      <div
        role="tabpanel"
        id={`body-map-panel-${slideView}`}
        aria-labelledby={`body-map-tab-${slideView}`}
        className={cn(
          'relative w-1/2 h-full shrink-0 flex items-center justify-center bg-black',
          !prefersReducedMotion &&
            'transition-[padding] duration-[280ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]',
          expanded ? 'pt-2 pb-[120px] max-[374px]:pb-[140px]' : 'pt-0 pb-0'
        )}
      >
        <div className="relative z-[2] h-full max-w-full aspect-[600/1352] overflow-hidden bg-black">
          <img
            src="/media/body-os-front-back.jpg"
            alt={
              slideView === 'front'
                ? 'Front anatomical muscle map'
                : 'Back anatomical muscle map'
            }
            loading="lazy"
            decoding="async"
            draggable={false}
            className={cn(
              'absolute top-0 h-full w-[200%] max-w-none block select-none pointer-events-none object-contain',
              slideView === 'front' ? 'left-0' : '-left-full'
            )}
          />

          <svg
            viewBox={viewBox}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full z-[5] pointer-events-none"
          >
            <defs>
              <linearGradient
                id={`hero-silhouette-base-grad-${slideView}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#E08238" />
                <stop offset="33%" stopColor="#C84BC9" />
                <stop offset="66%" stopColor="#26C6DA" />
                <stop offset="100%" stopColor="#E08238" />
              </linearGradient>
              <filter
                id={`hero-silhouette-aura-${slideView}`}
                x="-8%"
                y="-8%"
                width="116%"
                height="116%"
              >
                <feGaussianBlur stdDeviation="4" />
              </filter>
              <filter
                id={`hero-silhouette-halo-${slideView}`}
                x="-10%"
                y="-10%"
                width="120%"
                height="120%"
              >
                <feGaussianBlur stdDeviation="6" />
              </filter>
              <filter
                id={`hero-silhouette-core-soft-${slideView}`}
                x="-4%"
                y="-4%"
                width="108%"
                height="108%"
              >
                <feGaussianBlur stdDeviation="1.1" />
              </filter>
            </defs>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Constant subtle multicolour rim (copper/orange -> magenta/violet -> cyan/teal -> copper/orange) */}
              <path
                d={contourPath}
                stroke={`url(#hero-silhouette-base-grad-${slideView})`}
                strokeWidth={5.5}
                strokeOpacity={0.32}
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-aura-${slideView})`}
              />
              <path
                d={contourPath}
                stroke={`url(#hero-silhouette-base-grad-${slideView})`}
                strokeWidth={2.4}
                strokeOpacity={0.42}
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={contourPath}
                stroke={`url(#hero-silhouette-base-grad-${slideView})`}
                strokeWidth={1.2}
                strokeOpacity={0.6}
                vectorEffect="non-scaling-stroke"
              />

              {/* Contiguous overlapping multicolour travelling segment (14s linear infinite) */}
              {/* Outer soft neon halo sub-arcs */}
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#F08A38"
                strokeWidth={7}
                strokeOpacity={0.55}
                strokeDasharray="85 915"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-halo-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-0"
              />
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#22D3EE"
                strokeWidth={7}
                strokeOpacity={0.55}
                strokeDasharray="85 915"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-halo-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-1"
              />
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#D946EF"
                strokeWidth={7}
                strokeOpacity={0.55}
                strokeDasharray="85 915"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-halo-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-2"
              />
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#FF9A3C"
                strokeWidth={7}
                strokeOpacity={0.55}
                strokeDasharray="80 920"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-halo-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-3"
              />

              {/* Bright feathered neon core sub-arcs */}
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#FFB86C"
                strokeWidth={2.2}
                strokeOpacity={0.85}
                strokeDasharray="85 915"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-core-soft-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-0"
              />
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#38E2F4"
                strokeWidth={2.2}
                strokeOpacity={0.88}
                strokeDasharray="85 915"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-core-soft-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-1"
              />
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#EC5CE8"
                strokeWidth={2.2}
                strokeOpacity={0.88}
                strokeDasharray="85 915"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-core-soft-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-2"
              />
              <path
                d={contourPath}
                pathLength={1000}
                stroke="#FFC880"
                strokeWidth={2.2}
                strokeOpacity={0.9}
                strokeDasharray="80 920"
                vectorEffect="non-scaling-stroke"
                filter={`url(#hero-silhouette-core-soft-${slideView})`}
                className="hero-silhouette-sweep-stroke hero-silhouette-sweep-arc-3"
              />
            </g>
          </svg>

          <svg
            viewBox={viewBox}
            preserveAspectRatio="xMidYMid meet"
            role="group"
            aria-label={
              slideView === 'front'
                ? 'Front interactive sub-muscles'
                : 'Back interactive sub-muscles'
            }
            className="absolute inset-0 w-full h-full z-10 pointer-events-none"
          >
            {/* Base layer: exact non-overlapping tiled sub-muscle fills + tap targets */}
            {faces.map((face) => {
              const info = statuses[face.subId];
              const paint = getFacePaint(info);
              const label = info?.label || face.subId;
              const statusText =
                info?.status === 'trained' || info?.status === 'recovering'
                  ? info.statusLabel
                  : info?.isSecondaryActive
                    ? 'Secondary'
                    : info?.statusLabel || 'No data';
              const sideText = face.side === 'center' ? '' : ` (${face.side})`;
              const isSelected = selectedSubMuscleId === face.subId;

              return (
                <path
                  key={face.id}
                  d={face.d}
                  fill={paint.fill}
                  fillOpacity={paint.fillOpacity}
                  stroke="none"
                  data-muscle-face="true"
                  role="button"
                  tabIndex={slideView === view ? 0 : -1}
                  aria-label={`${label}${sideText} — ${statusText}`}
                  aria-pressed={isSelected}
                  onClick={() => handleFaceClick(face.subId)}
                  onKeyDown={(e) => handleFaceKeyDown(e, face.subId)}
                  onMouseEnter={() => setHoveredSubId(face.subId)}
                  onMouseLeave={() =>
                    setHoveredSubId((prev) => (prev === face.subId ? null : prev))
                  }
                  onFocus={() => setHoveredSubId(face.subId)}
                  onBlur={() =>
                    setHoveredSubId((prev) => (prev === face.subId ? null : prev))
                  }
                  className="pointer-events-auto cursor-pointer transition-[fill,fill-opacity] duration-200 focus:outline-none touch-pan-y"
                />
              );
            })}

            {/* Divider layer: each unique edge drawn ONCE at 1px rgba(0,0,0,0.55) */}
            <g className="pointer-events-none" aria-hidden="true">
              {dividers.map((d, idx) => (
                <path
                  key={`div-${slideView}-${idx}`}
                  d={d}
                  fill="none"
                  stroke={DIVIDER_STROKE}
                  strokeWidth={1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>

            {/* Top highlight outline layer: active primary or selected/hovered border never clipped by dividers */}
            <g className="pointer-events-none" aria-hidden="true">
              {highlightedFaces.map((face) => {
                const paint = getFacePaint(statuses[face.subId]);
                const isSelected = selectedSubMuscleId === face.subId;
                const isHovered = hoveredSubId === face.subId;
                const stroke =
                  isSelected || isHovered ? '#FFFFFF' : paint.outline || 'transparent';
                const strokeWidth = isSelected || isHovered ? 2 : paint.outlineWidth;
                const strokeOpacity = isSelected || isHovered ? 1 : paint.outlineOpacity;

                return (
                  <path
                    key={`out-${face.id}`}
                    d={face.d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeOpacity={strokeOpacity}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </g>
          </svg>
        </div>
      </div>
    );
  };

  const baseTranslatePercent = view === 'front' ? '0%' : '-50%';

  return (
    <section
      ref={sectionRef}
      aria-label="Muscle recovery map"
      data-expanded={expanded ? 'true' : 'false'}
      className={cn(
        'relative w-full min-h-[420px] sm:max-w-2xl sm:mx-auto sm:rounded-2xl sm:border sm:border-[#26282C] bg-black overflow-hidden select-none',
        !prefersReducedMotion &&
          'transition-[height] duration-[280ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]',
        expanded ? 'h-[82vh] max-h-[100dvh]' : 'h-[62vh]'
      )}
    >
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handlePointerCancel}
        className={cn(
          'relative w-full h-full bg-black overflow-hidden touch-pan-y overscroll-y-contain select-none',
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        )}
      >
        {/* Subtle top & bottom contrast scrims inside hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black/85 via-black/35 to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute bottom-0 inset-x-0 bg-gradient-to-t z-10',
            !prefersReducedMotion &&
              'transition-[height,opacity] duration-[280ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]',
            expanded
              ? 'h-32 from-black/85 via-black/30 to-transparent'
              : 'h-40 from-black/90 via-black/50 to-transparent'
          )}
        />

        {/* 1. Top-left: 'SCULPTR LAB' wordmark text only — no box, no background pill */}
        <div className="pointer-events-none absolute top-[max(env(safe-area-inset-top),14px)] left-4 sm:top-5 sm:left-5 z-20 flex items-center select-none">
          <span className="text-[0.6875rem] sm:text-[0.75rem] font-semibold tracking-[0.22em] uppercase text-white/95 leading-none drop-shadow-sm">
            SCULPTR LAB
          </span>
        </div>

        {/* 2 & 3. Top-right: settings glass circle + Front/Back toggle glass pill directly below */}
        <div
          className="absolute top-[max(env(safe-area-inset-top),12px)] right-4 sm:top-4 sm:right-5 z-30 flex flex-col items-end gap-2 pointer-events-auto select-none"
        >
          {onOpenSettings && (
            <button
              type="button"
              data-hero-control="true"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings();
              }}
              aria-label="Open settings"
              className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/45 border border-white/20 backdrop-blur-md flex items-center justify-center text-white/90 hover:text-white hover:bg-black/60 transition-colors shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533] cursor-pointer"
            >
              <Settings size={18} strokeWidth={1.8} />
            </button>
          )}

          <div
            role="tablist"
            data-hero-control="true"
            aria-label="Body map view"
            onKeyDown={handleTabKeyDown}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="h-[34px] p-0.5 rounded-full bg-black/45 border border-white/20 backdrop-blur-md inline-flex items-center shadow-sm"
          >
            <button
              ref={frontTabRef}
              role="tab"
              id="body-map-tab-front"
              type="button"
              aria-selected={view === 'front'}
              aria-controls="body-map-panel-front"
              tabIndex={view === 'front' ? 0 : -1}
              onClick={() => handleViewChange('front')}
              className={cn(
                'h-full min-w-[44px] px-2.5 rounded-full text-[0.6875rem] font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533]',
                view === 'front'
                  ? 'bg-[#C87533] text-white shadow-sm'
                  : 'bg-transparent text-white/70 hover:text-white'
              )}
            >
              Front
            </button>
            <button
              ref={backTabRef}
              role="tab"
              id="body-map-tab-back"
              type="button"
              aria-selected={view === 'back'}
              aria-controls="body-map-panel-back"
              tabIndex={view === 'back' ? 0 : -1}
              onClick={() => handleViewChange('back')}
              className={cn(
                'h-full min-w-[44px] px-2.5 rounded-full text-[0.6875rem] font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533]',
                view === 'back'
                  ? 'bg-[#C87533] text-white shadow-sm'
                  : 'bg-transparent text-white/70 hover:text-white'
              )}
            >
              Back
            </button>
          </div>
        </div>

        {/* Slide carousel with Front & Back interactive anatomical SVG & image */}
        <div
          style={{
            transform: `translate3d(calc(${baseTranslatePercent} + ${dragOffsetPx}px), 0, 0)`,
          }}
          className={cn(
            'absolute top-0 left-0 flex w-[200%] h-full will-change-transform',
            isDragging || prefersReducedMotion
              ? 'transition-none'
              : 'transition-transform duration-300 ease-out'
          )}
        >
          {renderSlide('front')}
          {renderSlide('back')}
        </div>

        {/* 5. Muscle status legend: vertical stack on mobile, bottom row on sm+ */}
        <div className="pointer-events-none absolute right-3 top-[38%] z-20 flex flex-col gap-1.5 items-end select-none sm:top-auto sm:bottom-[72px] sm:left-3 sm:items-center">

          <div
            aria-label="Muscle status legend"
            className="flex flex-col items-end gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center"
          >
          <div className="h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap">
            <span
              className="w-[6px] h-[6px] rounded-[2px] bg-[#B91C1C] border border-[#F87171] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[0.625rem] font-medium text-[#F2F2F0] leading-none">Trained</span>
          </div>
          <div className="h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap">
            <span
              className="w-[6px] h-[6px] rounded-[2px] bg-[#7C3AED] border border-[#A78BFA] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[0.625rem] font-medium text-[#F2F2F0] leading-none">Recovering</span>
          </div>
          <div className="h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap">
            <span
              className="w-[6px] h-[6px] rounded-[2px] bg-[#7C3AED]/30 border border-[#A78BFA]/60 shrink-0"
              aria-hidden="true"
            />
            <span className="text-[0.625rem] font-medium text-[#F2F2F0] leading-none">Secondary</span>
          </div>
          <div className="h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap">
            <span
              className="w-[6px] h-[6px] rounded-[2px] bg-transparent border border-[#666B78] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[0.625rem] font-medium text-[#F2F2F0] leading-none">Rested</span>
          </div>
          <div className="h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap">
            <span
              className="w-[6px] h-[6px] rounded-[2px] bg-[#666B78]/45 border border-[#8E8E93] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[0.625rem] font-medium text-[#B5B5B5] leading-none">No data</span>
          </div>
          </div>
        </div>

        {/* 4. Bottom overlay INSIDE the figure: glass bar */}
        {(todayWorkoutName || onStartToday) && (
          <div
            className="absolute bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 z-30 h-[54px] px-3.5 sm:px-4 rounded-2xl bg-black/60 border border-white/20 backdrop-blur-md flex items-center justify-between gap-2.5 shadow-lg pointer-events-auto select-none"
          >
            {/* Today's workout name + TODAY eyebrow */}
            <div className="min-w-0 flex-1 flex flex-col justify-center select-none">
              <span className="text-[0.59375rem] font-bold uppercase tracking-[0.14em] text-[#C87533] leading-none mb-0.5 select-none">
                TODAY
              </span>
              <span className="text-[0.8125rem] sm:text-[0.875rem] font-semibold text-[#F2F2F0] leading-tight truncate select-none">
                {todayWorkoutName || 'Rest day'}
              </span>
            </div>

            {/* Week count + Start copper pill button */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 select-none">
              {weekCountText && (
                <span className="text-[0.6875rem] sm:text-[0.75rem] font-medium text-[#B5B5B5] tabular-nums whitespace-nowrap shrink-0 select-none">
                  {weekCountText}
                </span>
              )}

              {onStartToday && (
                <button
                  type="button"
                  data-hero-control="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartToday();
                  }}
                  aria-label={startAriaLabel || 'Start workout'}
                  className="min-h-[44px] h-[44px] px-4 rounded-full bg-[#C87533] text-white text-[0.8125rem] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity active:opacity-85 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                >
                  <Play size={13} fill="currentColor" aria-hidden="true" />
                  <span>{startLabel || 'Start'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
