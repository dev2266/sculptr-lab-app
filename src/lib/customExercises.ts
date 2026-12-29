import { Exercise, WorkoutType } from '../types';
import { EXERCISES } from './exercises';

export const CUSTOM_EXERCISES_CACHE_KEY = 'sculptr_custom_exercises_cache';

export const CATEGORY_OPTIONS = [
  'Chest',
  'Back',
  'Shoulders',
  'Legs',
  'Arms',
  'Core',
  'Warmup',
  'Other',
] as const;

export const PRIMARY_MUSCLE_OPTIONS = [
  'Chest',
  'Lats',
  'Upper Back',
  'Mid Back',
  'Lower Back',
  'Front Delts',
  'Lateral Delts',
  'Rear Delts',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Biceps',
  'Triceps',
  'Forearms',
  'Abs',
  'Core',
  'Full Body',
] as const;

export const EQUIPMENT_OPTIONS = [
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
  'Kettlebell',
  'Resistance Band',
  'Smith Machine',
  'EZ-Bar',
  'Pull-Up Bar',
  'Dip Bars',
] as const;

export function inferCategoryFromMuscle(primaryMuscle: string): string {
  const m = primaryMuscle.toLowerCase();
  if (m.includes('chest') || m.includes('pec')) return 'Chest';
  if (m.includes('lat') || m.includes('back') || m.includes('trap') || m.includes('rhomboid')) return 'Back';
  if (m.includes('delt') || m.includes('shoulder')) return 'Shoulders';
  if (m.includes('quad') || m.includes('hamstring') || m.includes('glute') || m.includes('calf') || m.includes('calves')) return 'Legs';
  if (m.includes('bicep') || m.includes('tricep') || m.includes('forearm') || m.includes('arm')) return 'Arms';
  if (m.includes('abs') || m.includes('core') || m.includes('oblique')) return 'Core';
  return 'Other';
}

export function getCustomExercisesFromCache(): Exercise[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_EXERCISES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e: any) => e && typeof e === 'object' && typeof e.id === 'string' && typeof e.name === 'string')
      .map((e: Exercise) => ({ ...e, isCustom: true }));
  } catch {
    return [];
  }
}

export function setCustomExercisesCache(exercises: Exercise[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_EXERCISES_CACHE_KEY, JSON.stringify(exercises));
  } catch {
    // ignore storage quota errors
  }
}

export function getAllExercises(customList?: Exercise[]): Exercise[] {
  const customs = customList ?? getCustomExercisesFromCache();
  const seenIds = new Set(EXERCISES.map((e) => e.id));
  const uniqueCustoms = customs.filter((c) => !seenIds.has(c.id)).map((c) => ({ ...c, isCustom: true }));
  return [...EXERCISES, ...uniqueCustoms];
}

export function getExerciseById(id: string, customList?: Exercise[]): Exercise | undefined {
  return getAllExercises(customList).find((e) => e.id === id);
}

export function resolveExerciseName(id: string, fallbackName?: string, customList?: Exercise[]): string {
  const found = getExerciseById(id, customList);
  if (found?.name) return found.name;
  if (fallbackName && fallbackName.trim().length > 0) return fallbackName;
  return 'Deleted exercise';
}

export interface CustomExerciseDraft {
  name: string;
  primaryMuscle: string;
  equipment: string;
  category?: string;
  type?: WorkoutType;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  secondaryMuscles?: string[];
  instructions?: string[];
}

export function validateCustomExerciseDraft(
  draft: CustomExerciseDraft,
  existingExercises: Exercise[],
  editingId?: string
): {
  valid: boolean;
  error?: string;
  fieldErrors?: { name?: string; primaryMuscle?: string; equipment?: string };
  duplicateExercise?: Exercise;
  normalizedName: string;
  normalizedPrimary: string;
  normalizedEquipment: string;
} {
  const fieldErrors: { name?: string; primaryMuscle?: string; equipment?: string } = {};
  const normalizedName = draft.name.replace(/\s+/g, ' ').trim();
  const normalizedPrimary = draft.primaryMuscle.replace(/\s+/g, ' ').trim();
  const normalizedEquipment = draft.equipment.replace(/\s+/g, ' ').trim();

  if (normalizedName.length < 2) {
    fieldErrors.name = 'Exercise name must be at least 2 characters.';
  } else if (normalizedName.length > 60) {
    fieldErrors.name = 'Exercise name must be 60 characters or fewer.';
  }

  if (normalizedPrimary.length < 2) {
    fieldErrors.primaryMuscle = 'Select or enter a primary muscle.';
  } else if (normalizedPrimary.length > 40) {
    fieldErrors.primaryMuscle = 'Primary muscle must be 40 characters or fewer.';
  }

  if (normalizedEquipment.length < 2) {
    fieldErrors.equipment = 'Select or enter equipment.';
  } else if (normalizedEquipment.length > 40) {
    fieldErrors.equipment = 'Equipment must be 40 characters or fewer.';
  }

  const duplicateExercise = existingExercises.find(
    (ex) => ex.id !== editingId && ex.name.trim().toLowerCase() === normalizedName.toLowerCase()
  );

  const firstError = fieldErrors.name || fieldErrors.primaryMuscle || fieldErrors.equipment;
  return {
    valid: !firstError,
    error: firstError,
    fieldErrors,
    duplicateExercise,
    normalizedName,
    normalizedPrimary,
    normalizedEquipment,
  };
}

export function buildCustomExercise(
  draft: CustomExerciseDraft,
  existingExercise?: Exercise
): Exercise {
  const name = draft.name.replace(/\s+/g, ' ').trim();
  const primary = draft.primaryMuscle.replace(/\s+/g, ' ').trim();
  const equipment = draft.equipment.replace(/\s+/g, ' ').trim();
  const category = draft.category?.trim() || inferCategoryFromMuscle(primary);
  const secondary = (draft.secondaryMuscles || [])
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.toLowerCase() !== primary.toLowerCase())
    .slice(0, 6);
  const instructions = (draft.instructions || [])
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 10);

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28) || 'exercise';

  const now = Date.now();
  const id = existingExercise?.id || `custom-${slug}-${now.toString(36)}`;
  const inferredType: WorkoutType =
    draft.type ||
    (['Barbell', 'Smith Machine'].includes(equipment) ? 'Mechanical Tension' : 'Metabolic Stress');

  return {
    id,
    name,
    category,
    primaryMuscles: [primary],
    secondaryMuscles: secondary,
    targetMuscles: [primary, ...secondary],
    description: existingExercise?.description || `Custom ${primary.toLowerCase()} movement (${equipment}).`,
    formWarning: existingExercise?.formWarning || '',
    type: inferredType,
    difficulty: draft.difficulty || existingExercise?.difficulty || 'Intermediate',
    equipment,
    cues: existingExercise?.cues || [],
    strengthCurve: existingExercise?.strengthCurve || { stretch: 50, mid: 50, contracted: 50 },
    instructions,
    isCustom: true,
    createdAt: existingExercise?.createdAt || now,
    updatedAt: now,
  };
}
