import React from 'react';
import { cn } from '../lib/utils';

interface Props {
  readinessScore: number | null;
  mpsWindowHours: number | null;
  compact?: boolean;
}

export const SystemicReadinessGauge: React.FC<Props> = ({ readinessScore, mpsWindowHours, compact = false }) => {
  const hasData = readinessScore !== null && Number.isFinite(readinessScore);
  const clampedScore = hasData ? Math.max(0, Math.min(100, Math.round(readinessScore))) : 0;

  const hasMpsData = mpsWindowHours !== null && Number.isFinite(mpsWindowHours);
  const isFatigued = hasData && clampedScore < 60;
  const isOptimal = hasData && clampedScore >= 85;

  const getStatusText = () => {
    if (!hasData) return 'No data';
    if (isOptimal) return 'Recovered · est.';
    if (isFatigued) return 'Fatigued · est.';
    return 'Moderate recovery · est.';
  };

  const getStatusColor = () => {
    if (!hasData) return 'text-[#AEB4BD]';
    if (isOptimal) return 'text-[#E8964F]';
    if (isFatigued) return 'text-[#AEB4BD]';
    return 'text-[#E8964F]';
  };

  return (
    <div className={cn('w-full flex flex-col gap-2', compact ? 'items-start' : 'items-center text-center')}>
      <div className="flex items-baseline gap-3">
        <span
          className={cn(
            'text-[1.375rem] font-semibold tracking-[-0.02em] tabular-nums leading-none',
            hasData ? 'text-[#F2F2F0]' : 'text-[#AEB4BD]'
          )}
        >
          {hasData ? `${clampedScore}%` : '—'}
        </span>
        <span className={cn('text-[0.9375rem] font-medium', getStatusColor())}>
          {getStatusText()}
        </span>
      </div>

      {hasMpsData && !compact && (
        <span className="text-[0.8125rem] text-[#AEB4BD] tabular-nums">
          {Math.round(mpsWindowHours!)}h since last session
        </span>
      )}

      {!hasData && (
        <p className="text-[0.8125rem] text-[#AEB4BD] max-w-xs">
          Log a workout or your sleep and protein to see readiness.
        </p>
      )}
    </div>
  );
};
