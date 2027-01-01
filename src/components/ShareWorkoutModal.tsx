import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { WorkoutLog } from '../types';
import { dbService } from '../lib/db';
import {
  WorkoutPRRecord,
  buildWorkoutShareText,
  computeWorkoutPRs,
  executeWorkoutShare,
  getWorkoutShareMetrics,
  renderWorkoutSharePng,
  resolveShareMuscles,
} from '../lib/workoutShare';
import { haptics } from '../lib/haptics';
import { useToast } from '../contexts/ToastContext';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

interface ShareWorkoutModalProps {
  workout: WorkoutLog;
  totalPlannedSets?: number | null;
  musclesTrained?: string[];
  onClose: () => void;
}

export const ShareWorkoutModal: React.FC<ShareWorkoutModalProps> = ({
  workout,
  totalPlannedSets,
  musclesTrained,
  onClose,
}) => {
  const { showToast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [prs, setPrs] = useState<WorkoutPRRecord[]>([]);
  const [resolvedMuscles, setResolvedMuscles] = useState<string[]>(() =>
    resolveShareMuscles(workout, musclesTrained)
  );
  const [shareText, setShareText] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showFallbackHint, setShowFallbackHint] = useState(false);

  const metrics = getWorkoutShareMetrics(workout);
  const filename = `sculptr-workout-${(workout.date || 'summary').slice(0, 10)}.png`;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let active = true;
    const generate = async () => {
      setIsGenerating(true);
      try {
        const [allWorkouts, customExercises] = await Promise.all([
          dbService.getWorkouts(),
          dbService.getCustomExercises().catch(() => []),
        ]);
        if (!active) return;
        const computedPrs = computeWorkoutPRs(workout, allWorkouts);
        const computedMuscles = resolveShareMuscles(workout, musclesTrained, customExercises);
        setPrs(computedPrs);
        setResolvedMuscles(computedMuscles);
        setShareText(
          buildWorkoutShareText({
            workout,
            prs: computedPrs,
            totalPlannedSets,
            musclesTrained: computedMuscles,
          })
        );

        const { blob, dataUrl } = await renderWorkoutSharePng({
          workout,
          prs: computedPrs,
          totalPlannedSets,
          musclesTrained: computedMuscles,
        });
        if (!active) return;
        setPngBlob(blob);
        setPreviewUrl(dataUrl);
      } catch {
        if (!active) return;
        const fallbackPrs: WorkoutPRRecord[] = [];
        const fallbackMuscles = resolveShareMuscles(workout, musclesTrained);
        setResolvedMuscles(fallbackMuscles);
        setShareText(
          buildWorkoutShareText({
            workout,
            prs: fallbackPrs,
            totalPlannedSets,
            musclesTrained: fallbackMuscles,
          })
        );
      } finally {
        if (active) setIsGenerating(false);
      }
    };
    generate();
    return () => {
      active = false;
    };
  }, [workout, totalPlannedSets, musclesTrained]);

  const handleCopyText = async () => {
    haptics.light();
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      showToast('Summary copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Select text below.', 'error');
    }
  };

  const handleDownloadPng = () => {
    if (!previewUrl) return;
    haptics.medium();
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Summary PNG downloaded', 'success');
  };

  const handleNativeShare = async () => {
    haptics.medium();
    const res = await executeWorkoutShare({
      title: `${metrics.workoutTitle} — Sculptr Lab`,
      text: shareText,
      blob: pngBlob,
      filename,
    });
    if (res.status === 'shared') {
      haptics.success();
      showToast('Workout shared', 'success');
    } else if (res.status === 'cancelled') {
      // User dismissed native share sheet — keep modal/summary intact without error noise.
    } else if (res.status === 'fallback') {
      setShowFallbackHint(true);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-workout-title"
    >
      <div onClick={onClose} className="absolute inset-0 bg-black/80 animate-backdrop-fade" />
      <div className={cn(UI_TOKENS.sheet, 'relative w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden z-10 animate-sheet-slide-up')}>
        <div className="pt-2 shrink-0">
          <div className={UI_TOKENS.sheetHandle} />
        </div>
        <div className="flex items-start justify-between gap-3 px-4 pt-1 pb-3 border-b border-white/[0.12] shrink-0">
          <div className="min-w-0">
            <span className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#E8964F] block">Workout summary</span>
            <h3 id="share-workout-title" className="text-[1.0625rem] font-semibold text-[#F2F2F0] leading-tight mt-0.5">
              Share summary
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className={cn(UI_TOKENS.iconCircleNested, 'shrink-0')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3">
          <div className="rounded-[16px] glass-dense overflow-hidden">
            {isGenerating ? (
              <div className="aspect-[4/5] flex items-center justify-center text-[0.8125rem] text-[#AEB4BD]">
                Rendering summary card...
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={`Share summary card for ${metrics.workoutTitle}`}
                loading="lazy"
                decoding="async"
                className="w-full h-auto block"
              />
            ) : (
              <div className="p-3 text-[0.8125rem] text-[#AEB4BD]">
                Image preview unavailable in this browser; copy text summary below.
              </div>
            )}
          </div>

          <div className="p-3 rounded-[16px] glass-dense text-[0.75rem] space-y-2">
            <div className="min-w-0">
              <span className="font-semibold text-[#AEB4BD] block">Muscles trained</span>
              <p className="text-[#F2F2F0] break-words leading-snug mt-0.5">
                {resolvedMuscles.length > 0 ? resolvedMuscles.join(' · ') : 'None logged'}
              </p>
            </div>
            <div className="pt-2 border-t border-white/[0.12] min-w-0 space-y-1">
              <span
                className={cn(
                  'font-semibold block',
                  prs.length > 0 ? 'text-[#E8964F]' : 'text-[#AEB4BD]'
                )}
              >
                Personal records
              </span>
              {prs.length > 0 ? (
                prs.map((pr) => (
                  <div key={pr.exerciseId} className="text-[#F2F2F0] break-words leading-snug">
                    {pr.exerciseName}: {pr.detail}
                  </div>
                ))
              ) : (
                <p className="text-[#AEB4BD]">No new PBs</p>
              )}
            </div>
          </div>

          {showFallbackHint && (
            <div
              role="status"
              className="p-3 rounded-[16px] glass-dense text-[0.75rem] text-[#AEB4BD]"
            >
              System share is unavailable in this browser. Use Copy text or Download PNG below.
            </div>
          )}
        </div>

        <div className={cn(UI_TOKENS.sheetFooter, 'space-y-2')}>
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={isGenerating}
            className={cn(UI_TOKENS.primaryBtn, 'w-full')}
          >
            <Share2 size={16} />
            Share
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopyText}
              className={UI_TOKENS.secondaryBtnNested}
            >
              {copied ? <Check size={16} className="text-[#E8964F]" /> : <Copy size={16} className="text-[#E8964F]" />}
              {copied ? 'Copied' : 'Copy text'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!previewUrl}
              className={UI_TOKENS.secondaryBtnNested}
            >
              <Download size={16} className="text-[#E8964F]" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
