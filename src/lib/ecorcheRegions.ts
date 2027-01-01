import type { SubMuscleId } from './subMuscles';

/**
 * Single source of truth for all 31 sub-muscle anatomical regions (representing
 * all 37 front + back view entries bilaterally via |x| symmetry across X = 0)
 * in normalized `wrapper` model-local coordinates:
 *   y in [-0.90, +0.90], |x| <= 0.336, z in [-0.151, +0.151].
 *
 * Calibrated directly against real vertex cross-sections of `public/assets/ecorche.glb`
 * (`Object_4` musculature after `buildSymmetricMuscularGeometry` + uniform scale).
 *
 * Selection highlighting uses `groupId`:
 * - Multi-head / sub-region muscle groups (chest, quads, lats, hamstrings, glutes,
 *   calves, biceps, triceps, traps, abs) share a `groupId` so selecting any member
 *   highlights the ENTIRE anatomical muscle group bilaterally as one crisp seamless
 *   neon contour, while tap classification still returns the exact tapped `SubMuscleId`
 *   for the detail sheet and individual recovery tints.
 * - Distinct deltoid heads stay separate so front/side/rear caps read cleanly.
 *
 * `shape`:
 * - 0 = smooth ellipsoid (rounded caps / limbs)
 * - 1 = rounded superellipse plate (p=4 in XY) for broad torso/pec/lat/ab/trap plates
 *   so regions fill full width + height cleanly instead of pinching into narrow ovals.
 */
export const REGION_GROUP_IDS = {
  chest: 0,
  'delt-front': 3,
  'delt-side': 4,
  'delt-rear': 5,
  biceps: 6,
  'forearm-flexors': 7,
  'forearm-extensors': 8,
  abs: 9,
  obliques: 10,
  quads: 11,
  calves: 12,
  traps: 13,
  triceps: 14,
  lats: 15,
  glutes: 16,
  hams: 17,
} as const;

export interface EcorcheRegionDef {
  index: number;
  subId: SubMuscleId;
  /** Highlight group ID (regions sharing a groupId highlight together on selection). */
  groupId: number;
  /** 0 = smooth ellipsoid, 1 = rounded anatomical plate (superellipse p=4 in XY). */
  shape: 0 | 1;
  /** Center in right-half (+X) normalized coordinates; evaluated with abs(x). */
  cx: number;
  cy: number;
  cz: number;
  /** Rotation in the XY plane (radians) aligning principal belly axis. */
  tiltZ: number;
  /** Semi-axes (rx, ry, rz) in normalized model units. */
  rx: number;
  ry: number;
  rz: number;
  /** +1 front-only, -1 back-only, 0 wraps lateral/medial flanks safely. */
  nzDir: -1 | 0 | 1;
  /** Minimum abs(normal.x) preference for lateral muscles (0 = none). */
  nxMin: number;
  /** Anatomical front/back split depth Z calibrated per body segment. */
  zSplit: number;
}

export const ECORCHE_REGION_DEFS: readonly EcorcheRegionDef[] = [
  // Front — Chest (clavicle y≈0.565 → inframammary crease y≈0.398; sternum |x|≈0.008 → groove |x|≈0.165)
  // Upper/Mid/Lower share `groupId: REGION_GROUP_IDS.chest` so selecting ANY chest sub-region
  // fills the ENTIRE pectoralis major bilaterally from clavicle to lower pec edge, sternum to armpit,
  // while tap classification still preserves exact Upper/Middle/Lower chest for the detail sheet.
  { index: 0,  subId: 'chest-upper',       groupId: REGION_GROUP_IDS.chest,                shape: 1, cx: 0.084, cy: 0.542, cz:  0.074, tiltZ:  0.14, rx: 0.079, ry: 0.029, rz: 0.068, nzDir:  1, nxMin: 0.00, zSplit:  0.005 },
  { index: 1,  subId: 'chest-mid',         groupId: REGION_GROUP_IDS.chest,                shape: 1, cx: 0.085, cy: 0.478, cz:  0.102, tiltZ:  0.03, rx: 0.081, ry: 0.041, rz: 0.074, nzDir:  1, nxMin: 0.00, zSplit:  0.005 },
  { index: 2,  subId: 'chest-lower',       groupId: REGION_GROUP_IDS.chest,                shape: 1, cx: 0.084, cy: 0.415, cz:  0.098, tiltZ: -0.08, rx: 0.077, ry: 0.026, rz: 0.072, nzDir:  1, nxMin: 0.00, zSplit:  0.005 },

  // Delts (z mid -0.035) — generous rounded caps per head
  { index: 3,  subId: 'delt-front',        groupId: REGION_GROUP_IDS['delt-front'],        shape: 0, cx: 0.194, cy: 0.506, cz:  0.020, tiltZ: -0.32, rx: 0.062, ry: 0.072, rz: 0.058, nzDir:  1, nxMin: 0.00, zSplit: -0.035 },
  { index: 4,  subId: 'delt-side',         groupId: REGION_GROUP_IDS['delt-side'],         shape: 0, cx: 0.228, cy: 0.505, cz: -0.035, tiltZ: -0.22, rx: 0.058, ry: 0.076, rz: 0.062, nzDir:  0, nxMin: 0.28, zSplit: -0.035 },
  { index: 5,  subId: 'delt-rear',         groupId: REGION_GROUP_IDS['delt-rear'],         shape: 0, cx: 0.195, cy: 0.505, cz: -0.095, tiltZ:  0.26, rx: 0.064, ry: 0.072, rz: 0.058, nzDir: -1, nxMin: 0.00, zSplit: -0.035 },

  // Upper Arm — Biceps (shared groupId highlights full biceps belly bilaterally)
  { index: 6,  subId: 'biceps-long',       groupId: REGION_GROUP_IDS.biceps,               shape: 0, cx: 0.260, cy: 0.340, cz: -0.036, tiltZ:  0.26, rx: 0.048, ry: 0.102, rz: 0.052, nzDir:  1, nxMin: 0.00, zSplit: -0.083 },
  { index: 7,  subId: 'biceps-short',      groupId: REGION_GROUP_IDS.biceps,               shape: 0, cx: 0.226, cy: 0.340, cz: -0.040, tiltZ:  0.24, rx: 0.045, ry: 0.098, rz: 0.052, nzDir:  1, nxMin: 0.00, zSplit: -0.083 },

  // Forearms
  { index: 8,  subId: 'forearm-flexors',   groupId: REGION_GROUP_IDS['forearm-flexors'],   shape: 0, cx: 0.292, cy: 0.150, cz: -0.018, tiltZ:  0.16, rx: 0.052, ry: 0.112, rz: 0.054, nzDir:  1, nxMin: 0.00, zSplit: -0.062 },
  { index: 9,  subId: 'forearm-extensors', groupId: REGION_GROUP_IDS['forearm-extensors'], shape: 0, cx: 0.296, cy: 0.150, cz: -0.092, tiltZ:  0.16, rx: 0.054, ry: 0.112, rz: 0.056, nzDir: -1, nxMin: 0.00, zSplit: -0.056 },

  // Abs (rounded plate union covering full six-pack) & Obliques
  { index: 10, subId: 'abs-upper',         groupId: REGION_GROUP_IDS.abs,                  shape: 1, cx: 0.038, cy: 0.305, cz:  0.105, tiltZ:  0.00, rx: 0.054, ry: 0.078, rz: 0.064, nzDir:  1, nxMin: 0.00, zSplit:  0.020 },
  { index: 11, subId: 'abs-lower',         groupId: REGION_GROUP_IDS.abs,                  shape: 1, cx: 0.036, cy: 0.152, cz:  0.092, tiltZ:  0.00, rx: 0.052, ry: 0.082, rz: 0.064, nzDir:  1, nxMin: 0.00, zSplit:  0.020 },
  { index: 12, subId: 'obliques',          groupId: REGION_GROUP_IDS.obliques,             shape: 1, cx: 0.122, cy: 0.235, cz:  0.044, tiltZ: -0.08, rx: 0.046, ry: 0.128, rz: 0.072, nzDir:  0, nxMin: 0.20, zSplit: -0.020 },

  // Thigh — Quads (shared groupId fills WHOLE quad group on BOTH thighs seamlessly!)
  { index: 13, subId: 'quad-rf',           groupId: REGION_GROUP_IDS.quads,                shape: 0, cx: 0.098, cy: -0.215, cz: 0.038, tiltZ: -0.07, rx: 0.048, ry: 0.165, rz: 0.064, nzDir:  1, nxMin: 0.00, zSplit: -0.025 },
  { index: 14, subId: 'quad-vl',           groupId: REGION_GROUP_IDS.quads,                shape: 0, cx: 0.152, cy: -0.228, cz: 0.006, tiltZ: -0.09, rx: 0.054, ry: 0.162, rz: 0.068, nzDir:  1, nxMin: 0.08, zSplit: -0.040 },
  { index: 15, subId: 'quad-vm',           groupId: REGION_GROUP_IDS.quads,                shape: 0, cx: 0.068, cy: -0.278, cz: 0.020, tiltZ:  0.10, rx: 0.048, ry: 0.122, rz: 0.062, nzDir:  1, nxMin: 0.00, zSplit: -0.028 },

  // Calves (shared groupId fills whole calf bilaterally)
  { index: 16, subId: 'calf-gastroc-med',  groupId: REGION_GROUP_IDS.calves,               shape: 0, cx: 0.092, cy: -0.562, cz: -0.086, tiltZ: 0.00, rx: 0.044, ry: 0.102, rz: 0.076, nzDir:  0, nxMin: 0.00, zSplit: -0.045 },
  { index: 17, subId: 'calf-gastroc-lat',  groupId: REGION_GROUP_IDS.calves,               shape: 0, cx: 0.148, cy: -0.562, cz: -0.086, tiltZ: 0.00, rx: 0.046, ry: 0.102, rz: 0.076, nzDir:  0, nxMin: 0.00, zSplit: -0.045 },
  { index: 18, subId: 'calf-soleus',       groupId: REGION_GROUP_IDS.calves,               shape: 0, cx: 0.118, cy: -0.708, cz: -0.080, tiltZ: 0.00, rx: 0.056, ry: 0.082, rz: 0.072, nzDir:  0, nxMin: 0.00, zSplit: -0.045 },

  // Back — Traps (shared groupId fills full trapezius diamond bilaterally)
  { index: 19, subId: 'traps-upper',       groupId: REGION_GROUP_IDS.traps,                shape: 1, cx: 0.056, cy:  0.592, cz: -0.095, tiltZ: -0.34, rx: 0.082, ry: 0.052, rz: 0.072, nzDir: -1, nxMin: 0.00, zSplit: -0.015 },
  { index: 20, subId: 'traps-mid',         groupId: REGION_GROUP_IDS.traps,                shape: 1, cx: 0.058, cy:  0.502, cz: -0.125, tiltZ:  0.00, rx: 0.082, ry: 0.056, rz: 0.068, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },
  { index: 21, subId: 'traps-lower',       groupId: REGION_GROUP_IDS.traps,                shape: 1, cx: 0.040, cy:  0.405, cz: -0.118, tiltZ:  0.22, rx: 0.064, ry: 0.060, rz: 0.066, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },

  // Back — Triceps (shared groupId fills full triceps horseshoe bilaterally)
  { index: 22, subId: 'triceps-long',      groupId: REGION_GROUP_IDS.triceps,              shape: 0, cx: 0.224, cy:  0.358, cz: -0.122, tiltZ: -0.24, rx: 0.048, ry: 0.092, rz: 0.056, nzDir: -1, nxMin: 0.00, zSplit: -0.080 },
  { index: 23, subId: 'triceps-lat',       groupId: REGION_GROUP_IDS.triceps,              shape: 0, cx: 0.264, cy:  0.370, cz: -0.105, tiltZ: -0.28, rx: 0.048, ry: 0.080, rz: 0.056, nzDir: -1, nxMin: 0.14, zSplit: -0.075 },
  { index: 24, subId: 'triceps-med',       groupId: REGION_GROUP_IDS.triceps,              shape: 0, cx: 0.254, cy:  0.282, cz: -0.114, tiltZ: -0.22, rx: 0.050, ry: 0.066, rz: 0.056, nzDir: -1, nxMin: 0.00, zSplit: -0.078 },

  // Back — Lats (shared groupId fills ENTIRE broad V-taper lat wing from armpit y≈0.47 down to lower back y≈0.15!)
  { index: 25, subId: 'lats-upper',        groupId: REGION_GROUP_IDS.lats,                 shape: 1, cx: 0.118, cy:  0.378, cz: -0.098, tiltZ: -0.22, rx: 0.076, ry: 0.088, rz: 0.080, nzDir: -1, nxMin: 0.00, zSplit: -0.015 },
  { index: 26, subId: 'lats-lower',        groupId: REGION_GROUP_IDS.lats,                 shape: 1, cx: 0.096, cy:  0.242, cz: -0.084, tiltZ: -0.16, rx: 0.072, ry: 0.092, rz: 0.080, nzDir: -1, nxMin: 0.00, zSplit: -0.015 },

  // Back — Glutes (shared groupId fills full glute region bilaterally)
  { index: 27, subId: 'glutes-max',        groupId: REGION_GROUP_IDS.glutes,               shape: 0, cx: 0.084, cy:  0.002, cz: -0.102, tiltZ:  0.08, rx: 0.084, ry: 0.096, rz: 0.076, nzDir: -1, nxMin: 0.00, zSplit: -0.010 },
  { index: 28, subId: 'glutes-med',        groupId: REGION_GROUP_IDS.glutes,               shape: 0, cx: 0.128, cy:  0.088, cz: -0.062, tiltZ: -0.24, rx: 0.064, ry: 0.064, rz: 0.072, nzDir: -1, nxMin: 0.00, zSplit: -0.010 },

  // Back — Hamstrings (shared groupId fills full posterior thigh bilaterally)
  { index: 29, subId: 'ham-bf',            groupId: REGION_GROUP_IDS.hams,                 shape: 0, cx: 0.136, cy: -0.245, cz: -0.065, tiltZ: -0.07, rx: 0.054, ry: 0.158, rz: 0.066, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },
  { index: 30, subId: 'ham-st',            groupId: REGION_GROUP_IDS.hams,                 shape: 0, cx: 0.074, cy: -0.245, cz: -0.068, tiltZ:  0.06, rx: 0.052, ry: 0.156, rz: 0.064, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },
] as const;

export const ECORCHE_REGION_COUNT = ECORCHE_REGION_DEFS.length;

export interface RegionClassification {
  subId: SubMuscleId;
  groupId: number;
  index: number;
  d1: number;
  d2: number;
}

/**
 * Signed distance for one anatomical region evaluated in symmetric (+X)
 * normalized `wrapper` space. Mirrors the GLSL fragment function bit-for-bit.
 */
export function sdEcorcheRegion(
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
  reg: EcorcheRegionDef
): number {
  const ax = Math.abs(px);
  const nLen = Math.hypot(nx, ny, nz) || 1;
  const anx = Math.abs(nx) / nLen;
  const nnz = nz / nLen;

  const dx = ax - reg.cx;
  const dy = py - reg.cy;
  const dz = pz - reg.cz;

  const cosT = Math.cos(reg.tiltZ);
  const sinT = Math.sin(reg.tiltZ);
  const qx = dx * cosT + dy * sinT;
  const qy = -dx * sinT + dy * cosT;
  const qz = dz;

  const ux = qx / reg.rx;
  const uy = qy / reg.ry;
  const uz = qz / reg.rz;

  const minR = Math.min(reg.rx, reg.ry, reg.rz);
  let rNorm: number;
  if (reg.shape === 1) {
    // Superellipse (p=4) in XY gives broad anatomical chest/lat/ab/trap plates
    // with soft rounded corners rather than pinched ovals or horizontal slivers.
    const u2x = ux * ux;
    const u2y = uy * uy;
    const xy = Math.pow(u2x * u2x + u2y * u2y, 0.25);
    rNorm = Math.hypot(xy, uz);
  } else {
    rNorm = Math.hypot(ux, uy, uz);
  }

  let d = (rNorm - 1.0) * minR;

  if (reg.nzDir > 0) {
    d += Math.max(0, 0.04 - nnz) * 0.36 + Math.max(0, reg.zSplit - pz) * 0.9;
  } else if (reg.nzDir < 0) {
    d += Math.max(0, nnz + 0.04) * 0.36 + Math.max(0, pz - reg.zSplit) * 0.9;
  }

  if (reg.nxMin > 0) {
    d += Math.max(0, reg.nxMin - anx) * 0.24;
  }

  return d;
}

/**
 * Classifies a model-local hit point + surface normal (in normalized `wrapper`
 * space) against the shared 31 sub-muscle SDF regions.
 * Returns null if the point lies outside all muscle boundaries (e.g. head,
 * neck, hands, feet, or non-muscle gaps).
 */
export function classifySurfacePoint(
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number
): RegionClassification | null {
  let d1 = 1e6;
  let d2 = 1e6;
  let bestIdx = -1;

  for (let i = 0; i < ECORCHE_REGION_DEFS.length; i++) {
    const reg = ECORCHE_REGION_DEFS[i];
    if (Math.abs(py - reg.cy) > reg.ry + 0.14) continue;
    const d = sdEcorcheRegion(px, py, pz, nx, ny, nz, reg);
    if (d < d1) {
      d2 = d1;
      d1 = d;
      bestIdx = i;
    } else if (d < d2) {
      d2 = d;
    }
  }

  if (bestIdx < 0 || d1 > 0.002) {
    return null;
  }

  return {
    subId: ECORCHE_REGION_DEFS[bestIdx].subId,
    groupId: ECORCHE_REGION_DEFS[bestIdx].groupId,
    index: bestIdx,
    d1,
    d2,
  };
}
