import React, { ComponentType } from 'react';

export function isChunkLoadError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; message?: string };
  if (err.name === 'ChunkLoadError') return true;
  const msg = String(err.message || '');
  return /loading chunk|loading css chunk|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload css/i.test(msg);
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CHUNK_RELOAD_KEY = 'sculptr_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

function tryOneTimeChunkReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastReloadRaw = window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
    const lastReload = lastReloadRaw ? Number(lastReloadRaw) : 0;
    const now = Date.now();
    if (Number.isFinite(lastReload) && now - lastReload < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2,
  retryDelays: number[] = [400, 1000]
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const mod = await factory();
        try {
          window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        } catch {
          // ignore storage errors
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          const waitMs = retryDelays[attempt] ?? 600;
          await delay(waitMs);
          continue;
        }
      }
    }

    if (isChunkLoadError(lastError) && tryOneTimeChunkReload()) {
      // Allow a brief window for reload; fall back to ErrorBoundary if blocked by an iframe.
      return new Promise<{ default: T }>((_, reject) => {
        window.setTimeout(() => reject(lastError), 2500);
      });
    }

    throw lastError;
  });
}
