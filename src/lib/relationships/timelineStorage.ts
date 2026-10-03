// Owner-scoped, versioned storage for MANUALLY-created Relationship Timeline
// events. Existing Message Lab, Pause, and Attachment Event records are adapted
// at read time and are NOT copied here, so there is no data divergence.
//
// Ownership is encoded in the storage key namespace only (see ownerScopedStorage).
// Malformed data fails safely and never blocks account-deletion cleanup.
import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import {
  isTimelineActivation,
  isTimelineEventType,
  isTimelineOutcome,
  type ManualTimelineEventRecord,
  type TimelineActivation,
  type TimelineEventType,
  type TimelineOutcome,
} from './relationshipTimeline';

export const TIMELINE_STORAGE_KEY = 'bodysignal-relationship-timeline';
export const TIMELINE_STORAGE_VERSION = 'v1';
export const TIMELINE_SCHEMA_VERSION = 1;

export const TIMELINE_TITLE_MAX_LENGTH = 140;
export const TIMELINE_NOTES_MAX_LENGTH = 2000;
export const TIMELINE_REFLECTION_MAX_LENGTH = 4000;
export const TIMELINE_MAX_TAGS = 8;
export const TIMELINE_TAG_MAX_LENGTH = 40;

interface TimelineEnvelope {
  schemaVersion: typeof TIMELINE_SCHEMA_VERSION;
  records: ManualTimelineEventRecord[];
}

export type TimelineStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const PERSON_ID_RE = /^[a-zA-Z0-9_-]{8,80}$/;
const ID_RE = /^timeline_[\w-]{8,90}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function storageFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(TIMELINE_STORAGE_KEY, TIMELINE_STORAGE_VERSION, owner);
}

function bounded(value: unknown, max: number): boolean {
  return value === undefined || (typeof value === 'string' && value.length <= max);
}

export function isManualTimelineRecord(value: unknown, ownerKey: string): value is ManualTimelineEventRecord {
  if (!isObject(value)) return false;
  if (value.ownerId !== ownerKey || typeof value.id !== 'string' || !ID_RE.test(value.id)) return false;
  if (!isTimelineEventType(value.eventType)) return false;
  if (typeof value.occurredAt !== 'string' || !Number.isFinite(Date.parse(value.occurredAt))) return false;
  if (typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))) return false;
  if (typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) return false;
  if (typeof value.title !== 'string' || !value.title.trim() || value.title.length > TIMELINE_TITLE_MAX_LENGTH) return false;
  if (value.personId !== undefined && (typeof value.personId !== 'string' || !PERSON_ID_RE.test(value.personId))) return false;
  if (!bounded(value.notes, TIMELINE_NOTES_MAX_LENGTH)) return false;
  if (!bounded(value.reflection, TIMELINE_REFLECTION_MAX_LENGTH)) return false;
  if (value.outcome !== undefined && !isTimelineOutcome(value.outcome)) return false;
  if (value.activation !== undefined && !isTimelineActivation(value.activation)) return false;
  if (value.tags !== undefined && (!Array.isArray(value.tags) || value.tags.length > TIMELINE_MAX_TAGS || !value.tags.every((tag) => typeof tag === 'string' && tag.length > 0 && tag.length <= TIMELINE_TAG_MAX_LENGTH))) return false;
  if (value.archivedAt !== undefined && (typeof value.archivedAt !== 'string' || !Number.isFinite(Date.parse(value.archivedAt)))) return false;
  return true;
}

function read(owner: StorageOwner, storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord[]> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const key = keyFor(owner);
  let raw: string | null;
  try { raw = target.getItem(key); } catch { return { status: 'unavailable', value: null }; }
  if (raw === null) return { status: 'missing', value: null };
  try {
    const value: unknown = JSON.parse(raw);
    if (!isObject(value) || value.schemaVersion !== TIMELINE_SCHEMA_VERSION || !Array.isArray(value.records) || !value.records.every((record) => isManualTimelineRecord(record, key))) {
      return { status: 'invalid-data', value: null };
    }
    return { status: 'ok', value: value.records };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function write(owner: StorageOwner, records: ManualTimelineEventRecord[], storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord[]> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ schemaVersion: TIMELINE_SCHEMA_VERSION, records } satisfies TimelineEnvelope));
    return { status: 'ok', value: records };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `timeline_${crypto.randomUUID()}`;
  return `timeline_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function sanitizeTags(tags: string[] | undefined): string[] | undefined {
  if (!tags) return undefined;
  const cleaned = tags.map((tag) => tag.trim()).filter(Boolean).slice(0, TIMELINE_MAX_TAGS);
  return cleaned.length ? cleaned : undefined;
}

function sortNewestFirst(records: ManualTimelineEventRecord[]): ManualTimelineEventRecord[] {
  return [...records].sort((a, b) => {
    const aTime = Date.parse(a.occurredAt) || Date.parse(a.createdAt) || 0;
    const bTime = Date.parse(b.occurredAt) || Date.parse(b.createdAt) || 0;
    if (aTime !== bTime) return bTime - aTime;
    return b.id.localeCompare(a.id);
  });
}

export interface ManualTimelineInput {
  personId?: string;
  eventType: TimelineEventType;
  occurredAt: string;
  title: string;
  notes?: string;
  reflection?: string;
  outcome?: TimelineOutcome;
  activation?: TimelineActivation;
  tags?: string[];
}

function validateInput(input: ManualTimelineInput): boolean {
  if (!isTimelineEventType(input.eventType)) return false;
  if (typeof input.occurredAt !== 'string' || !Number.isFinite(Date.parse(input.occurredAt))) return false;
  if (typeof input.title !== 'string' || !input.title.trim() || input.title.length > TIMELINE_TITLE_MAX_LENGTH) return false;
  if (input.personId !== undefined && !PERSON_ID_RE.test(input.personId)) return false;
  if (!bounded(input.notes, TIMELINE_NOTES_MAX_LENGTH)) return false;
  if (!bounded(input.reflection, TIMELINE_REFLECTION_MAX_LENGTH)) return false;
  if (input.outcome !== undefined && !isTimelineOutcome(input.outcome)) return false;
  if (input.activation !== undefined && !isTimelineActivation(input.activation)) return false;
  if (input.tags !== undefined && (!Array.isArray(input.tags) || input.tags.length > TIMELINE_MAX_TAGS || !input.tags.every((tag) => typeof tag === 'string' && tag.trim().length > 0 && tag.length <= TIMELINE_TAG_MAX_LENGTH))) return false;
  return true;
}

export interface ManualTimelineQuery {
  personId?: string;
  eventType?: TimelineEventType;
  from?: string;
  to?: string;
  includeArchived?: boolean;
}

export function listManualTimelineEvents(owner: StorageOwner, options: ManualTimelineQuery = {}, storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  const from = options.from ? Date.parse(options.from) : NaN;
  const to = options.to ? Date.parse(options.to) : NaN;
  const filtered = loaded.value.filter((record) => {
    if (!options.includeArchived && record.archivedAt) return false;
    if (options.personId && record.personId !== options.personId) return false;
    if (options.eventType && record.eventType !== options.eventType) return false;
    const time = Date.parse(record.occurredAt) || Date.parse(record.createdAt) || 0;
    if (Number.isFinite(from) && time < from) return false;
    if (Number.isFinite(to) && time > to) return false;
    return true;
  });
  return { status: 'ok', value: sortNewestFirst(filtered) };
}

export function getManualTimelineEvent(owner: StorageOwner, id: string, storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const record = loaded.value.find((item) => item.id === id);
  return record ? { status: 'ok', value: record } : { status: 'missing', value: null };
}

export function createManualTimelineEvent(owner: StorageOwner, input: ManualTimelineInput, storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord> {
  if (!validateInput(input)) return { status: 'invalid-data', value: null };
  const loaded = read(owner, storage);
  const records = loaded.status === 'ok' ? loaded.value : loaded.status === 'missing' ? [] : null;
  if (!records) return { status: loaded.status, value: null };
  const now = new Date().toISOString();
  const record: ManualTimelineEventRecord = {
    id: makeId(),
    ownerId: keyFor(owner),
    ...(input.personId ? { personId: input.personId } : {}),
    eventType: input.eventType,
    occurredAt: input.occurredAt,
    title: input.title.trim(),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
    ...(input.reflection?.trim() ? { reflection: input.reflection.trim() } : {}),
    ...(input.outcome ? { outcome: input.outcome } : {}),
    ...(input.activation ? { activation: input.activation } : {}),
    ...(sanitizeTags(input.tags) ? { tags: sanitizeTags(input.tags)! } : {}),
    createdAt: now,
    updatedAt: now,
  };
  if (!isManualTimelineRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(owner, [record, ...records], storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function updateManualTimelineEvent(owner: StorageOwner, id: string, patch: Partial<ManualTimelineInput>, storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((record) => record.id === id);
  if (!current) return { status: 'missing', value: null };
  const merged: ManualTimelineInput = {
    ...(patch.personId !== undefined ? { personId: patch.personId } : current.personId !== undefined ? { personId: current.personId } : {}),
    eventType: patch.eventType ?? current.eventType,
    occurredAt: patch.occurredAt ?? current.occurredAt,
    title: patch.title ?? current.title,
    ...(patch.notes !== undefined ? { notes: patch.notes } : current.notes !== undefined ? { notes: current.notes } : {}),
    ...(patch.reflection !== undefined ? { reflection: patch.reflection } : current.reflection !== undefined ? { reflection: current.reflection } : {}),
    ...(patch.outcome !== undefined ? { outcome: patch.outcome } : current.outcome !== undefined ? { outcome: current.outcome } : {}),
    ...(patch.activation !== undefined ? { activation: patch.activation } : current.activation !== undefined ? { activation: current.activation } : {}),
    ...(patch.tags !== undefined ? { tags: patch.tags } : current.tags !== undefined ? { tags: current.tags } : {}),
  };
  if (!validateInput(merged)) return { status: 'invalid-data', value: null };
  const updated: ManualTimelineEventRecord = {
    ...current,
    eventType: merged.eventType,
    occurredAt: merged.occurredAt,
    title: merged.title.trim(),
    personId: merged.personId,
    notes: merged.notes?.trim() || undefined,
    reflection: merged.reflection?.trim() || undefined,
    outcome: merged.outcome,
    activation: merged.activation,
    tags: sanitizeTags(merged.tags),
    updatedAt: new Date().toISOString(),
  };
  if (!isManualTimelineRecord(updated, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(owner, loaded.value.map((record) => record.id === id ? updated : record), storage);
  return saved.status === 'ok' ? { status: 'ok', value: updated } : { status: saved.status, value: null };
}

/** Soft delete: archive the record so it stays recoverable rather than vanishing. */
export function archiveManualTimelineEvent(owner: StorageOwner, id: string, storage?: StorageLike): TimelineStorageResult<ManualTimelineEventRecord> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((record) => record.id === id);
  if (!current) return { status: 'missing', value: null };
  const now = new Date().toISOString();
  const archived: ManualTimelineEventRecord = { ...current, archivedAt: now, updatedAt: now };
  const saved = write(owner, loaded.value.map((record) => record.id === id ? archived : record), storage);
  return saved.status === 'ok' ? { status: 'ok', value: archived } : { status: saved.status, value: null };
}

export function deleteManualTimelineEvent(owner: StorageOwner, id: string, storage?: StorageLike): TimelineStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.some((record) => record.id === id)) return { status: 'missing', value: null };
  const saved = write(owner, loaded.value.filter((record) => record.id !== id), storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

export function clearTimelineEvents(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try { target.removeItem(keyFor(owner)); return 'cleared'; } catch { return 'remove-failed'; }
}
