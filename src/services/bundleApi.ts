import type { BundleConfig, SavedSystem } from '@shared/types';
import fallbackBundleData from '../../server/data/bundleData.json';
import { parseSavedSystem } from '../utils/savedSystem';

const SESSION_ID_KEY = 'bundle_session_id';
const SAVED_SYSTEM_KEY = 'bundle_saved_system';
/** Pre-v1 key that stored only a quantities map. Migrated on read. */
const LEGACY_QUANTITIES_KEY = 'bundle_saved_quantities';

export function getOrCreateSessionId(): string {
  try {
    const existing = window.localStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;

    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem(SESSION_ID_KEY, generated);
    return generated;
  } catch {
    return 'default-session';
  }
}

/** Reads the locally saved system (source of truth for persistence). */
export function loadLocalSystem(): SavedSystem | null {
  try {
    const raw = window.localStorage.getItem(SAVED_SYSTEM_KEY);
    if (raw) return parseSavedSystem(JSON.parse(raw));

    const legacyRaw = window.localStorage.getItem(LEGACY_QUANTITIES_KEY);
    if (legacyRaw) {
      return parseSavedSystem({ quantities: JSON.parse(legacyRaw) });
    }
    return null;
  } catch {
    return null;
  }
}

/** Writes the system to localStorage. Returns false if storage is unavailable. */
export function saveLocalSystem(system: SavedSystem): boolean {
  try {
    window.localStorage.setItem(SAVED_SYSTEM_KEY, JSON.stringify(system));
    window.localStorage.removeItem(LEGACY_QUANTITIES_KEY);
    return true;
  } catch {
    return false;
  }
}

export async function fetchBundleConfig(): Promise<BundleConfig> {
  try {
    const res = await fetch('/api/bundle');
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as BundleConfig;
  } catch (err) {
    console.warn('Falling back to local bundleData.json:', err);
    return fallbackBundleData as BundleConfig;
  }
}

/** Optional backend copy (bonus). Any failure resolves to null. */
export async function fetchRemoteSystem(sessionId: string): Promise<SavedSystem | null> {
  try {
    const res = await fetch(`/api/saved-systems/${encodeURIComponent(sessionId)}`);
    if (!res.ok) return null;
    return parseSavedSystem(await res.json());
  } catch {
    return null;
  }
}

export async function persistRemoteSystem(
  sessionId: string,
  system: SavedSystem
): Promise<void> {
  const res = await fetch(`/api/saved-systems/${encodeURIComponent(sessionId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(system),
  });
  if (!res.ok) {
    throw new Error(`Failed to save system (HTTP ${res.status})`);
  }
}
