import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { dbService, initDB } from '../lib/db';
import { AnabolicNutrientTracker } from './AnabolicNutrientTracker';
import { useTimer } from '../contexts/TimerContext';
import { useSettings } from '../contexts/SettingsContext';
import { getAllExercises, resolveExerciseName } from '../lib/customExercises';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import { BodyMuscleMap } from './BodyMuscleMap';
import { MuscleDetailSheet } from './MuscleDetailSheet';
import { UnifiedExerciseDetailModal } from './ExerciseDetailView';
import { Reveal } from './Reveal';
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
import { useOpenSettings } from './Layout';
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

  return (
    <div className="w-full lg:max-w-[1240px] lg:mx-auto lg:px-6 lg:box-border lg:pt-4 lg:pb-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start flex flex-col">
      {/* 1) Figure Hero: full-bleed on mobile, 5-column sticky left panel on desktop */}
      <div className="w-full lg:col-span-5 lg:sticky lg:top-[20px] min-w-0">
        <BodyMuscleMap
          statuses={subMuscleStatuses}
          selectedSubMuscleId={selectedSubMuscleId}
          onSelectSubMuscle={(subId) => {
            haptics.light();
            setSelectedSubMuscleId(subId);
          }}
          onOpenSettings={openSettings}
          todayWorkoutName={todayIsRest ? 'Rest day' : todayFocusLabel || 'Upper body'}
          isRestDay={todayIsRest}
          weekCountText={`${weeklyWorkoutCount} this week`}
          startLabel={
            todayHasActiveSession && hasLoggedSetsInSession
              ? `Resume (${inProgressSetCount})`
              : todayHasActiveSession
              ? 'Open'
              : todayIsRest
              ? 'Train'
              : 'Start'
          }
          startAriaLabel={
            todayHasActiveSession && hasLoggedSetsInSession
              ? `Resume workout (${inProgressSetCount} sets logged)`
              : todayHasActiveSession
              ? 'Open active workout'
              : todayIsRest
              ? 'Open Train'
              : `Start ${todayFocusLabel || 'workout'}`
          }
          onStartToday={handleStartToday}
        />
      </div>

      {/* 2) Today panel & compact tracking cards: single column below on mobile, 7-column right panel on desktop */}
      <div className="w-full max-w-2xl md:max-w-3xl lg:max-w-none mx-auto px-4 md:px-6 lg:px-0 pt-3 lg:pt-0 pb-3 lg:pb-0 lg:col-span-7 flex flex-col gap-3 lg:gap-4 min-w-0">
        <FirstSaveExportReminder
          onExportClick={openSettings}
          actionLabel="Export backup"
        />

        {!isLoading && workouts.length === 0 && (
          <Reveal as="section" delay={0} className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3">
            <div className="space-y-0.5 min-w-0">
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight">
                Ready to train?
              </h2>
              <p className="text-[0.8125rem] text-[#B5B5B5] leading-snug truncate">
                {SPLIT_PLAN_LABELS[activePlan]} · {todayIsRest ? formatSplitDayChipLabel('Day 1') : todayFocusLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={handleStartFirstWorkout}
              className="w-full h-12 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center justify-center gap-2 transition-opacity active:opacity-90"
            >
              <Play size={16} fill="currentColor" />
              <span>Start first workout</span>
            </button>
          </Reveal>
        )}

        <div className="flex flex-col gap-3 lg:gap-4 min-w-0">
        <Reveal as="section" delay={0} className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4">
          <AnabolicNutrientTracker velocityTrend={lastFatigue} lastWorkout={lastWorkout} compact={true} />
        </Reveal>

        <Reveal as="section" delay={20} className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TrendingUp size={16} className="text-[#C87533] shrink-0" />
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] truncate">
                Weekly insight
              </h2>
            </div>
            {weeklyInsight.hasData && (
              <span className="text-[0.75rem] text-[#B5B5B5] tabular-nums shrink-0">
                {weeklyInsight.weekWorkoutCount} {weeklyInsight.weekWorkoutCount === 1 ? 'workout' : 'workouts'} this wk
              </span>
            )}
          </div>

          {!weeklyInsight.hasData ? (
            <div className="space-y-0.5">
              <p className="text-[0.9375rem] font-medium text-[#B5B5B5]">No data yet</p>
              <p className="text-[0.8125rem] text-[#B5B5B5]">
                Log workouts across two weeks to compare lift progress and spot missed muscles.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {weeklyInsight.benchTrend && (
                <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[0.8125rem] font-medium text-[#F2F2F0] truncate">
                      {weeklyInsight.benchTrend.exerciseName}
                    </span>
                    <span
                      className={cn(
                        'text-[0.9375rem] font-semibold tabular-nums shrink-0',
                        weeklyInsight.benchTrend.deltaValue > 0 ? 'text-[#C87533]' : 'text-[#B5B5B5]'
                      )}
                    >
                      {weeklyInsight.benchTrend.deltaLabel}
                    </span>
                  </div>
                  <p className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
                    {weeklyInsight.benchTrend.metricLabel} · {weeklyInsight.benchTrend.windowLabel} · {weeklyInsight.benchTrend.previousValue} → {weeklyInsight.benchTrend.currentValue} kg
                  </p>
                  <p className="text-[0.75rem] text-[#B5B5B5] tabular-nums">
                    Top set: {weeklyInsight.benchTrend.previousTopSet} → {weeklyInsight.benchTrend.currentTopSet}
                  </p>
                </div>
              )}

              {weeklyInsight.missedMuscles.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[0.8125rem] text-[#B5B5B5]">
                    Not trained yet this week ({SPLIT_PLAN_LABELS[activePlan]}):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {weeklyInsight.missedMuscles.slice(0, 6).map((muscle) => (
                      <span
                        key={muscle}
                        className="h-[28px] px-2.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-medium text-[#F2F2F0] inline-flex items-center"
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

        <div className="flex flex-col gap-3 lg:gap-4 min-w-0">
        <Reveal as="section" delay={40} className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3">
          {/* Row 1: Selected day label + plan title + contextual action */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
              <span className="text-[0.75rem] font-semibold text-[#C87533] uppercase tracking-[0.02em] shrink-0">
                {activeDay === todaySplitDay
                  ? hasLoggedSetsInSession
                    ? 'Active'
                    : isWorkoutTimerActive
                    ? 'Timer'
                    : 'Today'
                  : isRest
                  ? 'Rest'
                  : formatSplitDayChipLabel(activeDay)}
              </span>
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight truncate">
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
                  'min-h-[44px] h-[44px] px-3.5 rounded-full border text-[0.8125rem] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors active:scale-[0.98]',
                  todayRestLogged
                    ? 'bg-[#0E0F10] border-[#C87533] text-[#C87533]'
                    : 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                )}
              >
                <Check size={13} />
                {todayRestLogged ? 'Logged' : 'Log rest'}
              </button>
            ) : activeDay !== todaySplitDay ? (
              <button
                type="button"
                onClick={handleStartOrContinue}
                className={cn(
                  'min-h-[44px] h-[44px] px-3.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[0.8125rem] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:border-[#C87533] active:scale-[0.98]'
                )}
              >
                <Play size={12} fill="currentColor" className="text-[#C87533]" />
                {`Open ${formatSplitDayChipLabel(activeDay)}`}
              </button>
            ) : null}
          </div>

          {/* Row 2: single-line meta + readiness (or rest free-session link) */}
          {!isRest && sessionExercises.length > 0 ? (
            <div className="flex flex-col gap-0.5 min-w-0">
              <p className="text-[0.8125rem] text-[#B5B5B5] leading-tight truncate tabular-nums">
                {sessionExercises.length} exercises ·{' '}
                {sessionExercises.reduce((acc, ex) => acc + (ex.category === 'Warmup' ? 2 : 3), 0)} sets
                {targetMuscles.length > 0 ? ` · ${targetMuscles.join(', ')}` : ''}
              </p>
              <p
                className={cn(
                  'text-[0.75rem] leading-tight truncate tabular-nums',
                  targetMuscleReadiness.status === 'ready' || targetMuscleReadiness.status === 'recovering'
                    ? 'text-[#C87533]'
                    : 'text-[#B5B5B5]'
                )}
              >
                {targetMuscleReadiness.label}
                {targetMuscleReadiness.detail ? ` · ${targetMuscleReadiness.detail}` : ''}
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 min-w-0">
              <p className="text-[0.8125rem] text-[#B5B5B5] leading-tight truncate">
                {todayRestLogged
                  ? 'Rest day logged · streak intact'
                  : 'Scheduled recovery day'}
              </p>
              <button
                type="button"
                onClick={handleStartOrContinue}
                className={cn(
                  'text-[0.8125rem] font-medium text-[#C87533] whitespace-nowrap shrink-0 inline-flex items-center gap-1 bg-transparent',
                  UI_TOKENS.hitY
                )}
              >
                <Play size={12} fill="currentColor" />
                Free session
              </button>
            </div>
          )}

          {/* Row 3: D1-D6 / Rest selector */}
          <ScrollFadeStrip fadeColor="#17181A" scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
            {SPLIT_DAYS.map((day) => {
              const selected = day === activeDay;
              const isTodayDay = day === todaySplitDay;
              const dayRest = isEffectiveRestDay(activePlan, day);
              const chipLabel = formatSplitDayChipLabel(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  aria-label={`${chipLabel}${isTodayDay ? ' (Today)' : ''}${dayRest && chipLabel !== 'Rest' ? ' (Rest)' : ''}`}
                  className={cn(
                    'shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] font-medium border transition-colors inline-flex items-center justify-center gap-1.5 snap-start active:scale-[0.98]',
                    selected
                      ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10] font-semibold'
                      : isTodayDay
                      ? 'bg-[#0E0F10] border-[#C87533] text-[#F2F2F0]'
                      : dayRest
                      ? 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] opacity-60'
                      : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                  )}
                >
                  <span>{chipLabel}</span>
                  {isTodayDay && (
                    <span
                      className={cn(
                        'text-[12px] font-semibold leading-none',
                        selected ? 'text-[#0E0F10]/90' : 'text-[#C87533]'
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
          <div className="grid grid-cols-7 gap-1 pt-2 border-t border-[#26282C]">
            {weekDays.map((day) => (
              <div
                key={day.key}
                className={cn(
                  'h-[44px] flex flex-col items-center justify-center rounded-[12px] transition-colors',
                  day.isToday
                    ? 'border border-[#C87533] bg-[#0E0F10]'
                    : 'border border-transparent bg-[#0E0F10]/60'
                )}
              >
                <span className={cn('text-[0.75rem] font-medium leading-none', day.isToday ? 'text-[#C87533]' : 'text-[#B5B5B5]')}>
                  {day.label[0]}
                </span>
                <span className="text-[0.75rem] font-semibold text-[#F2F2F0] tabular-nums leading-tight mt-0.5">
                  {day.dateNum}
                </span>
                <span className="h-[10px] flex items-center justify-center">
                  {day.hasWorkout ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C87533]" aria-label="Completed" />
                  ) : day.isLoggedRest ? (
                    <span className="text-[0.75rem] font-semibold text-[#C87533] leading-none">R</span>
                  ) : day.isPlannedRest ? (
                    <span className="text-[0.75rem] font-medium text-[#B5B5B5] leading-none">R</span>
                  ) : (
                    <span className="w-1 h-1 rounded-full bg-[#26282C]" aria-hidden="true" />
                  )}
                </span>
              </div>
            ))}
          </div>
        </Reveal>

      {isLoading ? (
        <section
          aria-busy="true"
          aria-label="Loading recent workouts"
          className="rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden"
        >
          <div className="px-4 py-3 flex items-center justify-between border-b border-[#26282C]">
            <div className="h-4 w-32 rounded bg-[#26282C] animate-pulse" />
            <div className="h-3.5 w-14 rounded bg-[#26282C] animate-pulse" />
          </div>
          <div className="divide-y divide-[#26282C]">
            {[1, 2].map((idx) => (
              <div key={idx} className="min-h-[76px] px-4 py-2.5 flex items-center gap-3">
                <div className="w-[56px] h-[56px] rounded-[12px] bg-[#26282C] animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-3.5 w-2/5 rounded bg-[#26282C] animate-pulse" />
                  <div className="h-3 w-3/5 rounded bg-[#26282C] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : recentWorkouts.length === 0 ? null : (
        <Reveal as="section" delay={80} className="rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden">
          <div className="px-4 py-3 flex items-center justify-between border-b border-[#26282C]">
            <h2 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0]">Recent workouts</h2>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onTabChange?.('history');
              }}
              className={cn('text-[0.8125rem] font-medium text-[#C87533] bg-transparent', UI_TOKENS.hitY)}
            >
              View all
            </button>
          </div>

          <div className="divide-y divide-[#26282C]">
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
                  className="w-full min-h-[76px] px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#0E0F10]/60 transition-colors"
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
                      <div className="text-[0.8125rem] text-[#B5B5B5] flex items-center gap-1 tabular-nums truncate mt-0.5">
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
                    <ChevronRight size={16} className="text-[#B5B5B5]" />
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
              className="relative w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 max-h-[85vh] overflow-y-auto no-scrollbar pb-[max(env(safe-area-inset-bottom),16px)]"
            >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[0.8125rem] text-[#B5B5B5]">
                  {new Date(selectedWorkout.date).toLocaleDateString([], {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
                <h3 className="text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-1">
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
                  className="min-w-[44px] h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] hover:text-[#F2F2F0]"
                >
                  <Share2 size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWorkout(null)}
                  aria-label="Close"
                  className="min-w-[44px] h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0]"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {(() => {
              const { sets, volume } = getWorkoutSummary(selectedWorkout);
              const durationLabel = formatDuration(selectedWorkout.duration);
              return (
                <div className="grid grid-cols-3 divide-x divide-[#26282C] border-y border-[#26282C] py-3 mb-3">
                  <div className="pr-3">
                    <div className="text-[0.75rem] text-[#B5B5B5]">Exercises</div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                      {selectedWorkout.exercises.length}
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="text-[0.75rem] text-[#B5B5B5]">Sets</div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">{sets}</div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[0.75rem] text-[#B5B5B5]">Total volume</div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums mt-0.5">
                      {volume.toLocaleString()} kg
                    </div>
                  </div>
                  {durationLabel && (
                    <div className="col-span-3 pt-2 text-[0.75rem] text-[#B5B5B5] tabular-nums">
                      Duration: <span className="text-[#F2F2F0] font-medium">{durationLabel}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {selectedWorkout.notes && (
              <p className="mb-3 pb-3 border-b border-[#26282C] text-[0.8125rem] text-[#B5B5B5] break-words">
                {selectedWorkout.notes}
              </p>
            )}

            <div className="divide-y divide-[#26282C]">
              {selectedWorkout.exercises.map((exLog, i) => {
                const exName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
                return (
                  <div key={`${exLog.exerciseId}-${i}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-[0.9375rem] font-medium text-[#F2F2F0] mb-1">
                      {exName}
                    </div>
                    {exLog.notes && (
                      <p className="text-[0.75rem] text-[#B5B5B5] mb-1.5 break-words">{exLog.notes}</p>
                    )}
                    <div className="space-y-1">
                      {exLog.sets.map((s, sIdx) => (
                        <div
                          key={sIdx}
                          className="flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums py-0.5"
                        >
                          <span className="text-[#B5B5B5]">Set {sIdx + 1}</span>
                          <div className="flex items-center gap-2">
                            {typeof s.rpe === 'number' && (
                              <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]">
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
