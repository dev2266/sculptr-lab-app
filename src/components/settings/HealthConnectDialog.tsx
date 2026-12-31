import React from 'react';
import { Activity, X } from 'lucide-react';
import { UI_TOKENS } from '../../lib/uiTokens';

interface HealthConnectDialogProps {
  onClose: () => void;
}

export const HealthConnectDialog: React.FC<HealthConnectDialogProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="health-connect-dialog-title"
    >
      <div className="w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up">
        <div className={UI_TOKENS.sheetHandle} />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0">
              <Activity size={20} />
            </div>
            <div className="min-w-0">
              <h3
                id="health-connect-dialog-title"
                className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight"
              >
                Health Connect
              </h3>
              <p className="text-[0.8125rem] text-[#B5B5B5] mt-0.5">Status: Not connected</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Health Connect dialog"
            className={UI_TOKENS.iconCircle}
          >
            <X size={16} />
          </button>
        </div>

        <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-2 text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          <p>
            Health Connect cannot be connected from this web/PWA build. Connecting requires the
            native Android app with Android Health Connect read permissions enabled for weight and
            sleep on your device.
          </p>
          <p>
            No health data is currently being read from or written to Health Connect. You can
            continue logging weight, sleep, and recovery manually inside Sculptr Lab.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem]"
        >
          Close
        </button>
      </div>
    </div>
  );
};
