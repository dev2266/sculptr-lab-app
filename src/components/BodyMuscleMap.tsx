import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { SubMuscleId, SubMuscleStatus } from '../lib/subMuscles';
import { cn } from '../lib/utils';
import { Loader2, Play, RotateCcw, Settings, X } from 'lucide-react';
import { UI_TOKENS } from '../lib/uiTokens';
import { usePrefersReducedMotion } from './Reveal';

const LazyEcorche3DViewer = React.lazy(() =>
  import('./Ecorche3DViewer').then((m) => ({ default: m.Ecorche3DViewer }))
);

type MapView = 'front' | 'back';

export const HERO_CAMERA_DISTANCE = 3.80;
export const HERO_TARGET_Y = -0.025;

interface BodyMuscleMapProps {
  statuses: Record<SubMuscleId, SubMuscleStatus>;
  selectedSubMuscleId: SubMuscleId | null;
  onSelectSubMuscle: (subId: SubMuscleId) => void;
  onClearSelection?: () => void;
  onOpenSettings?: () => void;
  todayWorkoutName?: string;
  isRestDay?: boolean;
  weekCountText?: string;
  startLabel?: string;
  startAriaLabel?: string;
  onStartToday?: () => void;
  variant?: 'home' | 'body';
  heroReveal?: boolean;
  modelLayerRef?: React.RefObject<HTMLDivElement | null>;
  desktopOverlayRef?: React.RefObject<HTMLDivElement | null>;
}

function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!('WebGLRenderingContext' in window)) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export const MuscleStatusLegend: React.FC<{ className?: string }> = ({ className }) => (
  <div
    aria-label="Muscle status legend"
    className={cn('grid grid-cols-3 sm:flex sm:flex-wrap sm:justify-center gap-1.5', className)}
  >
    <div className="h-[28px] sm:h-[32px] px-2 sm:px-2.5 rounded-full glass inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
      <span
        className="w-2 h-2 rounded-full bg-[#B91C1C] border border-[#F87171] shrink-0"
        aria-hidden="true"
      />
      <span className="text-[11px] sm:text-[12px] font-medium text-[#F2F2F0] leading-none">
        Trained
      </span>
    </div>
    <div className="h-[28px] sm:h-[32px] px-2 sm:px-2.5 rounded-full glass inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
      <span
        className="w-2 h-2 rounded-full bg-[#7C3AED] border border-[#A78BFA] shrink-0"
        aria-hidden="true"
      />
      <span className="text-[11px] sm:text-[12px] font-medium text-[#F2F2F0] leading-none">
        Recovering
      </span>
    </div>
    <div className="h-[28px] sm:h-[32px] px-2 sm:px-2.5 rounded-full glass inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
      <span
        className="w-2 h-2 rounded-full bg-[#7C3AED]/30 border border-[#A78BFA]/60 shrink-0"
        aria-hidden="true"
      />
      <span className="text-[11px] sm:text-[12px] font-medium text-[#F2F2F0] leading-none">
        Secondary
      </span>
    </div>
    <div className="h-[28px] sm:h-[32px] px-2 sm:px-2.5 rounded-full glass inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
      <span
        className="w-2 h-2 rounded-full bg-transparent border border-[#8E939D] shrink-0"
        aria-hidden="true"
      />
      <span className="text-[11px] sm:text-[12px] font-medium text-[#F2F2F0] leading-none">
        Rested
      </span>
    </div>
    <div className="h-[28px] sm:h-[32px] px-2 sm:px-2.5 rounded-full glass inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
      <span
        className="w-2 h-2 rounded-full bg-[#666B78]/45 border border-[#AEB4BD] shrink-0"
        aria-hidden="true"
      />
      <span className="text-[11px] sm:text-[12px] font-medium text-[#C9CED6] leading-none">
        No data
      </span>
    </div>
  </div>
);

export const TodayActionBar: React.FC<{
  todayWorkoutName?: string;
  weekCountText?: string;
  startLabel?: string;
  startAriaLabel?: string;
  onStartToday?: () => void;
  className?: string;
}> = ({
  todayWorkoutName,
  weekCountText,
  startLabel,
  startAriaLabel,
  onStartToday,
  className,
}) => (
  <div
    className={cn(
      'h-[52px] sm:h-[56px] px-3 sm:px-4 rounded-[14px] glass flex items-center justify-between gap-2.5 pointer-events-auto select-none',
      className
    )}
  >
    <div className="min-w-0 flex-1 flex flex-col justify-center select-none">
      <span className="text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.12em] text-[#E8964F] leading-none mb-0.5 select-none">
        TODAY
      </span>
      <span className="text-[14px] font-semibold text-[#F2F2F0] leading-tight truncate select-none">
        {todayWorkoutName || 'Rest day'}
      </span>
    </div>

    <div className="flex items-center gap-2 sm:gap-3 shrink-0 select-none">
      {weekCountText && (
        <span className="text-[12px] font-medium text-[#AEB4BD] tabular-nums whitespace-nowrap shrink-0 select-none">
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
          className={cn(
            'min-h-[36px] h-[36px] sm:min-h-[44px] sm:h-[44px] px-3.5 sm:px-4 rounded-full glass-primary-cta glass-press text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer',
            UI_TOKENS.hitY
          )}
        >
          <Play size={13} fill="currentColor" aria-hidden="true" />
          <span>{startLabel || 'Start'}</span>
        </button>
      )}
    </div>
  </div>
);

export const BodyMuscleMap: React.FC<BodyMuscleMapProps> = ({
  statuses,
  selectedSubMuscleId,
  onSelectSubMuscle,
  onClearSelection,
  onOpenSettings,
  todayWorkoutName,
  weekCountText,
  startLabel,
  startAriaLabel,
  onStartToday,
  variant = 'home',
  heroReveal = false,
  modelLayerRef,
  desktopOverlayRef,
}) => {
  const [view, setView] = useState<MapView>('front');
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [is3DReady, setIs3DReady] = useState(false);
  const [overlayMounted, setOverlayMounted] = useState(true);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [viewSnapSignal, setViewSnapSignal] = useState(0);
  const [hintDismissed, setHintDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sculptr_home_hint_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const dismissHint = () => {
    setHintDismissed(true);
    try {
      localStorage.setItem('sculptr_home_hint_dismissed', '1');
    } catch {
      // ignore storage failures
    }
  };

  const sectionRef = useRef<HTMLElement>(null);
  const frontTabRef = useRef<HTMLButtonElement>(null);
  const backTabRef = useRef<HTMLButtonElement>(null);

  const prefersReducedMotion = usePrefersReducedMotion();
  const isDataSaver = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return Boolean(conn?.saveData);
  }, []);
  const hasWebGL = useMemo(() => checkWebGLSupport(), []);
  const isUnavailable = !hasWebGL || fallbackReason !== null || isDataSaver;
  const shouldLoad3D = isNearViewport && !isUnavailable;
  const showing3D = shouldLoad3D && is3DReady;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || isUnavailable) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isUnavailable]);

  // Keep the static figure overlay mounted during the 300ms opacity crossfade, then unmount it.
  useEffect(() => {
    if (showing3D) {
      if (prefersReducedMotion) {
        setOverlayMounted(false);
        return;
      }
      const timer = window.setTimeout(() => setOverlayMounted(false), 320);
      return () => window.clearTimeout(timer);
    }
    setOverlayMounted(true);
  }, [showing3D, prefersReducedMotion]);

  const handleRetry3D = () => {
    setFallbackReason(null);
    setIs3DReady(false);
    setOverlayMounted(true);
    setIsNearViewport(true);
    setRetryKey((k) => k + 1);
  };

  const handleViewChange = (next: MapView) => {
    setView(next);
    setViewSnapSignal((n) => n + 1);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: MapView = view === 'front' ? 'back' : 'front';
      handleViewChange(next);
      (next === 'front' ? frontTabRef.current : backTabRef.current)?.focus();
    }
  };

  const hasBottomBar = Boolean(todayWorkoutName || onStartToday);
  const canRetry = fallbackReason !== null && hasWebGL && !isDataSaver;
  const overlaySrc = heroReveal
    ? view === 'back'
      ? '/assets/ecorche-home-back.webp'
      : '/assets/ecorche-home-front.webp'
    : view === 'back'
      ? '/assets/ecorche-body-back.webp'
      : '/assets/ecorche-body-front.webp';

  return (
    <section
      ref={sectionRef}
      aria-label="Muscle recovery map"
      data-map-mode={showing3D ? '3d' : isUnavailable ? 'unavailable' : 'loading'}
      className={cn(
        'relative w-full bg-[#0B0C0E] overflow-hidden select-none',
        heroReveal
          ? 'h-[100dvh] lg:rounded-[20px] lg:border lg:border-white/[0.14] lg:shadow-[0_12px_32px_rgba(0,0,0,0.35)]'
          : cn(
              'h-[560px] lg:h-[620px]',
              variant === 'home'
                ? 'sm:max-w-2xl sm:mx-auto sm:rounded-[20px] sm:border sm:border-white/[0.16] sm:shadow-[0_12px_32px_rgba(0,0,0,0.35)] lg:max-w-none lg:mx-0'
                : 'rounded-[20px] border border-white/[0.16] shadow-[0_12px_32px_rgba(0,0,0,0.35)]'
            )
      )}
    >
      <div
        className={cn(
          'relative w-full h-full bg-[#0B0C0E] overflow-hidden touch-pan-y select-none',
          !heroReveal && 'overscroll-y-contain'
        )}
      >
        {/* Ambient radial glows behind both placeholder and 3D canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(68%_56%_at_22%_18%,rgba(232,150,79,0.12)_0%,transparent_66%),radial-gradient(64%_54%_at_80%_24%,rgba(139,92,246,0.09)_0%,transparent_66%)]"
        />

        {/* Subtle top scrim inside hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-20 sm:h-24 bg-gradient-to-b from-[#0B0C0E]/82 via-[#0B0C0E]/28 to-transparent z-10"
        />
        {!heroReveal && (
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute bottom-0 inset-x-0 bg-gradient-to-t z-10',
              !hasBottomBar
                ? 'h-24 from-[#0B0C0E]/88 via-[#0B0C0E]/35 to-transparent'
                : 'h-40 sm:h-44 from-[#0B0C0E]/92 via-[#0B0C0E]/55 to-transparent'
            )}
          />
        )}

        {/* 1. Top-left eyebrow & first-visit hint */}
        <div className="pointer-events-none absolute top-[max(env(safe-area-inset-top),14px)] left-4 sm:top-5 sm:left-5 z-20 flex flex-col items-start gap-2 select-none">
          <span className="text-[11px] sm:text-[12px] font-semibold tracking-[0.2em] uppercase text-white/95 leading-none">
            {variant === 'home' ? 'SCULPTR LAB' : showing3D ? '3D ANATOMY' : 'ANATOMY'}
          </span>
          {variant === 'home' && heroReveal && !hintDismissed && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 pl-3 pr-1 h-[32px] rounded-full glass border-white/[0.18] text-[12px] font-medium text-[#F2F2F0] shadow-[0_6px_20px_rgba(0,0,0,0.35)]">
              <span>Tap a muscle · Scroll for today</span>
              <button
                type="button"
                data-hero-control="true"
                onClick={(e) => {
                  e.stopPropagation();
                  dismissHint();
                }}
                aria-label="Dismiss hint"
                className="relative after:content-[''] after:absolute after:-inset-2.5 w-6 h-6 rounded-full inline-flex items-center justify-center text-[#AEB4BD] hover:text-white cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* 2 & 3. Top-right: settings/reset row and Front/Back toggle pill */}
        <div className="absolute top-[max(env(safe-area-inset-top),12px)] right-3.5 sm:top-4 sm:right-5 z-30 flex flex-col items-end gap-2 pointer-events-auto select-none">
          {onOpenSettings && (
            <div className="flex items-center gap-2">
              {showing3D && (
                <button
                  type="button"
                  data-hero-control="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setResetSignal((n) => n + 1);
                  }}
                  aria-label="Reset 3D camera"
                  title="Reset 3D view"
                  className={cn(UI_TOKENS.iconCircle, 'text-white/90 hover:text-white')}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                data-hero-control="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSettings();
                }}
                aria-label="Open settings"
                className={cn(UI_TOKENS.iconCircle, 'text-white/95 hover:text-white')}
              >
                <Settings size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {showing3D && !onOpenSettings && (
              <button
                type="button"
                data-hero-control="true"
                onClick={(e) => {
                  e.stopPropagation();
                  setResetSignal((n) => n + 1);
                }}
                aria-label="Reset 3D camera"
                title="Reset 3D view"
                className={cn(UI_TOKENS.iconCircle, 'text-white/90 hover:text-white')}
              >
                <RotateCcw size={16} aria-hidden="true" />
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
              className="min-h-[36px] h-[36px] sm:min-h-[44px] sm:h-[44px] p-1 gap-1 rounded-full glass inline-flex items-center"
            >
              <button
                ref={frontTabRef}
                role="tab"
                id={`body-map-tab-front-${variant}`}
                type="button"
                aria-selected={view === 'front'}
                tabIndex={view === 'front' ? 0 : -1}
                onClick={() => handleViewChange('front')}
                className={cn(
                  'h-full min-w-[44px] px-2.5 sm:px-3 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533]',
                  UI_TOKENS.hitY,
                  view === 'front'
                    ? 'glass-primary-cta rounded-full border-transparent'
                    : 'bg-transparent text-white/85 hover:text-white'
                )}
              >
                Front
              </button>
              <button
                ref={backTabRef}
                role="tab"
                id={`body-map-tab-back-${variant}`}
                type="button"
                aria-selected={view === 'back'}
                tabIndex={view === 'back' ? 0 : -1}
                onClick={() => handleViewChange('back')}
                className={cn(
                  'h-full min-w-[44px] px-2.5 sm:px-3 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533]',
                  UI_TOKENS.hitY,
                  view === 'back'
                    ? 'glass-primary-cta rounded-full border-transparent'
                    : 'bg-transparent text-white/85 hover:text-white'
                )}
              >
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Subtle top-area loading icon ONLY (no text, clear of the figure) */}
        {!showing3D && (
          <div
            role="status"
            aria-label={
              isUnavailable
                ? !hasWebGL
                  ? '3D preview unavailable on this device'
                  : isDataSaver
                    ? '3D preview paused in data saver mode'
                    : '3D figure failed to load'
                : 'Loading 3D figure'
            }
            data-ecorche-loading-icon="true"
            className="pointer-events-auto absolute top-[max(env(safe-area-inset-top),14px)] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 select-none"
          >
            {!isUnavailable ? (
              <Loader2
                className="w-4 h-4 text-[#E8964F]/90 animate-spin pointer-events-none"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : canRetry ? (
              <button
                type="button"
                onClick={handleRetry3D}
                aria-label="Retry loading 3D figure"
                title="Retry 3D"
                className={cn('w-8 h-8 rounded-full glass glass-press flex items-center justify-center text-[#E8964F] hover:text-white cursor-pointer', UI_TOKENS.hit32)}
              >
                <RotateCcw size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        )}

        {/* Shared model layer receives direct 1:1 scroll translate3d (NO CSS transition, NO scale change).
            Exact Front/Back static figure overlay shares this exact inset-0 box (0px bbox diff vs canvas),
            sits above canvas while crossfading out, and remains below all controls & glass overlays. */}
        <div
          ref={modelLayerRef}
          data-ecorche-model-layer="true"
          className={cn('absolute inset-0 z-[12]', !prefersReducedMotion && 'will-change-transform')}
        >
          {shouldLoad3D && (
            <div className="w-full h-full">
              <Suspense fallback={null}>
                <LazyEcorche3DViewer
                  key={retryKey}
                  view={view}
                  statuses={statuses}
                  selectedSubMuscleId={selectedSubMuscleId}
                  onSelectSubMuscle={onSelectSubMuscle}
                  onClearSelection={onClearSelection}
                  onViewChangeFromDrag={setView}
                  onReady={() => setIs3DReady(true)}
                  onFallbackRequired={(reason) => setFallbackReason(reason)}
                  isExpanded={false}
                  variant={variant}
                  resetSignal={resetSignal}
                  viewSnapSignal={viewSnapSignal}
                  cameraDistance={heroReveal ? HERO_CAMERA_DISTANCE : undefined}
                  targetY={heroReveal ? HERO_TARGET_Y : undefined}
                />
              </Suspense>
            </div>
          )}

          {overlayMounted && !(prefersReducedMotion && showing3D) && (
            <div
              data-ecorche-loading-overlay="true"
              aria-hidden="true"
              className={cn(
                'pointer-events-none select-none absolute inset-0 w-full h-full z-[14]',
                !prefersReducedMotion && 'transition-opacity duration-[300ms] ease-out',
                showing3D ? 'opacity-0' : 'opacity-100'
              )}
            >
              <img
                src={overlaySrc}
                alt=""
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                draggable={false}
                className="block w-full h-full object-cover object-center pointer-events-none select-none"
              />
            </div>
          )}
        </div>

        {/* Desktop Home frosted glass overlay covering knees & below at scroll 0, translating down on scroll */}
        {heroReveal && hasBottomBar && !prefersReducedMotion && (
          <div
            ref={desktopOverlayRef}
            data-desktop-hero-glass="true"
            className="hidden lg:flex flex-col gap-3 absolute left-0 right-0 top-[66%] bottom-[-60px] z-20 px-4 pt-4 pb-20 rounded-t-[24px] bg-[#0B0C0E]/72 backdrop-blur-[18px] backdrop-saturate-[140%] border-t border-white/[0.16] shadow-[0_-12px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] will-change-transform"
          >
            <MuscleStatusLegend />
            <TodayActionBar
              todayWorkoutName={todayWorkoutName}
              weekCountText={weekCountText}
              startLabel={startLabel}
              startAriaLabel={startAriaLabel}
              onStartToday={onStartToday}
            />
          </div>
        )}

        {/* Standard non-reveal overlays (Body tab) */}
        {!heroReveal && (
          <>
            <div
              className={cn(
                'pointer-events-none absolute inset-x-3 sm:inset-x-4 z-20 select-none',
                hasBottomBar ? 'bottom-[74px] sm:bottom-[84px]' : 'bottom-3 sm:bottom-4'
              )}
            >
              <MuscleStatusLegend />
            </div>

            {hasBottomBar && (
              <div className="absolute bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 z-30">
                <TodayActionBar
                  todayWorkoutName={todayWorkoutName}
                  weekCountText={weekCountText}
                  startLabel={startLabel}
                  startAriaLabel={startAriaLabel}
                  onStartToday={onStartToday}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
