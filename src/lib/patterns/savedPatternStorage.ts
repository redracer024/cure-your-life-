// Saved patterns — owner-scoped, versioned, local-only.
//
// Only EXPLICIT user action writes here ("Save to My BodySignal" / "This feels
// like me"). Opening or reading a pattern never writes anything: no inferred
// identity, no diagnosis. A note is stored only when the person typed and
// saved one.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const SAVED_PATTERN_STORAGE_KEY = 'bodysignal-saved-patterns';
export const SAVED_PATTERN_STORAGE_VERSION = 'v1';
export const SAVED_PATTERN_STORAGE_SCHEMA_VERSION = 1;
export const SAVED_PATTERN_LIMIT = 50;
export const SAVED_PATTERN_NOTE_MAX_LENGTH = 400;

export interface SavedPatternRecord {
  id: string;
  /** Canonical Pattern Dynamics pattern id. */
  patternId: string;
  /** Opaque owner namespace. Never rendered. */
  ownerId: string;
  savedAt: string;
  note?: string;
}

export interface SavedPatternStore {
  schemaVersion: typeof SAVED_PATTERN_STORAGE_SCHEMA_VERSION;
  saved: SavedPatternRecord[];
}

export type SavedPatternStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const PATTERN_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ENTRY_ID_RE = /^psp_[a-zA-Z0-9_-]{6,90}$/;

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
  return getOwnerKey(SAVED_PATTERN_STORAGE_KEY, SAVED_PATTERN_STORAGE_VERSION, owner);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `psp_${crypto.randomUUID()}`;
  return `psp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function isSavedRecord(value: unknown, ownerKey: string): value is SavedPatternRecord {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !ENTRY_ID_RE.test(value.id)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (typeof value.patternId !== 'string' || !PATTERN_ID_RE.test(value.patternId)) return false;
  if (!validIso(value.savedAt)) return false;
  if (value.note !== undefined && (typeof value.note !== 'string' || value.note.length > SAVED_PATTERN_NOTE_MAX_LENGTH)) return false;
  return true;
}

function read(owner: StorageOwner, storage?: StorageLike): SavedPatternStorageResult<SavedPatternStore> {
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
    if (!isObject(parsed) || parsed.schemaVersion !== SAVED_PATTERN_STORAGE_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(parsed.saved) || !parsed.saved.every((entry) => isSavedRecord(entry, keyFor(owner)))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: parsed as unknown as SavedPatternStore };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function readOrEmpty(owner: StorageOwner, storage?: StorageLike): SavedPatternStorageResult<SavedPatternStore> {
  const loaded = read(owner, storage);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: { schemaVersion: SAVED_PATTERN_STORAGE_SCHEMA_VERSION, saved: [] } };
  return loaded;
}

function write(owner: StorageOwner, store: SavedPatternStore, storage?: StorageLike): SavedPatternStorageResult<SavedPatternStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ ...store, schemaVersion: SAVED_PATTERN_STORAGE_SCHEMA_VERSION } satisfies SavedPatternStore));
    return { status: 'ok', value: store };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

/** Explicit save. Idempotent: saving twice keeps the original timestamp. */
export function savePattern(owner: StorageOwner, patternId: string, note?: string, storage?: StorageLike): SavedPatternStorageResult<SavedPatternRecord> {
  if (!PATTERN_ID_RE.test(patternId)) return { status: 'invalid-data', value: null };
  const cleanedNote = note?.replace(/\s+$/g, '').trim();
  if (cleanedNote !== undefined && cleanedNote.length > SAVED_PATTERN_NOTE_MAX_LENGTH) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const existing = loaded.value.saved.find((entry) => entry.patternId === patternId);
  if (existing) return { status: 'ok', value: existing };
  const record: SavedPatternRecord = {
    id: makeId(),
    patternId,
    ownerId: keyFor(owner),
    savedAt: new Date().toISOString(),
    ...(cleanedNote ? { note: cleanedNote } : {}),
  };
  if (!isSavedRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(owner, { ...loaded.value, saved: [record, ...loaded.value.saved].slice(0, SAVED_PATTERN_LIMIT) }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function listSavedPatterns(owner: StorageOwner, storage?: StorageLike): SavedPatternStorageResult<SavedPatternRecord[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value.saved].sort((a, b) => b.savedAt.localeCompare(a.savedAt)) };
}

export function isPatternSaved(owner: StorageOwner, patternId: string, storage?: StorageLike): boolean {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return false;
  return loaded.value.saved.some((entry) => entry.patternId === patternId);
}

export function unsavePattern(owner: StorageOwner, patternId: string, storage?: StorageLike): SavedPatternStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.saved.some((entry) => entry.patternId === patternId)) return { status: 'missing', value: null };
  const saved = write(owner, { ...loaded.value, saved: loaded.value.saved.filter((entry) => entry.patternId !== patternId) }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

/** Account cleanup: removes the whole owner namespace. Tolerates malformed data. */
export function clearSavedPatternData(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
