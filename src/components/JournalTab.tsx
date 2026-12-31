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
        await loadAllWorkouts();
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
        className="rounded-[16px] overflow-hidden bg-[#17181A] border border-[#26282C]"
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
          className="w-full p-4 text-left"
        >
          <div className="flex justify-between items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[0.75rem] text-[#B5B5B5] tabular-nums">
                <span>{format(new Date(workout.date || selectedDate), 'HH:mm')}</span>
                {metrics.durationLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{metrics.durationLabel}</span>
                  </>
                )}
              </div>
              <h4 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] break-words leading-tight mt-0.5">
                {workout.name || workout.type || 'Workout'}
              </h4>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right tabular-nums">
                <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-none block">
                  {metrics.totalVolume.toLocaleString()} kg
                </span>
                <span className="text-[0.75rem] text-[#B5B5B5] block mt-0.5">Total volume</span>
              </div>
              {isExpanded ? (
                <ChevronUp size={18} className="text-[#B5B5B5] shrink-0" />
              ) : (
                <ChevronDown size={18} className="text-[#B5B5B5] shrink-0" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[0.75rem] text-[#B5B5B5] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Activity size={12} className="shrink-0" />
              {metrics.exerciseCount} {metrics.exerciseCount === 1 ? 'exercise' : 'exercises'}
            </span>
            <span>{metrics.setCount} {metrics.setCount === 1 ? 'set' : 'sets'}</span>
            {metrics.rpe !== null && (
              <span className="text-[#C87533] font-medium">RPE {metrics.rpe}</span>
            )}
          </div>
        </button>

        {isExpanded && (
          <div className="p-4 border-t border-[#26282C] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.75rem] font-medium text-[#B5B5B5]">Session details</span>
              {!isEditingThis && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setShareWorkout(workout);
                    }}
                    aria-label="Share workout summary"
                    className="h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Share2 size={16} className="text-[#C87533]" />
                    Share
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditingWorkout(workout)}
                    aria-label="Edit notes and RPE"
                    className="h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#C87533] inline-flex items-center gap-1.5 whitespace-nowrap"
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
                    className="h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533]/50 text-[0.9375rem] font-medium text-[#C87533] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Trash2 size={16} />
                    Delete workout
                  </button>
                </div>
              )}
            </div>

            {isEditingThis && editingWorkout ? (
              <div className="space-y-2 p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C]">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`journal-workout-note-${workout.id}`}
                    className="text-[0.75rem] font-medium text-[#B5B5B5]"
                  >
                    Workout note
                  </label>
                  <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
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
                  className="w-full p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] resize-none"
                />
              </div>
            ) : (
              workout.notes && (
                <div className="flex items-start gap-2 text-[0.8125rem] text-[#B5B5B5]">
                  <StickyNote size={14} className="text-[#C87533] shrink-0 mt-0.5" />
                  <p className="text-[#F2F2F0] break-words leading-relaxed">{workout.notes}</p>
                </div>
              )
            )}

            <div className="divide-y divide-[#26282C] border-t border-[#26282C]">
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
                          <span className="inline-block text-[0.75rem] font-semibold text-[#C87533] mb-0.5">
                            {groupLabel}
                          </span>
                        )}
                        <span className="text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight break-words">
                          {resolveExerciseName(ex.exerciseId, ex.exerciseName)}
                        </span>
                        <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
                          Target: {ex.targetWeight} kg × {ex.targetReps}
                        </span>
                      </div>
                      <span className="text-[0.75rem] font-semibold text-[#C87533] tabular-nums shrink-0">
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
                          className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5]"
                        />
                      </div>
                    ) : (
                      ex.notes && <p className="text-[0.75rem] text-[#B5B5B5] break-words">{ex.notes}</p>
                    )}

                    {validSets.length > 0 && (
                      <div className="space-y-1">
                        {validSets.map((s, sIdx) => (
                          <div key={sIdx} className="flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums">
                            <span className="text-[#B5B5B5]">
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
                                className="h-[48px] min-w-[84px] px-2.5 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#C87533] focus:border-[#C87533] focus:outline-none"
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
                                <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]">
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
                  className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={handleSaveEditedWorkout}
                  className="h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40"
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
        <p className="text-[0.75rem] font-normal text-[#B5B5B5] tabular-nums">
          {workouts.length} {workouts.length === 1 ? 'workout' : 'workouts'} saved
        </p>

        <div
          role="tablist"
          aria-label="History view"
          className="p-0.5 rounded-full bg-[#17181A] border border-[#26282C] inline-flex items-center shrink-0"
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
              'min-h-[44px] min-w-[50px] px-3.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center',
              viewMode === 'day'
                ? 'bg-[#C87533] text-[#0E0F10]'
                : 'bg-transparent text-[#B5B5B5] hover:text-[#F2F2F0]'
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
              'min-h-[44px] min-w-[50px] px-3.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center',
              viewMode === 'all'
                ? 'bg-[#C87533] text-[#0E0F10]'
                : 'bg-transparent text-[#B5B5B5] hover:text-[#F2F2F0]'
            )}
          >
            All
          </button>
        </div>
      </div>

      {viewMode === 'all' ? (
        <div className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start lg:space-y-0">
          {!isLoading && groupedWorkouts.length > 0 && (
            <aside className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 lg:col-span-4 lg:sticky lg:top-[76px] min-w-0">
              <div>
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">
                  Training log summary
                </h2>
                <p className="text-[0.8125rem] text-[#B5B5B5] mt-0.5">
                  All recorded sessions grouped by date
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#26282C] tabular-nums">
                <div>
                  <span className="text-[0.75rem] text-[#B5B5B5] block">Sessions</span>
                  <span className="text-[1.0625rem] font-semibold text-[#F2F2F0]">
                    {workouts.length}
                  </span>
                </div>
                <div>
                  <span className="text-[0.75rem] text-[#B5B5B5] block">Total sets</span>
                  <span className="text-[1.0625rem] font-semibold text-[#C87533]">
                    {workouts.reduce((acc, w) => acc + getWorkoutMetrics(w).setCount, 0)}
                  </span>
                </div>
              </div>
            </aside>
          )}

          <div className={cn('space-y-3 min-w-0', !isLoading && groupedWorkouts.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12')}>
            {isLoading ? (
              <div className="space-y-3">
                <div className="h-[72px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
                <div className="h-[72px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
              </div>
            ) : groupedWorkouts.length === 0 ? (
              <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col items-center text-center gap-3">
                <div className="w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center">
                  <Dumbbell size={18} className="text-[#B5B5B5]" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">No workouts yet</h2>
                  <p className="text-[0.75rem] text-[#B5B5B5]">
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
                    className="h-[48px] px-5 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Play size={14} fill="currentColor" />
                    Start a workout
                  </button>
                )}
              </div>
            ) : (
              groupedWorkouts.map((group, gIdx) => (
                <Reveal key={group.key} index={gIdx} className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[0.75rem] font-semibold text-[#B5B5B5] uppercase tracking-[0.04em]">
                      {group.label}
                    </span>
                    <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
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
        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start lg:space-y-0">
          <Reveal delay={0} className="bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-2">
            <div className="flex items-center justify-between px-0">
              <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">
                {format(viewDate, 'MMMM yyyy')}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setViewDate(subMonths(viewDate, 1));
                  }}
                  aria-label="Previous month"
                  className="w-[44px] h-[44px] flex items-center justify-center bg-[#0E0F10] border border-[#26282C] rounded-full text-[#B5B5B5] hover:text-[#F2F2F0]"
                >
                  <ChevronDown className="rotate-90" size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setViewDate(addMonths(viewDate, 1));
                  }}
                  aria-label="Next month"
                  className="w-[44px] h-[44px] flex items-center justify-center bg-[#0E0F10] border border-[#26282C] rounded-full text-[#B5B5B5] hover:text-[#F2F2F0]"
                >
                  <ChevronUp className="rotate-90" size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-0 sm:gap-1 text-center">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((wd) => (
                <span key={wd} className="text-[0.75rem] font-medium text-[#B5B5B5]">
                  {wd}
                </span>
              ))}
            </div>

            <div ref={scrollRef} className="grid grid-cols-7 gap-0 sm:gap-1">
              {Array.from({ length: startDayOffset }).map((_, idx) => (
                <div key={`pad-${idx}`} className="min-h-[44px]" aria-hidden="true" />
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
                      'min-w-[44px] min-h-[44px] w-full flex flex-col items-center justify-center gap-1 transition-colors rounded-[12px]',
                      isSelected
                        ? 'bg-[#C87533] text-[#0E0F10]'
                        : isFuture
                        ? 'bg-transparent text-[#B5B5B5]/40 cursor-not-allowed opacity-40'
                        : 'bg-transparent text-[#B5B5B5] hover:bg-[#0E0F10] hover:text-[#F2F2F0]',
                      isTodayDate && 'ring-2 ring-[#F0A35E] ring-offset-2 ring-offset-black z-10'
                    )}
                  >
                    <span className="text-[0.9375rem] font-semibold tabular-nums leading-none">
                      {format(day, 'd')}
                    </span>
                    <div className="h-1 flex items-center">
                      {hasWorkout && (
                        <div className={cn('w-2 h-1 rounded-full', isSelected ? 'bg-[#0E0F10]' : 'bg-[#C87533]')} />
                      )}
                      {isRestLogged && (
                        <div className={cn('w-2 h-1 rounded-full', isSelected ? 'bg-[#0E0F10]' : 'bg-[#9A9DA3]')} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[0.8125rem] font-semibold text-[#F2F2F0]">
                {formatDateGroupLabel(selectedDate)}
              </span>
              {!isToday(selectedDate) && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    const today = new Date();
                    setSelectedDate(today);
                    setViewDate(today);
                  }}
                  className="min-h-[44px] min-w-[44px] px-2 text-[0.75rem] font-medium text-[#C87533] bg-transparent inline-flex items-center justify-center"
                >
                  Jump to today
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="h-[72px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
            ) : (() => {
              const selectedKey = toLocalDateKey(selectedDate);
              const isRestLogged = loggedRestDays.includes(selectedKey);
              if (selectedWorkouts.length === 0 && isRestLogged) {
                return (
                  <div className="p-4 rounded-[16px] bg-[#17181A] border border-[#26282C] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0">
                        <Check size={16} className="text-[#C87533]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight">
                          Rest day
                        </span>
                        <span className="text-[0.75rem] text-[#B5B5B5] block">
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
                        'min-h-[44px] h-[44px] px-3.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] shrink-0 inline-flex items-center justify-center'
                      )}
                    >
                      Unmark
                    </button>
                  </div>
                );
              }
              if (selectedWorkouts.length === 0 && nutrientEntries.length === 0 && !pumpImage) {
                return (
                  <div className="p-4 bg-[#17181A] border border-[#26282C] rounded-[16px] space-y-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0">
                        <Clock size={16} className="text-[#B5B5B5]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight">
                          No entries logged
                        </span>
                        <span className="text-[0.75rem] text-[#B5B5B5] block">
                          Log a workout or mark recovery
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          haptics.medium();
                          setLoggedRestDays(setLoggedRestDay(selectedKey, true));
                        }}
                        className="w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] hover:text-[#F2F2F0] inline-flex items-center justify-center"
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
                          className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <Play size={14} fill="currentColor" />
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
              <Reveal delay={0} className="rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden">
                <div className="grid grid-cols-5 divide-x divide-[#26282C] text-center">
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#B5B5B5] block">kcal</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {Math.round(totalCalories)}
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#B5B5B5] block">Protein</span>
                    <span className="text-[0.8125rem] font-semibold text-[#C87533] tabular-nums">
                      {Math.round(totalProtein)}g
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#B5B5B5] block">Carbs</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {macroTotals.carbs.total === null ? '—' : `${macroTotals.carbs.total}g`}
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#B5B5B5] block">Fat</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {macroTotals.fat.total === null ? '—' : `${macroTotals.fat.total}g`}
                    </span>
                  </div>
                  <div className="py-2.5 px-1">
                    <span className="text-[0.75rem] font-medium text-[#B5B5B5] block">Fibre</span>
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {macroTotals.fibre.total === null ? '—' : `${macroTotals.fibre.total}g`}
                    </span>
                  </div>
                </div>
              </Reveal>
            )}

            {nutrientEntries.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[0.75rem] font-medium text-[#B5B5B5] px-0.5">
                  <Coffee size={13} />
                  <span>Logged food ({nutrientEntries.length})</span>
                </div>
                <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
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
                        <div className="text-[0.75rem] text-[#B5B5B5] leading-tight mt-0.5 tabular-nums truncate">
                          {entry.quantity ? `${entry.quantity} · ` : ''}
                          C {typeof entry.carbs === 'number' ? `${entry.carbs}g` : '—'} · F{' '}
                          {typeof entry.fat === 'number' ? `${entry.fat}g` : '—'} · Fib{' '}
                          {typeof entry.fibre === 'number' ? `${entry.fibre}g` : '—'}
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0 tabular-nums text-[0.75rem] leading-tight">
                        <span className="text-[#C87533] font-semibold text-[0.8125rem]">{entry.protein}g P</span>
                        <span className="text-[#B5B5B5] mt-0.5">{entry.calories} kcal</span>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            )}

            {pumpImage && (
              <div className="space-y-2">
                <span className="text-[0.75rem] font-medium text-[#B5B5B5] block px-0.5">Check-in photo</span>
                <div className="relative overflow-hidden rounded-[16px] border border-[#26282C] aspect-[4/5] bg-[#17181A]">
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
            className="w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 animate-sheet-slide-up"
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
              <p id="delete-workout-desc" className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
                This removes it from logs, Home recent, muscle status and progress.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isDeletingWorkout}
                onClick={() => setWorkoutToDelete(null)}
                className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingWorkout}
                onClick={handleConfirmDeleteWorkout}
                className="h-[48px] rounded-[12px] bg-[#C87533] text-[0.9375rem] font-semibold text-[#0E0F10] disabled:opacity-40"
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
