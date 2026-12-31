import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronLeft } from 'lucide-react';
import {
  DAYS_PER_WEEK_OPTIONS,
  DAYS_TO_PROGRAMME,
  FitnessGoal,
  GOAL_OPTIONS,
  ONBOARDING_VERSION,
  TrainingDaysPerWeek,
  computeOnboardingProteinTarget,
  matchProgrammeForSetup,
  validateBodyWeightInput,
  writeOnboardingCompletedFlag,
} from '../lib/onboarding';
import { SPLIT_PLAN_LABELS, getStoredActivePlan, toLocalDateKey } from '../lib/splitTemplates';
import { PROTEIN_GRAMS_PER_KG } from '../lib/calculations';
import { dbService } from '../lib/db';
import { haptics } from '../lib/haptics';
import { useSettings } from '../contexts/SettingsContext';
import { cn } from '../lib/utils';
import { UserSettings } from '../types';

export interface OnboardingFlowProps {
  isReplay?: boolean;
  initialGoal?: FitnessGoal | null;
  initialDays?: TrainingDaysPerWeek | null;
  initialBodyWeightKg?: number | null;
  onSkip: () => void;
  onFinish: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  isReplay = false,
  initialGoal = null,
  initialDays = null,
  initialBodyWeightKg = null,
  onSkip,
  onFinish,
}) => {
  const { updateSettings } = useSettings();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [goal, setGoal] = useState<FitnessGoal | null>(initialGoal);
  const [daysPerWeek, setDaysPerWeek] = useState<TrainingDaysPerWeek | null>(initialDays);
  const [weightInput, setWeightInput] = useState<string>(() =>
    typeof initialBodyWeightKg === 'number' && Number.isFinite(initialBodyWeightKg) && initialBodyWeightKg > 0
      ? String(initialBodyWeightKg)
      : ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGoal(initialGoal);
  }, [initialGoal]);

  useEffect(() => {
    setDaysPerWeek(initialDays);
  }, [initialDays]);

  useEffect(() => {
    if (
      typeof initialBodyWeightKg === 'number' &&
      Number.isFinite(initialBodyWeightKg) &&
      initialBodyWeightKg > 0
    ) {
      setWeightInput(String(initialBodyWeightKg));
    }
  }, [initialBodyWeightKg]);

  // Keep CTA and input visible when mobile software keyboard opens.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const handleResize = () => {
      setViewportHeight(vv.height < window.innerHeight - 40 ? Math.round(vv.height) : null);
    };
    vv.addEventListener('resize', handleResize);
    vv.addEventListener('scroll', handleResize);
    return () => {
      vv.removeEventListener('resize', handleResize);
      vv.removeEventListener('scroll', handleResize);
    };
  }, []);

  const weightValidation = useMemo(() => validateBodyWeightInput(weightInput), [weightInput]);

  const liveProteinTarget = useMemo(() => {
    if (!weightValidation.valid || weightValidation.valueKg === null) return null;
    return computeOnboardingProteinTarget(weightValidation.valueKg);
  }, [weightValidation]);

  const canContinue =
    (step === 0 && goal !== null) ||
    (step === 1 && daysPerWeek !== null) ||
    (step === 2 && weightValidation.valid && !isSubmitting);

  const handleSkip = async () => {
    if (isSubmitting) return;
    haptics.light();
    if (!isReplay) {
      setIsSubmitting(true);
      try {
        writeOnboardingCompletedFlag();
        await updateSettings({ onboardingCompletedVersion: ONBOARDING_VERSION });
      } finally {
        setIsSubmitting(false);
      }
    }
    onSkip();
  };

  const handlePrimaryAction = async () => {
    if (!canContinue) return;

    if (step === 0) {
      haptics.light();
      setStep(1);
      return;
    }

    if (step === 1) {
      haptics.light();
      setStep(2);
      return;
    }

    // Step 2: Finish
    if (!goal || !daysPerWeek || !weightValidation.valid) return;

    setIsSubmitting(true);
    try {
      const matchedPlan = matchProgrammeForSetup(daysPerWeek, goal);
      const previousPlan = getStoredActivePlan();

      const patch: Partial<UserSettings> = {
        fitnessGoal: goal,
        targetDaysPerWeek: daysPerWeek,
        targetProteinPerKg: PROTEIN_GRAMS_PER_KG,
        onboardingCompletedVersion: ONBOARDING_VERSION,
      };

      if (weightValidation.valueKg !== null) {
        patch.bodyWeightKg = weightValidation.valueKg;
        patch.onboardingProteinTargetGrams = computeOnboardingProteinTarget(weightValidation.valueKg);
      }

      writeOnboardingCompletedFlag();
      await updateSettings(patch);

      try {
        window.localStorage.setItem('sculptr_active_plan', matchedPlan);
        if (!isReplay || previousPlan !== matchedPlan) {
          window.localStorage.setItem('sculptr_active_day', 'Day 1');
        }
      } catch {
        // ignore storage errors
      }

      if (weightValidation.valueKg !== null) {
        try {
          const todayKey = toLocalDateKey(new Date());
          const existingRecovery = await dbService.getRecovery(todayKey);
          await dbService.saveRecovery({
            date: todayKey,
            proteinGrams: existingRecovery?.proteinGrams ?? 0,
            sleepHours: existingRecovery?.sleepHours ?? 0,
            bodyWeightKg: weightValidation.valueKg,
          });
        } catch {
          // non-fatal: bodyweight is already saved in settings
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sculptr-data-changed', { detail: { scope: 'plan' } }));
      }

      haptics.success();
      onFinish();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWeightFocus = () => {
    window.setTimeout(() => {
      weightInputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 180);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="First-time setup"
      style={viewportHeight ? { height: `${viewportHeight}px` } : undefined}
      className={cn(
        'fixed inset-x-0 top-0 z-[600] bg-[#0E0F10] text-[#F2F2F0] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]',
        !viewportHeight && 'h-[100dvh]'
      )}
    >
      <div className="w-full max-w-md mx-auto flex flex-col flex-1 min-h-0 px-4">
        {/* Top bar: optional Back, 3 progress dots, Skip */}
        <div className="h-[56px] shrink-0 flex items-center justify-between gap-2">
          <div className="w-[44px] flex items-center justify-start">
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setStep((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : 0));
                }}
                aria-label="Go back"
                className="w-[44px] h-[44px] -ml-2 rounded-full flex items-center justify-center text-[#B5B5B5] hover:text-[#F2F2F0] transition-colors"
              >
                <ChevronLeft size={22} />
              </button>
            )}
          </div>

          <div
            role="status"
            aria-label={`Step ${step + 1} of 3`}
            className="flex items-center gap-2"
          >
            {[0, 1, 2].map((dotIdx) => {
              const isCurrent = dotIdx === step;
              return (
                <span
                  key={dotIdx}
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-200',
                    isCurrent ? 'w-6 bg-[#C87533]' : 'w-1.5 bg-[#26282C]'
                  )}
                />
              );
            })}
          </div>

          <div className="w-[44px] flex items-center justify-end">
            <button
              type="button"
              onClick={handleSkip}
              disabled={isSubmitting}
              className="min-h-[44px] min-w-[44px] -mr-2 px-2 flex items-center justify-end text-[0.9375rem] font-medium text-[#B5B5B5] hover:text-[#F2F2F0] transition-colors whitespace-nowrap disabled:opacity-40"
            >
              Skip
            </button>
          </div>
        </div>

        {/* Scrollable screen body */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pt-6 pb-4 flex flex-col">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-5"
          >
            {step === 0 && (
              <>
                <div className="space-y-1.5">
                  <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]">
                    Step 1 of 3
                  </p>
                  <h1 className="text-[1.375rem] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F2F2F0]">
                    What&apos;s your main goal?
                  </h1>
                  <p className="text-[0.8125rem] text-[#B5B5B5]">
                    Choose one focus to tailor your setup.
                  </p>
                </div>

                <div role="radiogroup" aria-label="Training goal" className="flex flex-col gap-3">
                  {GOAL_OPTIONS.map((opt) => {
                    const selected = goal === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          haptics.light();
                          setGoal(opt.id);
                        }}
                        className={cn(
                          'w-full min-h-[56px] px-4 rounded-[16px] border flex items-center justify-between gap-3 text-left transition-colors',
                          selected
                            ? 'bg-[#C87533]/15 border-[#C87533] text-[#F2F2F0]'
                            : 'bg-[#17181A] border-[#26282C] text-[#F2F2F0] hover:border-[#9A9DA3]'
                        )}
                      >
                        <span className="text-[0.9375rem] font-semibold">{opt.label}</span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                            selected
                              ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                              : 'border-[#26282C] bg-[#0E0F10]'
                          )}
                        >
                          {selected && <Check size={14} strokeWidth={2.5} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]">
                    Step 2 of 3
                  </p>
                  <h1 className="text-[1.375rem] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F2F2F0]">
                    How many days per week can you train?
                  </h1>
                  <p className="text-[0.8125rem] text-[#B5B5B5]">
                    We&apos;ll select the matching programme for you.
                  </p>
                </div>

                <div role="radiogroup" aria-label="Days per week" className="flex flex-col gap-3">
                  {DAYS_PER_WEEK_OPTIONS.map((days) => {
                    const selected = daysPerWeek === days;
                    const plan = DAYS_TO_PROGRAMME[days];
                    return (
                      <button
                        key={days}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          haptics.light();
                          setDaysPerWeek(days);
                        }}
                        className={cn(
                          'w-full min-h-[60px] px-4 py-3 rounded-[16px] border flex items-center justify-between gap-3 text-left transition-colors',
                          selected
                            ? 'bg-[#C87533]/15 border-[#C87533] text-[#F2F2F0]'
                            : 'bg-[#17181A] border-[#26282C] text-[#F2F2F0] hover:border-[#9A9DA3]'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="text-[0.9375rem] font-semibold leading-tight">
                            {days} days/week
                          </div>
                          <div className="text-[0.8125rem] text-[#B5B5B5] leading-tight mt-0.5 truncate">
                            {SPLIT_PLAN_LABELS[plan]}
                          </div>
                        </div>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                            selected
                              ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                              : 'border-[#26282C] bg-[#0E0F10]'
                          )}
                        >
                          {selected && <Check size={14} strokeWidth={2.5} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-1.5">
                  <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533]">
                    Step 3 of 3
                  </p>
                  <h1 className="text-[1.375rem] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F2F2F0]">
                    What&apos;s your bodyweight?
                  </h1>
                  <p className="text-[0.8125rem] text-[#B5B5B5]">
                    Optional — you can skip or update this anytime.
                  </p>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="onboarding-bodyweight"
                    className="block text-[0.8125rem] font-medium text-[#B5B5B5]"
                  >
                    Bodyweight (kg) · Optional
                  </label>
                  <div className="relative">
                    <input
                      ref={weightInputRef}
                      id="onboarding-bodyweight"
                      type="text"
                      inputMode="decimal"
                      pattern="[0-9]*[.,]?[0-9]*"
                      autoComplete="off"
                      placeholder="e.g. 80"
                      value={weightInput}
                      onFocus={handleWeightFocus}
                      onChange={(e) => setWeightInput(e.target.value)}
                      aria-invalid={!weightValidation.valid}
                      className={cn(
                        'w-full h-12 rounded-[12px] bg-[#17181A] border px-4 pr-12 text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] tabular-nums focus:outline-none transition-colors',
                        !weightValidation.valid
                          ? 'border-[#C87533]'
                          : 'border-[#26282C] focus:border-[#C87533]'
                      )}
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[0.8125rem] font-medium text-[#B5B5B5]">
                      kg
                    </span>
                  </div>

                  {!weightValidation.valid && weightValidation.error && (
                    <p role="alert" className="text-[0.8125rem] text-[#C87533]">
                      {weightValidation.error}
                    </p>
                  )}
                </div>

                <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-1">
                  <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#B5B5B5]">
                    Daily protein target (estimate)
                  </div>
                  {liveProteinTarget !== null ? (
                    <p className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">
                      Protein target: {liveProteinTarget} g/day ({PROTEIN_GRAMS_PER_KG} g/kg · ISSN 1.4–2.0 g/kg guidance)
                    </p>
                  ) : (
                    <p className="text-[0.8125rem] text-[#B5B5B5]">
                      Estimated at {PROTEIN_GRAMS_PER_KG} g/kg bodyweight (ISSN 1.4–2.0 g/kg guidance) once entered.
                    </p>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </div>

        {/* Bottom CTA */}
        <div className="shrink-0 pt-3 pb-4">
          <button
            type="button"
            disabled={!canContinue}
            onClick={handlePrimaryAction}
            className="w-full h-12 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center justify-center transition-opacity disabled:opacity-40"
          >
            {step === 2 ? (isSubmitting ? 'Saving…' : 'Finish') : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
