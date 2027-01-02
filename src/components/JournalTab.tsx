import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { dbService } from '../lib/db';
import { WorkoutLog, NutrientEntry } from '../types';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Coffee,
  Clock,
  Check,
  Pencil,
  StickyNote,
  Share2,
  Trash2,
  Dumbbell,
  Play,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { resolveExerciseName } from '../lib/customExercises';
import {
  RPE_VALUES,
  WORKOUT_NOTE_MAX_LENGTH,
  EXERCISE_NOTE_MAX_LENGTH,
  computeMacroTotals,
  getSupersetGroupLabels,
  normalizeRpe,
  sanitizeWorkoutLog,
} from '../lib/validators';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isToday,
  isYesterday,
  addMonths,
  subMonths,
} from 'date-fns';
import { haptics } from '../lib/haptics';
import { historyService } from '../services/historyService';
import { getLoggedRestDays, setLoggedRestDay, toLocalDateKey } from '../lib/splitTemplates';
import { useToast } from '../contexts/ToastContext';
import { ShareWorkoutModal } from './ShareWorkoutModal';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { deriveWorkoutMetrics } from '../services/analyticsService';
import { filterValidLoggedSets } from '../lib/calculations';

type HistoryViewMode = 'day' | 'all';

function formatDurationLabel(sec?: number): string | null {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return null;
  if (sec < 60) return `${Math.round(sec)}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

function getWorkoutMetrics(workout: WorkoutLog) {
  const m = deriveWorkoutMetrics(workout);
  return {
    exerciseCount: m.exerciseCount,
    setCount: m.setCount,
    totalVolume: m.totalVolume,
    durationLabel: formatDurationLabel(workout.duration),
    rpe: m.effectiveRpe,
  };
}

function formatDateGroupLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEE, MMM d');
}

export const JournalTab: React.FC<{ onTabChange?: (tab: string) => void }> = ({ onTabChange }) => {
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState<HistoryViewMode>('day');
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const [selectedWorkouts, setSelectedWorkouts] = useState<WorkoutLog[]>([]);
  const [nutrientEntries, setNutrientEntries] = useState<NutrientEntry[]>([]);
  const [pumpImage, setPumpImage] = useState<string | null>(null);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutLog | null>(null);
  const [shareWorkout, setShareWorkout] = useState<WorkoutLog | null>(null);
  const [workoutToDelete, setWorkoutToDelete] = useState<WorkoutLog | null>(null);
  const [isDeletingWorkout, setIsDeletingWorkout] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [loggedRestDays, setLoggedRestDays] = useState<string[]>(getLoggedRestDays);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const monthStart = startOfMonth(viewDate);
  const startDayOffset = (monthStart.getDay() + 6) % 7;
  const timelineDays = eachDayOfInterval({
    start: monthStart,
    end: endOfMonth(viewDate),
  });

  const loadAllWorkouts = useCallback(async () => {
    const allWorkouts = await dbService.getWorkouts();
    allWorkouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setWorkouts(allWorkouts);
  }, []);

  const fetchDataForDate = useCallback(async (dateObj: Date) => {
    const dateStr = toLocalDateKey(dateObj);
    const dayWorkouts = await historyService.getWorkoutsForDate(dateObj);
    setSelectedWorkouts(dayWorkouts);

    const allNutrition = await dbService.getNutrientEntries();
    const dayNutrition = allNutrition.filter((entry) => {
      if (entry.date) return entry.date === dateStr;
      if (entry.timestamp) return toLocalDateKey(new Date(entry.timestamp)) === dateStr;
      return false;
    });
    setNutrientEntries(dayNutrition);

    const image = await dbService.getPumpImage(dateStr);
    setPumpImage(image);
    setLoggedRestDays(getLoggedRestDays());
  }, []);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        setLoadError(false);
        await loadAllWorkouts();
      } catch {
        if (mounted) setLoadError(true);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, [loadAllWorkouts]);

  useEffect(() => {
    fetchDataForDate(selectedDate);
    const handleDataChanged = () => {
      loadAllWorkouts();
      fetchDataForDate(selectedDate);
    };
    window.addEventListener('sculptr-data-changed', handleDataChanged);
    return () => window.removeEventListener('sculptr-data-changed', handleDataChanged);
  }, [selectedDate, loadAllWorkouts, fetchDataForDate]);

  const handleDateClick = (day: Date) => {
    haptics.light();
    setSelectedDate(day);
    const element = scrollRef.current?.querySelector(`[data-date="${day.toISOString()}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const startEditingWorkout = (workout: WorkoutLog) => {
    haptics.light();
    setEditingWorkout(JSON.parse(JSON.stringify(workout)) as WorkoutLog);
  };

  const handleSaveEditedWorkout = async () => {
    if (!editingWorkout) return;
    setIsSavingEdit(true);
    try {
      const sanitized = sanitizeWorkoutLog(editingWorkout);
      await dbService.saveWorkout(sanitized);
      setWorkouts((prev) => prev.map((w) => (w.id === sanitized.id ? sanitized : w)));
      setSelectedWorkouts((prev) => prev.map((w) => (w.id === sanitized.id ? sanitized : w)));
      setEditingWorkout(null);
      haptics.success();
      showToast('Workout updated', 'success');
    } catch {
      showToast('Could not save workout changes', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDeleteWorkout = async () => {
    if (!workoutToDelete || isDeletingWorkout) return;
    const targetId = workoutToDelete.id;
    setIsDeletingWorkout(true);
    try {
      await dbService.deleteWorkout(targetId);
      setWorkouts((prev) => prev.filter((w) => w.id !== targetId));
      setSelectedWorkouts((prev) => prev.filter((w) => w.id !== targetId));
      if (expandedWorkoutId === targetId) setExpandedWorkoutId(null);
      if (editingWorkout?.id === targetId) setEditingWorkout(null);
      if (shareWorkout?.id === targetId) setShareWorkout(null);
      setWorkoutToDelete(null);
      haptics.success();
      showToast('Workout deleted', 'success');
    } catch {
      showToast('Could not delete workout', 'error');
    } finally {
      setIsDeletingWorkout(false);
    }
  };

  const groupedWorkouts = useMemo(() => {
    const groups: { key: string; label: string; items: WorkoutLog[] }[] = [];
    const map = new Map<string, WorkoutLog[]>();
    for (const w of workouts) {
      const d = new Date(w.date);
      const key = toLocalDateKey(d);
      const list = map.get(key);
      if (list) list.push(w);
      else {
        const next = [w];
        map.set(key, next);
        groups.push({ key, label: formatDateGroupLabel(d), items: next });
      }
    }
    return groups;
  }, [workouts]);

  const macroTotals = computeMacroTotals(nutrientEntries);
  const totalCalories = macroTotals.calories;
  const totalProtein = macroTotals.protein;

  const renderWorkoutCard = (workout: WorkoutLog) => {
    const isExpanded = expandedWorkoutId === workout.id;
    const isEditingThis = editingWorkout?.id === workout.id;
    const activeWorkout = isEditingThis && editingWorkout ? editingWorkout : workout;
    const metrics = getWorkoutMetrics(workout);
    const supersetLabels = getSupersetGroupLabels(activeWorkout.exercises);

    return (
      <div
        key={workout.id}
        className={cn(UI_TOKENS.cardLite, 'overflow-hidden')}
      >
        <button
          type="button"
          onClick={() => {
            haptics.light();
            setExpandedWorkoutId(isExpanded ? null : workout.id);
            if (isEditingThis && isExpanded) {
              setEditingWorkout(null);
            }
          }}
          aria-expanded={isExpanded}
          className="w-full p-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <div className="flex justify-between items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[0.75rem] text-[#AEB4BD] tabular-nums">
                <span>{format(new Date(workout.date || selectedDate), 'HH:mm')}</span>
                {metrics.durationLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{metrics.durationLabel}</span>
                  </>
                )}
              </div>
              <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] break-words leading-tight mt-0.5">
                {workout.name || workout.type || 'Workout'}
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right tabular-nums">
                <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-none block">
                  {metrics.totalVolume.toLocaleString()} kg
                </span>
                <span className="text-[0.75rem] text-[#AEB4BD] block mt-0.5">Total volume</span>
              </div>
              {isExpanded ? (
                <ChevronUp size={18} className="text-[#AEB4BD] shrink-0" />
              ) : (
                <ChevronDown size={18} className="text-[#AEB4BD] shrink-0" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[0.75rem] text-[#AEB4BD] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Activity size={12} className="shrink-0" />
              {metrics.exerciseCount} {metrics.exerciseCount === 1 ? 'exercise' : 'exercises'}
            </span>
            <span>{metrics.setCount} {metrics.setCount === 1 ? 'set' : 'sets'}</span>
            {metrics.rpe !== null && (
              <span className="text-[#E8964F] font-medium">RPE {metrics.rpe}</span>
            )}
          </div>
        </button>

        {isExpanded && (
          <div className="p-4 border-t border-white/[0.12] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.75rem] font-medium text-[#AEB4BD]">Session details</span>
              {!isEditingThis && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setShareWorkout(workout);
                    }}
                    aria-label="Share workout summary"
                    className={cn(UI_TOKENS.secondaryBtnNested, 'px-3 text-[0.9375rem] whitespace-nowrap')}
                  >
                    <Share2 size={16} className="text-[#E8964F]" />
                    Share
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditingWorkout(workout)}
                    aria-label="Edit notes and RPE"
                    className={cn(UI_TOKENS.secondaryBtnNested, 'px-3 text-[0.9375rem] text-[#E8964F] whitespace-nowrap')}
                  >
                    <Pencil size={16} />
                    Edit notes &amp; RPE
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setWorkoutToDelete(workout);
                    }}
                    aria-label="Delete workout"
                    className={cn(UI_TOKENS.secondaryBtnNested, 'px-3 text-[0.9375rem] text-[#E8964F] border-[#E8964F]/45 whitespace-nowrap')}
                  >
                    <Trash2 size={16} />
                    Delete workout
                  </button>
                </div>
              )}
            </div>

            {isEditingThis && editingWorkout ? (
              <div className="space-y-2 p-3 rounded-[16px] glass-dense">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`journal-workout-note-${workout.id}`}
                    className="text-[0.75rem] font-medium text-[#AEB4BD]"
                  >
                    Workout note
                  </label>
                  <span className="text-[0.75rem] text-[#AEB4BD] tabular-nums">
                    {(editingWorkout.notes || '').length}/{WORKOUT_NOTE_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id={`journal-workout-note-${workout.id}`}
                  rows={2}
                  maxLength={WORKOUT_NOTE_MAX_LENGTH}
                  value={editingWorkout.notes || ''}
                  onChange={(e) =>
                    setEditingWorkout({
                      ...editingWorkout,
                      notes: e.target.value.slice(0, WORKOUT_NOTE_MAX_LENGTH),
                    })
                  }
                  placeholder="Add session note (sleep, energy, pacing...)"
                  className="w-full p-3 rounded-[16px] glass-input-opaque focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#AEB4BD] resize-none"
                />
              </div>
            ) : (
              workout.notes && (
                <div className="flex items-start gap-2 text-[0.8125rem] text-[#AEB4BD]">
                  <StickyNote size={14} className="text-[#E8964F] shrink-0 mt-0.5" />
                  <p className="text-[#F2F2F0] break-words leading-relaxed">{workout.notes}</p>
                </div>
              )
            )}

            <div className="divide-y divide-white/[0.12] border-t border-white/[0.12]">
              {activeWorkout.exercises.map((ex, i) => {
                const groupLabel = ex.supersetGroupId ? supersetLabels[ex.supersetGroupId] : undefined;
                const validSets = filterValidLoggedSets(ex.sets);
                return (
                  <div
                    key={`${ex.exerciseId}-${i}`}
                    className={cn(
                      'py-3 last:pb-0 space-y-2',
                      groupLabel && 'pl-3 border-l-[3px] border-l-[#C87533]'
                    )}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0 flex-1">
                        {groupLabel && (
                          <span className="inline-block text-[0.75rem] font-semibold text-[#E8964F] mb-0.5">
                            {groupLabel}
                          </span>
                        )}
                        <span className="text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight break-words">
                          {resolveExerciseName(ex.exerciseId, ex.exerciseName)}
                        </span>
                        <span className="text-[0.75rem] text-[#AEB4BD] tabular-nums">
                          Target: {ex.targetWeight} kg × {ex.targetReps}
                        </span>
                      </div>
                      <span className="text-[0.75rem] font-semibold text-[#E8964F] tabular-nums shrink-0">
                        {validSets.length} {validSets.length === 1 ? 'set' : 'sets'}
                      </span>
                    </div>

                    {isEditingThis && editingWorkout ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          maxLength={EXERCISE_NOTE_MAX_LENGTH}
                          value={ex.notes || ''}
                          onChange={(e) => {
                            const next = [...editingWorkout.exercises];
                            next[i] = {
                              ...next[i],
                              notes: e.target.value.slice(0, EXERCISE_NOTE_MAX_LENGTH),
                            };
                            setEditingWorkout({ ...editingWorkout, exercises: next });
                          }}
                          aria-label={`Note for ${resolveExerciseName(ex.exerciseId, ex.exerciseName)}`}
                          placeholder="Exercise note (optional, max 300 chars)"
                          className={cn(UI_TOKENS.inputOpaque, 'w-full')}
                        />
                      </div>
                    ) : (
                      ex.notes && <p className="text-[0.75rem] text-[#AEB4BD] break-words">{ex.notes}</p>
                    )}

                    {validSets.length > 0 && (
                      <div className="space-y-1">
                        {validSets.map((s, sIdx) => (
                          <div key={sIdx} className="flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums">
                            <span className="text-[#AEB4BD]">
                              Set {sIdx + 1}:{' '}
                              <span className="text-[#F2F2F0] font-medium">
                                {s.weight} kg × {s.reps}
                              </span>
                            </span>
                            {isEditingThis && editingWorkout ? (
                              <select
                                aria-label={`RPE for Set ${sIdx + 1}`}
                                value={typeof s.rpe === 'number' ? String(s.rpe) : ''}
                                onChange={(e) => {
                                  const val = normalizeRpe(e.target.value);
                                  const nextExercises = [...editingWorkout.exercises];
                                  const nextSets = [...nextExercises[i].sets];
                                  nextSets[sIdx] = { ...nextSets[sIdx], rpe: val };
                                  nextExercises[i] = { ...nextExercises[i], sets: nextSets };
                                  setEditingWorkout({ ...editingWorkout, exercises: nextExercises });
                                }}
                                className="h-[48px] min-w-[84px] px-2.5 rounded-[16px] glass-input-opaque text-[0.9375rem] font-medium text-[#E8964F] focus:outline-none"
                              >
                                <option value="">No RPE</option>
                                {RPE_VALUES.map((val) => (
                                  <option key={val} value={String(val)}>
                                    RPE {val}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              typeof s.rpe === 'number' && (
                                <span className="px-2 py-0.5 rounded-full glass-lite text-[0.75rem] font-semibold text-[#E8964F]">
                                  RPE {s.rpe}
                                </span>
                              )
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {isEditingThis && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingWorkout(null)}
                  className={UI_TOKENS.secondaryBtnNested}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={handleSaveEditedWorkout}
                  className={UI_TOKENS.primaryBtn}
                >
                  {isSavingEdit ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cn(UI_TOKENS.pageShell, 'no-scrollbar')}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.75rem] font-normal text-[#AEB4BD] tabular-nums">
          {workouts.length} {workouts.length === 1 ? 'workout' : 'workouts'} saved
        </p>

        <div
          role="tablist"
          aria-label="History view"
          className={UI_TOKENS.glassSegmentBar}
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'day'}
            onClick={() => {
              haptics.light();
              setViewMode('day');
            }}
            className={cn(
              'min-h-[36px] h-[36px] sm:min-h-[44px] sm:h-[44px] min-w-[50px] px-3.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center cursor-pointer glass-press',
              UI_TOKENS.hitY,
              viewMode === 'day'
                ? 'glass-primary-cta rounded-full !text-[#0E0F10]'
                : 'bg-transparent text-[#AEB4BD] hover:text-[#F2F2F0]'
            )}
          >
            Day
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'all'}
            onClick={() => {
              haptics.light();
              setViewMode('all');
            }}
            className={cn(
              'min-h-[36px] h-[36px] sm:min-h-[44px] sm:h-[44px] min-w-[50px] px-3.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center cursor-pointer glass-press',
              UI_TOKENS.hitY,
              viewMode === 'all'
                ? 'glass-primary-cta rounded-full !text-[#0E0F10]'
                : 'bg-transparent text-[#AEB4BD] hover:text-[#F2F2F0]'
            )}
          >
            All
          </button>
        </div>
      </div>

      {viewMode === 'all' ? (
        <div className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start lg:space-y-0">
          {!isLoading && groupedWorkouts.length > 0 && (
            <aside className={cn(UI_TOKENS.card, 'p-4 space-y-3 lg:col-span-4 lg:sticky lg:top-[76px] min-w-0')}>
              <div>
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">
                  Training log summary
                </h2>
                <p className="text-[0.8125rem] text-[#AEB4BD] mt-0.5">
                  All recorded sessions grouped by date
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.12] tabular-nums">
                <div>
                  <span className="text-[0.75rem] text-[#AEB4BD] block">Sessions</span>
                  <span className="text-[1.0625rem] font-semibold text-[#F2F2F0]">
                    {workouts.length}
                  </span>
                </div>
                <div>
                  <span className="text-[0.75rem] text-[#AEB4BD] block">Total sets</span>
                  <span className="text-[1.0625rem] font-semibold text-[#E8964F]">
                    {workouts.reduce((acc, w) => acc + getWorkoutMetrics(w).setCount, 0)}
                  </span>
                </div>
              </div>
            </aside>
          )}

          <div className={cn('space-y-3 min-w-0', !isLoading && groupedWorkouts.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12')}>
            {isLoading ? (
              <div aria-busy="true" aria-label="Loading workout logs" className="space-y-3">
                <div className={cn(UI_TOKENS.cardLite, 'h-[72px] skeleton-shimmer')} />
                <div className={cn(UI_TOKENS.cardLite, 'h-[72px] skeleton-shimmer')} />
              </div>
            ) : loadError ? (
              <div role="alert" className={cn(UI_TOKENS.card, 'p-5 flex flex-col items-center text-center gap-3')}>
                <div className="w-10 h-10 rounded-[14px] glass-lite flex items-center justify-center">
                  <AlertCircle size={18} className="text-[#E8964F]" aria-hidden="true" />
                </div>
                <p className="text-[14px] text-[#C9CED6]">Could not load workout logs.</p>
                <button
                  type="button"
                  onClick={async () => {
                    setIsLoading(true);
                    try {
                      setLoadError(false);
                      await loadAllWorkouts();
                    } catch {
                      setLoadError(true);
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  className={cn(UI_TOKENS.primaryBtn, 'px-5')}
                >
                  Retry
                </button>
              </div>
            ) : groupedWorkouts.length === 0 ? (
              <div className={cn(UI_TOKENS.card, 'p-5 flex flex-col items-center text-center gap-3')}>
                <div className="w-11 h-11 rounded-[14px] bg-white/[0.06] border border-white/[0.14] flex items-center justify-center">
                  <Dumbbell size={18} className="text-[#AEB4BD]" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">No workouts yet</h2>
                  <p className="text-[13px] text-[#AEB4BD]">
                    Finish a session to see your history, volume, and notes here.
                  </p>
                </div>
                {onTabChange && (
                  <button
                    type="button"
                    onClick={() => {
                      haptics.medium();
                      onTabChange('training');
                    }}
                    className={cn(UI_TOKENS.primaryBtn, 'px-5')}
                  >
                    <Play size={14} fill="currentColor" aria-hidden="true" />
                    Start a workout
                  </button>
                )}
              </div>
            ) : (
              groupedWorkouts.map((group, gIdx) => (
                <Reveal key={group.key} index={gIdx} className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <h2 className="text-[0.75rem] font-semibold text-[#AEB4BD] uppercase tracking-[0.04em]">
                      {group.label}
                    </h2>
                    <span className="text-[0.75rem] text-[#AEB4BD] tabular-nums">
                      {group.items.length} {group.items.length === 1 ? 'session' : 'sessions'}
                    </span>
                  </div>
                  <div className="space-y-2">{group.items.map(renderWorkoutCard)}</div>
                </Reveal>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start lg:space-y-0">
          <Reveal delay={0} className={cn(UI_TOKENS.card, 'p-4 lg:p-5 space-y-2.5')}>
            <div className="flex items-center justify-between px-0">
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">
                {format(viewDate, 'MMMM yyyy')}
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setViewDate(subMonths(viewDate, 1));
                  }}
                  aria-label="Previous month"
                  className={cn(UI_TOKENS.iconCircleNested, 'text-[#C9CED6] hover:text-[#F2F2F0]')}
                >
                  <ChevronDown className="rotate-90" size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setViewDate(addMonths(viewDate, 1));
                  }}
                  aria-label="Next month"
                  className={cn(UI_TOKENS.iconCircleNested, 'text-[#C9CED6] hover:text-[#F2F2F0]')}
                >
                  <ChevronUp className="rotate-90" size={18} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((wd) => (
                <span key={wd} className="text-[11px] font-medium text-[#AEB4BD] py-1">
                  {wd}
                </span>
              ))}
            </div>

            <div ref={scrollRef} className="grid grid-cols-7 gap-1">
              {Array.from({ length: startDayOffset }).map((_, idx) => (
                <div key={`pad-${idx}`} className="aspect-square min-h-[44px]" aria-hidden="true" />
              ))}
              {timelineDays.map((day, i) => {
                const isSelected = isSameDay(day, selectedDate);
                const hasWorkout = workouts.some((w) => isSameDay(new Date(w.date), day));
                const dayKey = toLocalDateKey(day);
                const isRestLogged = !hasWorkout && loggedRestDays.includes(dayKey);
                const todayStart = new Date();
                todayStart.setHours(0, 0, 0, 0);
                const dayStart = new Date(day);
                dayStart.setHours(0, 0, 0, 0);
                const isFuture = dayStart > todayStart;
                const isTodayDate = isToday(day);

                return (
                  <button
                    key={i}
                    type="button"
                    data-date={day.toISOString()}
                    disabled={isFuture}
                    aria-disabled={isFuture}
                    onClick={() => !isFuture && handleDateClick(day)}
                    className={cn(
                      'aspect-square min-w-[44px] min-h-[44px] w-full flex flex-col items-center justify-center gap-1 transition-colors rounded-[12px]',
                      isSelected
                        ? 'glass-primary-cta font-semibold !text-[#0E0F10]'
                        : isFuture
                        ? 'glass-disabled-readable bg-transparent text-[#8A9099] cursor-not-allowed'
                        : 'bg-transparent text-[#C9CED6] hover:bg-white/[0.08] hover:text-[#F2F2F0] cursor-pointer',
                      isTodayDate && !isSelected && 'ring-[1.5px] ring-[#E8964F] ring-inset text-[#F2F2F0] z-10'
                    )}
                  >
                    <span className="text-[14px] font-semibold tabular-nums leading-none">
                      {format(day, 'd')}
                    </span>
                    <div className="h-1 flex items-center">
                      {hasWorkout && (
                        <div className={cn('w-2 h-1 rounded-full', isSelected ? 'bg-[#0E0F10]' : 'bg-[#E8964F]')} />
                      )}
                      {isRestLogged && (
                        <div className={cn('w-2 h-1 rounded-full', isSelected ? 'bg-[#0E0F10]' : 'bg-[#C9CED6]')} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[0.8125rem] font-semibold text-[#F2F2F0]">
                {formatDateGroupLabel(selectedDate)}
              </h2>
              {!isToday(selectedDate) && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    const today = new Date();
                    setSelectedDate(today);
                    setViewDate(today);
                  }}
                  className="min-h-[44px] min-w-[44px] px-2 text-[0.75rem] font-medium text-[#E8964F] bg-transparent inline-flex items-center justify-center cursor-pointer"
                >
                  Jump to today
                </button>
              )}
            </div>

            {isLoading ? (
              <div aria-busy="true" aria-label="Loading selected day" className={cn(UI_TOKENS.cardLite, 'h-[72px] skeleton-shimmer')} />
            ) : (() => {
              const selectedKey = toLocalDateKey(selectedDate);
              const isRestLogged = loggedRestDays.includes(selectedKey);
              if (selectedWorkouts.length === 0 && isRestLogged) {
                return (
                  <div className={cn(UI_TOKENS.card, 'p-4 flex items-center justify-between gap-3')}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[12px] bg-white/[0.06] border border-white/[0.14] flex items-center justify-center shrink-0">
                        <Check size={16} className="text-[#E8964F]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight">
                          Rest day
                        </h3>
                        <span className="text-[0.75rem] text-[#AEB4BD] block">
                          Recovery logged · streak preserved
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setLoggedRestDays(setLoggedRestDay(selectedKey, false));
                      }}
                      className={cn(
                        UI_TOKENS.chip,
                        'text-[0.8125rem] font-medium text-[#AEB4BD] hover:text-[#F2F2F0] shrink-0'
                      )}
                    >
                      Unmark
                    </button>
                  </div>
                );
              }
              if (selectedWorkouts.length === 0 && nutrientEntries.length === 0 && !pumpImage) {
                return (
                  <div className={cn(UI_TOKENS.card, 'p-4 lg:p-5 space-y-4')}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[12px] bg-white/[0.08] border border-white/[0.14] flex items-center justify-center shrink-0">
                        <Clock size={18} className="text-[#C9CED6]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-[#F2F2F0] block leading-tight">
                          No entries logged
                        </h3>
                        <span className="text-[13px] text-[#AEB4BD] block mt-0.5">
                          Log a workout or mark recovery
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          haptics.medium();
                          setLoggedRestDays(setLoggedRestDay(selectedKey, true));
                        }}
                        className={cn(UI_TOKENS.secondaryBtnNested, 'w-full')}
                      >
                        Rest day
                      </button>
                      {onTabChange && isToday(selectedDate) && (
                        <button
                          type="button"
                          onClick={() => {
                            haptics.medium();
                            onTabChange('training');
                          }}
                          className={cn(UI_TOKENS.primaryBtn, 'w-full')}
                        >
                          <Play size={16} fill="currentColor" />
                          Start a workout
                        </button>
                      )}
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {selectedWorkouts.map((w, idx) => (
              <Reveal key={w.id} index={idx}>
                {renderWorkoutCard(w)}
              </Reveal>
            ))}

            {(nutrientEntries.length > 0 || totalCalories > 0 || totalProtein > 0) && (
              <Reveal delay={0} className={cn(UI_TOKENS.cardDense, 'overflow-hidden')}>
                <div className="grid grid-cols-5 divide-x divide-white/[0.12] text-center">
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#AEB4BD] block">kcal</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {Math.round(totalCalories)}
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#AEB4BD] block">Protein</span>
                    <span className="text-[0.8125rem] font-semibold text-[#E8964F] tabular-nums">
                      {Math.round(totalProtein)}g
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#AEB4BD] block">Carbs</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {macroTotals.carbs.total === null ? '—' : `${macroTotals.carbs.total}g`}
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#AEB4BD] block">Fat</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {macroTotals.fat.total === null ? '—' : `${macroTotals.fat.total}g`}
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#AEB4BD] block">Fibre</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {macroTotals.fibre.total === null ? '—' : `${macroTotals.fibre.total}g`}
                    </span>
                  </div>
                </div>
              </Reveal>
            )}

            {nutrientEntries.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[0.75rem] font-medium text-[#AEB4BD] px-0.5">
                  <Coffee size={13} />
                  <span>Logged food ({nutrientEntries.length})</span>
                </div>
                <div className={cn(UI_TOKENS.card, 'divide-y divide-white/[0.12] overflow-hidden')}>
                  {nutrientEntries.map((entry, i) => (
                    <Reveal
                      key={entry.id || i}
                      index={i}
                      className="min-h-[56px] max-h-[64px] py-2 px-4 flex justify-between items-center gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate block">
                          {entry.foodName}
                        </span>
                        <div className="text-[0.75rem] text-[#AEB4BD] leading-tight mt-0.5 tabular-nums truncate">
                          {entry.quantity ? `${entry.quantity} · ` : ''}
                          C {typeof entry.carbs === 'number' ? `${entry.carbs}g` : '—'} · F{' '}
                          {typeof entry.fat === 'number' ? `${entry.fat}g` : '—'} · Fib{' '}
                          {typeof entry.fibre === 'number' ? `${entry.fibre}g` : '—'}
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0 tabular-nums text-[0.75rem] leading-tight">
                        <span className="text-[#E8964F] font-semibold text-[0.8125rem]">{entry.protein}g P</span>
                        <span className="text-[#AEB4BD] mt-0.5">{entry.calories} kcal</span>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            )}

            {pumpImage && (
              <div className="space-y-2">
                <span className="text-[0.75rem] font-medium text-[#AEB4BD] block px-0.5">Check-in photo</span>
                <div className={cn(UI_TOKENS.card, 'relative overflow-hidden aspect-[4/5]')}>
                  <img
                    src={pumpImage}
                    alt="Check-in photo"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {shareWorkout && (
        <ShareWorkoutModal workout={shareWorkout} onClose={() => setShareWorkout(null)} />
      )}

      {workoutToDelete && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-workout-title"
          aria-describedby="delete-workout-desc"
          className="fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center p-4 animate-backdrop-fade"
          onClick={() => {
            if (!isDeletingWorkout) setWorkoutToDelete(null);
          }}
        >
          <div
            className={cn(UI_TOKENS.dialog, 'w-full max-w-sm p-4 space-y-3 animate-sheet-slide-up')}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={UI_TOKENS.sheetHandle} aria-hidden="true" />
            <div className="space-y-1">
              <h3
                id="delete-workout-title"
                className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]"
              >
                Delete this workout?
              </h3>
              <p id="delete-workout-desc" className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
                This removes it from logs, Home recent, muscle status and progress.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isDeletingWorkout}
                onClick={() => setWorkoutToDelete(null)}
                className={UI_TOKENS.secondaryBtnNested}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingWorkout}
                onClick={handleConfirmDeleteWorkout}
                className={UI_TOKENS.primaryBtn}
              >
                {isDeletingWorkout ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
