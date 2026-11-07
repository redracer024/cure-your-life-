import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import { MESSAGE_LAB_CONTRACT_VERSION, validateMessageLabAnalysis, type MessageDirection, type MessageLabAnalysis, type RelationshipType } from './messageLabContract';

export const MESSAGE_HISTORY_STORAGE_KEY = 'bodysignal-message-lab-history';
export const MESSAGE_HISTORY_STORAGE_VERSION = 'v1';
export const MESSAGE_HISTORY_SCHEMA_VERSION = 1;

export interface MessageLabRecord {
  id: string;
  ownerId: string;
  personId?: string;
  relationshipType?: RelationshipType;
  direction: MessageDirection;
  originalMessage: string;
  context?: string;
  analysis: MessageLabAnalysis;
  selectedRewrite?: string;
  outcomeLater?: 'better' | 'worse' | 'neutral' | 'mixed' | 'unknown';
  /** Thread this analysis was saved alongside, if any. Analyses stay readable without it. */
  threadId?: string;
  /** Thread message ids whose text was sent for this analysis, in order. */
  messageIds?: string[];
  createdAt: string;
  updatedAt: string;
}
interface HistoryEnvelope { schemaVersion: typeof MESSAGE_HISTORY_SCHEMA_VERSION; records: MessageLabRecord[] }
export type MessageStorageResult<T> = { status: 'ok'; value: T } | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const storageFor = (storage?: StorageLike): StorageLike | null => {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
};
const keyFor = (owner: StorageOwner) => getOwnerKey(MESSAGE_HISTORY_STORAGE_KEY, MESSAGE_HISTORY_STORAGE_VERSION, owner);

function isMessageRecord(value: unknown, ownerId: string): value is MessageLabRecord {
  if (!object(value) || value.ownerId !== ownerId || typeof value.id !== 'string' || !/^msg_[a-zA-Z0-9_-]{8,90}$/.test(value.id)) return false;
  if (value.direction !== 'incoming' && value.direction !== 'outgoing') return false;
  if (typeof value.originalMessage !== 'string' || value.originalMessage.length > 6000 || !value.originalMessage.trim()) return false;
  if (value.context !== undefined && (typeof value.context !== 'string' || value.context.length > 1200)) return false;
  if (value.personId !== undefined && (typeof value.personId !== 'string' || !/^[a-zA-Z0-9_-]{8,80}$/.test(value.personId))) return false;
  if (value.relationshipType !== undefined && !['dating','partner','spouse','situationship','long-distance','ex','friend','family','coworker','other'].includes(value.relationshipType as string)) return false;
  if (value.selectedRewrite !== undefined && (typeof value.selectedRewrite !== 'string' || value.selectedRewrite.length > 6000)) return false;
  if (value.threadId !== undefined && (typeof value.threadId !== 'string' || !/^thread_[a-zA-Z0-9_-]{8,90}$/.test(value.threadId))) return false;
  if (value.messageIds !== undefined && (!Array.isArray(value.messageIds) || !value.messageIds.every((id) => typeof id === 'string'))) return false;
  if (value.outcomeLater !== undefined && !['better','worse','neutral','mixed','unknown'].includes(value.outcomeLater as string)) return false;
  if (typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt)) || typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) return false;
  return validateMessageLabAnalysis(value.analysis, value.direction).ok && (value.analysis as MessageLabAnalysis).contractVersion === MESSAGE_LAB_CONTRACT_VERSION;
}

function read(owner: StorageOwner, storage?: StorageLike): MessageStorageResult<MessageLabRecord[]> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const key = keyFor(owner);
  try {
    const raw = target.getItem(key);
    if (!raw) return { status: 'missing', value: null };
    const value: unknown = JSON.parse(raw);
    if (!object(value) || value.schemaVersion !== MESSAGE_HISTORY_SCHEMA_VERSION || !Array.isArray(value.records) || !value.records.every((record) => isMessageRecord(record, key))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: value.records };
  } catch { return { status: 'invalid-data', value: null }; }
}

function write(owner: StorageOwner, records: MessageLabRecord[], storage?: StorageLike): MessageStorageResult<MessageLabRecord[]> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ schemaVersion: MESSAGE_HISTORY_SCHEMA_VERSION, records } satisfies HistoryEnvelope));
    return { status: 'ok', value: records };
  } catch { return { status: 'write-failed', value: null }; }
}

export function listMessageLabRecords(owner: StorageOwner, options: { personId?: string; direction?: MessageDirection } = {}, storage?: StorageLike): MessageStorageResult<MessageLabRecord[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  const records = loaded.value.filter((record) => (!options.personId || record.personId === options.personId) && (!options.direction || record.direction === options.direction)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { status: 'ok', value: records };
}

export function getMessageLabRecord(owner: StorageOwner, id: string, storage?: StorageLike): MessageStorageResult<MessageLabRecord> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const record = loaded.value.find((item) => item.id === id);
  return record ? { status: 'ok', value: record } : { status: 'missing', value: null };
}

export function saveMessageLabRecord(owner: StorageOwner, input: Omit<MessageLabRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & Partial<Pick<MessageLabRecord, 'id' | 'createdAt' | 'updatedAt'>>, storage?: StorageLike): MessageStorageResult<MessageLabRecord> {
  if (!validateMessageLabAnalysis(input.analysis, input.direction).ok) return { status: 'invalid-data', value: null };
  const loaded = read(owner, storage);
  const records = loaded.status === 'ok' ? loaded.value : loaded.status === 'missing' ? [] : null;
  if (!records) return { status: loaded.status, value: null };
  const now = new Date().toISOString();
  const id = input.id ?? `msg_${(typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`)}`;
  if (!/^msg_[a-zA-Z0-9_-]{8,90}$/.test(id)) return { status: 'invalid-data', value: null };
  const existing = records.find((record) => record.id === id);
  const record: MessageLabRecord = { ...input, id, ownerId: keyFor(owner), createdAt: input.createdAt ?? existing?.createdAt ?? now, updatedAt: input.updatedAt ?? now };
  if (!isMessageRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };
  const next = existing ? records.map((current) => current.id === id ? record : current) : [record, ...records];
  const saved = write(owner, next, storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function deleteMessageLabRecord(owner: StorageOwner, id: string, storage?: StorageLike): MessageStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.some((record) => record.id === id)) return { status: 'missing', value: null };
  const saved = write(owner, loaded.value.filter((record) => record.id !== id), storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

export const COMPOSE_DRAFT_KEY = 'bodysignal-message-lab-compose';

export interface ComposeDraft {
  direction: MessageDirection;
  message: string;
  context: string;
  rewriteMode: string;
  personId?: string;
  threadId?: string;
  updatedAt: string;
}

/** In-progress compose text survives opening a related tool and returning. Never sent anywhere. */
export function saveComposeDraft(owner: StorageOwner, draft: Omit<ComposeDraft, 'updatedAt'>, storage?: StorageLike): void {
  const target = storageFor(storage);
  if (!target) return;
  try {
    target.setItem(`${keyFor(owner)}:compose`, JSON.stringify({ ...draft, updatedAt: new Date().toISOString() } satisfies ComposeDraft));
  } catch { /* draft persistence is best-effort */ }
}

export function loadComposeDraft(owner: StorageOwner, storage?: StorageLike): ComposeDraft | null {
  const target = storageFor(storage);
  if (!target) return null;
  try {
    const raw = target.getItem(`${keyFor(owner)}:compose`);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!object(value) || (value.direction !== 'incoming' && value.direction !== 'outgoing')) return null;
    if (typeof value.message !== 'string' || typeof value.context !== 'string' || typeof value.rewriteMode !== 'string') return null;
    if (value.message.length > 6000 || value.context.length > 1200) return null;
    return {
      direction: value.direction, message: value.message, context: value.context, rewriteMode: value.rewriteMode,
      ...(typeof value.personId === 'string' ? { personId: value.personId } : {}),
      ...(typeof value.threadId === 'string' ? { threadId: value.threadId } : {}),
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '',
    };
  } catch { return null; }
}

export function clearComposeDraft(owner: StorageOwner, storage?: StorageLike): void {
  const target = storageFor(storage);
  if (!target) return;
  try { target.removeItem(`${keyFor(owner)}:compose`); } catch { /* best-effort */ }
}

export function clearMessageLabRecords(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try { target.removeItem(keyFor(owner)); return 'cleared'; } catch { return 'remove-failed'; }
}
