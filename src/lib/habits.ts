import { Exercise, SplitPlan, WorkoutLog } from '../types';
import {
  SPLIT_DAYS,
  getPlanDayExercises,
  isEffectiveRestDay,
} from './splitTemplates';
import {
  estimate1RM,
  filterValidLoggedSets,
  is1RMEstimateUnreliable,
  parseValidSetReps,
  parseValidSetWeight,
} from './calculations';
import { deriveWorkoutMetrics } from '../services/analyticsService';
import { WorkoutPRRecord, computeWorkoutPRs, formatShareDuration } from './workoutShare';

export interface ProgressionRowLike {
  weight: number;
  reps: number;
  done: boolean;
  isWarmup?: boolean;
  errorMsg?: string;
}

export interface ProgressionEvaluation {
  eligible: boolean;
  mode: 'weight' | 'reps' | null;
  currentWeight: number | null;
  suggestedWeight: number | null;
  suggestedReps: number | null;
  incrementKg: number;
  targetReps: number;
  workingSetCount: number;
  consecutiveSessionsMet: boolean;
}

export const PROGRESSION_INCREMENT_KG = 2.5;
export const PROGRESSION_STATE_KEY = 'sculptr_progression_state';

export interface ProgressionStateMap {
  [sessionKey: string]: {
    dismissed?: Record<string, boolean>;
    accepted?: Record<string, number>;
  };
}

/**
 * Computes an ACSM-aligned proportional load increment (~2-10% rounded to practical increments):
 * smaller increments for light/isolation lifts and upper-body dumbbells, standard 2.5 kg for heavier compounds.
 * Reference: ACSM Progression Models in Resistance Training (2009, doi:10.1249/MSS.0b013e3181915670).
 */
export function computeProgressionIncrementKg(
  currentWeight: number,
  equipment?: string
): number {
  if (!Number.isFinite(currentWeight) || currentWeight <= 0) return 0;
  const eq = (equipment || '').toLowerCase();
  const isLightOrIsolation =
    currentWeight < 40 || eq.includes('dumbbell') || eq.includes('cable') || eq.includes('machine');
  const candidate = isLightOrIsolation ? 1.25 : 2.5;
  // Cap relative jump to <= 10% (unless weight is very light, e.g. < 12.5 kg -> 1 kg)
  if (currentWeight < 12.5) {
    return 1;
  }
  if (candidate / currentWeight > 0.1) {
    return 1.25;
  }
  return candidate;
}

/**
 * Evaluates whether an exercise qualifies for next-session progression (ACSM 2009):
 * - Excludes warm-up sets (`isWarmup === true`).
 * - Requires at least 1 completed, error-free working set meeting `targetReps`.
 * - When `previousSessionSets` is provided, requires a qualifying prior session (2-consecutive-session check)
 *   before suggesting a load increase.
 * - Uses ~2-10% proportional weight increments (`computeProgressionIncrementKg`), or rep progression when bodyweight (0 kg).
 */
export function evaluateProgressionSuggestion(params: {
  rows: readonly ProgressionRowLike[];
  targetReps: number;
  allowZeroWeight?: boolean;
  previousSessionSets?: readonly { weight?: number; reps?: number; isWarmup?: boolean }[];
  equipment?: string;
}): ProgressionEvaluation {
  const targetReps = Math.max(1, Math.round(params.targetReps));
  const workingRows = params.rows.filter((r) => !r.isWarmup);

  const ineligible = (consecutiveSessionsMet: boolean): ProgressionEvaluation => ({
    eligible: false,
    mode: null,
    currentWeight: null,
    suggestedWeight: null,
    suggestedReps: null,
    incrementKg: 0,
    targetReps,
    workingSetCount: workingRows.length,
    consecutiveSessionsMet,
  });

  if (workingRows.length === 0) {
    return ineligible(false);
  }

  for (const row of workingRows) {
    if (!row.done || row.errorMsg) return ineligible(false);
    const reps = parseValidSetReps(row.reps);
    if (reps === null || reps < targetReps) return ineligible(false);
    if (!Number.isFinite(row.weight) || row.weight < 0) return ineligible(false);
    if (!params.allowZeroWeight && row.weight <= 0) return ineligible(false);
  }

  // ACSM 2-consecutive-session rule when prior session history is supplied
  let consecutiveSessionsMet = true;
  if (params.previousSessionSets !== undefined) {
    const priorWorking = filterValidLoggedSets(params.previousSessionSets);
    const priorQualified =
      priorWorking.length > 0 &&
      priorWorking.every((s) => (parseValidSetReps(s.reps) ?? 0) >= targetReps);
    consecutiveSessionsMet = priorQualified;
    if (!priorQualified) {
      return ineligible(false);
    }
  }

  const maxWorkingWeight = Math.max(...workingRows.map((r) => r.weight));
  const currentWeight = Math.round(maxWorkingWeight * 100) / 100;

  if (currentWeight === 0 && params.allowZeroWeight) {
    return {
      eligible: true,
      mode: 'reps',
      currentWeight: 0,
      suggestedWeight: 0,
      suggestedReps: targetReps + 2,
      incrementKg: 0,
      targetReps,
      workingSetCount: workingRows.length,
      consecutiveSessionsMet,
    };
  }

  const incrementKg = computeProgressionIncrementKg(currentWeight, params.equipment);
  const suggestedWeight = Math.round((currentWeight + incrementKg) * 100) / 100;

  return {
    eligible: true,
    mode: 'weight',
    currentWeight,
    suggestedWeight,
    suggestedReps: targetReps,
    incrementKg,
    targetReps,
    workingSetCount: workingRows.length,
    consecutiveSessionsMet,
  };
}

export function loadProgressionState(): ProgressionStateMap {
  try {
    const raw = window.localStorage.getItem(PROGRESSION_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ProgressionStateMap) : {};
  } catch {
    return {};
  }
}

export function saveProgressionState(state: ProgressionStateMap): void {
  try {
    window.localStorage.setItem(PROGRESSION_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export interface WorkoutSummaryDetails {
  totalVolume: number;
  durationSeconds: number;
  durationLabel: string;
  completedSets: number;
  totalSets: number | null;
  setsLabel: string;
  prs: WorkoutPRRecord[];
  musclesTrained: string[];
}

export function getTrainedMusclesForSession(
  session: WorkoutLog,
  allExercises: readonly Exercise[]
): string[] {
  const byId = new Map(allExercises.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const muscles: string[] = [];

  for (const exLog of session.exercises || []) {
    if (filterValidLoggedSets(exLog.sets).length === 0) continue;
    const meta = byId.get(exLog.exerciseId);
    if (!meta) continue;
    for (const m of meta.primaryMuscles || []) {
      const cleaned = m.trim();
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        muscles.push(cleaned);
      }
    }
  }
  return muscles;
}

export function computeSummaryDetails(params: {
  session: WorkoutLog;
  durationSeconds: number;
  totalPlannedSets?: number | null;
  allWorkouts: WorkoutLog[];
  allExercises: readonly Exercise[];
}): WorkoutSummaryDetails {
  const metrics = deriveWorkoutMetrics(params.session);
  const completedSets = metrics.setCount;
  const totalSets =
    typeof params.totalPlannedSets === 'number' &&
    Number.isFinite(params.totalPlannedSets) &&
    params.totalPlannedSets >= completedSets &&
    params.totalPlannedSets > 0
      ? Math.round(params.totalPlannedSets)
      : null;

  const prs = computeWorkoutPRs(params.session, params.allWorkouts);
  const musclesTrained = getTrainedMusclesForSession(params.session, params.allExercises);

  return {
    totalVolume: metrics.totalVolume,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds || 0)),
    durationLabel: formatShareDuration(params.durationSeconds),
    completedSets,
    totalSets,
    setsLabel: totalSets !== null ? `${completedSets}/${totalSets}` : `${completedSets}`,
    prs,
    musclesTrained,
  };
}

export interface BenchPerformanceTrend {
  exerciseName: string;
  metricLabel: string;
  windowLabel: string;
  currentValue: number;
  previousValue: number;
  deltaValue: number;
  deltaLabel: string;
  currentTopSet: string;
  previousTopSet: string;
  isUnreliable1RM: boolean;
}

export interface WeeklyInsight {
  hasData: boolean;
  benchTrend: BenchPerformanceTrend | null;
  missedMuscles: string[];
  weekWorkoutCount: number;
}

function getBestExercisePerformanceInWindow(
  workouts: readonly WorkoutLog[],
  exerciseId: string,
  startMs: number,
  endMs: number
): { best1RM: number; topWeight: number; topReps: number; unreliable: boolean } | null {
  let best1RM = 0;
  let topWeight = 0;
  let topReps = 0;
  let unreliable = false;
  let found = false;

  for (const w of workouts) {
    const t = new Date(w.date).getTime();
    if (!Number.isFinite(t) || t < startMs || t >= endMs) continue;
    const exLog = (w.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!exLog) continue;
    const validSets = filterValidLoggedSets(exLog.sets);
    for (const s of validSets) {
      const weight = parseValidSetWeight(s.weight);
      const reps = parseValidSetReps(s.reps) ?? 0;
      if (weight <= 0 || reps <= 0) continue;
      found = true;
      const e1rm = estimate1RM(weight, reps);
      if (e1rm > best1RM) {
        best1RM = e1rm;
        unreliable = is1RMEstimateUnreliable(reps);
      }
      if (weight > topWeight || (weight === topWeight && reps > topReps)) {
        topWeight = weight;
        topReps = reps;
      }
    }
  }

  return found ? { best1RM, topWeight, topReps, unreliable } : null;
}

function getStartOfWeekMs(nowMs: number): number {
  const d = new Date(nowMs);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function computeWeeklyInsight(params: {
  workouts: readonly WorkoutLog[];
  activePlan: SplitPlan;
  allExercises: readonly Exercise[];
  customSplits?: Record<string, string[]>;
  nowMs?: number;
}): WeeklyInsight {
  const nowMs = params.nowMs ?? Date.now();
  if (params.workouts.length === 0) {
    return {
      hasData: false,
      benchTrend: null,
      missedMuscles: [],
      weekWorkoutCount: 0,
    };
  }

  const DAY_MS = 24 * 60 * 60 * 1000;
  const weekStartMs = getStartOfWeekMs(nowMs);
  const weekWorkouts = params.workouts.filter((w) => {
    const t = new Date(w.date).getTime();
    return Number.isFinite(t) && t >= weekStartMs && t <= nowMs + DAY_MS;
  });

  // 1) Bench press comparison: try 7d vs prior 7d first, then 14d vs prior 14d.
  let benchTrend: BenchPerformanceTrend | null = null;
  const candidateExercises: Array<{ id: string; label: string }> = [
    { id: 'bench-press', label: 'Barbell Bench Press' },
    { id: 'incline-db-press', label: 'Incline DB Press' },
  ];

  const windows: Array<{ spanDays: number; label: string }> = [
    { spanDays: 7, label: 'This 7d vs prior 7d' },
    { spanDays: 14, label: 'Last 14d vs prior 14d' },
  ];

  outer: for (const cand of candidateExercises) {
    for (const win of windows) {
      const spanMs = win.spanDays * DAY_MS;
      const recent = getBestExercisePerformanceInWindow(
        params.workouts,
        cand.id,
        nowMs - spanMs,
        nowMs + DAY_MS
      );
      const prior = getBestExercisePerformanceInWindow(
        params.workouts,
        cand.id,
        nowMs - spanMs * 2,
        nowMs - spanMs
      );
      if (recent && prior) {
        const useTopSet = recent.unreliable || prior.unreliable;
        const currentValue = useTopSet ? recent.topWeight : recent.best1RM;
        const previousValue = useTopSet ? prior.topWeight : prior.best1RM;
        const deltaValue = Math.round((currentValue - previousValue) * 10) / 10;
        const sign = deltaValue > 0 ? '+' : '';
        benchTrend = {
          exerciseName: cand.label,
          metricLabel: useTopSet ? 'Top set weight' : 'Est. 1RM (Epley)',
          windowLabel: win.label,
          currentValue,
          previousValue,
          deltaValue,
          deltaLabel: deltaValue === 0 ? 'No change' : `${sign}${deltaValue} kg`,
          currentTopSet: `${recent.topWeight} kg × ${recent.topReps}`,
          previousTopSet: `${prior.topWeight} kg × ${prior.topReps}`,
          isUnreliable1RM: useTopSet,
        };
        break outer;
      }
    }
  }

  // 2) Missed muscle group(s) this week based on the active plan's scheduled muscles.
  const byId = new Map(params.allExercises.map((e) => [e.id, e]));
  const plannedMuscles = new Set<string>();
  for (const day of SPLIT_DAYS) {
    if (isEffectiveRestDay(params.activePlan, day)) continue;
    const exercises = getPlanDayExercises(params.activePlan, day, 1, params.customSplits || {});
    for (const ex of exercises) {
      for (const m of ex.primaryMuscles || []) {
        const cleaned = m.trim();
        if (cleaned) plannedMuscles.add(cleaned);
      }
    }
  }

  const trainedThisWeek = new Set<string>();
  for (const w of weekWorkouts) {
    for (const exLog of w.exercises || []) {
      if (filterValidLoggedSets(exLog.sets).length === 0) continue;
      const meta = byId.get(exLog.exerciseId);
      if (!meta) continue;
      for (const m of meta.primaryMuscles || []) {
        const cleaned = m.trim();
        if (cleaned) trainedThisWeek.add(cleaned);
      }
    }
  }

  const missedMuscles = Array.from(plannedMuscles).filter((m) => !trainedThisWeek.has(m));

  const hasData = benchTrend !== null || missedMuscles.length > 0;

  return {
    hasData,
    benchTrend,
    missedMuscles,
    weekWorkoutCount: weekWorkouts.length,
  };
}
