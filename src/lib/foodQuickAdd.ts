export interface QuickAddFoodChip {
  id: string;
  label: string;
  name: string;
  qty: string;
  protein: number;
  calories: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
}

/**
 * Typical reference values for fast food-form prefill.
 * Tapping a chip ONLY populates editable form fields — it never saves immediately.
 */
export const QUICK_ADD_TYPICAL_FOODS: readonly QuickAddFoodChip[] = [
  {
    id: 'whey-30g',
    label: 'Whey 30g',
    name: 'Whey',
    qty: '30g',
    protein: 24,
    calories: 120,
  },
  {
    id: 'egg-1',
    label: 'Egg 1',
    name: 'Egg',
    qty: '1 piece',
    protein: 6,
    calories: 70,
  },
  {
    id: 'chicken-100g',
    label: 'Chicken 100g',
    name: 'Chicken',
    qty: '100g',
    protein: 31,
    calories: 165,
  },
  {
    id: 'rice-100g-cooked',
    label: 'Rice 100g cooked',
    name: 'Rice (cooked)',
    qty: '100g',
    protein: 2.7,
    calories: 130,
    carbs: 28,
  },
  {
    id: 'dal-100g',
    label: 'Dal 100g',
    name: 'Dal',
    qty: '100g',
    protein: 9,
    calories: 116,
    carbs: 20,
  },
  {
    id: 'paneer-100g',
    label: 'Paneer 100g',
    name: 'Paneer',
    qty: '100g',
    protein: 18,
    calories: 265,
    fat: 20,
  },
];

export interface EditableFoodDraft {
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
}

export function buildQuickAddFoodDraft(chip: QuickAddFoodChip): EditableFoodDraft {
  const baseQtyValue = parseFloat(chip.qty) || 1;
  return {
    name: chip.name,
    qty: chip.qty,
    protein: String(chip.protein),
    calories: String(chip.calories),
    carbs: typeof chip.carbs === 'number' ? String(chip.carbs) : '',
    fat: typeof chip.fat === 'number' ? String(chip.fat) : '',
    fibre: typeof chip.fibre === 'number' ? String(chip.fibre) : '',
    baseProtein: chip.protein,
    baseCalories: chip.calories,
    baseCarbs: chip.carbs,
    baseFat: chip.fat,
    baseFibre: chip.fibre,
    baseQtyValue,
  };
}
