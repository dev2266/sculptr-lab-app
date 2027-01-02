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
    <div className={cn(UI_TOKENS.pageShell, UI_TOKENS.bottomPadFab, 'no-scrollbar')}>
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="text-[16px] hidden" />

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-normal text-[#AEB4BD] truncate tabular-nums">
            {hasActiveFilter
              ? `${filtered.length} of ${exercises.length} exercises`
              : `${exercises.length} exercises${customCount > 0 ? ` · ${customCount} custom` : ''}`}
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#AEB4BD] z-10 pointer-events-none" size={16} aria-hidden="true" />
          <input
            type="text"
            aria-label="Search exercises"
            placeholder="Search exercises"
            value={search}
            onChange={(e) => {
              const sanitized = e.target.value.replace(/[<>"{}$]/g, '').substring(0, 100);
              setSearch(sanitized);
            }}
            className="w-full h-[48px] min-h-[48px] rounded-[14px] glass-input pl-10 pr-4 focus:outline-none text-[15px] text-[#F2F2F0] placeholder:text-[#AEB4BD]"
          />
        </div>

        <ScrollFadeStrip scrollerClassName="flex items-center gap-2 px-0 py-1 scroll-smooth snap-x">
          <button
            type="button"
            onClick={() => { haptics.light(); setActiveCategory(null); }}
            className={cn(
              'shrink-0 whitespace-nowrap h-[36px] min-h-[36px] sm:h-[44px] sm:min-h-[44px] px-4 rounded-full text-[13px] font-medium inline-flex items-center justify-center snap-start glass-press cursor-pointer',
              UI_TOKENS.hitY,
              !activeCategory
                ? 'glass-primary-cta rounded-full font-semibold !text-[#0E0F10]'
                : 'glass-chip text-[#C9CED6] hover:text-[#F2F2F0]'
            )}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => { haptics.light(); setActiveCategory('__custom__'); }}
            className={cn(
              'shrink-0 whitespace-nowrap h-[36px] min-h-[36px] sm:h-[44px] sm:min-h-[44px] px-3.5 rounded-full text-[13px] font-medium inline-flex items-center justify-center snap-start glass-press cursor-pointer',
              UI_TOKENS.hitY,
              activeCategory === '__custom__'
                ? 'glass-primary-cta rounded-full font-semibold !text-[#0E0F10]'
                : 'glass-chip text-[#C9CED6] hover:text-[#F2F2F0]'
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
                'shrink-0 whitespace-nowrap h-[36px] min-h-[36px] sm:h-[44px] sm:min-h-[44px] px-3.5 rounded-full text-[13px] font-medium inline-flex items-center justify-center snap-start glass-press cursor-pointer',
                UI_TOKENS.hitY,
                activeCategory === cat
                  ? 'glass-primary-cta rounded-full font-semibold !text-[#0E0F10]'
                  : 'glass-chip text-[#C9CED6] hover:text-[#F2F2F0]'
              )}
            >
              {cat}
            </button>
          ))}
        </ScrollFadeStrip>
      </div>

      {!selectedExercise && activeCategory && activeCategory !== '__custom__' && (
        <div className="relative w-full h-[100px] max-h-[112px] md:h-[144px] md:max-h-[160px] glass-card overflow-hidden shrink-0">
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
            <div className="w-full h-full flex flex-col justify-center px-4 pr-24">
              <div className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate tabular-nums">
                {activeCategory} · {activeCategoryCount} {activeCategoryCount === 1 ? 'exercise' : 'exercises'}
              </div>
              <div className="mt-1 text-[0.8125rem] text-[#AEB4BD] truncate">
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
                className={cn(UI_TOKENS.glassIconBtn, 'min-h-[44px] min-w-[44px] text-[#E8964F] border-[#C87533]/60')}
                aria-label="Remove category image"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className={cn(UI_TOKENS.card, 'p-5 flex flex-col items-center text-center gap-3')}>
          <div className="w-10 h-10 rounded-[14px] glass-lite flex items-center justify-center">
            {activeCategory === '__custom__' && customCount === 0 ? (
              <Plus size={18} className="text-[#E8964F]" aria-hidden="true" />
            ) : (
              <Search size={18} className="text-[#AEB4BD]" aria-hidden="true" />
            )}
          </div>
          <p className="text-[14px] text-[#C9CED6] max-w-xs">
            {activeCategory === '__custom__' && customCount === 0
              ? 'No custom exercises yet. Create your own movements with custom targets.'
              : 'No exercises match your current search or category filter.'}
          </p>
          {activeCategory === '__custom__' && customCount === 0 ? (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setEditingCustom(null);
                setShowCustomModal(true);
              }}
              className={cn(UI_TOKENS.primaryBtn, 'px-5')}
            >
              Create custom exercise
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setSearch('');
                setActiveCategory(null);
              }}
              className={cn(UI_TOKENS.secondaryBtnNested, 'px-5')}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 items-stretch">
          {filtered.map((exercise, idx) => {
            const thumbSrc = exercise.customAnatomyImage || EXERCISE_MEDIA[exercise.id]?.muscleImage;
            const mediaBadge = getExerciseMediaBadge(exercise.id);
            const muscleTag = exercise.isCustom
              ? exercise.primaryMuscles?.[0] || exercise.category
              : exercise.muscleHeads?.[0] || exercise.category;
            return (
              <Reveal key={exercise.id} index={idx} className="h-full">
                <button
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    setSelectedExercise(exercise);
                    onSelectExerciseId?.(exercise.id);
                  }}
                  className={cn(
                    UI_TOKENS.cardLite,
                    'w-full h-full min-h-[76px] p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] glass-press transition-colors cursor-pointer'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <ExerciseThumbnail exercise={exercise} src={thumbSrc} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[15px] font-semibold text-[#F2F2F0] leading-snug line-clamp-2">
                          {exercise.name}
                        </span>
                        {exercise.isCustom && (
                          <span className="px-2 py-0.5 rounded-full glass-chip text-[11px] font-semibold text-[#E8964F] shrink-0">
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center h-[24px] px-2 rounded-full bg-white/[0.06] border border-white/[0.12] text-[11px] font-medium text-[#C9CED6] whitespace-nowrap">
                          {muscleTag}
                        </span>
                        <span
                          className={cn(
                            'h-[24px] px-2 rounded-full border text-[11px] font-semibold inline-flex items-center shrink-0',
                            mediaBadge === 'Video'
                              ? 'bg-[#C87533]/18 border-[#C87533]/50 text-[#E8964F]'
                              : 'bg-white/[0.06] border-white/[0.14] text-[#AEB4BD]'
                          )}
                        >
                          {mediaBadge}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="text-[#AEB4BD] shrink-0" size={18} aria-hidden="true" />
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
                    className={cn(UI_TOKENS.glassIconBtn, EXERCISE_UI.focusRing)}
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDeleteCustom(selectedExercise)}
                    aria-label={`Delete ${selectedExercise.name}`}
                    className={cn(UI_TOKENS.glassIconBtn, 'text-[#E8964F]', EXERCISE_UI.focusRing)}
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
                    className={cn(UI_TOKENS.glassIconBtn, EXERCISE_UI.focusRing)}
                  >
                    {isUploading ? <Loader2 className="animate-spin motion-reduce:animate-none" size={18} /> : <Camera size={18} />}
                  </button>
                  {selectedExercise.customAnatomyImage && (
                    <button
                      type="button"
                      onClick={handleDeleteImage}
                      aria-label="Remove custom anatomy image"
                      className={cn(UI_TOKENS.glassIconBtn, 'text-[#E8964F]', EXERCISE_UI.focusRing)}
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
          <div className="w-full max-w-sm glass-strong rounded-[24px] p-4 space-y-3 animate-sheet-slide-up">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full glass-lite border-[#C87533]/60 flex items-center justify-center text-[#E8964F] shrink-0">
                <AlertTriangle size={20} aria-hidden="true" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-[1.0625rem] font-semibold text-[#F2F2F0]">
                  Delete “{deleteTarget.exercise.name}”?
                </h2>
                <p className="text-[0.8125rem] text-[#AEB4BD]">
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
                className="h-[48px] rounded-[16px] glass-lite glass-press text-[0.9375rem] font-medium text-[#F2F2F0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteCustom}
                disabled={isDeleting}
                className="h-[48px] glass-primary-cta glass-press text-[0.9375rem] font-semibold disabled:opacity-40 cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {!selectedExercise && !showCustomModal && !deleteTarget && (
        <div className="fixed right-4 md:right-6 lg:right-[max(24px,calc((100vw-1180px)/2+24px))] bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px)+14px)] z-40 pointer-events-none">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setEditingCustom(null);
              setShowCustomModal(true);
            }}
            className="pointer-events-auto h-[52px] px-5 rounded-full glass-primary-cta glass-press text-[15px] font-semibold inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] focus:outline-none cursor-pointer"
          >
            <Plus size={18} aria-hidden="true" />
            <span>New custom</span>
          </button>
        </div>
      )}
    </div>
  );
};

