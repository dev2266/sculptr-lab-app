import { SplitPlan, UserSettings } from '../types';
import { initDB } from './db';
import {
  PROTEIN_GRAMS_PER_KG,
  computeProteinTargetGrams,
} from './calculations';

export const ONBOARDING_VERSION = 1;
export const ONBOARDING_FLAG_KEY = 'sculptr_onboarding_version';

export type FitnessGoal = 'build_muscle' | 'lose_fat' | 'strength';
export type TrainingDaysPerWeek = 3 | 4 | 5 | 6;

export const GOAL_OPTIONS: ReadonlyArray<{ id: FitnessGoal; label: string }> = [
  { id: 'build_muscle', label: 'Build muscle' },
  { id: 'lose_fat', label: 'Lose fat' },
  { id: 'strength', label: 'Strength' },
];

export const DAYS_PER_WEEK_OPTIONS: readonly TrainingDaysPerWeek[] = [3, 4, 5, 6];

/**
 * Exact 1-to-1 mapping from training days/week to existing SplitPlans in splitTemplates.ts:
 * - 3-Day Full Body (training days: Day 1, 3, 5)
 * - 4-Day Elite Growth (training days: Day 1, 2, 4, 5)
 * - 5-Day Bro Split (training days: Day 1, 2, 3, 4, 5)
 * - 6-Day PPL (training days: Day 1, 2, 3, 4, 5, 6)
 */
export const DAYS_TO_PROGRAMME: Record<TrainingDaysPerWeek, SplitPlan> = {
  3: '3-Day Full Body',
  4: '4-Day Elite Growth',
  5: '5-Day Bro Split',
  6: '6-Day PPL',
};

export function matchProgrammeForSetup(
  days: TrainingDaysPerWeek,
  _goal?: FitnessGoal | null
): SplitPlan {
  return DAYS_TO_PROGRAMME[days];
}

export function inferDaysFromPlan(plan: SplitPlan): TrainingDaysPerWeek {
  switch (plan) {
    case '3-Day Full Body':
      return 3;
    case '4-Day Elite Growth':
      return 4;
    case '5-Day Bro Split':
      return 5;
    case '6-Day PPL':
      return 6;
    default:
      return 4;
  }
}

export const MIN_BODY_WEIGHT_KG = 25;
export const MAX_BODY_WEIGHT_KG = 300;

export interface BodyWeightValidationResult {
  isEmpty: boolean;
  valid: boolean;
  valueKg: number | null;
  error: string | null;
}

export function validateBodyWeightInput(raw: string): BodyWeightValidationResult {
  const trimmed = raw.trim().replace(',', '.');
  if (trimmed === '') {
    return { isEmpty: true, valid: true, valueKg: null, error: null };
  }
  if (!/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return {
      isEmpty: false,
      valid: false,
      valueKg: null,
      error: 'Enter a valid number in kg, or leave blank.',
    };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < MIN_BODY_WEIGHT_KG || num > MAX_BODY_WEIGHT_KG) {
    return {
      isEmpty: false,
      valid: false,
      valueKg: null,
      error: `Enter a weight between ${MIN_BODY_WEIGHT_KG} and ${MAX_BODY_WEIGHT_KG} kg, or leave blank.`,
    };
  }
  const rounded = Math.round(num * 10) / 10;
  return { isEmpty: false, valid: true, valueKg: rounded, error: null };
}

export function computeOnboardingProteinTarget(weightKg: number): number {
  return computeProteinTargetGrams(weightKg, PROTEIN_GRAMS_PER_KG);
}

export function readOnboardingCompletedFlag(): boolean {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_FLAG_KEY);
    if (!raw) return false;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= ONBOARDING_VERSION;
  } catch {
    return false;
  }
}

export function writeOnboardingCompletedFlag(): void {
  try {
    window.localStorage.setItem(ONBOARDING_FLAG_KEY, String(ONBOARDING_VERSION));
  } catch {
    // ignore storage errors in restricted iframes
  }
}

export function hasCompletedOnboarding(settings?: UserSettings | null): boolean {
  if (readOnboardingCompletedFlag()) return true;
  if (
    typeof settings?.onboardingCompletedVersion === 'number' &&
    settings.onboardingCompletedVersion >= ONBOARDING_VERSION
  ) {
    return true;
  }
  return false;
}

const EXISTING_USER_LOCAL_KEYS = [
  'sculptr_active_plan',
  'sculptr_active_day',
  'sculptr_free_session_day',
  'sculptr_logged_rest_days',
  'sculptr_split_rest_overrides',
  'sculptr_in_progress_session',
  'sculptr_exercise_rest_prefs',
  'sculptr_exercise_tempo_prefs',
  'sculptr_superset_groups',
  'sculptr_active_workout_notes',
  'pendingWeights',
  'nutritionEntries',
  'last_backup_time',
] as const;

const EXISTING_USER_IDB_STORES = [
  'workouts',
  'nutrition',
  'recovery',
  'body_measurements',
  'custom_exercises',
  'custom_foods',
  'pump_images',
] as const;

/**
 * Returns true if the current browser/account shows any sign of being an existing user:
 * - completed onboarding flag (localStorage or UserSettings)
 * - saved UserSettings record in storage
 * - any persisted records in IndexedDB (workouts, nutrition, recovery, body measurements, custom exercises/foods, photos)
 * - any existing app-state keys in localStorage
 * - returning Firebase account (creationTime !== lastSignInTime)
 */
export async function detectExistingUserData(params: {
  settings?: UserSettings | null;
  isReturningAuthUser?: boolean;
}): Promise<boolean> {
  if (hasCompletedOnboarding(params.settings)) return true;
  if (params.settings) return true;
  if (params.isReturningAuthUser) return true;

  try {
    for (const key of EXISTING_USER_LOCAL_KEYS) {
      const val = window.localStorage.getItem(key);
      if (val !== null && val !== '') {
        return true;
      }
    }
  } catch {
    // ignore storage errors
  }

  try {
    const db = await initDB();
    for (const storeName of EXISTING_USER_IDB_STORES) {
      try {
        const count = await db.count(storeName as any);
        if (count > 0) return true;
      } catch {
        // ignore missing store
      }
    }
  } catch {
    // ignore IndexedDB unavailability
  }

  return false;
}
