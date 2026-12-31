import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, Calendar, X } from 'lucide-react';
import { MetricSourceData } from '../lib/metricSources';
import { UI_TOKENS } from '../lib/uiTokens';
import { BACKDROP_MOTION_PROPS, SHEET_MOTION_PROPS } from '../lib/motion';
import { cn } from '../lib/utils';

interface MetricSourceSheetProps {
  source: MetricSourceData | null;
  onClose: () => void;
}

export const MetricSourceSheet: React.FC<MetricSourceSheetProps> = ({ source, onClose }) => {
  useEffect(() => {
    if (!source) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [source, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {source && (
        <div
          className="fixed inset-0 z-[10060] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="metric-source-sheet-title"
        >
          <motion.div
            {...BACKDROP_MOTION_PROPS}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-black/75"
          />

          <motion.div
            {...SHEET_MOTION_PROPS}
            className="relative w-full max-w-md bg-[#17181A] border border-[#26282C] rounded-t-[16px] sm:rounded-[16px] max-h-[85dvh] flex flex-col overflow-hidden z-10 pb-[max(env(safe-area-inset-bottom),16px)]"
          >
            <div className="pt-2 shrink-0">
              <div className={UI_TOKENS.sheetHandle} />
            </div>

            <div className="flex items-start justify-between gap-3 px-4 pt-1 pb-3 border-b border-[#26282C] shrink-0">
              <div className="min-w-0">
                <span className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] block">
                  Source &amp; formula
                </span>
                <h3
                  id="metric-source-sheet-title"
                  className="text-[1.0625rem] font-semibold text-[#F2F2F0] leading-tight mt-0.5 break-words"
                >
                  {source.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close source sheet"
                className={cn(UI_TOKENS.iconCircle, 'shrink-0')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3">
              {/* Current value */}
              <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 flex items-baseline justify-between gap-2">
                <span className="text-[0.8125rem] text-[#B5B5B5]">Value</span>
                <span
                  className={cn(
                    'text-[1.375rem] font-semibold tabular-nums leading-none text-right',
                    source.isNoData ? 'text-[#B5B5B5]' : 'text-[#F2F2F0]'
                  )}
                >
                  {source.valueDisplay}
                </span>
              </div>

              {/* Subtitle if any */}
              {source.subtitle && (
                <p className="text-[0.8125rem] text-[#B5B5B5] leading-snug">{source.subtitle}</p>
              )}

              {/* Formula / derivation */}
              <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-[#B5B5B5]">
                  <Calculator size={14} className="text-[#C87533] shrink-0" />
                  <span>How it is calculated</span>
                </div>
                <p className="text-[0.8125rem] text-[#F2F2F0] leading-relaxed">{source.formula}</p>
              </div>

              {/* Source workout & date */}
              <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-[#B5B5B5]">
                  <Calendar size={14} className="text-[#C87533] shrink-0" />
                  <span>Source</span>
                </div>
                {source.isNoData ? (
                  <p className="text-[0.9375rem] font-medium text-[#B5B5B5]">No data</p>
                ) : (
                  <div className="space-y-0.5">
                    <p className="text-[0.9375rem] font-medium text-[#F2F2F0] break-words">
                      {source.sourceLabel}
                    </p>
                    {source.sourceWorkout && (
                      <p className="text-[0.75rem] text-[#B5B5B5] break-words">
                        Workout: {source.sourceWorkout}
                        {source.sourceDate ? ` · ${source.sourceDate}` : ''}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Optional breakdown rows */}
              {source.breakdown && source.breakdown.length > 0 && (
                <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
                  {source.breakdown.map((row) => (
                    <div
                      key={row.label}
                      className="min-h-[44px] px-3 py-2 flex items-center justify-between gap-3"
                    >
                      <span className="text-[0.8125rem] text-[#B5B5B5]">{row.label}</span>
                      <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums text-right">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-4 pt-3 border-t border-[#26282C] shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
