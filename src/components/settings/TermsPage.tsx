import React from 'react';
import { FileText } from 'lucide-react';
import { APP_VERSION } from '../../lib/dataManagement';
import { cn } from '../../lib/utils';
import { UI_TOKENS } from '../../lib/uiTokens';

interface TermsPageProps {
  onBack: () => void;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onBack }) => {
  return (
    <div className="px-4 md:px-6 pt-3 pb-6 flex flex-col gap-3 max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto w-full">
      <div className={cn(UI_TOKENS.card, 'p-4 space-y-2')}>
        <div className="flex items-center gap-2.5">
          <FileText size={18} className="text-[#E8964F] shrink-0" />
          <h3 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0]">
            Terms of use
          </h3>
        </div>
        <p className="text-[0.75rem] text-[#AEB4BD]">
          Sculptr Lab · Version {APP_VERSION}
        </p>
      </div>

      <section className={cn(UI_TOKENS.card, 'divide-y divide-white/[0.12] overflow-hidden')}>
        <div className="p-4 space-y-1.5">
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">1. Personal use</h4>
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            Sculptr Lab is provided for your personal fitness logging, workout planning, and
            nutrition tracking. You may use the app to record, review, export, and restore your own
            training data.
          </p>
        </div>

        <div className="p-4 space-y-1.5">
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">2. Health and fitness disclaimer</h4>
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            Sculptr Lab is not medical advice, physical therapy, or clinical nutrition guidance.
            Estimated 1RMs, macro targets, recovery indicators, and progression suggestions are
            general informational tools only. Consult a qualified healthcare professional before
            starting or changing an exercise or diet programme, especially if you have an injury or
            medical condition. Stop any activity that causes pain, dizziness, or discomfort.
          </p>
        </div>

        <div className="p-4 space-y-1.5">
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">3. Your data and responsibility</h4>
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            You are responsible for the accuracy of the workouts, weights, reps, body metrics, and
            nutrition entries you log, and for safeguarding any exported JSON backups. Because
            browser storage can be cleared by your device or browser settings, export periodic
            backups if you want an extra copy of local-only records.
          </p>
        </div>

        <div className="p-4 space-y-1.5">
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">4. Health Connect availability</h4>
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            Health Connect is not connected in this web/PWA build. Reading from or writing to Health
            Connect requires a native Android build with Health Connect permissions granted on the
            device.
          </p>
        </div>

        <div className="p-4 space-y-1.5">
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">5. Availability and changes</h4>
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            The app is provided as-is without guarantees of uninterrupted availability. Features,
            local storage formats, and cloud sync behaviour may be updated or discontinued over
            time as Sculptr Lab evolves. Continued use after updates means you accept the revised
            terms.
          </p>
        </div>
      </section>

      <button
        type="button"
        onClick={onBack}
        className={cn(UI_TOKENS.secondaryBtn, 'w-full font-semibold')}
      >
        Back to settings
      </button>
    </div>
  );
};
