import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';
import { Exercise } from '../types';
import { MuscleRecoveryState } from '../lib/muscleStatus';
import {
  getExercisesTargetingSubMuscle,
  SubMuscleStatus,
} from '../lib/subMuscles';
import { getExerciseMediaBadge } from '../lib/exerciseMedia';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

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
    dotClass: 'bg-[#C87533] border-[#E8964F]',
    textClass: 'text-[#F2F2F0]',
  },
  recovering: {
    dotClass: 'bg-[#C87533]/40 border-[#E8964F]',
    textClass: 'text-[#F2F2F0]',
  },
  rested: {
    dotClass: 'bg-transparent border-[#AEB4BD]',
    textClass: 'text-[#F2F2F0]',
  },
  'no-data': {
    dotClass: 'bg-[#AEB4BD]/40 border-[#AEB4BD]',
    textClass: 'text-[#AEB4BD]',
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
    ? { dotClass: 'bg-[#AEB4BD]/30 border-[#AEB4BD]', textClass: 'text-[#F2F2F0]' }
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
      className="fixed inset-0 z-[250] flex items-end lg:items-center justify-center lg:justify-end lg:pr-8 lg:pb-16 pointer-events-none"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-black/15 lg:bg-transparent pointer-events-auto animate-backdrop-fade"
      />

      <div className={cn(UI_TOKENS.sheet, 'pointer-events-auto relative w-full max-w-md lg:max-w-[390px] max-h-[44vh] lg:max-h-[78vh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-sheet-slide-up')}>
        <div className="px-3.5 sm:px-4 pt-2 sm:pt-2.5 pb-2.5 sm:pb-3 border-b border-white/[0.12] shrink-0">
          <div className={cn(UI_TOKENS.sheetHandle, 'mt-0 mb-1.5 sm:mb-2 sm:hidden')} aria-hidden="true" />
          <div className="flex items-start justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-[15px] sm:text-[17px] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight">
                  {subMuscleStatus.label}
                </h2>
                <span className="inline-flex items-center gap-1.5 h-[26px] sm:h-[32px] px-2.5 sm:px-3 rounded-full glass-lite text-[12px] sm:text-[13px] font-medium">
                  <span
                    className={cn('w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border shrink-0', badgeStyle.dotClass)}
                    aria-hidden="true"
                  />
                  <span className={badgeStyle.textClass}>{badgeLabel}</span>
                </span>
              </div>
              <p className="text-[12px] text-[#AEB4BD] mt-1 leading-snug">
                Primary fills full · secondary shows lighter violet
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close muscle details"
              className={cn(UI_TOKENS.iconCircleNested, 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8964F] shrink-0')}
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-2 divide-x divide-white/[0.12] border-t border-white/[0.12] mt-2 sm:mt-2.5 pt-2 sm:pt-2.5">
            <div className="pr-3">
              <div className="text-[12px] font-medium text-[#AEB4BD]">Last trained</div>
              <div
                className={cn(
                  'text-[15px] sm:text-[17px] font-semibold mt-0.5 tabular-nums',
                  subMuscleStatus.status === 'no-data' ? 'text-[#AEB4BD]' : 'text-[#F2F2F0]'
                )}
              >
                {lastTrained.primary}
              </div>
              <div className="text-[12px] text-[#AEB4BD] mt-0.5 tabular-nums">
                {lastTrained.secondary}
              </div>
            </div>
            <div className="pl-3">
              <div className="text-[12px] font-medium text-[#AEB4BD]">Weekly sets</div>
              <div className="text-[15px] sm:text-[17px] font-semibold text-[#F2F2F0] mt-0.5 tabular-nums">
                {subMuscleStatus.weeklySets}
              </div>
              <div className="text-[12px] text-[#AEB4BD] mt-0.5 tabular-nums">
                Mon–Sun primary
                {subMuscleStatus.secondaryWeeklySets > 0
                  ? ` · +${subMuscleStatus.secondaryWeeklySets} secondary`
                  : ''}
              </div>
            </div>
          </div>

          <p className="text-[0.75rem] text-[#AEB4BD] border-t border-white/[0.12] mt-2 pt-1.5 truncate tabular-nums">
            {loggedSummaryLine}
          </p>
        </div>

        <div className="px-4 pt-3 pb-2 shrink-0 flex items-center justify-between gap-2">
          <h3 className="text-[0.8125rem] font-semibold text-[#F2F2F0] truncate">
            Exercises targeting {subMuscleStatus.label} ({targetingExercises.length})
          </h3>
          {targetingExercises.length > 0 && (
            <span className="text-[0.75rem] text-[#AEB4BD] shrink-0">Tap to open</span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-white/[0.12] border-t border-white/[0.12] no-scrollbar">
          {targetingExercises.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">
                No catalogue exercises target {subMuscleStatus.label} yet
              </p>
              <p className="text-[0.75rem] text-[#AEB4BD] mt-1">
                Create a custom exercise in the Library tab to map it here.
              </p>
            </div>
          ) : (
            targetingExercises.map(({ exercise, role }) => {
              const customImg =
                customAssets[exercise.id]?.customAnatomyImage || exercise.customAnatomyImage;
              const loggedSets = loggedSetsByExerciseId.get(exercise.id);
              const mediaBadge = getExerciseMediaBadge(exercise.id);

              return (
                <button
                  key={exercise.id}
                  type="button"
                  onClick={() => onSelectExercise(exercise)}
                  className="w-full min-h-[56px] sm:min-h-[76px] py-2 sm:py-2.5 px-3.5 sm:px-4 hover:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E8964F] flex items-center justify-between gap-2.5 sm:gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <ExerciseThumbnail exercise={exercise} customImage={customImg} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[14px] sm:text-[15px] font-medium text-[#F2F2F0] leading-tight truncate">
                          {exercise.name}
                        </span>
                        <span
                          className={cn(
                            'px-1.5 sm:px-2 py-0.5 rounded-full border text-[11px] sm:text-[12px] font-medium leading-none shrink-0',
                            role === 'primary'
                              ? 'bg-[#C87533]/18 border-[#E8964F]/45 text-[#E8964F]'
                              : 'bg-white/[0.06] border-white/[0.14] text-[#AEB4BD]'
                          )}
                        >
                          {role === 'primary' ? 'Primary' : 'Secondary'}
                        </span>
                        {exercise.isCustom && (
                          <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.14] text-[11px] sm:text-[12px] font-semibold text-[#E8964F] leading-none shrink-0">
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] sm:text-[13px] text-[#AEB4BD] mt-0.5 leading-tight truncate tabular-nums">
                        {exercise.equipment} · {exercise.difficulty}
                        {typeof loggedSets === 'number' && loggedSets > 0
                          ? ` · ${loggedSets} ${loggedSets === 1 ? 'set' : 'sets'} logged`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full border text-[12px] font-semibold leading-tight shrink-0',
                        mediaBadge === 'Video'
                          ? 'bg-[#C87533]/18 border-[#E8964F]/45 text-[#E8964F]'
                          : 'bg-white/[0.06] border-white/[0.14] text-[#AEB4BD]'
                      )}
                    >
                      {mediaBadge}
                    </span>
                    <ChevronRight size={16} className="text-[#AEB4BD] shrink-0" aria-hidden="true" />
                  </div>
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
