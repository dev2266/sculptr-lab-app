import { r as reactExports, c as React, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { analyticsService } from "./analyticsService-CE-hAo9s.js";
import { l as getAllExercises, h as haptics, R as Reveal, f as cn, d as dbService, U as UI_TOKENS } from "./index-Cv-0MUm5.js";
import { E as EXERCISE_MEDIA } from "./exerciseMedia-D8wlgDii.js";
import { f as findBestPBSource, d as buildProgressSetPBSource, M as MetricSourceSheet } from "./MetricSourceSheet-CSqP6lI5.js";
import { a3 as ArrowLeft, I as Info, c as TrendingUp, J as Star, p as Search, D as Dumbbell, m as ChevronRight } from "./vendor-icons-VTX4UHP2.js";
import { R as ResponsiveContainer, L as LineChart, C as CartesianGrid, X as XAxis, Y as YAxis, T as Tooltip, a as Line } from "./vendor-charts-DTtWzPml.js";
import "./vendor-capacitor-ashYXjaP.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-motion-GsQo6U4H.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
const ProgressTab = ({ onTabChange }) => {
  const [search, setSearch] = reactExports.useState("");
  const [selectedExercise, setSelectedExercise] = reactExports.useState(null);
  const [stats, setStats] = reactExports.useState(null);
  const [history, setHistory] = reactExports.useState([]);
  const [selectedHistoryDate, setSelectedHistoryDate] = reactExports.useState(null);
  const [allExercises, setAllExercises] = reactExports.useState(() => getAllExercises());
  const [allStats, setAllStats] = reactExports.useState({});
  const [allWorkouts, setAllWorkouts] = reactExports.useState([]);
  const [activeSource, setActiveSource] = reactExports.useState(null);
  const [statsLoaded, setStatsLoaded] = reactExports.useState(false);
  const [showAllEmpty, setShowAllEmpty] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const loadAllStats = async () => {
      const [customList, workouts] = await Promise.all([
        dbService.getCustomExercises(),
        dbService.getWorkouts()
      ]);
      const catalog = getAllExercises(customList);
      setAllExercises(catalog);
      setAllWorkouts(workouts);
      const statsMap = await analyticsService.getAllExerciseStats();
      setAllStats(statsMap);
      setStatsLoaded(true);
      if (selectedExercise) {
        const refreshed = catalog.find((e) => e.id === selectedExercise.id);
        if (refreshed && refreshed.name !== selectedExercise.name) {
          setSelectedExercise(refreshed);
        }
        const [s, h] = await Promise.all([
          analyticsService.getExerciseStats(selectedExercise.id),
          analyticsService.getExerciseHistory(selectedExercise.id)
        ]);
        setStats(s);
        setHistory(h);
      }
    };
    loadAllStats();
    window.addEventListener("sculptr-data-changed", loadAllStats);
    return () => window.removeEventListener("sculptr-data-changed", loadAllStats);
  }, [selectedExercise]);
  const handleSelectExercise = async (exercise) => {
    setSelectedExercise(exercise);
    const s = await analyticsService.getExerciseStats(exercise.id);
    const h = await analyticsService.getExerciseHistory(exercise.id);
    setStats(s);
    setHistory(h);
    if (h.length > 0) {
      setSelectedHistoryDate(new Date(h[0].timestamp).toDateString());
    } else {
      setSelectedHistoryDate(null);
    }
  };
  const filteredExercises = allExercises.filter(
    (e) => {
      var _a;
      return e.name.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase()) || ((_a = e.primaryMuscles) == null ? void 0 : _a.some((m) => m.toLowerCase().includes(search.toLowerCase()))) || e.equipment.toLowerCase().includes(search.toLowerCase());
    }
  ).sort((a, b) => a.name.localeCompare(b.name));
  const pbMap = {};
  history.forEach((set) => {
    if (!pbMap[set.reps] || set.weight > pbMap[set.reps]) {
      pbMap[set.reps] = set.weight;
    }
  });
  const filteredHistory = selectedHistoryDate ? history.filter((s) => new Date(s.timestamp).toDateString() === selectedHistoryDate) : history;
  const dailyChartData = React.useMemo(() => {
    if (history.length === 0) return [];
    const byDate = /* @__PURE__ */ new Map();
    [...history].reverse().forEach((s) => {
      const d = new Date(s.timestamp);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const existing = byDate.get(key);
      if (!existing || s.weight > existing.weight) {
        byDate.set(key, {
          label: d.toLocaleDateString([], { month: "short", day: "numeric" }),
          timestamp: s.timestamp,
          weight: s.weight
        });
      }
    });
    return Array.from(byDate.values());
  }, [history]);
  if (selectedExercise && stats) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(UI_TOKENS.pageShell, "no-scrollbar"), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setSelectedExercise(null),
            className: "inline-flex items-center gap-1.5 h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { size: 18 }),
              " Back"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] leading-tight", children: selectedExercise.category }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate", children: selectedExercise.name })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#26282C] pb-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-medium text-[#9A9DA3]", children: "Total volume" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold tabular-nums text-[#C87533] leading-tight", children: stats.totalSets > 0 ? `${stats.totalVolume} kg` : "—" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-4 gap-2", children: [
          {
            label: "1RM",
            value: stats.totalSets > 0 && stats.est1RM > 0 ? `${stats.est1RM} kg` : "—",
            note: stats.totalSets > 0 && stats.est1RM > 0 && stats.est1RMUnreliable ? "estimate unreliable" : null,
            isPb: false
          },
          {
            label: "Max",
            value: stats.totalSets > 0 && stats.maxWeight > 0 ? `${stats.maxWeight} kg` : "—",
            note: null,
            isPb: true
          },
          { label: "Sets", value: stats.totalSets > 0 ? stats.totalSets : "—", note: null, isPb: false },
          { label: "Reps", value: stats.totalSets > 0 ? stats.totalReps : "—", note: null, isPb: false }
        ].map(
          (stat) => stat.isPb ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setActiveSource(findBestPBSource(allWorkouts, selectedExercise.id, selectedExercise.name));
              },
              "aria-label": `View source for ${selectedExercise.name} max PB`,
              className: "flex flex-col items-center text-center min-w-0 min-h-[44px] justify-center rounded-[12px] hover:bg-[#0E0F10]/60 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] mb-0.5 inline-flex items-center gap-0.5", children: [
                  stat.label,
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 11, className: "text-[#C87533] shrink-0", "aria-hidden": "true" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold tabular-nums break-words w-full leading-tight text-[#F2F2F0]", children: stat.value })
              ]
            },
            stat.label
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center text-center min-w-0 justify-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] mb-0.5", children: stat.label }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold tabular-nums break-words w-full leading-tight text-[#F2F2F0]", children: stat.value }),
            stat.note && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#C87533] leading-tight mt-0.5", children: stat.note })
          ] }, stat.label)
        ) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "div", delay: 40, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-medium text-[#9A9DA3]", children: "Weight progression (kg)" }),
        dailyChartData.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-[240px] py-3 flex flex-col items-center justify-center text-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 20, className: "text-[#C87533]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "No chart data yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3] max-w-xs", children: [
            "Log working sets for ",
            selectedExercise.name,
            " in Train to plot your trend."
          ] }),
          onTabChange && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.medium();
                onTabChange("training");
              },
              className: "h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center mt-1",
              children: "Start a workout"
            }
          )
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-52 w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(LineChart, { data: dailyChartData, margin: { top: 8, right: 12, left: 0, bottom: 4 }, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#26282C", vertical: false }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            XAxis,
            {
              dataKey: "label",
              fontSize: 11,
              axisLine: false,
              tickLine: false,
              padding: { left: 12, right: 12 },
              minTickGap: 24,
              tick: { fill: "#9A9DA3", fontWeight: 500 }
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            YAxis,
            {
              fontSize: 11,
              axisLine: false,
              tickLine: false,
              domain: ["auto", "auto"],
              tick: { fill: "#9A9DA3", fontWeight: 500 },
              width: 44
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Tooltip,
            {
              contentStyle: {
                backgroundColor: "#17181A",
                border: "1px solid #26282C",
                borderRadius: "12px"
              },
              itemStyle: { color: "#C87533", fontSize: "0.8125rem", fontWeight: 600 },
              labelStyle: { color: "#9A9DA3", fontSize: "0.6875rem", marginBottom: "2px" },
              formatter: (val) => [`${val} kg`, "Max weight"]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Line,
            {
              type: "monotone",
              dataKey: "weight",
              stroke: "#C87533",
              strokeWidth: 2,
              dot: { r: 4, fill: "#C87533", strokeWidth: 0 },
              activeDot: { r: 5, fill: "#C87533", stroke: "#17181A", strokeWidth: 2 },
              isAnimationActive: false
            }
          )
        ] }) }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-medium text-[#9A9DA3]", children: "Session history" }),
        history.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-[240px] rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 text-center space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Log a set in Train to start tracking history." }),
          onTabChange && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.medium();
                onTabChange("training");
              },
              className: "h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center",
              children: "Start a workout"
            }
          )
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: Array.from(new Set(history.map((s) => new Date(s.timestamp).toDateString()))).map((dateStr, i) => {
            const date = new Date(dateStr);
            const isSelected = selectedHistoryDate === dateStr;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  setSelectedHistoryDate(dateStr);
                  haptics.light();
                },
                className: cn(
                  "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] border flex flex-row items-center justify-center gap-1.5 snap-start transition-colors font-medium",
                  UI_TOKENS.hitY,
                  isSelected ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#17181A] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                ),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium", children: date.toLocaleDateString("en-US", { weekday: "short" }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold tabular-nums leading-tight", children: date.getDate() })
                ]
              },
              i
            );
          }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C]", children: filteredHistory.map((set, i) => {
            const isPB = set.weight >= pbMap[set.reps];
            const setDateKey = new Date(set.timestamp).toDateString();
            const matchingWorkout = allWorkouts.find(
              (w) => new Date(w.date).toDateString() === setDateKey && (w.exercises || []).some((e) => e.exerciseId === selectedExercise.id)
            ) || null;
            return /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { index: i, children: isPB ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  setActiveSource(
                    buildProgressSetPBSource({
                      set,
                      exerciseName: selectedExercise.name,
                      workout: matchingWorkout
                    })
                  );
                },
                "aria-label": `View source for ${set.weight} kg × ${set.reps} rep PB`,
                className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex justify-between items-center text-left hover:bg-[#0E0F10]/60 transition-colors",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "text-[#C87533] shrink-0", size: 14, fill: "currentColor", "aria-hidden": "true" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]", children: [
                      set.weight,
                      " kg ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3] font-normal", children: "×" }),
                      " ",
                      set.reps
                    ] }),
                    typeof set.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: [
                      "RPE ",
                      set.rpe
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] text-[#9A9DA3] tabular-nums inline-flex items-center gap-1", children: [
                    new Date(set.timestamp).toLocaleDateString(),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12, className: "text-[#C87533] shrink-0", "aria-hidden": "true" })
                  ] })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[56px] max-h-[64px] px-4 py-2 flex justify-between items-center", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]", children: [
                  set.weight,
                  " kg ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3] font-normal", children: "×" }),
                  " ",
                  set.reps
                ] }),
                typeof set.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: [
                  "RPE ",
                  set.rpe
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] tabular-nums", children: new Date(set.timestamp).toLocaleDateString() })
            ] }) }, i);
          }) })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(MetricSourceSheet, { source: activeSource, onClose: () => setActiveSource(null) })
    ] });
  }
  const hasAnyData = Object.values(allStats).some((s) => s && (s.totalSets > 0 || s.totalVolume > 0));
  const exercisesWithData = filteredExercises.filter(
    (e) => {
      var _a, _b;
      return (((_a = allStats[e.id]) == null ? void 0 : _a.totalSets) || 0) > 0 || (((_b = allStats[e.id]) == null ? void 0 : _b.totalVolume) || 0) > 0;
    }
  );
  const listToShow = search.trim() || showAllEmpty ? filteredExercises : exercisesWithData;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(UI_TOKENS.pageShell, "no-scrollbar"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-between gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-normal text-[#9A9DA3]", children: "Training trends & estimated 1RM" }) }),
    statsLoaded && !hasAnyData && !search.trim() && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-[240px] rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3 overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 20, className: "text-[#C87533]" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight", children: "No progress data yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: [
            "Log a set in ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-medium", children: "Train" }),
            " to track volume, 1RM, and trends."
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              onTabChange == null ? void 0 : onTabChange("training");
            },
            className: "h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center whitespace-nowrap flex-1",
            children: "Start a workout"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setShowAllEmpty((prev) => !prev);
            },
            className: "h-[48px] px-4 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium inline-flex items-center justify-center whitespace-nowrap",
            children: showAllEmpty ? "Hide list" : `Browse (${allExercises.length})`
          }
        )
      ] })
    ] }),
    (hasAnyData || showAllEmpty || search.trim()) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#C87533]", size: 16 }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "text",
            placeholder: "Search exercises",
            className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] pl-10 pr-4 focus:outline-none focus:border-[#C87533] text-[0.9375rem] placeholder:text-[#9A9DA3]",
            value: search,
            onChange: (e) => setSearch(e.target.value)
          }
        )
      ] }),
      hasAnyData && !search.trim() && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setShowAllEmpty(false);
            },
            className: cn(
              "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors inline-flex items-center justify-center snap-start",
              UI_TOKENS.hitY,
              !showAllEmpty ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#17181A] border-[#26282C] text-[#9A9DA3]"
            ),
            children: [
              "Logged (",
              exercisesWithData.length,
              ")"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setShowAllEmpty(true);
            },
            className: cn(
              "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors inline-flex items-center justify-center snap-start",
              UI_TOKENS.hitY,
              showAllEmpty ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#17181A] border-[#26282C] text-[#9A9DA3]"
            ),
            children: [
              "All (",
              allExercises.length,
              ")"
            ]
          }
        )
      ] })
    ] }),
    !statsLoaded ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] animate-pulse" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[32px] w-24 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[32px] w-20 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [1, 2, 3, 4, 5, 6].map((idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[60px] px-3 flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[44px] h-[44px] rounded-[12px] bg-[#26282C] animate-pulse shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-1.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-32 rounded bg-[#26282C] animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-20 rounded bg-[#26282C] animate-pulse" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 shrink-0 flex flex-col items-end", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-14 rounded bg-[#26282C] animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 w-16 rounded bg-[#26282C] animate-pulse" })
        ] })
      ] }, idx)) })
    ] }) : listToShow.length === 0 ? search.trim() ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 text-center space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "No exercises found" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Try a different name or muscle group." })
    ] }) : null : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: listToShow.map((exercise, idx) => {
      var _a;
      const exStats = allStats[exercise.id];
      const thumbSrc = (_a = EXERCISE_MEDIA[exercise.id]) == null ? void 0 : _a.muscleImage;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { index: idx, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            handleSelectExercise(exercise);
          },
          className: "w-full min-h-[56px] max-h-[64px] py-2 flex justify-between items-center px-4 hover:bg-[#0E0F10]/60 transition-colors text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1 pr-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[44px] h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-hidden shrink-0 flex items-center justify-center", children: thumbSrc ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: thumbSrc, alt: "", className: "w-full h-full object-cover", loading: "lazy", decoding: "async" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 20, className: "text-[#9A9DA3]" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: exercise.name }),
                  exercise.isCustom && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533] shrink-0", children: "Custom" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] leading-tight mt-0.5 truncate", children: exercise.category })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-col items-end tabular-nums", children: ((exStats == null ? void 0 : exStats.totalSets) || 0) > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight", children: [
                  exStats.totalVolume,
                  " kg"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: [
                  "Est. 1RM ",
                  exStats.est1RM > 0 ? `${exStats.est1RM} kg` : "—"
                ] }),
                exStats.est1RM > 0 && exStats.est1RMUnreliable && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#C87533] leading-tight", children: "estimate unreliable" })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#9A9DA3] leading-tight", children: "—" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: "No data" })
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 18, className: "text-[#9A9DA3]" })
            ] })
          ]
        }
      ) }, exercise.id);
    }) })
  ] });
};
export {
  ProgressTab
};
