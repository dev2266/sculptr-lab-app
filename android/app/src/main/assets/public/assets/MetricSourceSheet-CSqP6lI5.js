import { z as filterValidLoggedSets, K as parseValidSetWeight, J as parseValidSetReps, P as PROTEIN_GRAMS_PER_KG, $ as computeProteinTargetGrams, B as BACKDROP_MOTION_PROPS, S as SHEET_MOTION_PROPS, U as UI_TOKENS, f as cn } from "./index-Cv-0MUm5.js";
import { r as reactExports, b as reactDomExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { A as AnimatePresence, m as motion } from "./vendor-motion-GsQo6U4H.js";
import { X, a4 as Calculator, d as Calendar } from "./vendor-icons-VTX4UHP2.js";
function formatSourceDate(dateInput) {
  if (dateInput === null || dateInput === void 0 || dateInput === "") return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(void 0, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}
function getWorkoutDisplayName(w) {
  var _a;
  const name = (_a = w.name) == null ? void 0 : _a.trim();
  if (name) return name;
  return w.type || "Logged workout";
}
function findBestPBSource(workouts, exerciseId, exerciseLabel) {
  let bestWeight = 0;
  let bestReps = 0;
  let bestWorkout = null;
  let bestSetTimestamp = null;
  for (const w of workouts) {
    const exLog = (w.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!exLog) continue;
    const validSets = filterValidLoggedSets(exLog.sets);
    for (const s of validSets) {
      const weight = parseValidSetWeight(s.weight);
      const reps = parseValidSetReps(s.reps) ?? 0;
      if (weight <= 0 || reps <= 0) continue;
      if (weight > bestWeight || weight === bestWeight && reps > bestReps) {
        bestWeight = weight;
        bestReps = reps;
        bestWorkout = w;
        bestSetTimestamp = typeof s.timestamp === "number" && s.timestamp > 0 ? s.timestamp : null;
      }
    }
  }
  const formula = "Highest completed weight for this exercise across all logged workouts (ties broken by highest reps).";
  if (!bestWorkout || bestWeight <= 0) {
    return {
      kind: "pb",
      title: `${exerciseLabel} PB`,
      valueDisplay: "No data",
      formula,
      sourceLabel: "No data",
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true
    };
  }
  const sourceDate = formatSourceDate(bestWorkout.date || bestSetTimestamp);
  return {
    kind: "pb",
    title: `${exerciseLabel} PB`,
    valueDisplay: `${bestWeight} kg × ${bestReps} reps`,
    formula,
    sourceLabel: sourceDate ? `${getWorkoutDisplayName(bestWorkout)} · ${sourceDate}` : getWorkoutDisplayName(bestWorkout),
    sourceWorkout: getWorkoutDisplayName(bestWorkout),
    sourceDate,
    isNoData: false
  };
}
function buildWorkoutPRSource(pr, workout) {
  const formula = "Compares this workout's best completed weight (or reps at equal max weight) against all earlier logged workouts.";
  const sourceDate = formatSourceDate(workout.date);
  const workoutName = getWorkoutDisplayName(workout);
  if (!pr) {
    return {
      kind: "pb",
      title: "Personal bests",
      valueDisplay: "No data",
      subtitle: "No new PBs in this session",
      formula,
      sourceLabel: "No data",
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true
    };
  }
  return {
    kind: "pb",
    title: `${pr.exerciseName} PB`,
    valueDisplay: pr.detail,
    formula,
    sourceLabel: sourceDate ? `${workoutName} · ${sourceDate}` : workoutName,
    sourceWorkout: workoutName,
    sourceDate,
    isNoData: false
  };
}
function buildProgressSetPBSource(params) {
  var _a;
  const formula = `Highest completed weight logged for ${params.set.reps} reps in this exercise's history.`;
  const dateRaw = ((_a = params.workout) == null ? void 0 : _a.date) || params.set.timestamp || null;
  const sourceDate = formatSourceDate(dateRaw);
  const workoutName = params.workout ? getWorkoutDisplayName(params.workout) : null;
  if (!sourceDate && !workoutName) {
    return {
      kind: "pb",
      title: `${params.exerciseName} (${params.set.reps}-rep PB)`,
      valueDisplay: "No data",
      formula,
      sourceLabel: "No data",
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true
    };
  }
  return {
    kind: "pb",
    title: `${params.exerciseName} (${params.set.reps}-rep PB)`,
    valueDisplay: `${params.set.weight} kg × ${params.set.reps} reps`,
    formula,
    sourceLabel: workoutName && sourceDate ? `${workoutName} · ${sourceDate}` : workoutName || sourceDate || "No data",
    sourceWorkout: workoutName,
    sourceDate,
    isNoData: false
  };
}
function buildRecoveryScoreSource(params) {
  const effectiveRatio = typeof params.proteinPerKg === "number" && Number.isFinite(params.proteinPerKg) && params.proteinPerKg > 0 ? params.proteinPerKg : PROTEIN_GRAMS_PER_KG;
  const proteinTarget = computeProteinTargetGrams(params.bodyWeightKg, effectiveRatio);
  const formula = `Weighted average of sleep (30%, target 8h, capped at 120%), protein (30%, target ${proteinTarget} g at ${effectiveRatio} g/kg, capped at 120%), and time since last workout (40%, full at 72h). Requires at least 2 logged signals.`;
  if (params.recoveryScore === null) {
    return {
      kind: "recovery",
      title: "Recovery score",
      valueDisplay: "No data",
      subtitle: "Log at least 2 of weight, sleep, and protein to calculate.",
      formula,
      sourceLabel: "No data",
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true
    };
  }
  const breakdown = [];
  if (params.sleepHours !== null && params.sleepHours > 0) {
    breakdown.push({ label: "Sleep logged", value: `${params.sleepHours} hrs` });
  }
  if (params.proteinGrams !== null && params.proteinGrams > 0) {
    breakdown.push({ label: "Protein logged", value: `${Math.round(params.proteinGrams)} g / ${proteinTarget} g` });
  }
  if (params.bodyWeightKg !== null && params.bodyWeightKg > 0) {
    breakdown.push({ label: "Body weight", value: `${params.bodyWeightKg} kg` });
  }
  if (params.hoursSinceLastWorkout !== null && Number.isFinite(params.hoursSinceLastWorkout)) {
    const rounded = Math.round(params.hoursSinceLastWorkout);
    breakdown.push({
      label: "Time since last workout",
      value: rounded >= 48 ? `${Math.floor(rounded / 24)}d ${rounded % 24}h` : `${rounded}h`
    });
  }
  const recoveryDateLabel = formatSourceDate(params.recoveryDate);
  const workoutDateLabel = params.latestWorkout ? formatSourceDate(params.latestWorkout.date) : null;
  const workoutName = params.latestWorkout ? getWorkoutDisplayName(params.latestWorkout) : null;
  return {
    kind: "recovery",
    title: "Recovery score",
    valueDisplay: `${params.recoveryScore}%`,
    formula,
    sourceLabel: workoutName && workoutDateLabel ? `Check-in ${recoveryDateLabel || "today"} · last workout: ${workoutName} (${workoutDateLabel})` : recoveryDateLabel ? `Daily check-in · ${recoveryDateLabel}` : "No data",
    sourceWorkout: workoutName,
    sourceDate: workoutDateLabel || recoveryDateLabel,
    breakdown,
    isNoData: false
  };
}
function buildVaultPointsSource(params) {
  const formula = "floor(cumulative logged volume in kg ÷ 100). Tiers: Starter (1+ workout), Tier 2 (50 pts), Tier 3 (150 pts), Tier 4 (300 pts), Tier 5 (500 pts).";
  if (params.workoutCount <= 0) {
    return {
      kind: "vault",
      title: "Vault points",
      valueDisplay: "No data",
      formula,
      sourceLabel: "No data",
      sourceWorkout: null,
      sourceDate: null,
      isNoData: true
    };
  }
  const sortedByDate = [...params.workouts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const latest = sortedByDate[0] || null;
  const latestName = latest ? getWorkoutDisplayName(latest) : null;
  const latestDate = latest ? formatSourceDate(latest.date) : null;
  const breakdown = [
    { label: "Cumulative volume", value: `${params.totalVolume.toLocaleString()} kg` },
    { label: "Logged workouts", value: `${params.workoutCount}` },
    { label: "Current tier", value: params.vaultTier }
  ];
  return {
    kind: "vault",
    title: "Vault points",
    valueDisplay: `${params.vaultPoints} pts`,
    formula,
    sourceLabel: latestName && latestDate ? `All logged workouts (latest: ${latestName} · ${latestDate})` : `${params.workoutCount} logged workout${params.workoutCount === 1 ? "" : "s"}`,
    sourceWorkout: latestName,
    sourceDate: latestDate,
    breakdown,
    isNoData: false
  };
}
const MetricSourceSheet = ({ source, onClose }) => {
  reactExports.useEffect(() => {
    if (!source) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [source, onClose]);
  if (typeof document === "undefined") return null;
  return reactDomExports.createPortal(
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: source && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "fixed inset-0 z-[10060] flex items-end sm:items-center justify-center sm:p-4",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "metric-source-sheet-title",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              ...BACKDROP_MOTION_PROPS,
              onClick: onClose,
              "aria-hidden": "true",
              className: "absolute inset-0 bg-black/75"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              ...SHEET_MOTION_PROPS,
              className: "relative w-full max-w-md bg-[#17181A] border border-[#26282C] rounded-t-[16px] sm:rounded-[16px] max-h-[85dvh] flex flex-col overflow-hidden z-10 pb-[max(env(safe-area-inset-bottom),16px)]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-2 shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3 px-4 pt-1 pb-3 border-b border-[#26282C] shrink-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] block", children: "Source & formula" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "h3",
                      {
                        id: "metric-source-sheet-title",
                        className: "text-[1.0625rem] font-semibold text-[#F2F2F0] leading-tight mt-0.5 break-words",
                        children: source.title
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: onClose,
                      "aria-label": "Close source sheet",
                      className: cn(UI_TOKENS.iconCircle, "shrink-0"),
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 flex items-baseline justify-between gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Value" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: cn(
                          "text-[1.375rem] font-semibold tabular-nums leading-none text-right",
                          source.isNoData ? "text-[#9A9DA3]" : "text-[#F2F2F0]"
                        ),
                        children: source.valueDisplay
                      }
                    )
                  ] }),
                  source.subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug", children: source.subtitle }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-[#9A9DA3]", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Calculator, { size: 14, className: "text-[#C87533] shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "How it is calculated" })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#F2F2F0] leading-relaxed", children: source.formula })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-[#9A9DA3]", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { size: 14, className: "text-[#C87533] shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Source" })
                    ] }),
                    source.isNoData ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#9A9DA3]", children: "No data" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] break-words", children: source.sourceLabel }),
                      source.sourceWorkout && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3] break-words", children: [
                        "Workout: ",
                        source.sourceWorkout,
                        source.sourceDate ? ` · ${source.sourceDate}` : ""
                      ] })
                    ] })
                  ] }),
                  source.breakdown && source.breakdown.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: source.breakdown.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "min-h-[44px] px-3 py-2 flex items-center justify-between gap-3",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3]", children: row.label }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums text-right", children: row.value })
                      ]
                    },
                    row.label
                  )) })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 pt-3 border-t border-[#26282C] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onClose,
                    className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold",
                    children: "Done"
                  }
                ) })
              ]
            }
          )
        ]
      }
    ) }),
    document.body
  );
};
export {
  MetricSourceSheet as M,
  buildVaultPointsSource as a,
  buildWorkoutPRSource as b,
  buildRecoveryScoreSource as c,
  buildProgressSetPBSource as d,
  findBestPBSource as f
};
