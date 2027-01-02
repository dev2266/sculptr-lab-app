import React, { useState, useEffect, useCallback } from 'react';
import { Search, ChevronRight, ArrowLeft, Star, TrendingUp, Info, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { analyticsService, ExerciseStats } from '../services/analyticsService';
import { SetLog, Exercise, WorkoutLog } from '../types';
import { haptics } from '../lib/haptics';
import { cn } from '../lib/utils';
import { getAllExercises } from '../lib/customExercises';
import { dbService } from '../lib/db';
import { EXERCISE_MEDIA, getExerciseMediaBadge } from '../lib/exerciseMedia';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { ScrollFadeStrip } from './ScrollFadeStrip';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import {
  MetricSourceData,
  buildProgressSetPBSource,
  findBestPBSource,
} from '../lib/metricSources';
import { MetricSourceSheet } from './MetricSourceSheet';

import { filterValidLoggedSets } from '../lib/calculations';

function getSparklinePoints(exerciseId: string, workouts: WorkoutLog[]): number[] {
  const points: number[] = [];
  for (const w of workouts) {
    for (const ex of w.exercises || []) {
      if (ex.exerciseId === exerciseId) {
        const valid = filterValidLoggedSets(ex.sets);
        for (const s of valid) {
          const wgt = Number(s.weight);
          if (wgt > 0) points.push(wgt);
        }
      }
    }
  }
  return points;
}

const Sparkline: React.FC<{ points: number[] }> = ({ points }) => {
  const width = 240;
  const height = 48;
  if (points.length < 2) {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="w-full h-[48px] shrink-0 overflow-visible"
      >
        <line
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {points.length === 1 && (
          <circle cx={width / 2} cy={height / 2} r="3.5" fill="#E8964F" />
        )}
      </svg>
    );
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const coords = points.map((p, idx) => {
    const x = (idx / Math.max(1, points.length - 1)) * (width - 8) + 4;
    const y = height - 8 - ((p - min) / range) * (height - 16);
    return `${x},${y}`;
  });
  const pathD = `M ${coords.join(' L ')}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-[48px] shrink-0 overflow-visible"
    >
      <line
        x1="0"
        y1={height - 8}
        x2={width}
        y2={height - 8}
        stroke="rgba(255,255,255,0.10)"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      <path d={pathD} fill="none" stroke="#E8964F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

interface ProgressTabProps {
  onTabChange?: (tab: string) => void;
}

export const ProgressTab: React.FC<ProgressTabProps> = ({ onTabChange }) => {
  const [search, setSearch] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [history, setHistory] = useState<SetLog[]>([]);
  const [selectedHistoryDate, setSelectedHistoryDate] = useState<string | null>(null);
  const [allExercises, setAllExercises] = useState<Exercise[]>(() => getAllExercises());
  const [allStats, setAllStats] = useState<Record<string, ExerciseStats>>({});
  const [allWorkouts, setAllWorkouts] = useState<WorkoutLog[]>([]);
  const [activeSource, setActiveSource] = useState<MetricSourceData | null>(null);
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showAllEmpty, setShowAllEmpty] = useState(false);

  const loadAllStats = useCallback(async () => {
    try {
      setLoadError(false);
      const [customList, workouts] = await Promise.all([
        dbService.getCustomExercises(),
        dbService.getWorkouts(),
      ]);
      const catalog = getAllExercises(customList);
      setAllExercises(catalog);
      setAllWorkouts(workouts);

      const statsMap = await analyticsService.getAllExerciseStats();
      setAllStats(statsMap);

      if (selectedExercise) {
        const refreshed = catalog.find((e) => e.id === selectedExercise.id);
        if (refreshed && refreshed.name !== selectedExercise.name) {
          setSelectedExercise(refreshed);
        }
        const [s, h] = await Promise.all([
          analyticsService.getExerciseStats(selectedExercise.id),
          analyticsService.getExerciseHistory(selectedExercise.id),
        ]);
        setStats(s);
        setHistory(h);
      }
    } catch {
      setLoadError(true);
    } finally {
      setStatsLoaded(true);
    }
  }, [selectedExercise]);

  useEffect(() => {
    loadAllStats();
    window.addEventListener('sculptr-data-changed', loadAllStats);
    return () => window.removeEventListener('sculptr-data-changed', loadAllStats);
  }, [loadAllStats]);

  const handleSelectExercise = async (exercise: Exercise) => {
    setSelectedExercise(exercise);
    const s = await analyticsService.getExerciseStats(exercise.id);
    const h = await analyticsService.getExerciseHistory(exercise.id);
    setStats(s);
    setHistory(h);
    if (h.length > 0) {
      setSelectedHistoryDate(new Date(h[0].timestamp).toDateString());
    } else {
      setSelectedHistoryDate(null);
    }
  };

  const filteredExercises = allExercises.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase()) ||
      e.primaryMuscles?.some((m) => m.toLowerCase().includes(search.toLowerCase())) ||
      e.equipment.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => a.name.localeCompare(b.name));

  const pbMap: Record<number, number> = {};
  history.forEach((set) => {
    if (!pbMap[set.reps] || set.weight > pbMap[set.reps]) {
      pbMap[set.reps] = set.weight;
    }
  });

  const filteredHistory = selectedHistoryDate
    ? history.filter((s) => new Date(s.timestamp).toDateString() === selectedHistoryDate)
    : history;

  const dailyChartData = React.useMemo(() => {
    if (history.length === 0) return [];
    const byDate = new Map<string, { label: string; timestamp: number; weight: number }>();
    [...history].reverse().forEach((s) => {
      const d = new Date(s.timestamp);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const existing = byDate.get(key);
      if (!existing || s.weight > existing.weight) {
        byDate.set(key, {
          label: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
          timestamp: s.timestamp,
          weight: s.weight,
        });
      }
    });
    return Array.from(byDate.values());
  }, [history]);

  if (selectedExercise && stats) {
    return (
      <div className={cn(UI_TOKENS.pageShell, 'no-scrollbar')}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedExercise(null)}
            className="inline-flex items-center gap-1.5 h-[48px] px-4 rounded-[16px] glass glass-press text-[#F2F2F0] text-[0.9375rem] font-medium shrink-0 cursor-pointer"
          >
            <ArrowLeft size={18} /> Back
          </button>
          <div className="min-w-0">
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#E8964F] leading-tight">{selectedExercise.category}</p>
            <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate">
              {selectedExercise.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div className="glass-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.14] pb-2.5">
            <span className="text-[0.8125rem] font-medium text-[#AEB4BD]">Total volume</span>
            <span className="text-[1.0625rem] font-semibold tabular-nums text-[#E8964F] leading-tight">
              {stats.totalSets > 0 ? `${stats.totalVolume.toLocaleString()} kg` : '—'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              {
                label: 'Est. 1RM',
                value: stats.totalSets > 0 && stats.est1RM > 0 ? `${stats.est1RM.toLocaleString()} kg` : '—',
                note: stats.totalSets > 0 && stats.est1RM > 0 && stats.est1RMUnreliable ? 'Epley est. (>12 reps unreliable)' : 'Epley est.',
                isPb: false,
              },
              {
                label: 'Max PB',
                value: stats.totalSets > 0 && stats.maxWeight > 0 ? `${stats.maxWeight.toLocaleString()} kg` : '—',
                note:
                  selectedExercise.id === 'weighted-pullups' || selectedExercise.id === 'dips'
                    ? 'added load'
                    : stats.pb
                    ? `× ${stats.pb.reps} reps`
                    : null,
                isPb: true,
              },
              {
                label: 'Rep PB',
                value: stats.totalSets > 0 && stats.maxReps > 0 ? `${stats.maxReps}` : '—',
                note: stats.totalSets > 0 ? `${stats.totalSets} sets` : null,
                isPb: false,
              },
              { label: 'Total reps', value: stats.totalSets > 0 ? stats.totalReps : '—', note: null, isPb: false },
            ].map((stat) =>
              stat.isPb ? (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setActiveSource(findBestPBSource(allWorkouts, selectedExercise.id, selectedExercise.name));
                  }}
                  aria-label={`View source for ${selectedExercise.name} max PB`}
                  className="flex flex-col items-center text-center min-w-0 min-h-[44px] justify-center rounded-[12px] hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <span className="text-[0.75rem] font-medium text-[#AEB4BD] mb-0.5 inline-flex items-center gap-0.5">
                    {stat.label}
                    <Info size={11} className="text-[#E8964F] shrink-0" aria-hidden="true" />
                  </span>
                  <span className="text-[0.9375rem] font-semibold tabular-nums break-words w-full leading-tight text-[#F2F2F0]">
                    {stat.value}
                  </span>
                  {stat.note && (
                    <span className="text-[0.75rem] text-[#AEB4BD] leading-tight mt-0.5">
                      {stat.note}
                    </span>
                  )}
                </button>
              ) : (
                <div key={stat.label} className="flex flex-col items-center text-center min-w-0 justify-center">
                  <span className="text-[0.75rem] font-medium text-[#AEB4BD] mb-0.5">{stat.label}</span>
                  <span className="text-[0.9375rem] font-semibold tabular-nums break-words w-full leading-tight text-[#F2F2F0]">
                    {stat.value}
                  </span>
                  {stat.note && (
                    <span
                      className={cn(
                        'text-[0.75rem] leading-tight mt-0.5',
                        stat.note.includes('unreliable') ? 'text-[#E8964F]' : 'text-[#AEB4BD]'
                      )}
                    >
                      {stat.note}
                    </span>
                  )}
                </div>
              )
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <Reveal as="div" delay={40} className="glass-card p-4 flex flex-col items-center justify-center text-center gap-2">
            <TrendingUp size={20} className="text-[#E8964F]" aria-hidden="true" />
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">No chart or session data yet</p>
            <p className="text-[0.8125rem] text-[#AEB4BD] max-w-xs">
              Log completed sets for {selectedExercise.name} in Train to track session history and progression.
            </p>
            {onTabChange && (
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onTabChange('training');
                }}
                className="h-[48px] px-4 glass-primary-cta glass-press text-[0.9375rem] font-semibold inline-flex items-center justify-center mt-1 cursor-pointer"
              >
                Start a workout
              </button>
            )}
          </Reveal>
        ) : (
          <Reveal as="div" delay={40} className="glass-card p-4 space-y-2">
            <h3 className="text-[0.8125rem] font-medium text-[#AEB4BD]">Weight progression (kg)</h3>
            {dailyChartData.length < 2 ? (
              <div className="py-4 flex flex-col items-center justify-center text-center gap-1.5">
                <TrendingUp size={18} className="text-[#E8964F]" aria-hidden="true" />
                <p className="text-[0.8125rem] text-[#AEB4BD] max-w-xs">
                  Log at least 2 sessions for {selectedExercise.name} to plot weight progression.
                </p>
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      padding={{ left: 12, right: 12 }}
                      minTickGap={24}
                      tick={{ fill: '#AEB4BD', fontWeight: 500 }}
                    />
                    <YAxis
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      tick={{ fill: '#AEB4BD', fontWeight: 500 }}
                      width={44}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(14, 14, 18, 0.92)',
                        border: '1px solid rgba(255, 255, 255, 0.18)',
                        borderRadius: '16px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.35)',
                      }}
                      itemStyle={{ color: '#E8964F', fontSize: '0.8125rem', fontWeight: 600 }}
                      labelStyle={{ color: '#AEB4BD', fontSize: '0.75rem', marginBottom: '2px' }}
                      formatter={(val: number) => [`${val} kg`, 'Max weight']}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#C87533"
                      strokeWidth={2}
                      dot={{ r: 4, fill: '#C87533', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#C87533', stroke: '#17171c', strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Reveal>
        )}
        </div>

        {history.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-[0.8125rem] font-medium text-[#AEB4BD]">Session history</h3>
            <>
              <ScrollFadeStrip scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
                {Array.from(new Set(history.map((s) => new Date(s.timestamp).toDateString()))).map((dateStr, i) => {
                  const date = new Date(dateStr);
                  const isSelected = selectedHistoryDate === dateStr;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSelectedHistoryDate(dateStr);
                        haptics.light();
                      }}
                      className={cn(
                        'shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] flex flex-row items-center justify-center gap-1.5 snap-start font-medium glass-press cursor-pointer',
                        isSelected
                          ? 'glass-primary-cta rounded-full'
                          : 'glass-chip text-[#AEB4BD] hover:text-[#F2F2F0]'
                      )}
                    >
                      <span className="text-[0.75rem] font-medium">
                        {date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className="text-[0.8125rem] font-semibold tabular-nums leading-tight">{date.getDate()}</span>
                    </button>
                  );
                })}
              </ScrollFadeStrip>

              <div className="glass-lite divide-y divide-white/[0.12] overflow-hidden">
                {filteredHistory.map((set, i) => {
                  const isPB = set.weight >= pbMap[set.reps];
                  const setDateKey = new Date(set.timestamp).toDateString();
                  const matchingWorkout =
                    allWorkouts.find(
                      (w) =>
                        new Date(w.date).toDateString() === setDateKey &&
                        (w.exercises || []).some((e) => e.exerciseId === selectedExercise.id)
                    ) || null;
                  return (
                    <Reveal key={i} index={i}>
                      {isPB ? (
                        <button
                          type="button"
                          onClick={() => {
                            haptics.light();
                            setActiveSource(
                              buildProgressSetPBSource({
                                set,
                                exerciseName: selectedExercise.name,
                                workout: matchingWorkout,
                              })
                            );
                          }}
                          aria-label={`View source for ${set.weight} kg × ${set.reps} rep PB`}
                          className="w-full min-h-[56px] max-h-[64px] px-4 py-2 flex justify-between items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Star className="text-[#E8964F] shrink-0" size={14} fill="currentColor" aria-hidden="true" />
                            <span className="text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]">
                              {set.weight} kg <span className="text-[#AEB4BD] font-normal">×</span> {set.reps}
                            </span>
                            {typeof set.rpe === 'number' && (
                              <span className="px-2 py-0.5 rounded-full glass-chip text-[0.75rem] font-semibold text-[#E8964F]">
                                RPE {set.rpe}
                              </span>
                            )}
                          </div>
                          <span className="text-[0.8125rem] text-[#AEB4BD] tabular-nums inline-flex items-center gap-1">
                            {new Date(set.timestamp).toLocaleDateString()}
                            <Info size={12} className="text-[#E8964F] shrink-0" aria-hidden="true" />
                          </span>
                        </button>
                      ) : (
                        <div className="min-h-[56px] max-h-[64px] px-4 py-2 flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]">
                              {set.weight} kg <span className="text-[#AEB4BD] font-normal">×</span> {set.reps}
                            </span>
                            {typeof set.rpe === 'number' && (
                              <span className="px-2 py-0.5 rounded-full glass-chip text-[0.75rem] font-semibold text-[#E8964F]">
                                RPE {set.rpe}
                              </span>
                            )}
                          </div>
                          <span className="text-[0.8125rem] text-[#AEB4BD] tabular-nums">
                            {new Date(set.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </Reveal>
                  );
                })}
              </div>
            </>
        </div>
        )}
        <MetricSourceSheet source={activeSource} onClose={() => setActiveSource(null)} />
      </div>
    );
  }

  const hasAnyData = Object.values(allStats).some((s) => s && (s.totalSets > 0 || s.totalVolume > 0));
  const exercisesWithData = filteredExercises.filter(
    (e) => (allStats[e.id]?.totalSets || 0) > 0 || (allStats[e.id]?.totalVolume || 0) > 0
  );
  const listToShow = search.trim() || showAllEmpty ? filteredExercises : exercisesWithData;

  return (
    <div className={cn(UI_TOKENS.pageShell, 'no-scrollbar')}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-normal text-[#AEB4BD] tabular-nums">
          {search.trim()
            ? `${filteredExercises.length} of ${allExercises.length} exercises`
            : 'Training trends & estimated 1RM'}
        </p>
      </div>

      {statsLoaded && loadError && (
        <div role="alert" className="glass-card p-5 flex flex-col items-center text-center gap-3">
          <div className="w-10 h-10 rounded-[14px] glass-lite flex items-center justify-center">
            <AlertCircle size={20} className="text-[#E8964F]" aria-hidden="true" />
          </div>
          <p className="text-[14px] text-[#C9CED6]">Could not load exercise progress stats.</p>
          <button
            type="button"
            onClick={() => {
              setStatsLoaded(false);
              loadAllStats();
            }}
            className={cn(UI_TOKENS.primaryBtn, 'px-5')}
          >
            Retry
          </button>
        </div>
      )}

      {statsLoaded && !loadError && !hasAnyData && !search.trim() && (
        <div className="max-h-[240px] glass-card p-4 lg:p-5 flex flex-col gap-3 overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-[14px] glass-lite flex items-center justify-center shrink-0">
              <TrendingUp size={20} className="text-[#E8964F]" aria-hidden="true" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight">
                No progress data yet
              </h2>
              <p className="text-[14px] text-[#C9CED6]">
                Log a set in <span className="text-[#F2F2F0] font-medium">Train</span> to track volume, 1RM, and trends.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                haptics.medium();
                onTabChange?.('training');
              }}
              className="h-[48px] px-5 glass-primary-cta glass-press text-[15px] font-semibold inline-flex items-center justify-center whitespace-nowrap flex-1 sm:flex-none cursor-pointer"
            >
              Start a workout
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowAllEmpty((prev) => !prev);
              }}
              className="h-[48px] px-4 rounded-[14px] glass-lite glass-press text-[#F2F2F0] text-[15px] font-medium inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              {showAllEmpty ? 'Hide list' : `Browse (${allExercises.length})`}
            </button>
          </div>
        </div>
      )}

      {!loadError && (hasAnyData || showAllEmpty || search.trim()) && (
        <div className="flex flex-col gap-3">
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#E8964F] z-10 pointer-events-none" size={16} aria-hidden="true" />
            <input
              type="text"
              aria-label="Search exercises"
              placeholder="Search exercises"
              className="w-full h-[48px] rounded-[14px] glass-input text-[#F2F2F0] pl-10 pr-4 focus:outline-none text-[15px] placeholder:text-[#AEB4BD]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {hasAnyData && !search.trim() && (
            <ScrollFadeStrip scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setShowAllEmpty(false);
                }}
                className={cn(
                  'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center justify-center snap-start glass-press cursor-pointer',
                  !showAllEmpty
                    ? 'glass-primary-cta rounded-full !text-[#0E0F10]'
                    : 'glass-chip text-[#AEB4BD] hover:text-[#F2F2F0]'
                )}
              >
                Logged ({exercisesWithData.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setShowAllEmpty(true);
                }}
                className={cn(
                  'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center justify-center snap-start glass-press cursor-pointer',
                  showAllEmpty
                    ? 'glass-primary-cta rounded-full !text-[#0E0F10]'
                    : 'glass-chip text-[#AEB4BD] hover:text-[#F2F2F0]'
                )}
              >
                All ({allExercises.length})
              </button>
            </ScrollFadeStrip>
          )}
        </div>
      )}

      {!statsLoaded ? (
        <div aria-busy="true" aria-label="Loading exercise progress" className="flex flex-col gap-3">
          <div className="h-[48px] glass-input skeleton-shimmer" />
          <div className="flex items-center gap-2">
            <div className="h-[44px] w-24 rounded-full glass-chip skeleton-shimmer" />
            <div className="h-[44px] w-20 rounded-full glass-chip skeleton-shimmer" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="min-h-[124px] p-4 flex flex-col justify-between gap-3 rounded-[20px] glass-lite">
                <div className="flex items-center gap-3">
                  <div className="w-[44px] h-[44px] sm:w-[56px] sm:h-[56px] rounded-[12px] skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="h-3.5 w-32 rounded skeleton-shimmer" />
                    <div className="h-3 w-20 rounded skeleton-shimmer" />
                  </div>
                </div>
                <div className="h-6 w-full rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        </div>
      ) : loadError ? null : listToShow.length === 0 ? (
        search.trim() ? (
          <div className="glass-card p-5 flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded-[14px] glass-lite flex items-center justify-center">
              <Search size={18} className="text-[#AEB4BD]" aria-hidden="true" />
            </div>
            <p className="text-[14px] text-[#C9CED6]">
              No exercises match &ldquo;{search.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setSearch('');
              }}
              className={cn(UI_TOKENS.secondaryBtnNested, 'px-4')}
            >
              Clear search
            </button>
          </div>
        ) : null
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {listToShow.map((exercise, idx) => {
            const exStats = allStats[exercise.id];
            const mediaBadge = getExerciseMediaBadge(exercise.id);
            return (
              <Reveal key={exercise.id} index={idx} className="h-full">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    handleSelectExercise(exercise);
                  }}
                  className="w-full h-full p-4 lg:p-5 rounded-[20px] glass-lite glass-press flex flex-col justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <ExerciseThumbnail exercise={exercise} customImage={exercise.customAnatomyImage} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start gap-1.5 min-h-[40px]">
                          <span className="text-[15px] font-semibold text-[#F2F2F0] leading-[1.3] line-clamp-2">
                            {exercise.name}
                          </span>
                          {exercise.isCustom && (
                            <span className="px-2 py-0.5 rounded-full glass-chip text-[11px] font-semibold text-[#E8964F] shrink-0">
                              Custom
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 min-w-0">
                          <span className="text-[12px] text-[#AEB4BD] leading-tight truncate">{exercise.category}</span>
                          <span
                            className={cn(
                              'h-[22px] px-2 rounded-full border text-[11px] font-semibold inline-flex items-center shrink-0',
                              mediaBadge === 'Video'
                                ? 'bg-[#C87533]/18 border-[#C87533]/50 text-[#E8964F]'
                                : 'bg-white/[0.06] border-white/[0.14] text-[#AEB4BD]'
                            )}
                          >
                            {mediaBadge}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end text-right tabular-nums shrink-0">
                      {(exStats?.totalSets || 0) > 0 ? (
                        <>
                          <span className="text-[15px] font-semibold text-[#F2F2F0] leading-tight">
                            {exStats.totalVolume.toLocaleString()} kg
                          </span>
                          <span className="text-[12px] text-[#C9CED6] mt-0.5">
                            Est. 1RM {exStats.est1RM > 0 ? `${exStats.est1RM.toLocaleString()} kg` : '—'}
                          </span>
                          {exStats.est1RM > 0 && exStats.est1RMUnreliable && (
                            <span className="text-[12px] font-medium text-[#E8964F] leading-tight mt-0.5">
                              estimate unreliable
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="text-[15px] font-semibold text-[#AEB4BD] leading-tight">—</span>
                          <span className="text-[12px] text-[#AEB4BD] mt-0.5">No data</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="h-[48px] w-full flex items-center justify-between gap-2 pt-2 border-t border-white/[0.10]">
                    <div className="flex-1 min-w-0">
                      <Sparkline points={getSparklinePoints(exercise.id, allWorkouts)} />
                    </div>
                    <ChevronRight size={18} className="text-[#AEB4BD] shrink-0" />
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
};
