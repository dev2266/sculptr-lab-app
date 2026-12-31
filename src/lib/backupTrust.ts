export const LOCAL_NOTICE_DISMISSED_KEY = 'sculptr_local_notice_dismissed';
export const FIRST_SAVE_RECORDED_KEY = 'sculptr_first_save_recorded';
export const EXPORT_REMINDER_DISMISSED_KEY = 'sculptr_export_reminder_dismissed';
export const LAST_EXPORT_AT_KEY = 'sculptr_last_export_at';

export const BACKUP_TRUST_EVENT = 'sculptr-backup-trust-changed';

export interface BackupTrustSnapshot {
  localNoticeDismissed: boolean;
  firstSaveRecorded: boolean;
  exportReminderDismissed: boolean;
  lastExportAt: string | null;
}

function readStorageItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function emitBackupTrustChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BACKUP_TRUST_EVENT));
  }
}

export function isLocalNoticeDismissed(): boolean {
  return readStorageItem(LOCAL_NOTICE_DISMISSED_KEY) === 'true';
}

export function dismissLocalNotice(): void {
  writeStorageItem(LOCAL_NOTICE_DISMISSED_KEY, 'true');
  emitBackupTrustChanged();
}

export function hasRecordedFirstSave(): boolean {
  return readStorageItem(FIRST_SAVE_RECORDED_KEY) === 'true';
}

export function recordFirstUserSave(): void {
  if (hasRecordedFirstSave()) return;
  writeStorageItem(FIRST_SAVE_RECORDED_KEY, 'true');
  emitBackupTrustChanged();
}

export function isFirstSaveReminderDismissed(): boolean {
  return readStorageItem(EXPORT_REMINDER_DISMISSED_KEY) === 'true';
}

export function dismissFirstSaveReminder(): void {
  writeStorageItem(EXPORT_REMINDER_DISMISSED_KEY, 'true');
  emitBackupTrustChanged();
}

export function getLastExportAt(): string | null {
  const raw = readStorageItem(LAST_EXPORT_AT_KEY);
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function recordLastExportTimestamp(): string {
  const iso = new Date().toISOString();
  writeStorageItem(LAST_EXPORT_AT_KEY, iso);
  writeStorageItem('last_backup_time', iso);
  emitBackupTrustChanged();
  return iso;
}

export function shouldShowFirstSaveReminder(snapshot?: BackupTrustSnapshot): boolean {
  const state = snapshot ?? getBackupTrustSnapshot();
  return state.firstSaveRecorded && !state.exportReminderDismissed && !state.lastExportAt;
}

export function getBackupTrustSnapshot(): BackupTrustSnapshot {
  return {
    localNoticeDismissed: isLocalNoticeDismissed(),
    firstSaveRecorded: hasRecordedFirstSave(),
    exportReminderDismissed: isFirstSaveReminderDismissed(),
    lastExportAt: getLastExportAt(),
  };
}

export function formatLastExportedText(iso: string | null): string {
  if (!iso) return 'No export yet';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'No export yet';
  return `Last exported: ${parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}
