import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTimer, parseValidTimestamp } from '../contexts/TimerContext';
import { WorkoutType, SetLog, SplitPlan, SplitDay, Exercise, WorkoutLog, ExerciseLog } from '../types';
import { EXERCISE_UI, UnifiedExerciseDetailModal } from './ExerciseDetailView';
import { CustomExerciseModal } from './CustomExerciseModal';
import { Reveal, usePrefersReducedMotion } from './Reveal';
import { ScrollFadeStrip } from './ScrollFadeStrip';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';
import {
  ACCORDION_CHEVRON_MS,
  ACCORDION_HEIGHT_MS,
  ACCORDION_OPACITY_MS,
  BACKDROP_MOTION_PROPS,
  MOTION_EASE_CSS,
  SHEET_MOTION_PROPS,
} from '../lib/motion';
import {
  getAllExercises,
  getExerciseById,
  resolveExerciseName,
} from '../lib/customExercises';
import {
  EXERCISE_NOTE_MAX_LENGTH,
  RPE_VALUES,
  WORKOUT_NOTE_MAX_LENGTH,
  getSupersetGroupLabels,
  normalizeRpe,
  normalizeSupersetGroups,
  sanitizeNote,
  shouldTriggerRestTimerForExercise,
} from '../lib/validators';
import {
  Check,
  ChevronDown,
  Plus,
  Minus,
  Search,
  X,
  Clock,
  Calendar,
  Camera,
  Trash2,
  Copy,
  Flame,
  Info,
  RefreshCw,
  Link2,
  Unlink,
  ArrowUp,
  ArrowDown,
  FileText,
} from 'lucide-react';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  haptics,
  TEMPO_OPTIONS,
  TempoCode,
  getExerciseTempo,
  setExerciseTempo,
  readExerciseTempoMap,
} from '../lib/haptics';
import { dbService } from '../lib/db';
import { useToast } from '../contexts/ToastContext';
import { useSettings } from '../contexts/SettingsContext';
import { HistoryOverlay } from './HistoryOverlay';
import { PumpMode } from './PumpMode';
import { WorkoutSummaryPopup } from './WorkoutSummaryPopup';
import { PlateCalculator } from './PlateCalculator';
import {
  ProgressionStateMap,
  evaluateProgressionSuggestion,
  loadProgressionState,
  saveProgressionState,
} from '../lib/habits';
import { getExerciseMediaBadge } from '../lib/exerciseMedia';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import {
  MUSCLE_ZONES,
  MuscleZoneId,
  deriveMuscleStatuses,
  mapExerciseToPrimaryZones,
} from '../lib/muscleStatus';
import {
  computeProteinTargetGrams,
  countLoggedSets,
  filterValidLoggedSets,
  isValidLoggedSet,
} from '../lib/calculations';
import {
  SPLIT_DAYS,
  formatSplitDayChipLabel,
  getPlanDayExercises,
  getPlanDayFocusLabel,
  getStoredActiveDay,
  getStoredActivePlan,
  getTodaySplitDay,
  isEffectiveRestDay,
  isPlanRestDay,
  setSplitDayRestOverride,
  isDateLoggedRestDay,
  setLoggedRestDay,
  toLocalDateKey,
} from '../lib/splitTemplates';
import { getDefaultRestSeconds } from '../lib/exercises';

const PLANS: SplitPlan[] = ['4-Day Elite Growth', '3-Day Full Body', '6-Day PPL', '5-Day Bro Split'];
const PLAN_LABELS: Record<SplitPlan, string> = {
  '4-Day Elite Growth': '4-Day Growth',
  '3-Day Full Body': '3-Day Full Body',
  '6-Day PPL': '6-Day PPL',
  '5-Day Bro Split': '5-Day Bro Split',
};
const IN_PROGRESS_SESSION_KEY = 'sculptr_in_progress_session';
const STALE_ACK_KEY = 'sculptr_stale_session_ack';
const REST_PREFS_KEY = 'sculptr_exercise_rest_prefs';
const SUPERSET_GROUPS_KEY = 'sculptr_superset_groups';
const SESSION_STALE_MS = 3 * 60 * 60 * 1000;
const REST_PRESETS = [30, 60, 90, 120, 150, 180];

interface PersistedSession {
  session: WorkoutLog | null;
  lastActivityAt: number;
  activePlan?: SplitPlan;
  activeDay?: SplitDay;
  activeVariant?: 1 | 2 | 3;
  setRowsDraft?: Record<string, SetRow[]>;
  expandedExerciseIds?: Record<string, boolean>;
  exerciseNotesDrafts?: Record<string, string>;
  workoutNoteDraft?: string;
  customSplitsDraft?: Record<string, string[]>;
  supersetGroupsDraft?: Record<string, Record<string, string>>;
  hasInProgressEdits?: boolean;
}

interface SetRow {
  id: string;
  weight: number;
  reps: number;
  weightInput: string;
  repsInput: string;
  errorMsg?: string;
  prevWeight?: number;
  prevReps?: number;
  isWarmup: boolean;
  done: boolean;
  rpe?: number;
}

function readSupersetGroupsMap(): Record<string, Record<string, string>> {
  try {
    const raw = localStorage.getItem(SUPERSET_GROUPS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function readPersistedSession(): PersistedSession | null {
  try {
    const raw = localStorage.getItem(IN_PROGRESS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const rawSession = parsed.session;
    const session: WorkoutLog | null =
      rawSession && typeof rawSession === 'object' && Array.isArray(rawSession.exercises)
        ? rawSession
        : null;
    const setRowsDraft =
      parsed.setRowsDraft && typeof parsed.setRowsDraft === 'object'
        ? (parsed.setRowsDraft as Record<string, SetRow[]>)
        : undefined;
    const hasDraftRows = Boolean(setRowsDraft && Object.keys(setRowsDraft).length > 0);
    const hasWorkoutNoteDraft =
      typeof parsed.workoutNoteDraft === 'string' && parsed.workoutNoteDraft.trim().length > 0;
    const drafts =
      parsed.exerciseNotesDrafts && typeof parsed.exerciseNotesDrafts === 'object'
        ? (parsed.exerciseNotesDrafts as Record<string, string>)
        : undefined;
    const hasExNoteDrafts = Boolean(drafts && Object.values(drafts).some((n) => typeof n === 'string' && n.trim().length > 0));
    if (!session && !hasDraftRows && !hasWorkoutNoteDraft && !hasExNoteDrafts && !parsed.hasInProgressEdits) {
      return null;
    }
    const lastTs =
      parseValidTimestamp(parsed.lastActivityAt) ??
      (session ? parseValidTimestamp(Date.parse(session.date)) : null);
    return {
      session,
      lastActivityAt: lastTs ?? 0,
      activePlan: parsed.activePlan,
      activeDay: parsed.activeDay,
      activeVariant: parsed.activeVariant === 1 || parsed.activeVariant === 2 || parsed.activeVariant === 3 ? parsed.activeVariant : undefined,
      setRowsDraft,
      expandedExerciseIds:
        parsed.expandedExerciseIds && typeof parsed.expandedExerciseIds === 'object'
          ? (parsed.expandedExerciseIds as Record<string, boolean>)
          : undefined,
      exerciseNotesDrafts: drafts,
      workoutNoteDraft: typeof parsed.workoutNoteDraft === 'string' ? parsed.workoutNoteDraft : undefined,
      customSplitsDraft:
        parsed.customSplitsDraft && typeof parsed.customSplitsDraft === 'object'
          ? (parsed.customSplitsDraft as Record<string, string[]>)
          : undefined,
      supersetGroupsDraft:
        parsed.supersetGroupsDraft && typeof parsed.supersetGroupsDraft === 'object'
          ? (parsed.supersetGroupsDraft as Record<string, Record<string, string>>)
          : undefined,
      hasInProgressEdits: Boolean(parsed.hasInProgressEdits),
    };
  } catch {
    return null;
  }
}

function readRestPrefs(): Record<string, number> {
  try {
    const raw = localStorage.getItem(REST_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function formatRestChip(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatElapsed(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hrs > 0 ? `${hrs}:` : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function isZeroWeightAllowed(exercise: Exercise): boolean {
  if (exercise.category === 'Warmup') return true;
  const eq = exercise.equipment.toLowerCase();
  return (
    eq === 'bodyweight' ||
    eq.includes('band') ||
    eq.includes('pull-up bar') ||
    eq.includes('dip bars') ||
    eq.includes('bodyweight + weight') ||
    eq.includes('weight plate')
  );
}

function getDefaultTargetReps(
  exercise: Exercise,
  fitnessGoal?: 'build_muscle' | 'lose_fat' | 'strength'
): number {
  if (exercise.category === 'Warmup') return 10;
  const eq = exercise.equipment.toLowerCase();
  const isCompoundUpper = [
    'bench-press',
    'incline-db-press',
    'barbell-rows',
    'overhead-press',
    'close-grip-bench',
    'lat-pulldown',
    'cable-rows',
  ].includes(exercise.id);
  const isCompoundLower = [
    'squat',
    'deadlift',
    'rdl',
    'hack-squat',
    'bulgarian-split-squat',
  ].includes(exercise.id);

  if (exercise.id === 'weighted-plank') {
    return 45;
  }
  if (fitnessGoal === 'strength') {
    if (isCompoundLower || isCompoundUpper) return 5;
    if (exercise.id === 'weighted-pullups' || exercise.id === 'dips') return 6;
    if (eq === 'bodyweight' || eq.includes('band')) return 10;
    return 8;
  }
  if (exercise.id === 'weighted-pullups' || exercise.id === 'dips' || exercise.id === 'hanging-leg-raises') {
    return exercise.type === 'Mechanical Tension' ? 8 : 12;
  }
  if (eq === 'bodyweight' || eq.includes('band')) {
    return exercise.type === 'Mechanical Tension' ? 10 : 15;
  }
  if (exercise.id === 'db-shrugs') {
    return 12;
  }
  if (eq.includes('dumbbell')) {
    if (isCompoundLower || isCompoundUpper) return 10;
    return 12;
  }
  if (eq.includes('cable')) {
    return 12;
  }
  if (eq.includes('machine') || eq.includes('ez-bar') || eq.includes('ez bar') || eq.includes('preacher bench')) {
    return 10;
  }
  if (eq.includes('barbell')) {
    if (isCompoundLower || isCompoundUpper) return 8;
    return 10;
  }
  return exercise.type === 'Mechanical Tension' ? 8 : 12;
}

const WARMUP_RAMP_PERCENTS = [0.4, 0.6, 0.8] as const;

function computeWarmupRampWeight(workingWeightKg: number, warmupIdx: number, isBarbell: boolean): number {
  const pct = WARMUP_RAMP_PERCENTS[Math.min(warmupIdx, WARMUP_RAMP_PERCENTS.length - 1)];
  const rounded = Math.round((workingWeightKg * pct) / 2.5) * 2.5;
  const floor = isBarbell ? 20 : 2.5;
  return Math.max(floor, rounded);
}

function isBarbellExercise(exercise: Exercise): boolean {
  const eq = exercise.equipment.toLowerCase();
  return eq.includes('barbell') || eq.includes('ez-bar') || eq.includes('ez bar');
}

function validateSetInputs(
  exercise: Exercise | undefined,
  weightRaw: string,
  repsRaw: string
): { weight: number | null; reps: number | null; error?: string } {
  const wTrim = weightRaw.trim();
  const rTrim = repsRaw.trim();

  const isWarmupCategory = exercise?.category === 'Warmup';
  if (wTrim === '') {
    if (!isWarmupCategory) {
      return { weight: null, reps: null, error: 'Weight is required.' };
    }
  }
  const weightNum = wTrim === '' ? 0 : Number(wTrim);
  if (!Number.isFinite(weightNum) || weightNum < 0) {
    return { weight: null, reps: null, error: 'Enter a valid weight (0 or more).' };
  }
  if (weightNum > 500) {
    return { weight: null, reps: null, error: 'Weight must be 500 kg or less.' };
  }
  const zeroAllowed = exercise ? isZeroWeightAllowed(exercise) : false;
  if (weightNum === 0 && !zeroAllowed) {
    return { weight: null, reps: null, error: 'Weight must be greater than 0 kg.' };
  }

  if (rTrim === '') {
    return { weight: null, reps: null, error: 'Reps are required.' };
  }
  const repsNum = Number(rTrim);
  if (!Number.isFinite(repsNum) || !Number.isInteger(repsNum) || repsNum <= 0 || repsNum > 200) {
    return { weight: null, reps: null, error: 'Reps must be a whole number above 0.' };
  }

  return { weight: Math.round(weightNum * 10) / 10, reps: repsNum };
}

function toTitleCaseFocus(label: string): string {
  return label
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

export const TrainingTab: React.FC = () => {
  const { settings, updateSetting } = useSettings();
  const { showToast } = useToast();
  const {
    startTimer,
    stopTimer,
    timerSourceKey,
    activeExerciseName,
    setIsLoggingActive,
    isWorkoutTimerActive,
    workoutElapsedTime,
    workoutStartTime,
    workoutLastActivity,
    startWorkoutTimer,
    stopWorkoutTimer,
    restoreWorkoutTimer,
    touchWorkoutActivity,
  } = useTimer();

  const [activePlan, setActivePlan] = useState<SplitPlan>(getStoredActivePlan);
  const [activeDay, setActiveDay] = useState<SplitDay>(getStoredActiveDay);
  const todaySplitDay = getTodaySplitDay();
  const [activeVariant, setActiveVariant] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    try {
      localStorage.setItem('sculptr_active_plan', activePlan);
      localStorage.setItem('sculptr_active_day', activeDay);
    } catch {
      // ignore
    }
  }, [activePlan, activeDay]);
  const isReduced = usePrefersReducedMotion();
  const [detailExerciseId, setDetailExerciseId] = useState<string | null>(null);
  const [expandedExerciseIds, setExpandedExerciseIds] = useState<Record<string, boolean>>({});
  const [animatingExerciseIds, setAnimatingExerciseIds] = useState<Record<string, boolean>>({});
  const animTimersRef = useRef<Record<string, number>>({});
  const [workoutsHistory, setWorkoutsHistory] = useState<WorkoutLog[]>([]);
  const [restPopoverExId, setRestPopoverExId] = useState<string | null>(null);
  const [rowMenuKey, setRowMenuKey] = useState<string | null>(null);
  const [plateCalcExId, setPlateCalcExId] = useState<string | null>(null);
  const [activeSetKey, setActiveSetKey] = useState<string | null>(null);
  const setRowContainerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const setWeightInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const setRepsInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const addSetButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const finishButtonRef = useRef<HTMLButtonElement | null>(null);

  const [readinessScore, setReadinessScore] = useState<number | null>(null);
  const [isDeloadRequired, setIsDeloadRequired] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [showStaleSessionPrompt, setShowStaleSessionPrompt] = useState(false);
  const staleSessionAgeMsRef = useRef<number | null>(null);
  const stalePromptAckRef = useRef(false);
  const sessionHydratedRef = useRef(false);
  const [sessionHydrated, setSessionHydrated] = useState(false);
  const [hasInProgressEdits, setHasInProgressEdits] = useState(false);

  const [targets, setTargets] = useState<Record<string, { weight: number; reps: number; lastRotated: number }>>({});
  const [lastPerfMap, setLastPerfMap] = useState<Record<string, SetLog[]>>({});
  const [setRows, setSetRows] = useState<Record<string, SetRow[]>>({});
  const setRowsRef = useRef<Record<string, SetRow[]>>(setRows);
  useEffect(() => {
    setRowsRef.current = setRows;
  }, [setRows]);
  const [restPrefs, setRestPrefs] = useState<Record<string, number>>(readRestPrefs);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showCustomExerciseModal, setShowCustomExerciseModal] = useState(false);
  const [allExercises, setAllExercises] = useState<Exercise[]>(() => getAllExercises());
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [isSupersetSelectMode, setIsSupersetSelectMode] = useState(false);
  const [supersetSelection, setSupersetSelection] = useState<string[]>([]);
  const [supersetGroupsByDay, setSupersetGroupsByDay] = useState<Record<string, Record<string, string>>>(readSupersetGroupsMap);
  const [workoutNote, setWorkoutNote] = useState('');
  const [showWorkoutNoteEditor, setShowWorkoutNoteEditor] = useState(false);
  const [exerciseNotesMap, setExerciseNotesMap] = useState<Record<string, string>>({});
  const [openExerciseNoteIds, setOpenExerciseNoteIds] = useState<Record<string, boolean>>({});
  const [exerciseToDelete, setExerciseToDelete] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showPumpMode, setShowPumpMode] = useState(false);
  const [showSummaryPopup, setShowSummaryPopup] = useState(false);
  const [summarySession, setSummarySession] = useState<WorkoutLog | null>(null);
  const [summaryDuration, setSummaryDuration] = useState(0);
  const [summaryTotalPlannedSets, setSummaryTotalPlannedSets] = useState<number | null>(null);
  const [isSummaryReadOnly, setIsSummaryReadOnly] = useState(false);
  const [lastFinishedSummary, setLastFinishedSummary] = useState<{
    session: WorkoutLog;
    duration: number;
    totalPlannedSets: number | null;
  } | null>(() => {
    try {
      const raw = sessionStorage.getItem('sculptr_last_finished_summary');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.session ? parsed : null;
    } catch {
      return null;
    }
  });
  const [progressionState, setProgressionState] = useState<ProgressionStateMap>(loadProgressionState);
  const [searchQuery, setSearchQuery] = useState('');
  const [customSplits, setCustomSplits] = useState<Record<string, string[]>>({});
  const [currentSession, setCurrentSession] = useState<WorkoutLog | null>(null);
  const [customAssets, setCustomAssets] = useState<Record<string, { customAnatomyImage?: string }>>({});
  const [quickLogTiles, setQuickLogTiles] = useState<string[]>([]);
  const [tempoMap, setTempoMap] = useState<Record<string, TempoCode>>(() => readExerciseTempoMap());
  const [restSyncTick, setRestSyncTick] = useState(0);
  const [freeSessionDays, setFreeSessionDays] = useState<Record<string, boolean>>(() => {
    try {
      const savedDay = localStorage.getItem('sculptr_free_session_day');
      return savedDay ? { [savedDay]: true } : {};
    } catch {
      return {};
    }
  });

  const reloadCustomExercises = useCallback(async () => {
    const customs = await dbService.getCustomExercises();
    setAllExercises(getAllExercises(customs));
  }, []);

  useEffect(() => {
    reloadCustomExercises();
    const syncTempo = () => setTempoMap(readExerciseTempoMap());
    const syncRest = () => {
      setRestSyncTick((t) => t + 1);
      reloadCustomExercises();
    };
    window.addEventListener('sculptr-tempo-changed', syncTempo);
    window.addEventListener('sculptr-data-changed', syncRest);
    return () => {
      window.removeEventListener('sculptr-tempo-changed', syncTempo);
      window.removeEventListener('sculptr-data-changed', syncRest);
    };
  }, [reloadCustomExercises]);

  useEffect(() => {
    setIsLoggingActive(Boolean(detailExerciseId));
  }, [detailExerciseId, setIsLoggingActive]);

  const clearPersistedInProgressSession = useCallback(() => {
    try {
      localStorage.removeItem(IN_PROGRESS_SESSION_KEY);
      sessionStorage.removeItem(STALE_ACK_KEY);
    } catch {
      // ignore
    }
    stalePromptAckRef.current = false;
    staleSessionAgeMsRef.current = null;
    setShowStaleSessionPrompt(false);
  }, []);

  const checkStaleSession = useCallback(() => {
    if (stalePromptAckRef.current) return;
    try {
      if (sessionStorage.getItem(STALE_ACK_KEY) === 'true') {
        stalePromptAckRef.current = true;
        return;
      }
    } catch {
      // ignore
    }

    const persisted = readPersistedSession();
    const timerStart = parseValidTimestamp(localStorage.getItem('sculptr_workout_start_time')) ?? workoutStartTime;
    const timerLast = parseValidTimestamp(localStorage.getItem('sculptr_workout_last_activity')) ?? workoutLastActivity;

    if (!persisted && timerStart === null) return;

    const candidates: number[] = [];
    if (persisted && persisted.lastActivityAt > 0) {
      const valid = parseValidTimestamp(persisted.lastActivityAt);
      if (valid !== null) candidates.push(valid);
    }
    if (timerLast !== null) candidates.push(timerLast);
    if (timerStart !== null && candidates.length === 0) candidates.push(timerStart);
    if (candidates.length === 0) return;

    const refTimestamp = Math.max(...candidates);
    const ageMs = Date.now() - refTimestamp;
    if (Number.isFinite(ageMs) && ageMs > SESSION_STALE_MS) {
      staleSessionAgeMsRef.current = ageMs;
      setShowStaleSessionPrompt(true);
    }
  }, [workoutStartTime, workoutLastActivity]);

  useEffect(() => {
    if (!sessionHydratedRef.current) {
      sessionHydratedRef.current = true;
      const persisted = readPersistedSession();
      if (persisted) {
        if (persisted.activePlan && PLANS.includes(persisted.activePlan)) {
          setActivePlan(persisted.activePlan);
        }
        if (persisted.activeDay && SPLIT_DAYS.includes(persisted.activeDay)) {
          setActiveDay(persisted.activeDay);
        }
        if (persisted.activeVariant) {
          setActiveVariant(persisted.activeVariant);
        }
        if (persisted.customSplitsDraft && Object.keys(persisted.customSplitsDraft).length > 0) {
          setCustomSplits(persisted.customSplitsDraft);
        }
        if (persisted.supersetGroupsDraft && Object.keys(persisted.supersetGroupsDraft).length > 0) {
          setSupersetGroupsByDay(persisted.supersetGroupsDraft);
        }
        if (persisted.expandedExerciseIds) {
          setExpandedExerciseIds(persisted.expandedExerciseIds);
        }
        if (persisted.setRowsDraft && Object.keys(persisted.setRowsDraft).length > 0) {
          setSetRows(persisted.setRowsDraft);
        }
        if (persisted.session) {
          setCurrentSession(persisted.session);
        }
        const restoredWorkoutNote = persisted.workoutNoteDraft ?? persisted.session?.notes ?? '';
        if (restoredWorkoutNote) {
          setWorkoutNote(restoredWorkoutNote);
          setShowWorkoutNoteEditor(true);
        }
        const restoredExNotes: Record<string, string> = { ...(persisted.exerciseNotesDrafts || {}) };
        persisted.session?.exercises.forEach((exLog) => {
          if (exLog.notes) {
            restoredExNotes[exLog.exerciseId] = exLog.notes;
          }
        });
        if (Object.keys(restoredExNotes).length > 0) {
          setExerciseNotesMap(restoredExNotes);
          const openMap: Record<string, boolean> = {};
          Object.keys(restoredExNotes).forEach((id) => {
            if (restoredExNotes[id]?.trim()) openMap[id] = true;
          });
          setOpenExerciseNoteIds(openMap);
        }
        if (persisted.hasInProgressEdits || persisted.session || (persisted.setRowsDraft && Object.keys(persisted.setRowsDraft).length > 0)) {
          setHasInProgressEdits(true);
        }
      }
      setSessionHydrated(true);
    }
    checkStaleSession();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkStaleSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [checkStaleSession]);

  useEffect(() => {
    if (!sessionHydrated) return;
    try {
      const hasNotesDrafts =
        workoutNote.trim().length > 0 ||
        Object.values(exerciseNotesMap).some((n) => n.trim().length > 0);
      const hasDoneOrDraftRows = Object.values(setRows).some((rows) =>
        rows.some(
          (r) =>
            r.done ||
            r.isWarmup ||
            r.rpe !== undefined ||
            r.weightInput.trim() !== '' ||
            r.repsInput.trim() !== ''
        )
      );
      const shouldPersist =
        hasInProgressEdits ||
        isWorkoutTimerActive ||
        Boolean(currentSession && currentSession.exercises.length > 0) ||
        hasDoneOrDraftRows ||
        hasNotesDrafts;

      if (shouldPersist) {
        const persistedSessionObj: WorkoutLog | null = currentSession
          ? {
              ...currentSession,
              notes: workoutNote.trim() ? workoutNote : undefined,
            }
          : null;
        const payload: PersistedSession = {
          session: persistedSessionObj,
          lastActivityAt: Date.now(),
          activePlan,
          activeDay,
          activeVariant,
          setRowsDraft: setRows,
          expandedExerciseIds,
          exerciseNotesDrafts: exerciseNotesMap,
          workoutNoteDraft: workoutNote,
          customSplitsDraft: customSplits,
          supersetGroupsDraft: supersetGroupsByDay,
          hasInProgressEdits: true,
        };
        localStorage.setItem(IN_PROGRESS_SESSION_KEY, JSON.stringify(payload));
      } else {
        localStorage.removeItem(IN_PROGRESS_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [
    sessionHydrated,
    currentSession,
    setRows,
    workoutNote,
    exerciseNotesMap,
    expandedExerciseIds,
    activePlan,
    activeDay,
    activeVariant,
    isWorkoutTimerActive,
    hasInProgressEdits,
    customSplits,
    supersetGroupsByDay,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(SUPERSET_GROUPS_KEY, JSON.stringify(supersetGroupsByDay));
    } catch {
      // ignore
    }
  }, [supersetGroupsByDay]);

  const discardSessionWithUndo = (message: string) => {
    const snapshot = {
      currentSession,
      setRows,
      workoutNote,
      showWorkoutNoteEditor,
      exerciseNotesMap,
      openExerciseNoteIds,
      expandedExerciseIds,
      activePlan,
      activeDay,
      activeVariant,
      hasInProgressEdits,
      wasTimerActive: isWorkoutTimerActive,
      timerStart: workoutStartTime,
      timerLast: workoutLastActivity,
    };

    haptics.warning();
    setHasInProgressEdits(false);
    setActiveSetKey(null);
    setCurrentSession(null);
    setSetRows({});
    setWorkoutNote('');
    setShowWorkoutNoteEditor(false);
    setExerciseNotesMap({});
    setOpenExerciseNoteIds({});
    stopWorkoutTimer();
    stopTimer();
    clearPersistedInProgressSession();

    showToast(message, 'info', 5000, {
      label: 'Undo',
      onAction: () => {
        haptics.success();
        setActivePlan(snapshot.activePlan);
        setActiveDay(snapshot.activeDay);
        setActiveVariant(snapshot.activeVariant);
        setExpandedExerciseIds(snapshot.expandedExerciseIds);
        setCurrentSession(snapshot.currentSession);
        setSetRows(snapshot.setRows);
        setWorkoutNote(snapshot.workoutNote);
        setShowWorkoutNoteEditor(snapshot.showWorkoutNoteEditor);
        setExerciseNotesMap(snapshot.exerciseNotesMap);
        setOpenExerciseNoteIds(snapshot.openExerciseNoteIds);
        setHasInProgressEdits(true);
        if (snapshot.wasTimerActive && snapshot.timerStart) {
          restoreWorkoutTimer(snapshot.timerStart, snapshot.timerLast);
        }
      },
    });
  };

  const handleDiscardStaleSession = () => {
    discardSessionWithUndo('Session discarded. Saved history preserved.');
  };

  const handleDiscardActiveWorkout = () => {
    setShowFinishConfirm(false);
    discardSessionWithUndo('Workout discarded.');
  };

  const handleContinueStaleSession = () => {
    haptics.light();
    stalePromptAckRef.current = true;
    try {
      sessionStorage.setItem(STALE_ACK_KEY, 'true');
    } catch {
      // ignore
    }
    touchWorkoutActivity();
    setHasInProgressEdits(true);
    setShowStaleSessionPrompt(false);
  };

  const loadAssets = useCallback(async () => {
    const assets = await dbService.getAllCustomAssets();
    setCustomAssets(assets);
  }, []);

  const loadQuickLogs = useCallback(async () => {
    const limit = settings?.smartValuesFrequency || 3;
    const tiles = await dbService.getQuickLogTiles('exercise', limit);
    setQuickLogTiles(tiles);
  }, [settings?.smartValuesFrequency]);

  useEffect(() => {
    loadQuickLogs();
    loadAssets();
  }, [loadQuickLogs, loadAssets]);

  useEffect(() => {
    if (settings?.customSplits) {
      setCustomSplits(settings.customSplits);
    }
  }, [settings]);

  useEffect(() => {
    const saveCustomSplits = async () => {
      if (Object.keys(customSplits).length > 0 && settings) {
        if (JSON.stringify(customSplits) !== JSON.stringify(settings.customSplits)) {
          await updateSetting('customSplits', customSplits);
        }
      }
    };
    saveCustomSplits();
  }, [customSplits, settings, updateSetting]);

  // Calculate honest readiness + load past performances for Previous column
  useEffect(() => {
    const loadHistoryAndReadiness = async () => {
      const today = toLocalDateKey(new Date());
      const [recovery, workouts] = await Promise.all([
        dbService.getRecovery(today),
        dbService.getWorkouts(),
      ]);

      const sortedWorkouts = [...workouts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setWorkoutsHistory(sortedWorkouts);
      const perfMap: Record<string, SetLog[]> = {};
      sortedWorkouts.forEach((w) => {
        w.exercises.forEach((exLog) => {
          if (!perfMap[exLog.exerciseId] && countLoggedSets(exLog.sets) > 0) {
            perfMap[exLog.exerciseId] = filterValidLoggedSets(exLog.sets);
          }
        });
      });
      setLastPerfMap(perfMap);

      const hasWeight =
        recovery != null && Number.isFinite(recovery.bodyWeightKg) && recovery.bodyWeightKg > 0;
      const hasSleep = recovery != null && Number.isFinite(recovery.sleepHours) && recovery.sleepHours > 0;
      const hasProteinLogged =
        recovery != null && Number.isFinite(recovery.proteinGrams) && recovery.proteinGrams > 0;
      const loggedSignalsCount = [hasWeight, hasSleep, hasProteinLogged].filter(Boolean).length;
      const hasProtein = hasProteinLogged && hasWeight;

      let weightedSum = 0;
      let totalWeight = 0;
      let deloadNeeded = false;

      if (hasSleep && recovery) {
        const sleepScore = Math.max(0, Math.min(1, recovery.sleepHours / (settings?.targetSleepHours || 8)));
        weightedSum += sleepScore * 40;
        totalWeight += 40;
      }

      if (hasProtein && recovery) {
        const targetProtein = computeProteinTargetGrams(recovery.bodyWeightKg, settings?.targetProteinPerKg);
        if (targetProtein > 0) {
          const proteinScore = Math.max(0, Math.min(1, recovery.proteinGrams / targetProtein));
          weightedSum += proteinScore * 40;
          totalWeight += 40;
        }
      }

      if (workouts.length > 0) {
        const last14Days = workouts.filter(w => (Date.now() - new Date(w.date).getTime()) < (14 * 24 * 60 * 60 * 1000));
        const mechanicalTensionWorkouts = last14Days.filter(w => w.type === 'Mechanical Tension');
        const totalSets = mechanicalTensionWorkouts.reduce(
          (acc, w) => acc + w.exercises.reduce((a, e) => a + countLoggedSets(e.sets), 0),
          0
        );
        const lowVelocitySets = mechanicalTensionWorkouts.reduce(
          (acc, w) =>
            acc +
            w.exercises.reduce(
              (a, e) => a + filterValidLoggedSets(e.sets).filter((s) => s.velocityState === 'Low').length,
              0
            ),
          0
        );

        if (totalSets > 0) {
          const velocityTrend = Math.max(0, Math.min(1, 1 - lowVelocitySets / totalSets));
          weightedSum += velocityTrend * 20;
          totalWeight += 20;
        }

        if (totalSets > 5 && (lowVelocitySets / totalSets) > 0.2) {
          deloadNeeded = true;
        }
      }

      if (loggedSignalsCount < 2 || totalWeight === 0) {
        setReadinessScore(null);
      } else {
        setReadinessScore(Math.max(0, Math.min(100, Math.round((weightedSum / totalWeight) * 100))));
      }
      setIsDeloadRequired(deloadNeeded);
    };

    loadHistoryAndReadiness();
    const onWorkoutsReload = () => {
      loadHistoryAndReadiness();
    };
    window.addEventListener('sculptr-data-changed', onWorkoutsReload);
    return () => window.removeEventListener('sculptr-data-changed', onWorkoutsReload);
  }, [settings]);

  const getWorkoutTypeForDay = useCallback((day: SplitDay): WorkoutType => {
    if (activePlan === '4-Day Elite Growth') {
      return (day === 'Day 1' || day === 'Day 2') ? 'Mechanical Tension' : 'Metabolic Stress';
    }
    if (activePlan === '3-Day Full Body') {
      return (day === 'Day 1' || day === 'Day 3') ? 'Mechanical Tension' : 'Metabolic Stress';
    }
    if (activePlan === '6-Day PPL') {
      return (day === 'Day 1' || day === 'Day 2' || day === 'Day 3') ? 'Mechanical Tension' : 'Metabolic Stress';
    }
    if (activePlan === '5-Day Bro Split') {
      return (day === 'Day 2' || day === 'Day 4') ? 'Mechanical Tension' : 'Metabolic Stress';
    }
    return 'Mechanical Tension';
  }, [activePlan]);

  const getExercisesForDay = useCallback(
    (day: SplitDay): Exercise[] => {
      void allExercises;
      return getPlanDayExercises(activePlan, day, activeVariant, customSplits);
    },
    [activePlan, activeVariant, customSplits, allExercises]
  );

  const isRestDay = useCallback(
    (day: SplitDay) => {
      void restSyncTick;
      return isEffectiveRestDay(activePlan, day);
    },
    [activePlan, restSyncTick]
  );

  const todayDateKey = toLocalDateKey(new Date());
  const todayRestLogged = useMemo(() => {
    void restSyncTick;
    return isDateLoggedRestDay(todayDateKey);
  }, [todayDateKey, restSyncTick]);

  const dayExercises = useMemo(() => getExercisesForDay(activeDay), [getExercisesForDay, activeDay]);
  const currentSplitKey = `${activePlan}-${activeDay}-${activeVariant}`;

  const currentDaySupersetMap = useMemo(() => {
    const rawMap = supersetGroupsByDay[currentSplitKey] || {};
    const ordered = normalizeSupersetGroups(
      dayExercises.map((ex) => ({
        exerciseId: ex.id,
        supersetGroupId: rawMap[ex.id],
      }))
    );
    const cleaned: Record<string, string> = {};
    ordered.forEach((item) => {
      if (item.supersetGroupId) cleaned[item.exerciseId] = item.supersetGroupId;
    });
    return cleaned;
  }, [supersetGroupsByDay, currentSplitKey, dayExercises]);

  const supersetGroupLabels = useMemo(
    () =>
      getSupersetGroupLabels(
        dayExercises.map((ex) => ({ supersetGroupId: currentDaySupersetMap[ex.id] }))
      ),
    [dayExercises, currentDaySupersetMap]
  );

  // Hydrate targets & setRows for active day exercises cleanly
  useEffect(() => {
    let mounted = true;
    const hydrateDayRows = async () => {
      const nextTargets: Record<string, { weight: number; reps: number; lastRotated: number }> = {};
      await Promise.all(
        dayExercises.map(async (ex) => {
          const t = await dbService.getTarget(ex.id);
          if (t) {
            nextTargets[ex.id] = {
              weight: t.targetWeight,
              reps: t.targetReps,
              lastRotated: t.lastRotated,
            };
          }
        })
      );
      if (!mounted) return;
      setTargets(prev => ({ ...prev, ...nextTargets }));

      let pendingWeightsMap: Record<string, { weight?: number; reps?: number }> = {};
      try {
        const pendingRaw = localStorage.getItem('pendingWeights');
        if (pendingRaw) {
          const parsed = JSON.parse(pendingRaw);
          if (Array.isArray(parsed)) {
            parsed.forEach((item: any) => {
              if (item?.exerciseId) {
                const rawW = Number(item.targetWeight);
                const rawR = Number(item.targetReps);
                pendingWeightsMap[item.exerciseId] = {
                  weight: Number.isFinite(rawW) && rawW >= 0 ? rawW : undefined,
                  reps: Number.isFinite(rawR) && rawR > 0 ? rawR : undefined,
                };
              }
            });
          }
          localStorage.removeItem('pendingWeights');
        }
      } catch {
        // ignore
      }

      setSetRows((prev) => {
        const updated = { ...prev };
        dayExercises.forEach((ex) => {
          const prevSets = lastPerfMap[ex.id] || [];
          const existingRows = updated[ex.id];
          const pending = pendingWeightsMap[ex.id];

          if (existingRows && existingRows.length > 0 && !pending) {
            // Preserve all existing / restored / user-entered values; only backfill previous-session ghost metadata
            if (prevSets.length > 0 && existingRows.some((r, idx) => prevSets[idx] && r.prevWeight === undefined)) {
              updated[ex.id] = existingRows.map((r, idx) => {
                const prevSet = prevSets[idx];
                if (!prevSet || r.prevWeight !== undefined) return r;
                return {
                  ...r,
                  prevWeight: prevSet.weight,
                  prevReps: prevSet.reps,
                };
              });
            }
            return;
          }

          const loggedEx = currentSession?.exercises.find((e) => e.exerciseId === ex.id);
          const isWarmupEx = ex.category === 'Warmup';
          const defaultReps = getDefaultTargetReps(ex, settings?.fitnessGoal);
          const defaultCount = isWarmupEx ? 2 : 3;
          const rowCount = Math.max(defaultCount, prevSets.length, loggedEx?.sets.length ?? 0);
          const rows: SetRow[] = [];
          for (let i = 0; i < rowCount; i++) {
            const doneSet = loggedEx?.sets[i];
            const prevSet = prevSets[i];
            if (doneSet) {
              rows.push({
                id: `${ex.id}-row-${i}-${Date.now()}`,
                weight: doneSet.weight,
                reps: doneSet.reps,
                weightInput: isWarmupEx && doneSet.weight === 0 ? '' : String(doneSet.weight),
                repsInput: String(doneSet.reps),
                prevWeight: prevSet?.weight,
                prevReps: prevSet?.reps,
                isWarmup: Boolean(doneSet.isWarmup || isWarmupEx),
                done: true,
                rpe: normalizeRpe(doneSet.rpe),
              });
            } else if (pending && !isWarmupEx) {
              const w = pending.weight ?? 0;
              const r = pending.reps ?? defaultReps;
              rows.push({
                id: `${ex.id}-row-${i}-${Date.now()}`,
                weight: w,
                reps: r,
                weightInput: pending.weight !== undefined ? String(w) : '',
                repsInput: pending.reps !== undefined ? String(r) : '',
                prevWeight: prevSet?.weight,
                prevReps: prevSet?.reps,
                isWarmup: false,
                done: false,
              });
            } else {
              rows.push({
                id: `${ex.id}-row-${i}-${Date.now()}`,
                weight: 0,
                reps: prevSet?.reps ?? defaultReps,
                weightInput: '',
                repsInput: '',
                prevWeight: prevSet?.weight,
                prevReps: prevSet?.reps,
                isWarmup: isWarmupEx,
                done: false,
              });
            }
          }
          updated[ex.id] = rows;
        });
        return updated;
      });
    };

    hydrateDayRows();
    return () => {
      mounted = false;
    };
  }, [dayExercises, lastPerfMap, currentSession, readinessScore, isDeloadRequired, activeDay, getWorkoutTypeForDay, settings?.fitnessGoal]);

  const getExerciseRest = (exerciseId: string): number => {
    if (restPrefs[exerciseId]) return restPrefs[exerciseId];
    const exercise = getExerciseById(exerciseId, allExercises);
    if (!exercise) return 90;
    return getDefaultRestSeconds(exercise);
  };

  const setExerciseRestPref = (exerciseId: string, seconds: number) => {
    const next = { ...restPrefs, [exerciseId]: seconds };
    setRestPrefs(next);
    try {
      localStorage.setItem(REST_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setRestPopoverExId(null);
    haptics.light();
  };

  // Sync a given exercise's completed rows cleanly into currentSession
  const syncExerciseRowsToSession = useCallback(
    (exerciseId: string, updatedRows: SetRow[]) => {
      const exerciseObj = getExerciseById(exerciseId, allExercises);
      const defaultReps = exerciseObj ? getDefaultTargetReps(exerciseObj, settings?.fitnessGoal) : 8;
      const target = targets[exerciseId] || { weight: 0, reps: defaultReps, lastRotated: Date.now() };
      const selectedTempo = getExerciseTempo(exerciseId, settings?.tempoSignature);
      const completedSets: SetLog[] = updatedRows
        .filter(
          (r) =>
            r.done &&
            !r.errorMsg &&
            isValidLoggedSet({ reps: r.repsInput.trim() === '' ? null : r.reps })
        )
        .map((r) => ({
          reps: r.reps,
          weight: Math.max(0, r.weight),
          velocityState: r.reps >= target.reps ? 'Low' : 'High',
          timestamp: Date.now(),
          rpe: normalizeRpe(r.rpe),
          ...(r.isWarmup ? { isWarmup: true } : {}),
        }));

      const noteDraft = sanitizeNote(exerciseNotesMap[exerciseId], EXERCISE_NOTE_MAX_LENGTH);
      const supersetGroupId = currentDaySupersetMap[exerciseId];

      setCurrentSession(prev => {
        const orderIndex = new Map<string, number>(dayExercises.map((d, i) => [d.id, i]));
        const sortByDayOrder = (list: ExerciseLog[]) =>
          [...list].sort((a, b) => (orderIndex.get(a.exerciseId) ?? 999) - (orderIndex.get(b.exerciseId) ?? 999));

        if (!prev) {
          if (completedSets.length === 0) return null;
          return {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            name: `${PLAN_LABELS[activePlan]} · ${formatSplitDayChipLabel(activeDay)}`,
            type: getWorkoutTypeForDay(activeDay),
            notes: sanitizeNote(workoutNote, WORKOUT_NOTE_MAX_LENGTH),
            exercises: [
              {
                exerciseId,
                exerciseName: exerciseObj?.name,
                supersetGroupId,
                notes: noteDraft,
                targetWeight: target.weight,
                targetReps: target.reps,
                lastRotated: target.lastRotated,
                sets: completedSets,
                tempo: selectedTempo,
              },
            ],
            readinessScore: readinessScore ?? undefined,
          };
        }

        const remainingExercises = prev.exercises.filter(e => e.exerciseId !== exerciseId);
        if (completedSets.length > 0) {
          const existing = prev.exercises.find(e => e.exerciseId === exerciseId);
          remainingExercises.push({
            exerciseId,
            exerciseName: exerciseObj?.name ?? existing?.exerciseName,
            supersetGroupId,
            notes: noteDraft,
            targetWeight: existing?.targetWeight ?? target.weight,
            targetReps: existing?.targetReps ?? target.reps,
            lastRotated: existing?.lastRotated ?? target.lastRotated,
            sets: completedSets,
            tempo: selectedTempo,
          });
        }

        if (remainingExercises.length === 0) {
          return null;
        }
        return {
          ...prev,
          name: prev.name || `${PLAN_LABELS[activePlan]} · ${formatSplitDayChipLabel(activeDay)}`,
          notes: sanitizeNote(workoutNote, WORKOUT_NOTE_MAX_LENGTH),
          exercises: sortByDayOrder(remainingExercises),
        };
      });
    },
    [
      targets,
      activePlan,
      activeDay,
      getWorkoutTypeForDay,
      readinessScore,
      settings?.tempoSignature,
      settings?.fitnessGoal,
      tempoMap,
      allExercises,
      exerciseNotesMap,
      currentDaySupersetMap,
      workoutNote,
      dayExercises,
    ]
  );

  const getCopySourceForRow = (
    rows: SetRow[],
    rIdx: number
  ): { weight: number; reps: number; source: 'last-session' | 'previous-set' } | null => {
    const row = rows[rIdx];
    if (!row) return null;
    if (
      typeof row.prevWeight === 'number' &&
      Number.isFinite(row.prevWeight) &&
      typeof row.prevReps === 'number' &&
      Number.isFinite(row.prevReps) &&
      row.prevReps > 0
    ) {
      return { weight: row.prevWeight, reps: row.prevReps, source: 'last-session' };
    }
    if (rIdx > 0) {
      const prevRow = rows[rIdx - 1];
      const wTrim = prevRow.weightInput.trim();
      const rTrim = prevRow.repsInput.trim();
      if (wTrim !== '' && rTrim !== '') {
        const w = Number(wTrim);
        const r = Number(rTrim);
        if (Number.isFinite(w) && w >= 0 && Number.isFinite(r) && r > 0) {
          return {
            weight: Math.round(w * 100) / 100,
            reps: Math.round(r),
            source: 'previous-set',
          };
        }
      }
      if (
        typeof prevRow.prevWeight === 'number' &&
        Number.isFinite(prevRow.prevWeight) &&
        typeof prevRow.prevReps === 'number' &&
        Number.isFinite(prevRow.prevReps) &&
        prevRow.prevReps > 0
      ) {
        return { weight: prevRow.prevWeight, reps: prevRow.prevReps, source: 'last-session' };
      }
    }
    return null;
  };

  const handleRowChange = (exerciseId: string, rowIdx: number, field: 'weight' | 'reps', rawValue: string) => {
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    let wasDoneAndInvalidated = false;
    const sanitizedRaw = field === 'weight' ? rawValue.replace(',', '.') : rawValue;

    const nextRows = (setRows[exerciseId] || []).map((row, i) => {
      if (i !== rowIdx) return row;
      const nextWeightInput = field === 'weight' ? sanitizedRaw : row.weightInput;
      const nextRepsInput = field === 'reps' ? sanitizedRaw : row.repsInput;
      const check = validateSetInputs(exerciseObj, nextWeightInput, nextRepsInput);

      if (check.error) {
        if (row.done) wasDoneAndInvalidated = true;
        return {
          ...row,
          weightInput: nextWeightInput,
          repsInput: nextRepsInput,
          errorMsg: check.error,
          done: false,
        };
      }

      return {
        ...row,
        weightInput: nextWeightInput,
        repsInput: nextRepsInput,
        weight: check.weight!,
        reps: check.reps!,
        errorMsg: undefined,
      };
    });

    setHasInProgressEdits(true);
    setSetRows(prev => ({ ...prev, [exerciseId]: nextRows }));
    if (nextRows[rowIdx]?.done || wasDoneAndInvalidated) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };

  const handleStepWeight = (exerciseId: string, rowIdx: number, delta: number) => {
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const currentRows = setRows[exerciseId] || [];
    const targetRow = currentRows[rowIdx];
    if (!targetRow) return;

    const rawTrim = targetRow.weightInput.trim();
    const parsed = rawTrim !== '' ? Number(rawTrim) : 0;
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const nextWeight = Math.max(0, Math.round((base + delta) * 100) / 100);
    const nextWeightInput = String(nextWeight);

    let wasDoneAndInvalidated = false;
    const nextRows = currentRows.map((row, i) => {
      if (i !== rowIdx) return row;
      const hasRepsEntered = row.repsInput.trim() !== '';
      if (hasRepsEntered || row.done) {
        const check = validateSetInputs(exerciseObj, nextWeightInput, row.repsInput);
        if (check.error) {
          if (row.done) wasDoneAndInvalidated = true;
          return {
            ...row,
            weight: nextWeight,
            weightInput: nextWeightInput,
            errorMsg: check.error,
            done: false,
          };
        }
        return {
          ...row,
          weight: check.weight!,
          weightInput: nextWeightInput,
          errorMsg: undefined,
        };
      }
      return {
        ...row,
        weight: nextWeight,
        weightInput: nextWeightInput,
        errorMsg: undefined,
      };
    });

    haptics.light();
    setHasInProgressEdits(true);
    setActiveSetKey(`${exerciseId}:${targetRow.id}`);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if (nextRows[rowIdx]?.done || wasDoneAndInvalidated) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };

  const handleStepReps = (exerciseId: string, rowIdx: number, delta: number) => {
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const currentRows = setRows[exerciseId] || [];
    const targetRow = currentRows[rowIdx];
    if (!targetRow) return;

    const rawTrim = targetRow.repsInput.trim();
    const parsed = rawTrim !== '' ? Number(rawTrim) : 0;
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const nextReps = Math.min(200, Math.max(1, Math.round(base + delta)));
    const nextRepsInput = String(nextReps);

    let wasDoneAndInvalidated = false;
    const nextRows = currentRows.map((row, i) => {
      if (i !== rowIdx) return row;
      const hasWeightEntered = row.weightInput.trim() !== '';
      if (hasWeightEntered || row.done) {
        const check = validateSetInputs(exerciseObj, row.weightInput, nextRepsInput);
        if (check.error) {
          if (row.done) wasDoneAndInvalidated = true;
          return {
            ...row,
            reps: nextReps,
            repsInput: nextRepsInput,
            errorMsg: check.error,
            done: false,
          };
        }
        return {
          ...row,
          reps: check.reps!,
          repsInput: nextRepsInput,
          errorMsg: undefined,
        };
      }
      return {
        ...row,
        reps: nextReps,
        repsInput: nextRepsInput,
        errorMsg: undefined,
      };
    });

    haptics.light();
    setHasInProgressEdits(true);
    setActiveSetKey(`${exerciseId}:${targetRow.id}`);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if (nextRows[rowIdx]?.done || wasDoneAndInvalidated) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };

  const handleCopyPreviousSet = (exerciseId: string, rowIdx: number) => {
    const currentRows = setRows[exerciseId] || [];
    const targetRow = currentRows[rowIdx];
    if (!targetRow) return;
    const source = getCopySourceForRow(currentRows, rowIdx);
    if (!source) return;

    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const nextWeightInput = String(source.weight);
    const nextRepsInput = String(source.reps);
    const check = validateSetInputs(exerciseObj, nextWeightInput, nextRepsInput);

    const nextRows = currentRows.map((row, i) => {
      if (i !== rowIdx) return row;
      if (check.error) {
        return {
          ...row,
          weight: source.weight,
          reps: source.reps,
          weightInput: nextWeightInput,
          repsInput: nextRepsInput,
          errorMsg: check.error,
          done: false,
        };
      }
      return {
        ...row,
        weight: check.weight!,
        reps: check.reps!,
        weightInput: nextWeightInput,
        repsInput: nextRepsInput,
        errorMsg: undefined,
      };
    });

    haptics.light();
    setHasInProgressEdits(true);
    setActiveSetKey(`${exerciseId}:${targetRow.id}`);
    setSetRows((prev) => ({ ...prev, [exerciseId]: nextRows }));
    if (nextRows[rowIdx]?.done) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };

  const focusNextSetOrFinish = (exerciseId: string, nextRows: SetRow[], completedIdx: number) => {
    const nextIncompleteAfter = nextRows.findIndex((r, idx) => idx > completedIdx && !r.done);
    const nextSequential = completedIdx + 1 < nextRows.length ? completedIdx + 1 : -1;
    const targetIdx = nextIncompleteAfter !== -1 ? nextIncompleteAfter : nextSequential;

    if (targetIdx !== -1 && nextRows[targetIdx]) {
      const nextKey = `${exerciseId}:${nextRows[targetIdx].id}`;
      setActiveSetKey(nextKey);
      requestAnimationFrame(() => {
        setRowContainerRefs.current[nextKey]?.scrollIntoView({
          behavior: isReduced ? 'auto' : 'smooth',
          block: 'nearest',
        });
        setWeightInputRefs.current[nextKey]?.focus();
      });
      return;
    }

    // Last set of this exercise completed: handle gracefully
    setActiveSetKey(null);
    const allWorkoutSetsDone = dayExercises.every((ex) => {
      const exRows = ex.id === exerciseId ? nextRows : setRows[ex.id] || [];
      return exRows.length > 0 && exRows.every((r) => r.done);
    });
    requestAnimationFrame(() => {
      if (allWorkoutSetsDone && finishButtonRef.current) {
        finishButtonRef.current.scrollIntoView({
          behavior: isReduced ? 'auto' : 'smooth',
          block: 'nearest',
        });
        finishButtonRef.current.focus();
      } else if (addSetButtonRefs.current[exerciseId]) {
        addSetButtonRefs.current[exerciseId]?.scrollIntoView({
          behavior: isReduced ? 'auto' : 'smooth',
          block: 'nearest',
        });
        addSetButtonRefs.current[exerciseId]?.focus();
      }
    });
  };

  const handleToggleDone = async (exercise: Exercise, rowIdx: number) => {
    const rows = setRows[exercise.id] || [];
    const targetRow = rows[rowIdx];
    if (!targetRow) return;

    const nextDone = !targetRow.done;
    const rowSourceKey = `${exercise.id}:${targetRow.id}`;

    if (nextDone) {
      const check = validateSetInputs(exercise, targetRow.weightInput, targetRow.repsInput);
      if (check.error || check.weight === null || check.reps === null) {
        haptics.warning();
        const invalidatedRows = rows.map((r, i) =>
          i === rowIdx ? { ...r, errorMsg: check.error || 'Enter valid weight and reps.', done: false } : r
        );
        setSetRows(prev => ({ ...prev, [exercise.id]: invalidatedRows }));
        showToast(check.error || 'Enter valid weight and reps before completing set.', 'error');
        requestAnimationFrame(() => {
          if (targetRow.weightInput.trim() === '') {
            setWeightInputRefs.current[rowSourceKey]?.focus();
          } else {
            setRepsInputRefs.current[rowSourceKey]?.focus();
          }
        });
        return;
      }
      haptics.doneTick();
      const nextRows = rows.map((r, i) =>
        i === rowIdx
          ? {
              ...r,
              weight: check.weight!,
              reps: check.reps!,
              errorMsg: undefined,
              done: true,
            }
          : r
      );
      setHasInProgressEdits(true);
      setSetRows(prev => ({ ...prev, [exercise.id]: nextRows }));
      syncExerciseRowsToSession(exercise.id, nextRows);

      if (!isWorkoutTimerActive) {
        startWorkoutTimer();
      }
      touchWorkoutActivity();

      // Auto-start rest timer ONLY for non-superset exercises OR the last exercise in a superset group
      const orderedWithGroups = dayExercises.map((d) => ({
        exerciseId: d.id,
        supersetGroupId: currentDaySupersetMap[d.id],
      }));
      const shouldStartRest = shouldTriggerRestTimerForExercise(orderedWithGroups, exercise.id);
      if (shouldStartRest) {
        const restSec = getExerciseRest(exercise.id);
        startTimer(restSec, exercise.name, rowSourceKey);
      }

      focusNextSetOrFinish(exercise.id, nextRows, rowIdx);

      if (!targetRow.isWarmup) {
        const currentPB = await dbService.getPB(exercise.id);
        const isNewPB =
          !currentPB ||
          check.weight > currentPB.weight ||
          (check.weight === currentPB.weight && check.reps > currentPB.reps);

        if (isNewPB && check.weight > 0) {
          haptics.heavy();
          showToast(`Personal best: ${check.weight} kg × ${check.reps}`, 'success');
        } else {
          haptics.success();
        }
        // Never auto-change weights or targets; progression suggestions require explicit Accept.
      } else {
        haptics.light();
      }
    } else {
      const nextRows = rows.map((r, i) => (i === rowIdx ? { ...r, done: false } : r));
      setHasInProgressEdits(true);
      setSetRows(prev => ({ ...prev, [exercise.id]: nextRows }));
      syncExerciseRowsToSession(exercise.id, nextRows);

      haptics.light();
      // Cancel rest timer if this set or exercise triggered the active rest countdown
      if (timerSourceKey === rowSourceKey || activeExerciseName === exercise.name) {
        stopTimer();
      }
    }
  };

  const handleSetRpe = (exerciseId: string, rowIdx: number, nextRpe: number | undefined) => {
    haptics.light();
    const normalized = normalizeRpe(nextRpe);
    const nextRows = (setRows[exerciseId] || []).map((r, i) =>
      i === rowIdx ? { ...r, rpe: normalized } : r
    );
    setHasInProgressEdits(true);
    setSetRows(prev => ({ ...prev, [exerciseId]: nextRows }));
    if (nextRows[rowIdx]?.done) {
      syncExerciseRowsToSession(exerciseId, nextRows);
      touchWorkoutActivity();
    }
  };

  const handleWorkoutNoteChange = (nextVal: string) => {
    const capped = nextVal.slice(0, WORKOUT_NOTE_MAX_LENGTH);
    if (capped.trim().length > 0) setHasInProgressEdits(true);
    setWorkoutNote(capped);
    setCurrentSession((prev) =>
      prev ? { ...prev, notes: sanitizeNote(capped, WORKOUT_NOTE_MAX_LENGTH) } : prev
    );
  };

  const handleExerciseNoteChange = (exerciseId: string, nextVal: string) => {
    const capped = nextVal.slice(0, EXERCISE_NOTE_MAX_LENGTH);
    if (capped.trim().length > 0) setHasInProgressEdits(true);
    setExerciseNotesMap((prev) => ({ ...prev, [exerciseId]: capped }));
    setCurrentSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((e) =>
          e.exerciseId === exerciseId
            ? { ...e, notes: sanitizeNote(capped, EXERCISE_NOTE_MAX_LENGTH) }
            : e
        ),
      };
    });
  };

  const handleAddSet = (exerciseId: string) => {
    haptics.light();
    setHasInProgressEdits(true);
    const exerciseObj = getExerciseById(exerciseId, allExercises);
    const defaultReps = exerciseObj ? getDefaultTargetReps(exerciseObj, settings?.fitnessGoal) : 8;
    const prevList = lastPerfMap[exerciseId] || [];
    const current = setRows[exerciseId] || [];
    const prevForNewIdx = prevList[current.length];
    const nextRow: SetRow = {
      id: `${exerciseId}-row-${current.length}-${Date.now()}`,
      weight: 0,
      reps: prevForNewIdx?.reps ?? targets[exerciseId]?.reps ?? defaultReps,
      weightInput: '',
      repsInput: '',
      prevWeight: prevForNewIdx?.weight,
      prevReps: prevForNewIdx?.reps,
      isWarmup: false,
      done: false,
    };
    const nextKey = `${exerciseId}:${nextRow.id}`;
    setSetRows((prev) => ({
      ...prev,
      [exerciseId]: [...(prev[exerciseId] || []), nextRow],
    }));
    setActiveSetKey(nextKey);
    requestAnimationFrame(() => {
      setRowContainerRefs.current[nextKey]?.scrollIntoView({
        behavior: isReduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
      setWeightInputRefs.current[nextKey]?.focus();
    });
  };

  const handleToggleWarmup = (exerciseId: string, rowIdx: number) => {
    haptics.light();
    setHasInProgressEdits(true);
    const current = setRows[exerciseId] || [];
    const nextRows = current.map((r, i) =>
      i === rowIdx ? { ...r, isWarmup: !r.isWarmup } : r
    );
    setSetRows((prev) => ({
      ...prev,
      [exerciseId]: nextRows,
    }));
    if (nextRows[rowIdx]?.done) {
      syncExerciseRowsToSession(exerciseId, nextRows);
    }
    setRowMenuKey(null);
  };

  const handleDuplicateSet = (exerciseId: string, rowIdx: number) => {
    haptics.light();
    setHasInProgressEdits(true);
    setSetRows(prev => {
      const current = prev[exerciseId] || [];
      const source = current[rowIdx];
      if (!source) return prev;
      const copy: SetRow = {
        ...source,
        id: `${exerciseId}-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        weightInput: source.weightInput,
        repsInput: source.repsInput,
        errorMsg: undefined,
        done: false,
      };
      const next = [...current.slice(0, rowIdx + 1), copy, ...current.slice(rowIdx + 1)];
      return { ...prev, [exerciseId]: next };
    });
    setRowMenuKey(null);
  };

  const handleRemoveSet = (exerciseId: string, rowIdx: number) => {
    haptics.medium();
    const current = setRows[exerciseId] || [];
    if (current.length <= 1) {
      setRowMenuKey(null);
      return;
    }
    const removed = current[rowIdx];
    const nextRows = current.filter((_, i) => i !== rowIdx);
    setHasInProgressEdits(true);
    setSetRows(prev => ({ ...prev, [exerciseId]: nextRows }));
    syncExerciseRowsToSession(exerciseId, nextRows);
    if (removed && timerSourceKey === `${exerciseId}:${removed.id}`) {
      stopTimer();
    }
    setRowMenuKey(null);

    if (removed) {
      showToast('Set deleted', 'info', 5000, {
        label: 'Undo',
        onAction: () => {
          haptics.success();
          setHasInProgressEdits(true);
          const latest = setRowsRef.current[exerciseId] || [];
          if (latest.some((r) => r.id === removed.id)) return;
          const restored = [...latest];
          restored.splice(Math.min(rowIdx, restored.length), 0, removed);
          setRowsRef.current = { ...setRowsRef.current, [exerciseId]: restored };
          setSetRows((prev) => ({ ...prev, [exerciseId]: restored }));
          syncExerciseRowsToSession(exerciseId, restored);
          setActiveSetKey(`${exerciseId}:${removed.id}`);
          touchWorkoutActivity();
        },
      });
    }
  };

  // Summary metrics for Sticky Workout Header
  const { totalDoneSets, totalPlannedSets, totalSessionVolume, firstIncompleteLocation } = useMemo(() => {
    let doneCount = 0;
    let totalCount = 0;
    let volume = 0;
    let firstLoc: { exerciseId: string; rowIdx: number } | null = null;

    dayExercises.forEach((ex) => {
      const rows = setRows[ex.id] || [];
      rows.forEach((r, idx) => {
        totalCount += 1;
        if (r.done) {
          doneCount += 1;
          if (!r.isWarmup) {
            volume += r.weight * r.reps;
          }
        } else if (!firstLoc) {
          firstLoc = { exerciseId: ex.id, rowIdx: idx };
        }
      });
    });

    return {
      totalDoneSets: doneCount,
      totalPlannedSets: totalCount,
      totalSessionVolume: Math.round(volume),
      firstIncompleteLocation: firstLoc as { exerciseId: string; rowIdx: number } | null,
    };
  }, [dayExercises, setRows]);

  const finishWorkout = () => {
    if (currentSession && currentSession.exercises.length > 0) {
      const orderedMap = new Map(dayExercises.map((d, idx) => [d.id, idx]));
      const finalizedExercises = normalizeSupersetGroups(
        [...currentSession.exercises]
          .sort((a, b) => (orderedMap.get(a.exerciseId) ?? 999) - (orderedMap.get(b.exerciseId) ?? 999))
          .map((exLog) => {
            const resolvedEx = getExerciseById(exLog.exerciseId, allExercises);
            return {
              ...exLog,
              exerciseName: resolvedEx?.name ?? exLog.exerciseName,
              supersetGroupId: currentDaySupersetMap[exLog.exerciseId] ?? exLog.supersetGroupId,
              notes: sanitizeNote(
                exerciseNotesMap[exLog.exerciseId] ?? exLog.notes,
                EXERCISE_NOTE_MAX_LENGTH
              ),
            };
          })
      );
      setSummarySession({
        ...currentSession,
        name: currentSession.name || `${PLAN_LABELS[activePlan]} · ${formatSplitDayChipLabel(activeDay)}`,
        notes: sanitizeNote(workoutNote || currentSession.notes, WORKOUT_NOTE_MAX_LENGTH),
        exercises: finalizedExercises,
      });
      setSummaryDuration(workoutElapsedTime);
      setSummaryTotalPlannedSets(totalPlannedSets);
      setIsSummaryReadOnly(false);
      setShowSummaryPopup(true);
      haptics.medium();
    } else {
      setHasInProgressEdits(false);
      setActiveSetKey(null);
      setCurrentSession(null);
      setSetRows({});
      setWorkoutNote('');
      setShowWorkoutNoteEditor(false);
      setExerciseNotesMap({});
      setOpenExerciseNoteIds({});
      stopWorkoutTimer();
      stopTimer();
      clearPersistedInProgressSession();
      showToast('Workout ended.', 'info');
    }
  };

  const openLastFinishedSummary = (entry: {
    session: WorkoutLog;
    duration: number;
    totalPlannedSets: number | null;
  }) => {
    haptics.light();
    setSummarySession(entry.session);
    setSummaryDuration(entry.duration);
    setSummaryTotalPlannedSets(entry.totalPlannedSets);
    setIsSummaryReadOnly(true);
    setShowSummaryPopup(true);
  };

  const handleAcceptProgression = async (
    exercise: Exercise,
    suggestedWeight: number,
    targetReps: number,
    mode: 'weight' | 'reps' = 'weight'
  ) => {
    const sessionKey = currentSession?.id || currentSplitKey;
    try {
      await dbService.saveTarget(exercise.id, suggestedWeight, targetReps);
      setTargets((prev) => ({
        ...prev,
        [exercise.id]: {
          weight: suggestedWeight,
          reps: targetReps,
          lastRotated: prev[exercise.id]?.lastRotated || Date.now(),
        },
      }));
      const acceptedMarker = mode === 'reps' ? -targetReps : suggestedWeight;
      setProgressionState((prev) => {
        const currentBucket = prev[sessionKey] || {};
        const next: ProgressionStateMap = {
          ...prev,
          [sessionKey]: {
            ...currentBucket,
            accepted: {
              ...(currentBucket.accepted || {}),
              [exercise.id]: acceptedMarker,
            },
          },
        };
        saveProgressionState(next);
        return next;
      });
      haptics.success();
      showToast(
        mode === 'reps'
          ? `Next session rep target set to ${targetReps} reps`
          : `Next session target set to ${suggestedWeight} kg`,
        'success'
      );
    } catch {
      showToast('Could not save next-session target.', 'error');
    }
  };

  const handleDismissProgression = (exerciseId: string) => {
    const sessionKey = currentSession?.id || currentSplitKey;
    setProgressionState((prev) => {
      const currentBucket = prev[sessionKey] || {};
      const next: ProgressionStateMap = {
        ...prev,
        [sessionKey]: {
          ...currentBucket,
          dismissed: {
            ...(currentBucket.dismissed || {}),
            [exerciseId]: true,
          },
        },
      };
      saveProgressionState(next);
      return next;
    });
    haptics.light();
  };

  const handleSummaryClose = async (finalSession: WorkoutLog) => {
    if (isSummaryReadOnly) {
      setShowSummaryPopup(false);
      setSummarySession(null);
      setIsSummaryReadOnly(false);
      return;
    }

    await dbService.saveWorkout(finalSession);
    haptics.success();
    const savedSnapshot = {
      session: finalSession,
      duration: summaryDuration,
      totalPlannedSets: summaryTotalPlannedSets,
    };
    setLastFinishedSummary(savedSnapshot);
    try {
      sessionStorage.setItem('sculptr_last_finished_summary', JSON.stringify(savedSnapshot));
    } catch {
      // ignore storage errors
    }
    setWorkoutsHistory((prev) => [finalSession, ...prev]);
    setShowSummaryPopup(false);
    setSummarySession(null);
    setSummaryTotalPlannedSets(null);
    setIsSummaryReadOnly(false);
    setHasInProgressEdits(false);
    setActiveSetKey(null);
    setCurrentSession(null);
    setSetRows({});
    setWorkoutNote('');
    setShowWorkoutNoteEditor(false);
    setExerciseNotesMap({});
    setOpenExerciseNoteIds({});
    stopWorkoutTimer();
    stopTimer();
    clearPersistedInProgressSession();
    showToast('Workout saved.', 'success', 5000, {
      label: 'Summary',
      onAction: () => openLastFinishedSummary(savedSnapshot),
    });
  };

  const loadPastSession = (workout: WorkoutLog) => {
    setSetRows(prev => {
      const updated = { ...prev };
      workout.exercises.forEach(ex => {
        const rows = updated[ex.exerciseId];
        if (rows) {
          updated[ex.exerciseId] = rows.map((r, idx) => {
            const pastSet = ex.sets[idx] || ex.sets[ex.sets.length - 1];
            if (!pastSet) return r;
            const nextWeight = r.done ? r.weight : pastSet.weight;
            const nextReps = r.done ? r.reps : pastSet.reps;
            return {
              ...r,
              weight: nextWeight,
              reps: nextReps,
              weightInput: String(nextWeight),
              repsInput: String(nextReps),
              errorMsg: undefined,
              prevWeight: pastSet.weight,
              prevReps: pastSet.reps,
            };
          });
        }
      });
      return updated;
    });
    setShowHistory(false);
    haptics.success();
    showToast('Loaded weights from past workout.', 'info');
  };

  const syncDayOrderAndGroups = (nextOrderIds: string[], nextGroupMap: Record<string, string>) => {
    const normalizedOrdered = normalizeSupersetGroups(
      nextOrderIds.map((id) => ({ exerciseId: id, supersetGroupId: nextGroupMap[id] }))
    );
    const cleanedMap: Record<string, string> = {};
    normalizedOrdered.forEach((item) => {
      if (item.supersetGroupId) cleanedMap[item.exerciseId] = item.supersetGroupId;
    });

    setCustomSplits((prev) => ({ ...prev, [currentSplitKey]: nextOrderIds }));
    setSupersetGroupsByDay((prev) => ({ ...prev, [currentSplitKey]: cleanedMap }));

    setCurrentSession((prev) => {
      if (!prev) return prev;
      const idxMap = new Map(nextOrderIds.map((id, i) => [id, i]));
      const updatedEx = normalizeSupersetGroups(
        [...prev.exercises]
          .sort((a, b) => (idxMap.get(a.exerciseId) ?? 999) - (idxMap.get(b.exerciseId) ?? 999))
          .map((e) => ({
            ...e,
            supersetGroupId: cleanedMap[e.exerciseId],
          }))
      );
      return { ...prev, exercises: updatedEx };
    });
  };

  const handleLinkSuperset = () => {
    if (supersetSelection.length < 2) return;
    haptics.success();
    const currentIds = dayExercises.map((e) => e.id);
    const selectedSet = new Set(supersetSelection);
    const firstSelectedIndex = currentIds.findIndex((id) => selectedSet.has(id));
    const selectedInOrder = currentIds.filter((id) => selectedSet.has(id));
    const remaining = currentIds.filter((id) => !selectedSet.has(id));
    const nextOrder = [
      ...remaining.slice(0, Math.max(0, firstSelectedIndex)),
      ...selectedInOrder,
      ...remaining.slice(Math.max(0, firstSelectedIndex)),
    ];

    const newGroupId = `ss-${Date.now().toString(36)}`;
    const nextMap = { ...(supersetGroupsByDay[currentSplitKey] || {}) };
    selectedInOrder.forEach((id) => {
      nextMap[id] = newGroupId;
    });

    syncDayOrderAndGroups(nextOrder, nextMap);
    setSupersetSelection([]);
    setIsSupersetSelectMode(false);
    showToast('Exercises grouped into superset', 'success');
  };

  const handleUngroupSuperset = (groupId: string) => {
    haptics.light();
    const currentIds = dayExercises.map((e) => e.id);
    const nextMap = { ...(supersetGroupsByDay[currentSplitKey] || {}) };
    Object.keys(nextMap).forEach((exId) => {
      if (nextMap[exId] === groupId) delete nextMap[exId];
    });
    syncDayOrderAndGroups(currentIds, nextMap);
    showToast('Superset ungrouped', 'info');
  };

  const handleMoveExercise = (exerciseId: string, direction: -1 | 1) => {
    const currentIds = dayExercises.map((e) => e.id);
    const idx = currentIds.indexOf(exerciseId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= currentIds.length) return;
    haptics.light();
    const nextIds = [...currentIds];
    [nextIds[idx], nextIds[targetIdx]] = [nextIds[targetIdx], nextIds[idx]];
    syncDayOrderAndGroups(nextIds, { ...currentDaySupersetMap });
  };

  const addExerciseToSplit = (exerciseId: string) => {
    const key = `${activePlan}-${activeDay}-${activeVariant}`;
    const currentIds = getExercisesForDay(activeDay).map(e => e.id);
    if (!currentIds.includes(exerciseId)) {
      setCustomSplits(prev => ({ ...prev, [key]: [...currentIds, exerciseId] }));
      if (isWorkoutTimerActive || currentSession || hasInProgressEdits) {
        setHasInProgressEdits(true);
      }
      haptics.success();
    }
    setShowAddModal(false);
  };

  const confirmDeleteExercise = () => {
    if (!exerciseToDelete) return;
    const removedId = exerciseToDelete;
    const nextIds = getExercisesForDay(activeDay)
      .map(e => e.id)
      .filter(id => id !== removedId);
    const nextMap = { ...currentDaySupersetMap };
    delete nextMap[removedId];
    syncDayOrderAndGroups(nextIds, nextMap);
    setSetRows((prev) => {
      if (!(removedId in prev)) return prev;
      const next = { ...prev };
      delete next[removedId];
      return next;
    });
    setCurrentSession((prev) => {
      if (!prev) return prev;
      const remaining = prev.exercises.filter((e) => e.exerciseId !== removedId);
      return remaining.length > 0 ? { ...prev, exercises: remaining } : null;
    });
    if (isWorkoutTimerActive || currentSession || hasInProgressEdits) {
      setHasInProgressEdits(true);
    }
    setExerciseToDelete(null);
    haptics.warning();
  };

  const getFilteredAlternatives = () => {
    const currentIds = new Set(dayExercises.map(e => e.id));
    const currentType = getWorkoutTypeForDay(activeDay);
    const allowAllTypes = isRestDay(activeDay) || searchQuery.trim().length > 0;
    return allExercises.filter(
      e =>
        (allowAllTypes || e.isCustom || e.type === currentType) &&
        !currentIds.has(e.id) &&
        (e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.equipment.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.primaryMuscles?.some(m => m.toLowerCase().includes(searchQuery.toLowerCase())))
    );
  };

  const handleImageUpload = async () => {
    if (!detailExerciseId) return;
    try {
      const image = await CapCamera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.Base64,
        source: CameraSource.Prompt,
      });
      if (image.base64String) {
        const base64 = `data:image/jpeg;base64,${image.base64String}`;
        await dbService.saveCustomAsset(detailExerciseId, { customAnatomyImage: base64 });
        haptics.medium();
        loadAssets();
        showToast('Custom image updated.', 'success');
      }
    } catch (e) {
      console.error('Camera failed', e);
    }
  };

  const handleDeleteImage = async () => {
    if (!detailExerciseId) return;
    await dbService.saveCustomAsset(detailExerciseId, { customAnatomyImage: undefined });
    haptics.light();
    loadAssets();
    showToast('Custom image removed.', 'info');
  };

  const detailExercise = detailExerciseId ? getExerciseById(detailExerciseId, allExercises) ?? null : null;

  const restDayFreeActive =
    isRestDay(activeDay) &&
    (Boolean(freeSessionDays[`${activePlan}-${activeDay}`]) ||
      (isPlanRestDay(activePlan, activeDay) && dayExercises.length > 0));

  const hasActiveSession = isWorkoutTimerActive || totalDoneSets > 0;
  const isViewingRestDay = isRestDay(activeDay) && !restDayFreeActive;

  const muscleRecoveryChips = useMemo(() => {
    const nowMs = Date.now();
    const statusMap = deriveMuscleStatuses(workoutsHistory, allExercises, nowMs);

    const dayPrimaryZones = new Set<MuscleZoneId>();
    dayExercises.forEach((ex) => {
      mapExerciseToPrimaryZones(ex).forEach((z) => dayPrimaryZones.add(z));
    });

    const orderedZones = [
      ...MUSCLE_ZONES.filter((z) => dayPrimaryZones.has(z.id)),
      ...MUSCLE_ZONES.filter((z) => !dayPrimaryZones.has(z.id)),
    ];

    return orderedZones.map((zone) => {
      const zoneStatus = statusMap[zone.id];
      return {
        id: zone.id,
        label: zone.label,
        status: zoneStatus.status,
        statusLabel: zoneStatus.statusLabel,
        recoveryPercent: zoneStatus.recoveryPercent,
        displayValue: zoneStatus.displayValue,
      };
    });
  }, [workoutsHistory, allExercises, dayExercises]);

  const workoutTitle = isViewingRestDay
    ? 'Rest Day'
    : restDayFreeActive && dayExercises.length === 0
    ? 'Free Session'
    : toTitleCaseFocus(getPlanDayFocusLabel(activePlan, activeDay));

  const estimatedMinutes = useMemo(() => {
    if (dayExercises.length === 0) return 0;
    const totalSec = dayExercises.reduce((sum, ex) => {
      const setCount = setRows[ex.id]?.length || 3;
      const rest = getExerciseRest(ex.id);
      return sum + setCount * (45 + rest);
    }, 0);
    return Math.max(15, Math.round(totalSec / 60 / 5) * 5);
  }, [dayExercises, setRows, restPrefs, activeDay]);

  const totalSets = useMemo(() => {
    return dayExercises.reduce((sum, ex) => {
      const count = setRows[ex.id]?.length || 3;
      return sum + count;
    }, 0);
  }, [dayExercises, setRows]);

  const workoutMusclesText = useMemo(() => {
    if (dayExercises.length === 0) return '';
    const muscleSet = new Set<string>();
    for (const ex of dayExercises) {
      if (Array.isArray(ex.primaryMuscles)) {
        ex.primaryMuscles.forEach((m) => {
          if (m && m.trim()) muscleSet.add(m.trim());
        });
      } else if (ex.category) {
        muscleSet.add(ex.category);
      }
    }
    const muscles = Array.from(muscleSet);
    if (muscles.length === 0) return '';
    if (muscles.length <= 3) return muscles.join(', ');
    return `${muscles.slice(0, 3).join(', ')} +${muscles.length - 3}`;
  }, [dayExercises]);

  const workoutSubtitle = isViewingRestDay
    ? todayRestLogged
      ? 'Logged for today · streak preserved'
      : 'Active recovery & sleep'
    : hasActiveSession
    ? `${totalSets > 0 ? `${totalSets} sets · ` : ''}${formatElapsed(workoutElapsedTime)}${workoutMusclesText ? ` · ${workoutMusclesText}` : ` · ${dayExercises.length} ${dayExercises.length === 1 ? 'exercise' : 'exercises'}`}`
    : `${totalSets > 0 ? `${totalSets} sets · ` : ''}${estimatedMinutes} min${workoutMusclesText ? ` · ${workoutMusclesText}` : ` · ${dayExercises.length} ${dayExercises.length === 1 ? 'exercise' : 'exercises'}`}`;

  useEffect(() => {
    return () => {
      Object.values(animTimersRef.current).forEach((t) => window.clearTimeout(t));
      animTimersRef.current = {};
    };
  }, []);

  const clearExerciseAnimating = useCallback((exerciseId: string) => {
    const existingTimer = animTimersRef.current[exerciseId];
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      delete animTimersRef.current[exerciseId];
    }
    setAnimatingExerciseIds((prev) => {
      if (!prev[exerciseId]) return prev;
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
  }, []);

  const toggleExerciseExpanded = (exerciseId: string) => {
    haptics.light();
    if (!isReduced) {
      const existingTimer = animTimersRef.current[exerciseId];
      if (existingTimer) window.clearTimeout(existingTimer);
      setAnimatingExerciseIds((prev) => ({ ...prev, [exerciseId]: true }));
      animTimersRef.current[exerciseId] = window.setTimeout(() => {
        clearExerciseAnimating(exerciseId);
      }, ACCORDION_HEIGHT_MS + 60);
    }
    setExpandedExerciseIds((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }));
  };

  return (
    <div className="relative w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto min-h-[calc(100dvh-52px-env(safe-area-inset-top))] bg-[#0E0F10] px-4 md:px-6 pt-2 sm:pt-3 pb-2 sm:pb-4 scroll-pt-[128px]">
      {/* 2. TOP ROW: muscle recovery % chips with scroll-reactive fades */}
      <ScrollFadeStrip
        fadeColor="#0E0F10"
        ariaLabel="Muscle recovery"
        scrollerClassName="h-[48px] sm:h-[64px] flex items-center gap-2 flex-nowrap scroll-smooth"
      >
        {muscleRecoveryChips.map((chip) => (
          <div
            key={chip.id}
            data-recovery-status={chip.status}
            aria-label={`${chip.label}: ${chip.displayValue} ${chip.statusLabel}`}
            className="shrink-0 h-[44px] sm:h-[56px] px-3 sm:px-3.5 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-col items-start justify-center"
          >
            <span className="text-[12px] font-medium text-[#B5B5B5] leading-tight whitespace-nowrap">
              {chip.label}
            </span>
            {chip.recoveryPercent === null ? (
              <div className="flex items-baseline gap-1 mt-0.5 leading-tight whitespace-nowrap text-[#B5B5B5]">
                <span className="text-[13px] sm:text-[17px] font-semibold tabular-nums leading-tight">
                  {chip.displayValue}
                </span>
                <span className="text-[12px] font-medium leading-tight">
                  {chip.statusLabel}
                </span>
              </div>
            ) : (
              <span
                className={cn(
                  'text-[13px] sm:text-[17px] font-semibold tabular-nums leading-tight mt-0.5',
                  chip.status === 'rested' ? 'text-[#F2F2F0]' : 'text-[#C87533]'
                )}
              >
                {chip.displayValue}
              </span>
            )}
          </div>
        ))}
      </ScrollFadeStrip>

      {/* 3. Title + Subtitle + Check-in / History quick icons */}
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-bold text-[#F2F2F0] leading-tight tracking-[-0.02em] text-left truncate">
            {workoutTitle}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#B5B5B5] tabular-nums truncate">
            {workoutSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              setShowPumpMode(true);
            }}
            aria-label="Open check-in camera"
            className="w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center justify-center transition-colors"
          >
            <Camera size={20} />
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              setShowHistory(true);
            }}
            aria-label="Open workout history"
            className="w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center justify-center transition-colors"
          >
            <Calendar size={20} />
          </button>
        </div>
      </div>

      {/* 4. Programme / Day / Week compact selector chips */}
      <div className="mt-3 flex flex-col gap-2">
        <ScrollFadeStrip fadeColor="#0E0F10" scrollerClassName="flex gap-2 py-0 sm:py-0.5 scroll-smooth">
          {PLANS.map((plan) => (
            <button
              key={plan}
              type="button"
              onClick={() => {
                haptics.light();
                setActivePlan(plan);
                setActiveDay('Day 1');
                setExpandedExerciseIds({});
              }}
              className={cn(
                'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] flex items-center justify-center transition-colors',
                activePlan === plan
                  ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                  : 'bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] font-medium'
              )}
            >
              {PLAN_LABELS[plan]}
            </button>
          ))}
        </ScrollFadeStrip>

        <ScrollFadeStrip fadeColor="#0E0F10" scrollerClassName="flex gap-2 py-0 sm:py-0.5 scroll-smooth">
          {SPLIT_DAYS.map((day) => {
            const chipLabel = formatSplitDayChipLabel(day);
            const isTodayDay = day === todaySplitDay;
            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  haptics.light();
                  setActiveDay(day);
                  setExpandedExerciseIds({});
                }}
                aria-label={`${chipLabel}${isTodayDay ? ' (Today)' : ''}`}
                className={cn(
                  'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] tabular-nums inline-flex items-center justify-center gap-1.5 transition-colors',
                  activeDay === day
                    ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                    : isTodayDay
                    ? 'bg-[#17181A] border border-[#C87533] text-[#F2F2F0] font-medium'
                    : 'bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] font-medium'
                )}
              >
                <span>{chipLabel}</span>
                {isTodayDay && (
                  <span
                    className={cn(
                      'text-[12px] font-semibold leading-none',
                      activeDay === day ? 'text-[#0E0F10]/85' : 'text-[#C87533]'
                    )}
                  >
                    Today
                  </span>
                )}
              </button>
            );
          })}
        </ScrollFadeStrip>

        {!isViewingRestDay && (
          <ScrollFadeStrip fadeColor="#0E0F10" scrollerClassName="flex gap-2 py-0 sm:py-0.5 scroll-smooth">
            {[1, 2, 3].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  haptics.light();
                  setActiveVariant(v as 1 | 2 | 3);
                }}
                aria-label={`Week ${v} variation`}
                className={cn(
                  'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] tabular-nums flex items-center justify-center transition-colors',
                  activeVariant === v
                    ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                    : 'bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] font-medium'
                )}
              >
                Week {v}
              </button>
            ))}
          </ScrollFadeStrip>
        )}
      </div>

      {/* Main Content — 12-column desktop grid (7 cols exercises/protocol + 5 cols summary/sidebar) */}
      {isViewingRestDay ? (
        <div className="mt-3 flex flex-col gap-3 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start pb-2 sm:pb-6">
          <div className="space-y-3 lg:col-span-7 min-w-0">
            <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0">
                  <RefreshCw size={20} />
                </div>
                <div>
                  <div className="text-[1.0625rem] font-semibold text-[#F2F2F0]">Recovery protocol</div>
                  <p className="text-[0.8125rem] text-[#B5B5B5] mt-0.5">
                    Light cardio, mobility work, and sleep target
                  </p>
                </div>
              </div>
              {todayRestLogged && (
                <span className="h-[32px] px-3 rounded-full bg-[#C87533]/20 text-[0.8125rem] font-semibold text-[#C87533] inline-flex items-center gap-1 shrink-0">
                  <Check size={13} />
                  Logged
                </span>
              )}
            </div>

            <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
              <div className="px-4 py-3.5">
                <div className="text-[0.9375rem] font-medium text-[#F2F2F0]">Light cardio (20–30 min)</div>
                <div className="text-[0.8125rem] text-[#B5B5B5] mt-0.5">Zone 2 pace or brisk walk to aid recovery.</div>
              </div>
              <div className="px-4 py-3.5">
                <div className="text-[0.9375rem] font-medium text-[#F2F2F0]">Mobility work</div>
                <div className="text-[0.8125rem] text-[#B5B5B5] mt-0.5">10 minutes of light stretching for tight muscle groups.</div>
              </div>
              <div className="px-4 py-3.5">
                <div className="text-[0.9375rem] font-medium text-[#F2F2F0]">Sleep</div>
                <div className="text-[0.8125rem] text-[#B5B5B5] mt-0.5">Aim for your target sleep duration tonight.</div>
              </div>
            </div>
          </div>

          <div className="pt-1 lg:pt-0 flex flex-col gap-3 lg:col-span-5 min-w-0 lg:sticky lg:top-[72px]">
            <button
              type="button"
              onClick={() => {
                const next = !todayRestLogged;
                setLoggedRestDay(todayDateKey, next);
                haptics.success();
                showToast(next ? 'Rest day logged for today' : 'Rest day unmarked', 'info');
              }}
              className={cn(
                'w-full h-[48px] rounded-[12px] text-[0.9375rem] font-semibold flex items-center justify-center gap-2 transition-colors',
                todayRestLogged
                  ? 'bg-[#17181A] border border-[#C87533] text-[#C87533]'
                  : 'bg-[#C87533] text-[#0E0F10]'
              )}
            >
              <Check size={18} />
              {todayRestLogged ? 'Rest day logged (tap to undo)' : 'Log rest day today'}
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.medium();
                if (!isPlanRestDay(activePlan, activeDay)) {
                  setSplitDayRestOverride(activePlan, activeDay, false);
                } else {
                  setFreeSessionDays((prev) => ({ ...prev, [`${activePlan}-${activeDay}`]: true }));
                  setShowAddModal(true);
                }
              }}
              className="w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium flex items-center justify-center gap-2"
            >
              <Plus size={18} />
              {!isPlanRestDay(activePlan, activeDay) ? 'Restore scheduled workout' : 'Start free session'}
            </button>

            {hasActiveSession && (
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  setShowFinishConfirm(true);
                }}
                className="hidden lg:flex w-full min-h-[52px] h-[52px] rounded-[12px] bg-[#FF6B6B] text-[#0E0F10] text-[15px] font-semibold items-center justify-center active:scale-[0.98] transition-transform duration-120 ease-out"
              >
                Finish
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 pb-2 sm:pb-6 flex flex-col gap-3 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          <div className="lg:col-span-7 min-w-0">
          {dayExercises.length === 0 && (
            <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 mb-3 flex flex-col gap-3">
              <p className="text-[1.0625rem] font-semibold text-[#F2F2F0]">Free session</p>
              <p className="text-[0.8125rem] text-[#B5B5B5]">
                Add exercises below to build your session for {formatSplitDayChipLabel(activeDay)}.
              </p>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setFreeSessionDays((prev) => ({ ...prev, [`${activePlan}-${activeDay}`]: false }));
                  try {
                    localStorage.removeItem('sculptr_free_session_day');
                  } catch {
                    // ignore
                  }
                }}
                className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#B5B5B5] hover:text-[#F2F2F0]"
              >
                Back to rest day
              </button>
            </div>
          )}

          {isSupersetSelectMode && (
            <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 mb-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Group exercises into superset</div>
                  <div className="text-[0.8125rem] text-[#B5B5B5]">
                    Select 2 or more exercises below ({supersetSelection.length} selected)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsSupersetSelectMode(false);
                    setSupersetSelection([]);
                  }}
                  aria-label="Cancel superset selection"
                  className="w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0]"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsSupersetSelectMode(false);
                    setSupersetSelection([]);
                  }}
                  className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={supersetSelection.length < 2}
                  onClick={handleLinkSuperset}
                  className="h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40"
                >
                  Link superset ({supersetSelection.length})
                </button>
              </div>
            </div>
          )}

          {/* 5, 6, 7. Exercise List + Accordion Set Table + Superset Grouping */}
          {(() => {
            const renderBlocks: Array<{
              groupId?: string;
              items: Array<{ exercise: Exercise; globalIndex: number }>;
            }> = [];
            dayExercises.forEach((exercise, idx) => {
              const gid = currentDaySupersetMap[exercise.id];
              const lastBlock = renderBlocks[renderBlocks.length - 1];
              if (gid && lastBlock && lastBlock.groupId === gid) {
                lastBlock.items.push({ exercise, globalIndex: idx });
              } else {
                renderBlocks.push({ groupId: gid, items: [{ exercise, globalIndex: idx }] });
              }
            });

            const renderExerciseRow = (exercise: Exercise, globalIndex: number) => {
              const rows = setRows[exercise.id] || [];
              const mediaBadge = getExerciseMediaBadge(exercise.id);
              const isExpanded = Boolean(expandedExerciseIds[exercise.id]);
              const isAnimating = Boolean(animatingExerciseIds[exercise.id]) && !isReduced;
              const restSec = getExerciseRest(exercise.id);
              const showRestPicker = restPopoverExId === exercise.id;
              const maxRowWeight = Math.max(0, ...rows.map((r) => r.weight));
              const exNote = exerciseNotesMap[exercise.id] || '';
              const isNoteOpen = Boolean(openExerciseNoteIds[exercise.id]) || exNote.length > 0;
              const isSelectedForSuperset = supersetSelection.includes(exercise.id);
              const doneCount = rows.filter((r) => r.done).length;
              const allDone = rows.length > 0 && doneCount === rows.length;

              const isWarmupEx = exercise.category === 'Warmup';
              const workingRows = rows.filter((r) => !r.isWarmup);
              const sampleRow = workingRows[0] || rows[0];
              const setCount = rows.length || (isWarmupEx ? 2 : 3);
              const repSample = sampleRow?.reps ?? (isWarmupEx ? 15 : 10);
              const hasSampleWeight = Boolean(
                sampleRow && (sampleRow.done || sampleRow.weightInput.trim() !== '')
              );
              const weightSample = sampleRow?.weight ?? 0;
              const summaryWeight = hasSampleWeight
                ? weightSample > 0
                  ? `${weightSample} kg`
                  : isZeroWeightAllowed(exercise)
                  ? 'Bodyweight'
                  : ''
                : isWarmupEx
                ? 'Bodyweight'
                : '';
              const summaryLine = summaryWeight
                ? `${setCount} sets × ${repSample} reps · ${summaryWeight}`
                : `${setCount} sets × ${repSample} reps`;

              return (
                <div
                  key={exercise.id}
                  className="rounded-[16px] bg-[#17181A] border border-[#26282C] mb-3 overflow-hidden"
                >
                  <div className="flex items-center">
                    {isSupersetSelectMode && (
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setSupersetSelection((prev) =>
                            prev.includes(exercise.id)
                              ? prev.filter((id) => id !== exercise.id)
                              : [...prev, exercise.id]
                          );
                        }}
                        aria-label={`Select ${exercise.name} for superset`}
                        aria-pressed={isSelectedForSuperset}
                        className={cn(
                          'ml-3 w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 transition-colors',
                          isSelectedForSuperset
                            ? 'bg-[#C87533] text-[#0E0F10]'
                            : 'bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5]'
                        )}
                      >
                        {isSelectedForSuperset ? <Check size={18} strokeWidth={2.5} /> : <Link2 size={16} />}
                      </button>
                    )}

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => {
                        if (isSupersetSelectMode) {
                          haptics.light();
                          setSupersetSelection((prev) =>
                            prev.includes(exercise.id)
                              ? prev.filter((id) => id !== exercise.id)
                              : [...prev, exercise.id]
                          );
                          return;
                        }
                        toggleExerciseExpanded(exercise.id);
                      }}
                      className="flex-1 min-w-0 min-h-[76px] py-2.5 px-4 flex items-center gap-3 text-left bg-transparent focus:outline-none"
                    >
                      <ExerciseThumbnail
                        exercise={exercise}
                        customImage={customAssets[exercise.id]?.customAnatomyImage}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold text-[#F2F2F0] truncate leading-tight">
                          {exercise.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                          <span className="text-[12px] text-[#B5B5B5] truncate tabular-nums leading-tight">
                            {summaryLine}
                          </span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full border text-[12px] font-semibold leading-tight shrink-0',
                              mediaBadge === 'Video'
                                ? 'bg-[#C87533]/15 border-[#C87533]/50 text-[#C87533]'
                                : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5]'
                            )}
                          >
                            {mediaBadge}
                          </span>
                        </div>
                      </div>

                      {allDone && !isDeleteMode && (
                        <span
                          aria-label="All sets completed"
                          className="w-6 h-6 rounded-full bg-[#C87533] text-[#0E0F10] flex items-center justify-center shrink-0"
                        >
                          <Check size={14} strokeWidth={2.5} />
                        </span>
                      )}

                      {!isDeleteMode && (
                        <ChevronDown
                          size={20}
                          aria-hidden="true"
                          style={{
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: isReduced
                              ? 'none'
                              : `transform ${ACCORDION_CHEVRON_MS}ms ${MOTION_EASE_CSS}`,
                            willChange: isAnimating ? 'transform' : undefined,
                          }}
                          className="text-[#B5B5B5] shrink-0"
                        />
                      )}
                    </button>

                    {isDeleteMode && (
                      <div className="flex items-center gap-1 pr-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveExercise(exercise.id, -1)}
                          disabled={globalIndex === 0}
                          aria-label={`Move ${exercise.name} up`}
                          className="w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] disabled:opacity-30 flex items-center justify-center"
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveExercise(exercise.id, 1)}
                          disabled={globalIndex === dayExercises.length - 1}
                          aria-label={`Move ${exercise.name} down`}
                          className="w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] disabled:opacity-30 flex items-center justify-center"
                        >
                          <ArrowDown size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExerciseToDelete(exercise.id)}
                          aria-label={`Remove ${exercise.name}`}
                          className="w-11 h-11 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] flex items-center justify-center"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 6. Accordion expanded area directly inside same flat container */}
                  <div
                    onTransitionEnd={(e) => {
                      if (e.target === e.currentTarget && e.propertyName === 'grid-template-rows') {
                        clearExerciseAnimating(exercise.id);
                      }
                    }}
                    aria-hidden={!isExpanded}
                    inert={!isExpanded || undefined}
                    style={{
                      display: 'grid',
                      gridTemplateRows: isExpanded ? '1fr' : '0fr',
                      transition: isReduced
                        ? 'none'
                        : `grid-template-rows ${ACCORDION_HEIGHT_MS}ms ${MOTION_EASE_CSS}`,
                      willChange: isAnimating ? 'grid-template-rows' : undefined,
                    }}
                    className="overflow-hidden"
                  >
                    <div
                      style={{
                        minHeight: 0,
                        opacity: isExpanded ? 1 : 0,
                        transition: isReduced
                          ? 'none'
                          : `opacity ${ACCORDION_OPACITY_MS}ms ${MOTION_EASE_CSS}`,
                        willChange: isAnimating ? 'opacity' : undefined,
                      }}
                      className={cn(
                        'min-h-0 overflow-hidden',
                        !isExpanded && 'pointer-events-none'
                      )}
                    >
                      <div className="px-4 pb-4 pt-1 border-t border-[#26282C]">
                      {(() => {
                        const savedTarget = targets[exercise.id];
                        if (!savedTarget || !(savedTarget.weight > 0)) return null;
                        return (
                          <div className="flex items-center justify-between py-1.5 text-[0.75rem] text-[#B5B5B5] tabular-nums">
                            <span>Next target</span>
                            <span className="font-semibold text-[#C87533]">
                              {savedTarget.weight} kg × {savedTarget.reps}
                            </span>
                          </div>
                        );
                      })()}
                      {exercise.category === 'Warmup' ? (
                        <p className="py-1.5 text-[0.75rem] text-[#B5B5B5]">
                          General warm-up (~5–10 min) before heavy lifts · excluded from working volume
                        </p>
                      ) : rows.some((r) => r.isWarmup) ? (
                        (() => {
                          const refWeight =
                            targets[exercise.id]?.weight ||
                            rows.find((r) => !r.isWarmup && (r.prevWeight ?? 0) > 0)?.prevWeight ||
                            rows.find((r) => !r.isWarmup && r.weight > 0)?.weight ||
                            0;
                          const warmupIndices = rows
                            .map((r, i) => (r.isWarmup ? i : -1))
                            .filter((i) => i >= 0);
                          return (
                            <div className="py-1.5 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-[#B5B5B5]">
                              <span>Warm-up ramp est. (~40% / 60% / 80%) · excluded from volume</span>
                              {refWeight > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    haptics.light();
                                    const rampReps = [8, 5, 3];
                                    const nextRows = rows.map((r, idx) => {
                                      if (!r.isWarmup || r.done) return r;
                                      const wOrder = warmupIndices.indexOf(idx);
                                      const wKg = computeWarmupRampWeight(
                                        refWeight,
                                        wOrder,
                                        isBarbellExercise(exercise)
                                      );
                                      const rEst = rampReps[Math.min(wOrder, rampReps.length - 1)];
                                      return {
                                        ...r,
                                        weight: wKg,
                                        reps: rEst,
                                        weightInput: String(wKg),
                                        repsInput: String(rEst),
                                        errorMsg: undefined,
                                      };
                                    });
                                    setSetRows((prev) => ({ ...prev, [exercise.id]: nextRows }));
                                  }}
                                  className="min-h-[32px] px-2.5 rounded-[8px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] font-medium shrink-0"
                                >
                                  Apply ramp est.
                                </button>
                              )}
                            </div>
                          );
                        })()
                      ) : null}
                      {/* Header row */}
                      <div className="flex items-center justify-between gap-2 py-1.5 text-[0.75rem] font-medium uppercase tracking-wider text-[#B5B5B5]">
                        <div className="flex items-center gap-2">
                          <span className="w-[44px] text-center">Set</span>
                          <span>Previous</span>
                        </div>
                        <span className="w-[44px] text-center">Done</span>
                      </div>

                      <div className="divide-y divide-[#26282C]">
                        {rows.map((row, rIdx) => {
                          const rowMenuOpen = rowMenuKey === `${exercise.id}:${row.id}`;
                          const rowKey = `${exercise.id}:${row.id}`;
                          const isActiveRow = activeSetKey === rowKey;
                          const workSetNumber =
                            rows.slice(0, rIdx + 1).filter((r) => !r.isWarmup).length;
                          const copySource = getCopySourceForRow(rows, rIdx);
                          const currentWeightVal = Number(row.weightInput.trim());
                          const isWeightAtMin =
                            row.weightInput.trim() === '' ||
                            (Number.isFinite(currentWeightVal) && currentWeightVal <= 0);
                          const currentRepsVal = Number(row.repsInput.trim());
                          const isRepsAtMin =
                            row.repsInput.trim() !== '' &&
                            Number.isFinite(currentRepsVal) &&
                            currentRepsVal <= 1;

                          return (
                            <div
                              key={row.id}
                              ref={(el) => {
                                setRowContainerRefs.current[rowKey] = el;
                              }}
                              className={cn(
                                'py-2 rounded-[12px] transition-colors',
                                isActiveRow && 'bg-[#0E0F10]/60'
                              )}
                            >
                              <div className="min-h-[44px] flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRowMenuKey(rowMenuOpen ? null : rowKey)
                                    }
                                    aria-label={
                                      row.isWarmup
                                        ? 'Warm-up set options and RPE'
                                        : `Set ${workSetNumber} options and RPE`
                                    }
                                    className={cn(
                                      'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[12px] text-[0.8125rem] font-semibold tabular-nums flex items-center justify-center bg-[#0E0F10] border border-[#26282C] shrink-0',
                                      row.isWarmup
                                        ? 'text-[#C87533]'
                                        : row.done
                                        ? 'text-[#C87533]'
                                        : 'text-[#F2F2F0]'
                                    )}
                                  >
                                    {row.isWarmup ? 'W' : workSetNumber}
                                  </button>

                                  <div className="min-w-0 flex-1 leading-tight">
                                    <div className="text-[0.8125rem] text-[#B5B5B5] tabular-nums truncate">
                                      {row.prevWeight !== undefined && row.prevReps !== undefined
                                        ? `${row.prevWeight} × ${row.prevReps}`
                                        : copySource
                                        ? `Prev ${copySource.weight} × ${copySource.reps}`
                                        : '—'}
                                    </div>
                                    {typeof row.rpe === 'number' && (
                                      <div className="text-[0.75rem] font-medium text-[#B5B5B5] tabular-nums">
                                        RPE {row.rpe}
                                      </div>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    disabled={!copySource}
                                    onClick={() => handleCopyPreviousSet(exercise.id, rIdx)}
                                    title={
                                      copySource
                                        ? `Copy previous set (${copySource.weight} kg × ${copySource.reps} reps)`
                                        : 'No previous set to copy'
                                    }
                                    aria-label={
                                      copySource
                                        ? `Copy previous set (${copySource.weight} kg × ${copySource.reps} reps)`
                                        : 'No previous set to copy'
                                    }
                                    className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] hover:text-[#C87533] disabled:opacity-30 inline-flex items-center justify-center shrink-0 active:opacity-80"
                                  >
                                    <Copy size={16} aria-hidden="true" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleToggleDone(exercise, rIdx)}
                                  aria-label={
                                    row.done
                                      ? `Mark ${exercise.name} set ${rIdx + 1} incomplete`
                                      : `Complete ${exercise.name} set ${rIdx + 1}`
                                  }
                                  aria-pressed={row.done}
                                  className="group w-[44px] h-[44px] min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 focus:outline-none"
                                >
                                  <span
                                    className={cn(
                                      'w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] rounded-full flex items-center justify-center transition-colors',
                                      row.done
                                        ? 'bg-[#C87533] text-[#0E0F10]'
                                        : 'border-2 border-[#26282C] bg-transparent text-[#B5B5B5] group-hover:border-[#9A9DA3]'
                                    )}
                                  >
                                    <Check size={16} strokeWidth={2.5} />
                                  </span>
                                </button>
                              </div>

                              <div className="mt-1.5 grid grid-cols-2 gap-2">
                                <div className="flex flex-col gap-0.5 min-w-0">
                                  <span className="text-[0.75rem] font-medium uppercase tracking-wider text-[#B5B5B5] px-0.5">
                                    {exercise.category === 'Warmup' ? 'Weight (opt)' : 'Weight (kg)'}
                                  </span>
                                  <div
                                    className={cn(
                                      'h-[48px] flex items-center bg-[#0E0F10] border rounded-[12px] overflow-hidden',
                                      row.errorMsg ? 'border-[#C87533]' : 'border-[#26282C]'
                                    )}
                                  >
                                    <button
                                      type="button"
                                      disabled={isWeightAtMin}
                                      onClick={() => handleStepWeight(exercise.id, rIdx, -2.5)}
                                      aria-label={`Decrease ${exercise.name} set ${rIdx + 1} weight by 2.5 kg`}
                                      className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0] active:bg-[#17181A] disabled:opacity-30"
                                    >
                                      <Minus size={16} aria-hidden="true" />
                                    </button>
                                    <input
                                      ref={(el) => {
                                        setWeightInputRefs.current[rowKey] = el;
                                      }}
                                      type="text"
                                      inputMode="decimal"
                                      step="2.5"
                                      autoComplete="off"
                                      placeholder={
                                        row.prevWeight !== undefined && row.prevWeight > 0
                                          ? String(row.prevWeight)
                                          : exercise.category === 'Warmup'
                                          ? 'BW'
                                          : 'kg'
                                      }
                                      aria-label={
                                        exercise.category === 'Warmup'
                                          ? `${exercise.name} set ${rIdx + 1} optional load in kg`
                                          : `${exercise.name} set ${rIdx + 1} weight in kg`
                                      }
                                      value={row.weightInput}
                                      onFocus={(e) => {
                                        setActiveSetKey(rowKey);
                                        e.target.select();
                                      }}
                                      onChange={(e) =>
                                        handleRowChange(exercise.id, rIdx, 'weight', e.target.value)
                                      }
                                      className="flex-1 min-w-0 h-[36px] sm:h-[38px] bg-transparent text-[#F2F2F0] placeholder:text-[#B5B5B5]/60 text-center text-[0.9375rem] font-medium tabular-nums focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleStepWeight(exercise.id, rIdx, 2.5)}
                                      aria-label={`Increase ${exercise.name} set ${rIdx + 1} weight by 2.5 kg`}
                                      className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0] active:bg-[#17181A]"
                                    >
                                      <Plus size={16} aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-col gap-0.5 min-w-0">
                                  <span className="text-[0.75rem] font-medium uppercase tracking-wider text-[#B5B5B5] px-0.5">
                                    Reps
                                  </span>
                                  <div
                                    className={cn(
                                      'h-[48px] flex items-center bg-[#0E0F10] border rounded-[12px] overflow-hidden',
                                      row.errorMsg ? 'border-[#C87533]' : 'border-[#26282C]'
                                    )}
                                  >
                                    <button
                                      type="button"
                                      disabled={isRepsAtMin}
                                      onClick={() => handleStepReps(exercise.id, rIdx, -1)}
                                      aria-label={`Decrease ${exercise.name} set ${rIdx + 1} reps by 1`}
                                      className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0] active:bg-[#17181A] disabled:opacity-30"
                                    >
                                      <Minus size={16} aria-hidden="true" />
                                    </button>
                                    <input
                                      ref={(el) => {
                                        setRepsInputRefs.current[rowKey] = el;
                                      }}
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      step="1"
                                      autoComplete="off"
                                      placeholder={
                                        row.prevReps !== undefined ? String(row.prevReps) : 'reps'
                                      }
                                      aria-label={`${exercise.name} set ${rIdx + 1} repetitions`}
                                      value={row.repsInput}
                                      onFocus={(e) => {
                                        setActiveSetKey(rowKey);
                                        e.target.select();
                                      }}
                                      onChange={(e) =>
                                        handleRowChange(exercise.id, rIdx, 'reps', e.target.value)
                                      }
                                      className="flex-1 min-w-0 h-[36px] sm:h-[38px] bg-transparent text-[#F2F2F0] placeholder:text-[#B5B5B5]/60 text-center text-[0.9375rem] font-medium tabular-nums focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleStepReps(exercise.id, rIdx, 1)}
                                      aria-label={`Increase ${exercise.name} set ${rIdx + 1} reps by 1`}
                                      className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0] active:bg-[#17181A]"
                                    >
                                      <Plus size={16} aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {row.errorMsg && (
                                <div role="alert" className="pt-1.5 text-[0.75rem] text-[#C87533]">
                                  {row.errorMsg}
                                </div>
                              )}

                              {rowMenuOpen && (
                                <div className="mt-2 pt-2.5 border-t border-[#26282C] space-y-2.5">
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[0.75rem] font-medium uppercase tracking-wider text-[#B5B5B5]">
                                        RPE (Effort)
                                      </span>
                                      {typeof row.rpe === 'number' && (
                                        <button
                                          type="button"
                                          onClick={() => handleSetRpe(exercise.id, rIdx, undefined)}
                                          className="min-h-[44px] px-2 text-[0.75rem] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center justify-center"
                                        >
                                          Clear
                                        </button>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {RPE_VALUES.map((val) => {
                                        const active = row.rpe === val;
                                        return (
                                          <button
                                            key={val}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => handleSetRpe(exercise.id, rIdx, val)}
                                            className={cn(
                                              'min-h-[40px] min-w-[40px] px-2.5 rounded-[12px] text-[0.8125rem] font-semibold tabular-nums transition-colors inline-flex items-center justify-center',
                                              active
                                                ? 'bg-[#C87533] text-[#0E0F10]'
                                                : 'bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                                            )}
                                          >
                                            {val}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleWarmup(exercise.id, rIdx)}
                                      className="min-h-[40px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1"
                                    >
                                      <Flame size={14} className="text-[#C87533]" />
                                      {row.isWarmup ? 'Working set' : 'Warm-up'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDuplicateSet(exercise.id, rIdx)}
                                      className="min-h-[40px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1"
                                    >
                                      <Copy size={14} />
                                      Duplicate
                                    </button>
                                    {rows.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveSet(exercise.id, rIdx)}
                                        className="min-h-[40px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#C87533] inline-flex items-center gap-1"
                                      >
                                        <Trash2 size={14} />
                                        Remove
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Progression suggestion chip (ACSM 2-consecutive-session ~2-10%, explicit Accept / Dismiss) */}
                      {(() => {
                        const progSessionKey = currentSession?.id || currentSplitKey;
                        const progBucket = progressionState[progSessionKey];
                        if (progBucket?.dismissed?.[exercise.id]) return null;

                        const acceptedMarker = progBucket?.accepted?.[exercise.id];
                        if (typeof acceptedMarker === 'number' && acceptedMarker !== 0) {
                          return (
                            <div className="mt-3 px-3 py-2.5 rounded-[12px] bg-[#0E0F10] border border-[#C87533]/50 flex items-center justify-between gap-2">
                              <span className="text-[0.8125rem] font-medium text-[#C87533]">
                                Next session target saved
                              </span>
                              <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                                {acceptedMarker < 0
                                  ? `${Math.abs(acceptedMarker)} reps`
                                  : `${acceptedMarker} kg`}
                              </span>
                            </div>
                          );
                        }

                        const prescribedReps =
                          targets[exercise.id]?.reps ??
                          getDefaultTargetReps(exercise, settings?.fitnessGoal);
                        const evaluation = evaluateProgressionSuggestion({
                          rows,
                          targetReps: prescribedReps,
                          allowZeroWeight: isZeroWeightAllowed(exercise),
                          previousSessionSets: lastPerfMap[exercise.id] ?? [],
                          equipment: exercise.equipment,
                        });
                        if (!evaluation.eligible || evaluation.mode === null) return null;
                        if (evaluation.mode === 'weight' && evaluation.suggestedWeight === null) return null;
                        if (evaluation.mode === 'reps' && evaluation.suggestedReps === null) return null;

                        const isRepsMode = evaluation.mode === 'reps';
                        return (
                          <div className="mt-3 p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] block">
                                  {isRepsMode
                                    ? 'Next session: +2 reps'
                                    : `Next session: +${evaluation.incrementKg} kg (ACSM ~2–10%)`}
                                </span>
                                <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
                                  {isRepsMode
                                    ? `2 consecutive sessions hit ${evaluation.targetReps}+ reps · Target ${evaluation.suggestedReps} reps`
                                    : `2 consecutive sessions hit ${evaluation.targetReps}+ reps on all ${evaluation.workingSetCount} working sets · Target ${evaluation.suggestedWeight} kg`}
                                </span>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleAcceptProgression(
                                    exercise,
                                    isRepsMode ? 0 : evaluation.suggestedWeight!,
                                    isRepsMode ? evaluation.suggestedReps! : evaluation.targetReps,
                                    evaluation.mode!
                                  )
                                }
                                className="min-h-[44px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.8125rem] font-semibold flex items-center justify-center gap-1.5"
                              >
                                <Check size={14} strokeWidth={2.5} />
                                <span>Accept</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDismissProgression(exercise.id)}
                                className="min-h-[44px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#B5B5B5] text-[0.8125rem] font-medium flex items-center justify-center gap-1.5 hover:text-[#F2F2F0]"
                              >
                                <X size={14} />
                                <span>Dismiss</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Add set button */}
                      <button
                        ref={(el) => {
                          addSetButtonRefs.current[exercise.id] = el;
                        }}
                        type="button"
                        onClick={() => handleAddSet(exercise.id)}
                        className="mt-3 w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-1.5"
                      >
                        <Plus size={16} className="text-[#C87533]" />
                        <span>Add set</span>
                      </button>

                      {/* Rest, Note, Details, Plates compact flat buttons */}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRestPopoverExId(showRestPicker ? null : exercise.id)}
                          aria-label={`Rest duration ${formatRestChip(restSec)}`}
                          className="min-h-[44px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5 tabular-nums"
                        >
                          <Clock size={14} className="text-[#C87533]" />
                          <span>Rest {formatRestChip(restSec)}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenExerciseNoteIds((prev) => ({
                              ...prev,
                              [exercise.id]: !isNoteOpen,
                            }))
                          }
                          className="min-h-[44px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5"
                        >
                          <FileText size={14} className="text-[#C87533]" />
                          <span>{exNote ? 'Edit note' : 'Note'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            haptics.light();
                            setDetailExerciseId(exercise.id);
                          }}
                          className="min-h-[44px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5"
                        >
                          <Info size={14} className="text-[#C87533]" />
                          <span>Details</span>
                        </button>

                        {settings?.plateCalculatorEnabled !== false &&
                          isBarbellExercise(exercise) &&
                          maxRowWeight > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPlateCalcExId(plateCalcExId === exercise.id ? null : exercise.id)
                              }
                              className={cn(
                                'min-h-[44px] px-3 rounded-[12px] text-[0.8125rem] font-medium inline-flex items-center',
                                plateCalcExId === exercise.id
                                  ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                                  : 'bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0]'
                              )}
                            >
                              Plates
                            </button>
                          )}
                      </div>

                      {showRestPicker && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {REST_PRESETS.map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => setExerciseRestPref(exercise.id, sec)}
                              className={cn(
                                'min-h-[40px] h-[40px] min-w-[44px] px-3.5 rounded-full text-[0.8125rem] font-medium tabular-nums inline-flex items-center justify-center',
                                UI_TOKENS.hitY,
                                restSec === sec
                                  ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                                  : 'bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                              )}
                            >
                              {formatRestChip(sec)}
                            </button>
                          ))}
                        </div>
                      )}

                      {plateCalcExId === exercise.id && (
                        <div className="mt-2 pt-2 border-t border-[#26282C]">
                          <PlateCalculator weight={maxRowWeight} />
                        </div>
                      )}

                      {exercise.category !== 'Warmup' && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#26282C]">
                          <span className="text-[0.75rem] font-medium uppercase tracking-wider text-[#B5B5B5]">
                            Tempo
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {TEMPO_OPTIONS.map((opt) => {
                              const selectedTempo =
                                tempoMap[exercise.id] ||
                                getExerciseTempo(exercise.id, settings?.tempoSignature);
                              const isSelected = selectedTempo === opt.code;
                              return (
                                <button
                                  key={opt.code}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => {
                                    haptics.light();
                                    const next = setExerciseTempo(exercise.id, opt.code);
                                    setTempoMap(next);
                                  }}
                                  className={cn(
                                    'min-h-[40px] h-[40px] min-w-[44px] px-3.5 rounded-full text-[0.8125rem] font-medium tabular-nums inline-flex items-center justify-center',
                                    UI_TOKENS.hitY,
                                    isSelected
                                      ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                                      : 'bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                                  )}
                                >
                                  {opt.code}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {isNoteOpen && (
                        <div className="mt-2 pt-2 border-t border-[#26282C] space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[0.75rem] font-medium text-[#B5B5B5]">Exercise note</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
                                {exNote.length}/{EXERCISE_NOTE_MAX_LENGTH}
                              </span>
                              {exNote.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleExerciseNoteChange(exercise.id, '');
                                    setOpenExerciseNoteIds((prev) => ({
                                      ...prev,
                                      [exercise.id]: false,
                                    }));
                                  }}
                                  className="min-h-[44px] min-w-[44px] px-2 text-[0.75rem] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center justify-center"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                          <textarea
                            rows={2}
                            maxLength={EXERCISE_NOTE_MAX_LENGTH}
                            aria-label={`${exercise.name} note`}
                            placeholder="Seat pin, grip width, cues..."
                            value={exNote}
                            onChange={(e) => handleExerciseNoteChange(exercise.id, e.target.value)}
                            className="w-full p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] focus:outline-none focus:border-[#C87533] resize-none"
                          />
                        </div>
                      )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            };

            return (
              <div className="space-y-3">
                {renderBlocks.map((block, bIdx) => {
                  if (block.groupId && block.items.length >= 2) {
                    const label = supersetGroupLabels[block.groupId] || 'Superset';
                    return (
                      <Reveal key={`${block.groupId}-${bIdx}`} index={bIdx} className="mt-0 sm:mt-2">
                        <div className="flex items-center justify-between px-1 mb-1.5">
                          <span className="text-[12px] font-semibold tracking-widest uppercase text-[#C87533]">
                            SUPERSET
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUngroupSuperset(block.groupId!)}
                            aria-label={`Ungroup ${label}`}
                            className="min-h-[44px] px-2 text-[12px] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center gap-1 bg-transparent"
                          >
                            <Unlink size={13} aria-hidden="true" />
                            <span>Ungroup</span>
                          </button>
                        </div>
                        <div className="space-y-0">
                          {block.items.map(({ exercise, globalIndex }) =>
                            renderExerciseRow(exercise, globalIndex)
                          )}
                        </div>
                      </Reveal>
                    );
                  }
                  return block.items.map(({ exercise, globalIndex }) => (
                    <Reveal key={exercise.id} index={globalIndex}>
                      {renderExerciseRow(exercise, globalIndex)}
                    </Reveal>
                  ));
                })}
              </div>
            );
          })()}

          {/* Workout note editor when opened */}
          {(showWorkoutNoteEditor || workoutNote.length > 0) && dayExercises.length > 0 && (
            <div className="mt-0 mb-3 sm:mt-3 sm:mb-0 rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="workout-note-input" className="text-[13px] font-medium text-[#B5B5B5]">
                  Workout note
                </label>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-[#B5B5B5] tabular-nums">
                    {workoutNote.length}/{WORKOUT_NOTE_MAX_LENGTH}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleWorkoutNoteChange('');
                      setShowWorkoutNoteEditor(false);
                    }}
                    className="min-h-[44px] min-w-[44px] px-2 text-[12px] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center justify-center"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <textarea
                id="workout-note-input"
                rows={2}
                maxLength={WORKOUT_NOTE_MAX_LENGTH}
                placeholder="Session focus, fatigue, or adjustments..."
                value={workoutNote}
                onChange={(e) => handleWorkoutNoteChange(e.target.value)}
                className="w-full min-h-[64px] p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[15px] text-[#F2F2F0] placeholder:text-[#B5B5B5] focus:outline-none focus:border-[#C87533] resize-none"
              />
            </div>
          )}
          </div>

          {/* Desktop 5-col sticky Session Summary & Sidebar (mobile uses bottom CTA) */}
          <aside className="lg:col-span-5 min-w-0 flex flex-col gap-3 lg:sticky lg:top-[72px]">
            <section
              aria-label="Session summary"
              className="hidden lg:flex flex-col gap-3 rounded-[16px] bg-[#17181A] border border-[#26282C] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#C87533]">
                    {hasActiveSession ? 'In progress' : 'Session overview'}
                  </span>
                  <h2 className="text-[1.0625rem] font-semibold text-[#F2F2F0] truncate">
                    {PLAN_LABELS[activePlan]} · {formatSplitDayChipLabel(activeDay)}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#0E0F10] border border-[#26282C] text-[12px] font-semibold text-[#B5B5B5] shrink-0">
                  Week {activeVariant}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3">
                  <div className="text-[12px] text-[#B5B5B5]">Sets</div>
                  <div className="text-[1rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                    {totalDoneSets}/{totalSets}
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3">
                  <div className="text-[12px] text-[#B5B5B5]">Volume</div>
                  <div className="text-[1rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                    {totalSessionVolume.toLocaleString()} kg
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3">
                  <div className="text-[12px] text-[#B5B5B5]">
                    {hasActiveSession ? 'Elapsed' : 'Est. time'}
                  </div>
                  <div className="text-[1rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                    {hasActiveSession ? formatElapsed(workoutElapsedTime) : `${estimatedMinutes} min`}
                  </div>
                </div>
              </div>

              {!hasActiveSession && lastFinishedSummary && (
                <button
                  type="button"
                  onClick={() => openLastFinishedSummary(lastFinishedSummary)}
                  className="w-full h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[13px] font-medium flex items-center justify-between px-3"
                >
                  <span className="truncate">
                    Last summary: {lastFinishedSummary.session.name || 'Workout'}
                  </span>
                  <span className="text-[#C87533] font-semibold shrink-0 ml-2">View</span>
                </button>
              )}

              {!hasActiveSession ? (
                <button
                  type="button"
                  onClick={() => {
                    haptics.success();
                    setHasInProgressEdits(true);
                    startWorkoutTimer();
                  }}
                  className="w-full min-h-[52px] h-[52px] rounded-[12px] bg-[#FF6B6B] text-[#0E0F10] text-[15px] font-semibold flex items-center justify-center active:scale-[0.98] transition-transform duration-120 ease-out"
                >
                  Start Workout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    setShowFinishConfirm(true);
                  }}
                  className="w-full min-h-[52px] h-[52px] rounded-[12px] bg-[#FF6B6B] text-[#0E0F10] text-[15px] font-semibold flex items-center justify-center active:scale-[0.98] transition-transform duration-120 ease-out"
                >
                  Finish
                </button>
              )}
            </section>

            {/* 9. Secondary actions */}
            <div className="mt-0 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[15px] font-medium text-[#F2F2F0] inline-flex items-center gap-1.5"
              >
                <Plus size={16} className="text-[#C87533]" />
                <span>Add exercise</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setIsSupersetSelectMode(false);
                  setSupersetSelection([]);
                  setIsDeleteMode(!isDeleteMode);
                }}
                className={cn(
                  'h-[48px] px-4 rounded-[12px] text-[15px] font-medium inline-flex items-center',
                  isDeleteMode
                    ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                    : 'bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                )}
              >
                {isDeleteMode ? 'Done editing' : 'Manage split'}
              </button>

              {dayExercises.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setIsDeleteMode(false);
                    setSupersetSelection([]);
                    setIsSupersetSelectMode((v) => !v);
                  }}
                  className={cn(
                    'h-[48px] px-4 rounded-[12px] text-[15px] font-medium inline-flex items-center gap-1.5',
                    isSupersetSelectMode
                      ? 'bg-[#C87533] text-[#0E0F10] font-semibold'
                      : 'bg-[#17181A] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                  )}
                >
                  <Link2 size={16} aria-hidden="true" />
                  <span>{isSupersetSelectMode ? 'Cancel superset' : 'Group superset'}</span>
                </button>
              )}

              {dayExercises.length > 0 && !showWorkoutNoteEditor && !workoutNote && (
                <button
                  type="button"
                  onClick={() => setShowWorkoutNoteEditor(true)}
                  className="h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[15px] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center gap-1.5"
                >
                  <FileText size={16} aria-hidden="true" />
                  <span>Workout note</span>
                </button>
              )}

              {!isRestDay(activeDay) && totalDoneSets === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    setSplitDayRestOverride(activePlan, activeDay, true);
                    setLoggedRestDay(todayDateKey, true);
                    showToast(`${formatSplitDayChipLabel(activeDay)} marked as rest day`, 'success');
                  }}
                  className="h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[15px] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center"
                >
                  Mark rest day
                </button>
              )}
              {(hasActiveSession || hasInProgressEdits) && (
                <button
                  type="button"
                  onClick={handleDiscardActiveWorkout}
                  className="h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[15px] font-medium text-[#C87533] inline-flex items-center gap-1.5"
                >
                  <Trash2 size={16} aria-hidden="true" />
                  <span>Discard workout</span>
                </button>
              )}
            </div>

            {quickLogTiles.length > 0 && (
              <ScrollFadeStrip fadeColor="#0E0F10" scrollerClassName="flex gap-2 py-0 sm:py-0.5 items-center scroll-smooth">
                <span className="text-[12px] text-[#B5B5B5] shrink-0">Recent:</span>
                {quickLogTiles.map((exId) => {
                  const ex = getExerciseById(exId, allExercises);
                  if (!ex) return null;
                  return (
                    <button
                      key={exId}
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setDetailExerciseId(exId);
                      }}
                      className={cn(
                        'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full bg-[#17181A] border border-[#26282C] text-[13px] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] inline-flex items-center justify-center'
                      )}
                    >
                      {ex.name}
                    </button>
                  );
                })}
              </ScrollFadeStrip>
            )}
          </aside>
        </div>
      )}

      {/* 8. Mobile sticky bottom CTA (above bottom nav / safe-area) */}
      {(!isViewingRestDay || hasActiveSession) && (
        <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] z-30 pt-2 pb-2 bg-[#0E0F10] space-y-2 lg:hidden">
          {!hasActiveSession && lastFinishedSummary && (
            <button
              type="button"
              onClick={() => openLastFinishedSummary(lastFinishedSummary)}
              className="w-full h-[44px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] text-[13px] font-medium flex items-center justify-between px-3"
            >
              <span className="truncate">
                Last summary: {lastFinishedSummary.session.name || 'Workout'}
              </span>
              <span className="text-[#C87533] font-semibold shrink-0 ml-2">View</span>
            </button>
          )}
          {!hasActiveSession ? (
            <button
              type="button"
              onClick={() => {
                haptics.success();
                setHasInProgressEdits(true);
                startWorkoutTimer();
              }}
              className="w-full min-h-[52px] h-[52px] rounded-[12px] bg-[#FF6B6B] text-[#0E0F10] text-[15px] font-semibold flex items-center justify-center active:scale-[0.98] transition-transform duration-120 ease-out"
            >
              Start Workout
            </button>
          ) : (
            <button
              ref={finishButtonRef}
              type="button"
              onClick={() => {
                haptics.medium();
                setShowFinishConfirm(true);
              }}
              className="w-full min-h-[52px] h-[52px] rounded-[12px] bg-[#FF6B6B] text-[#0E0F10] text-[15px] font-semibold flex items-center justify-center active:scale-[0.98] transition-transform duration-120 ease-out"
            >
              Finish
            </button>
          )}
        </div>
      )}

      {detailExercise && (
        <UnifiedExerciseDetailModal
          exercise={detailExercise}
          onClose={() => setDetailExerciseId(null)}
          customMuscleImage={
            detailExercise.id !== 'lateral-raise'
              ? customAssets[detailExercise.id]?.customAnatomyImage
              : undefined
          }
          defaultRestSeconds={getExerciseRest(detailExercise.id)}
          onStartRest={(sec) => {
            haptics.medium();
            startTimer(sec, detailExercise.name);
          }}
          rightSlot={
            detailExercise.id !== 'lateral-raise' ? (
              <>
                <button
                  type="button"
                  onClick={handleImageUpload}
                  aria-label="Upload custom image"
                  className={cn(
                    'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#F2F2F0] hover:text-white active:scale-[0.98] transition-transform',
                    EXERCISE_UI.focusRing
                  )}
                >
                  <Camera size={18} />
                </button>
                {customAssets[detailExercise.id]?.customAnatomyImage && (
                  <button
                    type="button"
                    onClick={handleDeleteImage}
                    aria-label="Remove custom image"
                    className={cn(
                      'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#C87533] active:scale-[0.98] transition-transform',
                      EXERCISE_UI.focusRing
                    )}
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </>
            ) : undefined
          }
        />
      )}

      <AnimatePresence>
        {showHistory && (
          <HistoryOverlay
            onClose={() => setShowHistory(false)}
            onLoadSession={loadPastSession}
          />
        )}
        {showPumpMode && <PumpMode onClose={() => setShowPumpMode(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {showAddModal && (
          <motion.div
            {...BACKDROP_MOTION_PROPS}
            className="fixed inset-0 z-[300] bg-black/75 flex flex-col justify-end"
          >
            <motion.div
              {...SHEET_MOTION_PROPS}
              className="h-[80vh] max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border w-full mx-auto bg-[#17181A] border-t border-[#26282C] rounded-t-[16px] flex flex-col p-4 md:px-6 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] gap-3"
            >
              <div className={UI_TOKENS.sheetHandle} aria-hidden="true" />
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Add exercise</h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomExerciseModal(true)}
                    className="h-[48px] px-3.5 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center gap-1.5"
                  >
                    <Plus size={16} aria-hidden="true" />
                    <span>New custom</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    aria-label="Close"
                    className="w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#F2F2F0]"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#B5B5B5]" size={18} />
                <input
                  type="text"
                  placeholder="Search exercises"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-[48px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] rounded-[12px] pl-10 pr-4 text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] focus:outline-none"
                />
              </div>

              {(() => {
                const filtered = getFilteredAlternatives();
                const currentIds = new Set(dayExercises.map((e) => e.id));
                const totalAvailable = allExercises.filter((e) => !currentIds.has(e.id)).length;
                return (
                  <>
                    {searchQuery.trim() && (
                      <div className="text-[12px] text-[#B5B5B5] tabular-nums">
                        Showing {filtered.length} of {totalAvailable} exercises
                      </div>
                    )}
                    <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-[#26282C] -mx-4">
                      {filtered.length === 0 ? (
                        <div className="p-6 text-center space-y-1">
                          <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">No matching exercises</p>
                          <p className="text-[0.75rem] text-[#B5B5B5]">Try another search or create a custom exercise.</p>
                        </div>
                      ) : (
                        filtered.map((exercise) => {
                          const mediaBadge = getExerciseMediaBadge(exercise.id);
                          return (
                            <button
                              key={exercise.id}
                              type="button"
                              onClick={() => addExerciseToSplit(exercise.id)}
                              className="w-full min-h-[76px] px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0E0F10]/60 transition-colors text-left"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <ExerciseThumbnail
                                  exercise={exercise}
                                  customImage={customAssets[exercise.id]?.customAnatomyImage}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate">
                                    {exercise.name}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-[#B5B5B5] min-w-0">
                                    <span className="truncate">{exercise.category} · {exercise.equipment}</span>
                                    {exercise.isCustom && (
                                      <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[12px] font-semibold text-[#C87533] shrink-0">
                                        Custom
                                      </span>
                                    )}
                                    <span
                                      className={cn(
                                        'px-2 py-0.5 rounded-full border text-[12px] font-semibold leading-tight shrink-0',
                                        mediaBadge === 'Video'
                                          ? 'bg-[#C87533]/15 border-[#C87533]/50 text-[#C87533]'
                                          : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5]'
                                      )}
                                    >
                                      {mediaBadge}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <Plus size={20} className="text-[#C87533] shrink-0" />
                            </button>
                          );
                        })
                      )}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showCustomExerciseModal && (
        <CustomExerciseModal
          existingExercises={allExercises}
          onClose={() => setShowCustomExerciseModal(false)}
          onSaved={async (created) => {
            setShowCustomExerciseModal(false);
            await reloadCustomExercises();
            addExerciseToSplit(created.id);
          }}
        />
      )}

      <AnimatePresence>
        {showFinishConfirm && (
          <motion.div
            {...BACKDROP_MOTION_PROPS}
            className="fixed inset-0 z-[400] bg-black/75 flex items-center justify-center p-4"
          >
            <motion.div
              {...SHEET_MOTION_PROPS}
              className="w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 text-center"
            >
              <div className="space-y-2">
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Finish workout?</h2>
                <p className="text-[0.8125rem] text-[#B5B5B5]">
                  {totalDoneSets > 0
                    ? `Save ${totalDoneSets} completed ${totalDoneSets === 1 ? 'set' : 'sets'} (${totalSessionVolume.toLocaleString()} kg) and stop the timer.`
                    : 'No sets completed yet. End the active workout timer?'}
                </p>
              </div>
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowFinishConfirm(false);
                    finishWorkout();
                  }}
                  className="w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]"
                >
                  {totalDoneSets > 0 ? 'Finish and save' : 'End workout'}
                </button>
                <button
                  type="button"
                  onClick={handleDiscardActiveWorkout}
                  className="w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] rounded-[12px] text-[0.9375rem] font-medium"
                >
                  Discard workout
                </button>
                <button
                  type="button"
                  onClick={() => setShowFinishConfirm(false)}
                  className="w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] rounded-[12px] text-[0.9375rem] font-medium"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {exerciseToDelete && (
          <motion.div
            {...BACKDROP_MOTION_PROPS}
            className="fixed inset-0 z-[400] bg-black/75 flex items-center justify-center p-4"
          >
            <motion.div
              {...SHEET_MOTION_PROPS}
              className="w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 text-center"
            >
              <div className="space-y-2">
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Remove exercise?</h2>
                <p className="text-[0.8125rem] text-[#B5B5B5]">
                  Remove {resolveExerciseName(exerciseToDelete, undefined, allExercises)} from {formatSplitDayChipLabel(activeDay)}?
                </p>
              </div>
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={confirmDeleteExercise}
                  className="w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setExerciseToDelete(null)}
                  className="w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] rounded-[12px] text-[0.9375rem] font-medium"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSummaryPopup && summarySession && (
          <WorkoutSummaryPopup
            session={summarySession}
            duration={summaryDuration}
            totalPlannedSets={summaryTotalPlannedSets}
            readOnly={isSummaryReadOnly}
            onClose={handleSummaryClose}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showStaleSessionPrompt && (
          <motion.div
            {...BACKDROP_MOTION_PROPS}
            className="fixed inset-0 z-[450] bg-black/75 flex items-center justify-center p-4"
          >
            <motion.div
              {...SHEET_MOTION_PROPS}
              className="w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3 text-center"
            >
              <div className="w-12 h-12 mx-auto rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center">
                <Clock size={20} className="text-[#C87533]" />
              </div>

              <div className="space-y-2">
                <span className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]">
                  Session inactive
                </span>
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Resume workout?</h2>
                <p className="text-[0.8125rem] text-[#B5B5B5]">
                  {(() => {
                    const ageHours = staleSessionAgeMsRef.current
                      ? Math.floor(staleSessionAgeMsRef.current / (1000 * 60 * 60))
                      : 3;
                    return `Your in-progress session has been open for over ${ageHours} hours. Continue where you left off or discard it (your saved history stays safe).`;
                  })()}
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={handleContinueStaleSession}
                  className="w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]"
                >
                  Continue workout
                </button>
                <button
                  type="button"
                  onClick={handleDiscardStaleSession}
                  className="w-full h-[48px] bg-[#0E0F10] border border-[#26282C] text-[#C87533] rounded-[12px] font-medium text-[0.9375rem]"
                >
                  Discard session
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
