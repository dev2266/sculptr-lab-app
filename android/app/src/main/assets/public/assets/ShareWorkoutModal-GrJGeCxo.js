import { r as reactExports, b as reactDomExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { l as getAllExercises, z as filterValidLoggedSets, K as parseValidSetWeight, J as parseValidSetReps, y as resolveExerciseName, E as getSupersetGroupLabels, u as useToast, U as UI_TOKENS, f as cn, d as dbService, h as haptics } from "./index-Cv-0MUm5.js";
import { deriveWorkoutMetrics } from "./analyticsService-CE-hAo9s.js";
import { X, s as Share2, C as Check, a as Copy, a1 as Download } from "./vendor-icons-VTX4UHP2.js";
function formatShareDuration(seconds) {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}
function getWorkoutShareMetrics(workout) {
  var _a;
  const m = deriveWorkoutMetrics(workout);
  const parsedDate = new Date(workout.date);
  const dateLabel = Number.isNaN(parsedDate.getTime()) ? String(workout.date) : parsedDate.toLocaleDateString(void 0, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  return {
    workoutTitle: ((_a = workout.name) == null ? void 0 : _a.trim()) || workout.type || "Training session",
    dateLabel,
    durationLabel: formatShareDuration(workout.duration),
    exerciseCount: m.exerciseCount,
    totalSets: m.setCount,
    totalVolume: m.totalVolume,
    averageRpe: m.averageSetRpe
  };
}
function computeWorkoutPRs(workout, allWorkouts) {
  const workoutTime = new Date(workout.date).getTime();
  const earlierWorkouts = allWorkouts.filter((w) => {
    if (w.id === workout.id) return false;
    const t = new Date(w.date).getTime();
    if (Number.isNaN(workoutTime) || Number.isNaN(t)) return false;
    return t < workoutTime;
  });
  if (earlierWorkouts.length === 0) return [];
  const prs = [];
  for (const exLog of workout.exercises || []) {
    const validCurrentSets = filterValidLoggedSets(exLog.sets);
    if (validCurrentSets.length === 0) continue;
    let prevBestWeight = 0;
    let prevBestRepsAtMaxWeight = 0;
    let hasPriorHistory = false;
    for (const prevWorkout of earlierWorkouts) {
      const prevEx = (prevWorkout.exercises || []).find((e) => e.exerciseId === exLog.exerciseId);
      const validPrevSets = prevEx ? filterValidLoggedSets(prevEx.sets) : [];
      if (validPrevSets.length === 0) continue;
      hasPriorHistory = true;
      for (const s of validPrevSets) {
        const w = parseValidSetWeight(s.weight);
        const r = parseValidSetReps(s.reps) ?? 0;
        if (w > prevBestWeight) {
          prevBestWeight = w;
          prevBestRepsAtMaxWeight = r;
        } else if (w === prevBestWeight && r > prevBestRepsAtMaxWeight) {
          prevBestRepsAtMaxWeight = r;
        }
      }
    }
    if (!hasPriorHistory) continue;
    let currentBestWeight = 0;
    let currentBestRepsAtMaxWeight = 0;
    for (const s of validCurrentSets) {
      const w = parseValidSetWeight(s.weight);
      const r = parseValidSetReps(s.reps) ?? 0;
      if (w > currentBestWeight) {
        currentBestWeight = w;
        currentBestRepsAtMaxWeight = r;
      } else if (w === currentBestWeight && r > currentBestRepsAtMaxWeight) {
        currentBestRepsAtMaxWeight = r;
      }
    }
    const exName = resolveExerciseName(exLog.exerciseId, exLog.exerciseName);
    if (currentBestWeight > prevBestWeight) {
      prs.push({
        exerciseId: exLog.exerciseId,
        exerciseName: exName,
        kind: "weight",
        detail: `${currentBestWeight} kg × ${currentBestRepsAtMaxWeight} (+${Math.round((currentBestWeight - prevBestWeight) * 10) / 10} kg PR)`
      });
    } else if (currentBestWeight === prevBestWeight && currentBestWeight > 0 && currentBestRepsAtMaxWeight > prevBestRepsAtMaxWeight) {
      prs.push({
        exerciseId: exLog.exerciseId,
        exerciseName: exName,
        kind: "reps",
        detail: `${currentBestWeight} kg × ${currentBestRepsAtMaxWeight} (+${currentBestRepsAtMaxWeight - prevBestRepsAtMaxWeight} reps PR)`
      });
    }
  }
  return prs;
}
function dedupeLabelList(values) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of values) {
    const cleaned = (raw || "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}
function resolveShareMuscles(workout, provided, customExercises) {
  if (Array.isArray(provided) && provided.length > 0) {
    const deduped = dedupeLabelList(provided);
    if (deduped.length > 0) return deduped;
  }
  const allExercises = getAllExercises(customExercises);
  const byId = new Map(allExercises.map((e) => [e.id, e]));
  const collected = [];
  for (const exLog of workout.exercises || []) {
    if (filterValidLoggedSets(exLog.sets).length === 0) continue;
    const meta = byId.get(exLog.exerciseId);
    if (!meta) continue;
    for (const m of meta.primaryMuscles || []) {
      collected.push(m);
    }
  }
  return dedupeLabelList(collected);
}
function buildWorkoutShareText({
  workout,
  prs,
  totalPlannedSets,
  musclesTrained
}) {
  const metrics = getWorkoutShareMetrics(workout);
  const supersetLabels = getSupersetGroupLabels(workout.exercises || []);
  const resolvedMuscles = resolveShareMuscles(workout, musclesTrained);
  const setsLabel = typeof totalPlannedSets === "number" && totalPlannedSets >= metrics.totalSets && totalPlannedSets > 0 ? `${metrics.totalSets}/${totalPlannedSets}` : `${metrics.totalSets}`;
  const lines = [
    `${metrics.workoutTitle} — Sculptr Lab`,
    metrics.dateLabel,
    `Duration: ${metrics.durationLabel} · Sets: ${setsLabel} · Total volume: ${metrics.totalVolume.toLocaleString()} kg`,
    `Muscles: ${resolvedMuscles.length > 0 ? resolvedMuscles.join(", ") : "None logged"}`
  ];
  if (metrics.averageRpe !== null) {
    lines.push(`Average Set RPE: ${metrics.averageRpe}`);
  } else if (typeof workout.sessionRPE === "number") {
    lines.push(`Session RPE: ${workout.sessionRPE}/10`);
  }
  lines.push("");
  if (prs.length > 0) {
    lines.push("Personal Records:");
    for (const pr of prs) {
      lines.push(`• ${pr.exerciseName}: ${pr.detail}`);
    }
  } else {
    lines.push("Personal Records: No new PBs");
  }
  if (workout.exercises.length > 0) {
    lines.push("");
    lines.push("Exercises:");
    for (const ex of workout.exercises) {
      const name = resolveExerciseName(ex.exerciseId, ex.exerciseName);
      const groupTag = ex.supersetGroupId && supersetLabels[ex.supersetGroupId] ? `[${supersetLabels[ex.supersetGroupId]}] ` : "";
      const validSets = filterValidLoggedSets(ex.sets);
      const bestSet = validSets.reduce(
        (best, cur) => !best || cur.weight > best.weight ? cur : best,
        null
      );
      const topStr = bestSet ? `top ${bestSet.weight} kg × ${bestSet.reps}${typeof bestSet.rpe === "number" ? ` @ RPE ${bestSet.rpe}` : ""}` : "planned";
      lines.push(`• ${groupTag}${name} (${validSets.length} sets · ${topStr})`);
    }
  }
  if (workout.notes) {
    lines.push("");
    lines.push(`Note: ${workout.notes}`);
  }
  return lines.join("\n");
}
function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
function truncateCanvasLine(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = `${text.slice(0, mid).trimEnd()}${ellipsis}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo > 0 ? `${text.slice(0, lo).trimEnd()}${ellipsis}` : ellipsis;
}
function wrapCanvasText(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines = [];
  let current = "";
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (lines.length >= maxLines - 1) {
      const remaining = [current, ...words.slice(i)].filter(Boolean).join(" ");
      lines.push(truncateCanvasLine(ctx, remaining, maxWidth));
      return lines;
    } else if (current) {
      lines.push(current);
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        current = truncateCanvasLine(ctx, word, maxWidth);
      }
    } else {
      lines.push(truncateCanvasLine(ctx, word, maxWidth));
      current = "";
    }
  }
  if (current) lines.push(truncateCanvasLine(ctx, current, maxWidth));
  return lines.slice(0, maxLines);
}
async function renderWorkoutSharePng({
  workout,
  prs,
  totalPlannedSets,
  musclesTrained
}) {
  const width = 900;
  const pad = 56;
  const innerCardW = width - pad * 2 - 48;
  const metrics = getWorkoutShareMetrics(workout);
  const supersetLabels = getSupersetGroupLabels(workout.exercises || []);
  const resolvedMuscles = resolveShareMuscles(workout, musclesTrained);
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) {
    throw new Error("Canvas 2D context unavailable.");
  }
  mctx.font = "700 48px system-ui, -apple-system, sans-serif";
  const titleLines = wrapCanvasText(mctx, metrics.workoutTitle, width - pad * 2, 2);
  mctx.font = "500 22px system-ui, -apple-system, sans-serif";
  const muscleText = resolvedMuscles.length > 0 ? resolvedMuscles.join(" · ") : "None logged";
  const muscleLines = wrapCanvasText(mctx, muscleText, innerCardW, 4);
  const muscleLineH = 30;
  const muscleCardH = 52 + muscleLines.length * muscleLineH + 16;
  const maxShownPrs = 5;
  const shownPrs = prs.slice(0, maxShownPrs);
  const extraPrCount = Math.max(0, prs.length - maxShownPrs);
  const prWrappedItems = shownPrs.map(
    (pr) => wrapCanvasText(mctx, `${pr.exerciseName} — ${pr.detail}`, innerCardW, 2)
  );
  const prLineH = 30;
  const prItemGap = 8;
  const prContentH = prs.length === 0 ? prLineH : prWrappedItems.reduce(
    (sum, lines, i) => sum + lines.length * prLineH + (i < prWrappedItems.length - 1 ? prItemGap : 0),
    0
  ) + (extraPrCount > 0 ? 32 : 0);
  const prCardH = 54 + prContentH + 18;
  const cardH = 128;
  const footerReserve = 86;
  const baseBodyY = 148 + titleLines.length * 58 + 12 + cardH + 20 + muscleCardH + 20 + prCardH + 24;
  const minExRows = Math.min(Math.max(workout.exercises.length, 2), 6);
  const minExCardH = Math.max(260, 84 + minExRows * 62 + 30);
  const height = Math.max(1125, baseBodyY + minExCardH + footerReserve);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }
  ctx.fillStyle = "#0E0F10";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#C87533";
  ctx.fillRect(0, 0, width, 10);
  ctx.fillStyle = "#C87533";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("SCULPTR LAB", pad, 76);
  ctx.fillStyle = "#9A9DA3";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  const dateWidth = ctx.measureText(metrics.dateLabel).width;
  ctx.fillText(metrics.dateLabel, width - pad - dateWidth, 76);
  ctx.fillStyle = "#F2F2F0";
  ctx.font = "700 48px system-ui, -apple-system, sans-serif";
  let y = 148;
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += 58;
  }
  y += 12;
  const cardGap = 20;
  const cardW = (width - pad * 2 - cardGap * 2) / 3;
  const setsStatValue = typeof totalPlannedSets === "number" && totalPlannedSets >= metrics.totalSets && totalPlannedSets > 0 ? `${metrics.totalSets}/${totalPlannedSets}` : `${metrics.totalSets} / ${metrics.exerciseCount}`;
  const stats = [
    { label: "DURATION", value: metrics.durationLabel },
    {
      label: typeof totalPlannedSets === "number" && totalPlannedSets >= metrics.totalSets && totalPlannedSets > 0 ? "SETS DONE" : "SETS / EX",
      value: setsStatValue
    },
    { label: "TOTAL VOLUME", value: `${metrics.totalVolume.toLocaleString()} kg` }
  ];
  stats.forEach((stat, idx) => {
    const cx = pad + idx * (cardW + cardGap);
    ctx.fillStyle = "#17181A";
    drawRoundedRect(ctx, cx, y, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = "#26282C";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#9A9DA3";
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(stat.label, cx + 22, y + 42);
    ctx.fillStyle = idx === 2 ? "#C87533" : "#F2F2F0";
    ctx.font = "700 32px system-ui, -apple-system, sans-serif";
    const valueText = truncateCanvasLine(ctx, stat.value, cardW - 44);
    ctx.fillText(valueText, cx + 22, y + 92);
  });
  y += cardH + 20;
  ctx.fillStyle = "#17181A";
  drawRoundedRect(ctx, pad, y, width - pad * 2, muscleCardH, 16);
  ctx.fill();
  ctx.strokeStyle = "#26282C";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#9A9DA3";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("MUSCLES TRAINED", pad + 24, y + 34);
  ctx.fillStyle = resolvedMuscles.length > 0 ? "#F2F2F0" : "#9A9DA3";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  muscleLines.forEach((line, idx) => {
    ctx.fillText(line, pad + 24, y + 66 + idx * muscleLineH);
  });
  y += muscleCardH + 20;
  ctx.fillStyle = "#17181A";
  drawRoundedRect(ctx, pad, y, width - pad * 2, prCardH, 16);
  ctx.fill();
  ctx.strokeStyle = prs.length > 0 ? "#C87533" : "#26282C";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = prs.length > 0 ? "#C87533" : "#9A9DA3";
  ctx.font = "700 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("PERSONAL RECORDS", pad + 24, y + 34);
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  if (prs.length === 0) {
    ctx.fillStyle = "#9A9DA3";
    ctx.fillText("No new PBs", pad + 24, y + 68);
  } else {
    let py = y + 68;
    ctx.fillStyle = "#F2F2F0";
    prWrappedItems.forEach((lines, idx) => {
      lines.forEach((line) => {
        ctx.fillText(line, pad + 24, py);
        py += prLineH;
      });
      if (idx < prWrappedItems.length - 1) py += prItemGap;
    });
    if (extraPrCount > 0) {
      ctx.fillStyle = "#C87533";
      ctx.font = "600 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(`+${extraPrCount} more ${extraPrCount === 1 ? "PB" : "PBs"}`, pad + 24, py + 4);
    }
  }
  y += prCardH + 24;
  const exCardH = Math.max(220, height - y - footerReserve);
  ctx.fillStyle = "#17181A";
  drawRoundedRect(ctx, pad, y, width - pad * 2, exCardH, 16);
  ctx.fill();
  ctx.strokeStyle = "#26282C";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#9A9DA3";
  ctx.font = "600 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("SESSION BREAKDOWN", pad + 24, y + 44);
  const rowStart = y + 84;
  const maxRows = Math.max(3, Math.floor((exCardH - 110) / 62));
  const displayExercises = (workout.exercises || []).slice(0, maxRows);
  displayExercises.forEach((ex, idx) => {
    const ry = rowStart + idx * 62;
    const name = resolveExerciseName(ex.exerciseId, ex.exerciseName);
    const groupTag = ex.supersetGroupId && supersetLabels[ex.supersetGroupId] ? `${supersetLabels[ex.supersetGroupId]} · ` : "";
    const validSets = filterValidLoggedSets(ex.sets);
    const bestSet = validSets.reduce(
      (best, cur) => !best || cur.weight > best.weight ? cur : best,
      null
    );
    const rightText = bestSet ? `${validSets.length} sets · ${bestSet.weight} kg × ${bestSet.reps}${typeof bestSet.rpe === "number" ? ` · RPE ${bestSet.rpe}` : ""}` : `${validSets.length} sets`;
    ctx.fillStyle = "#9A9DA3";
    ctx.font = "500 22px system-ui, -apple-system, sans-serif";
    const rightW = ctx.measureText(rightText).width;
    ctx.fillText(rightText, width - pad - 24 - rightW, ry);
    ctx.fillStyle = "#F2F2F0";
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    const maxNameW = width - pad * 2 - 48 - rightW - 20;
    const clippedName = wrapCanvasText(ctx, `${groupTag}${name}`, Math.max(180, maxNameW), 1)[0];
    ctx.fillText(clippedName, pad + 24, ry);
    if (idx < displayExercises.length - 1) {
      ctx.strokeStyle = "#26282C";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad + 24, ry + 22);
      ctx.lineTo(width - pad - 24, ry + 22);
      ctx.stroke();
    }
  });
  if (workout.exercises.length > maxRows) {
    const remaining = workout.exercises.length - maxRows;
    ctx.fillStyle = "#C87533";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText(`+${remaining} more ${remaining === 1 ? "exercise" : "exercises"}`, pad + 24, y + exCardH - 22);
  }
  ctx.fillStyle = "#9A9DA3";
  ctx.font = "500 20px system-ui, -apple-system, sans-serif";
  const rpeFooter = metrics.averageRpe !== null ? `Avg RPE ${metrics.averageRpe}` : typeof workout.sessionRPE === "number" ? `Session RPE ${workout.sessionRPE}/10` : "Train · Measure · Recover";
  ctx.fillText(rpeFooter, pad, height - 38);
  const brandRight = "sculptr.lab";
  const brandW = ctx.measureText(brandRight).width;
  ctx.fillText(brandRight, width - pad - brandW, height - 38);
  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Failed to encode PNG."));
    }, "image/png");
  });
  return { blob, dataUrl };
}
async function executeWorkoutShare({
  title,
  text,
  blob,
  filename
}) {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      if (blob && typeof File !== "undefined") {
        const file = new File([blob], filename, { type: "image/png" });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return { status: "shared" };
        }
      }
      await navigator.share({ title, text });
      return { status: "shared" };
    } catch (err) {
      if ((err == null ? void 0 : err.name) === "AbortError") {
        return { status: "cancelled" };
      }
      return { status: "fallback" };
    }
  }
  return { status: "fallback" };
}
const ShareWorkoutModal = ({
  workout,
  totalPlannedSets,
  musclesTrained,
  onClose
}) => {
  const { showToast } = useToast();
  const [mounted, setMounted] = reactExports.useState(false);
  const [prs, setPrs] = reactExports.useState([]);
  const [resolvedMuscles, setResolvedMuscles] = reactExports.useState(
    () => resolveShareMuscles(workout, musclesTrained)
  );
  const [shareText, setShareText] = reactExports.useState("");
  const [previewUrl, setPreviewUrl] = reactExports.useState(null);
  const [pngBlob, setPngBlob] = reactExports.useState(null);
  const [isGenerating, setIsGenerating] = reactExports.useState(true);
  const [copied, setCopied] = reactExports.useState(false);
  const [showFallbackHint, setShowFallbackHint] = reactExports.useState(false);
  const metrics = getWorkoutShareMetrics(workout);
  const filename = `sculptr-workout-${(workout.date || "summary").slice(0, 10)}.png`;
  reactExports.useEffect(() => {
    setMounted(true);
  }, []);
  reactExports.useEffect(() => {
    let active = true;
    const generate = async () => {
      setIsGenerating(true);
      try {
        const [allWorkouts, customExercises] = await Promise.all([
          dbService.getWorkouts(),
          dbService.getCustomExercises().catch(() => [])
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
            musclesTrained: computedMuscles
          })
        );
        const { blob, dataUrl } = await renderWorkoutSharePng({
          workout,
          prs: computedPrs,
          totalPlannedSets,
          musclesTrained: computedMuscles
        });
        if (!active) return;
        setPngBlob(blob);
        setPreviewUrl(dataUrl);
      } catch {
        if (!active) return;
        const fallbackPrs = [];
        const fallbackMuscles = resolveShareMuscles(workout, musclesTrained);
        setResolvedMuscles(fallbackMuscles);
        setShareText(
          buildWorkoutShareText({
            workout,
            prs: fallbackPrs,
            totalPlannedSets,
            musclesTrained: fallbackMuscles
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
      showToast("Summary copied to clipboard", "success");
      setTimeout(() => setCopied(false), 2e3);
    } catch {
      showToast("Could not copy automatically. Select text below.", "error");
    }
  };
  const handleDownloadPng = () => {
    if (!previewUrl) return;
    haptics.medium();
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Summary PNG downloaded", "success");
  };
  const handleNativeShare = async () => {
    haptics.medium();
    const res = await executeWorkoutShare({
      title: `${metrics.workoutTitle} — Sculptr Lab`,
      text: shareText,
      blob: pngBlob,
      filename
    });
    if (res.status === "shared") {
      haptics.success();
      showToast("Workout shared", "success");
    } else if (res.status === "cancelled") ;
    else if (res.status === "fallback") {
      setShowFallbackHint(true);
    }
  };
  if (!mounted) return null;
  return reactDomExports.createPortal(
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "fixed inset-0 z-[10050] flex items-end sm:items-center justify-center sm:p-4",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "share-workout-title",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { onClick: onClose, className: "absolute inset-0 bg-black/80 animate-backdrop-fade" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-full max-w-md bg-[#17181A] border border-[#26282C] rounded-t-[16px] sm:rounded-[16px] max-h-[92vh] flex flex-col overflow-hidden z-10 animate-sheet-slide-up", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-2 shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3 px-4 pt-1 pb-3 border-b border-[#26282C] shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#C87533] block", children: "Workout summary" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { id: "share-workout-title", className: "text-[1.0625rem] font-semibold text-[#F2F2F0] leading-tight mt-0.5", children: "Share summary" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: onClose,
                  "aria-label": "Close share modal",
                  className: cn(UI_TOKENS.iconCircle, "shrink-0"),
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] overflow-hidden", children: isGenerating ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aspect-[4/5] flex items-center justify-center text-[0.8125rem] text-[#9A9DA3]", children: "Rendering summary card..." }) : previewUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                "img",
                {
                  src: previewUrl,
                  alt: `Share summary card for ${metrics.workoutTitle}`,
                  loading: "lazy",
                  decoding: "async",
                  className: "w-full h-auto block"
                }
              ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-3 text-[0.8125rem] text-[#9A9DA3]", children: "Image preview unavailable in this browser; copy text summary below." }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.75rem] space-y-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#9A9DA3] block", children: "Muscles trained" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#F2F2F0] break-words leading-snug mt-0.5", children: resolvedMuscles.length > 0 ? resolvedMuscles.join(" · ") : "None logged" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("pt-2 border-t border-[#26282C] min-w-0 space-y-1"), children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: cn(
                        "font-semibold block",
                        prs.length > 0 ? "text-[#C87533]" : "text-[#9A9DA3]"
                      ),
                      children: "Personal records"
                    }
                  ),
                  prs.length > 0 ? prs.map((pr) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#F2F2F0] break-words leading-snug", children: [
                    pr.exerciseName,
                    ": ",
                    pr.detail
                  ] }, pr.exerciseId)) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#9A9DA3]", children: "No new PBs" })
                ] })
              ] }),
              showFallbackHint && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  role: "status",
                  className: "p-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[0.75rem] text-[#9A9DA3]",
                  children: "System share is unavailable in this browser. Use Copy text or Download PNG below."
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(UI_TOKENS.sheetFooter, "space-y-2"), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: handleNativeShare,
                  disabled: isGenerating,
                  className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold flex items-center justify-center gap-2 disabled:opacity-40",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Share2, { size: 16 }),
                    "Share"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: handleCopyText,
                    className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium flex items-center justify-center gap-2",
                    children: [
                      copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16, className: "text-[#C87533]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 16, className: "text-[#C87533]" }),
                      copied ? "Copied" : "Copy text"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: handleDownloadPng,
                    disabled: !previewUrl,
                    className: "h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] text-[0.9375rem] font-medium flex items-center justify-center gap-2 disabled:opacity-40",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 16, className: "text-[#C87533]" }),
                      "Download PNG"
                    ]
                  }
                )
              ] })
            ] })
          ] })
        ]
      }
    ),
    document.body
  );
};
export {
  ShareWorkoutModal as S,
  computeWorkoutPRs as c,
  formatShareDuration as f
};
