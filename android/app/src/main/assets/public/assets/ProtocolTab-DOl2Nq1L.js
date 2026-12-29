import { r as reactExports, j as jsxRuntimeExports, b as reactDomExports } from "./vendor-react-BsHdmns0.js";
import { c as createLogger, u as useToast, a as useSettings, t as toLocalDateKey, D as DEFAULT_BODY_WEIGHT_KG, b as computeMacroTargets, P as PROTEIN_GRAMS_PER_KG, d as dbService, e as computeMacroTotals, f as cn, h as haptics, B as BACKDROP_MOTION_PROPS, S as SHEET_MOTION_PROPS, U as UI_TOKENS, v as validateOptionalMacro, g as useScrollContainerRef, i as countLoggedSets, j as useTimer, k as useOpenSettings, l as getAllExercises, m as getStoredActivePlan, n as getStoredActiveDay, o as getLoggedRestDays, p as getPlanDayExercises, q as isEffectiveRestDay, r as isDateLoggedRestDay, s as SPLIT_DAYS, R as Reveal, w as SPLIT_PLAN_LABELS, x as setLoggedRestDay, y as resolveExerciseName, z as filterValidLoggedSets, A as initDB, C as getPlanDayFocusLabel } from "./index-Cv-0MUm5.js";
import { C as Capacitor, a as Health, r as registerPlugin } from "./vendor-capacitor-ashYXjaP.js";
import { k as SlidersHorizontal, l as Plus, X, R as RefreshCw, j as ChevronLeft, m as ChevronRight, n as Pencil, o as Trash2, p as Search, q as ChevronDown, S as Settings, g as Play, D as Dumbbell, c as TrendingUp, C as Check, r as Clock, s as Share2 } from "./vendor-icons-VTX4UHP2.js";
import { A as AnimatePresence, m as motion } from "./vendor-motion-GsQo6U4H.js";
import { E as EXERCISE_MEDIA } from "./exerciseMedia-D8wlgDii.js";
import { g as getCalendarWeekBounds, c as classifyRecoveryState, m as mapPrimaryMuscleToZone, a as computeMuscleRecovery, b as computeWeeklyInsight } from "./habits-KMCV7P4U.js";
import { U as UnifiedExerciseDetailModal } from "./ExerciseDetailView-BRVQm182.js";
import { S as ShareWorkoutModal } from "./ShareWorkoutModal-GrJGeCxo.js";
import { deriveWorkoutMetrics } from "./analyticsService-CE-hAo9s.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
import "./MetricSourceSheet-CSqP6lI5.js";
import "./vendor-charts-DTtWzPml.js";
const logger$1 = createLogger("HealthService");
const READ_ONLY_TYPES = ["weight", "sleep"];
const NOT_ANDROID_ERROR = "Health Connect is only available on Android devices.";
function hasAllReadPermissions(readAuthorized) {
  return READ_ONLY_TYPES.every((type) => readAuthorized.includes(type));
}
const healthService = {
  async checkPermissions() {
    if (Capacitor.getPlatform() !== "android") {
      logger$1.warn("Platform mismatch: Health Connect is only available on Android.");
      return { hasAll: false, error: NOT_ANDROID_ERROR };
    }
    try {
      const availability = await Health.isAvailable();
      if (!availability.available) {
        return {
          hasAll: false,
          error: availability.reason || "Health Connect is not available on this device."
        };
      }
      logger$1.info("Checking Health Connect read permissions...");
      const status = await Health.checkAuthorization({
        read: READ_ONLY_TYPES,
        write: []
      });
      const hasAll = hasAllReadPermissions(status.readAuthorized);
      logger$1.info(`Permission status: ${hasAll ? "GRANTED" : "DENIED"}`);
      return { hasAll };
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger$1.error("Permission check failed:", e);
      if (errorMessage.toLowerCase().includes("not installed")) {
        return {
          hasAll: false,
          error: "Health Connect app is not installed. Please install it from the Play Store."
        };
      }
      return {
        hasAll: false,
        error: "Failed to verify Health Connect permissions. Please ensure the app is up to date."
      };
    }
  },
  async requestPermissions() {
    if (Capacitor.getPlatform() !== "android") {
      return { hasAll: false, error: NOT_ANDROID_ERROR };
    }
    try {
      const availability = await Health.isAvailable();
      if (!availability.available) {
        return {
          hasAll: false,
          error: availability.reason || "Health Connect is not available on this device."
        };
      }
      logger$1.info("Requesting Health Connect read-only permissions for weight and sleep...");
      const status = await Health.requestAuthorization({
        read: READ_ONLY_TYPES,
        write: []
      });
      const hasAll = hasAllReadPermissions(status.readAuthorized);
      logger$1.info(`User permission response: ${hasAll ? "GRANTED" : "DENIED"}`);
      return { hasAll };
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger$1.error("Permission request failed:", e);
      if (errorMessage.toLowerCase().includes("cancel")) {
        return { hasAll: false, error: "Permission request was canceled." };
      }
      return {
        hasAll: false,
        error: "An error occurred while requesting Health Connect permissions."
      };
    }
  },
  async getLatestWeight() {
    if (Capacitor.getPlatform() !== "android") {
      return null;
    }
    try {
      const endDate = /* @__PURE__ */ new Date();
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 30);
      logger$1.sync("WeightRead", "start");
      const result = await Health.readSamples({
        dataType: "weight",
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 100,
        ascending: false
      });
      if (result.samples && result.samples.length > 0) {
        const latest = [...result.samples].sort(
          (a, b) => new Date(b.startDate || 0).getTime() - new Date(a.startDate || 0).getTime()
        )[0];
        const weight = typeof (latest == null ? void 0 : latest.value) === "number" && Number.isFinite(latest.value) && latest.value > 0 ? latest.value : null;
        logger$1.sync("WeightRead", "success", { weight });
        return weight;
      }
      logger$1.sync("WeightRead", "success", { info: "No records found" });
      return null;
    } catch (e) {
      logger$1.sync("WeightRead", "failure", e);
      return null;
    }
  },
  async getLatestSleep() {
    if (Capacitor.getPlatform() !== "android") {
      return null;
    }
    try {
      const endDate = /* @__PURE__ */ new Date();
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 1);
      logger$1.sync("SleepRead", "start", { startDate: startDate.toISOString() });
      const result = await Health.readSamples({
        dataType: "sleep",
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 100,
        ascending: false
      });
      if (result.samples && result.samples.length > 0) {
        const totalMinutes = result.samples.reduce((sum, sample) => {
          const mins = typeof (sample == null ? void 0 : sample.value) === "number" && Number.isFinite(sample.value) && sample.value > 0 ? sample.value : 0;
          return sum + mins;
        }, 0);
        if (totalMinutes <= 0) {
          logger$1.sync("SleepRead", "success", { info: "No positive sleep duration found" });
          return null;
        }
        const hours = totalMinutes / 60;
        logger$1.sync("SleepRead", "success", { hours });
        return hours;
      }
      logger$1.sync("SleepRead", "success", { info: "No records found" });
      return null;
    } catch (e) {
      logger$1.sync("SleepRead", "failure", e);
      return null;
    }
  }
};
const foodDatabase = [
  { name: "Paneer (Low Fat)", unit: "100g", protein: 18, calories: 265 },
  { name: "Soya Chunks (Boiled)", unit: "100g", protein: 52, calories: 345 },
  { name: "Moong Dal (Cooked)", unit: "1 Cup", protein: 14, calories: 212 },
  { name: "Chana (Chickpeas)", unit: "1 Cup", protein: 15, calories: 269 },
  { name: "Rajma (Kidney Beans)", unit: "1 Cup", protein: 15, calories: 225 },
  { name: "Masoor Dal (Lentils)", unit: "1 Cup", protein: 18, calories: 230 },
  { name: "Greek Yogurt (Plain)", unit: "1 Cup", protein: 17, calories: 100 },
  { name: "Sattu (Gram Flour)", unit: "100g", protein: 20, calories: 360 },
  { name: "Tofu (Extra Firm)", unit: "100g", protein: 12, calories: 90 },
  { name: "Milk (Full Cream)", unit: "1 Cup", protein: 8, calories: 150 },
  { name: "Milk (Skimmed)", unit: "1 Cup", protein: 8, calories: 90 },
  { name: "Curd (Dahi)", unit: "1 Cup", protein: 10, calories: 120 },
  { name: "Buttermilk (Chaas)", unit: "1 Glass", protein: 3, calories: 40 },
  { name: "Peanuts (Roasted)", unit: "1 Handful", protein: 7, calories: 160 },
  { name: "Almonds", unit: "10 Items", protein: 3, calories: 70 },
  { name: "Walnuts", unit: "5 Items", protein: 2, calories: 130 },
  { name: "Cashews", unit: "10 Items", protein: 5, calories: 150 },
  { name: "Pistachios", unit: "20 Items", protein: 6, calories: 160 },
  { name: "Chia Seeds", unit: "2 Tbsp", protein: 5, calories: 138 },
  { name: "Flax Seeds", unit: "2 Tbsp", protein: 4, calories: 110 },
  { name: "Whole Egg (Large)", unit: "1 Item", protein: 6, calories: 78 },
  { name: "Egg White", unit: "1 Item", protein: 3.6, calories: 17 },
  { name: "Chicken Breast (Boiled)", unit: "100g", protein: 31, calories: 165 },
  { name: "Chicken Thigh (Skinless)", unit: "100g", protein: 24, calories: 210 },
  { name: "Fish (Rohu/Katla)", unit: "100g", protein: 17, calories: 100 },
  { name: "Fish (Pomfret)", unit: "100g", protein: 19, calories: 120 },
  { name: "Salmon Fillet", unit: "100g", protein: 22, calories: 208 },
  { name: "Tuna (Canned in Water)", unit: "100g", protein: 25, calories: 116 },
  { name: "Shrimp (Prawns)", unit: "100g", protein: 24, calories: 99 },
  { name: "Lean Mutton (Goat)", unit: "100g", protein: 25, calories: 250 },
  { name: "Lean Beef", unit: "100g", protein: 26, calories: 250 },
  { name: "Turkey Breast", unit: "100g", protein: 29, calories: 135 },
  { name: "Bacon (Turkey)", unit: "2 Slices", protein: 6, calories: 70 },
  { name: "White Rice (Cooked)", unit: "1 Cup", protein: 4, calories: 205 },
  { name: "Brown Rice (Cooked)", unit: "1 Cup", protein: 5, calories: 218 },
  { name: "Oatmeal (Raw)", unit: "1 Cup", protein: 11, calories: 300 },
  { name: "Quinoa (Cooked)", unit: "1 Cup", protein: 8, calories: 222 },
  { name: "Sweet Potato", unit: "1 Medium", protein: 2, calories: 103 },
  { name: "Potato (Boiled)", unit: "1 Medium", protein: 3, calories: 110 },
  { name: "Chapati (Whole Wheat)", unit: "1 Item", protein: 3, calories: 70 },
  { name: "Multi-grain Bread", unit: "1 Slice", protein: 4, calories: 80 },
  { name: "Banana", unit: "1 Medium", protein: 1.3, calories: 105 },
  { name: "Pasta (Whole Wheat)", unit: "1 Cup", protein: 8, calories: 180 },
  { name: "Whey Protein Isolate", unit: "1 Scoop", protein: 25, calories: 110 },
  { name: "Whey Protein Blend", unit: "1 Scoop", protein: 24, calories: 130 },
  { name: "Casein Protein", unit: "1 Scoop", protein: 24, calories: 110 },
  { name: "Protein Bar (Standard)", unit: "1 Bar", protein: 20, calories: 220 },
  { name: "Peanut Butter", unit: "1 Tbsp", protein: 4, calories: 95 },
  { name: "Almond Butter", unit: "1 Tbsp", protein: 3.5, calories: 98 },
  { name: "Skyr (Icelandic Yogurt)", unit: "170g", protein: 19, calories: 110 },
  { name: "Seitan (Wheat Gluten)", unit: "100g", protein: 25, calories: 140 },
  { name: "Tempeh", unit: "100g", protein: 19, calories: 190 },
  { name: "Beef Jerky", unit: "28g", protein: 9, calories: 80 },
  { name: "Avocado", unit: "1 Medium", protein: 3, calories: 322 },
  { name: "Spinach (Cooked)", unit: "1 Cup", protein: 5, calories: 41 },
  { name: "Broccoli", unit: "1 Cup", protein: 2.5, calories: 31 },
  { name: "Pumpkin Seeds", unit: "1 oz", protein: 9, calories: 160 },
  { name: "Sunflower Seeds", unit: "1 oz", protein: 6, calories: 165 },
  { name: "Hummus", unit: "2 Tbsp", protein: 2, calories: 70 },
  { name: "Olive Oil", unit: "1 Tbsp", protein: 0, calories: 120 },
  { name: "Honey", unit: "1 Tbsp", protein: 0, calories: 60 },
  { name: "Dark Chocolate (85%)", unit: "1 Square", protein: 1, calories: 60 },
  // South Indian Nutrient Database (Research-Backed 2.0g/kg Protocol)
  { name: "Pesarattu (Moong Dal)", unit: "1 Item", protein: 7, calories: 155 },
  { name: "Chicken Chettinad", unit: "150g", protein: 35, calories: 320 },
  { name: "Ragi Mudde", unit: "1 Ball", protein: 4, calories: 220 },
  { name: "Sambar (Lentil)", unit: "1 Cup", protein: 6, calories: 150 },
  { name: "Idli (Rice & Urad Dal)", unit: "2 Items", protein: 4, calories: 116 },
  { name: "Dosa (Plain)", unit: "1 Item", protein: 3, calories: 133 },
  { name: "Masala Dosa", unit: "1 Item", protein: 4, calories: 315 },
  { name: "Upma (Semolina)", unit: "1 Cup", protein: 5, calories: 210 },
  { name: "Vada (Medu Vada)", unit: "1 Item", protein: 3, calories: 100 },
  { name: "Pongal (Ven Pongal)", unit: "1 Cup", protein: 6, calories: 240 },
  { name: "Appam", unit: "1 Item", protein: 2, calories: 120 },
  { name: "Curd Rice", unit: "1 Cup", protein: 5, calories: 190 },
  { name: "Lemon Rice", unit: "1 Cup", protein: 4, calories: 250 },
  { name: "Bisi Bele Bath", unit: "1 Cup", protein: 6, calories: 280 },
  { name: "Putu (Steamed Rice)", unit: "100g", protein: 4, calories: 240 },
  { name: "Avial (Mixed Veg)", unit: "1 Cup", protein: 3, calories: 150 },
  { name: "Coconut Chutney", unit: "2 Tbsp", protein: 1, calories: 60 },
  { name: "Peanut Chutney", unit: "2 Tbsp", protein: 3, calories: 90 },
  { name: "Tomato Chutney", unit: "2 Tbsp", protein: 1, calories: 40 },
  { name: "Fish Curry (Kerala Style)", unit: "100g", protein: 18, calories: 140 },
  { name: "Egg Roast (Kerala Style)", unit: "1 Item", protein: 6, calories: 110 },
  { name: "Mutton Sukka", unit: "100g", protein: 24, calories: 260 },
  { name: "Prawns Roast", unit: "100g", protein: 20, calories: 150 },
  { name: "Beef Fry (Kerala Style)", unit: "100g", protein: 26, calories: 280 },
  { name: "Kozhi Curry (Chicken)", unit: "100g", protein: 20, calories: 170 },
  { name: "Meen Pollichathu", unit: "100g", protein: 19, calories: 160 }
];
const WidgetPlugin = registerPlugin("WidgetPlugin", {
  web: {
    updateWidgetData: async (options) => {
      console.log("Widget update requested (web fallback):", options);
    }
  }
});
const widgetService = {
  async update(anabolicProgress, anabolicStatusText, mpsWindowText) {
    if (Capacitor.getPlatform() === "web") {
      return;
    }
    try {
      await WidgetPlugin.updateWidgetData({
        anabolicProgress,
        anabolicStatusText,
        mpsWindowText
      });
    } catch (e) {
      console.error("[WidgetService] Failed to update native widget:", e);
    }
  }
};
const QUICK_ADD_TYPICAL_FOODS = [
  {
    id: "whey-30g",
    label: "Whey 30g",
    name: "Whey",
    qty: "30g",
    protein: 24,
    calories: 120
  },
  {
    id: "egg-1",
    label: "Egg 1",
    name: "Egg",
    qty: "1 piece",
    protein: 6,
    calories: 70
  },
  {
    id: "chicken-100g",
    label: "Chicken 100g",
    name: "Chicken",
    qty: "100g",
    protein: 31,
    calories: 165
  },
  {
    id: "rice-100g-cooked",
    label: "Rice 100g cooked",
    name: "Rice (cooked)",
    qty: "100g",
    protein: 2.7,
    calories: 130,
    carbs: 28
  },
  {
    id: "dal-100g",
    label: "Dal 100g",
    name: "Dal",
    qty: "100g",
    protein: 9,
    calories: 116,
    carbs: 20
  },
  {
    id: "paneer-100g",
    label: "Paneer 100g",
    name: "Paneer",
    qty: "100g",
    protein: 18,
    calories: 265,
    fat: 20
  }
];
function buildQuickAddFoodDraft(chip) {
  const baseQtyValue = parseFloat(chip.qty) || 1;
  return {
    name: chip.name,
    qty: chip.qty,
    protein: String(chip.protein),
    calories: String(chip.calories),
    carbs: typeof chip.carbs === "number" ? String(chip.carbs) : "",
    fat: typeof chip.fat === "number" ? String(chip.fat) : "",
    fibre: typeof chip.fibre === "number" ? String(chip.fibre) : "",
    baseProtein: chip.protein,
    baseCalories: chip.calories,
    baseCarbs: chip.carbs,
    baseFat: chip.fat,
    baseFibre: chip.fibre,
    baseQtyValue
  };
}
const logger = createLogger("NutrientTracker");
const AMOUNT_UNITS = ["g", "ml", "serving", "scoop", "oz", "cup", "tbsp", "piece"];
const MEAL_OPTIONS = ["Breakfast", "Lunch", "Dinner", "Snack"];
function getDefaultMealForTime() {
  const hour = (/* @__PURE__ */ new Date()).getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 15) return "Lunch";
  if (hour < 17) return "Snack";
  if (hour < 22) return "Dinner";
  return "Snack";
}
function parseAmountParts(qty) {
  const trimmed = qty.trim();
  if (!trimmed) return { amount: "", unit: "g" };
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return { amount: "", unit: "g" };
  const rawUnit = match[2].trim().toLowerCase();
  const matchedUnit = AMOUNT_UNITS.find((u) => u === rawUnit) || (rawUnit.startsWith("serv") ? "serving" : rawUnit.startsWith("sc") ? "scoop" : rawUnit || "g");
  return { amount: match[1], unit: matchedUnit };
}
function parseLocalDateKey(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}
function shiftLocalDateKey(dateKey, deltaDays) {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}
function formatFoodDateLabel(dateKey) {
  const todayKey = toLocalDateKey(/* @__PURE__ */ new Date());
  if (dateKey === todayKey) return "Today";
  if (dateKey === shiftLocalDateKey(todayKey, -1)) return "Yesterday";
  return parseLocalDateKey(dateKey).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}
const AnabolicNutrientTracker = ({ velocityTrend, lastWorkout, compact = false }) => {
  const { showToast } = useToast();
  const { settings, updateSettings } = useSettings();
  const [selectedDateKey, setSelectedDateKey] = reactExports.useState(() => toLocalDateKey(/* @__PURE__ */ new Date()));
  const todayKey = toLocalDateKey(/* @__PURE__ */ new Date());
  const activeDateKey = compact ? todayKey : selectedDateKey;
  const activeDateLabel = formatFoodDateLabel(activeDateKey);
  const [entries, setEntries] = reactExports.useState([]);
  const [customFoods, setCustomFoods] = reactExports.useState([]);
  const [quickLogTiles, setQuickLogTiles] = reactExports.useState([]);
  const [saveToLibrary, setSaveToLibrary] = reactExports.useState(false);
  const [selectedMeal, setSelectedMeal] = reactExports.useState(() => getDefaultMealForTime());
  const [searchQuery, setSearchQuery] = reactExports.useState("");
  const [showSearchResults, setShowSearchResults] = reactExports.useState(false);
  const [editingEntryId, setEditingEntryId] = reactExports.useState(null);
  const [editingEntryTimestamp, setEditingEntryTimestamp] = reactExports.useState(null);
  const [confirmClearDay, setConfirmClearDay] = reactExports.useState(false);
  const [isEditingTargets, setIsEditingTargets] = reactExports.useState(false);
  const [bodyWeightSource, setBodyWeightSource] = reactExports.useState({
    weight: DEFAULT_BODY_WEIGHT_KG,
    isDefault: true
  });
  const [targets, setTargets] = reactExports.useState(() => computeMacroTargets());
  const [targetDraft, setTargetDraft] = reactExports.useState(() => {
    const initial = computeMacroTargets();
    return {
      calories: String(initial.calories),
      proteinPerKg: String(PROTEIN_GRAMS_PER_KG),
      carbs: String(initial.carbs),
      fat: String(initial.fat),
      fibre: String(initial.fibre)
    };
  });
  const [targetEditMode, setTargetEditMode] = reactExports.useState("grams");
  const [targetError, setTargetError] = reactExports.useState(null);
  const [isAdding, setIsAdding] = reactExports.useState(false);
  const [mounted, setMounted] = reactExports.useState(false);
  const [isSyncing, setIsSyncing] = reactExports.useState(false);
  const [newFood, setNewFood] = reactExports.useState({
    name: "",
    qty: "",
    protein: "",
    calories: "",
    carbs: "",
    fat: "",
    fibre: "",
    baseProtein: 0,
    baseCalories: 0,
    baseQtyValue: 1
  });
  const [suggestions, setSuggestions] = reactExports.useState([]);
  const [formError, setFormError] = reactExports.useState(null);
  const [selectedQuickChipId, setSelectedQuickChipId] = reactExports.useState(null);
  const loadData = reactExports.useCallback(async () => {
    const saved = await dbService.getNutrientEntries();
    const daySaved = saved.filter((e) => {
      if (e.date) return e.date === activeDateKey;
      if (e.timestamp) return toLocalDateKey(new Date(e.timestamp)) === activeDateKey;
      return false;
    }).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    setEntries(daySaved);
    const custom = await dbService.getCustomFoods();
    setCustomFoods(custom);
    const limit = (settings == null ? void 0 : settings.smartValuesFrequency) || 3;
    const tiles = await dbService.getQuickLogTiles("meal", limit);
    setQuickLogTiles(tiles);
    const recovery = await dbService.getRecovery(activeDateKey);
    const fallbackRecovery = (recovery == null ? void 0 : recovery.bodyWeightKg) && recovery.bodyWeightKg > 0 ? recovery : activeDateKey !== todayKey ? await dbService.getRecovery(todayKey) : void 0;
    const hasRecoveryWeight = Boolean((fallbackRecovery == null ? void 0 : fallbackRecovery.bodyWeightKg) && fallbackRecovery.bodyWeightKg > 0);
    const hasSettingsWeight = Boolean(
      typeof (settings == null ? void 0 : settings.bodyWeightKg) === "number" && Number.isFinite(settings.bodyWeightKg) && settings.bodyWeightKg > 0
    );
    const hasLoggedWeight = hasRecoveryWeight || hasSettingsWeight;
    const weight = hasRecoveryWeight ? fallbackRecovery.bodyWeightKg : hasSettingsWeight ? settings.bodyWeightKg : DEFAULT_BODY_WEIGHT_KG;
    setBodyWeightSource({ weight, isDefault: !hasLoggedWeight });
    setTargets(
      computeMacroTargets({
        bodyWeightKg: weight,
        proteinPerKg: settings == null ? void 0 : settings.targetProteinPerKg,
        carbsGrams: settings == null ? void 0 : settings.targetCarbsGrams,
        fatGrams: settings == null ? void 0 : settings.targetFatGrams,
        fibreGrams: settings == null ? void 0 : settings.targetFibreGrams
      })
    );
  }, [activeDateKey, todayKey, settings]);
  reactExports.useEffect(() => {
    loadData();
    const onDataChanged = () => {
      loadData();
    };
    window.addEventListener("sculptr-data-changed", onDataChanged);
    return () => window.removeEventListener("sculptr-data-changed", onDataChanged);
  }, [loadData]);
  reactExports.useEffect(() => {
    setMounted(true);
  }, []);
  const macroTotals = computeMacroTotals(entries);
  const totalProtein = macroTotals.protein;
  const totalCalories = macroTotals.calories;
  reactExports.useEffect(() => {
    if (activeDateKey !== todayKey) return;
    try {
      localStorage.setItem("nutritionEntries", JSON.stringify(entries));
    } catch (e) {
      logger.error("Failed to save nutrition entries to localStorage", e);
    }
  }, [entries, activeDateKey, todayKey]);
  reactExports.useEffect(() => {
    const updateWidget = async () => {
      try {
        const proteinProgress = Math.round(Math.min(100, totalProtein / targets.protein * 100));
        const statusText = `${proteinProgress}%`;
        let windowText = "No active window";
        if (lastWorkout) {
          const workoutTime = new Date(lastWorkout.date).getTime();
          const now = Date.now();
          const fourHours = 4 * 60 * 60 * 1e3;
          const elapsed = now - workoutTime;
          if (elapsed > 0 && elapsed < fourHours) {
            const remaining = fourHours - elapsed;
            const hours = Math.floor(remaining / (60 * 60 * 1e3));
            const minutes = Math.floor(remaining % (60 * 60 * 1e3) / (60 * 1e3));
            windowText = `${hours}h ${minutes}m left`;
          } else if (elapsed >= fourHours) {
            windowText = "Window closed";
          }
        }
        await widgetService.update(proteinProgress, statusText, windowText);
      } catch (e) {
        logger.error("Failed to update home screen widget", e);
      }
    };
    updateWidget();
    const interval = setInterval(updateWidget, 6e4);
    return () => clearInterval(interval);
  }, [totalProtein, targets.protein, lastWorkout]);
  const handleSearchChange = (query) => {
    setFormError(null);
    setSearchQuery(query);
    const normalized = query.trim().toLowerCase();
    if (normalized.length > 0) {
      const filteredStatic = foodDatabase.filter((f) => f.name.toLowerCase().includes(normalized));
      const filteredCustom = customFoods.filter((f) => f.name.toLowerCase().includes(normalized));
      setSuggestions([...filteredCustom, ...filteredStatic]);
      setShowSearchResults(true);
    } else {
      setSuggestions([]);
      setShowSearchResults(false);
    }
  };
  const selectSuggestion = (food) => {
    setFormError(null);
    const baseQtyValue = parseFloat(food.unit) || 1;
    const hasCarbs = typeof food.carbs === "number" && Number.isFinite(food.carbs);
    const hasFat = typeof food.fat === "number" && Number.isFinite(food.fat);
    const hasFibre = typeof food.fibre === "number" && Number.isFinite(food.fibre);
    setNewFood({
      name: food.name,
      qty: food.unit,
      protein: food.protein.toString(),
      calories: food.calories.toString(),
      carbs: hasCarbs ? String(food.carbs) : "",
      fat: hasFat ? String(food.fat) : "",
      fibre: hasFibre ? String(food.fibre) : "",
      baseProtein: food.protein,
      baseCalories: food.calories,
      baseCarbs: hasCarbs ? food.carbs : void 0,
      baseFat: hasFat ? food.fat : void 0,
      baseFibre: hasFibre ? food.fibre : void 0,
      baseQtyValue
    });
    setSearchQuery("");
    setSuggestions([]);
    setShowSearchResults(false);
  };
  const handleQtyChange = (qty) => {
    setFormError(null);
    const trimmed = qty.trim();
    const numericMatch = trimmed.match(/^(\d+(?:\.\d+)?)/);
    const numericQty = numericMatch ? parseFloat(numericMatch[1]) : NaN;
    setNewFood((prev) => {
      if (prev.baseProtein > 0 || prev.baseCalories > 0) {
        if (trimmed === "" || numericQty === 0) {
          return {
            ...prev,
            qty,
            protein: numericQty === 0 ? "0" : "",
            calories: numericQty === 0 ? "0" : "",
            carbs: typeof prev.baseCarbs === "number" ? numericQty === 0 ? "0" : "" : prev.carbs,
            fat: typeof prev.baseFat === "number" ? numericQty === 0 ? "0" : "" : prev.fat,
            fibre: typeof prev.baseFibre === "number" ? numericQty === 0 ? "0" : "" : prev.fibre
          };
        }
        if (Number.isFinite(numericQty) && numericQty > 0) {
          const multiplier = numericQty / (prev.baseQtyValue || 1);
          return {
            ...prev,
            qty,
            protein: (Math.round(prev.baseProtein * multiplier * 10) / 10).toString(),
            calories: Math.round(prev.baseCalories * multiplier).toString(),
            carbs: typeof prev.baseCarbs === "number" ? (Math.round(prev.baseCarbs * multiplier * 10) / 10).toString() : prev.carbs,
            fat: typeof prev.baseFat === "number" ? (Math.round(prev.baseFat * multiplier * 10) / 10).toString() : prev.fat,
            fibre: typeof prev.baseFibre === "number" ? (Math.round(prev.baseFibre * multiplier * 10) / 10).toString() : prev.fibre
          };
        }
      }
      return { ...prev, qty };
    });
  };
  const validateDraftEntry = () => {
    const name = newFood.name.trim().substring(0, 50);
    if (!name) {
      return { error: "Enter a food name." };
    }
    const qtyTrimmed = newFood.qty.trim().substring(0, 20) || "1 serving";
    const qtyNumMatch = qtyTrimmed.match(/^([+-]?\d+(?:\.\d+)?)/);
    const qtyNum = qtyNumMatch ? Number(qtyNumMatch[1]) : NaN;
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      return { error: "Amount must be greater than 0." };
    }
    const proteinStr = newFood.protein.trim();
    const caloriesStr = newFood.calories.trim();
    const protein = proteinStr === "" ? 0 : Number(proteinStr);
    const calories = caloriesStr === "" ? 0 : Number(caloriesStr);
    if (!Number.isFinite(protein) || !Number.isFinite(calories)) {
      return { error: "Protein and calories must be valid numbers." };
    }
    if (protein < 0 || protein > 500) {
      return { error: "Protein must be between 0 and 500 g." };
    }
    if (calories < 0 || calories > 5e3) {
      return { error: "Calories must be between 0 and 5000 kcal." };
    }
    const carbsCheck = validateOptionalMacro(newFood.carbs, "Carbs", 1500);
    if (carbsCheck.error) return { error: carbsCheck.error };
    const fatCheck = validateOptionalMacro(newFood.fat, "Fat", 500);
    if (fatCheck.error) return { error: fatCheck.error };
    const fibreCheck = validateOptionalMacro(newFood.fibre, "Fibre", 300);
    if (fibreCheck.error) return { error: fibreCheck.error };
    if (protein > 0 && calories <= 0) {
      return { error: "Protein cannot be above 0 when calories are 0." };
    }
    if (protein <= 0 && calories <= 0) {
      return { error: "Enter calories or protein greater than 0." };
    }
    const entry = {
      id: editingEntryId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: activeDateKey,
      meal: selectedMeal,
      foodName: name,
      quantity: qtyTrimmed,
      protein: Math.round(protein * 10) / 10,
      calories: Math.round(calories),
      ...typeof carbsCheck.value === "number" ? { carbs: carbsCheck.value } : {},
      ...typeof fatCheck.value === "number" ? { fat: fatCheck.value } : {},
      ...typeof fibreCheck.value === "number" ? { fibre: fibreCheck.value } : {},
      timestamp: editingEntryId && editingEntryTimestamp ? editingEntryTimestamp : Date.now()
    };
    return { entry };
  };
  const resetDraftFood = () => {
    setNewFood({
      name: "",
      qty: "",
      protein: "",
      calories: "",
      carbs: "",
      fat: "",
      fibre: "",
      baseProtein: 0,
      baseCalories: 0,
      baseQtyValue: 1
    });
    setSaveToLibrary(false);
    setEditingEntryId(null);
    setEditingEntryTimestamp(null);
    setSearchQuery("");
    setShowSearchResults(false);
    setSuggestions([]);
    setFormError(null);
    setSelectedQuickChipId(null);
  };
  const handleApplyQuickAddChip = (chip) => {
    haptics.light();
    setFormError(null);
    setSearchQuery("");
    setSuggestions([]);
    setShowSearchResults(false);
    setSelectedQuickChipId(chip.id);
    setNewFood(buildQuickAddFoodDraft(chip));
  };
  const startEditingEntry = (entry) => {
    haptics.light();
    const numericQty = parseFloat(entry.quantity) || 1;
    setSaveToLibrary(false);
    setSelectedMeal(entry.meal || getDefaultMealForTime());
    setEditingEntryId(entry.id);
    setEditingEntryTimestamp(entry.timestamp || Date.now());
    setNewFood({
      name: entry.foodName,
      qty: entry.quantity || "1 serving",
      protein: String(entry.protein),
      calories: String(entry.calories),
      carbs: typeof entry.carbs === "number" ? String(entry.carbs) : "",
      fat: typeof entry.fat === "number" ? String(entry.fat) : "",
      fibre: typeof entry.fibre === "number" ? String(entry.fibre) : "",
      baseProtein: entry.protein,
      baseCalories: entry.calories,
      baseCarbs: typeof entry.carbs === "number" ? entry.carbs : void 0,
      baseFat: typeof entry.fat === "number" ? entry.fat : void 0,
      baseFibre: typeof entry.fibre === "number" ? entry.fibre : void 0,
      baseQtyValue: numericQty
    });
    setSearchQuery("");
    setShowSearchResults(false);
    setFormError(null);
    setIsAdding(true);
  };
  const saveDraftAsCustomFood = async (entry) => {
    const food = {
      id: Date.now().toString(),
      name: entry.foodName,
      unit: entry.quantity,
      protein: entry.protein,
      calories: entry.calories,
      ...typeof entry.carbs === "number" ? { carbs: entry.carbs } : {},
      ...typeof entry.fat === "number" ? { fat: entry.fat } : {},
      ...typeof entry.fibre === "number" ? { fibre: entry.fibre } : {}
    };
    await dbService.saveCustomFood(food);
    const updatedCustom = await dbService.getCustomFoods();
    setCustomFoods(updatedCustom);
  };
  const draftKcalNum = Number(newFood.calories.trim());
  const draftProteinNum = Number(newFood.protein.trim());
  const hasInvalidZeroCalProtein = newFood.protein.trim() !== "" && Number.isFinite(draftProteinNum) && draftProteinNum > 0 && (newFood.calories.trim() === "" || Number.isFinite(draftKcalNum) && draftKcalNum <= 0);
  const liveMacroWarning = hasInvalidZeroCalProtein ? "Protein cannot be above 0 when calories are 0." : null;
  const isDraftSaveable = newFood.name.trim().length > 0 && !hasInvalidZeroCalProtein && (newFood.calories.trim() !== "" && Number.isFinite(draftKcalNum) && draftKcalNum > 0 || newFood.protein.trim() !== "" && Number.isFinite(draftProteinNum) && draftProteinNum > 0);
  const amountParts = parseAmountParts(newFood.qty);
  const parseNonNegMacro = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return 0;
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? num : 0;
  };
  const liveTotalKcal = Math.round(parseNonNegMacro(newFood.calories));
  const logFoodDateLabel = parseLocalDateKey(activeDateKey).toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric"
  });
  const handleFinalize = async () => {
    const draftResult = validateDraftEntry();
    if (draftResult.error || !draftResult.entry) {
      setFormError(draftResult.error || "Please check your food values.");
      return;
    }
    if (saveToLibrary) {
      await saveDraftAsCustomFood(draftResult.entry);
    }
    await dbService.saveNutrientEntry(draftResult.entry);
    if (editingEntryId) {
      setEntries((prev) => prev.map((e) => e.id === draftResult.entry.id ? draftResult.entry : e));
      showToast(`Updated ${draftResult.entry.foodName}`, "success");
    } else {
      setEntries((prev) => [...prev, draftResult.entry]);
      showToast(`Logged ${draftResult.entry.foodName}`, "success");
    }
    resetDraftFood();
    setIsAdding(false);
    haptics.success();
    loadData();
  };
  const openTargetEditor = () => {
    haptics.light();
    setTargetDraft({
      calories: String(targets.calories),
      proteinPerKg: String((settings == null ? void 0 : settings.targetProteinPerKg) ?? PROTEIN_GRAMS_PER_KG),
      carbs: String(targets.carbs),
      fat: String(targets.fat),
      fibre: String(targets.fibre)
    });
    setTargetEditMode("grams");
    setTargetError(null);
    setIsEditingTargets(true);
  };
  const handleSaveTargets = async (e) => {
    e.preventDefault();
    const cal = Number(targetDraft.calories);
    const protKg = Number(targetDraft.proteinPerKg);
    const carbs = Number(targetDraft.carbs);
    const fat = Number(targetDraft.fat);
    const fibre = Number(targetDraft.fibre);
    if (!Number.isFinite(cal) || cal < 800 || cal > 1e4) {
      setTargetError("Calorie target must be between 800 and 10000 kcal.");
      return;
    }
    if (!Number.isFinite(protKg) || protKg < 0.8 || protKg > 4) {
      setTargetError("Protein target must be between 0.8 and 4.0 g/kg.");
      return;
    }
    if (!Number.isFinite(carbs) || carbs < 0 || carbs > 1500) {
      setTargetError("Carbs target must be between 0 and 1500 g.");
      return;
    }
    if (!Number.isFinite(fat) || fat < 0 || fat > 500) {
      setTargetError("Fat target must be between 0 and 500 g.");
      return;
    }
    if (!Number.isFinite(fibre) || fibre < 0 || fibre > 200) {
      setTargetError("Fibre target must be between 0 and 200 g.");
      return;
    }
    const roundedRatio = Math.round(protKg * 10) / 10;
    const reconciled = computeMacroTargets({
      bodyWeightKg: bodyWeightSource.weight,
      proteinPerKg: roundedRatio,
      fatGrams: fat,
      fibreGrams: fibre,
      ...targetEditMode === "calories" ? { calorieGoal: cal } : { carbsGrams: carbs }
    });
    await updateSettings({
      targetCalories: reconciled.calories,
      targetProteinPerKg: roundedRatio,
      targetCarbsGrams: reconciled.carbs,
      targetFatGrams: reconciled.fat,
      targetFibreGrams: reconciled.fibre
    });
    setIsEditingTargets(false);
    setTargetError(null);
    haptics.success();
    showToast("Daily macro targets updated", "success");
  };
  reactExports.useEffect(() => {
    if (!isAdding) {
      setSuggestions([]);
      setShowSearchResults(false);
      setFormError(null);
      setSearchQuery("");
      setSelectedMeal(getDefaultMealForTime());
    }
  }, [isAdding]);
  const handleHealthSync = async () => {
    setIsSyncing(true);
    haptics.medium();
    try {
      const { hasAll, error } = await healthService.requestPermissions();
      if (!hasAll) {
        showToast(error || "Health Connect permissions are required to sync.", "info");
        setIsSyncing(false);
        return;
      }
      const weight = await healthService.getLatestWeight();
      const sleep = await healthService.getLatestSleep();
      if (weight || sleep) {
        const today = toLocalDateKey(/* @__PURE__ */ new Date());
        const existing = await dbService.getRecovery(today);
        await dbService.saveRecovery({
          date: today,
          proteinGrams: (existing == null ? void 0 : existing.proteinGrams) || 0,
          sleepHours: sleep || (existing == null ? void 0 : existing.sleepHours) || 0,
          bodyWeightKg: weight || (existing == null ? void 0 : existing.bodyWeightKg) || 0
        });
        haptics.success();
        showToast("Health data synced.", "success");
      } else {
        showToast("No new health data found for today.", "info");
      }
    } catch (e) {
      const errorMessage = (e == null ? void 0 : e.message) || String(e);
      if (errorMessage.includes("not installed")) {
        showToast("Health Connect is not installed on this device.", "error");
      } else if (errorMessage.includes("not supported")) {
        showToast("Health Connect is not supported on this device.", "error");
      } else {
        showToast("Failed to sync with Health Connect.", "error");
      }
    } finally {
      setIsSyncing(false);
    }
  };
  const proteinPct = Math.round(totalProtein / Math.max(1, targets.protein) * 100);
  const caloriePct = Math.min(100, Math.round(totalCalories / Math.max(1, targets.calories) * 100));
  const renderMacroStrip = () => {
    const macroCards = [
      { label: "Carbs", data: macroTotals.carbs, target: targets.carbs },
      { label: "Fat", data: macroTotals.fat, target: targets.fat },
      { label: "Fibre", data: macroTotals.fibre, target: targets.fibre }
    ];
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 divide-x divide-[#26282C] border-t border-[#26282C] pt-2", children: macroCards.map((m, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("min-w-0", idx > 0 ? "pl-2.5" : "", idx < 2 ? "pr-2.5" : ""), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] block", children: m.label }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5", children: [
        m.data.total === null ? "—" : `${m.data.total}g`,
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] font-normal text-[#9A9DA3]", children: [
          " / ",
          m.target,
          "g"
        ] })
      ] }),
      m.data.missingCount > 0 && m.data.total !== null && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] block mt-0.5", children: [
        "partial · ",
        m.data.missingCount,
        " missing"
      ] })
    ] }, m.label)) });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full relative", children: [
    compact ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight", children: "Daily nutrition" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] leading-tight truncate mt-0.5", children: entries.length > 0 ? `${entries.length} logged · ${Math.round(totalCalories)} kcal` : "No meals logged today" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: openTargetEditor,
              "aria-label": "Edit macro targets",
              className: "min-w-[44px] min-h-[44px] w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0] inline-flex items-center justify-center",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(SlidersHorizontal, { size: 18, className: "text-[#C87533]" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.medium();
                resetDraftFood();
                setIsAdding(true);
              },
              className: cn(
                "inline-flex items-center justify-center gap-1 h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-semibold text-[#C87533] whitespace-nowrap shrink-0",
                UI_TOKENS.hitY
              ),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 14 }),
                "Log food"
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-5 gap-1.5 pt-2 border-t border-[#26282C]", children: [
        {
          label: "Protein",
          value: `${Math.round(totalProtein)}`,
          target: `${targets.protein}g`,
          pct: Math.min(100, proteinPct),
          barClass: "bg-[#C87533]"
        },
        {
          label: "Calories",
          value: `${Math.round(totalCalories)}`,
          target: `${targets.calories}`,
          pct: caloriePct,
          barClass: "bg-[#9A9DA3]"
        },
        {
          label: "Carbs",
          value: macroTotals.carbs.total === null ? "—" : `${macroTotals.carbs.total}`,
          target: `${targets.carbs}g`,
          pct: macroTotals.carbs.total === null ? 0 : Math.min(100, Math.round(macroTotals.carbs.total / Math.max(1, targets.carbs) * 100)),
          barClass: "bg-[#9A9DA3]"
        },
        {
          label: "Fat",
          value: macroTotals.fat.total === null ? "—" : `${macroTotals.fat.total}`,
          target: `${targets.fat}g`,
          pct: macroTotals.fat.total === null ? 0 : Math.min(100, Math.round(macroTotals.fat.total / Math.max(1, targets.fat) * 100)),
          barClass: "bg-[#9A9DA3]"
        },
        {
          label: "Fibre",
          value: macroTotals.fibre.total === null ? "—" : `${macroTotals.fibre.total}`,
          target: `${targets.fibre}g`,
          pct: macroTotals.fibre.total === null ? 0 : Math.min(100, Math.round(macroTotals.fibre.total / Math.max(1, targets.fibre) * 100)),
          barClass: "bg-[#9A9DA3]"
        }
      ].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] leading-none block truncate", children: m.label }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums leading-tight mt-0.5 truncate", children: [
          m.value,
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] font-normal text-[#9A9DA3]", children: [
            "/",
            m.target
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1 w-full bg-[#0E0F10] rounded-full overflow-hidden mt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("h-full rounded-full", m.barClass), style: { width: `${m.pct}%` } }) })
      ] }, m.label)) }),
      entries.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C] border-t border-[#26282C]", children: entries.slice(-3).reverse().map((entry) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "min-h-[56px] max-h-[64px] py-2 flex items-center justify-between gap-2",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] truncate leading-tight", children: entry.foodName }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums truncate", children: [
                entry.quantity,
                " · ",
                entry.calories,
                " kcal",
                typeof entry.carbs === "number" ? ` · C ${entry.carbs}g` : "",
                typeof entry.fat === "number" ? ` · F ${entry.fat}g` : "",
                typeof entry.fibre === "number" ? ` · Fib ${entry.fibre}g` : ""
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-semibold text-[#C87533] tabular-nums", children: [
                entry.protein,
                "g"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: async () => {
                    haptics.light();
                    await dbService.deleteNutrientEntry(entry.id);
                    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
                    window.dispatchEvent(new CustomEvent("sculptr-data-changed", { detail: { scope: "nutrition" } }));
                  },
                  "aria-label": `Remove ${entry.foodName}`,
                  className: "min-w-[44px] min-h-[44px] rounded-full text-[#9A9DA3] hover:text-[#C87533] flex items-center justify-center",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 18 })
                }
              )
            ] })
          ]
        },
        entry.id
      )) })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Food tracking" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] truncate", children: bodyWeightSource.isDefault ? "No body weight logged · default protein target" : `Protein target based on ${bodyWeightSource.weight} kg` })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: openTargetEditor,
              className: cn(
                "h-[32px] flex items-center gap-1.5 px-3 rounded-full border border-[#26282C] bg-[#0E0F10] text-[0.8125rem] font-medium text-[#F2F2F0]",
                UI_TOKENS.hitY
              ),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(SlidersHorizontal, { size: 14, className: "text-[#C87533]" }),
                "Targets"
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: handleHealthSync,
              disabled: isSyncing,
              "aria-label": "Sync health",
              className: "w-[44px] h-[44px] flex items-center justify-center rounded-full border border-[#26282C] bg-[#0E0F10] text-[#F2F2F0] disabled:opacity-40",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 18, className: cn(isSyncing && "animate-spin") })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[48px] px-1 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setConfirmClearDay(false);
              setSelectedDateKey((prev) => shiftLocalDateKey(prev, -1));
            },
            "aria-label": "Previous day",
            className: "w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#9A9DA3] hover:text-[#F2F2F0]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { size: 20 })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              if (selectedDateKey !== todayKey) {
                haptics.light();
                setConfirmClearDay(false);
                setSelectedDateKey(todayKey);
              }
            },
            "aria-label": selectedDateKey === todayKey ? "Viewing today" : "Jump to today",
            className: "min-h-[44px] px-2 text-[0.9375rem] font-semibold text-[#F2F2F0] inline-flex items-center gap-1.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: activeDateLabel }),
              selectedDateKey !== todayKey && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#C87533]", children: "· Today" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            disabled: selectedDateKey >= todayKey,
            onClick: () => {
              haptics.light();
              setConfirmClearDay(false);
              setSelectedDateKey((prev) => {
                const next = shiftLocalDateKey(prev, 1);
                return next <= todayKey ? next : prev;
              });
            },
            "aria-label": "Next day",
            className: "w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#9A9DA3] hover:text-[#F2F2F0] disabled:opacity-30",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 20 })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#26282C] border-t border-[#26282C]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 sm:py-0 sm:pt-2.5 sm:pr-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between text-[0.75rem] text-[#9A9DA3] mb-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Protein" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#F2F2F0] font-semibold tabular-nums", children: [
              Math.round(totalProtein),
              "g / ",
              targets.protein,
              "g"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 w-full bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "h-full bg-[#C87533] rounded-full transition-[width] duration-200",
              style: { width: `${Math.min(100, proteinPct)}%` }
            }
          ) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2.5 sm:py-0 sm:pt-2.5 sm:pl-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between text-[0.75rem] text-[#9A9DA3] mb-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Calories" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#F2F2F0] font-semibold tabular-nums", children: [
              Math.round(totalCalories),
              " / ",
              targets.calories,
              " kcal"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 w-full bg-[#26282C] rounded-full overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "h-full bg-[#9A9DA3] rounded-full transition-[width] duration-200",
              style: { width: `${caloriePct}%` }
            }
          ) })
        ] })
      ] }),
      renderMacroStrip(),
      quickLogTiles.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#26282C] pt-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Quick add" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: quickLogTiles.map((foodName) => {
          const food = customFoods.find((f) => f.name === foodName) || foodDatabase.find((f) => f.name === foodName);
          if (!food) return null;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: async () => {
                haptics.medium();
                const entry = {
                  id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  date: activeDateKey,
                  foodName,
                  quantity: food.unit || "1 serving",
                  protein: food.protein ?? 0,
                  calories: food.calories ?? 0,
                  ...typeof food.carbs === "number" ? { carbs: food.carbs } : {},
                  ...typeof food.fat === "number" ? { fat: food.fat } : {},
                  ...typeof food.fibre === "number" ? { fibre: food.fibre } : {},
                  timestamp: Date.now()
                };
                await dbService.saveNutrientEntry(entry);
                setEntries((prev) => [...prev, entry]);
                showToast(`Logged ${foodName}`, "success");
                loadData();
              },
              className: cn(
                "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5 snap-start",
                UI_TOKENS.hitY
              ),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 13, className: "text-[#C87533]" }),
                foodName
              ]
            },
            foodName
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 border-t border-[#26282C] pt-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: [
            activeDateLabel,
            "'s food (",
            entries.length,
            ")"
          ] }),
          entries.length > 0 && !confirmClearDay && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setConfirmClearDay(true);
              },
              className: "min-h-[44px] min-w-[44px] px-2 text-[0.75rem] font-medium text-[#C87533]",
              children: "Clear day"
            }
          )
        ] }),
        confirmClearDay && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] text-[#C87533]", children: [
            "Clear ",
            activeDateLabel.toLowerCase(),
            "'s entries?"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setConfirmClearDay(false),
                className: "h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0]",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: async () => {
                  haptics.medium();
                  await dbService.clearNutrientEntriesForDate(activeDateKey);
                  setEntries([]);
                  setConfirmClearDay(false);
                  showToast(`Cleared ${activeDateLabel.toLowerCase()}'s entries`, "info");
                },
                className: "h-[48px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold",
                children: "Clear"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C] max-h-[280px] overflow-y-auto no-scrollbar", children: entries.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-4 text-center text-[0.8125rem] text-[#9A9DA3]", children: [
          "No meals logged for ",
          activeDateLabel.toLowerCase(),
          "."
        ] }) : entries.map((entry) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "min-h-[56px] max-h-[64px] py-2 flex items-center justify-between gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: entry.foodName }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums truncate leading-tight mt-0.5", children: [
                  entry.quantity,
                  " · ",
                  entry.calories,
                  " kcal",
                  typeof entry.carbs === "number" ? ` · C ${entry.carbs}g` : "",
                  typeof entry.fat === "number" ? ` · F ${entry.fat}g` : "",
                  typeof entry.fibre === "number" ? ` · Fib ${entry.fibre}g` : ""
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-0.5 shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-semibold text-[#C87533] tabular-nums mr-1", children: [
                  entry.protein,
                  "g"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => startEditingEntry(entry),
                    "aria-label": `Edit ${entry.foodName}`,
                    className: "w-[44px] h-[44px] rounded-full text-[#9A9DA3] hover:text-[#F2F2F0] flex items-center justify-center",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 18 })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: async () => {
                      haptics.light();
                      await dbService.deleteNutrientEntry(entry.id);
                      setEntries((prev) => prev.filter((e) => e.id !== entry.id));
                    },
                    "aria-label": `Remove ${entry.foodName}`,
                    className: "w-[44px] h-[44px] rounded-full text-[#9A9DA3] hover:text-[#C87533] flex items-center justify-center",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 18 })
                  }
                )
              ] })
            ]
          },
          entry.id
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.medium();
            resetDraftFood();
            setIsAdding(true);
          },
          className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem] flex items-center justify-center gap-2",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16 }),
            "Log food"
          ]
        }
      )
    ] }),
    mounted && reactDomExports.createPortal(
      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isEditingTargets && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            ...BACKDROP_MOTION_PROPS,
            onClick: () => setIsEditingTargets(false),
            className: "absolute inset-0 bg-black/75"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.form,
          {
            ...SHEET_MOTION_PROPS,
            onSubmit: handleSaveTargets,
            className: "relative w-full max-w-sm p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] bg-[#17181A] rounded-t-[16px] sm:rounded-[16px] border border-[#26282C] z-[10000] space-y-3",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Macro targets" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Customise your daily intake targets" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setIsEditingTargets(false),
                    "aria-label": "Close macro targets",
                    className: UI_TOKENS.iconCircle,
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "target-calories", className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Calories (kcal)" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "target-calories",
                      type: "number",
                      inputMode: "numeric",
                      value: targetDraft.calories,
                      onChange: (e) => {
                        const val = e.target.value;
                        setTargetEditMode("calories");
                        const calNum = Number(val);
                        const protNum = Number(targetDraft.proteinPerKg);
                        const fatNum = Number(targetDraft.fat);
                        if (val.trim() !== "" && Number.isFinite(calNum) && calNum > 0) {
                          const preview = computeMacroTargets({
                            bodyWeightKg: bodyWeightSource.weight,
                            proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
                            fatGrams: Number.isFinite(fatNum) && fatNum >= 0 ? fatNum : targets.fat,
                            calorieGoal: calNum
                          });
                          setTargetDraft({ ...targetDraft, calories: val, carbs: String(preview.carbs) });
                        } else {
                          setTargetDraft({ ...targetDraft, calories: val });
                        }
                      },
                      className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "target-protein-kg", className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Protein (g/kg)" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "target-protein-kg",
                      type: "number",
                      step: "0.1",
                      inputMode: "decimal",
                      value: targetDraft.proteinPerKg,
                      onChange: (e) => {
                        const val = e.target.value;
                        setTargetEditMode("grams");
                        const protNum = Number(val);
                        const carbsNum = Number(targetDraft.carbs);
                        const fatNum = Number(targetDraft.fat);
                        if (val.trim() !== "" && Number.isFinite(protNum) && protNum > 0) {
                          const preview = computeMacroTargets({
                            bodyWeightKg: bodyWeightSource.weight,
                            proteinPerKg: protNum,
                            carbsGrams: Number.isFinite(carbsNum) && carbsNum >= 0 ? carbsNum : targets.carbs,
                            fatGrams: Number.isFinite(fatNum) && fatNum >= 0 ? fatNum : targets.fat
                          });
                          setTargetDraft({ ...targetDraft, proteinPerKg: val, calories: String(preview.calories) });
                        } else {
                          setTargetDraft({ ...targetDraft, proteinPerKg: val });
                        }
                      },
                      className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "target-carbs", className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Carbs (g)" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "target-carbs",
                      type: "number",
                      inputMode: "numeric",
                      value: targetDraft.carbs,
                      onChange: (e) => {
                        const val = e.target.value;
                        setTargetEditMode("grams");
                        const carbsNum = Number(val);
                        const protNum = Number(targetDraft.proteinPerKg);
                        const fatNum = Number(targetDraft.fat);
                        if (val.trim() !== "" && Number.isFinite(carbsNum) && carbsNum >= 0) {
                          const preview = computeMacroTargets({
                            bodyWeightKg: bodyWeightSource.weight,
                            proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
                            carbsGrams: carbsNum,
                            fatGrams: Number.isFinite(fatNum) && fatNum >= 0 ? fatNum : targets.fat
                          });
                          setTargetDraft({ ...targetDraft, carbs: val, calories: String(preview.calories) });
                        } else {
                          setTargetDraft({ ...targetDraft, carbs: val });
                        }
                      },
                      className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "target-fat", className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Fat (g)" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "target-fat",
                      type: "number",
                      inputMode: "numeric",
                      value: targetDraft.fat,
                      onChange: (e) => {
                        const val = e.target.value;
                        setTargetEditMode("grams");
                        const fatNum = Number(val);
                        const protNum = Number(targetDraft.proteinPerKg);
                        const carbsNum = Number(targetDraft.carbs);
                        if (val.trim() !== "" && Number.isFinite(fatNum) && fatNum >= 0) {
                          const preview = computeMacroTargets({
                            bodyWeightKg: bodyWeightSource.weight,
                            proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
                            carbsGrams: Number.isFinite(carbsNum) && carbsNum >= 0 ? carbsNum : targets.carbs,
                            fatGrams: fatNum
                          });
                          setTargetDraft({ ...targetDraft, fat: val, calories: String(preview.calories) });
                        } else {
                          setTargetDraft({ ...targetDraft, fat: val });
                        }
                      },
                      className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col-span-2 space-y-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "target-fibre", className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Fibre (g)" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "target-fibre",
                      type: "number",
                      inputMode: "numeric",
                      value: targetDraft.fibre,
                      onChange: (e) => setTargetDraft({ ...targetDraft, fibre: e.target.value }),
                      className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]"
                    }
                  )
                ] })
              ] }),
              targetError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.8125rem] text-[#C87533]", children: targetError }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setIsEditingTargets(false),
                    className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]",
                    children: "Cancel"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "submit",
                    className: "h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold",
                    children: "Save targets"
                  }
                )
              ] })
            ]
          }
        )
      ] }) }),
      document.body
    ),
    mounted && reactDomExports.createPortal(
      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isAdding && /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          ...SHEET_MOTION_PROPS,
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": "log-food-sheet-title",
          className: "fixed inset-0 z-[9999] bg-[#0E0F10] [font-family:-apple-system,BlinkMacSystemFont,'SF_Pro_Text',sans-serif] flex flex-col overflow-hidden",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full sm:max-w-lg sm:mx-auto flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-[env(safe-area-inset-top)] pb-[max(env(safe-area-inset-bottom),24px)]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[48px] flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    resetDraftFood();
                    setIsAdding(false);
                  },
                  className: "min-h-[44px] min-w-[44px] inline-flex items-center justify-start bg-transparent text-[0.9375rem] font-normal text-[#C87533] focus:outline-none focus-visible:underline cursor-pointer",
                  children: "Cancel"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  disabled: !isDraftSaveable,
                  "aria-disabled": !isDraftSaveable,
                  onClick: handleFinalize,
                  className: cn(
                    "min-h-[44px] min-w-[44px] inline-flex items-center justify-end bg-transparent text-[0.9375rem] font-semibold focus:outline-none focus-visible:underline",
                    isDraftSaveable ? "text-[#C87533] cursor-pointer" : "text-[#9A9DA3] cursor-not-allowed"
                  ),
                  children: editingEntryId ? "Save" : "Add"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "h1",
              {
                id: "log-food-sheet-title",
                className: "mt-2 text-[1.375rem] font-bold text-[#F2F2F0] leading-tight tracking-[-0.02em]",
                children: "Log Food"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-[0.8125rem] text-[#9A9DA3]", children: logFoodDateLabel }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] px-3.5 flex items-center gap-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { size: 18, "aria-hidden": "true", className: "text-[#9A9DA3] shrink-0" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  id: "log-food-search",
                  type: "text",
                  placeholder: "Search food",
                  "aria-label": "Search food",
                  value: searchQuery,
                  onChange: (e) => handleSearchChange(e.target.value),
                  className: "w-full h-full bg-transparent border-0 outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] focus:outline-none"
                }
              ),
              searchQuery && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setSearchQuery("");
                    setSuggestions([]);
                    setShowSearchResults(false);
                  },
                  "aria-label": "Clear search",
                  className: "w-[44px] h-[44px] -mr-2 inline-flex items-center justify-center bg-transparent text-[#9A9DA3] hover:text-[#F2F2F0] shrink-0 focus:outline-none",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 18 })
                }
              )
            ] }),
            showSearchResults && searchQuery.trim().length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden max-h-[224px] overflow-y-auto no-scrollbar", children: suggestions.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  setFormError(null);
                  setNewFood((prev) => ({ ...prev, name: searchQuery.trim() }));
                  setSearchQuery("");
                  setShowSearchResults(false);
                },
                className: "w-full min-h-[56px] px-4 text-left flex items-center justify-between gap-3 bg-transparent focus:outline-none",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.9375rem] text-[#F2F2F0] truncate", children: [
                    "Use “",
                    searchQuery.trim(),
                    "”"
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] text-[#9A9DA3] shrink-0", children: "Custom" })
                ]
              }
            ) : suggestions.map((s, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  selectSuggestion(s);
                },
                className: "w-full min-h-[56px] px-4 text-left flex items-center justify-between gap-3 bg-transparent focus:outline-none",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] text-[#F2F2F0] truncate min-w-0", children: s.name }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] text-[#9A9DA3] tabular-nums shrink-0", children: [
                    s.calories,
                    " kcal · ",
                    s.protein,
                    "g"
                  ] })
                ]
              },
              `${s.name}-${idx}`
            )) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] font-medium text-[#9A9DA3] px-0.5", children: "Typical values — edit before saving" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "flex flex-wrap gap-2",
                  role: "group",
                  "aria-label": "Quick add typical foods",
                  children: QUICK_ADD_TYPICAL_FOODS.map((chip) => {
                    const isSelected = selectedQuickChipId === chip.id;
                    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        "aria-pressed": isSelected,
                        onClick: () => handleApplyQuickAddChip(chip),
                        className: cn(
                          "min-h-[44px] px-3 py-1.5 rounded-[12px] border text-left transition-colors inline-flex flex-col justify-center max-w-full",
                          isSelected ? "bg-[#17181A] border-[#C87533] text-[#F2F2F0]" : "bg-[#17181A] border-[#26282C] text-[#F2F2F0] hover:border-[#C87533]/60"
                        ),
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-medium leading-tight", children: chip.label }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums leading-tight", children: [
                            chip.protein,
                            "g P · ",
                            chip.calories,
                            " kcal",
                            typeof chip.carbs === "number" ? ` · ${chip.carbs}g C` : "",
                            typeof chip.fat === "number" ? ` · ${chip.fat}g F` : ""
                          ] })
                        ]
                      },
                      chip.id
                    );
                  })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 flex items-center justify-between gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "log-food-name", className: "text-[0.9375rem] text-[#F2F2F0] shrink-0", children: "Food name" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    id: "log-food-name",
                    type: "text",
                    placeholder: "Required",
                    value: newFood.name,
                    onChange: (e) => {
                      setFormError(null);
                      setNewFood({ ...newFood, name: e.target.value });
                    },
                    className: "flex-1 min-w-[110px] h-[48px] text-right bg-transparent border-0 outline-none text-[0.9375rem] text-[#9A9DA3] placeholder:text-[#9A9DA3]/60 focus:outline-none focus:text-[#F2F2F0]"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 flex items-center justify-between gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "log-food-meal", className: "text-[0.9375rem] text-[#F2F2F0] shrink-0", children: "Meal" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative inline-flex items-center justify-end gap-1.5 min-h-[44px]", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] text-[#9A9DA3] pointer-events-none", children: selectedMeal }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 16, "aria-hidden": "true", className: "text-[#9A9DA3] pointer-events-none shrink-0" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "select",
                    {
                      id: "log-food-meal",
                      "aria-label": "Meal",
                      value: selectedMeal,
                      onChange: (e) => {
                        haptics.light();
                        setSelectedMeal(e.target.value);
                      },
                      className: "absolute inset-0 w-full h-full opacity-0 bg-transparent cursor-pointer focus:outline-none",
                      children: MEAL_OPTIONS.map((meal) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: meal, children: meal }, meal))
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 flex items-center justify-between gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "log-food-amount", className: "text-[0.9375rem] text-[#F2F2F0] shrink-0", children: "Amount" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2 min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "log-food-amount",
                      type: "text",
                      inputMode: "decimal",
                      "aria-label": "Amount",
                      placeholder: "100",
                      value: amountParts.amount,
                      onChange: (e) => {
                        const nextAmt = e.target.value;
                        const sep = amountParts.unit === "g" || amountParts.unit === "ml" || amountParts.unit === "oz" ? "" : " ";
                        handleQtyChange(nextAmt.trim() ? `${nextAmt}${sep}${amountParts.unit}` : "");
                      },
                      className: "w-[110px] h-[48px] text-right bg-transparent border-0 outline-none text-[0.9375rem] tabular-nums text-[#9A9DA3] placeholder:text-[#9A9DA3]/60 focus:outline-none focus:text-[#F2F2F0]"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative inline-flex items-center gap-1 min-h-[44px] shrink-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] text-[#9A9DA3] pointer-events-none", children: amountParts.unit }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, "aria-hidden": "true", className: "text-[#9A9DA3] pointer-events-none shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "select",
                      {
                        id: "log-food-unit",
                        "aria-label": "Amount unit",
                        value: amountParts.unit,
                        onChange: (e) => {
                          const nextUnit = e.target.value;
                          const amt = amountParts.amount || "1";
                          const sep = nextUnit === "g" || nextUnit === "ml" || nextUnit === "oz" ? "" : " ";
                          handleQtyChange(`${amt}${sep}${nextUnit}`);
                        },
                        className: "absolute inset-0 w-full h-full opacity-0 bg-transparent cursor-pointer focus:outline-none",
                        children: [
                          !AMOUNT_UNITS.includes(amountParts.unit) && /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: amountParts.unit, children: amountParts.unit }),
                          AMOUNT_UNITS.map((u) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: u, children: u }, u))
                        ]
                      }
                    )
                  ] })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 mb-2 px-4 text-[0.8125rem] text-[#9A9DA3] uppercase tracking-wide", children: "Nutrition" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
              {
                id: "log-food-protein",
                label: "Protein g",
                placeholder: "0",
                value: newFood.protein,
                onChange: (val) => setNewFood({ ...newFood, protein: val })
              },
              {
                id: "log-food-calories",
                label: "Calories kcal",
                placeholder: "0",
                value: newFood.calories,
                onChange: (val) => setNewFood({ ...newFood, calories: val })
              },
              {
                id: "log-food-carbs",
                label: "Carbs g",
                placeholder: "—",
                value: newFood.carbs,
                onChange: (val) => setNewFood({ ...newFood, carbs: val })
              },
              {
                id: "log-food-fat",
                label: "Fat g",
                placeholder: "—",
                value: newFood.fat,
                onChange: (val) => setNewFood({ ...newFood, fat: val })
              },
              {
                id: "log-food-fibre",
                label: "Fibre g",
                placeholder: "—",
                value: newFood.fibre,
                onChange: (val) => setNewFood({ ...newFood, fibre: val })
              }
            ].map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 flex items-center justify-between gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: row.id, className: "text-[0.9375rem] text-[#F2F2F0] shrink-0", children: row.label }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  id: row.id,
                  type: "text",
                  inputMode: "decimal",
                  placeholder: row.placeholder,
                  value: row.value,
                  onChange: (e) => {
                    setFormError(null);
                    row.onChange(e.target.value);
                  },
                  className: "w-[110px] h-[48px] text-right bg-transparent border-0 outline-none text-[0.9375rem] tabular-nums text-[#9A9DA3] placeholder:text-[#9A9DA3]/60 focus:outline-none focus:text-[#F2F2F0]"
                }
              )
            ] }, row.id)) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] px-4 flex items-center justify-between gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "label",
                {
                  htmlFor: "save-to-library-switch",
                  className: "text-[0.9375rem] text-[#F2F2F0] cursor-pointer select-none truncate",
                  children: "Save to library"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  id: "save-to-library-switch",
                  type: "button",
                  role: "switch",
                  "aria-label": "Save to library",
                  "aria-checked": saveToLibrary,
                  onClick: () => {
                    haptics.light();
                    setSaveToLibrary((prev) => !prev);
                  },
                  className: "min-w-[51px] min-h-[44px] inline-flex items-center justify-end shrink-0 rounded-full bg-transparent cursor-pointer",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: cn(
                        "w-[51px] h-[31px] rounded-full p-[2px] transition-colors flex items-center",
                        saveToLibrary ? "bg-[#34C759]" : "bg-[#26282C]"
                      ),
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: cn(
                            "w-[27px] h-[27px] rounded-full bg-[#F2F2F0] transition-transform",
                            saveToLibrary ? "translate-x-[20px]" : "translate-x-0"
                          )
                        }
                      )
                    }
                  )
                }
              )
            ] }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 rounded-[16px] bg-[#17181A] border border-[#26282C] h-[56px] px-4 flex items-center justify-between gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] text-[#C87533]", children: "Total" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[1.0625rem] font-semibold tabular-nums text-[#C87533]", children: [
                liveTotalKcal,
                " kcal"
              ] })
            ] }),
            (formError || liveMacroWarning) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "mt-3 px-4 text-[0.8125rem] text-[#C87533]", children: formError || liveMacroWarning })
          ] })
        }
      ) }),
      document.body
    )
  ] });
};
const SUB_MUSCLE_FACES = [
  { id: "front-abs-upper", subId: "abs-upper", view: "front", side: "center", d: "M 286 466 L 288.8 464.4 L 292.7 462 L 297.3 459.5 L 301.9 457.3 L 306 456 L 309.6 456 L 313 457 L 316.3 458.3 L 319.6 459.5 L 323 460 L 326.4 459.5 L 329.7 458.3 L 333 457 L 336.4 456 L 340 456 L 344.1 457.3 L 348.7 459.5 L 353.3 462 L 357.2 464.4 L 360 466 L 360.9 471.4 L 362.3 479.1 L 363.8 488.1 L 365.2 497.4 L 366 506 L 366.2 514.6 L 366.1 523.9 L 365.7 532.9 L 365.2 540.6 L 365 546 L 362.1 545.6 L 358.1 545.1 L 353.4 544.5 L 348.5 544.1 L 344 544 L 339.8 544.4 L 335.6 545.1 L 331.4 546 L 327.2 546.7 L 323 547 L 318.8 546.7 L 314.6 546 L 310.4 545.1 L 306.2 544.4 L 302 544 L 297.5 544.1 L 292.6 544.5 L 287.9 545.1 L 283.9 545.6 L 281 546 L 280.8 540.6 L 280.3 532.9 L 279.9 523.9 L 279.8 514.6 L 280 506 L 280.8 497.4 L 282.2 488.1 L 283.7 479.1 L 285.1 471.4 Z" },
  { id: "front-abs-lower", subId: "abs-lower", view: "front", side: "center", d: "M 281 546 L 283.9 545.6 L 287.9 545.1 L 292.6 544.5 L 297.5 544.1 L 302 544 L 306.2 544.4 L 310.4 545.1 L 314.6 546 L 318.8 546.7 L 323 547 L 327.2 546.7 L 331.4 546 L 335.6 545.1 L 339.8 544.4 L 344 544 L 348.5 544.1 L 353.4 544.5 L 358.1 545.1 L 362.1 545.6 L 365 546 L 364.4 552.6 L 363.6 562 L 362.6 572.9 L 361.4 584 L 360 594 L 358.2 603.5 L 355.9 613.2 L 353.5 622.5 L 351.4 630.4 L 350 636 L 346.3 637.3 L 341.1 639.4 L 335.1 641.6 L 328.8 643.3 L 323 644 L 317.2 643.3 L 310.9 641.6 L 304.9 639.4 L 299.7 637.3 L 296 636 L 294.6 630.4 L 292.5 622.5 L 290.1 613.2 L 287.8 603.5 L 286 594 L 284.6 584 L 283.4 572.9 L 282.4 562 L 281.6 552.6 Z" },
  { id: "front-chest-upper-left", subId: "chest-upper", view: "front", side: "left", d: "M 315 376 L 310 376 L 302.8 376.1 L 294.5 376 L 285.9 375.7 L 278 375 L 270.7 373.8 L 263.3 372.3 L 256 370.4 L 248.9 368.3 L 242 366 L 235 363.1 L 227.8 359.7 L 220.9 356.2 L 215.1 353.1 L 211 351 L 212.9 349.8 L 215.4 348 L 218.5 346 L 222.1 343.9 L 226 342 L 230.4 340.2 L 235.2 338.4 L 240.5 336.6 L 246.1 335.1 L 252 334 L 258.4 333.2 L 265.4 332.7 L 272.6 332.5 L 279.6 332.6 L 286 333 L 292.1 334 L 298.2 335.6 L 303.9 337.3 L 308.6 338.9 L 312 340 Z" },
  { id: "front-chest-upper-right", subId: "chest-upper", view: "front", side: "right", d: "M 334 340 L 337.4 338.9 L 342.1 337.3 L 347.8 335.6 L 353.9 334 L 360 333 L 366.4 332.6 L 373.4 332.5 L 380.6 332.7 L 387.6 333.2 L 394 334 L 399.9 335.1 L 405.5 336.6 L 410.8 338.4 L 415.6 340.2 L 420 342 L 423.9 343.9 L 427.5 346 L 430.6 348 L 433.1 349.8 L 435 351 L 430.9 353.1 L 425.1 356.2 L 418.2 359.7 L 411 363.1 L 404 366 L 397.1 368.3 L 390 370.4 L 382.7 372.3 L 375.3 373.8 L 368 375 L 360.1 375.7 L 351.5 376 L 343.2 376.1 L 336 376 L 331 376 Z" },
  { id: "front-chest-mid-left", subId: "chest-mid", view: "front", side: "left", d: "M 215.1 353.1 L 220.9 356.2 L 227.8 359.7 L 235 363.1 L 242 366 L 248.9 368.3 L 256 370.4 L 263.3 372.3 L 270.7 373.8 L 278 375 L 285.9 375.7 L 294.5 376 L 302.8 376.1 L 310 376 L 315 376 L 314 418 L 309.7 418.8 L 303.7 420 L 296.6 421.3 L 289.2 422.7 L 282 424 L 275 425.2 L 267.6 426.5 L 260.2 427.7 L 252.9 428.9 L 246 430 L 239.1 431 L 232.1 431.9 L 225.6 432.8 L 220 433.5 L 216 434 L 215.1 431.4 L 213.8 427.9 L 212.4 423.7 L 211 419.2 L 210 415 L 209.3 410.9 L 208.9 406.7 L 208.5 402.5 L 208.3 398.2 L 208 394 L 207.7 389.8 L 207.3 385.6 L 207 381.5 L 206.9 377.3 L 207 373 L 207.5 368.3 L 208.4 363.2 L 209.4 358.3 L 210.4 354 L 211 351 Z" },
  { id: "front-chest-mid-right", subId: "chest-mid", view: "front", side: "right", d: "M 435 351 L 435.6 354 L 436.6 358.3 L 437.6 363.2 L 438.5 368.3 L 439 373 L 439.1 377.3 L 439 381.5 L 438.7 385.6 L 438.3 389.8 L 438 394 L 437.7 398.2 L 437.5 402.5 L 437.1 406.7 L 436.7 410.9 L 436 415 L 435 419.2 L 433.6 423.7 L 432.2 427.9 L 430.9 431.4 L 430 434 L 426 433.5 L 420.4 432.8 L 413.9 431.9 L 406.9 431 L 400 430 L 393.1 428.9 L 385.8 427.7 L 378.4 426.5 L 371 425.2 L 364 424 L 356.8 422.7 L 349.4 421.3 L 342.3 420 L 336.3 418.8 L 332 418 L 331 376 L 336 376 L 343.2 376.1 L 351.5 376 L 360.1 375.7 L 368 375 L 375.3 373.8 L 382.7 372.3 L 390 370.4 L 397.1 368.3 L 404 366 L 411 363.1 L 418.2 359.7 L 425.1 356.2 L 430.9 353.1 Z" },
  { id: "front-chest-lower-left", subId: "chest-lower", view: "front", side: "left", d: "M 220 433.5 L 225.6 432.8 L 232.1 431.9 L 239.1 431 L 246 430 L 252.9 428.9 L 260.2 427.7 L 267.6 426.5 L 275 425.2 L 282 424 L 289.2 422.7 L 296.6 421.3 L 303.7 420 L 309.7 418.8 L 314 418 L 313.5 420.8 L 313 424.7 L 312.2 429.3 L 311 433.9 L 309 438 L 306.3 441.8 L 303 445.5 L 299.2 449.1 L 294.9 452.4 L 290 455 L 284.4 457.1 L 277.9 458.9 L 271.1 460.2 L 264.4 460.9 L 258 461 L 251.9 460.3 L 245.8 458.9 L 240 457 L 234.6 454.6 L 230 452 L 226.1 448.7 L 222.7 444.6 L 219.9 440.3 L 217.7 436.6 L 216 434 Z" },
  { id: "front-chest-lower-right", subId: "chest-lower", view: "front", side: "right", d: "M 430 434 L 428.3 436.6 L 426.1 440.3 L 423.3 444.6 L 419.9 448.7 L 416 452 L 411.4 454.6 L 406 457 L 400.2 458.9 L 394.1 460.3 L 388 461 L 381.6 460.9 L 374.9 460.2 L 368.1 458.9 L 361.6 457.1 L 356 455 L 351.1 452.4 L 346.8 449.1 L 343 445.5 L 339.7 441.8 L 337 438 L 335 433.9 L 333.8 429.3 L 333 424.7 L 332.5 420.8 L 332 418 L 336.3 418.8 L 342.3 420 L 349.4 421.3 L 356.8 422.7 L 364 424 L 371 425.2 L 378.4 426.5 L 385.8 427.7 L 393.1 428.9 L 400 430 L 406.9 431 L 413.9 431.9 L 420.4 432.8 L 426 433.5 Z" },
  { id: "front-delt-front-left", subId: "delt-front", view: "front", side: "left", d: "M 165 435 L 165.3 431.4 L 165.8 426.4 L 166.4 420.5 L 167.1 414.2 L 168 408 L 169.1 401.8 L 170.5 395.3 L 171.9 388.7 L 173.5 382.2 L 175 376 L 176.7 369.8 L 178.5 363.5 L 180.3 357.6 L 181.9 352.6 L 183 349 L 184.5 348.4 L 186.6 347.4 L 189.1 346.4 L 191.6 345.5 L 194 345 L 196.4 344.9 L 198.9 345.1 L 201.4 345.4 L 203.5 345.8 L 205 346 L 204.3 351.2 L 203.4 358.7 L 202.2 367.3 L 200.7 376 L 199 384 L 196.8 391.2 L 194.2 398.3 L 191.3 405.2 L 188.5 411.8 L 186 418 L 183.6 424.1 L 181.3 430.2 L 179.1 435.9 L 177.3 440.6 L 176 444 Z" },
  { id: "front-delt-front-right", subId: "delt-front", view: "front", side: "right", d: "M 470 444 L 468.7 440.6 L 466.9 435.9 L 464.7 430.2 L 462.4 424.1 L 460 418 L 457.5 411.8 L 454.7 405.2 L 451.8 398.3 L 449.2 391.2 L 447 384 L 445.3 376 L 443.8 367.3 L 442.6 358.7 L 441.7 351.2 L 441 346 L 442.5 345.8 L 444.6 345.4 L 447.1 345.1 L 449.6 344.9 L 452 345 L 454.4 345.5 L 456.9 346.4 L 459.4 347.4 L 461.5 348.4 L 463 349 L 464.1 352.6 L 465.7 357.6 L 467.5 363.5 L 469.3 369.8 L 471 376 L 472.5 382.2 L 474.1 388.7 L 475.5 395.3 L 476.9 401.8 L 478 408 L 478.9 414.2 L 479.6 420.5 L 480.2 426.4 L 480.7 431.4 L 481 435 Z" },
  { id: "front-delt-side-left", subId: "delt-side", view: "front", side: "left", d: "M 181.9 352.6 L 180.3 357.6 L 178.5 363.5 L 176.7 369.8 L 175 376 L 173.5 382.2 L 171.9 388.7 L 170.5 395.3 L 169.1 401.8 L 168 408 L 167.1 414.2 L 166.4 420.5 L 165.8 426.4 L 165.3 431.4 L 165 435 L 163.7 435.2 L 161.9 435.7 L 159.7 436 L 157.7 435.6 L 156 434 L 154.6 431 L 153.2 426.9 L 152.1 422.1 L 151.3 417 L 151 412 L 151.2 407 L 151.9 401.8 L 153 396.4 L 154.4 391.1 L 156 386 L 157.9 380.9 L 160.2 375.7 L 162.6 370.7 L 165.3 366.1 L 168 362 L 171 358.5 L 174.5 355.4 L 177.9 352.7 L 180.9 350.6 L 183 349 Z" },
  { id: "front-delt-side-right", subId: "delt-side", view: "front", side: "right", d: "M 463 349 L 465.1 350.6 L 468.1 352.7 L 471.5 355.4 L 475 358.5 L 478 362 L 480.7 366.1 L 483.4 370.7 L 485.8 375.7 L 488.1 380.9 L 490 386 L 491.6 391.1 L 493 396.4 L 494.1 401.8 L 494.8 407 L 495 412 L 494.7 417 L 493.9 422.1 L 492.8 426.9 L 491.4 431 L 490 434 L 488.3 435.6 L 486.3 436 L 484.1 435.7 L 482.3 435.2 L 481 435 L 480.7 431.4 L 480.2 426.4 L 479.6 420.5 L 478.9 414.2 L 478 408 L 476.9 401.8 L 475.5 395.3 L 474.1 388.7 L 472.5 382.2 L 471 376 L 469.3 369.8 L 467.5 363.5 L 465.7 357.6 L 464.1 352.6 Z" },
  { id: "front-biceps-long-left", subId: "biceps-long", view: "front", side: "left", d: "M 174.4 451.8 L 173.6 457.1 L 172.7 463.4 L 171.8 469.9 L 171 476 L 170.3 481.8 L 169.5 487.6 L 168.8 493.4 L 168.3 499.2 L 168 505 L 168.1 511.1 L 168.5 517.6 L 169.1 523.9 L 169.6 529.2 L 170 533 L 167.5 532 L 163.9 530.6 L 159.9 528.8 L 156 526.6 L 153 524 L 150.8 520.7 L 149 516.9 L 147.7 512.7 L 146.7 508.3 L 146 504 L 145.7 499.7 L 145.8 495.3 L 146.2 490.9 L 146.9 486.4 L 148 482 L 149.4 477.4 L 151.1 472.7 L 153.1 468.1 L 155.4 463.8 L 158 460 L 161.2 456.8 L 165.1 453.9 L 169.1 451.5 L 172.6 449.5 L 175 448 Z" },
  { id: "front-biceps-long-right", subId: "biceps-long", view: "front", side: "right", d: "M 471 448 L 473.4 449.5 L 476.9 451.5 L 480.9 453.9 L 484.8 456.8 L 488 460 L 490.6 463.8 L 492.9 468.1 L 494.9 472.7 L 496.6 477.4 L 498 482 L 499.1 486.4 L 499.8 490.9 L 500.2 495.3 L 500.3 499.7 L 500 504 L 499.3 508.3 L 498.3 512.7 L 497 516.9 L 495.2 520.7 L 493 524 L 490 526.6 L 486.1 528.8 L 482.1 530.6 L 478.5 532 L 476 533 L 476.4 529.2 L 476.9 523.9 L 477.5 517.6 L 477.9 511.1 L 478 505 L 477.7 499.2 L 477.2 493.4 L 476.5 487.6 L 475.7 481.8 L 475 476 L 474.2 469.9 L 473.3 463.4 L 472.4 457.1 L 471.6 451.8 Z" },
  { id: "front-biceps-short-left", subId: "biceps-short", view: "front", side: "left", d: "M 169.6 529.2 L 169.1 523.9 L 168.5 517.6 L 168.1 511.1 L 168 505 L 168.3 499.2 L 168.8 493.4 L 169.5 487.6 L 170.3 481.8 L 171 476 L 171.8 469.9 L 172.7 463.4 L 173.6 457.1 L 174.4 451.8 L 175 448 L 177.8 445.7 L 181.9 442.1 L 186.5 438.5 L 190.8 436 L 194 436 L 196 439 L 197.3 444.3 L 198.2 450.9 L 198.7 457.8 L 199 464 L 199.2 469.6 L 199.1 475.2 L 198.7 480.8 L 198 486.4 L 197 492 L 195.6 497.8 L 193.9 503.9 L 191.9 509.9 L 189.6 515.4 L 187 520 L 183.8 523.8 L 179.9 526.9 L 175.9 529.5 L 172.4 531.5 L 170 533 Z" },
  { id: "front-biceps-short-right", subId: "biceps-short", view: "front", side: "right", d: "M 476 533 L 473.6 531.5 L 470.1 529.5 L 466.1 526.9 L 462.2 523.8 L 459 520 L 456.4 515.4 L 454.1 509.9 L 452.1 503.9 L 450.4 497.8 L 449 492 L 448 486.4 L 447.3 480.8 L 446.9 475.2 L 446.8 469.6 L 447 464 L 447.3 457.8 L 447.8 450.9 L 448.7 444.3 L 450 439 L 452 436 L 455.2 436 L 459.5 438.5 L 464.1 442.1 L 468.2 445.7 L 471 448 L 471.6 451.8 L 472.4 457.1 L 473.3 463.4 L 474.2 469.9 L 475 476 L 475.7 481.8 L 476.5 487.6 L 477.2 493.4 L 477.7 499.2 L 478 505 L 477.9 511.1 L 477.5 517.6 L 476.9 523.9 L 476.4 529.2 Z" },
  { id: "front-forearm-extensors-left", subId: "forearm-extensors", view: "front", side: "left", d: "M 155.8 547.3 L 154.2 554.6 L 152.3 563.4 L 150.2 572.7 L 148 582 L 145.6 591.4 L 143 601.3 L 140.2 611.6 L 137.5 621.9 L 135 632 L 132.5 642.6 L 129.9 654 L 127.5 665 L 125.5 674.4 L 124 681 L 121.7 680.1 L 118.2 679.2 L 114.4 677.6 L 111.1 674.7 L 109 670 L 108.3 662.6 L 108.6 653.1 L 109.4 642.4 L 110.7 631.7 L 112 622 L 113.5 613.3 L 115.3 604.8 L 117.4 596.6 L 119.6 589 L 122 582 L 124.4 575.7 L 127 570 L 129.7 564.9 L 132.7 560.2 L 136 556 L 140.1 552.2 L 144.9 548.9 L 149.8 546 L 154 543.7 L 157 542 Z" },
  { id: "front-forearm-extensors-right", subId: "forearm-extensors", view: "front", side: "right", d: "M 489 542 L 492 543.7 L 496.2 546 L 501.1 548.9 L 505.9 552.2 L 510 556 L 513.3 560.2 L 516.3 564.9 L 519 570 L 521.6 575.7 L 524 582 L 526.4 589 L 528.6 596.6 L 530.7 604.8 L 532.5 613.3 L 534 622 L 535.3 631.7 L 536.6 642.4 L 537.4 653.1 L 537.7 662.6 L 537 670 L 534.9 674.7 L 531.6 677.6 L 527.8 679.2 L 524.3 680.1 L 522 681 L 520.5 674.4 L 518.5 665 L 516.1 654 L 513.5 642.6 L 511 632 L 508.5 621.9 L 505.8 611.6 L 503 601.3 L 500.4 591.4 L 498 582 L 495.8 572.7 L 493.7 563.4 L 491.8 554.6 L 490.2 547.3 Z" },
  { id: "front-forearm-flexors-left", subId: "forearm-flexors", view: "front", side: "left", d: "M 125.5 674.4 L 127.5 665 L 129.9 654 L 132.5 642.6 L 135 632 L 137.5 621.9 L 140.2 611.6 L 143 601.3 L 145.6 591.4 L 148 582 L 150.2 572.7 L 152.3 563.4 L 154.2 554.6 L 155.8 547.3 L 157 542 L 160.2 542.9 L 164.8 544 L 170 545.6 L 174.7 547.5 L 178 550 L 179.8 552.9 L 180.8 556.3 L 181 560.1 L 180.7 564.7 L 180 570 L 178.7 576.4 L 176.8 583.7 L 174.5 591.6 L 171.8 599.9 L 169 608 L 165.9 616.4 L 162.4 625.3 L 158.8 634.2 L 155.2 642.6 L 152 650 L 149.2 656.4 L 146.6 662.1 L 144.2 667.2 L 141.7 671.5 L 139 675 L 135.9 677.5 L 132.4 679.1 L 129 679.9 L 126.1 680.5 L 124 681 Z" },
  { id: "front-forearm-flexors-right", subId: "forearm-flexors", view: "front", side: "right", d: "M 522 681 L 519.9 680.5 L 517 679.9 L 513.6 679.1 L 510.1 677.5 L 507 675 L 504.3 671.5 L 501.8 667.2 L 499.4 662.1 L 496.8 656.4 L 494 650 L 490.8 642.6 L 487.2 634.2 L 483.6 625.3 L 480.1 616.4 L 477 608 L 474.2 599.9 L 471.5 591.6 L 469.2 583.7 L 467.3 576.4 L 466 570 L 465.3 564.7 L 465 560.1 L 465.2 556.3 L 466.2 552.9 L 468 550 L 471.3 547.5 L 476 545.6 L 481.2 544 L 485.8 542.9 L 489 542 L 490.2 547.3 L 491.8 554.6 L 493.7 563.4 L 495.8 572.7 L 498 582 L 500.4 591.4 L 503 601.3 L 505.8 611.6 L 508.5 621.9 L 511 632 L 513.5 642.6 L 516.1 654 L 518.5 665 L 520.5 674.4 Z" },
  { id: "front-obliques-left", subId: "obliques", view: "front", side: "left", d: "M 286 466 L 285.1 471.4 L 283.7 479.1 L 282.2 488.1 L 280.8 497.4 L 280 506 L 279.8 514.6 L 279.9 523.9 L 280.3 532.9 L 280.8 540.6 L 281 546 L 281.6 552.6 L 282.4 562 L 283.4 572.9 L 284.6 584 L 286 594 L 287.8 603.5 L 290.1 613.2 L 292.5 622.5 L 294.6 630.4 L 296 636 L 290.7 636.2 L 283.2 636.7 L 274.5 637 L 265.8 636.9 L 258 636 L 250.8 634.6 L 243.4 632.8 L 236.5 630.4 L 230.8 626.9 L 227 622 L 225.6 615.1 L 226.2 606.5 L 227.9 596.9 L 229.8 587.2 L 231 578 L 231.6 569.4 L 232.3 560.9 L 232.8 552.4 L 233.1 544.1 L 233 536 L 232.3 528 L 231.1 520.2 L 229.8 512.6 L 228.6 505.2 L 228 498 L 227.7 490.7 L 227.6 483.1 L 227.8 476.1 L 228.9 470.1 L 231 466 L 234.5 464.3 L 239.2 464.5 L 244.6 465.9 L 250.3 467.3 L 256 468 L 262.2 467.8 L 269.1 467.4 L 275.9 466.8 L 281.8 466.3 Z" },
  { id: "front-obliques-right", subId: "obliques", view: "front", side: "right", d: "M 364.2 466.3 L 370.1 466.8 L 376.9 467.4 L 383.8 467.8 L 390 468 L 395.7 467.3 L 401.4 465.9 L 406.8 464.5 L 411.5 464.3 L 415 466 L 417.1 470.1 L 418.2 476.1 L 418.4 483.1 L 418.3 490.7 L 418 498 L 417.4 505.2 L 416.2 512.6 L 414.9 520.2 L 413.7 528 L 413 536 L 412.9 544.1 L 413.2 552.4 L 413.7 560.9 L 414.4 569.4 L 415 578 L 416.2 587.2 L 418.1 596.9 L 419.8 606.5 L 420.4 615.1 L 419 622 L 415.2 626.9 L 409.5 630.4 L 402.6 632.8 L 395.2 634.6 L 388 636 L 380.2 636.9 L 371.5 637 L 362.8 636.7 L 355.3 636.2 L 350 636 L 351.4 630.4 L 353.5 622.5 L 355.9 613.2 L 358.2 603.5 L 360 594 L 361.4 584 L 362.6 572.9 L 363.6 562 L 364.4 552.6 L 365 546 L 365.2 540.6 L 365.7 532.9 L 366.1 523.9 L 366.2 514.6 L 366 506 L 365.2 497.4 L 363.8 488.1 L 362.3 479.1 L 360.9 471.4 L 360 466 Z" },
  { id: "front-quad-vl-left", subId: "quad-vl", view: "front", side: "left", d: "M 236.1 824 L 234.8 832.3 L 233.3 842.1 L 232 852.4 L 231 862 L 230.4 871.2 L 230.1 880.5 L 229.9 889.9 L 229.9 899.2 L 230 908 L 230.2 917 L 230.7 926.4 L 231.2 935.2 L 231.7 942.7 L 232 948 L 229.1 944.6 L 225 939.9 L 220.2 934.2 L 215.7 928.1 L 212 922 L 209.2 915.7 L 206.9 909 L 204.9 902 L 203.3 894.9 L 202 888 L 201 881.2 L 200.2 874.5 L 199.8 867.7 L 199.8 860.9 L 200 854 L 200.3 846.4 L 200.6 838 L 201.4 829.9 L 203.1 822.9 L 206 818 L 211.1 815.7 L 218.1 815.4 L 225.6 816.3 L 232.4 817.4 L 237 818 Z" },
  { id: "front-quad-vl-right", subId: "quad-vl", view: "front", side: "right", d: "M 409 818 L 413.6 817.4 L 420.4 816.3 L 427.9 815.4 L 434.9 815.7 L 440 818 L 442.9 822.9 L 444.6 829.9 L 445.4 838 L 445.7 846.4 L 446 854 L 446.2 860.9 L 446.2 867.7 L 445.8 874.5 L 445 881.2 L 444 888 L 442.7 894.9 L 441.1 902 L 439.1 909 L 436.8 915.7 L 434 922 L 430.3 928.1 L 425.8 934.2 L 421 939.9 L 416.9 944.6 L 414 948 L 414.3 942.7 L 414.8 935.2 L 415.3 926.4 L 415.8 917 L 416 908 L 416.1 899.2 L 416.1 889.9 L 415.9 880.5 L 415.6 871.2 L 415 862 L 414 852.4 L 412.7 842.1 L 411.2 832.3 L 409.9 824 Z" },
  { id: "front-quad-rf-left", subId: "quad-rf", view: "front", side: "left", d: "M 237 818 L 268 818 L 268.1 824 L 268.2 832.3 L 268.3 842.1 L 268.3 852.4 L 268 862 L 267.5 871.2 L 266.8 880.7 L 265.9 890.2 L 265 899.4 L 264 908 L 262.8 916.4 L 261.5 924.8 L 260.1 932.7 L 258.8 939.3 L 258 944 L 232 948 L 231.7 942.7 L 231.2 935.2 L 230.7 926.4 L 230.2 917 L 230 908 L 229.9 899.2 L 229.9 889.9 L 230.1 880.5 L 230.4 871.2 L 231 862 L 232 852.4 L 233.3 842.1 L 234.8 832.3 L 236.1 824 Z" },
  { id: "front-quad-rf-right", subId: "quad-rf", view: "front", side: "right", d: "M 409.9 824 L 411.2 832.3 L 412.7 842.1 L 414 852.4 L 415 862 L 415.6 871.2 L 415.9 880.5 L 416.1 889.9 L 416.1 899.2 L 416 908 L 415.8 917 L 415.3 926.4 L 414.8 935.2 L 414.3 942.7 L 414 948 L 388 944 L 387.2 939.3 L 385.9 932.7 L 384.5 924.8 L 383.2 916.4 L 382 908 L 381 899.4 L 380.1 890.2 L 379.2 880.7 L 378.5 871.2 L 378 862 L 377.7 852.4 L 377.7 842.1 L 377.8 832.3 L 377.9 824 L 378 818 L 409 818 Z" },
  { id: "front-quad-vm-left", subId: "quad-vm", view: "front", side: "left", d: "M 268 818 L 273.2 817.4 L 280.9 816.2 L 289.4 815.3 L 297 815.6 L 302 818 L 304 823.1 L 304 830.4 L 302.9 838.8 L 301.3 847.7 L 300 856 L 299 863.9 L 297.8 872 L 296.3 880 L 294.7 888.1 L 293 896 L 291.1 904 L 288.9 912.1 L 286.7 920 L 284.3 927.5 L 282 934 L 279.7 940 L 277.3 945.6 L 274.8 950.4 L 272.4 954 L 270 956 L 267.4 955.6 L 264.6 953.1 L 261.9 949.6 L 259.6 946.2 L 258 944 L 258.8 939.3 L 260.1 932.7 L 261.5 924.8 L 262.8 916.4 L 264 908 L 265 899.4 L 265.9 890.2 L 266.8 880.7 L 267.5 871.2 L 268 862 L 268.3 852.4 L 268.3 842.1 L 268.2 832.3 L 268.1 824 Z" },
  { id: "front-quad-vm-right", subId: "quad-vm", view: "front", side: "right", d: "M 377.9 824 L 377.8 832.3 L 377.7 842.1 L 377.7 852.4 L 378 862 L 378.5 871.2 L 379.2 880.7 L 380.1 890.2 L 381 899.4 L 382 908 L 383.2 916.4 L 384.5 924.8 L 385.9 932.7 L 387.2 939.3 L 388 944 L 386.4 946.2 L 384.1 949.6 L 381.4 953.1 L 378.6 955.6 L 376 956 L 373.6 954 L 371.2 950.4 L 368.7 945.6 L 366.3 940 L 364 934 L 361.7 927.5 L 359.3 920 L 357.1 912.1 L 354.9 904 L 353 896 L 351.3 888.1 L 349.7 880 L 348.2 872 L 347 863.9 L 346 856 L 344.7 847.7 L 343.1 838.8 L 342 830.4 L 342 823.1 L 344 818 L 349 815.6 L 356.6 815.3 L 365.1 816.2 L 372.8 817.4 L 378 818 Z" },
  { id: "front-calf-gastroc-lat-left", subId: "calf-gastroc-lat", view: "front", side: "left", d: "M 222 1050 L 223.6 1049.9 L 225.9 1049.8 L 228.6 1049.7 L 231.3 1049.7 L 234 1050 L 236.7 1050.6 L 239.8 1051.5 L 242.7 1052.5 L 245.2 1053.4 L 247 1054 L 246.7 1059.9 L 246.3 1068.2 L 245.8 1078 L 245.4 1088.2 L 245 1098 L 244.7 1108.1 L 244.5 1119.2 L 244.3 1130.1 L 244.1 1139.4 L 244 1146 L 241.9 1146.2 L 239 1146.5 L 235.6 1146.7 L 232.1 1146.6 L 229 1146 L 226.1 1144.5 L 223 1142.2 L 220.2 1139.8 L 217.7 1137.5 L 216 1136 L 215.4 1130 L 214.4 1121.5 L 213.5 1111.6 L 212.9 1101.4 L 213 1092 L 214.2 1082.8 L 216.2 1073 L 218.5 1063.7 L 220.6 1055.7 Z" },
  { id: "front-calf-gastroc-lat-right", subId: "calf-gastroc-lat", view: "front", side: "right", d: "M 425.4 1055.7 L 427.5 1063.7 L 429.8 1073 L 431.8 1082.8 L 433 1092 L 433.1 1101.4 L 432.5 1111.6 L 431.6 1121.5 L 430.6 1130 L 430 1136 L 428.3 1137.5 L 425.8 1139.8 L 423 1142.2 L 419.9 1144.5 L 417 1146 L 413.9 1146.6 L 410.4 1146.7 L 407 1146.5 L 404.1 1146.2 L 402 1146 L 401.9 1139.4 L 401.7 1130.1 L 401.5 1119.2 L 401.3 1108.1 L 401 1098 L 400.6 1088.2 L 400.2 1078 L 399.7 1068.2 L 399.3 1059.9 L 399 1054 L 400.8 1053.4 L 403.3 1052.5 L 406.2 1051.5 L 409.3 1050.6 L 412 1050 L 414.7 1049.7 L 417.4 1049.7 L 420.1 1049.8 L 422.4 1049.9 L 424 1050 Z" },
  { id: "front-calf-gastroc-med-left", subId: "calf-gastroc-med", view: "front", side: "left", d: "M 247 1054 L 248.9 1053.4 L 251.6 1052.5 L 254.8 1051.5 L 258 1050.6 L 261 1050 L 263.9 1049.7 L 266.9 1049.7 L 269.8 1049.8 L 272.2 1049.9 L 274 1050 L 274.9 1055.6 L 276.3 1063.6 L 277.8 1072.9 L 278.8 1082.7 L 279 1092 L 278 1101.7 L 276 1112.3 L 273.6 1122.7 L 271.4 1131.7 L 270 1138 L 268.4 1139.2 L 266.2 1141 L 263.5 1143 L 260.7 1144.8 L 258 1146 L 255.1 1146.5 L 251.9 1146.6 L 248.7 1146.4 L 245.9 1146.1 L 244 1146 L 244.1 1139.4 L 244.3 1130.1 L 244.5 1119.2 L 244.7 1108.1 L 245 1098 L 245.4 1088.2 L 245.8 1078 L 246.3 1068.2 L 246.7 1059.9 Z" },
  { id: "front-calf-gastroc-med-right", subId: "calf-gastroc-med", view: "front", side: "right", d: "M 399.3 1059.9 L 399.7 1068.2 L 400.2 1078 L 400.6 1088.2 L 401 1098 L 401.3 1108.1 L 401.5 1119.2 L 401.7 1130.1 L 401.9 1139.4 L 402 1146 L 400.1 1146.1 L 397.3 1146.4 L 394.1 1146.6 L 390.9 1146.5 L 388 1146 L 385.3 1144.8 L 382.5 1143 L 379.8 1141 L 377.6 1139.2 L 376 1138 L 374.6 1131.7 L 372.4 1122.7 L 370 1112.3 L 368 1101.7 L 367 1092 L 367.2 1082.7 L 368.2 1072.9 L 369.7 1063.6 L 371.1 1055.6 L 372 1050 L 373.8 1049.9 L 376.2 1049.8 L 379.1 1049.7 L 382.1 1049.7 L 385 1050 L 388 1050.6 L 391.2 1051.5 L 394.4 1052.5 L 397.1 1053.4 L 399 1054 Z" },
  { id: "front-calf-soleus-left", subId: "calf-soleus", view: "front", side: "left", d: "M 216 1136 L 217.7 1137.5 L 220.2 1139.8 L 223 1142.2 L 226.1 1144.5 L 229 1146 L 232.1 1146.6 L 235.6 1146.7 L 239 1146.5 L 241.9 1146.2 L 244 1146 L 245.9 1146.1 L 248.7 1146.4 L 251.9 1146.6 L 255.1 1146.5 L 258 1146 L 260.7 1144.8 L 263.5 1143 L 266.2 1141 L 268.4 1139.2 L 270 1138 L 268.8 1143.8 L 267.2 1152.2 L 265.2 1161.7 L 262.8 1170.8 L 260 1178 L 256.6 1183.6 L 252.5 1188.5 L 248.2 1192.4 L 243.9 1195.1 L 240 1196 L 236.4 1195.1 L 232.9 1192.5 L 229.6 1188.7 L 226.6 1183.7 L 224 1178 L 221.8 1170.5 L 219.8 1160.9 L 218.2 1150.9 L 217 1142.1 Z" },
  { id: "front-calf-soleus-right", subId: "calf-soleus", view: "front", side: "right", d: "M 429 1142.1 L 427.8 1150.9 L 426.2 1160.9 L 424.2 1170.5 L 422 1178 L 419.4 1183.7 L 416.4 1188.7 L 413.1 1192.5 L 409.6 1195.1 L 406 1196 L 402.1 1195.1 L 397.8 1192.4 L 393.5 1188.5 L 389.4 1183.6 L 386 1178 L 383.2 1170.8 L 380.8 1161.7 L 378.8 1152.2 L 377.2 1143.8 L 376 1138 L 377.6 1139.2 L 379.8 1141 L 382.5 1143 L 385.3 1144.8 L 388 1146 L 390.9 1146.5 L 394.1 1146.6 L 397.3 1146.4 L 400.1 1146.1 L 402 1146 L 404.1 1146.2 L 407 1146.5 L 410.4 1146.7 L 413.9 1146.6 L 417 1146 L 419.9 1144.5 L 423 1142.2 L 425.8 1139.8 L 428.3 1137.5 L 430 1136 Z" },
  { id: "back-traps-upper", subId: "traps-upper", view: "back", side: "center", d: "M 879.7 268.8 L 883.5 269.7 L 887.8 271 L 892.2 273 L 896 276 L 898.8 280.4 L 901.1 286 L 903.3 292.3 L 906.1 298.5 L 910 304 L 915.3 308.9 L 921.7 313.6 L 928.6 318.1 L 935.6 322.2 L 942 326 L 948.3 329.5 L 954.8 332.8 L 961 335.8 L 966.3 338.2 L 970 340 L 964.1 340.8 L 955.6 342 L 945.8 343.3 L 936.2 344.7 L 928 346 L 921.4 347.2 L 915.6 348.5 L 910.2 349.7 L 905.1 350.9 L 900 352 L 894.7 353 L 889.3 353.9 L 884.3 354.8 L 880 355.5 L 877 356 L 874 355.5 L 869.7 354.8 L 864.7 353.9 L 859.3 353 L 854 352 L 848.9 350.9 L 843.8 349.7 L 838.4 348.5 L 832.6 347.2 L 826 346 L 817.8 344.7 L 808.2 343.3 L 798.4 342 L 789.9 340.8 L 784 340 L 787.7 338.2 L 793 335.8 L 799.2 332.8 L 805.7 329.5 L 812 326 L 818.4 322.2 L 825.4 318.1 L 832.3 313.6 L 838.7 308.9 L 844 304 L 847.9 298.5 L 850.7 292.3 L 852.9 286 L 855.2 280.4 L 858 276 L 861.8 273 L 866.2 271 L 870.5 269.7 L 874.3 268.8 L 877 268 Z" },
  { id: "back-traps-mid-left", subId: "traps-mid", view: "back", side: "left", d: "M 877 412 L 844 412 L 841.6 408.8 L 838.3 404.3 L 834.4 399 L 830.1 393.4 L 826 388 L 821.8 382.5 L 817.4 376.7 L 812.8 370.8 L 808.3 365.2 L 804 360 L 799.6 355.2 L 794.9 350.5 L 790.5 346.2 L 786.7 342.6 L 784 340 L 789.9 340.8 L 798.4 342 L 808.2 343.3 L 817.8 344.7 L 826 346 L 832.6 347.2 L 838.4 348.5 L 843.8 349.7 L 848.9 350.9 L 854 352 L 859.3 353 L 864.7 353.9 L 869.7 354.8 L 874 355.5 L 877 356 Z" },
  { id: "back-traps-mid-right", subId: "traps-mid", view: "back", side: "right", d: "M 877 356 L 880 355.5 L 884.3 354.8 L 889.3 353.9 L 894.7 353 L 900 352 L 905.1 350.9 L 910.2 349.7 L 915.6 348.5 L 921.4 347.2 L 928 346 L 936.2 344.7 L 945.8 343.3 L 955.6 342 L 964.1 340.8 L 970 340 L 967.3 342.6 L 963.5 346.2 L 959.1 350.5 L 954.4 355.2 L 950 360 L 945.7 365.2 L 941.2 370.8 L 936.6 376.7 L 932.2 382.5 L 928 388 L 923.9 393.4 L 919.6 399 L 915.7 404.3 L 912.4 408.8 L 910 412 L 877 412 Z" },
  { id: "back-traps-lower-left", subId: "traps-lower", view: "back", side: "left", d: "M 877 412 L 877 496 L 875.5 493.1 L 873.4 489.2 L 871 484.4 L 868.4 479.3 L 866 474 L 863.6 468.5 L 861.2 462.7 L 858.7 456.5 L 856.3 450.3 L 854 444 L 851.7 437.2 L 849.4 429.8 L 847.2 422.6 L 845.3 416.4 L 844 412 Z" },
  { id: "back-traps-lower-right", subId: "traps-lower", view: "back", side: "right", d: "M 910 412 L 908.7 416.4 L 906.8 422.6 L 904.6 429.8 L 902.3 437.2 L 900 444 L 897.7 450.3 L 895.3 456.5 L 892.8 462.7 L 890.4 468.5 L 888 474 L 885.6 479.3 L 883 484.4 L 880.6 489.2 L 878.5 493.1 L 877 496 L 877 412 Z" },
  { id: "back-delt-rear-left", subId: "delt-rear", view: "back", side: "left", d: "M 720 440 L 720.6 436.9 L 721.5 432.5 L 722.5 427.3 L 723.7 421.7 L 725 416 L 726.4 410.1 L 727.8 403.7 L 729.4 397 L 731.2 390.4 L 733 384 L 735.2 377.4 L 737.7 370.4 L 740.2 363.7 L 742.5 358 L 744 354 L 746 353.3 L 748.9 352.2 L 752.3 351 L 755.8 349.8 L 759 349 L 762.2 348.5 L 765.7 348.3 L 769.1 348.1 L 772 348.1 L 774 348 L 775.4 352.1 L 777.6 357.8 L 779.9 364.6 L 781.6 371.5 L 782 378 L 781 384.2 L 778.9 390.5 L 776.2 396.7 L 773.1 402.6 L 770 408 L 766.5 413 L 762.4 417.7 L 758.2 421.9 L 754.5 425.4 L 752 428 Z" },
  { id: "back-delt-rear-right", subId: "delt-rear", view: "back", side: "right", d: "M 1002 428 L 999.5 425.4 L 995.8 421.9 L 991.6 417.7 L 987.5 413 L 984 408 L 980.9 402.6 L 977.8 396.7 L 975.1 390.5 L 973 384.2 L 972 378 L 972.4 371.5 L 974.1 364.6 L 976.4 357.8 L 978.6 352.1 L 980 348 L 982 348.1 L 984.9 348.1 L 988.3 348.3 L 991.8 348.5 L 995 349 L 998.2 349.8 L 1001.7 351 L 1005.1 352.2 L 1008 353.3 L 1010 354 L 1011.5 358 L 1013.8 363.7 L 1016.3 370.4 L 1018.8 377.4 L 1021 384 L 1022.8 390.4 L 1024.6 397 L 1026.2 403.7 L 1027.6 410.1 L 1029 416 L 1030.3 421.7 L 1031.5 427.3 L 1032.5 432.5 L 1033.4 436.9 L 1034 440 Z" },
  { id: "back-delt-side-left", subId: "delt-side", view: "back", side: "left", d: "M 742.5 358 L 740.2 363.7 L 737.7 370.4 L 735.2 377.4 L 733 384 L 731.2 390.4 L 729.4 397 L 727.8 403.7 L 726.4 410.1 L 725 416 L 723.7 421.7 L 722.5 427.3 L 721.5 432.5 L 720.6 436.9 L 720 440 L 718.9 440.3 L 717.2 440.9 L 715.4 441.3 L 713.5 441.2 L 712 440 L 710.7 437.7 L 709.4 434.6 L 708.3 430.8 L 707.4 426.5 L 707 422 L 706.9 417 L 707.1 411.4 L 707.6 405.5 L 708.6 399.6 L 710 394 L 712 388.5 L 714.5 382.9 L 717.4 377.4 L 720.6 372.4 L 724 368 L 727.9 364.2 L 732.5 360.9 L 737.2 358 L 741.2 355.7 L 744 354 Z" },
  { id: "back-delt-side-right", subId: "delt-side", view: "back", side: "right", d: "M 1010 354 L 1012.8 355.7 L 1016.8 358 L 1021.5 360.9 L 1026.1 364.2 L 1030 368 L 1033.4 372.4 L 1036.6 377.4 L 1039.5 382.9 L 1042 388.5 L 1044 394 L 1045.4 399.6 L 1046.4 405.5 L 1046.9 411.4 L 1047.1 417 L 1047 422 L 1046.6 426.5 L 1045.7 430.8 L 1044.6 434.6 L 1043.3 437.7 L 1042 440 L 1040.5 441.2 L 1038.6 441.3 L 1036.8 440.9 L 1035.1 440.3 L 1034 440 L 1033.4 436.9 L 1032.5 432.5 L 1031.5 427.3 L 1030.3 421.7 L 1029 416 L 1027.6 410.1 L 1026.2 403.7 L 1024.6 397 L 1022.8 390.4 L 1021 384 L 1018.8 377.4 L 1016.3 370.4 L 1013.8 363.7 L 1011.5 358 Z" },
  { id: "back-triceps-lat-left", subId: "triceps-lat", view: "back", side: "left", d: "M 716 456 L 717.4 454.5 L 719.3 452.4 L 721.5 450 L 723.8 447.8 L 726 446 L 728.2 444.8 L 730.5 443.8 L 732.7 443 L 734.6 442.4 L 736 442 L 735.8 445.5 L 735.5 450.4 L 735.1 456.2 L 734.6 462.3 L 734 468 L 733.1 473.9 L 732 480.4 L 730.8 486.7 L 729.7 492.2 L 729 496 L 727.1 496.7 L 724.5 497.6 L 721.3 498.8 L 718.1 499.9 L 715 501 L 711.8 502.1 L 708.4 503.2 L 705 504.4 L 702.1 505.3 L 700 506 L 699.6 502.4 L 698.8 497.4 L 698.2 491.5 L 698.1 485.5 L 699 480 L 701.5 474.7 L 705.3 469.1 L 709.6 463.8 L 713.4 459.2 Z" },
  { id: "back-triceps-lat-right", subId: "triceps-lat", view: "back", side: "right", d: "M 1040.6 459.2 L 1044.4 463.8 L 1048.7 469.1 L 1052.5 474.7 L 1055 480 L 1055.9 485.5 L 1055.8 491.5 L 1055.2 497.4 L 1054.4 502.4 L 1054 506 L 1051.9 505.3 L 1049 504.4 L 1045.6 503.2 L 1042.2 502.1 L 1039 501 L 1035.9 499.9 L 1032.7 498.8 L 1029.5 497.6 L 1026.9 496.7 L 1025 496 L 1024.3 492.2 L 1023.2 486.7 L 1022 480.4 L 1020.9 473.9 L 1020 468 L 1019.4 462.3 L 1018.9 456.2 L 1018.5 450.4 L 1018.2 445.5 L 1018 442 L 1019.4 442.4 L 1021.3 443 L 1023.5 443.8 L 1025.8 444.8 L 1028 446 L 1030.2 447.8 L 1032.5 450 L 1034.7 452.4 L 1036.6 454.5 L 1038 456 Z" },
  { id: "back-triceps-long-left", subId: "triceps-long", view: "back", side: "left", d: "M 736 442 L 737.4 441.6 L 739.3 441.1 L 741.5 440.5 L 743.8 440 L 746 440 L 748.2 440.5 L 750.5 441.4 L 752.7 442.4 L 754.6 443.4 L 756 444 L 756.6 448.1 L 757.5 453.8 L 758.4 460.6 L 759 467.5 L 759 474 L 758.1 480.5 L 756.6 487.4 L 754.8 494.2 L 753.1 499.9 L 752 504 L 750.4 503.6 L 748 503.1 L 745.3 502.5 L 742.5 501.8 L 740 501 L 737.6 500 L 735 498.9 L 732.6 497.7 L 730.5 496.7 L 729 496 L 729.7 492.2 L 730.8 486.7 L 732 480.4 L 733.1 473.9 L 734 468 L 734.6 462.3 L 735.1 456.2 L 735.5 450.4 L 735.8 445.5 Z" },
  { id: "back-triceps-long-right", subId: "triceps-long", view: "back", side: "right", d: "M 1018.2 445.5 L 1018.5 450.4 L 1018.9 456.2 L 1019.4 462.3 L 1020 468 L 1020.9 473.9 L 1022 480.4 L 1023.2 486.7 L 1024.3 492.2 L 1025 496 L 1023.5 496.7 L 1021.4 497.7 L 1019 498.9 L 1016.4 500 L 1014 501 L 1011.5 501.8 L 1008.7 502.5 L 1006 503.1 L 1003.6 503.6 L 1002 504 L 1000.9 499.9 L 999.2 494.2 L 997.4 487.4 L 995.9 480.5 L 995 474 L 995 467.5 L 995.6 460.6 L 996.5 453.8 L 997.4 448.1 L 998 444 L 999.4 443.4 L 1001.3 442.4 L 1003.5 441.4 L 1005.8 440.5 L 1008 440 L 1010.2 440 L 1012.5 440.5 L 1014.7 441.1 L 1016.6 441.6 L 1018 442 Z" },
  { id: "back-triceps-med-left", subId: "triceps-med", view: "back", side: "left", d: "M 700 506 L 702.1 505.3 L 705 504.4 L 708.4 503.2 L 711.8 502.1 L 715 501 L 718.1 499.9 L 721.3 498.8 L 724.5 497.6 L 727.1 496.7 L 729 496 L 730.5 496.7 L 732.6 497.7 L 735 498.9 L 737.6 500 L 740 501 L 742.5 501.8 L 745.3 502.5 L 748 503.1 L 750.4 503.6 L 752 504 L 749.6 508.5 L 746.2 515 L 742.3 522.3 L 738.4 529.1 L 735 534 L 732.2 536.9 L 729.6 538.5 L 727.1 539.3 L 724.6 539.7 L 722 540 L 719.2 540.3 L 716.2 540.3 L 713.3 540 L 710.5 539.2 L 708 538 L 705.7 536.2 L 703.6 533.9 L 701.6 531.2 L 700.1 528.2 L 699 525 L 698.6 521.3 L 698.7 516.9 L 699.2 512.5 L 699.7 508.7 Z" },
  { id: "back-triceps-med-right", subId: "triceps-med", view: "back", side: "right", d: "M 1054.3 508.7 L 1054.8 512.5 L 1055.3 516.9 L 1055.4 521.3 L 1055 525 L 1053.9 528.2 L 1052.4 531.2 L 1050.4 533.9 L 1048.3 536.2 L 1046 538 L 1043.5 539.2 L 1040.7 540 L 1037.8 540.3 L 1034.8 540.3 L 1032 540 L 1029.4 539.7 L 1026.9 539.3 L 1024.4 538.5 L 1021.8 536.9 L 1019 534 L 1015.6 529.1 L 1011.7 522.3 L 1007.8 515 L 1004.4 508.5 L 1002 504 L 1003.6 503.6 L 1006 503.1 L 1008.7 502.5 L 1011.5 501.8 L 1014 501 L 1016.4 500 L 1019 498.9 L 1021.4 497.7 L 1023.5 496.7 L 1025 496 L 1026.9 496.7 L 1029.5 497.6 L 1032.7 498.8 L 1035.9 499.9 L 1039 501 L 1042.2 502.1 L 1045.6 503.2 L 1049 504.4 L 1051.9 505.3 L 1054 506 Z" },
  { id: "back-forearm-extensors-left", subId: "forearm-extensors", view: "back", side: "left", d: "M 709.5 553.9 L 706 562.2 L 701.8 572 L 697.7 582.2 L 694 592 L 690.7 601.4 L 687.6 611 L 684.6 620.8 L 681.7 630.5 L 679 640 L 676.4 650.1 L 673.8 660.8 L 671.4 671 L 669.4 679.8 L 668 686 L 665.7 685.5 L 662.4 685.1 L 658.7 684.2 L 655.6 682 L 654 678 L 654.1 671.5 L 655.4 663 L 657.5 653.3 L 659.8 643.4 L 662 634 L 664.1 625 L 666.3 615.8 L 668.7 606.7 L 671.3 598 L 674 590 L 676.8 582.5 L 679.8 575.3 L 683 568.6 L 686.4 562.8 L 690 558 L 694.4 554.4 L 699.4 551.9 L 704.5 550.2 L 708.9 549 L 712 548 Z" },
  { id: "back-forearm-extensors-right", subId: "forearm-extensors", view: "back", side: "right", d: "M 1042 548 L 1045.1 549 L 1049.5 550.2 L 1054.6 551.9 L 1059.6 554.4 L 1064 558 L 1067.6 562.8 L 1071 568.6 L 1074.2 575.3 L 1077.2 582.5 L 1080 590 L 1082.7 598 L 1085.3 606.7 L 1087.7 615.8 L 1089.9 625 L 1092 634 L 1094.2 643.4 L 1096.5 653.3 L 1098.6 663 L 1099.9 671.5 L 1100 678 L 1098.4 682 L 1095.3 684.2 L 1091.6 685.1 L 1088.3 685.5 L 1086 686 L 1084.6 679.8 L 1082.6 671 L 1080.2 660.8 L 1077.6 650.1 L 1075 640 L 1072.3 630.5 L 1069.4 620.8 L 1066.4 611 L 1063.3 601.4 L 1060 592 L 1056.3 582.2 L 1052.2 572 L 1048 562.2 L 1044.5 553.9 Z" },
  { id: "back-forearm-flexors-left", subId: "forearm-flexors", view: "back", side: "left", d: "M 669.4 679.8 L 671.4 671 L 673.8 660.8 L 676.4 650.1 L 679 640 L 681.7 630.5 L 684.6 620.8 L 687.6 611 L 690.7 601.4 L 694 592 L 697.7 582.2 L 701.8 572 L 706 562.2 L 709.5 553.9 L 712 548 L 714.3 548.9 L 717.8 549.8 L 721.6 551.4 L 724.6 553.9 L 726 558 L 725.3 564 L 723.3 571.6 L 720.3 580.3 L 717.1 589.3 L 714 598 L 711.1 606.6 L 707.9 615.6 L 704.6 624.6 L 701.3 633.5 L 698 642 L 694.8 650.5 L 691.5 659.2 L 688.3 667.4 L 685.1 674.5 L 682 680 L 678.8 683.3 L 675.6 685 L 672.5 685.6 L 669.9 685.7 L 668 686 Z" },
  { id: "back-forearm-flexors-right", subId: "forearm-flexors", view: "back", side: "right", d: "M 1086 686 L 1084.1 685.7 L 1081.5 685.6 L 1078.4 685 L 1075.2 683.3 L 1072 680 L 1068.9 674.5 L 1065.7 667.4 L 1062.5 659.2 L 1059.2 650.5 L 1056 642 L 1052.7 633.5 L 1049.4 624.6 L 1046.1 615.6 L 1042.9 606.6 L 1040 598 L 1036.9 589.3 L 1033.7 580.3 L 1030.7 571.6 L 1028.7 564 L 1028 558 L 1029.4 553.9 L 1032.4 551.4 L 1036.2 549.8 L 1039.7 548.9 L 1042 548 L 1044.5 553.9 L 1048 562.2 L 1052.2 572 L 1056.3 582.2 L 1060 592 L 1063.3 601.4 L 1066.4 611 L 1069.4 620.8 L 1072.3 630.5 L 1075 640 L 1077.6 650.1 L 1080.2 660.8 L 1082.6 671 L 1084.6 679.8 Z" },
  { id: "back-lats-upper-left", subId: "lats-upper", view: "back", side: "left", d: "M 766 428 L 767.6 426.2 L 769.8 423.7 L 772.5 420.8 L 775.3 418.1 L 778 416 L 780.9 414.6 L 784.1 413.6 L 787.3 412.9 L 790.1 412.4 L 792 412 L 795 414.8 L 799.2 418.7 L 804.1 423.4 L 809.2 428.6 L 814 434 L 818.6 439.7 L 823.5 445.8 L 828.2 452.3 L 832.5 459.1 L 836 466 L 838.6 473.8 L 840.6 482.6 L 842 491.2 L 843.1 498.7 L 844 504 L 839.1 503.7 L 832.2 503.2 L 824.2 502.6 L 815.8 502.2 L 808 502 L 800.1 502.2 L 791.5 502.6 L 783.2 503.2 L 776 503.7 L 771 504 L 770.2 498.8 L 769.1 491.5 L 767.9 483 L 766.8 474.2 L 766 466 L 765.7 457.8 L 765.6 449 L 765.8 440.5 L 765.9 433.2 Z" },
  { id: "back-lats-upper-right", subId: "lats-upper", view: "back", side: "right", d: "M 988.1 433.2 L 988.2 440.5 L 988.4 449 L 988.3 457.8 L 988 466 L 987.2 474.2 L 986.1 483 L 984.9 491.5 L 983.8 498.8 L 983 504 L 978 503.7 L 970.8 503.2 L 962.5 502.6 L 953.9 502.2 L 946 502 L 938.2 502.2 L 929.8 502.6 L 921.8 503.2 L 914.9 503.7 L 910 504 L 910.9 498.7 L 912 491.2 L 913.4 482.6 L 915.4 473.8 L 918 466 L 921.5 459.1 L 925.8 452.3 L 930.5 445.8 L 935.4 439.7 L 940 434 L 944.8 428.6 L 949.9 423.4 L 954.8 418.7 L 959 414.8 L 962 412 L 963.9 412.4 L 966.7 412.9 L 969.9 413.6 L 973.1 414.6 L 976 416 L 978.7 418.1 L 981.5 420.8 L 984.2 423.7 L 986.4 426.2 L 988 428 Z" },
  { id: "back-lats-lower-left", subId: "lats-lower", view: "back", side: "left", d: "M 771 504 L 776 503.7 L 783.2 503.2 L 791.5 502.6 L 800.1 502.2 L 808 502 L 815.8 502.2 L 824.2 502.6 L 832.2 503.2 L 839.1 503.7 L 844 504 L 841.9 508.9 L 838.9 515.7 L 835.5 523.7 L 831.7 532.1 L 828 540 L 824.1 547.6 L 820 555.5 L 815.7 563.4 L 811.6 571 L 808 578 L 804.7 584.7 L 801.7 591.3 L 798.9 597.3 L 796.7 602.4 L 795 606 L 794.2 606.5 L 793.1 607.4 L 791.8 608.2 L 790.4 608.9 L 789 609 L 787.6 608.4 L 785.9 607.3 L 784.3 606 L 783 604.8 L 782 604 L 781.2 598.2 L 780 590.1 L 778.6 580.6 L 777.2 570.3 L 776 560 L 774.9 548.7 L 773.7 535.8 L 772.6 522.9 L 771.7 511.8 Z" },
  { id: "back-lats-lower-right", subId: "lats-lower", view: "back", side: "right", d: "M 982.3 511.8 L 981.4 522.9 L 980.3 535.8 L 979.1 548.7 L 978 560 L 976.8 570.3 L 975.4 580.6 L 974 590.1 L 972.8 598.2 L 972 604 L 971 604.8 L 969.7 606 L 968.1 607.3 L 966.4 608.4 L 965 609 L 963.6 608.9 L 962.2 608.2 L 960.9 607.4 L 959.8 606.5 L 959 606 L 957.3 602.4 L 955.1 597.3 L 952.3 591.3 L 949.3 584.7 L 946 578 L 942.4 571 L 938.3 563.4 L 934 555.5 L 929.9 547.6 L 926 540 L 922.3 532.1 L 918.5 523.7 L 915.1 515.7 L 912.1 508.9 L 910 504 L 914.9 503.7 L 921.8 503.2 L 929.8 502.6 L 938.2 502.2 L 946 502 L 953.9 502.2 L 962.5 502.6 L 970.8 503.2 L 978 503.7 L 983 504 Z" },
  { id: "back-glutes-med-left", subId: "glutes-med", view: "back", side: "left", d: "M 776 658 L 779.8 656.5 L 785.1 654.3 L 791.3 651.9 L 797.8 649.6 L 804 648 L 810.4 647.1 L 817.3 646.5 L 824.1 646.3 L 829.9 646.1 L 834 646 L 833.3 650.6 L 832.4 657.2 L 831.2 664.7 L 829.1 672 L 826 678 L 821.4 682.7 L 815.6 686.7 L 809.1 690.2 L 802.4 693.3 L 796 696 L 789.5 698.4 L 782.6 700.3 L 775.8 701.9 L 770.1 703.1 L 766 704 L 766.2 700.7 L 766.4 696 L 766.7 690.6 L 767.2 685.1 L 768 680 L 769.3 675.1 L 771.2 670 L 773.1 665.1 L 774.8 661 Z" },
  { id: "back-glutes-med-right", subId: "glutes-med", view: "back", side: "right", d: "M 979.2 661 L 980.9 665.1 L 982.8 670 L 984.7 675.1 L 986 680 L 986.8 685.1 L 987.3 690.6 L 987.6 696 L 987.8 700.7 L 988 704 L 983.9 703.1 L 978.2 701.9 L 971.4 700.3 L 964.5 698.4 L 958 696 L 951.6 693.3 L 944.9 690.2 L 938.4 686.7 L 932.6 682.7 L 928 678 L 924.9 672 L 922.8 664.7 L 921.6 657.2 L 920.7 650.6 L 920 646 L 924.1 646.1 L 929.9 646.3 L 936.7 646.5 L 943.6 647.1 L 950 648 L 956.2 649.6 L 962.7 651.9 L 968.9 654.3 L 974.2 656.5 L 978 658 Z" },
  { id: "back-glutes-max-left", subId: "glutes-max", view: "back", side: "left", d: "M 834 646 L 838.5 646.6 L 845 647.1 L 852.4 648.1 L 859.1 650.2 L 864 654 L 866.7 659.9 L 868.2 667.6 L 868.8 676.3 L 868.9 685.4 L 869 694 L 869.1 702.5 L 868.9 711.3 L 868.4 720.1 L 867.4 728.5 L 866 736 L 864.1 742.8 L 861.8 749 L 859 754.6 L 855.7 759.6 L 852 764 L 847.6 767.6 L 842.7 770.6 L 837.3 773 L 831.6 774.8 L 826 776 L 820.1 776.7 L 813.8 776.9 L 807.5 776.5 L 801.4 775.5 L 796 774 L 791.2 771.9 L 786.8 769.3 L 782.8 766.1 L 779.2 762.3 L 776 758 L 773.2 752.8 L 770.8 746.7 L 768.8 740.2 L 767.2 733.8 L 766 728 L 765.4 722.4 L 765.3 716.8 L 765.5 711.6 L 765.8 707.2 L 766 704 L 770.1 703.1 L 775.8 701.9 L 782.6 700.3 L 789.5 698.4 L 796 696 L 802.4 693.3 L 809.1 690.2 L 815.6 686.7 L 821.4 682.7 L 826 678 L 829.1 672 L 831.2 664.7 L 832.4 657.2 L 833.3 650.6 Z" },
  { id: "back-glutes-max-right", subId: "glutes-max", view: "back", side: "right", d: "M 920.7 650.6 L 921.6 657.2 L 922.8 664.7 L 924.9 672 L 928 678 L 932.6 682.7 L 938.4 686.7 L 944.9 690.2 L 951.6 693.3 L 958 696 L 964.5 698.4 L 971.4 700.3 L 978.2 701.9 L 983.9 703.1 L 988 704 L 988.2 707.2 L 988.5 711.6 L 988.7 716.8 L 988.6 722.4 L 988 728 L 986.8 733.8 L 985.2 740.2 L 983.2 746.7 L 980.8 752.8 L 978 758 L 974.8 762.3 L 971.2 766.1 L 967.2 769.3 L 962.8 771.9 L 958 774 L 952.6 775.5 L 946.5 776.5 L 940.2 776.9 L 933.9 776.7 L 928 776 L 922.4 774.8 L 916.7 773 L 911.3 770.6 L 906.4 767.6 L 902 764 L 898.3 759.6 L 895 754.6 L 892.2 749 L 889.9 742.8 L 888 736 L 886.6 728.5 L 885.6 720.1 L 885.1 711.3 L 884.9 702.5 L 885 694 L 885.1 685.4 L 885.2 676.3 L 885.8 667.6 L 887.3 659.9 L 890 654 L 894.9 650.2 L 901.6 648.1 L 909 647.1 L 915.5 646.6 L 920 646 Z" },
  { id: "back-ham-bf-left", subId: "ham-bf", view: "back", side: "left", d: "M 807.7 825.1 L 807.3 835.1 L 806.8 846.7 L 806.4 858.8 L 806 870 L 805.7 880.5 L 805.5 891.1 L 805.4 901.6 L 805.2 912 L 805 922 L 804.8 932.3 L 804.6 943 L 804.3 953.2 L 804.1 961.8 L 804 968 L 800.2 968.7 L 794.7 970 L 788.5 971.1 L 782.6 971.4 L 778 970 L 774.9 966.8 L 772.8 962.2 L 771.1 956.6 L 769.6 950.4 L 768 944 L 766.2 937.3 L 764.6 930 L 763 922.2 L 761.4 914.2 L 760 906 L 758.5 897.6 L 757 888.8 L 755.6 879.9 L 754.5 870.9 L 754 862 L 753.4 852.5 L 752.7 842.3 L 752.6 832.4 L 754.1 824 L 758 818 L 765.9 815.2 L 777.1 814.8 L 789.4 815.9 L 800.5 817.3 L 808 818 Z" },
  { id: "back-ham-bf-right", subId: "ham-bf", view: "back", side: "right", d: "M 946 818 L 953.5 817.3 L 964.6 815.9 L 976.9 814.8 L 988.1 815.2 L 996 818 L 999.9 824 L 1001.4 832.4 L 1001.3 842.3 L 1000.6 852.5 L 1000 862 L 999.5 870.9 L 998.4 879.9 L 997 888.8 L 995.5 897.6 L 994 906 L 992.6 914.2 L 991 922.2 L 989.4 930 L 987.8 937.3 L 986 944 L 984.4 950.4 L 982.9 956.6 L 981.2 962.2 L 979.1 966.8 L 976 970 L 971.4 971.4 L 965.5 971.1 L 959.3 970 L 953.8 968.7 L 950 968 L 949.9 961.8 L 949.7 953.2 L 949.4 943 L 949.2 932.3 L 949 922 L 948.8 912 L 948.6 901.6 L 948.5 891.1 L 948.3 880.5 L 948 870 L 947.6 858.8 L 947.2 846.7 L 946.7 835.1 L 946.3 825.1 Z" },
  { id: "back-ham-st-left", subId: "ham-st", view: "back", side: "left", d: "M 804.1 961.8 L 804.3 953.2 L 804.6 943 L 804.8 932.3 L 805 922 L 805.2 912 L 805.4 901.6 L 805.5 891.1 L 805.7 880.5 L 806 870 L 806.4 858.8 L 806.8 846.7 L 807.3 835.1 L 807.7 825.1 L 808 818 L 815.6 817.4 L 826.8 816.2 L 839.2 815.3 L 850.4 815.6 L 858 818 L 861.3 823.1 L 861.9 830.3 L 860.8 838.7 L 859.2 847.5 L 858 856 L 857.3 864 L 856.3 872.2 L 855.1 880.6 L 853.7 889.2 L 852 898 L 850 907.5 L 847.7 917.7 L 845.2 928 L 842.6 937.6 L 840 946 L 837.5 953.4 L 834.9 960.3 L 832.3 966.2 L 829.3 970.9 L 826 974 L 821.8 974.9 L 816.7 973.8 L 811.6 971.6 L 807.1 969.4 L 804 968 Z" },
  { id: "back-ham-st-right", subId: "ham-st", view: "back", side: "right", d: "M 950 968 L 946.9 969.4 L 942.4 971.6 L 937.3 973.8 L 932.2 974.9 L 928 974 L 924.7 970.9 L 921.7 966.2 L 919.1 960.3 L 916.5 953.4 L 914 946 L 911.4 937.6 L 908.8 928 L 906.3 917.7 L 904 907.5 L 902 898 L 900.3 889.2 L 898.9 880.6 L 897.7 872.2 L 896.7 864 L 896 856 L 894.8 847.5 L 893.2 838.7 L 892.1 830.3 L 892.7 823.1 L 896 818 L 903.6 815.6 L 914.8 815.3 L 927.2 816.2 L 938.4 817.4 L 946 818 L 946.3 825.1 L 946.7 835.1 L 947.2 846.7 L 947.6 858.8 L 948 870 L 948.3 880.5 L 948.5 891.1 L 948.6 901.6 L 948.8 912 L 949 922 L 949.2 932.3 L 949.4 943 L 949.7 953.2 L 949.9 961.8 Z" },
  { id: "back-calf-gastroc-lat-left", subId: "calf-gastroc-lat", view: "back", side: "left", d: "M 778 1020 L 779.5 1018.7 L 781.6 1016.8 L 784 1014.6 L 786.6 1012.6 L 789 1011 L 791.5 1010 L 794.3 1009.2 L 797 1008.7 L 799.4 1008.3 L 801 1008 L 800.8 1015.2 L 800.6 1025.4 L 800.4 1037.4 L 800.2 1050 L 800 1062 L 799.9 1074.6 L 799.9 1088.4 L 800 1102 L 800 1113.7 L 800 1122 L 797.5 1121.9 L 794 1121.7 L 789.8 1121.5 L 785.7 1120.9 L 782 1120 L 778.6 1118.4 L 775.1 1116.1 L 771.8 1113.7 L 769 1111.5 L 767 1110 L 766.7 1103 L 766 1093.1 L 765.5 1081.7 L 765.4 1070.2 L 766 1060 L 767.8 1050.7 L 770.4 1041.4 L 773.4 1032.6 L 776.2 1025.3 Z" },
  { id: "back-calf-gastroc-lat-right", subId: "calf-gastroc-lat", view: "back", side: "right", d: "M 977.8 1025.3 L 980.6 1032.6 L 983.6 1041.4 L 986.2 1050.7 L 988 1060 L 988.6 1070.2 L 988.5 1081.7 L 988 1093.1 L 987.3 1103 L 987 1110 L 985 1111.5 L 982.2 1113.7 L 978.9 1116.1 L 975.4 1118.4 L 972 1120 L 968.3 1120.9 L 964.2 1121.5 L 960 1121.7 L 956.5 1121.9 L 954 1122 L 954 1113.7 L 954 1102 L 954.1 1088.4 L 954.1 1074.6 L 954 1062 L 953.8 1050 L 953.6 1037.4 L 953.4 1025.4 L 953.2 1015.2 L 953 1008 L 954.6 1008.3 L 957 1008.7 L 959.7 1009.2 L 962.5 1010 L 965 1011 L 967.4 1012.6 L 970 1014.6 L 972.4 1016.8 L 974.5 1018.7 L 976 1020 Z" },
  { id: "back-calf-gastroc-med-left", subId: "calf-gastroc-med", view: "back", side: "left", d: "M 801 1008 L 802.6 1008.3 L 805 1008.7 L 807.7 1009.2 L 810.5 1010 L 813 1011 L 815.4 1012.6 L 818 1014.6 L 820.4 1016.8 L 822.5 1018.7 L 824 1020 L 825.9 1025.3 L 828.7 1032.6 L 831.8 1041.4 L 834.4 1050.7 L 836 1060 L 836.2 1070.2 L 835.4 1081.7 L 834.1 1093.1 L 832.8 1103 L 832 1110 L 830.2 1111.5 L 827.6 1113.7 L 824.6 1116.1 L 821.3 1118.4 L 818 1120 L 814.4 1120.9 L 810.2 1121.5 L 806.1 1121.7 L 802.5 1121.9 L 800 1122 L 800 1113.7 L 800 1102 L 799.9 1088.4 L 799.9 1074.6 L 800 1062 L 800.2 1050 L 800.4 1037.4 L 800.6 1025.4 L 800.8 1015.2 Z" },
  { id: "back-calf-gastroc-med-right", subId: "calf-gastroc-med", view: "back", side: "right", d: "M 953.2 1015.2 L 953.4 1025.4 L 953.6 1037.4 L 953.8 1050 L 954 1062 L 954.1 1074.6 L 954.1 1088.4 L 954 1102 L 954 1113.7 L 954 1122 L 951.5 1121.9 L 947.9 1121.7 L 943.8 1121.5 L 939.6 1120.9 L 936 1120 L 932.7 1118.4 L 929.4 1116.1 L 926.4 1113.7 L 923.8 1111.5 L 922 1110 L 921.2 1103 L 919.9 1093.1 L 918.6 1081.7 L 917.8 1070.2 L 918 1060 L 919.6 1050.7 L 922.2 1041.4 L 925.3 1032.6 L 928.1 1025.3 L 930 1020 L 931.5 1018.7 L 933.6 1016.8 L 936 1014.6 L 938.6 1012.6 L 941 1011 L 943.5 1010 L 946.3 1009.2 L 949 1008.7 L 951.4 1008.3 L 953 1008 Z" },
  { id: "back-calf-soleus-left", subId: "calf-soleus", view: "back", side: "left", d: "M 767 1110 L 769 1111.5 L 771.8 1113.7 L 775.1 1116.1 L 778.6 1118.4 L 782 1120 L 785.7 1120.9 L 789.8 1121.5 L 794 1121.7 L 797.5 1121.9 L 800 1122 L 802.5 1121.9 L 806.1 1121.7 L 810.2 1121.5 L 814.4 1120.9 L 818 1120 L 821.3 1118.4 L 824.6 1116.1 L 827.6 1113.7 L 830.2 1111.5 L 832 1110 L 831.2 1115.1 L 830.4 1122.3 L 829.1 1130.6 L 827.1 1138.9 L 824 1146 L 819.4 1152.7 L 813.4 1159.6 L 806.9 1165.8 L 800.5 1170.3 L 795 1172 L 790.4 1170.3 L 786.2 1165.8 L 782.4 1159.6 L 779 1152.7 L 776 1146 L 773.4 1138.9 L 771.2 1130.6 L 769.5 1122.3 L 768.1 1115.1 Z" },
  { id: "back-calf-soleus-right", subId: "calf-soleus", view: "back", side: "right", d: "M 985.9 1115.1 L 984.5 1122.3 L 982.8 1130.6 L 980.6 1138.9 L 978 1146 L 975 1152.7 L 971.6 1159.6 L 967.8 1165.8 L 963.6 1170.3 L 959 1172 L 953.5 1170.3 L 947.1 1165.8 L 940.6 1159.6 L 934.6 1152.7 L 930 1146 L 926.9 1138.9 L 924.9 1130.6 L 923.6 1122.3 L 922.8 1115.1 L 922 1110 L 923.8 1111.5 L 926.4 1113.7 L 929.4 1116.1 L 932.7 1118.4 L 936 1120 L 939.6 1120.9 L 943.8 1121.5 L 947.9 1121.7 L 951.5 1121.9 L 954 1122 L 956.5 1121.9 L 960 1121.7 L 964.2 1121.5 L 968.3 1120.9 L 972 1120 L 975.4 1118.4 L 978.9 1116.1 L 982.2 1113.7 L 985 1111.5 L 987 1110 Z" }
];
const SUB_MUSCLE_DIVIDERS = [
  "M 286 466 L 288.8 464.4 L 292.7 462 L 297.3 459.5 L 301.9 457.3 L 306 456 L 309.6 456 L 313 457 L 316.3 458.3 L 319.6 459.5 L 323 460 L 326.4 459.5 L 329.7 458.3 L 333 457 L 336.4 456 L 340 456 L 344.1 457.3 L 348.7 459.5 L 353.3 462 L 357.2 464.4 L 360 466",
  "M 365 546 L 362.1 545.6 L 358.1 545.1 L 353.4 544.5 L 348.5 544.1 L 344 544 L 339.8 544.4 L 335.6 545.1 L 331.4 546 L 327.2 546.7 L 323 547 L 318.8 546.7 L 314.6 546 L 310.4 545.1 L 306.2 544.4 L 302 544 L 297.5 544.1 L 292.6 544.5 L 287.9 545.1 L 283.9 545.6 L 281 546",
  "M 360 466 L 360.9 471.4 L 362.3 479.1 L 363.8 488.1 L 365.2 497.4 L 366 506 L 366.2 514.6 L 366.1 523.9 L 365.7 532.9 L 365.2 540.6 L 365 546",
  "M 365 546 L 364.4 552.6 L 363.6 562 L 362.6 572.9 L 361.4 584 L 360 594 L 358.2 603.5 L 355.9 613.2 L 353.5 622.5 L 351.4 630.4 L 350 636",
  "M 350 636 L 346.3 637.3 L 341.1 639.4 L 335.1 641.6 L 328.8 643.3 L 323 644 L 317.2 643.3 L 310.9 641.6 L 304.9 639.4 L 299.7 637.3 L 296 636",
  "M 312 340 L 308.6 338.9 L 303.9 337.3 L 298.2 335.6 L 292.1 334 L 286 333 L 279.6 332.6 L 272.6 332.5 L 265.4 332.7 L 258.4 333.2 L 252 334 L 246.1 335.1 L 240.5 336.6 L 235.2 338.4 L 230.4 340.2 L 226 342 L 222.1 343.9 L 218.5 346 L 215.4 348 L 212.9 349.8 L 211 351",
  "M 334 340 L 337.4 338.9 L 342.1 337.3 L 347.8 335.6 L 353.9 334 L 360 333 L 366.4 332.6 L 373.4 332.5 L 380.6 332.7 L 387.6 333.2 L 394 334 L 399.9 335.1 L 405.5 336.6 L 410.8 338.4 L 415.6 340.2 L 420 342 L 423.9 343.9 L 427.5 346 L 430.6 348 L 433.1 349.8 L 435 351",
  "M 211 351 L 215.1 353.1 L 220.9 356.2 L 227.8 359.7 L 235 363.1 L 242 366 L 248.9 368.3 L 256 370.4 L 263.3 372.3 L 270.7 373.8 L 278 375 L 285.9 375.7 L 294.5 376 L 302.8 376.1 L 310 376 L 315 376",
  "M 435 351 L 430.9 353.1 L 425.1 356.2 L 418.2 359.7 L 411 363.1 L 404 366 L 397.1 368.3 L 390 370.4 L 382.7 372.3 L 375.3 373.8 L 368 375 L 360.1 375.7 L 351.5 376 L 343.2 376.1 L 336 376 L 331 376",
  "M 315 376 L 312 340",
  "M 331 376 L 334 340",
  "M 211 351 L 210.4 354 L 209.4 358.3 L 208.4 363.2 L 207.5 368.3 L 207 373 L 206.9 377.3 L 207 381.5 L 207.3 385.6 L 207.7 389.8 L 208 394 L 208.3 398.2 L 208.5 402.5 L 208.9 406.7 L 209.3 410.9 L 210 415 L 211 419.2 L 212.4 423.7 L 213.8 427.9 L 215.1 431.4 L 216 434",
  "M 435 351 L 435.6 354 L 436.6 358.3 L 437.6 363.2 L 438.5 368.3 L 439 373 L 439.1 377.3 L 439 381.5 L 438.7 385.6 L 438.3 389.8 L 438 394 L 437.7 398.2 L 437.5 402.5 L 437.1 406.7 L 436.7 410.9 L 436 415 L 435 419.2 L 433.6 423.7 L 432.2 427.9 L 430.9 431.4 L 430 434",
  "M 216 434 L 220 433.5 L 225.6 432.8 L 232.1 431.9 L 239.1 431 L 246 430 L 252.9 428.9 L 260.2 427.7 L 267.6 426.5 L 275 425.2 L 282 424 L 289.2 422.7 L 296.6 421.3 L 303.7 420 L 309.7 418.8 L 314 418",
  "M 430 434 L 426 433.5 L 420.4 432.8 L 413.9 431.9 L 406.9 431 L 400 430 L 393.1 428.9 L 385.8 427.7 L 378.4 426.5 L 371 425.2 L 364 424 L 356.8 422.7 L 349.4 421.3 L 342.3 420 L 336.3 418.8 L 332 418",
  "M 314 418 L 315 376",
  "M 332 418 L 331 376",
  "M 216 434 L 217.7 436.6 L 219.9 440.3 L 222.7 444.6 L 226.1 448.7 L 230 452 L 234.6 454.6 L 240 457 L 245.8 458.9 L 251.9 460.3 L 258 461 L 264.4 460.9 L 271.1 460.2 L 277.9 458.9 L 284.4 457.1 L 290 455 L 294.9 452.4 L 299.2 449.1 L 303 445.5 L 306.3 441.8 L 309 438 L 311 433.9 L 312.2 429.3 L 313 424.7 L 313.5 420.8 L 314 418",
  "M 430 434 L 428.3 436.6 L 426.1 440.3 L 423.3 444.6 L 419.9 448.7 L 416 452 L 411.4 454.6 L 406 457 L 400.2 458.9 L 394.1 460.3 L 388 461 L 381.6 460.9 L 374.9 460.2 L 368.1 458.9 L 361.6 457.1 L 356 455 L 351.1 452.4 L 346.8 449.1 L 343 445.5 L 339.7 441.8 L 337 438 L 335 433.9 L 333.8 429.3 L 333 424.7 L 332.5 420.8 L 332 418",
  "M 176 444 L 177.3 440.6 L 179.1 435.9 L 181.3 430.2 L 183.6 424.1 L 186 418 L 188.5 411.8 L 191.3 405.2 L 194.2 398.3 L 196.8 391.2 L 199 384 L 200.7 376 L 202.2 367.3 L 203.4 358.7 L 204.3 351.2 L 205 346",
  "M 470 444 L 468.7 440.6 L 466.9 435.9 L 464.7 430.2 L 462.4 424.1 L 460 418 L 457.5 411.8 L 454.7 405.2 L 451.8 398.3 L 449.2 391.2 L 447 384 L 445.3 376 L 443.8 367.3 L 442.6 358.7 L 441.7 351.2 L 441 346",
  "M 205 346 L 203.5 345.8 L 201.4 345.4 L 198.9 345.1 L 196.4 344.9 L 194 345 L 191.6 345.5 L 189.1 346.4 L 186.6 347.4 L 184.5 348.4 L 183 349",
  "M 441 346 L 442.5 345.8 L 444.6 345.4 L 447.1 345.1 L 449.6 344.9 L 452 345 L 454.4 345.5 L 456.9 346.4 L 459.4 347.4 L 461.5 348.4 L 463 349",
  "M 183 349 L 181.9 352.6 L 180.3 357.6 L 178.5 363.5 L 176.7 369.8 L 175 376 L 173.5 382.2 L 171.9 388.7 L 170.5 395.3 L 169.1 401.8 L 168 408 L 167.1 414.2 L 166.4 420.5 L 165.8 426.4 L 165.3 431.4 L 165 435",
  "M 463 349 L 464.1 352.6 L 465.7 357.6 L 467.5 363.5 L 469.3 369.8 L 471 376 L 472.5 382.2 L 474.1 388.7 L 475.5 395.3 L 476.9 401.8 L 478 408 L 478.9 414.2 L 479.6 420.5 L 480.2 426.4 L 480.7 431.4 L 481 435",
  "M 165 435 L 176 444",
  "M 481 435 L 470 444",
  "M 183 349 L 180.9 350.6 L 177.9 352.7 L 174.5 355.4 L 171 358.5 L 168 362 L 165.3 366.1 L 162.6 370.7 L 160.2 375.7 L 157.9 380.9 L 156 386 L 154.4 391.1 L 153 396.4 L 151.9 401.8 L 151.2 407 L 151 412 L 151.3 417 L 152.1 422.1 L 153.2 426.9 L 154.6 431 L 156 434 L 157.7 435.6 L 159.7 436 L 161.9 435.7 L 163.7 435.2 L 165 435",
  "M 463 349 L 465.1 350.6 L 468.1 352.7 L 471.5 355.4 L 475 358.5 L 478 362 L 480.7 366.1 L 483.4 370.7 L 485.8 375.7 L 488.1 380.9 L 490 386 L 491.6 391.1 L 493 396.4 L 494.1 401.8 L 494.8 407 L 495 412 L 494.7 417 L 493.9 422.1 L 492.8 426.9 L 491.4 431 L 490 434 L 488.3 435.6 L 486.3 436 L 484.1 435.7 L 482.3 435.2 L 481 435",
  "M 175 448 L 174.4 451.8 L 173.6 457.1 L 172.7 463.4 L 171.8 469.9 L 171 476 L 170.3 481.8 L 169.5 487.6 L 168.8 493.4 L 168.3 499.2 L 168 505 L 168.1 511.1 L 168.5 517.6 L 169.1 523.9 L 169.6 529.2 L 170 533",
  "M 471 448 L 471.6 451.8 L 472.4 457.1 L 473.3 463.4 L 474.2 469.9 L 475 476 L 475.7 481.8 L 476.5 487.6 L 477.2 493.4 L 477.7 499.2 L 478 505 L 477.9 511.1 L 477.5 517.6 L 476.9 523.9 L 476.4 529.2 L 476 533",
  "M 175 448 L 172.6 449.5 L 169.1 451.5 L 165.1 453.9 L 161.2 456.8 L 158 460 L 155.4 463.8 L 153.1 468.1 L 151.1 472.7 L 149.4 477.4 L 148 482 L 146.9 486.4 L 146.2 490.9 L 145.8 495.3 L 145.7 499.7 L 146 504 L 146.7 508.3 L 147.7 512.7 L 149 516.9 L 150.8 520.7 L 153 524 L 156 526.6 L 159.9 528.8 L 163.9 530.6 L 167.5 532 L 170 533",
  "M 471 448 L 473.4 449.5 L 476.9 451.5 L 480.9 453.9 L 484.8 456.8 L 488 460 L 490.6 463.8 L 492.9 468.1 L 494.9 472.7 L 496.6 477.4 L 498 482 L 499.1 486.4 L 499.8 490.9 L 500.2 495.3 L 500.3 499.7 L 500 504 L 499.3 508.3 L 498.3 512.7 L 497 516.9 L 495.2 520.7 L 493 524 L 490 526.6 L 486.1 528.8 L 482.1 530.6 L 478.5 532 L 476 533",
  "M 170 533 L 172.4 531.5 L 175.9 529.5 L 179.9 526.9 L 183.8 523.8 L 187 520 L 189.6 515.4 L 191.9 509.9 L 193.9 503.9 L 195.6 497.8 L 197 492 L 198 486.4 L 198.7 480.8 L 199.1 475.2 L 199.2 469.6 L 199 464 L 198.7 457.8 L 198.2 450.9 L 197.3 444.3 L 196 439 L 194 436 L 190.8 436 L 186.5 438.5 L 181.9 442.1 L 177.8 445.7 L 175 448",
  "M 476 533 L 473.6 531.5 L 470.1 529.5 L 466.1 526.9 L 462.2 523.8 L 459 520 L 456.4 515.4 L 454.1 509.9 L 452.1 503.9 L 450.4 497.8 L 449 492 L 448 486.4 L 447.3 480.8 L 446.9 475.2 L 446.8 469.6 L 447 464 L 447.3 457.8 L 447.8 450.9 L 448.7 444.3 L 450 439 L 452 436 L 455.2 436 L 459.5 438.5 L 464.1 442.1 L 468.2 445.7 L 471 448",
  "M 157 542 L 155.8 547.3 L 154.2 554.6 L 152.3 563.4 L 150.2 572.7 L 148 582 L 145.6 591.4 L 143 601.3 L 140.2 611.6 L 137.5 621.9 L 135 632 L 132.5 642.6 L 129.9 654 L 127.5 665 L 125.5 674.4 L 124 681",
  "M 489 542 L 490.2 547.3 L 491.8 554.6 L 493.7 563.4 L 495.8 572.7 L 498 582 L 500.4 591.4 L 503 601.3 L 505.8 611.6 L 508.5 621.9 L 511 632 L 513.5 642.6 L 516.1 654 L 518.5 665 L 520.5 674.4 L 522 681",
  "M 157 542 L 154 543.7 L 149.8 546 L 144.9 548.9 L 140.1 552.2 L 136 556 L 132.7 560.2 L 129.7 564.9 L 127 570 L 124.4 575.7 L 122 582 L 119.6 589 L 117.4 596.6 L 115.3 604.8 L 113.5 613.3 L 112 622 L 110.7 631.7 L 109.4 642.4 L 108.6 653.1 L 108.3 662.6 L 109 670 L 111.1 674.7 L 114.4 677.6 L 118.2 679.2 L 121.7 680.1 L 124 681",
  "M 489 542 L 492 543.7 L 496.2 546 L 501.1 548.9 L 505.9 552.2 L 510 556 L 513.3 560.2 L 516.3 564.9 L 519 570 L 521.6 575.7 L 524 582 L 526.4 589 L 528.6 596.6 L 530.7 604.8 L 532.5 613.3 L 534 622 L 535.3 631.7 L 536.6 642.4 L 537.4 653.1 L 537.7 662.6 L 537 670 L 534.9 674.7 L 531.6 677.6 L 527.8 679.2 L 524.3 680.1 L 522 681",
  "M 124 681 L 126.1 680.5 L 129 679.9 L 132.4 679.1 L 135.9 677.5 L 139 675 L 141.7 671.5 L 144.2 667.2 L 146.6 662.1 L 149.2 656.4 L 152 650 L 155.2 642.6 L 158.8 634.2 L 162.4 625.3 L 165.9 616.4 L 169 608 L 171.8 599.9 L 174.5 591.6 L 176.8 583.7 L 178.7 576.4 L 180 570 L 180.7 564.7 L 181 560.1 L 180.8 556.3 L 179.8 552.9 L 178 550 L 174.7 547.5 L 170 545.6 L 164.8 544 L 160.2 542.9 L 157 542",
  "M 522 681 L 519.9 680.5 L 517 679.9 L 513.6 679.1 L 510.1 677.5 L 507 675 L 504.3 671.5 L 501.8 667.2 L 499.4 662.1 L 496.8 656.4 L 494 650 L 490.8 642.6 L 487.2 634.2 L 483.6 625.3 L 480.1 616.4 L 477 608 L 474.2 599.9 L 471.5 591.6 L 469.2 583.7 L 467.3 576.4 L 466 570 L 465.3 564.7 L 465 560.1 L 465.2 556.3 L 466.2 552.9 L 468 550 L 471.3 547.5 L 476 545.6 L 481.2 544 L 485.8 542.9 L 489 542",
  "M 281 546 L 280.8 540.6 L 280.3 532.9 L 279.9 523.9 L 279.8 514.6 L 280 506 L 280.8 497.4 L 282.2 488.1 L 283.7 479.1 L 285.1 471.4 L 286 466",
  "M 365 546 L 365.2 540.6 L 365.7 532.9 L 366.1 523.9 L 366.2 514.6 L 366 506 L 365.2 497.4 L 363.8 488.1 L 362.3 479.1 L 360.9 471.4 L 360 466",
  "M 296 636 L 294.6 630.4 L 292.5 622.5 L 290.1 613.2 L 287.8 603.5 L 286 594 L 284.6 584 L 283.4 572.9 L 282.4 562 L 281.6 552.6 L 281 546",
  "M 350 636 L 351.4 630.4 L 353.5 622.5 L 355.9 613.2 L 358.2 603.5 L 360 594 L 361.4 584 L 362.6 572.9 L 363.6 562 L 364.4 552.6 L 365 546",
  "M 286 466 L 281.8 466.3 L 275.9 466.8 L 269.1 467.4 L 262.2 467.8 L 256 468 L 250.3 467.3 L 244.6 465.9 L 239.2 464.5 L 234.5 464.3 L 231 466 L 228.9 470.1 L 227.8 476.1 L 227.6 483.1 L 227.7 490.7 L 228 498 L 228.6 505.2 L 229.8 512.6 L 231.1 520.2 L 232.3 528 L 233 536 L 233.1 544.1 L 232.8 552.4 L 232.3 560.9 L 231.6 569.4 L 231 578 L 229.8 587.2 L 227.9 596.9 L 226.2 606.5 L 225.6 615.1 L 227 622 L 230.8 626.9 L 236.5 630.4 L 243.4 632.8 L 250.8 634.6 L 258 636 L 265.8 636.9 L 274.5 637 L 283.2 636.7 L 290.7 636.2 L 296 636",
  "M 360 466 L 364.2 466.3 L 370.1 466.8 L 376.9 467.4 L 383.8 467.8 L 390 468 L 395.7 467.3 L 401.4 465.9 L 406.8 464.5 L 411.5 464.3 L 415 466 L 417.1 470.1 L 418.2 476.1 L 418.4 483.1 L 418.3 490.7 L 418 498 L 417.4 505.2 L 416.2 512.6 L 414.9 520.2 L 413.7 528 L 413 536 L 412.9 544.1 L 413.2 552.4 L 413.7 560.9 L 414.4 569.4 L 415 578 L 416.2 587.2 L 418.1 596.9 L 419.8 606.5 L 420.4 615.1 L 419 622 L 415.2 626.9 L 409.5 630.4 L 402.6 632.8 L 395.2 634.6 L 388 636 L 380.2 636.9 L 371.5 637 L 362.8 636.7 L 355.3 636.2 L 350 636",
  "M 237 818 L 236.1 824 L 234.8 832.3 L 233.3 842.1 L 232 852.4 L 231 862 L 230.4 871.2 L 230.1 880.5 L 229.9 889.9 L 229.9 899.2 L 230 908 L 230.2 917 L 230.7 926.4 L 231.2 935.2 L 231.7 942.7 L 232 948",
  "M 409 818 L 409.9 824 L 411.2 832.3 L 412.7 842.1 L 414 852.4 L 415 862 L 415.6 871.2 L 415.9 880.5 L 416.1 889.9 L 416.1 899.2 L 416 908 L 415.8 917 L 415.3 926.4 L 414.8 935.2 L 414.3 942.7 L 414 948",
  "M 268 818 L 268.1 824 L 268.2 832.3 L 268.3 842.1 L 268.3 852.4 L 268 862 L 267.5 871.2 L 266.8 880.7 L 265.9 890.2 L 265 899.4 L 264 908 L 262.8 916.4 L 261.5 924.8 L 260.1 932.7 L 258.8 939.3 L 258 944",
  "M 378 818 L 377.9 824 L 377.8 832.3 L 377.7 842.1 L 377.7 852.4 L 378 862 L 378.5 871.2 L 379.2 880.7 L 380.1 890.2 L 381 899.4 L 382 908 L 383.2 916.4 L 384.5 924.8 L 385.9 932.7 L 387.2 939.3 L 388 944",
  "M 237 818 L 232.4 817.4 L 225.6 816.3 L 218.1 815.4 L 211.1 815.7 L 206 818 L 203.1 822.9 L 201.4 829.9 L 200.6 838 L 200.3 846.4 L 200 854 L 199.8 860.9 L 199.8 867.7 L 200.2 874.5 L 201 881.2 L 202 888 L 203.3 894.9 L 204.9 902 L 206.9 909 L 209.2 915.7 L 212 922 L 215.7 928.1 L 220.2 934.2 L 225 939.9 L 229.1 944.6 L 232 948",
  "M 409 818 L 413.6 817.4 L 420.4 816.3 L 427.9 815.4 L 434.9 815.7 L 440 818 L 442.9 822.9 L 444.6 829.9 L 445.4 838 L 445.7 846.4 L 446 854 L 446.2 860.9 L 446.2 867.7 L 445.8 874.5 L 445 881.2 L 444 888 L 442.7 894.9 L 441.1 902 L 439.1 909 L 436.8 915.7 L 434 922 L 430.3 928.1 L 425.8 934.2 L 421 939.9 L 416.9 944.6 L 414 948",
  "M 237 818 L 268 818",
  "M 409 818 L 378 818",
  "M 258 944 L 232 948",
  "M 388 944 L 414 948",
  "M 268 818 L 273.2 817.4 L 280.9 816.2 L 289.4 815.3 L 297 815.6 L 302 818 L 304 823.1 L 304 830.4 L 302.9 838.8 L 301.3 847.7 L 300 856 L 299 863.9 L 297.8 872 L 296.3 880 L 294.7 888.1 L 293 896 L 291.1 904 L 288.9 912.1 L 286.7 920 L 284.3 927.5 L 282 934 L 279.7 940 L 277.3 945.6 L 274.8 950.4 L 272.4 954 L 270 956 L 267.4 955.6 L 264.6 953.1 L 261.9 949.6 L 259.6 946.2 L 258 944",
  "M 378 818 L 372.8 817.4 L 365.1 816.2 L 356.6 815.3 L 349 815.6 L 344 818 L 342 823.1 L 342 830.4 L 343.1 838.8 L 344.7 847.7 L 346 856 L 347 863.9 L 348.2 872 L 349.7 880 L 351.3 888.1 L 353 896 L 354.9 904 L 357.1 912.1 L 359.3 920 L 361.7 927.5 L 364 934 L 366.3 940 L 368.7 945.6 L 371.2 950.4 L 373.6 954 L 376 956 L 378.6 955.6 L 381.4 953.1 L 384.1 949.6 L 386.4 946.2 L 388 944",
  "M 222 1050 L 223.6 1049.9 L 225.9 1049.8 L 228.6 1049.7 L 231.3 1049.7 L 234 1050 L 236.7 1050.6 L 239.8 1051.5 L 242.7 1052.5 L 245.2 1053.4 L 247 1054",
  "M 424 1050 L 422.4 1049.9 L 420.1 1049.8 L 417.4 1049.7 L 414.7 1049.7 L 412 1050 L 409.3 1050.6 L 406.2 1051.5 L 403.3 1052.5 L 400.8 1053.4 L 399 1054",
  "M 247 1054 L 248.9 1053.4 L 251.6 1052.5 L 254.8 1051.5 L 258 1050.6 L 261 1050 L 263.9 1049.7 L 266.9 1049.7 L 269.8 1049.8 L 272.2 1049.9 L 274 1050",
  "M 399 1054 L 397.1 1053.4 L 394.4 1052.5 L 391.2 1051.5 L 388 1050.6 L 385 1050 L 382.1 1049.7 L 379.1 1049.7 L 376.2 1049.8 L 373.8 1049.9 L 372 1050",
  "M 247 1054 L 246.7 1059.9 L 246.3 1068.2 L 245.8 1078 L 245.4 1088.2 L 245 1098 L 244.7 1108.1 L 244.5 1119.2 L 244.3 1130.1 L 244.1 1139.4 L 244 1146",
  "M 399 1054 L 399.3 1059.9 L 399.7 1068.2 L 400.2 1078 L 400.6 1088.2 L 401 1098 L 401.3 1108.1 L 401.5 1119.2 L 401.7 1130.1 L 401.9 1139.4 L 402 1146",
  "M 222 1050 L 220.6 1055.7 L 218.5 1063.7 L 216.2 1073 L 214.2 1082.8 L 213 1092 L 212.9 1101.4 L 213.5 1111.6 L 214.4 1121.5 L 215.4 1130 L 216 1136",
  "M 424 1050 L 425.4 1055.7 L 427.5 1063.7 L 429.8 1073 L 431.8 1082.8 L 433 1092 L 433.1 1101.4 L 432.5 1111.6 L 431.6 1121.5 L 430.6 1130 L 430 1136",
  "M 274 1050 L 274.9 1055.6 L 276.3 1063.6 L 277.8 1072.9 L 278.8 1082.7 L 279 1092 L 278 1101.7 L 276 1112.3 L 273.6 1122.7 L 271.4 1131.7 L 270 1138",
  "M 372 1050 L 371.1 1055.6 L 369.7 1063.6 L 368.2 1072.9 L 367.2 1082.7 L 367 1092 L 368 1101.7 L 370 1112.3 L 372.4 1122.7 L 374.6 1131.7 L 376 1138",
  "M 216 1136 L 217.7 1137.5 L 220.2 1139.8 L 223 1142.2 L 226.1 1144.5 L 229 1146 L 232.1 1146.6 L 235.6 1146.7 L 239 1146.5 L 241.9 1146.2 L 244 1146",
  "M 430 1136 L 428.3 1137.5 L 425.8 1139.8 L 423 1142.2 L 419.9 1144.5 L 417 1146 L 413.9 1146.6 L 410.4 1146.7 L 407 1146.5 L 404.1 1146.2 L 402 1146",
  "M 244 1146 L 245.9 1146.1 L 248.7 1146.4 L 251.9 1146.6 L 255.1 1146.5 L 258 1146 L 260.7 1144.8 L 263.5 1143 L 266.2 1141 L 268.4 1139.2 L 270 1138",
  "M 402 1146 L 400.1 1146.1 L 397.3 1146.4 L 394.1 1146.6 L 390.9 1146.5 L 388 1146 L 385.3 1144.8 L 382.5 1143 L 379.8 1141 L 377.6 1139.2 L 376 1138",
  "M 270 1138 L 268.8 1143.8 L 267.2 1152.2 L 265.2 1161.7 L 262.8 1170.8 L 260 1178 L 256.6 1183.6 L 252.5 1188.5 L 248.2 1192.4 L 243.9 1195.1 L 240 1196 L 236.4 1195.1 L 232.9 1192.5 L 229.6 1188.7 L 226.6 1183.7 L 224 1178 L 221.8 1170.5 L 219.8 1160.9 L 218.2 1150.9 L 217 1142.1 L 216 1136",
  "M 376 1138 L 377.2 1143.8 L 378.8 1152.2 L 380.8 1161.7 L 383.2 1170.8 L 386 1178 L 389.4 1183.6 L 393.5 1188.5 L 397.8 1192.4 L 402.1 1195.1 L 406 1196 L 409.6 1195.1 L 413.1 1192.5 L 416.4 1188.7 L 419.4 1183.7 L 422 1178 L 424.2 1170.5 L 426.2 1160.9 L 427.8 1150.9 L 429 1142.1 L 430 1136",
  "M 877 268 L 874.3 268.8 L 870.5 269.7 L 866.2 271 L 861.8 273 L 858 276 L 855.2 280.4 L 852.9 286 L 850.7 292.3 L 847.9 298.5 L 844 304 L 838.7 308.9 L 832.3 313.6 L 825.4 318.1 L 818.4 322.2 L 812 326 L 805.7 329.5 L 799.2 332.8 L 793 335.8 L 787.7 338.2 L 784 340",
  "M 970 340 L 966.3 338.2 L 961 335.8 L 954.8 332.8 L 948.3 329.5 L 942 326 L 935.6 322.2 L 928.6 318.1 L 921.7 313.6 L 915.3 308.9 L 910 304 L 906.1 298.5 L 903.3 292.3 L 901.1 286 L 898.8 280.4 L 896 276 L 892.2 273 L 887.8 271 L 883.5 269.7 L 879.7 268.8 L 877 268",
  "M 877 356 L 880 355.5 L 884.3 354.8 L 889.3 353.9 L 894.7 353 L 900 352 L 905.1 350.9 L 910.2 349.7 L 915.6 348.5 L 921.4 347.2 L 928 346 L 936.2 344.7 L 945.8 343.3 L 955.6 342 L 964.1 340.8 L 970 340",
  "M 784 340 L 789.9 340.8 L 798.4 342 L 808.2 343.3 L 817.8 344.7 L 826 346 L 832.6 347.2 L 838.4 348.5 L 843.8 349.7 L 848.9 350.9 L 854 352 L 859.3 353 L 864.7 353.9 L 869.7 354.8 L 874 355.5 L 877 356",
  "M 970 340 L 964.1 340.8 L 955.6 342 L 945.8 343.3 L 936.2 344.7 L 928 346 L 921.4 347.2 L 915.6 348.5 L 910.2 349.7 L 905.1 350.9 L 900 352 L 894.7 353 L 889.3 353.9 L 884.3 354.8 L 880 355.5 L 877 356",
  "M 784 340 L 786.7 342.6 L 790.5 346.2 L 794.9 350.5 L 799.6 355.2 L 804 360 L 808.3 365.2 L 812.8 370.8 L 817.4 376.7 L 821.8 382.5 L 826 388 L 830.1 393.4 L 834.4 399 L 838.3 404.3 L 841.6 408.8 L 844 412",
  "M 970 340 L 967.3 342.6 L 963.5 346.2 L 959.1 350.5 L 954.4 355.2 L 950 360 L 945.7 365.2 L 941.2 370.8 L 936.6 376.7 L 932.2 382.5 L 928 388 L 923.9 393.4 L 919.6 399 L 915.7 404.3 L 912.4 408.8 L 910 412",
  "M 844 412 L 877 412",
  "M 910 412 L 877 412",
  "M 877 412 L 877 356",
  "M 877 412 L 877 356",
  "M 844 412 L 845.3 416.4 L 847.2 422.6 L 849.4 429.8 L 851.7 437.2 L 854 444 L 856.3 450.3 L 858.7 456.5 L 861.2 462.7 L 863.6 468.5 L 866 474 L 868.4 479.3 L 871 484.4 L 873.4 489.2 L 875.5 493.1 L 877 496",
  "M 910 412 L 908.7 416.4 L 906.8 422.6 L 904.6 429.8 L 902.3 437.2 L 900 444 L 897.7 450.3 L 895.3 456.5 L 892.8 462.7 L 890.4 468.5 L 888 474 L 885.6 479.3 L 883 484.4 L 880.6 489.2 L 878.5 493.1 L 877 496",
  "M 877 496 L 877 412",
  "M 877 496 L 877 412",
  "M 752 428 L 754.5 425.4 L 758.2 421.9 L 762.4 417.7 L 766.5 413 L 770 408 L 773.1 402.6 L 776.2 396.7 L 778.9 390.5 L 781 384.2 L 782 378 L 781.6 371.5 L 779.9 364.6 L 777.6 357.8 L 775.4 352.1 L 774 348",
  "M 1002 428 L 999.5 425.4 L 995.8 421.9 L 991.6 417.7 L 987.5 413 L 984 408 L 980.9 402.6 L 977.8 396.7 L 975.1 390.5 L 973 384.2 L 972 378 L 972.4 371.5 L 974.1 364.6 L 976.4 357.8 L 978.6 352.1 L 980 348",
  "M 774 348 L 772 348.1 L 769.1 348.1 L 765.7 348.3 L 762.2 348.5 L 759 349 L 755.8 349.8 L 752.3 351 L 748.9 352.2 L 746 353.3 L 744 354",
  "M 980 348 L 982 348.1 L 984.9 348.1 L 988.3 348.3 L 991.8 348.5 L 995 349 L 998.2 349.8 L 1001.7 351 L 1005.1 352.2 L 1008 353.3 L 1010 354",
  "M 744 354 L 742.5 358 L 740.2 363.7 L 737.7 370.4 L 735.2 377.4 L 733 384 L 731.2 390.4 L 729.4 397 L 727.8 403.7 L 726.4 410.1 L 725 416 L 723.7 421.7 L 722.5 427.3 L 721.5 432.5 L 720.6 436.9 L 720 440",
  "M 1010 354 L 1011.5 358 L 1013.8 363.7 L 1016.3 370.4 L 1018.8 377.4 L 1021 384 L 1022.8 390.4 L 1024.6 397 L 1026.2 403.7 L 1027.6 410.1 L 1029 416 L 1030.3 421.7 L 1031.5 427.3 L 1032.5 432.5 L 1033.4 436.9 L 1034 440",
  "M 720 440 L 752 428",
  "M 1034 440 L 1002 428",
  "M 744 354 L 741.2 355.7 L 737.2 358 L 732.5 360.9 L 727.9 364.2 L 724 368 L 720.6 372.4 L 717.4 377.4 L 714.5 382.9 L 712 388.5 L 710 394 L 708.6 399.6 L 707.6 405.5 L 707.1 411.4 L 706.9 417 L 707 422 L 707.4 426.5 L 708.3 430.8 L 709.4 434.6 L 710.7 437.7 L 712 440 L 713.5 441.2 L 715.4 441.3 L 717.2 440.9 L 718.9 440.3 L 720 440",
  "M 1010 354 L 1012.8 355.7 L 1016.8 358 L 1021.5 360.9 L 1026.1 364.2 L 1030 368 L 1033.4 372.4 L 1036.6 377.4 L 1039.5 382.9 L 1042 388.5 L 1044 394 L 1045.4 399.6 L 1046.4 405.5 L 1046.9 411.4 L 1047.1 417 L 1047 422 L 1046.6 426.5 L 1045.7 430.8 L 1044.6 434.6 L 1043.3 437.7 L 1042 440 L 1040.5 441.2 L 1038.6 441.3 L 1036.8 440.9 L 1035.1 440.3 L 1034 440",
  "M 716 456 L 717.4 454.5 L 719.3 452.4 L 721.5 450 L 723.8 447.8 L 726 446 L 728.2 444.8 L 730.5 443.8 L 732.7 443 L 734.6 442.4 L 736 442",
  "M 1038 456 L 1036.6 454.5 L 1034.7 452.4 L 1032.5 450 L 1030.2 447.8 L 1028 446 L 1025.8 444.8 L 1023.5 443.8 L 1021.3 443 L 1019.4 442.4 L 1018 442",
  "M 736 442 L 735.8 445.5 L 735.5 450.4 L 735.1 456.2 L 734.6 462.3 L 734 468 L 733.1 473.9 L 732 480.4 L 730.8 486.7 L 729.7 492.2 L 729 496",
  "M 1018 442 L 1018.2 445.5 L 1018.5 450.4 L 1018.9 456.2 L 1019.4 462.3 L 1020 468 L 1020.9 473.9 L 1022 480.4 L 1023.2 486.7 L 1024.3 492.2 L 1025 496",
  "M 729 496 L 727.1 496.7 L 724.5 497.6 L 721.3 498.8 L 718.1 499.9 L 715 501 L 711.8 502.1 L 708.4 503.2 L 705 504.4 L 702.1 505.3 L 700 506",
  "M 1025 496 L 1026.9 496.7 L 1029.5 497.6 L 1032.7 498.8 L 1035.9 499.9 L 1039 501 L 1042.2 502.1 L 1045.6 503.2 L 1049 504.4 L 1051.9 505.3 L 1054 506",
  "M 700 506 L 699.6 502.4 L 698.8 497.4 L 698.2 491.5 L 698.1 485.5 L 699 480 L 701.5 474.7 L 705.3 469.1 L 709.6 463.8 L 713.4 459.2 L 716 456",
  "M 1054 506 L 1054.4 502.4 L 1055.2 497.4 L 1055.8 491.5 L 1055.9 485.5 L 1055 480 L 1052.5 474.7 L 1048.7 469.1 L 1044.4 463.8 L 1040.6 459.2 L 1038 456",
  "M 736 442 L 737.4 441.6 L 739.3 441.1 L 741.5 440.5 L 743.8 440 L 746 440 L 748.2 440.5 L 750.5 441.4 L 752.7 442.4 L 754.6 443.4 L 756 444",
  "M 1018 442 L 1016.6 441.6 L 1014.7 441.1 L 1012.5 440.5 L 1010.2 440 L 1008 440 L 1005.8 440.5 L 1003.5 441.4 L 1001.3 442.4 L 999.4 443.4 L 998 444",
  "M 756 444 L 756.6 448.1 L 757.5 453.8 L 758.4 460.6 L 759 467.5 L 759 474 L 758.1 480.5 L 756.6 487.4 L 754.8 494.2 L 753.1 499.9 L 752 504",
  "M 998 444 L 997.4 448.1 L 996.5 453.8 L 995.6 460.6 L 995 467.5 L 995 474 L 995.9 480.5 L 997.4 487.4 L 999.2 494.2 L 1000.9 499.9 L 1002 504",
  "M 752 504 L 750.4 503.6 L 748 503.1 L 745.3 502.5 L 742.5 501.8 L 740 501 L 737.6 500 L 735 498.9 L 732.6 497.7 L 730.5 496.7 L 729 496",
  "M 1002 504 L 1003.6 503.6 L 1006 503.1 L 1008.7 502.5 L 1011.5 501.8 L 1014 501 L 1016.4 500 L 1019 498.9 L 1021.4 497.7 L 1023.5 496.7 L 1025 496",
  "M 700 506 L 699.7 508.7 L 699.2 512.5 L 698.7 516.9 L 698.6 521.3 L 699 525 L 700.1 528.2 L 701.6 531.2 L 703.6 533.9 L 705.7 536.2 L 708 538 L 710.5 539.2 L 713.3 540 L 716.2 540.3 L 719.2 540.3 L 722 540 L 724.6 539.7 L 727.1 539.3 L 729.6 538.5 L 732.2 536.9 L 735 534 L 738.4 529.1 L 742.3 522.3 L 746.2 515 L 749.6 508.5 L 752 504",
  "M 1054 506 L 1054.3 508.7 L 1054.8 512.5 L 1055.3 516.9 L 1055.4 521.3 L 1055 525 L 1053.9 528.2 L 1052.4 531.2 L 1050.4 533.9 L 1048.3 536.2 L 1046 538 L 1043.5 539.2 L 1040.7 540 L 1037.8 540.3 L 1034.8 540.3 L 1032 540 L 1029.4 539.7 L 1026.9 539.3 L 1024.4 538.5 L 1021.8 536.9 L 1019 534 L 1015.6 529.1 L 1011.7 522.3 L 1007.8 515 L 1004.4 508.5 L 1002 504",
  "M 712 548 L 709.5 553.9 L 706 562.2 L 701.8 572 L 697.7 582.2 L 694 592 L 690.7 601.4 L 687.6 611 L 684.6 620.8 L 681.7 630.5 L 679 640 L 676.4 650.1 L 673.8 660.8 L 671.4 671 L 669.4 679.8 L 668 686",
  "M 1042 548 L 1044.5 553.9 L 1048 562.2 L 1052.2 572 L 1056.3 582.2 L 1060 592 L 1063.3 601.4 L 1066.4 611 L 1069.4 620.8 L 1072.3 630.5 L 1075 640 L 1077.6 650.1 L 1080.2 660.8 L 1082.6 671 L 1084.6 679.8 L 1086 686",
  "M 712 548 L 708.9 549 L 704.5 550.2 L 699.4 551.9 L 694.4 554.4 L 690 558 L 686.4 562.8 L 683 568.6 L 679.8 575.3 L 676.8 582.5 L 674 590 L 671.3 598 L 668.7 606.7 L 666.3 615.8 L 664.1 625 L 662 634 L 659.8 643.4 L 657.5 653.3 L 655.4 663 L 654.1 671.5 L 654 678 L 655.6 682 L 658.7 684.2 L 662.4 685.1 L 665.7 685.5 L 668 686",
  "M 1042 548 L 1045.1 549 L 1049.5 550.2 L 1054.6 551.9 L 1059.6 554.4 L 1064 558 L 1067.6 562.8 L 1071 568.6 L 1074.2 575.3 L 1077.2 582.5 L 1080 590 L 1082.7 598 L 1085.3 606.7 L 1087.7 615.8 L 1089.9 625 L 1092 634 L 1094.2 643.4 L 1096.5 653.3 L 1098.6 663 L 1099.9 671.5 L 1100 678 L 1098.4 682 L 1095.3 684.2 L 1091.6 685.1 L 1088.3 685.5 L 1086 686",
  "M 668 686 L 669.9 685.7 L 672.5 685.6 L 675.6 685 L 678.8 683.3 L 682 680 L 685.1 674.5 L 688.3 667.4 L 691.5 659.2 L 694.8 650.5 L 698 642 L 701.3 633.5 L 704.6 624.6 L 707.9 615.6 L 711.1 606.6 L 714 598 L 717.1 589.3 L 720.3 580.3 L 723.3 571.6 L 725.3 564 L 726 558 L 724.6 553.9 L 721.6 551.4 L 717.8 549.8 L 714.3 548.9 L 712 548",
  "M 1086 686 L 1084.1 685.7 L 1081.5 685.6 L 1078.4 685 L 1075.2 683.3 L 1072 680 L 1068.9 674.5 L 1065.7 667.4 L 1062.5 659.2 L 1059.2 650.5 L 1056 642 L 1052.7 633.5 L 1049.4 624.6 L 1046.1 615.6 L 1042.9 606.6 L 1040 598 L 1036.9 589.3 L 1033.7 580.3 L 1030.7 571.6 L 1028.7 564 L 1028 558 L 1029.4 553.9 L 1032.4 551.4 L 1036.2 549.8 L 1039.7 548.9 L 1042 548",
  "M 766 428 L 767.6 426.2 L 769.8 423.7 L 772.5 420.8 L 775.3 418.1 L 778 416 L 780.9 414.6 L 784.1 413.6 L 787.3 412.9 L 790.1 412.4 L 792 412",
  "M 988 428 L 986.4 426.2 L 984.2 423.7 L 981.5 420.8 L 978.7 418.1 L 976 416 L 973.1 414.6 L 969.9 413.6 L 966.7 412.9 L 963.9 412.4 L 962 412",
  "M 792 412 L 795 414.8 L 799.2 418.7 L 804.1 423.4 L 809.2 428.6 L 814 434 L 818.6 439.7 L 823.5 445.8 L 828.2 452.3 L 832.5 459.1 L 836 466 L 838.6 473.8 L 840.6 482.6 L 842 491.2 L 843.1 498.7 L 844 504",
  "M 962 412 L 959 414.8 L 954.8 418.7 L 949.9 423.4 L 944.8 428.6 L 940 434 L 935.4 439.7 L 930.5 445.8 L 925.8 452.3 L 921.5 459.1 L 918 466 L 915.4 473.8 L 913.4 482.6 L 912 491.2 L 910.9 498.7 L 910 504",
  "M 844 504 L 839.1 503.7 L 832.2 503.2 L 824.2 502.6 L 815.8 502.2 L 808 502 L 800.1 502.2 L 791.5 502.6 L 783.2 503.2 L 776 503.7 L 771 504",
  "M 910 504 L 914.9 503.7 L 921.8 503.2 L 929.8 502.6 L 938.2 502.2 L 946 502 L 953.9 502.2 L 962.5 502.6 L 970.8 503.2 L 978 503.7 L 983 504",
  "M 771 504 L 770.2 498.8 L 769.1 491.5 L 767.9 483 L 766.8 474.2 L 766 466 L 765.7 457.8 L 765.6 449 L 765.8 440.5 L 765.9 433.2 L 766 428",
  "M 983 504 L 983.8 498.8 L 984.9 491.5 L 986.1 483 L 987.2 474.2 L 988 466 L 988.3 457.8 L 988.4 449 L 988.2 440.5 L 988.1 433.2 L 988 428",
  "M 844 504 L 841.9 508.9 L 838.9 515.7 L 835.5 523.7 L 831.7 532.1 L 828 540 L 824.1 547.6 L 820 555.5 L 815.7 563.4 L 811.6 571 L 808 578 L 804.7 584.7 L 801.7 591.3 L 798.9 597.3 L 796.7 602.4 L 795 606",
  "M 910 504 L 912.1 508.9 L 915.1 515.7 L 918.5 523.7 L 922.3 532.1 L 926 540 L 929.9 547.6 L 934 555.5 L 938.3 563.4 L 942.4 571 L 946 578 L 949.3 584.7 L 952.3 591.3 L 955.1 597.3 L 957.3 602.4 L 959 606",
  "M 795 606 L 794.2 606.5 L 793.1 607.4 L 791.8 608.2 L 790.4 608.9 L 789 609 L 787.6 608.4 L 785.9 607.3 L 784.3 606 L 783 604.8 L 782 604",
  "M 959 606 L 959.8 606.5 L 960.9 607.4 L 962.2 608.2 L 963.6 608.9 L 965 609 L 966.4 608.4 L 968.1 607.3 L 969.7 606 L 971 604.8 L 972 604",
  "M 782 604 L 781.2 598.2 L 780 590.1 L 778.6 580.6 L 777.2 570.3 L 776 560 L 774.9 548.7 L 773.7 535.8 L 772.6 522.9 L 771.7 511.8 L 771 504",
  "M 972 604 L 972.8 598.2 L 974 590.1 L 975.4 580.6 L 976.8 570.3 L 978 560 L 979.1 548.7 L 980.3 535.8 L 981.4 522.9 L 982.3 511.8 L 983 504",
  "M 776 658 L 779.8 656.5 L 785.1 654.3 L 791.3 651.9 L 797.8 649.6 L 804 648 L 810.4 647.1 L 817.3 646.5 L 824.1 646.3 L 829.9 646.1 L 834 646",
  "M 978 658 L 974.2 656.5 L 968.9 654.3 L 962.7 651.9 L 956.2 649.6 L 950 648 L 943.6 647.1 L 936.7 646.5 L 929.9 646.3 L 924.1 646.1 L 920 646",
  "M 834 646 L 833.3 650.6 L 832.4 657.2 L 831.2 664.7 L 829.1 672 L 826 678 L 821.4 682.7 L 815.6 686.7 L 809.1 690.2 L 802.4 693.3 L 796 696 L 789.5 698.4 L 782.6 700.3 L 775.8 701.9 L 770.1 703.1 L 766 704",
  "M 920 646 L 920.7 650.6 L 921.6 657.2 L 922.8 664.7 L 924.9 672 L 928 678 L 932.6 682.7 L 938.4 686.7 L 944.9 690.2 L 951.6 693.3 L 958 696 L 964.5 698.4 L 971.4 700.3 L 978.2 701.9 L 983.9 703.1 L 988 704",
  "M 766 704 L 766.2 700.7 L 766.4 696 L 766.7 690.6 L 767.2 685.1 L 768 680 L 769.3 675.1 L 771.2 670 L 773.1 665.1 L 774.8 661 L 776 658",
  "M 988 704 L 987.8 700.7 L 987.6 696 L 987.3 690.6 L 986.8 685.1 L 986 680 L 984.7 675.1 L 982.8 670 L 980.9 665.1 L 979.2 661 L 978 658",
  "M 834 646 L 838.5 646.6 L 845 647.1 L 852.4 648.1 L 859.1 650.2 L 864 654 L 866.7 659.9 L 868.2 667.6 L 868.8 676.3 L 868.9 685.4 L 869 694 L 869.1 702.5 L 868.9 711.3 L 868.4 720.1 L 867.4 728.5 L 866 736 L 864.1 742.8 L 861.8 749 L 859 754.6 L 855.7 759.6 L 852 764 L 847.6 767.6 L 842.7 770.6 L 837.3 773 L 831.6 774.8 L 826 776 L 820.1 776.7 L 813.8 776.9 L 807.5 776.5 L 801.4 775.5 L 796 774 L 791.2 771.9 L 786.8 769.3 L 782.8 766.1 L 779.2 762.3 L 776 758 L 773.2 752.8 L 770.8 746.7 L 768.8 740.2 L 767.2 733.8 L 766 728 L 765.4 722.4 L 765.3 716.8 L 765.5 711.6 L 765.8 707.2 L 766 704",
  "M 920 646 L 915.5 646.6 L 909 647.1 L 901.6 648.1 L 894.9 650.2 L 890 654 L 887.3 659.9 L 885.8 667.6 L 885.2 676.3 L 885.1 685.4 L 885 694 L 884.9 702.5 L 885.1 711.3 L 885.6 720.1 L 886.6 728.5 L 888 736 L 889.9 742.8 L 892.2 749 L 895 754.6 L 898.3 759.6 L 902 764 L 906.4 767.6 L 911.3 770.6 L 916.7 773 L 922.4 774.8 L 928 776 L 933.9 776.7 L 940.2 776.9 L 946.5 776.5 L 952.6 775.5 L 958 774 L 962.8 771.9 L 967.2 769.3 L 971.2 766.1 L 974.8 762.3 L 978 758 L 980.8 752.8 L 983.2 746.7 L 985.2 740.2 L 986.8 733.8 L 988 728 L 988.6 722.4 L 988.7 716.8 L 988.5 711.6 L 988.2 707.2 L 988 704",
  "M 808 818 L 807.7 825.1 L 807.3 835.1 L 806.8 846.7 L 806.4 858.8 L 806 870 L 805.7 880.5 L 805.5 891.1 L 805.4 901.6 L 805.2 912 L 805 922 L 804.8 932.3 L 804.6 943 L 804.3 953.2 L 804.1 961.8 L 804 968",
  "M 946 818 L 946.3 825.1 L 946.7 835.1 L 947.2 846.7 L 947.6 858.8 L 948 870 L 948.3 880.5 L 948.5 891.1 L 948.6 901.6 L 948.8 912 L 949 922 L 949.2 932.3 L 949.4 943 L 949.7 953.2 L 949.9 961.8 L 950 968",
  "M 808 818 L 800.5 817.3 L 789.4 815.9 L 777.1 814.8 L 765.9 815.2 L 758 818 L 754.1 824 L 752.6 832.4 L 752.7 842.3 L 753.4 852.5 L 754 862 L 754.5 870.9 L 755.6 879.9 L 757 888.8 L 758.5 897.6 L 760 906 L 761.4 914.2 L 763 922.2 L 764.6 930 L 766.2 937.3 L 768 944 L 769.6 950.4 L 771.1 956.6 L 772.8 962.2 L 774.9 966.8 L 778 970 L 782.6 971.4 L 788.5 971.1 L 794.7 970 L 800.2 968.7 L 804 968",
  "M 946 818 L 953.5 817.3 L 964.6 815.9 L 976.9 814.8 L 988.1 815.2 L 996 818 L 999.9 824 L 1001.4 832.4 L 1001.3 842.3 L 1000.6 852.5 L 1000 862 L 999.5 870.9 L 998.4 879.9 L 997 888.8 L 995.5 897.6 L 994 906 L 992.6 914.2 L 991 922.2 L 989.4 930 L 987.8 937.3 L 986 944 L 984.4 950.4 L 982.9 956.6 L 981.2 962.2 L 979.1 966.8 L 976 970 L 971.4 971.4 L 965.5 971.1 L 959.3 970 L 953.8 968.7 L 950 968",
  "M 804 968 L 807.1 969.4 L 811.6 971.6 L 816.7 973.8 L 821.8 974.9 L 826 974 L 829.3 970.9 L 832.3 966.2 L 834.9 960.3 L 837.5 953.4 L 840 946 L 842.6 937.6 L 845.2 928 L 847.7 917.7 L 850 907.5 L 852 898 L 853.7 889.2 L 855.1 880.6 L 856.3 872.2 L 857.3 864 L 858 856 L 859.2 847.5 L 860.8 838.7 L 861.9 830.3 L 861.3 823.1 L 858 818 L 850.4 815.6 L 839.2 815.3 L 826.8 816.2 L 815.6 817.4 L 808 818",
  "M 950 968 L 946.9 969.4 L 942.4 971.6 L 937.3 973.8 L 932.2 974.9 L 928 974 L 924.7 970.9 L 921.7 966.2 L 919.1 960.3 L 916.5 953.4 L 914 946 L 911.4 937.6 L 908.8 928 L 906.3 917.7 L 904 907.5 L 902 898 L 900.3 889.2 L 898.9 880.6 L 897.7 872.2 L 896.7 864 L 896 856 L 894.8 847.5 L 893.2 838.7 L 892.1 830.3 L 892.7 823.1 L 896 818 L 903.6 815.6 L 914.8 815.3 L 927.2 816.2 L 938.4 817.4 L 946 818",
  "M 778 1020 L 779.5 1018.7 L 781.6 1016.8 L 784 1014.6 L 786.6 1012.6 L 789 1011 L 791.5 1010 L 794.3 1009.2 L 797 1008.7 L 799.4 1008.3 L 801 1008",
  "M 976 1020 L 974.5 1018.7 L 972.4 1016.8 L 970 1014.6 L 967.4 1012.6 L 965 1011 L 962.5 1010 L 959.7 1009.2 L 957 1008.7 L 954.6 1008.3 L 953 1008",
  "M 801 1008 L 802.6 1008.3 L 805 1008.7 L 807.7 1009.2 L 810.5 1010 L 813 1011 L 815.4 1012.6 L 818 1014.6 L 820.4 1016.8 L 822.5 1018.7 L 824 1020",
  "M 953 1008 L 951.4 1008.3 L 949 1008.7 L 946.3 1009.2 L 943.5 1010 L 941 1011 L 938.6 1012.6 L 936 1014.6 L 933.6 1016.8 L 931.5 1018.7 L 930 1020",
  "M 801 1008 L 800.8 1015.2 L 800.6 1025.4 L 800.4 1037.4 L 800.2 1050 L 800 1062 L 799.9 1074.6 L 799.9 1088.4 L 800 1102 L 800 1113.7 L 800 1122",
  "M 953 1008 L 953.2 1015.2 L 953.4 1025.4 L 953.6 1037.4 L 953.8 1050 L 954 1062 L 954.1 1074.6 L 954.1 1088.4 L 954 1102 L 954 1113.7 L 954 1122",
  "M 778 1020 L 776.2 1025.3 L 773.4 1032.6 L 770.4 1041.4 L 767.8 1050.7 L 766 1060 L 765.4 1070.2 L 765.5 1081.7 L 766 1093.1 L 766.7 1103 L 767 1110",
  "M 976 1020 L 977.8 1025.3 L 980.6 1032.6 L 983.6 1041.4 L 986.2 1050.7 L 988 1060 L 988.6 1070.2 L 988.5 1081.7 L 988 1093.1 L 987.3 1103 L 987 1110",
  "M 824 1020 L 825.9 1025.3 L 828.7 1032.6 L 831.8 1041.4 L 834.4 1050.7 L 836 1060 L 836.2 1070.2 L 835.4 1081.7 L 834.1 1093.1 L 832.8 1103 L 832 1110",
  "M 930 1020 L 928.1 1025.3 L 925.3 1032.6 L 922.2 1041.4 L 919.6 1050.7 L 918 1060 L 917.8 1070.2 L 918.6 1081.7 L 919.9 1093.1 L 921.2 1103 L 922 1110",
  "M 767 1110 L 769 1111.5 L 771.8 1113.7 L 775.1 1116.1 L 778.6 1118.4 L 782 1120 L 785.7 1120.9 L 789.8 1121.5 L 794 1121.7 L 797.5 1121.9 L 800 1122",
  "M 987 1110 L 985 1111.5 L 982.2 1113.7 L 978.9 1116.1 L 975.4 1118.4 L 972 1120 L 968.3 1120.9 L 964.2 1121.5 L 960 1121.7 L 956.5 1121.9 L 954 1122",
  "M 800 1122 L 802.5 1121.9 L 806.1 1121.7 L 810.2 1121.5 L 814.4 1120.9 L 818 1120 L 821.3 1118.4 L 824.6 1116.1 L 827.6 1113.7 L 830.2 1111.5 L 832 1110",
  "M 954 1122 L 951.5 1121.9 L 947.9 1121.7 L 943.8 1121.5 L 939.6 1120.9 L 936 1120 L 932.7 1118.4 L 929.4 1116.1 L 926.4 1113.7 L 923.8 1111.5 L 922 1110",
  "M 832 1110 L 831.2 1115.1 L 830.4 1122.3 L 829.1 1130.6 L 827.1 1138.9 L 824 1146 L 819.4 1152.7 L 813.4 1159.6 L 806.9 1165.8 L 800.5 1170.3 L 795 1172 L 790.4 1170.3 L 786.2 1165.8 L 782.4 1159.6 L 779 1152.7 L 776 1146 L 773.4 1138.9 L 771.2 1130.6 L 769.5 1122.3 L 768.1 1115.1 L 767 1110",
  "M 922 1110 L 922.8 1115.1 L 923.6 1122.3 L 924.9 1130.6 L 926.9 1138.9 L 930 1146 L 934.6 1152.7 L 940.6 1159.6 L 947.1 1165.8 L 953.5 1170.3 L 959 1172 L 963.6 1170.3 L 967.8 1165.8 L 971.6 1159.6 L 975 1152.7 L 978 1146 L 980.6 1138.9 L 982.8 1130.6 L 984.5 1122.3 L 985.9 1115.1 L 987 1110"
];
const VIEWBOX_HALF_WIDTH = 600;
const VIEWBOX_HEIGHT = 1352;
const DIVIDER_STROKE = "rgba(0,0,0,0.55)";
const HORIZONTAL_LOCK_PX = 10;
const VERTICAL_LOCK_PX = 12;
const COLLAPSED_VH_RATIO = 0.62;
const EXPANDED_VH_RATIO = 0.82;
const VERTICAL_SNAP_DISTANCE_PX = 40;
const VERTICAL_VELOCITY_PX_PER_MS = 0.3;
const VELOCITY_WINDOW_MS = 100;
const VELOCITY_STALE_MS = 80;
const SNAP_TRANSITION_MS = 280;
const SNAP_TRANSITION_EASING = "cubic-bezier(0.22,1,0.36,1)";
const DIRECTION_DOMINANCE_RATIO = 1.2;
const MOBILE_BREAKPOINT_PX = 640;
const EXCLUDED_DRAG_SELECTOR = 'button, input, textarea, select, a, [role="button"], nav, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-hero-control="true"]';
function isExcludedDragTarget(target) {
  if (!(target instanceof Element)) return false;
  if (target.closest('[data-muscle-face="true"]')) {
    return false;
  }
  return Boolean(target.closest(EXCLUDED_DRAG_SELECTOR));
}
function isMobileViewport() {
  return typeof window !== "undefined" && window.innerWidth < MOBILE_BREAKPOINT_PX;
}
function getHeroBoundsPx() {
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  return {
    minPx: vh * COLLAPSED_VH_RATIO,
    maxPx: vh * EXPANDED_VH_RATIO
  };
}
function clampHeroHeightPx(value, minPx, maxPx) {
  return Math.max(minPx, Math.min(maxPx, value));
}
function getFacePaint(status) {
  const state = (status == null ? void 0 : status.status) ?? "no-data";
  if (state === "trained") {
    return {
      fill: "#B91C1C",
      fillOpacity: 0.55,
      outline: "#F87171",
      outlineWidth: 1.5,
      outlineOpacity: 0.95
    };
  }
  if (state === "recovering") {
    return {
      fill: "#7C3AED",
      fillOpacity: 0.5,
      outline: "#A78BFA",
      outlineWidth: 1.5,
      outlineOpacity: 0.95
    };
  }
  if (status == null ? void 0 : status.isSecondaryActive) {
    return {
      fill: "#7C3AED",
      fillOpacity: 0.28,
      outline: null,
      outlineWidth: 0,
      outlineOpacity: 0
    };
  }
  return {
    fill: "transparent",
    fillOpacity: 0,
    outline: null,
    outlineWidth: 0,
    outlineOpacity: 0
  };
}
function getEdgeMidX(d) {
  const match = d.match(/^M\s+([\d.]+)/);
  return match ? Number(match[1]) : 0;
}
const BodyMuscleMap = ({
  statuses,
  selectedSubMuscleId,
  onSelectSubMuscle,
  onOpenSettings,
  todayWorkoutName,
  weekCountText,
  startLabel,
  startAriaLabel,
  onStartToday
}) => {
  var _a;
  const [view, setView] = reactExports.useState("front");
  const [expanded, setExpanded] = reactExports.useState(false);
  const [hoveredSubId, setHoveredSubId] = reactExports.useState(null);
  const [dragOffsetPx, setDragOffsetPx] = reactExports.useState(0);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const scrollContainerRef = useScrollContainerRef();
  const sectionRef = reactExports.useRef(null);
  const viewportRef = reactExports.useRef(null);
  const frontTabRef = reactExports.useRef(null);
  const backTabRef = reactExports.useRef(null);
  const expandedRef = reactExports.useRef(expanded);
  expandedRef.current = expanded;
  const rafIdRef = reactExports.useRef(null);
  const pendingHeightPxRef = reactExports.useRef(null);
  const snapCleanupTimerRef = reactExports.useRef(null);
  const suppressClickUntilRef = reactExports.useRef(0);
  const horizontalGestureRef = reactExports.useRef(null);
  const verticalGestureRef = reactExports.useRef(null);
  const touchStateRef = reactExports.useRef(null);
  const { frontFaces, backFaces, frontDividers, backDividers } = reactExports.useMemo(() => {
    const fFaces = [];
    const bFaces = [];
    for (const face of SUB_MUSCLE_FACES) {
      if (face.view === "front") fFaces.push(face);
      else bFaces.push(face);
    }
    const fDivs = [];
    const bDivs = [];
    for (const d of SUB_MUSCLE_DIVIDERS) {
      if (getEdgeMidX(d) < VIEWBOX_HALF_WIDTH) fDivs.push(d);
      else bDivs.push(d);
    }
    return {
      frontFaces: fFaces,
      backFaces: bFaces,
      frontDividers: fDivs,
      backDividers: bDivs
    };
  }, []);
  const prefersReducedMotion = typeof window !== "undefined" && ((_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)").matches);
  const handleViewChange = (next) => {
    setView(next);
    setDragOffsetPx(0);
    setIsDragging(false);
  };
  const handleTabKeyDown = (event) => {
    var _a2;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const next = view === "front" ? "back" : "front";
      handleViewChange(next);
      (_a2 = next === "front" ? frontTabRef.current : backTabRef.current) == null ? void 0 : _a2.focus();
    }
  };
  const cancelPendingRaf = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pendingHeightPxRef.current = null;
  };
  const clearSnapCleanup = () => {
    if (snapCleanupTimerRef.current !== null) {
      window.clearTimeout(snapCleanupTimerRef.current);
      snapCleanupTimerRef.current = null;
    }
  };
  const clearHeroInlineStyles = () => {
    const section = sectionRef.current;
    if (!section) return;
    section.style.height = "";
    section.style.maxHeight = "";
    section.style.transition = "";
    delete section.dataset.dragging;
  };
  const applyDraggedHeight = (heightPx) => {
    const section = sectionRef.current;
    if (!section) return;
    section.style.transition = "none";
    section.style.maxHeight = "none";
    section.style.height = `${heightPx}px`;
    section.dataset.dragging = "true";
  };
  const scheduleDraggedHeight = (heightPx) => {
    pendingHeightPxRef.current = heightPx;
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const next = pendingHeightPxRef.current;
      pendingHeightPxRef.current = null;
      if (next !== null) {
        applyDraggedHeight(next);
      }
    });
  };
  const releaseCaptureSafely = (pointerId) => {
    var _a2;
    const el = viewportRef.current;
    if (!el) return;
    try {
      if ((_a2 = el.hasPointerCapture) == null ? void 0 : _a2.call(el, pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {
    }
  };
  const capturePointerSafely = (pointerId) => {
    const el = viewportRef.current;
    if (!el || !el.setPointerCapture) return false;
    try {
      el.setPointerCapture(pointerId);
      return true;
    } catch {
      return false;
    }
  };
  const snapHeroTo = (nextExpanded) => {
    const section = sectionRef.current;
    clearSnapCleanup();
    if (pendingHeightPxRef.current !== null) {
      const latestPx = pendingHeightPxRef.current;
      cancelPendingRaf();
      applyDraggedHeight(latestPx);
    } else {
      cancelPendingRaf();
    }
    setExpanded(nextExpanded);
    if (!section || !isMobileViewport()) {
      clearHeroInlineStyles();
      return;
    }
    if (prefersReducedMotion) {
      clearHeroInlineStyles();
      return;
    }
    const { minPx, maxPx } = getHeroBoundsPx();
    const targetPx = nextExpanded ? maxPx : minPx;
    section.style.transition = "none";
    section.style.maxHeight = "none";
    delete section.dataset.dragging;
    void section.offsetHeight;
    section.style.transition = `height ${SNAP_TRANSITION_MS}ms ${SNAP_TRANSITION_EASING}`;
    section.style.height = `${targetPx}px`;
    const finish = () => {
      section.removeEventListener("transitionend", onTransitionEnd);
      clearSnapCleanup();
      clearHeroInlineStyles();
    };
    const onTransitionEnd = (ev) => {
      if (ev.target === section && ev.propertyName === "height") {
        finish();
      }
    };
    section.addEventListener("transitionend", onTransitionEnd);
    snapCleanupTimerRef.current = window.setTimeout(finish, SNAP_TRANSITION_MS + 60);
  };
  reactExports.useEffect(() => {
    return () => {
      cancelPendingRaf();
      clearSnapCleanup();
    };
  }, []);
  reactExports.useEffect(() => {
    const getScrollEl = () => {
      var _a2;
      if (scrollContainerRef.current) return scrollContainerRef.current;
      const closest = (_a2 = sectionRef.current) == null ? void 0 : _a2.closest(".overflow-y-auto");
      return closest instanceof HTMLElement ? closest : null;
    };
    const scrollEl = getScrollEl();
    if (!scrollEl) return;
    let savedOverflowY = null;
    let savedUserSelect = null;
    let windowListenersAttached = false;
    const lockScrollOverflow = () => {
      var _a2, _b;
      if (savedOverflowY === null) {
        savedOverflowY = scrollEl.style.overflowY;
        scrollEl.style.overflowY = "hidden";
      }
      if (savedUserSelect === null) {
        savedUserSelect = scrollEl.style.userSelect;
        scrollEl.style.userSelect = "none";
      }
      try {
        (_b = (_a2 = window.getSelection) == null ? void 0 : _a2.call(window)) == null ? void 0 : _b.removeAllRanges();
      } catch {
      }
    };
    const restoreScrollOverflow = () => {
      if (savedOverflowY !== null) {
        scrollEl.style.overflowY = savedOverflowY;
        savedOverflowY = null;
      }
      if (savedUserSelect !== null) {
        scrollEl.style.userSelect = savedUserSelect;
        savedUserSelect = null;
      }
    };
    const computeRecentVelocity = (samples, releaseY, releaseT) => {
      if (samples.length === 0) return 0;
      const last = samples[samples.length - 1];
      if (releaseT - last.t > VELOCITY_STALE_MS) {
        return 0;
      }
      let ref = last;
      for (let i = samples.length - 1; i >= 0; i--) {
        const s = samples[i];
        ref = s;
        if (releaseT - s.t >= VELOCITY_WINDOW_MS) break;
      }
      const dt = Math.max(1, releaseT - ref.t);
      return (releaseY - ref.y) / dt;
    };
    const detachWindowListeners = () => {
      if (!windowListenersAttached) return;
      windowListenersAttached = false;
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerCancel);
      window.removeEventListener("blur", onWindowBlur);
    };
    const cleanupVerticalGesture = () => {
      verticalGestureRef.current = null;
      detachWindowListeners();
      restoreScrollOverflow();
    };
    const onWindowPointerMove = (event) => {
      const g = verticalGestureRef.current;
      if (!g || g.pointerId !== event.pointerId || g.aborted) return;
      if (!isMobileViewport()) {
        const wasLocked = g.locked;
        const startExpanded = g.startExpanded;
        cleanupVerticalGesture();
        if (wasLocked) snapHeroTo(startExpanded);
        return;
      }
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (!g.locked) {
        if (scrollEl.scrollTop > 0) {
          g.aborted = true;
          cleanupVerticalGesture();
          return;
        }
        if (absDx > absDy && absDx > VERTICAL_LOCK_PX || absDx >= HORIZONTAL_LOCK_PX && absDx > absDy * DIRECTION_DOMINANCE_RATIO) {
          g.aborted = true;
          cleanupVerticalGesture();
          return;
        }
        if (!(absDy > absDx && absDy > VERTICAL_LOCK_PX)) {
          return;
        }
        const canExpand = !g.startExpanded && dy > 0;
        const canCollapse = g.startExpanded && dy < 0;
        if (!canExpand && !canCollapse) {
          g.aborted = true;
          cleanupVerticalGesture();
          return;
        }
        g.locked = true;
        horizontalGestureRef.current = null;
        setDragOffsetPx(0);
        setIsDragging(false);
        lockScrollOverflow();
        clearSnapCleanup();
        applyDraggedHeight(g.startHeight);
      }
      if (event.cancelable) {
        event.preventDefault();
      }
      const now = event.timeStamp;
      g.samples.push({ y: event.clientY, t: now });
      while (g.samples.length > 2 && now - g.samples[0].t > VELOCITY_WINDOW_MS * 2) {
        g.samples.shift();
      }
      const { minPx, maxPx } = getHeroBoundsPx();
      const clampedHeight = clampHeroHeightPx(g.startHeight + dy, minPx, maxPx);
      scheduleDraggedHeight(clampedHeight);
    };
    const onWindowPointerUp = (event) => {
      const g = verticalGestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      const { locked, startExpanded, startY, samples } = g;
      const dy = event.clientY - startY;
      cleanupVerticalGesture();
      if (!locked) return;
      const velocity = computeRecentVelocity(samples, event.clientY, event.timeStamp);
      let nextExpanded = startExpanded;
      if (!startExpanded) {
        nextExpanded = dy > VERTICAL_SNAP_DISTANCE_PX || velocity > VERTICAL_VELOCITY_PX_PER_MS;
      } else {
        nextExpanded = !(dy < -VERTICAL_SNAP_DISTANCE_PX || velocity < -VERTICAL_VELOCITY_PX_PER_MS);
      }
      suppressClickUntilRef.current = Date.now() + 260;
      snapHeroTo(nextExpanded);
    };
    const onWindowPointerCancel = (event) => {
      const g = verticalGestureRef.current;
      if (!g || g.pointerId !== event.pointerId) return;
      const { locked, startExpanded } = g;
      cleanupVerticalGesture();
      if (locked) {
        suppressClickUntilRef.current = Date.now() + 260;
        snapHeroTo(startExpanded);
      }
    };
    const onWindowBlur = () => {
      const g = verticalGestureRef.current;
      if (!g) return;
      const { locked, startExpanded } = g;
      cleanupVerticalGesture();
      if (locked) {
        snapHeroTo(startExpanded);
      }
    };
    const onContainerPointerDown = (event) => {
      var _a2;
      if (!isMobileViewport()) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (scrollEl.scrollTop > 0) return;
      if (isExcludedDragTarget(event.target)) return;
      if (verticalGestureRef.current) return;
      const { minPx, maxPx } = getHeroBoundsPx();
      const startExpanded = expandedRef.current;
      const renderedHeight = (_a2 = sectionRef.current) == null ? void 0 : _a2.getBoundingClientRect().height;
      const baseHeight = renderedHeight && Number.isFinite(renderedHeight) ? clampHeroHeightPx(renderedHeight, minPx, maxPx) : startExpanded ? maxPx : minPx;
      verticalGestureRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: event.timeStamp,
        startHeight: baseHeight,
        startExpanded,
        locked: false,
        aborted: false,
        samples: [{ y: event.clientY, t: event.timeStamp }]
      };
      if (!windowListenersAttached) {
        windowListenersAttached = true;
        window.addEventListener("pointermove", onWindowPointerMove, { passive: false });
        window.addEventListener("pointerup", onWindowPointerUp);
        window.addEventListener("pointercancel", onWindowPointerCancel);
        window.addEventListener("blur", onWindowBlur);
      }
    };
    const onTouchStart = (event) => {
      if (!isMobileViewport() || event.touches.length !== 1) {
        touchStateRef.current = null;
        return;
      }
      if (scrollEl.scrollTop > 0 || isExcludedDragTarget(event.target)) {
        touchStateRef.current = null;
        return;
      }
      const touch = event.touches[0];
      touchStateRef.current = {
        id: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        startExpanded: expandedRef.current,
        aborted: false
      };
    };
    const onTouchMove = (event) => {
      const s = touchStateRef.current;
      if (!s || s.aborted || !isMobileViewport()) return;
      let touch = null;
      for (let i = 0; i < event.touches.length; i++) {
        if (event.touches[i].identifier === s.id) {
          touch = event.touches[i];
          break;
        }
      }
      if (!touch) return;
      const g = verticalGestureRef.current;
      if (g == null ? void 0 : g.locked) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      if (scrollEl.scrollTop > 0) {
        s.aborted = true;
        return;
      }
      const dx = touch.clientX - s.startX;
      const dy = touch.clientY - s.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (absDx > absDy && absDx > HORIZONTAL_LOCK_PX) {
        s.aborted = true;
        return;
      }
      const isVerticalDominant = absDy > absDx && absDy > 4;
      const isActionableExpand = !s.startExpanded && dy > 0;
      const isActionableCollapse = s.startExpanded && dy < 0;
      if (isVerticalDominant && (isActionableExpand || isActionableCollapse) && event.cancelable) {
        event.preventDefault();
      }
    };
    const onTouchEndOrCancel = () => {
      touchStateRef.current = null;
    };
    const onClickCapture = (event) => {
      if (Date.now() < suppressClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    scrollEl.addEventListener("pointerdown", onContainerPointerDown);
    scrollEl.addEventListener("touchstart", onTouchStart, { passive: true });
    scrollEl.addEventListener("touchmove", onTouchMove, { passive: false });
    scrollEl.addEventListener("touchend", onTouchEndOrCancel, { passive: true });
    scrollEl.addEventListener("touchcancel", onTouchEndOrCancel, { passive: true });
    scrollEl.addEventListener("click", onClickCapture, true);
    return () => {
      scrollEl.removeEventListener("pointerdown", onContainerPointerDown);
      scrollEl.removeEventListener("touchstart", onTouchStart);
      scrollEl.removeEventListener("touchmove", onTouchMove);
      scrollEl.removeEventListener("touchend", onTouchEndOrCancel);
      scrollEl.removeEventListener("touchcancel", onTouchEndOrCancel);
      scrollEl.removeEventListener("click", onClickCapture, true);
      cleanupVerticalGesture();
      cancelPendingRaf();
      clearSnapCleanup();
      clearHeroInlineStyles();
    };
  }, [scrollContainerRef]);
  const handlePointerDown = (event) => {
    var _a2;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target;
    if ((_a2 = target == null ? void 0 : target.closest) == null ? void 0 : _a2.call(target, '[data-hero-control="true"]')) return;
    horizontalGestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lockedAxis: null,
      aborted: false,
      didDrag: false,
      captured: false
    };
  };
  const handlePointerMove = (event) => {
    var _a2, _b;
    const g = horizontalGestureRef.current;
    if (!g || g.pointerId !== event.pointerId || g.aborted) return;
    if ((_a2 = verticalGestureRef.current) == null ? void 0 : _a2.locked) {
      g.aborted = true;
      if (g.captured) {
        releaseCaptureSafely(event.pointerId);
        g.captured = false;
      }
      setDragOffsetPx(0);
      setIsDragging(false);
      return;
    }
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    if (!g.lockedAxis) {
      if (absDx < HORIZONTAL_LOCK_PX && absDy < VERTICAL_LOCK_PX) return;
      if (absDy > absDx && absDy > VERTICAL_LOCK_PX) {
        g.aborted = true;
        return;
      }
      if (absDx >= HORIZONTAL_LOCK_PX && absDx > absDy * DIRECTION_DOMINANCE_RATIO) {
        g.lockedAxis = "x";
        g.didDrag = true;
        g.captured = capturePointerSafely(event.pointerId);
        setIsDragging(true);
      } else {
        return;
      }
    }
    if (g.lockedAxis === "x") {
      const width = ((_b = viewportRef.current) == null ? void 0 : _b.clientWidth) || 320;
      const maxEdge = width * 0.25;
      if (view === "front" && dx > 0 || view === "back" && dx < 0) {
        setDragOffsetPx(Math.max(-maxEdge, Math.min(maxEdge, dx * 0.35)));
      } else {
        setDragOffsetPx(Math.max(-width, Math.min(width, dx)));
      }
    }
  };
  const handlePointerCancel = (event) => {
    const g = horizontalGestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    horizontalGestureRef.current = null;
    if (g.captured) {
      releaseCaptureSafely(event.pointerId);
    }
    setDragOffsetPx(0);
    setIsDragging(false);
    if (g.didDrag) {
      suppressClickUntilRef.current = Date.now() + 240;
    }
  };
  const finishGesture = (event) => {
    var _a2;
    const g = horizontalGestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    horizontalGestureRef.current = null;
    if (g.captured) {
      releaseCaptureSafely(event.pointerId);
    }
    const dx = event.clientX - g.startX;
    if (g.lockedAxis === "x") {
      const width = ((_a2 = viewportRef.current) == null ? void 0 : _a2.clientWidth) || 320;
      const threshold = Math.min(72, width * 0.18);
      if (view === "front" && dx <= -threshold) {
        setView("back");
      } else if (view === "back" && dx >= threshold) {
        setView("front");
      }
    }
    setDragOffsetPx(0);
    setIsDragging(false);
    if (g.didDrag) {
      suppressClickUntilRef.current = Date.now() + 240;
    }
  };
  const handleFaceClick = (subId) => {
    if (Date.now() < suppressClickUntilRef.current) return;
    onSelectSubMuscle(subId);
  };
  const handleFaceKeyDown = (event, subId) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectSubMuscle(subId);
    }
  };
  const renderSlide = (slideView) => {
    const faces = slideView === "front" ? frontFaces : backFaces;
    const dividers = slideView === "front" ? frontDividers : backDividers;
    const viewBox = slideView === "front" ? `0 0 ${VIEWBOX_HALF_WIDTH} ${VIEWBOX_HEIGHT}` : `${VIEWBOX_HALF_WIDTH} 0 ${VIEWBOX_HALF_WIDTH} ${VIEWBOX_HEIGHT}`;
    const highlightedFaces = faces.filter((face) => {
      const paint = getFacePaint(statuses[face.subId]);
      const isSelected = selectedSubMuscleId === face.subId;
      const isHovered = hoveredSubId === face.subId;
      return isSelected || isHovered || paint.outline !== null;
    });
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        role: "tabpanel",
        id: `body-map-panel-${slideView}`,
        "aria-labelledby": `body-map-tab-${slideView}`,
        className: cn(
          "relative w-1/2 h-full shrink-0 flex items-center justify-center bg-black",
          !prefersReducedMotion && "transition-[padding] duration-[280ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
          expanded ? "pt-2 pb-[120px] max-[374px]:pb-[140px] sm:pt-0 sm:pb-0" : "pt-0 pb-0"
        ),
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-[2] h-full max-w-full aspect-[600/1352] overflow-hidden bg-black", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: "/media/body-os-front-back.jpg",
              alt: slideView === "front" ? "Front anatomical muscle map" : "Back anatomical muscle map",
              loading: "lazy",
              decoding: "async",
              draggable: false,
              className: cn(
                "absolute top-0 h-full w-[200%] max-w-none block select-none pointer-events-none object-contain",
                slideView === "front" ? "left-0" : "-left-full"
              )
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "svg",
            {
              viewBox,
              preserveAspectRatio: "xMidYMid meet",
              role: "group",
              "aria-label": slideView === "front" ? "Front interactive sub-muscles" : "Back interactive sub-muscles",
              className: "absolute inset-0 w-full h-full z-10 pointer-events-none",
              children: [
                faces.map((face) => {
                  const info = statuses[face.subId];
                  const paint = getFacePaint(info);
                  const label = (info == null ? void 0 : info.label) || face.subId;
                  const statusText = (info == null ? void 0 : info.status) === "trained" || (info == null ? void 0 : info.status) === "recovering" ? info.statusLabel : (info == null ? void 0 : info.isSecondaryActive) ? "Secondary" : (info == null ? void 0 : info.statusLabel) || "No data";
                  const sideText = face.side === "center" ? "" : ` (${face.side})`;
                  const isSelected = selectedSubMuscleId === face.subId;
                  return /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "path",
                    {
                      d: face.d,
                      fill: paint.fill,
                      fillOpacity: paint.fillOpacity,
                      stroke: "none",
                      "data-muscle-face": "true",
                      role: "button",
                      tabIndex: slideView === view ? 0 : -1,
                      "aria-label": `${label}${sideText} — ${statusText}`,
                      "aria-pressed": isSelected,
                      onClick: () => handleFaceClick(face.subId),
                      onKeyDown: (e) => handleFaceKeyDown(e, face.subId),
                      onMouseEnter: () => setHoveredSubId(face.subId),
                      onMouseLeave: () => setHoveredSubId((prev) => prev === face.subId ? null : prev),
                      onFocus: () => setHoveredSubId(face.subId),
                      onBlur: () => setHoveredSubId((prev) => prev === face.subId ? null : prev),
                      className: "pointer-events-auto cursor-pointer transition-[fill,fill-opacity] duration-200 focus:outline-none touch-pan-y"
                    },
                    face.id
                  );
                }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("g", { className: "pointer-events-none", "aria-hidden": "true", children: dividers.map((d, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "path",
                  {
                    d,
                    fill: "none",
                    stroke: DIVIDER_STROKE,
                    strokeWidth: 1,
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    vectorEffect: "non-scaling-stroke"
                  },
                  `div-${slideView}-${idx}`
                )) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("g", { className: "pointer-events-none", "aria-hidden": "true", children: highlightedFaces.map((face) => {
                  const paint = getFacePaint(statuses[face.subId]);
                  const isSelected = selectedSubMuscleId === face.subId;
                  const isHovered = hoveredSubId === face.subId;
                  const stroke = isSelected || isHovered ? "#FFFFFF" : paint.outline || "transparent";
                  const strokeWidth = isSelected || isHovered ? 2 : paint.outlineWidth;
                  const strokeOpacity = isSelected || isHovered ? 1 : paint.outlineOpacity;
                  return /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "path",
                    {
                      d: face.d,
                      fill: "none",
                      stroke,
                      strokeWidth,
                      strokeOpacity,
                      strokeLinejoin: "round",
                      strokeLinecap: "round",
                      vectorEffect: "non-scaling-stroke"
                    },
                    `out-${face.id}`
                  );
                }) })
              ]
            }
          )
        ] })
      }
    );
  };
  const baseTranslatePercent = view === "front" ? "0%" : "-50%";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "section",
    {
      ref: sectionRef,
      "aria-label": "Muscle recovery map",
      "data-expanded": expanded ? "true" : "false",
      className: cn(
        "relative w-full min-h-[420px] sm:max-w-2xl sm:mx-auto sm:h-[620px] sm:max-h-none sm:rounded-2xl sm:border sm:border-[#26282C] bg-black overflow-hidden select-none",
        !prefersReducedMotion && "transition-[height] duration-[280ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
        expanded ? "h-[82vh] max-h-[100dvh]" : "h-[62vh] max-h-[640px]"
      ),
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          ref: viewportRef,
          onPointerDown: handlePointerDown,
          onPointerMove: handlePointerMove,
          onPointerUp: finishGesture,
          onPointerCancel: handlePointerCancel,
          onLostPointerCapture: handlePointerCancel,
          className: cn(
            "relative w-full h-full bg-black overflow-hidden touch-pan-y overscroll-y-contain select-none",
            isDragging ? "cursor-grabbing" : "cursor-grab"
          ),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                "aria-hidden": "true",
                className: "pointer-events-none absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-black/85 via-black/35 to-transparent z-10"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                "aria-hidden": "true",
                className: cn(
                  "pointer-events-none absolute bottom-0 inset-x-0 bg-gradient-to-t z-10",
                  !prefersReducedMotion && "transition-[height,opacity] duration-[280ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
                  expanded ? "h-32 from-black/85 via-black/30 to-transparent sm:h-40 sm:from-black/90 sm:via-black/50" : "h-40 from-black/90 via-black/50 to-transparent"
                )
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pointer-events-none absolute top-[max(env(safe-area-inset-top),14px)] left-4 sm:top-5 sm:left-5 z-20 flex items-center select-none", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.6875rem] sm:text-[0.75rem] font-semibold tracking-[0.22em] uppercase text-white/95 leading-none drop-shadow-sm", children: "SCULPTR LAB" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "absolute top-[max(env(safe-area-inset-top),12px)] right-4 sm:top-4 sm:right-5 z-30 flex flex-col items-end gap-2 pointer-events-auto select-none",
                children: [
                  onOpenSettings && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      "data-hero-control": "true",
                      onClick: (e) => {
                        e.stopPropagation();
                        onOpenSettings();
                      },
                      "aria-label": "Open settings",
                      className: "w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/45 border border-white/20 backdrop-blur-md flex items-center justify-center text-white/90 hover:text-white hover:bg-black/60 transition-colors shadow-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533] cursor-pointer",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 18, strokeWidth: 1.8 })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      role: "tablist",
                      "data-hero-control": "true",
                      "aria-label": "Body map view",
                      onKeyDown: handleTabKeyDown,
                      onPointerDown: (e) => e.stopPropagation(),
                      onPointerMove: (e) => e.stopPropagation(),
                      onPointerUp: (e) => e.stopPropagation(),
                      onTouchStart: (e) => e.stopPropagation(),
                      onClick: (e) => e.stopPropagation(),
                      className: "h-[34px] p-0.5 rounded-full bg-black/45 border border-white/20 backdrop-blur-md inline-flex items-center shadow-sm",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            ref: frontTabRef,
                            role: "tab",
                            id: "body-map-tab-front",
                            type: "button",
                            "aria-selected": view === "front",
                            "aria-controls": "body-map-panel-front",
                            tabIndex: view === "front" ? 0 : -1,
                            onClick: () => handleViewChange("front"),
                            className: cn(
                              "h-full min-w-[44px] px-2.5 rounded-full text-[0.6875rem] font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533]",
                              view === "front" ? "bg-[#C87533] text-[#0E0F10] shadow-sm" : "bg-transparent text-white/70 hover:text-white"
                            ),
                            children: "Front"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            ref: backTabRef,
                            role: "tab",
                            id: "body-map-tab-back",
                            type: "button",
                            "aria-selected": view === "back",
                            "aria-controls": "body-map-panel-back",
                            tabIndex: view === "back" ? 0 : -1,
                            onClick: () => handleViewChange("back"),
                            className: cn(
                              "h-full min-w-[44px] px-2.5 rounded-full text-[0.6875rem] font-semibold transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C87533]",
                              view === "back" ? "bg-[#C87533] text-[#0E0F10] shadow-sm" : "bg-transparent text-white/70 hover:text-white"
                            ),
                            children: "Back"
                          }
                        )
                      ]
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                style: {
                  transform: `translate3d(calc(${baseTranslatePercent} + ${dragOffsetPx}px), 0, 0)`
                },
                className: cn(
                  "absolute top-0 left-0 flex w-[200%] h-full will-change-transform",
                  isDragging || prefersReducedMotion ? "transition-none" : "transition-transform duration-300 ease-out"
                ),
                children: [
                  renderSlide("front"),
                  renderSlide("back")
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pointer-events-none absolute right-3 top-[38%] z-20 flex flex-col gap-1.5 items-end select-none sm:top-auto sm:bottom-[72px] sm:left-3 sm:items-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "aria-label": "Muscle status legend",
                className: "flex flex-col items-end gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "w-[6px] h-[6px] rounded-[2px] bg-[#B91C1C] border border-[#F87171] shrink-0",
                        "aria-hidden": "true"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.625rem] font-medium text-[#F2F2F0] leading-none", children: "Trained" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "w-[6px] h-[6px] rounded-[2px] bg-[#7C3AED] border border-[#A78BFA] shrink-0",
                        "aria-hidden": "true"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.625rem] font-medium text-[#F2F2F0] leading-none", children: "Recovering" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "w-[6px] h-[6px] rounded-[2px] bg-[#7C3AED]/30 border border-[#A78BFA]/60 shrink-0",
                        "aria-hidden": "true"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.625rem] font-medium text-[#F2F2F0] leading-none", children: "Secondary" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "w-[6px] h-[6px] rounded-[2px] bg-transparent border border-[#666B78] shrink-0",
                        "aria-hidden": "true"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.625rem] font-medium text-[#F2F2F0] leading-none", children: "Rested" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[28px] px-2.5 sm:h-[20px] sm:px-2 rounded-full bg-black/55 border border-white/15 backdrop-blur-md inline-flex items-center justify-center gap-1 whitespace-nowrap", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "w-[6px] h-[6px] rounded-[2px] bg-[#666B78]/45 border border-[#8E8E93] shrink-0",
                        "aria-hidden": "true"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.625rem] font-medium text-[#9A9DA3] leading-none", children: "No data" })
                  ] })
                ]
              }
            ) }),
            (todayWorkoutName || onStartToday) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "absolute bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 z-30 h-[54px] px-3.5 sm:px-4 rounded-2xl bg-black/60 border border-white/20 backdrop-blur-md flex items-center justify-between gap-2.5 shadow-lg pointer-events-auto select-none",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 flex flex-col justify-center select-none", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.59375rem] font-bold uppercase tracking-[0.14em] text-[#C87533] leading-none mb-0.5 select-none", children: "TODAY" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] sm:text-[0.875rem] font-semibold text-[#F2F2F0] leading-tight truncate select-none", children: todayWorkoutName || "Rest day" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 sm:gap-3 shrink-0 select-none", children: [
                    weekCountText && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.6875rem] sm:text-[0.75rem] font-medium text-[#9A9DA3] tabular-nums whitespace-nowrap shrink-0 select-none", children: weekCountText }),
                    onStartToday && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        "data-hero-control": "true",
                        onClick: (e) => {
                          e.stopPropagation();
                          onStartToday();
                        },
                        "aria-label": startAriaLabel || "Start workout",
                        className: "min-h-[44px] h-[44px] px-4 rounded-full bg-[#C87533] text-[#0E0F10] text-[0.8125rem] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity active:opacity-85 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 13, fill: "currentColor", "aria-hidden": "true" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: startLabel || "Start" })
                        ]
                      }
                    )
                  ] })
                ]
              }
            )
          ]
        }
      )
    }
  );
};
const SUB_MUSCLES = [
  { id: "chest-upper", label: "Upper chest", parentZoneId: "chest", views: ["front"] },
  { id: "chest-mid", label: "Middle chest", parentZoneId: "chest", views: ["front"] },
  { id: "chest-lower", label: "Lower chest", parentZoneId: "chest", views: ["front"] },
  { id: "delt-front", label: "Front delts", parentZoneId: "front-delts", views: ["front"] },
  { id: "delt-side", label: "Side delts", parentZoneId: "front-delts", views: ["front", "back"] },
  { id: "delt-rear", label: "Rear delts", parentZoneId: "rear-delts", views: ["back"] },
  { id: "biceps-long", label: "Biceps — long head", parentZoneId: "biceps", views: ["front"] },
  { id: "biceps-short", label: "Biceps — short head", parentZoneId: "biceps", views: ["front"] },
  { id: "forearm-flexors", label: "Forearm flexors", parentZoneId: "forearms", views: ["front", "back"] },
  { id: "forearm-extensors", label: "Forearm extensors", parentZoneId: "forearms", views: ["front", "back"] },
  { id: "abs-upper", label: "Upper abs", parentZoneId: "abs", views: ["front"] },
  { id: "abs-lower", label: "Lower abs", parentZoneId: "abs", views: ["front"] },
  { id: "obliques", label: "Obliques", parentZoneId: "abs", views: ["front"] },
  { id: "quad-rf", label: "Quads — rectus femoris", parentZoneId: "quads", views: ["front"] },
  { id: "quad-vl", label: "Quads — vastus lateralis", parentZoneId: "quads", views: ["front"] },
  { id: "quad-vm", label: "Quads — vastus medialis", parentZoneId: "quads", views: ["front"] },
  { id: "calf-gastroc-med", label: "Calves — gastroc medial", parentZoneId: "calves", views: ["front", "back"] },
  { id: "calf-gastroc-lat", label: "Calves — gastroc lateral", parentZoneId: "calves", views: ["front", "back"] },
  { id: "calf-soleus", label: "Calves — soleus", parentZoneId: "calves", views: ["front", "back"] },
  { id: "traps-upper", label: "Upper traps", parentZoneId: "traps", views: ["back"] },
  { id: "traps-mid", label: "Middle traps", parentZoneId: "traps", views: ["back"] },
  { id: "traps-lower", label: "Lower traps", parentZoneId: "traps", views: ["back"] },
  { id: "triceps-long", label: "Triceps — long head", parentZoneId: "triceps", views: ["back"] },
  { id: "triceps-lat", label: "Triceps — lateral head", parentZoneId: "triceps", views: ["back"] },
  { id: "triceps-med", label: "Triceps — medial head", parentZoneId: "triceps", views: ["back"] },
  { id: "lats-upper", label: "Upper lats", parentZoneId: "lats", views: ["back"] },
  { id: "lats-lower", label: "Lower lats", parentZoneId: "lats", views: ["back"] },
  { id: "glutes-max", label: "Gluteus maximus", parentZoneId: "glutes", views: ["back"] },
  { id: "glutes-med", label: "Gluteus medius", parentZoneId: "glutes", views: ["back"] },
  { id: "ham-bf", label: "Hamstrings — biceps femoris", parentZoneId: "hamstrings", views: ["back"] },
  { id: "ham-st", label: "Hamstrings — semitendinosus", parentZoneId: "hamstrings", views: ["back"] }
];
SUB_MUSCLES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {}
);
const EXERCISE_ID_SUB_MUSCLES = {
  // Chest
  "incline-db-press": { primary: ["chest-upper"], secondary: ["chest-mid"] },
  "bench-press": { primary: ["chest-mid"], secondary: ["chest-upper", "chest-lower"] },
  dips: { primary: ["chest-lower"], secondary: ["triceps-med"] },
  "cable-flyes-low-to-high": { primary: ["chest-lower"], secondary: [] },
  "dynamic-chest-stretch": { primary: ["chest-mid"], secondary: [] },
  // Delts
  "overhead-press": { primary: ["delt-front"], secondary: [] },
  "lateral-raise": { primary: ["delt-side"], secondary: [] },
  "face-pulls": { primary: ["delt-rear"], secondary: ["traps-mid"] },
  "band-pull-aparts": { primary: ["delt-rear"], secondary: ["traps-mid"] },
  "arm-circles": { primary: ["delt-front"], secondary: [] },
  "scapular-pushups": { primary: ["delt-front"], secondary: [] },
  "shoulder-dislocates": { primary: ["delt-front"], secondary: [] },
  // Biceps & Forearms
  // Plain curl defaults to biceps long head; hammer curl maps to forearm extensors primary + biceps long secondary (no brachialis path).
  "heavy-barbell-curls": { primary: ["biceps-long"], secondary: [] },
  "preacher-curl": { primary: ["biceps-short"], secondary: [] },
  "hammer-curl": { primary: ["forearm-extensors"], secondary: ["biceps-long"] },
  "wrist-circles": { primary: ["forearm-flexors"], secondary: [] },
  // Triceps
  "overhead-cable-extension": { primary: ["triceps-long"], secondary: [] },
  "rope-pushdowns": { primary: ["triceps-lat"], secondary: ["triceps-med"] },
  skullcrushers: { primary: ["triceps-long"], secondary: ["triceps-lat"] },
  "close-grip-bench": { primary: ["triceps-med"], secondary: [] },
  // Traps & Lats
  "db-shrugs": { primary: ["traps-upper"], secondary: [] },
  "barbell-rows": { primary: ["traps-mid"], secondary: ["lats-lower"] },
  "cable-rows": { primary: ["traps-mid"], secondary: ["lats-lower"] },
  "single-arm-db-row": { primary: ["traps-mid"], secondary: ["lats-lower"] },
  "weighted-pullups": { primary: ["lats-upper"], secondary: [] },
  "lat-pulldown": { primary: ["lats-upper"], secondary: [] },
  "cat-cow": { primary: ["lats-lower"], secondary: [] },
  // Abs & Core
  "cable-crunch": { primary: ["abs-upper"], secondary: [] },
  "weighted-plank": { primary: ["abs-upper"], secondary: [] },
  "bird-dog": { primary: ["abs-upper"], secondary: [] },
  "hanging-leg-raises": { primary: ["abs-lower"], secondary: [] },
  // Quads
  squat: { primary: ["quad-rf"], secondary: ["quad-vl", "quad-vm"] },
  "hack-squat": { primary: ["quad-rf"], secondary: ["quad-vl", "quad-vm"] },
  "bodyweight-squats": { primary: ["quad-rf"], secondary: ["quad-vl", "quad-vm"] },
  "leg-extensions": { primary: ["quad-rf"], secondary: ["quad-vm"] },
  "bulgarian-split-squat": { primary: ["quad-vm"], secondary: ["quad-rf"] },
  // Hamstrings & Glutes
  rdl: { primary: ["ham-bf"], secondary: ["ham-st", "glutes-max"] },
  deadlift: { primary: ["ham-bf"], secondary: ["ham-st", "glutes-max"] },
  "leg-curls": { primary: ["ham-st"], secondary: [] },
  inchworms: { primary: ["ham-bf"], secondary: [] },
  "glute-bridges": { primary: ["glutes-max"], secondary: ["glutes-med"] },
  "leg-swings": { primary: ["glutes-med"], secondary: [] },
  "hip-circles": { primary: ["glutes-med"], secondary: [] },
  // Calves (explicit exception: plain standing calf raise hits both gastrocnemius medial + lateral heads primary)
  "standing-calf-raise": { primary: ["calf-gastroc-med", "calf-gastroc-lat"], secondary: [] },
  "seated-calf-raise": { primary: ["calf-soleus"], secondary: [] },
  "ankle-circles": { primary: ["calf-soleus"], secondary: [] }
};
const PARENT_DEFAULT_SUB_MUSCLE = {
  chest: "chest-mid",
  "front-delts": "delt-front",
  "rear-delts": "delt-rear",
  biceps: "biceps-long",
  triceps: "triceps-long",
  forearms: "forearm-flexors",
  abs: "abs-upper",
  traps: "traps-upper",
  lats: "lats-upper",
  quads: "quad-vl",
  hamstrings: "ham-bf",
  glutes: "glutes-max",
  calves: "calf-gastroc-med"
};
function dedupe(ids) {
  return Array.from(new Set(ids));
}
function resolveSubMuscleMapping(exercise) {
  const exact = EXERCISE_ID_SUB_MUSCLES[exercise.id];
  if (exact) {
    return {
      primary: dedupe(exact.primary),
      secondary: dedupe(exact.secondary.filter((s) => !exact.primary.includes(s)))
    };
  }
  const name = (exercise.name || "").trim().toLowerCase();
  const primaryText = (exercise.primaryMuscles || []).join(" ").trim().toLowerCase();
  if (primaryText.includes("chest") || primaryText.includes("pec")) {
    if (name.includes("incline")) return { primary: ["chest-upper"], secondary: ["chest-mid"] };
    if (name.includes("decline") || name.includes("dip") || name.includes("high-to-low") || name.includes("low-to-high")) {
      return { primary: ["chest-lower"], secondary: [] };
    }
    return { primary: ["chest-mid"], secondary: ["chest-upper", "chest-lower"] };
  }
  if (name.includes("lateral raise") || name.includes("upright row") || primaryText.includes("lateral delt")) {
    return { primary: ["delt-side"], secondary: [] };
  }
  if (name.includes("face pull") || name.includes("reverse fly") || name.includes("rear") || name.includes("pull-apart")) {
    return { primary: ["delt-rear"], secondary: name.includes("face pull") ? ["traps-mid"] : [] };
  }
  if (name.includes("overhead press") || name.includes("shoulder press") || name.includes("front raise")) {
    return { primary: ["delt-front"], secondary: [] };
  }
  if (name.includes("hammer curl")) {
    return { primary: ["forearm-extensors"], secondary: ["biceps-long"] };
  }
  if (name.includes("preacher") || name.includes("concentration") || name.includes("spider")) {
    return { primary: ["biceps-short"], secondary: [] };
  }
  if (name.includes("incline curl") || name.includes("curl") && primaryText.includes("bicep")) {
    return { primary: ["biceps-long"], secondary: [] };
  }
  if (name.includes("reverse wrist") || name.includes("reverse curl")) {
    return { primary: ["forearm-extensors"], secondary: [] };
  }
  if (name.includes("wrist curl") || name.includes("grip") || primaryText.includes("forearm") || primaryText.includes("wrist")) {
    return { primary: ["forearm-flexors"], secondary: [] };
  }
  if (name.includes("overhead") && name.includes("ext")) {
    return { primary: ["triceps-long"], secondary: [] };
  }
  if (name.includes("skull")) {
    return { primary: ["triceps-long"], secondary: ["triceps-lat"] };
  }
  if (name.includes("reverse-grip") && name.includes("pushdown")) {
    return { primary: ["triceps-med"], secondary: [] };
  }
  if (name.includes("pushdown") || name.includes("kickback") && primaryText.includes("tricep")) {
    return { primary: ["triceps-lat"], secondary: ["triceps-med"] };
  }
  if (name.includes("close-grip") || name.includes("close grip") || name.includes("dip") && primaryText.includes("tricep")) {
    return { primary: ["triceps-med"], secondary: [] };
  }
  if (name.includes("shrug") || name.includes("farmer")) {
    return { primary: ["traps-upper"], secondary: [] };
  }
  if (name.includes("y-raise") || name.includes("prone incline")) {
    return { primary: ["traps-lower"], secondary: [] };
  }
  if (name.includes("chest-supported") || name.includes("row")) {
    return { primary: ["traps-mid"], secondary: ["lats-lower"] };
  }
  if (name.includes("pulldown") && name.includes("straight")) {
    return { primary: ["lats-lower"], secondary: [] };
  }
  if (name.includes("pulldown") || name.includes("pull-up") || name.includes("pullup") || name.includes("chin-up")) {
    return { primary: ["lats-upper"], secondary: [] };
  }
  if (name.includes("russian") || name.includes("side bend") || name.includes("woodchop") || primaryText.includes("oblique")) {
    return { primary: ["obliques"], secondary: [] };
  }
  if (name.includes("leg raise") || name.includes("reverse crunch")) {
    return { primary: ["abs-lower"], secondary: [] };
  }
  if (name.includes("crunch") || name.includes("sit-up") || name.includes("situp") || name.includes("plank")) {
    return { primary: ["abs-upper"], secondary: [] };
  }
  if (name.includes("leg extension") || name.includes("sissy")) {
    return { primary: ["quad-rf"], secondary: ["quad-vm"] };
  }
  if (name.includes("split squat") || name.includes("step-up") || name.includes("step up") || name.includes("close-stance") || name.includes("lunge")) {
    return { primary: ["quad-vm"], secondary: ["quad-rf"] };
  }
  if (name.includes("squat") || name.includes("leg press")) {
    return { primary: ["quad-rf"], secondary: ["quad-vl", "quad-vm"] };
  }
  if (name.includes("romanian") || name.includes("rdl") || name.includes("stiff-leg") || name.includes("good morning")) {
    return { primary: ["ham-bf"], secondary: ["ham-st", "glutes-max"] };
  }
  if (name.includes("leg curl") || name.includes("nordic")) {
    return { primary: ["ham-st"], secondary: [] };
  }
  if (name.includes("abduction") || name.includes("lateral band walk")) {
    return { primary: ["glutes-med"], secondary: [] };
  }
  if (name.includes("hip thrust") || name.includes("glute bridge") || name.includes("kickback")) {
    return { primary: ["glutes-max"], secondary: ["glutes-med"] };
  }
  if (name.includes("seated") && name.includes("calf") || name.includes("bent-knee") && name.includes("calf")) {
    return { primary: ["calf-soleus"], secondary: [] };
  }
  if (name.includes("toes-out") && name.includes("calf")) {
    return { primary: ["calf-gastroc-med"], secondary: [] };
  }
  if (name.includes("toes-in") && name.includes("calf")) {
    return { primary: ["calf-gastroc-lat"], secondary: [] };
  }
  if (name.includes("standing") && name.includes("calf")) {
    return { primary: ["calf-gastroc-med", "calf-gastroc-lat"], secondary: [] };
  }
  const fallbackPrimary = [];
  for (const muscle of exercise.primaryMuscles || []) {
    const parent = mapPrimaryMuscleToZone(muscle);
    if (parent) fallbackPrimary.push(PARENT_DEFAULT_SUB_MUSCLE[parent]);
  }
  return {
    primary: dedupe(fallbackPrimary),
    secondary: []
  };
}
function deriveSubMuscleStatuses(workouts, allExercises, nowMs = Date.now()) {
  var _a, _b;
  const exerciseMap = /* @__PURE__ */ new Map();
  for (const ex of allExercises) {
    exerciseMap.set(ex.id, ex);
  }
  const primaryLast = /* @__PURE__ */ new Map();
  const secondaryLast = /* @__PURE__ */ new Map();
  const primaryWeeklySets = /* @__PURE__ */ new Map();
  const secondaryWeeklySets = /* @__PURE__ */ new Map();
  const primaryExMap = /* @__PURE__ */ new Map();
  const secondaryExMap = /* @__PURE__ */ new Map();
  const { startMs: weekStartMs, endMs: weekEndMs } = getCalendarWeekBounds(nowMs);
  const recordExercise = (bucket, subId, exerciseId, name, sets, ts) => {
    let map = bucket.get(subId);
    if (!map) {
      map = /* @__PURE__ */ new Map();
      bucket.set(subId, map);
    }
    const existing = map.get(exerciseId);
    if (existing) {
      existing.sets += sets;
      if (ts > existing.lastTrainedAt) existing.lastTrainedAt = ts;
    } else {
      map.set(exerciseId, { exerciseId, name, sets, lastTrainedAt: ts });
    }
  };
  for (const workout of workouts) {
    if (!workout || !Array.isArray(workout.exercises)) continue;
    const workoutTs = new Date(workout.date).getTime();
    if (!Number.isFinite(workoutTs) || workoutTs > nowMs + 6e4) continue;
    const effectiveTs = Math.min(workoutTs, nowMs);
    const inCurrentWeek = workoutTs >= weekStartMs && workoutTs < weekEndMs;
    for (const exLog of workout.exercises) {
      const completedSets = countLoggedSets(exLog.sets);
      if (completedSets <= 0) continue;
      const exercise = exerciseMap.get(exLog.exerciseId);
      const displayName = exLog.exerciseName || (exercise == null ? void 0 : exercise.name) || exLog.exerciseId;
      const mapping = resolveSubMuscleMapping(
        exercise ?? {
          id: exLog.exerciseId,
          name: displayName,
          primaryMuscles: []
        }
      );
      for (const subId of mapping.primary) {
        const prev = primaryLast.get(subId);
        if (prev === void 0 || effectiveTs > prev) primaryLast.set(subId, effectiveTs);
        if (inCurrentWeek) {
          primaryWeeklySets.set(subId, (primaryWeeklySets.get(subId) || 0) + completedSets);
        }
        recordExercise(primaryExMap, subId, exLog.exerciseId, displayName, completedSets, effectiveTs);
      }
      for (const subId of mapping.secondary) {
        const prev = secondaryLast.get(subId);
        if (prev === void 0 || effectiveTs > prev) secondaryLast.set(subId, effectiveTs);
        if (inCurrentWeek) {
          secondaryWeeklySets.set(subId, (secondaryWeeklySets.get(subId) || 0) + completedSets);
        }
        recordExercise(secondaryExMap, subId, exLog.exerciseId, displayName, completedSets, effectiveTs);
      }
    }
  }
  const result = {};
  for (const meta of SUB_MUSCLES) {
    const lastTrainedAt = primaryLast.get(meta.id) ?? null;
    const recovery = computeMuscleRecovery(lastTrainedAt, nowMs);
    const secLast = secondaryLast.get(meta.id) ?? null;
    const secState = classifyRecoveryState(secLast, nowMs);
    const isSecondaryActive = secState === "trained" || secState === "recovering";
    const pList = Array.from(((_a = primaryExMap.get(meta.id)) == null ? void 0 : _a.values()) ?? []).sort(
      (a, b) => b.lastTrainedAt - a.lastTrainedAt
    );
    const sList = Array.from(((_b = secondaryExMap.get(meta.id)) == null ? void 0 : _b.values()) ?? []).sort(
      (a, b) => b.lastTrainedAt - a.lastTrainedAt
    );
    result[meta.id] = {
      subId: meta.id,
      label: meta.label,
      parentZoneId: meta.parentZoneId,
      status: recovery.status,
      statusLabel: recovery.statusLabel,
      recoveryPercent: recovery.recoveryPercent,
      displayValue: recovery.displayValue,
      isSecondaryActive,
      lastTrainedAt,
      weeklySets: primaryWeeklySets.get(meta.id) ?? 0,
      secondaryWeeklySets: secondaryWeeklySets.get(meta.id) ?? 0,
      primaryExercises: pList,
      secondaryExercises: sList
    };
  }
  return result;
}
function getExercisesTargetingSubMuscle(subId, allExercises) {
  const primaries = [];
  const secondaries = [];
  const seen = /* @__PURE__ */ new Set();
  for (const exercise of allExercises) {
    if (!exercise || seen.has(exercise.id)) continue;
    const mapping = resolveSubMuscleMapping(exercise);
    if (mapping.primary.includes(subId)) {
      seen.add(exercise.id);
      primaries.push({ exercise, role: "primary" });
    } else if (mapping.secondary.includes(subId)) {
      seen.add(exercise.id);
      secondaries.push({ exercise, role: "secondary" });
    }
  }
  const sortGroup = (a, b) => {
    const aWarmup = a.exercise.category === "Warmup" ? 1 : 0;
    const bWarmup = b.exercise.category === "Warmup" ? 1 : 0;
    if (aWarmup !== bWarmup) return aWarmup - bWarmup;
    return a.exercise.name.localeCompare(b.exercise.name);
  };
  primaries.sort(sortGroup);
  secondaries.sort(sortGroup);
  return [...primaries, ...secondaries];
}
const STATUS_BADGE_CLASSES = {
  trained: {
    dotClass: "bg-[#C87533] border-[#C87533]",
    textClass: "text-[#F2F2F0]"
  },
  recovering: {
    dotClass: "bg-[#C87533]/40 border-[#C87533]",
    textClass: "text-[#F2F2F0]"
  },
  rested: {
    dotClass: "bg-transparent border-[#9A9DA3]",
    textClass: "text-[#F2F2F0]"
  },
  "no-data": {
    dotClass: "bg-[#9A9DA3]/40 border-[#9A9DA3]",
    textClass: "text-[#9A9DA3]"
  }
};
function formatLastTrained(timestamp) {
  if (timestamp === null || !Number.isFinite(timestamp)) {
    return { primary: "—", secondary: "Not logged yet" };
  }
  const diffMs = Math.max(0, Date.now() - timestamp);
  const diffHours = diffMs / (1e3 * 60 * 60);
  const dateObj = new Date(timestamp);
  let relativeText;
  if (diffHours < 1) {
    const mins = Math.max(1, Math.round(diffMs / 6e4));
    relativeText = `${mins}m ago`;
  } else if (diffHours < 24) {
    relativeText = `${Math.round(diffHours)}h ago`;
  } else {
    const days = Math.floor(diffHours / 24);
    relativeText = `${days}d ago`;
  }
  const dateText = dateObj.toLocaleDateString([], {
    month: "short",
    day: "numeric"
  });
  const timeText = dateObj.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });
  return {
    primary: relativeText,
    secondary: `${dateText} · ${timeText}`
  };
}
const MuscleDetailSheet = ({
  subMuscleStatus,
  allExercises,
  customAssets,
  disableEscapeClose = false,
  onClose,
  onSelectExercise
}) => {
  reactExports.useEffect(() => {
    if (disableEscapeClose) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disableEscapeClose, onClose]);
  const targetingExercises = reactExports.useMemo(
    () => getExercisesTargetingSubMuscle(subMuscleStatus.subId, allExercises),
    [subMuscleStatus.subId, allExercises]
  );
  const loggedSetsByExerciseId = reactExports.useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const item of subMuscleStatus.primaryExercises) {
      map.set(item.exerciseId, (map.get(item.exerciseId) || 0) + item.sets);
    }
    for (const item of subMuscleStatus.secondaryExercises) {
      if (!map.has(item.exerciseId)) {
        map.set(item.exerciseId, item.sets);
      }
    }
    return map;
  }, [subMuscleStatus.primaryExercises, subMuscleStatus.secondaryExercises]);
  if (typeof document === "undefined") return null;
  const showSecondaryBadge = subMuscleStatus.status !== "trained" && subMuscleStatus.status !== "recovering" && subMuscleStatus.isSecondaryActive;
  const badgeStyle = showSecondaryBadge ? { dotClass: "bg-[#9A9DA3]/30 border-[#9A9DA3]", textClass: "text-[#F2F2F0]" } : STATUS_BADGE_CLASSES[subMuscleStatus.status];
  const badgeLabel = showSecondaryBadge ? "Secondary" : `${subMuscleStatus.statusLabel} · ${subMuscleStatus.displayValue}`;
  const lastTrained = formatLastTrained(subMuscleStatus.lastTrainedAt);
  const loggedExercises = [
    ...subMuscleStatus.primaryExercises,
    ...subMuscleStatus.secondaryExercises
  ];
  const loggedSummaryLine = loggedExercises.length === 0 ? "Logged: 0 exercises for this sub-muscle yet" : `Logged: ${loggedExercises.length} ${loggedExercises.length === 1 ? "exercise" : "exercises"} (${loggedExercises.map((e) => `${e.name} ${e.sets}s`).join(", ")})`;
  return reactDomExports.createPortal(
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        role: "dialog",
        "aria-modal": "true",
        "aria-label": `${subMuscleStatus.label} details`,
        className: "fixed inset-0 z-[250] flex items-end sm:items-center justify-center sm:p-4",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              onClick: onClose,
              "aria-hidden": "true",
              className: "absolute inset-0 bg-black/75 animate-backdrop-fade"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] max-h-[82vh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-sheet-slide-up", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-2.5 pb-3 border-b border-[#26282C] shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-1 bg-[#26282C] rounded-[2px] mx-auto mb-2 sm:hidden", "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight", children: subMuscleStatus.label }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: cn("w-2.5 h-2.5 rounded-full border shrink-0", badgeStyle.dotClass),
                          "aria-hidden": "true"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: badgeStyle.textClass, children: badgeLabel })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] mt-1", children: "Primary fills full · secondary shows lighter violet" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onClose,
                    "aria-label": "Close muscle details",
                    className: "w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#F2F2F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87533] shrink-0",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 divide-x divide-[#26282C] border-t border-[#26282C] mt-2.5 pt-2.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pr-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Last trained" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: cn(
                        "text-[1.0625rem] font-semibold mt-0.5 tabular-nums",
                        subMuscleStatus.status === "no-data" ? "text-[#9A9DA3]" : "text-[#F2F2F0]"
                      ),
                      children: lastTrained.primary
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3] mt-0.5 tabular-nums", children: lastTrained.secondary })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-medium text-[#9A9DA3]", children: "Weekly sets" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0] mt-0.5 tabular-nums", children: subMuscleStatus.weeklySets }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] text-[#9A9DA3] mt-0.5 tabular-nums", children: [
                    "Mon–Sun primary",
                    subMuscleStatus.secondaryWeeklySets > 0 ? ` · +${subMuscleStatus.secondaryWeeklySets} secondary` : ""
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] border-t border-[#26282C] mt-2 pt-1.5 truncate tabular-nums", children: loggedSummaryLine })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-3 pb-2 shrink-0 flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] truncate", children: [
                "Exercises targeting ",
                subMuscleStatus.label,
                " (",
                targetingExercises.length,
                ")"
              ] }),
              targetingExercises.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] shrink-0", children: "Tap to open" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#26282C] border-t border-[#26282C] no-scrollbar", children: targetingExercises.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 text-center", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: [
                "No catalogue exercises target ",
                subMuscleStatus.label,
                " yet"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] mt-1", children: "Create a custom exercise in the Library tab to map it here." })
            ] }) : targetingExercises.map(({ exercise, role }) => {
              var _a, _b;
              const customImg = ((_a = customAssets[exercise.id]) == null ? void 0 : _a.customAnatomyImage) || exercise.customAnatomyImage;
              const thumbSrc = customImg || ((_b = EXERCISE_MEDIA[exercise.id]) == null ? void 0 : _b.muscleImage);
              const loggedSets = loggedSetsByExerciseId.get(exercise.id);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => onSelectExercise(exercise),
                  className: "w-full min-h-[56px] max-h-[64px] py-2 px-4 hover:bg-[#0E0F10]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C87533] flex items-center justify-between gap-3 text-left transition-colors",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[40px] h-[40px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-hidden shrink-0 flex items-center justify-center", children: thumbSrc ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "img",
                        {
                          src: thumbSrc,
                          alt: "",
                          loading: "lazy",
                          decoding: "async",
                          className: "w-[40px] h-[40px] object-cover"
                        }
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Dumbbell,
                        {
                          size: 18,
                          className: exercise.isCustom ? "text-[#C87533]" : "text-[#9A9DA3]",
                          "aria-hidden": "true"
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: exercise.name }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: cn(
                                "px-2 py-0.5 rounded-full border text-[0.75rem] font-medium leading-none shrink-0",
                                role === "primary" ? "bg-[#C87533]/15 border-[#C87533]/50 text-[#C87533]" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3]"
                              ),
                              children: role === "primary" ? "Primary" : "Secondary"
                            }
                          ),
                          exercise.isCustom && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533] leading-none shrink-0", children: "Custom" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5 leading-tight truncate tabular-nums", children: [
                          exercise.equipment,
                          " · ",
                          exercise.difficulty,
                          typeof loggedSets === "number" && loggedSets > 0 ? ` · ${loggedSets} ${loggedSets === 1 ? "set" : "sets"} logged` : ""
                        ] })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 16, className: "text-[#9A9DA3] shrink-0", "aria-hidden": "true" })
                  ]
                },
                exercise.id
              );
            }) })
          ] })
        ]
      }
    ),
    document.body
  );
};
function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}
const ProtocolTab = ({ onTabChange }) => {
  var _a;
  const { settings } = useSettings();
  const { isWorkoutTimerActive, startWorkoutTimer, startTimer } = useTimer();
  const openSettings = useOpenSettings();
  const [workouts, setWorkouts] = reactExports.useState([]);
  const [allExercises, setAllExercises] = reactExports.useState(() => getAllExercises());
  const [customExercises, setCustomExercises] = reactExports.useState([]);
  const [customAssets, setCustomAssets] = reactExports.useState({});
  const [recoveryHistory, setRecoveryHistory] = reactExports.useState([]);
  const [activePlan, setActivePlan] = reactExports.useState(getStoredActivePlan);
  const [activeDay, setActiveDay] = reactExports.useState(getStoredActiveDay);
  const [loggedRestDays, setLoggedRestDays] = reactExports.useState(getLoggedRestDays);
  const [restOverrideTick, setRestOverrideTick] = reactExports.useState(0);
  const [selectedWorkout, setSelectedWorkout] = reactExports.useState(null);
  const [shareWorkout, setShareWorkout] = reactExports.useState(null);
  const [selectedSubMuscleId, setSelectedSubMuscleId] = reactExports.useState(null);
  const [selectedDetailExercise, setSelectedDetailExercise] = reactExports.useState(null);
  const [inProgressSetCount, setInProgressSetCount] = reactExports.useState(0);
  const [fatigueData, setFatigueData] = reactExports.useState([]);
  const [isLoading, setIsLoading] = reactExports.useState(true);
  const syncInProgressSession = () => {
    try {
      const raw = localStorage.getItem("sculptr_in_progress_session");
      if (raw) {
        const parsed = JSON.parse(raw);
        const session = parsed == null ? void 0 : parsed.session;
        if (session && Array.isArray(session.exercises)) {
          const completed = session.exercises.reduce(
            (acc, ex) => acc + countLoggedSets(ex.sets),
            0
          );
          setInProgressSetCount(completed);
          return;
        }
      }
      setInProgressSetCount(0);
    } catch {
      setInProgressSetCount(0);
    }
  };
  reactExports.useEffect(() => {
    syncInProgressSession();
    window.addEventListener("storage", syncInProgressSession);
    return () => window.removeEventListener("storage", syncInProgressSession);
  }, []);
  reactExports.useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const [allWorkouts, customList, assets] = await Promise.all([
          dbService.getWorkouts(),
          dbService.getCustomExercises(),
          dbService.getAllCustomAssets()
        ]);
        if (!mounted) return;
        setCustomExercises(customList);
        setAllExercises(getAllExercises(customList));
        setCustomAssets(assets);
        const sorted = [...allWorkouts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setWorkouts(sorted);
        const trend = sorted.slice(0, 10).reverse().map((w) => {
          const totalSets = w.exercises.reduce((acc, ex) => acc + countLoggedSets(ex.sets), 0);
          const velocityLossSets = w.exercises.reduce(
            (acc, ex) => acc + filterValidLoggedSets(ex.sets).filter((s) => s.velocityState === "Low").length,
            0
          );
          return {
            date: new Date(w.date).toLocaleDateString(),
            fatigue: totalSets > 0 ? velocityLossSets / totalSets * 100 : 0
          };
        });
        setFatigueData(trend);
        const allRecovery = await (await initDB()).getAll("recovery");
        const decrypted = await Promise.all(allRecovery.map((item) => dbService.getRecovery(item.date)));
        if (!mounted) return;
        setRecoveryHistory(
          decrypted.filter((r) => !!r && Boolean(r.date)).sort((a, b) => b.date.localeCompare(a.date))
        );
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    loadData();
    const handleSync = () => {
      loadData();
      syncInProgressSession();
      setLoggedRestDays(getLoggedRestDays());
      setActivePlan(getStoredActivePlan());
      setActiveDay(getStoredActiveDay());
      setRestOverrideTick((t) => t + 1);
    };
    window.addEventListener("sculptr-data-changed", handleSync);
    return () => {
      mounted = false;
      window.removeEventListener("sculptr-data-changed", handleSync);
    };
  }, []);
  const handleSelectDay = (day) => {
    haptics.light();
    setActiveDay(day);
    try {
      localStorage.setItem("sculptr_active_day", day);
    } catch {
    }
  };
  const sessionExercises = reactExports.useMemo(() => {
    return getPlanDayExercises(activePlan, activeDay, 1, (settings == null ? void 0 : settings.customSplits) || {});
  }, [activePlan, activeDay, settings == null ? void 0 : settings.customSplits]);
  const isRest = reactExports.useMemo(() => {
    return isEffectiveRestDay(activePlan, activeDay);
  }, [activePlan, activeDay, restOverrideTick]);
  const focusLabel = isRest ? "Rest day" : getPlanDayFocusLabel(activePlan, activeDay);
  const todayDateKey = toLocalDateKey(/* @__PURE__ */ new Date());
  const todayRestLogged = isDateLoggedRestDay(todayDateKey);
  const targetMuscles = reactExports.useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    sessionExercises.forEach((ex) => {
      ex.primaryMuscles.forEach((m) => set.add(m));
    });
    return Array.from(set).slice(0, 4);
  }, [sessionExercises]);
  const targetMuscleReadiness = reactExports.useMemo(() => {
    if (isRest || targetMuscles.length === 0) {
      return { status: "rest", label: "Scheduled recovery day", detail: "" };
    }
    const nowMs = Date.now();
    const matchingWorkouts = workouts.filter(
      (w) => w.exercises.some((exLog) => {
        if (countLoggedSets(exLog.sets) === 0) return false;
        const ex = allExercises.find((item) => item.id === exLog.exerciseId);
        return ex == null ? void 0 : ex.primaryMuscles.some((m) => targetMuscles.includes(m));
      })
    );
    if (matchingWorkouts.length === 0) {
      return {
        status: "no_data",
        label: "No recent training for these muscles",
        detail: ""
      };
    }
    const latestMatch = matchingWorkouts[0];
    const hoursSince = Math.max(0, (nowMs - new Date(latestMatch.date).getTime()) / (1e3 * 60 * 60));
    const daysSince = Math.floor(hoursSince / 24);
    const timeAgoText = hoursSince < 24 ? `${Math.round(hoursSince)}h ago` : `${daysSince}d ago`;
    const now = /* @__PURE__ */ new Date();
    const todayKey = toLocalDateKey(now);
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 2);
    const cutoffKey = toLocalDateKey(cutoff);
    const recentValidSleep = recoveryHistory.filter(
      (r) => Boolean(r.date) && r.date >= cutoffKey && r.date <= todayKey && typeof r.sleepHours === "number" && Number.isFinite(r.sleepHours) && r.sleepHours > 0
    ).sort((a, b) => b.date.localeCompare(a.date));
    const hasTodaySleep = recentValidSleep.some((r) => r.date === todayKey);
    const avgSleep = hasTodaySleep && recentValidSleep.length > 0 ? recentValidSleep.slice(0, 3).reduce((a, b) => a + b.sleepHours, 0) / Math.min(3, recentValidSleep.length) : null;
    if (hoursSince < 36) {
      return {
        status: "recovering",
        label: `Recently trained (${timeAgoText})`,
        detail: avgSleep !== null ? `Avg sleep ${avgSleep.toFixed(1)}h` : ""
      };
    }
    return {
      status: "ready",
      label: `Ready · last trained ${timeAgoText}`,
      detail: avgSleep !== null ? `Avg sleep ${avgSleep.toFixed(1)}h` : ""
    };
  }, [isRest, targetMuscles, workouts, recoveryHistory, allExercises]);
  const subMuscleStatuses = reactExports.useMemo(
    () => deriveSubMuscleStatuses(workouts, allExercises),
    [workouts, allExercises]
  );
  const selectedSubMuscleStatus = selectedSubMuscleId ? subMuscleStatuses[selectedSubMuscleId] : null;
  const weekDays = reactExports.useMemo(() => {
    const start = getStartOfWeek(/* @__PURE__ */ new Date());
    const todayKey = toLocalDateKey(/* @__PURE__ */ new Date());
    const workoutDateKeys = new Set(workouts.map((w) => toLocalDateKey(new Date(w.date))));
    const loggedRestSet = new Set(loggedRestDays);
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return labels.map((label, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      const key = toLocalDateKey(d);
      const splitDay = SPLIT_DAYS[idx] || "Day 1";
      return {
        label,
        dateNum: d.getDate(),
        key,
        isToday: key === todayKey,
        hasWorkout: workoutDateKeys.has(key),
        isLoggedRest: loggedRestSet.has(key),
        isPlannedRest: isEffectiveRestDay(activePlan, splitDay)
      };
    });
  }, [workouts, loggedRestDays, activePlan, restOverrideTick]);
  const weeklyWorkoutCount = reactExports.useMemo(() => {
    const weekKeys = new Set(weekDays.map((w) => w.key));
    return workouts.filter((w) => weekKeys.has(toLocalDateKey(new Date(w.date)))).length;
  }, [weekDays, workouts]);
  const todaySplitIndex = ((/* @__PURE__ */ new Date()).getDay() + 6) % 7;
  const todaySplitDay = SPLIT_DAYS[todaySplitIndex] || "Day 1";
  const todayIsRest = reactExports.useMemo(() => {
    return isEffectiveRestDay(activePlan, todaySplitDay);
  }, [activePlan, todaySplitDay, restOverrideTick]);
  const todayFocusLabel = todayIsRest ? "Rest day" : getPlanDayFocusLabel(activePlan, todaySplitDay);
  const hasLoggedSetsInSession = inProgressSetCount > 0;
  const todayHasActiveSession = !todayIsRest && (isWorkoutTimerActive || hasLoggedSetsInSession);
  const recentWorkouts = workouts.slice(0, 3);
  const lastWorkout = workouts[0] || null;
  const lastFatigue = fatigueData.length > 0 ? fatigueData[fatigueData.length - 1].fatigue : 0;
  const weeklyInsight = reactExports.useMemo(
    () => computeWeeklyInsight({
      workouts,
      activePlan,
      allExercises,
      customSplits: settings == null ? void 0 : settings.customSplits
    }),
    [workouts, activePlan, allExercises, settings == null ? void 0 : settings.customSplits]
  );
  const startDaySession = (dayToStart, dayIsRest) => {
    haptics.medium();
    try {
      localStorage.setItem("sculptr_active_plan", activePlan);
      localStorage.setItem("sculptr_active_day", dayToStart);
      if (dayIsRest) {
        localStorage.setItem("sculptr_free_session_day", dayToStart);
      }
    } catch {
    }
    if (!isWorkoutTimerActive && !dayIsRest) {
      startWorkoutTimer();
    }
    onTabChange == null ? void 0 : onTabChange("training");
  };
  const handleStartOrContinue = () => startDaySession(activeDay, isRest);
  const handleStartToday = () => startDaySession(todaySplitDay, todayIsRest);
  const handleStartFirstWorkout = () => {
    if (todayIsRest) {
      startDaySession("Day 1", false);
      return;
    }
    handleStartToday();
  };
  const formatDuration = (sec) => {
    if (!sec || !Number.isFinite(sec) || sec <= 0) return null;
    if (sec < 60) return `${Math.round(sec)}s`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  };
  const getWorkoutSummary = (w) => {
    const metrics = deriveWorkoutMetrics(w);
    return { sets: metrics.setCount, volume: metrics.totalVolume };
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full flex flex-col", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      BodyMuscleMap,
      {
        statuses: subMuscleStatuses,
        selectedSubMuscleId,
        onSelectSubMuscle: (subId) => {
          haptics.light();
          setSelectedSubMuscleId(subId);
        },
        onOpenSettings: openSettings,
        todayWorkoutName: todayIsRest ? "Rest day" : todayFocusLabel || "Upper body",
        isRestDay: todayIsRest,
        weekCountText: `${weeklyWorkoutCount} this week`,
        startLabel: todayHasActiveSession && hasLoggedSetsInSession ? `Resume (${inProgressSetCount})` : todayHasActiveSession ? "Open" : todayIsRest ? "Train" : "Start",
        startAriaLabel: todayHasActiveSession && hasLoggedSetsInSession ? `Resume workout (${inProgressSetCount} sets logged)` : todayHasActiveSession ? "Open active workout" : todayIsRest ? "Open Train" : `Start ${todayFocusLabel || "workout"}`,
        onStartToday: handleStartToday
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-2xl mx-auto px-4 pt-3 pb-3 flex flex-col gap-3", children: [
      !isLoading && workouts.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 0, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight", children: "Ready to train?" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug truncate", children: [
            SPLIT_PLAN_LABELS[activePlan],
            " · ",
            todayIsRest ? "Day 1" : todayFocusLabel
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: handleStartFirstWorkout,
            className: "w-full h-12 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center justify-center gap-2 transition-opacity active:opacity-90",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 16, fill: "currentColor" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Start first workout" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { as: "section", delay: 0, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnabolicNutrientTracker, { velocityTrend: lastFatigue, lastWorkout, compact: true }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 20, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 16, className: "text-[#C87533] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] truncate", children: "Weekly insight" })
          ] }),
          weeklyInsight.hasData && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums shrink-0", children: [
            weeklyInsight.weekWorkoutCount,
            " ",
            weeklyInsight.weekWorkoutCount === 1 ? "workout" : "workouts",
            " this wk"
          ] })
        ] }),
        !weeklyInsight.hasData ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#9A9DA3]", children: "No data yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Log workouts across two weeks to compare lift progress and spot missed muscles." })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
          weeklyInsight.benchTrend && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-medium text-[#F2F2F0] truncate", children: weeklyInsight.benchTrend.exerciseName }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: cn(
                    "text-[0.9375rem] font-semibold tabular-nums shrink-0",
                    weeklyInsight.benchTrend.deltaValue > 0 ? "text-[#C87533]" : "text-[#9A9DA3]"
                  ),
                  children: weeklyInsight.benchTrend.deltaLabel
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
              weeklyInsight.benchTrend.metricLabel,
              " · ",
              weeklyInsight.benchTrend.windowLabel,
              " · ",
              weeklyInsight.benchTrend.previousValue,
              " → ",
              weeklyInsight.benchTrend.currentValue,
              " kg"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
              "Top set: ",
              weeklyInsight.benchTrend.previousTopSet,
              " → ",
              weeklyInsight.benchTrend.currentTopSet
            ] })
          ] }),
          weeklyInsight.missedMuscles.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: [
              "Not trained yet this week (",
              SPLIT_PLAN_LABELS[activePlan],
              "):"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: weeklyInsight.missedMuscles.slice(0, 6).map((muscle) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: "h-[28px] px-2.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-medium text-[#F2F2F0] inline-flex items-center",
                children: muscle
              },
              muscle
            )) })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 40, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1.5 min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold text-[#C87533] uppercase tracking-[0.02em] shrink-0", children: isRest ? "Rest" : hasLoggedSetsInSession ? "Active" : isWorkoutTimerActive ? "Timer" : activeDay === todaySplitDay ? "Today" : activeDay.replace("Day ", "D") }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight truncate", children: [
              SPLIT_PLAN_LABELS[activePlan],
              " · ",
              focusLabel
            ] })
          ] }),
          isRest ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                const next = !todayRestLogged;
                setLoggedRestDay(todayDateKey, next);
                setLoggedRestDays(getLoggedRestDays());
                haptics.success();
              },
              className: cn(
                "h-[32px] px-3 rounded-full border text-[0.8125rem] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors",
                UI_TOKENS.hitY,
                todayRestLogged ? "bg-[#0E0F10] border-[#C87533] text-[#C87533]" : "bg-[#C87533] border-[#C87533] text-[#0E0F10]"
              ),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 13 }),
                todayRestLogged ? "Logged" : "Log rest"
              ]
            }
          ) : activeDay !== todaySplitDay ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleStartOrContinue,
              className: cn(
                "h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[0.8125rem] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:border-[#C87533]",
                UI_TOKENS.hitY
              ),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 12, fill: "currentColor", className: "text-[#C87533]" }),
                `Open ${activeDay.replace("Day ", "D")}`
              ]
            }
          ) : null
        ] }),
        !isRest && sessionExercises.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-0.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-tight truncate tabular-nums", children: [
            sessionExercises.length,
            " exercises · ",
            sessionExercises.length * 3,
            " sets",
            targetMuscles.length > 0 ? ` · ${targetMuscles.join(", ")}` : ""
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "p",
            {
              className: cn(
                "text-[0.75rem] leading-tight truncate tabular-nums",
                targetMuscleReadiness.status === "ready" || targetMuscleReadiness.status === "recovering" ? "text-[#C87533]" : "text-[#9A9DA3]"
              ),
              children: [
                targetMuscleReadiness.label,
                targetMuscleReadiness.detail ? ` · ${targetMuscleReadiness.detail}` : ""
              ]
            }
          )
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-tight truncate", children: todayRestLogged ? "Rest day logged · streak intact" : "Scheduled recovery day" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleStartOrContinue,
              className: cn(
                "text-[0.8125rem] font-medium text-[#C87533] whitespace-nowrap shrink-0 inline-flex items-center gap-1 bg-transparent",
                UI_TOKENS.hitY
              ),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 12, fill: "currentColor" }),
                "Free session"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: SPLIT_DAYS.map((day) => {
          const selected = day === activeDay;
          const isTodayDay = day === todaySplitDay;
          const dayRest = isEffectiveRestDay(activePlan, day);
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => handleSelectDay(day),
              "aria-label": `${day}${isTodayDay ? " (Today)" : ""}${dayRest ? " (Rest)" : ""}`,
              className: cn(
                "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors inline-flex items-center justify-center gap-1 snap-start",
                UI_TOKENS.hitY,
                selected ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : isTodayDay ? "bg-[#0E0F10] border-[#C87533] text-[#F2F2F0]" : dayRest ? "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] opacity-60" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
              ),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: day })
            },
            day
          );
        }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-7 gap-1 pt-2 border-t border-[#26282C]", children: weekDays.map((day) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: cn(
              "h-[44px] flex flex-col items-center justify-center rounded-[12px] transition-colors",
              day.isToday ? "border border-[#C87533] bg-[#0E0F10]" : "border border-transparent bg-[#0E0F10]/60"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("text-[0.75rem] font-medium leading-none", day.isToday ? "text-[#C87533]" : "text-[#9A9DA3]"), children: day.label[0] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums leading-tight mt-0.5", children: day.dateNum }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-[10px] flex items-center justify-center", children: day.hasWorkout ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-[#C87533]", "aria-label": "Completed" }) : day.isLoggedRest ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold text-[#C87533] leading-none", children: "R" }) : day.isPlannedRest ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-medium text-[#9A9DA3] leading-none", children: "R" }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-1 h-1 rounded-full bg-[#26282C]", "aria-hidden": "true" }) })
            ]
          },
          day.key
        )) })
      ] }),
      isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "section",
        {
          "aria-busy": "true",
          "aria-label": "Loading recent workouts",
          className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 py-3 flex items-center justify-between border-b border-[#26282C]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-32 rounded bg-[#26282C] animate-pulse" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-14 rounded bg-[#26282C] animate-pulse" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C]", children: [1, 2].map((idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[60px] px-4 py-2 flex items-center gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#26282C] animate-pulse shrink-0" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-1.5 min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3.5 w-2/5 rounded bg-[#26282C] animate-pulse" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-3/5 rounded bg-[#26282C] animate-pulse" })
              ] })
            ] }, idx)) })
          ]
        }
      ) : recentWorkouts.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[32px] px-1 flex items-center text-[0.8125rem] text-[#9A9DA3]", children: "Recent workouts — none yet" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 80, className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 py-3 flex items-center justify-between border-b border-[#26282C]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0]", children: "Recent workouts" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                onTabChange == null ? void 0 : onTabChange("history");
              },
              className: cn("text-[0.8125rem] font-medium text-[#C87533] bg-transparent", UI_TOKENS.hitY),
              children: "View all"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C]", children: recentWorkouts.map((w, idx) => {
          var _a2, _b;
          const { sets, volume } = getWorkoutSummary(w);
          const durationLabel = formatDuration(w.duration);
          const firstExLog = w.exercises[0];
          const firstExerciseId = firstExLog == null ? void 0 : firstExLog.exerciseId;
          const firstExercise = firstExLog ? resolveExerciseName(firstExLog.exerciseId, firstExLog.exerciseName, customExercises) : void 0;
          const thumbSrc = firstExerciseId ? ((_a2 = customAssets[firstExerciseId]) == null ? void 0 : _a2.customAnatomyImage) || ((_b = EXERCISE_MEDIA[firstExerciseId]) == null ? void 0 : _b.muscleImage) : void 0;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { index: idx, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                setSelectedWorkout(w);
              },
              className: "w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#0E0F10]/60 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[36px] h-[36px] rounded-[10px] bg-[#0E0F10] border border-[#26282C] overflow-hidden shrink-0 flex items-center justify-center", children: thumbSrc ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: thumbSrc, alt: "", className: "w-full h-full object-cover", loading: "lazy", decoding: "async" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 16, className: "text-[#9A9DA3]" }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: w.name ? w.name : firstExercise ? `${firstExercise}${w.exercises.length > 1 ? ` +${w.exercises.length - 1}` : ""}` : w.type }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.8125rem] text-[#9A9DA3] flex items-center gap-1 tabular-nums truncate", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: new Date(w.date).toLocaleDateString([], { month: "short", day: "numeric" }) }),
                      durationLabel && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-0.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 12 }),
                          durationLabel
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        sets,
                        " sets"
                      ] })
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 shrink-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
                    volume.toLocaleString(),
                    " kg"
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 16, className: "text-[#9A9DA3]" })
                ] })
              ]
            }
          ) }, w.id);
        }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: selectedWorkout && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          ...BACKDROP_MOTION_PROPS,
          onClick: () => setSelectedWorkout(null),
          className: "absolute inset-0 bg-black/75"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          ...SHEET_MOTION_PROPS,
          className: "relative w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 max-h-[85vh] overflow-y-auto no-scrollbar pb-[max(env(safe-area-inset-bottom),16px)]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3 mb-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: new Date(selectedWorkout.date).toLocaleDateString([], {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric"
                }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-1", children: "Workout details" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.light();
                      setShareWorkout(selectedWorkout);
                    },
                    "aria-label": "Share workout summary",
                    className: "min-w-[44px] h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] hover:text-[#F2F2F0]",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Share2, { size: 20 })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setSelectedWorkout(null),
                    "aria-label": "Close",
                    className: "min-w-[44px] h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0]",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                  }
                )
              ] })
            ] }),
            (() => {
              const { sets, volume } = getWorkoutSummary(selectedWorkout);
              const durationLabel = formatDuration(selectedWorkout.duration);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-3 divide-x divide-[#26282C] border-y border-[#26282C] py-3 mb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pr-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Exercises" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5", children: selectedWorkout.exercises.length })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Sets" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5", children: sets })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Total volume" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5", children: [
                    volume.toLocaleString(),
                    " kg"
                  ] })
                ] }),
                durationLabel && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "col-span-3 pt-2 text-[0.75rem] text-[#9A9DA3] tabular-nums", children: [
                  "Duration: ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-medium", children: durationLabel })
                ] })
              ] });
            })(),
            selectedWorkout.notes && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-3 pb-3 border-b border-[#26282C] text-[0.8125rem] text-[#9A9DA3] break-words", children: selectedWorkout.notes }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C]", children: selectedWorkout.exercises.map((exLog, i) => {
              const exName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-3 first:pt-0 last:pb-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] mb-1", children: exName }),
                exLog.notes && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] mb-1.5 break-words", children: exLog.notes }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: exLog.sets.map((s, sIdx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums py-0.5",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#9A9DA3]", children: [
                        "Set ",
                        sIdx + 1
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                        typeof s.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: [
                          "RPE ",
                          s.rpe
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#F2F2F0] font-medium", children: [
                          s.weight,
                          " kg × ",
                          s.reps,
                          " reps"
                        ] })
                      ] })
                    ]
                  },
                  sIdx
                )) })
              ] }, `${exLog.exerciseId}-${i}`);
            }) })
          ]
        }
      )
    ] }) }),
    selectedSubMuscleStatus && /* @__PURE__ */ jsxRuntimeExports.jsx(
      MuscleDetailSheet,
      {
        subMuscleStatus: selectedSubMuscleStatus,
        allExercises,
        customAssets,
        disableEscapeClose: Boolean(selectedDetailExercise),
        onClose: () => {
          haptics.light();
          setSelectedSubMuscleId(null);
        },
        onSelectExercise: (exercise) => {
          haptics.medium();
          setSelectedDetailExercise(exercise);
        }
      }
    ),
    selectedDetailExercise && /* @__PURE__ */ jsxRuntimeExports.jsx(
      UnifiedExerciseDetailModal,
      {
        exercise: selectedDetailExercise,
        customMuscleImage: selectedDetailExercise.id !== "lateral-raise" ? ((_a = customAssets[selectedDetailExercise.id]) == null ? void 0 : _a.customAnatomyImage) || selectedDetailExercise.customAnatomyImage : void 0,
        onClose: () => {
          haptics.light();
          setSelectedDetailExercise(null);
        },
        onStartRest: (sec) => {
          haptics.medium();
          startTimer(sec, selectedDetailExercise.name);
        }
      }
    ),
    shareWorkout && /* @__PURE__ */ jsxRuntimeExports.jsx(ShareWorkoutModal, { workout: shareWorkout, onClose: () => setShareWorkout(null) })
  ] });
};
export {
  ProtocolTab
};
