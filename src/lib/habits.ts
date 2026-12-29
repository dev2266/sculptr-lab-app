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
  currentWeight: number | null;
  suggestedWeight: number | null;
  targetReps: number;
  workingSetCount: number;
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
 * Evaluates whether an exercise qualifies for an explicit "+2.5 kg" next-session suggestion.
 * Rules:
 * - Excludes warm-up sets (`isWarmup === true`).
 * - Requires at least 1 working set.
 * - ALL working sets must be completed (`done === true`), error-free, and hit >= `targetReps`
 *   (the top of the exercise's prescribed rep target).
 * - For non-bodyweight exercises, working weights must be > 0.
 * - Never mutates inputs or targets; caller decides when user taps Accept or Dismiss.
 */
export function evaluateProgressionSuggestion(params: {
  rows: readonly ProgressionRowLike[];
  targetReps: number;
  allowZeroWeight?: boolean;
}): ProgressionEvaluation {
  const targetReps = Math.max(1, Math.round(params.targetReps));
  const workingRows = params.rows.filter((r) => !r.isWarmup);

  if (workingRows.length === 0) {
    return {
      eligible: false,
      currentWeight: null,
      suggestedWeight: null,
      targetReps,
      workingSetCount: 0,
    };
  }

  for (const row of workingRows) {
    if (!row.done || row.errorMsg) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length,
      };
    }
    const reps = parseValidSetReps(row.reps);
    if (reps === null || reps < targetReps) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length,
      };
    }
    if (!Number.isFinite(row.weight) || row.weight < 0) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length,
      };
    }
    if (!params.allowZeroWeight && row.weight <= 0) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length,
      };
    }
  }

  const maxWorkingWeight = Math.max(...workingRows.map((r) => r.weight));
  const currentWeight = Math.round(maxWorkingWeight * 100) / 100;
  const suggestedWeight = Math.round((currentWeight + PROGRESSION_INCREMENT_KG) * 100) / 100;

  return {
    eligible: true,
    currentWeight,
    suggestedWeight,
    targetReps,
    workingSetCount: workingRows.length,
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
    { id: 'db-bench-press', label: 'DB Bench Press' },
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
