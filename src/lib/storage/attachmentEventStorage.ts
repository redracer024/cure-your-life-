import type { AttachmentEventRecord, AttachmentEventStrategy, AttachmentRelationshipTargetId } from '../../types/attachment';
import { getOwnerKey, type StorageLike, type StorageOwner } from './ownerScopedStorage';

export const ATTACHMENT_EVENT_STORAGE_KEY = 'bodysignal_attachment_events';
export const ATTACHMENT_EVENT_STORAGE_VERSION = 'v1';
export const ATTACHMENT_EVENT_SCHEMA_VERSION = 1;

export type AttachmentEventStorageStatus = 'saved' | 'unavailable' | 'invalid-owner' | 'write-failed' | 'invalid-data';
export type AttachmentEventListStatus = 'loaded' | 'missing' | 'unavailable' | 'invalid-data' | 'read-failed';
export type AttachmentEventDeleteStatus = 'deleted' | 'missing' | 'unavailable' | 'invalid-owner' | 'write-failed' | 'read-failed';
export type AttachmentEventClearStatus = 'cleared' | 'unavailable' | 'invalid-owner' | 'remove-failed';

export type AttachmentEventListResult =
  | { status: 'loaded'; events: AttachmentEventRecord[] }
  | { status: Exclude<AttachmentEventListStatus, 'loaded'>; events: [] };

export type AttachmentEventDraftLoadResult =
  | { status: 'loaded'; event: AttachmentEventRecord }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'read-failed'; event: null };

interface AttachmentEventEnvelope {
  schemaVersion: typeof ATTACHMENT_EVENT_SCHEMA_VERSION;
  events: AttachmentEventRecord[];
}

const TARGETS: readonly AttachmentRelationshipTargetId[] = [
  'general', 'current-romantic-partner', 'recent-romantic-partner', 'parent', 'friend', 'other-close-relationship',
];
const STATE_CONTEXTS = new Set([
  'sober', 'user-intoxicated', 'withdrawal-comedown', 'early-recovery', 'partner-intoxicated',
  'both-intoxicated', 'sleep-deprived', 'illness', 'grief', 'acute-stress', 'other',
]);
const STRATEGIES = new Set<AttachmentEventStrategy>([
  'direct-support-seeking', 'hyperactivation', 'deactivation', 'mixed-approach-avoid',
  'secure-response', 'contextual-disengagement', 'unclear',
]);
const SAFETY_CONTEXTS = new Set([
  'none-noted', 'yelling', 'intimidation', 'coercion', 'threat', 'violence', 'blocked-exit',
  'severe-intoxication', 'other',
]);

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
}

function resolveOwner(owner: StorageOwner): StorageOwner | null {
  if (owner.kind === 'anonymous') return { kind: 'anonymous' };
  const userId = owner.userId.trim();
  return userId ? { kind: 'user', userId } : null;
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(ATTACHMENT_EVENT_STORAGE_KEY, ATTACHMENT_EVENT_STORAGE_VERSION, owner);
}

function draftKeyFor(owner: StorageOwner): string {
  return `${keyFor(owner)}:draft`;
}

export function isAttachmentEventRecord(value: unknown): value is AttachmentEventRecord {
  if (typeof value !== 'object' || value === null) return false;
  const event = value as Partial<AttachmentEventRecord>;
  if (
    typeof event.id !== 'string' || !event.id.trim() ||
    typeof event.createdAt !== 'string' || !Number.isFinite(Date.parse(event.createdAt)) ||
    typeof event.updatedAt !== 'string' || !Number.isFinite(Date.parse(event.updatedAt)) ||
    (event.relationshipTarget !== undefined && !TARGETS.includes(event.relationshipTarget))
  ) return false;
  if (event.relationshipLabel !== undefined && typeof event.relationshipLabel !== 'string') return false;
  if (event.stateContext !== undefined && (!Array.isArray(event.stateContext) || !event.stateContext.every((id) => STATE_CONTEXTS.has(id)))) return false;
  if (event.safetyContext !== undefined && (!Array.isArray(event.safetyContext) || !event.safetyContext.every((id) => SAFETY_CONTEXTS.has(id)))) return false;
  if (event.bodySignals !== undefined && (!Array.isArray(event.bodySignals) || !event.bodySignals.every((entry) => typeof entry === 'string'))) return false;
  if (event.strategySignals !== undefined && (!Array.isArray(event.strategySignals) || !event.strategySignals.every((entry) => STRATEGIES.has(entry as AttachmentEventStrategy)))) return false;
  if (event.partnerResponseSignals !== undefined && (!Array.isArray(event.partnerResponseSignals) || !event.partnerResponseSignals.every((entry) => typeof entry === 'string'))) return false;
  if (event.contextFactors !== undefined && (!Array.isArray(event.contextFactors) || !event.contextFactors.every((entry) => typeof entry === 'string'))) return false;
  if (event.strategyHelpfulness !== undefined && !['helped', 'partly-helped', 'did-not-help', 'unclear', 'not-applicable'].includes(event.strategyHelpfulness)) return false;
  const contributions = ['not-noticed', 'some', 'a-lot', 'unclear', 'not-applicable'];
  if (event.attachmentContribution !== undefined && !contributions.includes(event.attachmentContribution)) return false;
  if (event.contextContribution !== undefined && !contributions.includes(event.contextContribution)) return false;
  for (const field of [
    'eventDescription', 'interpretedMeaning', 'strategyFreeText', 'partnerResponseFreeText',
    'strategyProtectedFrom', 'strategyCost', 'nextFlexibleMove',
  ] as const) {
    if (event[field] !== undefined && typeof event[field] !== 'string') return false;
  }
  return true;
}

function sortNewestFirst(events: AttachmentEventRecord[]): AttachmentEventRecord[] {
  return [...events].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

function readEvents(target: StorageLike, key: string): AttachmentEventListResult {
  let raw: string | null;
  try { raw = target.getItem(key); } catch { return { status: 'read-failed', events: [] }; }
  if (raw === null) return { status: 'missing', events: [] };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { status: 'invalid-data', events: [] }; }
  const events = Array.isArray(parsed) ? parsed :
    typeof parsed === 'object' && parsed !== null && (parsed as Partial<AttachmentEventEnvelope>).schemaVersion === ATTACHMENT_EVENT_SCHEMA_VERSION
      ? (parsed as AttachmentEventEnvelope).events
      : null;
  if (!Array.isArray(events) || !events.every(isAttachmentEventRecord)) return { status: 'invalid-data', events: [] };
  return { status: 'loaded', events: sortNewestFirst(events) };
}

export function listAttachmentEvents(
  owner: StorageOwner,
  options: { relationshipTarget?: AttachmentRelationshipTargetId } = {},
  storage?: StorageLike,
): AttachmentEventListResult {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return { status: 'unavailable', events: [] };
  if (!normalized) return { status: 'unavailable', events: [] };
  const result = readEvents(target, keyFor(normalized));
  if (result.status !== 'loaded') return result;
  return {
    status: 'loaded',
    events: options.relationshipTarget
      ? result.events.filter((event) => event.relationshipTarget === options.relationshipTarget)
      : result.events,
  };
}

export function getAttachmentEvent(
  id: string,
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentEventRecord | null {
  const result = listAttachmentEvents(owner, {}, storage);
  return result.status === 'loaded' ? result.events.find((event) => event.id === id) ?? null : null;
}

function writeEvents(events: AttachmentEventRecord[], owner: StorageOwner, storage?: StorageLike): AttachmentEventStorageStatus {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  try {
    const envelope: AttachmentEventEnvelope = { schemaVersion: ATTACHMENT_EVENT_SCHEMA_VERSION, events: sortNewestFirst(events) };
    target.setItem(keyFor(normalized), JSON.stringify(envelope));
    return 'saved';
  } catch { return 'write-failed'; }
}

/** Create or update one event by stable id; this data is never sent over the network. */
export function saveAttachmentEvent(
  event: AttachmentEventRecord,
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentEventStorageStatus {
  if (!isAttachmentEventRecord(event)) return 'invalid-data';
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  const current = readEvents(target, keyFor(normalized));
  if (current.status === 'invalid-data') return 'invalid-data';
  if (current.status === 'read-failed') return 'write-failed';
  const events = current.status === 'loaded' ? current.events : [];
  const next = [event, ...events.filter((entry) => entry.id !== event.id)];
  return writeEvents(next, normalized, target);
}

export function loadAttachmentEventDraft(owner: StorageOwner, storage?: StorageLike): AttachmentEventDraftLoadResult {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return { status: 'unavailable', event: null };
  if (!normalized) return { status: 'unavailable', event: null };
  let raw: string | null;
  try { raw = target.getItem(draftKeyFor(normalized)); } catch { return { status: 'read-failed', event: null }; }
  if (raw === null) return { status: 'missing', event: null };
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAttachmentEventRecord(parsed)
      ? { status: 'loaded', event: parsed }
      : { status: 'invalid-data', event: null };
  } catch { return { status: 'invalid-data', event: null }; }
}

export function saveAttachmentEventDraft(event: AttachmentEventRecord, owner: StorageOwner, storage?: StorageLike): AttachmentEventStorageStatus {
  if (!isAttachmentEventRecord(event)) return 'invalid-data';
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  try { target.setItem(draftKeyFor(normalized), JSON.stringify(event)); return 'saved'; }
  catch { return 'write-failed'; }
}

export function clearAttachmentEventDraft(owner: StorageOwner, storage?: StorageLike): AttachmentEventClearStatus {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  try { target.removeItem(draftKeyFor(normalized)); return 'cleared'; } catch { return 'remove-failed'; }
}

export function clearAttachmentEvents(owner: StorageOwner, storage?: StorageLike): AttachmentEventClearStatus {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  try {
    target.removeItem(keyFor(normalized));
    target.removeItem(draftKeyFor(normalized));
    return 'cleared';
  } catch { return 'remove-failed'; }
}

export function deleteAttachmentEvent(
  id: string,
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentEventDeleteStatus {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  const current = readEvents(target, keyFor(normalized));
  if (current.status === 'read-failed') return 'read-failed';
  if (current.status === 'invalid-data' || current.status === 'unavailable') return 'write-failed';
  if (current.status === 'missing' || !current.events.some((entry) => entry.id === id)) return 'missing';
  return writeEvents(current.events.filter((entry) => entry.id !== id), normalized, target) === 'saved' ? 'deleted' : 'write-failed';
}
