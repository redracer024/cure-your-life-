// Owner-scoped, versioned, local-first storage for the BodySignal profile.
//
// One record per storage owner (hashed namespace, never a raw user id).
// Reads are tolerant: malformed data never throws and never blocks account
// deletion. A small v0 -> v1 migration path exists so an early schema bump
// does not force anyone through onboarding again.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import {
  createProfile,
  isValidProfile,
  resetPersonalizationInPlace,
  applyProfileUpdate,
  ownerKeyFor,
  FOCUS_AREA_IDS,
  ONBOARDING_GOAL_IDS,
  type BodySignalProfile,
  type CreateProfileInput,
} from './userProfile';

export const PROFILE_STORAGE_KEY = 'bodysignal-profile';
export const PROFILE_STORAGE_VERSION = 'v1';
export const PROFILE_STORAGE_SCHEMA_VERSION = 1;

export type ProfileStorageStatus = 'ok' | 'missing' | 'unavailable' | 'invalid-data' | 'write-failed';

export type ProfileLoadResult =
  | { status: 'ok'; profile: BodySignalProfile }
  | { status: 'missing' | 'unavailable' | 'invalid-data'; profile: null };

export type ProfileSaveResult =
  | { status: 'ok'; profile: BodySignalProfile }
  | { status: 'unavailable' | 'invalid-data' | 'write-failed'; profile: null };

interface ProfileEnvelope {
  schemaVersion: number;
  profile: BodySignalProfile;
}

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
  return getOwnerKey(PROFILE_STORAGE_KEY, PROFILE_STORAGE_VERSION, owner);
}

function readRaw(target: StorageLike, key: string): { status: 'ok'; value: unknown } | { status: 'missing' | 'unavailable' | 'invalid-data'; value?: undefined } {
  let raw: string | null;
  try {
    raw = target.getItem(key);
  } catch {
    return { status: 'unavailable' };
  }
  if (raw === null) return { status: 'missing' };
  try {
    return { status: 'ok', value: JSON.parse(raw) };
  } catch {
    return { status: 'invalid-data' };
  }
}

/**
 * Best-effort migration of a legacy v0 envelope (fields without the dedicated
 * preferences block). Fails closed: anything that does not clearly map onto
 * the v1 shape is reported as invalid-data, never guessed into existence.
 */
function migrateV0Envelope(value: unknown, ownerKey: string): BodySignalProfile | null {
  if (typeof value !== 'object' || value === null) return null;
  const envelope = value as Record<string, unknown>;
  if (envelope.schemaVersion !== 0) return null;
  const legacy = envelope.profile;
  if (typeof legacy !== 'object' || legacy === null) return null;
  const candidate = legacy as Record<string, unknown>;
  if (candidate.schemaVersion !== 0) return null;
  // Fail closed on fields that do not clearly map onto the v1 shape.
  if (candidate.preferredName !== undefined && typeof candidate.preferredName !== 'string') return null;
  const goalsOk = candidate.primaryGoals === undefined || (Array.isArray(candidate.primaryGoals) && candidate.primaryGoals.every((goal) => typeof goal === 'string' && (ONBOARDING_GOAL_IDS as readonly string[]).includes(goal)));
  const focusOk = candidate.currentFocus === undefined || (Array.isArray(candidate.currentFocus) && candidate.currentFocus.every((entry) => typeof entry === 'string' && (FOCUS_AREA_IDS as readonly string[]).includes(entry)));
  if (!goalsOk || !focusOk) return null;
  const migrated = createProfile(
    { kind: 'anonymous' },
    {
      preferredName: typeof candidate.preferredName === 'string' ? candidate.preferredName : undefined,
      primaryGoals: Array.isArray(candidate.primaryGoals) ? (candidate.primaryGoals as CreateProfileInput['primaryGoals']) : [],
      currentFocus: Array.isArray(candidate.currentFocus) ? (candidate.currentFocus as CreateProfileInput['currentFocus']) : [],
    },
  );
  if (!migrated) return null;
  return { ...migrated, ownerId: ownerKey };
}

function loadProfileFrom(target: StorageLike, owner: StorageOwner): ProfileLoadResult {
  const key = keyFor(owner);
  const raw = readRaw(target, key);
  if (raw.status === 'missing' || raw.status === 'unavailable') return { status: raw.status, profile: null };
  const value = raw.value as unknown;
  if (typeof value !== 'object' || value === null) {
    return { status: 'invalid-data', profile: null };
  }
  const envelope = value as Partial<ProfileEnvelope>;
  if (envelope.schemaVersion === PROFILE_STORAGE_SCHEMA_VERSION) {
    if (isValidProfile(envelope.profile) && envelope.profile.ownerId === keyFor(owner)) {
      return { status: 'ok', profile: envelope.profile };
    }
    return { status: 'invalid-data', profile: null };
  }
  if (envelope.schemaVersion === 0) {
    const migrated = migrateV0Envelope(value, keyFor(owner));
    return migrated ? { status: 'ok', profile: migrated } : { status: 'invalid-data', profile: null };
  }
  // Unknown future version: fail safe, never guess.
  return { status: 'invalid-data', profile: null };
}

export function loadProfile(owner: StorageOwner, storage?: StorageLike): ProfileLoadResult {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', profile: null };
  return loadProfileFrom(target, owner);
}

export function saveProfile(owner: StorageOwner, profile: BodySignalProfile, storage?: StorageLike): ProfileSaveResult {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', profile: null };
  if (!isValidProfile(profile) || profile.ownerId !== keyFor(owner)) {
    return { status: 'invalid-data', profile: null };
  }
  try {
    const envelope: ProfileEnvelope = { schemaVersion: PROFILE_STORAGE_SCHEMA_VERSION, profile };
    target.setItem(keyFor(owner), JSON.stringify(envelope));
    return { status: 'ok', profile };
  } catch {
    return { status: 'write-failed', profile: null };
  }
}

export function createAndSaveProfile(owner: StorageOwner, input: CreateProfileInput = {}, storage?: StorageLike): ProfileSaveResult {
  const profile = createProfile(owner, input);
  if (!profile) return { status: 'invalid-data', profile: null };
  return saveProfile(owner, profile, storage);
}

export type ProfileUpdateOutcome =
  | { status: 'ok'; profile: BodySignalProfile }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; profile: null; error?: string };

/** Read-modify-write update. Creates no profile implicitly. */
export function updateProfile(
  owner: StorageOwner,
  update: Parameters<typeof applyProfileUpdate>[1],
  storage?: StorageLike,
): ProfileUpdateOutcome {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', profile: null };
  const loaded = loadProfileFrom(target, owner);
  if (loaded.status !== 'ok') return { status: loaded.status, profile: null };
  const applied = applyProfileUpdate(loaded.profile, update);
  if (applied.ok === false) {
    return { status: 'invalid-data', profile: null, error: applied.error };
  }
  const saved = saveProfile(owner, applied.profile, storage);
  return saved.status === 'ok' ? { status: 'ok', profile: saved.profile } : { status: saved.status, profile: null, error: 'Profile could not be saved.' };
}

/**
 * Reset personalization (goals/focus/preferences/permissions) while keeping the
 * preferred name, onboarding completion marker, and all assessment snapshots.
 */
export function resetPersonalization(owner: StorageOwner, storage?: StorageLike): ProfileUpdateOutcome {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', profile: null };
  const loaded = loadProfileFrom(target, owner);
  if (loaded.status !== 'ok') return { status: loaded.status, profile: null };
  const reset = resetPersonalizationInPlace(loaded.profile);
  const saved = saveProfile(owner, reset, storage);
  return saved.status === 'ok' ? { status: 'ok', profile: saved.profile } : { status: saved.status, profile: null };
}

/** Whether this owner has ever saved a profile. Never creates one. */
export function hasProfile(owner: StorageOwner, storage?: StorageLike): boolean {
  const target = storageFor(storage);
  if (!target) return false;
  return loadProfileFrom(target, owner).status === 'ok';
}

/** Full removal for account deletion. Tolerates missing or malformed data. */
export function clearProfileData(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}

/** Hashed owner namespace for a profile owner (safe to show nowhere, log nowhere). */
export function profileOwnerKey(owner: StorageOwner): string {
  return ownerKeyFor(owner);
}
