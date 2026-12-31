import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SHEET_MOTION_PROPS } from '../lib/motion';
import { X, TrendingUp, Zap, ChevronDown, ChevronUp, Play, Calendar, Trash2, Pencil, StickyNote, Share2 } from 'lucide-react';
import { dbService } from '../lib/db';
import { WorkoutLog, ExerciseLog } from '../types';
import { resolveExerciseName } from '../lib/customExercises';
import {
  RPE_VALUES,
  WORKOUT_NOTE_MAX_LENGTH,
  EXERCISE_NOTE_MAX_LENGTH,
  getSupersetGroupLabels,
  normalizeRpe,
  sanitizeWorkoutLog,
} from '../lib/validators';
import { cn } from '../lib/utils';
import { haptics } from '../lib/haptics';
import { useToast } from '../contexts/ToastContext';
import { ShareWorkoutModal } from './ShareWorkoutModal';
import { UI_TOKENS } from '../lib/uiTokens';
import { toLocalDateKey } from '../lib/splitTemplates';
import {
  filterValidLoggedSets,
  isValidLoggedSet,
  parseValidSetReps,
  parseValidSetWeight,
} from '../lib/calculations';

interface HistoryOverlayProps {
  onClose: () => void;
  onLoadSession: (workout: WorkoutLog) => void;
}

export const HistoryOverlay: React.FC<HistoryOverlayProps> = ({ onClose, onLoadSession }) => {
  const { showToast } = useToast();
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutLog | null>(null);
  const [shareWorkout, setShareWorkout] = useState<WorkoutLog | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateKey(new Date()));

  useEffect(() => {
    const loadWorkouts = async () => {
      const allWorkouts = await dbService.getWorkouts();
      setWorkouts(allWorkouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    };
    loadWorkouts();
  }, []);

  const weekDays = useMemo(() => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      days.push({
        date: toLocalDateKey(d),
        label: d.toLocaleDateString('en-US', { weekday: 'short' }).charAt(0),
        dayNum: d.getDate()
      });
    }
    return days;
  }, []);

  const getWorkoutForDate = (date: string) => {
    return workouts.find(w => toLocalDateKey(new Date(w.date)) === date);
  };

  const calculateDelta = (workout: WorkoutLog, exerciseLog: ExerciseLog) => {
    const validCurrent = filterValidLoggedSets(exerciseLog.sets);
    if (validCurrent.length === 0) return null;
    const previousWorkouts = workouts.filter(w =>
      new Date(w.date).getTime() < new Date(workout.date).getTime()
    );

    let prevValid: typeof validCurrent = [];
    for (const pw of previousWorkouts) {
      const prevLog = pw.exercises.find(e => e.exerciseId === exerciseLog.exerciseId);
      const candidate = prevLog ? filterValidLoggedSets(prevLog.sets) : [];
      if (candidate.length > 0) {
        prevValid = candidate;
        break;
      }
    }

    if (prevValid.length === 0) return null;

    const currentMaxWeight = Math.max(...validCurrent.map(s => parseValidSetWeight(s.weight)));
    const currentMaxReps = Math.max(...validCurrent.map(s => parseValidSetReps(s.reps) ?? 0));
    const prevMaxWeight = Math.max(...prevValid.map(s => parseValidSetWeight(s.weight)));
    const prevMaxReps = Math.max(...prevValid.map(s => parseValidSetReps(s.reps) ?? 0));

    if (currentMaxWeight > prevMaxWeight) return { type: 'weight', value: `+${currentMaxWeight - prevMaxWeight}kg` };
    if (currentMaxReps > prevMaxReps) return { type: 'reps', value: `+${currentMaxReps - prevMaxReps} Reps` };

    return null;
  };

  const checkPlateau = (exerciseId: string, currentWorkoutDate: string) => {
    const relevantWorkouts = workouts
      .filter(w => new Date(w.date).getTime() <= new Date(currentWorkoutDate).getTime())
      .slice(0, 4);

    if (relevantWorkouts.length < 4) return false;

    const logs = relevantWorkouts
      .map(w => filterValidLoggedSets(w.exercises.find(e => e.exerciseId === exerciseId)?.sets))
      .filter(sets => sets.length > 0);
    if (logs.length < 4) return false;

    const weights = logs.map(sets => Math.max(...sets.map(s => parseValidSetWeight(s.weight))));
    const reps = logs.map(sets => Math.max(...sets.map(s => parseValidSetReps(s.reps) ?? 0)));

    const noWeightIncrease = weights[0] <= weights[1] && weights[1] <= weights[2] && weights[2] <= weights[3];
    const noRepIncrease = reps[0] <= reps[1] && reps[1] <= reps[2] && reps[2] <= reps[3];

    return noWeightIncrease && noRepIncrease;
  };

  const getTonnage = (exerciseLog: ExerciseLog) => {
    return Math.round(
      filterValidLoggedSets(exerciseLog.sets).reduce(
        (acc, s) => acc + parseValidSetWeight(s.weight) * (parseValidSetReps(s.reps) ?? 0),
        0
      )
    );
  };

  const getAvgRating = (exerciseLog: ExerciseLog): string | null => {
    const valid = filterValidLoggedSets(exerciseLog.sets).filter(
      (s): s is typeof s & { rating: number } =>
        typeof s.rating === 'number' && Number.isFinite(s.rating) && s.rating > 0
    );
    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, s) => acc + s.rating, 0);
    return (sum / valid.length).toFixed(1);
  };

  const getProtocolLabel = (workout: WorkoutLog) => {
    const allReps = workout.exercises.flatMap(e =>
      filterValidLoggedSets(e.sets).map(s => parseValidSetReps(s.reps) ?? 0)
    );
    if (allReps.length === 0) return workout.type;
    const avgReps = allReps.reduce((a, b) => a + b, 0) / allReps.length;
    if (avgReps < 8) return 'Mechanical Tension';
    if (avgReps > 10) return 'Metabolic Stress';
    return workout.type;
  };

  const handleDeleteWorkout = async (id: string) => {
    const deletedIndex = workouts.findIndex((w) => w.id === id);
    const deletedWorkout = deletedIndex >= 0 ? workouts[deletedIndex] : null;
    haptics.warning();
    await dbService.deleteWorkout(id);
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    setConfirmDeleteId(null);
    if (editingWorkout?.id === id) setEditingWorkout(null);
    if (deletedWorkout) {
      showToast('Workout deleted', 'info', 5000, {
        label: 'Undo',
        onAction: async () => {
          haptics.success();
          await dbService.saveWorkout(deletedWorkout);
          setWorkouts((prev) => {
            if (prev.some((w) => w.id === deletedWorkout.id)) return prev;
            const next = [...prev];
            next.splice(Math.min(deletedIndex, next.length), 0, deletedWorkout);
            return next;
          });
        },
      });
    } else {
      showToast('Workout deleted', 'info');
    }
  };

  const handleSaveEditedWorkout = async () => {
    if (!editingWorkout) return;
    setIsSavingEdit(true);
    try {
      const sanitized = sanitizeWorkoutLog(editingWorkout);
      await dbService.saveWorkout(sanitized);
      setWorkouts((prev) => prev.map((w) => (w.id === sanitized.id ? sanitized : w)));
      setEditingWorkout(null);
      haptics.success();
      showToast('Workout updated', 'success');
    } catch {
      showToast('Could not save workout changes', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <motion.div
      {...SHEET_MOTION_PROPS}
      className="fixed inset-0 z-[300] bg-[#0E0F10] flex flex-col"
    >
      <div className="px-4 h-[56px] pt-[env(safe-area-inset-top)] flex items-center justify-between bg-[#0E0F10] border-b border-[#26282C] shrink-0">
        <div>
          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-[#B5B5B5] leading-none block">SCULPTR LAB</span>
          <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight mt-0.5">Workout history</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close history"
          className="w-[44px] h-[44px] bg-[#17181A] border border-[#26282C] rounded-full flex items-center justify-center text-[#F2F2F0]"
        >
          <X size={20} />
        </button>
      </div>

      <div className="px-4 py-2.5 flex justify-between border-b border-[#26282C] bg-[#17181A] shrink-0">
        {weekDays.map(day => {
          const workout = getWorkoutForDate(day.date);
          const isActive = selectedDate === day.date;
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => { haptics.light(); setSelectedDate(day.date); }}
              className="flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[44px]"
            >
              <span className="text-[0.75rem] font-medium text-[#B5B5B5]">{day.label}</span>
              <div
                className={cn(
                  'w-8 h-8 rounded-[12px] flex items-center justify-center text-[0.8125rem] font-semibold tabular-nums border',
                  isActive
                    ? 'bg-[#C87533] text-[#0E0F10] border-[#C87533]'
                    : 'bg-[#0E0F10] text-[#B5B5B5] border-[#26282C]'
                )}
              >
                {day.dayNum}
              </div>
              <div
                className={cn(
                  'w-2 h-1 rounded-full',
                  workout ? 'bg-[#C87533]' : 'bg-transparent'
                )}
              />
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] flex flex-col gap-3 no-scrollbar">
        {workouts.length === 0 ? (
          <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col items-center justify-center text-center gap-2">
            <Calendar size={20} className="text-[#B5B5B5]" />
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">No workouts logged yet</p>
            <p className="text-[0.8125rem] text-[#B5B5B5]">Complete a session in Train to see your history here.</p>
          </div>
        ) : (
          workouts.map((workout) => {
            const isEditingThis = editingWorkout?.id === workout.id;
            const activeWorkout = isEditingThis && editingWorkout ? editingWorkout : workout;
            const supersetLabels = getSupersetGroupLabels(activeWorkout.exercises);

            return (
              <div
                key={workout.id}
                className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.8125rem] font-medium text-[#C87533]">
                      {workout.name ? `${workout.name} · ${getProtocolLabel(workout)}` : getProtocolLabel(workout)}
                    </div>
                    <h3 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-1">
                      {new Date(workout.date).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </h3>
                    {workout.readinessScore != null && (
                      <div className="text-[0.8125rem] text-[#B5B5B5] mt-1 tabular-nums">
                        Readiness: {Math.max(0, Math.min(100, Math.round(workout.readinessScore)))}%
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setShareWorkout(workout);
                      }}
                      aria-label="Share workout summary"
                      className="min-w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] flex items-center justify-center"
                    >
                      <Share2 size={15} className="text-[#C87533]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        if (isEditingThis) {
                          setEditingWorkout(null);
                        } else {
                          setEditingWorkout(JSON.parse(JSON.stringify(workout)) as WorkoutLog);
                        }
                      }}
                      aria-label={isEditingThis ? 'Cancel editing' : 'Edit notes and RPE'}
                      className={cn(
                        'min-w-[44px] h-[44px] rounded-full border flex items-center justify-center',
                        isEditingThis
                          ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                          : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                      )}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(confirmDeleteId === workout.id ? null : workout.id)}
                      aria-label="Delete workout"
                      className="min-w-[44px] h-[44px] bg-[#0E0F10] rounded-full text-[#B5B5B5] hover:text-[#C87533] border border-[#26282C] flex items-center justify-center shrink-0"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {confirmDeleteId === workout.id && (
                  <div className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex items-center justify-between gap-3">
                    <span className="text-[0.8125rem] text-[#F2F2F0] font-medium">Delete this workout?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWorkout(workout.id)}
                        className="h-[48px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}

                {isEditingThis && editingWorkout ? (
                  <div className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor={`history-note-${workout.id}`} className="text-[0.75rem] font-medium text-[#B5B5B5]">
                        Workout note
                      </label>
                      <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
                        {(editingWorkout.notes || '').length}/{WORKOUT_NOTE_MAX_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id={`history-note-${workout.id}`}
                      rows={2}
                      maxLength={WORKOUT_NOTE_MAX_LENGTH}
                      value={editingWorkout.notes || ''}
                      onChange={(e) =>
                        setEditingWorkout({
                          ...editingWorkout,
                          notes: e.target.value.slice(0, WORKOUT_NOTE_MAX_LENGTH),
                        })
                      }
                      placeholder="Session note..."
                      className="w-full p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] resize-none"
                    />
                  </div>
                ) : (
                  workout.notes && (
                    <div className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-start gap-2">
                      <StickyNote size={14} className="text-[#C87533] shrink-0 mt-0.5" />
                      <p className="text-[0.8125rem] text-[#F2F2F0] break-words leading-relaxed">{workout.notes}</p>
                    </div>
                  )
                )}

                <div className="space-y-3 divide-y divide-[#26282C]">
                  {activeWorkout.exercises.map((exLog, exIdx) => {
                    const exerciseName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
                    const delta = calculateDelta(workout, exLog);
                    const isPlateau = checkPlateau(exLog.exerciseId, workout.date);
                    const isExpanded = isEditingThis || expandedExercise === `${workout.id}-${exLog.exerciseId}-${exIdx}`;
                    const groupLabel = exLog.supersetGroupId ? supersetLabels[exLog.supersetGroupId] : undefined;

                    return (
                      <div key={`${exLog.exerciseId}-${exIdx}`} className="pt-3 first:pt-0">
                        <button
                          type="button"
                          onClick={() => {
                            haptics.light();
                            setExpandedExercise(
                              isExpanded && !isEditingThis ? null : `${workout.id}-${exLog.exerciseId}-${exIdx}`
                            );
                          }}
                          className="w-full flex items-center justify-between gap-2 text-left min-h-[56px] max-h-[64px] py-2"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {groupLabel && (
                              <span className="h-[24px] px-2 rounded-full bg-[#0E0F10] border border-[#C87533] text-[#C87533] text-[0.75rem] font-semibold inline-flex items-center shrink-0">
                                {groupLabel}
                              </span>
                            )}
                            <span className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate min-w-0">
                              {exerciseName}
                            </span>
                            {delta && (
                              <span className="h-[24px] px-2 rounded-full bg-[#C87533]/15 border border-[#C87533]/40 text-[#C87533] text-[0.75rem] font-medium inline-flex items-center gap-1 tabular-nums shrink-0">
                                <TrendingUp size={12} />
                                {delta.value}
                              </span>
                            )}
                            {isPlateau && (
                              <span className="h-[24px] px-2 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] text-[0.75rem] font-medium inline-flex items-center gap-1 shrink-0">
                                <Zap size={12} className="text-[#C87533]" />
                                Swap suggested
                              </span>
                            )}
                          </div>
                          {isExpanded ? <ChevronUp size={16} className="text-[#B5B5B5] shrink-0" /> : <ChevronDown size={16} className="text-[#B5B5B5] shrink-0" />}
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="bg-[#0E0F10] border border-[#26282C] rounded-[12px] p-3 mt-1.5 space-y-3">
                                <div className="grid grid-cols-2 gap-3 text-[0.8125rem]">
                                  <div>
                                    <div className="text-[#B5B5B5]">Total volume</div>
                                    <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">{getTonnage(exLog)} kg</div>
                                  </div>
                                  {(() => {
                                    const avgRating = getAvgRating(exLog);
                                    return (
                                      <div>
                                        <div className="text-[#B5B5B5]">Form rating</div>
                                        <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">
                                          {avgRating ?? '—'}
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>

                                {isEditingThis && editingWorkout ? (
                                  <input
                                    type="text"
                                    maxLength={EXERCISE_NOTE_MAX_LENGTH}
                                    value={exLog.notes || ''}
                                    onChange={(e) => {
                                      const next = [...editingWorkout.exercises];
                                      next[exIdx] = {
                                        ...next[exIdx],
                                        notes: e.target.value.slice(0, EXERCISE_NOTE_MAX_LENGTH),
                                      };
                                      setEditingWorkout({ ...editingWorkout, exercises: next });
                                    }}
                                    aria-label={`Note for ${exerciseName}`}
                                    placeholder="Exercise note (optional, max 300 chars)"
                                    className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#B5B5B5]"
                                  />
                                ) : (
                                  exLog.notes && (
                                    <p className="text-[0.75rem] text-[#B5B5B5] break-words bg-[#17181A] border border-[#26282C] px-2.5 py-1.5 rounded-[12px]">
                                      {exLog.notes}
                                    </p>
                                  )
                                )}

                                <div className="space-y-2 border-t border-[#26282C] pt-3">
                                  {exLog.sets
                                    .map((set, rawIdx) => ({ set, rawIdx }))
                                    .filter(({ set }) => isValidLoggedSet(set))
                                    .map(({ set, rawIdx }, sIdx) => (
                                    <div key={rawIdx} className="flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums">
                                      <span className="text-[#B5B5B5]">Set {sIdx + 1}</span>
                                      <div className="flex items-center gap-2">
                                        {isEditingThis && editingWorkout ? (
                                          <select
                                            aria-label={`RPE for Set ${sIdx + 1}`}
                                            value={typeof set.rpe === 'number' ? String(set.rpe) : ''}
                                            onChange={(e) => {
                                              const val = normalizeRpe(e.target.value);
                                              const nextEx = [...editingWorkout.exercises];
                                              const nextSets = [...nextEx[exIdx].sets];
                                              nextSets[rawIdx] = { ...nextSets[rawIdx], rpe: val };
                                              nextEx[exIdx] = { ...nextEx[exIdx], sets: nextSets };
                                              setEditingWorkout({ ...editingWorkout, exercises: nextEx });
                                            }}
                                            className="min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-medium text-[#C87533] focus:border-[#C87533] focus:outline-none"
                                          >
                                            <option value="">No RPE</option>
                                            {RPE_VALUES.map((val) => (
                                              <option key={val} value={String(val)}>
                                                RPE {val}
                                              </option>
                                            ))}
                                          </select>
                                        ) : (
                                          typeof set.rpe === 'number' && (
                                            <span className="px-2 py-0.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]">
                                              RPE {set.rpe}
                                            </span>
                                          )
                                        )}
                                        <span className="font-semibold text-[#F2F2F0]">
                                          {set.weight} kg × {set.reps}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>

                {isEditingThis ? (
                  <div className="grid grid-cols-2 gap-3">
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
                ) : (
                  <button
                    type="button"
                    onClick={() => { haptics.medium(); onLoadSession(workout); }}
                    className="w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2"
                  >
                    <Play size={14} fill="currentColor" />
                    Load session weights
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
      {shareWorkout && (
        <ShareWorkoutModal workout={shareWorkout} onClose={() => setShareWorkout(null)} />
      )}
    </motion.div>
  );
};
