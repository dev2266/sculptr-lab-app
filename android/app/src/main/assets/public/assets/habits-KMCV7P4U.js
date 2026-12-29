import { i as countLoggedSets, s as SPLIT_DAYS, q as isEffectiveRestDay, p as getPlanDayExercises, z as filterValidLoggedSets, K as parseValidSetWeight, J as parseValidSetReps, a7 as is1RMEstimateUnreliable, a8 as estimate1RM } from "./index-Cv-0MUm5.js";
import { deriveWorkoutMetrics } from "./analyticsService-CE-hAo9s.js";
import { c as computeWorkoutPRs, f as formatShareDuration } from "./ShareWorkoutModal-GrJGeCxo.js";
const TRAINED_WINDOW_HOURS = 48;
const RECOVERING_WINDOW_HOURS = 96;
const MUSCLE_ZONES = [
  { id: "chest", label: "Chest", views: ["front"], taxonomyTags: ["Chest"] },
  {
    id: "front-delts",
    label: "Front Delts",
    views: ["front"],
    taxonomyTags: ["Front Delts", "Lateral Delts", "Shoulders"]
  },
  { id: "biceps", label: "Biceps", views: ["front"], taxonomyTags: ["Biceps"] },
  { id: "forearms", label: "Forearms", views: ["front"], taxonomyTags: ["Forearms", "Wrists"] },
  { id: "abs", label: "Abs", views: ["front"], taxonomyTags: ["Abs", "Core"] },
  { id: "quads", label: "Quads", views: ["front"], taxonomyTags: ["Quads", "Legs"] },
  { id: "calves", label: "Calves", views: ["front", "back"], taxonomyTags: ["Calves", "Ankles"] },
  { id: "traps", label: "Traps", views: ["back"], taxonomyTags: ["Traps"] },
  { id: "rear-delts", label: "Rear Delts", views: ["back"], taxonomyTags: ["Rear Delts"] },
  {
    id: "lats",
    label: "Lats",
    views: ["back"],
    taxonomyTags: ["Lats", "Upper Back", "Mid Back", "Lower Back", "Spine"]
  },
  { id: "triceps", label: "Triceps", views: ["back"], taxonomyTags: ["Triceps"] },
  { id: "glutes", label: "Glutes", views: ["back"], taxonomyTags: ["Glutes", "Hips"] },
  { id: "hamstrings", label: "Hamstrings", views: ["back"], taxonomyTags: ["Hamstrings"] }
];
MUSCLE_ZONES.reduce(
  (acc, zone) => {
    acc[zone.id] = zone;
    return acc;
  },
  {}
);
const RECOVERY_STATE_LABELS = {
  trained: "Trained",
  recovering: "Recovering",
  rested: "Rested",
  "no-data": "No data"
};
const EXACT_PRIMARY_TO_ZONE = {
  chest: "chest",
  lats: "lats",
  "upper back": "lats",
  "mid back": "lats",
  "lower back": "lats",
  spine: "lats",
  traps: "traps",
  "front delts": "front-delts",
  "lateral delts": "front-delts",
  shoulders: "front-delts",
  "rear delts": "rear-delts",
  biceps: "biceps",
  triceps: "triceps",
  forearms: "forearms",
  wrists: "forearms",
  abs: "abs",
  core: "abs",
  quads: "quads",
  legs: "quads",
  hamstrings: "hamstrings",
  glutes: "glutes",
  hips: "glutes",
  calves: "calves",
  ankles: "calves"
};
function mapPrimaryMuscleToZone(muscleName) {
  const normalized = muscleName.trim().toLowerCase();
  if (!normalized || normalized === "full body") return null;
  const exact = EXACT_PRIMARY_TO_ZONE[normalized];
  if (exact) return exact;
  if (normalized.includes("chest") || normalized.includes("pec")) return "chest";
  if (normalized.includes("rear delt") || normalized.includes("posterior delt")) return "rear-delts";
  if (normalized.includes("delt") || normalized.includes("shoulder")) return "front-delts";
  if (normalized.includes("trap")) return "traps";
  if (normalized.includes("lat") || normalized.includes("back") || normalized.includes("rhomboid") || normalized.includes("erector") || normalized.includes("spine")) {
    return "lats";
  }
  if (normalized.includes("bicep") || normalized.includes("brachialis")) return "biceps";
  if (normalized.includes("tricep")) return "triceps";
  if (normalized.includes("forearm") || normalized.includes("wrist")) return "forearms";
  if (normalized.includes("abs") || normalized.includes("core") || normalized.includes("oblique") || normalized.includes("rectus")) {
    return "abs";
  }
  if (normalized.includes("hamstring")) return "hamstrings";
  if (normalized.includes("glute") || normalized.includes("hip")) return "glutes";
  if (normalized.includes("quad") || normalized.includes("leg")) return "quads";
  if (normalized.includes("calf") || normalized.includes("calves") || normalized.includes("soleus") || normalized.includes("gastrocnemius") || normalized.includes("ankle")) {
    return "calves";
  }
  return null;
}
function mapExerciseToPrimaryZones(exercise) {
  const zones = /* @__PURE__ */ new Set();
  for (const muscle of exercise.primaryMuscles || []) {
    const zoneId = mapPrimaryMuscleToZone(muscle);
    if (zoneId) zones.add(zoneId);
  }
  return Array.from(zones);
}
function getCalendarWeekBounds(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return { startMs: start.getTime(), endMs: end.getTime() };
}
function computeMuscleRecovery(lastTrainedAt, nowMs = Date.now()) {
  if (lastTrainedAt === null || !Number.isFinite(lastTrainedAt)) {
    return {
      status: "no-data",
      statusLabel: RECOVERY_STATE_LABELS["no-data"],
      recoveryPercent: null,
      displayValue: "—",
      hoursSince: null,
      lastTrainedAt: null
    };
  }
  const hoursSince = Math.max(0, (nowMs - lastTrainedAt) / (1e3 * 60 * 60));
  if (hoursSince < TRAINED_WINDOW_HOURS) {
    const rawPct = Math.round(hoursSince / RECOVERING_WINDOW_HOURS * 100);
    const recoveryPercent = Math.max(15, Math.min(99, rawPct));
    return {
      status: "trained",
      statusLabel: RECOVERY_STATE_LABELS.trained,
      recoveryPercent,
      displayValue: `${recoveryPercent}%`,
      hoursSince,
      lastTrainedAt
    };
  }
  if (hoursSince <= RECOVERING_WINDOW_HOURS) {
    const rawPct = Math.round(hoursSince / RECOVERING_WINDOW_HOURS * 100);
    const recoveryPercent = Math.max(15, Math.min(99, rawPct));
    return {
      status: "recovering",
      statusLabel: RECOVERY_STATE_LABELS.recovering,
      recoveryPercent,
      displayValue: `${recoveryPercent}%`,
      hoursSince,
      lastTrainedAt
    };
  }
  return {
    status: "rested",
    statusLabel: RECOVERY_STATE_LABELS.rested,
    recoveryPercent: 100,
    displayValue: "100%",
    hoursSince,
    lastTrainedAt
  };
}
function classifyRecoveryState(lastTrainedAt, nowMs = Date.now()) {
  return computeMuscleRecovery(lastTrainedAt, nowMs).status;
}
function deriveMuscleStatuses(workouts, allExercises, nowMs = Date.now()) {
  const exerciseMap = /* @__PURE__ */ new Map();
  for (const ex of allExercises) {
    exerciseMap.set(ex.id, ex);
  }
  const lastTrainedMap = /* @__PURE__ */ new Map();
  const weeklySetsMap = /* @__PURE__ */ new Map();
  const { startMs: weekStartMs, endMs: weekEndMs } = getCalendarWeekBounds(nowMs);
  for (const workout of workouts) {
    if (!workout || !Array.isArray(workout.exercises)) continue;
    const workoutTs = new Date(workout.date).getTime();
    if (!Number.isFinite(workoutTs) || workoutTs > nowMs + 6e4) continue;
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
        if (prevLatest === void 0 || effectiveWorkoutTs > prevLatest) {
          lastTrainedMap.set(zoneId, effectiveWorkoutTs);
        }
        if (inCurrentWeek) {
          weeklySetsMap.set(zoneId, (weeklySetsMap.get(zoneId) || 0) + completedSets);
        }
      }
    }
  }
  const result = {};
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
      weeklySets
    };
  }
  return result;
}
const PROGRESSION_INCREMENT_KG = 2.5;
const PROGRESSION_STATE_KEY = "sculptr_progression_state";
function evaluateProgressionSuggestion(params) {
  const targetReps = Math.max(1, Math.round(params.targetReps));
  const workingRows = params.rows.filter((r) => !r.isWarmup);
  if (workingRows.length === 0) {
    return {
      eligible: false,
      currentWeight: null,
      suggestedWeight: null,
      targetReps,
      workingSetCount: 0
    };
  }
  for (const row of workingRows) {
    if (!row.done || row.errorMsg) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length
      };
    }
    const reps = parseValidSetReps(row.reps);
    if (reps === null || reps < targetReps) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length
      };
    }
    if (!Number.isFinite(row.weight) || row.weight < 0) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length
      };
    }
    if (!params.allowZeroWeight && row.weight <= 0) {
      return {
        eligible: false,
        currentWeight: null,
        suggestedWeight: null,
        targetReps,
        workingSetCount: workingRows.length
      };
    }
  }
  const maxWorkingWeight = Math.max(...workingRows.map((r) => r.weight));
  const currentWeight = Math.round(maxWorkingWeight * 100) / 100;
  const suggestedWeight = Math.round((currentWeight + PROGRESSION_INCREMENT_KG) * 100) / 100;
  return {
    eligible: true,
    currentWeight,
    suggestedWeight,
    targetReps,
    workingSetCount: workingRows.length
  };
}
function loadProgressionState() {
  try {
    const raw = window.localStorage.getItem(PROGRESSION_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function saveProgressionState(state) {
  try {
    window.localStorage.setItem(PROGRESSION_STATE_KEY, JSON.stringify(state));
  } catch {
  }
}
function getTrainedMusclesForSession(session, allExercises) {
  const byId = new Map(allExercises.map((e) => [e.id, e]));
  const seen = /* @__PURE__ */ new Set();
  const muscles = [];
  for (const exLog of session.exercises || []) {
    if (filterValidLoggedSets(exLog.sets).length === 0) continue;
    const meta = byId.get(exLog.exerciseId);
    if (!meta) continue;
    for (const m of meta.primaryMuscles || []) {
      const cleaned = m.trim();
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        muscles.push(cleaned);
      }
    }
  }
  return muscles;
}
function computeSummaryDetails(params) {
  const metrics = deriveWorkoutMetrics(params.session);
  const completedSets = metrics.setCount;
  const totalSets = typeof params.totalPlannedSets === "number" && Number.isFinite(params.totalPlannedSets) && params.totalPlannedSets >= completedSets && params.totalPlannedSets > 0 ? Math.round(params.totalPlannedSets) : null;
  const prs = computeWorkoutPRs(params.session, params.allWorkouts);
  const musclesTrained = getTrainedMusclesForSession(params.session, params.allExercises);
  return {
    totalVolume: metrics.totalVolume,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds || 0)),
    durationLabel: formatShareDuration(params.durationSeconds),
    completedSets,
    totalSets,
    setsLabel: totalSets !== null ? `${completedSets}/${totalSets}` : `${completedSets}`,
    prs,
    musclesTrained
  };
}
function getBestExercisePerformanceInWindow(workouts, exerciseId, startMs, endMs) {
  let best1RM = 0;
  let topWeight = 0;
  let topReps = 0;
  let unreliable = false;
  let found = false;
  for (const w of workouts) {
    const t = new Date(w.date).getTime();
    if (!Number.isFinite(t) || t < startMs || t >= endMs) continue;
    const exLog = (w.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!exLog) continue;
    const validSets = filterValidLoggedSets(exLog.sets);
    for (const s of validSets) {
      const weight = parseValidSetWeight(s.weight);
      const reps = parseValidSetReps(s.reps) ?? 0;
      if (weight <= 0 || reps <= 0) continue;
      found = true;
      const e1rm = estimate1RM(weight, reps);
      if (e1rm > best1RM) {
        best1RM = e1rm;
        unreliable = is1RMEstimateUnreliable(reps);
      }
      if (weight > topWeight || weight === topWeight && reps > topReps) {
        topWeight = weight;
        topReps = reps;
      }
    }
  }
  return found ? { best1RM, topWeight, topReps, unreliable } : null;
}
function getStartOfWeekMs(nowMs) {
  const d = new Date(nowMs);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function computeWeeklyInsight(params) {
  const nowMs = params.nowMs ?? Date.now();
  if (params.workouts.length === 0) {
    return {
      hasData: false,
      benchTrend: null,
      missedMuscles: [],
      weekWorkoutCount: 0
    };
  }
  const DAY_MS = 24 * 60 * 60 * 1e3;
  const weekStartMs = getStartOfWeekMs(nowMs);
  const weekWorkouts = params.workouts.filter((w) => {
    const t = new Date(w.date).getTime();
    return Number.isFinite(t) && t >= weekStartMs && t <= nowMs + DAY_MS;
  });
  let benchTrend = null;
  const candidateExercises = [
    { id: "bench-press", label: "Barbell Bench Press" },
    { id: "db-bench-press", label: "DB Bench Press" }
  ];
  const windows = [
    { spanDays: 7, label: "This 7d vs prior 7d" },
    { spanDays: 14, label: "Last 14d vs prior 14d" }
  ];
  outer: for (const cand of candidateExercises) {
    for (const win of windows) {
      const spanMs = win.spanDays * DAY_MS;
      const recent = getBestExercisePerformanceInWindow(
        params.workouts,
        cand.id,
        nowMs - spanMs,
        nowMs + DAY_MS
      );
      const prior = getBestExercisePerformanceInWindow(
        params.workouts,
        cand.id,
        nowMs - spanMs * 2,
        nowMs - spanMs
      );
      if (recent && prior) {
        const useTopSet = recent.unreliable || prior.unreliable;
        const currentValue = useTopSet ? recent.topWeight : recent.best1RM;
        const previousValue = useTopSet ? prior.topWeight : prior.best1RM;
        const deltaValue = Math.round((currentValue - previousValue) * 10) / 10;
        const sign = deltaValue > 0 ? "+" : "";
        benchTrend = {
          exerciseName: cand.label,
          metricLabel: useTopSet ? "Top set weight" : "Est. 1RM (Epley)",
          windowLabel: win.label,
          currentValue,
          previousValue,
          deltaValue,
          deltaLabel: deltaValue === 0 ? "No change" : `${sign}${deltaValue} kg`,
          currentTopSet: `${recent.topWeight} kg × ${recent.topReps}`,
          previousTopSet: `${prior.topWeight} kg × ${prior.topReps}`,
          isUnreliable1RM: useTopSet
        };
        break outer;
      }
    }
  }
  const byId = new Map(params.allExercises.map((e) => [e.id, e]));
  const plannedMuscles = /* @__PURE__ */ new Set();
  for (const day of SPLIT_DAYS) {
    if (isEffectiveRestDay(params.activePlan, day)) continue;
    const exercises = getPlanDayExercises(params.activePlan, day, 1, params.customSplits || {});
    for (const ex of exercises) {
      for (const m of ex.primaryMuscles || []) {
        const cleaned = m.trim();
        if (cleaned) plannedMuscles.add(cleaned);
      }
    }
  }
  const trainedThisWeek = /* @__PURE__ */ new Set();
  for (const w of weekWorkouts) {
    for (const exLog of w.exercises || []) {
      if (filterValidLoggedSets(exLog.sets).length === 0) continue;
      const meta = byId.get(exLog.exerciseId);
      if (!meta) continue;
      for (const m of meta.primaryMuscles || []) {
        const cleaned = m.trim();
        if (cleaned) trainedThisWeek.add(cleaned);
      }
    }
  }
  const missedMuscles = Array.from(plannedMuscles).filter((m) => !trainedThisWeek.has(m));
  const hasData = benchTrend !== null || missedMuscles.length > 0;
  return {
    hasData,
    benchTrend,
    missedMuscles,
    weekWorkoutCount: weekWorkouts.length
  };
}
export {
  MUSCLE_ZONES as M,
  computeMuscleRecovery as a,
  computeWeeklyInsight as b,
  classifyRecoveryState as c,
  computeSummaryDetails as d,
  deriveMuscleStatuses as e,
  mapExerciseToPrimaryZones as f,
  getCalendarWeekBounds as g,
  evaluateProgressionSuggestion as h,
  loadProgressionState as l,
  mapPrimaryMuscleToZone as m,
  saveProgressionState as s
};
