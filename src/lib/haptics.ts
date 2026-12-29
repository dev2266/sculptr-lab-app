import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let tempoIntensity = 1;

/**
 * Haptic feedback utility for Growth Logbook.
 * Uses Capacitor Haptics for native Android/iOS feedback.
 */
export const haptics = {
  /**
   * Light tap for single increments or subtle feedback.
   */
  light: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate(10);
    }
  },

  /**
   * Immediate 10ms vibration pulse on set completion, guarded by feature detection.
   */
  doneTick: () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // ignore unsupported browser vibration errors
      }
    }
  },

  /**
   * Medium thud for successful actions or reaching targets.
   */
  medium: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate(25);
    }
  },

  /**
   * Heavy impact for errors or critical warnings.
   */
  heavy: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate([40, 20, 40]);
    }
  },

  /**
   * Success pattern: two quick pulses.
   */
  success: async () => {
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate([15, 30, 15]);
    }
  },

  /**
   * Warning pattern: three quick pulses.
   */
  warning: async () => {
    try {
      await Haptics.notification({ type: NotificationType.Warning });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate([20, 40, 20, 40, 20]);
    }
  },

  /**
   * Tick for concentric (ascent) phase.
   */
  tick: async () => {
    try {
      const style = tempoIntensity === 1 ? ImpactStyle.Light : ImpactStyle.Medium;
      await Haptics.impact({ style });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate(5 * tempoIntensity);
    }
  },

  /**
   * Heavy Click for eccentric (descent) phase.
   */
  heavyClick: async () => {
    try {
      const style = tempoIntensity === 3 ? ImpactStyle.Heavy : ImpactStyle.Medium;
      await Haptics.impact({ style });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate(40 * (tempoIntensity / 2));
    }
  },

  /**
   * Pulse for eccentric (descent) phase.
   */
  pulse: async () => {
    try {
      await Haptics.vibrate({ duration: 50 * (tempoIntensity / 2) });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate(50 * (tempoIntensity / 2));
    }
  },

  /**
   * Sharp tap for concentric (ascent) phase.
   */
  sharpTap: async () => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (e) {
      if ('vibrate' in navigator) navigator.vibrate(5);
    }
  },

  /**
   * Set the tempo signature intensity.
   */
  setTempoSignature: (intensity: number) => {
    tempoIntensity = intensity;
    console.log(`Setting tempo signature intensity to ${intensity}`);
  }
};

export type TempoCode = '2-0-1-0' | '3-1-1-0' | '4-1-1-0';

export const TEMPO_OPTIONS: { code: TempoCode; level: 1 | 2 | 3; label: string }[] = [
  { code: '2-0-1-0', level: 1, label: 'Standard' },
  { code: '3-1-1-0', level: 2, label: 'Controlled' },
  { code: '4-1-1-0', level: 3, label: 'Slow eccentric' },
];

export const EXERCISE_TEMPO_STORAGE_KEY = 'sculptr_exercise_tempo_prefs';

export function tempoCodeFromLevel(level?: number): TempoCode {
  if (level === 2) return '3-1-1-0';
  if (level === 3) return '4-1-1-0';
  return '2-0-1-0';
}

export function levelFromTempoCode(code: TempoCode): 1 | 2 | 3 {
  if (code === '3-1-1-0') return 2;
  if (code === '4-1-1-0') return 3;
  return 1;
}

export function readExerciseTempoMap(): Record<string, TempoCode> {
  try {
    const raw = localStorage.getItem(EXERCISE_TEMPO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getExerciseTempo(exerciseId: string, fallbackLevel?: number): TempoCode {
  const map = readExerciseTempoMap();
  const saved = map[exerciseId];
  if (saved === '2-0-1-0' || saved === '3-1-1-0' || saved === '4-1-1-0') {
    return saved;
  }
  return tempoCodeFromLevel(fallbackLevel);
}

export function setExerciseTempo(exerciseId: string, code: TempoCode): Record<string, TempoCode> {
  const next = { ...readExerciseTempoMap(), [exerciseId]: code };
  try {
    localStorage.setItem(EXERCISE_TEMPO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  haptics.setTempoSignature(levelFromTempoCode(code));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sculptr-tempo-changed', { detail: { exerciseId, code } }));
  }
  return next;
}

