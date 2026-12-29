import { r as reactExports, j as jsxRuntimeExports, b as reactDomExports } from "./vendor-react-BsHdmns0.js";
import { a9 as inferCategoryFromMuscle, U as UI_TOKENS, f as cn, aa as PRIMARY_MUSCLE_OPTIONS, ab as EQUIPMENT_OPTIONS, ac as CATEGORY_OPTIONS, ad as validateCustomExerciseDraft, h as haptics, ae as buildCustomExercise, d as dbService } from "./index-Cv-0MUm5.js";
import { D as Dumbbell, X, T as TriangleAlert } from "./vendor-icons-VTX4UHP2.js";
const CustomExerciseModal = ({
  existingExercises,
  editingExercise,
  onClose,
  onSaved
}) => {
  var _a;
  const initialPrimary = ((_a = editingExercise == null ? void 0 : editingExercise.primaryMuscles) == null ? void 0 : _a[0]) || "Chest";
  const initialIsPresetPrimary = PRIMARY_MUSCLE_OPTIONS.includes(initialPrimary);
  const initialEquip = (editingExercise == null ? void 0 : editingExercise.equipment) || "Barbell";
  const initialIsPresetEquip = EQUIPMENT_OPTIONS.includes(initialEquip);
  const [name, setName] = reactExports.useState((editingExercise == null ? void 0 : editingExercise.name) || "");
  const [primarySelect, setPrimarySelect] = reactExports.useState(
    initialIsPresetPrimary ? initialPrimary : "Other"
  );
  const [customPrimary, setCustomPrimary] = reactExports.useState(
    initialIsPresetPrimary ? "" : initialPrimary
  );
  const [equipmentSelect, setEquipmentSelect] = reactExports.useState(
    initialIsPresetEquip ? initialEquip : "Other"
  );
  const [customEquipment, setCustomEquipment] = reactExports.useState(
    initialIsPresetEquip ? "" : initialEquip
  );
  const [category, setCategory] = reactExports.useState(
    (editingExercise == null ? void 0 : editingExercise.category) || inferCategoryFromMuscle(initialPrimary)
  );
  const [categoryTouched, setCategoryTouched] = reactExports.useState(Boolean(editingExercise));
  const [workoutType, setWorkoutType] = reactExports.useState(
    (editingExercise == null ? void 0 : editingExercise.type) || "Mechanical Tension"
  );
  const [secondaryText, setSecondaryText] = reactExports.useState(
    ((editingExercise == null ? void 0 : editingExercise.secondaryMuscles) || []).join(", ")
  );
  const [instructionsText, setInstructionsText] = reactExports.useState(
    ((editingExercise == null ? void 0 : editingExercise.instructions) || []).join("\n")
  );
  const [fieldErrors, setFieldErrors] = reactExports.useState({});
  const [duplicateWarning, setDuplicateWarning] = reactExports.useState(null);
  const [duplicateConfirmed, setDuplicateConfirmed] = reactExports.useState(false);
  const [isSaving, setIsSaving] = reactExports.useState(false);
  const [saveError, setSaveError] = reactExports.useState(null);
  const effectivePrimary = primarySelect === "Other" ? customPrimary : primarySelect;
  const effectiveEquipment = equipmentSelect === "Other" ? customEquipment : equipmentSelect;
  reactExports.useEffect(() => {
    if (!categoryTouched && effectivePrimary.trim()) {
      setCategory(inferCategoryFromMuscle(effectivePrimary));
    }
  }, [effectivePrimary, categoryTouched]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError(null);
    const secondaryMuscles = secondaryText.split(",").map((s) => s.trim()).filter(Boolean);
    const instructions = instructionsText.split("\n").map((s) => s.trim()).filter(Boolean);
    const check = validateCustomExerciseDraft(
      {
        name,
        primaryMuscle: effectivePrimary,
        equipment: effectiveEquipment
      },
      existingExercises,
      editingExercise == null ? void 0 : editingExercise.id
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
          instructions
        },
        editingExercise || void 0
      );
      await dbService.saveCustomExercise(built);
      haptics.success();
      onSaved(built);
    } catch (err) {
      setSaveError((err == null ? void 0 : err.message) || "Could not save custom exercise.");
    } finally {
      setIsSaving(false);
    }
  };
  const content = /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": editingExercise ? "Edit custom exercise" : "Create custom exercise",
      className: "fixed inset-0 z-[500] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md bg-[#17181A] border border-[#26282C] rounded-t-[16px] sm:rounded-[16px] max-h-[92vh] flex flex-col overflow-hidden animate-sheet-slide-up", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-2 shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3 px-4 pt-1 pb-3 border-b border-[#26282C] shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 18, className: "text-[#C87533]", "aria-hidden": "true" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight", children: editingExercise ? "Edit custom exercise" : "New custom exercise" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Saved locally to your library" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close custom exercise form",
              className: cn(UI_TOKENS.iconCircle, "shrink-0 focus:outline-none focus:border-[#C87533]"),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "flex-1 flex flex-col min-h-0", noValidate: true, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: "custom-ex-name", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: [
                "Exercise name ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#C87533]", children: "*" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  id: "custom-ex-name",
                  type: "text",
                  maxLength: 60,
                  placeholder: "e.g. Chest-Supported Machine Row",
                  value: name,
                  onChange: (e) => {
                    setName(e.target.value);
                    setDuplicateWarning(null);
                    setDuplicateConfirmed(false);
                    setFieldErrors((prev) => ({ ...prev, name: void 0 }));
                  },
                  "aria-invalid": Boolean(fieldErrors.name),
                  className: cn(
                    "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] focus:outline-none",
                    fieldErrors.name ? "border-[#C87533]" : "border-[#26282C] focus:border-[#C87533]"
                  )
                }
              ),
              fieldErrors.name && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.75rem] text-[#C87533]", children: fieldErrors.name })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: "custom-ex-primary", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: [
                  "Primary muscle ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#C87533]", children: "*" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "select",
                  {
                    id: "custom-ex-primary",
                    value: primarySelect,
                    onChange: (e) => {
                      setPrimarySelect(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, primaryMuscle: void 0 }));
                    },
                    "aria-invalid": Boolean(fieldErrors.primaryMuscle),
                    className: cn(
                      "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] text-[#F2F2F0] focus:outline-none",
                      fieldErrors.primaryMuscle ? "border-[#C87533]" : "border-[#26282C] focus:border-[#C87533]"
                    ),
                    children: [
                      PRIMARY_MUSCLE_OPTIONS.map((m) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: m, children: m }, m)),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Other", children: "Other (custom)" })
                    ]
                  }
                ),
                primarySelect === "Other" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "text",
                    maxLength: 40,
                    placeholder: "Enter muscle group",
                    "aria-label": "Custom primary muscle",
                    value: customPrimary,
                    onChange: (e) => {
                      setCustomPrimary(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, primaryMuscle: void 0 }));
                    },
                    className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] mt-1.5"
                  }
                ),
                fieldErrors.primaryMuscle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.75rem] text-[#C87533]", children: fieldErrors.primaryMuscle })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: "custom-ex-equipment", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: [
                  "Equipment ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#C87533]", children: "*" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "select",
                  {
                    id: "custom-ex-equipment",
                    value: equipmentSelect,
                    onChange: (e) => {
                      setEquipmentSelect(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, equipment: void 0 }));
                    },
                    "aria-invalid": Boolean(fieldErrors.equipment),
                    className: cn(
                      "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border text-[0.9375rem] text-[#F2F2F0] focus:outline-none",
                      fieldErrors.equipment ? "border-[#C87533]" : "border-[#26282C] focus:border-[#C87533]"
                    ),
                    children: [
                      EQUIPMENT_OPTIONS.map((eq) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: eq, children: eq }, eq)),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Other", children: "Other (custom)" })
                    ]
                  }
                ),
                equipmentSelect === "Other" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "text",
                    maxLength: 40,
                    placeholder: "Enter equipment",
                    "aria-label": "Custom equipment",
                    value: customEquipment,
                    onChange: (e) => {
                      setCustomEquipment(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, equipment: void 0 }));
                    },
                    className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] mt-1.5"
                  }
                ),
                fieldErrors.equipment && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { role: "alert", className: "text-[0.75rem] text-[#C87533]", children: fieldErrors.equipment })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "custom-ex-category", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: "Library category" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "select",
                  {
                    id: "custom-ex-category",
                    value: category,
                    onChange: (e) => {
                      setCategoryTouched(true);
                      setCategory(e.target.value);
                    },
                    className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]",
                    children: CATEGORY_OPTIONS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: c, children: c }, c))
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "custom-ex-type", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: "Training style" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "select",
                  {
                    id: "custom-ex-type",
                    value: workoutType,
                    onChange: (e) => setWorkoutType(e.target.value),
                    className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Mechanical Tension", children: "Mechanical Tension" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Metabolic Stress", children: "Metabolic Stress" })
                    ]
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "custom-ex-secondary", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: "Secondary muscles (optional, comma-separated)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  id: "custom-ex-secondary",
                  type: "text",
                  maxLength: 120,
                  placeholder: "e.g. Rear Delts, Biceps",
                  value: secondaryText,
                  onChange: (e) => setSecondaryText(e.target.value),
                  className: "w-full h-[48px] px-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "custom-ex-instructions", className: "text-[0.8125rem] font-medium text-[#9A9DA3] block", children: "Instructions (optional, one step per line)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "textarea",
                {
                  id: "custom-ex-instructions",
                  rows: 3,
                  maxLength: 800,
                  placeholder: "Set chest pad height\nPull elbows toward hips\nControl the return",
                  value: instructionsText,
                  onChange: (e) => setInstructionsText(e.target.value),
                  className: "w-full p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0] placeholder:text-[#9A9DA3] resize-none"
                }
              )
            ] }),
            duplicateWarning && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                role: "alert",
                className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] flex items-start gap-2.5 text-[0.8125rem] text-[#C87533]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 16, className: "shrink-0 mt-0.5", "aria-hidden": "true" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: duplicateWarning }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setDuplicateConfirmed(true),
                        className: cn(
                          "h-[32px] px-3 rounded-full border text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center",
                          UI_TOKENS.hitY,
                          duplicateConfirmed ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#17181A] border-[#C87533] text-[#C87533]"
                        ),
                        children: duplicateConfirmed ? "Confirmed — tap Save below" : "Allow duplicate name"
                      }
                    )
                  ] })
                ]
              }
            ),
            saveError && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                role: "alert",
                className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#C87533] text-[0.8125rem] text-[#C87533]",
                children: saveError
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(UI_TOKENS.sheetFooter, "grid grid-cols-2 gap-3"), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: onClose,
                className: "h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] focus:outline-none focus:border-[#C87533]",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "submit",
                disabled: isSaving,
                className: "h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold disabled:opacity-40 focus:outline-none",
                children: isSaving ? "Saving..." : editingExercise ? "Save changes" : "Save exercise"
              }
            )
          ] })
        ] })
      ] })
    }
  );
  if (typeof document !== "undefined") {
    return reactDomExports.createPortal(content, document.body);
  }
  return content;
};
export {
  CustomExerciseModal as C
};
