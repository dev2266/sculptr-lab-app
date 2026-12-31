import { WorkoutLog, SetLog, SplitPlan } from '../types';
import { dbService } from '../lib/db';
import { SPLIT_DAYS, isEffectiveRestDay, toLocalDateKey } from '../lib/splitTemplates';
import {
  computeVaultPoints,
  countLoggedSets,
  estimate1RM,
  evaluate1RM,
  filterValidLoggedSets,
  is1RMEstimateUnreliable,
  parseValidSetReps,
  parseValidSetWeight,
} from '../lib/calculations';

export {
  computeVaultPoints,
  countLoggedSets,
  estimate1RM,
  evaluate1RM,
  filterValidLoggedSets,
  is1RMEstimateUnreliable,
};

export interface ExercisePB {
  weight: number;
  reps: number;
}

export interface ExerciseStats {
  totalVolume: number;
  maxWeight: number;
  maxReps: number;
  totalSets: number;
  totalReps: number;
  est1RM: number;
  est1RMUnreliable: boolean;
  pb: ExercisePB | null;
}

export type VaultTier = 'No data' | 'Starter' | 'Tier 2' | 'Tier 3' | 'Tier 4' | 'Tier 5';

export interface GlobalVaultStats {
  workoutCount: number;
  totalVolume: number;
  vaultPoints: number;
  vaultTier: VaultTier;
  progressPct: number;
  pbByExercise: Record<string, ExercisePB>;
  statsByExercise: Record<string, ExerciseStats>;
}

export interface WorkoutSummaryMetrics {
  exerciseCount: number;
  setCount: number;
  totalVolume: number;
  averageSetRpe: number | null;
  effectiveRpe: number | null;
}

export function deriveAllExerciseStatsFromWorkouts(
  workouts: WorkoutLog[]
): Record<string, ExerciseStats> {
  const acc: Record<
    string,
    {
      totalVolume: number;
      maxWeight: number;
      maxReps: number;
      bestRepsAtMaxWeight: number;
      totalSets: number;
      totalReps: number;
      max1RM: number;
      max1RMUnreliable: boolean;
    }
  > = {};

  for (const log of workouts) {
    for (const exLog of log.exercises || []) {
      if (!exLog?.exerciseId) continue;
      const validSets = filterValidLoggedSets(exLog.sets);
      if (validSets.length === 0) continue;

      if (!acc[exLog.exerciseId]) {
        acc[exLog.exerciseId] = {
          totalVolume: 0,
          maxWeight: 0,
          maxReps: 0,
          bestRepsAtMaxWeight: 0,
          totalSets: 0,
          totalReps: 0,
          max1RM: 0,
          max1RMUnreliable: false,
        };
      }
      const bucket = acc[exLog.exerciseId];
      for (const set of validSets) {
        const w = parseValidSetWeight(set.weight);
        const r = parseValidSetReps(set.reps) ?? 0;
        if (r <= 0) continue;
        bucket.totalVolume += w * r;
        bucket.totalSets += 1;
        bucket.totalReps += r;
        if (r > bucket.maxReps) {
          bucket.maxReps = r;
        }

        if (w > bucket.maxWeight || (w === bucket.maxWeight && r > bucket.bestRepsAtMaxWeight)) {
          bucket.maxWeight = w;
          bucket.bestRepsAtMaxWeight = r;
        }

        const rm1 = evaluate1RM(w, r);
        if (rm1.value > bucket.max1RM) {
          bucket.max1RM = rm1.value;
          bucket.max1RMUnreliable = rm1.unreliable;
        } else if (rm1.value === bucket.max1RM && rm1.value > 0 && !rm1.unreliable) {
          bucket.max1RMUnreliable = false;
        }
      }
    }
  }

  const out: Record<string, ExerciseStats> = {};
  for (const [exerciseId, b] of Object.entries(acc)) {
    out[exerciseId] = {
      totalVolume: Math.round(b.totalVolume),
      maxWeight: b.maxWeight,
      maxReps: b.maxReps,
      totalSets: b.totalSets,
      totalReps: b.totalReps,
      est1RM: b.max1RM,
      est1RMUnreliable: b.max1RM > 0 && b.max1RMUnreliable,
      pb: b.maxWeight > 0 ? { weight: b.maxWeight, reps: b.bestRepsAtMaxWeight } : null,
    };
  }
  return out;
}

export function deriveExerciseStatsFromWorkouts(
  workouts: WorkoutLog[],
  exerciseId: string
): ExerciseStats {
  const all = deriveAllExerciseStatsFromWorkouts(workouts);
  return (
    all[exerciseId] || {
      totalVolume: 0,
      maxWeight: 0,
      maxReps: 0,
      totalSets: 0,
      totalReps: 0,
      est1RM: 0,
      est1RMUnreliable: false,
      pb: null,
    }
  );
}

export function deriveWorkoutMetrics(workout: WorkoutLog): WorkoutSummaryMetrics {
  let setCount = 0;
  let totalVolume = 0;
  const setRpes: number[] = [];

  for (const ex of workout.exercises || []) {
    const validSets = filterValidLoggedSets(ex.sets);
    setCount += validSets.length;
    for (const s of validSets) {
      const w = parseValidSetWeight(s.weight);
      const r = parseValidSetReps(s.reps) ?? 0;
      totalVolume += w * r;
      if (typeof s.rpe === 'number' && Number.isFinite(s.rpe) && s.rpe > 0) {
        setRpes.push(s.rpe);
      }
    }
  }

  const averageSetRpe =
    setRpes.length > 0
      ? Math.round((setRpes.reduce((a, b) => a + b, 0) / setRpes.length) * 10) / 10
      : null;

  const effectiveRpe =
    typeof workout.sessionRPE === 'number' && Number.isFinite(workout.sessionRPE) && workout.sessionRPE > 0
      ? workout.sessionRPE
      : averageSetRpe;

  return {
    exerciseCount: (workout.exercises || []).length,
    setCount,
    totalVolume: Math.round(totalVolume),
    averageSetRpe,
    effectiveRpe,
  };
}

/**
 * Deterministic Vault points formula over logged workouts:
 * - 0 logged workouts => 0 points, tier 'No data'
 * - >= 1 logged workout => floor(cumulativeTotalVolumeKg / 100)
 */
export function getVaultTier(points: number, workoutCount: number): VaultTier {
  if (workoutCount <= 0) return 'No data';
  if (points >= 500) return 'Tier 5';
  if (points >= 300) return 'Tier 4';
  if (points >= 150) return 'Tier 3';
  if (points >= 50) return 'Tier 2';
  return 'Starter';
}

export function deriveGlobalVaultStats(workouts: WorkoutLog[]): GlobalVaultStats {
  const workoutCount = workouts.length;
  const statsByExercise = deriveAllExerciseStatsFromWorkouts(workouts);
  const pbByExercise: Record<string, ExercisePB> = {};
  let totalVolume = 0;

  for (const w of workouts) {
    totalVolume += deriveWorkoutMetrics(w).totalVolume;
  }

  for (const [exId, st] of Object.entries(statsByExercise)) {
    if (st.pb) {
      pbByExercise[exId] = st.pb;
    }
  }

  const vaultPoints = workoutCount === 0 ? 0 : computeVaultPoints(totalVolume);

  return {
    workoutCount,
    totalVolume,
    vaultPoints,
    vaultTier: getVaultTier(vaultPoints, workoutCount),
    progressPct: workoutCount === 0 ? 0 : Math.min(100, Math.round((vaultPoints / 500) * 100)),
    pbByExercise,
    statsByExercise,
  };
}

/**
 * Converts a workout date string into a local YYYY-MM-DD key safely without UTC date-shift or DST drift.
 */
export function parseWorkoutDateKey(dateStr: string): string | null {
  const trimmed = (dateStr || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  return toLocalDateKey(d);
}

/**
 * Computes active workout streak in local calendar days.
 * - Multiple workouts on the same calendar day count once.
 * - Planned or logged rest days (and today prior to workout completion) preserve streak without incrementing it.
 * - Immune to UTC YYYY-MM-DD off-by-one shifts and DST 23h/25h days.
 */
export function computeTrainingStreak(
  workouts: WorkoutLog[],
  loggedRestDays: string[],
  activePlan: SplitPlan,
  nowDate: Date = new Date()
): number {
  if (workouts.length === 0) return 0;

  const workoutDateKeys = new Set<string>();
  for (const w of workouts) {
    const key = parseWorkoutDateKey(w.date);
    if (key) workoutDateKeys.add(key);
  }
  if (workoutDateKeys.size === 0) return 0;

  const sortedKeys = Array.from(workoutDateKeys).sort();
  const earliestWorkoutKey = sortedKeys[0];
  const todayKey = toLocalDateKey(nowDate);
  const loggedRestSet = new Set(loggedRestDays);

  let streak = 0;
  const checkDate = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  for (let step = 0; step < 365; step++) {
    const dateKey = toLocalDateKey(checkDate);
    if (dateKey < earliestWorkoutKey) {
      break;
    }

    const splitDay = SPLIT_DAYS[(checkDate.getDay() + 6) % 7] || 'Day 1';
    const isRestDay = loggedRestSet.has(dateKey) || isEffectiveRestDay(activePlan, splitDay);

    if (workoutDateKeys.has(dateKey)) {
      streak++;
    } else if (isRestDay || dateKey === todayKey) {
      // Planned or logged rest days (and today before workout completes) preserve active streaks.
    } else {
      break;
    }

    if (dateKey === earliestWorkoutKey) {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }
  return streak;
}

export const analyticsService = {
  async getAllExerciseStats(): Promise<Record<string, ExerciseStats>> {
    const logs = await dbService.getWorkouts();
    return deriveAllExerciseStatsFromWorkouts(logs);
  },

  async getExerciseStats(exerciseId: string): Promise<ExerciseStats> {
    const logs = await dbService.getWorkouts();
    return deriveExerciseStatsFromWorkouts(logs, exerciseId);
  },

  async getExerciseHistory(exerciseId: string): Promise<SetLog[]> {
    const logs = await dbService.getWorkouts();
    const history: SetLog[] = [];
    logs.forEach((log) => {
      log.exercises.forEach((exLog) => {
        if (exLog.exerciseId === exerciseId) {
          filterValidLoggedSets(exLog.sets).forEach((set) => history.push(set));
        }
      });
    });
    return history.sort((a, b) => b.timestamp - a.timestamp);
  },
};
