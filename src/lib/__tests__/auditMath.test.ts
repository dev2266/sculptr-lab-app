import { describe, expect, test } from 'bun:test';
import {
  CM_PER_INCH,
  KG_PER_LB,
  calculatePlateLoad,
  computeBMI,
  computeBodyRecoveryScore,
  computeFibreTargetGrams,
  computeMacroTargets,
  computeMifflinStJeorBMR,
  computeProfileMacroTargets,
  computeProteinTargetGrams,
  computeTDEEEstimate,
  convertCmToInches,
  convertInchesToCm,
  convertKgToLb,
  convertLbToKg,
  estimate1RM,
  filterValidLoggedSets,
  getAdultBMICategory,
  is1RMEstimateUnreliable,
  isValidLoggedSet,
} from '../calculations';
import {
  computeProgressionIncrementKg,
  evaluateProgressionSuggestion,
} from '../habits';
import {
  computeTrainingStreak,
  deriveExerciseStatsFromWorkouts,
  deriveGlobalVaultStats,
  deriveWorkoutMetrics,
} from '../../services/analyticsService';
import { EXERCISES } from '../exercises';
import { SPLIT_DAYS, SPLIT_PLANS, getPlanDayExercises, isPlanRestDay } from '../splitTemplates';
import { foodDatabase } from '../foodDatabase';
import { QUICK_ADD_TYPICAL_FOODS } from '../foodQuickAdd';
import { MAX_REST_END_FUTURE_MS, parseValidTimestamp } from '../../contexts/TimerContext';
import type { WorkoutLog } from '../../types';

describe('Unit conversions and WHO Adult BMI', () => {
  test('metric <-> imperial exact constants', () => {
    expect(KG_PER_LB).toBeCloseTo(0.45359237, 8);
    expect(CM_PER_INCH).toBe(2.54);
    expect(convertLbToKg(100)).toBeCloseTo(45.36, 2);
    expect(convertKgToLb(100)).toBeCloseTo(220.46, 2);
    expect(convertInchesToCm(70)).toBe(177.8);
    expect(convertCmToInches(177.8)).toBe(70);
  });

  test('WHO adult BMI worked case and bands', () => {
    expect(computeBMI(70, 175)).toBe(22.9);
    expect(getAdultBMICategory(18.4)).toBe('Underweight');
    expect(getAdultBMICategory(22.9)).toBe('Normal');
    expect(getAdultBMICategory(27.0)).toBe('Overweight');
    expect(getAdultBMICategory(31.2)).toBe('Obese');
    expect(computeBMI(0, 175)).toBeNull();
    expect(computeBMI(70, 0)).toBeNull();
  });
});

describe('Mifflin-St Jeor, ISSN protein, fibre, and Atwater 4/4/9 reconciliation', () => {
  test('Mifflin-St Jeor BMR worked example', () => {
    expect(
      computeMifflinStJeorBMR({ sex: 'male', weightKg: 70, heightCm: 175, ageYears: 30 })
    ).toBe(1649);
    expect(
      computeMifflinStJeorBMR({ sex: 'female', weightKg: 70, heightCm: 175, ageYears: 30 })
    ).toBe(1483);
  });

  test('ISSN protein & dynamic 14 g/1000 kcal fibre & Atwater reconciliation', () => {
    expect(computeProteinTargetGrams(70, 1.8)).toBe(126);
    expect(computeFibreTargetGrams(2200)).toBe(31);

    const targets = computeMacroTargets({
      bodyWeightKg: 70,
      proteinPerKg: 1.8,
      fatGrams: 60,
      calorieGoal: 2200,
    });
    expect(targets.protein).toBe(126);
    expect(targets.fat).toBe(60);
    // Residual kcal = 2200 - 126*4 - 60*9 = 2200 - 504 - 540 = 1156 -> 289g carbs
    expect(targets.carbs).toBe(289);
    expect(targets.calories).toBe(targets.protein * 4 + targets.carbs * 4 + targets.fat * 9);
    expect(targets.fibre).toBe(computeFibreTargetGrams(targets.calories));
  });

  test('default fat floor >= 0.5 g/kg for heavy lifters', () => {
    const heavy = computeMacroTargets({ bodyWeightKg: 180 });
    expect(heavy.fat).toBe(90);
  });

  test('profile TDEE estimate & macro targets', () => {
    const tdee = computeTDEEEstimate({
      sex: 'male',
      weightKg: 70,
      heightCm: 175,
      ageYears: 30,
      activityLevel: 'moderate',
      goal: 'build_muscle',
    });
    expect(tdee).not.toBeNull();
    expect(tdee!.bmr).toBe(1649);
    expect(tdee!.maintenanceKcal).toBe(Math.round(1649 * 1.55));

    const prof = computeProfileMacroTargets({
      sex: 'male',
      weightKg: 70,
      heightCm: 175,
      ageYears: 30,
      activityLevel: 'moderate',
      goal: 'lose_fat',
    });
    expect(prof).not.toBeNull();
    expect(prof!.fat).toBeGreaterThanOrEqual(35);
    expect(prof!.calories).toBe(prof!.protein * 4 + prof!.carbs * 4 + prof!.fat * 9);
  });
});

describe('Epley 1RM and plate calculator', () => {
  test('Epley 1RM exact math and >12 rep reliability threshold', () => {
    expect(estimate1RM(100, 5)).toBe(116.7);
    expect(estimate1RM(100, 1)).toBe(100);
    expect(is1RMEstimateUnreliable(12)).toBe(false);
    expect(is1RMEstimateUnreliable(13)).toBe(true);
  });

  test('plate calculator standard, collars, and non-loadable remainder suggestions', () => {
    const std = calculatePlateLoad(100, 20);
    expect(std.loadedTotal).toBe(100);
    expect(std.loadedPerSide).toBe(40);
    expect(std.platesPerSide).toEqual([
      { weight: 25, count: 1 },
      { weight: 15, count: 1 },
    ]);
    expect(std.hasRemainderWarning).toBe(false);

    const collared = calculatePlateLoad(100, 20, undefined, 5);
    expect(collared.collarWeight).toBe(5);
    expect(collared.loadedPerSide).toBe(37.5);
    expect(collared.loadedTotal).toBe(100);
    expect(collared.platesPerSide).toEqual([
      { weight: 25, count: 1 },
      { weight: 10, count: 1 },
      { weight: 2.5, count: 1 },
    ]);

    const unloadable = calculatePlateLoad(101, 20);
    expect(unloadable.hasRemainderWarning).toBe(true);
    expect(unloadable.nearestLowerTotal).toBe(100);
    expect(unloadable.nearestHigherTotal).toBe(102.5);
    expect(unloadable.warningMessage).toContain('100 kg');
    expect(unloadable.warningMessage).toContain('102.5 kg');
  });
});

describe('Warm-up set exclusion across Volume, PB, 1RM, and Vault', () => {
  const workouts: WorkoutLog[] = [
    {
      id: 'w1',
      date: '2026-04-01T10:00:00.000Z',
      name: 'Push',
      type: 'Mechanical Tension',
      exercises: [
        {
          exerciseId: 'bench-press',
          targetWeight: 100,
          targetReps: 5,
          lastRotated: 0,
          sets: [
            { weight: 60, reps: 8, velocityState: 'High', timestamp: 1, isWarmup: true },
            { weight: 120, reps: 1, velocityState: 'High', timestamp: 2, isWarmup: true },
            { weight: 100, reps: 5, velocityState: 'Low', timestamp: 3 },
            { weight: 100, reps: 5, velocityState: 'Low', timestamp: 4 },
          ],
        },
      ],
    },
  ];

  test('filterValidLoggedSets and metrics ignore isWarmup sets', () => {
    expect(isValidLoggedSet({ reps: 8, weight: 60, isWarmup: true })).toBe(false);
    expect(filterValidLoggedSets(workouts[0].exercises[0].sets)).toHaveLength(2);

    const metrics = deriveWorkoutMetrics(workouts[0]);
    expect(metrics.setCount).toBe(2);
    expect(metrics.totalVolume).toBe(1000);

    const exStats = deriveExerciseStatsFromWorkouts(workouts, 'bench-press');
    expect(exStats.totalVolume).toBe(1000);
    expect(exStats.maxWeight).toBe(100);
    expect(exStats.est1RM).toBe(116.7);
    expect(exStats.totalSets).toBe(2);

    const vault = deriveGlobalVaultStats(workouts);
    expect(vault.totalVolume).toBe(1000);
    expect(vault.vaultPoints).toBe(10);
  });
});

describe('Training streak & recovery readiness formulas', () => {
  test('computeTrainingStreak deduplicates same-day workouts, honours rest days, and avoids inflation', () => {
    const now = new Date(2026, 3, 10, 12, 0, 0); // Fri Apr 10, 2026
    // Logged rest days on Apr 9, workouts on Apr 10 (twice) and Apr 8
    const workouts: WorkoutLog[] = [
      { id: '1', date: '2026-04-10', name: 'A', type: 'Mechanical Tension', exercises: [] },
      { id: '2', date: '2026-04-10', name: 'B', type: 'Mechanical Tension', exercises: [] },
      { id: '3', date: '2026-04-08', name: 'C', type: 'Mechanical Tension', exercises: [] },
    ];
    // Apr 10 (2 workouts = 1) -> Apr 9 (logged rest = preserved, +0) -> Apr 8 (workout = 2); stops at earliestWorkoutKey
    expect(
      computeTrainingStreak(workouts, ['2026-04-09', '2026-04-07'], '4-Day Elite Growth', now)
    ).toBe(2);

    // Crosses US DST spring-forward (2026-03-08) without skipping a day
    const dstNow = new Date(2026, 2, 9, 12, 0, 0); // Mon Mar 9, 2026
    const dstWorkouts: WorkoutLog[] = [
      { id: 'd1', date: '2026-03-09', name: 'Mon', type: 'Mechanical Tension', exercises: [] },
      { id: 'd2', date: '2026-03-07', name: 'Sat', type: 'Mechanical Tension', exercises: [] },
    ];
    // Mar 8 is Sunday (Day 7 planned rest)
    expect(computeTrainingStreak(dstWorkouts, [], '4-Day Elite Growth', dstNow)).toBe(2);

    // Pure logged rest days with zero workouts -> 0 streak
    expect(computeTrainingStreak([], ['2026-04-10', '2026-04-09'], '4-Day Elite Growth', now)).toBe(0);
  });

  test('computeBodyRecoveryScore clamps [0, 100], preserves short sleep signal, and requires >= 2 signals', () => {
    expect(
      computeBodyRecoveryScore({
        sleepHours: 8,
        loggedSignalsCount: 1,
      })
    ).toBeNull();

    // Surplus protein (300g) must NOT boost score past short sleep (4h)
    const shortSleepNormalProt = computeBodyRecoveryScore({
      sleepHours: 4,
      proteinGrams: 135,
      bodyWeightKg: 75,
      hoursSinceLastWorkout: 48,
      loggedSignalsCount: 3,
    });
    const shortSleepSurplusProt = computeBodyRecoveryScore({
      sleepHours: 4,
      proteinGrams: 300,
      bodyWeightKg: 75,
      hoursSinceLastWorkout: 48,
      loggedSignalsCount: 3,
    });
    expect(shortSleepNormalProt).toBe(shortSleepSurplusProt);

    const goodSleepScore = computeBodyRecoveryScore({
      sleepHours: 8,
      proteinGrams: 135,
      bodyWeightKg: 75,
      hoursSinceLastWorkout: 48,
      loggedSignalsCount: 3,
    });
    expect(goodSleepScore!).toBeGreaterThan(shortSleepSurplusProt!);
    expect(goodSleepScore!).toBeLessThanOrEqual(100);
  });
});

describe('ACSM 2-session proportional progression & Rest Timer validation', () => {
  test('requires 2 consecutive qualifying sessions and scales increments ~2-10%', () => {
    expect(computeProgressionIncrementKg(100, 'Barbell')).toBe(2.5);
    expect(computeProgressionIncrementKg(20, 'Dumbbell')).toBe(1.25);
    expect(computeProgressionIncrementKg(8, 'Dumbbell')).toBe(1);

    const todayRows = [
      { weight: 80, reps: 8, done: true },
      { weight: 80, reps: 8, done: true },
      { weight: 60, reps: 8, done: true, isWarmup: true },
    ];
    // Session 1 failed to hit 8 reps on all working sets -> no progression yet
    const blocked = evaluateProgressionSuggestion({
      rows: todayRows,
      targetReps: 8,
      previousSessionSets: [
        { weight: 80, reps: 8 },
        { weight: 80, reps: 7 },
      ],
      equipment: 'Barbell',
    });
    expect(blocked.eligible).toBe(false);

    // Session 1 also hit 8+ -> eligible for +2.5 kg
    const ready = evaluateProgressionSuggestion({
      rows: todayRows,
      targetReps: 8,
      previousSessionSets: [
        { weight: 80, reps: 8 },
        { weight: 80, reps: 9 },
        { weight: 40, reps: 10, isWarmup: true },
      ],
      equipment: 'Barbell',
    });
    expect(ready.eligible).toBe(true);
    expect(ready.mode).toBe('weight');
    expect(ready.incrementKg).toBe(2.5);
    expect(ready.suggestedWeight).toBe(82.5);

    // Bodyweight 0 kg recommends +2 reps
    const bw = evaluateProgressionSuggestion({
      rows: [{ weight: 0, reps: 10, done: true }],
      targetReps: 10,
      allowZeroWeight: true,
      previousSessionSets: [{ weight: 0, reps: 10 }],
      equipment: 'Bodyweight',
    });
    expect(bw.eligible).toBe(true);
    expect(bw.mode).toBe('reps');
    expect(bw.suggestedReps).toBe(12);
  });

  test('parseValidTimestamp accepts 180s rest timer end timestamp with MAX_REST_END_FUTURE_MS', () => {
    const in180s = Date.now() + 180_000;
    expect(parseValidTimestamp(in180s, MAX_REST_END_FUTURE_MS)).toBe(in180s);
    // Rejects > 2h future timestamp
    expect(parseValidTimestamp(Date.now() + MAX_REST_END_FUTURE_MS + 60_000, MAX_REST_END_FUTURE_MS)).toBeNull();
  });
});

describe('Split template IDs & food database / quick-add integrity', () => {
  test('every template exercise ID across all plans, days, and variants resolves in EXERCISES', () => {
    const validIds = new Set(EXERCISES.map((e) => e.id));
    for (const plan of SPLIT_PLANS) {
      for (const day of SPLIT_DAYS) {
        if (isPlanRestDay(plan, day)) continue;
        for (const variant of [1, 2, 3] as const) {
          const exercises = getPlanDayExercises(plan, day, variant);
          expect(exercises.length).toBeGreaterThan(0);
          for (const ex of exercises) {
            expect(validIds.has(ex.id)).toBe(true);
          }
        }
      }
    }
  });

  test('foodDatabase soya dry vs boiled and paneer low vs full fat are accurate and Atwater-consistent', () => {
    const soyaDry = foodDatabase.find((f) => f.name.includes('Soya Chunks (Dry)'));
    const soyaBoiled = foodDatabase.find((f) => f.name.includes('Soya Chunks (Boiled)'));
    const paneerLow = foodDatabase.find((f) => f.name.includes('Paneer (Low Fat)'));
    const paneerFull = foodDatabase.find((f) => f.name.includes('Paneer (Full Fat)'));

    expect(soyaDry).toBeDefined();
    expect(soyaBoiled).toBeDefined();
    expect(soyaDry!.protein).toBe(52);
    expect(soyaBoiled!.protein).toBeLessThan(25);
    expect(paneerLow!.calories).toBeLessThan(paneerFull!.calories);

    for (const chip of QUICK_ADD_TYPICAL_FOODS) {
      if (
        typeof chip.carbs === 'number' &&
        typeof chip.fat === 'number'
      ) {
        const atwater = chip.protein * 4 + chip.carbs * 4 + chip.fat * 9;
        expect(Math.abs(chip.calories - atwater)).toBeLessThanOrEqual(12);
      }
    }
  });
});
