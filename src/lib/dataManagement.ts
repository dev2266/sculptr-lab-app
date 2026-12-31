import type {
  BodyMeasurementEntry,
  Exercise,
  NutrientEntry,
  RecoveryLog,
  UserSettings,
  WorkoutLog,
} from '../types';

export const APP_VERSION = '1.0.0';
export const BACKUP_FORMAT = 'sculptr-lab-backup';
export const BACKUP_SCHEMA_VERSION = 7;
export const DELETE_CONFIRM_TEXT = 'DELETE';

export const BACKUP_STORE_NAMES = [
  'workouts',
  'nutrition',
  'recovery',
  'settings',
  'targets',
  'frequency',
  'custom_foods',
  'custom_exercises',
  'body_measurements',
  'custom_assets',
  'pump_images',
] as const;

export type BackupStoreName = (typeof BACKUP_STORE_NAMES)[number];

export type BackupStoreCounts = Record<BackupStoreName, number>;

export const BACKUP_STORE_LABELS: Record<BackupStoreName, string> = {
  workouts: 'workouts',
  nutrition: 'nutrition',
  recovery: 'recovery',
  settings: 'settings',
  targets: 'targets',
  frequency: 'frequency',
  custom_foods: 'custom_foods',
  custom_exercises: 'custom_exercises',
  body_measurements: 'body_measurements',
  custom_assets: 'custom_assets',
  pump_images: 'pump_images',
};

export interface NormalizedBackupData {
  workouts: WorkoutLog[];
  nutrition: NutrientEntry[];
  recovery: RecoveryLog[];
  settings: UserSettings | null;
  targets: Array<{ exerciseId: string; [key: string]: unknown }>;
  frequency: Array<{ id: string; [key: string]: unknown }>;
  custom_foods: Array<{ id: string; [key: string]: unknown }>;
  custom_exercises: Exercise[];
  body_measurements: BodyMeasurementEntry[];
  custom_assets: Record<string, { customAnatomyImage?: string }>;
  pump_images: Array<{ date: string; imageData: string }>;
}

export interface BackupPayload {
  format: typeof BACKUP_FORMAT;
  app: 'sculptr-lab';
  version: number;
  exportedAt: string;
  counts: BackupStoreCounts;
  data: NormalizedBackupData;
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  format?: string;
  version?: number;
  exportedAt?: string;
  counts?: BackupStoreCounts;
  normalized?: NormalizedBackupData;
}

export const LOCAL_STORAGE_KEYS_TO_CLEAR = [
  'elite-growth-master-key',
  'pendingWeights',
  'sculptr_in_progress_session',
  'sculptr_workout_start_time',
  'sculptr_workout_last_activity',
  'sculptr_rest_end_time',
  'sculptr_rest_duration',
  'sculptr_rest_paused_left',
  'sculptr_rest_exercise',
  'sculptr_rest_source_key',
  'sculptr_logging_active',
  'sculptr_active_plan',
  'sculptr_active_day',
  'sculptr_free_session_day',
  'sculptr_exercise_rest_prefs',
  'sculptr_exercise_tempo_prefs',
  'sculptr_logged_rest_days',
  'sculptr_split_rest_overrides',
  'sculptr_superset_groups',
  'sculptr_active_workout_notes',
  'sculptr_onboarding_version',
  'sculptr_progression_state',
  'sculptr_next_reminder_at',
  'sculptr_custom_exercises_cache',
  'nutritionEntries',
  'last_backup_time',
  'sculptr_local_notice_dismissed',
  'sculptr_first_save_recorded',
  'sculptr_export_reminder_dismissed',
  'sculptr_last_export_at',
] as const;

export const SESSION_STORAGE_KEYS_TO_CLEAR = [
  'sculptr_stale_session_ack',
  'sculptr_last_finished_summary',
  'sculptr_active_tab',
  'sculptr_chunk_reload_at',
] as const;

export function isAppSessionKeyToClear(key: string): boolean {
  return (
    (SESSION_STORAGE_KEYS_TO_CLEAR as readonly string[]).includes(key) ||
    key.startsWith('sculptr_scroll_')
  );
}

/**
 * Exact uppercase match required to enable destructive "Delete all local data" confirmation.
 */
export function isDeleteConfirmationValid(value: string): boolean {
  return value === DELETE_CONFIRM_TEXT;
}

export function createEmptyBackupCounts(): BackupStoreCounts {
  return {
    workouts: 0,
    nutrition: 0,
    recovery: 0,
    settings: 0,
    targets: 0,
    frequency: 0,
    custom_foods: 0,
    custom_exercises: 0,
    body_measurements: 0,
    custom_assets: 0,
    pump_images: 0,
  };
}

export function computeBackupCounts(data: NormalizedBackupData): BackupStoreCounts {
  return {
    workouts: data.workouts.length,
    nutrition: data.nutrition.length,
    recovery: data.recovery.length,
    settings: data.settings ? 1 : 0,
    targets: data.targets.length,
    frequency: data.frequency.length,
    custom_foods: data.custom_foods.length,
    custom_exercises: data.custom_exercises.length,
    body_measurements: data.body_measurements.length,
    custom_assets: Object.keys(data.custom_assets).length,
    pump_images: data.pump_images.length,
  };
}

export function getTotalBackupRecordCount(counts: BackupStoreCounts): number {
  return BACKUP_STORE_NAMES.reduce((sum, name) => sum + (counts[name] || 0), 0);
}

export function formatBackupCountsSummary(counts: BackupStoreCounts): string {
  return BACKUP_STORE_NAMES.map((name) => `${BACKUP_STORE_LABELS[name]}: ${counts[name]}`).join(', ');
}

export function getBackupFilename(date: Date = new Date()): string {
  const isoDate = date.toISOString().split('T')[0];
  return `sculptr-lab-backup-${isoDate}.json`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function dedupeByKey<T>(items: T[], getKey: (item: T) => string): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    map.set(getKey(item), item);
  }
  return Array.from(map.values());
}

/**
 * Strictly validates backup format/version/structure before any write occurs.
 * Deduplicates records by stable ID so re-import counts match stored counts exactly.
 */
export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!isPlainObject(raw)) {
    return { valid: false, error: 'Backup file must be a JSON object.' };
  }

  // Reject files that explicitly declare an unrelated format or app identifier.
  if (raw.format !== undefined && raw.format !== BACKUP_FORMAT) {
    return { valid: false, error: 'Unsupported backup format. Expected a Sculptr Lab JSON backup.' };
  }
  if (raw.app !== undefined && raw.app !== 'sculptr-lab') {
    return { valid: false, error: 'Backup file belongs to a different application.' };
  }
  if (raw.version !== undefined) {
    if (
      typeof raw.version !== 'number' ||
      !Number.isInteger(raw.version) ||
      raw.version < 1 ||
      raw.version > BACKUP_SCHEMA_VERSION
    ) {
      return {
        valid: false,
        error: `Unsupported backup version (${String(raw.version)}). Expected version 1 to ${BACKUP_SCHEMA_VERSION}.`,
      };
    }
  }
  if (raw.exportedAt !== undefined) {
    if (typeof raw.exportedAt !== 'string' || Number.isNaN(Date.parse(raw.exportedAt))) {
      return { valid: false, error: 'Invalid backup metadata: exportedAt must be a valid date string.' };
    }
  }

  const hasDataWrapper = 'data' in raw;
  if (hasDataWrapper && !isPlainObject(raw.data)) {
    return { valid: false, error: 'Invalid backup: data field must be an object.' };
  }
  const root = hasDataWrapper ? (raw.data as Record<string, unknown>) : raw;

  const recognizedKeys = BACKUP_STORE_NAMES;
  const hasRecognizedKey = recognizedKeys.some((key) => key in root);
  if (!hasRecognizedKey) {
    return { valid: false, error: 'Unrecognized backup format. No Sculptr Lab data found.' };
  }

  const arrayStoreKeys: BackupStoreName[] = [
    'workouts',
    'nutrition',
    'targets',
    'frequency',
    'custom_foods',
    'custom_exercises',
    'body_measurements',
    'pump_images',
  ];
  for (const key of arrayStoreKeys) {
    if (root[key] !== undefined && !Array.isArray(root[key])) {
      return { valid: false, error: `Invalid backup: "${key}" must be an array.` };
    }
  }

  if (root.recovery !== undefined && !Array.isArray(root.recovery)) {
    // Allow legacy single-object recovery backups only when it has a string date.
    if (!(isPlainObject(root.recovery) && typeof root.recovery.date === 'string')) {
      return { valid: false, error: 'Invalid backup: "recovery" must be an array.' };
    }
  }

  if (root.settings !== undefined && root.settings !== null && !isPlainObject(root.settings)) {
    return { valid: false, error: 'Invalid backup: "settings" must be an object or null.' };
  }

  if (root.custom_assets !== undefined && !isPlainObject(root.custom_assets)) {
    return { valid: false, error: 'Invalid backup: "custom_assets" must be an object.' };
  }

  // Validate individual record shapes strictly.
  const rawWorkouts = (root.workouts as unknown[]) ?? [];
  const workouts: WorkoutLog[] = [];
  for (const item of rawWorkouts) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id || !Array.isArray(item.exercises)) {
      return { valid: false, error: 'Invalid backup: every workout must include an id and exercises array.' };
    }
    workouts.push(item as unknown as WorkoutLog);
  }

  const rawRecovery = Array.isArray(root.recovery)
    ? root.recovery
    : isPlainObject(root.recovery) && typeof root.recovery.date === 'string'
    ? [root.recovery]
    : [];
  const recovery: RecoveryLog[] = [];
  for (const item of rawRecovery) {
    if (!isPlainObject(item) || typeof item.date !== 'string' || !item.date) {
      return { valid: false, error: 'Invalid backup: every recovery record must include a date.' };
    }
    recovery.push(item as unknown as RecoveryLog);
  }

  const rawNutrition = (root.nutrition as unknown[]) ?? [];
  const nutrition: NutrientEntry[] = [];
  for (const item of rawNutrition) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id || typeof item.foodName !== 'string') {
      return { valid: false, error: 'Invalid backup: every nutrition entry must include an id and foodName.' };
    }
    nutrition.push(item as unknown as NutrientEntry);
  }

  const rawTargets = (root.targets as unknown[]) ?? [];
  const targets: Array<{ exerciseId: string; [key: string]: unknown }> = [];
  for (const item of rawTargets) {
    if (!isPlainObject(item) || typeof item.exerciseId !== 'string' || !item.exerciseId) {
      return { valid: false, error: 'Invalid backup: every target must include an exerciseId.' };
    }
    targets.push(item as { exerciseId: string; [key: string]: unknown });
  }

  const rawFrequency = (root.frequency as unknown[]) ?? [];
  const frequency: Array<{ id: string; [key: string]: unknown }> = [];
  for (const item of rawFrequency) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id) {
      return { valid: false, error: 'Invalid backup: every frequency item must include an id.' };
    }
    frequency.push(item as { id: string; [key: string]: unknown });
  }

  const rawCustomFoods = (root.custom_foods as unknown[]) ?? [];
  const custom_foods: Array<{ id: string; [key: string]: unknown }> = [];
  for (const item of rawCustomFoods) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id) {
      return { valid: false, error: 'Invalid backup: every custom food must include an id.' };
    }
    custom_foods.push(item as { id: string; [key: string]: unknown });
  }

  const rawCustomExercises = (root.custom_exercises as unknown[]) ?? [];
  const custom_exercises: Exercise[] = [];
  for (const item of rawCustomExercises) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id || typeof item.name !== 'string') {
      return { valid: false, error: 'Invalid backup: every custom exercise must include an id and name.' };
    }
    custom_exercises.push({ ...(item as unknown as Exercise), isCustom: true });
  }

  const rawMeasurements = (root.body_measurements as unknown[]) ?? [];
  const body_measurements: BodyMeasurementEntry[] = [];
  for (const item of rawMeasurements) {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id || typeof item.date !== 'string' || !item.date) {
      return { valid: false, error: 'Invalid backup: every body measurement must include an id and date.' };
    }
    body_measurements.push(item as unknown as BodyMeasurementEntry);
  }

  const custom_assets: Record<string, { customAnatomyImage?: string }> = {};
  if (isPlainObject(root.custom_assets)) {
    for (const [exerciseId, val] of Object.entries(root.custom_assets)) {
      if (!exerciseId || !isPlainObject(val)) {
        return { valid: false, error: 'Invalid backup: custom_assets entries must be objects keyed by exerciseId.' };
      }
      custom_assets[exerciseId] = val as { customAnatomyImage?: string };
    }
  }

  const rawPumpImages = (root.pump_images as unknown[]) ?? [];
  const pump_images: Array<{ date: string; imageData: string }> = [];
  for (const item of rawPumpImages) {
    if (!isPlainObject(item) || typeof item.date !== 'string' || !item.date || typeof item.imageData !== 'string') {
      return { valid: false, error: 'Invalid backup: every pump image must include a date and imageData.' };
    }
    pump_images.push({ date: item.date, imageData: item.imageData });
  }

  const settings: UserSettings | null = isPlainObject(root.settings)
    ? (root.settings as unknown as UserSettings)
    : null;

  const normalized: NormalizedBackupData = {
    workouts: dedupeByKey(workouts, (w) => w.id),
    nutrition: dedupeByKey(nutrition, (n) => n.id),
    recovery: dedupeByKey(recovery, (r) => r.date),
    settings,
    targets: dedupeByKey(targets, (t) => t.exerciseId),
    frequency: dedupeByKey(frequency, (f) => f.id),
    custom_foods: dedupeByKey(custom_foods, (f) => f.id),
    custom_exercises: dedupeByKey(custom_exercises, (e) => e.id),
    body_measurements: dedupeByKey(body_measurements, (m) => m.id),
    custom_assets,
    pump_images: dedupeByKey(pump_images, (p) => p.date),
  };

  return {
    valid: true,
    format: typeof raw.format === 'string' ? raw.format : undefined,
    version: typeof raw.version === 'number' ? raw.version : undefined,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : undefined,
    counts: computeBackupCounts(normalized),
    normalized,
  };
}
