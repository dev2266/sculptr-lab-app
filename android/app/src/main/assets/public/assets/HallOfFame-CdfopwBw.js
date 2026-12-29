import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { U as UI_TOKENS, f as cn, R as Reveal, h as haptics, V as getExerciseById, d as dbService, t as toLocalDateKey, m as getStoredActivePlan, o as getLoggedRestDays, A as initDB, z as filterValidLoggedSets, K as parseValidSetWeight } from "./index-Cv-0MUm5.js";
import { deriveGlobalVaultStats, computeTrainingStreak } from "./analyticsService-CE-hAo9s.js";
import { a as buildVaultPointsSource, f as findBestPBSource, M as MetricSourceSheet } from "./MetricSourceSheet-CSqP6lI5.js";
import { I as Info, Z as Zap, c as TrendingUp, E as ShieldCheck, e as Trophy, G as Award, J as Star } from "./vendor-icons-VTX4UHP2.js";
import "./vendor-capacitor-ashYXjaP.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-motion-GsQo6U4H.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
const HallOfFame = () => {
  var _a, _b, _c;
  const [isLoading, setIsLoading] = reactExports.useState(true);
  const [pbs, setPbs] = reactExports.useState({});
  const [milestones, setMilestones] = reactExports.useState([]);
  const [stats, setStats] = reactExports.useState({
    workoutCount: 0,
    growthScore: 0,
    vaultTier: "No data",
    progressPct: 0,
    streak: 0,
    totalVolume: 0,
    bodyWeight: null
  });
  const [evolutionData, setEvolutionData] = reactExports.useState([]);
  const [latestPumpImage, setLatestPumpImage] = reactExports.useState(null);
  const [allWorkouts, setAllWorkouts] = reactExports.useState([]);
  const [activeSource, setActiveSource] = reactExports.useState(null);
  reactExports.useEffect(() => {
    const loadData = async () => {
      const workouts = await dbService.getWorkouts();
      setAllWorkouts(workouts);
      const sortedWorkouts = [...workouts].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      const vaultStats = deriveGlobalVaultStats(workouts);
      const pbMap = vaultStats.pbByExercise;
      setPbs(pbMap);
      const today = /* @__PURE__ */ new Date();
      for (let i = 0; i < 7; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = toLocalDateKey(checkDate);
        const img = await dbService.getPumpImage(dateStr);
        if (img) {
          setLatestPumpImage(img);
          break;
        }
      }
      const currentStreak = computeTrainingStreak(
        workouts,
        getLoggedRestDays(),
        getStoredActivePlan()
      );
      const allRecoveryRaw = await (await initDB()).getAll("recovery");
      const sortedDates = allRecoveryRaw.map((r) => String((r == null ? void 0 : r.date) || "")).filter(Boolean).sort((a, b) => b.localeCompare(a));
      let bw = null;
      for (const dateKey of sortedDates) {
        const rec = await dbService.getRecovery(dateKey);
        if (rec && Number.isFinite(rec.bodyWeightKg) && rec.bodyWeightKg > 0) {
          bw = rec.bodyWeightKg;
          break;
        }
      }
      setStats({
        workoutCount: vaultStats.workoutCount,
        growthScore: vaultStats.vaultPoints,
        vaultTier: vaultStats.vaultTier,
        progressPct: vaultStats.progressPct,
        streak: currentStreak,
        totalVolume: vaultStats.totalVolume,
        bodyWeight: bw
      });
      const benchByDate = /* @__PURE__ */ new Map();
      sortedWorkouts.forEach((w) => {
        const ex = w.exercises.find((e) => e.exerciseId === "bench-press");
        const validSets = ex ? filterValidLoggedSets(ex.sets) : [];
        if (validSets.length === 0) return;
        const maxWeight = Math.max(...validSets.map((s) => parseValidSetWeight(s.weight)));
        const d = new Date(w.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const existing = benchByDate.get(key);
        if (!existing || maxWeight > existing.weight) {
          benchByDate.set(key, { date: label, weight: maxWeight });
        }
      });
      setEvolutionData(Array.from(benchByDate.values()).slice(-6));
      const totalWeight = Object.values(pbMap).reduce((sum, pb) => sum + pb.weight, 0);
      setMilestones([
        {
          id: "first-step",
          title: "First workout",
          description: "Complete your first logged workout.",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 16 }),
          achieved: workouts.length >= 1,
          progress: Math.min(100, workouts.length / 1 * 100)
        },
        {
          id: "consistency",
          title: "10 workouts",
          description: "Complete 10 logged workouts.",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 16 }),
          achieved: workouts.length >= 10,
          progress: Math.min(100, workouts.length / 10 * 100)
        },
        {
          id: "strength",
          title: "500 kg PB total",
          description: "Reach 500 kg combined across all personal bests.",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { size: 16 }),
          achieved: totalWeight >= 500,
          progress: Math.min(100, totalWeight / 500 * 100)
        },
        {
          id: "streak-master",
          title: "5-day streak",
          description: "Stay active for 5 consecutive training windows.",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 16 }),
          achieved: currentStreak >= 5,
          progress: Math.min(100, currentStreak / 5 * 100)
        }
      ]);
      setIsLoading(false);
    };
    loadData();
    const onDataChanged = () => {
      loadData();
    };
    window.addEventListener("sculptr-data-changed", onDataChanged);
    return () => window.removeEventListener("sculptr-data-changed", onDataChanged);
  }, []);
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: UI_TOKENS.pageShell, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-40 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[28px] w-20 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse shrink-0" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-20 rounded bg-[#26282C] animate-pulse" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-28 rounded bg-[#26282C] animate-pulse" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-6 w-16 rounded bg-[#26282C] animate-pulse" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 w-full rounded-full bg-[#26282C] animate-pulse" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 divide-x divide-[#26282C]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-3 flex flex-col justify-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 w-16 rounded bg-[#26282C] animate-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-12 rounded bg-[#26282C] animate-pulse" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-3 flex flex-col justify-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 w-16 rounded bg-[#26282C] animate-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-12 rounded bg-[#26282C] animate-pulse" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [1, 2, 3, 4, 5].map((idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[60px] px-3 flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] rounded-[12px] bg-[#26282C] animate-pulse shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-1.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-28 rounded bg-[#26282C] animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 w-44 rounded bg-[#26282C] animate-pulse" })
        ] })
      ] }, idx)) })
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: UI_TOKENS.pageShell, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-normal text-[#9A9DA3] truncate", children: "Achievements & personal bests" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[32px] px-3 rounded-full bg-[#17181A] border border-[#26282C] flex items-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "span",
        {
          className: cn(
            "text-[0.8125rem] font-medium",
            stats.workoutCount === 0 ? "text-[#9A9DA3]" : "text-[#C87533]"
          ),
          children: stats.vaultTier
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: 0, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setActiveSource(
              buildVaultPointsSource({
                vaultPoints: stats.growthScore,
                vaultTier: stats.vaultTier,
                totalVolume: stats.totalVolume,
                workoutCount: stats.workoutCount,
                workouts: allWorkouts
              })
            );
          },
          "aria-label": "View Vault points formula and source",
          className: "w-full p-4 flex flex-col gap-2 text-left hover:bg-[#0E0F10]/40 transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline justify-between gap-2 w-full", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] inline-flex items-center gap-1", children: [
                  "Training index · Vault points",
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12, className: "text-[#C87533] shrink-0", "aria-hidden": "true" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight", children: "Progress score" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1 tabular-nums shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: cn(
                      "text-[1.375rem] font-semibold tracking-[-0.02em] leading-none",
                      stats.workoutCount === 0 ? "text-[#9A9DA3]" : "text-[#C87533]"
                    ),
                    children: stats.growthScore
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: "pts" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 w-full", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 flex-1 bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "h-full bg-[#C87533] rounded-full",
                  style: { width: `${stats.progressPct}%` }
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums shrink-0", children: stats.workoutCount === 0 ? "No data" : `${stats.progressPct}%` })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 divide-x divide-[#26282C]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Streak" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13, className: "text-[#C87533]" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1.5 tabular-nums", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-none", children: stats.streak }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: stats.workoutCount === 0 ? "No data" : "days" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Total volume" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 13, className: "text-[#9A9DA3]" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1.5 tabular-nums", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-none", children: stats.workoutCount === 0 ? "0" : (stats.totalVolume / 1e3).toFixed(1) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: stats.workoutCount === 0 ? "No data" : "tons" })
          ] })
        ] })
      ] })
    ] }),
    latestPumpImage && /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: 1, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden relative aspect-[16/9]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "img",
        {
          src: latestPumpImage,
          alt: "Latest check-in",
          loading: "lazy",
          decoding: "async",
          className: "w-full h-full object-cover",
          referrerPolicy: "no-referrer"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("absolute bottom-3 left-3", UI_TOKENS.glassBadge), children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "Latest check-in" }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: 2, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-4 pb-2 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Bench press history" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Last 6 sessions" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-[#26282C]", children: evolutionData.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 py-3 text-[0.8125rem] text-[#9A9DA3]", children: "Log Bench Press sessions to view progression." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C]", children: evolutionData.map((d, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3]", children: d.date }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
          d.weight,
          " kg"
        ] })
      ] }, i)) }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: 3, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-4 pb-2 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Strength benchmarks" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { size: 16, className: "text-[#9A9DA3]" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C] border-t border-[#26282C]", children: [
        { id: "bench-press", label: "Bench Press", pb: ((_a = pbs["bench-press"]) == null ? void 0 : _a.weight) || 0, targets: [1, 1.25, 1.5] },
        { id: "squat", label: "Squat", pb: ((_b = pbs["squat"]) == null ? void 0 : _b.weight) || 0, targets: [1.25, 1.5, 1.75] },
        { id: "deadlift", label: "Deadlift", pb: ((_c = pbs["deadlift"]) == null ? void 0 : _c.weight) || 0, targets: [1.5, 1.75, 2] }
      ].map((std) => {
        const hasBW = stats.bodyWeight !== null && stats.bodyWeight > 0;
        const currentRatio = hasBW ? std.pb / stats.bodyWeight : null;
        const progress = currentRatio !== null ? currentRatio / std.targets[2] * 100 : 0;
        const reachedTop = currentRatio !== null && currentRatio >= std.targets[2];
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setActiveSource(findBestPBSource(allWorkouts, std.id, std.label));
            },
            "aria-label": `View source for ${std.label} PB`,
            className: "w-full p-4 text-left hover:bg-[#0E0F10]/40 transition-colors",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-center mb-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("h5", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight inline-flex items-center gap-1.5", children: [
                    std.label,
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 13, className: "text-[#9A9DA3] shrink-0", "aria-hidden": "true" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] block", children: reachedTop ? "Top benchmark reached" : !hasBW ? "Log body weight on Body tab for ratio" : "Bodyweight ratio" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-end tabular-nums", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: cn(
                        "text-[0.9375rem] font-semibold leading-tight",
                        reachedTop ? "text-[#C87533]" : "text-[#F2F2F0]"
                      ),
                      children: std.pb > 0 ? `${std.pb.toFixed(0)} kg` : "No PB"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: currentRatio !== null ? `${currentRatio.toFixed(2)}× BW` : "—" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 w-full bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "h-full bg-[#C87533] rounded-full",
                  style: { width: `${Math.min(100, progress)}%` }
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-between mt-1.5", children: std.targets.map((t, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: cn(
                      "w-2 h-2 rounded-[2px]",
                      currentRatio !== null && currentRatio >= t ? "bg-[#C87533]" : "bg-[#26282C]"
                    )
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                  t,
                  "×"
                ] })
              ] }, idx)) })
            ]
          },
          std.id
        );
      }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: 4, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-4 pb-2 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Personal bests" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { size: 16, className: "text-[#9A9DA3]" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-[#26282C]", children: Object.keys(pbs).length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 py-3 text-[0.8125rem] text-[#9A9DA3]", children: "Complete workouts to record personal bests." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 divide-x divide-y divide-[#26282C]", children: Object.entries(pbs).slice(0, 4).map(([exId, pb]) => {
        const exercise = getExerciseById(exId);
        if (!exercise) return null;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setActiveSource(findBestPBSource(allWorkouts, exId, exercise.name));
            },
            "aria-label": `View source for ${exercise.name} personal best`,
            className: "p-4 flex flex-col gap-1 text-left hover:bg-[#0E0F10]/40 transition-colors",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-start gap-1 w-full", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] leading-tight break-words", children: exercise.name }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(Award, { size: 13, className: "text-[#C87533] shrink-0 mt-0.5", "aria-hidden": "true" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1 tabular-nums", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: pb.weight }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3]", children: "kg" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                pb.reps,
                " reps · Tap for source"
              ] })
            ]
          },
          exId
        );
      }) }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: 5, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-4 pb-2 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Milestones" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { size: 16, className: "text-[#9A9DA3]" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C] border-t border-[#26282C]", children: milestones.map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: cn(
              "w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0",
              m.achieved ? "bg-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3]"
            ),
            children: m.icon
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight break-words", children: m.title }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] tabular-nums shrink-0", children: [
              Math.round(m.progress),
              "%"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] leading-snug break-words", children: m.description }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 w-full bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "h-full bg-[#C87533] rounded-full",
              style: { width: `${m.progress}%` }
            }
          ) })
        ] })
      ] }, m.id)) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(MetricSourceSheet, { source: activeSource, onClose: () => setActiveSource(null) })
  ] });
};
export {
  HallOfFame
};
