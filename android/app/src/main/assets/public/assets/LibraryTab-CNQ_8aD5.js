import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { E as EXERCISE_MEDIA } from "./exerciseMedia-D8wlgDii.js";
import { j as useTimer, l as getAllExercises, f as cn, h as haptics, R as Reveal, U as UI_TOKENS, d as dbService } from "./index-Cv-0MUm5.js";
import { U as UnifiedExerciseDetailModal, E as EXERCISE_UI } from "./ExerciseDetailView-BRVQm182.js";
import { C as CustomExerciseModal } from "./CustomExerciseModal-B5hvAMf8.js";
import { p as Search, K as LoaderCircle, x as Camera, o as Trash2, D as Dumbbell, m as ChevronRight, n as Pencil, T as TriangleAlert, l as Plus } from "./vendor-icons-VTX4UHP2.js";
import "./vendor-capacitor-ashYXjaP.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-motion-GsQo6U4H.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
import "./analyticsService-CE-hAo9s.js";
import "./MetricSourceSheet-CSqP6lI5.js";
import "./vendor-charts-DTtWzPml.js";
const LibraryTab = () => {
  var _a, _b;
  const [search, setSearch] = reactExports.useState("");
  const [selectedExercise, setSelectedExercise] = reactExports.useState(null);
  const { startTimer } = useTimer();
  const [activeCategory, setActiveCategory] = reactExports.useState(null);
  const [exercises, setExercises] = reactExports.useState(() => getAllExercises());
  const [categoryAssets, setCategoryAssets] = reactExports.useState({});
  const [isUploading, setIsUploading] = reactExports.useState(false);
  const fileInputRef = reactExports.useRef(null);
  const [uploadTarget, setUploadTarget] = reactExports.useState(null);
  const [showCustomModal, setShowCustomModal] = reactExports.useState(false);
  const [editingCustom, setEditingCustom] = reactExports.useState(null);
  const [deleteTarget, setDeleteTarget] = reactExports.useState(null);
  const [isDeleting, setIsDeleting] = reactExports.useState(false);
  const handleFileChange = async (event) => {
    var _a2;
    const file = (_a2 = event.target.files) == null ? void 0 : _a2[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result;
        if (uploadTarget === "exercise" && selectedExercise) {
          await dbService.saveCustomAsset(selectedExercise.id, { customAnatomyImage: base64 });
        } else if (uploadTarget === "category" && activeCategory && activeCategory !== "__custom__") {
          await dbService.saveCustomAsset(`category:${activeCategory}`, { customAnatomyImage: base64 });
        }
        haptics.medium();
        await loadLibraryData();
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (e) {
      console.error("File upload failed", e);
      setIsUploading(false);
    }
  };
  const triggerUpload = (target) => {
    var _a2;
    setUploadTarget(target);
    (_a2 = fileInputRef.current) == null ? void 0 : _a2.click();
  };
  const loadLibraryData = async (preferredSelectedId) => {
    const [customAssets, customList] = await Promise.all([
      dbService.getAllCustomAssets(),
      dbService.getCustomExercises()
    ]);
    const catAssets = {};
    const exAssets = {};
    Object.entries(customAssets).forEach(([id, asset]) => {
      if (id.startsWith("category:")) {
        catAssets[id.replace("category:", "")] = asset;
      } else {
        exAssets[id] = asset;
      }
    });
    setCategoryAssets(catAssets);
    const merged = getAllExercises(customList).map((ex) => {
      var _a2;
      return {
        ...ex,
        customAnatomyImage: ((_a2 = exAssets[ex.id]) == null ? void 0 : _a2.customAnatomyImage) || ex.customAnatomyImage
      };
    });
    setExercises(merged);
    const targetId = preferredSelectedId ?? (selectedExercise == null ? void 0 : selectedExercise.id);
    if (targetId) {
      const updated = merged.find((e) => e.id === targetId) || null;
      setSelectedExercise(updated);
    }
  };
  reactExports.useEffect(() => {
    loadLibraryData();
    const onDataChanged = () => {
      loadLibraryData();
    };
    window.addEventListener("sculptr-data-changed", onDataChanged);
    return () => window.removeEventListener("sculptr-data-changed", onDataChanged);
  }, []);
  const handleDeleteImage = async () => {
    if (!selectedExercise) return;
    await dbService.saveCustomAsset(selectedExercise.id, { customAnatomyImage: void 0 });
    haptics.light();
    loadLibraryData();
  };
  const handleDeleteCategoryImage = async () => {
    if (!activeCategory || activeCategory === "__custom__") return;
    await dbService.saveCustomAsset(`category:${activeCategory}`, { customAnatomyImage: void 0 });
    haptics.light();
    loadLibraryData();
  };
  const requestDeleteCustom = async (exercise) => {
    const workouts = await dbService.getWorkouts();
    const workoutCount = workouts.filter(
      (w) => w.exercises.some((e) => e.exerciseId === exercise.id)
    ).length;
    setDeleteTarget({ exercise, workoutCount });
  };
  const confirmDeleteCustom = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await dbService.deleteCustomExercise(deleteTarget.exercise.id);
      haptics.medium();
      if ((selectedExercise == null ? void 0 : selectedExercise.id) === deleteTarget.exercise.id) {
        setSelectedExercise(null);
      }
      setDeleteTarget(null);
      await loadLibraryData();
    } finally {
      setIsDeleting(false);
    }
  };
  const customCount = exercises.filter((e) => e.isCustom).length;
  const categories = Array.from(new Set(exercises.map((e) => e.category)));
  categories.sort((a, b) => {
    if (a === "Warmup") return -1;
    if (b === "Warmup") return 1;
    return a.localeCompare(b);
  });
  const filtered = exercises.filter((e) => {
    var _a2, _b2, _c, _d, _e;
    const searchLower = search.toLowerCase().trim();
    const matchesSearch = !searchLower || e.name.toLowerCase().includes(searchLower) || e.category.toLowerCase().includes(searchLower) || e.equipment.toLowerCase().includes(searchLower) || ((_a2 = e.primaryMuscles) == null ? void 0 : _a2.some((m) => m.toLowerCase().includes(searchLower))) || ((_b2 = e.secondaryMuscles) == null ? void 0 : _b2.some((m) => m.toLowerCase().includes(searchLower))) || ((_c = e.keywords) == null ? void 0 : _c.some((k) => k.toLowerCase().includes(searchLower))) || ((_d = e.tags) == null ? void 0 : _d.some((t) => t.toLowerCase().includes(searchLower))) || ((_e = e.synonyms) == null ? void 0 : _e.some((s) => s.toLowerCase().includes(searchLower)));
    const matchesCategory = activeCategory === "__custom__" ? Boolean(e.isCustom) : activeCategory ? e.category === activeCategory : true;
    return matchesSearch && matchesCategory;
  });
  const getCategoryMuscles = (category) => {
    switch (category) {
      case "Chest":
        return ["Chest"];
      case "Back":
        return ["Lats", "Upper back"];
      case "Shoulders":
        return ["Front delts", "Lateral delts", "Rear delts"];
      case "Legs":
        return ["Quads", "Hamstrings", "Calves"];
      case "Arms":
        return ["Biceps", "Triceps"];
      case "Core":
        return ["Abs", "Obliques"];
      case "Warmup":
        return ["Full body"];
      default:
        return [];
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-2xl mx-auto bg-[#0E0F10] px-4 pt-2 pb-[68px] flex flex-col gap-3 no-scrollbar", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "file", ref: fileInputRef, onChange: handleFileChange, accept: "image/*", className: "hidden" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-between gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] font-normal text-[#9A9DA3] truncate", children: [
        exercises.length,
        " exercises",
        customCount > 0 ? ` · ${customCount} custom` : ""
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#9A9DA3]", size: 16, "aria-hidden": "true" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "text",
            "aria-label": "Search exercises",
            placeholder: "Search exercises",
            value: search,
            onChange: (e) => {
              const sanitized = e.target.value.replace(/[<>"{}$]/g, "").substring(0, 100);
              setSearch(sanitized);
            },
            className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] pl-10 pr-4 focus:outline-none focus:border-[#C87533] text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3]"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setActiveCategory(null);
            },
            className: cn(
              "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors flex items-center justify-center snap-start",
              UI_TOKENS.hitY,
              !activeCategory ? "bg-[#C87533] text-[#0E0F10] border-[#C87533]" : "bg-[#17181A] text-[#9A9DA3] border-[#26282C] hover:text-[#F2F2F0]"
            ),
            children: "All"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setActiveCategory("__custom__");
            },
            className: cn(
              "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors flex items-center justify-center snap-start",
              UI_TOKENS.hitY,
              activeCategory === "__custom__" ? "bg-[#C87533] text-[#0E0F10] border-[#C87533]" : "bg-[#17181A] text-[#9A9DA3] border-[#26282C] hover:text-[#F2F2F0]"
            ),
            children: [
              "Custom",
              customCount > 0 ? ` (${customCount})` : ""
            ]
          }
        ),
        categories.map((cat) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setActiveCategory(cat);
            },
            className: cn(
              "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-medium border transition-colors flex items-center justify-center snap-start",
              UI_TOKENS.hitY,
              activeCategory === cat ? "bg-[#C87533] text-[#0E0F10] border-[#C87533]" : "bg-[#17181A] text-[#9A9DA3] border-[#26282C] hover:text-[#F2F2F0]"
            ),
            children: cat
          },
          cat
        ))
      ] })
    ] }),
    !selectedExercise && activeCategory && activeCategory !== "__custom__" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative aspect-video w-full rounded-[16px] overflow-hidden border border-[#26282C] bg-[#17181A]", children: [
      ((_a = categoryAssets[activeCategory]) == null ? void 0 : _a.customAnatomyImage) ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        "img",
        {
          src: categoryAssets[activeCategory].customAnatomyImage,
          alt: `${activeCategory} overview`,
          loading: "lazy",
          decoding: "async",
          className: "w-full h-full object-cover",
          referrerPolicy: "no-referrer"
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#17181A]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: activeCategory }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 text-[0.8125rem] text-[#9A9DA3]", children: getCategoryMuscles(activeCategory).join(" · ") || "Category overview" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute top-2.5 right-2.5 flex items-center gap-2 z-10", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => triggerUpload("category"),
            disabled: isUploading,
            className: cn(UI_TOKENS.glassIconBtn, "min-h-[44px] min-w-[44px]"),
            "aria-label": "Upload category image",
            children: isUploading ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "animate-spin", size: 15 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 15 })
          }
        ),
        ((_b = categoryAssets[activeCategory]) == null ? void 0 : _b.customAnatomyImage) && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: handleDeleteCategoryImage,
            className: cn(UI_TOKENS.glassIconBtn, "min-h-[44px] min-w-[44px] text-[#C87533] border-[#C87533]/60"),
            "aria-label": "Remove category image",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 18 })
          }
        )
      ] })
    ] }),
    filtered.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 text-center space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: activeCategory === "__custom__" && customCount === 0 ? "No custom exercises yet" : "No exercises match your search" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: activeCategory === "__custom__" && customCount === 0 ? "Create your own movements with custom muscle targets and equipment." : "Try clearing your search or switching category." })
      ] }),
      activeCategory === "__custom__" && customCount === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setEditingCustom(null);
            setShowCustomModal(true);
          },
          className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold",
          children: "Create custom exercise"
        }
      )
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: filtered.map((exercise, idx) => {
      var _a2, _b2;
      const thumbSrc = exercise.customAnatomyImage || ((_a2 = EXERCISE_MEDIA[exercise.id]) == null ? void 0 : _a2.muscleImage);
      const metaLine = exercise.isCustom ? `${exercise.category} · ${((_b2 = exercise.primaryMuscles) == null ? void 0 : _b2[0]) || "Custom"} · ${exercise.equipment}` : `${exercise.category}${exercise.muscleHeads && exercise.muscleHeads.length > 0 ? ` · ${exercise.muscleHeads.join(", ")}` : ""}`;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { index: idx, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.medium();
            setSelectedExercise(exercise);
          },
          className: "w-full min-h-[56px] max-h-[64px] py-2 px-4 flex items-center justify-between gap-3 text-left hover:bg-[#0E0F10]/60 transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[44px] h-[44px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-hidden shrink-0 flex items-center justify-center", children: thumbSrc ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: thumbSrc, alt: "", className: "w-[44px] h-[44px] object-cover", loading: "lazy", decoding: "async" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 20, className: exercise.isCustom ? "text-[#C87533]" : "text-[#9A9DA3]", "aria-hidden": "true" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: exercise.name }),
                  exercise.isCustom && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533] shrink-0", children: "Custom" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] leading-tight mt-0.5 truncate", children: metaLine })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "text-[#9A9DA3] shrink-0", size: 18, "aria-hidden": "true" })
          ]
        }
      ) }, exercise.id);
    }) }),
    selectedExercise && /* @__PURE__ */ jsxRuntimeExports.jsx(
      UnifiedExerciseDetailModal,
      {
        exercise: selectedExercise,
        onClose: () => {
          haptics.light();
          setSelectedExercise(null);
        },
        customMuscleImage: selectedExercise.id !== "lateral-raise" ? selectedExercise.customAnatomyImage : void 0,
        onStartRest: (sec) => {
          haptics.medium();
          startTimer(sec, selectedExercise.name);
        },
        rightSlot: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
          selectedExercise.isCustom && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  setEditingCustom(selectedExercise);
                  setShowCustomModal(true);
                },
                "aria-label": `Edit ${selectedExercise.name}`,
                className: cn(
                  "w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0]",
                  EXERCISE_UI.focusRing
                ),
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 20 })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => requestDeleteCustom(selectedExercise),
                "aria-label": `Delete ${selectedExercise.name}`,
                className: cn(
                  "w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#C87533]",
                  EXERCISE_UI.focusRing
                ),
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 20 })
              }
            )
          ] }),
          selectedExercise.id !== "lateral-raise" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => triggerUpload("exercise"),
                disabled: isUploading,
                "aria-label": "Upload custom anatomy image",
                className: cn(
                  "w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] disabled:opacity-40",
                  EXERCISE_UI.focusRing
                ),
                children: isUploading ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "animate-spin motion-reduce:animate-none", size: 20 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 20 })
              }
            ),
            selectedExercise.customAnatomyImage && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: handleDeleteImage,
                "aria-label": "Remove custom anatomy image",
                className: cn(
                  "w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#C87533]",
                  EXERCISE_UI.focusRing
                ),
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 20 })
              }
            )
          ] })
        ] })
      }
    ),
    showCustomModal && /* @__PURE__ */ jsxRuntimeExports.jsx(
      CustomExerciseModal,
      {
        existingExercises: exercises,
        editingExercise: editingCustom,
        onClose: () => {
          setShowCustomModal(false);
          setEditingCustom(null);
        },
        onSaved: async (saved) => {
          setShowCustomModal(false);
          setEditingCustom(null);
          await loadLibraryData((selectedExercise == null ? void 0 : selectedExercise.id) === saved.id ? saved.id : void 0);
        }
      }
    ),
    deleteTarget && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "Confirm custom exercise deletion",
        className: "fixed inset-0 z-[550] bg-black/80 flex items-center justify-center p-4 animate-backdrop-fade",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-sm bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-3 animate-sheet-slide-up", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-full bg-[#0E0F10] border border-[#C87533]/60 flex items-center justify-center text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 20, "aria-hidden": "true" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("h2", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: [
                "Delete “",
                deleteTarget.exercise.name,
                "”?"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: deleteTarget.workoutCount > 0 ? `Used in ${deleteTarget.workoutCount} logged ${deleteTarget.workoutCount === 1 ? "workout" : "workouts"}. Your past workout logs will keep the exercise name.` : "This removes the exercise from your custom library." })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setDeleteTarget(null),
                disabled: isDeleting,
                className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: confirmDeleteCustom,
                disabled: isDeleting,
                className: "h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40",
                children: isDeleting ? "Deleting..." : "Delete"
              }
            )
          ] })
        ] })
      }
    ),
    !selectedExercise && !showCustomModal && !deleteTarget && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.navBottomBar, children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full max-w-2xl mx-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => {
          haptics.light();
          setEditingCustom(null);
          setShowCustomModal(true);
        },
        className: "w-full h-[48px] px-4 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center justify-center gap-1.5 focus:outline-none",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, "aria-hidden": "true" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "New custom" })
        ]
      }
    ) }) })
  ] });
};
export {
  LibraryTab
};
