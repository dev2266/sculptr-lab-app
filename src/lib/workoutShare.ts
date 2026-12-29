import { Exercise, WorkoutLog } from '../types';
import { getAllExercises, resolveExerciseName } from './customExercises';
import { getSupersetGroupLabels } from './validators';
import { deriveWorkoutMetrics } from '../services/analyticsService';
import {
  filterValidLoggedSets,
  parseValidSetReps,
  parseValidSetWeight,
} from './calculations';

export interface WorkoutPRRecord {
  exerciseId: string;
  exerciseName: string;
  kind: 'weight' | 'reps';
  detail: string;
}

export interface WorkoutShareMetrics {
  workoutTitle: string;
  dateLabel: string;
  durationLabel: string;
  exerciseCount: number;
  totalSets: number;
  totalVolume: number;
  averageRpe: number | null;
}

export function formatShareDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function getWorkoutShareMetrics(workout: WorkoutLog): WorkoutShareMetrics {
  const m = deriveWorkoutMetrics(workout);
  const parsedDate = new Date(workout.date);
  const dateLabel = Number.isNaN(parsedDate.getTime())
    ? String(workout.date)
    : parsedDate.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

  return {
    workoutTitle: workout.name?.trim() || workout.type || 'Training session',
    dateLabel,
    durationLabel: formatShareDuration(workout.duration),
    exerciseCount: m.exerciseCount,
    totalSets: m.setCount,
    totalVolume: m.totalVolume,
    averageRpe: m.averageSetRpe,
  };
}

export function computeWorkoutPRs(
  workout: WorkoutLog,
  allWorkouts: WorkoutLog[]
): WorkoutPRRecord[] {
  const workoutTime = new Date(workout.date).getTime();
  const earlierWorkouts = allWorkouts.filter((w) => {
    if (w.id === workout.id) return false;
    const t = new Date(w.date).getTime();
    if (Number.isNaN(workoutTime) || Number.isNaN(t)) return false;
    return t < workoutTime;
  });

  if (earlierWorkouts.length === 0) return [];

  const prs: WorkoutPRRecord[] = [];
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
        kind: 'weight',
        detail: `${currentBestWeight} kg × ${currentBestRepsAtMaxWeight} (+${Math.round((currentBestWeight - prevBestWeight) * 10) / 10} kg PR)`,
      });
    } else if (
      currentBestWeight === prevBestWeight &&
      currentBestWeight > 0 &&
      currentBestRepsAtMaxWeight > prevBestRepsAtMaxWeight
    ) {
      prs.push({
        exerciseId: exLog.exerciseId,
        exerciseName: exName,
        kind: 'reps',
        detail: `${currentBestWeight} kg × ${currentBestRepsAtMaxWeight} (+${currentBestRepsAtMaxWeight - prevBestRepsAtMaxWeight} reps PR)`,
      });
    }
  }

  return prs;
}

function dedupeLabelList(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const cleaned = (raw || '').trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

export function resolveShareMuscles(
  workout: WorkoutLog,
  provided?: readonly string[],
  customExercises?: Exercise[]
): string[] {
  if (Array.isArray(provided) && provided.length > 0) {
    const deduped = dedupeLabelList(provided);
    if (deduped.length > 0) return deduped;
  }

  const allExercises = getAllExercises(customExercises);
  const byId = new Map(allExercises.map((e) => [e.id, e]));
  const collected: string[] = [];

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

export function buildWorkoutShareText({
  workout,
  prs,
  totalPlannedSets,
  musclesTrained,
}: {
  workout: WorkoutLog;
  prs: WorkoutPRRecord[];
  totalPlannedSets?: number | null;
  musclesTrained?: string[];
}): string {
  const metrics = getWorkoutShareMetrics(workout);
  const supersetLabels = getSupersetGroupLabels(workout.exercises || []);
  const resolvedMuscles = resolveShareMuscles(workout, musclesTrained);
  const setsLabel =
    typeof totalPlannedSets === 'number' &&
    totalPlannedSets >= metrics.totalSets &&
    totalPlannedSets > 0
      ? `${metrics.totalSets}/${totalPlannedSets}`
      : `${metrics.totalSets}`;
  const lines: string[] = [
    `${metrics.workoutTitle} — Sculptr Lab`,
    metrics.dateLabel,
    `Duration: ${metrics.durationLabel} · Sets: ${setsLabel} · Total volume: ${metrics.totalVolume.toLocaleString()} kg`,
    `Muscles: ${resolvedMuscles.length > 0 ? resolvedMuscles.join(', ') : 'None logged'}`,
  ];

  if (metrics.averageRpe !== null) {
    lines.push(`Average Set RPE: ${metrics.averageRpe}`);
  } else if (typeof workout.sessionRPE === 'number') {
    lines.push(`Session RPE: ${workout.sessionRPE}/10`);
  }

  lines.push('');
  if (prs.length > 0) {
    lines.push('Personal Records:');
    for (const pr of prs) {
      lines.push(`• ${pr.exerciseName}: ${pr.detail}`);
    }
  } else {
    lines.push('Personal Records: No new PBs');
  }

  if (workout.exercises.length > 0) {
    lines.push('');
    lines.push('Exercises:');
    for (const ex of workout.exercises) {
      const name = resolveExerciseName(ex.exerciseId, ex.exerciseName);
      const groupTag = ex.supersetGroupId && supersetLabels[ex.supersetGroupId] ? `[${supersetLabels[ex.supersetGroupId]}] ` : '';
      const validSets = filterValidLoggedSets(ex.sets);
      const bestSet = validSets.reduce<{ weight: number; reps: number; rpe?: number } | null>(
        (best, cur) => (!best || cur.weight > best.weight ? cur : best),
        null
      );
      const topStr = bestSet
        ? `top ${bestSet.weight} kg × ${bestSet.reps}${typeof bestSet.rpe === 'number' ? ` @ RPE ${bestSet.rpe}` : ''}`
        : 'planned';
      lines.push(`• ${groupTag}${name} (${validSets.length} sets · ${topStr})`);
    }
  }

  if (workout.notes) {
    lines.push('');
    lines.push(`Note: ${workout.notes}`);
  }

  return lines.join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateCanvasLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (lines.length >= maxLines - 1) {
      const remaining = [current, ...words.slice(i)].filter(Boolean).join(' ');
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
      current = '';
    }
  }
  if (current) lines.push(truncateCanvasLine(ctx, current, maxWidth));
  return lines.slice(0, maxLines);
}

export async function renderWorkoutSharePng({
  workout,
  prs,
  totalPlannedSets,
  musclesTrained,
}: {
  workout: WorkoutLog;
  prs: WorkoutPRRecord[];
  totalPlannedSets?: number | null;
  musclesTrained?: string[];
}): Promise<{ blob: Blob; dataUrl: string }> {
  const width = 900;
  const pad = 56;
  const innerCardW = width - pad * 2 - 48;
  const metrics = getWorkoutShareMetrics(workout);
  const supersetLabels = getSupersetGroupLabels(workout.exercises || []);
  const resolvedMuscles = resolveShareMuscles(workout, musclesTrained);

  // Measure wrapped text on a scratch context first so long muscle/PB lists never clip or squeeze exercises
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  mctx.font = '700 48px system-ui, -apple-system, sans-serif';
  const titleLines = wrapCanvasText(mctx, metrics.workoutTitle, width - pad * 2, 2);

  mctx.font = '500 22px system-ui, -apple-system, sans-serif';
  const muscleText = resolvedMuscles.length > 0 ? resolvedMuscles.join(' · ') : 'None logged';
  const muscleLines = wrapCanvasText(mctx, muscleText, innerCardW, 4);
  const muscleLineH = 30;
  const muscleCardH = 52 + muscleLines.length * muscleLineH + 16;

  const maxShownPrs = 5;
  const shownPrs = prs.slice(0, maxShownPrs);
  const extraPrCount = Math.max(0, prs.length - maxShownPrs);
  const prWrappedItems = shownPrs.map((pr) =>
    wrapCanvasText(mctx, `${pr.exerciseName} — ${pr.detail}`, innerCardW, 2)
  );
  const prLineH = 30;
  const prItemGap = 8;
  const prContentH =
    prs.length === 0
      ? prLineH
      : prWrappedItems.reduce(
          (sum, lines, i) => sum + lines.length * prLineH + (i < prWrappedItems.length - 1 ? prItemGap : 0),
          0
        ) + (extraPrCount > 0 ? 32 : 0);
  const prCardH = 54 + prContentH + 18;

  const cardH = 128;
  const footerReserve = 86;
  const baseBodyY =
    148 +
    titleLines.length * 58 +
    12 +
    cardH +
    20 +
    muscleCardH +
    20 +
    prCardH +
    24;
  const minExRows = Math.min(Math.max(workout.exercises.length, 2), 6);
  const minExCardH = Math.max(260, 84 + minExRows * 62 + 30);
  const height = Math.max(1125, baseBodyY + minExCardH + footerReserve);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  // Flat charcoal canvas background (no gradients)
  ctx.fillStyle = '#0E0F10';
  ctx.fillRect(0, 0, width, height);

  // Top flat copper accent bar
  ctx.fillStyle = '#C87533';
  ctx.fillRect(0, 0, width, 10);

  // Brand tag & date
  ctx.fillStyle = '#C87533';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('SCULPTR LAB', pad, 76);

  ctx.fillStyle = '#9A9DA3';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  const dateWidth = ctx.measureText(metrics.dateLabel).width;
  ctx.fillText(metrics.dateLabel, width - pad - dateWidth, 76);

  // Title
  ctx.fillStyle = '#F2F2F0';
  ctx.font = '700 48px system-ui, -apple-system, sans-serif';
  let y = 148;
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += 58;
  }

  // Stats grid (3 cards)
  y += 12;
  const cardGap = 20;
  const cardW = (width - pad * 2 - cardGap * 2) / 3;
  const setsStatValue =
    typeof totalPlannedSets === 'number' &&
    totalPlannedSets >= metrics.totalSets &&
    totalPlannedSets > 0
      ? `${metrics.totalSets}/${totalPlannedSets}`
      : `${metrics.totalSets} / ${metrics.exerciseCount}`;
  const stats = [
    { label: 'DURATION', value: metrics.durationLabel },
    {
      label:
        typeof totalPlannedSets === 'number' && totalPlannedSets >= metrics.totalSets && totalPlannedSets > 0
          ? 'SETS DONE'
          : 'SETS / EX',
      value: setsStatValue,
    },
    { label: 'TOTAL VOLUME', value: `${metrics.totalVolume.toLocaleString()} kg` },
  ];

  stats.forEach((stat, idx) => {
    const cx = pad + idx * (cardW + cardGap);
    ctx.fillStyle = '#17181A';
    drawRoundedRect(ctx, cx, y, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = '#26282C';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#9A9DA3';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(stat.label, cx + 22, y + 42);

    ctx.fillStyle = idx === 2 ? '#C87533' : '#F2F2F0';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    const valueText = truncateCanvasLine(ctx, stat.value, cardW - 44);
    ctx.fillText(valueText, cx + 22, y + 92);
  });

  y += cardH + 20;

  // Trained muscles card (always shown; wrapped across lines inside card width)
  ctx.fillStyle = '#17181A';
  drawRoundedRect(ctx, pad, y, width - pad * 2, muscleCardH, 16);
  ctx.fill();
  ctx.strokeStyle = '#26282C';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#9A9DA3';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('MUSCLES TRAINED', pad + 24, y + 34);

  ctx.fillStyle = resolvedMuscles.length > 0 ? '#F2F2F0' : '#9A9DA3';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  muscleLines.forEach((line, idx) => {
    ctx.fillText(line, pad + 24, y + 66 + idx * muscleLineH);
  });

  y += muscleCardH + 20;

  // Personal Records card (always shown; explicit 'No new PBs' when none)
  ctx.fillStyle = '#17181A';
  drawRoundedRect(ctx, pad, y, width - pad * 2, prCardH, 16);
  ctx.fill();
  ctx.strokeStyle = prs.length > 0 ? '#C87533' : '#26282C';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = prs.length > 0 ? '#C87533' : '#9A9DA3';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('PERSONAL RECORDS', pad + 24, y + 34);

  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  if (prs.length === 0) {
    ctx.fillStyle = '#9A9DA3';
    ctx.fillText('No new PBs', pad + 24, y + 68);
  } else {
    let py = y + 68;
    ctx.fillStyle = '#F2F2F0';
    prWrappedItems.forEach((lines, idx) => {
      lines.forEach((line) => {
        ctx.fillText(line, pad + 24, py);
        py += prLineH;
      });
      if (idx < prWrappedItems.length - 1) py += prItemGap;
    });
    if (extraPrCount > 0) {
      ctx.fillStyle = '#C87533';
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(`+${extraPrCount} more ${extraPrCount === 1 ? 'PB' : 'PBs'}`, pad + 24, py + 4);
    }
  }

  y += prCardH + 24;

  // Exercise breakdown card
  const exCardH = Math.max(220, height - y - footerReserve);
  ctx.fillStyle = '#17181A';
  drawRoundedRect(ctx, pad, y, width - pad * 2, exCardH, 16);
  ctx.fill();
  ctx.strokeStyle = '#26282C';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#9A9DA3';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('SESSION BREAKDOWN', pad + 24, y + 44);

  const rowStart = y + 84;
  const maxRows = Math.max(3, Math.floor((exCardH - 110) / 62));
  const displayExercises = (workout.exercises || []).slice(0, maxRows);

  displayExercises.forEach((ex, idx) => {
    const ry = rowStart + idx * 62;
    const name = resolveExerciseName(ex.exerciseId, ex.exerciseName);
    const groupTag = ex.supersetGroupId && supersetLabels[ex.supersetGroupId]
      ? `${supersetLabels[ex.supersetGroupId]} · `
      : '';
    const validSets = filterValidLoggedSets(ex.sets);
    const bestSet = validSets.reduce<{ weight: number; reps: number; rpe?: number } | null>(
      (best, cur) => (!best || cur.weight > best.weight ? cur : best),
      null
    );
    const rightText = bestSet
      ? `${validSets.length} sets · ${bestSet.weight} kg × ${bestSet.reps}${typeof bestSet.rpe === 'number' ? ` · RPE ${bestSet.rpe}` : ''}`
      : `${validSets.length} sets`;

    ctx.fillStyle = '#9A9DA3';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    const rightW = ctx.measureText(rightText).width;
    ctx.fillText(rightText, width - pad - 24 - rightW, ry);

    ctx.fillStyle = '#F2F2F0';
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    const maxNameW = width - pad * 2 - 48 - rightW - 20;
    const clippedName = wrapCanvasText(ctx, `${groupTag}${name}`, Math.max(180, maxNameW), 1)[0];
    ctx.fillText(clippedName, pad + 24, ry);

    if (idx < displayExercises.length - 1) {
      ctx.strokeStyle = '#26282C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad + 24, ry + 22);
      ctx.lineTo(width - pad - 24, ry + 22);
      ctx.stroke();
    }
  });

  if (workout.exercises.length > maxRows) {
    const remaining = workout.exercises.length - maxRows;
    ctx.fillStyle = '#C87533';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(`+${remaining} more ${remaining === 1 ? 'exercise' : 'exercises'}`, pad + 24, y + exCardH - 22);
  }

  // Footer
  ctx.fillStyle = '#9A9DA3';
  ctx.font = '500 20px system-ui, -apple-system, sans-serif';
  const rpeFooter =
    metrics.averageRpe !== null
      ? `Avg RPE ${metrics.averageRpe}`
      : typeof workout.sessionRPE === 'number'
      ? `Session RPE ${workout.sessionRPE}/10`
      : 'Train · Measure · Recover';
  ctx.fillText(rpeFooter, pad, height - 38);

  const brandRight = 'sculptr.lab';
  const brandW = ctx.measureText(brandRight).width;
  ctx.fillText(brandRight, width - pad - brandW, height - 38);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode PNG.'));
    }, 'image/png');
  });

  return { blob, dataUrl };
}

export async function executeWorkoutShare({
  title,
  text,
  blob,
  filename,
}: {
  title: string;
  text: string;
  blob: Blob | null;
  filename: string;
}): Promise<{ status: 'shared' | 'cancelled' | 'fallback' }> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (blob && typeof File !== 'undefined') {
        const file = new File([blob], filename, { type: 'image/png' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return { status: 'shared' };
        }
      }
      await navigator.share({ title, text });
      return { status: 'shared' };
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return { status: 'cancelled' };
      }
      return { status: 'fallback' };
    }
  }
  return { status: 'fallback' };
}
