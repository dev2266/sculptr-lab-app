import { r as reactExports, j as jsxRuntimeExports, b as reactDomExports, c as React } from "./vendor-react-BsHdmns0.js";
import { E as EXERCISE_MEDIA } from "./exerciseMedia-D8wlgDii.js";
import { f as cn, U as UI_TOKENS, h as haptics, a as useSettings, X as getExerciseTempo, d as dbService, z as filterValidLoggedSets, K as parseValidSetWeight, J as parseValidSetReps, af as evaluate1RM, R as Reveal, a4 as TEMPO_OPTIONS, a5 as setExerciseTempo } from "./index-Cv-0MUm5.js";
import { deriveExerciseStatsFromWorkouts } from "./analyticsService-CE-hAo9s.js";
import { D as Dumbbell, P as Pause, g as Play, N as ImageOff, X, c as TrendingUp, r as Clock, G as Award, I as Info, v as Shield, A as Activity, O as ListOrdered, T as TriangleAlert } from "./vendor-icons-VTX4UHP2.js";
import { f as findBestPBSource, M as MetricSourceSheet } from "./MetricSourceSheet-CSqP6lI5.js";
import { R as ResponsiveContainer, L as LineChart, C as CartesianGrid, X as XAxis, Y as YAxis, T as Tooltip, a as Line } from "./vendor-charts-DTtWzPml.js";
function getPrefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
const SWIPE_LOCK_THRESHOLD = 8;
const SWIPE_COMMIT_MIN_PX = 56;
const SWIPE_COMMIT_RATIO = 0.18;
const FOCUS_RING = "focus:border-[#C87533]";
const ExerciseHero = ({
  exerciseId,
  exerciseName,
  customMuscleImage,
  isCustom = false,
  className
}) => {
  const media = EXERCISE_MEDIA[exerciseId];
  const [mode, setMode] = reactExports.useState(
    () => {
      var _a;
      return customMuscleImage || !((_a = EXERCISE_MEDIA[exerciseId]) == null ? void 0 : _a.movementVideo) ? "muscles" : "movement";
    }
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = reactExports.useState(getPrefersReducedMotion);
  const [isPlaying, setIsPlaying] = reactExports.useState(() => !getPrefersReducedMotion());
  const [videoFailed, setVideoFailed] = reactExports.useState(false);
  const [imageFailed, setImageFailed] = reactExports.useState(false);
  const [dragOffsetPx, setDragOffsetPx] = reactExports.useState(0);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const videoRef = reactExports.useRef(null);
  const viewportRef = reactExports.useRef(null);
  const movementTabRef = reactExports.useRef(null);
  const musclesTabRef = reactExports.useRef(null);
  const shouldResumeRef = reactExports.useRef(!getPrefersReducedMotion());
  const gestureRef = reactExports.useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    width: 1,
    direction: "none"
  });
  const resolvedMuscleImage = customMuscleImage || (media == null ? void 0 : media.muscleImage);
  reactExports.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => {
      var _a;
      setPrefersReducedMotion(event.matches);
      if (event.matches) {
        shouldResumeRef.current = false;
        setIsPlaying(false);
        (_a = videoRef.current) == null ? void 0 : _a.pause();
      }
    };
    setPrefersReducedMotion(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  reactExports.useEffect(() => {
    var _a;
    const reduced = getPrefersReducedMotion();
    setMode(customMuscleImage || !((_a = EXERCISE_MEDIA[exerciseId]) == null ? void 0 : _a.movementVideo) ? "muscles" : "movement");
    shouldResumeRef.current = !reduced;
    setIsPlaying(!reduced);
    setVideoFailed(false);
    setImageFailed(false);
    setDragOffsetPx(0);
    setIsDragging(false);
  }, [exerciseId, customMuscleImage]);
  reactExports.useEffect(() => {
    const video = videoRef.current;
    if (!video || !(media == null ? void 0 : media.movementVideo) || videoFailed) return;
    if (mode === "movement") {
      if (shouldResumeRef.current && !prefersReducedMotion) {
        video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      } else {
        video.pause();
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  }, [mode, media == null ? void 0 : media.movementVideo, videoFailed, prefersReducedMotion]);
  const handleModeChange = (next, focusTab = false) => {
    var _a, _b;
    if (next !== mode) {
      haptics.light();
      setMode(next);
    }
    if (focusTab) {
      if (next === "movement") {
        (_a = movementTabRef.current) == null ? void 0 : _a.focus();
      } else {
        (_b = musclesTabRef.current) == null ? void 0 : _b.focus();
      }
    }
  };
  const handleTabKeyDown = (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      handleModeChange(mode === "movement" ? "muscles" : "movement", true);
    } else if (event.key === "Home") {
      event.preventDefault();
      handleModeChange("movement", true);
    } else if (event.key === "End") {
      event.preventDefault();
      handleModeChange("muscles", true);
    }
  };
  const togglePlay = (event) => {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    haptics.light();
    if (video.paused) {
      shouldResumeRef.current = true;
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      shouldResumeRef.current = false;
      video.pause();
      setIsPlaying(false);
    }
  };
  const handlePointerDown = (event) => {
    var _a;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest("button")) return;
    const width = ((_a = viewportRef.current) == null ? void 0 : _a.offsetWidth) || 1;
    gestureRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      width,
      direction: "none"
    };
  };
  const handlePointerMove = (event) => {
    var _a;
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== event.pointerId) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (g.direction === "none") {
      if (Math.abs(dx) < SWIPE_LOCK_THRESHOLD && Math.abs(dy) < SWIPE_LOCK_THRESHOLD) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        g.direction = "vertical";
        return;
      }
      g.direction = "horizontal";
      setIsDragging(true);
      try {
        (_a = viewportRef.current) == null ? void 0 : _a.setPointerCapture(event.pointerId);
      } catch {
      }
    }
    if (g.direction !== "horizontal") return;
    const atStartEdge = mode === "movement" && dx > 0;
    const atEndEdge = mode === "muscles" && dx < 0;
    const adjustedDx = atStartEdge || atEndEdge ? dx * 0.22 : dx;
    setDragOffsetPx(adjustedDx);
  };
  const finishGesture = (event) => {
    var _a;
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== event.pointerId) return;
    if (g.direction === "horizontal") {
      const dx = event.clientX - g.startX;
      const threshold = Math.min(SWIPE_COMMIT_MIN_PX, g.width * SWIPE_COMMIT_RATIO);
      if (dx <= -threshold && mode === "movement") {
        haptics.light();
        setMode("muscles");
      } else if (dx >= threshold && mode === "muscles") {
        haptics.light();
        setMode("movement");
      }
      try {
        (_a = viewportRef.current) == null ? void 0 : _a.releasePointerCapture(event.pointerId);
      } catch {
      }
    }
    g.active = false;
    g.direction = "none";
    setIsDragging(false);
    setDragOffsetPx(0);
  };
  const hasVideo = Boolean(media == null ? void 0 : media.movementVideo) && !videoFailed;
  const hasImage = Boolean(resolvedMuscleImage) && !imageFailed;
  const initials = exerciseName.trim().split(/\s+/).slice(0, 2).map((w) => {
    var _a;
    return ((_a = w[0]) == null ? void 0 : _a.toUpperCase()) || "";
  }).join("") || "CE";
  if (isCustom && !hasVideo && !hasImage) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: cn(
          "w-full rounded-[16px] overflow-hidden bg-[#17181A] border border-[#26282C]",
          className
        ),
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full aspect-[4/5] bg-[#17181A] flex flex-col items-center justify-center p-4 text-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-16 h-16 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center gap-1 text-[#C87533]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 20, "aria-hidden": "true" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold tracking-tight text-[#F2F2F0]", children: initials })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Custom exercise" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "No video or anatomy media attached" })
          ] })
        ] })
      }
    );
  }
  const renderPlaceholder = (label) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#17181A] gap-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#9A9DA3]", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ImageOff, { size: 18 }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: label })
  ] });
  const baseTranslatePercent = mode === "movement" ? "0%" : "-50%";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: cn(
        "w-full rounded-[16px] overflow-hidden bg-[#0E0F10] border border-[#26282C]",
        className
      ),
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          ref: viewportRef,
          onPointerDown: handlePointerDown,
          onPointerMove: handlePointerMove,
          onPointerUp: finishGesture,
          onPointerCancel: finishGesture,
          className: cn(
            "relative w-full aspect-[4/5] max-h-none rounded-[16px] bg-[#0E0F10] overflow-hidden touch-pan-y select-none",
            isDragging ? "cursor-grabbing" : "cursor-grab"
          ),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                role: "tablist",
                "aria-label": "Exercise media view",
                onKeyDown: handleTabKeyDown,
                onPointerDown: (e) => e.stopPropagation(),
                onTouchStart: (e) => e.stopPropagation(),
                onClick: (e) => e.stopPropagation(),
                className: cn("absolute top-3 right-3 z-30", UI_TOKENS.glassSegmentBar),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      ref: movementTabRef,
                      role: "tab",
                      id: `hero-tab-movement-${exerciseId}`,
                      type: "button",
                      "aria-selected": mode === "movement",
                      "aria-controls": `hero-panel-movement-${exerciseId}`,
                      tabIndex: mode === "movement" ? 0 : -1,
                      onClick: () => handleModeChange("movement"),
                      className: cn(
                        "h-full min-w-[44px] px-2.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center",
                        UI_TOKENS.hitY,
                        FOCUS_RING,
                        mode === "movement" ? "bg-[#C87533] text-[#0E0F10]" : "text-[#9A9DA3] hover:text-[#F2F2F0]"
                      ),
                      children: "Movement"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      ref: musclesTabRef,
                      role: "tab",
                      id: `hero-tab-muscles-${exerciseId}`,
                      type: "button",
                      "aria-selected": mode === "muscles",
                      "aria-controls": `hero-panel-muscles-${exerciseId}`,
                      tabIndex: mode === "muscles" ? 0 : -1,
                      onClick: () => handleModeChange("muscles"),
                      className: cn(
                        "h-full min-w-[44px] px-2.5 rounded-full text-[0.75rem] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center",
                        UI_TOKENS.hitY,
                        FOCUS_RING,
                        mode === "muscles" ? "bg-[#C87533] text-[#0E0F10]" : "text-[#9A9DA3] hover:text-[#F2F2F0]"
                      ),
                      children: "Muscles"
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                style: {
                  transform: `translate3d(calc(${baseTranslatePercent} + ${dragOffsetPx}px), 0, 0)`
                },
                className: cn(
                  "absolute top-0 left-0 flex w-[200%] h-full will-change-transform",
                  isDragging || prefersReducedMotion ? "transition-none" : "transition-transform duration-300 ease-out"
                ),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      role: "tabpanel",
                      id: `hero-panel-movement-${exerciseId}`,
                      "aria-labelledby": `hero-tab-movement-${exerciseId}`,
                      "aria-hidden": mode !== "movement",
                      className: "relative w-1/2 h-full shrink-0 bg-black overflow-hidden",
                      children: hasVideo ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "video",
                          {
                            ref: videoRef,
                            src: media == null ? void 0 : media.movementVideo,
                            poster: resolvedMuscleImage || (media == null ? void 0 : media.muscleImage),
                            preload: "none",
                            autoPlay: !prefersReducedMotion,
                            muted: true,
                            loop: true,
                            playsInline: true,
                            draggable: false,
                            onPlay: () => setIsPlaying(true),
                            onPause: () => setIsPlaying(false),
                            onError: () => setVideoFailed(true),
                            className: "absolute inset-0 w-full h-full object-contain object-center bg-black pointer-events-none"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            type: "button",
                            onClick: togglePlay,
                            "aria-label": isPlaying ? "Pause movement video" : "Play movement video",
                            "aria-pressed": isPlaying,
                            className: cn(
                              "absolute bottom-3 right-3 z-20",
                              UI_TOKENS.glassPillBtn,
                              "after:content-[''] after:absolute after:-inset-y-1.5 after:-inset-x-0.5",
                              FOCUS_RING
                            ),
                            children: [
                              isPlaying ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { size: 13, "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { size: 13, "aria-hidden": "true" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isPlaying ? "Pause" : "Play" })
                            ]
                          }
                        )
                      ] }) : renderPlaceholder("Movement video coming soon")
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      role: "tabpanel",
                      id: `hero-panel-muscles-${exerciseId}`,
                      "aria-labelledby": `hero-tab-muscles-${exerciseId}`,
                      "aria-hidden": mode !== "muscles",
                      className: "relative w-1/2 h-full shrink-0 bg-[#0E0F10] overflow-hidden",
                      children: [
                        hasImage ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "img",
                          {
                            src: resolvedMuscleImage,
                            alt: `${exerciseName} targeted muscles`,
                            loading: "lazy",
                            decoding: "async",
                            draggable: false,
                            referrerPolicy: "no-referrer",
                            onError: () => setImageFailed(true),
                            className: "absolute inset-0 w-full h-full object-cover object-center bg-[#0E0F10] pointer-events-none"
                          }
                        ) : renderPlaceholder("Anatomy map coming soon"),
                        customMuscleImage && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("absolute top-3 left-3 z-10", UI_TOKENS.glassBadge), children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Custom image" }) })
                      ]
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "absolute bottom-3 left-3 z-20 inline-flex items-center gap-0 h-7 px-1 rounded-full bg-[#0E0F10]/70 border border-[#26282C] backdrop-blur-md",
                role: "group",
                "aria-label": "Hero slide indicators",
                onPointerDown: (e) => e.stopPropagation(),
                onTouchStart: (e) => e.stopPropagation(),
                onClick: (e) => e.stopPropagation(),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleModeChange("movement"),
                      "aria-label": "Show movement video",
                      "aria-pressed": mode === "movement",
                      className: cn(
                        "min-w-[44px] h-full flex items-center justify-center rounded-full cursor-pointer",
                        UI_TOKENS.hitY,
                        FOCUS_RING
                      ),
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          "aria-hidden": "true",
                          className: cn(
                            "h-1.5 rounded-full transition-all duration-200",
                            mode === "movement" ? "w-5 bg-[#C87533]" : "w-1.5 bg-[#9A9DA3]/50"
                          )
                        }
                      )
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleModeChange("muscles"),
                      "aria-label": "Show targeted muscles",
                      "aria-pressed": mode === "muscles",
                      className: cn(
                        "min-w-[44px] h-full flex items-center justify-center rounded-full cursor-pointer",
                        UI_TOKENS.hitY,
                        FOCUS_RING
                      ),
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          "aria-hidden": "true",
                          className: cn(
                            "h-1.5 rounded-full transition-all duration-200",
                            mode === "muscles" ? "w-5 bg-[#C87533]" : "w-1.5 bg-[#9A9DA3]/50"
                          )
                        }
                      )
                    }
                  )
                ]
              }
            )
          ]
        }
      )
    }
  );
};
const EXERCISE_UI = {
  page: "w-full max-w-2xl mx-auto px-4 pt-2 pb-3 flex flex-col gap-3 bg-[#0E0F10]",
  section: "space-y-2.5",
  sectionHeading: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3]",
  card: "rounded-[16px] bg-[#17181A] border border-[#26282C]",
  cardPadding: "p-4",
  focusRing: "focus:outline-none focus:border-[#C87533]",
  chipPrimary: "inline-flex items-center h-[32px] px-3 rounded-full bg-[#C87533] text-[#0E0F10] text-[0.8125rem] font-semibold leading-none whitespace-nowrap",
  chipSecondary: "inline-flex items-center h-[32px] px-3 rounded-full bg-[#0E0F10] border border-[#26282C] text-[#9A9DA3] text-[0.8125rem] font-medium leading-none whitespace-nowrap",
  primaryDot: "inline-block w-2 h-2 rounded-full bg-[#C87533] shrink-0",
  secondaryDot: "inline-block w-2 h-2 rounded-full bg-[#9A9DA3] shrink-0"
};
const ExerciseTitleMeta = ({ exercise }) => {
  const metaParts = [];
  if (exercise.category) metaParts.push(exercise.category);
  if (exercise.equipment) metaParts.push(exercise.equipment);
  if (exercise.difficulty) metaParts.push(exercise.difficulty);
  if (metaParts.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("section", { "aria-label": "Exercise metadata", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] font-normal text-[#9A9DA3]", children: metaParts.map((part, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(React.Fragment, { children: [
    idx > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", className: "text-[#9A9DA3]", children: "·" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: part })
  ] }, `${part}-${idx}`)) }) });
};
function parseLabelList(raw) {
  return raw.split(/[,+]/).map((s) => s.trim()).filter(Boolean);
}
const ExerciseMuscleChips = ({ exercise }) => {
  const media = EXERCISE_MEDIA[exercise.id];
  const primaryList = (media == null ? void 0 : media.primaryLabel) ? parseLabelList(media.primaryLabel) : exercise.primaryMuscles || [];
  const secondaryList = media ? media.secondaryLabels : exercise.secondaryMuscles || [];
  const hasAny = primaryList.length > 0 || secondaryList.length > 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { "aria-labelledby": "exercise-muscles-heading", className: EXERCISE_UI.section, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { id: "exercise-muscles-heading", className: EXERCISE_UI.sectionHeading, children: "Target muscles" }),
      hasAny && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 text-[0.8125rem] text-[#9A9DA3]", "aria-label": "Muscle color legend", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 whitespace-nowrap", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", className: EXERCISE_UI.primaryDot }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Primary" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 whitespace-nowrap", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", className: EXERCISE_UI.secondaryDot }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Secondary" })
        ] })
      ] })
    ] }),
    hasAny ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn(EXERCISE_UI.card, EXERCISE_UI.cardPadding), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
      primaryList.map((muscle) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: EXERCISE_UI.chipPrimary, children: muscle }, `primary-${muscle}`)),
      secondaryList.map((muscle) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: EXERCISE_UI.chipSecondary, children: muscle }, `secondary-${muscle}`))
    ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
      ExerciseEmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 16 }),
        title: "No target muscles listed",
        description: "Muscle mapping is not available for this exercise yet."
      }
    )
  ] });
};
const ExerciseInstructions = ({ instructions, description }) => {
  const steps = (instructions == null ? void 0 : instructions.filter((s) => s.trim().length > 0)) || [];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { "aria-labelledby": "exercise-instructions-heading", className: EXERCISE_UI.section, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { id: "exercise-instructions-heading", className: EXERCISE_UI.sectionHeading, children: "Instructions" }),
    description && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn(EXERCISE_UI.card, EXERCISE_UI.cardPadding), children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] text-[#F2F2F0]", children: description }) }),
    steps.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "space-y-2.5", "aria-label": "Step-by-step instructions", children: steps.map((step, index) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: cn(EXERCISE_UI.card, "p-3 flex items-start gap-3"), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "span",
        {
          "aria-hidden": "true",
          className: "w-6 h-6 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[0.8125rem] font-semibold text-[#C87533] tabular-nums shrink-0",
          children: index + 1
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] text-[#F2F2F0] flex-1 min-w-0", children: step })
    ] }, index)) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
      ExerciseEmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ListOrdered, { size: 16 }),
        title: "No instructions yet",
        description: "Step-by-step setup cues have not been added for this exercise."
      }
    )
  ] });
};
const ExerciseEmptyState = ({ icon, title, description, className }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
  "div",
  {
    className: cn(
      "rounded-[16px] bg-[#17181A] border border-[#26282C] p-3 flex flex-col items-center justify-center text-center gap-1.5",
      className
    ),
    children: [
      icon && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#9A9DA3]", "aria-hidden": "true", children: icon }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: title }),
      description && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] max-w-xs", children: description })
    ]
  }
);
const ExerciseMetaTiles = ({
  equipment,
  difficulty
}) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[56px] p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-row items-center gap-2.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 18, "aria-hidden": "true", className: "text-[#C87533] shrink-0" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3] leading-tight", children: "Equipment" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight break-words mt-0.5", children: equipment })
    ] })
  ] }),
  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[56px] p-3 rounded-[12px] bg-[#17181A] border border-[#26282C] flex flex-row items-center gap-2.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 18, "aria-hidden": "true", className: "text-[#C87533] shrink-0" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3] leading-tight", children: "Difficulty" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight break-words mt-0.5", children: difficulty })
    ] })
  ] })
] });
const ExerciseWarningCard = ({ warning }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 rounded-[16px] bg-[#17181A] border border-[#C87533] flex gap-3", children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "text-[#C87533] shrink-0 mt-1", size: 18, "aria-hidden": "true" }),
  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1 min-w-0", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-semibold text-[#C87533]", children: "Form warning" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] text-[#F2F2F0]", children: warning })
  ] })
] });
const UnifiedExerciseDetailModal = ({
  exercise,
  onClose,
  rightSlot,
  customMuscleImage,
  onStartRest,
  defaultRestSeconds,
  initialTab = "summary"
}) => {
  var _a;
  const { settings } = useSettings();
  const [activeTab, setActiveTab] = reactExports.useState(initialTab);
  const [metric, setMetric] = reactExports.useState("weight");
  const [range, setRange] = reactExports.useState("All");
  const [sessions, setSessions] = reactExports.useState([]);
  const [pb, setPb] = reactExports.useState(null);
  const [allWorkouts, setAllWorkouts] = reactExports.useState([]);
  const [activeSource, setActiveSource] = reactExports.useState(null);
  const [loadingHistory, setLoadingHistory] = reactExports.useState(true);
  const [tempoCode, setTempoCode] = reactExports.useState(
    () => getExerciseTempo(exercise.id, settings == null ? void 0 : settings.tempoSignature)
  );
  const mainRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [exercise.id, activeTab]);
  reactExports.useEffect(() => {
    setTempoCode(getExerciseTempo(exercise.id, settings == null ? void 0 : settings.tempoSignature));
    const handleTempoChange = () => {
      setTempoCode(getExerciseTempo(exercise.id, settings == null ? void 0 : settings.tempoSignature));
    };
    window.addEventListener("sculptr-tempo-changed", handleTempoChange);
    return () => window.removeEventListener("sculptr-tempo-changed", handleTempoChange);
  }, [exercise.id, settings == null ? void 0 : settings.tempoSignature]);
  const restSec = defaultRestSeconds ?? (exercise.type === "Mechanical Tension" ? 180 : 60);
  const [sharedExerciseStats, setSharedExerciseStats] = reactExports.useState(null);
  reactExports.useEffect(() => {
    let mounted = true;
    setLoadingHistory(true);
    dbService.getWorkouts().then((workouts) => {
      if (!mounted) return;
      setAllWorkouts(workouts);
      const allWorkouts2 = workouts;
      const grouped = [];
      allWorkouts2.forEach((w) => {
        const ex = w.exercises.find((e) => e.exerciseId === exercise.id);
        const validSets = ex ? filterValidLoggedSets(ex.sets) : [];
        if (ex && validSets.length > 0) {
          const maxWeight = Math.max(...validSets.map((s) => parseValidSetWeight(s.weight)));
          const maxReps = Math.max(...validSets.map((s) => parseValidSetReps(s.reps) ?? 0));
          const volume = Math.round(
            validSets.reduce(
              (acc, s) => acc + parseValidSetWeight(s.weight) * (parseValidSetReps(s.reps) ?? 0),
              0
            )
          );
          let best1RM = 0;
          let best1RMUnreliable = false;
          for (const s of validSets) {
            const rm = evaluate1RM(parseValidSetWeight(s.weight), parseValidSetReps(s.reps) ?? 0);
            if (rm.value > best1RM) {
              best1RM = rm.value;
              best1RMUnreliable = rm.unreliable;
            } else if (rm.value === best1RM && rm.value > 0 && !rm.unreliable) {
              best1RMUnreliable = false;
            }
          }
          grouped.push({
            workoutId: w.id,
            date: w.date,
            sets: validSets,
            notes: ex.notes,
            maxWeight,
            maxReps,
            volume,
            best1RM,
            best1RMUnreliable
          });
        }
      });
      grouped.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const derived = deriveExerciseStatsFromWorkouts(allWorkouts2, exercise.id);
      setSessions(grouped);
      setPb(derived.pb);
      setSharedExerciseStats(
        derived.totalSets > 0 ? {
          bestWeight: derived.maxWeight,
          best1RM: derived.est1RM,
          best1RMUnreliable: derived.est1RMUnreliable,
          totalVolume: derived.totalVolume,
          totalSets: derived.totalSets
        } : null
      );
      setLoadingHistory(false);
    }).catch(() => {
      if (mounted) setLoadingHistory(false);
    });
    return () => {
      mounted = false;
    };
  }, [exercise.id]);
  const stats = sharedExerciseStats;
  const chartData = reactExports.useMemo(() => {
    if (sessions.length === 0) return [];
    const now = Date.now();
    const cutoffMs = range === "1M" ? 30 * 864e5 : range === "3M" ? 90 * 864e5 : range === "6M" ? 180 * 864e5 : null;
    const filtered = [...sessions].reverse().filter((s) => cutoffMs ? now - new Date(s.date).getTime() <= cutoffMs : true);
    const byDate = /* @__PURE__ */ new Map();
    filtered.forEach((s) => {
      const d = new Date(s.date);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const label = d.toLocaleDateString(void 0, { month: "short", day: "numeric" });
      const val = metric === "weight" ? s.maxWeight : metric === "volume" ? s.volume : metric === "reps" ? s.maxReps : s.best1RM;
      const existing = byDate.get(dateKey);
      if (!existing) {
        byDate.set(dateKey, { label, value: val });
      } else {
        byDate.set(dateKey, {
          label,
          value: metric === "volume" ? existing.value + val : Math.max(existing.value, val)
        });
      }
    });
    return Array.from(byDate.values());
  }, [sessions, metric, range]);
  const metricUnit = metric === "reps" ? "reps" : "kg";
  const modalContent = /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": `${exercise.name} details`,
      className: "fixed inset-0 z-[400] bg-[#0E0F10] flex flex-col animate-sheet-slide-up",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "shrink-0 pt-[env(safe-area-inset-top)] bg-[#0E0F10] border-b border-[#26282C]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[56px] max-w-2xl mx-auto px-4 flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 pr-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#9A9DA3] leading-none", children: "Sculptr Lab" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-medium text-[#F2F2F0] leading-tight truncate mt-0.5", children: exercise.muscleHeads && exercise.muscleHeads.length > 0 ? `${exercise.category} · ${exercise.muscleHeads.join(", ")}` : exercise.category })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
              rightSlot,
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: onClose,
                  "aria-label": `Close ${exercise.name} details`,
                  className: cn(
                    "w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#F2F2F0]",
                    EXERCISE_UI.focusRing
                  ),
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-[#26282C] px-4 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              role: "tablist",
              "aria-label": "Exercise detail sections",
              className: "max-w-2xl mx-auto grid grid-cols-3 gap-1 p-1 rounded-full bg-[#17181A] border border-[#26282C]",
              children: [
                { id: "summary", label: "Summary" },
                { id: "history", label: "History" },
                { id: "howto", label: "How to" }
              ].map((t) => {
                const selected = activeTab === t.id;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    role: "tab",
                    type: "button",
                    "aria-selected": selected,
                    onClick: () => setActiveTab(t.id),
                    className: cn(
                      "min-h-[44px] min-w-[44px] rounded-full text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center",
                      EXERCISE_UI.focusRing,
                      selected ? "bg-[#C87533] text-[#0E0F10]" : "text-[#9A9DA3] hover:text-[#F2F2F0]"
                    ),
                    children: t.label
                  },
                  t.id
                );
              })
            }
          ) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("main", { ref: mainRef, className: "flex-1 overflow-y-auto no-scrollbar w-full pb-[max(env(safe-area-inset-bottom),12px)]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: EXERCISE_UI.page, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight break-words", children: exercise.name }),
            exercise.isCustom && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-flex items-center h-[24px] px-2.5 rounded-full bg-[#17181A] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: "Custom" })
          ] }),
          activeTab === "summary" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ExerciseHero,
              {
                exerciseId: exercise.id,
                exerciseName: exercise.name,
                customMuscleImage,
                isCustom: Boolean(exercise.isCustom)
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ExerciseTitleMeta, { exercise }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 0, className: EXERCISE_UI.section, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: EXERCISE_UI.sectionHeading, children: "Performance" }),
              loadingHistory ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-[64px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[0.8125rem] text-[#9A9DA3]", children: "Loading performance..." }) : stats ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(EXERCISE_UI.card, "p-4"), children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Best weight" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5", children: [
                    stats.bestWeight,
                    " kg"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(EXERCISE_UI.card, "p-4"), children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Est. 1RM" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5", children: stats.best1RM > 0 ? `${stats.best1RM} kg` : "—" }),
                  stats.best1RM > 0 && stats.best1RMUnreliable && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#C87533] mt-0.5", children: "estimate unreliable" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(EXERCISE_UI.card, "p-4"), children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Total volume" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5", children: [
                    stats.totalVolume.toLocaleString(),
                    " kg"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(EXERCISE_UI.card, "p-4"), children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: "Logged sets" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] tabular-nums mt-0.5", children: stats.totalSets })
                ] })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                ExerciseEmptyState,
                {
                  icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 16 }),
                  title: "No workouts logged yet",
                  description: "Complete a set for this exercise to track your weight, reps, and volume over time."
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 40, className: cn(EXERCISE_UI.card, "p-4 space-y-3"), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0]", children: "Progress chart" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: ["1M", "3M", "6M", "All"].map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setRange(r),
                    className: cn(
                      "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center border snap-start",
                      UI_TOKENS.hitY,
                      range === r ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                    ),
                    children: r
                  },
                  r
                )) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", children: [
                { id: "weight", label: "Weight" },
                { id: "volume", label: "Volume" },
                { id: "reps", label: "Reps" },
                { id: "est1rm", label: "Est. 1RM" }
              ].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setMetric(m.id),
                  className: cn(
                    "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-semibold transition-colors inline-flex items-center justify-center border snap-start",
                    UI_TOKENS.hitY,
                    metric === m.id ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                  ),
                  children: m.label
                },
                m.id
              )) }),
              chartData.length >= 1 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-48 w-full pt-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(LineChart, { data: chartData, margin: { top: 8, right: 12, left: 0, bottom: 4 }, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(CartesianGrid, { stroke: "#26282C", strokeDasharray: "3 3", vertical: false }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    XAxis,
                    {
                      dataKey: "label",
                      tick: { fill: "#9A9DA3", fontSize: 11 },
                      axisLine: { stroke: "#26282C" },
                      tickLine: false,
                      minTickGap: 24,
                      padding: { left: 12, right: 12 }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    YAxis,
                    {
                      tick: { fill: "#9A9DA3", fontSize: 11 },
                      axisLine: false,
                      tickLine: false,
                      width: 44,
                      domain: ["auto", "auto"]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Tooltip,
                    {
                      contentStyle: {
                        backgroundColor: "#17181A",
                        border: "1px solid #26282C",
                        borderRadius: "12px",
                        color: "#F2F2F0",
                        fontSize: "0.8125rem"
                      },
                      formatter: (val) => [
                        `${val} ${metricUnit}`,
                        metric === "est1rm" ? "Est. 1RM" : metric
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Line,
                    {
                      type: "monotone",
                      dataKey: "value",
                      stroke: "#C87533",
                      strokeWidth: 2,
                      dot: { r: 4, fill: "#C87533", strokeWidth: 0 },
                      activeDot: { r: 5, fill: "#C87533", stroke: "#0E0F10", strokeWidth: 2 },
                      isAnimationActive: false
                    }
                  )
                ] }) }) }),
                metric === "est1rm" && sessions.some((s) => s.best1RMUnreliable) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#C87533]", children: "Sets over 12 reps marked as estimate unreliable" })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-4 flex flex-col items-center justify-center text-center gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 18, className: "text-[#C87533]", "aria-hidden": "true" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "No sessions in this range yet" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] max-w-xs", children: [
                  "Log a completed set for ",
                  exercise.name,
                  " in Train",
                  range !== "All" ? " or switch range to All" : "",
                  " to plot your real progression."
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { delay: 80, children: /* @__PURE__ */ jsxRuntimeExports.jsx(ExerciseMuscleChips, { exercise }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { delay: 120, children: /* @__PURE__ */ jsxRuntimeExports.jsx(ExerciseMetaTiles, { equipment: exercise.equipment, difficulty: exercise.difficulty }) }),
            exercise.category !== "Warmup" && /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", delay: 160, className: cn(EXERCISE_UI.card, "p-4 flex flex-wrap items-center justify-between gap-2"), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0]", children: "Tempo" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3]", children: ((_a = TEMPO_OPTIONS.find((o) => o.code === tempoCode)) == null ? void 0 : _a.label) || "Standard" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2 overflow-x-auto no-scrollbar px-0 py-1 scroll-smooth snap-x", role: "radiogroup", "aria-label": `${exercise.name} tempo`, children: TEMPO_OPTIONS.map((opt) => {
                const selected = tempoCode === opt.code;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    role: "radio",
                    "aria-checked": selected,
                    onClick: () => {
                      haptics.light();
                      setExerciseTempo(exercise.id, opt.code);
                      setTempoCode(opt.code);
                    },
                    className: cn(
                      "shrink-0 whitespace-nowrap h-[32px] px-3 rounded-full text-[0.8125rem] font-semibold tabular-nums border transition-colors inline-flex items-center justify-center snap-start",
                      UI_TOKENS.hitY,
                      selected ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
                    ),
                    children: opt.code
                  },
                  opt.code
                );
              }) })
            ] }),
            onStartRest && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => onStartRest(restSec),
                className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0] flex items-center justify-center gap-2",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 16, className: "text-[#C87533]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                    "Start rest timer (",
                    Math.floor(restSec / 60),
                    ":",
                    (restSec % 60).toString().padStart(2, "0"),
                    ")"
                  ] })
                ]
              }
            )
          ] }),
          activeTab === "history" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
            pb && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  setActiveSource(findBestPBSource(allWorkouts, exercise.id, exercise.name));
                },
                "aria-label": `View source for ${exercise.name} personal best`,
                className: cn(
                  EXERCISE_UI.card,
                  "w-full p-3 flex items-center justify-between text-left hover:bg-[#0E0F10]/40 transition-colors"
                ),
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Award, { size: 18 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.8125rem] text-[#9A9DA3] inline-flex items-center gap-1", children: [
                      "Personal best",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12, className: "text-[#9A9DA3] shrink-0", "aria-hidden": "true" })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[1.0625rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
                      pb.weight,
                      " kg × ",
                      pb.reps,
                      " reps"
                    ] })
                  ] })
                ] })
              }
            ),
            loadingHistory ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", "aria-busy": "true", "aria-label": "Loading exercise history", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(EXERCISE_UI.card, "h-[66px] p-3 flex items-center gap-3"), children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#26282C] animate-pulse shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 w-24 rounded bg-[#26282C] animate-pulse" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-36 rounded bg-[#26282C] animate-pulse" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(EXERCISE_UI.card, "p-3 space-y-2.5"), children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-4 w-36 rounded bg-[#26282C] animate-pulse" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] animate-pulse" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] animate-pulse" })
              ] })
            ] }) : sessions.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              ExerciseEmptyState,
              {
                icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 18 }),
                title: "No history yet",
                description: "Log sets for this exercise in Train to see your past sessions here."
              }
            ) : sessions.map((session, sIdx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: sIdx, className: cn(EXERCISE_UI.card, "p-3 space-y-2.5"), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: new Date(session.date).toLocaleDateString(void 0, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric"
                }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[0.8125rem] text-[#9A9DA3] tabular-nums", children: [
                  session.volume.toLocaleString(),
                  " kg volume"
                ] })
              ] }),
              session.notes && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] bg-[#0E0F10] border border-[#26282C] rounded-[12px] px-3 py-2 break-words", children: session.notes }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-[#26282C]", children: session.sets.map((s, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-2 flex items-center justify-between gap-2 text-[0.9375rem] tabular-nums", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#9A9DA3]", children: [
                  "Set ",
                  idx + 1
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  typeof s.rpe === "number" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2 py-0.5 rounded-full bg-[#0E0F10] border border-[#26282C] text-[0.75rem] font-semibold text-[#C87533]", children: [
                    "RPE ",
                    s.rpe
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-[#F2F2F0]", children: [
                    s.weight,
                    " kg × ",
                    s.reps
                  ] })
                ] })
              ] }, idx)) })
            ] }, session.workoutId))
          ] }),
          activeTab === "howto" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ExerciseInstructions,
              {
                description: exercise.description,
                instructions: exercise.instructions
              }
            ),
            exercise.cues && exercise.cues.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: EXERCISE_UI.section, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: EXERCISE_UI.sectionHeading, children: "Form cues" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2.5", children: exercise.cues.map((cue, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { index: idx, className: cn(EXERCISE_UI.card, "p-3 flex items-center gap-3"), children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: "w-6 h-6 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[0.8125rem] font-semibold text-[#C87533] tabular-nums shrink-0",
                    "aria-hidden": "true",
                    children: idx + 1
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-w-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: cue.text }) })
              ] }, idx)) })
            ] }),
            exercise.formWarning && /* @__PURE__ */ jsxRuntimeExports.jsx(ExerciseWarningCard, { warning: exercise.formWarning })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(MetricSourceSheet, { source: activeSource, onClose: () => setActiveSource(null) })
      ]
    }
  );
  if (typeof document !== "undefined") {
    return reactDomExports.createPortal(modalContent, document.body);
  }
  return modalContent;
};
export {
  EXERCISE_UI as E,
  UnifiedExerciseDetailModal as U
};
