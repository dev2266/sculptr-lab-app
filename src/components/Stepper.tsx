import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { UI_TOKENS } from '../lib/uiTokens';

interface StepperProps {
  value: number;
  onChange: (val: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  label: string;
}

export const Stepper: React.FC<StepperProps> = ({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 500,
  unit = '',
  label,
}) => {
  const handleLongPress = (direction: 'up' | 'down') => {
    haptics.medium();
    onChange(direction === 'up' ? value + step * 5 : Math.max(min, value - step * 5));
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[0.8125rem] font-medium text-[#AEB4BD]">{label}</span>
      <div className="flex items-center glass-input-opaque rounded-[16px] p-1">
        <button
          type="button"
          onClick={() => {
            haptics.light();
            onChange(Math.max(min, value - step));
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            handleLongPress('down');
          }}
          aria-label={`Decrease ${label}`}
          className={`w-9 h-9 flex items-center justify-center text-[#AEB4BD] hover:text-[#F2F2F0] glass-press cursor-pointer ${UI_TOKENS.hit36}`}
        >
          <Minus size={16} />
        </button>
        <div className="w-16 text-center font-semibold tabular-nums text-[0.9375rem] text-[#F2F2F0]">
          {value}
          {unit}
        </div>
        <button
          type="button"
          onClick={() => {
            haptics.light();
            onChange(Math.min(max, value + step));
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            handleLongPress('up');
          }}
          aria-label={`Increase ${label}`}
          className={`w-9 h-9 flex items-center justify-center text-[#AEB4BD] hover:text-[#F2F2F0] glass-press cursor-pointer ${UI_TOKENS.hit36}`}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
};
