// Owner-scoped storage for the v2 Home personalization (focus areas + entry).
//
// Deliberately a SEPARATE store from the v1 profile: the profile's schema and
// its strict validation are relied on by many existing suites, and Home layout
// is presentation state that should be able to evolve (and sync) on its own.
// A failing/slow network never blocks a read — `load` reads local storage only.
//
// The v1 profile keeps working untouched; this store is additive. When the v2
// focus areas are absent (existing users), Home falls back to the exact default
// order, which is the same order v1 produced with no personalization.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import {
  DEFAULT_HOME_PREFERENCES,
  HOME_LAYOUT_VERSION,
  createHomePreferences,
  isValidHomePreferences,
  normalizeHomePreferences,
  type HomeEntryId,
  type HomeFocusAreaId,
  type HomePreferences,
} from '../profile/homeLayout';

export const HOME_PREFERENCES_STORAGE_KEY = 'bodysignal-home-preferences';
export const HOME_PREFERENCES_STORAGE_VERSION = 'v1';
export const HOME_PREFERENCES_SCHEMA_VERSION = 1;

export interface HomePreferencesEnvelope {
  schemaVersion: typeof HOME_PREFERENCES_SCHEMA_VERSION;
  preferences: HomePreferences;
}

export type HomePreferencesResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function storageFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(HOME_PREFERENCES_STORAGE_KEY, HOME_PREFERENCES_STORAGE_VERSION, owner);
}

function read(owner: StorageOwner, storage?: StorageLike): HomePreferencesResult<HomePreferences> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  let raw: string | null;
  try {
    raw = target.getItem(keyFor(owner));
  } catch {
    return { status: 'unavailable', value: null };
  }
  if (raw === null) return { status: 'missing', value: null };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed) || parsed.schemaVersion !== HOME_PREFERENCES_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    // Tolerant field-level read: an unknown extra field never discards the record.
    return { status: 'ok', value: normalizeHomePreferences(parsed.preferences) };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

export function loadHomePreferences(owner: StorageOwner, storage?: StorageLike): HomePreferencesResult<HomePreferences> {
  return read(owner, storage);
}

export function saveHomePreferences(owner: StorageOwner, preferences: HomePreferences, storage?: StorageLike): HomePreferencesResult<HomePreferences> {
  if (!isValidHomePreferences(preferences)) return { status: 'invalid-data', value: null };
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const envelope: HomePreferencesEnvelope = { schemaVersion: HOME_PREFERENCES_SCHEMA_VERSION, preferences: { ...preferences, version: HOME_LAYOUT_VERSION } };
  try {
    target.setItem(keyFor(owner), JSON.stringify(envelope));
    return { status: 'ok', value: envelope.preferences };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

/**
 * Applies a setup/edit result. Rejects unknown ids rather than silently
 * dropping them, so a UI bug is visible instead of becoming bad data.
 */
export function applyHomePersonalization(
  owner: StorageOwner,
  input: { focusAreas: HomeFocusAreaId[]; preferredEntry: HomeEntryId },
  storage?: StorageLike,
  now: () => string = () => new Date().toISOString(),
): HomePreferencesResult<HomePreferences> {
  const preferences = createHomePreferences({ focusAreas: input.focusAreas, preferredEntry: input.preferredEntry }, now);
  if (preferences.focusAreas.length !== new Set(input.focusAreas).size) return { status: 'invalid-data', value: null };
  return saveHomePreferences(owner, preferences, storage);
}

/** What the UI should render. Missing/unreadable storage → the documented default. */
export function resolveHomePreferencesOrDefault(owner: StorageOwner | null, storage?: StorageLike): HomePreferences {
  if (!owner) return { ...DEFAULT_HOME_PREFERENCES, focusAreas: [] };
  const loaded = read(owner, storage);
  return loaded.status === 'ok' ? loaded.value : { ...DEFAULT_HOME_PREFERENCES, focusAreas: [] };
}

export function hasHomePreferences(owner: StorageOwner, storage?: StorageLike): boolean {
  return read(owner, storage).status === 'ok';
}

/** Account cleanup. Tolerates malformed data. */
export function clearHomePreferences(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
