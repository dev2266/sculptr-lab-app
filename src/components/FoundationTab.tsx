import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Activity, Moon, Beef, Weight, Camera, Cloud, Shield, FileText, ChevronRight, Trash2, X, Upload, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import { dbService } from '../lib/db';
import { Exercise, WorkoutLog } from '../types';
import { Reorder } from 'motion/react';
import { jsPDF } from 'jspdf';
import { PumpMode } from './PumpMode';
import { haptics } from '../lib/haptics';
import { getAllExercises, resolveExerciseName } from '../lib/customExercises';
import { Share } from '@capacitor/share';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { useToast } from '../contexts/ToastContext';
import { toLocalDateKey } from '../lib/splitTemplates';
import { BodyMeasurementsSection } from './BodyMeasurementsSection';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { useSettings } from '../contexts/SettingsContext';
import { computeBodyRecoveryScore } from '../lib/calculations';
import { MetricSourceData, buildRecoveryScoreSource } from '../lib/metricSources';
import { MetricSourceSheet } from './MetricSourceSheet';
import { BodyMuscleMap } from './BodyMuscleMap';
import { MuscleDetailSheet } from './MuscleDetailSheet';
import { UnifiedExerciseDetailModal } from './ExerciseDetailView';
import { deriveSubMuscleStatuses, SubMuscleId } from '../lib/subMuscles';
import {
  LastExportedBadge,
  LocalOnlyNotice,
} from './BackupTrustNotices';
import {
  BACKUP_STORE_LABELS,
  BACKUP_STORE_NAMES,
  BackupStoreCounts,
  DELETE_CONFIRM_TEXT,
  formatBackupCountsSummary,
  getBackupFilename,
  isDeleteConfirmationValid,
} from '../lib/dataManagement';
import { useAuth } from '../contexts/AuthContext';
import { useTimer } from '../contexts/TimerContext';

interface RecoveryData {
  weight: number | null;
  sleepHours: number | null;
  proteinGrams: number | null;
  date: string;
}

export const FoundationTab: React.FC = () => {
  const { showToast } = useToast();
  const { settings } = useSettings();
  const [recoveryData, setRecoveryData] = useState<RecoveryData>({
    weight: null,
    sleepHours: null,
    proteinGrams: null,
    date: toLocalDateKey(new Date()),
  });
  const [activeOverlay, setActiveOverlay] = useState<'vault' | null>(null);
  const [showPumpMode, setShowPumpMode] = useState(false);
  const [recoveryScore, setRecoveryScore] = useState<number | null>(null);
  const [latestWorkout, setLatestWorkout] = useState<WorkoutLog | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>(() => getAllExercises());
  const [customAssets, setCustomAssets] = useState<Record<string, { customAnatomyImage?: string }>>({});
  const [selectedSubMuscleId, setSelectedSubMuscleId] = useState<SubMuscleId | null>(null);
  const [selectedDetailExercise, setSelectedDetailExercise] = useState<Exercise | null>(null);
  const [hoursSinceLastWorkout, setHoursSinceLastWorkout] = useState<number | null>(null);
  const [activeSource, setActiveSource] = useState<MetricSourceData | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const { user, isGuest } = useAuth();
  const { stopTimer, stopWorkoutTimer, startTimer } = useTimer();
  const { refreshSettings, resetSettingsLocal } = useSettings();
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [pendingImport, setPendingImport] = useState<{
    raw: unknown;
    fileName: string;
    counts: BackupStoreCounts;
  } | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [localWeight, setLocalWeight] = useState('');
  const [localSleep, setLocalSleep] = useState('');
  const [localProtein, setLocalProtein] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'unsaved' | 'error'>('saved');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [vaultItems, setVaultItems] = useState(['backup', 'import', 'report', 'reset']);

  const handleReset = async () => {
    if (!isDeleteConfirmationValid(deleteConfirmText)) return;
    try {
      haptics.warning();
      await dbService.clearAllData();
      stopTimer();
      stopWorkoutTimer();
      resetSettingsLocal();
      setDeleteConfirmText('');
      setShowResetConfirm(false);
      await loadData();
      showToast(
        user && !isGuest
          ? 'Local data deleted. Cloud copies in your Google account were not deleted.'
          : 'All local data deleted.',
        'success',
        5000
      );
    } catch {
      showToast('Failed to clear local data', 'error');
    }
  };

  const loadData = async () => {
    try {
      setLoadError(false);
      const today = toLocalDateKey(new Date());
      const data = await dbService.getRecovery(today);

      const entries = await dbService.getNutrientEntries();
      const todayEntries = entries.filter((e) => {
        const entryDate = e.date || toLocalDateKey(new Date(e.timestamp));
        return entryDate === today;
      });
      const totalNutrientProtein = todayEntries.reduce((sum, e) => sum + e.protein, 0);

      const realWeight =
        data && Number.isFinite(data.bodyWeightKg) && data.bodyWeightKg > 0 ? data.bodyWeightKg : null;
      const realSleep =
        data && Number.isFinite(data.sleepHours) && data.sleepHours > 0 ? data.sleepHours : null;
      const rawProtein =
        totalNutrientProtein > 0
          ? totalNutrientProtein
          : data && Number.isFinite(data.proteinGrams) && data.proteinGrams > 0
          ? data.proteinGrams
          : null;

      setRecoveryData({
        weight: realWeight,
        sleepHours: realSleep,
        proteinGrams: rawProtein,
        date: data?.date || today,
      });

      const [allWorkouts, customList, assets] = await Promise.all([
        dbService.getWorkouts(),
        dbService.getCustomExercises(),
        dbService.getAllCustomAssets(),
      ]);
      const sortedWorkouts = [...allWorkouts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      const hoursSince =
        sortedWorkouts.length > 0
          ? Math.max(0, (Date.now() - new Date(sortedWorkouts[0].date).getTime()) / (1000 * 60 * 60))
          : null;
      setWorkouts(sortedWorkouts);
      setAllExercises(getAllExercises(customList));
      setCustomAssets(assets);
      setLatestWorkout(sortedWorkouts[0] || null);
      setHoursSinceLastWorkout(hoursSince);

      const loggedSignalsCount = [realWeight, realSleep, rawProtein].filter((v) => v !== null).length;

      setRecoveryScore(
        computeBodyRecoveryScore({
          sleepHours: realSleep,
          proteinGrams: rawProtein,
          bodyWeightKg: realWeight,
          proteinPerKg: settings?.targetProteinPerKg,
          hoursSinceLastWorkout: hoursSince,
          loggedSignalsCount,
        })
      );
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const subMuscleStatuses = useMemo(
    () => deriveSubMuscleStatuses(workouts, allExercises),
    [workouts, allExercises]
  );

  const selectedSubMuscleStatus = selectedSubMuscleId
    ? subMuscleStatuses[selectedSubMuscleId]
    : null;

  useEffect(() => {
    loadData();
    const handleSync = () => {
      loadData();
    };
    window.addEventListener('sculptr-data-changed', handleSync);
    return () => window.removeEventListener('sculptr-data-changed', handleSync);
  }, [settings?.targetProteinPerKg]);

  useEffect(() => {
    setLocalWeight(recoveryData.weight !== null ? recoveryData.weight.toString() : '');
  }, [recoveryData.weight]);

  useEffect(() => {
    setLocalSleep(recoveryData.sleepHours !== null ? recoveryData.sleepHours.toString() : '');
  }, [recoveryData.sleepHours]);

  useEffect(() => {
    setLocalProtein(recoveryData.proteinGrams !== null ? recoveryData.proteinGrams.toString() : '');
  }, [recoveryData.proteinGrams]);

  const blockInvalidNumericKeys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
  };

  const handleWeightSubmit = () => {
    const trimmed = localWeight.trim();
    if (trimmed === '') {
      setValidationError(null);
      setLocalWeight(recoveryData.weight !== null ? recoveryData.weight.toString() : '');
      return;
    }
    const num = parseFloat(trimmed);
    if (isNaN(num) || num < 30 || num > 300) {
      setValidationError('Weight must be between 30 and 300 kg.');
      setLocalWeight(recoveryData.weight !== null ? recoveryData.weight.toString() : '');
      return;
    }
    setValidationError(null);
    handleManualUpdate('weight', Math.round(num * 10) / 10);
  };

  const handleSleepSubmit = () => {
    const trimmed = localSleep.trim();
    if (trimmed === '') {
      setValidationError(null);
      setLocalSleep(recoveryData.sleepHours !== null ? recoveryData.sleepHours.toString() : '');
      return;
    }
    const num = parseFloat(trimmed);
    if (isNaN(num) || num < 0 || num > 16) {
      setValidationError('Sleep must be between 0 and 16 hours.');
      setLocalSleep(recoveryData.sleepHours !== null ? recoveryData.sleepHours.toString() : '');
      return;
    }
    setValidationError(null);
    handleManualUpdate('sleepHours', Math.round(num * 10) / 10);
  };

  const handleProteinSubmit = () => {
    const trimmed = localProtein.trim();
    if (trimmed === '') {
      setValidationError(null);
      setLocalProtein(recoveryData.proteinGrams !== null ? recoveryData.proteinGrams.toString() : '');
      return;
    }
    const num = parseFloat(trimmed);
    if (isNaN(num) || num < 0 || num > 500) {
      setValidationError('Protein must be between 0 and 500 g.');
      setLocalProtein(recoveryData.proteinGrams !== null ? recoveryData.proteinGrams.toString() : '');
      return;
    }
    setValidationError(null);
    handleManualUpdate('proteinGrams', Math.round(num * 10) / 10);
  };

  const handleManualUpdate = async (field: keyof RecoveryData, val: number) => {
    const roundedVal = Math.round(val * 10) / 10;
    const newData = { ...recoveryData, [field]: roundedVal };
    setRecoveryData(newData);
    setSaveState('saving');

    try {
      await dbService.saveRecovery({
        date: newData.date,
        proteinGrams: newData.proteinGrams ?? 0,
        sleepHours: newData.sleepHours ?? 0,
        bodyWeightKg: newData.weight ?? 0,
      });
      setSaveState('saved');
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      haptics.light();
      loadData();
    } catch {
      setSaveState('error');
      showToast('Failed to save check-in', 'error');
    }
  };

  const generateReport = async () => {
    haptics.medium();
    const doc = new jsPDF();
    const workouts = await dbService.getWorkouts();

    doc.setFillColor(200, 117, 51);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('SCULPTR LAB', 20, 20);

    doc.setTextColor(100);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 38);

    doc.setFillColor(240, 240, 240);
    doc.rect(20, 45, 170, 40, 'F');
    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Body & Recovery Summary', 25, 55);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Body weight: ${recoveryData.weight !== null ? `${recoveryData.weight} kg` : '—'}`, 25, 65);
    doc.text(`Sleep: ${recoveryData.sleepHours !== null ? `${recoveryData.sleepHours} hrs` : '—'}`, 25, 72);
    doc.text(`Protein: ${recoveryData.proteinGrams !== null ? `${recoveryData.proteinGrams} g` : '—'}`, 110, 65);
    doc.text(`Recovery score: ${recoveryScore !== null ? `${recoveryScore}%` : 'No data'}`, 110, 72);

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Recent Workouts (Last 5)', 20, 100);

    let y = 110;
    workouts.slice(-5).forEach((workout) => {
      if (y > 250) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(200, 117, 51);
      doc.text(`${workout.type} | ${new Date(workout.date).toLocaleDateString()}`, 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0);
      workout.exercises.forEach((exLog) => {
        const exName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
        exLog.sets.forEach((set, idx) => {
          doc.text(`• ${exName} - Set ${idx + 1}: ${set.weight} kg × ${set.reps} reps`, 30, y);
          y += 6;
          if (y > 280) {
            doc.addPage();
            y = 20;
          }
        });
      });
      y += 4;
    });

    const pdfBase64 = doc.output('datauristring').split(',')[1];
    const fileName = `sculptr-lab-report-${new Date().getTime()}.pdf`;

    try {
      const result = await Filesystem.writeFile({
        path: fileName,
        data: pdfBase64,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });

      await Share.share({
        title: 'Sculptr Lab Report',
        text: 'My training summary report.',
        url: result.uri,
        dialogTitle: 'Share report',
      });
      haptics.success();
    } catch {
      doc.save(fileName);
      haptics.success();
    }
  };

  const handleBackup = async () => {
    haptics.medium();
    try {
      const backupData = await dbService.exportAllData();
      const jsonString = JSON.stringify(backupData, null, 2);
      const fileName = getBackupFilename();
      const summary = formatBackupCountsSummary(backupData.counts);

      try {
        const result = await Filesystem.writeFile({
          path: fileName,
          data: jsonString,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
        });

        await Share.share({
          title: 'Sculptr Lab Backup',
          text: 'My local training data backup.',
          url: result.uri,
          dialogTitle: 'Share backup',
        });
        haptics.success();
        showToast(`Exported backup (${summary})`, 'success', 6000);
      } catch {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        haptics.success();
        showToast(`Exported backup (${summary})`, 'success', 6000);
      }
    } catch (err: any) {
      showToast(err?.message || 'Backup export failed.', 'error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = dbService.validateBackupPayload(parsed);
      if (!check.valid || !check.counts) {
        showToast(check.error || 'Invalid backup file.', 'error');
        return;
      }
      setPendingImport({
        raw: parsed,
        fileName: file.name,
        counts: check.counts,
      });
    } catch {
      showToast('Could not parse JSON backup file.', 'error');
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      const res = await dbService.importAllData(pendingImport.raw);
      haptics.success();
      setPendingImport(null);
      await refreshSettings();
      await loadData();
      showToast(`Imported backup (${formatBackupCountsSummary(res.counts)})`, 'success', 6000);
    } catch (err: any) {
      showToast(err?.message || 'Import failed', 'error');
    }
  };

  const scoreStatusColor =
    recoveryScore === null
      ? 'text-[#AEB4BD]'
      : recoveryScore > 80
      ? 'text-[#E8964F]'
      : recoveryScore > 60
      ? 'text-[#F2F2F0]'
      : 'text-[#AEB4BD]';

  return (
    <div className={UI_TOKENS.pageShell}>
      <div className="w-full flex items-center justify-between gap-2">
        <p className="text-[0.75rem] font-normal text-[#AEB4BD]">Recovery estimate &amp; daily check-in</p>
        <span
          role="status"
          aria-live="polite"
          className={cn(
            'h-[26px] px-2.5 rounded-full text-[0.75rem] font-medium inline-flex items-center shrink-0 tabular-nums glass-lite',
            saveState === 'unsaved' || saveState === 'saving' || saveState === 'error'
              ? '!border-[#C87533]/75 text-[#E8964F]'
              : 'text-[#AEB4BD]'
          )}
        >
          {saveState === 'saving'
            ? 'Saving…'
            : saveState === 'unsaved'
            ? 'Unsaved changes'
            : saveState === 'error'
            ? 'Save failed'
            : lastSavedTime
            ? `Saved · ${lastSavedTime}`
            : 'Saved'}
        </span>
      </div>

      <button
        type="button"
        onClick={() => {
          haptics.light();
          setActiveOverlay('vault');
        }}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] glass-lite glass-press flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 text-[13px] text-[#C9CED6] min-w-0 truncate">
          <Shield size={15} className="text-[#E8964F] shrink-0" aria-hidden="true" />
          <span className="truncate">Data stored on this device</span>
        </span>
        <span className="text-[13px] font-semibold text-[#E8964F] inline-flex items-center gap-1 shrink-0">
          Back up
          <ChevronRight size={15} aria-hidden="true" />
        </span>
      </button>

      <div className="w-full space-y-4 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start lg:space-y-0">
        <div className="lg:col-span-5 lg:sticky lg:top-[72px]">
          <BodyMuscleMap
            variant="body"
            statuses={subMuscleStatuses}
            selectedSubMuscleId={selectedSubMuscleId}
            onSelectSubMuscle={(subId) => {
              haptics.light();
              setSelectedSubMuscleId((prev) => (prev === subId ? null : subId));
            }}
            onClearSelection={() => setSelectedSubMuscleId(null)}
          />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Reveal as="section" delay={0} className="w-full rounded-[20px] glass-card overflow-hidden">
            {isLoading ? (
              <div className="p-4 lg:p-5 flex flex-col gap-2" aria-busy="true" aria-label="Loading recovery score">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="h-3 w-24 rounded skeleton-shimmer" />
                    <div className="h-5 w-28 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-6 w-12 rounded skeleton-shimmer" />
                </div>
                <div className="h-3.5 w-4/5 rounded skeleton-shimmer" />
              </div>
            ) : loadError ? (
              <div role="alert" className="p-4 lg:p-5 flex items-center justify-between gap-3">
                <p className="text-[13px] text-[#C9CED6]">Could not load recovery check-in.</p>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    loadData();
                  }}
                  className={cn(UI_TOKENS.secondaryBtnNested, 'px-4 shrink-0')}
                >
                  Retry
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setActiveSource(
                    buildRecoveryScoreSource({
                      recoveryScore,
                      sleepHours: recoveryData.sleepHours,
                      proteinGrams: recoveryData.proteinGrams,
                      bodyWeightKg: recoveryData.weight,
                      proteinPerKg: settings?.targetProteinPerKg,
                      hoursSinceLastWorkout,
                      latestWorkout,
                      recoveryDate: recoveryData.date,
                    })
                  );
                }}
                aria-label="View recovery score formula and source"
                className="w-full p-4 lg:p-5 flex flex-col gap-2 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3 w-full">
                  <div>
                    <span className="text-[12px] text-[#AEB4BD] inline-flex items-center gap-1">
                      Recovery estimate
                      <Info size={12} className="text-[#E8964F] shrink-0" aria-hidden="true" />
                    </span>
                    <h2 className={cn('text-[16px] font-semibold tracking-[-0.01em] mt-0.5', scoreStatusColor)}>
                      {recoveryScore === null
                        ? 'Recovery'
                        : recoveryScore > 80
                        ? 'Recovered'
                        : recoveryScore > 60
                        ? 'Recovering'
                        : 'Fatigued'}
                    </h2>
                  </div>
                  {recoveryScore !== null ? (
                    <span className="text-[22px] font-semibold tracking-[-0.02em] tabular-nums leading-none text-[#F2F2F0]">
                      {recoveryScore}%
                    </span>
                  ) : (
                    <span className="h-[28px] px-2.5 rounded-full glass-chip text-[12px] font-medium text-[#AEB4BD] inline-flex items-center shrink-0">
                      No data
                    </span>
                  )}
                </div>

                <p className="text-[0.75rem] text-[#AEB4BD]">
                  {recoveryScore === null
                    ? 'Log at least 2 of weight, sleep (CDC/NSF 7–9 h), and protein to estimate recovery.'
                    : recoveryScore > 80
                    ? 'Estimate: well rested and ready for hard training.'
                    : recoveryScore > 60
                    ? 'Estimate: recovery underway. Aim for 7–9 h sleep and steady protein.'
                    : 'Estimate: high recent workload. Consider extra rest or lighter sets.'}
                </p>
              </button>
            )}
          </Reveal>

          <div className="space-y-2 w-full">
            <div className="w-full rounded-[20px] glass-card grid grid-cols-3 divide-x divide-white/[0.10]">
              <div className="p-3.5 sm:p-4 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <Weight size={13} className="text-[#E8964F] shrink-0" />
                  <span className="text-[0.75rem] font-medium text-[#AEB4BD]">Weight</span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  aria-label="Body weight in kg"
                  min={30}
                  max={300}
                  step="0.5"
                  placeholder="— kg"
                  value={localWeight}
                  onKeyDown={blockInvalidNumericKeys}
                  onChange={(e) => {
                    setLocalWeight(e.target.value.replace('-', ''));
                    setSaveState('unsaved');
                  }}
                  onBlur={handleWeightSubmit}
                  className="w-full h-[48px] px-2.5 glass-input-opaque rounded-[14px] focus:outline-none text-center text-[15px] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#AEB4BD]"
                />
              </div>

              <div className="p-3.5 sm:p-4 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <Moon size={13} className="text-[#E8964F] shrink-0" />
                  <span className="text-[12px] font-medium text-[#C9CED6]">Sleep</span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  aria-label="Sleep hours"
                  min={0}
                  max={16}
                  step="0.5"
                  placeholder="— hrs"
                  value={localSleep}
                  onKeyDown={blockInvalidNumericKeys}
                  onChange={(e) => {
                    setLocalSleep(e.target.value.replace('-', ''));
                    setSaveState('unsaved');
                  }}
                  onBlur={handleSleepSubmit}
                  className="w-full h-[48px] px-2.5 glass-input-opaque rounded-[14px] focus:outline-none text-center text-[15px] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#AEB4BD]"
                />
              </div>

              <div className="p-3.5 sm:p-4 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <Beef size={13} className="text-[#E8964F] shrink-0" />
                  <span className="text-[12px] font-medium text-[#C9CED6]">Protein</span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  aria-label="Protein in grams"
                  min={0}
                  max={500}
                  placeholder="— g"
                  value={localProtein}
                  onKeyDown={blockInvalidNumericKeys}
                  onChange={(e) => {
                    setLocalProtein(e.target.value.replace('-', ''));
                    setSaveState('unsaved');
                  }}
                  onBlur={handleProteinSubmit}
                  className="w-full h-[48px] px-2.5 glass-input-opaque rounded-[14px] focus:outline-none text-center text-[15px] font-semibold tabular-nums text-[#F2F2F0] placeholder:text-[#AEB4BD]"
                />
              </div>
            </div>
            {validationError && (
              <p className="text-[0.75rem] text-[#E8964F] px-1">{validationError}</p>
            )}
          </div>

          <Reveal delay={40} className="grid grid-cols-2 gap-3 w-full">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setActiveOverlay('vault');
              }}
              className={cn(UI_TOKENS.secondaryBtn, 'w-full px-3')}
            >
              <Shield size={20} className="text-[#E8964F] shrink-0" />
              <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] whitespace-nowrap leading-none">
                Backup &amp; export
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowPumpMode(true);
              }}
              className={cn(UI_TOKENS.secondaryBtn, 'w-full px-3')}
            >
              <Camera size={20} className="text-[#E8964F] shrink-0" />
              <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] whitespace-nowrap leading-none">
                Progress photo
              </span>
            </button>
          </Reveal>
          <BodyMeasurementsSection />
        </div>
      </div>

      {activeOverlay === 'vault' && (
        <div className="fixed inset-0 z-[200] bg-[#0B0C0E] flex flex-col animate-sheet-slide-up">
          <div aria-hidden="true" className="app-ambient-backdrop" />
          <div className="relative z-10 w-full max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border mx-auto flex flex-col flex-1 min-h-0">
            <div className="flex justify-between items-center px-4 md:px-6 h-[56px] pt-[env(safe-area-inset-top)] glass-strong rounded-none border-x-0 border-t-0">
              <div>
                <p className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#AEB4BD] leading-none">Local data</p>
                <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight mt-0.5">Backup &amp; export</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveOverlay(null)}
                aria-label="Close"
                className={UI_TOKENS.iconCircleNested}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 no-scrollbar p-4 md:px-6 pb-[max(calc(env(safe-area-inset-bottom)+24px),24px)]">
              <input
                ref={importFileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="text-[16px] hidden"
              />
              <LocalOnlyNotice />
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] glass-card px-4 py-3">
                <span className="text-[0.8125rem] font-medium text-[#AEB4BD]">Backup status</span>
                <LastExportedBadge />
              </div>
              <p className="text-[0.8125rem] text-[#AEB4BD]">
                Export or restore all workouts, nutrition, and recovery logs as JSON, download a PDF training summary, or clear local storage.
              </p>

              <Reorder.Group axis="y" values={vaultItems} onReorder={setVaultItems} className="space-y-3" as="ul">
                <Reorder.Item value="backup" as="li">
                  <button
                    type="button"
                    onClick={handleBackup}
                    className="w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 glass-lite glass-press rounded-[20px]"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-[40px] h-[40px] rounded-[14px] glass-dense text-[#E8964F] flex items-center justify-center shrink-0">
                        <Cloud size={20} />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] block leading-tight truncate">Export backup</span>
                        <span className="text-[0.8125rem] text-[#AEB4BD] block leading-tight mt-0.5 truncate">Download full JSON file</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-[#AEB4BD] shrink-0" />
                  </button>
                </Reorder.Item>
                <Reorder.Item value="import" as="li">
                  <button
                    type="button"
                    onClick={() => importFileRef.current?.click()}
                    className="w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 glass-lite glass-press rounded-[20px]"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-[40px] h-[40px] rounded-[14px] glass-dense text-[#E8964F] flex items-center justify-center shrink-0">
                        <Upload size={20} />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] block leading-tight truncate">Import backup</span>
                        <span className="text-[0.8125rem] text-[#AEB4BD] block leading-tight mt-0.5 truncate">Restore from JSON file</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-[#AEB4BD] shrink-0" />
                  </button>
                </Reorder.Item>
                <Reorder.Item value="report" as="li">
                  <button
                    type="button"
                    onClick={generateReport}
                    className="w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 glass-lite glass-press rounded-[20px]"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-[40px] h-[40px] rounded-[14px] glass-dense text-[#E8964F] flex items-center justify-center shrink-0">
                        <FileText size={20} />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] block leading-tight truncate">Create PDF report</span>
                        <span className="text-[0.8125rem] text-[#AEB4BD] block leading-tight mt-0.5 truncate">Export workout summary</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-[#AEB4BD] shrink-0" />
                  </button>
                </Reorder.Item>
                <Reorder.Item value="reset" as="li">
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(true)}
                    className="w-full min-h-[56px] max-h-[64px] px-4 py-2 flex items-center justify-between gap-2 glass-lite glass-press !border-[#C87533]/65 rounded-[20px]"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-[40px] h-[40px] rounded-[14px] glass-dense !border-[#C87533]/50 text-[#E8964F] flex items-center justify-center shrink-0">
                        <Trash2 size={20} />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <span className="text-[0.9375rem] font-semibold text-[#E8964F] block leading-tight truncate">Clear local data</span>
                        <span className="text-[0.8125rem] text-[#AEB4BD] block leading-tight mt-0.5 truncate">Remove all saved workouts</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-[#E8964F] shrink-0" />
                  </button>
                </Reorder.Item>
              </Reorder.Group>

              {pendingImport && (
                <div className="p-4 glass-strong !border-[#C87533]/75 rounded-[24px] space-y-3">
                  <div className="space-y-1 text-left">
                    <p className="text-[1.0625rem] font-semibold text-[#F2F2F0]">Restore backup?</p>
                    <p className="text-[0.8125rem] text-[#AEB4BD] break-words">
                      File: <span className="text-[#F2F2F0]">{pendingImport.fileName}</span>
                    </p>
                    <div className="rounded-[16px] glass-dense divide-y divide-white/[0.10] mt-2">
                      {BACKUP_STORE_NAMES.map((store) => (
                        <div key={store} className="px-3 py-1.5 flex items-center justify-between text-[0.75rem]">
                          <span className="text-[#AEB4BD]">{BACKUP_STORE_LABELS[store]}</span>
                          <span className="text-[#F2F2F0] font-semibold tabular-nums">{pendingImport.counts[store]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setPendingImport(null)}
                      className={cn(UI_TOKENS.secondaryBtnNested, 'flex-1')}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={confirmImport}
                      className={cn(UI_TOKENS.primaryBtn, 'flex-1')}
                    >
                      Restore
                    </button>
                  </div>
                </div>
              )}

              {showResetConfirm && (
                <div className="p-4 glass-strong !border-[#C87533]/75 rounded-[24px] space-y-3">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="w-10 h-10 glass-lite !border-[#C87533]/50 rounded-full flex items-center justify-center">
                      <Activity size={20} className="text-[#E8964F]" />
                    </div>
                    <p className="text-[1.0625rem] font-semibold text-[#F2F2F0]">Delete all local data?</p>
                  </div>
                  <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
                    This erases all local workouts, nutrition, recovery, photos, settings, and app caches from this device.
                    {user && !isGuest ? ' Cloud copies in your Google account are not deleted.' : ''}
                  </p>
                  <div className="space-y-1.5 text-left">
                    <label htmlFor="foundation-delete-confirm" className="text-[0.75rem] text-[#AEB4BD] block">
                      Type <span className="text-[#F2F2F0] font-semibold">{DELETE_CONFIRM_TEXT}</span> to confirm
                    </label>
                    <input
                      id="foundation-delete-confirm"
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      placeholder={DELETE_CONFIRM_TEXT}
                      className={cn(UI_TOKENS.inputOpaque, 'w-full')}
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteConfirmText('');
                        setShowResetConfirm(false);
                      }}
                      className={cn(UI_TOKENS.secondaryBtnNested, 'flex-1')}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={!isDeleteConfirmationValid(deleteConfirmText)}
                      className={cn(UI_TOKENS.primaryBtn, 'flex-1')}
                    >
                      Delete data
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showPumpMode && <PumpMode onClose={() => setShowPumpMode(false)} />}
      <MetricSourceSheet source={activeSource} onClose={() => setActiveSource(null)} />
      {selectedSubMuscleStatus && (
        <MuscleDetailSheet
          subMuscleStatus={selectedSubMuscleStatus}
          allExercises={allExercises}
          customAssets={customAssets}
          disableEscapeClose={Boolean(selectedDetailExercise)}
          onClose={() => {
            haptics.light();
            setSelectedSubMuscleId(null);
          }}
          onSelectExercise={(exercise) => {
            haptics.medium();
            setSelectedDetailExercise(exercise);
          }}
        />
      )}
      {selectedDetailExercise && (
        <UnifiedExerciseDetailModal
          exercise={selectedDetailExercise}
          customMuscleImage={
            selectedDetailExercise.id !== 'lateral-raise'
              ? customAssets[selectedDetailExercise.id]?.customAnatomyImage ||
                selectedDetailExercise.customAnatomyImage
              : undefined
          }
          onClose={() => {
            haptics.light();
            setSelectedDetailExercise(null);
          }}
          onStartRest={(sec) => {
            haptics.medium();
            startTimer(sec, selectedDetailExercise.name);
          }}
        />
      )}
    </div>
  );
};
