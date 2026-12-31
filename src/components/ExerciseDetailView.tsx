import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Clock,
  Info,
  ListOrdered,
  Shield,
  Activity,
  AlertTriangle,
  X,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { EXERCISE_MEDIA, getExerciseMediaBadge } from '../lib/exerciseMedia';
import { Exercise, SetLog, WorkoutLog } from '../types';
import { dbService } from '../lib/db';
import { deriveExerciseStatsFromWorkouts, evaluate1RM, filterValidLoggedSets } from '../services/analyticsService';
import { parseValidSetReps, parseValidSetWeight } from '../lib/calculations';
import { ExerciseHero } from './ExerciseHero';
import { cn } from '../lib/utils';
import { getDefaultRestSeconds } from '../lib/exercises';
import { useSettings } from '../contexts/SettingsContext';
import { MetricSourceData, findBestPBSource } from '../lib/metricSources';
import { MetricSourceSheet } from './MetricSourceSheet';
import { TEMPO_OPTIONS, TempoCode, getExerciseTempo, setExerciseTempo, haptics } from '../lib/haptics';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { ScrollFadeStrip } from './ScrollFadeStrip';

export const EXERCISE_UI = {
  page: 'w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 pt-2 pb-3 flex flex-col gap-3 bg-[#0E0F10]',
  section: 'space-y-2.5',
  sectionHeading: 'text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#B5B5B5]',
  card: 'rounded-[16px] bg-[#17181A] border border-[#26282C]',
  cardPadding: 'p-4',
  cardInner: 'rounded-[12px] bg-[#0E0F10] border border-[#26282C]',
  divider: 'border-t border-[#26282C]',
  focusRing: 'focus:outline-none focus:border-[#C87533]',
  chipPrimary:
    'inline-flex items-center h-[32px] px-3 rounded-full bg-[#C87533] text-[#0E0F10] text-[0.8125rem] font-semibold leading-none whitespace-nowrap',
  chipSecondary:
    'inline-flex items-center h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] text-[0.8125rem] font-medium leading-none whitespace-nowrap',
  primaryDot: 'inline-block w-2 h-2 rounded-full bg-[#C87533] shrink-0',
  secondaryDot: 'inline-block w-2 h-2 rounded-full bg-[#9A9DA3] shrink-0',
} as const;

type DetailTab = 'summary' | 'history' | 'howto';
type ChartMetric = 'weight' | 'volume' | 'reps' | 'est1rm';
type ChartRange = '1M' | '3M' | '6M' | 'All';

interface ExerciseDetailHeaderProps {
  title: string;
  subtitle?: string;
  subtitleClassName?: string;
  onClose: () => void;
  closeLabel?: string;
  rightSlot?: React.ReactNode;
  align?: 'left' | 'center';
}

export const ExerciseDetailHeader: React.FC<ExerciseDetailHeaderProps> = ({
  title,
  subtitle,
  subtitleClassName,
  onClose,
  closeLabel = 'Close exercise details',
  rightSlot,
  align = 'left',
}) => (
  <header className="shrink-0 pt-[env(safe-area-inset-top)] bg-[#0E0F10] border-b border-[#26282C]">
    <div className="min-h-[56px] py-1.5 max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 flex items-center justify-between gap-2">
      {align === 'center' ? (
        <>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className={cn(
              'w-[44px] h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#F2F2F0] shrink-0 active:scale-[0.98] transition-transform',
              EXERCISE_UI.focusRing
            )}
          >
            <X size={20} />
          </button>
          <div className="flex-1 min-w-0 text-center px-2">
            {subtitle && (
              <div className={cn('text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#B5B5B5] leading-tight truncate', subtitleClassName)}>
                {subtitle}
              </div>
            )}
            <h2 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight break-words">
              {title}
            </h2>
          </div>
          <div className="min-w-[44px] flex items-center justify-end shrink-0">
            {rightSlot}
          </div>
        </>
      ) : (
        <>
          <div className="flex-1 min-w-0 pr-2">
            {subtitle && (
              <div className={cn('text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#B5B5B5] leading-tight truncate', subtitleClassName)}>
                {subtitle}
              </div>
            )}
            <h2 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight break-words">
              {title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {rightSlot}
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className={cn(
                'w-[44px] h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#F2F2F0] active:scale-[0.98] transition-transform',
                EXERCISE_UI.focusRing
              )}
            >
              <X size={20} />
            </button>
          </div>
        </>
      )}
    </div>
  </header>
);

export const ExerciseTitleMeta: React.FC<{ exercise: Exercise }> = ({ exercise }) => {
  const metaParts: string[] = [];
  if (exercise.category) metaParts.push(exercise.category);
  if (exercise.equipment) metaParts.push(exercise.equipment);
  if (exercise.difficulty) metaParts.push(exercise.difficulty);

  if (metaParts.length === 0) return null;

  return (
    <section aria-label="Exercise metadata">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] font-normal text-[#B5B5B5]">
        {metaParts.map((part, idx) => (
          <React.Fragment key={`${part}-${idx}`}>
            {idx > 0 && <span aria-hidden="true" className="text-[#B5B5B5]">·</span>}
            <span>{part}</span>
          </React.Fragment>
        ))}
      </p>
    </section>
  );
};

function parseLabelList(raw: string): string[] {
  return raw
    .split(/[,+]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const ExerciseMuscleChips: React.FC<{ exercise: Exercise }> = ({ exercise }) => {
  const media = EXERCISE_MEDIA[exercise.id];
  const primaryList = media?.primaryLabel
    ? parseLabelList(media.primaryLabel)
    : exercise.primaryMuscles || [];
  const secondaryList = media
    ? media.secondaryLabels
    : exercise.secondaryMuscles || [];

  const hasAny = primaryList.length > 0 || secondaryList.length > 0;

  return (
    <section aria-labelledby="exercise-muscles-heading" className={EXERCISE_UI.section}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="exercise-muscles-heading" className={EXERCISE_UI.sectionHeading}>
          Target muscles
        </h3>
        {hasAny && (
          <div className="flex items-center gap-3 text-[0.8125rem] text-[#B5B5B5]" aria-label="Muscle color legend">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span aria-hidden="true" className={EXERCISE_UI.primaryDot} />
              <span>Primary</span>
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span aria-hidden="true" className={EXERCISE_UI.secondaryDot} />
              <span>Secondary</span>
            </span>
          </div>
        )}
      </div>

      {hasAny ? (
        <div className={cn(EXERCISE_UI.card, EXERCISE_UI.cardPadding)}>
          <div className="flex flex-wrap gap-2">
            {primaryList.map((muscle) => (
              <span key={`primary-${muscle}`} className={EXERCISE_UI.chipPrimary}>
                {muscle}
              </span>
            ))}
            {secondaryList.map((muscle) => (
              <span key={`secondary-${muscle}`} className={EXERCISE_UI.chipSecondary}>
                {muscle}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <ExerciseEmptyState
          icon={<Info size={16} />}
          title="No target muscles listed"
          description="Muscle mapping is not available for this exercise yet."
        />
      )}
    </section>
  );
};

export const ExerciseInstructions: React.FC<{
  instructions?: string[];
  description?: string;
}> = ({ instructions, description }) => {
  const steps = instructions?.filter((s) => s.trim().length > 0) || [];

  return (
    <section aria-labelledby="exercise-instructions-heading" className={EXERCISE_UI.section}>
      <h3 id="exercise-instructions-heading" className={EXERCISE_UI.sectionHeading}>
        Instructions
      </h3>

      {description && (
        <div className={cn(EXERCISE_UI.card, EXERCISE_UI.cardPadding)}>
          <p className="text-[0.9375rem] text-[#F2F2F0]">{description}</p>
        </div>
      )}

      {steps.length > 0 ? (
        <ol className="space-y-2.5" aria-label="Step-by-step instructions">
          {steps.map((step, index) => (
            <li key={index} className={cn(EXERCISE_UI.card, 'p-3 flex items-start gap-3')}>
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[0.8125rem] font-semibold text-[#C87533] tabular-nums shrink-0"
              >
                {index + 1}
              </span>
              <p className="text-[0.9375rem] text-[#F2F2F0] flex-1 min-w-0">
                {step}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <ExerciseEmptyState
          icon={<ListOrdered size={16} />}
          title="No instructions yet"
          description="Step-by-step setup cues have not been added for this exercise."
        />
      )}
    </section>
  );
};

export const ExerciseEmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
}> = ({ icon, title, description, className }) => (
  <div
    className={cn(
      'rounded-[16px] bg-[#17181A] border border-[#26282C] p-3 flex flex-col items-center justify-center text-center gap-1.5',
      className
    )}
  >
    {icon && (
      <div className="text-[#B5B5B5]" aria-hidden="true">
        {icon}
      </div>
    )}
    <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">{title}</p>
    {description && (
      <p className="text-[0.8125rem] text-[#B5B5B5] max-w-xs">{description}</p>
    )}
  </div>
);

export const ExerciseMetaTiles: React.FC<{ equipment: string; difficulty: string }> = ({
  equipment,
  difficulty,
}) => (
  <div className="grid grid-cols-2 gap-3">
    <div className="min-h-[56px] p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-row items-center gap-2.5">
      <Shield size={18} aria-hidden="true" className="text-[#C87533] shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-[0.75rem] text-[#B5B5B5] leading-tight">Equipment</div>
        <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight break-words mt-0.5">{equipment}</div>
      </div>
    </div>
    <div className="min-h-[56px] p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-row items-center gap-2.5">
      <Activity size={18} aria-hidden="true" className="text-[#C87533] shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-[0.75rem] text-[#B5B5B5] leading-tight">Difficulty</div>
        <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight break-words mt-0.5">{difficulty}</div>
      </div>
    </div>
  </div>
);

export const ExerciseWarningCard: React.FC<{ warning: string }> = ({ warning }) => (
  <div className="p-3 rounded-[16px] bg-[#17181A] border border-[#C87533] flex gap-3">
    <AlertTriangle className="text-[#C87533] shrink-0 mt-1" size={18} aria-hidden="true" />
    <div className="space-y-1 min-w-0">
      <div className="text-[0.8125rem] font-semibold text-[#C87533]">Form warning</div>
      <p className="text-[0.9375rem] text-[#F2F2F0]">{warning}</p>
    </div>
  </div>
);

interface ExerciseSessionGroup {
  workoutId: string;
  date: string;
  sets: SetLog[];
  notes?: string;
  maxWeight: number;
  maxReps: number;
  volume: number;
  best1RM: number;
  best1RMUnreliable: boolean;
}

export interface UnifiedExerciseDetailModalProps {
  exercise: Exercise;
  onClose: () => void;
  rightSlot?: React.ReactNode;
  customMuscleImage?: string;
  onStartRest?: (seconds: number) => void;
  defaultRestSeconds?: number;
  initialTab?: DetailTab;
}

export const UnifiedExerciseDetailModal: React.FC<UnifiedExerciseDetailModalProps> = ({
  exercise,
  onClose,
  rightSlot,
  customMuscleImage,
  onStartRest,
  defaultRestSeconds,
  initialTab = 'summary',
}) => {
  const { settings } = useSettings();
  const [activeTab, setActiveTab] = useState<DetailTab>(initialTab);
  const [metric, setMetric] = useState<ChartMetric>('weight');
  const [range, setRange] = useState<ChartRange>('All');
  const [sessions, setSessions] = useState<ExerciseSessionGroup[]>([]);
  const [pb, setPb] = useState<{ weight: number; reps: number } | null>(null);
  const [allWorkouts, setAllWorkouts] = useState<WorkoutLog[]>([]);
  const [activeSource, setActiveSource] = useState<MetricSourceData | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [tempoCode, setTempoCode] = useState<TempoCode>(() =>
    getExerciseTempo(exercise.id, settings?.tempoSignature)
  );
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [exercise.id, activeTab]);

  useEffect(() => {
    setTempoCode(getExerciseTempo(exercise.id, settings?.tempoSignature));
    const handleTempoChange = () => {
      setTempoCode(getExerciseTempo(exercise.id, settings?.tempoSignature));
    };
    window.addEventListener('sculptr-tempo-changed', handleTempoChange);
    return () => window.removeEventListener('sculptr-tempo-changed', handleTempoChange);
  }, [exercise.id, settings?.tempoSignature]);

  const restSec = defaultRestSeconds ?? getDefaultRestSeconds(exercise);

  const [sharedExerciseStats, setSharedExerciseStats] = useState<{
    bestWeight: number;
    bestReps: number;
    best1RM: number;
    best1RMUnreliable: boolean;
    totalVolume: number;
    totalSets: number;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoadingHistory(true);
    dbService
      .getWorkouts()
      .then((workouts) => {
        if (!mounted) return;
        setAllWorkouts(workouts);
        const allWorkouts = workouts;
        const grouped: ExerciseSessionGroup[] = [];
        allWorkouts.forEach((w: WorkoutLog) => {
          const ex = w.exercises.find((e) => e.exerciseId === exercise.id);
          const validSets = ex ? filterValidLoggedSets(ex.sets) : [];
          if (ex && validSets.length > 0) {
            const maxWeight = Math.max(...validSets.map((s) => parseValidSetWeight(s.weight)));
            const maxReps = Math.max(...validSets.map((s) => parseValidSetReps(s.reps) ?? 0));
            const volume = Math.round(
              validSets.reduce(
                (acc, s) => acc + parseValidSetWeight(s.weight) * (parseValidSetReps(s.reps) ?? 0),
                0
              )
            );
            let best1RM = 0;
            let best1RMUnreliable = false;
            for (const s of validSets) {
              const rm = evaluate1RM(parseValidSetWeight(s.weight), parseValidSetReps(s.reps) ?? 0);
              if (rm.value > best1RM) {
                best1RM = rm.value;
                best1RMUnreliable = rm.unreliable;
              } else if (rm.value === best1RM && rm.value > 0 && !rm.unreliable) {
                best1RMUnreliable = false;
              }
            }
            grouped.push({
              workoutId: w.id,
              date: w.date,
              sets: validSets,
              notes: ex.notes,
              maxWeight,
              maxReps,
              volume,
              best1RM,
              best1RMUnreliable,
            });
          }
        });
        grouped.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const derived = deriveExerciseStatsFromWorkouts(allWorkouts, exercise.id);
        setSessions(grouped);
        setPb(derived.pb);
        setSharedExerciseStats(
          derived.totalSets > 0
            ? {
                bestWeight: derived.maxWeight,
                bestReps: derived.maxReps,
                best1RM: derived.est1RM,
                best1RMUnreliable: derived.est1RMUnreliable,
                totalVolume: derived.totalVolume,
                totalSets: derived.totalSets,
              }
            : null
        );
        setLoadingHistory(false);
      })
      .catch(() => {
        if (mounted) setLoadingHistory(false);
      });
    return () => {
      mounted = false;
    };
  }, [exercise.id]);

  const stats = sharedExerciseStats;

  const chartData = useMemo(() => {
    if (sessions.length === 0) return [];
    const now = Date.now();
    const cutoffMs =
      range === '1M'
        ? 30 * 86400_000
        : range === '3M'
        ? 90 * 86400_000
        : range === '6M'
        ? 180 * 86400_000
        : null;

    const filtered = [...sessions]
      .reverse()
      .filter((s) => (cutoffMs ? now - new Date(s.date).getTime() <= cutoffMs : true));

    const byDate = new Map<string, { label: string; value: number }>();
    filtered.forEach((s) => {
      const d = new Date(s.date);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const val =
        metric === 'weight'
          ? s.maxWeight
          : metric === 'volume'
          ? s.volume
          : metric === 'reps'
          ? s.maxReps
          : s.best1RM;

      const existing = byDate.get(dateKey);
      if (!existing) {
        byDate.set(dateKey, { label, value: val });
      } else {
        byDate.set(dateKey, {
          label,
          value: metric === 'volume' ? existing.value + val : Math.max(existing.value, val),
        });
      }
    });

    return Array.from(byDate.values());
  }, [sessions, metric, range]);

  const metricUnit = metric === 'reps' ? 'reps' : 'kg';

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${exercise.name} details`}
      className="fixed inset-0 z-[400] bg-[#0E0F10] flex flex-col animate-sheet-slide-up"
    >
      <div className="sticky top-0 z-30 shrink-0 pt-[env(safe-area-inset-top)] bg-[#0E0F10] border-b border-[#26282C]">
        <div className="h-[56px] max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] leading-tight truncate">
                {exercise.name}
              </div>
              {exercise.isCustom && (
                <span className="inline-flex items-center h-[20px] px-2 rounded-full bg-[#17181A] border border-[#26282C] text-[12px] font-semibold text-[#C87533] shrink-0">
                  Custom
                </span>
              )}
              {(() => {
                const badge = getExerciseMediaBadge(exercise.id);
                return (
                  <span
                    className={cn(
                      'inline-flex items-center h-[20px] px-2 rounded-full border text-[12px] font-semibold shrink-0',
                      badge === 'Video'
                        ? 'bg-[#C87533]/15 border-[#C87533]/50 text-[#C87533]'
                        : 'bg-[#17181A] border-[#26282C] text-[#B5B5B5]'
                    )}
                  >
                    {badge}
                  </span>
                );
              })()}
            </div>
            <div className="text-[0.75rem] font-medium text-[#B5B5B5] leading-tight truncate mt-0.5">
              {exercise.category}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {rightSlot}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${exercise.name} details`}
              className={cn(
                'w-[44px] h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#F2F2F0] active:scale-[0.98] transition-transform',
                EXERCISE_UI.focusRing
              )}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="border-t border-[#26282C] px-4 md:px-6 py-2">
          <div
            role="tablist"
            aria-label="Exercise detail sections"
            className="max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto grid grid-cols-3 gap-1 p-1 rounded-full bg-[#17181A] border border-[#26282C]"
          >
            {(
              [
                { id: 'summary', label: 'Summary' },
                { id: 'history', label: 'History' },
                { id: 'howto', label: 'How to' },
              ] as const
            ).map((t) => {
              const selected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveTab(t.id)}
                  className={cn(
                    'min-h-[44px] min-w-[44px] rounded-full text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center',
                    EXERCISE_UI.focusRing,
                    selected
                      ? 'bg-[#C87533] text-[#0E0F10]'
                      : 'text-[#B5B5B5] hover:text-[#F2F2F0]'
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main ref={mainRef} className="flex-1 overflow-y-auto no-scrollbar w-full pb-[max(env(safe-area-inset-bottom),12px)]">
        <div className={EXERCISE_UI.page}>
        {activeTab === 'summary' && (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
            <div className="flex flex-col gap-3 lg:col-span-5 min-w-0">
              <ExerciseHero
                exerciseId={exercise.id}
                exerciseName={exercise.name}
                customMuscleImage={customMuscleImage}
                isCustom={Boolean(exercise.isCustom)}
              />

              <ExerciseTitleMeta exercise={exercise} />

              <Reveal delay={80}>
                <ExerciseMuscleChips exercise={exercise} />
              </Reveal>

              <Reveal delay={120}>
                <ExerciseMetaTiles equipment={exercise.equipment} difficulty={exercise.difficulty} />
              </Reveal>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-7 min-w-0">
            <Reveal as="section" delay={0} className={EXERCISE_UI.section}>
              <h3 className={EXERCISE_UI.sectionHeading}>Performance</h3>
              {loadingHistory ? (
                <div className="h-[64px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[0.8125rem] text-[#B5B5B5]">
                  Loading performance...
                </div>
              ) : stats ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={cn(EXERCISE_UI.card, 'p-4')}>
                    <div className="text-[0.75rem] text-[#B5B5B5]">
                      {exercise.id === 'weighted-pullups' || exercise.id === 'dips'
                        ? 'Best added load'
                        : 'Best weight'}
                    </div>
                    <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5">
                      {pb ? `${pb.weight} kg × ${pb.reps}` : `${stats.bestWeight} kg`}
                    </div>
                    <div className="text-[0.75rem] text-[#B5B5B5] tabular-nums mt-0.5">
                      Rep PB: {stats.bestReps} reps
                    </div>
                  </div>
                  <div className={cn(EXERCISE_UI.card, 'p-4')}>
                    <div className="text-[0.75rem] text-[#B5B5B5]">Est. 1RM (Epley)</div>
                    <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5">
                      {stats.best1RM > 0 ? `${stats.best1RM} kg` : '—'}
                    </div>
                    {stats.best1RM > 0 && (
                      <div
                        className={cn(
                          'text-[0.75rem] mt-0.5',
                          stats.best1RMUnreliable ? 'text-[#C87533]' : 'text-[#B5B5B5]'
                        )}
                      >
                        {stats.best1RMUnreliable ? 'unreliable (>12 reps)' : 'estimate'}
                      </div>
                    )}
                  </div>
                  <div className={cn(EXERCISE_UI.card, 'p-4')}>
                    <div className="text-[0.75rem] text-[#B5B5B5]">Total volume</div>
                    <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5">
                      {stats.totalVolume.toLocaleString()} kg
                    </div>
                    <div className="text-[0.75rem] text-[#B5B5B5] mt-0.5">Working sets</div>
                  </div>
                  <div className={cn(EXERCISE_UI.card, 'p-4')}>
                    <div className="text-[0.75rem] text-[#B5B5B5]">Logged sets</div>
                    <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5">
                      {stats.totalSets}
                    </div>
                    <div className="text-[0.75rem] text-[#B5B5B5] mt-0.5">Working sets</div>
                  </div>
                </div>
              ) : (
                <ExerciseEmptyState
                  icon={<TrendingUp size={16} />}
                  title="No workouts logged yet"
                  description="Complete a set for this exercise to track your weight, reps, and volume over time."
                />
              )}
            </Reveal>

            {stats && (
            <Reveal as="section" delay={40} className={cn(EXERCISE_UI.card, 'p-4 space-y-3')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[1.0625rem] font-semibold text-[#F2F2F0]">Progress chart</h3>
                {chartData.length >= 2 && (
                  <ScrollFadeStrip fadeColor="#17181A" scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
                    {(['1M', '3M', '6M', 'All'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRange(r)}
                        className={cn(
                          'shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center border snap-start active:scale-[0.98]',
                          range === r
                            ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                            : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </ScrollFadeStrip>
                )}
              </div>

              {chartData.length >= 2 && (
                <ScrollFadeStrip fadeColor="#17181A" scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
                  {(
                    [
                      { id: 'weight', label: 'Weight' },
                      { id: 'volume', label: 'Volume' },
                      { id: 'reps', label: 'Reps' },
                      { id: 'est1rm', label: 'Est. 1RM' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMetric(m.id)}
                      className={cn(
                        'shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center border snap-start active:scale-[0.98]',
                        metric === m.id
                          ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                          : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </ScrollFadeStrip>
              )}

              {chartData.length >= 2 ? (
                <div className="space-y-1.5">
                  <div className="h-48 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                        <CartesianGrid stroke="#26282C" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: '#B5B5B5', fontSize: 12 }}
                          axisLine={{ stroke: '#26282C' }}
                          tickLine={false}
                          minTickGap={24}
                          padding={{ left: 12, right: 12 }}
                        />
                        <YAxis
                          tick={{ fill: '#B5B5B5', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          width={44}
                          domain={['auto', 'auto']}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#17181A',
                            border: '1px solid #26282C',
                            borderRadius: '12px',
                            color: '#F2F2F0',
                            fontSize: '0.8125rem',
                          }}
                          formatter={(val: number) => [
                            `${val} ${metricUnit}`,
                            metric === 'est1rm' ? 'Est. 1RM' : metric,
                          ]}
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          stroke="#C87533"
                          strokeWidth={2}
                          dot={{ r: 4, fill: '#C87533', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: '#C87533', stroke: '#0E0F10', strokeWidth: 2 }}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {metric === 'est1rm' && sessions.some((s) => s.best1RMUnreliable) && (
                    <p className="text-[0.75rem] text-[#C87533]">
                      Sets over 12 reps marked as estimate unreliable
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-4 flex flex-col items-center justify-center text-center gap-1.5">
                  <TrendingUp size={18} className="text-[#C87533]" aria-hidden="true" />
                  <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">Not enough sessions to plot yet</p>
                  <p className="text-[0.8125rem] text-[#B5B5B5] max-w-xs">
                    Log at least 2 sessions for {exercise.name}{range !== 'All' ? ' (or switch range after logging more sessions)' : ''} to view progression trends.
                  </p>
                </div>
              )}
            </Reveal>
            )}

            {exercise.category !== 'Warmup' && (
              <Reveal as="section" delay={160} className={cn(EXERCISE_UI.card, 'p-4 flex flex-wrap items-center justify-between gap-2')}>
                <div className="min-w-0">
                  <div className="text-[0.8125rem] font-semibold text-[#F2F2F0]">Tempo</div>
                  <div className="text-[0.75rem] text-[#B5B5B5]">
                    {TEMPO_OPTIONS.find((o) => o.code === tempoCode)?.label || 'Standard'}
                  </div>
                </div>
                <ScrollFadeStrip fadeColor="#17181A" role="radiogroup" ariaLabel={`${exercise.name} tempo`} scrollerClassName="flex gap-2 px-0 py-1 scroll-smooth snap-x">
                  {TEMPO_OPTIONS.map((opt) => {
                    const selected = tempoCode === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          haptics.light();
                          setExerciseTempo(exercise.id, opt.code);
                          setTempoCode(opt.code);
                        }}
                        className={cn(
                          'shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] h-[44px] px-3.5 rounded-full text-[0.8125rem] font-semibold tabular-nums border transition-colors inline-flex items-center justify-center snap-start active:scale-[0.98]',
                          selected
                            ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                            : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                        )}
                      >
                        {opt.code}
                      </button>
                    );
                  })}
                </ScrollFadeStrip>
              </Reveal>
            )}

            {onStartRest && (
              <button
                type="button"
                onClick={() => onStartRest(restSec)}
                className="w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Clock size={16} className="text-[#C87533]" />
                <span>Start rest timer ({Math.floor(restSec / 60)}:{(restSec % 60).toString().padStart(2, '0')})</span>
              </button>
            )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="flex flex-col gap-3">
            {pb && (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setActiveSource(findBestPBSource(allWorkouts, exercise.id, exercise.name));
                }}
                aria-label={`View source for ${exercise.name} personal best`}
                className={cn(
                  EXERCISE_UI.card,
                  'w-full p-3 flex items-center justify-between text-left hover:bg-[#0E0F10]/40 transition-colors'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0">
                    <Award size={18} />
                  </div>
                  <div>
                    <div className="text-[0.8125rem] text-[#B5B5B5] inline-flex items-center gap-1">
                      Personal best
                      <Info size={12} className="text-[#B5B5B5] shrink-0" aria-hidden="true" />
                    </div>
                    <div className="text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums">
                      {pb.weight} kg × {pb.reps} reps
                    </div>
                  </div>
                </div>
              </button>
            )}

            {loadingHistory ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading exercise history">
                <div className={cn(EXERCISE_UI.card, 'h-[66px] p-3 flex items-center gap-3')}>
                  <div className="w-10 h-10 rounded-[12px] bg-[#26282C] animate-pulse shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 w-24 rounded bg-[#26282C] animate-pulse" />
                    <div className="h-4 w-36 rounded bg-[#26282C] animate-pulse" />
                  </div>
                </div>
                <div className={cn(EXERCISE_UI.card, 'p-3 space-y-2.5')}>
                  <div className="h-4 w-36 rounded bg-[#26282C] animate-pulse" />
                  <div className="h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] animate-pulse" />
                  <div className="h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] animate-pulse" />
                </div>
              </div>
            ) : sessions.length === 0 ? (
              <ExerciseEmptyState
                icon={<Clock size={18} />}
                title="No history yet"
                description="Log sets for this exercise in Train to see your past sessions here."
              />
            ) : (
              <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
              {sessions.map((session, sIdx) => (
                <Reveal key={session.workoutId} index={sIdx} className={cn(EXERCISE_UI.card, 'p-3 space-y-2.5')}>
                  <div className="flex items-center justify-between">
                    <span className="text-[0.9375rem] font-semibold text-[#F2F2F0]">
                      {new Date(session.date).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-[0.8125rem] text-[#B5B5B5] tabular-nums">
                      {session.volume.toLocaleString()} kg volume
                    </span>
                  </div>

                  {session.notes && (
                    <p className="text-[0.8125rem] text-[#B5B5B5] bg-[#0E0F10] border border-[#26282C] rounded-[12px] px-3 py-2 break-words line-clamp-2 text-ellipsis overflow-hidden">
                      {session.notes}
                    </p>
                  )}

                  <div className="divide-y divide-[#26282C]">
                    {session.sets.map((s, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between gap-2 text-[0.9375rem] tabular-nums">
                        <span className="text-[#B5B5B5]">Set {idx + 1}</span>
                        <div className="flex items-center gap-2">
                          {typeof s.rpe === 'number' && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]">
                              RPE {s.rpe}
                            </span>
                          )}
                          <span className="font-medium text-[#F2F2F0]">
                            {s.weight} kg × {s.reps}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Reveal>
              ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'howto' && (
          <div className={cn(
            'flex flex-col gap-3',
            ((exercise.cues && exercise.cues.length > 0) || exercise.formWarning) &&
              'lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start'
          )}>
            <div className="min-w-0">
              <ExerciseInstructions
                description={exercise.description}
                instructions={exercise.instructions}
              />
            </div>

            {((exercise.cues && exercise.cues.length > 0) || exercise.formWarning) && (
              <div className="flex flex-col gap-3 min-w-0">
                {exercise.cues && exercise.cues.length > 0 && (
                  <section className={EXERCISE_UI.section}>
                    <h3 className={EXERCISE_UI.sectionHeading}>Form cues</h3>
                    <div className="space-y-2.5">
                      {exercise.cues.map((cue, idx) => (
                        <Reveal key={idx} index={idx} className={cn(EXERCISE_UI.card, 'p-3 flex items-center gap-3')}>
                          <span
                            className="w-6 h-6 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[0.8125rem] font-semibold text-[#C87533] tabular-nums shrink-0"
                            aria-hidden="true"
                          >
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-[0.9375rem] font-medium text-[#F2F2F0]">{cue.text}</div>
                          </div>
                        </Reveal>
                      ))}
                    </div>
                  </section>
                )}

                {exercise.formWarning && <ExerciseWarningCard warning={exercise.formWarning} />}
              </div>
            )}
          </div>
        )}
        </div>
      </main>
      <MetricSourceSheet source={activeSource} onClose={() => setActiveSource(null)} />
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
