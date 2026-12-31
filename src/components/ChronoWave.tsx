import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { useSettings } from '../contexts/SettingsContext';
import { cn } from '../lib/utils';

interface ChronoWaveProps {
  isActive?: boolean;
  type?: 'Mechanical Tension' | 'Metabolic Stress';
  compact?: boolean;
}

export const ChronoWave: React.FC<ChronoWaveProps> = ({
  isActive: externalActive,
  compact = false,
}) => {
  const { settings } = useSettings();
  const [internalActive, setInternalActive] = useState(false);
  const isActive = externalActive !== undefined ? externalActive : internalActive;
  const [phase, setPhase] = useState<'descent' | 'ascent'>('descent');

  const tempoLevel = settings?.tempoSignature || 1;
  const intervalDuration = tempoLevel === 1 ? 3000 : tempoLevel === 2 ? 2000 : 1500;

  useEffect(() => {
    let interval: any;
    if (isActive) {
      interval = setInterval(() => {
        setPhase((p) => {
          const nextPhase = p === 'descent' ? 'ascent' : 'descent';
          if (nextPhase === 'descent') {
            haptics.heavyClick();
          } else {
            haptics.tick();
          }
          return nextPhase;
        });
      }, intervalDuration);
    }
    return () => clearInterval(interval);
  }, [isActive, intervalDuration]);

  if (compact) {
    return (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-[12px] bg-[#0E0F10] border border-[#26282C]">
        {isActive && (
          <div
            className={cn(
              'absolute inset-0 transition-opacity duration-300',
              phase === 'descent' ? 'bg-[#C87533]/20' : 'bg-[#0E0F10]'
            )}
          />
        )}
        <div className="z-10 text-[1.375rem] font-semibold text-[#F2F2F0]">
          {isActive ? (phase === 'descent' ? '↓' : '↑') : '—'}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex flex-col items-center gap-3">
      <div className="text-center">
        <h3 className="text-[0.75rem] font-semibold tracking-[0.14em] uppercase text-[#B5B5B5] mb-1">Rep tempo guide</h3>
        <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums">
          {isActive ? (phase === 'descent' ? 'Lower (eccentric)' : 'Lift (concentric)') : 'Ready'}
        </div>
      </div>

      <div className="relative w-full h-24 flex items-center justify-center overflow-hidden rounded-[12px] bg-[#0E0F10] border border-[#26282C]">
        {isActive && (
          <div
            className={cn(
              'absolute inset-x-0 bottom-0 transition-all duration-700 bg-[#C87533]/15',
              phase === 'descent' ? 'h-full' : 'h-1/4'
            )}
          />
        )}
        <div className="z-10 flex flex-col items-center">
          <div className="text-[1.375rem] font-semibold text-[#F2F2F0]">
            {isActive ? (phase === 'descent' ? '↓' : '↑') : '—'}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setInternalActive(!internalActive)}
        className={cn(
          'w-full h-[48px] rounded-[12px] font-semibold text-[0.9375rem] flex items-center justify-center gap-2 transition-colors',
          isActive
            ? 'bg-[#17181A] border border-[#C87533] text-[#C87533]'
            : 'bg-[#C87533] text-[#0E0F10]'
        )}
      >
        {isActive ? <RotateCcw size={18} /> : <Play size={18} />}
        {isActive ? 'Stop guide' : 'Start tempo guide'}
      </button>
    </div>
  );
};
