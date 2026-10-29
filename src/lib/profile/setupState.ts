// Account-level setup completion.
//
// WHY THIS EXISTS
// Home personalization syncs to the account, but the v1 onboarding record is
// device-local. That produced a contradictory second device: Home already
// reordered around the person's choices while Home also offered "Set up
// BodySignal". This store carries the ONE fact the offer depends on — has this
// person already been through setup, or deliberately skipped it — without
// syncing the whole profile.
//
// WHAT IT IS NOT
//   * not a profile. Preferred name, goals, focus and permissions stay
//     device-local (see docs/BodySignal-cross-device-state.md).
//   * not onboarding state. Onboarding can be restarted to edit answers; that
//     must never make a person look brand-new.
//
// SETUP IS TERMINAL FOR THE OFFER, NOT FOR EDITING
//   completed or skipped  → the intrusive first-run offer never returns.
//   not-started           → Home may still offer setup.
// "Reset personalization" and "Personalize Home" write profile/Home preferences
// only; they deliberately never touch this record.
//
// `updatedAt` is the sync ordering column. A remote record that is strictly
// newer wins; a device with no local record always adopts a settled remote
// record instead of claiming the account is new.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const SETUP_STATE_STORAGE_KEY = 'bodysignal-setup-state';
export const SETUP_STATE_STORAGE_VERSION = 'v1';
export const SETUP_STATE_SCHEMA_VERSION = 1;
/** Version of the setup contract itself, independent of the storage envelope. */
export const SETUP_STATE_VERSION = 1;

export type SetupStatus = 'not-started' | 'completed' | 'skipped';

export interface SetupState {
  schemaVersion: typeof SETUP_STATE_SCHEMA_VERSION;
  version: number;
  status: SetupStatus;
  completedAt?: string;
  skippedAt?: string;
  /** Latest meaningful change to setup status; the cross-device ordering key. */
  updatedAt: string;
}

export type SetupStateResult =
  | { status: 'ok'; value: SetupState }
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
  return getOwnerKey(SETUP_STATE_STORAGE_KEY, SETUP_STATE_STORAGE_VERSION, owner);
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function validStatus(value: unknown): value is SetupStatus {
  return value === 'not-started' || value === 'completed' || value === 'skipped';
}

export function isValidSetupState(value: unknown): value is SetupState {
  if (!isObject(value)) return false;
  if (value.schemaVersion !== SETUP_STATE_SCHEMA_VERSION) return false;
  if (typeof value.version !== 'number' || !Number.isInteger(value.version) || value.version < 1) return false;
  if (!validStatus(value.status)) return false;
  if (!validIso(value.updatedAt)) return false;
  if (value.completedAt !== undefined && !validIso(value.completedAt)) return false;
  if (value.skippedAt !== undefined && !validIso(value.skippedAt)) return false;
  return true;
}

/** The documented "no setup yet" record. Used only when nothing is stored. */
export function emptySetupState(now: () => string = () => new Date().toISOString()): SetupState {
  return {
    schemaVersion: SETUP_STATE_SCHEMA_VERSION,
    version: SETUP_STATE_VERSION,
    status: 'not-started',
    updatedAt: now(),
  };
}

export function isSetupSettled(state: SetupState | null | undefined): boolean {
  return state?.status === 'completed' || state?.status === 'skipped';
}

export function loadSetupState(owner: StorageOwner, storage?: StorageLike): SetupStateResult {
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
    if (!isValidSetupState(parsed)) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: parsed };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

export function saveSetupState(owner: StorageOwner, state: SetupState, storage?: StorageLike): SetupStateResult {
  if (!isValidSetupState(state)) return { status: 'invalid-data', value: null };
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const next: SetupState = { ...state, schemaVersion: SETUP_STATE_SCHEMA_VERSION };
  try {
    target.setItem(keyFor(owner), JSON.stringify(next));
    return { status: 'ok', value: next };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

/**
 * Records a finished setup. An earlier `completedAt` is preserved so a person
 * who edits their answers later does not make other devices look out of date;
 * only `updatedAt` moves.
 */
export function markSetupCompleted(
  owner: StorageOwner,
  storage?: StorageLike,
  now: () => string = () => new Date().toISOString(),
): SetupStateResult {
  const at = now();
  const loaded = loadSetupState(owner, storage);
  const existing = loaded.status === 'ok' ? loaded.value : null;
  return saveSetupState(owner, {
    schemaVersion: SETUP_STATE_SCHEMA_VERSION,
    version: SETUP_STATE_VERSION,
    status: 'completed',
    completedAt: existing?.completedAt ?? at,
    updatedAt: at,
  }, storage);
}

/**
 * Records a deliberate skip ("Skip for now" / "Not now"). A skip is not a
 * failure and must not be re-offered as first-run setup on this or any other
 * device.
 */
export function markSetupSkipped(
  owner: StorageOwner,
  storage?: StorageLike,
  now: () => string = () => new Date().toISOString(),
): SetupStateResult {
  const at = now();
  const loaded = loadSetupState(owner, storage);
  const existing = loaded.status === 'ok' ? loaded.value : null;
  return saveSetupState(owner, {
    schemaVersion: SETUP_STATE_SCHEMA_VERSION,
    version: SETUP_STATE_VERSION,
    status: 'skipped',
    skippedAt: existing?.skippedAt ?? at,
    updatedAt: at,
  }, storage);
}

/** Account cleanup. Tolerates missing or malformed data. */
export function clearSetupState(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}

export function setupStateKey(owner: StorageOwner): string {
  return keyFor(owner);
}
