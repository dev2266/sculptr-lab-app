import { BodyMeasurementEntry, MeasurementSite, NutrientEntry, WorkoutLog } from '../types';

export const RPE_VALUES: readonly number[] = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
export const WORKOUT_NOTE_MAX_LENGTH = 500;
export const EXERCISE_NOTE_MAX_LENGTH = 300;
export const MEASUREMENT_SITES: {
  key: MeasurementSite;
  label: string;
  unit: 'cm';
  min: number;
  max: number;
}[] = [
  { key: 'waist', label: 'Waist', unit: 'cm', min: 50, max: 180 },
  { key: 'chest', label: 'Chest', unit: 'cm', min: 60, max: 160 },
  { key: 'arms', label: 'Arms', unit: 'cm', min: 15, max: 80 },
  { key: 'thighs', label: 'Thighs', unit: 'cm', min: 30, max: 120 },
  { key: 'neck', label: 'Neck', unit: 'cm', min: 25, max: 60 },
];

export function isValidRpe(val: unknown): val is number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return false;
  if (val < 6 || val > 10) return false;
  return Math.abs(val * 2 - Math.round(val * 2)) < 1e-6;
}

export function normalizeRpe(val: unknown): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const num = typeof val === 'number' ? val : Number(val);
  if (!isValidRpe(num)) return undefined;
  return Math.round(num * 2) / 2;
}

export function sanitizeNote(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.replace(/\r\n/g, '\n').trim().slice(0, maxLength).trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function sanitizeWorkoutLog(workout: WorkoutLog): WorkoutLog {
  const sanitizedExercises = workout.exercises.map((ex) => ({
    ...ex,
    notes: sanitizeNote(ex.notes, EXERCISE_NOTE_MAX_LENGTH),
    supersetGroupId:
      typeof ex.supersetGroupId === 'string' && ex.supersetGroupId.trim().length > 0
        ? ex.supersetGroupId.trim().slice(0, 64)
        : undefined,
    sets: (ex.sets || []).map((s) => ({
      ...s,
      rpe: normalizeRpe(s.rpe),
      ...(s.isWarmup ? { isWarmup: true } : {}),
    })),
  }));

  const normalized = normalizeSupersetGroups(sanitizedExercises);
  return {
    ...workout,
    notes: sanitizeNote(workout.notes, WORKOUT_NOTE_MAX_LENGTH),
    exercises: normalized.map((ex, i) => ({
      ...sanitizedExercises[i],
      supersetGroupId: ex.supersetGroupId,
    })),
  };
}

export function normalizeSupersetGroups<T extends { exerciseId: string; supersetGroupId?: string }>(
  exercises: T[]
): T[] {
  const counts = new Map<string, number>();
  for (const ex of exercises) {
    if (ex.supersetGroupId) {
      counts.set(ex.supersetGroupId, (counts.get(ex.supersetGroupId) || 0) + 1);
    }
  }
  return exercises.map((ex) => {
    if (!ex.supersetGroupId || (counts.get(ex.supersetGroupId) || 0) < 2) {
      if (ex.supersetGroupId === undefined) return ex;
      const copy = { ...ex };
      delete copy.supersetGroupId;
      return copy;
    }
    return ex;
  });
}

export function getSupersetGroupLabels<T extends { supersetGroupId?: string }>(
  exercises: T[]
): Record<string, string> {
  const normalized = normalizeSupersetGroups(
    exercises.map((ex, idx) => ({ exerciseId: String(idx), supersetGroupId: ex.supersetGroupId }))
  );
  const labels: Record<string, string> = {};
  let index = 0;
  for (const ex of normalized) {
    if (ex.supersetGroupId && !labels[ex.supersetGroupId]) {
      const letter = String.fromCharCode(65 + (index % 26));
      const suffix = index >= 26 ? String(Math.floor(index / 26) + 1) : '';
      labels[ex.supersetGroupId] = `Superset ${letter}${suffix}`;
      index += 1;
    }
  }
  return labels;
}

export function shouldTriggerRestTimerForExercise(
  orderedExercises: { exerciseId: string; supersetGroupId?: string }[],
  completedExerciseId: string
): boolean {
  const normalized = normalizeSupersetGroups(orderedExercises);
  const idx = normalized.findIndex((e) => e.exerciseId === completedExerciseId);
  if (idx === -1) return true;
  const groupId = normalized[idx].supersetGroupId;
  if (!groupId) return true;
  let lastIndexInGroup = idx;
  for (let i = idx + 1; i < normalized.length; i++) {
    if (normalized[i].supersetGroupId === groupId) {
      lastIndexInGroup = i;
    }
  }
  return idx === lastIndexInGroup;
}

export interface MacroSummaryItem {
  total: number | null;
  presentCount: number;
  missingCount: number;
}

export interface MacroTotalsResult {
  protein: number;
  calories: number;
  carbs: MacroSummaryItem;
  fat: MacroSummaryItem;
  fibre: MacroSummaryItem;
}

export function computeMacroTotals(entries: NutrientEntry[]): MacroTotalsResult {
  let protein = 0;
  let calories = 0;
  let carbsSum = 0;
  let carbsPresent = 0;
  let carbsMissing = 0;
  let fatSum = 0;
  let fatPresent = 0;
  let fatMissing = 0;
  let fibreSum = 0;
  let fibrePresent = 0;
  let fibreMissing = 0;

  for (const entry of entries) {
    protein += Number.isFinite(entry.protein) ? entry.protein : 0;
    calories += Number.isFinite(entry.calories) ? entry.calories : 0;

    if (typeof entry.carbs === 'number' && Number.isFinite(entry.carbs) && entry.carbs >= 0) {
      carbsSum += entry.carbs;
      carbsPresent += 1;
    } else {
      carbsMissing += 1;
    }

    if (typeof entry.fat === 'number' && Number.isFinite(entry.fat) && entry.fat >= 0) {
      fatSum += entry.fat;
      fatPresent += 1;
    } else {
      fatMissing += 1;
    }

    if (typeof entry.fibre === 'number' && Number.isFinite(entry.fibre) && entry.fibre >= 0) {
      fibreSum += entry.fibre;
      fibrePresent += 1;
    } else {
      fibreMissing += 1;
    }
  }

  const formatTotal = (sum: number, present: number, missing: number): MacroSummaryItem => {
    if (entries.length === 0) {
      return { total: 0, presentCount: 0, missingCount: 0 };
    }
    if (present === 0) {
      return { total: null, presentCount: 0, missingCount: missing };
    }
    return {
      total: Math.round(sum * 10) / 10,
      presentCount: present,
      missingCount: missing,
    };
  };

  return {
    protein: Math.round(protein * 10) / 10,
    calories: Math.round(calories),
    carbs: formatTotal(carbsSum, carbsPresent, carbsMissing),
    fat: formatTotal(fatSum, fatPresent, fatMissing),
    fibre: formatTotal(fibreSum, fibrePresent, fibreMissing),
  };
}

export function validateOptionalMacro(
  raw: string,
  label: string,
  max: number
): { value?: number; error?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') return { value: undefined };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > max) {
    return { error: `${label} must be between 0 and ${max} g.` };
  }
  return { value: Math.round(num * 10) / 10 };
}

export function validateMeasurementInput(
  input: {
    date: string;
    waist?: string;
    chest?: string;
    arms?: string;
    thighs?: string;
    neck?: string;
  },
  todayKey: string
): {
  valid: boolean;
  error?: string;
  fieldErrors?: Partial<Record<MeasurementSite | 'date', string>>;
  values?: Omit<BodyMeasurementEntry, 'id' | 'timestamp'>;
} {
  const fieldErrors: Partial<Record<MeasurementSite | 'date', string>> = {};
  const dateTrimmed = (input.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateTrimmed)) {
    fieldErrors.date = 'Choose a valid date.';
  } else if (dateTrimmed > todayKey) {
    fieldErrors.date = 'Future dates are not allowed.';
  }

  const parsed: Partial<Record<MeasurementSite, number>> = {};
  let hasAtLeastOne = false;

  for (const site of MEASUREMENT_SITES) {
    const raw = (input[site.key] ?? '').trim();
    if (raw === '') continue;
    hasAtLeastOne = true;
    if (!/^\d+(\.\d)?$/.test(raw)) {
      fieldErrors[site.key] = `${site.label} must be a positive number with at most 1 decimal.`;
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < site.min || num > site.max) {
      fieldErrors[site.key] = `${site.label} must be between ${site.min} and ${site.max} cm.`;
      continue;
    }
    parsed[site.key] = Math.round(num * 10) / 10;
  }

  if (!hasAtLeastOne) {
    return {
      valid: false,
      error: 'Enter at least one measurement in cm.',
      fieldErrors,
    };
  }

  const firstFieldErr = Object.values(fieldErrors)[0];
  if (firstFieldErr) {
    return {
      valid: false,
      error: firstFieldErr,
      fieldErrors,
    };
  }

  return {
    valid: true,
    values: {
      date: dateTrimmed,
      ...parsed,
    },
  };
}
