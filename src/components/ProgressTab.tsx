import React, { useState, useEffect } from 'react';
import { Search, ChevronRight, ArrowLeft, Star, TrendingUp, Info } from 'lucide-react';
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
  const width = 64;
  const height = 24;
  if (points.length === 0) {
    return <div className="w-[64px] h-[24px] rounded bg-[#0E0F10] border border-[#26282C]/50 opacity-40 shrink-0" />;
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const coords = points.map((p, idx) => {
    const x = (idx / Math.max(1, points.length - 1)) * (width - 4) + 2;
    const y = height - 4 - ((p - min) / range) * (height - 8);
    return `${x},${y}`;
  });
  const pathD = `M ${coords.join(' L ')}`;
  return (
    <svg width={width} height={height} className="w-[64px] h-[24px] shrink-0 overflow-visible">
      <path d={pathD} fill="none" stroke="#C87533" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
  const [showAllEmpty, setShowAllEmpty] = useState(false);

  useEffect(() => {
    const loadAllStats = async () => {
      const [customList, workouts] = await Promise.all([
        dbService.getCustomExercises(),
        dbService.getWorkouts(),
      ]);
      const catalog = getAllExercises(customList);
      setAllExercises(catalog);
      setAllWorkouts(workouts);

      const statsMap = await analyticsService.getAllExerciseStats();
      setAllStats(statsMap);
      setStatsLoaded(true);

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
    };
    loadAllStats();
    window.addEventListener('sculptr-data-changed', loadAllStats);
    return () => window.removeEventListener('sculptr-data-changed', loadAllStats);
  }, [selectedExercise]);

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
            className="inline-flex items-center gap-1.5 h-[48px] px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium shrink-0"
          >
            <ArrowLeft size={18} /> Back
          </button>
          <div className="min-w-0">
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] leading-tight">{selectedExercise.category}</p>
            <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate">
              {selectedExercise.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#26282C] pb-2.5">
            <span className="text-[0.8125rem] font-medium text-[#B5B5B5]">Total volume</span>
            <span className="text-[1.0625rem] font-semibold tabular-nums text-[#C87533] leading-tight">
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
                  className="flex flex-col items-center text-center min-w-0 min-h-[44px] justify-center rounded-[12px] hover:bg-[#0E0F10]/60 transition-colors"
                >
                  <span className="text-[0.75rem] font-medium text-[#B5B5B5] mb-0.5 inline-flex items-center gap-0.5">
                    {stat.label}
                    <Info size={11} className="text-[#C87533] shrink-0" aria-hidden="true" />
                  </span>
                  <span className="text-[0.9375rem] font-semibold tabular-nums break-words w-full leading-tight text-[#F2F2F0]">
                    {stat.value}
                  </span>
                  {stat.note && (
                    <span className="text-[0.75rem] text-[#B5B5B5] leading-tight mt-0.5">
                      {stat.note}
                    </span>
                  )}
                </button>
              ) : (
                <div key={stat.label} className="flex flex-col items-center text-center min-w-0 justify-center">
                  <span className="text-[0.75rem] font-medium text-[#B5B5B5] mb-0.5">{stat.label}</span>
                  <span className="text-[0.9375rem] font-semibold tabular-nums break-words w-full leading-tight text-[#F2F2F0]">
                    {stat.value}
                  </span>
                  {stat.note && (
                    <span
                      className={cn(
                        'text-[0.75rem] leading-tight mt-0.5',
                        stat.note.includes('unreliable') ? 'text-[#C87533]' : 'text-[#B5B5B5]'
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
          <Reveal as="div" delay={40} className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col items-center justify-center text-center gap-2">
            <TrendingUp size={20} className="text-[#C87533]" aria-hidden="true" />
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">No chart or session data yet</p>
            <p className="text-[0.8125rem] text-[#B5B5B5] max-w-xs">
              Log completed sets for {selectedExercise.name} in Train to track session history and progression.
            </p>
            {onTabChange && (
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onTabChange('training');
                }}
                className="h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center mt-1"
              >
                Start a workout
              </button>
            )}
          </Reveal>
        ) : (
          <Reveal as="div" delay={40} className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
            <div className="text-[0.8125rem] font-medium text-[#B5B5B5]">Weight progression (kg)</div>
            {dailyChartData.length < 2 ? (
              <div className="py-4 flex flex-col items-center justify-center text-center gap-1.5">
                <TrendingUp size={18} className="text-[#C87533]" aria-hidden="true" />
                <p className="text-[0.8125rem] text-[#B5B5B5] max-w-xs">
                  Log at least 2 sessions for {selectedExercise.name} to plot weight progression.
                </p>
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#26282C" vertical={false} />
                    <XAxis
                      dataKey="label"
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      padding={{ left: 12, right: 12 }}
                      minTickGap={24}
                      tick={{ fill: '#9A9DA3', fontWeight: 500 }}
                    />
                    <YAxis
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      tick={{ fill: '#9A9DA3', fontWeight: 500 }}
                      width={44}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#17181A',
                        border: '1px solid #26282C',
                        borderRadius: '12px',
                      }}
                      itemStyle={{ color: '#C87533', fontSize: '0.8125rem', fontWeight: 600 }}
                      labelStyle={{ color: '#9A9DA3', fontSize: '0.75rem', marginBottom: '2px' }}
                      formatter={(val: number) => [`${val} kg`, 'Max weight']}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#C87533"
                      strokeWidth={2}
                      dot={{ r: 4, fill: '#C87533', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#C87533', stroke: '#17181A', strokeWidth: 2 }}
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
          <div className="text-[0.8125rem] font-medium text-[#B5B5B5]">Session history</div>
            <>
              <ScrollFadeStrip fadeColor="#0E0F10" scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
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
                        'shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] border flex flex-row items-center justify-center gap-1.5 snap-start transition-colors font-medium active:scale-[0.98]',
                        isSelected
                          ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                          : 'bg-[#17181A] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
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

              <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C]">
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
                          className="w-full min-h-[56px] max-h-[64px] px-4 py-2 flex justify-between items-center text-left hover:bg-[#0E0F10]/60 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <Star className="text-[#C87533] shrink-0" size={14} fill="currentColor" aria-hidden="true" />
                            <span className="text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]">
                              {set.weight} kg <span className="text-[#B5B5B5] font-normal">×</span> {set.reps}
                            </span>
                            {typeof set.rpe === 'number' && (
                              <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]">
                                RPE {set.rpe}
                              </span>
                            )}
                          </div>
                          <span className="text-[0.8125rem] text-[#B5B5B5] tabular-nums inline-flex items-center gap-1">
                            {new Date(set.timestamp).toLocaleDateString()}
                            <Info size={12} className="text-[#C87533] shrink-0" aria-hidden="true" />
                          </span>
                        </button>
                      ) : (
                        <div className="min-h-[56px] max-h-[64px] px-4 py-2 flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]">
                              {set.weight} kg <span className="text-[#B5B5B5] font-normal">×</span> {set.reps}
                            </span>
                            {typeof set.rpe === 'number' && (
                              <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]">
                                RPE {set.rpe}
                              </span>
                            )}
                          </div>
                          <span className="text-[0.8125rem] text-[#B5B5B5] tabular-nums">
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
        <p className="text-[0.75rem] font-normal text-[#B5B5B5] tabular-nums">
          {search.trim()
            ? `${filteredExercises.length} of ${allExercises.length} exercises`
            : 'Training trends & estimated 1RM'}
        </p>
      </div>

      {statsLoaded && !hasAnyData && !search.trim() && (
        <div className="max-h-[240px] rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col gap-3 overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0">
              <TrendingUp size={20} className="text-[#C87533]" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight">
                No progress data yet
              </h2>
              <p className="text-[0.8125rem] text-[#B5B5B5]">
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
              className="h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold inline-flex items-center justify-center whitespace-nowrap flex-1"
            >
              Start a workout
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowAllEmpty((prev) => !prev);
              }}
              className="h-[48px] px-4 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium inline-flex items-center justify-center whitespace-nowrap"
            >
              {showAllEmpty ? 'Hide list' : `Browse (${allExercises.length})`}
            </button>
          </div>
        </div>
      )}

      {(hasAnyData || showAllEmpty || search.trim()) && (
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C87533]" size={16} />
            <input
              type="text"
              placeholder="Search exercises"
              className="text-[16px] w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[#F2F2F0] pl-10 pr-4 focus:outline-none focus:border-[#C87533] text-[0.9375rem] placeholder:text-[#B5B5B5]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {hasAnyData && !search.trim() && (
            <ScrollFadeStrip fadeColor="#0E0F10" scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setShowAllEmpty(false);
                }}
                className={cn(
                  'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-semibold border transition-colors inline-flex items-center justify-center snap-start active:scale-[0.98]',
                  !showAllEmpty
                    ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                    : 'bg-[#17181A] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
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
                  'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-semibold border transition-colors inline-flex items-center justify-center snap-start active:scale-[0.98]',
                  showAllEmpty
                    ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                    : 'bg-[#17181A] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                )}
              >
                All ({allExercises.length})
              </button>
            </ScrollFadeStrip>
          )}
        </div>
      )}

      {!statsLoaded ? (
        <div className="flex flex-col gap-3">
          <div className="h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] animate-pulse" />
          <div className="flex items-center gap-2">
            <div className="h-[44px] w-24 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" />
            <div className="h-[44px] w-20 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" />
          </div>
          <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden lg:grid lg:grid-cols-2 lg:divide-y-0 lg:gap-3 lg:bg-transparent lg:border-0 lg:overflow-visible">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="min-h-[76px] px-4 py-2.5 flex items-center gap-3 rounded-[16px] lg:bg-[#17181A] lg:border lg:border-[#26282C]">
                <div className="w-[56px] h-[56px] rounded-[12px] bg-[#26282C] animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-3.5 w-32 rounded bg-[#26282C] animate-pulse" />
                  <div className="h-3 w-20 rounded bg-[#26282C] animate-pulse" />
                </div>
                <div className="space-y-1.5 shrink-0 flex flex-col items-end">
                  <div className="h-3.5 w-14 rounded bg-[#26282C] animate-pulse" />
                  <div className="h-2.5 w-16 rounded bg-[#26282C] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : listToShow.length === 0 ? (
        search.trim() ? (
          <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 text-center space-y-1">
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">No exercises found</p>
            <p className="text-[0.75rem] text-[#B5B5B5]">Try a different name or muscle group.</p>
          </div>
        ) : null
      ) : (
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden lg:grid lg:grid-cols-2 lg:divide-y-0 lg:gap-3 lg:bg-transparent lg:border-0 lg:overflow-visible">
          {listToShow.map((exercise, idx) => {
            const exStats = allStats[exercise.id];
            const mediaBadge = getExerciseMediaBadge(exercise.id);
            return (
              <Reveal key={exercise.id} index={idx}>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  handleSelectExercise(exercise);
                }}
                className="w-full min-h-[76px] py-2.5 flex justify-between items-center px-4 hover:bg-[#0E0F10]/60 transition-colors text-left rounded-[16px] lg:bg-[#17181A] lg:border lg:border-[#26282C] active:scale-[0.98] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                  <ExerciseThumbnail exercise={exercise} customImage={exercise.customAnatomyImage} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-[15px] font-medium text-[#F2F2F0] leading-snug break-words">{exercise.name}</span>
                      {exercise.isCustom && (
                        <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[12px] font-semibold text-[#C87533] shrink-0">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                      <span className="text-[12px] text-[#B5B5B5] leading-tight truncate">{exercise.category}</span>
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
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="hidden min-[440px]:block shrink-0">
                    <Sparkline points={getSparklinePoints(exercise.id, allWorkouts)} />
                  </div>
                  <div className="flex flex-col items-end tabular-nums">
                    {(exStats?.totalSets || 0) > 0 ? (
                      <>
                        <span className="text-[15px] font-semibold text-[#F2F2F0] leading-tight">
                          {exStats.totalVolume.toLocaleString()} kg
                        </span>
                        <span className="text-[12px] text-[#B5B5B5]">
                          Est. 1RM {exStats.est1RM > 0 ? `${exStats.est1RM.toLocaleString()} kg` : '—'}
                        </span>
                        {exStats.est1RM > 0 && exStats.est1RMUnreliable && (
                          <span className="text-[12px] text-[#C87533] leading-tight">
                            estimate unreliable
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="text-[15px] font-semibold text-[#B5B5B5] leading-tight">—</span>
                        <span className="text-[12px] text-[#B5B5B5]">No data</span>
                      </>
                    )}
                  </div>
                  <ChevronRight size={18} className="text-[#B5B5B5]" />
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
