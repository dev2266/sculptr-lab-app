import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { u as useToast, t as toLocalDateKey, ag as MEASUREMENT_SITES, f as cn, R as Reveal, h as haptics, U as UI_TOKENS, d as dbService, ah as validateMeasurementInput, a as useSettings, ai as useAuth, j as useTimer, aj as BACKUP_STORE_NAMES, ak as BACKUP_STORE_LABELS, al as DELETE_CONFIRM_TEXT, am as isDeleteConfirmationValid, an as computeBodyRecoveryScore, ao as getBackupFilename, ap as formatBackupCountsSummary, y as resolveExerciseName } from "./index-Cv-0MUm5.js";
import { E } from "./vendor-export-tDJVWJqf.js";
import { P as PumpMode } from "./PumpMode-B6-wK8yd.js";
import { F as Filesystem, E as Encoding, D as Directory, S as Share } from "./vendor-capacitor-ashYXjaP.js";
import { Q as Ruler, c as TrendingUp, V as Table, n as Pencil, o as Trash2, I as Info, W as Weight, Y as Moon, _ as Beef, v as Shield, x as Camera, X, $ as Cloud, m as ChevronRight, a0 as Upload, w as FileText, A as Activity } from "./vendor-icons-VTX4UHP2.js";
import { R as ResponsiveContainer, L as LineChart, C as CartesianGrid, X as XAxis, Y as YAxis, T as Tooltip, a as Line } from "./vendor-charts-DTtWzPml.js";
import { c as buildRecoveryScoreSource, M as MetricSourceSheet } from "./MetricSourceSheet-CSqP6lI5.js";
import { R as ReorderGroup, a as ReorderItem } from "./vendor-motion-GsQo6U4H.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
const BodyMeasurementsSection = () => {
  const { showToast } = useToast();
  const todayKey = toLocalDateKey(/* @__PURE__ */ new Date());
  const [entries, setEntries] = reactExports.useState([]);
  const [dateInput, setDateInput] = reactExports.useState(todayKey);
  const [values, setValues] = reactExports.useState({
    waist: "",
    chest: "",
    arms: "",
    thighs: "",
    neck: ""
  });
  const [editingEntry, setEditingEntry] = reactExports.useState(null);
  const [formError, setFormError] = reactExports.useState(null);
  const [fieldErrors, setFieldErrors] = reactExports.useState({});
  const [confirmDeleteId, setConfirmDeleteId] = reactExports.useState(null);
  const [selectedSite, setSelectedSite] = reactExports.useState("waist");
  const [showTableView, setShowTableView] = reactExports.useState(false);
  const loadMeasurements = async () => {
    const list = await dbService.getBodyMeasurements();
    setEntries(list);
  };
  reactExports.useEffect(() => {
    loadMeasurements();
    const handleSync = () => {
      loadMeasurements();
    };
    window.addEventListener("sculptr-data-changed", handleSync);
    return () => window.removeEventListener("sculptr-data-changed", handleSync);
  }, []);
  const resetForm = () => {
    setDateInput(toLocalDateKey(/* @__PURE__ */ new Date()));
    setValues({ waist: "", chest: "", arms: "", thighs: "", neck: "" });
    setEditingEntry(null);
    setFormError(null);
    setFieldErrors({});
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    const currentTodayKey = toLocalDateKey(/* @__PURE__ */ new Date());
    const result = validateMeasurementInput(
      {
        date: dateInput,
        waist: values.waist,
        chest: values.chest,
        arms: values.arms,
        thighs: values.thighs,
        neck: values.neck
      },
      currentTodayKey
    );
    if (!result.valid || !result.values) {
      setFormError(result.error || "Please check your measurement values.");
      setFieldErrors(result.fieldErrors || {});
      return;
    }
    const entry = {
      id: (editingEntry == null ? void 0 : editingEntry.id) || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...result.values,
      timestamp: (editingEntry == null ? void 0 : editingEntry.timestamp) || Date.now(),
      updatedAt: Date.now()
    };
    try {
      await dbService.saveBodyMeasurement(entry);
      await loadMeasurements();
      haptics.success();
      showToast(editingEntry ? "Measurement updated" : "Measurements saved", "success");
      resetForm();
    } catch {
      setFormError("Could not save measurement. Try again.");
    }
  };
  const startEdit = (entry) => {
    haptics.light();
    setEditingEntry(entry);
    setDateInput(entry.date);
    setValues({
      waist: typeof entry.waist === "number" ? String(entry.waist) : "",
      chest: typeof entry.chest === "number" ? String(entry.chest) : "",
      arms: typeof entry.arms === "number" ? String(entry.arms) : "",
      thighs: typeof entry.thighs === "number" ? String(entry.thighs) : "",
      neck: typeof entry.neck === "number" ? String(entry.neck) : ""
    });
    setFormError(null);
    setFieldErrors({});
  };
  const handleConfirmDelete = async (id) => {
    haptics.warning();
    await dbService.deleteBodyMeasurement(id);
    setConfirmDeleteId(null);
    if ((editingEntry == null ? void 0 : editingEntry.id) === id) {
      resetForm();
    }
    await loadMeasurements();
    showToast("Measurement deleted", "info");
  };
  const selectedSiteMeta = MEASUREMENT_SITES.find((s) => s.key === selectedSite) || MEASUREMENT_SITES[0];
  const chartData = reactExports.useMemo(() => {
    return [...entries].filter((entry) => typeof entry[selectedSite] === "number" && Number.isFinite(entry[selectedSite])).sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      return cmp !== 0 ? cmp : (a.timestamp || 0) - (b.timestamp || 0);
    }).map((entry) => ({
      id: entry.id,
      date: entry.date,
      shortDate: entry.date.slice(5),
      value: entry[selectedSite]
    }));
  }, [entries, selectedSite]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "w-full rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-start justify-between gap-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Ruler, { size: 18, className: "text-[#C87533]" }),
        "Body measurements"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] mt-0.5", children: "Track circumference in centimetres (cm)" })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, noValidate: true, className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "measurement-date", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: "Date" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            id: "measurement-date",
            type: "date",
            max: todayKey,
            value: dateInput,
            onChange: (e) => {
              setDateInput(e.target.value);
              setFormError(null);
              setFieldErrors((prev) => ({ ...prev, date: void 0 }));
            },
            className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
          }
        ),
        fieldErrors.date && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.75rem] text-[#C87533]", children: fieldErrors.date })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-3", children: MEASUREMENT_SITES.map((site) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: `measure-${site.key}`, className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: [
          site.label,
          " (cm)"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            id: `measure-${site.key}`,
            type: "text",
            inputMode: "decimal",
            placeholder: "— cm",
            value: values[site.key],
            onChange: (e) => {
              const nextVal = e.target.value;
              setValues((prev) => ({ ...prev, [site.key]: nextVal }));
              setFormError(null);
              setFieldErrors((prev) => ({ ...prev, [site.key]: void 0 }));
            },
            className: cn(
              "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#9A9DA3] focus:outline-none",
              fieldErrors[site.key] ? "border-[#C87533]" : "border-[#26282C] focus:border-[#C87533]"
            )
          }
        ),
        fieldErrors[site.key] && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.75rem] text-[#C87533]", children: fieldErrors[site.key] })
      ] }, site.key)) }),
      formError && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          role: "alert",
          className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] text-[0.8125rem] text-[#C87533]",
          children: formError
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("grid gap-3 pt-1", editingEntry ? "grid-cols-2" : "grid-cols-1"), children: [
        editingEntry && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: resetForm,
            className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]",
            children: "Cancel edit"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "submit",
            className: "h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold",
            children: editingEntry ? "Update measurement" : "Save measurement"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { delay: 0, className: "border-t border-[#26282C] pt-3 space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 16, className: "text-[#C87533]" }),
          "Trend (",
          selectedSiteMeta.label,
          ", cm)"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setShowTableView((prev) => !prev);
            },
            className: "h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center justify-center gap-1.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Table, { size: 14, className: "text-[#C87533]" }),
              showTableView ? "View chart" : "View table"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", role: "tablist", "aria-label": "Measurement site selector", children: MEASUREMENT_SITES.map((site) => {
        const active = selectedSite === site.key;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": active,
            onClick: () => {
              haptics.light();
              setSelectedSite(site.key);
            },
            className: cn(
              "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors inline-flex items-center justify-center snap-start",
              UI_TOKENS.hitY,
              active ? "bg-[#C87533] border-[#C87533] text-[#0E0F10] font-semibold" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
            ),
            children: site.label
          },
          site.key
        );
      }) }),
      chartData.length < 2 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-3 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: chartData.length === 0 ? "No data yet" : `Not enough ${selectedSiteMeta.label.toLowerCase()} data yet` }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3] mt-0.5", children: [
          "Log at least 2 entries for ",
          selectedSiteMeta.label,
          " to view its cm trend."
        ] })
      ] }) : showTableView ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-x-auto max-w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-left text-[0.8125rem]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "border-b border-[#26282C] text-[#9A9DA3]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-medium", children: "Date" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("th", { className: "py-2 px-3 font-medium text-right", children: [
            selectedSiteMeta.label,
            " (cm)"
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-[#26282C] tabular-nums", children: chartData.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-[#F2F2F0]", children: row.date }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2 px-3 text-right font-semibold text-[#C87533]", children: [
            row.value,
            " cm"
          ] })
        ] }, row.id)) })
      ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[200px] w-full rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-2.5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(LineChart, { data: chartData, margin: { top: 8, right: 12, left: 0, bottom: 4 }, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CartesianGrid, { stroke: "#26282C", strokeDasharray: "3 3" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          XAxis,
          {
            dataKey: "shortDate",
            stroke: "#9A9DA3",
            tick: { fill: "#9A9DA3", fontSize: 11 },
            tickLine: false
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          YAxis,
          {
            domain: ["auto", "auto"],
            stroke: "#9A9DA3",
            tick: { fill: "#9A9DA3", fontSize: 11 },
            tickLine: false,
            width: 48,
            unit: " cm"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Tooltip,
          {
            contentStyle: {
              backgroundColor: "#17181A",
              borderColor: "#26282C",
              borderRadius: "12px",
              color: "#F2F2F0",
              fontSize: "0.75rem"
            },
            labelStyle: { color: "#9A9DA3" },
            formatter: (value) => [`${value} cm`, selectedSiteMeta.label],
            labelFormatter: (label, payload) => {
              var _a, _b;
              return ((_b = (_a = payload == null ? void 0 : payload[0]) == null ? void 0 : _a.payload) == null ? void 0 : _b.date) || String(label);
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Line,
          {
            type: "monotone",
            dataKey: "value",
            stroke: "#C87533",
            strokeWidth: 2,
            dot: { r: 4, fill: "#C87533", stroke: "#0E0F10", strokeWidth: 1 },
            activeDot: { r: 6, fill: "#C87533" }
          }
        )
      ] }) }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-[#26282C] pt-3 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: [
        "History (",
        entries.length,
        ")"
      ] }),
      entries.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "No data — no body measurements logged yet." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C] border-t border-[#26282C]", children: entries.map((entry, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Reveal,
        {
          index: idx,
          className: "py-3 last:pb-0 space-y-2",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: entry.date }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => startEdit(entry),
                    "aria-label": `Edit measurement for ${entry.date}`,
                    className: "w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] flex items-center justify-center",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 18 })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setConfirmDeleteId(confirmDeleteId === entry.id ? null : entry.id),
                    "aria-label": `Delete measurement for ${entry.date}`,
                    className: "w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#C87533] flex items-center justify-center",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 18 })
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: MEASUREMENT_SITES.map((site) => {
              const val = entry[site.key];
              if (typeof val !== "number") return null;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "span",
                {
                  className: "px-2.5 py-1 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] tabular-nums text-[#F2F2F0]",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#9A9DA3]", children: [
                      site.label,
                      ": "
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-[#C87533]", children: [
                      val,
                      " cm"
                    ] })
                  ]
                },
                site.key
              );
            }) }),
            confirmDeleteId === entry.id && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#F2F2F0]", children: "Delete this measurement?" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setConfirmDeleteId(null),
                    className: "h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0] inline-flex items-center justify-center",
                    children: "Cancel"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleConfirmDelete(entry.id),
                    className: "h-[48px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center",
                    children: "Delete"
                  }
                )
              ] })
            ] })
          ]
        },
        entry.id
      )) })
    ] })
  ] });
};
const FoundationTab = () => {
  const { showToast } = useToast();
  const { settings } = useSettings();
  const [recoveryData, setRecoveryData] = reactExports.useState({
    weight: null,
    sleepHours: null,
    proteinGrams: null,
    date: toLocalDateKey(/* @__PURE__ */ new Date())
  });
  const [activeOverlay, setActiveOverlay] = reactExports.useState(null);
  const [showPumpMode, setShowPumpMode] = reactExports.useState(false);
  const [recoveryScore, setRecoveryScore] = reactExports.useState(null);
  const [latestWorkout, setLatestWorkout] = reactExports.useState(null);
  const [hoursSinceLastWorkout, setHoursSinceLastWorkout] = reactExports.useState(null);
  const [activeSource, setActiveSource] = reactExports.useState(null);
  const [showResetConfirm, setShowResetConfirm] = reactExports.useState(false);
  const { user, isGuest } = useAuth();
  const { stopTimer, stopWorkoutTimer } = useTimer();
  const { refreshSettings, resetSettingsLocal } = useSettings();
  const [deleteConfirmText, setDeleteConfirmText] = reactExports.useState("");
  const [pendingImport, setPendingImport] = reactExports.useState(null);
  const importFileRef = reactExports.useRef(null);
  const [localWeight, setLocalWeight] = reactExports.useState("");
  const [localSleep, setLocalSleep] = reactExports.useState("");
  const [localProtein, setLocalProtein] = reactExports.useState("");
  const [validationError, setValidationError] = reactExports.useState(null);
  const [isLoading, setIsLoading] = reactExports.useState(true);
  const [vaultItems, setVaultItems] = reactExports.useState(["backup", "import", "report", "reset"]);
  const handleReset = async () => {
    if (!isDeleteConfirmationValid(deleteConfirmText)) return;
    try {
      haptics.warning();
      await dbService.clearAllData();
      stopTimer();
      stopWorkoutTimer();
      resetSettingsLocal();
      setDeleteConfirmText("");
      setShowResetConfirm(false);
      await loadData();
      showToast(
        user && !isGuest ? "Local data deleted. Cloud copies in your Google account were not deleted." : "All local data deleted.",
        "success",
        5e3
      );
    } catch {
      showToast("Failed to clear local data", "error");
    }
  };
  const loadData = async () => {
    const today = toLocalDateKey(/* @__PURE__ */ new Date());
    const data = await dbService.getRecovery(today);
    const entries = await dbService.getNutrientEntries();
    const todayEntries = entries.filter((e) => {
      const entryDate = e.date || toLocalDateKey(new Date(e.timestamp));
      return entryDate === today;
    });
    const totalNutrientProtein = todayEntries.reduce((sum, e) => sum + e.protein, 0);
    const realWeight = data && Number.isFinite(data.bodyWeightKg) && data.bodyWeightKg > 0 ? data.bodyWeightKg : null;
    const realSleep = data && Number.isFinite(data.sleepHours) && data.sleepHours > 0 ? data.sleepHours : null;
    const rawProtein = totalNutrientProtein > 0 ? totalNutrientProtein : data && Number.isFinite(data.proteinGrams) && data.proteinGrams > 0 ? data.proteinGrams : null;
    setRecoveryData({
      weight: realWeight,
      sleepHours: realSleep,
      proteinGrams: rawProtein,
      date: (data == null ? void 0 : data.date) || today
    });
    const workouts = await dbService.getWorkouts();
    const sortedWorkouts = [...workouts].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const hoursSince = sortedWorkouts.length > 0 ? Math.max(0, (Date.now() - new Date(sortedWorkouts[0].date).getTime()) / (1e3 * 60 * 60)) : null;
    setLatestWorkout(sortedWorkouts[0] || null);
    setHoursSinceLastWorkout(hoursSince);
    const loggedSignalsCount = [realWeight, realSleep, rawProtein].filter((v) => v !== null).length;
    setRecoveryScore(
      computeBodyRecoveryScore({
        sleepHours: realSleep,
        proteinGrams: rawProtein,
        bodyWeightKg: realWeight,
        proteinPerKg: settings == null ? void 0 : settings.targetProteinPerKg,
        hoursSinceLastWorkout: hoursSince,
        loggedSignalsCount
      })
    );
    setIsLoading(false);
  };
  reactExports.useEffect(() => {
    loadData();
    const handleSync = () => {
      loadData();
    };
    window.addEventListener("sculptr-data-changed", handleSync);
    return () => window.removeEventListener("sculptr-data-changed", handleSync);
  }, [settings == null ? void 0 : settings.targetProteinPerKg]);
  reactExports.useEffect(() => {
    setLocalWeight(recoveryData.weight !== null ? recoveryData.weight.toString() : "");
  }, [recoveryData.weight]);
  reactExports.useEffect(() => {
    setLocalSleep(recoveryData.sleepHours !== null ? recoveryData.sleepHours.toString() : "");
  }, [recoveryData.sleepHours]);
  reactExports.useEffect(() => {
    setLocalProtein(recoveryData.proteinGrams !== null ? recoveryData.proteinGrams.toString() : "");
  }, [recoveryData.proteinGrams]);
  const blockInvalidNumericKeys = (e) => {
    if (e.key === "-" || e.key === "+" || e.key === "e" || e.key === "E") {
      e.preventDefault();
    }
  };
  const handleWeightSubmit = () => {
    const trimmed = localWeight.trim();
    if (trimmed === "") {
      setValidationError(null);
      setLocalWeight(recoveryData.weight !== null ? recoveryData.weight.toString() : "");
      return;
    }
    const num = parseFloat(trimmed);
    if (isNaN(num) || num < 30 || num > 300) {
      setValidationError("Weight must be between 30 and 300 kg.");
      setLocalWeight(recoveryData.weight !== null ? recoveryData.weight.toString() : "");
      return;
    }
    setValidationError(null);
    handleManualUpdate("weight", Math.round(num * 10) / 10);
  };
  const handleSleepSubmit = () => {
    const trimmed = localSleep.trim();
    if (trimmed === "") {
      setValidationError(null);
      setLocalSleep(recoveryData.sleepHours !== null ? recoveryData.sleepHours.toString() : "");
      return;
    }
    const num = parseFloat(trimmed);
    if (isNaN(num) || num < 0 || num > 16) {
      setValidationError("Sleep must be between 0 and 16 hours.");
      setLocalSleep(recoveryData.sleepHours !== null ? recoveryData.sleepHours.toString() : "");
      return;
    }
    setValidationError(null);
    handleManualUpdate("sleepHours", Math.round(num * 10) / 10);
  };
  const handleProteinSubmit = () => {
    const trimmed = localProtein.trim();
    if (trimmed === "") {
      setValidationError(null);
      setLocalProtein(recoveryData.proteinGrams !== null ? recoveryData.proteinGrams.toString() : "");
      return;
    }
    const num = parseInt(trimmed, 10);
    if (isNaN(num) || num < 0 || num > 500) {
      setValidationError("Protein must be between 0 and 500 g.");
      setLocalProtein(recoveryData.proteinGrams !== null ? recoveryData.proteinGrams.toString() : "");
      return;
    }
    setValidationError(null);
    handleManualUpdate("proteinGrams", num);
  };
  const handleManualUpdate = async (field, val) => {
    const roundedVal = field === "weight" ? Math.round(val) : Math.round(val * 10) / 10;
    const newData = { ...recoveryData, [field]: roundedVal };
    setRecoveryData(newData);
    await dbService.saveRecovery({
      date: newData.date,
      proteinGrams: newData.proteinGrams ?? 0,
      sleepHours: newData.sleepHours ?? 0,
      bodyWeightKg: newData.weight ?? 0
    });
    haptics.light();
    loadData();
  };
  const generateReport = async () => {
    haptics.medium();
    const doc = new E();
    const workouts = await dbService.getWorkouts();
    doc.setFillColor(200, 117, 51);
    doc.rect(0, 0, 210, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("SCULPTR LAB", 20, 20);
    doc.setTextColor(100);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${(/* @__PURE__ */ new Date()).toLocaleString()}`, 20, 38);
    doc.setFillColor(240, 240, 240);
    doc.rect(20, 45, 170, 40, "F");
    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Body & Recovery Summary", 25, 55);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`Body weight: ${recoveryData.weight !== null ? `${recoveryData.weight} kg` : "—"}`, 25, 65);
    doc.text(`Sleep: ${recoveryData.sleepHours !== null ? `${recoveryData.sleepHours} hrs` : "—"}`, 25, 72);
    doc.text(`Protein: ${recoveryData.proteinGrams !== null ? `${recoveryData.proteinGrams} g` : "—"}`, 110, 65);
    doc.text(`Recovery score: ${recoveryScore !== null ? `${recoveryScore}%` : "No data"}`, 110, 72);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Recent Workouts (Last 5)", 20, 100);
    let y = 110;
    workouts.slice(-5).forEach((workout) => {
      if (y > 250) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(200, 117, 51);
      doc.text(`${workout.type} | ${new Date(workout.date).toLocaleDateString()}`, 20, y);
      y += 8;
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0);
      workout.exercises.forEach((exLog) => {
        const exName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
        exLog.sets.forEach((set, idx) => {
          doc.text(`• ${exName} - Set ${idx + 1}: ${set.weight} kg × ${set.reps} reps`, 30, y);
          y += 6;
          if (y > 280) {
            doc.addPage();
            y = 20;
          }
        });
      });
      y += 4;
    });
    const pdfBase64 = doc.output("datauristring").split(",")[1];
    const fileName = `sculptr-lab-report-${(/* @__PURE__ */ new Date()).getTime()}.pdf`;
    try {
      const result = await Filesystem.writeFile({
        path: fileName,
        data: pdfBase64,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      });
      await Share.share({
        title: "Sculptr Lab Report",
        text: "My training summary report.",
        url: result.uri,
        dialogTitle: "Share report"
      });
      haptics.success();
    } catch {
      doc.save(fileName);
      haptics.success();
    }
  };
  const handleBackup = async () => {
    haptics.medium();
    try {
      const backupData = await dbService.exportAllData();
      const jsonString = JSON.stringify(backupData, null, 2);
      const fileName = getBackupFilename();
      const summary = formatBackupCountsSummary(backupData.counts);
      try {
        const result = await Filesystem.writeFile({
          path: fileName,
          data: jsonString,
          directory: Directory.Documents,
          encoding: Encoding.UTF8
        });
        await Share.share({
          title: "Sculptr Lab Backup",
          text: "My local training data backup.",
          url: result.uri,
          dialogTitle: "Share backup"
        });
        haptics.success();
        showToast(`Exported backup (${summary})`, "success", 6e3);
      } catch {
        const blob = new Blob([jsonString], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        haptics.success();
        showToast(`Exported backup (${summary})`, "success", 6e3);
      }
    } catch (err) {
      showToast((err == null ? void 0 : err.message) || "Backup export failed.", "error");
    }
  };
  const handleImportFile = async (e) => {
    var _a;
    const file = (_a = e.target.files) == null ? void 0 : _a[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = dbService.validateBackupPayload(parsed);
      if (!check.valid || !check.counts) {
        showToast(check.error || "Invalid backup file.", "error");
        return;
      }
      setPendingImport({
        raw: parsed,
        fileName: file.name,
        counts: check.counts
      });
    } catch {
      showToast("Could not parse JSON backup file.", "error");
    }
  };
  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      const res = await dbService.importAllData(pendingImport.raw);
      haptics.success();
      setPendingImport(null);
      await refreshSettings();
      await loadData();
      showToast(`Imported backup (${formatBackupCountsSummary(res.counts)})`, "success", 6e3);
    } catch (err) {
      showToast((err == null ? void 0 : err.message) || "Import failed", "error");
    }
  };
  const scoreStatusColor = recoveryScore === null ? "text-[#9A9DA3]" : recoveryScore > 80 ? "text-[#C87533]" : recoveryScore > 60 ? "text-[#F2F2F0]" : "text-[#9A9DA3]";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: UI_TOKENS.pageShell, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full flex items-center justify-between gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-normal text-[#9A9DA3]", children: "Recovery score & daily check-in" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { as: "section", delay: 0, className: "w-full rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-col gap-2", "aria-busy": "true", "aria-label": "Loading recovery score", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-24 rounded bg-[#26282C] animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-5 w-28 rounded bg-[#26282C] animate-pulse" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-6 w-12 rounded bg-[#26282C] animate-pulse" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-4/5 rounded bg-[#26282C] animate-pulse" })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => {
          haptics.light();
          setActiveSource(
            buildRecoveryScoreSource({
              recoveryScore,
              sleepHours: recoveryData.sleepHours,
              proteinGrams: recoveryData.proteinGrams,
              bodyWeightKg: recoveryData.weight,
              proteinPerKg: settings == null ? void 0 : settings.targetProteinPerKg,
              hoursSinceLastWorkout,
              latestWorkout,
              recoveryDate: recoveryData.date
            })
          );
        },
        "aria-label": "View recovery score formula and source",
        className: "w-full p-4 flex flex-col gap-1.5 text-left hover:bg-[#0E0F10]/40 transition-colors",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline justify-between gap-3 w-full", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] inline-flex items-center gap-1", children: [
                "Recovery score",
                /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12, className: "text-[#C87533] shrink-0", "aria-hidden": "true" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: cn("text-[1.0625rem] font-semibold tracking-[-0.02em] mt-0.5", scoreStatusColor), children: recoveryScore === null ? "No data" : recoveryScore > 80 ? "Recovered" : recoveryScore > 60 ? "Recovering" : "Fatigued" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: cn(
                  "text-[1.375rem] font-semibold tracking-[-0.02em] tabular-nums leading-none",
                  recoveryScore !== null ? "text-[#F2F2F0]" : "text-[#9A9DA3]"
                ),
                children: recoveryScore !== null ? `${recoveryScore}%` : "—"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: recoveryScore === null ? "Log at least 2 of weight, sleep, and protein to see your recovery score." : recoveryScore > 80 ? "Well rested and ready for hard training." : recoveryScore > 60 ? "Recovery is underway. Keep sleep and protein steady." : "High recent workload. Consider extra rest or lighter sets." })
        ]
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 w-full", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full rounded-[16px] bg-[#17181A] border border-[#26282C] grid grid-cols-3 divide-x divide-[#26282C]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Weight, { size: 13, className: "text-[#C87533] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Weight" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "number",
              inputMode: "decimal",
              min: 30,
              max: 300,
              step: "0.5",
              placeholder: "— kg",
              value: localWeight,
              onKeyDown: blockInvalidNumericKeys,
              onChange: (e) => setLocalWeight(e.target.value.replace("-", "")),
              onBlur: handleWeightSubmit,
              className: "w-full h-[48px] px-1 bg-transparent border-b border-[#26282C] focus:border-[#C87533] focus:outline-none text-center text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#9A9DA3]"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { size: 13, className: "text-[#C87533] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Sleep" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "number",
              inputMode: "decimal",
              min: 0,
              max: 16,
              step: "0.5",
              placeholder: "— hrs",
              value: localSleep,
              onKeyDown: blockInvalidNumericKeys,
              onChange: (e) => setLocalSleep(e.target.value.replace("-", "")),
              onBlur: handleSleepSubmit,
              className: "w-full h-[48px] px-1 bg-transparent border-b border-[#26282C] focus:border-[#C87533] focus:outline-none text-center text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#9A9DA3]"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Beef, { size: 13, className: "text-[#C87533] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Protein" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "number",
              inputMode: "decimal",
              min: 0,
              max: 500,
              placeholder: "— g",
              value: localProtein,
              onKeyDown: blockInvalidNumericKeys,
              onChange: (e) => setLocalProtein(e.target.value.replace("-", "")),
              onBlur: handleProteinSubmit,
              className: "w-full h-[48px] px-1 bg-transparent border-b border-[#26282C] focus:border-[#C87533] focus:outline-none text-center text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#9A9DA3]"
            }
          )
        ] })
      ] }),
      validationError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#C87533] px-1", children: validationError })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { delay: 40, className: "grid grid-cols-2 gap-3 w-full", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setActiveOverlay("vault");
          },
          className: "h-[48px] w-full px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-row items-center justify-center gap-2 overflow-hidden transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 20, className: "text-[#C87533] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] whitespace-nowrap leading-none", children: "Backup & export" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setShowPumpMode(true);
          },
          className: "h-[48px] w-full px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-row items-center justify-center gap-2 overflow-hidden transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 20, className: "text-[#C87533] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] whitespace-nowrap leading-none", children: "Progress photo" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(BodyMeasurementsSection, {}),
    activeOverlay === "vault" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-[200] bg-[#0E0F10] flex flex-col animate-sheet-slide-up", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-2xl mx-auto flex flex-col flex-1 min-h-0", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-center px-4 h-[56px] pt-[env(safe-area-inset-top)] bg-[#0E0F10] border-b border-[#26282C]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#9A9DA3] leading-none", children: "Local data" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight mt-0.5", children: "Backup & export" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setActiveOverlay(null),
            "aria-label": "Close",
            className: "w-[44px] h-[44px] flex items-center justify-center bg-[#17181A] border border-[#26282C] rounded-full text-[#F2F2F0]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto space-y-3 no-scrollbar p-4 pb-[max(env(safe-area-inset-bottom),16px)]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            ref: importFileRef,
            type: "file",
            accept: "application/json,.json",
            onChange: handleImportFile,
            className: "hidden"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Export or restore all workouts, nutrition, and recovery logs as JSON, download a PDF training summary, or clear local storage." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(ReorderGroup, { axis: "y", values: vaultItems, onReorder: setVaultItems, className: "space-y-3", as: "ul", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ReorderItem, { value: "backup", as: "li", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleBackup,
              className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 bg-[#17181A] border border-[#26282C] rounded-[16px] hover:bg-[#17181A]/80 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { size: 20 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-left min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] block leading-tight truncate", children: "Export backup" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] block leading-tight mt-0.5 truncate", children: "Download full JSON file" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 18, className: "text-[#9A9DA3] shrink-0" })
              ]
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ReorderItem, { value: "import", as: "li", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                var _a;
                return (_a = importFileRef.current) == null ? void 0 : _a.click();
              },
              className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 bg-[#17181A] border border-[#26282C] rounded-[16px] hover:bg-[#17181A]/80 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { size: 20 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-left min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] block leading-tight truncate", children: "Import backup" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] block leading-tight mt-0.5 truncate", children: "Restore from JSON file" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 18, className: "text-[#9A9DA3] shrink-0" })
              ]
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ReorderItem, { value: "report", as: "li", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: generateReport,
              className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 bg-[#17181A] border border-[#26282C] rounded-[16px] hover:bg-[#17181A]/80 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { size: 20 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-left min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] block leading-tight truncate", children: "Create PDF report" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] block leading-tight mt-0.5 truncate", children: "Export workout summary" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 18, className: "text-[#9A9DA3] shrink-0" })
              ]
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ReorderItem, { value: "reset", as: "li", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => setShowResetConfirm(true),
              className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 bg-[#17181A] border border-[#C87533]/60 rounded-[16px]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] rounded-[12px] bg-[#0E0F10] border border-[#C87533]/40 text-[#C87533] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 20 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-left min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#C87533] block leading-tight truncate", children: "Clear local data" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] block leading-tight mt-0.5 truncate", children: "Remove all saved workouts" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 18, className: "text-[#C87533] shrink-0" })
              ]
            }
          ) })
        ] }),
        pendingImport && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 bg-[#17181A] border border-[#C87533] rounded-[16px] space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1 text-left", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Restore backup?" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] break-words", children: [
              "File: ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: pendingImport.fileName })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] divide-y divide-[#26282C] mt-2", children: BACKUP_STORE_NAMES.map((store) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3 py-1.5 flex items-center justify-between text-[0.75rem]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3]", children: BACKUP_STORE_LABELS[store] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-semibold tabular-nums", children: pendingImport.counts[store] })
            ] }, store)) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setPendingImport(null),
                className: "flex-1 h-[48px] bg-[#0E0F10] border border-[#26282C] rounded-[12px] text-[0.9375rem] font-medium text-[#F2F2F0]",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: confirmImport,
                className: "flex-1 h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] text-[0.9375rem] font-semibold",
                children: "Restore"
              }
            )
          ] })
        ] }),
        showResetConfirm && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 bg-[#17181A] border border-[#C87533] rounded-[16px] space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-2 text-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 bg-[#0E0F10] border border-[#C87533]/50 rounded-full flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 20, className: "text-[#C87533]" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Delete all local data?" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
            "This erases all local workouts, nutrition, recovery, photos, settings, and app caches from this device.",
            user && !isGuest ? " Cloud copies in your Google account are not deleted." : ""
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 text-left", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: "foundation-delete-confirm", className: "text-[0.75rem] text-[#9A9DA3] block", children: [
              "Type ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-semibold", children: DELETE_CONFIRM_TEXT }),
              " to confirm"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: "foundation-delete-confirm",
                type: "text",
                value: deleteConfirmText,
                onChange: (e) => setDeleteConfirmText(e.target.value),
                autoComplete: "off",
                autoCapitalize: "characters",
                spellCheck: false,
                placeholder: DELETE_CONFIRM_TEXT,
                className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setDeleteConfirmText("");
                  setShowResetConfirm(false);
                },
                className: "flex-1 h-[48px] bg-[#0E0F10] border border-[#26282C] rounded-[12px] text-[0.9375rem] font-medium text-[#F2F2F0]",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: handleReset,
                disabled: !isDeleteConfirmationValid(deleteConfirmText),
                className: "flex-1 h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] text-[0.9375rem] font-semibold disabled:opacity-40",
                children: "Delete data"
              }
            )
          ] })
        ] })
      ] })
    ] }) }),
    showPumpMode && /* @__PURE__ */ jsxRuntimeExports.jsx(PumpMode, { onClose: () => setShowPumpMode(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(MetricSourceSheet, { source: activeSource, onClose: () => setActiveSource(null) })
  ] });
};
export {
  FoundationTab
};
