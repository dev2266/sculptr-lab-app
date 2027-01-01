import type { SubMuscleId } from './subMuscles';

/**
 * Single source of truth for all 31 sub-muscle anatomical regions (representing
 * all 37 front + back view entries bilaterally via |x| symmetry across X = 0)
 * in normalized `wrapper` model-local coordinates:
 *   y in [-0.90, +0.90], |x| <= 0.342, z in [-0.156, +0.156].
 *
 * Calibrated directly against vertex cross-sections of `public/assets/ecorche.glb`
 * (`Object_4` musculature after `buildSymmetricMuscularGeometry` + uniform scale).
 *
 * Both the WebGL fragment shader (`Ecorche3DViewer.tsx`) and CPU raycast hit-test
 * (`classifySurfacePoint`) evaluate the exact same mathematical SDF so displayed
 * boundaries, recovery fills, and tap targets match 1:1 at every yaw angle.
 */
export interface EcorcheRegionDef {
  index: number;
  subId: SubMuscleId;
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
  // Front — Chest (z torso front +0.01..+0.118)
  { index: 0,  subId: 'chest-upper',       cx: 0.072, cy: 0.525, cz:  0.080, tiltZ:  0.22, rx: 0.072, ry: 0.045, rz: 0.060, nzDir:  1, nxMin: 0.00, zSplit:  0.005 },
  { index: 1,  subId: 'chest-mid',         cx: 0.082, cy: 0.455, cz:  0.095, tiltZ:  0.05, rx: 0.080, ry: 0.048, rz: 0.065, nzDir:  1, nxMin: 0.00, zSplit:  0.005 },
  { index: 2,  subId: 'chest-lower',       cx: 0.080, cy: 0.395, cz:  0.088, tiltZ: -0.16, rx: 0.078, ry: 0.042, rz: 0.062, nzDir:  1, nxMin: 0.00, zSplit:  0.005 },

  // Delts (z mid -0.035)
  { index: 3,  subId: 'delt-front',        cx: 0.192, cy: 0.505, cz:  0.018, tiltZ: -0.35, rx: 0.056, ry: 0.068, rz: 0.055, nzDir:  1, nxMin: 0.00, zSplit: -0.035 },
  { index: 4,  subId: 'delt-side',         cx: 0.228, cy: 0.505, cz: -0.035, tiltZ: -0.22, rx: 0.052, ry: 0.072, rz: 0.058, nzDir:  0, nxMin: 0.30, zSplit: -0.035 },
  { index: 5,  subId: 'delt-rear',         cx: 0.195, cy: 0.505, cz: -0.092, tiltZ:  0.28, rx: 0.058, ry: 0.068, rz: 0.055, nzDir: -1, nxMin: 0.00, zSplit: -0.035 },

  // Upper Arm — Biceps (anterior, z_mid -0.083)
  { index: 6,  subId: 'biceps-long',       cx: 0.260, cy: 0.340, cz: -0.038, tiltZ:  0.26, rx: 0.044, ry: 0.095, rz: 0.048, nzDir:  1, nxMin: 0.00, zSplit: -0.083 },
  { index: 7,  subId: 'biceps-short',      cx: 0.226, cy: 0.340, cz: -0.042, tiltZ:  0.24, rx: 0.040, ry: 0.092, rz: 0.048, nzDir:  1, nxMin: 0.00, zSplit: -0.083 },

  // Forearms (z_mid -0.059)
  { index: 8,  subId: 'forearm-flexors',   cx: 0.292, cy: 0.150, cz: -0.020, tiltZ:  0.16, rx: 0.048, ry: 0.105, rz: 0.050, nzDir:  1, nxMin: 0.00, zSplit: -0.062 },
  { index: 9,  subId: 'forearm-extensors', cx: 0.296, cy: 0.150, cz: -0.092, tiltZ:  0.16, rx: 0.050, ry: 0.105, rz: 0.052, nzDir: -1, nxMin: 0.00, zSplit: -0.056 },

  // Abs & Obliques
  { index: 10, subId: 'abs-upper',         cx: 0.036, cy: 0.285, cz:  0.098, tiltZ:  0.00, rx: 0.052, ry: 0.082, rz: 0.058, nzDir:  1, nxMin: 0.00, zSplit:  0.025 },
  { index: 11, subId: 'abs-lower',         cx: 0.034, cy: 0.145, cz:  0.088, tiltZ:  0.00, rx: 0.050, ry: 0.084, rz: 0.058, nzDir:  1, nxMin: 0.00, zSplit:  0.020 },
  { index: 12, subId: 'obliques',          cx: 0.118, cy: 0.220, cz:  0.042, tiltZ: -0.10, rx: 0.050, ry: 0.125, rz: 0.068, nzDir:  0, nxMin: 0.22, zSplit: -0.020 },

  // Thigh — Quads (front, z_mid -0.019)
  { index: 13, subId: 'quad-rf',           cx: 0.096, cy: -0.220, cz: 0.032, tiltZ: -0.08, rx: 0.038, ry: 0.142, rz: 0.052, nzDir:  1, nxMin: 0.00, zSplit: -0.022 },
  { index: 14, subId: 'quad-vl',           cx: 0.148, cy: -0.235, cz: 0.005, tiltZ: -0.10, rx: 0.044, ry: 0.138, rz: 0.058, nzDir:  1, nxMin: 0.10, zSplit: -0.035 },
  { index: 15, subId: 'quad-vm',           cx: 0.068, cy: -0.295, cz: 0.018, tiltZ:  0.12, rx: 0.038, ry: 0.098, rz: 0.052, nzDir:  1, nxMin: 0.00, zSplit: -0.025 },

  // Calves (z_mid -0.075, wrap front/side/back cleanly)
  { index: 16, subId: 'calf-gastroc-med',  cx: 0.092, cy: -0.565, cz: -0.088, tiltZ: 0.00, rx: 0.040, ry: 0.095, rz: 0.072, nzDir:  0, nxMin: 0.00, zSplit: -0.045 },
  { index: 17, subId: 'calf-gastroc-lat',  cx: 0.148, cy: -0.565, cz: -0.088, tiltZ: 0.00, rx: 0.042, ry: 0.095, rz: 0.072, nzDir:  0, nxMin: 0.00, zSplit: -0.045 },
  { index: 18, subId: 'calf-soleus',       cx: 0.118, cy: -0.710, cz: -0.082, tiltZ: 0.00, rx: 0.052, ry: 0.076, rz: 0.068, nzDir:  0, nxMin: 0.00, zSplit: -0.045 },

  // Back — Traps
  { index: 19, subId: 'traps-upper',       cx: 0.052, cy:  0.595, cz: -0.082, tiltZ: -0.42, rx: 0.082, ry: 0.058, rz: 0.072, nzDir: -1, nxMin: 0.00, zSplit: -0.015 },
  { index: 20, subId: 'traps-mid',         cx: 0.058, cy:  0.502, cz: -0.118, tiltZ:  0.00, rx: 0.082, ry: 0.062, rz: 0.062, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },
  { index: 21, subId: 'traps-lower',       cx: 0.042, cy:  0.400, cz: -0.112, tiltZ:  0.35, rx: 0.072, ry: 0.064, rz: 0.060, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },

  // Back — Triceps (posterior, z_mid -0.083)
  { index: 22, subId: 'triceps-long',      cx: 0.225, cy:  0.360, cz: -0.122, tiltZ: -0.24, rx: 0.042, ry: 0.082, rz: 0.050, nzDir: -1, nxMin: 0.00, zSplit: -0.080 },
  { index: 23, subId: 'triceps-lat',       cx: 0.262, cy:  0.372, cz: -0.105, tiltZ: -0.28, rx: 0.044, ry: 0.072, rz: 0.052, nzDir: -1, nxMin: 0.15, zSplit: -0.075 },
  { index: 24, subId: 'triceps-med',       cx: 0.254, cy:  0.285, cz: -0.115, tiltZ: -0.22, rx: 0.045, ry: 0.058, rz: 0.052, nzDir: -1, nxMin: 0.00, zSplit: -0.078 },

  // Back — Lats
  { index: 25, subId: 'lats-upper',        cx: 0.118, cy:  0.370, cz: -0.088, tiltZ: -0.28, rx: 0.068, ry: 0.074, rz: 0.068, nzDir: -1, nxMin: 0.00, zSplit: -0.015 },
  { index: 26, subId: 'lats-lower',        cx: 0.095, cy:  0.235, cz: -0.082, tiltZ: -0.18, rx: 0.068, ry: 0.084, rz: 0.068, nzDir: -1, nxMin: 0.00, zSplit: -0.015 },

  // Back — Glutes
  { index: 27, subId: 'glutes-max',        cx: 0.082, cy:  0.000, cz: -0.098, tiltZ:  0.08, rx: 0.076, ry: 0.088, rz: 0.068, nzDir: -1, nxMin: 0.00, zSplit: -0.010 },
  { index: 28, subId: 'glutes-med',        cx: 0.125, cy:  0.085, cz: -0.055, tiltZ: -0.25, rx: 0.056, ry: 0.058, rz: 0.065, nzDir: -1, nxMin: 0.00, zSplit: -0.010 },

  // Back — Hamstrings
  { index: 29, subId: 'ham-bf',            cx: 0.134, cy: -0.245, cz: -0.065, tiltZ: -0.08, rx: 0.046, ry: 0.138, rz: 0.058, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },
  { index: 30, subId: 'ham-st',            cx: 0.076, cy: -0.245, cz: -0.068, tiltZ:  0.06, rx: 0.044, ry: 0.136, rz: 0.056, nzDir: -1, nxMin: 0.00, zSplit: -0.020 },
] as const;

export const ECORCHE_REGION_COUNT = ECORCHE_REGION_DEFS.length;

export interface RegionClassification {
  subId: SubMuscleId;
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
  let d = (Math.hypot(ux, uy, uz) - 1.0) * minR;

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
    index: bestIdx,
    d1,
    d2,
  };
}
