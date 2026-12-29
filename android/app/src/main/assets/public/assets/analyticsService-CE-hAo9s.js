import { z as filterValidLoggedSets, K as parseValidSetWeight, J as parseValidSetReps, d as dbService, t as toLocalDateKey, s as SPLIT_DAYS, q as isEffectiveRestDay, af as evaluate1RM, aA as computeVaultPoints } from "./index-Cv-0MUm5.js";
import { i, a8, a7 } from "./index-Cv-0MUm5.js";
import "./vendor-react-BsHdmns0.js";
import "./vendor-capacitor-ashYXjaP.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-icons-VTX4UHP2.js";
import "./vendor-motion-GsQo6U4H.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
function deriveAllExerciseStatsFromWorkouts(workouts) {
  const acc = {};
  for (const log of workouts) {
    for (const exLog of log.exercises || []) {
      if (!(exLog == null ? void 0 : exLog.exerciseId)) continue;
      const validSets = filterValidLoggedSets(exLog.sets);
      if (validSets.length === 0) continue;
      if (!acc[exLog.exerciseId]) {
        acc[exLog.exerciseId] = {
          totalVolume: 0,
          maxWeight: 0,
          bestRepsAtMaxWeight: 0,
          totalSets: 0,
          totalReps: 0,
          max1RM: 0,
          max1RMUnreliable: false
        };
      }
      const bucket = acc[exLog.exerciseId];
      for (const set of validSets) {
        const w = parseValidSetWeight(set.weight);
        const r = parseValidSetReps(set.reps) ?? 0;
        if (r <= 0) continue;
        bucket.totalVolume += w * r;
        bucket.totalSets += 1;
        bucket.totalReps += r;
        if (w > bucket.maxWeight || w === bucket.maxWeight && r > bucket.bestRepsAtMaxWeight) {
          bucket.maxWeight = w;
          bucket.bestRepsAtMaxWeight = r;
        }
        const rm1 = evaluate1RM(w, r);
        if (rm1.value > bucket.max1RM) {
          bucket.max1RM = rm1.value;
          bucket.max1RMUnreliable = rm1.unreliable;
        } else if (rm1.value === bucket.max1RM && rm1.value > 0 && !rm1.unreliable) {
          bucket.max1RMUnreliable = false;
        }
      }
    }
  }
  const out = {};
  for (const [exerciseId, b] of Object.entries(acc)) {
    out[exerciseId] = {
      totalVolume: Math.round(b.totalVolume),
      maxWeight: b.maxWeight,
      totalSets: b.totalSets,
      totalReps: b.totalReps,
      est1RM: b.max1RM,
      est1RMUnreliable: b.max1RM > 0 && b.max1RMUnreliable,
      pb: b.maxWeight > 0 ? { weight: b.maxWeight, reps: b.bestRepsAtMaxWeight } : null
    };
  }
  return out;
}
function deriveExerciseStatsFromWorkouts(workouts, exerciseId) {
  const all = deriveAllExerciseStatsFromWorkouts(workouts);
  return all[exerciseId] || {
    totalVolume: 0,
    maxWeight: 0,
    totalSets: 0,
    totalReps: 0,
    est1RM: 0,
    est1RMUnreliable: false,
    pb: null
  };
}
function deriveWorkoutMetrics(workout) {
  let setCount = 0;
  let totalVolume = 0;
  const setRpes = [];
  for (const ex of workout.exercises || []) {
    const validSets = filterValidLoggedSets(ex.sets);
    setCount += validSets.length;
    for (const s of validSets) {
      const w = parseValidSetWeight(s.weight);
      const r = parseValidSetReps(s.reps) ?? 0;
      totalVolume += w * r;
      if (typeof s.rpe === "number" && Number.isFinite(s.rpe) && s.rpe > 0) {
        setRpes.push(s.rpe);
      }
    }
  }
  const averageSetRpe = setRpes.length > 0 ? Math.round(setRpes.reduce((a, b) => a + b, 0) / setRpes.length * 10) / 10 : null;
  const effectiveRpe = typeof workout.sessionRPE === "number" && Number.isFinite(workout.sessionRPE) && workout.sessionRPE > 0 ? workout.sessionRPE : averageSetRpe;
  return {
    exerciseCount: (workout.exercises || []).length,
    setCount,
    totalVolume: Math.round(totalVolume),
    averageSetRpe,
    effectiveRpe
  };
}
function getVaultTier(points, workoutCount) {
  if (workoutCount <= 0) return "No data";
  if (points >= 500) return "Tier 5";
  if (points >= 300) return "Tier 4";
  if (points >= 150) return "Tier 3";
  if (points >= 50) return "Tier 2";
  return "Starter";
}
function deriveGlobalVaultStats(workouts) {
  const workoutCount = workouts.length;
  const statsByExercise = deriveAllExerciseStatsFromWorkouts(workouts);
  const pbByExercise = {};
  let totalVolume = 0;
  for (const w of workouts) {
    totalVolume += deriveWorkoutMetrics(w).totalVolume;
  }
  for (const [exId, st] of Object.entries(statsByExercise)) {
    if (st.pb) {
      pbByExercise[exId] = st.pb;
    }
  }
  const vaultPoints = workoutCount === 0 ? 0 : computeVaultPoints(totalVolume);
  return {
    workoutCount,
    totalVolume,
    vaultPoints,
    vaultTier: getVaultTier(vaultPoints, workoutCount),
    progressPct: workoutCount === 0 ? 0 : Math.min(100, Math.round(vaultPoints / 500 * 100)),
    pbByExercise,
    statsByExercise
  };
}
function computeTrainingStreak(workouts, loggedRestDays, activePlan) {
  if (workouts.length === 0) return 0;
  const todayMidnight = /* @__PURE__ */ new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const workoutDates = new Set(
    workouts.map((w) => {
      const d = new Date(w.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );
  const earliestWorkoutMs = Math.min(...Array.from(workoutDates));
  const loggedRestSet = new Set(loggedRestDays);
  let streak = 0;
  const checkDate = new Date(todayMidnight);
  for (let step = 0; step < 365; step++) {
    const ms = checkDate.getTime();
    const dateKey = toLocalDateKey(checkDate);
    const splitDay = SPLIT_DAYS[(checkDate.getDay() + 6) % 7] || "Day 1";
    const isRestDay = loggedRestSet.has(dateKey) || isEffectiveRestDay(activePlan, splitDay);
    if (workoutDates.has(ms)) {
      streak++;
    } else if (isRestDay || ms === todayMidnight.getTime()) ;
    else {
      break;
    }
    if (ms <= earliestWorkoutMs && !workoutDates.has(ms)) {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
    if (checkDate.getTime() < earliestWorkoutMs) {
      break;
    }
  }
  return streak;
}
const analyticsService = {
  async getAllExerciseStats() {
    const logs = await dbService.getWorkouts();
    return deriveAllExerciseStatsFromWorkouts(logs);
  },
  async getExerciseStats(exerciseId) {
    const logs = await dbService.getWorkouts();
    return deriveExerciseStatsFromWorkouts(logs, exerciseId);
  },
  async getExerciseHistory(exerciseId) {
    const logs = await dbService.getWorkouts();
    const history = [];
    logs.forEach((log) => {
      log.exercises.forEach((exLog) => {
        if (exLog.exerciseId === exerciseId) {
          filterValidLoggedSets(exLog.sets).forEach((set) => history.push(set));
        }
      });
    });
    return history.sort((a, b) => b.timestamp - a.timestamp);
  }
};
export {
  analyticsService,
  computeTrainingStreak,
  computeVaultPoints,
  i as countLoggedSets,
  deriveAllExerciseStatsFromWorkouts,
  deriveExerciseStatsFromWorkouts,
  deriveGlobalVaultStats,
  deriveWorkoutMetrics,
  a8 as estimate1RM,
  evaluate1RM,
  filterValidLoggedSets,
  getVaultTier,
  a7 as is1RMEstimateUnreliable
};
