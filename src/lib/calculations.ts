export const PROTEIN_GRAMS_PER_KG = 1.8;
export const DEFAULT_BODY_WEIGHT_KG = 75;
export const DEFAULT_CARBS_GRAMS = 250;
export const DEFAULT_FAT_GRAMS = 75;
export const DEFAULT_FIBRE_GRAMS = 30;

export const EPLEY_UNRELIABLE_REPS_THRESHOLD = 12;
export const RECOVERY_FULL_HOURS = 72;

export const DEFAULT_BAR_WEIGHT_KG = 20;
export const DEFAULT_AVAILABLE_PLATES_KG: readonly number[] = [25, 20, 15, 10, 5, 2.5, 1.25];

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

export function computeMacroTargets(input: MacroTargetInputs = {}): MacroTargets {
  const protein = computeProteinTargetGrams(input.bodyWeightKg, input.proteinPerKg);
  const fat = Math.max(
    0,
    Math.round(
      typeof input.fatGrams === 'number' && Number.isFinite(input.fatGrams)
        ? input.fatGrams
        : DEFAULT_FAT_GRAMS
    )
  );
  const fibre = Math.max(
    0,
    Math.round(
      typeof input.fibreGrams === 'number' && Number.isFinite(input.fibreGrams)
        ? input.fibreGrams
        : DEFAULT_FIBRE_GRAMS
    )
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

  const calories = computeReconciledCalories(protein, carbs, fat);
  return { protein, carbs, fat, fibre, calories };
}

export function is1RMEstimateUnreliable(reps: number): boolean {
  return Number.isFinite(reps) && reps > EPLEY_UNRELIABLE_REPS_THRESHOLD;
}

export function estimate1RM(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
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
  platesPerSide: PlateEntry[];
  loadedPerSide: number;
  loadedTotal: number;
  unloadedRemainder: number;
  isBelowBarWeight: boolean;
  hasRemainderWarning: boolean;
  warningMessage: string | null;
}

export function calculatePlateLoad(
  targetWeight: number,
  barWeight: number = DEFAULT_BAR_WEIGHT_KG,
  availablePlates: readonly number[] = DEFAULT_AVAILABLE_PLATES_KG
): PlateCalculationResult {
  const FLOAT_EPS = 1e-6;
  const REMAINDER_TOLERANCE = 1e-4;
  const safeBar = Number.isFinite(barWeight) && barWeight > 0 ? barWeight : DEFAULT_BAR_WEIGHT_KG;
  const requestedWeight = Number.isFinite(targetWeight) ? Math.round(targetWeight * 100) / 100 : 0;

  if (!Number.isFinite(targetWeight) || targetWeight < safeBar - REMAINDER_TOLERANCE) {
    return {
      requestedWeight,
      barWeight: safeBar,
      platesPerSide: [],
      loadedPerSide: 0,
      loadedTotal: safeBar,
      unloadedRemainder: 0,
      isBelowBarWeight: true,
      hasRemainderWarning: false,
      warningMessage: `Target (${requestedWeight} kg) is below bar weight (${safeBar} kg). Loaded total: ${safeBar} kg.`,
    };
  }

  if (Math.abs(targetWeight - safeBar) <= REMAINDER_TOLERANCE) {
    return {
      requestedWeight: safeBar,
      barWeight: safeBar,
      platesPerSide: [],
      loadedPerSide: 0,
      loadedTotal: safeBar,
      unloadedRemainder: 0,
      isBelowBarWeight: false,
      hasRemainderWarning: false,
      warningMessage: null,
    };
  }

  const sortedPlates = [...availablePlates]
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => b - a);

  let remainingPerSide = (targetWeight - safeBar) / 2;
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
  const loadedTotal = Math.round((safeBar + 2 * loadedPerSide) * 1000) / 1000;
  const rawRemainder = targetWeight - loadedTotal;
  const unloadedRemainder =
    Math.abs(rawRemainder) > REMAINDER_TOLERANCE ? Math.round(rawRemainder * 100) / 100 : 0;
  const hasRemainderWarning = unloadedRemainder !== 0;

  return {
    requestedWeight,
    barWeight: safeBar,
    platesPerSide,
    loadedPerSide,
    loadedTotal,
    unloadedRemainder,
    isBelowBarWeight: false,
    hasRemainderWarning,
    warningMessage: hasRemainderWarning
      ? `Cannot load exact ${requestedWeight} kg (${unloadedRemainder > 0 ? `${unloadedRemainder} kg` : `${Math.abs(unloadedRemainder)} kg`} unloaded remainder). Actual loaded total: ${loadedTotal} kg.`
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
    params.sleepHours > 0
  ) {
    const sleepScore = Math.min(Math.max(params.sleepHours / 8, 0), 1.2);
    weightedSum += sleepScore * 30;
    totalWeight += 30;
  }

  if (
    typeof params.proteinGrams === 'number' &&
    Number.isFinite(params.proteinGrams) &&
    params.proteinGrams > 0
  ) {
    const proteinTarget = computeProteinTargetGrams(params.bodyWeightKg, params.proteinPerKg);
    const proteinScore = Math.min(Math.max(params.proteinGrams / Math.max(1, proteinTarget), 0), 1.2);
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

export function isValidLoggedSet(set: SetLike | null | undefined): boolean {
  if (!set || typeof set !== 'object') return false;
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
