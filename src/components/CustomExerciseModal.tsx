import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Dumbbell } from 'lucide-react';
import { Exercise, WorkoutType } from '../types';
import {
  CATEGORY_OPTIONS,
  EQUIPMENT_OPTIONS,
  PRIMARY_MUSCLE_OPTIONS,
  buildCustomExercise,
  inferCategoryFromMuscle,
  validateCustomExerciseDraft,
} from '../lib/customExercises';
import { dbService } from '../lib/db';
import { haptics } from '../lib/haptics';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

interface CustomExerciseModalProps {
  existingExercises: Exercise[];
  editingExercise?: Exercise | null;
  onClose: () => void;
  onSaved: (exercise: Exercise) => void;
}

export const CustomExerciseModal: React.FC<CustomExerciseModalProps> = ({
  existingExercises,
  editingExercise,
  onClose,
  onSaved,
}) => {
  const initialPrimary = editingExercise?.primaryMuscles?.[0] || 'Chest';
  const initialIsPresetPrimary = (PRIMARY_MUSCLE_OPTIONS as readonly string[]).includes(initialPrimary);

  const initialEquip = editingExercise?.equipment || 'Barbell';
  const initialIsPresetEquip = (EQUIPMENT_OPTIONS as readonly string[]).includes(initialEquip);

  const [name, setName] = useState(editingExercise?.name || '');
  const [primarySelect, setPrimarySelect] = useState<string>(
    initialIsPresetPrimary ? initialPrimary : 'Other'
  );
  const [customPrimary, setCustomPrimary] = useState(
    initialIsPresetPrimary ? '' : initialPrimary
  );
  const [equipmentSelect, setEquipmentSelect] = useState<string>(
    initialIsPresetEquip ? initialEquip : 'Other'
  );
  const [customEquipment, setCustomEquipment] = useState(
    initialIsPresetEquip ? '' : initialEquip
  );
  const [category, setCategory] = useState<string>(
    editingExercise?.category || inferCategoryFromMuscle(initialPrimary)
  );
  const [categoryTouched, setCategoryTouched] = useState(Boolean(editingExercise));
  const [workoutType, setWorkoutType] = useState<WorkoutType>(
    editingExercise?.type || 'Mechanical Tension'
  );
  const [secondaryText, setSecondaryText] = useState(
    (editingExercise?.secondaryMuscles || []).join(', ')
  );
  const [instructionsText, setInstructionsText] = useState(
    (editingExercise?.instructions || []).join('\n')
  );
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    primaryMuscle?: string;
    equipment?: string;
  }>({});
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const effectivePrimary = primarySelect === 'Other' ? customPrimary : primarySelect;
  const effectiveEquipment = equipmentSelect === 'Other' ? customEquipment : equipmentSelect;

  useEffect(() => {
    if (!categoryTouched && effectivePrimary.trim()) {
      setCategory(inferCategoryFromMuscle(effectivePrimary));
    }
  }, [effectivePrimary, categoryTouched]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);

    const secondaryMuscles = secondaryText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const instructions = instructionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const check = validateCustomExerciseDraft(
      {
        name,
        primaryMuscle: effectivePrimary,
        equipment: effectiveEquipment,
        category,
        type: workoutType,
        secondaryMuscles,
        instructions,
      },
      existingExercises,
      editingExercise?.id
    );

    setFieldErrors(check.fieldErrors || {});
    if (!check.valid) {
      haptics.warning();
      return;
    }

    if (check.duplicateExercise && !duplicateConfirmed) {
      haptics.warning();
      setDuplicateWarning(
        `An exercise named "${check.duplicateExercise.name}" already exists. Rename it or tap Save anyway to keep both.`
      );
      return;
    }

    setIsSaving(true);
    try {
      const built = buildCustomExercise(
        {
          name: check.normalizedName,
          primaryMuscle: check.normalizedPrimary,
          equipment: check.normalizedEquipment,
          category,
          type: workoutType,
          secondaryMuscles,
          instructions,
        },
        editingExercise || undefined
      );
      await dbService.saveCustomExercise(built);
      haptics.success();
      onSaved(built);
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save custom exercise.');
    } finally {
      setIsSaving(false);
    }
  };

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingExercise ? 'Edit custom exercise' : 'Create custom exercise'}
      className="fixed inset-0 z-[500] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade"
    >
      <div className="w-full max-w-md bg-[#17181A] border border-[#26282C] rounded-t-[16px] sm:rounded-[16px] max-h-[92vh] flex flex-col overflow-hidden animate-sheet-slide-up">
        <div className="pt-2 shrink-0">
          <div className={UI_TOKENS.sheetHandle} />
        </div>
        <div className="flex items-start justify-between gap-3 px-4 pt-1 pb-3 border-b border-[#26282C] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0">
              <Dumbbell size={18} className="text-[#C87533]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight">
                {editingExercise ? 'Edit custom exercise' : 'New custom exercise'}
              </h2>
              <p className="text-[0.75rem] text-[#B5B5B5]">Saved locally to your library</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom exercise form"
            className={cn(UI_TOKENS.iconCircle, 'shrink-0 focus:outline-none focus:border-[#C87533]')}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0" noValidate>
          <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="custom-ex-name" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
              Exercise name <span className="text-[#C87533]">*</span>
            </label>
            <input
              id="custom-ex-name"
              type="text"
              maxLength={60}
              placeholder="e.g. Chest-Supported Machine Row"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDuplicateWarning(null);
                setDuplicateConfirmed(false);
                setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              className={cn(
                'w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] focus:outline-none',
                fieldErrors.name ? 'border-[#C87533]' : 'border-[#26282C] focus:border-[#C87533]'
              )}
            />
            {fieldErrors.name && (
              <p role="alert" className="text-[0.75rem] text-[#C87533]">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="custom-ex-primary" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
                Primary muscle <span className="text-[#C87533]">*</span>
              </label>
              <select
                id="custom-ex-primary"
                value={primarySelect}
                onChange={(e) => {
                  setPrimarySelect(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, primaryMuscle: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.primaryMuscle)}
                className={cn(
                  'w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] text-[#F2F2F0] focus:outline-none',
                  fieldErrors.primaryMuscle ? 'border-[#C87533]' : 'border-[#26282C] focus:border-[#C87533]'
                )}
              >
                {PRIMARY_MUSCLE_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="Other">Other (custom)</option>
              </select>
              {primarySelect === 'Other' && (
                <input
                  type="text"
                  maxLength={40}
                  placeholder="Enter muscle group"
                  aria-label="Custom primary muscle"
                  value={customPrimary}
                  onChange={(e) => {
                    setCustomPrimary(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, primaryMuscle: undefined }));
                  }}
                  className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] mt-1.5"
                />
              )}
              {fieldErrors.primaryMuscle && (
                <p role="alert" className="text-[0.75rem] text-[#C87533]">
                  {fieldErrors.primaryMuscle}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-ex-equipment" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
                Equipment <span className="text-[#C87533]">*</span>
              </label>
              <select
                id="custom-ex-equipment"
                value={equipmentSelect}
                onChange={(e) => {
                  setEquipmentSelect(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, equipment: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.equipment)}
                className={cn(
                  'w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] text-[#F2F2F0] focus:outline-none',
                  fieldErrors.equipment ? 'border-[#C87533]' : 'border-[#26282C] focus:border-[#C87533]'
                )}
              >
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
                  </option>
                ))}
                <option value="Other">Other (custom)</option>
              </select>
              {equipmentSelect === 'Other' && (
                <input
                  type="text"
                  maxLength={40}
                  placeholder="Enter equipment"
                  aria-label="Custom equipment"
                  value={customEquipment}
                  onChange={(e) => {
                    setCustomEquipment(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, equipment: undefined }));
                  }}
                  className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] mt-1.5"
                />
              )}
              {fieldErrors.equipment && (
                <p role="alert" className="text-[0.75rem] text-[#C87533]">
                  {fieldErrors.equipment}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="custom-ex-category" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
                Library category
              </label>
              <select
                id="custom-ex-category"
                value={category}
                onChange={(e) => {
                  setCategoryTouched(true);
                  setCategory(e.target.value);
                }}
                className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-ex-type" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
                Training style
              </label>
              <select
                id="custom-ex-type"
                value={workoutType}
                onChange={(e) => setWorkoutType(e.target.value as WorkoutType)}
                className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
              >
                <option value="Mechanical Tension">Mechanical Tension</option>
                <option value="Metabolic Stress">Metabolic Stress</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-ex-secondary" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
              Secondary muscles (optional, comma-separated)
            </label>
            <input
              id="custom-ex-secondary"
              type="text"
              maxLength={120}
              placeholder="e.g. Rear Delts, Biceps"
              value={secondaryText}
              onChange={(e) => setSecondaryText(e.target.value)}
              className="w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-ex-instructions" className="text-[0.8125rem] font-medium text-[#B5B5B5] block">
              Instructions (optional, one step per line)
            </label>
            <textarea
              id="custom-ex-instructions"
              rows={3}
              maxLength={800}
              placeholder="Set chest pad height&#10;Pull elbows toward hips&#10;Control the return"
              value={instructionsText}
              onChange={(e) => setInstructionsText(e.target.value)}
              className="w-full p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#B5B5B5] resize-none"
            />
          </div>

          {duplicateWarning && (
            <div
              role="alert"
              className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex items-start gap-2.5 text-[0.8125rem] text-[#C87533]"
            >
              <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2 flex-1">
                <p>{duplicateWarning}</p>
                <button
                  type="button"
                  onClick={() => setDuplicateConfirmed(true)}
                  className={cn(
                    'h-[32px] px-3 rounded-full border text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center',
                    UI_TOKENS.hitY,
                    duplicateConfirmed
                      ? 'bg-[#C87533] border-[#C87533] text-white'
                      : 'bg-[#17181A] border-[#C87533] text-[#C87533]'
                  )}
                >
                  {duplicateConfirmed ? 'Confirmed — tap Save below' : 'Allow duplicate name'}
                </button>
              </div>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] text-[0.8125rem] text-[#C87533]"
            >
              {saveError}
            </div>
          )}

          </div>

          <div className={cn(UI_TOKENS.sheetFooter, 'grid grid-cols-2 gap-3')}>
            <button
              type="button"
              onClick={onClose}
              className="h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] focus:outline-none focus:border-[#C87533]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-[48px] rounded-[12px] bg-[#C87533] text-white text-[0.9375rem] font-semibold disabled:opacity-40 focus:outline-none"
            >
              {isSaving ? 'Saving...' : editingExercise ? 'Save changes' : 'Save exercise'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
};
