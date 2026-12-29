import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { u as useToast, t as toLocalDateKey, S as SHEET_MOTION_PROPS, f as cn, h as haptics, E as getSupersetGroupLabels, W as WORKOUT_NOTE_MAX_LENGTH, y as resolveExerciseName, F as EXERCISE_NOTE_MAX_LENGTH, G as isValidLoggedSet, H as RPE_VALUES, I as normalizeRpe, d as dbService, z as filterValidLoggedSets, J as parseValidSetReps, K as parseValidSetWeight, L as sanitizeWorkoutLog, l as getAllExercises, B as BACKDROP_MOTION_PROPS, A as initDB, M as calculatePlateLoad, a as useSettings, j as useTimer, m as getStoredActivePlan, n as getStoredActiveDay, N as usePrefersReducedMotion, O as readExerciseTempoMap, Q as parseValidTimestamp, p as getPlanDayExercises, q as isEffectiveRestDay, r as isDateLoggedRestDay, T as normalizeSupersetGroups, V as getExerciseById, X as getExerciseTempo, Y as sanitizeNote, Z as isPlanRestDay, x as setLoggedRestDay, _ as setSplitDayRestOverride, R as Reveal, U as UI_TOKENS, i as countLoggedSets, $ as computeProteinTargetGrams, C as getPlanDayFocusLabel, a0 as ACCORDION_CHEVRON_MS, a1 as MOTION_EASE_CSS, a2 as ACCORDION_HEIGHT_MS, a3 as ACCORDION_OPACITY_MS, a4 as TEMPO_OPTIONS, a5 as setExerciseTempo, a6 as shouldTriggerRestTimerForExercise } from "./index-Cv-0MUm5.js";
import { U as UnifiedExerciseDetailModal, E as EXERCISE_UI } from "./ExerciseDetailView-BRVQm182.js";
import { C as CustomExerciseModal } from "./CustomExerciseModal-B5hvAMf8.js";
import { b as Camera$1, c as CameraSource, e as CameraResultType } from "./vendor-capacitor-ashYXjaP.js";
import { S as ShareWorkoutModal } from "./ShareWorkoutModal-GrJGeCxo.js";
import { m as motion, A as AnimatePresence } from "./vendor-motion-GsQo6U4H.js";
import { X, d as Calendar, s as Share2, n as Pencil, o as Trash2, t as StickyNote, c as TrendingUp, Z as Zap, u as ChevronUp, q as ChevronDown, g as Play, e as Trophy, I as Info, F as Flame, v as Shield, A as Activity, w as FileText, x as Camera, R as RefreshCw, C as Check, l as Plus, U as Unlink, y as Link2, p as Search, r as Clock, z as ArrowUp, B as ArrowDown, a as Copy, M as Minus } from "./vendor-icons-VTX4UHP2.js";
import { P as PumpMode } from "./PumpMode-B6-wK8yd.js";
import { E } from "./vendor-export-tDJVWJqf.js";
import { d as computeSummaryDetails, l as loadProgressionState, e as deriveMuscleStatuses, f as mapExerciseToPrimaryZones, M as MUSCLE_ZONES, h as evaluateProgressionSuggestion, s as saveProgressionState } from "./habits-KMCV7P4U.js";
import { b as buildWorkoutPRSource, M as MetricSourceSheet } from "./MetricSourceSheet-CSqP6lI5.js";
import { E as EXERCISE_MEDIA } from "./exerciseMedia-D8wlgDii.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
import "./analyticsService-CE-hAo9s.js";
import "./vendor-charts-DTtWzPml.js";
const HistoryOverlay = ({ onClose, onLoadSession }) => {
  const { showToast } = useToast();
  const [workouts, setWorkouts] = reactExports.useState([]);
  const [expandedExercise, setExpandedExercise] = reactExports.useState(null);
  const [editingWorkout, setEditingWorkout] = reactExports.useState(null);
  const [shareWorkout, setShareWorkout] = reactExports.useState(null);
  const [isSavingEdit, setIsSavingEdit] = reactExports.useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = reactExports.useState(null);
  const [selectedDate, setSelectedDate] = reactExports.useState(() => toLocalDateKey(/* @__PURE__ */ new Date()));
  reactExports.useEffect(() => {
    const loadWorkouts = async () => {
      const allWorkouts = await dbService.getWorkouts();
      setWorkouts(allWorkouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    };
    loadWorkouts();
  }, []);
  const weekDays = reactExports.useMemo(() => {
    const days = [];
    const today = /* @__PURE__ */ new Date();
    for (let i = 6; i >= 0; i--) {
      const d = /* @__PURE__ */ new Date();
      d.setDate(today.getDate() - i);
      days.push({
        date: toLocalDateKey(d),
        label: d.toLocaleDateString("en-US", { weekday: "short" }).charAt(0),
        dayNum: d.getDate()
      });
    }
    return days;
  }, []);
  const getWorkoutForDate = (date) => {
    return workouts.find((w) => toLocalDateKey(new Date(w.date)) === date);
  };
  const calculateDelta = (workout, exerciseLog) => {
    const validCurrent = filterValidLoggedSets(exerciseLog.sets);
    if (validCurrent.length === 0) return null;
    const previousWorkouts = workouts.filter(
      (w) => new Date(w.date).getTime() < new Date(workout.date).getTime()
    );
    let prevValid = [];
    for (const pw of previousWorkouts) {
      const prevLog = pw.exercises.find((e) => e.exerciseId === exerciseLog.exerciseId);
      const candidate = prevLog ? filterValidLoggedSets(prevLog.sets) : [];
      if (candidate.length > 0) {
        prevValid = candidate;
        break;
      }
    }
    if (prevValid.length === 0) return null;
    const currentMaxWeight = Math.max(...validCurrent.map((s) => parseValidSetWeight(s.weight)));
    const currentMaxReps = Math.max(...validCurrent.map((s) => parseValidSetReps(s.reps) ?? 0));
    const prevMaxWeight = Math.max(...prevValid.map((s) => parseValidSetWeight(s.weight)));
    const prevMaxReps = Math.max(...prevValid.map((s) => parseValidSetReps(s.reps) ?? 0));
    if (currentMaxWeight > prevMaxWeight) return { type: "weight", value: `+${currentMaxWeight - prevMaxWeight}kg` };
    if (currentMaxReps > prevMaxReps) return { type: "reps", value: `+${currentMaxReps - prevMaxReps} Reps` };
    return null;
  };
  const checkPlateau = (exerciseId, currentWorkoutDate) => {
    const relevantWorkouts = workouts.filter((w) => new Date(w.date).getTime() <= new Date(currentWorkoutDate).getTime()).slice(0, 4);
    if (relevantWorkouts.length < 4) return false;
    const logs = relevantWorkouts.map((w) => {
      var _a;
      return filterValidLoggedSets((_a = w.exercises.find((e) => e.exerciseId === exerciseId)) == null ? void 0 : _a.sets);
    }).filter((sets) => sets.length > 0);
    if (logs.length < 4) return false;
    const weights = logs.map((sets) => Math.max(...sets.map((s) => parseValidSetWeight(s.weight))));
    const reps = logs.map((sets) => Math.max(...sets.map((s) => parseValidSetReps(s.reps) ?? 0)));
    const noWeightIncrease = weights[0] <= weights[1] && weights[1] <= weights[2] && weights[2] <= weights[3];
    const noRepIncrease = reps[0] <= reps[1] && reps[1] <= reps[2] && reps[2] <= reps[3];
    return noWeightIncrease && noRepIncrease;
  };
  const getTonnage = (exerciseLog) => {
    return Math.round(
      filterValidLoggedSets(exerciseLog.sets).reduce(
        (acc, s) => acc + parseValidSetWeight(s.weight) * (parseValidSetReps(s.reps) ?? 0),
        0
      )
    );
  };
  const getAvgRating = (exerciseLog) => {
    const valid = filterValidLoggedSets(exerciseLog.sets).filter(
      (s) => typeof s.rating === "number" && Number.isFinite(s.rating) && s.rating > 0
    );
    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, s) => acc + s.rating, 0);
    return (sum / valid.length).toFixed(1);
  };
  const getProtocolLabel = (workout) => {
    const allReps = workout.exercises.flatMap(
      (e) => filterValidLoggedSets(e.sets).map((s) => parseValidSetReps(s.reps) ?? 0)
    );
    if (allReps.length === 0) return workout.type;
    const avgReps = allReps.reduce((a, b) => a + b, 0) / allReps.length;
    if (avgReps < 8) return "Mechanical Tension";
    if (avgReps > 10) return "Metabolic Stress";
    return workout.type;
  };
  const handleDeleteWorkout = async (id) => {
    const deletedIndex = workouts.findIndex((w) => w.id === id);
    const deletedWorkout = deletedIndex >= 0 ? workouts[deletedIndex] : null;
    haptics.warning();
    await dbService.deleteWorkout(id);
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    setConfirmDeleteId(null);
    if ((editingWorkout == null ? void 0 : editingWorkout.id) === id) setEditingWorkout(null);
    if (deletedWorkout) {
      showToast("Workout deleted", "info", 5e3, {
        label: "Undo",
        onAction: async () => {
          haptics.success();
          await dbService.saveWorkout(deletedWorkout);
          setWorkouts((prev) => {
            if (prev.some((w) => w.id === deletedWorkout.id)) return prev;
            const next = [...prev];
            next.splice(Math.min(deletedIndex, next.length), 0, deletedWorkout);
            return next;
          });
        }
      });
    } else {
      showToast("Workout deleted", "info");
    }
  };
  const handleSaveEditedWorkout = async () => {
    if (!editingWorkout) return;
    setIsSavingEdit(true);
    try {
      const sanitized = sanitizeWorkoutLog(editingWorkout);
      await dbService.saveWorkout(sanitized);
      setWorkouts((prev) => prev.map((w) => w.id === sanitized.id ? sanitized : w));
      setEditingWorkout(null);
      haptics.success();
      showToast("Workout updated", "success");
    } catch {
      showToast("Could not save workout changes", "error");
    } finally {
      setIsSavingEdit(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      ...SHEET_MOTION_PROPS,
      className: "fixed inset-0 z-[300] bg-[#0E0F10] flex flex-col",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 h-[56px] pt-[env(safe-area-inset-top)] flex items-center justify-between bg-[#0E0F10] border-b border-[#26282C] shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-[#9A9DA3] leading-none block", children: "SCULPTR LAB" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight mt-0.5", children: "Workout history" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close history",
              className: "w-[44px] h-[44px] bg-[#17181A] border border-[#26282C] rounded-full flex items-center justify-center text-[#F2F2F0]",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 py-2.5 flex justify-between border-b border-[#26282C] bg-[#17181A] shrink-0", children: weekDays.map((day) => {
          const workout = getWorkoutForDate(day.date);
          const isActive = selectedDate === day.date;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setSelectedDate(day.date);
              },
              className: "flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[44px]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: day.label }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: cn(
                      "w-8 h-8 rounded-[12px] flex items-center justify-center text-[0.8125rem] font-semibold tabular-nums border",
                      isActive ? "bg-[#C87533] text-[#0E0F10] border-[#C87533]" : "bg-[#0E0F10] text-[#9A9DA3] border-[#26282C]"
                    ),
                    children: day.dayNum
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: cn(
                      "w-2 h-1 rounded-full",
                      workout ? "bg-[#C87533]" : "bg-transparent"
                    )
                  }
                )
              ]
            },
            day.date
          );
        }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto px-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] flex flex-col gap-3 no-scrollbar", children: workouts.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col items-center justify-center text-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { size: 20, className: "text-[#9A9DA3]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "No workouts logged yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Complete a session in Train to see your history here." })
        ] }) : workouts.map((workout) => {
          const isEditingThis = (editingWorkout == null ? void 0 : editingWorkout.id) === workout.id;
          const activeWorkout = isEditingThis && editingWorkout ? editingWorkout : workout;
          const supersetLabels = getSupersetGroupLabels(activeWorkout.exercises);
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-medium text-[#C87533]", children: workout.name ? `${workout.name} · ${getProtocolLabel(workout)}` : getProtocolLabel(workout) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-1", children: new Date(workout.date).toLocaleDateString(void 0, {
                      weekday: "short",
                      month: "short",
                      day: "numeric"
                    }) }),
                    workout.readinessScore != null && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.8125rem] text-[#9A9DA3] mt-1 tabular-nums", children: [
                      "Readiness: ",
                      Math.max(0, Math.min(100, Math.round(workout.readinessScore))),
                      "%"
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          haptics.light();
                          setShareWorkout(workout);
                        },
                        "aria-label": "Share workout summary",
                        className: "min-w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] flex items-center justify-center",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Share2, { size: 15, className: "text-[#C87533]" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          haptics.light();
                          if (isEditingThis) {
                            setEditingWorkout(null);
                          } else {
                            setEditingWorkout(JSON.parse(JSON.stringify(workout)));
                          }
                        },
                        "aria-label": isEditingThis ? "Cancel editing" : "Edit notes and RPE",
                        className: cn(
                          "min-w-[44px] h-[44px] rounded-full border flex items-center justify-center",
                          isEditingThis ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                        ),
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 15 })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setConfirmDeleteId(confirmDeleteId === workout.id ? null : workout.id),
                        "aria-label": "Delete workout",
                        className: "min-w-[44px] h-[44px] bg-[#0E0F10] rounded-full text-[#9A9DA3] hover:text-[#C87533] border border-[#26282C] flex items-center justify-center shrink-0",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 18 })
                      }
                    )
                  ] })
                ] }),
                confirmDeleteId === workout.id && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex items-center justify-between gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#F2F2F0] font-medium", children: "Delete this workout?" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setConfirmDeleteId(null),
                        className: "h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0]",
                        children: "Cancel"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => handleDeleteWorkout(workout.id),
                        className: "h-[48px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold",
                        children: "Delete"
                      }
                    )
                  ] })
                ] }),
                isEditingThis && editingWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] space-y-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `history-note-${workout.id}`, className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Workout note" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                      (editingWorkout.notes || "").length,
                      "/",
                      WORKOUT_NOTE_MAX_LENGTH
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "textarea",
                    {
                      id: `history-note-${workout.id}`,
                      rows: 2,
                      maxLength: WORKOUT_NOTE_MAX_LENGTH,
                      value: editingWorkout.notes || "",
                      onChange: (e) => setEditingWorkout({
                        ...editingWorkout,
                        notes: e.target.value.slice(0, WORKOUT_NOTE_MAX_LENGTH)
                      }),
                      placeholder: "Session note...",
                      className: "w-full p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] resize-none"
                    }
                  )
                ] }) : workout.notes && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-start gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(StickyNote, { size: 14, className: "text-[#C87533] shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#F2F2F0] break-words leading-relaxed", children: workout.notes })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3 divide-y divide-[#26282C]", children: activeWorkout.exercises.map((exLog, exIdx) => {
                  const exerciseName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
                  const delta = calculateDelta(workout, exLog);
                  const isPlateau = checkPlateau(exLog.exerciseId, workout.date);
                  const isExpanded = isEditingThis || expandedExercise === `${workout.id}-${exLog.exerciseId}-${exIdx}`;
                  const groupLabel = exLog.supersetGroupId ? supersetLabels[exLog.supersetGroupId] : void 0;
                  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pt-3 first:pt-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          haptics.light();
                          setExpandedExercise(
                            isExpanded && !isEditingThis ? null : `${workout.id}-${exLog.exerciseId}-${exIdx}`
                          );
                        },
                        className: "w-full flex items-center justify-between gap-2 text-left min-h-[56px] max-h-[64px] py-2",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0 flex-1", children: [
                            groupLabel && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-[24px] px-2 rounded-full bg-[#0E0F10] border border-[#C87533] text-[#C87533] text-[0.75rem] font-semibold inline-flex items-center shrink-0", children: groupLabel }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate min-w-0", children: exerciseName }),
                            delta && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "h-[24px] px-2 rounded-full bg-[#C87533]/15 border border-[#C87533]/40 text-[#C87533] text-[0.75rem] font-medium inline-flex items-center gap-1 tabular-nums shrink-0", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 12 }),
                              delta.value
                            ] }),
                            isPlateau && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "h-[24px] px-2 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] text-[0.75rem] font-medium inline-flex items-center gap-1 shrink-0", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 12, className: "text-[#C87533]" }),
                              "Swap suggested"
                            ] })
                          ] }),
                          isExpanded ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 16, className: "text-[#9A9DA3] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 16, className: "text-[#9A9DA3] shrink-0" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isExpanded && /* @__PURE__ */ jsxRuntimeExports.jsx(
                      motion.div,
                      {
                        initial: { height: 0, opacity: 0 },
                        animate: { height: "auto", opacity: 1 },
                        exit: { height: 0, opacity: 0 },
                        className: "overflow-hidden",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-[#0E0F10] border border-[#26282C] rounded-[12px] p-3 mt-1.5 space-y-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3 text-[0.8125rem]", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#9A9DA3]", children: "Total volume" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
                                getTonnage(exLog),
                                " kg"
                              ] })
                            ] }),
                            (() => {
                              const avgRating = getAvgRating(exLog);
                              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#9A9DA3]", children: "Form rating" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: avgRating ?? "—" })
                              ] });
                            })()
                          ] }),
                          isEditingThis && editingWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "input",
                            {
                              type: "text",
                              maxLength: EXERCISE_NOTE_MAX_LENGTH,
                              value: exLog.notes || "",
                              onChange: (e) => {
                                const next = [...editingWorkout.exercises];
                                next[exIdx] = {
                                  ...next[exIdx],
                                  notes: e.target.value.slice(0, EXERCISE_NOTE_MAX_LENGTH)
                                };
                                setEditingWorkout({ ...editingWorkout, exercises: next });
                              },
                              "aria-label": `Note for ${exerciseName}`,
                              placeholder: "Exercise note (optional, max 300 chars)",
                              className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#9A9DA3]"
                            }
                          ) : exLog.notes && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] break-words bg-[#17181A] border border-[#26282C] px-2.5 py-1.5 rounded-[12px]", children: exLog.notes }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2 border-t border-[#26282C] pt-3", children: exLog.sets.map((set, rawIdx) => ({ set, rawIdx })).filter(({ set }) => isValidLoggedSet(set)).map(({ set, rawIdx }, sIdx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#9A9DA3]", children: [
                              "Set ",
                              sIdx + 1
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                              isEditingThis && editingWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                "select",
                                {
                                  "aria-label": `RPE for Set ${sIdx + 1}`,
                                  value: typeof set.rpe === "number" ? String(set.rpe) : "",
                                  onChange: (e) => {
                                    const val = normalizeRpe(e.target.value);
                                    const nextEx = [...editingWorkout.exercises];
                                    const nextSets = [...nextEx[exIdx].sets];
                                    nextSets[rawIdx] = { ...nextSets[rawIdx], rpe: val };
                                    nextEx[exIdx] = { ...nextEx[exIdx], sets: nextSets };
                                    setEditingWorkout({ ...editingWorkout, exercises: nextEx });
                                  },
                                  className: "min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-medium text-[#C87533] focus:border-[#C87533] focus:outline-none",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: "No RPE" }),
                                    RPE_VALUES.map((val) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: String(val), children: [
                                      "RPE ",
                                      val
                                    ] }, val))
                                  ]
                                }
                              ) : typeof set.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2 py-0.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: [
                                "RPE ",
                                set.rpe
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-[#F2F2F0]", children: [
                                set.weight,
                                " kg × ",
                                set.reps
                              ] })
                            ] })
                          ] }, rawIdx)) })
                        ] })
                      }
                    ) })
                  ] }, `${exLog.exerciseId}-${exIdx}`);
                }) }),
                isEditingThis ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setEditingWorkout(null),
                      className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]",
                      children: "Cancel"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      disabled: isSavingEdit,
                      onClick: handleSaveEditedWorkout,
                      className: "h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40",
                      children: isSavingEdit ? "Saving..." : "Save changes"
                    }
                  )
                ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.medium();
                      onLoadSession(workout);
                    },
                    className: "w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 14, fill: "currentColor" }),
                      "Load session weights"
                    ]
                  }
                )
              ]
            },
            workout.id
          );
        }) }),
        shareWorkout && /* @__PURE__ */ jsxRuntimeExports.jsx(ShareWorkoutModal, { workout: shareWorkout, onClose: () => setShareWorkout(null) })
      ]
    }
  );
};
const WorkoutSummaryPopup = ({
  session,
  duration,
  totalPlannedSets = null,
  readOnly = false,
  onClose
}) => {
  const [rpe, setRpe] = reactExports.useState(session.sessionRPE ?? null);
  const [soreness, setSoreness] = reactExports.useState(session.predictedSoreness ?? null);
  const [bodyWeight, setBodyWeight] = reactExports.useState(null);
  const [allWorkouts, setAllWorkouts] = reactExports.useState([]);
  const [prsLoaded, setPrsLoaded] = reactExports.useState(false);
  const [isSaving, setIsSaving] = reactExports.useState(false);
  const [showShareModal, setShowShareModal] = reactExports.useState(false);
  const [activeSource, setActiveSource] = reactExports.useState(null);
  const allExercises = reactExports.useMemo(() => getAllExercises(), []);
  reactExports.useEffect(() => {
    let active = true;
    const loadContext = async () => {
      try {
        const workouts = await dbService.getWorkouts();
        if (active) {
          setAllWorkouts(workouts);
          setPrsLoaded(true);
        }
      } catch {
        if (active) setPrsLoaded(true);
      }
      try {
        const allRecovery = await (await initDB()).getAll("recovery");
        const sortedDates = allRecovery.map((r) => String((r == null ? void 0 : r.date) || "")).filter(Boolean).sort((a, b) => b.localeCompare(a));
        for (const d of sortedDates) {
          const rec = await dbService.getRecovery(d);
          if (rec && Number.isFinite(rec.bodyWeightKg) && rec.bodyWeightKg > 0) {
            if (active) setBodyWeight(rec.bodyWeightKg);
            break;
          }
        }
      } catch {
      }
    };
    loadContext();
    return () => {
      active = false;
    };
  }, []);
  const summary = reactExports.useMemo(
    () => computeSummaryDetails({
      session,
      durationSeconds: duration,
      totalPlannedSets,
      allWorkouts,
      allExercises
    }),
    [session, duration, totalPlannedSets, allWorkouts, allExercises]
  );
  const calculateCalories = () => {
    if (readOnly && typeof session.calories === "number") return session.calories;
    if (bodyWeight === null) return null;
    const met = session.type === "Mechanical Tension" ? 3.8 : 6.2;
    const durationHours = duration / 3600;
    return Math.round(met * bodyWeight * durationHours);
  };
  const calculateActiveMinutes = () => {
    const factor = session.type === "Mechanical Tension" ? 0.6 : 0.85;
    return Math.round(duration * factor / 60);
  };
  const calculateRecoveryTime = () => {
    if (rpe === null || soreness === null) return null;
    const baseHours = session.type === "Mechanical Tension" ? 48 : 24;
    const rpeFactor = Math.pow(rpe / 7, 2);
    const sorenessFactor = 1 + soreness / 10;
    return Math.round(baseHours * rpeFactor * sorenessFactor);
  };
  const calories = calculateCalories();
  const activeMinutes = calculateActiveMinutes();
  const recoveryHours = calculateRecoveryTime();
  const buildSnapshot = () => ({
    ...session,
    duration,
    ...calories !== null ? { calories } : {},
    activeMinutes,
    ...rpe !== null ? { sessionRPE: rpe } : {},
    ...soreness !== null ? { predictedSoreness: soreness } : {},
    ...recoveryHours !== null ? { recoveryTimeHours: recoveryHours } : {}
  });
  const handleFinish = async () => {
    if (isSaving) return;
    setIsSaving(true);
    haptics.success();
    onClose(buildSnapshot());
  };
  const handleShare = () => {
    haptics.light();
    setShowShareModal(true);
  };
  const handleExportPDF = () => {
    haptics.light();
    const doc = new E();
    doc.text(`Workout Summary: ${new Date(session.date).toLocaleDateString()}`, 10, 10);
    doc.text(`Volume: ${summary.totalVolume.toLocaleString()} kg`, 10, 20);
    doc.text(`Duration: ${summary.durationLabel}`, 10, 30);
    doc.text(`Sets: ${summary.setsLabel}`, 10, 40);
    doc.text(
      `Muscles: ${summary.musclesTrained.length > 0 ? summary.musclesTrained.join(", ") : "—"}`,
      10,
      50
    );
    doc.text(
      `PBs: ${summary.prs.length > 0 ? summary.prs.map((pr) => `${pr.exerciseName} ${pr.detail}`).join("; ") : "No new PBs"}`,
      10,
      60
    );
    doc.text(`RPE: ${rpe !== null ? rpe : "—"}`, 10, 70);
    doc.text(`Soreness: ${soreness !== null ? soreness : "—"}`, 10, 80);
    doc.save(`workout_${session.date}.pdf`);
    haptics.success();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      ...BACKDROP_MOTION_PROPS,
      className: "fixed inset-0 z-[300] bg-black/75 flex items-end sm:items-center justify-center sm:p-4",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            ...SHEET_MOTION_PROPS,
            className: "w-full max-w-sm rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] max-h-[92dvh] overflow-hidden flex flex-col",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 border-b border-[#26282C] flex items-center justify-between gap-3 shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] block", children: readOnly ? "Last session" : "Workout complete" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-0.5 truncate", children: session.name || "Session summary" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleFinish(),
                    "aria-label": "Close summary",
                    className: "w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] flex items-center justify-center shrink-0",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 space-y-3 pb-[max(env(safe-area-inset-bottom),16px)]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-3 divide-x divide-[#26282C] border-b border-[#26282C] pb-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pr-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block", children: "Volume" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[1.0625rem] font-semibold tabular-nums text-[#F2F2F0] mt-0.5 block", children: [
                      summary.totalVolume.toLocaleString(),
                      " kg"
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block", children: "Sets" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold tabular-nums text-[#F2F2F0] mt-0.5 block", children: summary.setsLabel })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block", children: "Duration" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold tabular-nums text-[#F2F2F0] mt-0.5 block", children: summary.durationLabel })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#9A9DA3]", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { size: 14, className: "text-[#C87533]" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Personal bests" })
                  ] }),
                  !prsLoaded ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2 py-0.5", "aria-busy": "true", "aria-label": "Loading personal bests", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-3/4 rounded bg-[#17181A] animate-pulse" }) }) : summary.prs.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: summary.prs.map((pr) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        haptics.light();
                        setActiveSource(buildWorkoutPRSource(pr, session));
                      },
                      "aria-label": `View source for ${pr.exerciseName} personal best`,
                      className: "w-full min-h-[44px] flex items-center justify-between gap-2 text-[0.8125rem] text-left rounded-[8px] px-1 hover:bg-[#17181A] transition-colors",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-[#F2F2F0] truncate inline-flex items-center gap-1.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: pr.exerciseName }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12, className: "text-[#9A9DA3] shrink-0", "aria-hidden": "true" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#C87533] font-semibold tabular-nums shrink-0", children: pr.detail })
                      ]
                    },
                    pr.exerciseId
                  )) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        haptics.light();
                        setActiveSource(buildWorkoutPRSource(null, session));
                      },
                      "aria-label": "View personal best calculation details",
                      className: "w-full min-h-[44px] flex items-center justify-between gap-2 text-[0.8125rem] text-[#9A9DA3] text-left rounded-[8px] px-1 hover:bg-[#17181A] transition-colors",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "No new PBs" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 13, className: "text-[#9A9DA3] shrink-0", "aria-hidden": "true" })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#9A9DA3] block", children: "Muscles trained" }),
                  summary.musclesTrained.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: summary.musclesTrained.map((muscle) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: "h-[28px] px-2.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-medium text-[#F2F2F0] inline-flex items-center",
                      children: muscle
                    },
                    muscle
                  )) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "No completed exercises logged" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 divide-x divide-[#26282C] border-y border-[#26282C] py-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pr-3 flex items-center justify-between gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.8125rem] text-[#9A9DA3]", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Flame, { size: 14, className: "text-[#C87533]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Est. kcal" })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]", children: calories !== null ? calories : "—" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-3 flex items-center justify-between gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.8125rem] text-[#9A9DA3]", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 14, className: "text-[#C87533]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Recovery" })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]", children: recoveryHours !== null ? `${recoveryHours}h` : "—" })
                  ] })
                ] }),
                !readOnly && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-[0.8125rem] font-medium text-[#9A9DA3]", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, className: "text-[#C87533]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Effort (RPE)" })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: rpe !== null ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        rpe,
                        " ",
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] font-normal", children: "/ 10" })
                      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3]", children: "—" }) })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-[44px] w-full flex items-center", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative h-2 w-full bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          style: { width: rpe !== null ? `${rpe / 10 * 100}%` : "0%" },
                          className: "absolute inset-y-0 left-0 bg-[#C87533] rounded-full"
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          type: "range",
                          min: "1",
                          max: "10",
                          value: rpe ?? 5,
                          "aria-label": "Effort (RPE)",
                          onChange: (e) => {
                            haptics.light();
                            setRpe(parseInt(e.target.value));
                          },
                          className: "absolute inset-0 w-full h-[44px] opacity-0 cursor-pointer z-10"
                        }
                      )
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-[0.8125rem] font-medium text-[#9A9DA3]", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 14, className: "text-[#9A9DA3]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Soreness" })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: soreness !== null ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        soreness,
                        " ",
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] font-normal", children: "/ 10" })
                      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3]", children: "—" }) })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-[44px] w-full flex items-center", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative h-2 w-full bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          style: { width: soreness !== null ? `${soreness / 10 * 100}%` : "0%" },
                          className: "absolute inset-y-0 left-0 bg-[#9A9DA3] rounded-full"
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          type: "range",
                          min: "1",
                          max: "10",
                          value: soreness ?? 5,
                          "aria-label": "Soreness",
                          onChange: (e) => {
                            haptics.light();
                            setSoreness(parseInt(e.target.value));
                          },
                          className: "absolute inset-0 w-full h-[44px] opacity-0 cursor-pointer z-10"
                        }
                      )
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 pt-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: handleFinish,
                      disabled: isSaving,
                      className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem] disabled:opacity-40",
                      children: readOnly ? "Done" : isSaving ? "Saving workout..." : "Save workout"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        onClick: handleShare,
                        className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Share2, { size: 16 }),
                          "Share"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        onClick: handleExportPDF,
                        className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { size: 16 }),
                          "PDF"
                        ]
                      }
                    )
                  ] })
                ] })
              ] })
            ]
          }
        ),
        showShareModal && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ShareWorkoutModal,
          {
            workout: buildSnapshot(),
            totalPlannedSets,
            musclesTrained: summary.musclesTrained,
            onClose: () => setShowShareModal(false)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(MetricSourceSheet, { source: activeSource, onClose: () => setActiveSource(null) })
      ]
    }
  );
};
const PlateCalculator = ({
  weight,
  barWeight,
  availablePlates
}) => {
  const result = reactExports.useMemo(
    () => calculatePlateLoad(weight, barWeight, availablePlates),
    [weight, barWeight, availablePlates]
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-2.5 rounded-[12px] bg-[#0E0F10] border border-[#26282C] space-y-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 text-[0.75rem]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-[#9A9DA3]", children: [
        "Plates per side (",
        result.barWeight,
        " kg bar)"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-[#F2F2F0] tabular-nums", children: [
        "Loaded: ",
        result.loadedTotal,
        " kg"
      ] })
    ] }),
    result.platesPerSide.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: result.platesPerSide.map((p, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "h-[32px] px-3 rounded-[12px] bg-[#17181A] border border-[#C87533] flex items-center gap-1 tabular-nums",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0]", children: [
            p.weight,
            " kg"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-medium text-[#C87533]", children: [
            "×",
            p.count
          ] })
        ]
      },
      idx
    )) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: [
      "Empty bar (",
      result.barWeight,
      " kg)"
    ] }),
    result.warningMessage && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.75rem] text-[#C87533] leading-snug", children: result.warningMessage })
  ] });
};
const PLANS = ["4-Day Elite Growth", "3-Day Full Body", "6-Day PPL", "5-Day Bro Split"];
const PLAN_LABELS = {
  "4-Day Elite Growth": "4-Day Growth",
  "3-Day Full Body": "3-Day Full Body",
  "6-Day PPL": "6-Day PPL",
  "5-Day Bro Split": "5-Day Bro Split"
};
const DAYS = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];
const IN_PROGRESS_SESSION_KEY = "sculptr_in_progress_session";
const STALE_ACK_KEY = "sculptr_stale_session_ack";
const REST_PREFS_KEY = "sculptr_exercise_rest_prefs";
const SUPERSET_GROUPS_KEY = "sculptr_superset_groups";
const SESSION_STALE_MS = 3 * 60 * 60 * 1e3;
const REST_PRESETS = [45, 60, 90, 120, 180];
function readSupersetGroupsMap() {
  try {
    const raw = localStorage.getItem(SUPERSET_GROUPS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function readPersistedSession() {
  try {
    const raw = localStorage.getItem(IN_PROGRESS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const rawSession = parsed.session;
    const session = rawSession && typeof rawSession === "object" && Array.isArray(rawSession.exercises) ? rawSession : null;
    const setRowsDraft = parsed.setRowsDraft && typeof parsed.setRowsDraft === "object" ? parsed.setRowsDraft : void 0;
    const hasDraftRows = Boolean(setRowsDraft && Object.keys(setRowsDraft).length > 0);
    const hasWorkoutNoteDraft = typeof parsed.workoutNoteDraft === "string" && parsed.workoutNoteDraft.trim().length > 0;
    const drafts = parsed.exerciseNotesDrafts && typeof parsed.exerciseNotesDrafts === "object" ? parsed.exerciseNotesDrafts : void 0;
    const hasExNoteDrafts = Boolean(drafts && Object.values(drafts).some((n) => typeof n === "string" && n.trim().length > 0));
    if (!session && !hasDraftRows && !hasWorkoutNoteDraft && !hasExNoteDrafts && !parsed.hasInProgressEdits) {
      return null;
    }
    const lastTs = parseValidTimestamp(parsed.lastActivityAt) ?? (session ? parseValidTimestamp(Date.parse(session.date)) : null);
    return {
      session,
      lastActivityAt: lastTs ?? 0,
      activePlan: parsed.activePlan,
      activeDay: parsed.activeDay,
      activeVariant: parsed.activeVariant === 1 || parsed.activeVariant === 2 || parsed.activeVariant === 3 ? parsed.activeVariant : void 0,
      setRowsDraft,
      expandedExerciseIds: parsed.expandedExerciseIds && typeof parsed.expandedExerciseIds === "object" ? parsed.expandedExerciseIds : void 0,
      exerciseNotesDrafts: drafts,
      workoutNoteDraft: typeof parsed.workoutNoteDraft === "string" ? parsed.workoutNoteDraft : void 0,
      customSplitsDraft: parsed.customSplitsDraft && typeof parsed.customSplitsDraft === "object" ? parsed.customSplitsDraft : void 0,
      supersetGroupsDraft: parsed.supersetGroupsDraft && typeof parsed.supersetGroupsDraft === "object" ? parsed.supersetGroupsDraft : void 0,
      hasInProgressEdits: Boolean(parsed.hasInProgressEdits)
    };
  } catch {
    return null;
  }
}
function readRestPrefs() {
  try {
    const raw = localStorage.getItem(REST_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function formatRestChip(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
function formatElapsed(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor(seconds % 3600 / 60);
  const secs = seconds % 60;
  return `${hrs > 0 ? `${hrs}:` : ""}${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}
function isZeroWeightAllowed(exercise) {
  const eq = exercise.equipment.toLowerCase();
  return eq === "bodyweight" || eq.includes("band") || eq.includes("pull-up bar") || eq.includes("dip bars") || eq.includes("bodyweight + weight");
}
function getDefaultTargetReps(exercise) {
  const eq = exercise.equipment.toLowerCase();
  const isCompoundUpper = [
    "bench-press",
    "incline-db-press",
    "db-bench-press",
    "barbell-rows",
    "overhead-press",
    "close-grip-bench",
    "lat-pulldown",
    "cable-rows"
  ].includes(exercise.id);
  const isCompoundLower = [
    "squat",
    "deadlift",
    "rdl",
    "hack-squat",
    "bulgarian-split-squat",
    "goblet-squat"
  ].includes(exercise.id);
  if (exercise.id === "weighted-pullups" || exercise.id === "dips" || exercise.id === "hanging-leg-raises") {
    return exercise.type === "Mechanical Tension" ? 8 : 12;
  }
  if (exercise.id === "weighted-plank") {
    return 45;
  }
  if (eq === "bodyweight" || eq.includes("band")) {
    return exercise.type === "Mechanical Tension" ? 10 : 15;
  }
  if (exercise.id === "db-shrugs") {
    return 12;
  }
  if (eq.includes("dumbbell")) {
    if (isCompoundLower || isCompoundUpper) return 10;
    return 12;
  }
  if (eq.includes("cable")) {
    return 12;
  }
  if (eq.includes("machine") || eq.includes("ez-bar") || eq.includes("ez bar") || eq.includes("preacher bench")) {
    return 10;
  }
  if (eq.includes("barbell")) {
    if (isCompoundLower || isCompoundUpper) return 8;
    return 10;
  }
  return exercise.type === "Mechanical Tension" ? 8 : 12;
}
function isBarbellExercise(exercise) {
  const eq = exercise.equipment.toLowerCase();
  return eq.includes("barbell") || eq.includes("ez-bar") || eq.includes("ez bar");
}
function validateSetInputs(exercise, weightRaw, repsRaw) {
  const wTrim = weightRaw.trim();
  const rTrim = repsRaw.trim();
  if (wTrim === "") {
    return { weight: null, reps: null, error: "Weight is required." };
  }
  const weightNum = Number(wTrim);
  if (!Number.isFinite(weightNum) || weightNum < 0) {
    return { weight: null, reps: null, error: "Enter a valid weight (0 or more)." };
  }
  if (weightNum > 500) {
    return { weight: null, reps: null, error: "Weight must be 500 kg or less." };
  }
  const zeroAllowed = exercise ? isZeroWeightAllowed(exercise) : false;
  if (weightNum === 0 && !zeroAllowed) {
    return { weight: null, reps: null, error: "Weight must be greater than 0 kg." };
  }
  if (rTrim === "") {
    return { weight: null, reps: null, error: "Reps are required." };
  }
  const repsNum = Number(rTrim);
  if (!Number.isFinite(repsNum) || !Number.isInteger(repsNum) || repsNum <= 0 || repsNum > 200) {
    return { weight: null, reps: null, error: "Reps must be a whole number above 0." };
  }
  return { weight: Math.round(weightNum * 10) / 10, reps: repsNum };
}
function toTitleCaseFocus(label) {
  return label.split(" ").map((w) => w ? w[0].toUpperCase() + w.slice(1) : w).join(" ");
}
const ExerciseThumbnail = ({ exercise, customImage }) => {
  var _a;
  const [imgFailed, setImgFailed] = reactExports.useState(false);
  const src = customImage || (exercise.id !== "lateral-raise" ? exercise.customAnatomyImage : void 0) || ((_a = EXERCISE_MEDIA[exercise.id]) == null ? void 0 : _a.muscleImage);
  const initials = exercise.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => {
    var _a2;
    return ((_a2 = w[0]) == null ? void 0 : _a2.toUpperCase()) || "";
  }).join("");
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] sm:w-12 sm:h-12 rounded-[10px] sm:rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-hidden shrink-0 flex items-center justify-center", children: src && !imgFailed ? /* @__PURE__ */ jsxRuntimeExports.jsx(
    "img",
    {
      src,
      alt: "",
      "aria-hidden": "true",
      loading: "lazy",
      decoding: "async",
      onError: () => setImgFailed(true),
      className: "w-full h-full object-cover"
    }
  ) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] sm:text-[0.8125rem] font-semibold text-[#9A9DA3] tracking-tight", children: initials || "EX" }) });
};
const TrainingTab = () => {
  var _a, _b;
  const { settings, updateSetting } = useSettings();
  const { showToast } = useToast();
  const {
    startTimer,
    stopTimer,
    timerSourceKey,
    activeExerciseName,
    setIsLoggingActive,
    isWorkoutTimerActive,
    workoutElapsedTime,
    workoutStartTime,
    workoutLastActivity,
    startWorkoutTimer,
    stopWorkoutTimer,
    restoreWorkoutTimer,
    touchWorkoutActivity
  } = useTimer();
  const [activePlan, setActivePlan] = reactExports.useState(getStoredActivePlan);
  const [activeDay, setActiveDay] = reactExports.useState(getStoredActiveDay);
  const [activeVariant, setActiveVariant] = reactExports.useState(1);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem("sculptr_active_plan", activePlan);
      localStorage.setItem("sculptr_active_day", activeDay);
    } catch {
    }
  }, [activePlan, activeDay]);
  const isReduced = usePrefersReducedMotion();
  const [detailExerciseId, setDetailExerciseId] = reactExports.useState(null);
  const [expandedExerciseIds, setExpandedExerciseIds] = reactExports.useState({});
  const [animatingExerciseIds, setAnimatingExerciseIds] = reactExports.useState({});
  const animTimersRef = reactExports.useRef({});
  const [workoutsHistory, setWorkoutsHistory] = reactExports.useState([]);
  const [restPopoverExId, setRestPopoverExId] = reactExports.useState(null);
  const [rowMenuKey, setRowMenuKey] = reactExports.useState(null);
  const [plateCalcExId, setPlateCalcExId] = reactExports.useState(null);
  const [activeSetKey, setActiveSetKey] = reactExports.useState(null);
  const setRowContainerRefs = reactExports.useRef({});
  const setWeightInputRefs = reactExports.useRef({});
  const setRepsInputRefs = reactExports.useRef({});
  const addSetButtonRefs = reactExports.useRef({});
  const finishButtonRef = reactExports.useRef(null);
  const [readinessScore, setReadinessScore] = reactExports.useState(null);
  const [isDeloadRequired, setIsDeloadRequired] = reactExports.useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = reactExports.useState(false);
  const [showStaleSessionPrompt, setShowStaleSessionPrompt] = reactExports.useState(false);
  const staleSessionAgeMsRef = reactExports.useRef(null);
  const stalePromptAckRef = reactExports.useRef(false);
  const sessionHydratedRef = reactExports.useRef(false);
  const [sessionHydrated, setSessionHydrated] = reactExports.useState(false);
  const [hasInProgressEdits, setHasInProgressEdits] = reactExports.useState(false);
  const [targets, setTargets] = reactExports.useState({});
  const [lastPerfMap, setLastPerfMap] = reactExports.useState({});
  const [setRows, setSetRows] = reactExports.useState({});
  const setRowsRef = reactExports.useRef(setRows);
  reactExports.useEffect(() => {
    setRowsRef.current = setRows;
  }, [setRows]);
  const [restPrefs, setRestPrefs] = reactExports.useState(readRestPrefs);
  const [showAddModal, setShowAddModal] = reactExports.useState(false);
  const [showCustomExerciseModal, setShowCustomExerciseModal] = reactExports.useState(false);
  const [allExercises, setAllExercises] = reactExports.useState(() => getAllExercises());
  const [isDeleteMode, setIsDeleteMode] = reactExports.useState(false);
  const [isSupersetSelectMode, setIsSupersetSelectMode] = reactExports.useState(false);
  const [supersetSelection, setSupersetSelection] = reactExports.useState([]);
  const [supersetGroupsByDay, setSupersetGroupsByDay] = reactExports.useState(readSupersetGroupsMap);
  const [workoutNote, setWorkoutNote] = reactExports.useState("");
  const [showWorkoutNoteEditor, setShowWorkoutNoteEditor] = reactExports.useState(false);
  const [exerciseNotesMap, setExerciseNotesMap] = reactExports.useState({});
  const [openExerciseNoteIds, setOpenExerciseNoteIds] = reactExports.useState({});
  const [exerciseToDelete, setExerciseToDelete] = reactExports.useState(null);
  const [showHistory, setShowHistory] = reactExports.useState(false);
  const [showPumpMode, setShowPumpMode] = reactExports.useState(false);
  const [showSummaryPopup, setShowSummaryPopup] = reactExports.useState(false);
  const [summarySession, setSummarySession] = reactExports.useState(null);
  const [summaryDuration, setSummaryDuration] = reactExports.useState(0);
  const [summaryTotalPlannedSets, setSummaryTotalPlannedSets] = reactExports.useState(null);
  const [isSummaryReadOnly, setIsSummaryReadOnly] = reactExports.useState(false);
  const [lastFinishedSummary, setLastFinishedSummary] = reactExports.useState(() => {
    try {
      const raw = sessionStorage.getItem("sculptr_last_finished_summary");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return (parsed == null ? void 0 : parsed.session) ? parsed : null;
    } catch {
      return null;
    }
  });
  const [progressionState, setProgressionState] = reactExports.useState(loadProgressionState);
  const [searchQuery, setSearchQuery] = reactExports.useState("");
  const [customSplits, setCustomSplits] = reactExports.useState({});
  const [currentSession, setCurrentSession] = reactExports.useState(null);
  const [customAssets, setCustomAssets] = reactExports.useState({});
  const [quickLogTiles, setQuickLogTiles] = reactExports.useState([]);
  const [tempoMap, setTempoMap] = reactExports.useState(() => readExerciseTempoMap());
  const [restSyncTick, setRestSyncTick] = reactExports.useState(0);
  const [freeSessionDays, setFreeSessionDays] = reactExports.useState(() => {
    try {
      const savedDay = localStorage.getItem("sculptr_free_session_day");
      return savedDay ? { [savedDay]: true } : {};
    } catch {
      return {};
    }
  });
  const reloadCustomExercises = reactExports.useCallback(async () => {
    const customs = await dbService.getCustomExercises();
    setAllExercises(getAllExercises(customs));
  }, []);
  reactExports.useEffect(() => {
    reloadCustomExercises();
    const syncTempo = () => setTempoMap(readExerciseTempoMap());
    const syncRest = () => {
      setRestSyncTick((t) => t + 1);
      reloadCustomExercises();
    };
    window.addEventListener("sculptr-tempo-changed", syncTempo);
    window.addEventListener("sculptr-data-changed", syncRest);
    return () => {
      window.removeEventListener("sculptr-tempo-changed", syncTempo);
      window.removeEventListener("sculptr-data-changed", syncRest);
    };
  }, [reloadCustomExercises]);
  reactExports.useEffect(() => {
    setIsLoggingActive(Boolean(detailExerciseId));
  }, [detailExerciseId, setIsLoggingActive]);
  const clearPersistedInProgressSession = reactExports.useCallback(() => {
    try {
      localStorage.removeItem(IN_PROGRESS_SESSION_KEY);
      sessionStorage.removeItem(STALE_ACK_KEY);
    } catch {
    }
    stalePromptAckRef.current = false;
    staleSessionAgeMsRef.current = null;
    setShowStaleSessionPrompt(false);
  }, []);
  const checkStaleSession = reactExports.useCallback(() => {
    if (stalePromptAckRef.current) return;
    try {
      if (sessionStorage.getItem(STALE_ACK_KEY) === "true") {
        stalePromptAckRef.current = true;
        return;
      }
    } catch {
    }
    const persisted = readPersistedSession();
    const timerStart = parseValidTimestamp(localStorage.getItem("sculptr_workout_start_time")) ?? workoutStartTime;
    const timerLast = parseValidTimestamp(localStorage.getItem("sculptr_workout_last_activity")) ?? workoutLastActivity;
    if (!persisted && timerStart === null) return;
    const candidates = [];
    if (persisted && persisted.lastActivityAt > 0) {
      const valid = parseValidTimestamp(persisted.lastActivityAt);
      if (valid !== null) candidates.push(valid);
    }
    if (timerLast !== null) candidates.push(timerLast);
    if (timerStart !== null && candidates.length === 0) candidates.push(timerStart);
    if (candidates.length === 0) return;
    const refTimestamp = Math.max(...candidates);
    const ageMs = Date.now() - refTimestamp;
    if (Number.isFinite(ageMs) && ageMs > SESSION_STALE_MS) {
      staleSessionAgeMsRef.current = ageMs;
      setShowStaleSessionPrompt(true);
    }
  }, [workoutStartTime, workoutLastActivity]);
  reactExports.useEffect(() => {
    var _a2, _b2;
    if (!sessionHydratedRef.current) {
      sessionHydratedRef.current = true;
      const persisted = readPersistedSession();
      if (persisted) {
        if (persisted.activePlan && PLANS.includes(persisted.activePlan)) {
          setActivePlan(persisted.activePlan);
        }
        if (persisted.activeDay && DAYS.includes(persisted.activeDay)) {
          setActiveDay(persisted.activeDay);
        }
        if (persisted.activeVariant) {
          setActiveVariant(persisted.activeVariant);
        }
        if (persisted.customSplitsDraft && Object.keys(persisted.customSplitsDraft).length > 0) {
          setCustomSplits(persisted.customSplitsDraft);
        }
        if (persisted.supersetGroupsDraft && Object.keys(persisted.supersetGroupsDraft).length > 0) {
          setSupersetGroupsByDay(persisted.supersetGroupsDraft);
        }
        if (persisted.expandedExerciseIds) {
          setExpandedExerciseIds(persisted.expandedExerciseIds);
        }
        if (persisted.setRowsDraft && Object.keys(persisted.setRowsDraft).length > 0) {
          setSetRows(persisted.setRowsDraft);
        }
        if (persisted.session) {
          setCurrentSession(persisted.session);
        }
        const restoredWorkoutNote = persisted.workoutNoteDraft ?? ((_a2 = persisted.session) == null ? void 0 : _a2.notes) ?? "";
        if (restoredWorkoutNote) {
          setWorkoutNote(restoredWorkoutNote);
          setShowWorkoutNoteEditor(true);
        }
        const restoredExNotes = { ...persisted.exerciseNotesDrafts || {} };
        (_b2 = persisted.session) == null ? void 0 : _b2.exercises.forEach((exLog) => {
          if (exLog.notes) {
            restoredExNotes[exLog.exerciseId] = exLog.notes;
          }
        });
        if (Object.keys(restoredExNotes).length > 0) {
          setExerciseNotesMap(restoredExNotes);
          const openMap = {};
          Object.keys(restoredExNotes).forEach((id) => {
            var _a3;
            if ((_a3 = restoredExNotes[id]) == null ? void 0 : _a3.trim()) openMap[id] = true;
          });
          setOpenExerciseNoteIds(openMap);
        }
        if (persisted.hasInProgressEdits || persisted.session || persisted.setRowsDraft && Object.keys(persisted.setRowsDraft).length > 0) {
          setHasInProgressEdits(true);
        }
      }
      setSessionHydrated(true);
    }
    checkStaleSession();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkStaleSession();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [checkStaleSession]);
  reactExports.useEffect(() => {
    if (!sessionHydrated) return;
    try {
      const hasNotesDrafts = workoutNote.trim().length > 0 || Object.values(exerciseNotesMap).some((n) => n.trim().length > 0);
      const hasDoneOrDraftRows = Object.values(setRows).some(
        (rows) => rows.some(
          (r) => r.done || r.isWarmup || r.rpe !== void 0 || r.weightInput.trim() !== "" || r.repsInput.trim() !== ""
        )
      );
      const shouldPersist = hasInProgressEdits || isWorkoutTimerActive || Boolean(currentSession && currentSession.exercises.length > 0) || hasDoneOrDraftRows || hasNotesDrafts;
      if (shouldPersist) {
        const persistedSessionObj = currentSession ? {
          ...currentSession,
          notes: workoutNote.trim() ? workoutNote : void 0
        } : null;
        const payload = {
          session: persistedSessionObj,
          lastActivityAt: Date.now(),
          activePlan,
          activeDay,
          activeVariant,
          setRowsDraft: setRows,
          expandedExerciseIds,
          exerciseNotesDrafts: exerciseNotesMap,
          workoutNoteDraft: workoutNote,
          customSplitsDraft: customSplits,
          supersetGroupsDraft: supersetGroupsByDay,
          hasInProgressEdits: true
        };
        localStorage.setItem(IN_PROGRESS_SESSION_KEY, JSON.stringify(payload));
      } else {
        localStorage.removeItem(IN_PROGRESS_SESSION_KEY);
      }
    } catch {
    }
  }, [
    sessionHydrated,
    currentSession,
    setRows,
    workoutNote,
    exerciseNotesMap,
    expandedExerciseIds,
    activePlan,
    activeDay,
    activeVariant,
    isWorkoutTimerActive,
    hasInProgressEdits,
    customSplits,
    supersetGroupsByDay
  ]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(SUPERSET_GROUPS_KEY, JSON.stringify(supersetGroupsByDay));
    } catch {
    }
  }, [supersetGroupsByDay]);
  const discardSessionWithUndo = (message) => {
    const snapshot = {
      currentSession,
      setRows,
      workoutNote,
      showWorkoutNoteEditor,
      exerciseNotesMap,
      openExerciseNoteIds,
      expandedExerciseIds,
      activePlan,
      activeDay,
      activeVariant,
      wasTimerActive: isWorkoutTimerActive,
      timerStart: workoutStartTime,
      timerLast: workoutLastActivity
    };
    haptics.warning();
    setHasInProgressEdits(false);
    setActiveSetKey(null);
    setCurrentSession(null);
    setSetRows({});
    setWorkoutNote("");
    setShowWorkoutNoteEditor(false);
    setExerciseNotesMap({});
    setOpenExerciseNoteIds({});
    stopWorkoutTimer();
    stopTimer();
    clearPersistedInProgressSession();
    showToast(message, "info", 5e3, {
      label: "Undo",
      onAction: () => {
        haptics.success();
        setActivePlan(snapshot.activePlan);
        setActiveDay(snapshot.activeDay);
        setActiveVariant(snapshot.activeVariant);
        setExpandedExerciseIds(snapshot.expandedExerciseIds);
        setCurrentSession(snapshot.currentSession);
        setSetRows(snapshot.setRows);
        setWorkoutNote(snapshot.workoutNote);
        setShowWorkoutNoteEditor(snapshot.showWorkoutNoteEditor);
        setExerciseNotesMap(snapshot.exerciseNotesMap);
        setOpenExerciseNoteIds(snapshot.openExerciseNoteIds);
        setHasInProgressEdits(true);
        if (snapshot.wasTimerActive && snapshot.timerStart) {
          restoreWorkoutTimer(snapshot.timerStart, snapshot.timerLast);
        }
      }
    });
  };
  const handleDiscardStaleSession = () => {
    discardSessionWithUndo("Session discarded. Saved history preserved.");
  };
  const handleDiscardActiveWorkout = () => {
    setShowFinishConfirm(false);
    discardSessionWithUndo("Workout discarded.");
  };
  const handleContinueStaleSession = () => {
    haptics.light();
    stalePromptAckRef.current = true;
    try {
      sessionStorage.setItem(STALE_ACK_KEY, "true");
    } catch {
    }
    touchWorkoutActivity();
    setHasInProgressEdits(true);
    setShowStaleSessionPrompt(false);
  };
  const loadAssets = reactExports.useCallback(async () => {
    const assets = await dbService.getAllCustomAssets();
    setCustomAssets(assets);
  }, []);
  const loadQuickLogs = reactExports.useCallback(async () => {
    const limit = (settings == null ? void 0 : settings.smartValuesFrequency) || 3;
    const tiles = await dbService.getQuickLogTiles("exercise", limit);
    setQuickLogTiles(tiles);
  }, [settings == null ? void 0 : settings.smartValuesFrequency]);
  reactExports.useEffect(() => {
    loadQuickLogs();
    loadAssets();
  }, [loadQuickLogs, loadAssets]);
  reactExports.useEffect(() => {
    if (settings == null ? void 0 : settings.customSplits) {
      setCustomSplits(settings.customSplits);
    }
  }, [settings]);
  reactExports.useEffect(() => {
    const saveCustomSplits = async () => {
      if (Object.keys(customSplits).length > 0 && settings) {
        if (JSON.stringify(customSplits) !== JSON.stringify(settings.customSplits)) {
          await updateSetting("customSplits", customSplits);
        }
      }
    };
    saveCustomSplits();
  }, [customSplits, settings, updateSetting]);
  reactExports.useEffect(() => {
    const loadHistoryAndReadiness = async () => {
      const today = toLocalDateKey(/* @__PURE__ */ new Date());
      const [recovery, workouts] = await Promise.all([
        dbService.getRecovery(today),
        dbService.getWorkouts()
      ]);
      const sortedWorkouts = [...workouts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setWorkoutsHistory(sortedWorkouts);
      const perfMap = {};
      sortedWorkouts.forEach((w) => {
        w.exercises.forEach((exLog) => {
          if (!perfMap[exLog.exerciseId] && countLoggedSets(exLog.sets) > 0) {
            perfMap[exLog.exerciseId] = filterValidLoggedSets(exLog.sets);
          }
        });
      });
      setLastPerfMap(perfMap);
      const hasWeight = recovery != null && Number.isFinite(recovery.bodyWeightKg) && recovery.bodyWeightKg > 0;
      const hasSleep = recovery != null && Number.isFinite(recovery.sleepHours) && recovery.sleepHours > 0;
      const hasProteinLogged = recovery != null && Number.isFinite(recovery.proteinGrams) && recovery.proteinGrams > 0;
      const loggedSignalsCount = [hasWeight, hasSleep, hasProteinLogged].filter(Boolean).length;
      const hasProtein = hasProteinLogged && hasWeight;
      let weightedSum = 0;
      let totalWeight = 0;
      let deloadNeeded = false;
      if (hasSleep && recovery) {
        const sleepScore = Math.max(0, Math.min(1, recovery.sleepHours / ((settings == null ? void 0 : settings.targetSleepHours) || 8)));
        weightedSum += sleepScore * 40;
        totalWeight += 40;
      }
      if (hasProtein && recovery) {
        const targetProtein = computeProteinTargetGrams(recovery.bodyWeightKg, settings == null ? void 0 : settings.targetProteinPerKg);
        if (targetProtein > 0) {
          const proteinScore = Math.max(0, Math.min(1, recovery.proteinGrams / targetProtein));
          weightedSum += proteinScore * 40;
          totalWeight += 40;
        }
      }
      if (workouts.length > 0) {
        const last14Days = workouts.filter((w) => Date.now() - new Date(w.date).getTime() < 14 * 24 * 60 * 60 * 1e3);
        const mechanicalTensionWorkouts = last14Days.filter((w) => w.type === "Mechanical Tension");
        const totalSets = mechanicalTensionWorkouts.reduce(
          (acc, w) => acc + w.exercises.reduce((a, e) => a + countLoggedSets(e.sets), 0),
          0
        );
        const lowVelocitySets = mechanicalTensionWorkouts.reduce(
          (acc, w) => acc + w.exercises.reduce(
            (a, e) => a + filterValidLoggedSets(e.sets).filter((s) => s.velocityState === "Low").length,
            0
          ),
          0
        );
        if (totalSets > 0) {
          const velocityTrend = Math.max(0, Math.min(1, 1 - lowVelocitySets / totalSets));
          weightedSum += velocityTrend * 20;
          totalWeight += 20;
        }
        if (totalSets > 5 && lowVelocitySets / totalSets > 0.2) {
          deloadNeeded = true;
        }
      }
      if (loggedSignalsCount < 2 || totalWeight === 0) {
        setReadinessScore(null);
      } else {
        setReadinessScore(Math.max(0, Math.min(100, Math.round(weightedSum / totalWeight * 100))));
      }
      setIsDeloadRequired(deloadNeeded);
    };
    loadHistoryAndReadiness();
    const onWorkoutsReload = () => {
      loadHistoryAndReadiness();
    };
    window.addEventListener("sculptr-data-changed", onWorkoutsReload);
    return () => window.removeEventListener("sculptr-data-changed", onWorkoutsReload);
  }, [settings]);
  const getWorkoutTypeForDay = reactExports.useCallback((day) => {
    if (activePlan === "4-Day Elite Growth") {
      return day === "Day 1" || day === "Day 2" ? "Mechanical Tension" : "Metabolic Stress";
    }
    if (activePlan === "3-Day Full Body") {
      return day === "Day 1" || day === "Day 3" ? "Mechanical Tension" : "Metabolic Stress";
    }
    if (activePlan === "6-Day PPL") {
      return day === "Day 1" || day === "Day 2" || day === "Day 3" ? "Mechanical Tension" : "Metabolic Stress";
    }
    if (activePlan === "5-Day Bro Split") {
      return day === "Day 2" || day === "Day 4" ? "Mechanical Tension" : "Metabolic Stress";
    }
    return "Mechanical Tension";
  }, [activePlan]);
  const getExercisesForDay = reactExports.useCallback(
    (day) => {
      return getPlanDayExercises(activePlan, day, activeVariant, customSplits);
    },
    [activePlan, activeVariant, customSplits, allExercises]
  );
  const isRestDay = reactExports.useCallback(
    (day) => {
      return isEffectiveRestDay(activePlan, day);
    },
    [activePlan, restSyncTick]
  );
  const todayDateKey = toLocalDateKey(/* @__PURE__ */ new Date());
  const todayRestLogged = reactExports.useMemo(() => {
    return isDateLoggedRestDay(todayDateKey);
  }, [todayDateKey, restSyncTick]);
  const dayExercises = reactExports.useMemo(() => getExercisesForDay(activeDay), [getExercisesForDay, activeDay]);
  const currentSplitKey = `${activePlan}-${activeDay}-${activeVariant}`;
  const currentDaySupersetMap = reactExports.useMemo(() => {
    const rawMap = supersetGroupsByDay[currentSplitKey] || {};
    const ordered = normalizeSupersetGroups(
      dayExercises.map((ex) => ({
        exerciseId: ex.id,
        supersetGroupId: rawMap[ex.id]
      }))
    );
    const cleaned = {};
    ordered.forEach((item) => {
      if (item.supersetGroupId) cleaned[item.exerciseId] = item.supersetGroupId;
    });
    return cleaned;
  }, [supersetGroupsByDay, currentSplitKey, dayExercises]);
  const supersetGroupLabels = reactExports.useMemo(
    () => getSupersetGroupLabels(
      dayExercises.map((ex) => ({ supersetGroupId: currentDaySupersetMap[ex.id] }))
    ),
    [dayExercises, currentDaySupersetMap]
  );
  reactExports.useEffect(() => {
    let mounted = true;
    const hydrateDayRows = async () => {
      const nextTargets = {};
      await Promise.all(
        dayExercises.map(async (ex) => {
          const t = await dbService.getTarget(ex.id);
          if (t) {
            nextTargets[ex.id] = {
              weight: t.targetWeight,
              reps: t.targetReps,
              lastRotated: t.lastRotated
            };
          }
        })
      );
      if (!mounted) return;
      setTargets((prev) => ({ ...prev, ...nextTargets }));
      let pendingWeightsMap = {};
      try {
        const pendingRaw = localStorage.getItem("pendingWeights");
        if (pendingRaw) {
          const parsed = JSON.parse(pendingRaw);
          if (Array.isArray(parsed)) {
            parsed.forEach((item) => {
              if (item == null ? void 0 : item.exerciseId) {
                const rawW = Number(item.targetWeight);
                const rawR = Number(item.targetReps);
                pendingWeightsMap[item.exerciseId] = {
                  weight: Number.isFinite(rawW) && rawW >= 0 ? rawW : void 0,
                  reps: Number.isFinite(rawR) && rawR > 0 ? rawR : void 0
                };
              }
            });
          }
          localStorage.removeItem("pendingWeights");
        }
      } catch {
      }
      setSetRows((prev) => {
        const updated = { ...prev };
        dayExercises.forEach((ex) => {
          const prevSets = lastPerfMap[ex.id] || [];
          const existingRows = updated[ex.id];
          const pending = pendingWeightsMap[ex.id];
          if (existingRows && existingRows.length > 0 && !pending) {
            if (prevSets.length > 0 && existingRows.some((r, idx) => prevSets[idx] && r.prevWeight === void 0)) {
              updated[ex.id] = existingRows.map((r, idx) => {
                const prevSet = prevSets[idx];
                if (!prevSet || r.prevWeight !== void 0) return r;
                return {
                  ...r,
                  prevWeight: prevSet.weight,
                  prevReps: prevSet.reps
                };
              });
            }
            return;
          }
          const loggedEx = currentSession == null ? void 0 : currentSession.exercises.find((e) => e.exerciseId === ex.id);
          const defaultReps = getDefaultTargetReps(ex);
          const rowCount = Math.max(3, prevSets.length, (loggedEx == null ? void 0 : loggedEx.sets.length) ?? 0);
          const rows = [];
          for (let i = 0; i < rowCount; i++) {
            const doneSet = loggedEx == null ? void 0 : loggedEx.sets[i];
            const prevSet = prevSets[i];
            if (doneSet) {
              rows.push({
                id: `${ex.id}-row-${i}-${Date.now()}`,
                weight: doneSet.weight,
                reps: doneSet.reps,
                weightInput: String(doneSet.weight),
                repsInput: String(doneSet.reps),
                prevWeight: prevSet == null ? void 0 : prevSet.weight,
                prevReps: prevSet == null ? void 0 : prevSet.reps,
                isWarmup: false,
                done: true,
                rpe: normalizeRpe(doneSet.rpe)
              });
            } else if (pending) {
              const w = pending.weight ?? 0;
              const r = pending.reps ?? defaultReps;
              rows.push({
                id: `${ex.id}-row-${i}-${Date.now()}`,
                weight: w,
                reps: r,
                weightInput: pending.weight !== void 0 ? String(w) : "",
                repsInput: pending.reps !== void 0 ? String(r) : "",
                prevWeight: prevSet == null ? void 0 : prevSet.weight,
                prevReps: prevSet == null ? void 0 : prevSet.reps,
                isWarmup: false,
                done: false
              });
            } else {
              rows.push({
                id: `${ex.id}-row-${i}-${Date.now()}`,
                weight: 0,
                reps: (prevSet == null ? void 0 : prevSet.reps) ?? defaultReps,
                weightInput: "",
                repsInput: "",
                prevWeight: prevSet == null ? void 0 : prevSet.weight,
                prevReps: prevSet == null ? void 0 : prevSet.reps,
                isWarmup: false,
                done: false
              });
            }
          }
          updated[ex.id] = rows;
        });
        return updated;
      });
    };
    hydrateDayRows();
    return () => {
      mounted = false;
    };
  }, [dayExercises, lastPerfMap, currentSession, readinessScore, isDeloadRequired, activeDay, getWorkoutTypeForDay]);
  const getExerciseRest = (exerciseId) => {
    if (restPrefs[exerciseId]) return restPrefs[exerciseId];
    const exercise = getExerciseById(exerciseId, allExercises);
    const type = getWorkoutTypeForDay(activeDay);
    if (!exercise) return type === "Mechanical Tension" ? 180 : 90;
    const largeMuscles = ["Legs", "Back", "Chest"];
    const isLarge = largeMuscles.includes(exercise.category);
    if (type === "Mechanical Tension") return isLarge ? 180 : 120;
    return isLarge ? 90 : 60;
  };
  const setExerciseRestPref = (exerciseId, seconds) => {
    const next = { ...restPrefs, [exerciseId]: seconds };
    setRestPrefs(next);
    try {
      localStorage.setItem(REST_PREFS_KEY, JSON.stringify(next));
    } catch {
    }
    setRestPopoverExId(null);
    haptics.light();
  };
  const syncExerciseRowsToSession = reactExports.useCallback(
    (exerciseId, updatedRows) => {
      const exerciseObj = getExerciseById(exerciseId, allExercises);
      const defaultReps = exerciseObj ? getDefaultTargetReps(exerciseObj) : 8;
      const target = targets[exerciseId] || { weight: 0, reps: defaultReps, lastRotated: Date.now() };
      const selectedTempo = getExerciseTempo(exerciseId, settings == null ? void 0 : settings.tempoSignature);
      const completedSets = updatedRows.filter(
        (r) => r.done && !r.errorMsg && isValidLoggedSet({ reps: r.repsInput.trim() === "" ? null : r.reps })
      ).map((r) => ({
        reps: r.reps,
        weight: Math.max(0, r.weight),
        velocityState: r.reps >= target.reps ? "Low" : "High",
        timestamp: Date.now(),
        rpe: normalizeRpe(r.rpe)
      }));
      const noteDraft = sanitizeNote(exerciseNotesMap[exerciseId], EXERCISE_NOTE_MAX_LENGTH);
      const supersetGroupId = currentDaySupersetMap[exerciseId];
      setCurrentSession((prev) => {
        const orderIndex = new Map(dayExercises.map((d, i) => [d.id, i]));
        const sortByDayOrder = (list) => [...list].sort((a, b) => (orderIndex.get(a.exerciseId) ?? 999) - (orderIndex.get(b.exerciseId) ?? 999));
        if (!prev) {
          if (completedSets.length === 0) return null;
          return {
            id: crypto.randomUUID(),
            date: (/* @__PURE__ */ new Date()).toISOString(),
            name: `${PLAN_LABELS[activePlan]} · ${activeDay}`,
            type: getWorkoutTypeForDay(activeDay),
            notes: sanitizeNote(workoutNote, WORKOUT_NOTE_MAX_LENGTH),
            exercises: [
              {
                exerciseId,
                exerciseName: exerciseObj == null ? void 0 : exerciseObj.name,
                supersetGroupId,
                notes: noteDraft,
                targetWeight: target.weight,
                targetReps: target.reps,
                lastRotated: target.lastRotated,
                sets: completedSets,
                tempo: selectedTempo
              }
            ],
            readinessScore: readinessScore ?? void 0
          };
        }
        const remainingExercises = prev.exercises.filter((e) => e.exerciseId !== exerciseId);
        if (completedSets.length > 0) {
          const existing = prev.exercises.find((e) => e.exerciseId === exerciseId);
          remainingExercises.push({
            exerciseId,
            exerciseName: (exerciseObj == null ? void 0 : exerciseObj.name) ?? (existing == null ? void 0 : existing.exerciseName),
            supersetGroupId,
            notes: noteDraft,
            targetWeight: (existing == null ? void 0 : existing.targetWeight) ?? target.weight,
            targetReps: (existing == null ? void 0 : existing.targetReps) ?? target.reps,
            lastRotated: (existing == null ? void 0 : existing.lastRotated) ?? target.lastRotated,
            sets: completedSets,
            tempo: selectedTempo
          });
        }
        if (remainingExercises.length === 0) {
          return null;
        }
        return {
          ...prev,
          name: prev.name || `${PLAN_LABELS[activePlan]} · ${activeDay}`,
          notes: sanitizeNote(workoutNote, WORKOUT_NOTE_MAX_LENGTH),
          exercises: sortByDayOrder(remainingExercises)
        };
      });
    },
    [
      targets,
      activePlan,
      activeDay,
      getWorkoutTypeForDay,
      readinessScore,
      settings == null ? void 0 : settings.tempoSignature,
      tempoMap,
      allExercises,
      exerciseNotesMap,
      currentDaySupersetMap,
      workoutNote,
      dayExercises
    ]
  );
  const getCopySourceForRow = (rows, rIdx) => {
    const row = rows[rIdx];
    if (!row) return null;
    if (typeof row.prevWeight === "number" && Number.isFinite(row.prevWeight) && typeof row.prevReps === "number" && Number.isFinite(row.prevReps) && row.prevReps > 0) {
      return { weight: row.prevWeight, reps: row.prevReps, source: "last-session" };
    }
    if (rIdx > 0) {
      const prevRow = rows[rIdx - 1];
      const wTrim = prevRow.weightInput.trim();
      const rTrim = prevRow.repsInput.trim();
      if (wTrim !== "" && rTrim !== "") {
        const w = Number(wTrim);
        const r = Number(rTrim);
        if (Number.isFinite(w) && w >= 0 && Number.isFinite(r) && r > 0) {
          return {
            weight: Math.round(w * 100) / 100,
            reps: Math.round(r),
            source: "previous-set"
          };
        }
      }
      if (typeof prevRow.prevWeight === "number" && Number.isFinite(prevRow.prevWeight) && typeof prevRow.prevReps === "number" && Number.isFinite(prevRow.prevReps) && prevRow.prevReps > 0) {
        return { weight: prevRow.prevWeight, reps: prevRow.prevReps, source: "last-session" };
      }
    }
    return null;
  };
  const handleRowChange = (exerciseId, rowIdx, field, rawValue) => {
    var _a2;
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    let wasDoneAndInvalidated = false;
    const sanitizedRaw = field === "weight" ? rawValue.replace(",", ".") : rawValue;
    const nextRows = (setRows[exerciseId] || []).map((row, i) => {
      if (i !== rowIdx) return row;
      const nextWeightInput = field === "weight" ? sanitizedRaw : row.weightInput;
      const nextRepsInput = field === "reps" ? sanitizedRaw : row.repsInput;
      const check = validateSetInputs(exerciseObj, nextWeightInput, nextRepsInput);
      if (check.error) {
        if (row.done) wasDoneAndInvalidated = true;
        return {
          ...row,
          weightInput: nextWeightInput,
          repsInput: nextRepsInput,
          errorMsg: check.error,
          done: false
        };
      }
      return {
        ...row,
        weightInput: nextWeightInput,
        repsInput: nextRepsInput,
        weight: check.weight,
        reps: check.reps,
        errorMsg: void 0
      };
    });
    setHasInProgressEdits(true);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if (((_a2 = nextRows[rowIdx]) == null ? void 0 : _a2.done) || wasDoneAndInvalidated) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };
  const handleStepWeight = (exerciseId, rowIdx, delta) => {
    var _a2;
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const currentRows = setRows[exerciseId] || [];
    const targetRow = currentRows[rowIdx];
    if (!targetRow) return;
    const rawTrim = targetRow.weightInput.trim();
    const parsed = rawTrim !== "" ? Number(rawTrim) : 0;
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const nextWeight = Math.max(0, Math.round((base + delta) * 100) / 100);
    const nextWeightInput = String(nextWeight);
    let wasDoneAndInvalidated = false;
    const nextRows = currentRows.map((row, i) => {
      if (i !== rowIdx) return row;
      const hasRepsEntered = row.repsInput.trim() !== "";
      if (hasRepsEntered || row.done) {
        const check = validateSetInputs(exerciseObj, nextWeightInput, row.repsInput);
        if (check.error) {
          if (row.done) wasDoneAndInvalidated = true;
          return {
            ...row,
            weight: nextWeight,
            weightInput: nextWeightInput,
            errorMsg: check.error,
            done: false
          };
        }
        return {
          ...row,
          weight: check.weight,
          weightInput: nextWeightInput,
          errorMsg: void 0
        };
      }
      return {
        ...row,
        weight: nextWeight,
        weightInput: nextWeightInput,
        errorMsg: void 0
      };
    });
    haptics.light();
    setHasInProgressEdits(true);
    setActiveSetKey(`${exerciseId}:${targetRow.id}`);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if (((_a2 = nextRows[rowIdx]) == null ? void 0 : _a2.done) || wasDoneAndInvalidated) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };
  const handleStepReps = (exerciseId, rowIdx, delta) => {
    var _a2;
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const currentRows = setRows[exerciseId] || [];
    const targetRow = currentRows[rowIdx];
    if (!targetRow) return;
    const rawTrim = targetRow.repsInput.trim();
    const parsed = rawTrim !== "" ? Number(rawTrim) : 0;
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const nextReps = Math.min(200, Math.max(1, Math.round(base + delta)));
    const nextRepsInput = String(nextReps);
    let wasDoneAndInvalidated = false;
    const nextRows = currentRows.map((row, i) => {
      if (i !== rowIdx) return row;
      const hasWeightEntered = row.weightInput.trim() !== "";
      if (hasWeightEntered || row.done) {
        const check = validateSetInputs(exerciseObj, row.weightInput, nextRepsInput);
        if (check.error) {
          if (row.done) wasDoneAndInvalidated = true;
          return {
            ...row,
            reps: nextReps,
            repsInput: nextRepsInput,
            errorMsg: check.error,
            done: false
          };
        }
        return {
          ...row,
          reps: check.reps,
          repsInput: nextRepsInput,
          errorMsg: void 0
        };
      }
      return {
        ...row,
        reps: nextReps,
        repsInput: nextRepsInput,
        errorMsg: void 0
      };
    });
    haptics.light();
    setHasInProgressEdits(true);
    setActiveSetKey(`${exerciseId}:${targetRow.id}`);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if (((_a2 = nextRows[rowIdx]) == null ? void 0 : _a2.done) || wasDoneAndInvalidated) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };
  const handleCopyPreviousSet = (exerciseId, rowIdx) => {
    var _a2;
    const currentRows = setRows[exerciseId] || [];
    const targetRow = currentRows[rowIdx];
    if (!targetRow) return;
    const source = getCopySourceForRow(currentRows, rowIdx);
    if (!source) return;
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const nextWeightInput = String(source.weight);
    const nextRepsInput = String(source.reps);
    const check = validateSetInputs(exerciseObj, nextWeightInput, nextRepsInput);
    const nextRows = currentRows.map((row, i) => {
      if (i !== rowIdx) return row;
      if (check.error) {
        return {
          ...row,
          weight: source.weight,
          reps: source.reps,
          weightInput: nextWeightInput,
          repsInput: nextRepsInput,
          errorMsg: check.error,
          done: false
        };
      }
      return {
        ...row,
        weight: check.weight,
        reps: check.reps,
        weightInput: nextWeightInput,
        repsInput: nextRepsInput,
        errorMsg: void 0
      };
    });
    haptics.light();
    setHasInProgressEdits(true);
    setActiveSetKey(`${exerciseId}:${targetRow.id}`);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if ((_a2 = nextRows[rowIdx]) == null ? void 0 : _a2.done) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };
  const focusNextSetOrFinish = (exerciseId, nextRows, completedIdx) => {
    const nextIncompleteAfter = nextRows.findIndex((r, idx) => idx > completedIdx && !r.done);
    const nextSequential = completedIdx + 1 < nextRows.length ? completedIdx + 1 : -1;
    const targetIdx = nextIncompleteAfter !== -1 ? nextIncompleteAfter : nextSequential;
    if (targetIdx !== -1 && nextRows[targetIdx]) {
      const nextKey = `${exerciseId}:${nextRows[targetIdx].id}`;
      setActiveSetKey(nextKey);
      requestAnimationFrame(() => {
        var _a2, _b2;
        (_a2 = setRowContainerRefs.current[nextKey]) == null ? void 0 : _a2.scrollIntoView({
          behavior: isReduced ? "auto" : "smooth",
          block: "nearest"
        });
        (_b2 = setWeightInputRefs.current[nextKey]) == null ? void 0 : _b2.focus();
      });
      return;
    }
    setActiveSetKey(null);
    const allWorkoutSetsDone = dayExercises.every((ex) => {
      const exRows = ex.id === exerciseId ? nextRows : setRows[ex.id] || [];
      return exRows.length > 0 && exRows.every((r) => r.done);
    });
    requestAnimationFrame(() => {
      var _a2, _b2;
      if (allWorkoutSetsDone && finishButtonRef.current) {
        finishButtonRef.current.scrollIntoView({
          behavior: isReduced ? "auto" : "smooth",
          block: "nearest"
        });
        finishButtonRef.current.focus();
      } else if (addSetButtonRefs.current[exerciseId]) {
        (_a2 = addSetButtonRefs.current[exerciseId]) == null ? void 0 : _a2.scrollIntoView({
          behavior: isReduced ? "auto" : "smooth",
          block: "nearest"
        });
        (_b2 = addSetButtonRefs.current[exerciseId]) == null ? void 0 : _b2.focus();
      }
    });
  };
  const handleToggleDone = async (exercise, rowIdx) => {
    const rows = setRows[exercise.id] || [];
    const targetRow = rows[rowIdx];
    if (!targetRow) return;
    const nextDone = !targetRow.done;
    const rowSourceKey = `${exercise.id}:${targetRow.id}`;
    if (nextDone) {
      const check = validateSetInputs(exercise, targetRow.weightInput, targetRow.repsInput);
      if (check.error || check.weight === null || check.reps === null) {
        haptics.warning();
        const invalidatedRows = rows.map(
          (r, i) => i === rowIdx ? { ...r, errorMsg: check.error || "Enter valid weight and reps.", done: false } : r
        );
        setSetRows((prev) => ({ ...prev, [exercise.id]: invalidatedRows }));
        showToast(check.error || "Enter valid weight and reps before completing set.", "error");
        requestAnimationFrame(() => {
          var _a2, _b2;
          if (targetRow.weightInput.trim() === "") {
            (_a2 = setWeightInputRefs.current[rowSourceKey]) == null ? void 0 : _a2.focus();
          } else {
            (_b2 = setRepsInputRefs.current[rowSourceKey]) == null ? void 0 : _b2.focus();
          }
        });
        return;
      }
      haptics.doneTick();
      const nextRows = rows.map(
        (r, i) => i === rowIdx ? {
          ...r,
          weight: check.weight,
          reps: check.reps,
          errorMsg: void 0,
          done: true
        } : r
      );
      setHasInProgressEdits(true);
      setSetRows((prev) => ({ ...prev, [exercise.id]: nextRows }));
      syncExerciseRowsToSession(exercise.id, nextRows);
      if (!isWorkoutTimerActive) {
        startWorkoutTimer();
      }
      touchWorkoutActivity();
      const orderedWithGroups = dayExercises.map((d) => ({
        exerciseId: d.id,
        supersetGroupId: currentDaySupersetMap[d.id]
      }));
      const shouldStartRest = shouldTriggerRestTimerForExercise(orderedWithGroups, exercise.id);
      if (shouldStartRest) {
        const restSec = getExerciseRest(exercise.id);
        startTimer(restSec, exercise.name, rowSourceKey);
      }
      focusNextSetOrFinish(exercise.id, nextRows, rowIdx);
      if (!targetRow.isWarmup) {
        const currentPB = await dbService.getPB(exercise.id);
        const isNewPB = !currentPB || check.weight > currentPB.weight || check.weight === currentPB.weight && check.reps > currentPB.reps;
        if (isNewPB && check.weight > 0) {
          haptics.heavy();
          showToast(`Personal best: ${check.weight} kg × ${check.reps}`, "success");
        } else {
          haptics.success();
        }
      } else {
        haptics.light();
      }
    } else {
      const nextRows = rows.map((r, i) => i === rowIdx ? { ...r, done: false } : r);
      setHasInProgressEdits(true);
      setSetRows((prev) => ({ ...prev, [exercise.id]: nextRows }));
      syncExerciseRowsToSession(exercise.id, nextRows);
      haptics.light();
      if (timerSourceKey === rowSourceKey || activeExerciseName === exercise.name) {
        stopTimer();
      }
    }
  };
  const handleSetRpe = (exerciseId, rowIdx, nextRpe) => {
    var _a2;
    haptics.light();
    const normalized = normalizeRpe(nextRpe);
    const nextRows = (setRows[exerciseId] || []).map(
      (r, i) => i === rowIdx ? { ...r, rpe: normalized } : r
    );
    setHasInProgressEdits(true);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if ((_a2 = nextRows[rowIdx]) == null ? void 0 : _a2.done) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };
  const handleWorkoutNoteChange = (nextVal) => {
    const capped = nextVal.slice(0, WORKOUT_NOTE_MAX_LENGTH);
    if (capped.trim().length > 0) setHasInProgressEdits(true);
    setWorkoutNote(capped);
    setCurrentSession(
      (prev) => prev ? { ...prev, notes: sanitizeNote(capped, WORKOUT_NOTE_MAX_LENGTH) } : prev
    );
  };
  const handleExerciseNoteChange = (exerciseId, nextVal) => {
    const capped = nextVal.slice(0, EXERCISE_NOTE_MAX_LENGTH);
    if (capped.trim().length > 0) setHasInProgressEdits(true);
    setExerciseNotesMap((prev) => ({ ...prev, [exerciseId]: capped }));
    setCurrentSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map(
          (e) => e.exerciseId === exerciseId ? { ...e, notes: sanitizeNote(capped, EXERCISE_NOTE_MAX_LENGTH) } : e
        )
      };
    });
  };
  const handleAddSet = (exerciseId) => {
    var _a2;
    haptics.light();
    setHasInProgressEdits(true);
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const defaultReps = exerciseObj ? getDefaultTargetReps(exerciseObj) : 8;
    const prevList = lastPerfMap[exerciseId] || [];
    const current = setRows[exerciseId] || [];
    const prevForNewIdx = prevList[current.length];
    const nextRow = {
      id: `${exerciseId}-row-${current.length}-${Date.now()}`,
      weight: 0,
      reps: (prevForNewIdx == null ? void 0 : prevForNewIdx.reps) ?? ((_a2 = targets[exerciseId]) == null ? void 0 : _a2.reps) ?? defaultReps,
      weightInput: "",
      repsInput: "",
      prevWeight: prevForNewIdx == null ? void 0 : prevForNewIdx.weight,
      prevReps: prevForNewIdx == null ? void 0 : prevForNewIdx.reps,
      isWarmup: false,
      done: false
    };
    const nextKey = `${exerciseId}:${nextRow.id}`;
    setSetRows((prev) => ({
      ...prev,
      [exerciseId]: [...prev[exerciseId] || [], nextRow]
    }));
    setActiveSetKey(nextKey);
    requestAnimationFrame(() => {
      var _a3, _b2;
      (_a3 = setRowContainerRefs.current[nextKey]) == null ? void 0 : _a3.scrollIntoView({
        behavior: isReduced ? "auto" : "smooth",
        block: "nearest"
      });
      (_b2 = setWeightInputRefs.current[nextKey]) == null ? void 0 : _b2.focus();
    });
  };
  const handleToggleWarmup = (exerciseId, rowIdx) => {
    haptics.light();
    setHasInProgressEdits(true);
    setSetRows((prev) => ({
      ...prev,
      [exerciseId]: (prev[exerciseId] || []).map(
        (r, i) => i === rowIdx ? { ...r, isWarmup: !r.isWarmup } : r
      )
    }));
    setRowMenuKey(null);
  };
  const handleDuplicateSet = (exerciseId, rowIdx) => {
    haptics.light();
    setHasInProgressEdits(true);
    setSetRows((prev) => {
      const current = prev[exerciseId] || [];
      const source = current[rowIdx];
      if (!source) return prev;
      const copy = {
        ...source,
        id: `${exerciseId}-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        weightInput: source.weightInput,
        repsInput: source.repsInput,
        errorMsg: void 0,
        done: false
      };
      const next = [...current.slice(0, rowIdx + 1), copy, ...current.slice(rowIdx + 1)];
      return { ...prev, [exerciseId]: next };
    });
    setRowMenuKey(null);
  };
  const handleRemoveSet = (exerciseId, rowIdx) => {
    haptics.medium();
    const current = setRows[exerciseId] || [];
    if (current.length <= 1) {
      setRowMenuKey(null);
      return;
    }
    const removed = current[rowIdx];
    const nextRows = current.filter((_, i) => i !== rowIdx);
    setHasInProgressEdits(true);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    syncExerciseRowsToSession(exerciseId, nextRows);
    if (removed && timerSourceKey === `${exerciseId}:${removed.id}`) {
      stopTimer();
    }
    setRowMenuKey(null);
    if (removed) {
      showToast("Set deleted", "info", 5e3, {
        label: "Undo",
        onAction: () => {
          haptics.success();
          setHasInProgressEdits(true);
          const latest = setRowsRef.current[exerciseId] || [];
          if (latest.some((r) => r.id === removed.id)) return;
          const restored = [...latest];
          restored.splice(Math.min(rowIdx, restored.length), 0, removed);
          setRowsRef.current = { ...setRowsRef.current, [exerciseId]: restored };
          setSetRows((prev) => ({ ...prev, [exerciseId]: restored }));
          syncExerciseRowsToSession(exerciseId, restored);
          setActiveSetKey(`${exerciseId}:${removed.id}`);
          touchWorkoutActivity();
        }
      });
    }
  };
  const { totalDoneSets, totalPlannedSets, totalSessionVolume, firstIncompleteLocation } = reactExports.useMemo(() => {
    let doneCount = 0;
    let totalCount = 0;
    let volume = 0;
    let firstLoc = null;
    dayExercises.forEach((ex) => {
      const rows = setRows[ex.id] || [];
      rows.forEach((r, idx) => {
        totalCount += 1;
        if (r.done) {
          doneCount += 1;
          volume += r.weight * r.reps;
        } else if (!firstLoc) {
          firstLoc = { exerciseId: ex.id, rowIdx: idx };
        }
      });
    });
    return {
      totalDoneSets: doneCount,
      totalPlannedSets: totalCount,
      totalSessionVolume: Math.round(volume),
      firstIncompleteLocation: firstLoc
    };
  }, [dayExercises, setRows]);
  const finishWorkout = () => {
    if (currentSession && currentSession.exercises.length > 0) {
      const orderedMap = new Map(dayExercises.map((d, idx) => [d.id, idx]));
      const finalizedExercises = normalizeSupersetGroups(
        [...currentSession.exercises].sort((a, b) => (orderedMap.get(a.exerciseId) ?? 999) - (orderedMap.get(b.exerciseId) ?? 999)).map((exLog) => {
          const resolvedEx = getExerciseById(exLog.exerciseId, allExercises);
          return {
            ...exLog,
            exerciseName: (resolvedEx == null ? void 0 : resolvedEx.name) ?? exLog.exerciseName,
            supersetGroupId: currentDaySupersetMap[exLog.exerciseId] ?? exLog.supersetGroupId,
            notes: sanitizeNote(
              exerciseNotesMap[exLog.exerciseId] ?? exLog.notes,
              EXERCISE_NOTE_MAX_LENGTH
            )
          };
        })
      );
      setSummarySession({
        ...currentSession,
        name: currentSession.name || `${PLAN_LABELS[activePlan]} · ${activeDay}`,
        notes: sanitizeNote(workoutNote || currentSession.notes, WORKOUT_NOTE_MAX_LENGTH),
        exercises: finalizedExercises
      });
      setSummaryDuration(workoutElapsedTime);
      setSummaryTotalPlannedSets(totalPlannedSets);
      setIsSummaryReadOnly(false);
      setShowSummaryPopup(true);
      haptics.medium();
    } else {
      setHasInProgressEdits(false);
      setActiveSetKey(null);
      setCurrentSession(null);
      setSetRows({});
      setWorkoutNote("");
      setShowWorkoutNoteEditor(false);
      setExerciseNotesMap({});
      setOpenExerciseNoteIds({});
      stopWorkoutTimer();
      stopTimer();
      clearPersistedInProgressSession();
      showToast("Workout ended.", "info");
    }
  };
  const openLastFinishedSummary = (entry) => {
    haptics.light();
    setSummarySession(entry.session);
    setSummaryDuration(entry.duration);
    setSummaryTotalPlannedSets(entry.totalPlannedSets);
    setIsSummaryReadOnly(true);
    setShowSummaryPopup(true);
  };
  const handleAcceptProgression = async (exercise, suggestedWeight, targetReps) => {
    const sessionKey = (currentSession == null ? void 0 : currentSession.id) || currentSplitKey;
    try {
      await dbService.saveTarget(exercise.id, suggestedWeight, targetReps);
      setTargets((prev) => {
        var _a2;
        return {
          ...prev,
          [exercise.id]: {
            weight: suggestedWeight,
            reps: targetReps,
            lastRotated: ((_a2 = prev[exercise.id]) == null ? void 0 : _a2.lastRotated) || Date.now()
          }
        };
      });
      setProgressionState((prev) => {
        const currentBucket = prev[sessionKey] || {};
        const next = {
          ...prev,
          [sessionKey]: {
            ...currentBucket,
            accepted: {
              ...currentBucket.accepted || {},
              [exercise.id]: suggestedWeight
            }
          }
        };
        saveProgressionState(next);
        return next;
      });
      haptics.success();
      showToast(`Next session target set to ${suggestedWeight} kg`, "success");
    } catch {
      showToast("Could not save next-session target.", "error");
    }
  };
  const handleDismissProgression = (exerciseId) => {
    const sessionKey = (currentSession == null ? void 0 : currentSession.id) || currentSplitKey;
    setProgressionState((prev) => {
      const currentBucket = prev[sessionKey] || {};
      const next = {
        ...prev,
        [sessionKey]: {
          ...currentBucket,
          dismissed: {
            ...currentBucket.dismissed || {},
            [exerciseId]: true
          }
        }
      };
      saveProgressionState(next);
      return next;
    });
    haptics.light();
  };
  const handleSummaryClose = async (finalSession) => {
    if (isSummaryReadOnly) {
      setShowSummaryPopup(false);
      setSummarySession(null);
      setIsSummaryReadOnly(false);
      return;
    }
    await dbService.saveWorkout(finalSession);
    haptics.success();
    const savedSnapshot = {
      session: finalSession,
      duration: summaryDuration,
      totalPlannedSets: summaryTotalPlannedSets
    };
    setLastFinishedSummary(savedSnapshot);
    try {
      sessionStorage.setItem("sculptr_last_finished_summary", JSON.stringify(savedSnapshot));
    } catch {
    }
    setWorkoutsHistory((prev) => [finalSession, ...prev]);
    setShowSummaryPopup(false);
    setSummarySession(null);
    setSummaryTotalPlannedSets(null);
    setIsSummaryReadOnly(false);
    setHasInProgressEdits(false);
    setActiveSetKey(null);
    setCurrentSession(null);
    setSetRows({});
    setWorkoutNote("");
    setShowWorkoutNoteEditor(false);
    setExerciseNotesMap({});
    setOpenExerciseNoteIds({});
    stopWorkoutTimer();
    stopTimer();
    clearPersistedInProgressSession();
    showToast("Workout saved.", "success", 5e3, {
      label: "Summary",
      onAction: () => openLastFinishedSummary(savedSnapshot)
    });
  };
  const loadPastSession = (workout) => {
    setSetRows((prev) => {
      const updated = { ...prev };
      workout.exercises.forEach((ex) => {
        const rows = updated[ex.exerciseId];
        if (rows) {
          updated[ex.exerciseId] = rows.map((r, idx) => {
            const pastSet = ex.sets[idx] || ex.sets[ex.sets.length - 1];
            if (!pastSet) return r;
            const nextWeight = r.done ? r.weight : pastSet.weight;
            const nextReps = r.done ? r.reps : pastSet.reps;
            return {
              ...r,
              weight: nextWeight,
              reps: nextReps,
              weightInput: String(nextWeight),
              repsInput: String(nextReps),
              errorMsg: void 0,
              prevWeight: pastSet.weight,
              prevReps: pastSet.reps
            };
          });
        }
      });
      return updated;
    });
    setShowHistory(false);
    haptics.success();
    showToast("Loaded weights from past workout.", "info");
  };
  const syncDayOrderAndGroups = (nextOrderIds, nextGroupMap) => {
    const normalizedOrdered = normalizeSupersetGroups(
      nextOrderIds.map((id) => ({ exerciseId: id, supersetGroupId: nextGroupMap[id] }))
    );
    const cleanedMap = {};
    normalizedOrdered.forEach((item) => {
      if (item.supersetGroupId) cleanedMap[item.exerciseId] = item.supersetGroupId;
    });
    setCustomSplits((prev) => ({ ...prev, [currentSplitKey]: nextOrderIds }));
    setSupersetGroupsByDay((prev) => ({ ...prev, [currentSplitKey]: cleanedMap }));
    setCurrentSession((prev) => {
      if (!prev) return prev;
      const idxMap = new Map(nextOrderIds.map((id, i) => [id, i]));
      const updatedEx = normalizeSupersetGroups(
        [...prev.exercises].sort((a, b) => (idxMap.get(a.exerciseId) ?? 999) - (idxMap.get(b.exerciseId) ?? 999)).map((e) => ({
          ...e,
          supersetGroupId: cleanedMap[e.exerciseId]
        }))
      );
      return { ...prev, exercises: updatedEx };
    });
  };
  const handleLinkSuperset = () => {
    if (supersetSelection.length < 2) return;
    haptics.success();
    const currentIds = dayExercises.map((e) => e.id);
    const selectedSet = new Set(supersetSelection);
    const firstSelectedIndex = currentIds.findIndex((id) => selectedSet.has(id));
    const selectedInOrder = currentIds.filter((id) => selectedSet.has(id));
    const remaining = currentIds.filter((id) => !selectedSet.has(id));
    const nextOrder = [
      ...remaining.slice(0, Math.max(0, firstSelectedIndex)),
      ...selectedInOrder,
      ...remaining.slice(Math.max(0, firstSelectedIndex))
    ];
    const newGroupId = `ss-${Date.now().toString(36)}`;
    const nextMap = { ...supersetGroupsByDay[currentSplitKey] || {} };
    selectedInOrder.forEach((id) => {
      nextMap[id] = newGroupId;
    });
    syncDayOrderAndGroups(nextOrder, nextMap);
    setSupersetSelection([]);
    setIsSupersetSelectMode(false);
    showToast("Exercises grouped into superset", "success");
  };
  const handleUngroupSuperset = (groupId) => {
    haptics.light();
    const currentIds = dayExercises.map((e) => e.id);
    const nextMap = { ...supersetGroupsByDay[currentSplitKey] || {} };
    Object.keys(nextMap).forEach((exId) => {
      if (nextMap[exId] === groupId) delete nextMap[exId];
    });
    syncDayOrderAndGroups(currentIds, nextMap);
    showToast("Superset ungrouped", "info");
  };
  const handleMoveExercise = (exerciseId, direction) => {
    const currentIds = dayExercises.map((e) => e.id);
    const idx = currentIds.indexOf(exerciseId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= currentIds.length) return;
    haptics.light();
    const nextIds = [...currentIds];
    [nextIds[idx], nextIds[targetIdx]] = [nextIds[targetIdx], nextIds[idx]];
    syncDayOrderAndGroups(nextIds, { ...currentDaySupersetMap });
  };
  const addExerciseToSplit = (exerciseId) => {
    const key = `${activePlan}-${activeDay}-${activeVariant}`;
    const currentIds = getExercisesForDay(activeDay).map((e) => e.id);
    if (!currentIds.includes(exerciseId)) {
      setCustomSplits((prev) => ({ ...prev, [key]: [...currentIds, exerciseId] }));
      if (isWorkoutTimerActive || currentSession || hasInProgressEdits) {
        setHasInProgressEdits(true);
      }
      haptics.success();
    }
    setShowAddModal(false);
  };
  const confirmDeleteExercise = () => {
    if (!exerciseToDelete) return;
    const removedId = exerciseToDelete;
    const nextIds = getExercisesForDay(activeDay).map((e) => e.id).filter((id) => id !== removedId);
    const nextMap = { ...currentDaySupersetMap };
    delete nextMap[removedId];
    syncDayOrderAndGroups(nextIds, nextMap);
    setSetRows((prev) => {
      if (!(removedId in prev)) return prev;
      const next = { ...prev };
      delete next[removedId];
      return next;
    });
    setCurrentSession((prev) => {
      if (!prev) return prev;
      const remaining = prev.exercises.filter((e) => e.exerciseId !== removedId);
      return remaining.length > 0 ? { ...prev, exercises: remaining } : null;
    });
    if (isWorkoutTimerActive || currentSession || hasInProgressEdits) {
      setHasInProgressEdits(true);
    }
    setExerciseToDelete(null);
    haptics.warning();
  };
  const getFilteredAlternatives = () => {
    const currentIds = new Set(dayExercises.map((e) => e.id));
    const currentType = getWorkoutTypeForDay(activeDay);
    const allowAllTypes = isRestDay(activeDay) || searchQuery.trim().length > 0;
    return allExercises.filter(
      (e) => {
        var _a2;
        return (allowAllTypes || e.isCustom || e.type === currentType) && !currentIds.has(e.id) && (e.name.toLowerCase().includes(searchQuery.toLowerCase()) || e.category.toLowerCase().includes(searchQuery.toLowerCase()) || e.equipment.toLowerCase().includes(searchQuery.toLowerCase()) || ((_a2 = e.primaryMuscles) == null ? void 0 : _a2.some((m) => m.toLowerCase().includes(searchQuery.toLowerCase()))));
      }
    );
  };
  const handleImageUpload = async () => {
    if (!detailExerciseId) return;
    try {
      const image = await Camera$1.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.Base64,
        source: CameraSource.Prompt
      });
      if (image.base64String) {
        const base64 = `data:image/jpeg;base64,${image.base64String}`;
        await dbService.saveCustomAsset(detailExerciseId, { customAnatomyImage: base64 });
        haptics.medium();
        loadAssets();
        showToast("Custom image updated.", "success");
      }
    } catch (e) {
      console.error("Camera failed", e);
    }
  };
  const handleDeleteImage = async () => {
    if (!detailExerciseId) return;
    await dbService.saveCustomAsset(detailExerciseId, { customAnatomyImage: void 0 });
    haptics.light();
    loadAssets();
    showToast("Custom image removed.", "info");
  };
  const detailExercise = detailExerciseId ? getExerciseById(detailExerciseId, allExercises) ?? null : null;
  const restDayFreeActive = isRestDay(activeDay) && (Boolean(freeSessionDays[`${activePlan}-${activeDay}`]) || isPlanRestDay(activePlan, activeDay) && dayExercises.length > 0);
  const hasActiveSession = isWorkoutTimerActive || totalDoneSets > 0;
  const isViewingRestDay = isRestDay(activeDay) && !restDayFreeActive;
  const muscleRecoveryChips = reactExports.useMemo(() => {
    const nowMs = Date.now();
    const statusMap = deriveMuscleStatuses(workoutsHistory, allExercises, nowMs);
    const dayPrimaryZones = /* @__PURE__ */ new Set();
    dayExercises.forEach((ex) => {
      mapExerciseToPrimaryZones(ex).forEach((z) => dayPrimaryZones.add(z));
    });
    const orderedZones = [
      ...MUSCLE_ZONES.filter((z) => dayPrimaryZones.has(z.id)),
      ...MUSCLE_ZONES.filter((z) => !dayPrimaryZones.has(z.id))
    ];
    return orderedZones.map((zone) => {
      const zoneStatus = statusMap[zone.id];
      return {
        id: zone.id,
        label: zone.label,
        status: zoneStatus.status,
        statusLabel: zoneStatus.statusLabel,
        recoveryPercent: zoneStatus.recoveryPercent,
        displayValue: zoneStatus.displayValue
      };
    });
  }, [workoutsHistory, allExercises, dayExercises]);
  const workoutTitle = isViewingRestDay ? "Rest Day" : restDayFreeActive && dayExercises.length === 0 ? "Free Session" : toTitleCaseFocus(getPlanDayFocusLabel(activePlan, activeDay));
  const estimatedMinutes = reactExports.useMemo(() => {
    if (dayExercises.length === 0) return 0;
    const totalSec = dayExercises.reduce((sum, ex) => {
      var _a2;
      const setCount = ((_a2 = setRows[ex.id]) == null ? void 0 : _a2.length) || 3;
      const rest = getExerciseRest(ex.id);
      return sum + setCount * (45 + rest);
    }, 0);
    return Math.max(15, Math.round(totalSec / 60 / 5) * 5);
  }, [dayExercises, setRows, restPrefs, activeDay]);
  const workoutSubtitle = isViewingRestDay ? todayRestLogged ? "Logged for today · streak preserved" : "Active recovery & sleep" : hasActiveSession ? `${formatElapsed(workoutElapsedTime)} · ${dayExercises.length} ${dayExercises.length === 1 ? "exercise" : "exercises"}` : `${estimatedMinutes} min · ${dayExercises.length} ${dayExercises.length === 1 ? "exercise" : "exercises"}`;
  reactExports.useEffect(() => {
    return () => {
      Object.values(animTimersRef.current).forEach((t) => window.clearTimeout(t));
      animTimersRef.current = {};
    };
  }, []);
  const clearExerciseAnimating = reactExports.useCallback((exerciseId) => {
    const existingTimer = animTimersRef.current[exerciseId];
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      delete animTimersRef.current[exerciseId];
    }
    setAnimatingExerciseIds((prev) => {
      if (!prev[exerciseId]) return prev;
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
  }, []);
  const toggleExerciseExpanded = (exerciseId) => {
    haptics.light();
    if (!isReduced) {
      const existingTimer = animTimersRef.current[exerciseId];
      if (existingTimer) window.clearTimeout(existingTimer);
      setAnimatingExerciseIds((prev) => ({ ...prev, [exerciseId]: true }));
      animTimersRef.current[exerciseId] = window.setTimeout(() => {
        clearExerciseAnimating(exerciseId);
      }, ACCORDION_HEIGHT_MS + 60);
    }
    setExpandedExerciseIds((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId]
    }));
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-full max-w-2xl mx-auto min-h-[calc(100dvh-52px-env(safe-area-inset-top))] bg-[#0E0F10] px-4 pt-2 sm:pt-3 pb-2 sm:pb-4 scroll-pt-[128px]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        "aria-label": "Muscle recovery",
        className: "h-[48px] sm:h-[64px] flex items-center gap-2 overflow-x-auto no-scrollbar flex-nowrap scroll-smooth",
        children: muscleRecoveryChips.map((chip) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-recovery-status": chip.status,
            "aria-label": `${chip.label}: ${chip.displayValue} ${chip.statusLabel}`,
            className: "shrink-0 h-[44px] sm:h-[56px] px-3 sm:px-3.5 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-col items-start justify-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] leading-tight whitespace-nowrap", children: chip.label }),
              chip.recoveryPercent === null ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1 mt-0.5 leading-tight whitespace-nowrap text-[#9A9DA3]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] sm:text-[1.0625rem] font-semibold tabular-nums leading-tight", children: chip.displayValue }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium leading-tight", children: chip.statusLabel })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: cn(
                    "text-[0.8125rem] sm:text-[1.0625rem] font-semibold tabular-nums leading-tight mt-0.5",
                    chip.status === "rested" ? "text-[#F2F2F0]" : "text-[#C87533]"
                  ),
                  children: chip.displayValue
                }
              )
            ]
          },
          chip.id
        ))
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-[1.375rem] font-bold text-[#F2F2F0] leading-tight tracking-[-0.02em] text-left truncate", children: workoutTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-[0.75rem] sm:text-[0.8125rem] text-[#9A9DA3] tabular-nums truncate", children: workoutSubtitle })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              setShowPumpMode(true);
            },
            "aria-label": "Open check-in camera",
            className: "w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center justify-center transition-colors",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 20 })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              setShowHistory(true);
            },
            "aria-label": "Open workout history",
            className: "w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center justify-center transition-colors",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { size: 20 })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex flex-col gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar py-0 sm:py-0.5 scroll-smooth", children: PLANS.map((plan) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setActivePlan(plan);
            setActiveDay("Day 1");
            setExpandedExerciseIds({});
          },
          className: cn(
            "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] flex items-center justify-center transition-colors",
            UI_TOKENS.hitY,
            activePlan === plan ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] font-medium"
          ),
          children: PLAN_LABELS[plan]
        },
        plan
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar py-0 sm:py-0.5 scroll-smooth", children: DAYS.map((day) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setActiveDay(day);
            setExpandedExerciseIds({});
          },
          className: cn(
            "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] tabular-nums flex items-center justify-center transition-colors",
            UI_TOKENS.hitY,
            activeDay === day ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] font-medium"
          ),
          children: day
        },
        day
      )) }),
      !isViewingRestDay && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar py-0 sm:py-0.5 scroll-smooth", children: [1, 2, 3].map((v) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setActiveVariant(v);
          },
          "aria-label": `Week ${v} variation`,
          className: cn(
            "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] tabular-nums flex items-center justify-center transition-colors",
            UI_TOKENS.hitY,
            activeVariant === v ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] font-medium"
          ),
          children: [
            "Week ",
            v
          ]
        },
        v
      )) })
    ] }),
    isViewingRestDay ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 20 }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Recovery protocol" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5", children: "Light cardio, mobility work, and sleep target" })
          ] })
        ] }),
        todayRestLogged && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "h-[32px] px-3 rounded-full bg-[#C87533]/20 text-[0.8125rem] font-semibold text-[#C87533] inline-flex items-center gap-1 shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 13 }),
          "Logged"
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 py-3.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Light cardio (20–30 min)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5", children: "Zone 2 pace or brisk walk to aid recovery." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 py-3.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Mobility work" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5", children: "10 minutes of light stretching for tight muscle groups." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 py-3.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Sleep" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5", children: "Aim for your target sleep duration tonight." })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pt-1 flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              const next = !todayRestLogged;
              setLoggedRestDay(todayDateKey, next);
              haptics.success();
              showToast(next ? "Rest day logged for today" : "Rest day unmarked", "info");
            },
            className: cn(
              "w-full h-[48px] rounded-[12px] text-[0.9375rem] font-semibold flex items-center justify-center gap-2 transition-colors",
              todayRestLogged ? "bg-[#17181A] border border-[#C87533] text-[#C87533]" : "bg-[#C87533] text-[#0E0F10]"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 18 }),
              todayRestLogged ? "Rest day logged (tap to undo)" : "Log rest day today"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              if (!isPlanRestDay(activePlan, activeDay)) {
                setSplitDayRestOverride(activePlan, activeDay, false);
              } else {
                setFreeSessionDays((prev) => ({ ...prev, [`${activePlan}-${activeDay}`]: true }));
                setShowAddModal(true);
              }
            },
            className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium flex items-center justify-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 18 }),
              !isPlanRestDay(activePlan, activeDay) ? "Restore scheduled workout" : "Start free session"
            ]
          }
        )
      ] })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 pb-2 sm:pb-6", children: [
      dayExercises.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 mb-3 flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Free session" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: [
          "Add exercises below to build your session for ",
          activeDay,
          "."
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setFreeSessionDays((prev) => ({ ...prev, [`${activePlan}-${activeDay}`]: false }));
              try {
                localStorage.removeItem("sculptr_free_session_day");
              } catch {
              }
            },
            className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0]",
            children: "Back to rest day"
          }
        )
      ] }),
      isSupersetSelectMode && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 mb-3 space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Group exercises into superset" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: [
              "Select 2 or more exercises below (",
              supersetSelection.length,
              " selected)"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                setIsSupersetSelectMode(false);
                setSupersetSelection([]);
              },
              "aria-label": "Cancel superset selection",
              className: "w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0]",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                setIsSupersetSelectMode(false);
                setSupersetSelection([]);
              },
              className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              disabled: supersetSelection.length < 2,
              onClick: handleLinkSuperset,
              className: "h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40",
              children: [
                "Link superset (",
                supersetSelection.length,
                ")"
              ]
            }
          )
        ] })
      ] }),
      (() => {
        const renderBlocks = [];
        dayExercises.forEach((exercise, idx) => {
          const gid = currentDaySupersetMap[exercise.id];
          const lastBlock = renderBlocks[renderBlocks.length - 1];
          if (gid && lastBlock && lastBlock.groupId === gid) {
            lastBlock.items.push({ exercise, globalIndex: idx });
          } else {
            renderBlocks.push({ groupId: gid, items: [{ exercise, globalIndex: idx }] });
          }
        });
        const renderExerciseRow = (exercise, globalIndex) => {
          var _a2;
          const rows = setRows[exercise.id] || [];
          const isExpanded = Boolean(expandedExerciseIds[exercise.id]);
          const isAnimating = Boolean(animatingExerciseIds[exercise.id]) && !isReduced;
          const restSec = getExerciseRest(exercise.id);
          const showRestPicker = restPopoverExId === exercise.id;
          const maxRowWeight = Math.max(0, ...rows.map((r) => r.weight));
          const exNote = exerciseNotesMap[exercise.id] || "";
          const isNoteOpen = Boolean(openExerciseNoteIds[exercise.id]) || exNote.length > 0;
          const isSelectedForSuperset = supersetSelection.includes(exercise.id);
          const doneCount = rows.filter((r) => r.done).length;
          const allDone = rows.length > 0 && doneCount === rows.length;
          const workingRows = rows.filter((r) => !r.isWarmup);
          const sampleRow = workingRows[0] || rows[0];
          const setCount = rows.length || 3;
          const repSample = (sampleRow == null ? void 0 : sampleRow.reps) ?? 10;
          const hasSampleWeight = Boolean(
            sampleRow && (sampleRow.done || sampleRow.weightInput.trim() !== "")
          );
          const weightSample = (sampleRow == null ? void 0 : sampleRow.weight) ?? 0;
          const summaryWeight = hasSampleWeight ? weightSample > 0 ? `${weightSample} kg` : isZeroWeightAllowed(exercise) ? "Bodyweight" : `${weightSample} kg` : "— kg";
          const summaryLine = `${setCount} sets × ${repSample} reps · ${summaryWeight}`;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "rounded-[16px] bg-[#17181A] border border-[#26282C] mb-3 overflow-hidden",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center", children: [
                  isSupersetSelectMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        haptics.light();
                        setSupersetSelection(
                          (prev) => prev.includes(exercise.id) ? prev.filter((id) => id !== exercise.id) : [...prev, exercise.id]
                        );
                      },
                      "aria-label": `Select ${exercise.name} for superset`,
                      "aria-pressed": isSelectedForSuperset,
                      className: cn(
                        "ml-3 w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 transition-colors",
                        isSelectedForSuperset ? "bg-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3]"
                      ),
                      children: isSelectedForSuperset ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 18, strokeWidth: 2.5 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 16 })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      "aria-expanded": isExpanded,
                      onClick: () => {
                        if (isSupersetSelectMode) {
                          haptics.light();
                          setSupersetSelection(
                            (prev) => prev.includes(exercise.id) ? prev.filter((id) => id !== exercise.id) : [...prev, exercise.id]
                          );
                          return;
                        }
                        toggleExerciseExpanded(exercise.id);
                      },
                      className: "flex-1 min-w-0 h-[64px] sm:h-[76px] px-4 flex items-center gap-3 text-left bg-transparent focus:outline-none",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          ExerciseThumbnail,
                          {
                            exercise,
                            customImage: (_a2 = customAssets[exercise.id]) == null ? void 0 : _a2.customAnatomyImage
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] truncate leading-tight", children: exercise.name }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] sm:text-[0.8125rem] text-[#9A9DA3] truncate tabular-nums mt-0.5 sm:mt-1 leading-tight", children: summaryLine })
                        ] }),
                        allDone && !isDeleteMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            "aria-label": "All sets completed",
                            className: "w-6 h-6 rounded-full bg-[#C87533] text-[#0E0F10] flex items-center justify-center shrink-0",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14, strokeWidth: 2.5 })
                          }
                        ),
                        !isDeleteMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
                          ChevronDown,
                          {
                            size: 20,
                            "aria-hidden": "true",
                            style: {
                              transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                              transition: isReduced ? "none" : `transform ${ACCORDION_CHEVRON_MS}ms ${MOTION_EASE_CSS}`,
                              willChange: isAnimating ? "transform" : void 0
                            },
                            className: "text-[#9A9DA3] shrink-0"
                          }
                        )
                      ]
                    }
                  ),
                  isDeleteMode && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 pr-3 shrink-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => handleMoveExercise(exercise.id, -1),
                        disabled: globalIndex === 0,
                        "aria-label": `Move ${exercise.name} up`,
                        className: "w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] disabled:opacity-30 flex items-center justify-center",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUp, { size: 15 })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => handleMoveExercise(exercise.id, 1),
                        disabled: globalIndex === dayExercises.length - 1,
                        "aria-label": `Move ${exercise.name} down`,
                        className: "w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] disabled:opacity-30 flex items-center justify-center",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowDown, { size: 15 })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setExerciseToDelete(exercise.id),
                        "aria-label": `Remove ${exercise.name}`,
                        className: "w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] flex items-center justify-center",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    onTransitionEnd: (e) => {
                      if (e.target === e.currentTarget && e.propertyName === "grid-template-rows") {
                        clearExerciseAnimating(exercise.id);
                      }
                    },
                    "aria-hidden": !isExpanded,
                    inert: !isExpanded || void 0,
                    style: {
                      display: "grid",
                      gridTemplateRows: isExpanded ? "1fr" : "0fr",
                      transition: isReduced ? "none" : `grid-template-rows ${ACCORDION_HEIGHT_MS}ms ${MOTION_EASE_CSS}`,
                      willChange: isAnimating ? "grid-template-rows" : void 0
                    },
                    className: "overflow-hidden",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        style: {
                          minHeight: 0,
                          opacity: isExpanded ? 1 : 0,
                          transition: isReduced ? "none" : `opacity ${ACCORDION_OPACITY_MS}ms ${MOTION_EASE_CSS}`,
                          willChange: isAnimating ? "opacity" : void 0
                        },
                        className: cn(
                          "min-h-0 overflow-hidden",
                          !isExpanded && "pointer-events-none"
                        ),
                        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 pt-1 border-t border-[#26282C]", children: [
                          (() => {
                            const savedTarget = targets[exercise.id];
                            if (!savedTarget || !(savedTarget.weight > 0)) return null;
                            return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between py-1.5 text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Next target" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-[#C87533]", children: [
                                savedTarget.weight,
                                " kg × ",
                                savedTarget.reps
                              ] })
                            ] });
                          })(),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 py-1.5 text-[0.75rem] font-medium uppercase tracking-wider text-[#9A9DA3]", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-9 text-center", children: "Set" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Previous" })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-[44px] text-center", children: "Done" })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C]", children: rows.map((row, rIdx) => {
                            const rowMenuOpen = rowMenuKey === `${exercise.id}:${row.id}`;
                            const rowKey = `${exercise.id}:${row.id}`;
                            const isActiveRow = activeSetKey === rowKey;
                            const workSetNumber = rows.slice(0, rIdx + 1).filter((r) => !r.isWarmup).length;
                            const copySource = getCopySourceForRow(rows, rIdx);
                            const currentWeightVal = Number(row.weightInput.trim());
                            const isWeightAtMin = row.weightInput.trim() === "" || Number.isFinite(currentWeightVal) && currentWeightVal <= 0;
                            const currentRepsVal = Number(row.repsInput.trim());
                            const isRepsAtMin = row.repsInput.trim() !== "" && Number.isFinite(currentRepsVal) && currentRepsVal <= 1;
                            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "div",
                              {
                                ref: (el) => {
                                  setRowContainerRefs.current[rowKey] = el;
                                },
                                className: cn(
                                  "py-2 rounded-[12px] transition-colors",
                                  isActiveRow && "bg-[#0E0F10]/60"
                                ),
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[44px] flex items-center justify-between gap-2", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0 flex-1", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                                        "button",
                                        {
                                          type: "button",
                                          onClick: () => setRowMenuKey(rowMenuOpen ? null : rowKey),
                                          "aria-label": row.isWarmup ? "Warm-up set options and RPE" : `Set ${workSetNumber} options and RPE`,
                                          className: cn(
                                            "w-9 h-9 rounded-[12px] text-[0.8125rem] font-semibold tabular-nums flex items-center justify-center bg-[#0E0F10] border border-[#26282C] shrink-0",
                                            UI_TOKENS.hit36,
                                            row.isWarmup ? "text-[#C87533]" : row.done ? "text-[#C87533]" : "text-[#F2F2F0]"
                                          ),
                                          children: row.isWarmup ? "W" : workSetNumber
                                        }
                                      ),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 leading-tight", children: [
                                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] tabular-nums truncate", children: row.prevWeight !== void 0 && row.prevReps !== void 0 ? `${row.prevWeight} × ${row.prevReps}` : copySource ? `Prev ${copySource.weight} × ${copySource.reps}` : "—" }),
                                        typeof row.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] font-medium text-[#9A9DA3] tabular-nums", children: [
                                          "RPE ",
                                          row.rpe
                                        ] })
                                      ] }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                                        "button",
                                        {
                                          type: "button",
                                          disabled: !copySource,
                                          onClick: () => handleCopyPreviousSet(exercise.id, rIdx),
                                          title: copySource ? `Copy previous set (${copySource.weight} kg × ${copySource.reps} reps)` : "No previous set to copy",
                                          "aria-label": copySource ? `Copy previous set (${copySource.weight} kg × ${copySource.reps} reps)` : "No previous set to copy",
                                          className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] hover:text-[#C87533] disabled:opacity-30 inline-flex items-center justify-center shrink-0 active:opacity-80",
                                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 16, "aria-hidden": "true" })
                                        }
                                      )
                                    ] }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "button",
                                      {
                                        type: "button",
                                        onClick: () => handleToggleDone(exercise, rIdx),
                                        "aria-label": row.done ? `Mark ${exercise.name} set ${rIdx + 1} incomplete` : `Complete ${exercise.name} set ${rIdx + 1}`,
                                        "aria-pressed": row.done,
                                        className: "group w-[44px] h-[44px] flex items-center justify-center shrink-0 focus:outline-none",
                                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                          "span",
                                          {
                                            className: cn(
                                              "w-[36px] h-[36px] sm:w-[44px] sm:h-[44px] rounded-full flex items-center justify-center transition-colors",
                                              row.done ? "bg-[#C87533] text-[#0E0F10]" : "border-2 border-[#26282C] bg-transparent text-[#9A9DA3] group-hover:border-[#9A9DA3]"
                                            ),
                                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16, strokeWidth: 2.5 })
                                          }
                                        )
                                      }
                                    )
                                  ] }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1.5 grid grid-cols-2 gap-2", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-0.5 min-w-0", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium uppercase tracking-wider text-[#9A9DA3] px-0.5", children: "Weight (kg)" }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                        "div",
                                        {
                                          className: cn(
                                            "h-[48px] flex items-center bg-[#0E0F10] border rounded-[12px] overflow-hidden",
                                            row.errorMsg ? "border-[#C87533]" : "border-[#26282C]"
                                          ),
                                          children: [
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "button",
                                              {
                                                type: "button",
                                                disabled: isWeightAtMin,
                                                onClick: () => handleStepWeight(exercise.id, rIdx, -2.5),
                                                "aria-label": `Decrease ${exercise.name} set ${rIdx + 1} weight by 2.5 kg`,
                                                className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] active:bg-[#17181A] disabled:opacity-30",
                                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Minus, { size: 16, "aria-hidden": "true" })
                                              }
                                            ),
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "input",
                                              {
                                                ref: (el) => {
                                                  setWeightInputRefs.current[rowKey] = el;
                                                },
                                                type: "text",
                                                inputMode: "decimal",
                                                step: "2.5",
                                                autoComplete: "off",
                                                placeholder: row.prevWeight !== void 0 ? String(row.prevWeight) : "kg",
                                                "aria-label": `${exercise.name} set ${rIdx + 1} weight in kg`,
                                                value: row.weightInput,
                                                onFocus: (e) => {
                                                  setActiveSetKey(rowKey);
                                                  e.target.select();
                                                },
                                                onChange: (e) => handleRowChange(exercise.id, rIdx, "weight", e.target.value),
                                                className: "flex-1 min-w-0 h-[36px] sm:h-[38px] bg-transparent text-[#F2F2F0] placeholder:text-[#9A9DA3]/60 text-center text-[0.9375rem] font-medium tabular-nums focus:outline-none"
                                              }
                                            ),
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "button",
                                              {
                                                type: "button",
                                                onClick: () => handleStepWeight(exercise.id, rIdx, 2.5),
                                                "aria-label": `Increase ${exercise.name} set ${rIdx + 1} weight by 2.5 kg`,
                                                className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] active:bg-[#17181A]",
                                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, "aria-hidden": "true" })
                                              }
                                            )
                                          ]
                                        }
                                      )
                                    ] }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-0.5 min-w-0", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium uppercase tracking-wider text-[#9A9DA3] px-0.5", children: "Reps" }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                        "div",
                                        {
                                          className: cn(
                                            "h-[48px] flex items-center bg-[#0E0F10] border rounded-[12px] overflow-hidden",
                                            row.errorMsg ? "border-[#C87533]" : "border-[#26282C]"
                                          ),
                                          children: [
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "button",
                                              {
                                                type: "button",
                                                disabled: isRepsAtMin,
                                                onClick: () => handleStepReps(exercise.id, rIdx, -1),
                                                "aria-label": `Decrease ${exercise.name} set ${rIdx + 1} reps by 1`,
                                                className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] active:bg-[#17181A] disabled:opacity-30",
                                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Minus, { size: 16, "aria-hidden": "true" })
                                              }
                                            ),
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "input",
                                              {
                                                ref: (el) => {
                                                  setRepsInputRefs.current[rowKey] = el;
                                                },
                                                type: "text",
                                                inputMode: "numeric",
                                                pattern: "[0-9]*",
                                                step: "1",
                                                autoComplete: "off",
                                                placeholder: row.prevReps !== void 0 ? String(row.prevReps) : "reps",
                                                "aria-label": `${exercise.name} set ${rIdx + 1} repetitions`,
                                                value: row.repsInput,
                                                onFocus: (e) => {
                                                  setActiveSetKey(rowKey);
                                                  e.target.select();
                                                },
                                                onChange: (e) => handleRowChange(exercise.id, rIdx, "reps", e.target.value),
                                                className: "flex-1 min-w-0 h-[36px] sm:h-[38px] bg-transparent text-[#F2F2F0] placeholder:text-[#9A9DA3]/60 text-center text-[0.9375rem] font-medium tabular-nums focus:outline-none"
                                              }
                                            ),
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "button",
                                              {
                                                type: "button",
                                                onClick: () => handleStepReps(exercise.id, rIdx, 1),
                                                "aria-label": `Increase ${exercise.name} set ${rIdx + 1} reps by 1`,
                                                className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] active:bg-[#17181A]",
                                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, "aria-hidden": "true" })
                                              }
                                            )
                                          ]
                                        }
                                      )
                                    ] })
                                  ] }),
                                  row.errorMsg && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { role: "alert", className: "pt-1.5 text-[0.75rem] text-[#C87533]", children: row.errorMsg }),
                                  rowMenuOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 pt-2.5 border-t border-[#26282C] space-y-2.5", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium uppercase tracking-wider text-[#9A9DA3]", children: "RPE (Effort)" }),
                                        typeof row.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                          "button",
                                          {
                                            type: "button",
                                            onClick: () => handleSetRpe(exercise.id, rIdx, void 0),
                                            className: "min-h-[44px] px-2 text-[0.75rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center justify-center",
                                            children: "Clear"
                                          }
                                        )
                                      ] }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: RPE_VALUES.map((val) => {
                                        const active = row.rpe === val;
                                        return /* @__PURE__ */ jsxRuntimeExports.jsx(
                                          "button",
                                          {
                                            type: "button",
                                            "aria-pressed": active,
                                            onClick: () => handleSetRpe(exercise.id, rIdx, val),
                                            className: cn(
                                              "min-h-[40px] min-w-[40px] px-2.5 rounded-[12px] text-[0.8125rem] font-semibold tabular-nums transition-colors inline-flex items-center justify-center",
                                              active ? "bg-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                                            ),
                                            children: val
                                          },
                                          val
                                        );
                                      }) })
                                    ] }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-end gap-2", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                        "button",
                                        {
                                          type: "button",
                                          onClick: () => handleToggleWarmup(exercise.id, rIdx),
                                          className: "min-h-[40px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1",
                                          children: [
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(Flame, { size: 14, className: "text-[#C87533]" }),
                                            row.isWarmup ? "Working set" : "Warm-up"
                                          ]
                                        }
                                      ),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                        "button",
                                        {
                                          type: "button",
                                          onClick: () => handleDuplicateSet(exercise.id, rIdx),
                                          className: "min-h-[40px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1",
                                          children: [
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 14 }),
                                            "Duplicate"
                                          ]
                                        }
                                      ),
                                      rows.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                        "button",
                                        {
                                          type: "button",
                                          onClick: () => handleRemoveSet(exercise.id, rIdx),
                                          className: "min-h-[40px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#C87533] inline-flex items-center gap-1",
                                          children: [
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14 }),
                                            "Remove"
                                          ]
                                        }
                                      )
                                    ] })
                                  ] })
                                ]
                              },
                              row.id
                            );
                          }) }),
                          (() => {
                            var _a3, _b2, _c;
                            const progSessionKey = (currentSession == null ? void 0 : currentSession.id) || currentSplitKey;
                            const progBucket = progressionState[progSessionKey];
                            if ((_a3 = progBucket == null ? void 0 : progBucket.dismissed) == null ? void 0 : _a3[exercise.id]) return null;
                            const acceptedWeight = (_b2 = progBucket == null ? void 0 : progBucket.accepted) == null ? void 0 : _b2[exercise.id];
                            if (typeof acceptedWeight === "number" && acceptedWeight > 0) {
                              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 px-3 py-2.5 rounded-[12px] bg-[#0E0F10] border border-[#C87533]/50 flex items-center justify-between gap-2", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-medium text-[#C87533]", children: "Next session target saved" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
                                  acceptedWeight,
                                  " kg"
                                ] })
                              ] });
                            }
                            const prescribedReps = ((_c = targets[exercise.id]) == null ? void 0 : _c.reps) ?? getDefaultTargetReps(exercise);
                            const evaluation = evaluateProgressionSuggestion({
                              rows,
                              targetReps: prescribedReps,
                              allowZeroWeight: isZeroWeightAllowed(exercise)
                            });
                            if (!evaluation.eligible || evaluation.suggestedWeight === null) return null;
                            return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex flex-col gap-2", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-between gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] block", children: "Next session: +2.5 kg" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                                  "All ",
                                  evaluation.workingSetCount,
                                  " working sets hit ",
                                  evaluation.targetReps,
                                  "+ reps · Target ",
                                  evaluation.suggestedWeight,
                                  " kg"
                                ] })
                              ] }) }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "button",
                                  {
                                    type: "button",
                                    onClick: () => handleAcceptProgression(
                                      exercise,
                                      evaluation.suggestedWeight,
                                      evaluation.targetReps
                                    ),
                                    className: "min-h-[44px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.8125rem] font-semibold flex items-center justify-center gap-1.5",
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14, strokeWidth: 2.5 }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Accept" })
                                    ]
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "button",
                                  {
                                    type: "button",
                                    onClick: () => handleDismissProgression(exercise.id),
                                    className: "min-h-[44px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#9A9DA3] text-[0.8125rem] font-medium flex items-center justify-center gap-1.5 hover:text-[#F2F2F0]",
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14 }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Dismiss" })
                                    ]
                                  }
                                )
                              ] })
                            ] });
                          })(),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "button",
                            {
                              ref: (el) => {
                                addSetButtonRefs.current[exercise.id] = el;
                              },
                              type: "button",
                              onClick: () => handleAddSet(exercise.id),
                              className: "mt-3 w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-1.5",
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, className: "text-[#C87533]" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Add set" })
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "button",
                              {
                                type: "button",
                                onClick: () => setRestPopoverExId(showRestPicker ? null : exercise.id),
                                "aria-label": `Rest duration ${formatRestChip(restSec)}`,
                                className: "min-h-[44px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5 tabular-nums",
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 14, className: "text-[#C87533]" }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                                    "Rest ",
                                    formatRestChip(restSec)
                                  ] })
                                ]
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "button",
                              {
                                type: "button",
                                onClick: () => setOpenExerciseNoteIds((prev) => ({
                                  ...prev,
                                  [exercise.id]: !isNoteOpen
                                })),
                                className: "min-h-[44px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5",
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { size: 14, className: "text-[#C87533]" }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: exNote ? "Edit note" : "Note" })
                                ]
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "button",
                              {
                                type: "button",
                                onClick: () => {
                                  haptics.light();
                                  setDetailExerciseId(exercise.id);
                                },
                                className: "min-h-[44px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5",
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 14, className: "text-[#C87533]" }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Details" })
                                ]
                              }
                            ),
                            (settings == null ? void 0 : settings.plateCalculatorEnabled) !== false && isBarbellExercise(exercise) && maxRowWeight > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "button",
                              {
                                type: "button",
                                onClick: () => setPlateCalcExId(plateCalcExId === exercise.id ? null : exercise.id),
                                className: cn(
                                  "min-h-[44px] px-3 rounded-[12px] text-[0.8125rem] font-medium inline-flex items-center",
                                  plateCalcExId === exercise.id ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0]"
                                ),
                                children: "Plates"
                              }
                            )
                          ] }),
                          showRestPicker && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 flex flex-wrap items-center gap-1.5", children: REST_PRESETS.map((sec) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "button",
                            {
                              type: "button",
                              onClick: () => setExerciseRestPref(exercise.id, sec),
                              className: cn(
                                "min-h-[32px] px-3 rounded-full text-[0.8125rem] font-medium tabular-nums inline-flex items-center justify-center",
                                UI_TOKENS.hitY,
                                restSec === sec ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                              ),
                              children: formatRestChip(sec)
                            },
                            sec
                          )) }),
                          plateCalcExId === exercise.id && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 pt-2 border-t border-[#26282C]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(PlateCalculator, { weight: maxRowWeight }) }),
                          exercise.category !== "Warmup" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#26282C]", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium uppercase tracking-wider text-[#9A9DA3]", children: "Tempo" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap items-center gap-1.5", children: TEMPO_OPTIONS.map((opt) => {
                              const selectedTempo = tempoMap[exercise.id] || getExerciseTempo(exercise.id, settings == null ? void 0 : settings.tempoSignature);
                              const isSelected = selectedTempo === opt.code;
                              return /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "button",
                                {
                                  type: "button",
                                  "aria-pressed": isSelected,
                                  onClick: () => {
                                    haptics.light();
                                    const next = setExerciseTempo(exercise.id, opt.code);
                                    setTempoMap(next);
                                  },
                                  className: cn(
                                    "h-[32px] px-3 rounded-full text-[0.8125rem] font-medium tabular-nums inline-flex items-center justify-center",
                                    UI_TOKENS.hitY,
                                    isSelected ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                                  ),
                                  children: opt.code
                                },
                                opt.code
                              );
                            }) })
                          ] }),
                          isNoteOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 pt-2 border-t border-[#26282C] space-y-1.5", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Exercise note" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                                  exNote.length,
                                  "/",
                                  EXERCISE_NOTE_MAX_LENGTH
                                ] }),
                                exNote.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "button",
                                  {
                                    type: "button",
                                    onClick: () => {
                                      handleExerciseNoteChange(exercise.id, "");
                                      setOpenExerciseNoteIds((prev) => ({
                                        ...prev,
                                        [exercise.id]: false
                                      }));
                                    },
                                    className: "text-[0.75rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0]",
                                    children: "Clear"
                                  }
                                )
                              ] })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "textarea",
                              {
                                rows: 2,
                                maxLength: EXERCISE_NOTE_MAX_LENGTH,
                                "aria-label": `${exercise.name} note`,
                                placeholder: "Seat pin, grip width, cues...",
                                value: exNote,
                                onChange: (e) => handleExerciseNoteChange(exercise.id, e.target.value),
                                className: "w-full p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] focus:outline-none focus:border-[#C87533] resize-none"
                              }
                            )
                          ] })
                        ] })
                      }
                    )
                  }
                )
              ]
            },
            exercise.id
          );
        };
        return renderBlocks.map((block, bIdx) => {
          if (block.groupId && block.items.length >= 2) {
            const label = supersetGroupLabels[block.groupId] || "Superset";
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: bIdx, className: "mt-0 sm:mt-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-1 mb-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold tracking-widest uppercase text-[#C87533]", children: "SUPERSET" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleUngroupSuperset(block.groupId),
                    "aria-label": `Ungroup ${label}`,
                    className: "min-h-[44px] px-2 text-[0.75rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center gap-1 bg-transparent",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Unlink, { size: 13, "aria-hidden": "true" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Ungroup" })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: block.items.map(
                ({ exercise, globalIndex }) => renderExerciseRow(exercise, globalIndex)
              ) })
            ] }, `${block.groupId}-${bIdx}`);
          }
          return block.items.map(({ exercise, globalIndex }) => /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { index: globalIndex, children: renderExerciseRow(exercise, globalIndex) }, exercise.id));
        });
      })(),
      (showWorkoutNoteEditor || workoutNote.length > 0) && dayExercises.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-0 mb-3 sm:mt-3 sm:mb-0 rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "workout-note-input", className: "text-[0.8125rem] font-medium text-[#9A9DA3]", children: "Workout note" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
              workoutNote.length,
              "/",
              WORKOUT_NOTE_MAX_LENGTH
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  handleWorkoutNoteChange("");
                  setShowWorkoutNoteEditor(false);
                },
                className: "text-[0.75rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0]",
                children: "Clear"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "textarea",
          {
            id: "workout-note-input",
            rows: 2,
            maxLength: WORKOUT_NOTE_MAX_LENGTH,
            placeholder: "Session focus, fatigue, or adjustments...",
            value: workoutNote,
            onChange: (e) => handleWorkoutNoteChange(e.target.value),
            className: "w-full min-h-[64px] p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] focus:outline-none focus:border-[#C87533] resize-none"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-0 sm:mt-3 flex flex-wrap gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setShowAddModal(true),
            className: "h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, className: "text-[#C87533]" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Add exercise" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setIsSupersetSelectMode(false);
              setSupersetSelection([]);
              setIsDeleteMode(!isDeleteMode);
            },
            className: cn(
              "h-[48px] px-4 rounded-[12px] text-[0.9375rem] font-medium inline-flex items-center",
              isDeleteMode ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
            ),
            children: isDeleteMode ? "Done editing" : "Manage split"
          }
        ),
        dayExercises.length >= 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setIsDeleteMode(false);
              setSupersetSelection([]);
              setIsSupersetSelectMode((v) => !v);
            },
            className: cn(
              "h-[48px] px-4 rounded-[12px] text-[0.9375rem] font-medium inline-flex items-center gap-1.5",
              isSupersetSelectMode ? "bg-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#17181A] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 16, "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isSupersetSelectMode ? "Cancel superset" : "Group superset" })
            ]
          }
        ),
        dayExercises.length > 0 && !showWorkoutNoteEditor && !workoutNote && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setShowWorkoutNoteEditor(true),
            className: "h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center gap-1.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { size: 16, "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Workout note" })
            ]
          }
        ),
        !isRestDay(activeDay) && totalDoneSets === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              setSplitDayRestOverride(activePlan, activeDay, true);
              setLoggedRestDay(todayDateKey, true);
              showToast(`${activeDay} marked as rest day`, "success");
            },
            className: "h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center",
            children: "Mark rest day"
          }
        ),
        (hasActiveSession || hasInProgressEdits) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: handleDiscardActiveWorkout,
            className: "h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#C87533] inline-flex items-center gap-1.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 16, "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Discard workout" })
            ]
          }
        )
      ] }),
      quickLogTiles.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex gap-2 overflow-x-auto no-scrollbar py-0 sm:py-0.5 items-center scroll-smooth", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] shrink-0", children: "Recent:" }),
        quickLogTiles.map((exId) => {
          const ex = getExerciseById(exId, allExercises);
          if (!ex) return null;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setDetailExerciseId(exId);
              },
              className: cn(
                "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full bg-[#17181A] border border-[#26282C] text-[0.8125rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center justify-center",
                UI_TOKENS.hitY
              ),
              children: ex.name
            },
            exId
          );
        })
      ] })
    ] }),
    (!isViewingRestDay || hasActiveSession) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sticky bottom-[calc(64px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] z-30 pt-2 pb-2 bg-[#0E0F10] space-y-2", children: [
      !hasActiveSession && lastFinishedSummary && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => openLastFinishedSummary(lastFinishedSummary),
          className: "w-full h-[44px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] text-[0.8125rem] font-medium flex items-center justify-between px-3",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "truncate", children: [
              "Last summary: ",
              lastFinishedSummary.session.name || "Workout"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#C87533] font-semibold shrink-0 ml-2", children: "View" })
          ]
        }
      ),
      !hasActiveSession ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.success();
            setHasInProgressEdits(true);
            startWorkoutTimer();
          },
          className: "w-full h-[48px] rounded-[12px] bg-[#FF6B6B] text-[#F2F2F0] text-[0.9375rem] font-semibold flex items-center justify-center active:opacity-90 transition-opacity",
          children: "Start Workout"
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          ref: finishButtonRef,
          type: "button",
          onClick: () => {
            haptics.medium();
            setShowFinishConfirm(true);
          },
          className: "w-full h-[48px] rounded-[12px] bg-[#FF6B6B] text-[#F2F2F0] text-[0.9375rem] font-semibold flex items-center justify-center active:opacity-90 transition-opacity",
          children: "Finish"
        }
      )
    ] }),
    detailExercise && /* @__PURE__ */ jsxRuntimeExports.jsx(
      UnifiedExerciseDetailModal,
      {
        exercise: detailExercise,
        onClose: () => setDetailExerciseId(null),
        customMuscleImage: detailExercise.id !== "lateral-raise" ? (_a = customAssets[detailExercise.id]) == null ? void 0 : _a.customAnatomyImage : void 0,
        defaultRestSeconds: getExerciseRest(detailExercise.id),
        onStartRest: (sec) => {
          haptics.medium();
          startTimer(sec, detailExercise.name);
        },
        rightSlot: detailExercise.id !== "lateral-raise" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: handleImageUpload,
              "aria-label": "Upload custom image",
              className: cn(
                "w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0]",
                EXERCISE_UI.focusRing
              ),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 20 })
            }
          ),
          ((_b = customAssets[detailExercise.id]) == null ? void 0 : _b.customAnatomyImage) && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: handleDeleteImage,
              "aria-label": "Remove custom image",
              className: cn(
                "w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#C87533]",
                EXERCISE_UI.focusRing
              ),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 20 })
            }
          )
        ] }) : void 0
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AnimatePresence, { children: [
      showHistory && /* @__PURE__ */ jsxRuntimeExports.jsx(
        HistoryOverlay,
        {
          onClose: () => setShowHistory(false),
          onLoadSession: loadPastSession
        }
      ),
      showPumpMode && /* @__PURE__ */ jsxRuntimeExports.jsx(PumpMode, { onClose: () => setShowPumpMode(false) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showAddModal && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        ...BACKDROP_MOTION_PROPS,
        className: "fixed inset-0 z-[300] bg-black/75 flex flex-col justify-end",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            ...SHEET_MOTION_PROPS,
            className: "h-[80vh] max-w-2xl w-full mx-auto bg-[#17181A] border-t border-[#26282C] rounded-t-[16px] flex flex-col p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] gap-3",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle, "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Add exercise" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => setShowCustomExerciseModal(true),
                      className: "h-[48px] px-3.5 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center gap-1.5",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, "aria-hidden": "true" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "New custom" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setShowAddModal(false),
                      "aria-label": "Close",
                      className: "w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#F2F2F0]",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A9DA3]", size: 18 }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "text",
                    placeholder: "Search exercises",
                    value: searchQuery,
                    onChange: (e) => setSearchQuery(e.target.value),
                    className: "w-full h-[48px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] rounded-[12px] pl-10 pr-4 text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] focus:outline-none"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto no-scrollbar divide-y divide-[#26282C] -mx-4", children: getFilteredAlternatives().map((exercise) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => addExerciseToSplit(exercise.id),
                  className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 hover:bg-[#0E0F10]/60 transition-colors text-left",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.75rem] text-[#9A9DA3] min-w-0", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "truncate", children: [
                          exercise.category,
                          " · ",
                          exercise.equipment
                        ] }),
                        exercise.isCustom && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533] shrink-0", children: "Custom" })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: exercise.name })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 20, className: "text-[#C87533] shrink-0" })
                  ]
                },
                exercise.id
              )) })
            ]
          }
        )
      }
    ) }),
    showCustomExerciseModal && /* @__PURE__ */ jsxRuntimeExports.jsx(
      CustomExerciseModal,
      {
        existingExercises: allExercises,
        onClose: () => setShowCustomExerciseModal(false),
        onSaved: async (created) => {
          setShowCustomExerciseModal(false);
          await reloadCustomExercises();
          addExerciseToSplit(created.id);
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showFinishConfirm && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        ...BACKDROP_MOTION_PROPS,
        className: "fixed inset-0 z-[400] bg-black/75 flex items-center justify-center p-4",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            ...SHEET_MOTION_PROPS,
            className: "w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Finish workout?" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: totalDoneSets > 0 ? `Save ${totalDoneSets} completed ${totalDoneSets === 1 ? "set" : "sets"} (${totalSessionVolume.toLocaleString()} kg) and stop the timer.` : "No sets completed yet. End the active workout timer?" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setShowFinishConfirm(false);
                      finishWorkout();
                    },
                    className: "w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]",
                    children: totalDoneSets > 0 ? "Finish and save" : "End workout"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: handleDiscardActiveWorkout,
                    className: "w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] rounded-[12px] text-[0.9375rem] font-medium",
                    children: "Discard workout"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setShowFinishConfirm(false),
                    className: "w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] rounded-[12px] text-[0.9375rem] font-medium",
                    children: "Cancel"
                  }
                )
              ] })
            ]
          }
        )
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: exerciseToDelete && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        ...BACKDROP_MOTION_PROPS,
        className: "fixed inset-0 z-[400] bg-black/75 flex items-center justify-center p-4",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            ...SHEET_MOTION_PROPS,
            className: "w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Remove exercise?" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: [
                  "Remove ",
                  resolveExerciseName(exerciseToDelete, void 0, allExercises),
                  " from ",
                  activeDay,
                  "?"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: confirmDeleteExercise,
                    className: "w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]",
                    children: "Remove"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setExerciseToDelete(null),
                    className: "w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] rounded-[12px] text-[0.9375rem] font-medium",
                    children: "Cancel"
                  }
                )
              ] })
            ]
          }
        )
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showSummaryPopup && summarySession && /* @__PURE__ */ jsxRuntimeExports.jsx(
      WorkoutSummaryPopup,
      {
        session: summarySession,
        duration: summaryDuration,
        totalPlannedSets: summaryTotalPlannedSets,
        readOnly: isSummaryReadOnly,
        onClose: handleSummaryClose
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showStaleSessionPrompt && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        ...BACKDROP_MOTION_PROPS,
        className: "fixed inset-0 z-[450] bg-black/75 flex items-center justify-center p-4",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            ...SHEET_MOTION_PROPS,
            className: "w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 mx-auto rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 20, className: "text-[#C87533]" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]", children: "Session inactive" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Resume workout?" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: (() => {
                  const ageHours = staleSessionAgeMsRef.current ? Math.floor(staleSessionAgeMsRef.current / (1e3 * 60 * 60)) : 3;
                  return `Your in-progress session has been open for over ${ageHours} hours. Continue where you left off or discard it (your saved history stays safe).`;
                })() })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: handleContinueStaleSession,
                    className: "w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]",
                    children: "Continue workout"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: handleDiscardStaleSession,
                    className: "w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] rounded-[12px] font-medium text-[0.9375rem]",
                    children: "Discard session"
                  }
                )
              ] })
            ]
          }
        )
      }
    ) })
  ] });
};
export {
  TrainingTab
};
