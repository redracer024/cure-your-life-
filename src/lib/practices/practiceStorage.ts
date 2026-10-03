// Practice storage — owner-scoped, versioned, local-only.
//
// Stores three lightweight lists for guided practices:
//   - favorites: practices the person explicitly saved (no completion required)
//   - history:   practiceId, ownerId, startedAt, completedAt?, durationUsed?
//   - reflections: the optional after-practice self-report, ONLY when the person
//     explicitly chose "Save this reflection"
//
// Boundaries held here:
//  - nothing is written without an explicit user action
//  - no private reflection text is ever stored implicitly
//  - history never stores reflection answers, and reflections never store
//    free text unless the person typed and saved it
//  - malformed data fails safely and never blocks account-deletion cleanup
//
// Ownership is encoded in the storage key namespace only (see ownerScopedStorage).

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const PRACTICE_STORAGE_KEY = 'bodysignal-guided-practices';
export const PRACTICE_STORAGE_VERSION = 'v1';
export const PRACTICE_SCHEMA_VERSION = 1;

export const PRACTICE_HISTORY_LIMIT = 40;
export const PRACTICE_REFLECTION_NOTE_MAX_LENGTH = 400;

export const PRACTICE_HISTORY_MODES = ['read', 'guided'] as const;
export type PracticeHistoryMode = (typeof PRACTICE_HISTORY_MODES)[number];

/** The optional after-practice check. Self-report only, never a measurement. */
export const PRACTICE_REFLECTION_RESPONSES = [
  'a-little-calmer',
  'more-clear',
  'about-the-same',
  'more-activated',
  'not-sure',
] as const;
export type PracticeReflectionResponse = (typeof PRACTICE_REFLECTION_RESPONSES)[number];

export const PRACTICE_REFLECTION_RESPONSE_LABELS: Record<PracticeReflectionResponse, string> = {
  'a-little-calmer': 'A little calmer',
  'more-clear': 'More clear',
  'about-the-same': 'About the same',
  'more-activated': 'More activated',
  'not-sure': 'Not sure',
};

export interface PracticeFavorite {
  practiceId: string;
  /** Opaque owner namespace. Never rendered. */
  ownerId: string;
  createdAt: string;
}

export interface PracticeHistoryEntry {
  id: string;
  practiceId: string;
  ownerId: string;
  startedAt: string;
  /** Set only when the person actually reached the end. Never required. */
  completedAt?: string;
  /** Rough seconds spent, if the session recorded it. */
  durationUsed?: number;
  mode?: PracticeHistoryMode;
}

export interface PracticeReflection {
  id: string;
  practiceId: string;
  ownerId: string;
  createdAt: string;
  response: PracticeReflectionResponse;
  note?: string;
}

export interface PracticeStore {
  schemaVersion: typeof PRACTICE_SCHEMA_VERSION;
  favorites: PracticeFavorite[];
  history: PracticeHistoryEntry[];
  reflections: PracticeReflection[];
}

export type PracticeStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const ID_RE = /^practice-[a-z0-9-]{3,80}$/;
const ENTRY_ID_RE = /^phist_[a-zA-Z0-9_-]{6,90}$/;
const REFLECTION_ID_RE = /^prefl_[a-zA-Z0-9_-]{6,90}$/;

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
  return getOwnerKey(PRACTICE_STORAGE_KEY, PRACTICE_STORAGE_VERSION, owner);
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isFavorite(value: unknown, ownerKey: string): value is PracticeFavorite {
  if (!isObject(value)) return false;
  return (
    value.ownerId === ownerKey &&
    typeof value.practiceId === 'string' &&
    ID_RE.test(value.practiceId) &&
    validIso(value.createdAt)
  );
}

function isHistoryEntry(value: unknown, ownerKey: string): value is PracticeHistoryEntry {
  if (!isObject(value)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (typeof value.id !== 'string' || !ENTRY_ID_RE.test(value.id)) return false;
  if (typeof value.practiceId !== 'string' || !ID_RE.test(value.practiceId)) return false;
  if (!validIso(value.startedAt)) return false;
  if (value.completedAt !== undefined && !validIso(value.completedAt)) return false;
  if (value.durationUsed !== undefined && (typeof value.durationUsed !== 'number' || !Number.isFinite(value.durationUsed) || value.durationUsed < 0)) return false;
  if (value.mode !== undefined && !(PRACTICE_HISTORY_MODES as readonly string[]).includes(value.mode as string)) return false;
  return true;
}

function isReflection(value: unknown, ownerKey: string): value is PracticeReflection {
  if (!isObject(value)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (typeof value.id !== 'string' || !REFLECTION_ID_RE.test(value.id)) return false;
  if (typeof value.practiceId !== 'string' || !ID_RE.test(value.practiceId)) return false;
  if (!validIso(value.createdAt)) return false;
  if (!(PRACTICE_REFLECTION_RESPONSES as readonly string[]).includes(value.response as string)) return false;
  if (value.note !== undefined && (typeof value.note !== 'string' || value.note.length > PRACTICE_REFLECTION_NOTE_MAX_LENGTH)) return false;
  return true;
}

function emptyStore(): PracticeStore {
  return { schemaVersion: PRACTICE_SCHEMA_VERSION, favorites: [], history: [], reflections: [] };
}

function read(owner: StorageOwner, storage?: StorageLike): PracticeStorageResult<PracticeStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const key = keyFor(owner);
  let raw: string | null;
  try {
    raw = target.getItem(key);
  } catch {
    return { status: 'unavailable', value: null };
  }
  if (raw === null) return { status: 'missing', value: null };
  try {
    const value: unknown = JSON.parse(raw);
    if (!isObject(value) || value.schemaVersion !== PRACTICE_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(value.favorites) || !value.favorites.every((entry) => isFavorite(entry, key))) return { status: 'invalid-data', value: null };
    if (!Array.isArray(value.history) || !value.history.every((entry) => isHistoryEntry(entry, key))) return { status: 'invalid-data', value: null };
    if (!Array.isArray(value.reflections) || !value.reflections.every((entry) => isReflection(entry, key))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: value as unknown as PracticeStore };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

/** Read a store, treating missing as an empty store so callers can append safely. */
function readOrEmpty(owner: StorageOwner, storage?: StorageLike): PracticeStorageResult<PracticeStore> {
  const loaded = read(owner, storage);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: emptyStore() };
  return loaded;
}

function write(owner: StorageOwner, store: PracticeStore, storage?: StorageLike): PracticeStorageResult<PracticeStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ ...store, schemaVersion: PRACTICE_SCHEMA_VERSION } satisfies PracticeStore));
    return { status: 'ok', value: store };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `${prefix}_${crypto.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

export function listPracticeFavorites(owner: StorageOwner, storage?: StorageLike): PracticeStorageResult<PracticeFavorite[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value.favorites].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
}

export function isPracticeFavorite(owner: StorageOwner, practiceId: string, storage?: StorageLike): boolean {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return false;
  return loaded.value.favorites.some((favorite) => favorite.practiceId === practiceId);
}

/** Idempotent: favoriting twice keeps the original timestamp. */
export function addPracticeFavorite(owner: StorageOwner, practiceId: string, storage?: StorageLike): PracticeStorageResult<PracticeFavorite> {
  if (!ID_RE.test(practiceId)) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const existing = loaded.value.favorites.find((favorite) => favorite.practiceId === practiceId);
  if (existing) return { status: 'ok', value: existing };
  const favorite: PracticeFavorite = { practiceId, ownerId: keyFor(owner), createdAt: new Date().toISOString() };
  const saved = write(owner, { ...loaded.value, favorites: [favorite, ...loaded.value.favorites] }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: favorite } : { status: saved.status, value: null };
}

export function removePracticeFavorite(owner: StorageOwner, practiceId: string, storage?: StorageLike): PracticeStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.favorites.some((favorite) => favorite.practiceId === practiceId)) return { status: 'missing', value: null };
  const saved = write(owner, { ...loaded.value, favorites: loaded.value.favorites.filter((favorite) => favorite.practiceId !== practiceId) }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

/** Toggle and report the resulting state. */
export function togglePracticeFavorite(owner: StorageOwner, practiceId: string, storage?: StorageLike): { status: 'ok' | 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; favorited: boolean } {
  if (isPracticeFavorite(owner, practiceId, storage)) {
    const result = removePracticeFavorite(owner, practiceId, storage);
    return { status: result.status === 'ok' || result.status === 'missing' ? 'ok' : result.status, favorited: false };
  }
  const result = addPracticeFavorite(owner, practiceId, storage);
  return { status: result.status, favorited: result.status === 'ok' };
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

export function listPracticeHistory(owner: StorageOwner, storage?: StorageLike): PracticeStorageResult<PracticeHistoryEntry[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value.history].sort((a, b) => b.startedAt.localeCompare(a.startedAt)) };
}

export interface StartPracticeHistoryInput {
  practiceId: string;
  mode?: PracticeHistoryMode;
  startedAt?: string;
}

/** Records that a practice was opened. Completion is optional and recorded later. */
export function startPracticeHistory(owner: StorageOwner, input: StartPracticeHistoryInput, storage?: StorageLike): PracticeStorageResult<PracticeHistoryEntry> {
  if (!ID_RE.test(input.practiceId)) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const entry: PracticeHistoryEntry = {
    id: makeId('phist'),
    practiceId: input.practiceId,
    ownerId: keyFor(owner),
    startedAt: input.startedAt ?? new Date().toISOString(),
    ...(input.mode ? { mode: input.mode } : {}),
  };
  if (!isHistoryEntry(entry, keyFor(owner))) return { status: 'invalid-data', value: null };
  const history = [entry, ...loaded.value.history].slice(0, PRACTICE_HISTORY_LIMIT);
  const saved = write(owner, { ...loaded.value, history }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: entry } : { status: saved.status, value: null };
}

/** Optional: mark a session completed. Never required for a practice to "count". */
export function completePracticeHistory(
  owner: StorageOwner,
  entryId: string,
  options: { durationUsed?: number } = {},
  storage?: StorageLike,
): PracticeStorageResult<PracticeHistoryEntry> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.history.find((entry) => entry.id === entryId);
  if (!current) return { status: 'missing', value: null };
  const updated: PracticeHistoryEntry = {
    ...current,
    completedAt: current.completedAt ?? new Date().toISOString(),
    ...(options.durationUsed !== undefined && Number.isFinite(options.durationUsed) && options.durationUsed >= 0 ? { durationUsed: Math.round(options.durationUsed) } : {}),
  };
  if (!isHistoryEntry(updated, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(owner, { ...loaded.value, history: loaded.value.history.map((entry) => (entry.id === entryId ? updated : entry)) }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: updated } : { status: saved.status, value: null };
}

export function clearPracticeHistory(owner: StorageOwner, storage?: StorageLike): PracticeStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const saved = write(owner, { ...loaded.value, history: [] }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

// ---------------------------------------------------------------------------
// Saved after-practice reflections
// ---------------------------------------------------------------------------

export function listPracticeReflections(owner: StorageOwner, storage?: StorageLike): PracticeStorageResult<PracticeReflection[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value.reflections].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
}

export interface SavePracticeReflectionInput {
  practiceId: string;
  response: PracticeReflectionResponse;
  note?: string;
}

/**
 * Explicit save only. This is the sole path that stores a practice reflection,
 * and it is never called automatically.
 */
export function savePracticeReflection(owner: StorageOwner, input: SavePracticeReflectionInput, storage?: StorageLike): PracticeStorageResult<PracticeReflection> {
  if (!ID_RE.test(input.practiceId)) return { status: 'invalid-data', value: null };
  if (!(PRACTICE_REFLECTION_RESPONSES as readonly string[]).includes(input.response)) return { status: 'invalid-data', value: null };
  const note = input.note?.trim();
  if (note !== undefined && note.length > PRACTICE_REFLECTION_NOTE_MAX_LENGTH) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const reflection: PracticeReflection = {
    id: makeId('prefl'),
    practiceId: input.practiceId,
    ownerId: keyFor(owner),
    createdAt: new Date().toISOString(),
    response: input.response,
    ...(note ? { note } : {}),
  };
  if (!isReflection(reflection, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(owner, { ...loaded.value, reflections: [reflection, ...loaded.value.reflections] }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: reflection } : { status: saved.status, value: null };
}

export function deletePracticeReflection(owner: StorageOwner, reflectionId: string, storage?: StorageLike): PracticeStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.reflections.some((reflection) => reflection.id === reflectionId)) return { status: 'missing', value: null };
  const saved = write(owner, { ...loaded.value, reflections: loaded.value.reflections.filter((reflection) => reflection.id !== reflectionId) }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

// ---------------------------------------------------------------------------
// Account cleanup
// ---------------------------------------------------------------------------

export function clearPracticeData(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
