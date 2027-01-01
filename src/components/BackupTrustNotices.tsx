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

import { UI_TOKENS } from '../lib/uiTokens';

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
        'rounded-[20px] glass-card !border-[#E8964F]/35 bg-[#E8964F]/[0.06] py-[14px] px-4 flex items-start md:items-center justify-between gap-3',
        className
      )}
    >
      <div className="flex items-start md:items-center gap-3 min-w-0 flex-1">
        <div className="w-9 h-9 rounded-[14px] glass-lite flex items-center justify-center shrink-0">
          <ShieldCheck size={20} className="text-[#E8964F]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-[#F2F2F0] leading-tight">
              Stored locally on this device
            </h3>
            <p className="text-[13px] text-[#C9CED6] leading-[1.45] mt-0.5">
              Your workouts, meals, measurements, and custom exercises stay inside this browser on this device. Clearing browser data removes them unless you export a JSON backup.
            </p>
          </div>
          {onAction && (
            <button
              type="button"
              onClick={onAction}
              className={cn(
                'h-[36px] min-h-[36px] px-3.5 rounded-full glass-lite glass-press hover:!border-[#E8964F]/75 text-[13px] font-semibold text-[#E8964F] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start md:self-center cursor-pointer',
                UI_TOKENS.hitY
              )}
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
        className={cn(UI_TOKENS.iconCircleNested, 'w-[36px] h-[36px] min-w-[36px] min-h-[36px] -mr-1 text-[#AEB4BD] hover:text-[#F2F2F0]', UI_TOKENS.hit36)}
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
        'rounded-[20px] glass-card !border-[#C87533]/65 p-4 flex items-start justify-between gap-3',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="w-[36px] h-[36px] rounded-[12px] glass-primary-cta flex items-center justify-center shrink-0 mt-0.5">
          <Download size={18} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight">
              First entry saved locally
            </h3>
            <p className="text-[0.75rem] text-[#AEB4BD] leading-relaxed mt-1">
              Keep a copy safe — export a JSON backup anytime from Settings or your Vault so browser cleanups never erase your logbook.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportClick}
              className="min-h-[44px] h-[44px] px-4 rounded-[16px] glass-primary-cta glass-press text-[0.8125rem] font-semibold inline-flex items-center gap-2"
            >
              <Download size={14} aria-hidden="true" />
              <span>{actionLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => dismissFirstSaveReminder()}
              className="min-h-[44px] h-[44px] px-3.5 rounded-[16px] glass-lite glass-press text-[0.8125rem] font-medium text-[#AEB4BD] hover:text-[#F2F2F0]"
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
        className={cn(UI_TOKENS.iconCircleNested, '-mr-1 -mt-1 text-[#AEB4BD] hover:text-[#F2F2F0]')}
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
        snapshot.lastExportAt ? 'text-[#E8964F]' : 'text-[#AEB4BD]',
        className
      )}
    >
      {label}
    </div>
  );
};
