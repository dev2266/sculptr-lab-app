import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { BACKDROP_MOTION_PROPS, SHEET_MOTION_PROPS } from '../lib/motion';
import { X, Share2, Zap, Flame, Activity, Shield, FileText, Trophy, Info } from 'lucide-react';
import jsPDF from 'jspdf';
import { WorkoutLog } from '../types';
import { haptics } from '../lib/haptics';
import { dbService, initDB } from '../lib/db';
import { ShareWorkoutModal } from './ShareWorkoutModal';
import { getAllExercises } from '../lib/customExercises';
import { computeSummaryDetails } from '../lib/habits';
import { WorkoutPRRecord } from '../lib/workoutShare';
import { MetricSourceData, buildWorkoutPRSource } from '../lib/metricSources';
import { MetricSourceSheet } from './MetricSourceSheet';

interface WorkoutSummaryPopupProps {
  session: WorkoutLog;
  duration: number;
  totalPlannedSets?: number | null;
  readOnly?: boolean;
  onClose: (finalSession: WorkoutLog) => void;
}

export const WorkoutSummaryPopup: React.FC<WorkoutSummaryPopupProps> = ({
  session,
  duration,
  totalPlannedSets = null,
  readOnly = false,
  onClose,
}) => {
  const [rpe, setRpe] = useState<number | null>(session.sessionRPE ?? null);
  const [soreness, setSoreness] = useState<number | null>(session.predictedSoreness ?? null);
  const [bodyWeight, setBodyWeight] = useState<number | null>(null);
  const [allWorkouts, setAllWorkouts] = useState<WorkoutLog[]>([]);
  const [prsLoaded, setPrsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [activeSource, setActiveSource] = useState<MetricSourceData | null>(null);

  const allExercises = useMemo(() => getAllExercises(), []);

  useEffect(() => {
    let active = true;
    const loadContext = async () => {
      try {
        const workouts = await dbService.getWorkouts();
        if (active) {
          setAllWorkouts(workouts);
          setPrsLoaded(true);
        }
      } catch {
        if (active) setPrsLoaded(true);
      }

      try {
        const allRecovery = await (await initDB()).getAll('recovery');
        const sortedDates = allRecovery
          .map((r: any) => String(r?.date || ''))
          .filter(Boolean)
          .sort((a: string, b: string) => b.localeCompare(a));
        for (const d of sortedDates) {
          const rec = await dbService.getRecovery(d);
          if (rec && Number.isFinite(rec.bodyWeightKg) && rec.bodyWeightKg > 0) {
            if (active) setBodyWeight(rec.bodyWeightKg);
            break;
          }
        }
      } catch {
        // ignore
      }
    };
    loadContext();
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(
    () =>
      computeSummaryDetails({
        session,
        durationSeconds: duration,
        totalPlannedSets,
        allWorkouts,
        allExercises,
      }),
    [session, duration, totalPlannedSets, allWorkouts, allExercises]
  );

  const calculateCalories = () => {
    if (readOnly && typeof session.calories === 'number') return session.calories;
    if (bodyWeight === null) return null;
    const met = session.type === 'Mechanical Tension' ? 3.8 : 6.2;
    const durationHours = duration / 3600;
    return Math.round(met * bodyWeight * durationHours);
  };

  const calculateActiveMinutes = () => {
    const factor = session.type === 'Mechanical Tension' ? 0.6 : 0.85;
    return Math.round((duration * factor) / 60);
  };

  const calculateRecoveryTime = () => {
    if (rpe === null || soreness === null) return null;
    const baseHours = session.type === 'Mechanical Tension' ? 48 : 24;
    const rpeFactor = Math.pow(rpe / 7, 2);
    const sorenessFactor = 1 + soreness / 10;
    return Math.round(baseHours * rpeFactor * sorenessFactor);
  };

  const calories = calculateCalories();
  const activeMinutes = calculateActiveMinutes();
  const recoveryHours = calculateRecoveryTime();

  const buildSnapshot = (): WorkoutLog => ({
    ...session,
    duration,
    ...(calories !== null ? { calories } : {}),
    activeMinutes,
    ...(rpe !== null ? { sessionRPE: rpe } : {}),
    ...(soreness !== null ? { predictedSoreness: soreness } : {}),
    ...(recoveryHours !== null ? { recoveryTimeHours: recoveryHours } : {}),
  });

  const handleFinish = async () => {
    if (isSaving) return;
    setIsSaving(true);
    haptics.success();
    onClose(buildSnapshot());
  };

  const handleShare = () => {
    haptics.light();
    setShowShareModal(true);
  };

  const handleExportPDF = () => {
    haptics.light();
    const doc = new jsPDF();
    doc.text(`Workout Summary: ${new Date(session.date).toLocaleDateString()}`, 10, 10);
    doc.text(`Volume: ${summary.totalVolume.toLocaleString()} kg`, 10, 20);
    doc.text(`Duration: ${summary.durationLabel}`, 10, 30);
    doc.text(`Sets: ${summary.setsLabel}`, 10, 40);
    doc.text(
      `Muscles: ${summary.musclesTrained.length > 0 ? summary.musclesTrained.join(', ') : '—'}`,
      10,
      50
    );
    doc.text(
      `PBs: ${
        summary.prs.length > 0
          ? summary.prs.map((pr: WorkoutPRRecord) => `${pr.exerciseName} ${pr.detail}`).join('; ')
          : 'No new PBs'
      }`,
      10,
      60
    );
    doc.text(`RPE: ${rpe !== null ? rpe : '—'}`, 10, 70);
    doc.text(`Soreness: ${soreness !== null ? soreness : '—'}`, 10, 80);
    doc.save(`workout_${session.date}.pdf`);
    haptics.success();
  };

  return (
    <motion.div
      {...BACKDROP_MOTION_PROPS}
      className="fixed inset-0 z-[300] bg-black/75 flex items-end sm:items-center justify-center sm:p-4"
    >
      <motion.div
        {...SHEET_MOTION_PROPS}
        className="w-full max-w-sm rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] max-h-[92dvh] overflow-hidden flex flex-col"
      >
        <div className="p-4 border-b border-[#26282C] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <span className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] block">
              {readOnly ? 'Last session' : 'Workout complete'}
            </span>
            <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] mt-0.5 truncate">
              {session.name || 'Session summary'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleFinish()}
            aria-label="Close summary"
            className="w-[44px] h-[44px] rounded-full bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] flex items-center justify-center shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 space-y-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          {/* Key stats: Volume, Sets (completed/total), Duration */}
          <div className="grid grid-cols-3 divide-x divide-[#26282C] border-b border-[#26282C] pb-3">
            <div className="pr-2">
              <span className="text-[0.75rem] text-[#B5B5B5] block">Volume</span>
              <span className="text-[1.0625rem] font-semibold tabular-nums text-[#F2F2F0] mt-0.5 block">
                {summary.totalVolume.toLocaleString()} kg
              </span>
            </div>
            <div className="px-2">
              <span className="text-[0.75rem] text-[#B5B5B5] block">Sets</span>
              <span className="text-[1.0625rem] font-semibold tabular-nums text-[#F2F2F0] mt-0.5 block">
                {summary.setsLabel}
              </span>
            </div>
            <div className="pl-2">
              <span className="text-[0.75rem] text-[#B5B5B5] block">Duration</span>
              <span className="text-[1.0625rem] font-semibold tabular-nums text-[#F2F2F0] mt-0.5 block">
                {summary.durationLabel}
              </span>
            </div>
          </div>

          {/* Personal Bests */}
          <div className="rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#B5B5B5]">
              <Trophy size={14} className="text-[#C87533]" />
              <span>Personal bests</span>
            </div>
            {!prsLoaded ? (
              <div className="space-y-2 py-0.5" aria-busy="true" aria-label="Loading personal bests">
                <div className="h-4 w-3/4 rounded bg-[#17181A] animate-pulse" />
              </div>
            ) : summary.prs.length > 0 ? (
              <div className="space-y-1">
                {summary.prs.map((pr) => (
                  <button
                    key={pr.exerciseId}
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setActiveSource(buildWorkoutPRSource(pr, session));
                    }}
                    aria-label={`View source for ${pr.exerciseName} personal best`}
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 text-[0.8125rem] text-left rounded-[8px] px-1 hover:bg-[#17181A] transition-colors"
                  >
                    <span className="font-medium text-[#F2F2F0] truncate inline-flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{pr.exerciseName}</span>
                      <Info size={12} className="text-[#B5B5B5] shrink-0" aria-hidden="true" />
                    </span>
                    <span className="text-[#C87533] font-semibold tabular-nums shrink-0">
                      {pr.detail}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setActiveSource(buildWorkoutPRSource(null, session));
                }}
                aria-label="View personal best calculation details"
                className="w-full min-h-[44px] flex items-center justify-between gap-2 text-[0.8125rem] text-[#B5B5B5] text-left rounded-[8px] px-1 hover:bg-[#17181A] transition-colors"
              >
                <span>No new PBs</span>
                <Info size={13} className="text-[#B5B5B5] shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Muscles trained (deduplicated from completed exercises) */}
          <div className="space-y-1.5">
            <span className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#B5B5B5] block">
              Muscles trained
            </span>
            {summary.musclesTrained.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {summary.musclesTrained.map((muscle) => (
                  <span
                    key={muscle}
                    className="h-[28px] px-2.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-medium text-[#F2F2F0] inline-flex items-center"
                  >
                    {muscle}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[0.8125rem] text-[#B5B5B5]">No completed exercises logged</p>
            )}
          </div>

          <div className="grid grid-cols-2 divide-x divide-[#26282C] border-y border-[#26282C] py-3">
            <div className="pr-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[0.8125rem] text-[#B5B5B5]">
                <Flame size={14} className="text-[#C87533]" />
                <span>Est. kcal</span>
              </div>
              <span className="text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]">
                {calories !== null ? calories : '—'}
              </span>
            </div>
            <div className="pl-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[0.8125rem] text-[#B5B5B5]">
                <Shield size={14} className="text-[#C87533]" />
                <span>Recovery</span>
              </div>
              <span className="text-[0.9375rem] font-semibold tabular-nums text-[#F2F2F0]">
                {recoveryHours !== null ? `${recoveryHours}h` : '—'}
              </span>
            </div>
          </div>

          {!readOnly && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[0.8125rem] font-medium text-[#B5B5B5]">
                    <Zap size={14} className="text-[#C87533]" />
                    <span>Effort (RPE)</span>
                  </div>
                  <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">
                    {rpe !== null ? (
                      <>
                        {rpe} <span className="text-[0.8125rem] text-[#B5B5B5] font-normal">/ 10</span>
                      </>
                    ) : (
                      <span className="text-[#B5B5B5]">—</span>
                    )}
                  </span>
                </div>
                <div className="relative h-[44px] w-full flex items-center">
                  <div className="relative h-2 w-full bg-[#26282C] rounded-full overflow-hidden">
                    <div
                      style={{ width: rpe !== null ? `${(rpe / 10) * 100}%` : '0%' }}
                      className="absolute inset-y-0 left-0 bg-[#C87533] rounded-full"
                    />
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={rpe ?? 5}
                    aria-label="Effort (RPE)"
                    onChange={(e) => {
                      haptics.light();
                      setRpe(parseInt(e.target.value));
                    }}
                    className="absolute inset-0 w-full h-[44px] opacity-0 cursor-pointer z-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[0.8125rem] font-medium text-[#B5B5B5]">
                    <Activity size={14} className="text-[#B5B5B5]" />
                    <span>Soreness</span>
                  </div>
                  <span className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">
                    {soreness !== null ? (
                      <>
                        {soreness}{' '}
                        <span className="text-[0.8125rem] text-[#B5B5B5] font-normal">/ 10</span>
                      </>
                    ) : (
                      <span className="text-[#B5B5B5]">—</span>
                    )}
                  </span>
                </div>
                <div className="relative h-[44px] w-full flex items-center">
                  <div className="relative h-2 w-full bg-[#26282C] rounded-full overflow-hidden">
                    <div
                      style={{ width: soreness !== null ? `${(soreness / 10) * 100}%` : '0%' }}
                      className="absolute inset-y-0 left-0 bg-[#9A9DA3] rounded-full"
                    />
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={soreness ?? 5}
                    aria-label="Soreness"
                    onChange={(e) => {
                      haptics.light();
                      setSoreness(parseInt(e.target.value));
                    }}
                    className="absolute inset-0 w-full h-[44px] opacity-0 cursor-pointer z-10"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleFinish}
              disabled={isSaving}
              className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem] disabled:opacity-40"
            >
              {readOnly ? 'Done' : isSaving ? 'Saving workout...' : 'Save workout'}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleShare}
                className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2"
              >
                <Share2 size={16} />
                Share
              </button>
              <button
                type="button"
                onClick={handleExportPDF}
                className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2"
              >
                <FileText size={16} />
                PDF
              </button>
            </div>
          </div>
        </div>
      </motion.div>
      {showShareModal && (
        <ShareWorkoutModal
          workout={buildSnapshot()}
          totalPlannedSets={totalPlannedSets}
          musclesTrained={summary.musclesTrained}
          onClose={() => setShowShareModal(false)}
        />
      )}
      <MetricSourceSheet source={activeSource} onClose={() => setActiveSource(null)} />
    </motion.div>
  );
};
