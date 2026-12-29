import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Dumbbell, X } from 'lucide-react';
import { Exercise } from '../types';
import { MuscleRecoveryState } from '../lib/muscleStatus';
import {
  getExercisesTargetingSubMuscle,
  SubMuscleStatus,
} from '../lib/subMuscles';
import { EXERCISE_MEDIA } from '../lib/exerciseMedia';
import { cn } from '../lib/utils';

interface MuscleDetailSheetProps {
  subMuscleStatus: SubMuscleStatus;
  allExercises: Exercise[];
  customAssets: Record<string, { customAnatomyImage?: string }>;
  disableEscapeClose?: boolean;
  onClose: () => void;
  onSelectExercise: (exercise: Exercise) => void;
}

const STATUS_BADGE_CLASSES: Record<
  MuscleRecoveryState,
  { dotClass: string; textClass: string }
> = {
  trained: {
    dotClass: 'bg-[#C87533] border-[#C87533]',
    textClass: 'text-[#F2F2F0]',
  },
  recovering: {
    dotClass: 'bg-[#C87533]/40 border-[#C87533]',
    textClass: 'text-[#F2F2F0]',
  },
  rested: {
    dotClass: 'bg-transparent border-[#9A9DA3]',
    textClass: 'text-[#F2F2F0]',
  },
  'no-data': {
    dotClass: 'bg-[#9A9DA3]/40 border-[#9A9DA3]',
    textClass: 'text-[#B5B5B5]',
  },
};

function formatLastTrained(timestamp: number | null): { primary: string; secondary: string } {
  if (timestamp === null || !Number.isFinite(timestamp)) {
    return { primary: '—', secondary: 'Not logged yet' };
  }

  const diffMs = Math.max(0, Date.now() - timestamp);
  const diffHours = diffMs / (1000 * 60 * 60);
  const dateObj = new Date(timestamp);

  let relativeText: string;
  if (diffHours < 1) {
    const mins = Math.max(1, Math.round(diffMs / 60000));
    relativeText = `${mins}m ago`;
  } else if (diffHours < 24) {
    relativeText = `${Math.round(diffHours)}h ago`;
  } else {
    const days = Math.floor(diffHours / 24);
    relativeText = `${days}d ago`;
  }

  const dateText = dateObj.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
  const timeText = dateObj.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    primary: relativeText,
    secondary: `${dateText} · ${timeText}`,
  };
}

export const MuscleDetailSheet: React.FC<MuscleDetailSheetProps> = ({
  subMuscleStatus,
  allExercises,
  customAssets,
  disableEscapeClose = false,
  onClose,
  onSelectExercise,
}) => {
  useEffect(() => {
    if (disableEscapeClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disableEscapeClose, onClose]);

  const targetingExercises = useMemo(
    () => getExercisesTargetingSubMuscle(subMuscleStatus.subId, allExercises),
    [subMuscleStatus.subId, allExercises]
  );

  const loggedSetsByExerciseId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of subMuscleStatus.primaryExercises) {
      map.set(item.exerciseId, (map.get(item.exerciseId) || 0) + item.sets);
    }
    for (const item of subMuscleStatus.secondaryExercises) {
      if (!map.has(item.exerciseId)) {
        map.set(item.exerciseId, item.sets);
      }
    }
    return map;
  }, [subMuscleStatus.primaryExercises, subMuscleStatus.secondaryExercises]);

  if (typeof document === 'undefined') return null;

  const showSecondaryBadge =
    subMuscleStatus.status !== 'trained' &&
    subMuscleStatus.status !== 'recovering' &&
    subMuscleStatus.isSecondaryActive;

  const badgeStyle = showSecondaryBadge
    ? { dotClass: 'bg-[#9A9DA3]/30 border-[#9A9DA3]', textClass: 'text-[#F2F2F0]' }
    : STATUS_BADGE_CLASSES[subMuscleStatus.status];
  const badgeLabel = showSecondaryBadge
    ? 'Secondary'
    : `${subMuscleStatus.statusLabel} · ${subMuscleStatus.displayValue}`;

  const lastTrained = formatLastTrained(subMuscleStatus.lastTrainedAt);
  const loggedExercises = [
    ...subMuscleStatus.primaryExercises,
    ...subMuscleStatus.secondaryExercises,
  ];
  const loggedSummaryLine =
    loggedExercises.length === 0
      ? 'Logged: 0 exercises for this sub-muscle yet'
      : `Logged: ${loggedExercises.length} ${loggedExercises.length === 1 ? 'exercise' : 'exercises'} (${loggedExercises
          .map((e) => `${e.name} ${e.sets}s`)
          .join(', ')})`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${subMuscleStatus.label} details`}
      className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-black/75 animate-backdrop-fade"
      />

      <div className="relative w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] max-h-[82vh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-sheet-slide-up">
        <div className="px-4 pt-2.5 pb-3 border-b border-[#26282C] shrink-0">
          <div className="w-10 h-1 bg-[#26282C] rounded-[2px] mx-auto mb-2 sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight">
                  {subMuscleStatus.label}
                </h2>
                <span className="inline-flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium">
                  <span
                    className={cn('w-2.5 h-2.5 rounded-full border shrink-0', badgeStyle.dotClass)}
                    aria-hidden="true"
                  />
                  <span className={badgeStyle.textClass}>{badgeLabel}</span>
                </span>
              </div>
              <p className="text-[0.75rem] text-[#B5B5B5] mt-1">
                Primary fills full · secondary shows lighter violet
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close muscle details"
              className="w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#F2F2F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87533] shrink-0"
            >
              <X size={20} />
            </button>
          </div>

          <div className="grid grid-cols-2 divide-x divide-[#26282C] border-t border-[#26282C] mt-2.5 pt-2.5">
            <div className="pr-3">
              <div className="text-[0.75rem] font-medium text-[#B5B5B5]">Last trained</div>
              <div
                className={cn(
                  'text-[1.0625rem] font-semibold mt-0.5 tabular-nums',
                  subMuscleStatus.status === 'no-data' ? 'text-[#B5B5B5]' : 'text-[#F2F2F0]'
                )}
              >
                {lastTrained.primary}
              </div>
              <div className="text-[0.75rem] text-[#B5B5B5] mt-0.5 tabular-nums">
                {lastTrained.secondary}
              </div>
            </div>
            <div className="pl-3">
              <div className="text-[0.75rem] font-medium text-[#B5B5B5]">Weekly sets</div>
              <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] mt-0.5 tabular-nums">
                {subMuscleStatus.weeklySets}
              </div>
              <div className="text-[0.75rem] text-[#B5B5B5] mt-0.5 tabular-nums">
                Mon–Sun primary
                {subMuscleStatus.secondaryWeeklySets > 0
                  ? ` · +${subMuscleStatus.secondaryWeeklySets} secondary`
                  : ''}
              </div>
            </div>
          </div>

          <p className="text-[0.75rem] text-[#B5B5B5] border-t border-[#26282C] mt-2 pt-1.5 truncate tabular-nums">
            {loggedSummaryLine}
          </p>
        </div>

        <div className="px-4 pt-3 pb-2 shrink-0 flex items-center justify-between gap-2">
          <h3 className="text-[0.8125rem] font-semibold text-[#F2F2F0] truncate">
            Exercises targeting {subMuscleStatus.label} ({targetingExercises.length})
          </h3>
          {targetingExercises.length > 0 && (
            <span className="text-[0.75rem] text-[#B5B5B5] shrink-0">Tap to open</span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#26282C] border-t border-[#26282C] no-scrollbar">
          {targetingExercises.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">
                No catalogue exercises target {subMuscleStatus.label} yet
              </p>
              <p className="text-[0.75rem] text-[#B5B5B5] mt-1">
                Create a custom exercise in the Library tab to map it here.
              </p>
            </div>
          ) : (
            targetingExercises.map(({ exercise, role }) => {
              const customImg =
                customAssets[exercise.id]?.customAnatomyImage || exercise.customAnatomyImage;
              const thumbSrc = customImg || EXERCISE_MEDIA[exercise.id]?.muscleImage;
              const loggedSets = loggedSetsByExerciseId.get(exercise.id);

              return (
                <button
                  key={exercise.id}
                  type="button"
                  onClick={() => onSelectExercise(exercise)}
                  className="w-full min-h-[56px] max-h-[64px] py-2 px-4 hover:bg-[#0E0F10]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C87533] flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-[40px] h-[40px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-hidden shrink-0 flex items-center justify-center">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-[40px] h-[40px] object-cover"
                        />
                      ) : (
                        <Dumbbell
                          size={18}
                          className={exercise.isCustom ? 'text-[#C87533]' : 'text-[#B5B5B5]'}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate">
                          {exercise.name}
                        </span>
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full border text-[0.75rem] font-medium leading-none shrink-0',
                            role === 'primary'
                              ? 'bg-[#C87533]/15 border-[#C87533]/50 text-[#C87533]'
                              : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5]'
                          )}
                        >
                          {role === 'primary' ? 'Primary' : 'Secondary'}
                        </span>
                        {exercise.isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533] leading-none shrink-0">
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="text-[0.8125rem] text-[#B5B5B5] mt-0.5 leading-tight truncate tabular-nums">
                        {exercise.equipment} · {exercise.difficulty}
                        {typeof loggedSets === 'number' && loggedSets > 0
                          ? ` · ${loggedSets} ${loggedSets === 1 ? 'set' : 'sets'} logged`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-[#B5B5B5] shrink-0" aria-hidden="true" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
