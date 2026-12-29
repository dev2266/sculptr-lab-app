import React, { useMemo } from 'react';
import { calculatePlateLoad } from '../lib/calculations';

interface PlateCalculatorProps {
  weight: number;
  barWeight?: number;
  availablePlates?: readonly number[];
}

export const PlateCalculator: React.FC<PlateCalculatorProps> = ({
  weight,
  barWeight,
  availablePlates,
}) => {
  const result = useMemo(
    () => calculatePlateLoad(weight, barWeight, availablePlates),
    [weight, barWeight, availablePlates]
  );

  return (
    <div className="p-2.5 rounded-[12px] bg-[#0E0F10] border border-[#26282C] space-y-2">
      <div className="flex items-center justify-between gap-2 text-[0.75rem]">
        <span className="font-medium text-[#B5B5B5]">
          Plates per side ({result.barWeight} kg bar)
        </span>
        <span className="font-semibold text-[#F2F2F0] tabular-nums">
          Loaded: {result.loadedTotal} kg
        </span>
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
        <div className="text-[0.75rem] text-[#B5B5B5]">Empty bar ({result.barWeight} kg)</div>
      )}

      {result.warningMessage && (
        <p role="alert" className="text-[0.75rem] text-[#C87533] leading-snug">
          {result.warningMessage}
        </p>
      )}
    </div>
  );
};
