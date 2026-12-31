export type AppTabId =
  | 'protocol'
  | 'training'
  | 'progress'
  | 'library'
  | 'foundation'
  | 'history'
  | 'hall-of-fame';

export interface ParsedHashRoute {
  tab: AppTabId;
  exerciseId: string | null;
  settingsOpen: boolean;
  isCanonical: boolean;
}

const HASH_TO_TAB: Record<string, AppTabId> = {
  home: 'protocol',
  train: 'training',
  progress: 'progress',
  library: 'library',
  body: 'foundation',
  logs: 'history',
  vault: 'hall-of-fame',
};

const TAB_TO_HASH: Record<AppTabId, string> = {
  protocol: '#/home',
  training: '#/train',
  progress: '#/progress',
  library: '#/library',
  foundation: '#/body',
  history: '#/logs',
  'hall-of-fame': '#/vault',
};

export const VALID_TAB_IDS = new Set<string>(Object.keys(TAB_TO_HASH));

export function isValidTabId(value: string): value is AppTabId {
  return VALID_TAB_IDS.has(value);
}

export function parseHashRoute(rawHash: string): ParsedHashRoute {
  const cleaned = (rawHash || '').trim();
  if (!cleaned || cleaned === '#' || cleaned === '#/') {
    return { tab: 'protocol', exerciseId: null, settingsOpen: false, isCanonical: false };
  }

  const normalizedPath = cleaned
    .replace(/^#/, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');

  if (!normalizedPath) {
    return { tab: 'protocol', exerciseId: null, settingsOpen: false, isCanonical: false };
  }

  const [head, ...rest] = normalizedPath.split('/');
  const routeKey = head.toLowerCase();

  if (routeKey === 'settings' && rest.length === 0) {
    return { tab: 'protocol', exerciseId: null, settingsOpen: true, isCanonical: true };
  }

  if (routeKey === 'exercise' && rest.length >= 1) {
    const rawId = rest.join('/');
    let decodedId = rawId;
    try {
      decodedId = decodeURIComponent(rawId);
    } catch {
      decodedId = rawId;
    }
    if (decodedId.trim()) {
      return {
        tab: 'library',
        exerciseId: decodedId.trim(),
        settingsOpen: false,
        isCanonical: true,
      };
    }
  }

  if (rest.length === 0 && routeKey in HASH_TO_TAB) {
    return {
      tab: HASH_TO_TAB[routeKey],
      exerciseId: null,
      settingsOpen: false,
      isCanonical: true,
    };
  }

  return { tab: 'protocol', exerciseId: null, settingsOpen: false, isCanonical: false };
}

export function buildHashForState(options: {
  tab: string;
  exerciseId?: string | null;
  settingsOpen?: boolean;
}): string {
  if (options.settingsOpen) {
    return '#/settings';
  }
  if (options.tab === 'library' && options.exerciseId) {
    return `#/exercise/${encodeURIComponent(options.exerciseId)}`;
  }
  if (isValidTabId(options.tab)) {
    return TAB_TO_HASH[options.tab];
  }
  return '#/home';
}

export function syncWindowHash(nextHash: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const formatted = nextHash.startsWith('#') ? nextHash : `#${nextHash}`;
  if (window.location.hash === formatted) return;
  try {
    if (replace) {
      window.history.replaceState(null, '', formatted);
    } else {
      window.history.pushState(null, '', formatted);
    }
  } catch {
    window.location.hash = formatted;
  }
}
