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
  isEstimate?: boolean;
}

/**
 * Reference serving values for fast food-form prefill (USDA FoodData Central / IFCT, Atwater 4/4/9 consistent).
 * Tapping a chip ONLY populates editable form fields — it never saves immediately.
 */
export const QUICK_ADD_TYPICAL_FOODS: readonly QuickAddFoodChip[] = [
  {
    id: 'whey-30g',
    label: 'Whey 30g',
    name: 'Whey (1 scoop)',
    qty: '30g',
    protein: 24,
    calories: 120,
    carbs: 2.5,
    fat: 1.5,
    fibre: 0,
    isEstimate: true,
  },
  {
    id: 'egg-1',
    label: 'Egg (1 large, ~50g)',
    name: 'Whole Egg (~50g)',
    qty: '1 piece',
    protein: 6.3,
    calories: 70,
    carbs: 0.4,
    fat: 4.8,
    fibre: 0,
  },
  {
    id: 'chicken-100g',
    label: 'Chicken 100g cooked',
    name: 'Chicken Breast (cooked)',
    qty: '100g',
    protein: 31,
    calories: 156,
    carbs: 0,
    fat: 3.6,
    fibre: 0,
  },
  {
    id: 'rice-100g-cooked',
    label: 'Rice 100g cooked',
    name: 'White Rice (cooked)',
    qty: '100g',
    protein: 2.7,
    calories: 126,
    carbs: 28,
    fat: 0.3,
    fibre: 0.4,
  },
  {
    id: 'dal-100g',
    label: 'Dal 100g cooked (est.)',
    name: 'Dal / Lentils (cooked)',
    qty: '100g',
    protein: 9,
    calories: 120,
    carbs: 20,
    fat: 0.4,
    fibre: 7.9,
    isEstimate: true,
  },
  {
    id: 'paneer-100g',
    label: 'Paneer 100g (est.)',
    name: 'Paneer (full-fat)',
    qty: '100g',
    protein: 18,
    calories: 273,
    carbs: 3,
    fat: 21,
    fibre: 0,
    isEstimate: true,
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
