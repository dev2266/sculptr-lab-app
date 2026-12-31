import { EXERCISES, sortExercisesForDay } from './exercises';
import { getAllExercises } from './customExercises';
import { Exercise, SplitDay, SplitPlan } from '../types';

export const SPLIT_PLANS: SplitPlan[] = [
  '4-Day Elite Growth',
  '3-Day Full Body',
  '6-Day PPL',
  '5-Day Bro Split',
];

export const SPLIT_PLAN_LABELS: Record<SplitPlan, string> = {
  '4-Day Elite Growth': '4-Day Growth',
  '3-Day Full Body': '3-Day Full Body',
  '6-Day PPL': '6-Day PPL',
  '5-Day Bro Split': '5-Day Bro Split',
};

export const SPLIT_DAYS: SplitDay[] = [
  'Day 1',
  'Day 2',
  'Day 3',
  'Day 4',
  'Day 5',
  'Day 6',
  'Day 7',
];

export function getTodaySplitDay(date: Date = new Date()): SplitDay {
  const idx = (date.getDay() + 6) % 7;
  return SPLIT_DAYS[idx] || 'Day 1';
}

export function formatSplitDayChipLabel(day: SplitDay): string {
  return day === 'Day 7' ? 'Rest' : day.replace('Day ', 'D');
}

export interface TodayProgramSummary {
  todaySplitDay: SplitDay;
  todayChipLabel: string;
  isRest: boolean;
  focusLabel: string;
  exercises: Exercise[];
}

export function getTodayProgramSummary(
  plan: SplitPlan,
  date: Date = new Date(),
  customSplits: Record<string, string[]> = {}
): TodayProgramSummary {
  const todaySplitDay = getTodaySplitDay(date);
  const isRest = isEffectiveRestDay(plan, todaySplitDay);
  const focusLabel = isRest ? 'Rest day' : getPlanDayFocusLabel(plan, todaySplitDay);
  const exercises = isRest ? [] : getPlanDayExercises(plan, todaySplitDay, 1, customSplits);
  return {
    todaySplitDay,
    todayChipLabel: formatSplitDayChipLabel(todaySplitDay),
    isRest,
    focusLabel,
    exercises,
  };
}

export function isPlanRestDay(plan: SplitPlan, day: SplitDay): boolean {
  if (plan === '4-Day Elite Growth') return day === 'Day 3' || day === 'Day 6' || day === 'Day 7';
  if (plan === '3-Day Full Body') return day === 'Day 2' || day === 'Day 4' || day === 'Day 6' || day === 'Day 7';
  if (plan === '6-Day PPL') return day === 'Day 7';
  if (plan === '5-Day Bro Split') return day === 'Day 6' || day === 'Day 7';
  return false;
}

export function getPlanDayExercises(
  plan: SplitPlan,
  day: SplitDay,
  variant: 1 | 2 | 3 = 1,
  customSplits: Record<string, string[]> = {}
): Exercise[] {
  const variantKey = `${plan}-${day}-${variant}`;
  const legacyKey = `${plan}-${day}`;
  const customIds = customSplits[variantKey] || customSplits[legacyKey];
  if (customIds) {
    const byId = new Map(getAllExercises().map((e) => [e.id, e]));
    return customIds.map((id) => byId.get(id)).filter((e): e is Exercise => Boolean(e));
  }

  const pick = (ids: string[]) => sortExercisesForDay(EXERCISES.filter((e) => ids.includes(e.id)));

  if (plan === '4-Day Elite Growth') {
    switch (day) {
      case 'Day 1':
        if (variant === 1) return pick(['bench-press', 'weighted-pullups', 'overhead-press', 'barbell-rows', 'dips', 'close-grip-bench', 'heavy-barbell-curls']);
        if (variant === 2) return pick(['incline-db-press', 'lat-pulldown', 'db-shrugs', 'single-arm-db-row', 'skullcrushers', 'hammer-curl', 'lateral-raise']);
        return pick(['dips', 'cable-rows', 'face-pulls', 'preacher-curl', 'rope-pushdowns', 'overhead-cable-extension', 'scapular-pushups']);
      case 'Day 2':
        if (variant === 1) return pick(['squat', 'rdl', 'bulgarian-split-squat', 'standing-calf-raise', 'weighted-plank', 'leg-extensions', 'leg-curls']);
        if (variant === 2) return pick(['deadlift', 'hack-squat', 'leg-extensions', 'leg-curls', 'seated-calf-raise', 'hanging-leg-raises', 'glute-bridges']);
        return pick(['hack-squat', 'bulgarian-split-squat', 'leg-curls', 'leg-extensions', 'standing-calf-raise', 'cable-crunch', 'leg-swings']);
      case 'Day 4':
        if (variant === 1) return pick(['incline-db-press', 'lateral-raise', 'single-arm-db-row', 'preacher-curl', 'hammer-curl', 'rope-pushdowns', 'overhead-cable-extension']);
        if (variant === 2) return pick(['cable-flyes-low-to-high', 'face-pulls', 'lat-pulldown', 'barbell-rows', 'skullcrushers', 'heavy-barbell-curls', 'dips']);
        return pick(['bench-press', 'lateral-raise', 'cable-rows', 'hammer-curl', 'rope-pushdowns', 'close-grip-bench', 'preacher-curl']);
      case 'Day 5':
        if (variant === 1) return pick(['leg-extensions', 'leg-curls', 'seated-calf-raise', 'cable-crunch', 'hanging-leg-raises', 'bulgarian-split-squat', 'squat']);
        if (variant === 2) return pick(['bulgarian-split-squat', 'standing-calf-raise', 'weighted-plank', 'squat', 'rdl', 'leg-extensions', 'leg-curls']);
        return pick(['hack-squat', 'leg-extensions', 'leg-curls', 'standing-calf-raise', 'cable-crunch', 'glute-bridges', 'bodyweight-squats']);
      default:
        return [];
    }
  }

  if (plan === '3-Day Full Body') {
    switch (day) {
      case 'Day 1':
        if (variant === 1) return pick(['squat', 'bench-press', 'barbell-rows', 'overhead-press', 'leg-curls', 'face-pulls']);
        if (variant === 2) return pick(['deadlift', 'incline-db-press', 'lat-pulldown', 'lateral-raise', 'leg-extensions', 'skullcrushers']);
        return pick(['bulgarian-split-squat', 'dips', 'single-arm-db-row', 'face-pulls', 'hammer-curl', 'cable-crunch']);
      case 'Day 3':
        if (variant === 1) return pick(['deadlift', 'dips', 'weighted-pullups', 'heavy-barbell-curls', 'standing-calf-raise', 'lateral-raise']);
        if (variant === 2) return pick(['squat', 'bench-press', 'barbell-rows', 'skullcrushers', 'rope-pushdowns', 'leg-curls']);
        return pick(['rdl', 'incline-db-press', 'cable-rows', 'hammer-curl', 'preacher-curl', 'seated-calf-raise']);
      case 'Day 5':
        if (variant === 1) return pick(['squat', 'cable-flyes-low-to-high', 'lateral-raise', 'rope-pushdowns', 'leg-extensions', 'face-pulls']);
        if (variant === 2) return pick(['leg-extensions', 'face-pulls', 'single-arm-db-row', 'overhead-cable-extension', 'preacher-curl', 'hanging-leg-raises']);
        return pick(['leg-curls', 'cable-crunch', 'lat-pulldown', 'preacher-curl', 'skullcrushers', 'lateral-raise']);
      default:
        return [];
    }
  }

  if (plan === '6-Day PPL') {
    switch (day) {
      case 'Day 1':
        if (variant === 1) return pick(['bench-press', 'overhead-press', 'skullcrushers', 'lateral-raise', 'rope-pushdowns', 'dips']);
        if (variant === 2) return pick(['incline-db-press', 'lateral-raise', 'rope-pushdowns', 'overhead-cable-extension', 'bench-press', 'cable-flyes-low-to-high']);
        return pick(['dips', 'bench-press', 'overhead-cable-extension', 'lateral-raise', 'skullcrushers', 'rope-pushdowns']);
      case 'Day 2':
        if (variant === 1) return pick(['weighted-pullups', 'barbell-rows', 'heavy-barbell-curls', 'lat-pulldown', 'face-pulls', 'hammer-curl']);
        if (variant === 2) return pick(['lat-pulldown', 'cable-rows', 'hammer-curl', 'preacher-curl', 'single-arm-db-row', 'band-pull-aparts']);
        return pick(['single-arm-db-row', 'face-pulls', 'preacher-curl', 'lat-pulldown', 'band-pull-aparts', 'heavy-barbell-curls']);
      case 'Day 3':
        if (variant === 1) return pick(['squat', 'rdl', 'standing-calf-raise', 'bulgarian-split-squat', 'leg-extensions', 'leg-curls']);
        if (variant === 2) return pick(['hack-squat', 'leg-curls', 'seated-calf-raise', 'deadlift', 'leg-extensions', 'glute-bridges']);
        return pick(['bulgarian-split-squat', 'leg-extensions', 'standing-calf-raise', 'hack-squat', 'leg-curls', 'leg-swings']);
      case 'Day 4':
        if (variant === 1) return pick(['bench-press', 'lateral-raise', 'rope-pushdowns', 'dips', 'overhead-press', 'skullcrushers']);
        if (variant === 2) return pick(['bench-press', 'overhead-press', 'skullcrushers', 'incline-db-press', 'lateral-raise', 'rope-pushdowns']);
        return pick(['incline-db-press', 'face-pulls', 'overhead-cable-extension', 'dips', 'bench-press', 'lateral-raise']);
      case 'Day 5':
        if (variant === 1) return pick(['lat-pulldown', 'cable-rows', 'face-pulls', 'weighted-pullups', 'barbell-rows', 'heavy-barbell-curls']);
        if (variant === 2) return pick(['weighted-pullups', 'barbell-rows', 'heavy-barbell-curls', 'lat-pulldown', 'cable-rows', 'hammer-curl']);
        return pick(['single-arm-db-row', 'lat-pulldown', 'hammer-curl', 'face-pulls', 'preacher-curl', 'band-pull-aparts']);
      case 'Day 6':
        if (variant === 1) return pick(['hack-squat', 'leg-curls', 'seated-calf-raise', 'squat', 'rdl', 'standing-calf-raise']);
        if (variant === 2) return pick(['squat', 'rdl', 'standing-calf-raise', 'hack-squat', 'leg-curls', 'seated-calf-raise']);
        return pick(['leg-extensions', 'leg-curls', 'seated-calf-raise', 'bulgarian-split-squat', 'standing-calf-raise', 'leg-swings']);
      default:
        return [];
    }
  }

  if (plan === '5-Day Bro Split') {
    switch (day) {
      case 'Day 1':
        if (variant === 1) return pick(['bench-press', 'incline-db-press', 'dips', 'cable-flyes-low-to-high', 'close-grip-bench', 'scapular-pushups']);
        if (variant === 2) return pick(['bench-press', 'incline-db-press', 'dips', 'cable-flyes-low-to-high', 'skullcrushers', 'dynamic-chest-stretch']);
        return pick(['incline-db-press', 'dips', 'cable-flyes-low-to-high', 'close-grip-bench', 'rope-pushdowns', 'scapular-pushups']);
      case 'Day 2':
        if (variant === 1) return pick(['deadlift', 'weighted-pullups', 'barbell-rows', 'cable-rows', 'lat-pulldown', 'single-arm-db-row', 'face-pulls']);
        if (variant === 2) return pick(['barbell-rows', 'lat-pulldown', 'single-arm-db-row', 'face-pulls', 'weighted-pullups', 'hammer-curl']);
        return pick(['weighted-pullups', 'cable-rows', 'hammer-curl', 'preacher-curl', 'lat-pulldown', 'face-pulls']);
      case 'Day 3':
        if (variant === 1) return pick(['overhead-press', 'lateral-raise', 'face-pulls', 'db-shrugs', 'band-pull-aparts', 'scapular-pushups']);
        if (variant === 2) return pick(['overhead-press', 'lateral-raise', 'face-pulls', 'db-shrugs', 'shoulder-dislocates', 'arm-circles']);
        return pick(['overhead-press', 'lateral-raise', 'face-pulls', 'db-shrugs', 'band-pull-aparts', 'scapular-pushups']);
      case 'Day 4':
        if (variant === 1) return pick(['squat', 'rdl', 'leg-extensions', 'standing-calf-raise', 'bulgarian-split-squat', 'leg-curls']);
        if (variant === 2) return pick(['bulgarian-split-squat', 'leg-curls', 'seated-calf-raise', 'weighted-plank', 'squat', 'leg-extensions']);
        return pick(['hack-squat', 'leg-extensions', 'standing-calf-raise', 'cable-crunch', 'rdl', 'leg-curls']);
      case 'Day 5':
        if (variant === 1) return pick(['heavy-barbell-curls', 'skullcrushers', 'preacher-curl', 'rope-pushdowns', 'hammer-curl', 'overhead-cable-extension', 'close-grip-bench']);
        if (variant === 2) return pick(['close-grip-bench', 'skullcrushers', 'rope-pushdowns', 'heavy-barbell-curls', 'preacher-curl', 'hammer-curl']);
        return pick(['preacher-curl', 'overhead-cable-extension', 'hammer-curl', 'rope-pushdowns', 'heavy-barbell-curls', 'close-grip-bench', 'skullcrushers']);
      default:
        return [];
    }
  }

  return [];
}

export function getPlanDayFocusLabel(plan: SplitPlan, day: SplitDay): string {
  if (isPlanRestDay(plan, day)) return 'Rest day';
  if (plan === '4-Day Elite Growth') {
    if (day === 'Day 1' || day === 'Day 4') return 'Upper body';
    return 'Lower body';
  }
  if (plan === '3-Day Full Body') return 'Full body';
  if (plan === '6-Day PPL') {
    if (day === 'Day 1' || day === 'Day 4') return 'Push';
    if (day === 'Day 2' || day === 'Day 5') return 'Pull';
    return 'Legs';
  }
  if (plan === '5-Day Bro Split') {
    if (day === 'Day 1') return 'Chest';
    if (day === 'Day 2') return 'Back';
    if (day === 'Day 3') return 'Shoulders';
    if (day === 'Day 4') return 'Legs';
    if (day === 'Day 5') return 'Arms';
  }
  return 'Training';
}

export function getStoredActivePlan(): SplitPlan {
  try {
    const val = localStorage.getItem('sculptr_active_plan') as SplitPlan | null;
    if (val && SPLIT_PLANS.includes(val)) return val;
  } catch {
    // ignore
  }
  return '4-Day Elite Growth';
}

export function getStoredActiveDay(): SplitDay {
  try {
    const val = localStorage.getItem('sculptr_active_day') as SplitDay | null;
    if (val && SPLIT_DAYS.includes(val)) return val;
  } catch {
    // ignore
  }
  return getTodaySplitDay();
}

export const LOGGED_REST_DAYS_KEY = 'sculptr_logged_rest_days';
export const SPLIT_REST_OVERRIDES_KEY = 'sculptr_split_rest_overrides';

export function toLocalDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLoggedRestDays(): string[] {
  try {
    const raw = localStorage.getItem(LOGGED_REST_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function isDateLoggedRestDay(dateKey: string): boolean {
  return getLoggedRestDays().includes(dateKey);
}

export function setLoggedRestDay(dateKey: string, isRest: boolean): string[] {
  const current = new Set(getLoggedRestDays());
  if (isRest) {
    current.add(dateKey);
  } else {
    current.delete(dateKey);
  }
  const next = Array.from(current).sort();
  try {
    localStorage.setItem(LOGGED_REST_DAYS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sculptr-data-changed', { detail: { scope: 'rest' } }));
  }
  return next;
}

export function getSplitRestOverrides(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(SPLIT_REST_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setSplitDayRestOverride(plan: SplitPlan, day: SplitDay, isRest: boolean): Record<string, boolean> {
  const key = `${plan}-${day}`;
  const next = { ...getSplitRestOverrides(), [key]: isRest };
  try {
    localStorage.setItem(SPLIT_REST_OVERRIDES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sculptr-data-changed', { detail: { scope: 'rest' } }));
  }
  return next;
}

export function isEffectiveRestDay(plan: SplitPlan, day: SplitDay): boolean {
  const overrides = getSplitRestOverrides();
  const key = `${plan}-${day}`;
  if (typeof overrides[key] === 'boolean') {
    return overrides[key];
  }
  return isPlanRestDay(plan, day);
}

