import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { d as dbService, u as useToast, o as getLoggedRestDays, t as toLocalDateKey, e as computeMacroTotals, f as cn, h as haptics, R as Reveal, x as setLoggedRestDay, U as UI_TOKENS, E as getSupersetGroupLabels, W as WORKOUT_NOTE_MAX_LENGTH, z as filterValidLoggedSets, y as resolveExerciseName, F as EXERCISE_NOTE_MAX_LENGTH, H as RPE_VALUES, I as normalizeRpe, L as sanitizeWorkoutLog } from "./index-Cv-0MUm5.js";
import { i as isSameDay, s as startOfMonth, e as eachDayOfInterval, a as endOfMonth, f as format, b as subMonths, c as addMonths, d as isToday, g as isYesterday } from "./vendor-data-1YGRjFJz.js";
import { S as ShareWorkoutModal } from "./ShareWorkoutModal-GrJGeCxo.js";
import { deriveWorkoutMetrics } from "./analyticsService-CE-hAo9s.js";
import { D as Dumbbell, g as Play, q as ChevronDown, u as ChevronUp, C as Check, r as Clock, a2 as Coffee, A as Activity, s as Share2, n as Pencil, o as Trash2, t as StickyNote } from "./vendor-icons-VTX4UHP2.js";
import "./vendor-capacitor-ashYXjaP.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-motion-GsQo6U4H.js";
import "./vendor-firebase-DwDfExCd.js";
const historyService = {
  async getWorkoutsForDate(date) {
    const allWorkouts = await dbService.getWorkouts();
    return allWorkouts.filter((w) => isSameDay(new Date(w.date), date));
  }
};
function formatDurationLabel(sec) {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return null;
  if (sec < 60) return `${Math.round(sec)}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}
function getWorkoutMetrics(workout) {
  const m = deriveWorkoutMetrics(workout);
  return {
    exerciseCount: m.exerciseCount,
    setCount: m.setCount,
    totalVolume: m.totalVolume,
    durationLabel: formatDurationLabel(workout.duration),
    rpe: m.effectiveRpe
  };
}
function formatDateGroupLabel(date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "EEE, MMM d");
}
const JournalTab = ({ onTabChange }) => {
  const { showToast } = useToast();
  const [viewMode, setViewMode] = reactExports.useState("day");
  const [workouts, setWorkouts] = reactExports.useState([]);
  const [selectedDate, setSelectedDate] = reactExports.useState(/* @__PURE__ */ new Date());
  const [viewDate, setViewDate] = reactExports.useState(/* @__PURE__ */ new Date());
  const [selectedWorkouts, setSelectedWorkouts] = reactExports.useState([]);
  const [nutrientEntries, setNutrientEntries] = reactExports.useState([]);
  const [pumpImage, setPumpImage] = reactExports.useState(null);
  const [expandedWorkoutId, setExpandedWorkoutId] = reactExports.useState(null);
  const [editingWorkout, setEditingWorkout] = reactExports.useState(null);
  const [shareWorkout, setShareWorkout] = reactExports.useState(null);
  const [workoutToDelete, setWorkoutToDelete] = reactExports.useState(null);
  const [isDeletingWorkout, setIsDeletingWorkout] = reactExports.useState(false);
  const [isSavingEdit, setIsSavingEdit] = reactExports.useState(false);
  const [loggedRestDays, setLoggedRestDays] = reactExports.useState(getLoggedRestDays);
  const [isLoading, setIsLoading] = reactExports.useState(true);
  const scrollRef = reactExports.useRef(null);
  const monthStart = startOfMonth(viewDate);
  const startDayOffset = (monthStart.getDay() + 6) % 7;
  const timelineDays = eachDayOfInterval({
    start: monthStart,
    end: endOfMonth(viewDate)
  });
  const loadAllWorkouts = reactExports.useCallback(async () => {
    const allWorkouts = await dbService.getWorkouts();
    allWorkouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setWorkouts(allWorkouts);
  }, []);
  const fetchDataForDate = reactExports.useCallback(async (dateObj) => {
    const dateStr = toLocalDateKey(dateObj);
    const dayWorkouts = await historyService.getWorkoutsForDate(dateObj);
    setSelectedWorkouts(dayWorkouts);
    const allNutrition = await dbService.getNutrientEntries();
    const dayNutrition = allNutrition.filter((entry) => {
      if (entry.date) return entry.date === dateStr;
      if (entry.timestamp) return toLocalDateKey(new Date(entry.timestamp)) === dateStr;
      return false;
    });
    setNutrientEntries(dayNutrition);
    const image = await dbService.getPumpImage(dateStr);
    setPumpImage(image);
    setLoggedRestDays(getLoggedRestDays());
  }, []);
  reactExports.useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        await loadAllWorkouts();
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, [loadAllWorkouts]);
  reactExports.useEffect(() => {
    fetchDataForDate(selectedDate);
    const handleDataChanged = () => {
      loadAllWorkouts();
      fetchDataForDate(selectedDate);
    };
    window.addEventListener("sculptr-data-changed", handleDataChanged);
    return () => window.removeEventListener("sculptr-data-changed", handleDataChanged);
  }, [selectedDate, loadAllWorkouts, fetchDataForDate]);
  const handleDateClick = (day) => {
    var _a;
    haptics.light();
    setSelectedDate(day);
    const element = (_a = scrollRef.current) == null ? void 0 : _a.querySelector(`[data-date="${day.toISOString()}"]`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  };
  const startEditingWorkout = (workout) => {
    haptics.light();
    setEditingWorkout(JSON.parse(JSON.stringify(workout)));
  };
  const handleSaveEditedWorkout = async () => {
    if (!editingWorkout) return;
    setIsSavingEdit(true);
    try {
      const sanitized = sanitizeWorkoutLog(editingWorkout);
      await dbService.saveWorkout(sanitized);
      setWorkouts((prev) => prev.map((w) => w.id === sanitized.id ? sanitized : w));
      setSelectedWorkouts((prev) => prev.map((w) => w.id === sanitized.id ? sanitized : w));
      setEditingWorkout(null);
      haptics.success();
      showToast("Workout updated", "success");
    } catch {
      showToast("Could not save workout changes", "error");
    } finally {
      setIsSavingEdit(false);
    }
  };
  const handleConfirmDeleteWorkout = async () => {
    if (!workoutToDelete || isDeletingWorkout) return;
    const targetId = workoutToDelete.id;
    setIsDeletingWorkout(true);
    try {
      await dbService.deleteWorkout(targetId);
      setWorkouts((prev) => prev.filter((w) => w.id !== targetId));
      setSelectedWorkouts((prev) => prev.filter((w) => w.id !== targetId));
      if (expandedWorkoutId === targetId) setExpandedWorkoutId(null);
      if ((editingWorkout == null ? void 0 : editingWorkout.id) === targetId) setEditingWorkout(null);
      if ((shareWorkout == null ? void 0 : shareWorkout.id) === targetId) setShareWorkout(null);
      setWorkoutToDelete(null);
      haptics.success();
      showToast("Workout deleted", "success");
    } catch {
      showToast("Could not delete workout", "error");
    } finally {
      setIsDeletingWorkout(false);
    }
  };
  const groupedWorkouts = reactExports.useMemo(() => {
    const groups = [];
    const map = /* @__PURE__ */ new Map();
    for (const w of workouts) {
      const d = new Date(w.date);
      const key = toLocalDateKey(d);
      const list = map.get(key);
      if (list) list.push(w);
      else {
        const next = [w];
        map.set(key, next);
        groups.push({ key, label: formatDateGroupLabel(d), items: next });
      }
    }
    return groups;
  }, [workouts]);
  const macroTotals = computeMacroTotals(nutrientEntries);
  const totalCalories = macroTotals.calories;
  const totalProtein = macroTotals.protein;
  const renderWorkoutCard = (workout) => {
    const isExpanded = expandedWorkoutId === workout.id;
    const isEditingThis = (editingWorkout == null ? void 0 : editingWorkout.id) === workout.id;
    const activeWorkout = isEditingThis && editingWorkout ? editingWorkout : workout;
    const metrics = getWorkoutMetrics(workout);
    const supersetLabels = getSupersetGroupLabels(activeWorkout.exercises);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "rounded-[16px] overflow-hidden bg-[#17181A] border border-[#26282C]",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setExpandedWorkoutId(isExpanded ? null : workout.id);
                if (isEditingThis && isExpanded) {
                  setEditingWorkout(null);
                }
              },
              "aria-expanded": isExpanded,
              className: "w-full p-4 text-left",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-start gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: format(new Date(workout.date || selectedDate), "HH:mm") }),
                      metrics.durationLabel && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: metrics.durationLabel })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] break-words leading-tight mt-0.5", children: workout.name || workout.type || "Workout" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right tabular-nums", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-none block", children: [
                        metrics.totalVolume.toLocaleString(),
                        " kg"
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block mt-0.5", children: "Total volume" })
                    ] }),
                    isExpanded ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 18, className: "text-[#9A9DA3] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 18, className: "text-[#9A9DA3] shrink-0" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 12, className: "shrink-0" }),
                    metrics.exerciseCount,
                    " ",
                    metrics.exerciseCount === 1 ? "exercise" : "exercises"
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                    metrics.setCount,
                    " ",
                    metrics.setCount === 1 ? "set" : "sets"
                  ] }),
                  metrics.rpe !== null && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#C87533] font-medium", children: [
                    "RPE ",
                    metrics.rpe
                  ] })
                ] })
              ]
            }
          ),
          isExpanded && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 border-t border-[#26282C] space-y-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Session details" }),
              !isEditingThis && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.light();
                      setShareWorkout(workout);
                    },
                    "aria-label": "Share workout summary",
                    className: "h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5 whitespace-nowrap",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Share2, { size: 16, className: "text-[#C87533]" }),
                      "Share"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => startEditingWorkout(workout),
                    "aria-label": "Edit notes and RPE",
                    className: "h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#C87533] inline-flex items-center gap-1.5 whitespace-nowrap",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 16 }),
                      "Edit notes & RPE"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.light();
                      setWorkoutToDelete(workout);
                    },
                    "aria-label": "Delete workout",
                    className: "h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533]/50 text-[0.9375rem] font-medium text-[#C87533] inline-flex items-center gap-1.5 whitespace-nowrap",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 16 }),
                      "Delete workout"
                    ]
                  }
                )
              ] })
            ] }),
            isEditingThis && editingWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "label",
                  {
                    htmlFor: `journal-workout-note-${workout.id}`,
                    className: "text-[0.75rem] font-medium text-[#9A9DA3]",
                    children: "Workout note"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                  (editingWorkout.notes || "").length,
                  "/",
                  WORKOUT_NOTE_MAX_LENGTH
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "textarea",
                {
                  id: `journal-workout-note-${workout.id}`,
                  rows: 2,
                  maxLength: WORKOUT_NOTE_MAX_LENGTH,
                  value: editingWorkout.notes || "",
                  onChange: (e) => setEditingWorkout({
                    ...editingWorkout,
                    notes: e.target.value.slice(0, WORKOUT_NOTE_MAX_LENGTH)
                  }),
                  placeholder: "Add session note (sleep, energy, pacing...)",
                  className: "w-full p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.8125rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] resize-none"
                }
              )
            ] }) : workout.notes && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 text-[0.8125rem] text-[#9A9DA3]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(StickyNote, { size: 14, className: "text-[#C87533] shrink-0 mt-0.5" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#F2F2F0] break-words leading-relaxed", children: workout.notes })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C] border-t border-[#26282C]", children: activeWorkout.exercises.map((ex, i) => {
              const groupLabel = ex.supersetGroupId ? supersetLabels[ex.supersetGroupId] : void 0;
              const validSets = filterValidLoggedSets(ex.sets);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: cn(
                    "py-3 last:pb-0 space-y-2",
                    groupLabel && "pl-3 border-l-[3px] border-l-[#C87533]"
                  ),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        groupLabel && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-block text-[0.75rem] font-semibold text-[#C87533] mb-0.5", children: groupLabel }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight break-words", children: resolveExerciseName(ex.exerciseId, ex.exerciseName) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                          "Target: ",
                          ex.targetWeight,
                          " kg × ",
                          ex.targetReps
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] font-semibold text-[#C87533] tabular-nums shrink-0", children: [
                        validSets.length,
                        " ",
                        validSets.length === 1 ? "set" : "sets"
                      ] })
                    ] }),
                    isEditingThis && editingWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "text",
                        maxLength: EXERCISE_NOTE_MAX_LENGTH,
                        value: ex.notes || "",
                        onChange: (e) => {
                          const next = [...editingWorkout.exercises];
                          next[i] = {
                            ...next[i],
                            notes: e.target.value.slice(0, EXERCISE_NOTE_MAX_LENGTH)
                          };
                          setEditingWorkout({ ...editingWorkout, exercises: next });
                        },
                        "aria-label": `Note for ${resolveExerciseName(ex.exerciseId, ex.exerciseName)}`,
                        placeholder: "Exercise note (optional, max 300 chars)",
                        className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3]"
                      }
                    ) }) : ex.notes && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] break-words", children: ex.notes }),
                    validSets.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: validSets.map((s, sIdx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#9A9DA3]", children: [
                        "Set ",
                        sIdx + 1,
                        ":",
                        " ",
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#F2F2F0] font-medium", children: [
                          s.weight,
                          " kg × ",
                          s.reps
                        ] })
                      ] }),
                      isEditingThis && editingWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "select",
                        {
                          "aria-label": `RPE for Set ${sIdx + 1}`,
                          value: typeof s.rpe === "number" ? String(s.rpe) : "",
                          onChange: (e) => {
                            const val = normalizeRpe(e.target.value);
                            const nextExercises = [...editingWorkout.exercises];
                            const nextSets = [...nextExercises[i].sets];
                            nextSets[sIdx] = { ...nextSets[sIdx], rpe: val };
                            nextExercises[i] = { ...nextExercises[i], sets: nextSets };
                            setEditingWorkout({ ...editingWorkout, exercises: nextExercises });
                          },
                          className: "h-[48px] min-w-[84px] px-2.5 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#C87533] focus:border-[#C87533] focus:outline-none",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: "No RPE" }),
                            RPE_VALUES.map((val) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: String(val), children: [
                              "RPE ",
                              val
                            ] }, val))
                          ]
                        }
                      ) : typeof s.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: [
                        "RPE ",
                        s.rpe
                      ] })
                    ] }, sIdx)) })
                  ]
                },
                `${ex.exerciseId}-${i}`
              );
            }) }),
            isEditingThis && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3 pt-1", children: [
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
            ] })
          ] })
        ]
      },
      workout.id
    );
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(UI_TOKENS.pageShell, "no-scrollbar"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] font-normal text-[#9A9DA3] tabular-nums", children: [
        workouts.length,
        " ",
        workouts.length === 1 ? "workout" : "workouts",
        " saved"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "tablist",
          "aria-label": "History view",
          className: "p-0.5 rounded-full bg-[#17181A] border border-[#26282C] inline-flex items-center shrink-0",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                role: "tab",
                "aria-selected": viewMode === "day",
                onClick: () => {
                  haptics.light();
                  setViewMode("day");
                },
                className: cn(
                  "min-h-[44px] min-w-[50px] px-3.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center",
                  viewMode === "day" ? "bg-[#C87533] text-[#0E0F10]" : "bg-transparent text-[#9A9DA3] hover:text-[#F2F2F0]"
                ),
                children: "Day"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                role: "tab",
                "aria-selected": viewMode === "all",
                onClick: () => {
                  haptics.light();
                  setViewMode("all");
                },
                className: cn(
                  "min-h-[44px] min-w-[50px] px-3.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center",
                  viewMode === "all" ? "bg-[#C87533] text-[#0E0F10]" : "bg-transparent text-[#9A9DA3] hover:text-[#F2F2F0]"
                ),
                children: "All"
              }
            )
          ]
        }
      )
    ] }),
    viewMode === "all" ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[72px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[72px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" })
    ] }) : groupedWorkouts.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col items-center text-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 18, className: "text-[#9A9DA3]" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "No workouts yet" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Finish a session to see your history, volume, and notes here." })
      ] }),
      onTabChange && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.medium();
            onTabChange("training");
          },
          className: "h-[48px] px-5 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center gap-2",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 14, fill: "currentColor" }),
            "Start a workout"
          ]
        }
      )
    ] }) : groupedWorkouts.map((group, gIdx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: gIdx, className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-0.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold text-[#9A9DA3] uppercase tracking-[0.04em]", children: group.label }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
          group.items.length,
          " ",
          group.items.length === 1 ? "session" : "sessions"
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: group.items.map(renderWorkoutCard) })
    ] }, group.key)) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { delay: 0, className: "bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: format(viewDate, "MMMM yyyy") }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  setViewDate(subMonths(viewDate));
                },
                "aria-label": "Previous month",
                className: "w-[44px] h-[44px] flex items-center justify-center bg-[#0E0F10] border border-[#26282C] rounded-full text-[#9A9DA3] hover:text-[#F2F2F0]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "rotate-90", size: 16 })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  setViewDate(addMonths(viewDate, 1));
                },
                "aria-label": "Next month",
                className: "w-[44px] h-[44px] flex items-center justify-center bg-[#0E0F10] border border-[#26282C] rounded-full text-[#9A9DA3] hover:text-[#F2F2F0]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { className: "rotate-90", size: 16 })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-7 gap-0 sm:gap-1 text-center", children: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((wd) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: wd }, wd)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { ref: scrollRef, className: "grid grid-cols-7 gap-0 sm:gap-1", children: [
          Array.from({ length: startDayOffset }).map((_, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-[44px]", "aria-hidden": "true" }, `pad-${idx}`)),
          timelineDays.map((day, i) => {
            const isSelected = isSameDay(day, selectedDate);
            const hasWorkout = workouts.some((w) => isSameDay(new Date(w.date), day));
            const dayKey = toLocalDateKey(day);
            const isRestLogged = !hasWorkout && loggedRestDays.includes(dayKey);
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-date": day.toISOString(),
                onClick: () => handleDateClick(day),
                className: cn(
                  "min-w-[44px] min-h-[44px] w-full flex flex-col items-center justify-center gap-1 transition-colors rounded-[12px]",
                  isSelected ? "bg-[#C87533] text-[#0E0F10]" : "bg-transparent text-[#9A9DA3] hover:bg-[#0E0F10] hover:text-[#F2F2F0]"
                ),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold tabular-nums leading-none", children: format(day, "d") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-1 flex items-center", children: [
                    hasWorkout && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("w-2 h-1 rounded-full", isSelected ? "bg-[#0E0F10]" : "bg-[#C87533]") }),
                    isRestLogged && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("w-2 h-1 rounded-full", isSelected ? "bg-[#0E0F10]" : "bg-[#9A9DA3]") })
                  ] })
                ]
              },
              i
            );
          })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0]", children: formatDateGroupLabel(selectedDate) }),
          !isToday(selectedDate) && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                const today = /* @__PURE__ */ new Date();
                setSelectedDate(today);
                setViewDate(today);
              },
              className: "min-h-[44px] min-w-[44px] px-2 text-[0.75rem] font-medium text-[#C87533] bg-transparent inline-flex items-center justify-center",
              children: "Jump to today"
            }
          )
        ] }),
        isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[72px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" }) : (() => {
          const selectedKey = toLocalDateKey(selectedDate);
          const isRestLogged = loggedRestDays.includes(selectedKey);
          if (selectedWorkouts.length === 0 && isRestLogged) {
            return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 rounded-[16px] bg-[#17181A] border border-[#26282C] flex items-center justify-between gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16, className: "text-[#C87533]" }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight", children: "Rest day" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block", children: "Recovery logged · streak preserved" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.light();
                    setLoggedRestDays(setLoggedRestDay(selectedKey, false));
                  },
                  className: cn(
                    "h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] shrink-0 inline-flex items-center justify-center",
                    UI_TOKENS.hitY
                  ),
                  children: "Unmark"
                }
              )
            ] });
          }
          if (selectedWorkouts.length === 0 && nutrientEntries.length === 0 && !pumpImage) {
            return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 bg-[#17181A] border border-[#26282C] rounded-[16px] space-y-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 16, className: "text-[#9A9DA3]" }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] block leading-tight", children: "No entries logged" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block", children: "Log a workout or mark recovery" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.medium();
                      setLoggedRestDays(setLoggedRestDay(selectedKey, true));
                    },
                    className: cn(
                      "h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#9A9DA3] hover:text-[#F2F2F0] shrink-0 inline-flex items-center justify-center",
                      UI_TOKENS.hitY
                    ),
                    children: "Rest day"
                  }
                )
              ] }),
              onTabChange && isToday(selectedDate) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.medium();
                    onTabChange("training");
                  },
                  className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center gap-2",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 14, fill: "currentColor" }),
                    "Start a workout"
                  ]
                }
              )
            ] });
          }
          return null;
        })(),
        selectedWorkouts.map((w, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { index: idx, children: renderWorkoutCard(w) }, w.id)),
        (nutrientEntries.length > 0 || totalCalories > 0 || totalProtein > 0) && /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { delay: 0, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-5 divide-x divide-[#26282C] text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 px-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block", children: "kcal" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums", children: Math.round(totalCalories) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 px-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block", children: "Protein" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-semibold text-[#C87533] tabular-nums", children: [
              Math.round(totalProtein),
              "g"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 px-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block", children: "Carbs" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums", children: macroTotals.carbs.total === null ? "—" : `${macroTotals.carbs.total}g` })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 px-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block", children: "Fat" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums", children: macroTotals.fat.total === null ? "—" : `${macroTotals.fat.total}g` })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 px-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block", children: "Fibre" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums", children: macroTotals.fibre.total === null ? "—" : `${macroTotals.fibre.total}g` })
          ] })
        ] }) }),
        nutrientEntries.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-[0.75rem] font-medium text-[#9A9DA3] px-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Coffee, { size: 13 }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
              "Logged food (",
              nutrientEntries.length,
              ")"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: nutrientEntries.map((entry, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Reveal,
            {
              index: i,
              className: "min-h-[56px] max-h-[64px] py-2 px-4 flex justify-between items-center gap-3",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate block", children: entry.foodName }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] text-[#9A9DA3] leading-tight mt-0.5 tabular-nums truncate", children: [
                    entry.quantity ? `${entry.quantity} · ` : "",
                    "C ",
                    typeof entry.carbs === "number" ? `${entry.carbs}g` : "—",
                    " · F",
                    " ",
                    typeof entry.fat === "number" ? `${entry.fat}g` : "—",
                    " · Fib",
                    " ",
                    typeof entry.fibre === "number" ? `${entry.fibre}g` : "—"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-end shrink-0 tabular-nums text-[0.75rem] leading-tight", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#C87533] font-semibold text-[0.8125rem]", children: [
                    entry.protein,
                    "g P"
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#9A9DA3] mt-0.5", children: [
                    entry.calories,
                    " kcal"
                  ] })
                ] })
              ]
            },
            entry.id || i
          )) })
        ] }),
        pumpImage && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block px-0.5", children: "Check-in photo" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative overflow-hidden rounded-[16px] border border-[#26282C] aspect-[4/5] bg-[#17181A]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: pumpImage,
              alt: "Check-in photo",
              loading: "lazy",
              decoding: "async",
              className: "w-full h-full object-cover",
              referrerPolicy: "no-referrer"
            }
          ) })
        ] })
      ] })
    ] }),
    shareWorkout && /* @__PURE__ */ jsxRuntimeExports.jsx(ShareWorkoutModal, { workout: shareWorkout, onClose: () => setShareWorkout(null) }),
    workoutToDelete && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        role: "alertdialog",
        "aria-modal": "true",
        "aria-labelledby": "delete-workout-title",
        "aria-describedby": "delete-workout-desc",
        className: "fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center p-4 animate-backdrop-fade",
        onClick: () => {
          if (!isDeletingWorkout) setWorkoutToDelete(null);
        },
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 animate-sheet-slide-up",
            onClick: (e) => e.stopPropagation(),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle, "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "h3",
                  {
                    id: "delete-workout-title",
                    className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]",
                    children: "Delete this workout?"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: "delete-workout-desc", className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "This removes it from logs, Home recent, muscle status and progress." })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    disabled: isDeletingWorkout,
                    onClick: () => setWorkoutToDelete(null),
                    className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] disabled:opacity-40",
                    children: "Cancel"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    disabled: isDeletingWorkout,
                    onClick: handleConfirmDeleteWorkout,
                    className: "h-[48px] rounded-[12px] bg-[#C87533] text-[0.9375rem] font-semibold text-[#0E0F10] disabled:opacity-40",
                    children: isDeletingWorkout ? "Deleting..." : "Delete"
                  }
                )
              ] })
            ]
          }
        )
      }
    )
  ] });
};
export {
  JournalTab
};
