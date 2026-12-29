import React, { useEffect, useRef, useState } from 'react';
import { Dumbbell, ImageOff, Pause, Play, Camera, Star, X } from 'lucide-react';
import { EXERCISE_MEDIA } from '../lib/exerciseMedia';
import { haptics } from '../lib/haptics';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

type HeroMode = 'movement' | 'muscles';

interface ExerciseHeroProps {
  exerciseId: string;
  exerciseName: string;
  customMuscleImage?: string;
  isCustom?: boolean;
  className?: string;
  onClose?: () => void;
  onCameraClick?: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const SWIPE_LOCK_THRESHOLD = 8;
const SWIPE_COMMIT_MIN_PX = 56;
const SWIPE_COMMIT_RATIO = 0.18;

const FOCUS_RING = 'focus:border-[#C87533]';

export const ExerciseHero: React.FC<ExerciseHeroProps> = ({
  exerciseId,
  exerciseName,
  customMuscleImage,
  isCustom = false,
  className,
  onClose,
  onCameraClick,
  isFavorite,
  onToggleFavorite,
}) => {
  const media = EXERCISE_MEDIA[exerciseId];
  const [mode, setMode] = useState<HeroMode>(() =>
    customMuscleImage || !EXERCISE_MEDIA[exerciseId]?.movementVideo ? 'muscles' : 'movement'
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(getPrefersReducedMotion);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !getPrefersReducedMotion());
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const movementTabRef = useRef<HTMLButtonElement>(null);
  const musclesTabRef = useRef<HTMLButtonElement>(null);
  const shouldResumeRef = useRef<boolean>(!getPrefersReducedMotion());
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    width: number;
    direction: 'none' | 'horizontal' | 'vertical';
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    width: 1,
    direction: 'none',
  });

  const resolvedMuscleImage = customMuscleImage || media?.muscleImage;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
      if (event.matches) {
        shouldResumeRef.current = false;
        setIsPlaying(false);
        videoRef.current?.pause();
      }
    };
    setPrefersReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const reduced = getPrefersReducedMotion();
    setMode(customMuscleImage || !EXERCISE_MEDIA[exerciseId]?.movementVideo ? 'muscles' : 'movement');
    shouldResumeRef.current = !reduced;
    setIsPlaying(!reduced);
    setVideoFailed(false);
    setImageFailed(false);
    setDragOffsetPx(0);
    setIsDragging(false);
  }, [exerciseId, customMuscleImage]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !media?.movementVideo || videoFailed) return;

    if (mode === 'movement') {
      if (shouldResumeRef.current && !prefersReducedMotion) {
        video
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        video.pause();
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  }, [mode, media?.movementVideo, videoFailed, prefersReducedMotion]);

  const handleModeChange = (next: HeroMode, focusTab = false) => {
    if (next !== mode) {
      haptics.light();
      setMode(next);
    }
    if (focusTab) {
      if (next === 'movement') {
        movementTabRef.current?.focus();
      } else {
        musclesTabRef.current?.focus();
      }
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      handleModeChange(mode === 'movement' ? 'muscles' : 'movement', true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      handleModeChange('movement', true);
    } else if (event.key === 'End') {
      event.preventDefault();
      handleModeChange('muscles', true);
    }
  };

  const togglePlay = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    haptics.light();
    if (video.paused) {
      shouldResumeRef.current = true;
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      shouldResumeRef.current = false;
      video.pause();
      setIsPlaying(false);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;

    const width = viewportRef.current?.offsetWidth || 1;
    gestureRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      width,
      direction: 'none',
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== event.pointerId) return;

    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;

    if (g.direction === 'none') {
      if (Math.abs(dx) < SWIPE_LOCK_THRESHOLD && Math.abs(dy) < SWIPE_LOCK_THRESHOLD) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        g.direction = 'vertical';
        return;
      }
      g.direction = 'horizontal';
      setIsDragging(true);
      try {
        viewportRef.current?.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures
      }
    }

    if (g.direction !== 'horizontal') return;

    const atStartEdge = mode === 'movement' && dx > 0;
    const atEndEdge = mode === 'muscles' && dx < 0;
    const adjustedDx = atStartEdge || atEndEdge ? dx * 0.22 : dx;
    setDragOffsetPx(adjustedDx);
  };

  const finishGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== event.pointerId) return;

    if (g.direction === 'horizontal') {
      const dx = event.clientX - g.startX;
      const threshold = Math.min(SWIPE_COMMIT_MIN_PX, g.width * SWIPE_COMMIT_RATIO);
      if (dx <= -threshold && mode === 'movement') {
        haptics.light();
        setMode('muscles');
      } else if (dx >= threshold && mode === 'muscles') {
        haptics.light();
        setMode('movement');
      }
      try {
        viewportRef.current?.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release failures
      }
    }

    g.active = false;
    g.direction = 'none';
    setIsDragging(false);
    setDragOffsetPx(0);
  };

  const hasVideo = Boolean(media?.movementVideo) && !videoFailed;
  const hasImage = Boolean(resolvedMuscleImage) && !imageFailed;

  const initials = exerciseName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'CE';

  if (isCustom && !hasVideo && !hasImage) {
    return (
      <div
        className={cn(
          'w-full rounded-[16px] overflow-hidden bg-[#17181A] border border-[#26282C]',
          className
        )}
      >
        <div className="w-full aspect-[4/5] bg-[#17181A] flex flex-col items-center justify-center p-4 text-center gap-3">
          <div className="w-16 h-16 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center gap-1 text-[#C87533]">
            <Dumbbell size={20} aria-hidden="true" />
            <span className="text-[0.9375rem] font-semibold tracking-tight text-[#F2F2F0]">{initials}</span>
          </div>
          <div className="space-y-1">
            <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Custom exercise</div>
            <div className="text-[0.8125rem] text-[#B5B5B5]">No video or anatomy media attached</div>
          </div>
        </div>
      </div>
    );
  }

  const renderPlaceholder = (label: string) => (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#17181A] gap-2">
      <div className="w-12 h-12 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#B5B5B5]" aria-hidden="true">
        <ImageOff size={18} />
      </div>
      <div className="text-[0.8125rem] text-[#B5B5B5]">
        {label}
      </div>
    </div>
  );

  const baseTranslatePercent = mode === 'movement' ? '0%' : '-50%';

  return (
    <div
      className={cn(
        'w-full rounded-[16px] overflow-hidden bg-[#0E0F10] border border-[#26282C]',
        className
      )}
    >
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        className={cn(
          'relative w-full aspect-[4/5] max-h-none rounded-[16px] bg-[#0E0F10] overflow-hidden touch-pan-y select-none',
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        )}
      >
        {/* Top-left: Close / Back 44x44 glass circle if onClose provided */}
        {onClose && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              haptics.light();
              onClose();
            }}
            aria-label="Close exercise"
            className="absolute top-3 left-3 z-30 w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md text-[#F2F2F0] hover:text-white flex items-center justify-center cursor-pointer active:scale-[0.98] transition-transform"
          >
            <X size={20} />
          </button>
        )}

        <div
          role="tablist"
          aria-label="Exercise media view"
          onKeyDown={handleTabKeyDown}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className={cn('absolute top-3 right-3 z-30', UI_TOKENS.glassSegmentBar)}
        >
          <button
            ref={movementTabRef}
            role="tab"
            id={`hero-tab-movement-${exerciseId}`}
            type="button"
            aria-selected={mode === 'movement'}
            aria-controls={`hero-panel-movement-${exerciseId}`}
            tabIndex={mode === 'movement' ? 0 : -1}
            onClick={() => handleModeChange('movement')}
            className={cn(
              'h-full min-h-[36px] min-w-[44px] px-3.5 rounded-full text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center',
              FOCUS_RING,
              mode === 'movement'
                ? 'bg-[#C87533] text-white'
                : 'text-[#B5B5B5] hover:text-[#F2F2F0]'
            )}
          >
            Movement
          </button>
          <button
            ref={musclesTabRef}
            role="tab"
            id={`hero-tab-muscles-${exerciseId}`}
            type="button"
            aria-selected={mode === 'muscles'}
            aria-controls={`hero-panel-muscles-${exerciseId}`}
            tabIndex={mode === 'muscles' ? 0 : -1}
            onClick={() => handleModeChange('muscles')}
            className={cn(
              'h-full min-h-[36px] min-w-[44px] px-3.5 rounded-full text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center',
              FOCUS_RING,
              mode === 'muscles'
                ? 'bg-[#C87533] text-white'
                : 'text-[#B5B5B5] hover:text-[#F2F2F0]'
            )}
          >
            Muscles
          </button>
        </div>

        {/* 44x44 glass favourite button */}
        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              haptics.light();
              onToggleFavorite();
            }}
            aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
            className="absolute top-16 right-3 z-30 w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md text-[#F2F2F0] hover:text-white flex items-center justify-center cursor-pointer active:scale-[0.98] transition-transform"
          >
            <Star size={18} fill={isFavorite ? '#C87533' : 'none'} className={isFavorite ? 'text-[#C87533]' : 'text-[#F2F2F0]'} />
          </button>
        )}

        {/* 44x44 glass camera button */}
        {onCameraClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              haptics.light();
              onCameraClick();
            }}
            aria-label="Upload anatomy image"
            className="absolute bottom-3 left-3 z-30 w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md text-[#F2F2F0] hover:text-white flex items-center justify-center cursor-pointer active:scale-[0.98] transition-transform"
          >
            <Camera size={18} />
          </button>
        )}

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
          <div
            role="tabpanel"
            id={`hero-panel-movement-${exerciseId}`}
            aria-labelledby={`hero-tab-movement-${exerciseId}`}
            aria-hidden={mode !== 'movement'}
            className="relative w-1/2 h-full shrink-0 bg-black overflow-hidden"
          >
            {hasVideo ? (
              <>
                <video
                  ref={videoRef}
                  src={media?.movementVideo}
                  poster={resolvedMuscleImage || media?.muscleImage}
                  preload="none"
                  autoPlay={!prefersReducedMotion}
                  muted
                  loop
                  playsInline
                  draggable={false}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onError={() => setVideoFailed(true)}
                  className="absolute inset-0 w-full h-full object-contain object-center bg-black pointer-events-none"
                />
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause movement video' : 'Play movement video'}
                  aria-pressed={isPlaying}
                  className={cn(
                    'absolute bottom-3 right-3 z-20',
                    UI_TOKENS.glassPillBtn,
                    "after:content-[''] after:absolute after:-inset-y-1.5 after:-inset-x-0.5",
                    FOCUS_RING
                  )}
                >
                  {isPlaying ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
              </>
            ) : (
              renderPlaceholder('Movement video coming soon')
            )}
          </div>

          <div
            role="tabpanel"
            id={`hero-panel-muscles-${exerciseId}`}
            aria-labelledby={`hero-tab-muscles-${exerciseId}`}
            aria-hidden={mode !== 'muscles'}
            className="relative w-1/2 h-full shrink-0 bg-[#0E0F10] overflow-hidden"
          >
            {hasImage ? (
              <img
                src={resolvedMuscleImage}
                alt={`${exerciseName} targeted muscles`}
                loading="lazy"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center bg-[#0E0F10] pointer-events-none"
              />
            ) : (
              renderPlaceholder('Anatomy map coming soon')
            )}

            {customMuscleImage && (
              <div className={cn('absolute top-3 left-3 z-10', UI_TOKENS.glassBadge)}>
                <span>Custom image</span>
              </div>
            )}
          </div>
        </div>

        <div
          className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-0 h-7 px-1 rounded-full bg-[#0E0F10]/70 border border-[#26282C] backdrop-blur-md"
          role="group"
          aria-label="Hero slide indicators"
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => handleModeChange('movement')}
            aria-label="Show movement video"
            aria-pressed={mode === 'movement'}
            className={cn(
              'min-w-[44px] h-full flex items-center justify-center rounded-full cursor-pointer',
              UI_TOKENS.hitY,
              FOCUS_RING
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'h-1.5 rounded-full transition-all duration-200',
                mode === 'movement' ? 'w-5 bg-[#C87533]' : 'w-1.5 bg-[#9A9DA3]/50'
              )}
            />
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('muscles')}
            aria-label="Show targeted muscles"
            aria-pressed={mode === 'muscles'}
            className={cn(
              'min-w-[44px] h-full flex items-center justify-center rounded-full cursor-pointer',
              UI_TOKENS.hitY,
              FOCUS_RING
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'h-1.5 rounded-full transition-all duration-200',
                mode === 'muscles' ? 'w-5 bg-[#C87533]' : 'w-1.5 bg-[#9A9DA3]/50'
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );
};
