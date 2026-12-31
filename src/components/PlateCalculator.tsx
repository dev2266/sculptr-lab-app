import React, { useMemo, useState } from 'react';
import { DEFAULT_BAR_WEIGHT_KG, STANDARD_BAR_OPTIONS_KG, calculatePlateLoad } from '../lib/calculations';
import { cn } from '../lib/utils';

interface PlateCalculatorProps {
  weight: number;
  barWeight?: number;
  availablePlates?: readonly number[];
}

export const PlateCalculator: React.FC<PlateCalculatorProps> = ({
  weight,
  barWeight = DEFAULT_BAR_WEIGHT_KG,
  availablePlates,
}) => {
  const [selectedBarWeight, setSelectedBarWeight] = useState<number>(barWeight);
  const [includeCollars, setIncludeCollars] = useState<boolean>(false);

  const collarWeight = includeCollars ? 5 : 0;
  const result = useMemo(
    () => calculatePlateLoad(weight, selectedBarWeight, availablePlates, collarWeight),
    [weight, selectedBarWeight, availablePlates, collarWeight]
  );

  return (
    <div className="p-2.5 rounded-[12px] bg-[#0E0F10] border border-[#26282C] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
        <span className="font-medium text-[#B5B5B5]">
          Plates per side ({result.barWeight} kg bar{result.collarWeight > 0 ? ` + ${result.collarWeight} kg collars` : ''})
        </span>
        <span className="font-semibold text-[#F2F2F0] tabular-nums">
          Loaded: {result.loadedTotal} kg
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Barbell and collar options">
        {STANDARD_BAR_OPTIONS_KG.map((opt) => {
          const active = selectedBarWeight === opt;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedBarWeight(opt)}
              className={cn(
                'min-h-[32px] px-2.5 rounded-full text-[0.75rem] font-medium tabular-nums border transition-colors',
                active
                  ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10] font-semibold'
                  : 'bg-[#17181A] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
              )}
            >
              {opt} kg bar
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={includeCollars}
          onClick={() => setIncludeCollars((prev) => !prev)}
          className={cn(
            'min-h-[32px] px-2.5 rounded-full text-[0.75rem] font-medium tabular-nums border transition-colors',
            includeCollars
              ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10] font-semibold'
              : 'bg-[#17181A] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
          )}
        >
          Collars (+5 kg)
        </button>
      </div>

      {result.platesPerSide.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {result.platesPerSide.map((p, idx) => (
            <div
              key={idx}
              className="h-[32px] px-3 rounded-[12px] bg-[#17181A] border border-[#C87533] flex items-center gap-1 tabular-nums"
            >
              <span className="text-[0.8125rem] font-semibold text-[#F2F2F0]">{p.weight} kg</span>
              <span className="text-[0.8125rem] font-medium text-[#C87533]">×{p.count}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-[0.75rem] text-[#B5B5B5]">
          Empty bar{result.collarWeight > 0 ? ' + collars' : ''} ({result.loadedTotal} kg)
        </div>
      )}

      {result.warningMessage && (
        <p role="alert" className="text-[0.75rem] text-[#C87533] leading-snug">
          {result.warningMessage}
        </p>
      )}
    </div>
  );
};
