import { describe, expect, test } from 'bun:test';
import {
  ECORCHE_REGION_DEFS,
  classifySurfacePoint,
} from '../ecorcheRegions';
import { SUB_MUSCLES } from '../subMuscles';

describe('ecorcheRegions 3D anatomical classification', () => {
  test('covers all 31 SubMuscleId entries cleanly without duplicates', () => {
    const ids = new Set(ECORCHE_REGION_DEFS.map((r) => r.subId));
    expect(ECORCHE_REGION_DEFS.length).toBe(SUB_MUSCLES.length);
    expect(ids.size).toBe(SUB_MUSCLES.length);
    for (const meta of SUB_MUSCLES) {
      expect(ids.has(meta.id)).toBe(true);
    }
  });

  test('classifies every region center on +X and mirrors identically to -X', () => {
    for (const reg of ECORCHE_REGION_DEFS) {
      const nz = reg.nzDir >= 0 ? 0.92 : -0.92;
      const nx = reg.nxMin > 0 ? 0.65 : 0.25;
      const right = classifySurfacePoint(reg.cx, reg.cy, reg.cz, nx, 0, nz);
      const left = classifySurfacePoint(-reg.cx, reg.cy, reg.cz, -nx, 0, nz);
      expect(right?.subId).toBe(reg.subId);
      expect(left?.subId).toBe(reg.subId);
    }
  });

  test('prevents front muscles from bleeding onto back surface and vice versa', () => {
    // Chest center sampled on posterior spine side must not resolve as chest
    const chestBack = classifySurfacePoint(0.08, 0.46, -0.11, 0, 0, -1);
    expect(chestBack?.subId?.startsWith('chest-') ?? false).toBe(false);
    expect(chestBack?.subId).toBe('traps-mid');

    // Glutes center sampled on anterior pelvis must not resolve as glutes
    const gluteFront = classifySurfacePoint(0.08, 0.0, 0.09, 0, 0, 1);
    expect(gluteFront).toBeNull();
  });

  test('separates side view deltoid/arm/thigh cleanly by surface normal and Z', () => {
    const sideDelt = classifySurfacePoint(0.24, 0.505, -0.035, 1, 0, 0);
    expect(sideDelt?.subId).toBe('delt-side');

    const outerQuad = classifySurfacePoint(0.155, -0.235, 0.015, 0.7, 0, 0.7);
    expect(outerQuad?.subId).toBe('quad-vl');

    const outerHam = classifySurfacePoint(0.145, -0.245, -0.075, 0.65, 0, -0.75);
    expect(outerHam?.subId).toBe('ham-bf');
  });

  test('rejects non-muscle areas such as head, hands, and feet', () => {
    expect(classifySurfacePoint(0.0, 0.78, 0.08, 0, 0, 1)).toBeNull(); // Head
    expect(classifySurfacePoint(0.32, -0.06, -0.04, 0, 0, 1)).toBeNull(); // Hand
    expect(classifySurfacePoint(0.12, -0.86, 0.02, 0, 0, 1)).toBeNull(); // Foot
  });

  test('classifies upper, mid, and lower chest individually while sharing one groupId for full pec fill', () => {
    expect(classifySurfacePoint(0.085, 0.485, 0.115, 0, 0, 1)?.subId).toBe('chest-mid');
    expect(classifySurfacePoint(0.085, 0.478, 0.115, 0, 0, 1)?.subId).toBe('chest-mid');
    expect(classifySurfacePoint(-0.085, 0.485, 0.115, 0, 0, 1)?.subId).toBe('chest-mid');
    expect(classifySurfacePoint(0.084, 0.542, 0.09, 0, 0, 1)?.subId).toBe('chest-upper');
    expect(classifySurfacePoint(0.084, 0.415, 0.105, 0, 0, 1)?.subId).toBe('chest-lower');

    const byId = new Map(ECORCHE_REGION_DEFS.map((r) => [r.subId, r]));
    const upperG = byId.get('chest-upper')!.groupId;
    const midG = byId.get('chest-mid')!.groupId;
    const lowerG = byId.get('chest-lower')!.groupId;
    expect(new Set([upperG, midG, lowerG]).size).toBe(1);
  });

  test('shares groupId across multi-head muscle unions so full area glows seamlessly', () => {
    const byId = new Map(ECORCHE_REGION_DEFS.map((r) => [r.subId, r]));
    const expectShared = (ids: string[]) => {
      const groups = new Set(ids.map((id) => byId.get(id as any)!.groupId));
      expect(groups.size).toBe(1);
    };
    expectShared(['chest-upper', 'chest-mid', 'chest-lower']);
    expectShared(['quad-rf', 'quad-vl', 'quad-vm']);
    expectShared(['lats-upper', 'lats-lower']);
    expectShared(['ham-bf', 'ham-st']);
    expectShared(['glutes-max', 'glutes-med']);
    expectShared(['biceps-short', 'biceps-long']);
    expectShared(['triceps-long', 'triceps-lat', 'triceps-med']);
    expectShared(['traps-upper', 'traps-mid', 'traps-lower']);
    expectShared(['abs-upper', 'abs-lower']);
    expect(byId.get('obliques')!.groupId !== byId.get('abs-upper')!.groupId).toBe(true);
    expectShared(['calf-gastroc-med', 'calf-gastroc-lat', 'calf-soleus']);
  });
});
