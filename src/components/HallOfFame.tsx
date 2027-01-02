import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, Star, Zap, Award, TrendingUp, ShieldCheck, Info, AlertCircle, Play } from 'lucide-react';
import { dbService, initDB } from '../lib/db';
import { getExerciseById } from '../lib/customExercises';
import { cn } from '../lib/utils';
import { WorkoutLog } from '../types';
import {
  getLoggedRestDays,
  getStoredActivePlan,
  toLocalDateKey,
} from '../lib/splitTemplates';
import {
  computeTrainingStreak,
  deriveGlobalVaultStats,
  VaultTier,
} from '../services/analyticsService';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { filterValidLoggedSets, parseValidSetWeight } from '../lib/calculations';
import {
  MetricSourceData,
  buildVaultPointsSource,
  findBestPBSource,
} from '../lib/metricSources';
import { MetricSourceSheet } from './MetricSourceSheet';
import { haptics } from '../lib/haptics';

interface Milestone {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  achieved: boolean;
  progress: number;
}

export const HallOfFame: React.FC<{ onTabChange?: (tab: string) => void }> = ({ onTabChange }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [pbs, setPbs] = useState<Record<string, { weight: number; reps: number }>>({});
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [stats, setStats] = useState<{
    workoutCount: number;
    growthScore: number;
    vaultTier: VaultTier;
    progressPct: number;
    streak: number;
    totalVolume: number;
    bodyWeight: number | null;
  }>({
    workoutCount: 0,
    growthScore: 0,
    vaultTier: 'No data',
    progressPct: 0,
    streak: 0,
    totalVolume: 0,
    bodyWeight: null,
  });
  const [evolutionData, setEvolutionData] = useState<{ date: string; weight: number }[]>([]);
  const [latestPumpImage, setLatestPumpImage] = useState<string | null>(null);
  const [allWorkouts, setAllWorkouts] = useState<WorkoutLog[]>([]);
  const [activeSource, setActiveSource] = useState<MetricSourceData | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoadError(false);
      const workouts = await dbService.getWorkouts();
      setAllWorkouts(workouts);
      const sortedWorkouts = [...workouts].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      const vaultStats = deriveGlobalVaultStats(workouts);
      const pbMap = vaultStats.pbByExercise;
      setPbs(pbMap);

      const today = new Date();
      for (let i = 0; i < 7; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = toLocalDateKey(checkDate);
        const img = await dbService.getPumpImage(dateStr);
        if (img) {
          setLatestPumpImage(img);
          break;
        }
      }

      const currentStreak = computeTrainingStreak(
        workouts,
        getLoggedRestDays(),
        getStoredActivePlan()
      );

      const allRecoveryRaw = await (await initDB()).getAll('recovery');
      const sortedDates = allRecoveryRaw
        .map((r: any) => String(r?.date || ''))
        .filter(Boolean)
        .sort((a: string, b: string) => b.localeCompare(a));

      let bw: number | null = null;
      for (const dateKey of sortedDates) {
        const rec = await dbService.getRecovery(dateKey);
        if (rec && Number.isFinite(rec.bodyWeightKg) && rec.bodyWeightKg > 0) {
          bw = rec.bodyWeightKg;
          break;
        }
      }

      setStats({
        workoutCount: vaultStats.workoutCount,
        growthScore: vaultStats.vaultPoints,
        vaultTier: vaultStats.vaultTier,
        progressPct: vaultStats.progressPct,
        streak: currentStreak,
        totalVolume: vaultStats.totalVolume,
        bodyWeight: bw,
      });

      const benchByDate = new Map<string, { date: string; weight: number }>();
      sortedWorkouts.forEach((w) => {
        const ex = w.exercises.find((e) => e.exerciseId === 'bench-press');
        const validSets = ex ? filterValidLoggedSets(ex.sets) : [];
        if (validSets.length === 0) return;
        const maxWeight = Math.max(...validSets.map((s) => parseValidSetWeight(s.weight)));
        const d = new Date(w.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const existing = benchByDate.get(key);
        if (!existing || maxWeight > existing.weight) {
          benchByDate.set(key, { date: label, weight: maxWeight });
        }
      });

      setEvolutionData(Array.from(benchByDate.values()).slice(-6));

      const totalWeight = Object.values(pbMap).reduce((sum, pb) => sum + pb.weight, 0);

      setMilestones([
        {
          id: 'first-step',
          title: 'First workout',
          description: 'Complete your first logged workout.',
          icon: <Zap size={18} />,
          achieved: workouts.length >= 1,
          progress: Math.min(100, (workouts.length / 1) * 100),
        },
        {
          id: 'consistency',
          title: '10 workouts',
          description: 'Complete 10 logged workouts.',
          icon: <TrendingUp size={18} />,
          achieved: workouts.length >= 10,
          progress: Math.min(100, (workouts.length / 10) * 100),
        },
        {
          id: 'strength',
          title: '500 kg PB total',
          description: 'Reach 500 kg combined across all personal bests.',
          icon: <Trophy size={18} />,
          achieved: totalWeight >= 500,
          progress: Math.min(100, (totalWeight / 500) * 100),
        },
        {
          id: 'streak-master',
          title: '5-day streak',
          description: 'Stay active for 5 consecutive training windows.',
          icon: <Zap size={18} />,
          achieved: currentStreak >= 5,
          progress: Math.min(100, (currentStreak / 5) * 100),
        },
      ]);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const onDataChanged = () => {
      loadData();
    };
    window.addEventListener('sculptr-data-changed', onDataChanged);
    return () => window.removeEventListener('sculptr-data-changed', onDataChanged);
  }, [loadData]);

  if (isLoading) {
    return (
      <div aria-busy="true" aria-label="Loading vault" className={UI_TOKENS.pageShell}>
        <div className="flex justify-between items-center gap-2">
          <div className="h-3 w-40 rounded-full skeleton-shimmer" />
          <div className="h-[28px] w-20 rounded-full skeleton-shimmer shrink-0" />
        </div>
        <div className="space-y-4 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-4 lg:items-start lg:space-y-0">
          <div className={cn(UI_TOKENS.cardLite, 'divide-y divide-white/[0.12] overflow-hidden')}>
            <div className="p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <div className="h-3 w-20 rounded skeleton-shimmer" />
                  <div className="h-4 w-28 rounded skeleton-shimmer" />
                </div>
                <div className="h-6 w-16 rounded skeleton-shimmer" />
              </div>
              <div className="h-2 w-full rounded-full skeleton-shimmer" />
            </div>
            <div className="grid grid-cols-2 divide-x divide-white/[0.12]">
              <div className="h-[56px] px-3 flex flex-col justify-center gap-1.5">
                <div className="h-2.5 w-16 rounded skeleton-shimmer" />
                <div className="h-4 w-12 rounded skeleton-shimmer" />
              </div>
              <div className="h-[56px] px-3 flex flex-col justify-center gap-1.5">
                <div className="h-2.5 w-16 rounded skeleton-shimmer" />
                <div className="h-4 w-12 rounded skeleton-shimmer" />
              </div>
            </div>
          </div>
          <div className={cn(UI_TOKENS.cardLite, 'h-[168px] skeleton-shimmer')} />
          <div className={cn(UI_TOKENS.cardLite, 'divide-y divide-white/[0.12] overflow-hidden')}>
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-[60px] px-3 flex items-center gap-3">
                <div className="w-[40px] h-[40px] rounded-[12px] skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-3.5 w-28 rounded skeleton-shimmer" />
                  <div className="h-2.5 w-44 rounded skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={UI_TOKENS.pageShell}>
        <div role="alert" className={cn(UI_TOKENS.card, 'p-5 flex flex-col items-center text-center gap-3')}>
          <div className="w-10 h-10 rounded-[14px] glass-lite flex items-center justify-center">
            <AlertCircle size={18} className="text-[#E8964F]" aria-hidden="true" />
          </div>
          <p className="text-[14px] text-[#C9CED6]">Could not load Vault milestones and personal bests.</p>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              loadData();
            }}
            className={cn(UI_TOKENS.primaryBtn, 'px-5')}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={UI_TOKENS.pageShell}>
      <div className="flex justify-between items-baseline gap-3">
        <p className="text-[13px] font-normal text-[#AEB4BD] truncate">Strength milestones, personal bests &amp; consistency</p>
        <div className="h-[32px] px-3 rounded-full glass-lite inline-flex items-center shrink-0">
          <span
            className={cn(
              'text-[13px] font-medium leading-none',
              stats.workoutCount === 0 ? 'text-[#AEB4BD]' : 'text-[#E8964F]'
            )}
          >
            {stats.vaultTier}
          </span>
        </div>
      </div>

      <div className="space-y-4 lg:grid lg:grid-cols-2 xl:grid-cols-12 lg:gap-5 lg:items-start lg:space-y-0">
        <Reveal index={0} className={cn(UI_TOKENS.card, 'relative divide-y divide-white/[0.08] overflow-hidden xl:col-span-4 xl:order-1')}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(200,117,51,0.16),transparent_62%)]"
        />
        <button
          type="button"
          onClick={() => {
            haptics.light();
            setActiveSource(
              buildVaultPointsSource({
                vaultPoints: stats.growthScore,
                vaultTier: stats.vaultTier,
                totalVolume: stats.totalVolume,
                workoutCount: stats.workoutCount,
                workouts: allWorkouts,
              })
            );
          }}
          aria-label="View Vault points formula and source"
          className="relative z-10 w-full p-4 flex flex-col gap-2 text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
        >
          <div className="flex items-baseline justify-between gap-2 w-full">
            <div className="min-w-0">
              <span className="text-[0.75rem] text-[#AEB4BD] inline-flex items-center gap-1">
                Training score · Volume &amp; consistency
                <Info size={12} className="text-[#E8964F] shrink-0" aria-hidden="true" />
              </span>
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight">Progress score</h2>
            </div>
            <div className="flex items-baseline gap-1 tabular-nums shrink-0">
              <span
                className={cn(
                  'text-[1.375rem] font-semibold tracking-[-0.02em] leading-none',
                  stats.workoutCount === 0 ? 'text-[#AEB4BD]' : 'text-[#E8964F]'
                )}
              >
                {stats.growthScore}
              </span>
              <span className="text-[0.75rem] text-[#AEB4BD]">pts</span>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full">
            <div className="h-[6px] flex-1 bg-white/[0.14] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E8964F] to-[#C87533] rounded-full"
                style={{ width: `${stats.progressPct}%` }}
              />
            </div>
            <span className="text-[0.75rem] text-[#AEB4BD] tabular-nums shrink-0">
              {stats.workoutCount === 0 ? 'No data' : `${stats.progressPct}%`}
            </span>
          </div>
        </button>

        <div className="relative z-10 grid grid-cols-2 divide-x divide-white/[0.08]">
          <div className="p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#C9CED6]">Streak</span>
              <Zap size={18} className="text-[#E8964F]" />
            </div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-none">
                {stats.streak}
              </span>
              <span className="text-[0.75rem] text-[#AEB4BD]">
                {stats.workoutCount === 0 ? 'No data' : 'days'}
              </span>
            </div>
          </div>

          <div className="p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#C9CED6]">Total volume</span>
              <TrendingUp size={18} className="text-[#AEB4BD]" />
            </div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-none">
                {stats.workoutCount === 0 ? '0' : (stats.totalVolume / 1000).toFixed(1)}
              </span>
              <span className="text-[0.75rem] text-[#AEB4BD]">
                {stats.workoutCount === 0 ? 'No data' : 'tons'}
              </span>
            </div>
          </div>
        </div>
      </Reveal>

      {latestPumpImage && (
        <Reveal index={1} className={cn(UI_TOKENS.card, 'overflow-hidden relative aspect-[16/9] xl:col-span-4 xl:order-6')}>
          <img
            src={latestPumpImage}
            alt="Latest check-in"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className={cn('absolute bottom-3 left-3', UI_TOKENS.glassBadge)}>
            <span className="text-[#F2F2F0]">Latest check-in</span>
          </div>
        </Reveal>
      )}

      <Reveal index={2} className={cn(UI_TOKENS.card, 'overflow-hidden h-full xl:col-span-4 xl:order-2')}>
        <div className="px-4 pt-4 pb-2.5 flex items-baseline justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-[#F2F2F0]">Bench press history</h2>
          <span className="text-[12px] text-[#AEB4BD]">
            {evolutionData.length === 0
              ? 'No sessions yet'
              : evolutionData.length === 1
              ? 'Last 1 session'
              : `Last ${evolutionData.length} sessions`}
          </span>
        </div>
        <div className="border-t border-white/[0.08]">
          {evolutionData.length === 0 ? (
            <div className="p-4 flex flex-col items-start gap-2.5">
              <p className="text-[13px] text-[#AEB4BD] flex items-center gap-2">
                <TrendingUp size={15} className="text-[#E8964F] shrink-0" aria-hidden="true" />
                Log a Bench Press session to chart your top sets.
              </p>
              {onTabChange && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    onTabChange('training');
                  }}
                  className={cn(UI_TOKENS.secondaryBtnNested, 'px-4')}
                >
                  <Play size={14} className="text-[#E8964F]" aria-hidden="true" />
                  Start a workout
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {evolutionData.map((d, i) => (
                <div key={i} className="min-h-[52px] px-4 py-[14px] flex items-baseline justify-between gap-3">
                  <span className="text-[13px] text-[#C9CED6]">{d.date}</span>
                  <span className="text-[15px] font-semibold text-[#F2F2F0] tabular-nums">{d.weight} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Reveal>

      <Reveal index={3} className={cn(UI_TOKENS.card, 'overflow-hidden h-full xl:col-span-6 xl:order-4')}>
        <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-[#F2F2F0]">Strength benchmarks</h2>
          <ShieldCheck size={18} className="text-[#AEB4BD]" />
        </div>
        <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
          {[
            { id: 'bench-press', label: 'Bench Press', pb: pbs['bench-press']?.weight || 0, targets: [1.0, 1.25, 1.5] },
            { id: 'squat', label: 'Squat', pb: pbs['squat']?.weight || 0, targets: [1.25, 1.5, 1.75] },
            { id: 'deadlift', label: 'Deadlift', pb: pbs['deadlift']?.weight || 0, targets: [1.5, 1.75, 2.0] },
          ].map((std) => {
            const hasBW = stats.bodyWeight !== null && stats.bodyWeight > 0;
            const currentRatio = hasBW ? std.pb / (stats.bodyWeight as number) : null;
            const progress = currentRatio !== null ? (currentRatio / std.targets[2]) * 100 : 0;
            const reachedTop = currentRatio !== null && currentRatio >= std.targets[2];

            return (
              <button
                key={std.id}
                type="button"
                onClick={() => {
                  haptics.light();
                  setActiveSource(findBestPBSource(allWorkouts, std.id, std.label));
                }}
                aria-label={`View source for ${std.label} PB`}
                className="w-full p-4 text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight inline-flex items-center gap-1.5">
                      {std.label}
                      <Info size={13} className="text-[#AEB4BD] shrink-0" aria-hidden="true" />
                    </h3>
                    <span className="text-[0.75rem] text-[#AEB4BD] block">
                      {reachedTop
                        ? 'Top benchmark reached'
                        : !hasBW
                        ? 'Add body weight in Body to see ratio'
                        : 'Bodyweight ratio'}
                    </span>
                  </div>
                  <div className="flex flex-col items-end tabular-nums">
                    <span
                      className={cn(
                        'text-[0.9375rem] font-semibold leading-tight',
                        reachedTop ? 'text-[#E8964F]' : 'text-[#F2F2F0]'
                      )}
                    >
                      {std.pb > 0 ? `${std.pb.toFixed(0)} kg` : 'No PB'}
                    </span>
                    <span className="text-[0.75rem] text-[#AEB4BD]">
                      {currentRatio !== null ? `${currentRatio.toFixed(2)}× BW` : '—'}
                    </span>
                  </div>
                </div>
                <div className="h-[6px] w-full bg-white/[0.14] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#E8964F] to-[#C87533] rounded-full"
                    style={{ width: `${Math.min(100, progress)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1.5">
                  {std.targets.map((t, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                      <div
                        className={cn(
                          'w-2 h-2 rounded-[2px]',
                          currentRatio !== null && currentRatio >= t ? 'bg-[#E8964F]' : 'bg-white/[0.18]'
                        )}
                      />
                      <span className="text-[0.75rem] text-[#AEB4BD] tabular-nums">{t}×</span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </Reveal>

      <Reveal index={4} className={cn(UI_TOKENS.card, 'overflow-hidden h-full xl:col-span-4 xl:order-3')}>
        <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-[#F2F2F0]">Personal bests</h2>
          <Trophy size={18} className="text-[#AEB4BD]" />
        </div>
        <div className="border-t border-white/[0.08]">
          {Object.keys(pbs).length === 0 ? (
            <div className="p-4 flex flex-col items-start gap-2.5">
              <p className="text-[13px] text-[#AEB4BD] flex items-center gap-2">
                <Trophy size={15} className="text-[#E8964F] shrink-0" aria-hidden="true" />
                Finish a workout to set your first personal best.
              </p>
              {onTabChange && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    onTabChange('training');
                  }}
                  className={cn(UI_TOKENS.secondaryBtnNested, 'px-4')}
                >
                  <Play size={14} className="text-[#E8964F]" aria-hidden="true" />
                  Start a workout
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 auto-rows-fr divide-x divide-y divide-white/[0.08]">
              {Object.entries(pbs)
                .slice(0, 4)
                .map(([exId, pb]) => {
                  const exercise = getExerciseById(exId);
                  if (!exercise) return null;
                  return (
                    <button
                      key={exId}
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setActiveSource(findBestPBSource(allWorkouts, exId, exercise.name));
                      }}
                      aria-label={`View source for ${exercise.name} personal best`}
                      className="p-4 h-full flex flex-col justify-between gap-2 text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                    >
                      <div className="flex justify-between items-start gap-2 w-full">
                        <span className="text-[13px] font-medium text-[#C9CED6] leading-tight break-words">{exercise.name}</span>
                        <Award size={18} className="text-[#E8964F] shrink-0" aria-hidden="true" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-baseline gap-1 tabular-nums">
                          <span className="text-[18px] font-semibold text-[#F2F2F0]">{pb.weight}</span>
                          <span className="text-[12px] text-[#AEB4BD]">kg</span>
                        </div>
                        <div className="text-[12px] text-[#AEB4BD] tabular-nums">{pb.reps} reps · Tap for source</div>
                      </div>
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      </Reveal>

      <Reveal index={5} className={cn(UI_TOKENS.card, 'overflow-hidden h-full xl:col-span-6 xl:order-5')}>
        <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-[#F2F2F0]">Milestones</h2>
          <Star size={18} className="text-[#AEB4BD]" />
        </div>
        <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
          {milestones.map((m) => (
            <div key={m.id} className="p-4 flex items-center gap-3">
              <div
                className={cn(
                  'w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0',
                  m.achieved
                    ? 'glass-primary-cta !text-[#0E0F10]'
                    : 'bg-white/[0.08] border border-white/[0.14] text-[#C9CED6]'
                )}
              >
                {m.icon}
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex justify-between items-baseline gap-2">
                  <span className="text-[15px] font-semibold text-[#F2F2F0] leading-tight break-words">{m.title}</span>
                  <span className="text-[12px] font-medium text-[#C9CED6] tabular-nums shrink-0">
                    {Math.round(m.progress)}%
                  </span>
                </div>
                <p className="text-[13px] text-[#AEB4BD] leading-snug break-words">{m.description}</p>
                <div className="h-[6px] w-full bg-white/[0.14] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#E8964F] to-[#C87533] rounded-full"
                    style={{ width: `${m.progress}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Reveal>
      </div>

      <MetricSourceSheet source={activeSource} onClose={() => setActiveSource(null)} />
    </div>
  );
};
