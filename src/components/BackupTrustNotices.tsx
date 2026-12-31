import React, { useEffect, useState } from 'react';
import { ShieldCheck, Download, X } from 'lucide-react';
import {
  BACKUP_TRUST_EVENT,
  BackupTrustSnapshot,
  dismissFirstSaveReminder,
  dismissLocalNotice,
  formatLastExportedText,
  getBackupTrustSnapshot,
  shouldShowFirstSaveReminder,
} from '../lib/backupTrust';
import { cn } from '../lib/utils';

export function useBackupTrustState(): BackupTrustSnapshot {
  const [snapshot, setSnapshot] = useState<BackupTrustSnapshot>(getBackupTrustSnapshot);

  useEffect(() => {
    const sync = () => {
      setSnapshot(getBackupTrustSnapshot());
    };
    window.addEventListener(BACKUP_TRUST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BACKUP_TRUST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return snapshot;
}

interface LocalOnlyNoticeProps {
  onAction?: () => void;
  actionLabel?: string;
  className?: string;
}

export const LocalOnlyNotice: React.FC<LocalOnlyNoticeProps> = ({
  onAction,
  actionLabel = 'Back up data',
  className,
}) => {
  const snapshot = useBackupTrustState();
  if (snapshot.localNoticeDismissed) return null;

  return (
    <div
      role="region"
      aria-label="Local storage notice"
      className={cn(
        'rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex items-start justify-between gap-3',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="w-[36px] h-[36px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0 mt-0.5">
          <ShieldCheck size={18} className="text-[#C87533]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight">
            Stored locally on this device
          </h3>
          <p className="text-[0.75rem] text-[#B5B5B5] leading-relaxed">
            Your workouts, meals, measurements, and custom exercises stay inside this browser on this device. Clearing browser data removes them unless you export a JSON backup.
          </p>
          {onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[44px] h-[44px] px-3.5 rounded-[12px] bg-[#0E0F10] border border-[#26282C] hover:border-[#C87533] text-[0.8125rem] font-semibold text-[#C87533] inline-flex items-center gap-2 transition-colors"
            >
              <Download size={14} aria-hidden="true" />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => dismissLocalNotice()}
        aria-label="Dismiss local storage notice"
        className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] -mr-1 -mt-1 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] flex items-center justify-center shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
};

interface FirstSaveExportReminderProps {
  onExportClick: () => void;
  actionLabel?: string;
  className?: string;
}

export const FirstSaveExportReminder: React.FC<FirstSaveExportReminderProps> = ({
  onExportClick,
  actionLabel = 'Export backup',
  className,
}) => {
  const snapshot = useBackupTrustState();
  if (!shouldShowFirstSaveReminder(snapshot)) return null;

  return (
    <div
      role="status"
      aria-label="Backup export reminder"
      className={cn(
        'rounded-[16px] bg-[#17181A] border border-[#C87533]/60 p-4 flex items-start justify-between gap-3',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="w-[36px] h-[36px] rounded-[12px] bg-[#C87533] text-[#0E0F10] flex items-center justify-center shrink-0 mt-0.5">
          <Download size={18} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight">
              First entry saved locally
            </h3>
            <p className="text-[0.75rem] text-[#B5B5B5] leading-relaxed mt-1">
              Keep a copy safe — export a JSON backup anytime from Settings or your Vault so browser cleanups never erase your logbook.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportClick}
              className="min-h-[44px] h-[44px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.8125rem] font-semibold inline-flex items-center gap-2"
            >
              <Download size={14} aria-hidden="true" />
              <span>{actionLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => dismissFirstSaveReminder()}
              className="min-h-[44px] h-[44px] px-3.5 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.8125rem] font-medium text-[#B5B5B5] hover:text-[#F2F2F0]"
            >
              Got it
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => dismissFirstSaveReminder()}
        aria-label="Dismiss backup reminder"
        className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] -mr-1 -mt-1 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0] flex items-center justify-center shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
};

interface LastExportedBadgeProps {
  className?: string;
}

export const LastExportedBadge: React.FC<LastExportedBadgeProps> = ({ className }) => {
  const snapshot = useBackupTrustState();
  const label = formatLastExportedText(snapshot.lastExportAt);

  return (
    <div
      className={cn(
        'text-[0.75rem] font-medium tabular-nums',
        snapshot.lastExportAt ? 'text-[#C87533]' : 'text-[#B5B5B5]',
        className
      )}
    >
      {label}
    </div>
  );
};
