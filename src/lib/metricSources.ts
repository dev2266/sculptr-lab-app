import { SetLog, WorkoutLog } from '../types';
import {
  PROTEIN_GRAMS_PER_KG,
  computeProteinTargetGrams,
  filterValidLoggedSets,
  parseValidSetReps,
  parseValidSetWeight,
} from './calculations';
import type { WorkoutPRRecord } from './workoutShare';
import type { VaultTier } from '../services/analyticsService';

export interface MetricSourceBreakdownRow {
  label: string;
  value: string;
}

export interface MetricSourceData {
  kind: 'pb' | 'recovery' | 'vault';
  title: string;
  valueDisplay: string;
  subtitle?: string;
  formula: string;
  sourceLabel: string;
  sourceWorkout?: string | null;
  sourceDate?: string | null;
  breakdown?: MetricSourceBreakdownRow[];
  isNoData: boolean;
}

export function formatSourceDate(dateInput?: string | number | null): string | null {
  if (dateInput === null || dateInput === undefined || dateInput === '') return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getWorkoutDisplayName(w: WorkoutLog): string {
  const name = w.name?.trim();
  if (name) return name;
  return w.type || 'Logged workout';
}

/**
 * Finds the exact logged set & workout that produced the exercise PB
 * (matching deriveAllExerciseStatsFromWorkouts: highest weight, tie-broken by highest reps).
 */
export function findBestPBSource(
  workouts: readonly WorkoutLog[],
  exerciseId: string,
  exerciseLabel: string
): MetricSourceData {
  let bestWeight = 0;
  let bestReps = 0;
  let bestWorkout: WorkoutLog | null = null;
  let bestSetTimestamp: number | null = null;

  for (const w of workouts) {
    const exLog = (w.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!exLog) continue;
    const validSets = filterValidLoggedSets(exLog.sets);
    for (const s of validSets) {
      const weight = parseValidSetWeight(s.weight);
      const reps = parseValidSetReps(s.reps) ?? 0;
      if (weight <= 0 || reps <= 0) continue;
      if (weight > bestWeight || (weight === bestWeight && reps > bestReps)) {
        bestWeight = weight;
        bestReps = reps;
        bestWorkout = w;
        bestSetTimestamp = typeof s.timestamp === 'number' && s.timestamp > 0 ? s.timestamp : null;
      }
    }
  }

  const formula =
    'Highest completed weight for this exercise across all logged workouts (ties broken by highest reps).';

  if (!bestWorkout || bestWeight <= 0) {
    return {
      kind: 'pb',
      title: `${exerciseLabel} PB`,
      valueDisplay: 'No data',
      formula,
      sourceLabel: 'No data',
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true,
    };
  }

  const sourceDate = formatSourceDate(bestWorkout.date || bestSetTimestamp);
  return {
    kind: 'pb',
    title: `${exerciseLabel} PB`,
    valueDisplay: `${bestWeight} kg × ${bestReps} reps`,
    formula,
    sourceLabel: sourceDate ? `${getWorkoutDisplayName(bestWorkout)} · ${sourceDate}` : getWorkoutDisplayName(bestWorkout),
    sourceWorkout: getWorkoutDisplayName(bestWorkout),
    sourceDate,
    isNoData: false,
  };
}

export function buildWorkoutPRSource(
  pr: WorkoutPRRecord | null,
  workout: WorkoutLog
): MetricSourceData {
  const formula =
    "Compares this workout's best completed weight (or reps at equal max weight) against all earlier logged workouts.";
  const sourceDate = formatSourceDate(workout.date);
  const workoutName = getWorkoutDisplayName(workout);

  if (!pr) {
    return {
      kind: 'pb',
      title: 'Personal bests',
      valueDisplay: 'No data',
      subtitle: 'No new PBs in this session',
      formula,
      sourceLabel: 'No data',
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true,
    };
  }

  return {
    kind: 'pb',
    title: `${pr.exerciseName} PB`,
    valueDisplay: pr.detail,
    formula,
    sourceLabel: sourceDate ? `${workoutName} · ${sourceDate}` : workoutName,
    sourceWorkout: workoutName,
    sourceDate,
    isNoData: false,
  };
}

export function buildProgressSetPBSource(params: {
  set: SetLog;
  exerciseName: string;
  workout: WorkoutLog | null;
}): MetricSourceData {
  const formula = `Highest completed weight logged for ${params.set.reps} reps in this exercise's history.`;
  const dateRaw = params.workout?.date || params.set.timestamp || null;
  const sourceDate = formatSourceDate(dateRaw);
  const workoutName = params.workout ? getWorkoutDisplayName(params.workout) : null;

  if (!sourceDate && !workoutName) {
    return {
      kind: 'pb',
      title: `${params.exerciseName} (${params.set.reps}-rep PB)`,
      valueDisplay: 'No data',
      formula,
      sourceLabel: 'No data',
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true,
    };
  }

  return {
    kind: 'pb',
    title: `${params.exerciseName} (${params.set.reps}-rep PB)`,
    valueDisplay: `${params.set.weight} kg × ${params.set.reps} reps`,
    formula,
    sourceLabel:
      workoutName && sourceDate ? `${workoutName} · ${sourceDate}` : workoutName || sourceDate || 'No data',
    sourceWorkout: workoutName,
    sourceDate,
    isNoData: false,
  };
}

/**
 * Mirrors computeBodyRecoveryScore in src/lib/calculations.ts plainly without inventing a new formula.
 */
export function buildRecoveryScoreSource(params: {
  recoveryScore: number | null;
  sleepHours: number | null;
  proteinGrams: number | null;
  bodyWeightKg: number | null;
  proteinPerKg?: number;
  hoursSinceLastWorkout: number | null;
  latestWorkout: WorkoutLog | null;
  recoveryDate?: string | null;
}): MetricSourceData {
  const effectiveRatio =
    typeof params.proteinPerKg === 'number' &&
    Number.isFinite(params.proteinPerKg) &&
    params.proteinPerKg > 0
      ? params.proteinPerKg
      : PROTEIN_GRAMS_PER_KG;
  const proteinTarget = computeProteinTargetGrams(params.bodyWeightKg, effectiveRatio);

  const formula = `Estimate combining sleep logged (30%, CDC/NSF 7–9 h range, 8h benchmark, capped at 100%), protein intake vs target (30%, target ${proteinTarget} g at ${effectiveRatio} g/kg, capped at 100%), and time since last workout (40%, full at 72h). Requires at least 2 logged signals.`;

  if (params.recoveryScore === null) {
    return {
      kind: 'recovery',
      title: 'Recovery estimate',
      valueDisplay: 'No data',
      subtitle: 'Log at least 2 of weight, sleep, and protein to calculate.',
      formula,
      sourceLabel: 'No data',
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true,
    };
  }

  const breakdown: MetricSourceBreakdownRow[] = [];
  if (params.sleepHours !== null && params.sleepHours > 0) {
    breakdown.push({ label: 'Sleep logged', value: `${params.sleepHours} hrs` });
  }
  if (params.proteinGrams !== null && params.proteinGrams > 0) {
    breakdown.push({ label: 'Protein logged', value: `${Math.round(params.proteinGrams)} g / ${proteinTarget} g` });
  }
  if (params.bodyWeightKg !== null && params.bodyWeightKg > 0) {
    breakdown.push({ label: 'Body weight', value: `${params.bodyWeightKg} kg` });
  }
  if (params.hoursSinceLastWorkout !== null && Number.isFinite(params.hoursSinceLastWorkout)) {
    const rounded = Math.round(params.hoursSinceLastWorkout);
    breakdown.push({
      label: 'Time since last workout',
      value: rounded >= 48 ? `${Math.floor(rounded / 24)}d ${rounded % 24}h` : `${rounded}h`,
    });
  }

  const recoveryDateLabel = formatSourceDate(params.recoveryDate);
  const workoutDateLabel = params.latestWorkout ? formatSourceDate(params.latestWorkout.date) : null;
  const workoutName = params.latestWorkout ? getWorkoutDisplayName(params.latestWorkout) : null;

  return {
    kind: 'recovery',
    title: 'Recovery score',
    valueDisplay: `${params.recoveryScore}%`,
    formula,
    sourceLabel: workoutName && workoutDateLabel
      ? `Check-in ${recoveryDateLabel || 'today'} · last workout: ${workoutName} (${workoutDateLabel})`
      : recoveryDateLabel
      ? `Daily check-in · ${recoveryDateLabel}`
      : 'No data',
    sourceWorkout: workoutName,
    sourceDate: workoutDateLabel || recoveryDateLabel,
    breakdown,
    isNoData: false,
  };
}

/**
 * Mirrors computeVaultPoints & getVaultTier in src/lib/calculations.ts & analyticsService.ts.
 */
export function buildVaultPointsSource(params: {
  vaultPoints: number;
  vaultTier: VaultTier;
  totalVolume: number;
  workoutCount: number;
  workouts: readonly WorkoutLog[];
}): MetricSourceData {
  const formula =
    'floor(cumulative logged volume in kg ÷ 100). Tiers: Starter (1+ workout), Tier 2 (50 pts), Tier 3 (150 pts), Tier 4 (300 pts), Tier 5 (500 pts).';

  if (params.workoutCount <= 0) {
    return {
      kind: 'vault',
      title: 'Vault points',
      valueDisplay: 'No data',
      formula,
      sourceLabel: 'No data',
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true,
    };
  }

  const sortedByDate = [...params.workouts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const latest = sortedByDate[0] || null;
  const latestName = latest ? getWorkoutDisplayName(latest) : null;
  const latestDate = latest ? formatSourceDate(latest.date) : null;

  const breakdown: MetricSourceBreakdownRow[] = [
    { label: 'Cumulative volume', value: `${params.totalVolume.toLocaleString()} kg` },
    { label: 'Logged workouts', value: `${params.workoutCount}` },
    { label: 'Current tier', value: params.vaultTier },
  ];

  return {
    kind: 'vault',
    title: 'Vault points',
    valueDisplay: `${params.vaultPoints} pts`,
    formula,
    sourceLabel:
      latestName && latestDate
        ? `All logged workouts (latest: ${latestName} · ${latestDate})`
        : `${params.workoutCount} logged workout${params.workoutCount === 1 ? '' : 's'}`,
    sourceWorkout: latestName,
    sourceDate: latestDate,
    breakdown,
    isNoData: false,
  };
}
