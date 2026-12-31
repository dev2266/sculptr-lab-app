import React, { useState, useEffect, useRef } from 'react';
import { EXERCISE_MEDIA, getExerciseMediaBadge } from '../lib/exerciseMedia';
import { getAllExercises } from '../lib/customExercises';
import { getCanonicalCategoryRank } from '../lib/exercises';
import { useTimer } from '../contexts/TimerContext';
import { Search, ChevronRight, Camera, Trash2, Loader2, Plus, Pencil, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import { EXERCISE_UI, UnifiedExerciseDetailModal } from './ExerciseDetailView';
import { CustomExerciseModal } from './CustomExerciseModal';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import { Exercise } from '../types';
import { haptics } from '../lib/haptics';
import { dbService } from '../lib/db';
import { UI_TOKENS } from '../lib/uiTokens';
import { Reveal } from './Reveal';
import { ScrollFadeStrip } from './ScrollFadeStrip';

interface LibraryTabProps {
  selectedExerciseId?: string | null;
  onSelectExerciseId?: (id: string | null) => void;
}

export const LibraryTab: React.FC<LibraryTabProps> = ({
  selectedExerciseId = null,
  onSelectExerciseId,
}) => {
  const [search, setSearch] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(() =>
    selectedExerciseId ? getAllExercises().find((e) => e.id === selectedExerciseId) || null : null
  );
  const { startTimer } = useTimer();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>(() => getAllExercises());
  const [categoryAssets, setCategoryAssets] = useState<Record<string, { customAnatomyImage?: string }>>({});
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTarget, setUploadTarget] = useState<'exercise' | 'category' | null>(null);

  const [showCustomModal, setShowCustomModal] = useState(false);
  const [editingCustom, setEditingCustom] = useState<Exercise | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ exercise: Exercise; workoutCount: number } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        if (uploadTarget === 'exercise' && selectedExercise) {
          await dbService.saveCustomAsset(selectedExercise.id, { customAnatomyImage: base64 });
        } else if (uploadTarget === 'category' && activeCategory && activeCategory !== '__custom__') {
          await dbService.saveCustomAsset(`category:${activeCategory}`, { customAnatomyImage: base64 });
        }
        haptics.medium();
        await loadLibraryData();
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (e) {
      console.error('File upload failed', e);
      setIsUploading(false);
    }
  };

  const triggerUpload = (target: 'exercise' | 'category') => {
    setUploadTarget(target);
    fileInputRef.current?.click();
  };

  const loadLibraryData = async (preferredSelectedId?: string) => {
    const [customAssets, customList] = await Promise.all([
      dbService.getAllCustomAssets(),
      dbService.getCustomExercises(),
    ]);
    const catAssets: Record<string, { customAnatomyImage?: string }> = {};
    const exAssets: Record<string, { customAnatomyImage?: string }> = {};

    Object.entries(customAssets).forEach(([id, asset]) => {
      if (id.startsWith('category:')) {
        catAssets[id.replace('category:', '')] = asset;
      } else {
        exAssets[id] = asset;
      }
    });

    setCategoryAssets(catAssets);

    const merged = getAllExercises(customList).map((ex) => ({
      ...ex,
      customAnatomyImage: exAssets[ex.id]?.customAnatomyImage || ex.customAnatomyImage,
    }));
    setExercises(merged);

    const targetId = preferredSelectedId ?? selectedExerciseId ?? selectedExercise?.id;
    if (targetId) {
      const updated = merged.find((e) => e.id === targetId) || null;
      setSelectedExercise(updated);
    }
  };

  useEffect(() => {
    loadLibraryData(selectedExerciseId ?? undefined);
    const onDataChanged = () => {
      loadLibraryData(selectedExerciseId ?? undefined);
    };
    window.addEventListener('sculptr-data-changed', onDataChanged);
    return () => window.removeEventListener('sculptr-data-changed', onDataChanged);
  }, []);

  useEffect(() => {
    if (!selectedExerciseId) {
      setSelectedExercise(null);
      return;
    }
    const found = exercises.find((e) => e.id === selectedExerciseId) || null;
    if (found) {
      setSelectedExercise(found);
    }
  }, [selectedExerciseId, exercises]);

  const handleDeleteImage = async () => {
    if (!selectedExercise) return;
    await dbService.saveCustomAsset(selectedExercise.id, { customAnatomyImage: undefined });
    haptics.light();
    loadLibraryData();
  };

  const handleDeleteCategoryImage = async () => {
    if (!activeCategory || activeCategory === '__custom__') return;
    await dbService.saveCustomAsset(`category:${activeCategory}`, { customAnatomyImage: undefined });
    haptics.light();
    loadLibraryData();
  };

  const requestDeleteCustom = async (exercise: Exercise) => {
    const workouts = await dbService.getWorkouts();
    const workoutCount = workouts.filter((w) =>
      w.exercises.some((e) => e.exerciseId === exercise.id)
    ).length;
    setDeleteTarget({ exercise, workoutCount });
  };

  const confirmDeleteCustom = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await dbService.deleteCustomExercise(deleteTarget.exercise.id);
      haptics.medium();
      if (selectedExercise?.id === deleteTarget.exercise.id) {
        setSelectedExercise(null);
        onSelectExerciseId?.(null);
      }
      setDeleteTarget(null);
      await loadLibraryData();
    } finally {
      setIsDeleting(false);
    }
  };

  const customCount = exercises.filter((e) => e.isCustom).length;

  const categories = Array.from(new Set(exercises.map((e) => e.category))) as string[];
  categories.sort((a, b) => {
    const rankDiff = getCanonicalCategoryRank(a) - getCanonicalCategoryRank(b);
    if (rankDiff !== 0) return rankDiff;
    return a.localeCompare(b);
  });

  const filtered = exercises.filter((e) => {
    const searchLower = search.toLowerCase().trim();
    const matchesSearch =
      !searchLower ||
      e.name.toLowerCase().includes(searchLower) ||
      e.category.toLowerCase().includes(searchLower) ||
      e.equipment.toLowerCase().includes(searchLower) ||
      e.primaryMuscles?.some((m) => m.toLowerCase().includes(searchLower)) ||
      e.secondaryMuscles?.some((m) => m.toLowerCase().includes(searchLower)) ||
      e.keywords?.some((k) => k.toLowerCase().includes(searchLower)) ||
      e.tags?.some((t) => t.toLowerCase().includes(searchLower)) ||
      e.synonyms?.some((s) => s.toLowerCase().includes(searchLower));
    const matchesCategory =
      activeCategory === '__custom__'
        ? Boolean(e.isCustom)
        : activeCategory
        ? e.category === activeCategory
        : true;
    return matchesSearch && matchesCategory;
  });

  const getCategoryMuscles = (category: string) => {
    switch (category) {
      case 'Chest': return ['Chest'];
      case 'Back': return ['Lats', 'Upper back'];
      case 'Shoulders': return ['Front delts', 'Lateral delts', 'Rear delts'];
      case 'Legs': return ['Quads', 'Hamstrings', 'Calves'];
      case 'Arms': return ['Biceps', 'Triceps'];
      case 'Core': return ['Abs', 'Obliques'];
      case 'Warmup': return ['Full body'];
      default: return [];
    }
  };

  const hasActiveFilter = search.trim() !== '' || activeCategory !== null;
  const activeCategoryCount =
    activeCategory && activeCategory !== '__custom__'
      ? exercises.filter((e) => e.category === activeCategory).length
      : 0;

  return (
    <div className="w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto bg-[#0E0F10] px-4 md:px-6 pt-2 pb-[calc(164px+env(safe-area-inset-bottom))] flex flex-col gap-2.5 no-scrollbar">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="text-[16px] hidden" />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-normal text-[#B5B5B5] truncate tabular-nums">
            {hasActiveFilter
              ? `${filtered.length} of ${exercises.length} exercises`
              : `${exercises.length} exercises${customCount > 0 ? ` · ${customCount} custom` : ''}`}
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#B5B5B5]" size={16} aria-hidden="true" />
          <input
            type="text"
            aria-label="Search exercises"
            placeholder="Search exercises"
            value={search}
            onChange={(e) => {
              const sanitized = e.target.value.replace(/[<>"{}$]/g, '').substring(0, 100);
              setSearch(sanitized);
            }}
            className="w-full h-[48px] min-h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] pl-10 pr-4 focus:outline-none focus:border-[#C87533] text-[15px] text-[#F2F2F0] placeholder:text-[#B5B5B5]"
          />
        </div>

        <ScrollFadeStrip scrollerClassName="flex gap-2 px-0 py-0.5 scroll-smooth snap-x">
          <button
            type="button"
            onClick={() => { haptics.light(); setActiveCategory(null); }}
            className={cn(
              'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-medium border transition-colors flex items-center justify-center snap-start',
              !activeCategory
                ? 'bg-[#C87533] text-[#0E0F10] font-semibold border-[#C87533]'
                : 'bg-[#17181A] text-[#B5B5B5] border-[#26282C] hover:text-[#F2F2F0]'
            )}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => { haptics.light(); setActiveCategory('__custom__'); }}
            className={cn(
              'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-medium border transition-colors flex items-center justify-center snap-start',
              activeCategory === '__custom__'
                ? 'bg-[#C87533] text-[#0E0F10] font-semibold border-[#C87533]'
                : 'bg-[#17181A] text-[#B5B5B5] border-[#26282C] hover:text-[#F2F2F0]'
            )}
          >
            Custom{customCount > 0 ? ` (${customCount})` : ''}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => { haptics.light(); setActiveCategory(cat); }}
              className={cn(
                'shrink-0 whitespace-nowrap min-h-[44px] h-[44px] px-3.5 rounded-full text-[13px] font-medium border transition-colors flex items-center justify-center snap-start',
                activeCategory === cat
                  ? 'bg-[#C87533] text-[#0E0F10] font-semibold border-[#C87533]'
                  : 'bg-[#17181A] text-[#B5B5B5] border-[#26282C] hover:text-[#F2F2F0]'
              )}
            >
              {cat}
            </button>
          ))}
        </ScrollFadeStrip>
      </div>

      {!selectedExercise && activeCategory && activeCategory !== '__custom__' && (
        <div className="relative w-full h-[100px] max-h-[112px] md:h-[144px] md:max-h-[160px] rounded-[16px] overflow-hidden border border-[#26282C] bg-[#17181A] shrink-0">
          {categoryAssets[activeCategory]?.customAnatomyImage ? (
            <>
              <img
                src={categoryAssets[activeCategory].customAnatomyImage}
                alt={`${activeCategory} overview`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
              <div className="absolute inset-x-4 bottom-3 pr-24 min-w-0 pointer-events-none">
                <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate tabular-nums">
                  {activeCategory} · {activeCategoryCount} {activeCategoryCount === 1 ? 'exercise' : 'exercises'}
                </div>
                <div className="mt-0.5 text-[0.75rem] text-[#D4D4D8] truncate">
                  {getCategoryMuscles(activeCategory).join(' · ') || 'Category overview'}
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col justify-center px-4 pr-24 bg-[#17181A]">
              <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate tabular-nums">
                {activeCategory} · {activeCategoryCount} {activeCategoryCount === 1 ? 'exercise' : 'exercises'}
              </div>
              <div className="mt-1 text-[0.8125rem] text-[#B5B5B5] truncate">
                {getCategoryMuscles(activeCategory).join(' · ') || 'Category overview'}
              </div>
            </div>
          )}

          <div className="absolute top-1/2 -translate-y-1/2 right-2.5 flex items-center gap-2 z-10">
            <button
              type="button"
              onClick={() => triggerUpload('category')}
              disabled={isUploading}
              className={cn(UI_TOKENS.glassIconBtn, 'min-h-[44px] min-w-[44px]')}
              aria-label="Upload category image"
            >
              {isUploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
            </button>
            {categoryAssets[activeCategory]?.customAnatomyImage && (
              <button
                type="button"
                onClick={handleDeleteCategoryImage}
                className={cn(UI_TOKENS.glassIconBtn, 'min-h-[44px] min-w-[44px] text-[#C87533] border-[#C87533]/60')}
                aria-label="Remove category image"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 text-center space-y-2.5">
          <div className="space-y-1">
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">
              {activeCategory === '__custom__' && customCount === 0
                ? 'No custom exercises yet'
                : 'No exercises match your search'}
            </p>
            <p className="text-[0.8125rem] text-[#B5B5B5]">
              {activeCategory === '__custom__' && customCount === 0
                ? 'Create your own movements with custom muscle targets and equipment.'
                : 'Try clearing your search or switching category.'}
            </p>
          </div>
          {activeCategory === '__custom__' && customCount === 0 && (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setEditingCustom(null);
                setShowCustomModal(true);
              }}
              className="w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold"
            >
              Create custom exercise
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden lg:grid lg:grid-cols-2 lg:divide-y-0 lg:gap-4 lg:bg-transparent lg:border-0 lg:overflow-visible">
          {filtered.map((exercise, idx) => {
            const thumbSrc = exercise.customAnatomyImage || EXERCISE_MEDIA[exercise.id]?.muscleImage;
            const mediaBadge = getExerciseMediaBadge(exercise.id);
            const metaLine = exercise.isCustom
              ? `${exercise.category} · ${exercise.primaryMuscles?.[0] || 'Custom'} · ${exercise.equipment}`
              : `${exercise.category}${exercise.muscleHeads && exercise.muscleHeads.length > 0 ? ` · ${exercise.muscleHeads.join(', ')}` : ''}`;
            return (
              <Reveal key={exercise.id} index={idx}>
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  setSelectedExercise(exercise);
                  onSelectExerciseId?.(exercise.id);
                }}
                className="w-full min-h-[76px] py-2.5 px-4 flex items-center justify-between gap-3 text-left hover:bg-[#0E0F10]/60 transition-colors rounded-[16px] lg:bg-[#17181A] lg:border lg:border-[#26282C]"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <ExerciseThumbnail exercise={exercise} src={thumbSrc} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[15px] font-medium text-[#F2F2F0] leading-tight truncate">
                        {exercise.name}
                      </span>
                      {exercise.isCustom && (
                        <span className="px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[12px] font-semibold text-[#C87533] shrink-0">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] text-[#B5B5B5] leading-tight mt-0.5 truncate">
                      {metaLine}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full border text-[12px] font-semibold leading-tight shrink-0',
                      mediaBadge === 'Video'
                        ? 'bg-[#C87533]/15 border-[#C87533]/50 text-[#C87533]'
                        : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5]'
                    )}
                  >
                    {mediaBadge}
                  </span>
                  <ChevronRight className="text-[#B5B5B5] shrink-0" size={18} aria-hidden="true" />
                </div>
              </button>
              </Reveal>
            );
          })}
        </div>
      )}

      {selectedExercise && (
        <UnifiedExerciseDetailModal
          exercise={selectedExercise}
          onClose={() => {
            haptics.light();
            setSelectedExercise(null);
            onSelectExerciseId?.(null);
          }}
          customMuscleImage={
            selectedExercise.id !== 'lateral-raise'
              ? selectedExercise.customAnatomyImage
              : undefined
          }
          onStartRest={(sec) => {
            haptics.medium();
            startTimer(sec, selectedExercise.name);
          }}
          rightSlot={
            <div className="flex items-center gap-1.5">
              {selectedExercise.isCustom && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setEditingCustom(selectedExercise);
                      setShowCustomModal(true);
                    }}
                    aria-label={`Edit ${selectedExercise.name}`}
                    className={cn(
                      'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#F2F2F0] hover:text-white active:scale-[0.98] transition-transform',
                      EXERCISE_UI.focusRing
                    )}
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDeleteCustom(selectedExercise)}
                    aria-label={`Delete ${selectedExercise.name}`}
                    className={cn(
                      'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#C87533] active:scale-[0.98] transition-transform',
                      EXERCISE_UI.focusRing
                    )}
                  >
                    <Trash2 size={18} />
                  </button>
                </>
              )}
              {selectedExercise.id !== 'lateral-raise' && (
                <>
                  <button
                    type="button"
                    onClick={() => triggerUpload('exercise')}
                    disabled={isUploading}
                    aria-label="Upload custom anatomy image"
                    className={cn(
                      'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#F2F2F0] hover:text-white active:scale-[0.98] transition-transform disabled:opacity-40',
                      EXERCISE_UI.focusRing
                    )}
                  >
                    {isUploading ? <Loader2 className="animate-spin motion-reduce:animate-none" size={18} /> : <Camera size={18} />}
                  </button>
                  {selectedExercise.customAnatomyImage && (
                    <button
                      type="button"
                      onClick={handleDeleteImage}
                      aria-label="Remove custom anatomy image"
                      className={cn(
                        'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full bg-black/40 border border-white/15 backdrop-blur-md flex items-center justify-center text-[#C87533] active:scale-[0.98] transition-transform',
                        EXERCISE_UI.focusRing
                      )}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </>
              )}
            </div>
          }
        />
      )}

      {showCustomModal && (
        <CustomExerciseModal
          existingExercises={exercises}
          editingExercise={editingCustom}
          onClose={() => {
            setShowCustomModal(false);
            setEditingCustom(null);
          }}
          onSaved={async (saved) => {
            setShowCustomModal(false);
            setEditingCustom(null);
            await loadLibraryData(selectedExercise?.id === saved.id ? saved.id : undefined);
          }}
        />
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm custom exercise deletion"
          className="fixed inset-0 z-[550] bg-black/80 flex items-center justify-center p-4 animate-backdrop-fade"
        >
          <div className="w-full max-w-sm bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-3 animate-sheet-slide-up">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0E0F10] border border-[#C87533]/60 flex items-center justify-center text-[#C87533] shrink-0">
                <AlertTriangle size={20} aria-hidden="true" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-[1.0625rem] font-semibold text-[#F2F2F0]">
                  Delete “{deleteTarget.exercise.name}”?
                </h2>
                <p className="text-[0.8125rem] text-[#B5B5B5]">
                  {deleteTarget.workoutCount > 0
                    ? `Used in ${deleteTarget.workoutCount} logged ${deleteTarget.workoutCount === 1 ? 'workout' : 'workouts'}. Your past workout logs will keep the exercise name.`
                    : 'This removes the exercise from your custom library.'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteCustom}
                disabled={isDeleting}
                className="h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {!selectedExercise && !showCustomModal && !deleteTarget && (
        <div className={UI_TOKENS.navBottomBar}>
          <div className="w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setEditingCustom(null);
                setShowCustomModal(true);
              }}
              className="w-full h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[15px] font-semibold flex items-center justify-center gap-1.5 focus:outline-none active:scale-[0.98] transition-transform duration-120 ease-out"
            >
              <Plus size={16} aria-hidden="true" />
              <span>New custom</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

