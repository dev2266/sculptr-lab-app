import React from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { cn } from '../../lib/utils';
import { UI_TOKENS } from '../../lib/uiTokens';
import { APP_VERSION } from '../../lib/dataManagement';

interface AboutPageProps {
  onBack?: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onBack }) => {
  return (
    <div className="px-4 md:px-6 pt-3 pb-10 max-w-2xl md:max-w-3xl lg:max-w-[780px] box-border w-full mx-auto space-y-4">
      <section className={cn(UI_TOKENS.card, 'p-4 md:p-5 space-y-3')}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[12px] flex items-center justify-center bg-white/[0.06] border border-white/[0.14] text-[#E8964F] shrink-0">
            <Info size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight">
              Sculptr Lab
            </h3>
            <p className="text-[0.8125rem] text-[#AEB4BD] tabular-nums">
              Version {APP_VERSION}
            </p>
          </div>
        </div>

        <p className="text-[0.875rem] text-[#C9CED6] leading-relaxed">
          Strength training tracker, recovery readiness insights, and interactive anatomical muscle map designed for fast offline-first logging.
        </p>
      </section>

      <section className={cn(UI_TOKENS.card, 'p-4 md:p-5 space-y-2.5')}>
        <h4 className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#AEB4BD]">
          Credits &amp; licences
        </h4>
        <p className="text-[0.875rem] text-[#C9CED6] leading-relaxed">
          3D model: ‘
          <a
            href="https://sketchfab.com/3d-models/ecorche-anatomy-study-e402d3d541eb4b199c57d5410f5d3c57"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#E8964F] hover:underline inline-flex items-center gap-1 font-medium"
          >
            Ecorche - Anatomy Study
            <ExternalLink size={12} aria-hidden="true" />
          </a>
          ’ by Beatriz Gomez Santamaria, licensed under{' '}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#E8964F] hover:underline inline-flex items-center gap-1 font-medium"
          >
            CC BY 4.0
            <ExternalLink size={12} aria-hidden="true" />
          </a>
          . Optimised, decimated and compressed for mobile.
        </p>
      </section>

      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className={cn(UI_TOKENS.secondaryBtn, 'w-full')}
        >
          Back to settings
        </button>
      )}
    </div>
  );
};
