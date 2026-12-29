import React, { useState, useRef } from 'react';
import {
  User,
  Shield,
  ChevronRight,
  HelpCircle,
  Timer,
  Calculator,
  Database,
  Smartphone,
  LogOut,
  LogIn,
  X,
  Check,
  BookOpen,
  Upload,
  Trash2,
  RotateCcw,
  Bell,
  Activity,
  FileText,
  Info,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { dbService } from '../../lib/db';
import { haptics } from '../../lib/haptics';
import { useToast } from '../../contexts/ToastContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useTimer } from '../../contexts/TimerContext';
import { cn } from '../../lib/utils';
import { UI_TOKENS } from '../../lib/uiTokens';
import { Reveal } from '../Reveal';
import { HealthConnectDialog } from './HealthConnectDialog';
import {
  APP_VERSION,
  BACKUP_STORE_LABELS,
  BACKUP_STORE_NAMES,
  BackupStoreCounts,
  DELETE_CONFIRM_TEXT,
  formatBackupCountsSummary,
  getBackupFilename,
  isDeleteConfirmationValid,
} from '../../lib/dataManagement';

interface SettingsRowProps {
  icon: React.ElementType;
  title: string;
  description?: string;
  onClick?: () => void;
  rightElement?: React.ReactNode;
  value?: string;
  danger?: boolean;
}

const SettingsRow: React.FC<SettingsRowProps> = ({
  icon: Icon,
  title,
  description,
  onClick,
  rightElement,
  value,
  danger = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex items-center px-4 py-3 min-h-[72px] hover:bg-[#26282C]/40 transition-colors text-left"
  >
    <div
      className={cn(
        'w-9 h-9 rounded-[12px] mr-3 flex items-center justify-center bg-[#0E0F10] border shrink-0',
        danger ? 'border-[#C87533]/50 text-[#C87533]' : 'border-[#26282C] text-[#C87533]'
      )}
    >
      <Icon size={20} />
    </div>
    <div className="flex-1 min-w-0 pr-2">
      <div
        className={cn(
          'text-[0.9375rem] font-medium leading-tight truncate',
          danger ? 'text-[#C87533]' : 'text-[#F2F2F0]'
        )}
      >
        {title}
      </div>
      {description && (
        <div className="text-[0.8125rem] text-[#B5B5B5] leading-snug mt-0.5 line-clamp-2 whitespace-normal">
          {description}
        </div>
      )}
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {value && <span className="text-[0.8125rem] font-semibold text-[#C87533] tabular-nums">{value}</span>}
      {rightElement || <ChevronRight size={18} className={danger ? 'text-[#C87533]' : 'text-[#B5B5B5]'} />}
    </div>
  </button>
);

const SwitchToggle: React.FC<{ enabled: boolean; onToggle: () => void }> = ({ enabled, onToggle }) => (
  <div
    role="switch"
    aria-checked={enabled}
    tabIndex={0}
    onClick={(e) => {
      e.stopPropagation();
      onToggle();
    }}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }
    }}
    className={cn(
      'min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer',
    )}
  >
    <div
      className={cn(
        'w-11 h-6 rounded-full transition-colors relative border',
        enabled ? 'bg-[#C87533] border-[#C87533]' : 'bg-[#0E0F10] border-[#26282C]'
      )}
    >
      <div
        className={cn(
          'w-5 h-5 rounded-full absolute top-0.5 transition-all',
          enabled ? 'left-[21px] bg-[#0E0F10]' : 'left-0.5 bg-[#9A9DA3]'
        )}
      />
    </div>
  </div>
);

interface SettingsDashboardProps {
  onNavigate: (view: 'profile' | 'privacy' | 'notifications' | 'vault' | 'privacy-policy' | 'terms') => void;
  onReplaySetup?: () => void;
  onLocalDataCleared?: () => void;
}

export const SettingsDashboard: React.FC<SettingsDashboardProps> = ({
  onNavigate,
  onReplaySetup,
  onLocalDataCleared,
}) => {
  const { user, isGuest, signIn, logout } = useAuth();
  const { showToast } = useToast();
  const { settings, updateSetting, refreshSettings, resetSettingsLocal } = useSettings();
  const { stopTimer, stopWorkoutTimer } = useTimer();
  const [showTempoSheet, setShowTempoSheet] = useState(false);
  const [showHelpSheet, setShowHelpSheet] = useState(false);
  const [showHealthConnectDialog, setShowHealthConnectDialog] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [lastBackupReport, setLastBackupReport] = useState<{
    action: 'export' | 'import';
    fileName?: string;
    counts: BackupStoreCounts;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    raw: unknown;
    fileName: string;
    counts: BackupStoreCounts;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const smartValues = settings?.smartValuesFrequency || 3;
  const tempo = settings?.tempoSignature || 1;
  const plateCalc = settings?.plateCalculatorEnabled !== false;

  const TEMPO_OPTIONS = [
    { level: 1 as const, label: 'Level 1 · Standard', detail: '2s lower · 0s pause · 1s lift' },
    { level: 2 as const, label: 'Level 2 · Controlled', detail: '3s lower · 1s pause · 1s lift' },
    { level: 3 as const, label: 'Level 3 · Slow eccentric', detail: '4s lower · 1s pause · 1s lift' },
  ];

  const cycleSmartValues = async () => {
    const next = (smartValues % 5) + 1;
    await updateSetting('smartValuesFrequency', next);
    showToast(`Quick-log suggestions: ${next}x`, 'success');
  };

  const selectTempo = async (level: 1 | 2 | 3) => {
    await updateSetting('tempoSignature', level);
    setShowTempoSheet(false);
    haptics.light();
    showToast(`Tempo guide set to Level ${level}`, 'success');
  };

  const togglePlateCalc = async () => {
    const newState = !plateCalc;
    await updateSetting('plateCalculatorEnabled', newState);
    showToast(`Plate calculator ${newState ? 'enabled' : 'disabled'}`, 'success');
  };

  const handleExport = async () => {
    try {
      const payload = await dbService.exportAllData();
      const fileName = getBackupFilename();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      haptics.success();
      setLastBackupReport({ action: 'export', fileName, counts: payload.counts });
      showToast(`Exported backup (${formatBackupCountsSummary(payload.counts)})`, 'success', 6000);
    } catch (err: any) {
      showToast(err?.message || 'Export failed. No backup file was created.', 'error');
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = dbService.validateBackupPayload(parsed);
      if (!check.valid || !check.counts) {
        showToast(check.error || 'Invalid backup file. Existing data unchanged.', 'error');
        return;
      }
      haptics.light();
      setPendingImport({
        raw: parsed,
        fileName: file.name,
        counts: check.counts,
      });
    } catch {
      showToast('Could not parse JSON backup file. Existing data unchanged.', 'error');
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    const { raw, fileName } = pendingImport;
    try {
      const res = await dbService.importAllData(raw);
      haptics.success();
      setPendingImport(null);
      setLastBackupReport({ action: 'import', fileName, counts: res.counts });
      await refreshSettings();
      showToast(`Imported backup (${formatBackupCountsSummary(res.counts)})`, 'success', 6000);
    } catch (err: any) {
      showToast(err?.message || 'Import failed. Existing data unchanged.', 'error');
    }
  };

  const closeDeleteDialog = () => {
    setDeleteConfirmText('');
    setShowDeleteConfirm(false);
  };

  const confirmDeleteAll = async () => {
    if (!isDeleteConfirmationValid(deleteConfirmText)) return;
    try {
      haptics.warning();
      await dbService.clearAllData();
      stopTimer();
      stopWorkoutTimer();
      resetSettingsLocal();
      setLastBackupReport(null);
      closeDeleteDialog();
      showToast(
        user && !isGuest
          ? 'Local data deleted. Cloud copies in your Google account were not deleted.'
          : 'All local data deleted.',
        'success',
        5000
      );
      onLocalDataCleared?.();
    } catch {
      showToast('Failed to clear local data', 'error');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0E0F10] no-scrollbar">
      <div className="px-4 md:px-6 lg:px-8 pt-3 pb-6 max-w-2xl md:max-w-3xl lg:max-w-[1120px] w-full mx-auto space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start lg:space-y-0">
      <div className="space-y-4 min-w-0">
      {/* Account */}
      <Reveal as="section" index={0} className="space-y-1.5">
        <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#B5B5B5]">Account</div>
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden">
          {isGuest ? (
            <button
              type="button"
              onClick={signIn}
              className="w-full flex items-center px-4 py-2 min-h-[56px] max-h-[64px] hover:bg-[#26282C]/40 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center mr-3 shrink-0">
                <User size={18} className="text-[#B5B5B5]" />
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight truncate">Guest mode</div>
                <div className="text-[0.8125rem] font-medium text-[#C87533] mt-0.5 flex items-center gap-1 leading-tight truncate">
                  <LogIn size={13} className="shrink-0" />
                  <span className="truncate">Sign in with Google</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-[#B5B5B5] shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="w-full flex items-center px-4 py-2 min-h-[56px] max-h-[64px] hover:bg-[#26282C]/40 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center mr-3 overflow-hidden shrink-0">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="Profile"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-[1.0625rem] font-semibold text-[#C87533]">
                    {user?.displayName?.[0] || 'U'}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0 pr-2">
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight truncate">
                  {user?.displayName || 'User'}
                </div>
                <div className="text-[0.8125rem] text-[#B5B5B5] truncate leading-tight mt-0.5">
                  {user?.email || 'Signed in'}
                </div>
              </div>
              <ChevronRight size={16} className="text-[#B5B5B5] shrink-0" />
            </button>
          )}
        </div>
      </Reveal>

      {/* Training Preferences */}
      <Reveal as="section" index={1} className="space-y-1.5">
        <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#B5B5B5]">Training preferences</div>
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
          <SettingsRow
            icon={Smartphone}
            title="Quick-log suggestions"
            description="Number of recent exercise tiles"
            onClick={cycleSmartValues}
            value={`${smartValues}x`}
          />
          <SettingsRow
            icon={Timer}
            title="Tempo guide"
            description="Rep pacing cadence"
            onClick={() => {
              haptics.light();
              setShowTempoSheet(true);
            }}
            value={`Level ${tempo}`}
          />
          <SettingsRow
            icon={Calculator}
            title="Plate calculator"
            description="Show barbell plate breakdown in workouts"
            onClick={togglePlateCalc}
            rightElement={<SwitchToggle enabled={plateCalc} onToggle={togglePlateCalc} />}
          />
          <SettingsRow
            icon={Bell}
            title="Workout reminders"
            description="Scheduled days & local reminder time"
            onClick={() => {
              haptics.light();
              onNavigate('notifications');
            }}
            value={
              settings?.workoutReminders
                ? `${settings.reminderTime || '18:00'}${
                    Array.isArray(settings.reminderDays) && settings.reminderDays.length > 0
                      ? ` · ${settings.reminderDays.length}d`
                      : ''
                  }`
                : 'Off'
            }
          />
          {onReplaySetup && (
            <SettingsRow
              icon={RotateCcw}
              title="Replay setup"
              description="Update goal, training days, and bodyweight"
              onClick={() => {
                haptics.light();
                onReplaySetup();
              }}
            />
          )}
        </div>
      </Reveal>
      </div>

      <div className="space-y-4 min-w-0">
      {/* Data */}
      <Reveal as="section" index={2} className="space-y-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileSelected}
          className="text-[16px] hidden"
        />
        <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#B5B5B5]">Data &amp; storage</div>
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
          <SettingsRow
            icon={Database}
            title="Export all data (JSON)"
            description="Download complete workouts, nutrition &amp; recovery backup"
            onClick={handleExport}
          />
          <SettingsRow
            icon={Upload}
            title="Import backup (JSON)"
            description="Restore workouts, recovery, and settings from a file"
            onClick={() => fileInputRef.current?.click()}
          />
          <SettingsRow
            icon={Shield}
            title="Storage &amp; security"
            description="View local database counts and encryption"
            onClick={() => onNavigate('vault')}
          />
          <SettingsRow
            icon={Trash2}
            title="Delete all local data"
            description="Erase all workouts, nutrition, photos &amp; settings"
            danger
            onClick={() => {
              haptics.warning();
              setDeleteConfirmText('');
              setShowDeleteConfirm(true);
            }}
          />
        </div>

        {lastBackupReport && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[16px] bg-[#17181A] border border-[#C87533]/50 p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[0.8125rem] font-semibold text-[#F2F2F0]">
                  {lastBackupReport.action === 'export' ? 'Export complete' : 'Import complete'}
                </div>
                {lastBackupReport.fileName && (
                  <div className="text-[0.75rem] text-[#B5B5B5] break-words">{lastBackupReport.fileName}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLastBackupReport(null)}
                aria-label="Dismiss backup summary"
                className="w-[44px] h-[44px] -my-2 -mr-2 flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0] shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[0.75rem]">
              {BACKUP_STORE_NAMES.map((store) => (
                <div key={store} className="flex items-center justify-between gap-1 min-w-0">
                  <span className="text-[#B5B5B5] truncate">{BACKUP_STORE_LABELS[store]}</span>
                  <span className="text-[#F2F2F0] font-semibold tabular-nums shrink-0">
                    {lastBackupReport.counts[store]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Reveal>

      {/* Integrations */}
      <Reveal as="section" index={3} className="space-y-1.5">
        <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#B5B5B5]">Integrations</div>
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden">
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              haptics.light();
              setShowHealthConnectDialog(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                haptics.light();
                setShowHealthConnectDialog(true);
              }
            }}
            className="w-full flex items-center px-4 py-2 min-h-[60px] hover:bg-[#26282C]/40 transition-colors text-left gap-3 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-[12px] flex items-center justify-center bg-[#0E0F10] border border-[#26282C] text-[#C87533] shrink-0">
              <Activity size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate">
                Health Connect
              </div>
              <div className="text-[0.8125rem] text-[#B5B5B5] leading-snug mt-0.5 truncate">
                Not connected
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                haptics.light();
                setShowHealthConnectDialog(true);
              }}
              className="min-h-[44px] px-3.5 rounded-[12px] bg-[#0E0F10] border border-[#C87533] text-[#C87533] text-[0.9375rem] font-semibold shrink-0"
            >
              Connect
            </button>
          </div>
        </div>
      </Reveal>

      {/* App & Help */}
      <Reveal as="section" index={4} className="space-y-1.5">
        <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#B5B5B5]">Appearance, legal &amp; support</div>
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
          <SettingsRow
            icon={Shield}
            title="Appearance"
            description="Theme preference"
            onClick={() => onNavigate('privacy')}
          />
          <SettingsRow
            icon={Shield}
            title="Privacy"
            description="Local storage, cloud sync, export &amp; deletion"
            onClick={() => {
              haptics.light();
              onNavigate('privacy-policy');
            }}
          />
          <SettingsRow
            icon={FileText}
            title="Terms"
            description="Personal use &amp; health disclaimer"
            onClick={() => {
              haptics.light();
              onNavigate('terms');
            }}
          />
          <SettingsRow
            icon={HelpCircle}
            title="Training guide &amp; FAQ"
            description="Splits, progression targets, and rest timers"
            onClick={() => {
              haptics.light();
              setShowHelpSheet(true);
            }}
          />
          <div className="w-full flex items-center px-4 py-2 min-h-[56px]">
            <div className="w-9 h-9 rounded-[12px] mr-3 flex items-center justify-center bg-[#0E0F10] border border-[#26282C] text-[#C87533] shrink-0">
              <Info size={20} />
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <div className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate">
                App version
              </div>
            </div>
            <span className="text-[0.8125rem] font-semibold text-[#B5B5B5] tabular-nums shrink-0">
              {APP_VERSION}
            </span>
          </div>
        </div>
      </Reveal>
      </div>

      {/* Sign out (authenticated users only) */}
      {!isGuest && (
        <Reveal as="section" index={5} className="pb-2 lg:col-span-2">
          <button
            type="button"
            onClick={logout}
            className="w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center gap-2 text-[#C87533] transition-colors font-semibold text-[0.9375rem]"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </Reveal>
      )}

      {showTempoSheet && (
        <div className="fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade">
          <div className="w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up">
            <div className={UI_TOKENS.sheetHandle} />
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Tempo guide</h3>
                <p className="text-[0.8125rem] text-[#B5B5B5]">Choose your rep pacing speed</p>
              </div>
              <button
                type="button"
                onClick={() => setShowTempoSheet(false)}
                aria-label="Close tempo selector"
                className={UI_TOKENS.iconCircle}
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              {TEMPO_OPTIONS.map((opt) => {
                const selected = tempo === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    onClick={() => selectTempo(opt.level)}
                    className={cn(
                      'w-full min-h-[56px] max-h-[64px] px-4 py-2 rounded-[12px] border flex items-center justify-between gap-3 text-left transition-colors',
                      selected
                        ? 'bg-[#0E0F10] border-[#C87533]'
                        : 'bg-[#0E0F10] border-[#26282C] hover:border-[#9A9DA3]'
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight">{opt.label}</div>
                      <div className="text-[0.8125rem] text-[#B5B5B5] leading-snug mt-0.5 line-clamp-2 whitespace-normal break-words">{opt.detail}</div>
                    </div>
                    {selected && <Check size={18} className="text-[#C87533] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showHelpSheet && (
        <div className="fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade">
          <div className="w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 max-h-[80vh] overflow-y-auto no-scrollbar animate-sheet-slide-up">
            <div className={UI_TOKENS.sheetHandle} />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen size={18} className="text-[#C87533]" />
                <h3 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Training guide</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpSheet(false)}
                aria-label="Close training guide"
                className={UI_TOKENS.iconCircle}
              >
                <X size={16} />
              </button>
            </div>

            <div className="divide-y divide-[#26282C] border-t border-[#26282C] text-[0.8125rem] text-[#B5B5B5]">
              <div className="py-3 space-y-1">
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Splits &amp; free sessions</div>
                <p>Switch between plans and days in Train. On rest days, tap Start free session to add any exercise.</p>
              </div>
              <div className="py-3 space-y-1">
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Automatic target progression</div>
                <p>Hit or exceed your target weight and reps on working sets and your next session load increases by 2.5 kg.</p>
              </div>
              <div className="py-3 space-y-1">
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Rest timers &amp; warm-up sets</div>
                <p>Tap a set number (1, 2, 3) to mark warm-up sets, duplicate, or remove. Checking off a set starts the rest timer.</p>
              </div>
              <div className="pt-3 space-y-1">
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Local encryption &amp; backups</div>
                <p>Your workouts, nutrition logs, and recovery stats stay encrypted locally. Export a JSON backup anytime.</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHelpSheet(false)}
              className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-white font-semibold text-[0.9375rem]"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {pendingImport && (
        <div
          className="fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-confirm-title"
        >
          <div className="w-full max-w-md max-h-[85dvh] overflow-y-auto no-scrollbar rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up">
            <div className={UI_TOKENS.sheetHandle} />
            <div className="space-y-1.5">
              <h3 id="import-confirm-title" className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]">
                Import backup?
              </h3>
              <p className="text-[0.8125rem] text-[#B5B5B5] break-words">
                File: <span className="text-[#F2F2F0]">{pendingImport.fileName}</span>
              </p>
              <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
                Records are upserted by stable ID so re-importing the same file will not double counts.
              </p>
              <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
                {BACKUP_STORE_NAMES.map((store) => (
                  <div key={store} className="px-3 py-1.5 flex items-center justify-between gap-2 text-[0.75rem]">
                    <span className="text-[#B5B5B5] truncate">{BACKUP_STORE_LABELS[store]}</span>
                    <span className="text-[#F2F2F0] font-semibold tabular-nums shrink-0">
                      {pendingImport.counts[store]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={confirmImport}
                className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-white font-semibold text-[0.9375rem]"
              >
                Restore backup
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] font-medium text-[0.9375rem]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-local-data-title"
        >
          <div className="w-full max-w-md max-h-[85dvh] overflow-y-auto no-scrollbar rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#C87533] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up">
            <div className={UI_TOKENS.sheetHandle} />
            <div className="flex items-start justify-between gap-2">
              <h3 id="delete-local-data-title" className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#C87533]">
                Delete all local data?
              </h3>
              <button
                type="button"
                onClick={closeDeleteDialog}
                aria-label="Close delete confirmation"
                className={UI_TOKENS.iconCircle}
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2 text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
              <p>
                This permanently erases all 11 local data stores (workouts, nutrition, recovery,
                body measurements, check-in photos, custom images, custom foods, custom exercises,
                targets, frequency, and settings), your local encryption key, local preferences, and
                browser caches for Sculptr Lab.
              </p>
              <p>
                {user && !isGuest
                  ? 'Because you are signed in, this does NOT delete cloud copies already synced to your Google account in Cloud Firestore.'
                  : 'Guest mode data is local only. Export a JSON backup first if you want to keep a copy.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="settings-delete-confirm-input" className="text-[0.75rem] text-[#B5B5B5] block">
                Type <span className="text-[#F2F2F0] font-semibold">{DELETE_CONFIRM_TEXT}</span> to enable deletion
              </label>
              <input
                id="settings-delete-confirm-input"
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder={DELETE_CONFIRM_TEXT}
                className="w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
              />
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={confirmDeleteAll}
                disabled={!isDeleteConfirmationValid(deleteConfirmText)}
                className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-white font-semibold text-[0.9375rem] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Delete everything
              </button>
              <button
                type="button"
                onClick={closeDeleteDialog}
                className="w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] font-medium text-[0.9375rem]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showHealthConnectDialog && (
        <HealthConnectDialog onClose={() => setShowHealthConnectDialog(false)} />
      )}
      </div>
    </div>
  );
};
