// Recent content — a SMALL, owner-scoped record of meaningful opens.
//
// Deliberately not a history log: only deliberate destinations are recorded
// (a symptom, a pattern, an attachment concept, a relationship dynamic, an
// assessment result, a guide, a long-form media item, a practice). Hovers and
// incidental tab switches are never recorded, and nothing here is inferred.
//
// The store is capped so Home's "Continue" surface can never become an
// infinite feed: the cap is enforced on write, so a corrupted/oversized store
// still reads back trimmed.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const RECENT_CONTENT_STORAGE_KEY = 'bodysignal-recent-content';
export const RECENT_CONTENT_STORAGE_VERSION = 'v1';
export const RECENT_CONTENT_SCHEMA_VERSION = 1;
/** Hard cap on stored records. */
export const RECENT_CONTENT_LIMIT = 12;
/** Home shows at most this many "Recently explored" items. */
export const RECENT_CONTENT_SURFACE_LIMIT = 3;
export const RECENT_TITLE_MAX_LENGTH = 120;

export const RECENT_CONTENT_KINDS = [
  'symptom',
  'pattern',
  'attachment',
  'relationship-dynamic',
  'safety-construct',
  'assessment',
  'guide',
  'media',
  'practice',
] as const;
export type RecentContentKind = (typeof RECENT_CONTENT_KINDS)[number];

/**
 * Plain-words noun for each kind, used by the "Continue" surface so an item
 * reads as "Pattern · Resume from 14:21" rather than a bare title (Experience
 * Polish Part F). These describe the PAGE, never the person.
 */
export const RECENT_KIND_LABELS: Record<RecentContentKind, string> = {
  symptom: 'Body & symptom page',
  pattern: 'Pattern',
  attachment: 'Attachment concept',
  'relationship-dynamic': 'Relationship dynamic',
  'safety-construct': 'Safety construct',
  assessment: 'Assessment',
  guide: 'Guide',
  media: 'Media',
  practice: 'Practice',
};

export interface RecentContentRecord {
  id: string;
  kind: RecentContentKind;
  /** Canonical id of the underlying content (never a filename). */
  refId: string;
  /** Display title, capped. Presentation only. */
  title: string;
  /** Optional supporting line (e.g. "8:46 remaining"). */
  subtitle?: string;
  /** Tab to reopen the item. */
  tab: string;
  /** Media/practice id used to look up progress, when applicable. */
  progressRef?: string;
  openedAt: string;
  /** Opaque owner namespace. Never rendered. */
  ownerId: string;
}

export interface RecentContentStore {
  schemaVersion: typeof RECENT_CONTENT_SCHEMA_VERSION;
  records: RecentContentRecord[];
}

export type RecentContentResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const ID_RE = /^rc_[a-zA-Z0-9_-]{4,80}$/;
const REF_ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/i;
const TAB_RE = /^[a-zA-Z][a-zA-Z0-9-]{0,39}$/;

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
  return getOwnerKey(RECENT_CONTENT_STORAGE_KEY, RECENT_CONTENT_STORAGE_VERSION, owner);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `rc_${crypto.randomUUID()}`;
  return `rc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

// Control characters are replaced with a space (not deleted) so "a\u0000b" does
// not silently become the different word "ab", then whitespace is collapsed.
export function sanitizeRecentTitle(title: string): string {
  const cleaned = title.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, RECENT_TITLE_MAX_LENGTH);
}

function isRecentRecord(value: unknown, ownerKey: string): value is RecentContentRecord {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !ID_RE.test(value.id)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (!(RECENT_CONTENT_KINDS as readonly string[]).includes(value.kind as string)) return false;
  if (typeof value.refId !== 'string' || !REF_ID_RE.test(value.refId)) return false;
  if (typeof value.title !== 'string' || value.title.length === 0 || value.title.length > RECENT_TITLE_MAX_LENGTH) return false;
  if (value.subtitle !== undefined && (typeof value.subtitle !== 'string' || value.subtitle.length > RECENT_TITLE_MAX_LENGTH)) return false;
  if (typeof value.tab !== 'string' || !TAB_RE.test(value.tab)) return false;
  if (value.progressRef !== undefined && (typeof value.progressRef !== 'string' || !REF_ID_RE.test(value.progressRef))) return false;
  if (!validIso(value.openedAt)) return false;
  return true;
}

function read(owner: StorageOwner, storage?: StorageLike): RecentContentResult<RecentContentStore> {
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
    if (!isObject(parsed) || parsed.schemaVersion !== RECENT_CONTENT_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(parsed.records) || !parsed.records.every((record) => isRecentRecord(record, keyFor(owner)))) {
      return { status: 'invalid-data', value: null };
    }
    return { status: 'ok', value: { schemaVersion: RECENT_CONTENT_SCHEMA_VERSION, records: parsed.records } };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function readOrEmpty(owner: StorageOwner, storage?: StorageLike): RecentContentResult<RecentContentStore> {
  const loaded = read(owner, storage);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: { schemaVersion: RECENT_CONTENT_SCHEMA_VERSION, records: [] } };
  return loaded;
}

function write(owner: StorageOwner, store: RecentContentStore, storage?: StorageLike): RecentContentResult<RecentContentStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const trimmed: RecentContentStore = {
    schemaVersion: RECENT_CONTENT_SCHEMA_VERSION,
    records: [...store.records].slice(0, RECENT_CONTENT_LIMIT),
  };
  try {
    target.setItem(keyFor(owner), JSON.stringify(trimmed));
    return { status: 'ok', value: trimmed };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

export interface RecordRecentInput {
  kind: RecentContentKind;
  refId: string;
  title: string;
  subtitle?: string;
  tab: string;
  progressRef?: string;
}

/**
 * Records one meaningful open. Re-opening the same item moves it to the front
 * and refreshes the timestamp instead of duplicating it.
 */
export function recordRecentContent(
  owner: StorageOwner,
  input: RecordRecentInput,
  storage?: StorageLike,
  now: () => string = () => new Date().toISOString(),
): RecentContentResult<RecentContentRecord> {
  const title = sanitizeRecentTitle(input.title);
  if (!(RECENT_CONTENT_KINDS as readonly string[]).includes(input.kind)) return { status: 'invalid-data', value: null };
  if (!REF_ID_RE.test(input.refId) || !TAB_RE.test(input.tab) || title.length === 0) return { status: 'invalid-data', value: null };
  if (input.progressRef !== undefined && !REF_ID_RE.test(input.progressRef)) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };

  const record: RecentContentRecord = {
    id: makeId(),
    kind: input.kind,
    refId: input.refId,
    title,
    ...(input.subtitle ? { subtitle: sanitizeRecentTitle(input.subtitle) } : {}),
    tab: input.tab,
    ...(input.progressRef ? { progressRef: input.progressRef } : {}),
    openedAt: now(),
    ownerId: keyFor(owner),
  };
  if (!isRecentRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };

  const remaining = loaded.value.records.filter((entry) => !(entry.kind === record.kind && entry.refId === record.refId));
  const saved = write(owner, { schemaVersion: RECENT_CONTENT_SCHEMA_VERSION, records: [record, ...remaining] }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

/** Newest first, owner-scoped, capped. */
export function listRecentContent(owner: StorageOwner, storage?: StorageLike): RecentContentResult<RecentContentRecord[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return {
    status: 'ok',
    value: [...loaded.value.records].sort((a, b) => b.openedAt.localeCompare(a.openedAt)).slice(0, RECENT_CONTENT_LIMIT),
  };
}

/** Updates the subtitle of the most recent record for an item (e.g. progress). */
export function updateRecentSubtitle(
  owner: StorageOwner,
  match: { kind: RecentContentKind; refId: string },
  subtitle: string | undefined,
  storage?: StorageLike,
): RecentContentResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const records = loaded.value.records.map((entry) => {
    if (entry.kind !== match.kind || entry.refId !== match.refId) return entry;
    if (subtitle === undefined) { const { subtitle: _drop, ...rest } = entry; return rest as RecentContentRecord; }
    return { ...entry, subtitle: sanitizeRecentTitle(subtitle) };
  });
  const saved = write(owner, { schemaVersion: RECENT_CONTENT_SCHEMA_VERSION, records }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

/** Storage namespace token for this owner (used when adopting records). */
export function recentContentOwnerKey(owner: StorageOwner): string {
  return keyFor(owner);
}

/**
 * Replaces the stored list with a reconciled snapshot (cross-device adoption).
 *
 * Unlike `recordRecentContent`, this preserves the supplied ids and timestamps
 * instead of treating each entry as a new open. Every record is still validated
 * and re-stamped with this owner's namespace, so a remote row can never claim a
 * different owner, and the list stays newest-first, deduped and capped.
 */
export function saveRecentContentSnapshot(
  owner: StorageOwner,
  records: readonly RecentContentRecord[],
  storage?: StorageLike,
): RecentContentResult<RecentContentRecord[]> {
  const ownerKey = keyFor(owner);
  const seen = new Set<string>();
  const normalized: RecentContentRecord[] = [];
  for (const record of records) {
    const candidate = { ...record, ownerId: ownerKey };
    if (!isRecentRecord(candidate, ownerKey)) continue;
    const identity = `${candidate.kind}\u0000${candidate.refId}`;
    if (seen.has(identity)) continue;
    seen.add(identity);
    normalized.push(candidate);
  }
  normalized.sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  const saved = write(owner, { schemaVersion: RECENT_CONTENT_SCHEMA_VERSION, records: normalized }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: saved.value!.records } : { status: saved.status, value: null };
}

/** Account cleanup / "clear recent". Tolerates malformed data. */
export function clearRecentContent(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
