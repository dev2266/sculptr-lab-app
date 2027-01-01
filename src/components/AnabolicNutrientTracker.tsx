import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, X, Search, RefreshCw, SlidersHorizontal, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { healthService } from '../lib/health';
import { dbService } from '../lib/db';
import { cn } from '../lib/utils';
import { WorkoutLog, NutrientEntry, FoodItem, BiologicalSex, ActivityLevel } from '../types';
import { foodDatabase } from '../lib/foodDatabase';
import { haptics } from '../lib/haptics';
import { useToast } from '../contexts/ToastContext';
import { useSettings } from '../contexts/SettingsContext';
import { createLogger } from '../lib/logger';
import { createPortal } from 'react-dom';
import { widgetService } from '../lib/widget';
import { toLocalDateKey } from '../lib/splitTemplates';
import { computeMacroTotals, validateOptionalMacro } from '../lib/validators';
import { UI_TOKENS } from '../lib/uiTokens';
import { ScrollFadeStrip } from './ScrollFadeStrip';
import { BACKDROP_MOTION_PROPS, SHEET_MOTION_PROPS } from '../lib/motion';
import {
  ACTIVITY_MULTIPLIERS,
  DEFAULT_BODY_WEIGHT_KG,
  PROTEIN_GRAMS_PER_KG,
  computeFibreTargetGrams,
  computeMacroTargets,
  computeProfileMacroTargets,
} from '../lib/calculations';
import {
  QUICK_ADD_TYPICAL_FOODS,
  QuickAddFoodChip,
  buildQuickAddFoodDraft,
} from '../lib/foodQuickAdd';

const logger = createLogger('NutrientTracker');
const AMOUNT_UNITS = ['g', 'ml', 'serving', 'scoop', 'oz', 'cup', 'tbsp', 'piece'] as const;
const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const;
type MealOption = (typeof MEAL_OPTIONS)[number];

function getDefaultMealForTime(): MealOption {
  const hour = new Date().getHours();
  if (hour < 11) return 'Breakfast';
  if (hour < 15) return 'Lunch';
  if (hour < 17) return 'Snack';
  if (hour < 22) return 'Dinner';
  return 'Snack';
}

function parseAmountParts(qty: string): { amount: string; unit: string } {
  const trimmed = qty.trim();
  if (!trimmed) return { amount: '', unit: 'g' };
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return { amount: '', unit: 'g' };
  const rawUnit = match[2].trim().toLowerCase();
  const matchedUnit =
    AMOUNT_UNITS.find((u) => u === rawUnit) ||
    (rawUnit.startsWith('serv') ? 'serving' : rawUnit.startsWith('sc') ? 'scoop' : rawUnit || 'g');
  return { amount: match[1], unit: matchedUnit };
}

function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

function formatFoodDateLabel(dateKey: string): string {
  const todayKey = toLocalDateKey(new Date());
  if (dateKey === todayKey) return 'Today';
  if (dateKey === shiftLocalDateKey(todayKey, -1)) return 'Yesterday';
  return parseLocalDateKey(dateKey).toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const AnabolicNutrientTracker: React.FC<{
  velocityTrend: number;
  lastWorkout: WorkoutLog | null;
  compact?: boolean;
}> = ({ velocityTrend, lastWorkout, compact = false }) => {
  const { showToast } = useToast();
  const { settings, updateSettings } = useSettings();
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toLocalDateKey(new Date()));
  const todayKey = toLocalDateKey(new Date());
  const activeDateKey = compact ? todayKey : selectedDateKey;
  const activeDateLabel = formatFoodDateLabel(activeDateKey);
  const [entries, setEntries] = useState<NutrientEntry[]>([]);
  const [customFoods, setCustomFoods] = useState<FoodItem[]>([]);
  const [quickLogTiles, setQuickLogTiles] = useState<string[]>([]);
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<MealOption>(() => getDefaultMealForTime());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingEntryTimestamp, setEditingEntryTimestamp] = useState<number | null>(null);
  const [confirmClearDay, setConfirmClearDay] = useState(false);
  const [isEditingTargets, setIsEditingTargets] = useState(false);
  const [bodyWeightSource, setBodyWeightSource] = useState<{ weight: number; isDefault: boolean }>({
    weight: DEFAULT_BODY_WEIGHT_KG,
    isDefault: true,
  });
  const [targets, setTargets] = useState(() => computeMacroTargets());
  const [targetDraft, setTargetDraft] = useState(() => {
    const initial = computeMacroTargets();
    return {
      calories: String(initial.calories),
      proteinPerKg: String(PROTEIN_GRAMS_PER_KG),
      carbs: String(initial.carbs),
      fat: String(initial.fat),
      fibre: String(initial.fibre),
    };
  });
  const [targetEditMode, setTargetEditMode] = useState<'grams' | 'calories'>('grams');
  const [fibreEditedManually, setFibreEditedManually] = useState(false);
  const [showProfileEstimator, setShowProfileEstimator] = useState(false);
  const [profileSex, setProfileSex] = useState<BiologicalSex>(() => settings?.sex ?? 'male');
  const [profileAge, setProfileAge] = useState<string>(() =>
    typeof settings?.ageYears === 'number' && settings.ageYears > 0 ? String(settings.ageYears) : '28'
  );
  const [profileHeightCm, setProfileHeightCm] = useState<string>(() =>
    typeof settings?.heightCm === 'number' && settings.heightCm > 0 ? String(settings.heightCm) : '175'
  );
  const [profileActivity, setProfileActivity] = useState<ActivityLevel>(
    () => settings?.activityLevel ?? 'moderate'
  );
  const [targetError, setTargetError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [newFood, setNewFood] = useState<{
    name: string;
    qty: string;
    protein: string;
    calories: string;
    carbs: string;
    fat: string;
    fibre: string;
    baseProtein: number;
    baseCalories: number;
    baseCarbs?: number;
    baseFat?: number;
    baseFibre?: number;
    baseQtyValue: number;
  }>({
    name: '',
    qty: '',
    protein: '',
    calories: '',
    carbs: '',
    fat: '',
    fibre: '',
    baseProtein: 0,
    baseCalories: 0,
    baseQtyValue: 1,
  });
  const [suggestions, setSuggestions] = useState<typeof foodDatabase>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedQuickChipId, setSelectedQuickChipId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const saved = await dbService.getNutrientEntries();
    const daySaved = saved
      .filter((e) => {
        if (e.date) return e.date === activeDateKey;
        if (e.timestamp) return toLocalDateKey(new Date(e.timestamp)) === activeDateKey;
        return false;
      })
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    setEntries(daySaved);
    const custom = await dbService.getCustomFoods();
    setCustomFoods(custom);

    const limit = settings?.smartValuesFrequency || 3;
    const tiles = await dbService.getQuickLogTiles('meal', limit);
    setQuickLogTiles(tiles);

    const recovery = await dbService.getRecovery(activeDateKey);
    const fallbackRecovery =
      recovery?.bodyWeightKg && recovery.bodyWeightKg > 0
        ? recovery
        : activeDateKey !== todayKey
        ? await dbService.getRecovery(todayKey)
        : undefined;
    const hasRecoveryWeight = Boolean(fallbackRecovery?.bodyWeightKg && fallbackRecovery.bodyWeightKg > 0);
    const hasSettingsWeight = Boolean(
      typeof settings?.bodyWeightKg === 'number' &&
        Number.isFinite(settings.bodyWeightKg) &&
        settings.bodyWeightKg > 0
    );
    const hasLoggedWeight = hasRecoveryWeight || hasSettingsWeight;
    const weight = hasRecoveryWeight
      ? (fallbackRecovery!.bodyWeightKg as number)
      : hasSettingsWeight
      ? (settings!.bodyWeightKg as number)
      : DEFAULT_BODY_WEIGHT_KG;
    setBodyWeightSource({ weight, isDefault: !hasLoggedWeight });

    setTargets(
      computeMacroTargets({
        bodyWeightKg: weight,
        proteinPerKg: settings?.targetProteinPerKg,
        fatGrams: settings?.targetFatGrams,
        fibreGrams: settings?.targetFibreGrams,
        ...(typeof settings?.targetCarbsGrams === 'number'
          ? { carbsGrams: settings.targetCarbsGrams }
          : typeof settings?.targetCalories === 'number'
          ? { calorieGoal: settings.targetCalories }
          : {}),
      })
    );
  }, [activeDateKey, todayKey, settings]);

  useEffect(() => {
    loadData();
    const onDataChanged = () => {
      loadData();
    };
    window.addEventListener('sculptr-data-changed', onDataChanged);
    return () => window.removeEventListener('sculptr-data-changed', onDataChanged);
  }, [loadData]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const macroTotals = computeMacroTotals(entries);
  const totalProtein = macroTotals.protein;
  const totalCalories = macroTotals.calories;

  useEffect(() => {
    if (activeDateKey !== todayKey) return;
    try {
      localStorage.setItem('nutritionEntries', JSON.stringify(entries));
    } catch (e) {
      logger.error('Failed to save nutrition entries to localStorage', e);
    }
  }, [entries, activeDateKey, todayKey]);

  useEffect(() => {
    const updateWidget = async () => {
      try {
        const proteinProgress = Math.round(Math.min(100, (totalProtein / targets.protein) * 100));
        const statusText = `${proteinProgress}%`;
        let windowText = 'No active window';
        if (lastWorkout) {
          const workoutTime = new Date(lastWorkout.date).getTime();
          const now = Date.now();
          const fourHours = 4 * 60 * 60 * 1000;
          const elapsed = now - workoutTime;
          if (elapsed > 0 && elapsed < fourHours) {
            const remaining = fourHours - elapsed;
            const hours = Math.floor(remaining / (60 * 60 * 1000));
            const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
            windowText = `${hours}h ${minutes}m left`;
          } else if (elapsed >= fourHours) {
            windowText = 'Window closed';
          }
        }
        await widgetService.update(proteinProgress, statusText, windowText);
      } catch (e) {
        logger.error('Failed to update home screen widget', e);
      }
    };

    updateWidget();
    const interval = setInterval(updateWidget, 60000);
    return () => clearInterval(interval);
  }, [totalProtein, targets.protein, lastWorkout]);

  const handleSearchChange = (query: string) => {
    setFormError(null);
    setSearchQuery(query);
    const normalized = query.trim().toLowerCase();
    if (normalized.length > 0) {
      const filteredStatic = foodDatabase.filter((f) => f.name.toLowerCase().includes(normalized));
      const filteredCustom = customFoods.filter((f) => f.name.toLowerCase().includes(normalized));
      setSuggestions([...filteredCustom, ...filteredStatic] as any);
      setShowSearchResults(true);
    } else {
      setSuggestions([]);
      setShowSearchResults(false);
    }
  };

  const selectSuggestion = (food: any) => {
    setFormError(null);
    const baseQtyValue = parseFloat(food.unit) || 1;
    const hasCarbs = typeof food.carbs === 'number' && Number.isFinite(food.carbs);
    const hasFat = typeof food.fat === 'number' && Number.isFinite(food.fat);
    const hasFibre = typeof food.fibre === 'number' && Number.isFinite(food.fibre);
    setNewFood({
      name: food.name,
      qty: food.unit,
      protein: food.protein.toString(),
      calories: food.calories.toString(),
      carbs: hasCarbs ? String(food.carbs) : '',
      fat: hasFat ? String(food.fat) : '',
      fibre: hasFibre ? String(food.fibre) : '',
      baseProtein: food.protein,
      baseCalories: food.calories,
      baseCarbs: hasCarbs ? food.carbs : undefined,
      baseFat: hasFat ? food.fat : undefined,
      baseFibre: hasFibre ? food.fibre : undefined,
      baseQtyValue,
    });
    setSearchQuery('');
    setSuggestions([]);
    setShowSearchResults(false);
  };

  const handleQtyChange = (qty: string) => {
    setFormError(null);
    const trimmed = qty.trim();
    const numericMatch = trimmed.match(/^(\d+(?:\.\d+)?)/);
    const numericQty = numericMatch ? parseFloat(numericMatch[1]) : NaN;
    setNewFood((prev) => {
      if (prev.baseProtein > 0 || prev.baseCalories > 0) {
        if (trimmed === '' || numericQty === 0) {
          return {
            ...prev,
            qty,
            protein: numericQty === 0 ? '0' : '',
            calories: numericQty === 0 ? '0' : '',
            carbs: typeof prev.baseCarbs === 'number' ? (numericQty === 0 ? '0' : '') : prev.carbs,
            fat: typeof prev.baseFat === 'number' ? (numericQty === 0 ? '0' : '') : prev.fat,
            fibre: typeof prev.baseFibre === 'number' ? (numericQty === 0 ? '0' : '') : prev.fibre,
          };
        }
        if (Number.isFinite(numericQty) && numericQty > 0) {
          const multiplier = numericQty / (prev.baseQtyValue || 1);
          return {
            ...prev,
            qty,
            protein: (Math.round(prev.baseProtein * multiplier * 10) / 10).toString(),
            calories: Math.round(prev.baseCalories * multiplier).toString(),
            carbs: typeof prev.baseCarbs === 'number' ? (Math.round(prev.baseCarbs * multiplier * 10) / 10).toString() : prev.carbs,
            fat: typeof prev.baseFat === 'number' ? (Math.round(prev.baseFat * multiplier * 10) / 10).toString() : prev.fat,
            fibre: typeof prev.baseFibre === 'number' ? (Math.round(prev.baseFibre * multiplier * 10) / 10).toString() : prev.fibre,
          };
        }
      }
      return { ...prev, qty };
    });
  };

  const validateDraftEntry = (): { entry?: NutrientEntry; error?: string } => {
    const name = newFood.name.trim().substring(0, 50);
    if (!name) {
      return { error: 'Enter a food name.' };
    }

    const qtyTrimmed = newFood.qty.trim().substring(0, 20) || '1 serving';
    const qtyNumMatch = qtyTrimmed.match(/^([+-]?\d+(?:\.\d+)?)/);
    const qtyNum = qtyNumMatch ? Number(qtyNumMatch[1]) : NaN;
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      return { error: 'Amount must be greater than 0.' };
    }

    const proteinStr = newFood.protein.trim();
    const caloriesStr = newFood.calories.trim();
    const protein = proteinStr === '' ? 0 : Number(proteinStr);
    const calories = caloriesStr === '' ? 0 : Number(caloriesStr);
    if (!Number.isFinite(protein) || !Number.isFinite(calories)) {
      return { error: 'Protein and calories must be valid numbers.' };
    }
    if (protein < 0 || protein > 500) {
      return { error: 'Protein must be between 0 and 500 g.' };
    }
    if (calories < 0 || calories > 5000) {
      return { error: 'Calories must be between 0 and 5000 kcal.' };
    }

    const carbsCheck = validateOptionalMacro(newFood.carbs, 'Carbs', 1500);
    if (carbsCheck.error) return { error: carbsCheck.error };
    const fatCheck = validateOptionalMacro(newFood.fat, 'Fat', 500);
    if (fatCheck.error) return { error: fatCheck.error };
    const fibreCheck = validateOptionalMacro(newFood.fibre, 'Fibre', 300);
    if (fibreCheck.error) return { error: fibreCheck.error };

    if (protein > 0 && calories <= 0) {
      return { error: 'Protein cannot be above 0 when calories are 0.' };
    }
    if (protein <= 0 && calories <= 0) {
      return { error: 'Enter calories or protein greater than 0.' };
    }

    const entry: NutrientEntry = {
      id: editingEntryId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: activeDateKey,
      meal: selectedMeal,
      foodName: name,
      quantity: qtyTrimmed,
      protein: Math.round(protein * 10) / 10,
      calories: Math.round(calories),
      ...(typeof carbsCheck.value === 'number' ? { carbs: carbsCheck.value } : {}),
      ...(typeof fatCheck.value === 'number' ? { fat: fatCheck.value } : {}),
      ...(typeof fibreCheck.value === 'number' ? { fibre: fibreCheck.value } : {}),
      timestamp: editingEntryId && editingEntryTimestamp ? editingEntryTimestamp : Date.now(),
    };
    return { entry };
  };

  const resetDraftFood = () => {
    setNewFood({
      name: '',
      qty: '',
      protein: '',
      calories: '',
      carbs: '',
      fat: '',
      fibre: '',
      baseProtein: 0,
      baseCalories: 0,
      baseQtyValue: 1,
    });
    setSaveToLibrary(false);
    setEditingEntryId(null);
    setEditingEntryTimestamp(null);
    setSearchQuery('');
    setShowSearchResults(false);
    setSuggestions([]);
    setFormError(null);
    setSelectedQuickChipId(null);
  };

  const handleApplyQuickAddChip = (chip: QuickAddFoodChip) => {
    haptics.light();
    setFormError(null);
    setSearchQuery('');
    setSuggestions([]);
    setShowSearchResults(false);
    setSelectedQuickChipId(chip.id);
    // Prefill editable fields only — never save immediately.
    setNewFood(buildQuickAddFoodDraft(chip));
  };

  const startEditingEntry = (entry: NutrientEntry) => {
    haptics.light();
    const numericQty = parseFloat(entry.quantity) || 1;
    setSaveToLibrary(false);
    setSelectedMeal(entry.meal || getDefaultMealForTime());
    setEditingEntryId(entry.id);
    setEditingEntryTimestamp(entry.timestamp || Date.now());
    setNewFood({
      name: entry.foodName,
      qty: entry.quantity || '1 serving',
      protein: String(entry.protein),
      calories: String(entry.calories),
      carbs: typeof entry.carbs === 'number' ? String(entry.carbs) : '',
      fat: typeof entry.fat === 'number' ? String(entry.fat) : '',
      fibre: typeof entry.fibre === 'number' ? String(entry.fibre) : '',
      baseProtein: entry.protein,
      baseCalories: entry.calories,
      baseCarbs: typeof entry.carbs === 'number' ? entry.carbs : undefined,
      baseFat: typeof entry.fat === 'number' ? entry.fat : undefined,
      baseFibre: typeof entry.fibre === 'number' ? entry.fibre : undefined,
      baseQtyValue: numericQty,
    });
    setSearchQuery('');
    setShowSearchResults(false);
    setFormError(null);
    setIsAdding(true);
  };

  const saveDraftAsCustomFood = async (entry: NutrientEntry) => {
    const food: FoodItem = {
      id: Date.now().toString(),
      name: entry.foodName,
      unit: entry.quantity,
      protein: entry.protein,
      calories: entry.calories,
      ...(typeof entry.carbs === 'number' ? { carbs: entry.carbs } : {}),
      ...(typeof entry.fat === 'number' ? { fat: entry.fat } : {}),
      ...(typeof entry.fibre === 'number' ? { fibre: entry.fibre } : {}),
    };
    await dbService.saveCustomFood(food);
    const updatedCustom = await dbService.getCustomFoods();
    setCustomFoods(updatedCustom);
  };

  const draftKcalNum = Number(newFood.calories.trim());
  const draftProteinNum = Number(newFood.protein.trim());
  const hasInvalidZeroCalProtein =
    newFood.protein.trim() !== '' &&
    Number.isFinite(draftProteinNum) &&
    draftProteinNum > 0 &&
    (newFood.calories.trim() === '' || (Number.isFinite(draftKcalNum) && draftKcalNum <= 0));
  const liveMacroWarning = hasInvalidZeroCalProtein
    ? 'Protein cannot be above 0 when calories are 0.'
    : null;
  const isDraftSaveable =
    newFood.name.trim().length > 0 &&
    !hasInvalidZeroCalProtein &&
    ((newFood.calories.trim() !== '' && Number.isFinite(draftKcalNum) && draftKcalNum > 0) ||
      (newFood.protein.trim() !== '' && Number.isFinite(draftProteinNum) && draftProteinNum > 0));
  const amountParts = parseAmountParts(newFood.qty);

  const parseNonNegMacro = (raw: string): number => {
    const trimmed = raw.trim();
    if (!trimmed) return 0;
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? num : 0;
  };
  const liveTotalKcal = Math.round(parseNonNegMacro(newFood.calories));
  const logFoodDateLabel = parseLocalDateKey(activeDateKey).toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const handleFinalize = async () => {
    const draftResult = validateDraftEntry();
    if (draftResult.error || !draftResult.entry) {
      setFormError(draftResult.error || 'Please check your food values.');
      return;
    }

    if (saveToLibrary) {
      await saveDraftAsCustomFood(draftResult.entry);
    }

    await dbService.saveNutrientEntry(draftResult.entry);

    if (editingEntryId) {
      setEntries((prev) => prev.map((e) => (e.id === draftResult.entry!.id ? draftResult.entry! : e)));
      showToast(`Updated ${draftResult.entry.foodName}`, 'success');
    } else {
      setEntries((prev) => [...prev, draftResult.entry!]);
      showToast(`Logged ${draftResult.entry.foodName}`, 'success');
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
      proteinPerKg: String(settings?.targetProteinPerKg ?? PROTEIN_GRAMS_PER_KG),
      carbs: String(targets.carbs),
      fat: String(targets.fat),
      fibre: String(targets.fibre),
    });
    setProfileSex(settings?.sex ?? 'male');
    setProfileAge(
      typeof settings?.ageYears === 'number' && settings.ageYears > 0 ? String(settings.ageYears) : '28'
    );
    setProfileHeightCm(
      typeof settings?.heightCm === 'number' && settings.heightCm > 0 ? String(settings.heightCm) : '175'
    );
    setProfileActivity(settings?.activityLevel ?? 'moderate');
    setShowProfileEstimator(false);
    setFibreEditedManually(typeof settings?.targetFibreGrams === 'number');
    setTargetEditMode('grams');
    setTargetError(null);
    setIsEditingTargets(true);
  };

  const handleApplyProfileEstimate = () => {
    const ageNum = Number(profileAge);
    const heightNum = Number(profileHeightCm);
    if (!Number.isFinite(ageNum) || ageNum < 14 || ageNum > 100) {
      setTargetError('Enter a valid age (14–100 years) to estimate BMR/TDEE.');
      return;
    }
    if (!Number.isFinite(heightNum) || heightNum < 100 || heightNum > 250) {
      setTargetError('Enter a valid height (100–250 cm) to estimate BMR/TDEE.');
      return;
    }
    const protNum = Number(targetDraft.proteinPerKg);
    const estimated = computeProfileMacroTargets({
      sex: profileSex,
      weightKg: bodyWeightSource.weight,
      heightCm: heightNum,
      ageYears: ageNum,
      activityLevel: profileActivity,
      goal: settings?.fitnessGoal,
      proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
    });
    if (!estimated) {
      setTargetError('Could not compute profile estimate from inputs.');
      return;
    }
    setTargetError(null);
    setTargetEditMode('calories');
    setFibreEditedManually(false);
    setTargetDraft({
      calories: String(estimated.calories),
      proteinPerKg: String(
        Math.round((estimated.protein / Math.max(1, bodyWeightSource.weight)) * 10) / 10
      ),
      carbs: String(estimated.carbs),
      fat: String(estimated.fat),
      fibre: String(estimated.fibre),
    });
    haptics.light();
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const cal = Number(targetDraft.calories);
    const protKg = Number(targetDraft.proteinPerKg);
    const carbs = Number(targetDraft.carbs);
    const fat = Number(targetDraft.fat);
    const fibre = Number(targetDraft.fibre);

    if (!Number.isFinite(cal) || cal < 800 || cal > 10000) {
      setTargetError('Calorie target must be between 800 and 10000 kcal.');
      return;
    }
    if (!Number.isFinite(protKg) || protKg < 0.8 || protKg > 4.0) {
      setTargetError('Protein target must be between 0.8 and 4.0 g/kg.');
      return;
    }
    if (!Number.isFinite(carbs) || carbs < 0 || carbs > 1500) {
      setTargetError('Carbs target must be between 0 and 1500 g.');
      return;
    }
    if (!Number.isFinite(fat) || fat < 0 || fat > 500) {
      setTargetError('Fat target must be between 0 and 500 g.');
      return;
    }
    if (!Number.isFinite(fibre) || fibre < 0 || fibre > 200) {
      setTargetError('Fibre target must be between 0 and 200 g.');
      return;
    }

    const roundedRatio = Math.round(protKg * 10) / 10;
    const reconciled = computeMacroTargets({
      bodyWeightKg: bodyWeightSource.weight,
      proteinPerKg: roundedRatio,
      fatGrams: fat,
      fibreGrams: fibre,
      ...(targetEditMode === 'calories' ? { calorieGoal: cal } : { carbsGrams: carbs }),
    });

    const parsedAge = Number(profileAge);
    const parsedHeight = Number(profileHeightCm);
    await updateSettings({
      targetCalories: reconciled.calories,
      targetProteinPerKg: roundedRatio,
      targetCarbsGrams: reconciled.carbs,
      targetFatGrams: reconciled.fat,
      targetFibreGrams: reconciled.fibre,
      ...(showProfileEstimator
        ? {
            sex: profileSex,
            activityLevel: profileActivity,
            ...(Number.isFinite(parsedAge) && parsedAge >= 14 && parsedAge <= 100
              ? { ageYears: Math.round(parsedAge) }
              : {}),
            ...(Number.isFinite(parsedHeight) && parsedHeight >= 100 && parsedHeight <= 250
              ? { heightCm: Math.round(parsedHeight * 10) / 10 }
              : {}),
          }
        : {}),
    });
    setIsEditingTargets(false);
    setTargetError(null);
    haptics.success();
    showToast('Daily macro targets updated', 'success');
  };

  useEffect(() => {
    if (!isAdding) {
      setSuggestions([]);
      setShowSearchResults(false);
      setFormError(null);
      setSearchQuery('');
      setSelectedMeal(getDefaultMealForTime());
    }
  }, [isAdding]);

  const handleHealthSync = async () => {
    setIsSyncing(true);
    haptics.medium();

    try {
      const { hasAll, error } = await healthService.requestPermissions();
      if (!hasAll) {
        showToast(error || 'Health Connect permissions are required to sync.', 'info');
        setIsSyncing(false);
        return;
      }

      const weight = await healthService.getLatestWeight();
      const sleep = await healthService.getLatestSleep();

      if (weight || sleep) {
        const today = toLocalDateKey(new Date());
        const existing = await dbService.getRecovery(today);

        await dbService.saveRecovery({
          date: today,
          proteinGrams: existing?.proteinGrams || 0,
          sleepHours: sleep || existing?.sleepHours || 0,
          bodyWeightKg: weight || existing?.bodyWeightKg || 0,
        });

        haptics.success();
        showToast('Health data synced.', 'success');
      } else {
        showToast('No new health data found for today.', 'info');
      }
    } catch (e: any) {
      const errorMessage = e?.message || String(e);
      if (errorMessage.includes('not installed')) {
        showToast('Health Connect is not installed on this device.', 'error');
      } else if (errorMessage.includes('not supported')) {
        showToast('Health Connect is not supported on this device.', 'error');
      } else {
        showToast('Failed to sync with Health Connect.', 'error');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const proteinPct = Math.round((totalProtein / Math.max(1, targets.protein)) * 100);
  const caloriePct = Math.min(100, Math.round((totalCalories / Math.max(1, targets.calories)) * 100));

  const renderMacroStrip = () => {
    const macroCards = [
      { label: 'Carbs', data: macroTotals.carbs, target: targets.carbs },
      { label: 'Fat', data: macroTotals.fat, target: targets.fat },
      { label: 'Fibre', data: macroTotals.fibre, target: targets.fibre },
    ];
    return (
      <div className="grid grid-cols-3 divide-x divide-white/[0.12] border-t border-white/[0.12] pt-2">
        {macroCards.map((m, idx) => (
          <div key={m.label} className={cn('min-w-0', idx > 0 ? 'pl-2.5' : '', idx < 2 ? 'pr-2.5' : '')}>
            <span className="text-[12px] font-medium text-[#AEB4BD] block">{m.label}</span>
            <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
              {m.data.total === null ? '—' : `${m.data.total}g`}
              <span className="text-[0.75rem] font-normal text-[#AEB4BD]"> / {m.target}g</span>
            </div>
            {m.data.missingCount > 0 && m.data.total !== null && (
              <span className="text-[0.75rem] text-[#AEB4BD] block mt-0.5">
                partial · {m.data.missingCount} missing
              </span>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full relative">
      {compact ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight">
                Daily nutrition
              </h3>
              <p className="text-[12px] text-[#AEB4BD] leading-tight truncate mt-0.5">
                {entries.length > 0
                  ? `${entries.length} logged · ${Math.round(totalCalories)} kcal`
                  : 'No meals logged today'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openTargetEditor}
                aria-label="Edit macro targets"
                className={cn(
                  'w-[36px] h-[36px] min-w-[36px] min-h-[36px] rounded-full glass-lite glass-press text-[#F2F2F0] inline-flex items-center justify-center shrink-0 cursor-pointer',
                  UI_TOKENS.hit36
                )}
              >
                <SlidersHorizontal size={17} className="text-[#E8964F]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  resetDraftFood();
                  setIsAdding(true);
                }}
                className={cn(
                  'h-[36px] min-h-[36px] px-3.5 rounded-full glass-chip glass-press text-[13px] font-semibold text-[#E8964F] hover:text-[#F0A35E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
                  UI_TOKENS.hitY
                )}
              >
                <Plus size={14} />
                Log food
              </button>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-white/[0.14]">
            <div className="grid grid-cols-2 gap-4 items-end">
              {[
                {
                  label: 'Protein',
                  displayValue: `${Math.round(totalProtein).toLocaleString()}g / ${Number(targets.protein).toLocaleString()}g`,
                  pct: Math.min(100, proteinPct),
                },
                {
                  label: 'Calories',
                  displayValue: `${Math.round(totalCalories).toLocaleString('en-GB')} / ${targets.calories.toLocaleString('en-GB')} kcal`,
                  pct: caloriePct,
                },
              ].map((m) => (
                <div key={m.label} className="min-w-0 flex flex-col justify-end">
                  <span className="text-[12px] font-medium text-[#AEB4BD] leading-none block">
                    {m.label}
                  </span>
                  <div className="text-[14px] sm:text-[15px] font-semibold text-[#F2F2F0] tabular-nums leading-tight mt-1.5 whitespace-normal break-words">
                    {m.displayValue}
                  </div>
                  <div className="h-[6px] w-full bg-white/[0.14] rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-[#C87533] rounded-full transition-[width] duration-200" style={{ width: `${m.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/[0.14] items-end">
              {[
                {
                  label: 'Carbs',
                  value: macroTotals.carbs.total === null ? '—' : `${macroTotals.carbs.total}g`,
                  target: `${targets.carbs}g`,
                  pct:
                    macroTotals.carbs.total === null
                      ? 0
                      : Math.min(100, Math.round((macroTotals.carbs.total / Math.max(1, targets.carbs)) * 100)),
                },
                {
                  label: 'Fat',
                  value: macroTotals.fat.total === null ? '—' : `${macroTotals.fat.total}g`,
                  target: `${targets.fat}g`,
                  pct:
                    macroTotals.fat.total === null
                      ? 0
                      : Math.min(100, Math.round((macroTotals.fat.total / Math.max(1, targets.fat)) * 100)),
                },
                {
                  label: 'Fibre',
                  value: macroTotals.fibre.total === null ? '—' : `${macroTotals.fibre.total}g`,
                  target: `${targets.fibre}g`,
                  pct:
                    macroTotals.fibre.total === null
                      ? 0
                      : Math.min(100, Math.round((macroTotals.fibre.total / Math.max(1, targets.fibre)) * 100)),
                },
              ].map((m) => (
                <div key={m.label} className="min-w-0 flex flex-col justify-end">
                  <span className="text-[12px] font-medium text-[#AEB4BD] leading-none block">
                    {m.label}
                  </span>
                  <div className="text-[13px] sm:text-[14px] font-semibold text-[#F2F2F0] tabular-nums leading-tight mt-1.5 whitespace-normal">
                    {m.value}
                    <span className="text-[12px] font-normal text-[#AEB4BD]"> / {m.target}</span>
                  </div>
                  <div className="h-[6px] w-full bg-white/[0.14] rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-[#C87533] rounded-full transition-[width] duration-200" style={{ width: `${m.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {entries.length > 0 && (
            <div className="divide-y divide-white/[0.12] border-t border-white/[0.12]">
              {entries.slice(-3).reverse().map((entry) => (
                <div
                  key={entry.id}
                  className="min-h-[56px] max-h-[64px] py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.9375rem] font-medium text-[#F2F2F0] truncate leading-tight">
                      {entry.foodName}
                    </div>
                    <div className="text-[0.75rem] text-[#AEB4BD] tabular-nums truncate">
                      {entry.quantity} · {entry.calories} kcal
                      {typeof entry.carbs === 'number' ? ` · C ${entry.carbs}g` : ''}
                      {typeof entry.fat === 'number' ? ` · F ${entry.fat}g` : ''}
                      {typeof entry.fibre === 'number' ? ` · Fib ${entry.fibre}g` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[0.8125rem] font-semibold text-[#E8964F] tabular-nums">{entry.protein}g</span>
                    <button
                      type="button"
                      onClick={async () => {
                        haptics.light();
                        await dbService.deleteNutrientEntry(entry.id);
                        setEntries((prev) => prev.filter((e) => e.id !== entry.id));
                        window.dispatchEvent(new CustomEvent('sculptr-data-changed', { detail: { scope: 'nutrition' } }));
                      }}
                      aria-label={`Remove ${entry.foodName}`}
                      className="min-w-[44px] min-h-[44px] rounded-full text-[#AEB4BD] hover:text-[#E8964F] flex items-center justify-center cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Food tracking</h3>
              <p className="text-[0.75rem] text-[#AEB4BD] truncate">
                {bodyWeightSource.isDefault
                  ? 'No body weight logged · default protein target'
                  : `Protein target based on ${bodyWeightSource.weight} kg`}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={openTargetEditor}
                className={cn(UI_TOKENS.chip, 'text-[#F2F2F0]')}
              >
                <SlidersHorizontal size={14} className="text-[#E8964F]" />
                Targets
              </button>
              <button
                type="button"
                onClick={handleHealthSync}
                disabled={isSyncing}
                aria-label="Sync health"
                className={UI_TOKENS.iconCircleNested}
              >
                <RefreshCw size={18} className={cn(isSyncing && 'animate-spin')} />
              </button>
            </div>
          </div>

          <div className="h-[48px] px-1 rounded-[16px] glass-lite flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setConfirmClearDay(false);
                setSelectedDateKey((prev) => shiftLocalDateKey(prev, -1));
              }}
              aria-label="Previous day"
              className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#AEB4BD] hover:text-[#F2F2F0] cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedDateKey !== todayKey) {
                  haptics.light();
                  setConfirmClearDay(false);
                  setSelectedDateKey(todayKey);
                }
              }}
              aria-label={selectedDateKey === todayKey ? 'Viewing today' : 'Jump to today'}
              className="min-h-[44px] px-2 text-[0.9375rem] font-semibold text-[#F2F2F0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{activeDateLabel}</span>
              {selectedDateKey !== todayKey && (
                <span className="text-[0.75rem] font-medium text-[#E8964F]">· Today</span>
              )}
            </button>
            <button
              type="button"
              disabled={selectedDateKey >= todayKey}
              onClick={() => {
                haptics.light();
                setConfirmClearDay(false);
                setSelectedDateKey((prev) => {
                  const next = shiftLocalDateKey(prev, 1);
                  return next <= todayKey ? next : prev;
                });
              }}
              aria-label="Next day"
              className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#AEB4BD] hover:text-[#F2F2F0] disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.12] border-t border-white/[0.12]">
            <div className="py-2.5 sm:py-0 sm:pt-2.5 sm:pr-3">
              <div className="flex justify-between text-[12px] text-[#AEB4BD] mb-1.5">
                <span>Protein</span>
                <span className="text-[15px] font-semibold text-[#F2F2F0] tabular-nums">
                  {Math.round(totalProtein).toLocaleString()}g / {Number(targets.protein).toLocaleString()}g
                </span>
              </div>
              <div className="h-[6px] w-full bg-white/[0.12] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C87533] rounded-full transition-[width] duration-200"
                  style={{ width: `${Math.min(100, proteinPct)}%` }}
                />
              </div>
            </div>

            <div className="py-2.5 sm:py-0 sm:pt-2.5 sm:pl-3">
              <div className="flex justify-between text-[12px] text-[#AEB4BD] mb-1.5">
                <span>Calories</span>
                <span className="text-[15px] font-semibold text-[#F2F2F0] tabular-nums">
                  {Math.round(totalCalories).toLocaleString()} / {Number(targets.calories).toLocaleString()} kcal
                </span>
              </div>
              <div className="h-[6px] w-full bg-white/[0.12] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C87533] rounded-full transition-[width] duration-200"
                  style={{ width: `${caloriePct}%` }}
                />
              </div>
            </div>
          </div>

          {renderMacroStrip()}

          {quickLogTiles.length > 0 && (
            <div className="space-y-1.5 border-t border-white/[0.12] pt-2.5">
              <div className="text-[0.75rem] font-medium text-[#AEB4BD]">Quick add</div>
              <ScrollFadeStrip scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
                {quickLogTiles.map((foodName) => {
                  const food: Partial<FoodItem> | undefined =
                    customFoods.find((f) => f.name === foodName) ||
                    foodDatabase.find((f) => f.name === foodName);
                  if (!food) return null;
                  return (
                    <button
                      key={foodName}
                      type="button"
                      onClick={async () => {
                        haptics.medium();
                        const entry: NutrientEntry = {
                          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          date: activeDateKey,
                          foodName,
                          quantity: food.unit || '1 serving',
                          protein: food.protein ?? 0,
                          calories: food.calories ?? 0,
                          ...(typeof food.carbs === 'number' ? { carbs: food.carbs } : {}),
                          ...(typeof food.fat === 'number' ? { fat: food.fat } : {}),
                          ...(typeof food.fibre === 'number' ? { fibre: food.fibre } : {}),
                          timestamp: Date.now(),
                        };
                        await dbService.saveNutrientEntry(entry);
                        setEntries((prev) => [...prev, entry]);
                        showToast(`Logged ${foodName}`, 'success');
                        loadData();
                      }}
                      className={cn(
                        'shrink-0 whitespace-nowrap min-h-[40px] h-[40px] px-3.5 rounded-full glass-chip glass-press text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5 snap-start cursor-pointer',
                        UI_TOKENS.hitY
                      )}
                    >
                      <Plus size={13} className="text-[#E8964F]" />
                      {foodName}
                    </button>
                  );
                })}
              </ScrollFadeStrip>
            </div>
          )}

          <div className="space-y-2 border-t border-white/[0.12] pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.75rem] font-medium text-[#AEB4BD]">
                {activeDateLabel}&apos;s food ({entries.length})
              </span>
              {entries.length > 0 && !confirmClearDay && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setConfirmClearDay(true);
                  }}
                  className="min-h-[44px] min-w-[44px] px-2 text-[0.75rem] font-medium text-[#E8964F] cursor-pointer"
                >
                  Clear day
                </button>
              )}
            </div>

            {confirmClearDay && (
              <div className="flex items-center justify-between gap-2 p-3 rounded-[16px] glass-dense border-[#E8964F]/55">
                <span className="text-[0.8125rem] text-[#E8964F]">Clear {activeDateLabel.toLowerCase()}&apos;s entries?</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmClearDay(false)}
                    className={cn(UI_TOKENS.secondaryBtnNested, 'px-3')}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      haptics.medium();
                      await dbService.clearNutrientEntriesForDate(activeDateKey);
                      setEntries([]);
                      setConfirmClearDay(false);
                      showToast(`Cleared ${activeDateLabel.toLowerCase()}'s entries`, 'info');
                    }}
                    className={cn(UI_TOKENS.primaryBtn, 'px-3')}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="divide-y divide-white/[0.12] max-h-[280px] overflow-y-auto no-scrollbar">
              {entries.length === 0 ? (
                <div className="py-4 text-center text-[0.8125rem] text-[#AEB4BD]">
                  No meals logged for {activeDateLabel.toLowerCase()}.
                </div>
              ) : (
                entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="min-h-[56px] max-h-[64px] py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate">
                        {entry.foodName}
                      </div>
                      <div className="text-[0.75rem] text-[#AEB4BD] tabular-nums truncate leading-tight mt-0.5">
                        {entry.quantity} · {entry.calories} kcal
                        {typeof entry.carbs === 'number' ? ` · C ${entry.carbs}g` : ''}
                        {typeof entry.fat === 'number' ? ` · F ${entry.fat}g` : ''}
                        {typeof entry.fibre === 'number' ? ` · Fib ${entry.fibre}g` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <span className="text-[0.8125rem] font-semibold text-[#E8964F] tabular-nums mr-1">
                        {entry.protein}g
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditingEntry(entry)}
                        aria-label={`Edit ${entry.foodName}`}
                        className="w-[44px] h-[44px] rounded-full text-[#AEB4BD] hover:text-[#F2F2F0] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          haptics.light();
                          await dbService.deleteNutrientEntry(entry.id);
                          setEntries((prev) => prev.filter((e) => e.id !== entry.id));
                        }}
                        aria-label={`Remove ${entry.foodName}`}
                        className="w-[44px] h-[44px] rounded-full text-[#AEB4BD] hover:text-[#E8964F] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.medium();
              resetDraftFood();
              setIsAdding(true);
            }}
            className={cn(UI_TOKENS.primaryBtn, 'w-full')}
          >
            <Plus size={16} />
            Log food
          </button>
        </div>
      )}

      {mounted &&
        createPortal(
          <AnimatePresence>
            {isEditingTargets && (
              <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4">
                <motion.div
                  {...BACKDROP_MOTION_PROPS}
                  onClick={() => setIsEditingTargets(false)}
                  className="absolute inset-0 bg-black/75"
                />
                <motion.form
                  {...SHEET_MOTION_PROPS}
                  onSubmit={handleSaveTargets}
                  className={cn(
                    UI_TOKENS.sheet,
                    'relative w-full max-w-sm p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] z-[10000] space-y-3'
                  )}
                >
              <div className={UI_TOKENS.sheetHandle} />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[1.0625rem] font-semibold text-[#F2F2F0]">Macro targets</h3>
                  <p className="text-[0.8125rem] text-[#AEB4BD]">Customise your daily intake targets</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingTargets(false)}
                  aria-label="Close macro targets"
                  className={UI_TOKENS.iconCircleNested}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="target-calories" className="text-[0.75rem] font-medium text-[#AEB4BD]">
                    Calories (kcal)
                  </label>
                  <input
                    id="target-calories"
                    type="number"
                    inputMode="numeric"
                    value={targetDraft.calories}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetEditMode('calories');
                      const calNum = Number(val);
                      const protNum = Number(targetDraft.proteinPerKg);
                      const fatNum = Number(targetDraft.fat);
                      if (val.trim() !== '' && Number.isFinite(calNum) && calNum > 0) {
                        const preview = computeMacroTargets({
                          bodyWeightKg: bodyWeightSource.weight,
                          proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
                          fatGrams: Number.isFinite(fatNum) && fatNum >= 0 ? fatNum : targets.fat,
                          calorieGoal: calNum,
                        });
                        setTargetDraft({
                          ...targetDraft,
                          calories: val,
                          carbs: String(preview.carbs),
                          ...(fibreEditedManually ? {} : { fibre: String(computeFibreTargetGrams(preview.calories)) }),
                        });
                      } else {
                        setTargetDraft({ ...targetDraft, calories: val });
                      }
                    }}
                    className={cn(UI_TOKENS.inputOpaque, 'w-full font-semibold tabular-nums')}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="target-protein-kg" className="text-[0.75rem] font-medium text-[#AEB4BD]">
                    Protein (g/kg)
                  </label>
                  <input
                    id="target-protein-kg"
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    value={targetDraft.proteinPerKg}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetEditMode('grams');
                      const protNum = Number(val);
                      const carbsNum = Number(targetDraft.carbs);
                      const fatNum = Number(targetDraft.fat);
                      if (val.trim() !== '' && Number.isFinite(protNum) && protNum > 0) {
                        const preview = computeMacroTargets({
                          bodyWeightKg: bodyWeightSource.weight,
                          proteinPerKg: protNum,
                          carbsGrams: Number.isFinite(carbsNum) && carbsNum >= 0 ? carbsNum : targets.carbs,
                          fatGrams: Number.isFinite(fatNum) && fatNum >= 0 ? fatNum : targets.fat,
                        });
                        setTargetDraft({
                          ...targetDraft,
                          proteinPerKg: val,
                          calories: String(preview.calories),
                          ...(fibreEditedManually ? {} : { fibre: String(computeFibreTargetGrams(preview.calories)) }),
                        });
                      } else {
                        setTargetDraft({ ...targetDraft, proteinPerKg: val });
                      }
                    }}
                    className={cn(UI_TOKENS.inputOpaque, 'w-full font-semibold tabular-nums')}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="target-carbs" className="text-[0.75rem] font-medium text-[#AEB4BD]">
                    Carbs (g)
                  </label>
                  <input
                    id="target-carbs"
                    type="number"
                    inputMode="numeric"
                    value={targetDraft.carbs}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetEditMode('grams');
                      const carbsNum = Number(val);
                      const protNum = Number(targetDraft.proteinPerKg);
                      const fatNum = Number(targetDraft.fat);
                      if (val.trim() !== '' && Number.isFinite(carbsNum) && carbsNum >= 0) {
                        const preview = computeMacroTargets({
                          bodyWeightKg: bodyWeightSource.weight,
                          proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
                          carbsGrams: carbsNum,
                          fatGrams: Number.isFinite(fatNum) && fatNum >= 0 ? fatNum : targets.fat,
                        });
                        setTargetDraft({
                          ...targetDraft,
                          carbs: val,
                          calories: String(preview.calories),
                          ...(fibreEditedManually ? {} : { fibre: String(computeFibreTargetGrams(preview.calories)) }),
                        });
                      } else {
                        setTargetDraft({ ...targetDraft, carbs: val });
                      }
                    }}
                    className={cn(UI_TOKENS.inputOpaque, 'w-full font-semibold tabular-nums')}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="target-fat" className="text-[0.75rem] font-medium text-[#AEB4BD]">
                    Fat (g)
                  </label>
                  <input
                    id="target-fat"
                    type="number"
                    inputMode="numeric"
                    value={targetDraft.fat}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetEditMode('grams');
                      const fatNum = Number(val);
                      const protNum = Number(targetDraft.proteinPerKg);
                      const carbsNum = Number(targetDraft.carbs);
                      if (val.trim() !== '' && Number.isFinite(fatNum) && fatNum >= 0) {
                        const preview = computeMacroTargets({
                          bodyWeightKg: bodyWeightSource.weight,
                          proteinPerKg: Number.isFinite(protNum) && protNum > 0 ? protNum : PROTEIN_GRAMS_PER_KG,
                          carbsGrams: Number.isFinite(carbsNum) && carbsNum >= 0 ? carbsNum : targets.carbs,
                          fatGrams: fatNum,
                        });
                        setTargetDraft({
                          ...targetDraft,
                          fat: val,
                          calories: String(preview.calories),
                          ...(fibreEditedManually ? {} : { fibre: String(computeFibreTargetGrams(preview.calories)) }),
                        });
                      } else {
                        setTargetDraft({ ...targetDraft, fat: val });
                      }
                    }}
                    className={cn(UI_TOKENS.inputOpaque, 'w-full font-semibold tabular-nums')}
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <label htmlFor="target-fibre" className="text-[0.75rem] font-medium text-[#AEB4BD]">
                    Fibre (g) · ~14 g / 1000 kcal
                  </label>
                  <input
                    id="target-fibre"
                    type="number"
                    inputMode="numeric"
                    value={targetDraft.fibre}
                    onChange={(e) => {
                      setFibreEditedManually(true);
                      setTargetDraft({ ...targetDraft, fibre: e.target.value });
                    }}
                    className={cn(UI_TOKENS.inputOpaque, 'w-full font-semibold tabular-nums')}
                  />
                </div>
              </div>

              <div className="rounded-[16px] glass-dense p-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowProfileEstimator((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left text-[0.8125rem] font-medium text-[#F2F2F0] cursor-pointer"
                >
                  <span>Estimate from profile (Mifflin-St Jeor)</span>
                  <ChevronDown
                    size={16}
                    className={cn(
                      'text-[#AEB4BD] transition-transform',
                      showProfileEstimator && 'rotate-180'
                    )}
                  />
                </button>
                {showProfileEstimator && (
                  <div className="space-y-2 pt-1 border-t border-white/[0.12]">
                    <p className="text-[0.75rem] text-[#AEB4BD] tabular-nums">
                      Uses {bodyWeightSource.weight} kg body weight · energy deltas are estimates
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setProfileSex('male')}
                        className={cn(
                          'h-[40px] rounded-[12px] text-[0.8125rem] font-medium cursor-pointer glass-press',
                          profileSex === 'male'
                            ? 'glass-primary-cta'
                            : 'glass-lite text-[#AEB4BD]'
                        )}
                      >
                        Male
                      </button>
                      <button
                        type="button"
                        onClick={() => setProfileSex('female')}
                        className={cn(
                          'h-[40px] rounded-[12px] text-[0.8125rem] font-medium cursor-pointer glass-press',
                          profileSex === 'female'
                            ? 'glass-primary-cta'
                            : 'glass-lite text-[#AEB4BD]'
                        )}
                      >
                        Female
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        aria-label="Age in years"
                        placeholder="Age"
                        value={profileAge}
                        onChange={(e) => setProfileAge(e.target.value)}
                        className="h-[42px] px-2.5 rounded-[12px] glass-input-opaque text-[0.875rem] text-[#F2F2F0] tabular-nums focus:outline-none"
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label="Height in cm"
                        placeholder="Height cm"
                        value={profileHeightCm}
                        onChange={(e) => setProfileHeightCm(e.target.value)}
                        className="h-[42px] px-2.5 rounded-[12px] glass-input-opaque text-[0.875rem] text-[#F2F2F0] tabular-nums focus:outline-none"
                      />
                    </div>
                    <select
                      aria-label="Activity level"
                      value={profileActivity}
                      onChange={(e) => setProfileActivity(e.target.value as ActivityLevel)}
                      className="w-full h-[42px] px-2.5 rounded-[12px] glass-input-opaque text-[0.8125rem] text-[#F2F2F0] focus:outline-none"
                    >
                      {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl === 'very_active'
                            ? 'Very active (×1.9)'
                            : `${lvl.charAt(0).toUpperCase() + lvl.slice(1)} (×${ACTIVITY_MULTIPLIERS[lvl]})`}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleApplyProfileEstimate}
                      className="w-full h-[40px] rounded-[12px] glass-lite glass-press border-[#E8964F]/50 text-[#E8964F] text-[0.8125rem] font-semibold cursor-pointer"
                    >
                      Apply estimate
                    </button>
                  </div>
                )}
              </div>

              <p className="text-[0.75rem] text-[#AEB4BD] leading-snug">
                Target estimates (ISSN 1.4–2.0 g/kg protein · Atwater 4/4/9). Fat floor ≥ 0.5 g/kg recommended unless overridden.
              </p>

              {targetError && (
                <p role="alert" className="text-[0.8125rem] text-[#E8964F]">
                  {targetError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingTargets(false)}
                  className={UI_TOKENS.secondaryBtnNested}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={UI_TOKENS.primaryBtn}
                >
                  Save targets
                </button>
              </div>
                </motion.form>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {mounted &&
        createPortal(
          <AnimatePresence>
            {isAdding && (
              <div className="fixed inset-0 z-[9999] bg-black/70 lg:flex lg:items-center lg:justify-center lg:p-6">
                <motion.div
                  {...SHEET_MOTION_PROPS}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="log-food-sheet-title"
                  className="fixed inset-0 lg:static lg:w-full lg:max-w-[720px] lg:max-h-[88vh] bg-[#0B0C0E]/90 lg:bg-[rgba(22,24,30,0.84)] backdrop-blur-[18px] backdrop-saturate-[150%] rounded-none lg:rounded-[24px] lg:border lg:border-white/[0.16] lg:border-t-white/[0.24] lg:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_48px_rgba(0,0,0,0.5)] [font-family:-apple-system,BlinkMacSystemFont,'SF_Pro_Text',sans-serif] flex flex-col overflow-hidden"
                >
                  <div aria-hidden="true" className="app-ambient-backdrop lg:hidden" />

                  <div className="relative z-10 w-full sm:max-w-lg sm:mx-auto lg:max-w-none flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 lg:px-6 pt-[max(env(safe-area-inset-top),16px)] lg:pt-5 pb-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h1
                          id="log-food-sheet-title"
                          className="text-[1.375rem] font-bold text-[#F2F2F0] leading-tight tracking-[-0.02em]"
                        >
                          Log Food
                        </h1>
                        <p className="mt-0.5 text-[13px] text-[#AEB4BD]">{logFoodDateLabel}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          resetDraftFood();
                          setIsAdding(false);
                        }}
                        aria-label="Close Log Food"
                        className="w-[44px] h-[44px] rounded-full bg-white/[0.08] border border-white/[0.16] text-[#C9CED6] hover:text-[#F2F2F0] hover:bg-white/[0.14] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div className="mt-4 lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start">
                      <div className="min-w-0 space-y-4">
                        {/* Search field */}
                        <div className="h-[48px] rounded-[14px] bg-white/[0.08] border border-white/[0.16] px-3.5 flex items-center gap-2.5 focus-within:border-[#E8964F]/60">
                          <Search size={18} aria-hidden="true" className="text-[#AEB4BD] shrink-0" />
                          <input
                            id="log-food-search"
                            type="text"
                            placeholder="Search food"
                            aria-label="Search food"
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="w-full h-full bg-transparent border-0 outline-none text-[15px] text-[#F2F2F0] placeholder:text-[#9AA1AB] focus:outline-none"
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                setSuggestions([]);
                                setShowSearchResults(false);
                              }}
                              aria-label="Clear search"
                              className="w-[44px] h-[44px] -mr-2 inline-flex items-center justify-center bg-transparent text-[#AEB4BD] hover:text-[#F2F2F0] shrink-0 focus:outline-none cursor-pointer"
                            >
                              <X size={18} />
                            </button>
                          )}
                        </div>

                        {/* Live search results */}
                        {showSearchResults && searchQuery.trim().length > 0 && (
                          <div className={cn(UI_TOKENS.cardLite, 'divide-y divide-white/[0.08] overflow-hidden max-h-[224px] overflow-y-auto no-scrollbar')}>
                            {suggestions.length === 0 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormError(null);
                                  setNewFood((prev) => ({ ...prev, name: searchQuery.trim() }));
                                  setSearchQuery('');
                                  setShowSearchResults(false);
                                }}
                                className="w-full min-h-[56px] px-4 text-left flex items-center justify-between gap-3 bg-transparent hover:bg-white/[0.06] focus:outline-none cursor-pointer"
                              >
                                <span className="text-[15px] text-[#F2F2F0] truncate">
                                  Use &ldquo;{searchQuery.trim()}&rdquo;
                                </span>
                                <span className="text-[13px] text-[#AEB4BD] shrink-0">Custom</span>
                              </button>
                            ) : (
                              suggestions.map((s: any, idx) => (
                                <button
                                  key={`${s.name}-${idx}`}
                                  type="button"
                                  onClick={() => {
                                    haptics.light();
                                    selectSuggestion(s);
                                  }}
                                  className="w-full min-h-[56px] px-4 text-left flex items-center justify-between gap-3 bg-transparent hover:bg-white/[0.06] focus:outline-none cursor-pointer"
                                >
                                  <span className="text-[15px] text-[#F2F2F0] truncate min-w-0">{s.name}</span>
                                  <span className="text-[13px] text-[#C9CED6] tabular-nums shrink-0">
                                    {s.calories} kcal · {s.protein}g{s.isEstimate ? ' · Est.' : ''}
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}

                        {/* Quick-add typical value cards — uniform 2-col grid on mobile & desktop */}
                        <div className="space-y-2.5">
                          <p className="text-[13px] font-normal text-[#AEB4BD] leading-snug">
                            Reference values (USDA / IFCT; est. = variable recipe) — edit before saving
                          </p>
                          <div
                            className="grid grid-cols-2 gap-2.5"
                            role="group"
                            aria-label="Quick add typical foods"
                          >
                            {QUICK_ADD_TYPICAL_FOODS.map((chip) => {
                              const isSelected = selectedQuickChipId === chip.id;
                              return (
                                <button
                                  key={chip.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => handleApplyQuickAddChip(chip)}
                                  className={cn(
                                    'min-h-[68px] p-[14px] rounded-[14px] border glass-press text-left transition-colors flex flex-col justify-between gap-1 w-full cursor-pointer',
                                    isSelected
                                      ? 'border-[#E8964F] bg-[#E8964F]/15 text-[#F2F2F0]'
                                      : 'border-white/[0.14] bg-white/[0.07] hover:bg-white/[0.11] text-[#F2F2F0]'
                                  )}
                                >
                                  <span className="text-[14px] font-semibold leading-tight text-[#F2F2F0]">{chip.label}</span>
                                  <span className="text-[13px] text-[#C9CED6] tabular-nums leading-snug">
                                    {chip.protein}g P · {chip.calories} kcal
                                    {typeof chip.carbs === 'number' ? ` · ${chip.carbs}g C` : ''}
                                    {typeof chip.fat === 'number' ? ` · ${chip.fat}g F` : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Grouped inset list 1: Food name, Meal, Amount + unit */}
                        <div className="rounded-[14px] bg-white/[0.08] border border-white/[0.16] divide-y divide-white/[0.08] overflow-hidden">
                          <div className="h-[54px] px-4 flex items-center justify-between gap-3">
                            <label htmlFor="log-food-name" className="text-[15px] text-[#F2F2F0] shrink-0">
                              Food name
                            </label>
                            <input
                              id="log-food-name"
                              type="text"
                              placeholder="Required"
                              value={newFood.name}
                              onChange={(e) => {
                                setFormError(null);
                                setNewFood({ ...newFood, name: e.target.value });
                              }}
                              className="flex-1 min-w-[110px] h-[48px] text-right bg-transparent border-0 outline-none text-[15px] text-[#F2F2F0] placeholder:text-[#9AA1AB] focus:outline-none"
                            />
                          </div>

                          <div className="h-[54px] px-4 flex items-center justify-between gap-3">
                            <label htmlFor="log-food-meal" className="text-[15px] text-[#F2F2F0] shrink-0">
                              Meal
                            </label>
                            <div className="relative inline-flex items-center justify-end gap-1.5 min-h-[44px]">
                              <span className="text-[15px] text-[#C9CED6] pointer-events-none">{selectedMeal}</span>
                              <ChevronDown size={18} aria-hidden="true" className="text-[#AEB4BD] pointer-events-none shrink-0" />
                              <select
                                id="log-food-meal"
                                aria-label="Meal"
                                value={selectedMeal}
                                onChange={(e) => {
                                  haptics.light();
                                  setSelectedMeal(e.target.value as MealOption);
                                }}
                                className="absolute inset-0 w-full h-full opacity-0 bg-transparent cursor-pointer focus:outline-none"
                              >
                                {MEAL_OPTIONS.map((meal) => (
                                  <option key={meal} value={meal}>
                                    {meal}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="h-[54px] px-4 flex items-center justify-between gap-3">
                            <label htmlFor="log-food-amount" className="text-[15px] text-[#F2F2F0] shrink-0">
                              Amount
                            </label>
                            <div className="flex items-center justify-end gap-2 min-w-0">
                              <input
                                id="log-food-amount"
                                type="text"
                                inputMode="decimal"
                                aria-label="Amount"
                                placeholder="100"
                                value={amountParts.amount}
                                onChange={(e) => {
                                  const nextAmt = e.target.value;
                                  const sep =
                                    amountParts.unit === 'g' || amountParts.unit === 'ml' || amountParts.unit === 'oz'
                                      ? ''
                                      : ' ';
                                  handleQtyChange(nextAmt.trim() ? `${nextAmt}${sep}${amountParts.unit}` : '');
                                }}
                                className="w-[110px] h-[48px] text-right bg-transparent border-0 outline-none text-[15px] tabular-nums text-[#F2F2F0] placeholder:text-[#9AA1AB] focus:outline-none"
                              />
                              <div className="relative inline-flex items-center gap-1 min-h-[44px] shrink-0">
                                <span className="text-[15px] text-[#C9CED6] pointer-events-none">{amountParts.unit}</span>
                                <ChevronDown size={18} aria-hidden="true" className="text-[#AEB4BD] pointer-events-none shrink-0" />
                                <select
                                  id="log-food-unit"
                                  aria-label="Amount unit"
                                  value={amountParts.unit}
                                  onChange={(e) => {
                                    const nextUnit = e.target.value;
                                    const amt = amountParts.amount || '1';
                                    const sep = nextUnit === 'g' || nextUnit === 'ml' || nextUnit === 'oz' ? '' : ' ';
                                    handleQtyChange(`${amt}${sep}${nextUnit}`);
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 bg-transparent cursor-pointer focus:outline-none"
                                >
                                  {!AMOUNT_UNITS.includes(amountParts.unit as any) && (
                                    <option value={amountParts.unit}>{amountParts.unit}</option>
                                  )}
                                  {AMOUNT_UNITS.map((u) => (
                                    <option key={u} value={u}>
                                      {u}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="min-w-0 mt-4 lg:mt-0 space-y-4">
                        <div>
                          <div className="mb-2 px-1 text-[12px] font-medium text-[#C9CED6] uppercase tracking-[0.04em]">
                            Nutrition
                          </div>

                          <div className="rounded-[14px] bg-white/[0.08] border border-white/[0.16] divide-y divide-white/[0.08] overflow-hidden">
                            {[
                              {
                                id: 'log-food-protein',
                                label: 'Protein g',
                                placeholder: '0',
                                value: newFood.protein,
                                onChange: (val: string) => setNewFood({ ...newFood, protein: val }),
                              },
                              {
                                id: 'log-food-calories',
                                label: 'Calories kcal',
                                placeholder: '0',
                                value: newFood.calories,
                                onChange: (val: string) => setNewFood({ ...newFood, calories: val }),
                              },
                              {
                                id: 'log-food-carbs',
                                label: 'Carbs g',
                                placeholder: '—',
                                value: newFood.carbs,
                                onChange: (val: string) => setNewFood({ ...newFood, carbs: val }),
                              },
                              {
                                id: 'log-food-fat',
                                label: 'Fat g',
                                placeholder: '—',
                                value: newFood.fat,
                                onChange: (val: string) => setNewFood({ ...newFood, fat: val }),
                              },
                              {
                                id: 'log-food-fibre',
                                label: 'Fibre g',
                                placeholder: '—',
                                value: newFood.fibre,
                                onChange: (val: string) => setNewFood({ ...newFood, fibre: val }),
                              },
                            ].map((row) => (
                              <div key={row.id} className="h-[54px] px-4 flex items-center justify-between gap-3">
                                <label htmlFor={row.id} className="text-[15px] text-[#F2F2F0] shrink-0">
                                  {row.label}
                                </label>
                                <input
                                  id={row.id}
                                  type="text"
                                  inputMode="decimal"
                                  placeholder={row.placeholder}
                                  value={row.value}
                                  onChange={(e) => {
                                    setFormError(null);
                                    row.onChange(e.target.value);
                                  }}
                                  className="w-[110px] h-[48px] text-right bg-transparent border-0 outline-none text-[15px] tabular-nums text-[#F2F2F0] placeholder:text-[#9AA1AB] focus:outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Save to library row — copper track + white thumb */}
                        <div className="rounded-[14px] bg-white/[0.08] border border-white/[0.16] overflow-hidden">
                          <div className="h-[54px] px-4 flex items-center justify-between gap-3">
                            <label
                              htmlFor="save-to-library-switch"
                              className="text-[15px] text-[#F2F2F0] cursor-pointer select-none truncate"
                            >
                              Save to library
                            </label>
                            <button
                              id="save-to-library-switch"
                              type="button"
                              role="switch"
                              aria-label="Save to library"
                              aria-checked={saveToLibrary}
                              onClick={() => {
                                haptics.light();
                                setSaveToLibrary((prev) => !prev);
                              }}
                              className="min-w-[51px] min-h-[44px] inline-flex items-center justify-end shrink-0 rounded-full bg-transparent cursor-pointer"
                            >
                              <span
                                className={cn(
                                  'w-[51px] h-[31px] rounded-full p-[2px] transition-colors flex items-center',
                                  saveToLibrary ? 'bg-[#E8964F]' : 'bg-white/[0.18]'
                                )}
                              >
                                <span
                                  className={cn(
                                    'w-[27px] h-[27px] rounded-full bg-white shadow-sm transition-transform',
                                    saveToLibrary ? 'translate-x-[20px]' : 'translate-x-0'
                                  )}
                                />
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Summary grouped inset row */}
                        <div className="rounded-[14px] bg-white/[0.08] border border-white/[0.16] h-[54px] px-4 flex items-center justify-between gap-3">
                          <span className="text-[15px] font-medium text-[#E8964F]">Total</span>
                          <span className="text-[17px] font-semibold tabular-nums text-[#E8964F]">
                            {liveTotalKcal} kcal
                          </span>
                        </div>

                        {(formError || liveMacroWarning) && (
                          <p role="alert" className="px-1 text-[13px] text-[#E8964F]">
                            {formError || liveMacroWarning}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Balanced modal footer: Neutral glass Cancel + 48px copper gradient Add/Save */}
                  <div className="relative z-10 shrink-0 px-4 lg:px-6 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] bg-white/[0.04] border-t border-white/[0.12] grid grid-cols-2 gap-3 sm:max-w-lg sm:mx-auto sm:w-full lg:max-w-none">
                    <button
                      type="button"
                      onClick={() => {
                        resetDraftFood();
                        setIsAdding(false);
                      }}
                      className={cn(UI_TOKENS.secondaryBtnNested, 'w-full')}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!isDraftSaveable}
                      aria-disabled={!isDraftSaveable}
                      onClick={handleFinalize}
                      className={cn(
                        'h-[48px] rounded-[14px] text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors w-full',
                        isDraftSaveable
                          ? 'glass-primary-cta glass-press cursor-pointer'
                          : 'glass-disabled-readable bg-white/[0.12] border border-white/[0.18] text-[#C9CED6] cursor-not-allowed'
                      )}
                    >
                      {editingEntryId ? 'Save' : 'Add'}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
