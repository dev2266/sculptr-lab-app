import type { ActivityLevel, BiologicalSex } from '../types';

// ISSN Protein Position Stand (Jager et al. 2017, PMC5477153): 1.4-2.0 g/kg/day for most exercising individuals.
// Higher deficit targets (2.3-3.1 g/kg) apply only to fat-free mass (FFM), never total body weight.
export const PROTEIN_GRAMS_PER_KG = 1.8;
export const ISSN_PROTEIN_MIN_G_PER_KG = 1.4;
export const ISSN_PROTEIN_MAX_G_PER_KG = 2.0;

export const DEFAULT_BODY_WEIGHT_KG = 75;
export const DEFAULT_CARBS_GRAMS = 250;
export const DEFAULT_FAT_GRAMS = 75;
export const DEFAULT_FIBRE_GRAMS = 30;
export const FIBRE_GRAMS_PER_1000_KCAL = 14;
export const MIN_FAT_GRAMS_PER_KG = 0.5;

// Exact metric conversion constants
export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

// Epley 1RM equation becomes progressively less reliable above ~12 repetitions
export const EPLEY_UNRELIABLE_REPS_THRESHOLD = 12;

// CDC / NSF adult sleep benchmark (7-9 h/night -> 8h midpoint) and full inter-session recovery heuristic window
export const CDC_SLEEP_MIN_HOURS = 7;
export const CDC_SLEEP_MAX_HOURS = 9;
export const SLEEP_BENCHMARK_HOURS = 8;
export const RECOVERY_FULL_HOURS = 72;

export const DEFAULT_BAR_WEIGHT_KG = 20;
export const STANDARD_BAR_OPTIONS_KG: readonly number[] = [20, 15];
export const DEFAULT_AVAILABLE_PLATES_KG: readonly number[] = [25, 20, 15, 10, 5, 2.5, 1.25];

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export interface MacroTargetInputs {
  bodyWeightKg?: number | null;
  proteinPerKg?: number;
  carbsGrams?: number;
  fatGrams?: number;
  fibreGrams?: number;
  calorieGoal?: number;
}

export interface MacroTargets {
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  calories: number;
}

export function convertLbToKg(lb: number): number {
  if (!Number.isFinite(lb) || lb < 0) return 0;
  return Math.round(lb * KG_PER_LB * 100) / 100;
}

export function convertKgToLb(kg: number): number {
  if (!Number.isFinite(kg) || kg < 0) return 0;
  return Math.round((kg / KG_PER_LB) * 100) / 100;
}

export function convertInchesToCm(inches: number): number {
  if (!Number.isFinite(inches) || inches < 0) return 0;
  return Math.round(inches * CM_PER_INCH * 10) / 10;
}

export function convertCmToInches(cm: number): number {
  if (!Number.isFinite(cm) || cm < 0) return 0;
  return Math.round((cm / CM_PER_INCH) * 10) / 10;
}

/**
 * WHO Adult Body Mass Index (BMI = weight_kg / height_m^2).
 * Note: WHO standard bands do not distinguish lean muscle from body fat;
 * South Asian / Asian clinical action points (23.0 / 27.5) are lower than global bands.
 */
export function computeBMI(weightKg?: number | null, heightCm?: number | null): number | null {
  if (
    typeof weightKg !== 'number' ||
    typeof heightCm !== 'number' ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg <= 0 ||
    heightCm <= 0
  ) {
    return null;
  }
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

export type AdultBMICategory = 'Underweight' | 'Normal' | 'Overweight' | 'Obese';

export function getAdultBMICategory(bmi: number): AdultBMICategory {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export function computeProteinTargetGrams(
  bodyWeightKg?: number | null,
  proteinPerKg: number = PROTEIN_GRAMS_PER_KG
): number {
  const effectiveWeight =
    typeof bodyWeightKg === 'number' && Number.isFinite(bodyWeightKg) && bodyWeightKg > 0
      ? bodyWeightKg
      : DEFAULT_BODY_WEIGHT_KG;
  const effectiveRatio =
    typeof proteinPerKg === 'number' && Number.isFinite(proteinPerKg) && proteinPerKg > 0
      ? proteinPerKg
      : PROTEIN_GRAMS_PER_KG;
  return Math.round(effectiveWeight * effectiveRatio);
}

/**
 * Fibre guidance (~14 g per 1,000 kcal; Institute of Medicine / dietary guidelines).
 */
export function computeFibreTargetGrams(calories: number): number {
  if (!Number.isFinite(calories) || calories <= 0) return DEFAULT_FIBRE_GRAMS;
  return Math.max(14, Math.round((calories / 1000) * FIBRE_GRAMS_PER_1000_KCAL));
}

/**
 * Atwater general energy conversion factors: 4 kcal/g protein, 4 kcal/g carbohydrate, 9 kcal/g fat.
 */
export function computeReconciledCalories(
  proteinGrams: number,
  carbsGrams: number,
  fatGrams: number
): number {
  return (
    Math.max(0, Math.round(proteinGrams)) * 4 +
    Math.max(0, Math.round(carbsGrams)) * 4 +
    Math.max(0, Math.round(fatGrams)) * 9
  );
}

/**
 * Mifflin-St Jeor Resting Metabolic Rate / BMR estimate (Mifflin et al., 1990, PMID 2305711):
 * Men:   10*W + 6.25*H - 5*A + 5
 * Women: 10*W + 6.25*H - 5*A - 161
 */
export function computeMifflinStJeorBMR(params: {
  sex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
}): number | null {
  const { sex, weightKg, heightCm, ageYears } = params;
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(ageYears) ||
    weightKg <= 0 ||
    heightCm <= 0 ||
    ageYears <= 0
  ) {
    return null;
  }
  const offset = sex === 'male' ? 5 : -161;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * ageYears + offset);
}

/**
 * Estimated Total Daily Energy Expenditure (BMR × activity multiplier) and goal calorie target.
 * Marked as an estimate; individual metabolic adaptation and NEAT vary.
 */
export function computeTDEEEstimate(params: {
  sex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  activityLevel?: ActivityLevel;
  goal?: 'build_muscle' | 'lose_fat' | 'strength';
}): { bmr: number; maintenanceKcal: number; targetKcal: number } | null {
  const bmr = computeMifflinStJeorBMR(params);
  if (bmr === null) return null;
  const mult = ACTIVITY_MULTIPLIERS[params.activityLevel ?? 'moderate'] ?? 1.55;
  const maintenanceKcal = Math.round(bmr * mult);
  const delta =
    params.goal === 'lose_fat'
      ? -400
      : params.goal === 'build_muscle'
      ? 250
      : params.goal === 'strength'
      ? 150
      : 0;
  const floorKcal = params.sex === 'female' ? 1200 : 1400;
  const targetKcal = Math.max(floorKcal, Math.round(maintenanceKcal + delta));
  return { bmr, maintenanceKcal, targetKcal };
}

/**
 * Profile-based macro target estimate (Mifflin-St Jeor + ISSN protein + >=0.5 g/kg fat floor + carbs remainder + 4/4/9 reconciliation).
 */
export function computeProfileMacroTargets(params: {
  sex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  activityLevel?: ActivityLevel;
  goal?: 'build_muscle' | 'lose_fat' | 'strength';
  proteinPerKg?: number;
}): (MacroTargets & { bmr: number; maintenanceKcal: number }) | null {
  const est = computeTDEEEstimate(params);
  if (!est) return null;
  const ratio =
    typeof params.proteinPerKg === 'number' && Number.isFinite(params.proteinPerKg) && params.proteinPerKg > 0
      ? Math.max(ISSN_PROTEIN_MIN_G_PER_KG, Math.min(ISSN_PROTEIN_MAX_G_PER_KG, params.proteinPerKg))
      : PROTEIN_GRAMS_PER_KG;
  const protein = computeProteinTargetGrams(params.weightKg, ratio);
  const minFat = Math.round(params.weightKg * MIN_FAT_GRAMS_PER_KG);
  const targetFatFromCal = Math.round((est.targetKcal * 0.25) / 9);
  const fat = Math.max(minFat, targetFatFromCal);
  const targets = computeMacroTargets({
    bodyWeightKg: params.weightKg,
    proteinPerKg: ratio,
    fatGrams: fat,
    calorieGoal: est.targetKcal,
  });
  return {
    ...targets,
    bmr: est.bmr,
    maintenanceKcal: est.maintenanceKcal,
  };
}

export function computeMacroTargets(input: MacroTargetInputs = {}): MacroTargets {
  const protein = computeProteinTargetGrams(input.bodyWeightKg, input.proteinPerKg);
  const effectiveWeight =
    typeof input.bodyWeightKg === 'number' && Number.isFinite(input.bodyWeightKg) && input.bodyWeightKg > 0
      ? input.bodyWeightKg
      : DEFAULT_BODY_WEIGHT_KG;

  const hasCustomFat = typeof input.fatGrams === 'number' && Number.isFinite(input.fatGrams) && input.fatGrams >= 0;
  const minFatFloor = Math.round(effectiveWeight * MIN_FAT_GRAMS_PER_KG);
  const fat = Math.max(
    0,
    Math.round(hasCustomFat ? (input.fatGrams as number) : Math.max(minFatFloor, DEFAULT_FAT_GRAMS))
  );

  let carbs: number;
  if (
    typeof input.calorieGoal === 'number' &&
    Number.isFinite(input.calorieGoal) &&
    input.calorieGoal > 0
  ) {
    const residualCal = input.calorieGoal - protein * 4 - fat * 9;
    carbs = Math.max(0, Math.round(residualCal / 4));
  } else {
    carbs = Math.max(
      0,
      Math.round(
        typeof input.carbsGrams === 'number' && Number.isFinite(input.carbsGrams)
          ? input.carbsGrams
          : DEFAULT_CARBS_GRAMS
      )
    );
  }

  // Reconcile calories strictly after rounding P/C/F via Atwater 4/4/9
  const calories = computeReconciledCalories(protein, carbs, fat);

  const hasCustomFibre =
    typeof input.fibreGrams === 'number' && Number.isFinite(input.fibreGrams) && input.fibreGrams >= 0;
  const fibre = hasCustomFibre
    ? Math.max(0, Math.round(input.fibreGrams as number))
    : computeFibreTargetGrams(calories);

  return { protein, carbs, fat, fibre, calories };
}

export function is1RMEstimateUnreliable(reps: number): boolean {
  return Number.isFinite(reps) && reps > EPLEY_UNRELIABLE_REPS_THRESHOLD;
}

/**
 * Epley 1RM estimate: 1RM = w * (1 + r / 30).
 * Returns w directly when r === 1. Rounded to 1 decimal place.
 */
export function estimate1RM(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function evaluate1RM(
  weight: number,
  reps: number
): { value: number; unreliable: boolean } {
  const value = estimate1RM(weight, reps);
  return {
    value,
    unreliable: value > 0 && is1RMEstimateUnreliable(reps),
  };
}

export interface PlateEntry {
  weight: number;
  count: number;
}

export interface PlateCalculationResult {
  requestedWeight: number;
  barWeight: number;
  collarWeight: number;
  platesPerSide: PlateEntry[];
  loadedPerSide: number;
  loadedTotal: number;
  unloadedRemainder: number;
  isBelowBarWeight: boolean;
  hasRemainderWarning: boolean;
  nearestLowerTotal: number;
  nearestHigherTotal: number;
  warningMessage: string | null;
}

export function calculatePlateLoad(
  targetWeight: number,
  barWeight: number = DEFAULT_BAR_WEIGHT_KG,
  availablePlates: readonly number[] = DEFAULT_AVAILABLE_PLATES_KG,
  collarWeight: number = 0
): PlateCalculationResult {
  const FLOAT_EPS = 1e-6;
  const REMAINDER_TOLERANCE = 1e-4;
  const safeBar = Number.isFinite(barWeight) && barWeight > 0 ? barWeight : DEFAULT_BAR_WEIGHT_KG;
  const safeCollar = Number.isFinite(collarWeight) && collarWeight > 0 ? Math.round(collarWeight * 100) / 100 : 0;
  const baseHardwareWeight = Math.round((safeBar + safeCollar) * 1000) / 1000;
  const requestedWeight = Number.isFinite(targetWeight) ? Math.round(targetWeight * 100) / 100 : 0;

  const sortedPlates = [...availablePlates]
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => b - a);
  const smallestPlate = sortedPlates.length > 0 ? sortedPlates[sortedPlates.length - 1] : 1.25;
  const minStepTotal = Math.round(smallestPlate * 2 * 1000) / 1000;

  if (!Number.isFinite(targetWeight) || targetWeight < baseHardwareWeight - REMAINDER_TOLERANCE) {
    return {
      requestedWeight,
      barWeight: safeBar,
      collarWeight: safeCollar,
      platesPerSide: [],
      loadedPerSide: 0,
      loadedTotal: baseHardwareWeight,
      unloadedRemainder: 0,
      isBelowBarWeight: true,
      hasRemainderWarning: false,
      nearestLowerTotal: baseHardwareWeight,
      nearestHigherTotal: baseHardwareWeight,
      warningMessage:
        safeCollar > 0
          ? `Target (${requestedWeight} kg) is below bar + collars (${baseHardwareWeight} kg). Loaded total: ${baseHardwareWeight} kg.`
          : `Target (${requestedWeight} kg) is below bar weight (${safeBar} kg). Loaded total: ${safeBar} kg.`,
    };
  }

  if (Math.abs(targetWeight - baseHardwareWeight) <= REMAINDER_TOLERANCE) {
    return {
      requestedWeight: baseHardwareWeight,
      barWeight: safeBar,
      collarWeight: safeCollar,
      platesPerSide: [],
      loadedPerSide: 0,
      loadedTotal: baseHardwareWeight,
      unloadedRemainder: 0,
      isBelowBarWeight: false,
      hasRemainderWarning: false,
      nearestLowerTotal: baseHardwareWeight,
      nearestHigherTotal: baseHardwareWeight,
      warningMessage: null,
    };
  }

  let remainingPerSide = (targetWeight - baseHardwareWeight) / 2;
  const platesPerSide: PlateEntry[] = [];

  for (const plateWeight of sortedPlates) {
    const count = Math.floor((remainingPerSide + FLOAT_EPS) / plateWeight);
    if (count > 0) {
      platesPerSide.push({ weight: plateWeight, count });
      remainingPerSide -= count * plateWeight;
    }
  }

  const loadedPerSide =
    Math.round(platesPerSide.reduce((sum, entry) => sum + entry.weight * entry.count, 0) * 1000) / 1000;
  const loadedTotal = Math.round((baseHardwareWeight + 2 * loadedPerSide) * 1000) / 1000;
  const rawRemainder = targetWeight - loadedTotal;
  const unloadedRemainder =
    Math.abs(rawRemainder) > REMAINDER_TOLERANCE ? Math.round(rawRemainder * 100) / 100 : 0;
  const hasRemainderWarning = unloadedRemainder !== 0;
  const nearestLowerTotal = loadedTotal;
  const nearestHigherTotal = Math.round((loadedTotal + minStepTotal) * 1000) / 1000;

  return {
    requestedWeight,
    barWeight: safeBar,
    collarWeight: safeCollar,
    platesPerSide,
    loadedPerSide,
    loadedTotal,
    unloadedRemainder,
    isBelowBarWeight: false,
    hasRemainderWarning,
    nearestLowerTotal,
    nearestHigherTotal,
    warningMessage: hasRemainderWarning
      ? `Cannot load exact ${requestedWeight} kg (${Math.abs(unloadedRemainder)} kg remainder). Nearest loadable: ${nearestLowerTotal} kg or ${nearestHigherTotal} kg.`
      : null,
  };
}

export function computeVaultPoints(totalVolumeKg: number): number {
  if (!Number.isFinite(totalVolumeKg) || totalVolumeKg <= 0) return 0;
  return Math.floor(totalVolumeKg / 100);
}

export function computeRecoveryTimeScore(hoursSince: number): number {
  if (!Number.isFinite(hoursSince) || hoursSince <= 0) return 0;
  return Math.max(0, Math.min(100, (hoursSince / RECOVERY_FULL_HOURS) * 100));
}

/**
 * Heuristic readiness / recovery estimate (0-100) combining:
 * - Sleep logged (30% weight, CDC/NSF adult 7-9h range -> 8h midpoint, clamped 0..1)
 * - Protein intake vs ISSN target (30% weight, clamped 0..1 so surplus protein cannot mask short sleep)
 * - Hours since last workout (40% weight, 0..72h clamped 0..1)
 * Returns null if fewer than 2 signals are provided.
 */
export function computeBodyRecoveryScore(params: {
  sleepHours?: number | null;
  proteinGrams?: number | null;
  bodyWeightKg?: number | null;
  proteinPerKg?: number;
  hoursSinceLastWorkout?: number | null;
  loggedSignalsCount: number;
}): number | null {
  let weightedSum = 0;
  let totalWeight = 0;

  if (
    typeof params.sleepHours === 'number' &&
    Number.isFinite(params.sleepHours) &&
    params.sleepHours >= 0
  ) {
    const sleepScore = Math.min(Math.max(params.sleepHours / SLEEP_BENCHMARK_HOURS, 0), 1);
    weightedSum += sleepScore * 30;
    totalWeight += 30;
  }

  if (
    typeof params.proteinGrams === 'number' &&
    Number.isFinite(params.proteinGrams) &&
    params.proteinGrams >= 0
  ) {
    const proteinTarget = computeProteinTargetGrams(params.bodyWeightKg, params.proteinPerKg);
    const proteinScore = Math.min(Math.max(params.proteinGrams / Math.max(1, proteinTarget), 0), 1);
    weightedSum += proteinScore * 30;
    totalWeight += 30;
  }

  if (
    typeof params.hoursSinceLastWorkout === 'number' &&
    Number.isFinite(params.hoursSinceLastWorkout) &&
    params.hoursSinceLastWorkout >= 0
  ) {
    const timeScore = computeRecoveryTimeScore(params.hoursSinceLastWorkout) / 100;
    weightedSum += timeScore * 40;
    totalWeight += 40;
  }

  if (params.loggedSignalsCount < 2 || totalWeight === 0) {
    return null;
  }

  const normalized = (weightedSum / totalWeight) * 100;
  return Math.round(Math.max(0, Math.min(100, normalized)));
}

export interface SetLike {
  reps?: unknown;
  weight?: unknown;
  rpe?: unknown;
  rating?: unknown;
  velocityState?: unknown;
  timestamp?: unknown;
  isWarmup?: unknown;
}

export function parseValidSetReps(reps: unknown): number | null {
  if (reps === null || reps === undefined) return null;
  if (typeof reps === 'string') {
    if (reps.trim() === '') return null;
  } else if (typeof reps !== 'number') {
    return null;
  }
  const n = typeof reps === 'number' ? reps : Number(reps);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

export function parseValidSetWeight(weight: unknown): number {
  if (weight === null || weight === undefined) return 0;
  if (typeof weight === 'string' && weight.trim() === '') return 0;
  const n = typeof weight === 'number' ? weight : Number(weight);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Validates working sets for volume, PB, 1RM, and Vault calculations.
 * Excludes sets marked `isWarmup === true`.
 */
export function isValidLoggedSet(set: SetLike | null | undefined): boolean {
  if (!set || typeof set !== 'object') return false;
  if (set.isWarmup === true) return false;
  return parseValidSetReps(set.reps) !== null;
}

export function filterValidLoggedSets<T extends SetLike>(
  sets: readonly T[] | null | undefined
): T[] {
  if (!Array.isArray(sets)) return [];
  return sets.filter((s) => isValidLoggedSet(s));
}

export function countLoggedSets(sets: readonly SetLike[] | null | undefined): number {
  return filterValidLoggedSets(sets).length;
}
