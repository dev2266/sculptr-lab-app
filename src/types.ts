/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type WorkoutType = 'Mechanical Tension' | 'Metabolic Stress';
export type SplitPlan = '4-Day Elite Growth' | '3-Day Full Body' | '6-Day PPL' | '5-Day Bro Split';
export type SplitDay = 'Day 1' | 'Day 2' | 'Day 3' | 'Day 4' | 'Day 5' | 'Day 6' | 'Day 7';

export interface ExerciseCue {
  icon: string;
  text: string;
}

export interface StrengthCurve {
  stretch: number; // 0-100
  mid: number;
  contracted: number;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  muscleHeads?: string[]; // e.g., ['Sternal Head', 'Clavicular Head']
  targetMuscles: string[]; // Legacy support
  description: string;
  formWarning: string;
  type: WorkoutType;
  splitCategory?: 'Upper' | 'Lower' | 'Push' | 'Pull' | 'Legs' | 'Full Body';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  equipment: string;
  cues: ExerciseCue[];
  strengthCurve: StrengthCurve;
  skeletalOverlay?: 'Shoulder Girdle' | 'Spine Alignment' | 'None';
  lastRotated?: string; // ISO Date
  customAnatomyImage?: string; // Base64 or URL
  keywords?: string[];
  tags?: string[];
  synonyms?: string[];
  instructions?: string[];
  isCustom?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface SetLog {
  reps: number;
  weight: number;
  rating?: number; // 1-5 (only set when explicitly logged)
  velocityState: 'High' | 'Medium' | 'Low';
  timestamp: number;
  rpe?: number; // 6-10 in 0.5 steps
  isWarmup?: boolean;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName?: string; // Snapshot fallback so history survives custom exercise edits/deletes
  targetWeight: number;
  targetReps: number;
  lastRotated: number; // Timestamp
  sets: SetLog[];
  tempoAdherence?: number; // 0-100 percentage
  tempo?: string;
  supersetGroupId?: string;
  notes?: string;
}

export interface WorkoutLog {
  id: string;
  date: string; // ISO string
  type: WorkoutType;
  name?: string;
  exercises: ExerciseLog[];
  notes?: string;
  readinessScore?: number; // CNS status at time of lift
  duration?: number; // seconds
  calories?: number;
  activeMinutes?: number;
  sessionRPE?: number; // 1-10
  predictedSoreness?: number; // 1-10
  recoveryTimeHours?: number;
}

export interface NutrientEntry {
  id: string;
  date?: string;
  meal?: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  foodName: string;
  quantity: string;
  protein: number;
  calories: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  timestamp: number;
}

export interface FoodItem {
  id: string;
  name: string;
  unit: string;
  protein: number;
  calories: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  isEstimate?: boolean;
}

export interface BodyMeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  waist?: number;
  chest?: number;
  arms?: number;
  thighs?: number;
  neck?: number;
  timestamp: number;
  updatedAt?: number;
}

export type MeasurementSite = 'waist' | 'chest' | 'arms' | 'thighs' | 'neck';

export interface FrequencyLog {
  id: string; // exerciseId or foodName
  type: 'exercise' | 'meal';
  count: number;
  lastUsed: number; // timestamp
}

export interface RecoveryLog {
  date: string;
  proteinGrams: number;
  sleepHours: number;
  bodyWeightKg: number;
}

export type BiologicalSex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export interface UserSettings {
  targetProteinPerKg: number; // default 1.8 g/kg (ISSN exercising range 1.4-2.0 g/kg)
  targetSleepHours: number; // 7 - 9 (CDC/NSF adult guidance)
  targetCalories?: number;
  targetCarbsGrams?: number;
  targetFatGrams?: number;
  targetFibreGrams?: number;
  isEncrypted: boolean;
  hasICloudSync: boolean;
  lastBackupPath?: string;
  activeSplit: string[]; // List of exercise IDs
  customSplits?: Record<string, string[]>; // Plan-Day -> Exercise IDs
  workoutReminders?: boolean;
  reminderDays?: number[]; // 0=Sun..6=Sat
  reminderTime?: string; // HH:MM (24h)
  theme?: 'light' | 'dark' | 'system';
  smartValuesFrequency?: number;
  tempoSignature?: number;
  plateCalculatorEnabled?: boolean;
  fitnessGoal?: 'build_muscle' | 'lose_fat' | 'strength';
  targetDaysPerWeek?: 3 | 4 | 5 | 6;
  bodyWeightKg?: number;
  heightCm?: number;
  ageYears?: number;
  sex?: BiologicalSex;
  activityLevel?: ActivityLevel;
  onboardingProteinTargetGrams?: number;
  onboardingCompletedVersion?: number;
}
