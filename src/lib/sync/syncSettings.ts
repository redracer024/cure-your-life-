// Per-account, per-device sync settings.
//
// The one thing a person controls here is whether their recent/continue
// activity (which can reveal sensitive subjects) is synced to their other
// devices. That switch is deliberately stored LOCALLY for the signed-in
// account and is never uploaded: a remote row must not be able to turn
// recent-activity sync back on for someone who turned it off on this device.
// (Same reasoning as the master personalization switch in `homeLayout`.)
//
// `pendingRemoteClearAt` is not a setting a person sees. It records that a
// "Clear synced activity" request cleared local state but could not reach the
// server yet, so the next sync must retry the remote delete BEFORE pulling.
// Without it, an offline clear would look successful and then resurrect the
// cleared rows from the account on the next successful sync.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const SYNC_SETTINGS_STORAGE_KEY = 'bodysignal-sync-settings';
export const SYNC_SETTINGS_STORAGE_VERSION = 'v1';
export const SYNC_SETTINGS_SCHEMA_VERSION = 1;

export interface SyncSettings {
  schemaVersion: typeof SYNC_SETTINGS_SCHEMA_VERSION;
  /** Off means: stop pulling/pushing recent content and never resurrect it. */
  recentActivitySyncEnabled: boolean;
  /** ISO timestamp of a local clear whose remote delete has not landed yet. */
  pendingRemoteClearAt: string | null;
}

export const DEFAULT_SYNC_SETTINGS: SyncSettings = {
  schemaVersion: SYNC_SETTINGS_SCHEMA_VERSION,
  // Signed-in continuity is the product default: BodySignal is meant to feel
  // like the same app on every device. The switch is visible in My BodySignal
  // and turning it off stops future recent-activity sync immediately.
  recentActivitySyncEnabled: true,
  pendingRemoteClearAt: null,
};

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

export function syncSettingsKey(owner: StorageOwner): string {
  return getOwnerKey(SYNC_SETTINGS_STORAGE_KEY, SYNC_SETTINGS_STORAGE_VERSION, owner);
}

/** Tolerant read: unreadable/absent settings fall back to the documented default. */
export function loadSyncSettings(owner: StorageOwner | null, storage?: StorageLike): SyncSettings {
  if (!owner) return { ...DEFAULT_SYNC_SETTINGS };
  const target = storageFor(storage);
  if (!target) return { ...DEFAULT_SYNC_SETTINGS };
  let raw: string | null;
  try {
    raw = target.getItem(syncSettingsKey(owner));
  } catch {
    return { ...DEFAULT_SYNC_SETTINGS };
  }
  if (raw === null) return { ...DEFAULT_SYNC_SETTINGS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed) || parsed.schemaVersion !== SYNC_SETTINGS_SCHEMA_VERSION) return { ...DEFAULT_SYNC_SETTINGS };
    const pending = typeof parsed.pendingRemoteClearAt === 'string' && Number.isFinite(Date.parse(parsed.pendingRemoteClearAt))
      ? parsed.pendingRemoteClearAt
      : null;
    return {
      schemaVersion: SYNC_SETTINGS_SCHEMA_VERSION,
      recentActivitySyncEnabled: typeof parsed.recentActivitySyncEnabled === 'boolean'
        ? parsed.recentActivitySyncEnabled
        : DEFAULT_SYNC_SETTINGS.recentActivitySyncEnabled,
      pendingRemoteClearAt: pending,
    };
  } catch {
    return { ...DEFAULT_SYNC_SETTINGS };
  }
}

export function saveSyncSettings(owner: StorageOwner, settings: SyncSettings, storage?: StorageLike): boolean {
  const target = storageFor(storage);
  if (!target) return false;
  try {
    target.setItem(syncSettingsKey(owner), JSON.stringify({ ...settings, schemaVersion: SYNC_SETTINGS_SCHEMA_VERSION }));
    return true;
  } catch {
    return false;
  }
}

export function setRecentActivitySync(
  owner: StorageOwner,
  enabled: boolean,
  storage?: StorageLike,
): SyncSettings {
  const next: SyncSettings = { ...loadSyncSettings(owner, storage), recentActivitySyncEnabled: enabled };
  saveSyncSettings(owner, next, storage);
  return next;
}

export function markRemoteClearPending(owner: StorageOwner, at: string, storage?: StorageLike): SyncSettings {
  const next: SyncSettings = { ...loadSyncSettings(owner, storage), pendingRemoteClearAt: at };
  saveSyncSettings(owner, next, storage);
  return next;
}

export function clearRemoteClearPending(owner: StorageOwner, storage?: StorageLike): SyncSettings {
  const next: SyncSettings = { ...loadSyncSettings(owner, storage), pendingRemoteClearAt: null };
  saveSyncSettings(owner, next, storage);
  return next;
}
