import { Exercise, WorkoutLog } from '../types';
import { countLoggedSets } from './calculations';

export type MuscleZoneId =
  | 'chest'
  | 'front-delts'
  | 'biceps'
  | 'forearms'
  | 'abs'
  | 'quads'
  | 'calves'
  | 'rear-delts'
  | 'traps'
  | 'lats'
  | 'triceps'
  | 'glutes'
  | 'hamstrings';

export type MuscleRecoveryState = 'trained' | 'recovering' | 'rested' | 'no-data';

export interface MuscleZoneMeta {
  id: MuscleZoneId;
  label: string;
  views: ('front' | 'back')[];
  taxonomyTags: string[];
}

export interface MuscleRecoveryMetrics {
  status: MuscleRecoveryState;
  statusLabel: string;
  recoveryPercent: number | null;
  displayValue: string;
  hoursSince: number | null;
  lastTrainedAt: number | null;
}

export interface MuscleZoneStatus {
  zoneId: MuscleZoneId;
  label: string;
  status: MuscleRecoveryState;
  statusLabel: string;
  recoveryPercent: number | null;
  displayValue: string;
  lastTrainedAt: number | null;
  weeklySets: number;
}

export const TRAINED_WINDOW_HOURS = 48;
export const RECOVERING_WINDOW_HOURS = 96;

export const MUSCLE_ZONES: MuscleZoneMeta[] = [
  { id: 'chest', label: 'Chest', views: ['front'], taxonomyTags: ['Chest'] },
  {
    id: 'front-delts',
    label: 'Front Delts',
    views: ['front'],
    taxonomyTags: ['Front Delts', 'Lateral Delts', 'Shoulders'],
  },
  { id: 'biceps', label: 'Biceps', views: ['front'], taxonomyTags: ['Biceps'] },
  { id: 'forearms', label: 'Forearms', views: ['front'], taxonomyTags: ['Forearms', 'Wrists'] },
  { id: 'abs', label: 'Abs', views: ['front'], taxonomyTags: ['Abs', 'Core'] },
  { id: 'quads', label: 'Quads', views: ['front'], taxonomyTags: ['Quads', 'Legs'] },
  { id: 'calves', label: 'Calves', views: ['front', 'back'], taxonomyTags: ['Calves', 'Ankles'] },
  { id: 'traps', label: 'Traps', views: ['back'], taxonomyTags: ['Traps'] },
  { id: 'rear-delts', label: 'Rear Delts', views: ['back'], taxonomyTags: ['Rear Delts'] },
  {
    id: 'lats',
    label: 'Lats',
    views: ['back'],
    taxonomyTags: ['Lats', 'Upper Back', 'Mid Back', 'Lower Back', 'Spine'],
  },
  { id: 'triceps', label: 'Triceps', views: ['back'], taxonomyTags: ['Triceps'] },
  { id: 'glutes', label: 'Glutes', views: ['back'], taxonomyTags: ['Glutes', 'Hips'] },
  { id: 'hamstrings', label: 'Hamstrings', views: ['back'], taxonomyTags: ['Hamstrings'] },
];

export const MUSCLE_ZONE_BY_ID: Record<MuscleZoneId, MuscleZoneMeta> = MUSCLE_ZONES.reduce(
  (acc, zone) => {
    acc[zone.id] = zone;
    return acc;
  },
  {} as Record<MuscleZoneId, MuscleZoneMeta>
);

export const RECOVERY_STATE_LABELS: Record<MuscleRecoveryState, string> = {
  trained: 'Trained',
  recovering: 'Recovering',
  rested: 'Rested',
  'no-data': 'No data',
};

const EXACT_PRIMARY_TO_ZONE: Record<string, MuscleZoneId> = {
  chest: 'chest',
  lats: 'lats',
  'upper back': 'lats',
  'mid back': 'lats',
  'lower back': 'lats',
  spine: 'lats',
  traps: 'traps',
  'front delts': 'front-delts',
  'lateral delts': 'front-delts',
  shoulders: 'front-delts',
  'rear delts': 'rear-delts',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  wrists: 'forearms',
  abs: 'abs',
  core: 'abs',
  quads: 'quads',
  legs: 'quads',
  hamstrings: 'hamstrings',
  glutes: 'glutes',
  hips: 'glutes',
  calves: 'calves',
  ankles: 'calves',
};

export function mapPrimaryMuscleToZone(muscleName: string): MuscleZoneId | null {
  const normalized = muscleName.trim().toLowerCase();
  if (!normalized || normalized === 'full body') return null;

  const exact = EXACT_PRIMARY_TO_ZONE[normalized];
  if (exact) return exact;

  if (normalized.includes('chest') || normalized.includes('pec')) return 'chest';
  if (normalized.includes('rear delt') || normalized.includes('posterior delt')) return 'rear-delts';
  if (normalized.includes('delt') || normalized.includes('shoulder')) return 'front-delts';
  if (normalized.includes('trap')) return 'traps';
  if (
    normalized.includes('lat') ||
    normalized.includes('back') ||
    normalized.includes('rhomboid') ||
    normalized.includes('erector') ||
    normalized.includes('spine')
  ) {
    return 'lats';
  }
  if (normalized.includes('bicep') || normalized.includes('brachialis')) return 'biceps';
  if (normalized.includes('tricep')) return 'triceps';
  if (normalized.includes('forearm') || normalized.includes('wrist')) return 'forearms';
  if (
    normalized.includes('abs') ||
    normalized.includes('core') ||
    normalized.includes('oblique') ||
    normalized.includes('rectus')
  ) {
    return 'abs';
  }
  if (normalized.includes('hamstring')) return 'hamstrings';
  if (normalized.includes('glute') || normalized.includes('hip')) return 'glutes';
  if (normalized.includes('quad') || normalized.includes('leg')) return 'quads';
  if (
    normalized.includes('calf') ||
    normalized.includes('calves') ||
    normalized.includes('soleus') ||
    normalized.includes('gastrocnemius') ||
    normalized.includes('ankle')
  ) {
    return 'calves';
  }

  return null;
}

/**
 * Maps an exercise solely from its primaryMuscles (never secondaryMuscles),
 * deduplicated per zone so a single exercise log never double-counts a muscle zone.
 */
export function mapExerciseToPrimaryZones(exercise: Pick<Exercise, 'primaryMuscles'>): MuscleZoneId[] {
  const zones = new Set<MuscleZoneId>();
  for (const muscle of exercise.primaryMuscles || []) {
    const zoneId = mapPrimaryMuscleToZone(muscle);
    if (zoneId) zones.add(zoneId);
  }
  return Array.from(zones);
}

/**
 * Local Mon-Sun calendar week boundaries [startMs, endMs).
 */
export function getCalendarWeekBounds(nowMs: number = Date.now()): { startMs: number; endMs: number } {
  const d = new Date(nowMs);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return { startMs: start.getTime(), endMs: end.getTime() };
}

export function computeMuscleRecovery(
  lastTrainedAt: number | null,
  nowMs: number = Date.now()
): MuscleRecoveryMetrics {
  if (lastTrainedAt === null || !Number.isFinite(lastTrainedAt)) {
    return {
      status: 'no-data',
      statusLabel: RECOVERY_STATE_LABELS['no-data'],
      recoveryPercent: null,
      displayValue: '—',
      hoursSince: null,
      lastTrainedAt: null,
    };
  }

  const hoursSince = Math.max(0, (nowMs - lastTrainedAt) / (1000 * 60 * 60));

  if (hoursSince < TRAINED_WINDOW_HOURS) {
    const rawPct = Math.round((hoursSince / RECOVERING_WINDOW_HOURS) * 100);
    const recoveryPercent = Math.max(15, Math.min(99, rawPct));
    return {
      status: 'trained',
      statusLabel: RECOVERY_STATE_LABELS.trained,
      recoveryPercent,
      displayValue: `${recoveryPercent}%`,
      hoursSince,
      lastTrainedAt,
    };
  }

  if (hoursSince <= RECOVERING_WINDOW_HOURS) {
    const rawPct = Math.round((hoursSince / RECOVERING_WINDOW_HOURS) * 100);
    const recoveryPercent = Math.max(15, Math.min(99, rawPct));
    return {
      status: 'recovering',
      statusLabel: RECOVERY_STATE_LABELS.recovering,
      recoveryPercent,
      displayValue: `${recoveryPercent}%`,
      hoursSince,
      lastTrainedAt,
    };
  }

  return {
    status: 'rested',
    statusLabel: RECOVERY_STATE_LABELS.rested,
    recoveryPercent: 100,
    displayValue: '100%',
    hoursSince,
    lastTrainedAt,
  };
}

export function classifyRecoveryState(lastTrainedAt: number | null, nowMs: number = Date.now()): MuscleRecoveryState {
  return computeMuscleRecovery(lastTrainedAt, nowMs).status;
}

export function deriveMuscleStatuses(
  workouts: WorkoutLog[],
  allExercises: Exercise[],
  nowMs: number = Date.now()
): Record<MuscleZoneId, MuscleZoneStatus> {
  const exerciseMap = new Map<string, Exercise>();
  for (const ex of allExercises) {
    exerciseMap.set(ex.id, ex);
  }

  const lastTrainedMap = new Map<MuscleZoneId, number>();
  const weeklySetsMap = new Map<MuscleZoneId, number>();
  const { startMs: weekStartMs, endMs: weekEndMs } = getCalendarWeekBounds(nowMs);

  for (const workout of workouts) {
    if (!workout || !Array.isArray(workout.exercises)) continue;
    const workoutTs = new Date(workout.date).getTime();
    if (!Number.isFinite(workoutTs) || workoutTs > nowMs + 60_000) continue;

    const effectiveWorkoutTs = Math.min(workoutTs, nowMs);
    const inCurrentWeek = workoutTs >= weekStartMs && workoutTs < weekEndMs;

    for (const exLog of workout.exercises) {
      const completedSets = countLoggedSets(exLog.sets);
      if (completedSets <= 0) continue;

      const exercise = exerciseMap.get(exLog.exerciseId);
      if (!exercise) continue;

      const primaryZones = mapExerciseToPrimaryZones(exercise);
      for (const zoneId of primaryZones) {
        const prevLatest = lastTrainedMap.get(zoneId);
        if (prevLatest === undefined || effectiveWorkoutTs > prevLatest) {
          lastTrainedMap.set(zoneId, effectiveWorkoutTs);
        }
        if (inCurrentWeek) {
          weeklySetsMap.set(zoneId, (weeklySetsMap.get(zoneId) || 0) + completedSets);
        }
      }
    }
  }

  const result = {} as Record<MuscleZoneId, MuscleZoneStatus>;
  for (const zone of MUSCLE_ZONES) {
    const lastTrainedAt = lastTrainedMap.get(zone.id) ?? null;
    const weeklySets = weeklySetsMap.get(zone.id) ?? 0;
    const recovery = computeMuscleRecovery(lastTrainedAt, nowMs);
    result[zone.id] = {
      zoneId: zone.id,
      label: zone.label,
      status: recovery.status,
      statusLabel: recovery.statusLabel,
      recoveryPercent: recovery.recoveryPercent,
      displayValue: recovery.displayValue,
      lastTrainedAt,
      weeklySets,
    };
  }

  return result;
}

export function getExercisesForZone(zoneId: MuscleZoneId, allExercises: Exercise[]): Exercise[] {
  return allExercises
    .filter((ex) => mapExerciseToPrimaryZones(ex).includes(zoneId))
    .sort((a, b) => {
      const aWarmup = a.category === 'Warmup' ? 1 : 0;
      const bWarmup = b.category === 'Warmup' ? 1 : 0;
      if (aWarmup !== bWarmup) return aWarmup - bWarmup;
      return a.name.localeCompare(b.name);
    });
}
