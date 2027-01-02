import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { dbService, initDB } from '../lib/db';
import { AnabolicNutrientTracker } from './AnabolicNutrientTracker';
import { useTimer } from '../contexts/TimerContext';
import { useSettings } from '../contexts/SettingsContext';
import { getAllExercises, resolveExerciseName } from '../lib/customExercises';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import { BodyMuscleMap, MuscleStatusLegend, TodayActionBar } from './BodyMuscleMap';
import { MuscleDetailSheet } from './MuscleDetailSheet';
import { UnifiedExerciseDetailModal } from './ExerciseDetailView';
import { Reveal, usePrefersReducedMotion } from './Reveal';
import { BACKDROP_MOTION_PROPS, SHEET_MOTION_PROPS } from '../lib/motion';
import { FirstSaveExportReminder } from './BackupTrustNotices';
import { ScrollFadeStrip } from './ScrollFadeStrip';
import {
  deriveSubMuscleStatuses,
  SubMuscleId,
} from '../lib/subMuscles';
import {
  SPLIT_DAYS,
  SPLIT_PLAN_LABELS,
  formatSplitDayChipLabel,
  getPlanDayExercises,
  getPlanDayFocusLabel,
  getStoredActivePlan,
  getTodayProgramSummary,
  getTodaySplitDay,
  isEffectiveRestDay,
  getLoggedRestDays,
  isDateLoggedRestDay,
  setLoggedRestDay,
  toLocalDateKey,
} from '../lib/splitTemplates';
import { Exercise, WorkoutLog, RecoveryLog, SplitDay, SplitPlan } from '../types';
import { cn } from '../lib/utils';
import { haptics } from '../lib/haptics';
import { Check, ChevronRight, Play, Clock, X, Share2, TrendingUp } from 'lucide-react';
import { ShareWorkoutModal } from './ShareWorkoutModal';
import { UI_TOKENS } from '../lib/uiTokens';
import { useOpenSettings, useScrollContainerRef } from './Layout';
import { deriveWorkoutMetrics } from '../services/analyticsService';
import { countLoggedSets, filterValidLoggedSets } from '../lib/calculations';
import { computeWeeklyInsight } from '../lib/habits';

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export const ProtocolTab: React.FC<{ onTabChange?: (tab: string) => void }> = ({ onTabChange }) => {
  const { settings } = useSettings();
  const { isWorkoutTimerActive, startWorkoutTimer, startTimer } = useTimer();
  const openSettings = useOpenSettings();
  const scrollContainerRef = useScrollContainerRef();
  const modelLayerRef = useRef<HTMLDivElement>(null);
  const desktopOverlayRef = useRef<HTMLDivElement>(null);
  const mobileStackRef = useRef<HTMLDivElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>(() => getAllExercises());
  const [customExercises, setCustomExercises] = useState<Exercise[]>([]);
  const [customAssets, setCustomAssets] = useState<Record<string, { customAnatomyImage?: string }>>({});
  const [recoveryHistory, setRecoveryHistory] = useState<RecoveryLog[]>([]);
  const [activePlan, setActivePlan] = useState<SplitPlan>(getStoredActivePlan);
  const [activeDay, setActiveDay] = useState<SplitDay>(() => getTodaySplitDay());
  const [loggedRestDays, setLoggedRestDays] = useState<string[]>(getLoggedRestDays);
  const [restOverrideTick, setRestOverrideTick] = useState(0);
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutLog | null>(null);
  const [shareWorkout, setShareWorkout] = useState<WorkoutLog | null>(null);
  const [selectedSubMuscleId, setSelectedSubMuscleId] = useState<SubMuscleId | null>(null);
  const [selectedDetailExercise, setSelectedDetailExercise] = useState<Exercise | null>(null);
  const [inProgressSetCount, setInProgressSetCount] = useState<number>(0);
  const [fatigueData, setFatigueData] = useState<{ date: string; fatigue: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const syncInProgressSession = () => {
    try {
      const raw = localStorage.getItem('sculptr_in_progress_session');
      if (raw) {
        const parsed = JSON.parse(raw);
        const session: WorkoutLog | undefined = parsed?.session;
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

  useEffect(() => {
    syncInProgressSession();
    window.addEventListener('storage', syncInProgressSession);
    return () => window.removeEventListener('storage', syncInProgressSession);
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const [allWorkouts, customList, assets] = await Promise.all([
          dbService.getWorkouts(),
          dbService.getCustomExercises(),
          dbService.getAllCustomAssets(),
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
            (acc, ex) => acc + filterValidLoggedSets(ex.sets).filter((s) => s.velocityState === 'Low').length,
            0
          );
          return {
            date: new Date(w.date).toLocaleDateString(),
            fatigue: totalSets > 0 ? (velocityLossSets / totalSets) * 100 : 0,
          };
        });
        setFatigueData(trend);

        const allRecovery = await (await initDB()).getAll('recovery');
        const decrypted = await Promise.all(allRecovery.map((item: any) => dbService.getRecovery(item.date)));
        if (!mounted) return;
        setRecoveryHistory(
          decrypted
            .filter((r): r is RecoveryLog => !!r && Boolean(r.date))
            .sort((a, b) => b.date.localeCompare(a.date))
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
      setRestOverrideTick((t) => t + 1);
    };
    window.addEventListener('sculptr-data-changed', handleSync);
    return () => {
      mounted = false;
      window.removeEventListener('sculptr-data-changed', handleSync);
    };
  }, []);

  const handleSelectDay = (day: SplitDay) => {
    haptics.light();
    setActiveDay(day);
  };

  const sessionExercises = useMemo(() => {
    return getPlanDayExercises(activePlan, activeDay, 1, settings?.customSplits || {});
  }, [activePlan, activeDay, settings?.customSplits]);

  const isRest = useMemo(() => {
    void restOverrideTick;
    return isEffectiveRestDay(activePlan, activeDay);
  }, [activePlan, activeDay, restOverrideTick]);
  const focusLabel = isRest ? 'Rest day' : getPlanDayFocusLabel(activePlan, activeDay);
  const todayDateKey = toLocalDateKey(new Date());
  const todayRestLogged = isDateLoggedRestDay(todayDateKey);

  const targetMuscles = useMemo(() => {
    const set = new Set<string>();
    sessionExercises.forEach((ex) => {
      ex.primaryMuscles.forEach((m) => set.add(m));
    });
    return Array.from(set).slice(0, 4);
  }, [sessionExercises]);

  const targetMuscleReadiness = useMemo(() => {
    if (isRest || targetMuscles.length === 0) {
      return { status: 'rest' as const, label: 'Scheduled recovery day', detail: '' };
    }

    const nowMs = Date.now();
    const matchingWorkouts = workouts.filter((w) =>
      w.exercises.some((exLog) => {
        if (countLoggedSets(exLog.sets) === 0) return false;
        const ex = allExercises.find((item) => item.id === exLog.exerciseId);
        return ex?.primaryMuscles.some((m) => targetMuscles.includes(m));
      })
    );

    if (matchingWorkouts.length === 0) {
      return {
        status: 'no_data' as const,
        label: 'No recent training for these muscles',
        detail: '',
      };
    }

    const latestMatch = matchingWorkouts[0];
    const hoursSince = Math.max(0, (nowMs - new Date(latestMatch.date).getTime()) / (1000 * 60 * 60));
    const daysSince = Math.floor(hoursSince / 24);
    const timeAgoText = hoursSince < 24 ? `${Math.round(hoursSince)}h ago` : `${daysSince}d ago`;

    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 2);
    const cutoffKey = toLocalDateKey(cutoff);
    const recentValidSleep = recoveryHistory
      .filter(
        (r) =>
          Boolean(r.date) &&
          r.date >= cutoffKey &&
          r.date <= todayKey &&
          typeof r.sleepHours === 'number' &&
          Number.isFinite(r.sleepHours) &&
          r.sleepHours > 0
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    const hasTodaySleep = recentValidSleep.some((r) => r.date === todayKey);
    const avgSleep =
      hasTodaySleep && recentValidSleep.length > 0
        ? recentValidSleep.slice(0, 3).reduce((a, b) => a + b.sleepHours, 0) /
          Math.min(3, recentValidSleep.length)
        : null;

    if (hoursSince < 36) {
      return {
        status: 'recovering' as const,
        label: `Recently trained (${timeAgoText}) · recovery est.`,
        detail: avgSleep !== null ? `Avg sleep ${avgSleep.toFixed(1)}h` : '',
      };
    }

    return {
      status: 'ready' as const,
      label: `Ready (recovery est.) · last trained ${timeAgoText}`,
      detail: avgSleep !== null ? `Avg sleep ${avgSleep.toFixed(1)}h` : '',
    };
  }, [isRest, targetMuscles, workouts, recoveryHistory, allExercises]);

  const subMuscleStatuses = useMemo(
    () => deriveSubMuscleStatuses(workouts, allExercises),
    [workouts, allExercises]
  );

  const selectedSubMuscleStatus = selectedSubMuscleId
    ? subMuscleStatuses[selectedSubMuscleId]
    : null;

  const weekDays = useMemo(() => {
    void restOverrideTick;
    const start = getStartOfWeek(new Date());
    const todayKey = toLocalDateKey(new Date());
    const workoutDateKeys = new Set(workouts.map((w) => toLocalDateKey(new Date(w.date))));
    const loggedRestSet = new Set(loggedRestDays);
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return labels.map((label, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      const key = toLocalDateKey(d);
      const splitDay = SPLIT_DAYS[idx] || 'Day 1';
      return {
        label,
        dateNum: d.getDate(),
        key,
        isToday: key === todayKey,
        hasWorkout: workoutDateKeys.has(key),
        isLoggedRest: loggedRestSet.has(key),
        isPlannedRest: isEffectiveRestDay(activePlan, splitDay),
      };
    });
  }, [workouts, loggedRestDays, activePlan, restOverrideTick]);

  const weeklyWorkoutCount = useMemo(() => {
    const weekKeys = new Set(weekDays.map((w) => w.key));
    return workouts.filter((w) => weekKeys.has(toLocalDateKey(new Date(w.date)))).length;
  }, [weekDays, workouts]);

  const todayProgram = useMemo(() => {
    void restOverrideTick;
    return getTodayProgramSummary(activePlan, new Date(), settings?.customSplits || {});
  }, [activePlan, settings?.customSplits, restOverrideTick]);
  const todaySplitDay = todayProgram.todaySplitDay;
  const todayIsRest = todayProgram.isRest;
  const todayFocusLabel = todayProgram.focusLabel;

  const hasLoggedSetsInSession = inProgressSetCount > 0;
  const todayHasActiveSession = !todayIsRest && (isWorkoutTimerActive || hasLoggedSetsInSession);
  const recentWorkouts = workouts.slice(0, 3);
  const lastWorkout = workouts[0] || null;
  const lastFatigue = fatigueData.length > 0 ? fatigueData[fatigueData.length - 1].fatigue : 0;

  const weeklyInsight = useMemo(
    () =>
      computeWeeklyInsight({
        workouts,
        activePlan,
        allExercises,
        customSplits: settings?.customSplits,
      }),
    [workouts, activePlan, allExercises, settings?.customSplits]
  );

  const startDaySession = (dayToStart: SplitDay, dayIsRest: boolean) => {
    haptics.medium();
    try {
      localStorage.setItem('sculptr_active_plan', activePlan);
      localStorage.setItem('sculptr_active_day', dayToStart);
      if (dayIsRest) {
        localStorage.setItem('sculptr_free_session_day', dayToStart);
      }
    } catch {}
    if (!isWorkoutTimerActive && !dayIsRest) {
      startWorkoutTimer();
    }
    onTabChange?.('training');
  };

  const handleStartOrContinue = () => startDaySession(activeDay, isRest);
  const handleStartToday = () => startDaySession(todaySplitDay, todayIsRest);
  const handleStartFirstWorkout = () => {
    if (todayIsRest) {
      startDaySession('Day 1', false);
      return;
    }
    handleStartToday();
  };

  const formatDuration = (sec?: number) => {
    if (!sec || !Number.isFinite(sec) || sec <= 0) return null;
    if (sec < 60) return `${Math.round(sec)}s`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  };

  const getWorkoutSummary = (w: WorkoutLog) => {
    const metrics = deriveWorkoutMetrics(w);
    return { sets: metrics.setCount, volume: metrics.totalVolume };
  };

  // Direct 1:1 scroll-driven reveal (no CSS transition, no lerp, zero React re-renders).
  // REVEAL_DISTANCE = 420px; model translates +24px -> 0px (scale never changes).
  // Geometry (vh, isDesktop, exitDrop, marginBottom) is cached on mount/resize only —
  // the scroll rAF reads scrollTop once and writes ONLY transform: translate3d(...).
  useLayoutEffect(() => {
    const REVEAL_DISTANCE = 420;
    const MODEL_START_TY = 24;
    let rafId = 0;

    if (prefersReducedMotion) {
      const modelEl = modelLayerRef.current;
      const mobileEl = mobileStackRef.current;
      const deskGlassEl = desktopOverlayRef.current;
      if (modelEl) modelEl.style.transform = 'none';
      if (mobileEl) {
        mobileEl.style.transform = 'none';
        mobileEl.style.marginBottom = '0px';
      }
      if (deskGlassEl) deskGlassEl.style.transform = 'none';
      return;
    }

    const scroller = scrollContainerRef.current;
    let cachedVh = scroller?.clientHeight || window.innerHeight || 844;
    let cachedIsDesktop = window.innerWidth >= 1024;
    let cachedExitDrop = cachedVh - cachedVh * (cachedIsDesktop ? 0.66 : 0.67) + 24;

    const applyFrame = () => {
      rafId = 0;
      const rawScroll = scroller ? scroller.scrollTop : window.scrollY;
      const s = Math.max(0, Math.min(REVEAL_DISTANCE, rawScroll));
      const p = s / REVEAL_DISTANCE;

      const modelEl = modelLayerRef.current;
      if (modelEl) {
        const modelTy = (1 - p) * MODEL_START_TY;
        modelEl.style.transform = `translate3d(0, ${modelTy.toFixed(2)}px, 0)`;
      }

      const mobileEl = mobileStackRef.current;
      const deskGlassEl = desktopOverlayRef.current;

      if (!cachedIsDesktop) {
        if (mobileEl) {
          const stackTy = s + p * cachedExitDrop;
          mobileEl.style.transform = `translate3d(0, ${stackTy.toFixed(2)}px, 0)`;
        }
      } else if (deskGlassEl) {
        const deskTy = p * cachedExitDrop;
        deskGlassEl.style.transform = `translate3d(0, ${deskTy.toFixed(2)}px, 0)`;
      }
    };

    const syncGeometry = () => {
      cachedVh = scroller?.clientHeight || window.innerHeight || 844;
      cachedIsDesktop = window.innerWidth >= 1024;
      cachedExitDrop = cachedVh - cachedVh * (cachedIsDesktop ? 0.66 : 0.67) + 24;

      const mobileEl = mobileStackRef.current;
      const deskGlassEl = desktopOverlayRef.current;
      if (!cachedIsDesktop) {
        if (deskGlassEl) deskGlassEl.style.transform = '';
        if (mobileEl) {
          mobileEl.style.marginBottom = `${Math.round(REVEAL_DISTANCE + cachedExitDrop)}px`;
        }
      } else {
        if (mobileEl) {
          mobileEl.style.transform = '';
          mobileEl.style.marginBottom = '';
        }
      }

      applyFrame();
    };

    const scheduleFrame = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyFrame);
    };

    syncGeometry();

    scroller?.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', syncGeometry, { passive: true });
    let ro: ResizeObserver | null = null;
    if (scroller && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncGeometry);
      ro.observe(scroller);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      scroller?.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', syncGeometry);
      ro?.disconnect();
    };
  }, [scrollContainerRef, prefersReducedMotion]);

  const todayWorkoutLabel = todayIsRest ? 'Rest day' : todayFocusLabel || 'Upper body';
  const todayWeekCountText = `${weeklyWorkoutCount} this week`;
  const todayStartLabel =
    todayHasActiveSession && hasLoggedSetsInSession
      ? `Resume (${inProgressSetCount})`
      : todayHasActiveSession
      ? 'Open'
      : todayIsRest
      ? 'Train'
      : 'Start';
  const todayStartAriaLabel =
    todayHasActiveSession && hasLoggedSetsInSession
      ? `Resume workout (${inProgressSetCount} sets logged)`
      : todayHasActiveSession
      ? 'Open active workout'
      : todayIsRest
      ? 'Open Train'
      : `Start ${todayFocusLabel || 'workout'}`;

  return (
    <div className="w-full lg:max-w-[1180px] lg:mx-auto lg:px-6 lg:box-border lg:pb-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start flex flex-col">
      <h1 className="sr-only">Sculptr Lab Home</h1>
      {/* 1) Sticky 100dvh 3D Figure Hero inside tall scroll track (420px reveal distance) */}
      <div
        ref={heroTrackRef}
        data-hero-scroll-track="true"
        className={cn(
          'relative w-full lg:col-span-5 min-w-0 z-0',
          prefersReducedMotion ? 'h-[100dvh]' : 'h-[calc(100dvh+420px)] lg:h-[calc(100dvh+420px)]'
        )}
      >
        <div className="sticky top-0 h-[100dvh] w-full">
          <BodyMuscleMap
            statuses={subMuscleStatuses}
            selectedSubMuscleId={selectedSubMuscleId}
            onSelectSubMuscle={(subId) => {
              haptics.light();
              setSelectedSubMuscleId((prev) => (prev === subId ? null : subId));
            }}
            onClearSelection={() => setSelectedSubMuscleId(null)}
            onOpenSettings={openSettings}
            todayWorkoutName={todayWorkoutLabel}
            isRestDay={todayIsRest}
            weekCountText={todayWeekCountText}
            startLabel={todayStartLabel}
            startAriaLabel={todayStartAriaLabel}
            onStartToday={handleStartToday}
            heroReveal={true}
            modelLayerRef={modelLayerRef}
            desktopOverlayRef={desktopOverlayRef}
          />
        </div>
      </div>

      {/* 2) Mobile frosted glass stack (starts at ~67dvh covering below knees, translates down to p=1 then flows naturally)
             & Desktop right-column tracking cards */}
      <div
        ref={mobileStackRef}
        data-hero-glass-stack="true"
        className={cn(
          'relative z-20 w-full max-w-2xl md:max-w-3xl lg:max-w-none mx-auto px-3.5 sm:px-4 md:px-6 lg:px-0 pt-3.5 lg:pt-4 pb-6 lg:pb-0 lg:col-span-7 flex flex-col gap-3.5 sm:gap-4 min-w-0 rounded-t-[24px] lg:rounded-none bg-[#0B0C0E]/74 lg:bg-transparent backdrop-blur-[18px] lg:backdrop-blur-none backdrop-saturate-[140%] lg:backdrop-saturate-100 border-t border-white/[0.16] lg:border-t-0 shadow-[0_-12px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] lg:shadow-none',
          prefersReducedMotion
            ? 'mt-0'
            : 'mt-[calc(-33dvh-420px)] lg:mt-0 will-change-transform lg:will-change-auto'
        )}
      >
        {/* Mobile-only Legend + TODAY bar (also shown inline on desktop when reduced motion disables overlay parallax) */}
        <div className={cn('flex flex-col gap-2.5', !prefersReducedMotion && 'lg:hidden')}>
          <MuscleStatusLegend />
          <TodayActionBar
            todayWorkoutName={todayWorkoutLabel}
            weekCountText={todayWeekCountText}
            startLabel={todayStartLabel}
            startAriaLabel={todayStartAriaLabel}
            onStartToday={handleStartToday}
          />
        </div>

        <FirstSaveExportReminder
          onExportClick={openSettings}
          actionLabel="Export backup"
        />

        {/* Today's schedule & workout first on mobile and desktop */}
        <Reveal as="section" delay={0} className="glass-card p-4 lg:p-5 flex flex-col gap-3">
          {/* Row 1: Selected day label + plan title + contextual action */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
              <span className="text-[12px] font-semibold text-[#E8964F] uppercase tracking-[0.04em] shrink-0">
                {activeDay === todaySplitDay
                  ? hasLoggedSetsInSession
                    ? 'Active'
                    : isWorkoutTimerActive
                    ? 'Timer'
                    : 'Scheduled'
                  : isRest
                  ? 'Rest'
                  : formatSplitDayChipLabel(activeDay)}
              </span>
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight truncate">
                {SPLIT_PLAN_LABELS[activePlan]} · {focusLabel}
              </h2>
            </div>

            {isRest ? (
              <button
                type="button"
                onClick={() => {
                  const next = !todayRestLogged;
                  setLoggedRestDay(todayDateKey, next);
                  setLoggedRestDays(getLoggedRestDays());
                  haptics.success();
                }}
                className={cn(
                  'min-h-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 glass-press cursor-pointer',
                  todayRestLogged
                    ? 'glass-chip border-[#C87533] text-[#F0A35E]'
                    : 'glass-primary-cta rounded-full'
                )}
              >
                <Check size={13} aria-hidden="true" />
                {todayRestLogged ? 'Logged' : 'Log rest'}
              </button>
            ) : activeDay !== todaySplitDay ? (
              <button
                type="button"
                onClick={handleStartOrContinue}
                className="min-h-[44px] h-[44px] px-3.5 rounded-full glass-chip glass-press text-[#F2F2F0] text-[0.8125rem] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:border-[#C87533] cursor-pointer"
              >
                <Play size={12} fill="currentColor" className="text-[#E8964F]" aria-hidden="true" />
                {`Open ${formatSplitDayChipLabel(activeDay)}`}
              </button>
            ) : null}
          </div>

          {/* Row 2: single-line meta + readiness (or rest free-session link) */}
          {!isRest && sessionExercises.length > 0 ? (
            <div className="flex flex-col gap-0.5 min-w-0">
              <p className="text-[0.8125rem] text-[#AEB4BD] leading-tight truncate tabular-nums">
                {sessionExercises.length} exercises ·{' '}
                {sessionExercises.reduce((acc, ex) => acc + (ex.category === 'Warmup' ? 2 : 3), 0)} sets
                {targetMuscles.length > 0 ? ` · ${targetMuscles.join(', ')}` : ''}
              </p>
              <p
                className={cn(
                  'text-[0.75rem] leading-tight truncate tabular-nums',
                  targetMuscleReadiness.status === 'ready' || targetMuscleReadiness.status === 'recovering'
                    ? 'text-[#E8964F]'
                    : 'text-[#AEB4BD]'
                )}
              >
                {targetMuscleReadiness.label}
                {targetMuscleReadiness.detail ? ` · ${targetMuscleReadiness.detail}` : ''}
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 min-w-0">
              <p className="text-[0.8125rem] text-[#AEB4BD] leading-tight truncate">
                {todayRestLogged
                  ? 'Rest day logged · streak intact'
                  : 'Scheduled recovery day'}
              </p>
              <button
                type="button"
                onClick={handleStartOrContinue}
                className={cn(
                  'min-h-[36px] text-[0.8125rem] font-medium text-[#E8964F] whitespace-nowrap shrink-0 inline-flex items-center gap-1 bg-transparent cursor-pointer',
                  UI_TOKENS.hitY
                )}
              >
                <Play size={12} fill="currentColor" aria-hidden="true" />
                Free session
              </button>
            </div>
          )}

          {/* Prominent Start CTA when starting first workout or ready to start today */}
          {!isLoading && (workouts.length === 0 || (!isRest && activeDay === todaySplitDay)) && (
            <button
              type="button"
              onClick={workouts.length === 0 ? handleStartFirstWorkout : handleStartOrContinue}
              className="w-full h-[48px] glass-primary-cta glass-press text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              <span>
                {workouts.length === 0
                  ? 'Start first workout'
                  : hasLoggedSetsInSession
                  ? `Resume workout (${inProgressSetCount} sets)`
                  : isWorkoutTimerActive
                  ? 'Continue active workout'
                  : `Start ${focusLabel.toLowerCase()} workout`}
              </span>
            </button>
          )}

          {/* Row 3: D1-D6 / Rest selector (uniform 44px height) */}
          <ScrollFadeStrip scrollerClassName="flex items-center gap-1.5 px-0 py-1 scroll-smooth snap-x">
            {SPLIT_DAYS.map((day) => {
              const selected = day === activeDay;
              const isTodayDay = day === todaySplitDay;
              const dayRest = isEffectiveRestDay(activePlan, day);
              const chipLabel = formatSplitDayChipLabel(day);
              const isCompactCircle = !isTodayDay && chipLabel !== 'Rest';
              const dayFocus = dayRest ? 'Rest' : getPlanDayFocusLabel(activePlan, day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  title={`${day} · ${dayFocus}`}
                  aria-label={`${day} (${dayFocus})${isTodayDay ? ' · Today' : ''}`}
                  className={cn(
                    'shrink-0 whitespace-nowrap h-[44px] min-h-[44px] rounded-full text-[13px] font-medium inline-flex items-center justify-center gap-1 snap-start glass-press cursor-pointer',
                    isCompactCircle ? 'w-[44px] px-0' : 'min-w-[44px] px-2.5 sm:px-3.5',
                    selected
                      ? 'glass-primary-cta rounded-full font-semibold !text-[#0E0F10]'
                      : isTodayDay
                      ? 'glass-chip border-[1.5px] border-[#E8964F] text-[#F2F2F0]'
                      : dayRest
                      ? 'glass-chip text-[#AEB4BD]'
                      : 'glass-chip text-[#C9CED6] hover:text-[#F2F2F0]'
                  )}
                >
                  <span>{chipLabel}</span>
                  {isTodayDay && (
                    <span
                      className={cn(
                        'text-[12px] font-semibold leading-none',
                        selected ? 'text-[#0E0F10]/90' : 'text-[#E8964F]'
                      )}
                    >
                      Today
                    </span>
                  )}
                </button>
              );
            })}
          </ScrollFadeStrip>

          {/* Row 4: Week strip Mon-Sun 7 equal mini cells */}
          <div className="grid grid-cols-7 gap-1.5 pt-2.5 border-t border-white/[0.14]">
            {weekDays.map((day) => (
              <div
                key={day.key}
                className={cn(
                  'h-[48px] flex flex-col items-center justify-center rounded-[12px] transition-colors',
                  day.isToday
                    ? 'border-[1.5px] border-[#C87533] bg-[#C87533]/12'
                    : 'border border-transparent bg-white/[0.04]'
                )}
              >
                <span className={cn('text-[12px] font-medium leading-none', day.isToday ? 'text-[#E8964F]' : 'text-[#AEB4BD]')}>
                  {day.label[0]}
                </span>
                <span className="text-[12px] font-semibold text-[#F2F2F0] tabular-nums leading-tight mt-0.5">
                  {day.dateNum}
                </span>
                <span className="h-[14px] flex items-center justify-center">
                  {day.hasWorkout ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C87533]" aria-label="Completed" />
                  ) : day.isLoggedRest ? (
                    <span className="text-[11px] font-semibold text-[#E8964F] leading-none">R</span>
                  ) : day.isPlannedRest ? (
                    <span className="text-[11px] font-medium text-[#AEB4BD] leading-none">R</span>
                  ) : (
                    <span className="w-1 h-1 rounded-full bg-white/25" aria-hidden="true" />
                  )}
                </span>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="flex flex-col gap-4 min-w-0">
        <Reveal as="section" delay={20} className="glass-card p-4 lg:p-5">
          <AnabolicNutrientTracker velocityTrend={lastFatigue} lastWorkout={lastWorkout} compact={true} />
        </Reveal>

        <Reveal as="section" delay={40} className="glass-card p-4 lg:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TrendingUp size={16} className="text-[#E8964F] shrink-0" aria-hidden="true" />
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F2F2F0] truncate">
                Weekly insight
              </h2>
            </div>
            {weeklyInsight.hasData && (
              <span className="text-[12px] text-[#AEB4BD] tabular-nums shrink-0">
                {weeklyInsight.weekWorkoutCount} {weeklyInsight.weekWorkoutCount === 1 ? 'workout' : 'workouts'} this wk
              </span>
            )}
          </div>

          {!weeklyInsight.hasData ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[14px] font-medium text-[#F2F2F0]">No trend comparison yet</p>
                <p className="text-[13px] text-[#AEB4BD]">
                  Log workouts across two weeks to track strength deltas and missed muscles.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartFirstWorkout}
                className={cn(UI_TOKENS.chip, 'shrink-0 text-[#E8964F] hover:text-[#F0A35E]')}
              >
                <Play size={12} fill="currentColor" aria-hidden="true" />
                <span>Train</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {weeklyInsight.benchTrend && (
                <div className="bg-white/[0.06] border border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] rounded-[14px] p-3.5 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#F2F2F0] truncate">
                      {weeklyInsight.benchTrend.exerciseName}
                    </span>
                    <span
                      className={cn(
                        'text-[15px] font-semibold tabular-nums shrink-0',
                        weeklyInsight.benchTrend.deltaValue > 0 ? 'text-[#E8964F]' : 'text-[#C9CED6]'
                      )}
                    >
                      {weeklyInsight.benchTrend.deltaLabel}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#C9CED6] tabular-nums">
                    {weeklyInsight.benchTrend.metricLabel} · {weeklyInsight.benchTrend.windowLabel} · {weeklyInsight.benchTrend.previousValue} → {weeklyInsight.benchTrend.currentValue} kg
                  </p>
                  <p className="text-[12px] text-[#AEB4BD] tabular-nums">
                    Top set: {weeklyInsight.benchTrend.previousTopSet} → {weeklyInsight.benchTrend.currentTopSet}
                  </p>
                </div>
              )}

              {weeklyInsight.missedMuscles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[13px] text-[#C9CED6]">
                    Not trained yet this week ({SPLIT_PLAN_LABELS[activePlan]}):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {weeklyInsight.missedMuscles.slice(0, 6).map((muscle) => (
                      <span
                        key={muscle}
                        className="h-[32px] px-3 rounded-full glass-chip text-[12px] font-medium text-[#F2F2F0] inline-flex items-center"
                      >
                        {muscle}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Reveal>
        </div>

        <div className="flex flex-col gap-4 min-w-0">
      {isLoading ? (
        <section
          aria-busy="true"
          aria-label="Loading recent workouts"
          className="glass-card overflow-hidden"
        >
          <div className="px-4 py-3 flex items-center justify-between border-b border-white/[0.14]">
            <div className="h-4 w-32 rounded skeleton-shimmer" />
            <div className="h-3.5 w-14 rounded skeleton-shimmer" />
          </div>
          <div className="divide-y divide-white/[0.12]">
            {[1, 2].map((idx) => (
              <div key={idx} className="min-h-[60px] sm:min-h-[76px] px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center gap-3">
                <div className="w-[44px] h-[44px] sm:w-[56px] sm:h-[56px] rounded-[12px] skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-3.5 w-2/5 rounded skeleton-shimmer" />
                  <div className="h-3 w-3/5 rounded skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : recentWorkouts.length === 0 ? null : (
        <Reveal as="section" delay={80} className="glass-card overflow-hidden">
          <div className="px-4 lg:px-5 py-3 flex items-center justify-between border-b border-white/[0.14]">
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F2F2F0]">Recent workouts</h2>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onTabChange?.('history');
              }}
              className={cn('text-[0.8125rem] font-medium text-[#E8964F] bg-transparent', UI_TOKENS.hitY)}
            >
              View all
            </button>
          </div>

          <div className="divide-y divide-white/[0.12]">
            {recentWorkouts.map((w, idx) => {
              const { sets, volume } = getWorkoutSummary(w);
              const durationLabel = formatDuration(w.duration);
              const firstExLog = w.exercises[0];
              const firstExerciseId = firstExLog?.exerciseId;
              const firstExercise = firstExLog
                ? resolveExerciseName(firstExLog.exerciseId, firstExLog.exerciseName, customExercises)
                : undefined;
              const firstExObj = firstExerciseId
                ? allExercises.find((e) => e.id === firstExerciseId)
                : undefined;
              const customImg = firstExerciseId
                ? customAssets[firstExerciseId]?.customAnatomyImage
                : undefined;

              return (
                <Reveal key={w.id} index={idx}>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setSelectedWorkout(w);
                  }}
                  className="w-full min-h-[60px] sm:min-h-[76px] px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <ExerciseThumbnail
                      exercise={
                        firstExObj || {
                          id: firstExerciseId || w.id,
                          name: firstExercise || w.name || w.type,
                          category: 'Custom',
                        }
                      }
                      customImage={customImg}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate">
                        {w.name
                          ? w.name
                          : firstExercise
                          ? `${firstExercise}${w.exercises.length > 1 ? ` +${w.exercises.length - 1}` : ''}`
                          : w.type}
                      </div>
                      <div className="text-[0.8125rem] text-[#AEB4BD] flex items-center gap-1 tabular-nums truncate mt-0.5">
                        <span>{new Date(w.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                        {durationLabel && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Clock size={12} />
                              {durationLabel}
                            </span>
                          </>
                        )}
                        <span>·</span>
                        <span>{sets} sets</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {volume.toLocaleString()} kg
                    </span>
                    <ChevronRight size={16} className="text-[#AEB4BD]" />
                  </div>
                </button>
                </Reveal>
              );
            })}
          </div>
        </Reveal>
      )}
        </div>
      </div>

      <AnimatePresence>
        {selectedWorkout && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
            <motion.div
              {...BACKDROP_MOTION_PROPS}
              onClick={() => setSelectedWorkout(null)}
              className="absolute inset-0 bg-black/75"
            />
            <motion.div
              {...SHEET_MOTION_PROPS}
              className="relative w-full max-w-md rounded-t-[24px] sm:rounded-[24px] glass-strong p-4 max-h-[85vh] overflow-y-auto no-scrollbar pb-[max(env(safe-area-inset-bottom),16px)]"
            >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[0.8125rem] text-[#AEB4BD]">
                  {new Date(selectedWorkout.date).toLocaleDateString([], {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
                <h3 className="text-[1.25rem] sm:text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-1">
                  Workout details
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setShareWorkout(selectedWorkout);
                  }}
                  aria-label="Share workout summary"
                  className={cn(UI_TOKENS.iconCircleNested, 'rounded-[12px] text-[#E8964F]')}
                >
                  <Share2 size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWorkout(null)}
                  aria-label="Close"
                  className={cn(UI_TOKENS.iconCircleNested, 'rounded-[12px] text-[#AEB4BD] hover:text-[#F2F2F0]')}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {(() => {
              const { sets, volume } = getWorkoutSummary(selectedWorkout);
              const durationLabel = formatDuration(selectedWorkout.duration);
              return (
                <div className="grid grid-cols-3 divide-x divide-white/[0.14] border-y border-white/[0.14] py-3 mb-3">
                  <div className="pr-3">
                    <div className="text-[0.75rem] text-[#AEB4BD]">Exercises</div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                      {selectedWorkout.exercises.length}
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="text-[0.75rem] text-[#AEB4BD]">Sets</div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">{sets}</div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[0.75rem] text-[#AEB4BD]">Total volume</div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                      {volume.toLocaleString()} kg
                    </div>
                  </div>
                  {durationLabel && (
                    <div className="col-span-3 pt-2 text-[0.75rem] text-[#AEB4BD] tabular-nums">
                      Duration: <span className="text-[#F2F2F0] font-medium">{durationLabel}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {selectedWorkout.notes && (
              <p className="mb-3 pb-3 border-b border-white/[0.14] text-[0.8125rem] text-[#AEB4BD] break-words">
                {selectedWorkout.notes}
              </p>
            )}

            <div className="divide-y divide-white/[0.12]">
              {selectedWorkout.exercises.map((exLog, i) => {
                const exName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
                return (
                  <div key={`${exLog.exerciseId}-${i}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-[0.9375rem] font-medium text-[#F2F2F0] mb-1">
                      {exName}
                    </div>
                    {exLog.notes && (
                      <p className="text-[0.75rem] text-[#AEB4BD] mb-1.5 break-words">{exLog.notes}</p>
                    )}
                    <div className="space-y-1">
                      {exLog.sets.map((s, sIdx) => (
                        <div
                          key={sIdx}
                          className="flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums py-0.5"
                        >
                          <span className="text-[#AEB4BD]">Set {sIdx + 1}</span>
                          <div className="flex items-center gap-2">
                            {typeof s.rpe === 'number' && (
                              <span className="px-2 py-0.5 rounded-full glass-chip text-[0.75rem] font-semibold text-[#E8964F]">
                                RPE {s.rpe}
                              </span>
                            )}
                            <span className="text-[#F2F2F0] font-medium">
                              {s.weight} kg × {s.reps} reps
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {selectedSubMuscleStatus && (
        <MuscleDetailSheet
          subMuscleStatus={selectedSubMuscleStatus}
          allExercises={allExercises}
          customAssets={customAssets}
          disableEscapeClose={Boolean(selectedDetailExercise)}
          onClose={() => {
            haptics.light();
            setSelectedSubMuscleId(null);
          }}
          onSelectExercise={(exercise) => {
            haptics.medium();
            setSelectedDetailExercise(exercise);
          }}
        />
      )}
      {selectedDetailExercise && (
        <UnifiedExerciseDetailModal
          exercise={selectedDetailExercise}
          customMuscleImage={
            selectedDetailExercise.id !== 'lateral-raise'
              ? customAssets[selectedDetailExercise.id]?.customAnatomyImage ||
                selectedDetailExercise.customAnatomyImage
              : undefined
          }
          onClose={() => {
            haptics.light();
            setSelectedDetailExercise(null);
          }}
          onStartRest={(sec) => {
            haptics.medium();
            startTimer(sec, selectedDetailExercise.name);
          }}
        />
      )}
      {shareWorkout && (
        <ShareWorkoutModal workout={shareWorkout} onClose={() => setShareWorkout(null)} />
      )}
    </div>
  );
};
