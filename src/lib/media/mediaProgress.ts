// Media progress — account-synced-capable, owner-scoped, THROTTLED.
//
// Only meaningful media gets progress (debates, long-form audio, narrated
// teaching, longer video, guided content). Trivial decorative clips are the
// caller's decision: pass `mediaType: 'clip'` and nothing is persisted.
//
// Write policy (enforced by `shouldFlush`, tested):
//  - never on every animation frame or every second
//  - always on pause, on completion, and on a significant seek
//  - at most every FLUSH_INTERVAL_SECONDS of playback, and only once the
//    position moved at least FLUSH_POSITION_DELTA_SECONDS since the last write
//  - on unload/background: callers use `flushNow`
//
// Completion rule (deliberately not exactly 100.000%): a position within
// COMPLETION_TAIL_SECONDS of the end, or at >= COMPLETION_RATIO of the
// duration, counts as completed.
//
// Conflict policy: the LATEST meaningful `updatedAt` wins. A local record is
// never allowed to overwrite a strictly newer remote record during
// initialisation (see `newerProgressRecord`), which is exactly the bug this
// guards against when two devices pick up where the other left off.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const MEDIA_PROGRESS_STORAGE_KEY = 'bodysignal-media-progress';
export const MEDIA_PROGRESS_STORAGE_VERSION = 'v1';
export const MEDIA_PROGRESS_SCHEMA_VERSION = 1;
export const MEDIA_PROGRESS_LIMIT = 60;

/** Persisted media categories. `clip` is recognised but never persisted. */
export const MEDIA_PROGRESS_TYPES = ['audio', 'video', 'debate', 'guided-practice', 'lesson', 'clip'] as const;
export type MediaProgressType = (typeof MEDIA_PROGRESS_TYPES)[number];

/** Categories whose progress is worth syncing across devices. */
export const SYNCED_MEDIA_TYPES: MediaProgressType[] = ['audio', 'video', 'debate', 'guided-practice', 'lesson'];

/** At most one flush per this many seconds of playback. */
export const FLUSH_INTERVAL_SECONDS = 15;
/** …and only once the position moved at least this far. */
export const FLUSH_POSITION_DELTA_SECONDS = 10;
/** A seek of at least this size flushes immediately regardless of timing. */
export const SIGNIFICANT_SEEK_SECONDS = 30;
/** Within this many seconds of the end (or >= the ratio) counts as completed. */
export const COMPLETION_TAIL_SECONDS = 15;
export const COMPLETION_RATIO = 0.97;
/** Below this, a "resume" is more annoying than useful — restart instead. */
export const MIN_RESUME_SECONDS = 5;

export interface MediaProgressRecord {
  id: string;
  /** Canonical media id. Never a filename. */
  mediaId: string;
  mediaType: MediaProgressType;
  /** Optional pointer back to the content that owns the media. */
  contentRef?: { type: string; id: string };
  positionSeconds: number;
  durationSeconds?: number;
  completed: boolean;
  playbackRate?: number;
  updatedAt: string;
  /** Opaque owner namespace. Never rendered. */
  ownerId: string;
}

export interface MediaProgressStore {
  schemaVersion: typeof MEDIA_PROGRESS_SCHEMA_VERSION;
  records: MediaProgressRecord[];
}

export type MediaProgressResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const ID_RE = /^mp_[a-zA-Z0-9_-]{4,80}$/;
const MEDIA_ID_RE = /^[a-z0-9][a-z0-9-]{0,119}$/i;
const CONTENT_TYPE_RE = /^[a-z][a-z0-9-]{0,39}$/i;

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
  return getOwnerKey(MEDIA_PROGRESS_STORAGE_KEY, MEDIA_PROGRESS_STORAGE_VERSION, owner);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `mp_${crypto.randomUUID()}`;
  return `mp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function isFinitePosition(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isContentRef(value: unknown): value is { type: string; id: string } {
  if (!isObject(value)) return false;
  return typeof value.type === 'string' && CONTENT_TYPE_RE.test(value.type) && typeof value.id === 'string' && MEDIA_ID_RE.test(value.id);
}

/**
 * Field-level shape check, deliberately OWNER-AGNOSTIC. Remote rows from
 * Supabase never carry this device's hashed owner namespace, so requiring it
 * here would reject every legitimate remote row. Local reads still require the
 * owner namespace (see `isProgressRecord`).
 */
export function isProgressRowShape(value: unknown): value is Omit<MediaProgressRecord, 'ownerId'> & { ownerId?: string } {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !ID_RE.test(value.id)) return false;
  if (typeof value.mediaId !== 'string' || !MEDIA_ID_RE.test(value.mediaId)) return false;
  if (!(MEDIA_PROGRESS_TYPES as readonly string[]).includes(value.mediaType as string)) return false;
  if (value.contentRef !== undefined && !isContentRef(value.contentRef)) return false;
  if (!isFinitePosition(value.positionSeconds)) return false;
  if (value.durationSeconds !== undefined && !isFinitePosition(value.durationSeconds)) return false;
  if (typeof value.completed !== 'boolean') return false;
  if (value.playbackRate !== undefined && (typeof value.playbackRate !== 'number' || !Number.isFinite(value.playbackRate) || value.playbackRate <= 0)) return false;
  if (!validIso(value.updatedAt)) return false;
  return true;
}

/**
 * Normalizes a remote row into a local record, stamping THIS device's owner
 * namespace. Returns null when the row is not a valid progress shape, so a
 * malformed remote response can never be written into local storage.
 */
export function normalizeRemoteProgressRow(owner: StorageOwner, value: unknown): MediaProgressRecord | null {
  if (!isProgressRowShape(value)) return null;
  return { ...value, ownerId: keyFor(owner) };
}

function isProgressRecord(value: unknown, ownerKey: string): value is MediaProgressRecord {
  if (!isObject(value)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (typeof value.id !== 'string' || !ID_RE.test(value.id)) return false;
  if (typeof value.mediaId !== 'string' || !MEDIA_ID_RE.test(value.mediaId)) return false;
  if (!(MEDIA_PROGRESS_TYPES as readonly string[]).includes(value.mediaType as string)) return false;
  if (value.contentRef !== undefined && !isContentRef(value.contentRef)) return false;
  if (!isFinitePosition(value.positionSeconds)) return false;
  if (value.durationSeconds !== undefined && !isFinitePosition(value.durationSeconds)) return false;
  if (typeof value.completed !== 'boolean') return false;
  if (value.playbackRate !== undefined && (typeof value.playbackRate !== 'number' || !Number.isFinite(value.playbackRate) || value.playbackRate <= 0)) return false;
  if (!validIso(value.updatedAt)) return false;
  return true;
}

function read(owner: StorageOwner, storage?: StorageLike): MediaProgressResult<MediaProgressStore> {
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
    if (!isObject(parsed) || parsed.schemaVersion !== MEDIA_PROGRESS_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(parsed.records) || !parsed.records.every((record) => isProgressRecord(record, keyFor(owner)))) {
      return { status: 'invalid-data', value: null };
    }
    return { status: 'ok', value: { schemaVersion: MEDIA_PROGRESS_SCHEMA_VERSION, records: parsed.records } };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function readOrEmpty(owner: StorageOwner, storage?: StorageLike): MediaProgressResult<MediaProgressStore> {
  const loaded = read(owner, storage);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: { schemaVersion: MEDIA_PROGRESS_SCHEMA_VERSION, records: [] } };
  return loaded;
}

function write(owner: StorageOwner, store: MediaProgressStore, storage?: StorageLike): MediaProgressResult<MediaProgressStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const trimmed: MediaProgressStore = {
    schemaVersion: MEDIA_PROGRESS_SCHEMA_VERSION,
    records: [...store.records].slice(0, MEDIA_PROGRESS_LIMIT),
  };
  try {
    target.setItem(keyFor(owner), JSON.stringify(trimmed));
    return { status: 'ok', value: trimmed };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

// ---------------------------------------------------------------------------
// Completion + resume semantics
// ---------------------------------------------------------------------------

/** Completion is a threshold, not 100.000%. Duration unknown → never complete. */
export function isMediaComplete(positionSeconds: number, durationSeconds: number | undefined): boolean {
  if (typeof durationSeconds !== 'number' || !Number.isFinite(durationSeconds) || durationSeconds <= 0) return false;
  if (positionSeconds >= durationSeconds * COMPLETION_RATIO) return true;
  return durationSeconds - positionSeconds <= COMPLETION_TAIL_SECONDS;
}

/**
 * Where playback should resume. Completed media starts over (unless the caller
 * explicitly asks to replay), and a nearly-fresh position restarts so the first
 * few seconds are not skipped.
 */
export function resolveResumePosition(record: Pick<MediaProgressRecord, 'positionSeconds' | 'completed'>, options: { replay?: boolean } = {}): number {
  if (options.replay) return 0;
  if (record.completed) return 0;
  if (!Number.isFinite(record.positionSeconds) || record.positionSeconds < MIN_RESUME_SECONDS) return 0;
  return record.positionSeconds;
}

/** "8:46 remaining" style label. Null when the duration is unknown or complete. */
export function formatRemaining(record: Pick<MediaProgressRecord, 'positionSeconds' | 'durationSeconds' | 'completed'>): string | null {
  if (record.completed) return null;
  const duration = record.durationSeconds;
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return null;
  const remaining = Math.max(0, Math.floor(duration - record.positionSeconds));
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')} remaining`;
}

/** m:ss clock position, e.g. 14:21 — used by "Resume from …". */
export function formatTimestamp(positionSeconds: number): string {
  const safe = Number.isFinite(positionSeconds) && positionSeconds > 0 ? Math.floor(positionSeconds) : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mmss = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  return hours > 0 ? `${hours}:${mmss.padStart(5, '0')}` : mmss;
}

/**
 * Natural-language progress line for a surface like Home's "Continue" block
 * (Experience Polish Part G): "Resume from 14:21", "2 minutes remaining",
 * "Completed yesterday". Deliberately NOT a percentage, and never shown when
 * there is nothing honest to say — callers get null and keep their own copy.
 */
export function formatProgressSummary(
  record: Pick<MediaProgressRecord, 'positionSeconds' | 'durationSeconds' | 'completed' | 'updatedAt'>,
  options: { now?: Date } = {},
): string | null {
  if (record.completed) {
    const relative = relativeDayLabel(record.updatedAt, options.now ?? new Date());
    return relative ? `Completed ${relative}` : 'Completed';
  }
  if (!Number.isFinite(record.positionSeconds) || record.positionSeconds <= 0) return null;
  if (record.positionSeconds >= MIN_RESUME_SECONDS) return `Resume from ${formatTimestamp(record.positionSeconds)}`;
  const duration = record.durationSeconds;
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return null;
  const remaining = Math.max(0, Math.floor(duration - record.positionSeconds));
  if (remaining >= 120) return `${Math.round(remaining / 60)} minutes remaining`;
  if (remaining >= 60) return '1 minute remaining';
  return `${remaining} seconds remaining`;
}

/** "today" / "yesterday" / "N days ago" / null when the date is unusable. */
function relativeDayLabel(iso: string, now: Date): string | null {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return null;
  const startOfDay = (date: Date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const days = Math.round((startOfDay(now) - startOfDay(new Date(then))) / 86_400_000);
  if (days < 0) return null;
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return null;
}

// ---------------------------------------------------------------------------
// Throttling
// ---------------------------------------------------------------------------

export interface FlushDecisionInput {
  /** Seconds of media elapsed since the last persisted write. */
  secondsSinceLastFlush: number;
  /** Absolute distance the position moved since the last persisted write. */
  positionDeltaSeconds: number;
  /** A deliberate pause / background / unload. */
  paused?: boolean;
  /** Playback finished. */
  completed?: boolean;
  /** The listener scrubbed; a large seek must not be lost. */
  seekDeltaSeconds?: number;
  /** Media is decorative; never persist. */
  persistable?: boolean;
}

export interface FlushDecision {
  flush: boolean;
  reason: 'interval' | 'pause' | 'completion' | 'seek' | 'suppressed-not-persistable' | 'suppressed-too-soon';
}

/**
 * Decides whether a position is worth writing. Called on every timeupdate; only
 * a minority of calls return flush:true.
 */
export function shouldFlush(input: FlushDecisionInput): FlushDecision {
  if (input.persistable === false) return { flush: false, reason: 'suppressed-not-persistable' };
  if (input.completed) return { flush: true, reason: 'completion' };
  if (input.paused) return { flush: true, reason: 'pause' };
  if ((input.seekDeltaSeconds ?? 0) >= SIGNIFICANT_SEEK_SECONDS) return { flush: true, reason: 'seek' };
  if (input.secondsSinceLastFlush >= FLUSH_INTERVAL_SECONDS && input.positionDeltaSeconds >= FLUSH_POSITION_DELTA_SECONDS) {
    return { flush: true, reason: 'interval' };
  }
  return { flush: false, reason: 'suppressed-too-soon' };
}

// ---------------------------------------------------------------------------
// Conflict resolution
// ---------------------------------------------------------------------------

/**
 * A remote record replaces a local one only when it is STRICTLY newer. Ties keep
 * the local record, so a device that is mid-playback never loses its place to a
 * stale-but-equal remote row.
 */
export function newerProgressRecord(local: MediaProgressRecord | null, remote: MediaProgressRecord | null): MediaProgressRecord | null {
  if (!local) return remote;
  if (!remote) return local;
  return Date.parse(remote.updatedAt) > Date.parse(local.updatedAt) ? remote : local;
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

export function getMediaProgress(owner: StorageOwner, mediaId: string, storage?: StorageLike): MediaProgressResult<MediaProgressRecord> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  const record = loaded.value.records.find((entry) => entry.mediaId === mediaId) ?? null;
  return record ? { status: 'ok', value: record } : { status: 'missing', value: null };
}

export function listMediaProgress(
  owner: StorageOwner,
  options: { includeEphemeral?: boolean } = {},
  storage?: StorageLike,
): MediaProgressResult<MediaProgressRecord[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  const records = options.includeEphemeral
    ? loaded.value.records
    : loaded.value.records.filter((record) => (SYNCED_MEDIA_TYPES as readonly string[]).includes(record.mediaType));
  return { status: 'ok', value: [...records].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
}

export interface SaveMediaProgressInput {
  mediaId: string;
  mediaType: MediaProgressType;
  contentRef?: { type: string; id: string };
  positionSeconds: number;
  durationSeconds?: number;
  playbackRate?: number;
}

/**
 * Persists one progress write. Decorated `clip` media is refused outright so a
 * decorative 12-second loop can never accumulate rows.
 */
export function saveMediaProgress(
  owner: StorageOwner,
  input: SaveMediaProgressInput,
  storage?: StorageLike,
  now: () => string = () => new Date().toISOString(),
): MediaProgressResult<MediaProgressRecord> {
  if (!(MEDIA_PROGRESS_TYPES as readonly string[]).includes(input.mediaType)) return { status: 'invalid-data', value: null };
  if (!(SYNCED_MEDIA_TYPES as readonly string[]).includes(input.mediaType)) return { status: 'invalid-data', value: null };
  if (!MEDIA_ID_RE.test(input.mediaId)) return { status: 'invalid-data', value: null };
  if (!isFinitePosition(input.positionSeconds)) return { status: 'invalid-data', value: null };
  if (input.contentRef !== undefined && !isContentRef(input.contentRef)) return { status: 'invalid-data', value: null };
  if (input.durationSeconds !== undefined && !isFinitePosition(input.durationSeconds)) return { status: 'invalid-data', value: null };
  if (input.playbackRate !== undefined && (!Number.isFinite(input.playbackRate) || input.playbackRate <= 0)) return { status: 'invalid-data', value: null };

  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };

  const existing = loaded.value.records.find((entry) => entry.mediaId === input.mediaId) ?? null;
  const duration = input.durationSeconds ?? existing?.durationSeconds;
  const completed = isMediaComplete(input.positionSeconds, duration);
  const record: MediaProgressRecord = {
    id: existing?.id ?? makeId(),
    mediaId: input.mediaId,
    mediaType: input.mediaType,
    ...(input.contentRef ? { contentRef: input.contentRef } : existing?.contentRef ? { contentRef: existing.contentRef } : {}),
    positionSeconds: completed && duration ? duration : input.positionSeconds,
    ...(duration !== undefined ? { durationSeconds: duration } : {}),
    completed,
    ...(input.playbackRate !== undefined ? { playbackRate: input.playbackRate } : existing?.playbackRate !== undefined ? { playbackRate: existing.playbackRate } : {}),
    updatedAt: now(),
    ownerId: keyFor(owner),
  };
  if (!isProgressRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };

  const rest = loaded.value.records.filter((entry) => entry.mediaId !== input.mediaId);
  const saved = write(owner, { schemaVersion: MEDIA_PROGRESS_SCHEMA_VERSION, records: [record, ...rest] }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

/**
 * Reconciles a remote record into local storage for the initialisation path.
 * Returns the record the player should actually start from, and whether local
 * storage changed. A stale local record never overwrites a newer remote one.
 */
export function reconcileMediaProgress(
  owner: StorageOwner,
  remote: MediaProgressRecord | null,
  storage?: StorageLike,
): MediaProgressResult<{ record: MediaProgressRecord | null; adoptedRemote: boolean }> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!remote) return { status: 'ok', value: { record: loaded.value.records.find(() => true) ?? null, adoptedRemote: false } };
  // Remote rows are normalized and re-stamped with this device's namespace.
  const normalizedRemote = normalizeRemoteProgressRow(owner, remote);
  if (!normalizedRemote) return { status: 'invalid-data', value: null };

  const local = loaded.value.records.find((entry) => entry.mediaId === normalizedRemote.mediaId) ?? null;
  const winner = newerProgressRecord(local, normalizedRemote);
  if (winner === local) return { status: 'ok', value: { record: local, adoptedRemote: false } };
  const rest = loaded.value.records.filter((entry) => entry.mediaId !== normalizedRemote.mediaId);
  const saved = write(owner, { schemaVersion: MEDIA_PROGRESS_SCHEMA_VERSION, records: [normalizedRemote, ...rest] }, storage);
  if (saved.status !== 'ok') return { status: saved.status, value: null };
  return { status: 'ok', value: { record: normalizedRemote, adoptedRemote: true } };
}

/** Account cleanup. Tolerates malformed data. */
export function clearMediaProgress(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
