import { Exercise, WorkoutLog } from '../types';
import {
  MuscleRecoveryState,
  MuscleZoneId,
  classifyRecoveryState,
  computeMuscleRecovery,
  getCalendarWeekBounds,
  mapPrimaryMuscleToZone,
} from './muscleStatus';
import { countLoggedSets } from './calculations';

export type SubMuscleId =
  // Front — Chest
  | 'chest-upper'
  | 'chest-mid'
  | 'chest-lower'
  // Delts (side visible front + back)
  | 'delt-front'
  | 'delt-side'
  | 'delt-rear'
  // Biceps
  | 'biceps-long'
  | 'biceps-short'
  // Forearms (visible front + back)
  | 'forearm-flexors'
  | 'forearm-extensors'
  // Abs & Obliques
  | 'abs-upper'
  | 'abs-lower'
  | 'obliques'
  // Quads
  | 'quad-rf'
  | 'quad-vl'
  | 'quad-vm'
  // Calves (visible front + back)
  | 'calf-gastroc-med'
  | 'calf-gastroc-lat'
  | 'calf-soleus'
  // Back — Traps
  | 'traps-upper'
  | 'traps-mid'
  | 'traps-lower'
  // Back — Triceps
  | 'triceps-long'
  | 'triceps-lat'
  | 'triceps-med'
  // Back — Lats
  | 'lats-upper'
  | 'lats-lower'
  // Back — Glutes
  | 'glutes-max'
  | 'glutes-med'
  // Back — Hamstrings
  | 'ham-bf'
  | 'ham-st';

export interface SubMuscleMeta {
  id: SubMuscleId;
  label: string;
  parentZoneId: MuscleZoneId;
  views: ('front' | 'back')[];
}

export const SUB_MUSCLES: readonly SubMuscleMeta[] = [
  { id: 'chest-upper', label: 'Upper chest', parentZoneId: 'chest', views: ['front'] },
  { id: 'chest-mid', label: 'Middle chest', parentZoneId: 'chest', views: ['front'] },
  { id: 'chest-lower', label: 'Lower chest', parentZoneId: 'chest', views: ['front'] },
  { id: 'delt-front', label: 'Front delts', parentZoneId: 'front-delts', views: ['front'] },
  { id: 'delt-side', label: 'Side delts', parentZoneId: 'front-delts', views: ['front', 'back'] },
  { id: 'delt-rear', label: 'Rear delts', parentZoneId: 'rear-delts', views: ['back'] },
  { id: 'biceps-long', label: 'Biceps — long head', parentZoneId: 'biceps', views: ['front'] },
  { id: 'biceps-short', label: 'Biceps — short head', parentZoneId: 'biceps', views: ['front'] },
  { id: 'forearm-flexors', label: 'Forearm flexors', parentZoneId: 'forearms', views: ['front', 'back'] },
  { id: 'forearm-extensors', label: 'Forearm extensors', parentZoneId: 'forearms', views: ['front', 'back'] },
  { id: 'abs-upper', label: 'Upper abs', parentZoneId: 'abs', views: ['front'] },
  { id: 'abs-lower', label: 'Lower abs', parentZoneId: 'abs', views: ['front'] },
  { id: 'obliques', label: 'Obliques', parentZoneId: 'abs', views: ['front'] },
  { id: 'quad-rf', label: 'Quads — rectus femoris', parentZoneId: 'quads', views: ['front'] },
  { id: 'quad-vl', label: 'Quads — vastus lateralis', parentZoneId: 'quads', views: ['front'] },
  { id: 'quad-vm', label: 'Quads — vastus medialis', parentZoneId: 'quads', views: ['front'] },
  { id: 'calf-gastroc-med', label: 'Calves — gastroc medial', parentZoneId: 'calves', views: ['front', 'back'] },
  { id: 'calf-gastroc-lat', label: 'Calves — gastroc lateral', parentZoneId: 'calves', views: ['front', 'back'] },
  { id: 'calf-soleus', label: 'Calves — soleus', parentZoneId: 'calves', views: ['front', 'back'] },
  { id: 'traps-upper', label: 'Upper traps', parentZoneId: 'traps', views: ['back'] },
  { id: 'traps-mid', label: 'Middle traps', parentZoneId: 'traps', views: ['back'] },
  { id: 'traps-lower', label: 'Lower traps', parentZoneId: 'traps', views: ['back'] },
  { id: 'triceps-long', label: 'Triceps — long head', parentZoneId: 'triceps', views: ['back'] },
  { id: 'triceps-lat', label: 'Triceps — lateral head', parentZoneId: 'triceps', views: ['back'] },
  { id: 'triceps-med', label: 'Triceps — medial head', parentZoneId: 'triceps', views: ['back'] },
  { id: 'lats-upper', label: 'Upper lats', parentZoneId: 'lats', views: ['back'] },
  { id: 'lats-lower', label: 'Lower lats', parentZoneId: 'lats', views: ['back'] },
  { id: 'glutes-max', label: 'Gluteus maximus', parentZoneId: 'glutes', views: ['back'] },
  { id: 'glutes-med', label: 'Gluteus medius', parentZoneId: 'glutes', views: ['back'] },
  { id: 'ham-bf', label: 'Hamstrings — biceps femoris', parentZoneId: 'hamstrings', views: ['back'] },
  { id: 'ham-st', label: 'Hamstrings — semitendinosus', parentZoneId: 'hamstrings', views: ['back'] },
];

export const SUB_MUSCLE_BY_ID: Record<SubMuscleId, SubMuscleMeta> = SUB_MUSCLES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SubMuscleId, SubMuscleMeta>
);

export interface SubMuscleTargetMapping {
  primary: SubMuscleId[];
  secondary: SubMuscleId[];
}

// Explicit catalogue mapping (primary full fill + secondary lighter violet @ 0.28).
export const EXERCISE_ID_SUB_MUSCLES: Record<string, SubMuscleTargetMapping> = {
  // Chest
  'incline-db-press': { primary: ['chest-upper'], secondary: ['chest-mid'] },
  'bench-press': { primary: ['chest-mid'], secondary: ['chest-upper', 'chest-lower'] },
  dips: { primary: ['chest-lower'], secondary: ['triceps-med'] },
  'cable-flyes-low-to-high': { primary: ['chest-lower'], secondary: [] },
  'dynamic-chest-stretch': { primary: ['chest-mid'], secondary: [] },

  // Delts
  'overhead-press': { primary: ['delt-front'], secondary: [] },
  'lateral-raise': { primary: ['delt-side'], secondary: [] },
  'face-pulls': { primary: ['delt-rear'], secondary: ['traps-mid'] },
  'band-pull-aparts': { primary: ['delt-rear'], secondary: ['traps-mid'] },
  'arm-circles': { primary: ['delt-front'], secondary: [] },
  'scapular-pushups': { primary: ['delt-front'], secondary: [] },
  'shoulder-dislocates': { primary: ['delt-front'], secondary: [] },

  // Biceps & Forearms
  // Plain curl defaults to biceps long head; hammer curl maps to forearm extensors primary + biceps long secondary (no brachialis path).
  'heavy-barbell-curls': { primary: ['biceps-long'], secondary: [] },
  'preacher-curl': { primary: ['biceps-short'], secondary: [] },
  'hammer-curl': { primary: ['forearm-extensors'], secondary: ['biceps-long'] },
  'wrist-circles': { primary: ['forearm-flexors'], secondary: [] },

  // Triceps
  'overhead-cable-extension': { primary: ['triceps-long'], secondary: [] },
  'rope-pushdowns': { primary: ['triceps-lat'], secondary: ['triceps-med'] },
  skullcrushers: { primary: ['triceps-long'], secondary: ['triceps-lat'] },
  'close-grip-bench': { primary: ['triceps-med'], secondary: [] },

  // Traps & Lats
  'db-shrugs': { primary: ['traps-upper'], secondary: [] },
  'barbell-rows': { primary: ['traps-mid'], secondary: ['lats-lower'] },
  'cable-rows': { primary: ['traps-mid'], secondary: ['lats-lower'] },
  'single-arm-db-row': { primary: ['traps-mid'], secondary: ['lats-lower'] },
  'weighted-pullups': { primary: ['lats-upper'], secondary: [] },
  'lat-pulldown': { primary: ['lats-upper'], secondary: [] },
  'cat-cow': { primary: ['lats-lower'], secondary: [] },

  // Abs & Core
  'cable-crunch': { primary: ['abs-upper'], secondary: [] },
  'weighted-plank': { primary: ['abs-upper'], secondary: [] },
  'bird-dog': { primary: ['abs-upper'], secondary: [] },
  'hanging-leg-raises': { primary: ['abs-lower'], secondary: [] },

  // Quads
  squat: { primary: ['quad-rf'], secondary: ['quad-vl', 'quad-vm'] },
  'hack-squat': { primary: ['quad-rf'], secondary: ['quad-vl', 'quad-vm'] },
  'bodyweight-squats': { primary: ['quad-rf'], secondary: ['quad-vl', 'quad-vm'] },
  'leg-extensions': { primary: ['quad-rf'], secondary: ['quad-vm'] },
  'bulgarian-split-squat': { primary: ['quad-vm'], secondary: ['quad-rf'] },

  // Hamstrings & Glutes
  rdl: { primary: ['ham-bf'], secondary: ['ham-st', 'glutes-max'] },
  deadlift: { primary: ['ham-bf'], secondary: ['ham-st', 'glutes-max'] },
  'leg-curls': { primary: ['ham-st'], secondary: [] },
  inchworms: { primary: ['ham-bf'], secondary: [] },
  'glute-bridges': { primary: ['glutes-max'], secondary: ['glutes-med'] },
  'leg-swings': { primary: ['glutes-med'], secondary: [] },
  'hip-circles': { primary: ['glutes-med'], secondary: [] },

  // Calves (explicit exception: plain standing calf raise hits both gastrocnemius medial + lateral heads primary)
  'standing-calf-raise': { primary: ['calf-gastroc-med', 'calf-gastroc-lat'], secondary: [] },
  'seated-calf-raise': { primary: ['calf-soleus'], secondary: [] },
  'ankle-circles': { primary: ['calf-soleus'], secondary: [] },
};

// Documented default sub-muscle when a custom/unknown exercise specifies only a parent muscle group.
export const PARENT_DEFAULT_SUB_MUSCLE: Record<MuscleZoneId, SubMuscleId> = {
  chest: 'chest-mid',
  'front-delts': 'delt-front',
  'rear-delts': 'delt-rear',
  biceps: 'biceps-long',
  triceps: 'triceps-long',
  forearms: 'forearm-flexors',
  abs: 'abs-upper',
  traps: 'traps-upper',
  lats: 'lats-upper',
  quads: 'quad-vl',
  hamstrings: 'ham-bf',
  glutes: 'glutes-max',
  calves: 'calf-gastroc-med',
};

function dedupe(ids: SubMuscleId[]): SubMuscleId[] {
  return Array.from(new Set(ids));
}

export function resolveSubMuscleMapping(
  exercise: Pick<Exercise, 'id' | 'name' | 'primaryMuscles'>
): SubMuscleTargetMapping {
  const exact = EXERCISE_ID_SUB_MUSCLES[exercise.id];
  if (exact) {
    return {
      primary: dedupe(exact.primary),
      secondary: dedupe(exact.secondary.filter((s) => !exact.primary.includes(s))),
    };
  }

  const name = (exercise.name || '').trim().toLowerCase();
  const primaryText = (exercise.primaryMuscles || []).join(' ').trim().toLowerCase();

  // Chest
  if (primaryText.includes('chest') || primaryText.includes('pec')) {
    if (name.includes('incline')) return { primary: ['chest-upper'], secondary: ['chest-mid'] };
    if (name.includes('decline') || name.includes('dip') || name.includes('high-to-low') || name.includes('low-to-high')) {
      return { primary: ['chest-lower'], secondary: [] };
    }
    return { primary: ['chest-mid'], secondary: ['chest-upper', 'chest-lower'] };
  }

  // Delts
  if (name.includes('lateral raise') || name.includes('upright row') || primaryText.includes('lateral delt')) {
    return { primary: ['delt-side'], secondary: [] };
  }
  if (name.includes('face pull') || name.includes('reverse fly') || name.includes('rear') || name.includes('pull-apart')) {
    return { primary: ['delt-rear'], secondary: name.includes('face pull') ? ['traps-mid'] : [] };
  }
  if (name.includes('overhead press') || name.includes('shoulder press') || name.includes('front raise')) {
    return { primary: ['delt-front'], secondary: [] };
  }

  // Biceps / Forearms
  if (name.includes('hammer curl')) {
    return { primary: ['forearm-extensors'], secondary: ['biceps-long'] };
  }
  if (name.includes('preacher') || name.includes('concentration') || name.includes('spider')) {
    return { primary: ['biceps-short'], secondary: [] };
  }
  if (name.includes('incline curl') || name.includes('curl') && primaryText.includes('bicep')) {
    return { primary: ['biceps-long'], secondary: [] };
  }
  if (name.includes('reverse wrist') || name.includes('reverse curl')) {
    return { primary: ['forearm-extensors'], secondary: [] };
  }
  if (name.includes('wrist curl') || name.includes('grip') || primaryText.includes('forearm') || primaryText.includes('wrist')) {
    return { primary: ['forearm-flexors'], secondary: [] };
  }

  // Triceps
  if (name.includes('overhead') && name.includes('ext')) {
    return { primary: ['triceps-long'], secondary: [] };
  }
  if (name.includes('skull')) {
    return { primary: ['triceps-long'], secondary: ['triceps-lat'] };
  }
  if (name.includes('reverse-grip') && name.includes('pushdown')) {
    return { primary: ['triceps-med'], secondary: [] };
  }
  if (name.includes('pushdown') || name.includes('kickback') && primaryText.includes('tricep')) {
    return { primary: ['triceps-lat'], secondary: ['triceps-med'] };
  }
  if (name.includes('close-grip') || name.includes('close grip') || (name.includes('dip') && primaryText.includes('tricep'))) {
    return { primary: ['triceps-med'], secondary: [] };
  }

  // Traps & Lats
  if (name.includes('shrug') || name.includes('farmer')) {
    return { primary: ['traps-upper'], secondary: [] };
  }
  if (name.includes('y-raise') || name.includes('prone incline')) {
    return { primary: ['traps-lower'], secondary: [] };
  }
  if (name.includes('chest-supported') || name.includes('row')) {
    return { primary: ['traps-mid'], secondary: ['lats-lower'] };
  }
  if (name.includes('pulldown') && name.includes('straight')) {
    return { primary: ['lats-lower'], secondary: [] };
  }
  if (name.includes('pulldown') || name.includes('pull-up') || name.includes('pullup') || name.includes('chin-up')) {
    return { primary: ['lats-upper'], secondary: [] };
  }

  // Abs / Obliques
  if (name.includes('russian') || name.includes('side bend') || name.includes('woodchop') || primaryText.includes('oblique')) {
    return { primary: ['obliques'], secondary: [] };
  }
  if (name.includes('leg raise') || name.includes('reverse crunch')) {
    return { primary: ['abs-lower'], secondary: [] };
  }
  if (name.includes('crunch') || name.includes('sit-up') || name.includes('situp') || name.includes('plank')) {
    return { primary: ['abs-upper'], secondary: [] };
  }

  // Quads
  if (name.includes('leg extension') || name.includes('sissy')) {
    return { primary: ['quad-rf'], secondary: ['quad-vm'] };
  }
  if (name.includes('split squat') || name.includes('step-up') || name.includes('step up') || name.includes('close-stance') || name.includes('lunge')) {
    return { primary: ['quad-vm'], secondary: ['quad-rf'] };
  }
  if (name.includes('squat') || name.includes('leg press')) {
    return { primary: ['quad-rf'], secondary: ['quad-vl', 'quad-vm'] };
  }

  // Hamstrings
  if (name.includes('romanian') || name.includes('rdl') || name.includes('stiff-leg') || name.includes('good morning')) {
    return { primary: ['ham-bf'], secondary: ['ham-st', 'glutes-max'] };
  }
  if (name.includes('leg curl') || name.includes('nordic')) {
    return { primary: ['ham-st'], secondary: [] };
  }

  // Glutes
  if (name.includes('abduction') || name.includes('lateral band walk')) {
    return { primary: ['glutes-med'], secondary: [] };
  }
  if (name.includes('hip thrust') || name.includes('glute bridge') || name.includes('kickback')) {
    return { primary: ['glutes-max'], secondary: ['glutes-med'] };
  }

  // Calves
  if (name.includes('seated') && name.includes('calf') || name.includes('bent-knee') && name.includes('calf')) {
    return { primary: ['calf-soleus'], secondary: [] };
  }
  if (name.includes('toes-out') && name.includes('calf')) {
    return { primary: ['calf-gastroc-med'], secondary: [] };
  }
  if (name.includes('toes-in') && name.includes('calf')) {
    return { primary: ['calf-gastroc-lat'], secondary: [] };
  }
  if (name.includes('standing') && name.includes('calf')) {
    return { primary: ['calf-gastroc-med', 'calf-gastroc-lat'], secondary: [] };
  }

  // Fallback to documented parent default sub-muscle (never fill whole parent).
  const fallbackPrimary: SubMuscleId[] = [];
  for (const muscle of exercise.primaryMuscles || []) {
    const parent = mapPrimaryMuscleToZone(muscle);
    if (parent) fallbackPrimary.push(PARENT_DEFAULT_SUB_MUSCLE[parent]);
  }
  return {
    primary: dedupe(fallbackPrimary),
    secondary: [],
  };
}

export interface LoggedExerciseContribution {
  exerciseId: string;
  name: string;
  sets: number;
  lastTrainedAt: number;
}

export interface SubMuscleStatus {
  subId: SubMuscleId;
  label: string;
  parentZoneId: MuscleZoneId;
  status: MuscleRecoveryState;
  statusLabel: string;
  recoveryPercent: number | null;
  displayValue: string;
  isSecondaryActive: boolean;
  lastTrainedAt: number | null;
  weeklySets: number;
  secondaryWeeklySets: number;
  primaryExercises: LoggedExerciseContribution[];
  secondaryExercises: LoggedExerciseContribution[];
}

export function deriveSubMuscleStatuses(
  workouts: WorkoutLog[],
  allExercises: Exercise[],
  nowMs: number = Date.now()
): Record<SubMuscleId, SubMuscleStatus> {
  const exerciseMap = new Map<string, Exercise>();
  for (const ex of allExercises) {
    exerciseMap.set(ex.id, ex);
  }

  const primaryLast = new Map<SubMuscleId, number>();
  const secondaryLast = new Map<SubMuscleId, number>();
  const primaryWeeklySets = new Map<SubMuscleId, number>();
  const secondaryWeeklySets = new Map<SubMuscleId, number>();
  const primaryExMap = new Map<SubMuscleId, Map<string, LoggedExerciseContribution>>();
  const secondaryExMap = new Map<SubMuscleId, Map<string, LoggedExerciseContribution>>();

  const { startMs: weekStartMs, endMs: weekEndMs } = getCalendarWeekBounds(nowMs);

  const recordExercise = (
    bucket: Map<SubMuscleId, Map<string, LoggedExerciseContribution>>,
    subId: SubMuscleId,
    exerciseId: string,
    name: string,
    sets: number,
    ts: number
  ) => {
    let map = bucket.get(subId);
    if (!map) {
      map = new Map();
      bucket.set(subId, map);
    }
    const existing = map.get(exerciseId);
    if (existing) {
      existing.sets += sets;
      if (ts > existing.lastTrainedAt) existing.lastTrainedAt = ts;
    } else {
      map.set(exerciseId, { exerciseId, name, sets, lastTrainedAt: ts });
    }
  };

  for (const workout of workouts) {
    if (!workout || !Array.isArray(workout.exercises)) continue;
    const workoutTs = new Date(workout.date).getTime();
    if (!Number.isFinite(workoutTs) || workoutTs > nowMs + 60_000) continue;

    const effectiveTs = Math.min(workoutTs, nowMs);
    const inCurrentWeek = workoutTs >= weekStartMs && workoutTs < weekEndMs;

    for (const exLog of workout.exercises) {
      const completedSets = countLoggedSets(exLog.sets);
      if (completedSets <= 0) continue;

      const exercise = exerciseMap.get(exLog.exerciseId);
      const displayName = exLog.exerciseName || exercise?.name || exLog.exerciseId;
      const mapping = resolveSubMuscleMapping(
        exercise ?? {
          id: exLog.exerciseId,
          name: displayName,
          primaryMuscles: [],
        }
      );

      for (const subId of mapping.primary) {
        const prev = primaryLast.get(subId);
        if (prev === undefined || effectiveTs > prev) primaryLast.set(subId, effectiveTs);
        if (inCurrentWeek) {
          primaryWeeklySets.set(subId, (primaryWeeklySets.get(subId) || 0) + completedSets);
        }
        recordExercise(primaryExMap, subId, exLog.exerciseId, displayName, completedSets, effectiveTs);
      }

      for (const subId of mapping.secondary) {
        const prev = secondaryLast.get(subId);
        if (prev === undefined || effectiveTs > prev) secondaryLast.set(subId, effectiveTs);
        if (inCurrentWeek) {
          secondaryWeeklySets.set(subId, (secondaryWeeklySets.get(subId) || 0) + completedSets);
        }
        recordExercise(secondaryExMap, subId, exLog.exerciseId, displayName, completedSets, effectiveTs);
      }
    }
  }

  const result = {} as Record<SubMuscleId, SubMuscleStatus>;
  for (const meta of SUB_MUSCLES) {
    const lastTrainedAt = primaryLast.get(meta.id) ?? null;
    const recovery = computeMuscleRecovery(lastTrainedAt, nowMs);
    const secLast = secondaryLast.get(meta.id) ?? null;
    const secState = classifyRecoveryState(secLast, nowMs);
    const isSecondaryActive = secState === 'trained' || secState === 'recovering';

    const pList = Array.from(primaryExMap.get(meta.id)?.values() ?? []).sort(
      (a, b) => b.lastTrainedAt - a.lastTrainedAt
    );
    const sList = Array.from(secondaryExMap.get(meta.id)?.values() ?? []).sort(
      (a, b) => b.lastTrainedAt - a.lastTrainedAt
    );

    result[meta.id] = {
      subId: meta.id,
      label: meta.label,
      parentZoneId: meta.parentZoneId,
      status: recovery.status,
      statusLabel: recovery.statusLabel,
      recoveryPercent: recovery.recoveryPercent,
      displayValue: recovery.displayValue,
      isSecondaryActive,
      lastTrainedAt,
      weeklySets: primaryWeeklySets.get(meta.id) ?? 0,
      secondaryWeeklySets: secondaryWeeklySets.get(meta.id) ?? 0,
      primaryExercises: pList,
      secondaryExercises: sList,
    };
  }

  return result;
}

export interface SubMuscleCatalogueExercise {
  exercise: Exercise;
  role: 'primary' | 'secondary';
}

/**
 * Returns all catalogue exercises (including custom exercises) targeting the given sub-muscle
 * as primary or secondary, independent of logged workout history.
 * Deduplicated with Primary winning if somehow listed in both.
 * Sorted Primary first, then Secondary; main lifts before Warmups, then alphabetical by name.
 */
export function getExercisesTargetingSubMuscle(
  subId: SubMuscleId,
  allExercises: Exercise[]
): SubMuscleCatalogueExercise[] {
  const primaries: SubMuscleCatalogueExercise[] = [];
  const secondaries: SubMuscleCatalogueExercise[] = [];
  const seen = new Set<string>();

  for (const exercise of allExercises) {
    if (!exercise || seen.has(exercise.id)) continue;
    const mapping = resolveSubMuscleMapping(exercise);
    if (mapping.primary.includes(subId)) {
      seen.add(exercise.id);
      primaries.push({ exercise, role: 'primary' });
    } else if (mapping.secondary.includes(subId)) {
      seen.add(exercise.id);
      secondaries.push({ exercise, role: 'secondary' });
    }
  }

  const sortGroup = (a: SubMuscleCatalogueExercise, b: SubMuscleCatalogueExercise) => {
    const aWarmup = a.exercise.category === 'Warmup' ? 1 : 0;
    const bWarmup = b.exercise.category === 'Warmup' ? 1 : 0;
    if (aWarmup !== bWarmup) return aWarmup - bWarmup;
    return a.exercise.name.localeCompare(b.exercise.name);
  };

  primaries.sort(sortGroup);
  secondaries.sort(sortGroup);
  return [...primaries, ...secondaries];
}
