import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { SubMuscleId, SubMuscleStatus } from '../lib/subMuscles';
import {
  ECORCHE_REGION_COUNT,
  ECORCHE_REGION_DEFS,
  classifySurfacePoint,
} from '../lib/ecorcheRegions';
import { cn } from '../lib/utils';

export type EcorcheView = 'front' | 'back';

interface Ecorche3DViewerProps {
  view: EcorcheView;
  statuses: Record<SubMuscleId, SubMuscleStatus>;
  selectedSubMuscleId: SubMuscleId | null;
  onSelectSubMuscle: (subId: SubMuscleId) => void;
  onClearSelection?: () => void;
  onViewChangeFromDrag?: (view: EcorcheView) => void;
  onReady?: () => void;
  onLoadProgress?: (percent: number) => void;
  onFallbackRequired?: (reason: string) => void;
  isExpanded?: boolean;
  variant?: 'home' | 'body';
  resetSignal?: number;
  viewSnapSignal?: number;
  cameraDistance?: number;
  targetY?: number;
  className?: string;
}

const TARGET_HEIGHT = 1.80;
const FRONT_AZIMUTH = 0;
const BACK_AZIMUTH = Math.PI;
const DEFAULT_POLAR = Math.PI * 0.488;
const FIXED_FOV = 34;
const FIXED_CAMERA_DISTANCE = 5.05;
const FIXED_TARGET_Y = -0.26;
const MODEL_URL = '/assets/ecorche.glb';
const LOAD_TIMEOUT_MS = 25_000;
const MIDLINE_X_EPS = 0.000015;
const SEL_FADE_IN_DURATION_S = 0.22;
const SEL_FADE_OUT_DURATION_S = 0.24;
const HOV_FADE_DURATION_S = 0.17;
const HOV_SWITCH_DEBOUNCE_MS = 45;
const HOV_CLEAR_DEBOUNCE_MS = 70;
const HOV_JITTER_PX = 1.5;

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const inv = 1 - c;
  return 1 - inv * inv * inv;
}

// Pre-allocated math helpers (zero per-frame GC allocations)
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpNorm = new THREE.Vector3();
const _tmpSpherical = new THREE.Spherical();
const _tmpOffset = new THREE.Vector3();
const _tmpNdc = new THREE.Vector2();

const REGION_INDEX_BY_SUB_ID: Record<SubMuscleId, number> = ECORCHE_REGION_DEFS.reduce(
  (acc, r) => {
    acc[r.subId] = r.index;
    return acc;
  },
  {} as Record<SubMuscleId, number>
);

const REGION_GROUP_BY_SUB_ID: Record<SubMuscleId, number> = ECORCHE_REGION_DEFS.reduce(
  (acc, r) => {
    acc[r.subId] = r.groupId;
    return acc;
  },
  {} as Record<SubMuscleId, number>
);

let cachedSoftwareGl: boolean | null = null;
function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = isSoft;
    return isSoft;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

let cachedUsableWebGL: boolean | null = null;
function hasUsableWebGL(): boolean {
  if (cachedUsableWebGL !== null) return cachedUsableWebGL;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!('WebGLRenderingContext' in window)) return false;
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2') ||
      probe.getContext('webgl') ||
      probe.getContext('experimental-webgl');
    if (!gl) {
      cachedUsableWebGL = false;
      return false;
    }
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    cachedUsableWebGL = true;
    return true;
  } catch {
    cachedUsableWebGL = false;
    return false;
  }
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Resolves surface recovery fill color + opacity matching the 2D legend.
 * Untrained/rested regions stay transparent (base red muscle preserved).
 */
function resolveRegionTint(
  status: SubMuscleStatus | undefined,
  outVec4: THREE.Vector4
): void {
  const state = status?.status ?? 'no-data';
  if (state === 'trained') {
    // Rich crimson #DC2626
    outVec4.set(0.86, 0.12, 0.14, 0.62);
    return;
  }
  if (state === 'recovering') {
    // Royal violet #7C3AED
    outVec4.set(0.49, 0.23, 0.93, 0.56);
    return;
  }
  if (status?.isSecondaryActive) {
    // Soft secondary violet
    outVec4.set(0.55, 0.36, 0.96, 0.34);
    return;
  }
  outVec4.set(0, 0, 0, 0);
}

/**
 * Keep triangles from the full superficial muscular half (x <= MIDLINE_X_EPS in
 * GLTF world space) and mirror them symmetrically across X = 0 with inverted
 * winding so the figure presents full bilateral musculature without skeletal
 * half-cutaway hollowing or non-uniform scaling.
 */
function buildSymmetricMuscularGeometry(mesh: THREE.Mesh): THREE.BufferGeometry | null {
  const srcGeom = mesh.geometry;
  const posAttr = srcGeom.getAttribute('position');
  if (!posAttr) return null;

  const normAttr = srcGeom.getAttribute('normal');
  const colAttr = srcGeom.getAttribute('color');
  const uvAttr = srcGeom.getAttribute('uv');
  const indexAttr = srcGeom.getIndex();

  const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
  if (triCount === 0) return null;

  const worldMat = mesh.matrixWorld;
  const normalMat = new THREE.Matrix3().getNormalMatrix(worldMat);

  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const keptTris: number[] = [];

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
    const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

    va.fromBufferAttribute(posAttr, i0).applyMatrix4(worldMat);
    vb.fromBufferAttribute(posAttr, i1).applyMatrix4(worldMat);
    vc.fromBufferAttribute(posAttr, i2).applyMatrix4(worldMat);

    const cx = (va.x + vb.x + vc.x) / 3;
    if (cx <= MIDLINE_X_EPS) {
      keptTris.push(i0, i1, i2);
    }
  }

  if (keptTris.length === 0) return null;

  const vertMap = new Int32Array(posAttr.count).fill(-1);
  const usedVerts: number[] = [];
  for (let i = 0; i < keptTris.length; i++) {
    const vIdx = keptTris[i];
    if (vertMap[vIdx] === -1) {
      vertMap[vIdx] = usedVerts.length;
      usedVerts.push(vIdx);
    }
  }

  const halfVertCount = usedVerts.length;
  const totalVerts = halfVertCount * 2;
  const positions = new Float32Array(totalVerts * 3);
  const normals = normAttr ? new Float32Array(totalVerts * 3) : null;
  const colors = colAttr ? new Float32Array(totalVerts * 3) : null;
  const uvs = uvAttr ? new Float32Array(totalVerts * 2) : null;

  const vTmp = new THREE.Vector3();
  const nTmp = new THREE.Vector3();

  for (let i = 0; i < halfVertCount; i++) {
    const srcIdx = usedVerts[i];
    const mirIdx = halfVertCount + i;

    vTmp.fromBufferAttribute(posAttr, srcIdx).applyMatrix4(worldMat);
    positions[i * 3] = vTmp.x;
    positions[i * 3 + 1] = vTmp.y;
    positions[i * 3 + 2] = vTmp.z;

    // Exact X = 0 reflection
    positions[mirIdx * 3] = -vTmp.x;
    positions[mirIdx * 3 + 1] = vTmp.y;
    positions[mirIdx * 3 + 2] = vTmp.z;

    if (normals && normAttr) {
      nTmp.fromBufferAttribute(normAttr, srcIdx).applyMatrix3(normalMat).normalize();
      normals[i * 3] = nTmp.x;
      normals[i * 3 + 1] = nTmp.y;
      normals[i * 3 + 2] = nTmp.z;

      normals[mirIdx * 3] = -nTmp.x;
      normals[mirIdx * 3 + 1] = nTmp.y;
      normals[mirIdx * 3 + 2] = nTmp.z;
    }

    if (colors && colAttr) {
      const r = colAttr.getX(srcIdx);
      const g = colAttr.getY(srcIdx);
      const b = colAttr.getZ(srcIdx);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      colors[mirIdx * 3] = r;
      colors[mirIdx * 3 + 1] = g;
      colors[mirIdx * 3 + 2] = b;
    }

    if (uvs && uvAttr) {
      const u = uvAttr.getX(srcIdx);
      const v = uvAttr.getY(srcIdx);
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
      uvs[mirIdx * 2] = u;
      uvs[mirIdx * 2 + 1] = v;
    }
  }

  const keptTriCount = keptTris.length / 3;
  const indices = new Uint32Array(keptTriCount * 2 * 3);
  for (let t = 0; t < keptTriCount; t++) {
    const a = vertMap[keptTris[t * 3]];
    const b = vertMap[keptTris[t * 3 + 1]];
    const c = vertMap[keptTris[t * 3 + 2]];

    // Original left half
    indices[t * 3] = a;
    indices[t * 3 + 1] = b;
    indices[t * 3 + 2] = c;

    // Mirrored right half (swapped b & c flips winding to stay outward-facing)
    const mBase = (keptTriCount + t) * 3;
    indices[mBase] = halfVertCount + a;
    indices[mBase + 1] = halfVertCount + c;
    indices[mBase + 2] = halfVertCount + b;
  }

  const outGeom = new THREE.BufferGeometry();
  outGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (normals) outGeom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (colors) outGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (uvs) outGeom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  outGeom.setIndex(new THREE.BufferAttribute(indices, 1));
  if (!normals) outGeom.computeVertexNormals();
  outGeom.computeBoundingBox();
  outGeom.computeBoundingSphere();
  return outGeom;
}

/**
 * Installs a model-space region outline, recovery-fill, and neon selection glow
 * shader onto `Object_4` via MeshStandardMaterial.onBeforeCompile.
 * - Idle boundaries: ultra-thin anti-aliased hairline (~0.6px, low alpha).
 * - Selection glow: exact Voronoi-clipped group-union SDF for the full bilateral
 *   muscle (or distinct chest/delt sub-region) with bright luminous light-blue neon
 *   fill (#3DD4FF @ 0.62 / 0.56 over recovery), sharp boundary with NO inner feather
 *   wash, crisp ice-blue rim, and soft outer halo glow only outside the boundary.
 * - Recovery fills remain intact in linear diffuseColor so 3D shading and recovery
 *   hues are preserved and restored bit-for-bit after deselection.
 */
function attachMuscleRegionShader(
  mat: THREE.MeshStandardMaterial,
  regCenterUniform: THREE.Vector4[],
  regRadiiUniform: THREE.Vector4[],
  regGateUniform: THREE.Vector4[],
  regMetaUniform: THREE.Vector2[],
  regTintUniform: THREE.Vector4[],
  selCurrGroupUniform: { value: number },
  selCurrAlphaUniform: { value: number },
  selPrevGroupUniform: { value: number },
  selPrevAlphaUniform: { value: number },
  hovCurrIdxUniform: { value: number },
  hovCurrSideUniform: { value: number },
  hovCurrAlphaUniform: { value: number },
  hovPrevIdxUniform: { value: number },
  hovPrevSideUniform: { value: number },
  hovPrevAlphaUniform: { value: number }
): void {
  mat.customProgramCacheKey = () => 'ecorche-muscle-shader-v4';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRegCenter = { value: regCenterUniform };
    shader.uniforms.uRegRadii = { value: regRadiiUniform };
    shader.uniforms.uRegGate = { value: regGateUniform };
    shader.uniforms.uRegMeta = { value: regMetaUniform };
    shader.uniforms.uRegTint = { value: regTintUniform };
    shader.uniforms.uSelCurrGroup = selCurrGroupUniform;
    shader.uniforms.uSelCurrAlpha = selCurrAlphaUniform;
    shader.uniforms.uSelPrevGroup = selPrevGroupUniform;
    shader.uniforms.uSelPrevAlpha = selPrevAlphaUniform;
    shader.uniforms.uHovCurrIdx = hovCurrIdxUniform;
    shader.uniforms.uHovCurrSide = hovCurrSideUniform;
    shader.uniforms.uHovCurrAlpha = hovCurrAlphaUniform;
    shader.uniforms.uHovPrevIdx = hovPrevIdxUniform;
    shader.uniforms.uHovPrevSide = hovPrevSideUniform;
    shader.uniforms.uHovPrevAlpha = hovPrevAlphaUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vEcorchePos;
varying vec3 vEcorcheNorm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vEcorchePos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vEcorcheNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
#define ECO_COUNT ${ECORCHE_REGION_COUNT}
varying vec3 vEcorchePos;
varying vec3 vEcorcheNorm;
uniform vec4 uRegCenter[ECO_COUNT];
uniform vec4 uRegRadii[ECO_COUNT];
uniform vec4 uRegGate[ECO_COUNT];
uniform vec2 uRegMeta[ECO_COUNT];
uniform vec4 uRegTint[ECO_COUNT];
uniform float uSelCurrGroup;
uniform float uSelCurrAlpha;
uniform float uSelPrevGroup;
uniform float uSelPrevAlpha;
uniform float uHovCurrIdx;
uniform float uHovCurrSide;
uniform float uHovCurrAlpha;
uniform float uHovPrevIdx;
uniform float uHovPrevSide;
uniform float uHovPrevAlpha;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float ecoD1 = 1e5;
float ecoD2 = 1e5;
float ecoBestIdx = -1.0;
vec4 ecoBestTint = vec4(0.0);

float ecoSelCurrSelf = 1e5;
float ecoSelCurrOther = 1e5;
float ecoSelPrevSelf = 1e5;
float ecoSelPrevOther = 1e5;
float ecoHovCurrSelf = 1e5;
float ecoHovCurrOther = 1e5;
float ecoHovPrevSelf = 1e5;
float ecoHovPrevOther = 1e5;

bool ecoTrackCurr    = (uSelCurrGroup >= -0.5 && uSelCurrAlpha > 0.003);
bool ecoTrackPrev    = (uSelPrevGroup >= -0.5 && uSelPrevAlpha > 0.003);
bool ecoTrackHovCurr = (uHovCurrIdx >= -0.5 && uHovCurrAlpha > 0.003);
bool ecoTrackHovPrev = (uHovPrevIdx >= -0.5 && uHovPrevAlpha > 0.003);

vec3 ecoP = vec3(abs(vEcorchePos.x), vEcorchePos.y, vEcorchePos.z);
vec3 ecoN = normalize(vEcorcheNorm);
float ecoAnx = abs(ecoN.x);

for (int i = 0; i < ECO_COUNT; i++) {
  vec4 rc = uRegCenter[i];
  vec4 rr = uRegRadii[i];
  if (abs(ecoP.y - rc.y) > rr.y + 0.14) continue;
  vec4 rg = uRegGate[i];
  vec2 rm = uRegMeta[i];

  vec3 dp = ecoP - rc.xyz;
  float cosT = cos(rc.w);
  float sinT = sin(rc.w);
  float qx = dp.x * cosT + dp.y * sinT;
  float qy = -dp.x * sinT + dp.y * cosT;
  float qz = dp.z;

  vec3 u = vec3(qx, qy, qz) / rr.xyz;
  float rNorm;
  if (rm.x > 0.5) {
    float u2x = u.x * u.x;
    float u2y = u.y * u.y;
    float xy = pow(u2x * u2x + u2y * u2y, 0.25);
    rNorm = sqrt(xy * xy + u.z * u.z);
  } else {
    rNorm = length(u);
  }
  float d = (rNorm - 1.0) * rr.w;

  if (rg.x > 0.5) {
    d += max(0.0, 0.04 - ecoN.z) * 0.36 + max(0.0, rg.z - ecoP.z) * 0.90;
  } else if (rg.x < -0.5) {
    d += max(0.0, ecoN.z + 0.04) * 0.36 + max(0.0, ecoP.z - rg.z) * 0.90;
  }
  if (rg.y > 0.0) {
    d += max(0.0, rg.y - ecoAnx) * 0.24;
  }

  float fg = rm.y;
  if (ecoTrackCurr) {
    if (abs(fg - uSelCurrGroup) < 0.25) ecoSelCurrSelf = min(ecoSelCurrSelf, d);
    else ecoSelCurrOther = min(ecoSelCurrOther, d);
  }
  if (ecoTrackPrev) {
    if (abs(fg - uSelPrevGroup) < 0.25) ecoSelPrevSelf = min(ecoSelPrevSelf, d);
    else ecoSelPrevOther = min(ecoSelPrevOther, d);
  }
  float fi = float(i);
  if (ecoTrackHovCurr) {
    if (abs(fi - uHovCurrIdx) < 0.25) ecoHovCurrSelf = min(ecoHovCurrSelf, d);
    else ecoHovCurrOther = min(ecoHovCurrOther, d);
  }
  if (ecoTrackHovPrev) {
    if (abs(fi - uHovPrevIdx) < 0.25) ecoHovPrevSelf = min(ecoHovPrevSelf, d);
    else ecoHovPrevOther = min(ecoHovPrevOther, d);
  }

  if (d < ecoD1) {
    ecoD2 = ecoD1;
    ecoD1 = d;
    ecoBestIdx = fi;
    ecoBestTint = uRegTint[i];
  } else if (d < ecoD2) {
    ecoD2 = d;
  }
}

bool ecoInside = (ecoBestIdx >= -0.5 && ecoD1 <= 0.002);
float ecoHasRecovery = (ecoInside && ecoBestTint.a > 0.01) ? 1.0 : 0.0;

// Preserve sculptural shading & striation while blending recovery colour inside region only
if (ecoInside && ecoBestTint.a > 0.01) {
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 recTint = mix(diffuseColor.rgb * ecoBestTint.rgb * 1.85, ecoBestTint.rgb * (0.38 + 0.85 * lum), 0.52);
  diffuseColor.rgb = mix(diffuseColor.rgb, recTint, ecoBestTint.a);
}`
      )
      .replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
// Precompute clamped SDFs & screen-space derivatives outside non-uniform branches
// (strict WebGL2/ES compliance + eliminates 1px fwidth spike at the Y-cull boundary)
float ecoD1Clamped = clamp(ecoD1, -0.25, 0.25);
float ecoSeamDGlobal = 0.5 * clamp(ecoD2 - ecoD1, 0.0, 0.25);
float ecoFwOuter = clamp(fwidth(ecoD1Clamped), 0.00016, 0.005);
float ecoFwSeam  = clamp(fwidth(ecoSeamDGlobal), 0.00016, 0.005);
float ecoHovCurrDGlobal = clamp(max(ecoHovCurrSelf - 0.002, 0.5 * (ecoHovCurrSelf - ecoHovCurrOther)), -0.25, 0.25);
float ecoFwHC = clamp(fwidth(ecoHovCurrDGlobal), 0.00018, 0.005);
float ecoHovPrevDGlobal = clamp(max(ecoHovPrevSelf - 0.002, 0.5 * (ecoHovPrevSelf - ecoHovPrevOther)), -0.25, 0.25);
float ecoFwHP = clamp(fwidth(ecoHovPrevDGlobal), 0.00018, 0.005);
float ecoPrevDGlobal = clamp(max(ecoSelPrevSelf - 0.002, 0.5 * (ecoSelPrevSelf - ecoSelPrevOther)), -0.25, 0.25);
float ecoFwP = clamp(fwidth(ecoPrevDGlobal), 0.00018, 0.005);
float ecoCurrDGlobal = clamp(max(ecoSelCurrSelf - 0.002, 0.5 * (ecoSelCurrSelf - ecoSelCurrOther)), -0.25, 0.25);
float ecoFwC = clamp(fwidth(ecoCurrDGlobal), 0.00018, 0.005);

// 1) Ultra-subtle premium hairline boundaries (barely visible, crisp anti-aliased)
float ecoGrazingHair = smoothstep(0.10, 0.34, abs(vNormal.z));
if (ecoBestIdx >= -0.5 && ecoD1 < 0.003) {
  float outerHair = 1.0 - smoothstep(0.0, 1.05 * ecoFwOuter, abs(ecoD1));
  float seamHair = (ecoD2 < 0.012)
    ? (1.0 - smoothstep(0.0, 0.95 * ecoFwSeam, ecoSeamDGlobal))
    : 0.0;

  float hairMask = clamp(max(outerHair, seamHair), 0.0, 1.0) * ecoGrazingHair;
  vec3 hairColor = vec3(0.06, 0.04, 0.05);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, hairColor, hairMask * 0.22);
}

// 2) Desktop Hover: exact sub-muscle & hovered side ONLY (no group, no siblings, no mirror)
float ecoHovGrazing = smoothstep(0.02, 0.16, abs(vNormal.z));
if (ecoTrackHovPrev && ecoHovPrevSelf < 0.045) {
  float hpSide = smoothstep(-0.004, 0.004, vEcorchePos.x * uHovPrevSide);
  float hpInside = (1.0 - smoothstep(-ecoFwHP, ecoFwHP, ecoHovPrevDGlobal)) * ecoHovGrazing * hpSide;
  float hpRim = (1.0 - smoothstep(0.0, 1.35 * ecoFwHP, abs(ecoHovPrevDGlobal))) * ecoHovGrazing * hpSide;
  float hpWeight = uHovPrevAlpha;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.24, 0.83, 1.00), hpInside * 0.24 * hpWeight);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.72, 0.97, 1.00), hpRim * 0.62 * hpWeight);
}
if (ecoTrackHovCurr && ecoHovCurrSelf < 0.045) {
  float hcSide = smoothstep(-0.004, 0.004, vEcorchePos.x * uHovCurrSide);
  float hcInside = (1.0 - smoothstep(-ecoFwHC, ecoFwHC, ecoHovCurrDGlobal)) * ecoHovGrazing * hcSide;
  float hcRim = (1.0 - smoothstep(0.0, 1.35 * ecoFwHC, abs(ecoHovCurrDGlobal))) * ecoHovGrazing * hcSide;
  float hcWeight = uHovCurrAlpha;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.24, 0.83, 1.00), hcInside * 0.24 * hcWeight);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.72, 0.97, 1.00), hcRim * 0.62 * hcWeight);
}

// 3) Selection neon glow: exact Voronoi-clipped group-union bilateral light-blue neon
// Bright luminous semi-opaque fill (#3DD4FF) with sharp edge (NO inner feathered wash),
// additive emissive lift, razor-crisp ice-blue rim (#ADF5FF), and soft outer halo ONLY outside.
vec3 ecoNeonFill = vec3(0.24, 0.83, 1.00);
vec3 ecoNeonEmit = vec3(0.10, 0.42, 0.62);
vec3 ecoNeonRim  = vec3(0.68, 0.96, 1.00);
vec3 ecoNeonAura = vec3(0.20, 0.78, 1.00);
float ecoSelGrazing = smoothstep(0.01, 0.12, abs(vNormal.z));

// Previous group (fading out)
if (ecoTrackPrev && ecoSelPrevSelf < 0.060) {
  float pD = ecoPrevDGlobal;
  float pInside = (1.0 - smoothstep(-ecoFwP * 0.9, ecoFwP * 0.9, pD)) * ecoSelGrazing;
  float pRim = (1.0 - smoothstep(0.0, 1.4 * ecoFwP, abs(pD))) * ecoSelGrazing;
  float pOuter = max(0.0, pD);
  float pAuraFade = max(0.0, 1.0 - pOuter / 0.055);
  float pAura = exp(-pOuter * 58.0) * step(0.0, pD) * pAuraFade * ecoSelGrazing;
  float pFillStr = mix(0.62, 0.56, ecoHasRecovery) * uSelPrevAlpha;

  gl_FragColor.rgb = mix(gl_FragColor.rgb, ecoNeonFill, pInside * pFillStr);
  gl_FragColor.rgb += ecoNeonEmit * (pInside * 0.28) * uSelPrevAlpha;
  gl_FragColor.rgb += ecoNeonAura * (pAura * 0.48) * uSelPrevAlpha;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, ecoNeonRim, pRim * 0.96 * uSelPrevAlpha);
}

// Current group (fading in)
if (ecoTrackCurr && ecoSelCurrSelf < 0.060) {
  float cD = ecoCurrDGlobal;
  float cInside = (1.0 - smoothstep(-ecoFwC * 0.9, ecoFwC * 0.9, cD)) * ecoSelGrazing;
  float cRim = (1.0 - smoothstep(0.0, 1.4 * ecoFwC, abs(cD))) * ecoSelGrazing;
  float cOuter = max(0.0, cD);
  float cAuraFade = max(0.0, 1.0 - cOuter / 0.055);
  float cAura = exp(-cOuter * 58.0) * step(0.0, cD) * cAuraFade * ecoSelGrazing;
  float cFillStr = mix(0.62, 0.56, ecoHasRecovery) * uSelCurrAlpha;

  gl_FragColor.rgb = mix(gl_FragColor.rgb, ecoNeonFill, cInside * cFillStr);
  gl_FragColor.rgb += ecoNeonEmit * (cInside * 0.28) * uSelCurrAlpha;
  gl_FragColor.rgb += ecoNeonAura * (cAura * 0.48) * uSelCurrAlpha;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, ecoNeonRim, cRim * 0.96 * uSelCurrAlpha);
}`
      );
  };
}

export const Ecorche3DViewer: React.FC<Ecorche3DViewerProps> = ({
  view,
  statuses,
  selectedSubMuscleId,
  onSelectSubMuscle,
  onClearSelection,
  onViewChangeFromDrag,
  onReady,
  onLoadProgress,
  onFallbackRequired,
  isExpanded = false,
  variant = 'home',
  resetSignal = 0,
  viewSnapSignal = 0,
  cameraDistance,
  targetY,
  className,
}) => {
  const defaultDistance = cameraDistance ?? FIXED_CAMERA_DISTANCE;
  const fixedTargetY = targetY ?? FIXED_TARGET_Y;
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isModelReady, setIsModelReady] = useState(false);

  // Latest prop refs for synchronous Three.js callbacks without tearing down renderer
  const statusesRef = useRef(statuses);
  statusesRef.current = statuses;
  const selectedIdRef = useRef<SubMuscleId | null>(selectedSubMuscleId);
  selectedIdRef.current = selectedSubMuscleId;
  const viewRef = useRef<EcorcheView>(view);
  const onSelectRef = useRef(onSelectSubMuscle);
  const onProgressRef = useRef(onLoadProgress);
  onProgressRef.current = onLoadProgress;
  onSelectRef.current = onSelectSubMuscle;
  const onClearRef = useRef(onClearSelection);
  onClearRef.current = onClearSelection;
  const onViewDragRef = useRef(onViewChangeFromDrag);
  onViewDragRef.current = onViewChangeFromDrag;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onFallbackRef = useRef(onFallbackRequired);
  onFallbackRef.current = onFallbackRequired;

  // Imperative shader uniform buffers updated without React re-renders
  const shaderUniformsRef = useRef<{
    centers: THREE.Vector4[];
    radii: THREE.Vector4[];
    gates: THREE.Vector4[];
    meta: THREE.Vector2[];
    tints: THREE.Vector4[];
    selCurrGroup: { value: number };
    selCurrAlpha: { value: number };
    selPrevGroup: { value: number };
    selPrevAlpha: { value: number };
    hovCurrIdx: { value: number };
    hovCurrSide: { value: number };
    hovCurrAlpha: { value: number };
    hovPrevIdx: { value: number };
    hovPrevSide: { value: number };
    hovPrevAlpha: { value: number };
  } | null>(null);

  // Linear animation progress state [0..1] for smooth eased fade-in / cross-fade / fade-out
  const fadeStateRef = useRef({
    currIdx: -1,
    currGroup: -1,
    currRaw: 0,
    prevGroup: -1,
    prevRaw: 0,
    hovCurrIdx: -1,
    hovCurrSide: 0,
    hovCurrRaw: 0,
    hovPrevIdx: -1,
    hovPrevSide: 0,
    hovPrevRaw: 0,
  });

  if (!shaderUniformsRef.current) {
    shaderUniformsRef.current = {
      centers: ECORCHE_REGION_DEFS.map((r) => new THREE.Vector4(r.cx, r.cy, r.cz, r.tiltZ)),
      radii: ECORCHE_REGION_DEFS.map(
        (r) => new THREE.Vector4(r.rx, r.ry, r.rz, Math.min(r.rx, r.ry, r.rz))
      ),
      gates: ECORCHE_REGION_DEFS.map((r) => new THREE.Vector4(r.nzDir, r.nxMin, r.zSplit, 0)),
      meta: ECORCHE_REGION_DEFS.map((r) => new THREE.Vector2(r.shape, r.groupId)),
      tints: ECORCHE_REGION_DEFS.map(() => new THREE.Vector4(0, 0, 0, 0)),
      selCurrGroup: { value: -1 },
      selCurrAlpha: { value: 0 },
      selPrevGroup: { value: -1 },
      selPrevAlpha: { value: 0 },
      hovCurrIdx: { value: -1 },
      hovCurrSide: { value: 0 },
      hovCurrAlpha: { value: 0 },
      hovPrevIdx: { value: -1 },
      hovPrevSide: { value: 0 },
      hovPrevAlpha: { value: 0 },
    };
  }

  // Camera yaw-only transition target (polar AND distance stay permanently locked)
  const cameraSnapRef = useRef<{
    active: boolean;
    azimuth: number;
    distance: number;
  }>({
    active: false,
    azimuth: view === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
    distance: defaultDistance,
  });
  const requestRenderRef = useRef<() => void>(() => {});
  const lastViewPropRef = useRef<EcorcheView>(view);
  const userDraggingRef = useRef(false);

  // Sync recovery tints & smooth selection cross-fade state (zero React per-frame overhead)
  useEffect(() => {
    const u = shaderUniformsRef.current;
    const f = fadeStateRef.current;
    if (!u) return;

    for (let i = 0; i < ECORCHE_REGION_COUNT; i++) {
      const reg = ECORCHE_REGION_DEFS[i];
      resolveRegionTint(statuses[reg.subId], u.tints[i]);
    }

    const nextIdx =
      selectedSubMuscleId && selectedSubMuscleId in REGION_INDEX_BY_SUB_ID
        ? REGION_INDEX_BY_SUB_ID[selectedSubMuscleId]
        : -1;
    const nextGroup =
      selectedSubMuscleId && selectedSubMuscleId in REGION_GROUP_BY_SUB_ID
        ? REGION_GROUP_BY_SUB_ID[selectedSubMuscleId]
        : -1;

    if (nextIdx !== f.currIdx) {
      const isReducedMotion =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

      if (nextGroup !== f.currGroup) {
        if (f.currGroup >= 0 && f.currRaw > 0.01 && !isReducedMotion) {
          f.prevGroup = f.currGroup;
          f.prevRaw = f.currRaw;
          u.selPrevGroup.value = f.prevGroup;
          u.selPrevAlpha.value = easeOutCubic(f.prevRaw);
        } else {
          f.prevGroup = -1;
          f.prevRaw = 0;
          u.selPrevGroup.value = -1;
          u.selPrevAlpha.value = 0;
        }
        f.currGroup = nextGroup;
        f.currRaw = isReducedMotion ? (nextGroup >= 0 ? 1 : 0) : 0;
        u.selCurrGroup.value = nextGroup;
        u.selCurrAlpha.value = isReducedMotion && nextGroup >= 0 ? 1 : 0;
      }

      f.currIdx = nextIdx;
    }

    requestRenderRef.current();
  }, [statuses, selectedSubMuscleId]);

  // React to external Front/Back button toggle (shortest-path yaw only)
  useEffect(() => {
    if (lastViewPropRef.current === view) return;
    lastViewPropRef.current = view;
    viewRef.current = view;
    if (!userDraggingRef.current) {
      cameraSnapRef.current = {
        active: true,
        azimuth: view === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
        distance: cameraSnapRef.current.distance || defaultDistance,
      };
      requestRenderRef.current();
    }
  }, [view, defaultDistance]);

  // React to explicit Front/Back button tap even if drag already crossed 90° threshold
  const lastViewSnapRef = useRef(viewSnapSignal);
  useEffect(() => {
    if (viewSnapSignal === lastViewSnapRef.current) return;
    lastViewSnapRef.current = viewSnapSignal;
    lastViewPropRef.current = view;
    viewRef.current = view;
    cameraSnapRef.current = {
      active: true,
      azimuth: view === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
      distance: cameraSnapRef.current.distance || defaultDistance,
    };
    requestRenderRef.current();
  }, [viewSnapSignal, view, defaultDistance]);

  // React to explicit camera reset button signal (returns to Front + default zoom, yaw/zoom only)
  const lastResetRef = useRef(resetSignal);
  useEffect(() => {
    if (resetSignal === lastResetRef.current) return;
    lastResetRef.current = resetSignal;
    viewRef.current = 'front';
    lastViewPropRef.current = 'front';
    if (onViewDragRef.current) onViewDragRef.current('front');
    cameraSnapRef.current = {
      active: true,
      azimuth: FRONT_AZIMUTH,
      distance: defaultDistance,
    };
    requestRenderRef.current();
  }, [resetSignal, defaultDistance]);

  useEffect(() => {
    requestRenderRef.current();
  }, [isExpanded]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const u = shaderUniformsRef.current;
    if (!host || !canvas || !u) return;

    if (!hasUsableWebGL()) {
      onFallbackRef.current?.('webgl-unavailable');
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const isReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let roomEnv: RoomEnvironment | null = null;
    let controls: OrbitControls | null = null;
    let modelRoot: THREE.Object3D | null = null;
    let muscleBodyMesh: THREE.Mesh | null = null;
    let rafId = 0;
    let cooldownTimer = 0;
    let loadTimeoutId = 0;
    let needsRender = false;
    let isDrawing = false;
    let isVisibleInViewport = true;
    let lastDrawDone = 0;
    let readyNotified = false;
    let lastTelemetryAz = NaN;
    let lastTelemetryDist = NaN;
    let lastHoverKey: string | null = null;
    let lastHoverSubId: SubMuscleId | null = null;
    let readyRaf1 = 0;
    let readyRaf2 = 0;
    let hoverRaf = 0;
    let hoverDebounceTimer = 0;
    const pendingHoverPtr = { x: -9999, y: -9999 };
    const lastHoverPtr = { x: -9999, y: -9999 };
    let pendingHoverKey: string | null = null;

    const getReducedMotion = () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    const isHoverCapable = () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches);

    const meshesForRaycast: THREE.Mesh[] = [];
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(FIXED_FOV, 1, 0.1, 30);
    camera.up.set(0, 1, 0);
    camera.position.set(
      0,
      fixedTargetY + Math.cos(DEFAULT_POLAR) * defaultDistance,
      Math.sin(DEFAULT_POLAR) * defaultDistance
    );

    const getPixelRatio = () => {
      if (isSoftwareGl) return 1;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      return Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    };

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallbackRef.current?.('renderer-init-failed');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(getPixelRatio());

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) onFallbackRef.current?.('webgl-context-lost');
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    // Balanced studio lighting preserving anatomical crimson contrast & 3D relief
    roomEnv = new RoomEnvironment();
    pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.36;

    const hemiLight = new THREE.HemisphereLight(0xeef2ff, 0x1a0d0c, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 1.55);
    keyLight.position.set(2.4, 3.2, 3.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93a8f8, 0.65);
    fillLight.position.set(-2.6, 1.4, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe8964f, 1.25);
    rimLight.position.set(-1.5, 2.4, -3.2);
    scene.add(rimLight);

    const backFillLight = new THREE.DirectionalLight(0xfff0e6, 1.25);
    backFillLight.position.set(1.2, 1.8, -3.4);
    scene.add(backFillLight);

    // Strict yaw-only rotation: zoom, pinch, wheel, pan, and tilt are permanently disabled
    controls = new OrbitControls(camera, canvas);
    controls.target.set(0, fixedTargetY, 0);
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl && !isReducedMotion;
    controls.dampingFactor = 0.09;
    controls.rotateSpeed = 0.72;
    controls.minDistance = defaultDistance;
    controls.maxDistance = defaultDistance;
    controls.minPolarAngle = DEFAULT_POLAR;
    controls.maxPolarAngle = DEFAULT_POLAR;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: undefined as unknown as THREE.TOUCH,
    };
    controls.update();

    // OrbitControls overwrites touchAction to 'none'; restore 'pan-y' so vertical
    // touch swipes scroll the page while horizontal drags rotate yaw cleanly.
    canvas.style.touchAction = 'pan-y';

    const syncSize = () => {
      if (!renderer || !host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setPixelRatio(getPixelRatio());
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = FIXED_FOV;
      camera.updateProjectionMatrix();
      canvas.dataset.fovDeg = String(FIXED_FOV);
    };
    syncSize();

    const syncViewAndTelemetry = () => {
      if (!controls) return;
      // Enforce invariants: fixed target, fixed vertical up vector, locked polar & distance
      controls.target.set(0, fixedTargetY, 0);
      camera.up.set(0, 1, 0);
      _tmpOffset.copy(camera.position).sub(controls.target);
      _tmpSpherical.setFromVector3(_tmpOffset);
      if (
        Math.abs(_tmpSpherical.phi - DEFAULT_POLAR) > 1e-5 ||
        Math.abs(_tmpSpherical.radius - defaultDistance) > 1e-5
      ) {
        _tmpSpherical.phi = DEFAULT_POLAR;
        _tmpSpherical.radius = defaultDistance;
        _tmpOffset.setFromSpherical(_tmpSpherical);
        camera.position.copy(controls.target).add(_tmpOffset);
        camera.lookAt(controls.target);
      }

      const azim = Math.atan2(camera.position.x, camera.position.z);
      const facingView: EcorcheView = Math.abs(azim) <= Math.PI / 2 ? 'front' : 'back';
      if (userDraggingRef.current && facingView !== viewRef.current) {
        viewRef.current = facingView;
        lastViewPropRef.current = facingView;
        onViewDragRef.current?.(facingView);
      }

      const deg = ((azim * 180) / Math.PI + 360) % 360;
      const dist = _tmpSpherical.radius;
      if (
        Number.isNaN(lastTelemetryAz) ||
        Number.isNaN(lastTelemetryDist) ||
        Math.abs(deg - lastTelemetryAz) > 0.05 ||
        Math.abs(dist - lastTelemetryDist) > 0.002
      ) {
        lastTelemetryAz = deg;
        lastTelemetryDist = dist;
        canvas.dataset.yawDeg = deg.toFixed(1);
        canvas.dataset.polarDeg = ((_tmpSpherical.phi * 180) / Math.PI).toFixed(2);
        canvas.dataset.camDist = dist.toFixed(3);
        canvas.dataset.targetY = fixedTargetY.toFixed(3);
      }
    };

    const afterDraw = (done: () => void) => {
      if (!renderer || !isSoftwareGl) {
        done();
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        setTimeout(done, 16);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        setTimeout(done, 16);
        return;
      }
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (disposed) {
          try {
            gl.deleteSync(sync);
          } catch {}
          return;
        }
        polls += 1;
        const status = gl.clientWaitSync(sync, 0, 0);
        if (
          status === gl.CONDITION_SATISFIED ||
          status === gl.ALREADY_SIGNALED ||
          status === gl.WAIT_FAILED ||
          polls >= 12
        ) {
          try {
            gl.deleteSync(sync);
          } catch {}
          done();
        } else {
          setTimeout(poll, 4);
        }
      };
      setTimeout(poll, 0);
    };

    const stepCameraSnap = (dt: number) => {
      if (!controls || !cameraSnapRef.current.active) return false;

      const targetAz = cameraSnapRef.current.azimuth;
      const targetDist = defaultDistance;

      _tmpOffset.copy(camera.position).sub(controls.target);
      _tmpSpherical.setFromVector3(_tmpOffset);
      const azDiff = shortestAngleDiff(_tmpSpherical.theta, targetAz);

      if (isReducedMotion || Math.abs(azDiff) < 0.012) {
        _tmpSpherical.theta = targetAz;
        _tmpSpherical.phi = DEFAULT_POLAR;
        _tmpSpherical.radius = targetDist;
        cameraSnapRef.current.active = false;
      } else {
        const lambda = isSoftwareGl ? 22 : 12;
        _tmpSpherical.theta += azDiff * (1 - Math.exp(-lambda * dt));
        _tmpSpherical.phi = DEFAULT_POLAR;
        _tmpSpherical.radius = targetDist;
      }

      _tmpOffset.setFromSpherical(_tmpSpherical);
      camera.position.copy(controls.target).add(_tmpOffset);
      camera.lookAt(controls.target);
      return cameraSnapRef.current.active;
    };

    const stepSelectionFade = (dt: number) => {
      const f = fadeStateRef.current;
      let active = false;

      const rm = getReducedMotion();

      if (f.currGroup >= 0 && f.currRaw < 1) {
        f.currRaw = rm ? 1 : Math.min(1, f.currRaw + dt / SEL_FADE_IN_DURATION_S);
        u.selCurrAlpha.value = easeOutCubic(f.currRaw);
        if (f.currRaw < 1) active = true;
      } else if (f.currGroup < 0 && f.currRaw !== 0) {
        f.currRaw = 0;
        u.selCurrAlpha.value = 0;
      }

      if (f.prevGroup >= 0 && f.prevRaw > 0) {
        f.prevRaw = rm ? 0 : Math.max(0, f.prevRaw - dt / SEL_FADE_OUT_DURATION_S);
        u.selPrevAlpha.value = easeOutCubic(f.prevRaw);
        if (f.prevRaw <= 0.001) {
          f.prevGroup = -1;
          f.prevRaw = 0;
          u.selPrevGroup.value = -1;
          u.selPrevAlpha.value = 0;
        } else {
          active = true;
        }
      }

      // Hover current sub-muscle fade in
      if (f.hovCurrIdx >= 0 && f.hovCurrRaw < 1) {
        f.hovCurrRaw = rm ? 1 : Math.min(1, f.hovCurrRaw + dt / HOV_FADE_DURATION_S);
        u.hovCurrAlpha.value = easeOutCubic(f.hovCurrRaw);
        if (f.hovCurrRaw < 1) active = true;
      } else if (f.hovCurrIdx < 0 && f.hovCurrRaw !== 0) {
        f.hovCurrRaw = 0;
        u.hovCurrAlpha.value = 0;
      }

      // Hover previous sub-muscle fade out (smooth boundary crossfade)
      if (f.hovPrevIdx >= 0 && f.hovPrevRaw > 0) {
        f.hovPrevRaw = rm ? 0 : Math.max(0, f.hovPrevRaw - dt / HOV_FADE_DURATION_S);
        u.hovPrevAlpha.value = easeOutCubic(f.hovPrevRaw);
        if (f.hovPrevRaw <= 0.001) {
          f.hovPrevIdx = -1;
          f.hovPrevSide = 0;
          f.hovPrevRaw = 0;
          u.hovPrevIdx.value = -1;
          u.hovPrevSide.value = 0;
          u.hovPrevAlpha.value = 0;
        } else {
          active = true;
        }
      }

      canvas.dataset.selectedMuscle =
        f.currIdx >= 0 ? ECORCHE_REGION_DEFS[f.currIdx].subId : '';
      canvas.dataset.selGroupId = f.currGroup >= 0 ? String(f.currGroup) : '';
      canvas.dataset.selCurrAlpha = u.selCurrAlpha.value.toFixed(2);
      canvas.dataset.selPrevAlpha = u.selPrevAlpha.value.toFixed(2);
      canvas.dataset.hovCurrAlpha = u.hovCurrAlpha.value.toFixed(2);
      canvas.dataset.hovPrevAlpha = u.hovPrevAlpha.value.toFixed(2);

      return active;
    };

    let lastFrameTime = performance.now();

    const drawFrame = () => {
      rafId = 0;
      if (disposed || !renderer || !controls || !modelRoot) return;
      if (readyNotified && (!isVisibleInViewport || document.hidden)) {
        needsRender = false;
        return;
      }
      if (isDrawing) {
        needsRender = true;
        return;
      }

      const elapsed = performance.now() - lastDrawDone;
      if (isSoftwareGl && readyNotified && elapsed < 80) {
        if (!cooldownTimer) {
          cooldownTimer = window.setTimeout(() => {
            cooldownTimer = 0;
            if (!disposed) requestRender();
          }, 80 - elapsed);
        }
        return;
      }

      isDrawing = true;
      needsRender = false;

      const now = performance.now();
      const maxDt = isSoftwareGl ? 0.16 : 0.05;
      const dt = Math.min(maxDt, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const snapActive = stepCameraSnap(dt);
      const fadeActive = stepSelectionFade(dt);
      const controlsMoved = controls.update();
      syncViewAndTelemetry();

      renderer.render(scene, camera);

      const triggerReadyCheck = !readyNotified;
      if (triggerReadyCheck) {
        readyNotified = true;
      }

      afterDraw(() => {
        isDrawing = false;
        lastDrawDone = performance.now();
        if (disposed) return;
        if (triggerReadyCheck) {
          // Wait double rAF after first presented WebGL frame so the crossfade reveals real pixels
          readyRaf1 = requestAnimationFrame(() => {
            if (disposed) return;
            readyRaf2 = requestAnimationFrame(() => {
              if (disposed) return;
              setIsModelReady(true);
              onReadyRef.current?.();
            });
          });
        }
        if (snapActive || fadeActive || controlsMoved || needsRender) {
          requestRender();
        }
      });
    };

    const requestRender = () => {
      if (disposed || !modelRoot) return;
      if (readyNotified && (!isVisibleInViewport || document.hidden)) return;
      if (rafId || isDrawing) {
        needsRender = true;
        return;
      }
      rafId = requestAnimationFrame(drawFrame);
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('start', () => {
      userDraggingRef.current = true;
      cameraSnapRef.current.active = false;
    });
    controls.addEventListener('end', () => {
      userDraggingRef.current = false;
      requestRender();
    });
    controls.addEventListener('change', () => {
      syncViewAndTelemetry();
      requestRender();
    });

    // Load optimised Meshopt GLB with local decoder (no external CDN)
    const loader = new GLTFLoader();
    let aborted = false;
    loadTimeoutId = window.setTimeout(() => {
      if (!readyNotified && !disposed) {
        aborted = true;
        onFallbackRef.current?.('load-timeout');
      }
    }, LOAD_TIMEOUT_MS);

    Promise.resolve(MeshoptDecoder.ready)
      .then(() => {
        if (disposed || aborted) return;
        loader.setMeshoptDecoder(MeshoptDecoder);
        loader.load(
          MODEL_URL,
          (gltf) => {
            window.clearTimeout(loadTimeoutId);
            if (disposed || aborted) {
              gltf.scene.traverse((obj) => {
                if ((obj as THREE.Mesh).isMesh) {
                  const m = obj as THREE.Mesh;
                  m.geometry.dispose();
                  const mats = Array.isArray(m.material) ? m.material : [m.material];
                  mats.forEach((mat) => mat?.dispose());
                }
              });
              return;
            }

            const raw = gltf.scene;
            raw.updateMatrixWorld(true);

            // Build bilaterally symmetric muscular anatomy by mirroring the full muscular
            // left half (x <= 0) across X = 0, then frame cleanly with uniform scaling.
            const symGroup = new THREE.Group();
            raw.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const origMesh = obj as THREE.Mesh;
                const symGeom = buildSymmetricMuscularGeometry(origMesh);
                const origMats = Array.isArray(origMesh.material)
                  ? origMesh.material
                  : [origMesh.material];

                if (symGeom) {
                  origMesh.geometry.dispose();
                  const isMuscleBody =
                    origMesh.name === 'Object_4' ||
                    origMats.some((m) => m?.name === 'material_0') ||
                    meshesForRaycast.length === 0;

                  const mappedMats = origMats.map((srcMat) => {
                    if (!(srcMat instanceof THREE.MeshStandardMaterial)) return srcMat;
                    const mat = srcMat.clone();
                    srcMat.dispose();
                    mat.envMapIntensity = 0.36;
                    if (isMuscleBody) {
                      attachMuscleRegionShader(
                        mat,
                        u.centers,
                        u.radii,
                        u.gates,
                        u.meta,
                        u.tints,
                        u.selCurrGroup,
                        u.selCurrAlpha,
                        u.selPrevGroup,
                        u.selPrevAlpha,
                        u.hovCurrIdx,
                        u.hovCurrSide,
                        u.hovCurrAlpha,
                        u.hovPrevIdx,
                        u.hovPrevSide,
                        u.hovPrevAlpha
                      );
                    }
                    mat.needsUpdate = true;
                    return mat;
                  });

                  const symMesh = new THREE.Mesh(
                    symGeom,
                    Array.isArray(origMesh.material) ? mappedMats : mappedMats[0]
                  );
                  symMesh.name = origMesh.name;
                  symMesh.castShadow = false;
                  symMesh.receiveShadow = false;
                  symGroup.add(symMesh);
                  meshesForRaycast.push(symMesh);
                  if (isMuscleBody && !muscleBodyMesh) {
                    muscleBodyMesh = symMesh;
                  }
                } else {
                  origMesh.geometry.dispose();
                  origMats.forEach((m) => m?.dispose());
                }
              }
            });

            symGroup.updateMatrixWorld(true);
            const symBox = new THREE.Box3().setFromObject(symGroup);
            const symSize = new THREE.Vector3();
            const symCenter = new THREE.Vector3();
            symBox.getSize(symSize);
            symBox.getCenter(symCenter);

            // Strictly uniform scale: scale.x === scale.y === scale.z
            const uniformScale = symSize.y > 0 ? TARGET_HEIGHT / symSize.y : 1;
            const wrapper = new THREE.Group();
            symGroup.position.set(
              -symCenter.x * uniformScale,
              -symCenter.y * uniformScale,
              -symCenter.z * uniformScale
            );
            symGroup.scale.setScalar(uniformScale);
            wrapper.add(symGroup);
            wrapper.updateMatrixWorld(true);

            modelRoot = wrapper;
            scene.add(wrapper);

            // Initialize current statuses into shader uniforms
            for (let i = 0; i < ECORCHE_REGION_COUNT; i++) {
              const reg = ECORCHE_REGION_DEFS[i];
              resolveRegionTint(statusesRef.current[reg.subId], u.tints[i]);
            }
            const curSel = selectedIdRef.current;
            const curSelIdx =
              curSel && curSel in REGION_INDEX_BY_SUB_ID ? REGION_INDEX_BY_SUB_ID[curSel] : -1;
            const curSelGroup =
              curSel && curSel in REGION_GROUP_BY_SUB_ID ? REGION_GROUP_BY_SUB_ID[curSel] : -1;
            fadeStateRef.current.currIdx = curSelIdx;
            fadeStateRef.current.currGroup = curSelGroup;
            fadeStateRef.current.currRaw = curSelGroup >= 0 ? 1 : 0;
            u.selCurrGroup.value = curSelGroup;
            u.selCurrAlpha.value = curSelGroup >= 0 ? 1 : 0;
            u.selPrevGroup.value = -1;
            u.selPrevAlpha.value = 0;

            // Set initial azimuth cleanly to active view (`front` or `back`) without snap animation
            const startAz = viewRef.current === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH;
            cameraSnapRef.current = { active: false, azimuth: startAz, distance: defaultDistance };
            _tmpSpherical.set(defaultDistance, DEFAULT_POLAR, startAz);
            _tmpOffset.setFromSpherical(_tmpSpherical);
            if (controls) {
              camera.position.copy(controls.target).add(_tmpOffset);
              controls.update();
              syncViewAndTelemetry();
            }

            onProgressRef.current?.(100);
            requestRender();
          },
          (progressEvt) => {
            if (disposed || aborted) return;
            if (progressEvt.lengthComputable && progressEvt.total > 0) {
              const pct = Math.min(99, Math.round((progressEvt.loaded / progressEvt.total) * 100));
              onProgressRef.current?.(pct);
            }
          },
          () => {
            window.clearTimeout(loadTimeoutId);
            if (!disposed && !aborted) {
              onFallbackRef.current?.('glb-load-error');
            }
          }
        );
      })
      .catch(() => {
        window.clearTimeout(loadTimeoutId);
        if (!disposed) onFallbackRef.current?.('meshopt-decoder-error');
      });

    // Direct mesh raycast classification (same region SDF as shader)
    const pointerRaycaster = new THREE.Raycaster();
    interface PointerHitRegion {
      subId: SubMuscleId;
      idx: number;
      side: -1 | 1;
    }

    const classifyPointerHit = (clientX: number, clientY: number): PointerHitRegion | null => {
      if (meshesForRaycast.length === 0 || !muscleBodyMesh) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      _tmpNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      pointerRaycaster.setFromCamera(_tmpNdc, camera);
      const hits = pointerRaycaster.intersectObjects(meshesForRaycast, false);
      if (hits.length === 0) return null;

      const hit = hits[0];
      // Nearest surface must belong to the muscle body mesh (tendons/hands/feet/eyes return null)
      if (hit.object !== muscleBodyMesh || !hit.face) return null;

      _tmpVecA.copy(hit.point);
      _tmpNorm
        .copy(hit.face.normal)
        .transformDirection(hit.object.matrixWorld)
        .normalize();

      // Ensure surface normal points toward viewer on double-sided edge faces
      _tmpVecB.copy(camera.position).sub(_tmpVecA);
      if (_tmpNorm.dot(_tmpVecB) < 0) {
        _tmpNorm.negate();
      }

      const classified = classifySurfacePoint(
        _tmpVecA.x,
        _tmpVecA.y,
        _tmpVecA.z,
        _tmpNorm.x,
        _tmpNorm.y,
        _tmpNorm.z
      );
      if (!classified) return null;

      return {
        subId: classified.subId,
        idx: classified.index,
        side: _tmpVecA.x >= 0 ? 1 : -1,
      };
    };

    const pointerDownPos = { x: 0, y: 0, time: 0, active: false };

    const commitHover = (hit: PointerHitRegion | null) => {
      const nextKey = hit ? `${hit.subId}:${hit.side}` : null;
      if (lastHoverKey === nextKey) return;

      const f = fadeStateRef.current;
      const rm = getReducedMotion();

      // Crossfade previous hovered sub-muscle out while fading the new sub-muscle in
      if (f.hovCurrIdx >= 0 && f.hovCurrRaw > 0.01 && !rm) {
        f.hovPrevIdx = f.hovCurrIdx;
        f.hovPrevSide = f.hovCurrSide;
        f.hovPrevRaw = f.hovCurrRaw;
        u.hovPrevIdx.value = f.hovPrevIdx;
        u.hovPrevSide.value = f.hovPrevSide;
        u.hovPrevAlpha.value = easeOutCubic(f.hovPrevRaw);
      } else {
        f.hovPrevIdx = -1;
        f.hovPrevSide = 0;
        f.hovPrevRaw = 0;
        u.hovPrevIdx.value = -1;
        u.hovPrevSide.value = 0;
        u.hovPrevAlpha.value = 0;
      }

      lastHoverKey = nextKey;
      lastHoverSubId = hit?.subId ?? null;

      if (hit) {
        f.hovCurrIdx = hit.idx;
        f.hovCurrSide = hit.side;
        f.hovCurrRaw = rm ? 1 : 0;
        u.hovCurrIdx.value = hit.idx;
        u.hovCurrSide.value = hit.side;
        u.hovCurrAlpha.value = rm ? 1 : 0;
        canvas.style.cursor = 'pointer';
        canvas.dataset.hoveredMuscle = hit.subId;
        canvas.dataset.hoveredSide = hit.side > 0 ? 'right' : 'left';
        canvas.dataset.hoveredIdx = String(hit.idx);
      } else {
        f.hovCurrIdx = -1;
        f.hovCurrSide = 0;
        f.hovCurrRaw = 0;
        u.hovCurrIdx.value = -1;
        u.hovCurrSide.value = 0;
        u.hovCurrAlpha.value = 0;
        canvas.style.cursor = 'grab';
        delete canvas.dataset.hoveredMuscle;
        delete canvas.dataset.hoveredSide;
        delete canvas.dataset.hoveredIdx;
      }

      requestRender();
    };

    const scheduleHoverCandidate = (hit: PointerHitRegion | null, immediateClear = false) => {
      const nextKey = hit ? `${hit.subId}:${hit.side}` : null;
      if (nextKey === lastHoverKey) {
        if (hoverDebounceTimer) {
          window.clearTimeout(hoverDebounceTimer);
          hoverDebounceTimer = 0;
        }
        pendingHoverKey = null;
        return;
      }

      if (immediateClear || lastHoverKey === null) {
        if (hoverDebounceTimer) {
          window.clearTimeout(hoverDebounceTimer);
          hoverDebounceTimer = 0;
        }
        pendingHoverKey = null;
        commitHover(hit);
        return;
      }

      if (pendingHoverKey === nextKey && hoverDebounceTimer) return;
      if (hoverDebounceTimer) window.clearTimeout(hoverDebounceTimer);
      pendingHoverKey = nextKey;
      const delayMs = hit ? HOV_SWITCH_DEBOUNCE_MS : HOV_CLEAR_DEBOUNCE_MS;
      hoverDebounceTimer = window.setTimeout(() => {
        hoverDebounceTimer = 0;
        pendingHoverKey = null;
        if (!disposed) commitHover(hit);
      }, delayMs);
    };

    const onPointerDownCanvas = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      pointerDownPos.x = ev.clientX;
      pointerDownPos.y = ev.clientY;
      pointerDownPos.time = performance.now();
      pointerDownPos.active = true;
      canvas.style.cursor = 'grabbing';
      if (ev.pointerType !== 'mouse' || !isHoverCapable()) {
        if (hoverDebounceTimer) {
          window.clearTimeout(hoverDebounceTimer);
          hoverDebounceTimer = 0;
        }
        pendingHoverKey = null;
      }
    };

    const onPointerMoveCanvas = (ev: PointerEvent) => {
      if (pointerDownPos.active || ev.pointerType !== 'mouse' || !isHoverCapable()) return;
      if (Math.hypot(ev.clientX - lastHoverPtr.x, ev.clientY - lastHoverPtr.y) < HOV_JITTER_PX) {
        return;
      }
      pendingHoverPtr.x = ev.clientX;
      pendingHoverPtr.y = ev.clientY;
      if (hoverRaf) return;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        if (disposed || pointerDownPos.active) return;
        lastHoverPtr.x = pendingHoverPtr.x;
        lastHoverPtr.y = pendingHoverPtr.y;
        scheduleHoverCandidate(classifyPointerHit(pendingHoverPtr.x, pendingHoverPtr.y));
      });
    };

    const onPointerLeaveCanvas = () => {
      pointerDownPos.active = false;
      if (hoverRaf) {
        cancelAnimationFrame(hoverRaf);
        hoverRaf = 0;
      }
      lastHoverPtr.x = -9999;
      lastHoverPtr.y = -9999;
      scheduleHoverCandidate(null, true);
    };

    const onPointerUpCanvas = (ev: PointerEvent) => {
      const wasActive = pointerDownPos.active;
      pointerDownPos.active = false;
      canvas.style.cursor = lastHoverSubId ? 'pointer' : 'grab';
      if (!wasActive) return;

      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      const dt = performance.now() - pointerDownPos.time;
      if (dist > 6 || dt > 340) return;

      const hit = classifyPointerHit(ev.clientX, ev.clientY);
      if (!hit) {
        if (selectedIdRef.current) onClearRef.current?.();
        return;
      }
      // Tap/click selection preserved EXACTLY: triggers the same bilateral group neon + sheet
      onSelectRef.current(hit.subId);
    };

    canvas.addEventListener('pointerdown', onPointerDownCanvas);
    canvas.addEventListener('pointermove', onPointerMoveCanvas);
    canvas.addEventListener('pointerleave', onPointerLeaveCanvas);
    canvas.addEventListener('pointerup', onPointerUpCanvas);

    // Pause WebGL render when offscreen or page hidden
    const resizeObserver = new ResizeObserver(() => {
      syncSize();
      requestRender();
    });
    resizeObserver.observe(host);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisibleInViewport = Boolean(entry?.isIntersecting);
        if (isVisibleInViewport && !document.hidden) {
          requestRender();
        }
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(host);

    const handleVisibilityChange = () => {
      if (!document.hidden && isVisibleInViewport) {
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      disposed = true;
      window.clearTimeout(loadTimeoutId);
      if (rafId) cancelAnimationFrame(rafId);
      if (readyRaf1) cancelAnimationFrame(readyRaf1);
      if (readyRaf2) cancelAnimationFrame(readyRaf2);
      if (hoverRaf) cancelAnimationFrame(hoverRaf);
      if (hoverDebounceTimer) window.clearTimeout(hoverDebounceTimer);
      if (cooldownTimer) window.clearTimeout(cooldownTimer);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('pointerdown', onPointerDownCanvas);
      canvas.removeEventListener('pointermove', onPointerMoveCanvas);
      canvas.removeEventListener('pointerleave', onPointerLeaveCanvas);
      canvas.removeEventListener('pointerup', onPointerUpCanvas);

      controls?.dispose();
      envRT?.dispose();
      pmrem?.dispose();
      roomEnv?.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => {
            if (!mat) return;
            for (const val of Object.values(mat)) {
              if (val && typeof val === 'object' && 'isTexture' in val) {
                (val as THREE.Texture).dispose();
              }
            }
            mat.dispose();
          });
        }
      });
      renderer?.dispose();
    };
  }, [defaultDistance, fixedTargetY, variant]);

  return (
    <div
      ref={hostRef}
      data-ecorche-3d-host="true"
      className={cn('relative w-full h-full select-none', className)}
    >
      <canvas
        ref={canvasRef}
        data-ecorche-canvas="true"
        role="img"
        aria-label="Interactive 3D muscular anatomy — drag horizontally to rotate left or right, tap any muscle region for details"
        className={cn(
          'block w-full h-full touch-pan-y focus:outline-none',
          isModelReady ? 'opacity-100 cursor-grab active:cursor-grabbing' : 'opacity-0'
        )}
      />

      {/* Screen-reader-only announcement when selecting a muscle */}
      <span className="sr-only" aria-live="polite">
        {selectedSubMuscleId && statuses[selectedSubMuscleId]
          ? `${statuses[selectedSubMuscleId].label} — ${statuses[selectedSubMuscleId].displayValue}`
          : ''}
      </span>
    </div>
  );
};
