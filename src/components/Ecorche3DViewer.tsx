import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { SubMuscleId, SubMuscleStatus } from '../lib/subMuscles';
import { ECORCHE_HOTSPOT_ANCHORS, EcorchePinSpec } from '../lib/ecorcheHotspots';
import { cn } from '../lib/utils';

export type EcorcheView = 'front' | 'back';

interface Ecorche3DViewerProps {
  view: EcorcheView;
  statuses: Record<SubMuscleId, SubMuscleStatus>;
  selectedSubMuscleId: SubMuscleId | null;
  onSelectSubMuscle: (subId: SubMuscleId) => void;
  onViewChangeFromDrag?: (view: EcorcheView) => void;
  onReady?: () => void;
  onFallbackRequired?: (reason: string) => void;
  isExpanded?: boolean;
  variant?: 'home' | 'body';
  resetSignal?: number;
  className?: string;
}

interface AnchoredHotspot {
  spec: EcorchePinSpec;
  worldPos: THREE.Vector3;
  worldNormal: THREE.Vector3;
}

interface ProjectedPin {
  id: string;
  subId: SubMuscleId;
  xPercent: number;
  yPercent: number;
  visible: boolean;
  label: string;
  statusText: string;
}

const TARGET_HEIGHT = 1.80;
const FRONT_AZIMUTH = 0;
const BACK_AZIMUTH = Math.PI;
const DEFAULT_POLAR = Math.PI * 0.488;
const HOME_DISTANCE = 4.45;
const BODY_DISTANCE = 3.82;
const MIN_DISTANCE = 1.65;
const MAX_DISTANCE = 5.8;
const MODEL_URL = '/assets/ecorche.glb';
const LOAD_TIMEOUT_MS = 25_000;
const MIDLINE_X_EPS = 0.000015;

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

function getHotspotColors(status: SubMuscleStatus | undefined, selected: boolean) {
  if (selected) {
    return {
      dotBg: '#FFFFFF',
      border: '#FFFFFF',
      ring: 'rgba(255,255,255,0.45)',
    };
  }
  const state = status?.status ?? 'no-data';
  if (state === 'trained') {
    return {
      dotBg: '#B91C1C',
      border: '#F87171',
      ring: 'rgba(248,113,113,0.38)',
    };
  }
  if (state === 'recovering') {
    return {
      dotBg: '#7C3AED',
      border: '#A78BFA',
      ring: 'rgba(167,139,250,0.38)',
    };
  }
  if (status?.isSecondaryActive) {
    return {
      dotBg: 'rgba(124,58,237,0.55)',
      border: 'rgba(167,139,250,0.85)',
      ring: 'rgba(167,139,250,0.22)',
    };
  }

  if (state === 'rested') {
    return {
      dotBg: 'rgba(11,12,14,0.35)',
      border: '#8E939D',
      ring: 'rgba(142,147,157,0.22)',
    };
  }
  return {
    dotBg: 'rgba(102,107,120,0.45)',
    border: '#AEB4BD',
    ring: 'rgba(174,180,189,0.20)',
  };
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

    // Exact X=0 reflection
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

export const Ecorche3DViewer: React.FC<Ecorche3DViewerProps> = ({
  view,
  statuses,
  selectedSubMuscleId,
  onSelectSubMuscle,
  onViewChangeFromDrag,
  onReady,
  onFallbackRequired,
  isExpanded = false,
  variant = 'home',
  resetSignal = 0,
  className,
}) => {
  const defaultDistance = variant === 'home' ? HOME_DISTANCE : BODY_DISTANCE;
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [loadProgress, setLoadProgress] = useState(0);
  const [isModelReady, setIsModelReady] = useState(false);
  const [projectedPins, setProjectedPins] = useState<ProjectedPin[]>([]);
  const [hoveredSubId, setHoveredSubId] = useState<SubMuscleId | null>(null);

  // Latest prop refs for synchronous Three.js callbacks without tearing down renderer
  const statusesRef = useRef(statuses);
  statusesRef.current = statuses;
  const viewRef = useRef<EcorcheView>(view);
  const onSelectRef = useRef(onSelectSubMuscle);
  onSelectRef.current = onSelectSubMuscle;
  const onViewDragRef = useRef(onViewChangeFromDrag);
  onViewDragRef.current = onViewChangeFromDrag;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onFallbackRef = useRef(onFallbackRequired);
  onFallbackRef.current = onFallbackRequired;

  // Imperative camera animation target controlled by `view` prop or double-tap reset
  const cameraSnapRef = useRef<{
    active: boolean;
    azimuth: number;
    polar: number;
    distance: number;
  }>({
    active: false,
    azimuth: view === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
    polar: DEFAULT_POLAR,
    distance: defaultDistance,
  });
  const requestRenderRef = useRef<() => void>(() => {});
  const lastViewPropRef = useRef<EcorcheView>(view);
  const userDraggingRef = useRef(false);

  // React to external Front/Back button toggle
  useEffect(() => {
    if (lastViewPropRef.current === view) return;
    lastViewPropRef.current = view;
    viewRef.current = view;
    if (!userDraggingRef.current) {
      cameraSnapRef.current = {
        active: true,
        azimuth: view === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
        polar: DEFAULT_POLAR,
        distance: cameraSnapRef.current.distance || defaultDistance,
      };
      requestRenderRef.current();
    }
  }, [view, defaultDistance]);

  // React to explicit camera reset button signal
  const lastResetRef = useRef(resetSignal);
  useEffect(() => {
    if (resetSignal === lastResetRef.current) return;
    lastResetRef.current = resetSignal;
    cameraSnapRef.current = {
      active: true,
      azimuth: viewRef.current === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
      polar: DEFAULT_POLAR,
      distance: defaultDistance,
    };
    requestRenderRef.current();
  }, [resetSignal, defaultDistance]);

  // Reframe slightly when desktop/mobile hero container height expands/collapses
  useEffect(() => {
    requestRenderRef.current();
  }, [isExpanded]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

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
    let rafId = 0;
    let cooldownTimer = 0;
    let loadTimeoutId = 0;
    let needsRender = false;
    let isDrawing = false;
    let isVisibleInViewport = true;
    let lastDrawDone = 0;
    let readyNotified = false;
    let anchoredHotspots: AnchoredHotspot[] = [];

    const meshesForRaycast: THREE.Mesh[] = [];
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(
      0,
      Math.cos(DEFAULT_POLAR) * defaultDistance,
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

    // Balanced studio lighting tuned to preserve rich crimson écorché muscle contrast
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

    controls = new OrbitControls(camera, canvas);
    controls.target.set(0, variant === 'home' ? -0.18 : -0.07, 0);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableDamping = !isSoftwareGl && !isReducedMotion;
    controls.dampingFactor = 0.09;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.75;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = MAX_DISTANCE;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.update();

    const syncSize = () => {
      if (!renderer || !host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setPixelRatio(getPixelRatio());
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = 34;
      camera.updateProjectionMatrix();
    };
    syncSize();

    const projVec = new THREE.Vector3();
    const toCam = new THREE.Vector3();

    const updateProjectedPins = () => {
      if (anchoredHotspots.length === 0) return;
      camera.updateMatrixWorld();

      const azim = Math.atan2(camera.position.x, camera.position.z);
      const facingView: EcorcheView = Math.abs(azim) <= Math.PI / 2 ? 'front' : 'back';
      if (userDraggingRef.current && facingView !== viewRef.current) {
        viewRef.current = facingView;
        lastViewPropRef.current = facingView;
        onViewDragRef.current?.(facingView);
      }

      const nextPins: ProjectedPin[] = [];
      for (const item of anchoredHotspots) {
        if (!item.spec.showPin) continue;
        toCam.copy(camera.position).sub(item.worldPos).normalize();
        const dot = item.worldNormal.dot(toCam);
        const sameHemisphere = item.spec.view === facingView;
        const visible = sameHemisphere && dot > -0.05;

        projVec.copy(item.worldPos).project(camera);
        const xPercent = (projVec.x * 0.5 + 0.5) * 100;
        const yPercent = (-projVec.y * 0.5 + 0.5) * 100;
        const inBounds =
          projVec.z >= -1 &&
          projVec.z <= 1 &&
          xPercent >= 4 &&
          xPercent <= 96 &&
          yPercent >= 6 &&
          yPercent <= 92;

        const info = statusesRef.current[item.spec.subId];
        const statusText =
          info?.status === 'trained' || info?.status === 'recovering'
            ? info.statusLabel
            : info?.isSecondaryActive
              ? 'Secondary'
              : info?.statusLabel || 'No data';

        nextPins.push({
          id: item.spec.id,
          subId: item.spec.subId,
          xPercent,
          yPercent,
          visible: visible && inBounds,
          label: info?.label || item.spec.subId,
          statusText,
        });
      }
      setProjectedPins(nextPins);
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
      const targetPolar = cameraSnapRef.current.polar;
      const targetDist = cameraSnapRef.current.distance;

      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      const azDiff = shortestAngleDiff(spherical.theta, targetAz);
      const polarDiff = targetPolar - spherical.phi;
      const distDiff = targetDist - spherical.radius;

      if (
        isReducedMotion ||
        (Math.abs(azDiff) < 0.015 && Math.abs(polarDiff) < 0.015 && Math.abs(distDiff) < 0.015)
      ) {
        spherical.theta = targetAz;
        spherical.phi = targetPolar;
        spherical.radius = targetDist;
        cameraSnapRef.current.active = false;
      } else {
        const lambda = isSoftwareGl ? 22 : 11;
        spherical.theta += azDiff * (1 - Math.exp(-lambda * dt));
        spherical.phi = THREE.MathUtils.damp(spherical.phi, targetPolar, lambda, dt);
        spherical.radius = THREE.MathUtils.damp(spherical.radius, targetDist, lambda, dt);
      }

      offset.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(offset);
      camera.lookAt(controls.target);
      return cameraSnapRef.current.active;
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
      const controlsMoved = controls.update();
      renderer.render(scene, camera);

      if (!readyNotified) {
        readyNotified = true;
        setIsModelReady(true);
        onReadyRef.current?.();
      }
      updateProjectedPins();

      afterDraw(() => {
        isDrawing = false;
        lastDrawDone = performance.now();
        if (disposed) return;
        if (snapActive || controlsMoved || needsRender) {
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
      requestRender();
    });

    const buildSurfaceHotspots = (_root: THREE.Object3D, box: THREE.Box3) => {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const raycaster = new THREE.Raycaster();
      const origin = new THREE.Vector3();
      const dir = new THREE.Vector3();
      const halfSpanX = size.x * 0.44;
      const halfHeight = size.y * 0.49;

      const resolved: AnchoredHotspot[] = [];
      const resolvedByViewSub = new Map<string, AnchoredHotspot>();

      // Pass 1: raycast visible HUD pin anchors first
      for (const spec of ECORCHE_HOTSPOT_ANCHORS) {
        if (!spec.showPin) continue;
        const x = center.x + spec.nx * halfSpanX;
        const y = center.y + spec.ny * halfHeight;
        const zStart = spec.view === 'front' ? box.max.z + 1.0 : box.min.z - 1.0;
        dir.set(0, 0, spec.view === 'front' ? -1 : 1);
        origin.set(x, y, zStart);
        raycaster.set(origin, dir);

        const hits = raycaster.intersectObjects(meshesForRaycast, false);
        let item: AnchoredHotspot;
        if (hits.length > 0 && hits[0].face) {
          const worldNormal = hits[0].face.normal
            .clone()
            .transformDirection(hits[0].object.matrixWorld)
            .normalize();
          const worldPos = hits[0].point.clone().addScaledVector(worldNormal, 0.022);
          item = { spec, worldPos, worldNormal };
        } else {
          const fallbackZ = spec.view === 'front' ? box.max.z * 0.55 : box.min.z * 0.55;
          item = {
            spec,
            worldPos: new THREE.Vector3(x, y, fallbackZ),
            worldNormal: new THREE.Vector3(0, 0, spec.view === 'front' ? 1 : -1),
          };
        }
        resolved.push(item);
        resolvedByViewSub.set(`${spec.view}:${spec.subId}`, item);
      }

      // Pass 2: mirror opposite-side anchors symmetrically in O(1) for direct mesh tap matching
      for (const spec of ECORCHE_HOTSPOT_ANCHORS) {
        if (spec.showPin) continue;
        const primary = resolvedByViewSub.get(`${spec.view}:${spec.subId}`);
        if (primary) {
          const mirroredPos = primary.worldPos.clone();
          mirroredPos.x = center.x * 2 - mirroredPos.x;
          const mirroredNormal = primary.worldNormal.clone();
          mirroredNormal.x = -mirroredNormal.x;
          resolved.push({ spec, worldPos: mirroredPos, worldNormal: mirroredNormal });
        } else {
          const x = center.x + spec.nx * halfSpanX;
          const y = center.y + spec.ny * halfHeight;
          const fallbackZ = spec.view === 'front' ? box.max.z * 0.55 : box.min.z * 0.55;
          resolved.push({
            spec,
            worldPos: new THREE.Vector3(x, y, fallbackZ),
            worldNormal: new THREE.Vector3(0, 0, spec.view === 'front' ? 1 : -1),
          });
        }
      }

      anchoredHotspots = resolved;
    };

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
                  origMats.forEach((mat) => {
                    if (mat instanceof THREE.MeshStandardMaterial) {
                      mat.envMapIntensity = 0.36;
                      mat.needsUpdate = true;
                    }
                  });
                  const symMesh = new THREE.Mesh(
                    symGeom,
                    Array.isArray(origMesh.material) ? origMats : origMats[0]
                  );
                  symMesh.castShadow = false;
                  symMesh.receiveShadow = false;
                  symGroup.add(symMesh);
                  meshesForRaycast.push(symMesh);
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

            const normBox = new THREE.Box3().setFromObject(wrapper);
            buildSurfaceHotspots(wrapper, normBox);

            // Set initial azimuth cleanly to active view (`front` or `back`)
            const startAz = viewRef.current === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH;
            const initSpherical = new THREE.Spherical(
              defaultDistance,
              DEFAULT_POLAR,
              startAz
            );
            const initOffset = new THREE.Vector3().setFromSpherical(initSpherical);
            if (controls) {
              camera.position.copy(controls.target).add(initOffset);
              controls.update();
            }

            setLoadProgress(100);
            requestRender();
          },
          (progressEvt) => {
            if (disposed || aborted) return;
            if (progressEvt.lengthComputable && progressEvt.total > 0) {
              const pct = Math.min(99, Math.round((progressEvt.loaded / progressEvt.total) * 100));
              setLoadProgress(pct);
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

    // Direct tap-on-mesh raycasting + double-click / double-tap reset
    const pointerRaycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0, time: 0 };
    let lastTapTime = 0;
    let singleTapTimer = 0;
    let suppressSingleTapUntil = 0;

    const triggerReset = () => {
      if (singleTapTimer) {
        window.clearTimeout(singleTapTimer);
        singleTapTimer = 0;
      }
      suppressSingleTapUntil = performance.now() + 400;
      cameraSnapRef.current = {
        active: true,
        azimuth: viewRef.current === 'front' ? FRONT_AZIMUTH : BACK_AZIMUTH,
        polar: DEFAULT_POLAR,
        distance: defaultDistance,
      };
      requestRender();
    };

    const onPointerDownCanvas = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      pointerDownPos.x = ev.clientX;
      pointerDownPos.y = ev.clientY;
      pointerDownPos.time = performance.now();
    };

    const onPointerUpCanvas = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      const dt = performance.now() - pointerDownPos.time;
      if (dist > 7 || dt > 360) return;

      const now = performance.now();
      if (now < suppressSingleTapUntil) return;
      if (now - lastTapTime < 300) {
        lastTapTime = 0;
        triggerReset();
        return;
      }
      lastTapTime = now;

      if (meshesForRaycast.length === 0 || anchoredHotspots.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      );
      if (singleTapTimer) window.clearTimeout(singleTapTimer);
      singleTapTimer = window.setTimeout(() => {
        singleTapTimer = 0;
        if (disposed) return;
        pointerRaycaster.setFromCamera(ndc, camera);
        const hits = pointerRaycaster.intersectObjects(meshesForRaycast, false);
        if (hits.length === 0) return;

        const hitPoint = hits[0].point;
        const azim = Math.atan2(camera.position.x, camera.position.z);
        const activeSide: EcorcheView = Math.abs(azim) <= Math.PI / 2 ? 'front' : 'back';

        let bestSubId: SubMuscleId | null = null;
        let bestDistSq = Infinity;
        for (const anchor of anchoredHotspots) {
          if (anchor.spec.view !== activeSide) continue;
          const dSq = anchor.worldPos.distanceToSquared(hitPoint);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestSubId = anchor.spec.subId;
          }
        }
        if (bestSubId && bestDistSq < 0.22) {
          onSelectRef.current(bestSubId);
        }
      }, 220);
    };

    const onDoubleClickCanvas = () => {
      triggerReset();
    };

    canvas.addEventListener('pointerdown', onPointerDownCanvas);
    canvas.addEventListener('pointerup', onPointerUpCanvas);
    canvas.addEventListener('dblclick', onDoubleClickCanvas);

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
      if (singleTapTimer) window.clearTimeout(singleTapTimer);
      if (rafId) cancelAnimationFrame(rafId);
      if (cooldownTimer) window.clearTimeout(cooldownTimer);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('pointerdown', onPointerDownCanvas);
      canvas.removeEventListener('pointerup', onPointerUpCanvas);
      canvas.removeEventListener('dblclick', onDoubleClickCanvas);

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
  }, []);

  const activeMuscleId = hoveredSubId || selectedSubMuscleId;
  const activeMuscleMeta = useMemo(
    () => (activeMuscleId ? statuses[activeMuscleId] : null),
    [activeMuscleId, statuses]
  );

  return (
    <div
      ref={hostRef}
      data-ecorche-3d-host="true"
      className={cn('relative w-full h-full select-none', className)}
    >
      <canvas
        ref={canvasRef}
        data-ecorche-canvas="true"
        aria-label="Interactive 3D anatomical muscle model — drag to rotate, scroll or pinch to zoom, double-tap to reset"
        className={cn(
          'block w-full h-full touch-none focus:outline-none transition-opacity duration-300',
          isModelReady ? 'opacity-100 cursor-grab active:cursor-grabbing' : 'opacity-0'
        )}
      />

      {/* Lightweight loading indicator while Meshopt GLB streams in */}
      {!isModelReady && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute top-[max(env(safe-area-inset-top),54px)] left-4 z-20 inline-flex items-center gap-2 rounded-full bg-[#121419]/90 border border-white/15 px-3 py-1.5 text-[11px] font-medium text-[#C9CED6]"
        >
          <span className="w-2 h-2 rounded-full bg-[#E8964F] animate-pulse" aria-hidden="true" />
          <span>{loadProgress > 0 ? `Loading 3D ${loadProgress}%` : 'Loading 3D…'}</span>
        </div>
      )}

      {/* Projected 3D muscle hotspots — hidden cleanly when rotated to opposite side */}
      {isModelReady && (
        <div
          role="group"
          aria-label="Interactive 3D sub-muscle hotspots"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        >
          {projectedPins.map((pin) => {
            const isSelected = selectedSubMuscleId === pin.subId;
            const isHovered = hoveredSubId === pin.subId;
            const statusObj = statuses[pin.subId];
            const palette = getHotspotColors(statusObj, isSelected || isHovered);

            return (
              <button
                key={pin.id}
                type="button"
                data-ecorche-hotspot={pin.subId}
                data-hero-control="true"
                tabIndex={pin.visible ? 0 : -1}
                aria-hidden={!pin.visible}
                aria-label={`${pin.label} — ${pin.statusText}`}
                aria-pressed={isSelected}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSubMuscle(pin.subId);
                }}
                onMouseEnter={() => setHoveredSubId(pin.subId)}
                onMouseLeave={() =>
                  setHoveredSubId((prev) => (prev === pin.subId ? null : prev))
                }
                onFocus={() => setHoveredSubId(pin.subId)}
                onBlur={() =>
                  setHoveredSubId((prev) => (prev === pin.subId ? null : prev))
                }
                style={{
                  left: `${pin.xPercent.toFixed(2)}%`,
                  top: `${pin.yPercent.toFixed(2)}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={cn(
                  'absolute w-11 h-11 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8964F] transition-opacity duration-150',
                  pin.visible
                    ? 'pointer-events-auto opacity-100 cursor-pointer'
                    : 'pointer-events-none opacity-0 invisible'
                )}
              >
                <span
                  aria-hidden="true"
                  style={{
                    backgroundColor: palette.dotBg,
                    borderColor: palette.border,
                    boxShadow: `0 0 0 ${isSelected || isHovered ? '4px' : '2px'} ${palette.ring}`,
                  }}
                  className={cn(
                    'block rounded-full border-[1.5px] transition-transform duration-150',
                    isSelected || isHovered ? 'w-3 h-3 scale-110' : 'w-2 h-2'
                  )}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Selected / hovered muscle floating readout chip */}
      {isModelReady && activeMuscleMeta && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute top-[max(env(safe-area-inset-top),52px)] left-4 sm:top-12 sm:left-5 z-20 inline-flex items-center gap-2 rounded-full bg-[#121419]/92 border border-white/20 px-3 py-1.5 text-[12px] text-[#F2F2F0]"
        >
          <span className="font-semibold truncate max-w-[170px]">{activeMuscleMeta.label}</span>
          <span className="text-[#AEB4BD] tabular-nums">{activeMuscleMeta.displayValue}</span>
        </div>
      )}
    </div>
  );
};
