import type { SubMuscleId } from './subMuscles';
import { SUB_MUSCLE_FACES } from './subMuscleGeometry';

export interface EcorcheHotspotAnchor {
  id: string;
  subId: SubMuscleId;
  view: 'front' | 'back';
  side: 'left' | 'right' | 'center';
  /** Normalized horizontal offset relative to figure half-width (-1..1). */
  nx: number;
  /** Normalized vertical coordinate relative to figure bounds (-1 bottom .. +1 top). */
  ny: number;
}

const FRONT_CENTER_X = 323;
const BACK_CENTER_X = 877;
const FIGURE_HALF_SPAN_X = 175;
const FIGURE_TOP_Y = 112;
const FIGURE_BOTTOM_Y = 1351;

function parseFaceCentroid(d: string): { cx: number; cy: number } {
  const nums = d.match(/-?\d+(\.\d+)?/g);
  if (!nums || nums.length < 2) return { cx: 0, cy: 0 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i]);
    const y = Number(nums[i + 1]);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

/**
 * Since the 3D écorché is presented symmetrically (both left and right sides
 * muscular), alternating visible bilateral pins across left/right keeps each pin
 * centered squarely on its muscle belly while maintaining >=44px separation
 * on 390px mobile viewports without overlapping neighbors.
 */
const PREFERRED_PIN_SIDE: Partial<Record<string, 'left' | 'right'>> = {
  // Front (18 sub-muscles)
  'front:chest-upper': 'left',
  'front:chest-mid': 'right',
  'front:chest-lower': 'left',
  'front:delt-front': 'left',
  'front:delt-side': 'right',
  'front:biceps-long': 'left',
  'front:biceps-short': 'right',
  'front:forearm-extensors': 'left',
  'front:forearm-flexors': 'right',
  'front:obliques': 'right',
  'front:quad-vl': 'left',
  'front:quad-rf': 'right',
  'front:quad-vm': 'left',
  'front:calf-gastroc-lat': 'left',
  'front:calf-gastroc-med': 'right',
  'front:calf-soleus': 'left',

  // Back (19 sub-muscles)
  'back:traps-mid': 'right',
  'back:traps-lower': 'left',
  'back:delt-rear': 'left',
  'back:delt-side': 'right',
  'back:triceps-lat': 'left',
  'back:triceps-long': 'right',
  'back:triceps-med': 'left',
  'back:forearm-extensors': 'left',
  'back:forearm-flexors': 'right',
  'back:lats-upper': 'left',
  'back:lats-lower': 'right',
  'back:glutes-med': 'left',
  'back:glutes-max': 'right',
  'back:ham-bf': 'left',
  'back:ham-st': 'right',
  'back:calf-gastroc-lat': 'left',
  'back:calf-gastroc-med': 'right',
  'back:calf-soleus': 'left',
};

/**
 * Small anatomical pin adjustments (staying inside each muscle's boundary) so
 * adjacent pins never overlap centers within a 44x44 tap target on 390px mobile.
 */
const PIN_SPACING_OFFSETS: Partial<Record<string, { dx?: number; dy?: number }>> = {
  'front:chest-upper': { dy: 0.03 },
  'front:chest-lower': { dx: -0.02, dy: 0.005 },
  'front:abs-upper': { dy: -0.01 },
  'front:abs-lower': { dy: -0.025 },
  'front:quad-vl': { dy: 0.03 },
  'front:quad-vm': { dx: 0.03, dy: -0.02 },
  'front:calf-gastroc-lat': { dy: 0.035 },
  'front:calf-soleus': { dy: -0.025 },
  'back:traps-upper': { dy: 0.045 },
  'back:traps-lower': { dx: 0.09, dy: -0.035 },
  'back:delt-rear': { dx: 0.06, dy: 0.035 },
  'back:lats-upper': { dx: 0.04, dy: -0.04 },
  'back:lats-lower': { dx: 0.02, dy: -0.05 },
  'back:triceps-lat': { dx: -0.06, dy: 0.02 },
  'back:triceps-long': { dy: -0.04 },
  'back:triceps-med': { dx: -0.03, dy: -0.05 },
  'back:calf-gastroc-lat': { dy: 0.035 },
  'back:calf-soleus': { dy: -0.025 },
};

export interface EcorchePinSpec extends EcorcheHotspotAnchor {
  showPin: boolean;
}

export const ECORCHE_HOTSPOT_ANCHORS: readonly EcorchePinSpec[] = (() => {
  const anchors: EcorchePinSpec[] = [];
  const pinShownKey = new Set<string>();

  for (const face of SUB_MUSCLE_FACES) {
    const { cx, cy } = parseFaceCentroid(face.d);
    const centerX = face.view === 'front' ? FRONT_CENTER_X : BACK_CENTER_X;
    let nx = (cx - centerX) / FIGURE_HALF_SPAN_X;
    let ny = 1 - ((cy - FIGURE_TOP_Y) / (FIGURE_BOTTOM_Y - FIGURE_TOP_Y)) * 2;

    const dedupKey = `${face.view}:${face.subId}`;
    const preferredSide = PREFERRED_PIN_SIDE[dedupKey] ?? 'left';
    const shouldShow =
      face.side === 'center' ||
      (face.side === preferredSide && !pinShownKey.has(dedupKey));

    if (shouldShow) {
      pinShownKey.add(dedupKey);
      const offset = PIN_SPACING_OFFSETS[dedupKey];
      if (offset) {
        nx += offset.dx ?? 0;
        ny += offset.dy ?? 0;
      }
    }

    anchors.push({
      id: face.id,
      subId: face.subId,
      view: face.view,
      side: face.side,
      nx,
      ny,
      showPin: shouldShow,
    });
  }

  return anchors;
})();
