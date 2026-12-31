import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Timer, X, Play, Pause, AlertCircle, Check } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { cn } from '../lib/utils';
import { useTimer } from '../contexts/TimerContext';
import { UI_TOKENS } from '../lib/uiTokens';

interface RestTimerProps {
  formRating?: number;
  recoveryDeficit?: boolean;
  inline?: boolean;
}

const FOCUS_RING = 'focus:outline-none focus:border-[#C87533]';

export const RestTimer: React.FC<RestTimerProps> = ({
  formRating = 5,
  recoveryDeficit = false,
  inline = false,
}) => {
  const { timeLeft, timerDuration, isActive, activeExerciseName, toggleTimer, addTime, stopTimer } = useTimer();

  const prevTimeLeftRef = React.useRef<number>(timeLeft);
  const adjustedDuration = timerDuration;
  const safeDuration = adjustedDuration > 0 ? adjustedDuration : 1;

  useEffect(() => {
    const prev = prevTimeLeftRef.current;
    prevTimeLeftRef.current = timeLeft;
    if (prev > 0 && timeLeft === 0) {
      haptics.success();
    }
  }, [timeLeft]);

  useEffect(() => {
    if (inline) return;
    document.documentElement.style.setProperty('--rest-bar-offset', '56px');
    return () => {
      document.documentElement.style.setProperty('--rest-bar-offset', '0px');
    };
  }, [inline]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = Math.max(0, Math.min(100, (timeLeft / safeDuration) * 100));
  const isDone = timeLeft === 0;
  const stateLabel = isDone ? 'Rest complete' : isActive ? 'Resting' : 'Paused';

  if (!inline) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.16 }}
        role="region"
        aria-label="Rest timer"
        className="fixed left-0 right-0 bottom-[calc(env(safe-area-inset-bottom)+64px)] z-[420] bg-[#0E0F10] border-t border-[#26282C] pointer-events-auto"
      >
        <div className="relative h-[56px] max-h-[56px] max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 py-2 flex items-center justify-between gap-2">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#26282C]">
            <div
              style={{ width: isDone ? '100%' : `${progress}%` }}
              className={cn(
                'h-full motion-reduce:transition-none',
                isActive ? 'transition-[width] duration-300 linear' : 'transition-none',
                isDone || isActive ? 'bg-[#C87533]' : 'bg-[#9A9DA3]'
              )}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                toggleTimer();
              }}
              aria-label={isActive ? 'Pause rest timer' : 'Resume rest timer'}
              aria-pressed={!isActive && !isDone}
              className={cn(
                'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 transition-colors',
                FOCUS_RING,
                isActive
                  ? 'bg-[#17181A] border border-[#26282C] text-[#C87533]'
                  : 'bg-[#C87533] text-[#0E0F10]'
              )}
            >
              {isDone ? <Check size={18} /> : isActive ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
            </button>

            <span
              role="timer"
              aria-live="off"
              aria-label={`${stateLabel}, ${isDone ? '0:00' : formatTime(timeLeft)}`}
              className={cn(
                'w-[48px] shrink-0 text-[1.0625rem] font-bold tracking-[-0.02em] tabular-nums leading-none',
                isDone ? 'text-[#C87533]' : isActive ? 'text-[#F2F2F0]' : 'text-[#B5B5B5]'
              )}
            >
              {isDone ? '0:00' : formatTime(timeLeft)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isDone && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    addTime(-15);
                  }}
                  aria-label="Subtract 15 seconds"
                  className={cn(
                    'min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums flex items-center justify-center',
                    FOCUS_RING
                  )}
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    addTime(15);
                  }}
                  aria-label="Add 15 seconds"
                  className={cn(
                    'min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums flex items-center justify-center',
                    FOCUS_RING
                  )}
                >
                  +15s
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                haptics.medium();
                stopTimer();
              }}
              aria-label={isDone ? 'Dismiss rest timer' : 'Skip rest timer'}
              className={cn(
                'min-h-[44px] min-w-[44px] px-3.5 rounded-full text-[0.75rem] font-semibold flex items-center justify-center transition-colors',
                FOCUS_RING,
                isDone
                  ? 'bg-[#C87533] text-[#0E0F10]'
                  : 'bg-[#17181A] border border-[#26282C] text-[#C87533]'
              )}
            >
              {isDone ? 'Done' : 'Skip'}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <section
      aria-label="Rest timer"
      className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 w-full"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Timer className="text-[#C87533] shrink-0" size={16} aria-hidden="true" />
          <span className="text-[0.9375rem] font-medium text-[#F2F2F0] break-words">
            {activeExerciseName ? `Rest · ${activeExerciseName}` : 'Rest timer'}
          </span>
        </div>
        <span
          role="status"
          aria-live="polite"
          className={cn(
            'text-[0.75rem] font-semibold uppercase tracking-[0.12em]',
            isDone || isActive ? 'text-[#C87533]' : 'text-[#B5B5B5]'
          )}
        >
          {stateLabel}
        </span>
      </div>

      {formRating <= 2 && (
        <div className="mb-3 p-3 bg-[#0E0F10] border border-[#C87533]/50 rounded-[12px] flex items-center gap-2">
          <AlertCircle className="text-[#C87533] shrink-0" size={16} aria-hidden="true" />
          <div className="text-[0.8125rem] font-medium text-[#F2F2F0]">
            Form tip: Focus on scapular position and bar path before your next set.
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <div>
          <span
            role="timer"
            aria-live="off"
            aria-label={`${stateLabel}, ${formatTime(timeLeft)} remaining`}
            className={cn(
              'text-[1.375rem] font-semibold tracking-[-0.02em] tabular-nums leading-none block',
              isDone ? 'text-[#C87533]' : 'text-[#F2F2F0]'
            )}
          >
            {formatTime(timeLeft)}
          </span>
          <span className="text-[0.8125rem] text-[#B5B5B5] mt-1 block tabular-nums">
            {isDone ? 'Ready for next set' : `Target ${formatTime(adjustedDuration)}`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isDone && (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                addTime(15);
              }}
              className={cn(
                'h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] tabular-nums',
                FOCUS_RING
              )}
            >
              +15s
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              haptics.light();
              toggleTimer();
            }}
            aria-label={isActive ? 'Pause rest timer' : 'Resume rest timer'}
            className={cn(
              'h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center gap-2 text-[0.9375rem] font-medium text-[#F2F2F0]',
              FOCUS_RING
            )}
          >
            {isActive ? <Pause size={16} /> : <Play size={16} />}
            <span>{isActive ? 'Pause' : 'Resume'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              stopTimer();
            }}
            aria-label="Skip rest timer"
            className={cn(
              'w-[48px] h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0]',
              FOCUS_RING
            )}
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};
