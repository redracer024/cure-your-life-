import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import type { MessageDirection } from './messageLabContract';

export const THREAD_STORAGE_KEY = 'bodysignal-message-threads';
export const THREAD_STORAGE_VERSION = 'v1';
const SCHEMA_VERSION = 1;

export type ThreadMessageKind = 'incoming' | 'outgoing' | 'draft';
export interface ThreadMessage { id: string; kind: ThreadMessageKind; text: string; createdAt: string }
export interface ThreadAnalysisRef { recordId: string; messageIds: string[]; direction: MessageDirection; createdAt: string }
export interface MessageThread {
  id: string;
  ownerId: string;
  title: string;
  personId?: string;
  relationshipType?: string;
  privateLabel?: string;
  messages: ThreadMessage[];
  analyses: ThreadAnalysisRef[];
  createdAt: string;
  updatedAt: string;
}
interface Envelope { schemaVersion: 1; threads: MessageThread[] }
export type ThreadResult<T> = { status: 'ok'; value: T } | { status: 'missing' | 'invalid-data' | 'unavailable' | 'write-failed'; value: null };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const keyFor = (owner: StorageOwner) => getOwnerKey(THREAD_STORAGE_KEY, THREAD_STORAGE_VERSION, owner);
function targetFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
}
const rid = (prefix: string) => `${prefix}_${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`}`;

function validMessage(m: unknown): m is ThreadMessage {
  return isObj(m) && typeof m.id === 'string' && /^thmsg_[A-Za-z0-9_-]{8,90}$/.test(m.id)
    && (m.kind === 'incoming' || m.kind === 'outgoing' || m.kind === 'draft')
    && typeof m.text === 'string' && m.text.trim().length > 0 && m.text.length <= 6000
    && typeof m.createdAt === 'string' && Number.isFinite(Date.parse(m.createdAt));
}
function validRef(r: unknown): r is ThreadAnalysisRef {
  return isObj(r) && typeof r.recordId === 'string' && r.recordId.startsWith('msg_')
    && Array.isArray(r.messageIds) && r.messageIds.every((id) => typeof id === 'string')
    && (r.direction === 'incoming' || r.direction === 'outgoing')
    && typeof r.createdAt === 'string' && Number.isFinite(Date.parse(r.createdAt));
}
function validThread(t: unknown, key: string): t is MessageThread {
  return isObj(t) && typeof t.id === 'string' && /^thread_[A-Za-z0-9_-]{8,90}$/.test(t.id) && t.ownerId === key
    && typeof t.title === 'string' && t.title.trim().length > 0 && t.title.length <= 120
    && (t.personId === undefined || typeof t.personId === 'string') && (t.relationshipType === undefined || typeof t.relationshipType === 'string')
    && (t.privateLabel === undefined || (typeof t.privateLabel === 'string' && t.privateLabel.length <= 80))
    && Array.isArray(t.messages) && t.messages.every(validMessage) && Array.isArray(t.analyses) && t.analyses.every(validRef)
    && typeof t.createdAt === 'string' && Number.isFinite(Date.parse(t.createdAt))
    && typeof t.updatedAt === 'string' && Number.isFinite(Date.parse(t.updatedAt));
}
function read(owner: StorageOwner, storage?: StorageLike): ThreadResult<MessageThread[]> {
  const target = targetFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const key = keyFor(owner);
  try {
    const raw = target.getItem(key);
    if (!raw) return { status: 'missing', value: null };
    const data: unknown = JSON.parse(raw);
    if (!isObj(data) || data.schemaVersion !== SCHEMA_VERSION || !Array.isArray(data.threads) || !data.threads.every((t) => validThread(t, key))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: data.threads };
  } catch { return { status: 'invalid-data', value: null }; }
}
function write(owner: StorageOwner, threads: MessageThread[], storage?: StorageLike): ThreadResult<MessageThread[]> {
  const target = targetFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ schemaVersion: SCHEMA_VERSION, threads } satisfies Envelope));
    return { status: 'ok', value: threads };
  } catch { return { status: 'write-failed', value: null }; }
}

export function listThreads(owner: StorageOwner, storage?: StorageLike): ThreadResult<MessageThread[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
}
export function getThread(owner: StorageOwner, id: string, storage?: StorageLike): ThreadResult<MessageThread> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const found = loaded.value.find((t) => t.id === id);
  return found ? { status: 'ok', value: found } : { status: 'missing', value: null };
}
export function createThread(owner: StorageOwner, input: { title: string; personId?: string; relationshipType?: string; privateLabel?: string }, storage?: StorageLike): ThreadResult<MessageThread> {
  const loaded = read(owner, storage);
  const threads = loaded.status === 'ok' ? loaded.value : loaded.status === 'missing' ? [] : null;
  if (!threads) return { status: loaded.status, value: null };
  const now = new Date().toISOString();
  const thread: MessageThread = {
    id: rid('thread'), ownerId: keyFor(owner), title: input.title.trim().slice(0, 120) || 'Thread',
    ...(input.personId ? { personId: input.personId } : {}), ...(input.relationshipType ? { relationshipType: input.relationshipType } : {}),
    ...(input.privateLabel?.trim() ? { privateLabel: input.privateLabel.trim().slice(0, 80) } : {}),
    messages: [], analyses: [], createdAt: now, updatedAt: now,
  };
  if (!validThread(thread, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(owner, [thread, ...threads], storage);
  return saved.status === 'ok' ? { status: 'ok', value: thread } : { status: saved.status, value: null };
}
export function updateThread(owner: StorageOwner, id: string, patch: { title?: string; privateLabel?: string; personId?: string }, storage?: StorageLike): ThreadResult<MessageThread> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((t) => t.id === id);
  if (!current) return { status: 'missing', value: null };
  const updated: MessageThread = {
    ...current,
    ...(patch.title?.trim() ? { title: patch.title.trim().slice(0, 120) } : {}),
    ...(patch.privateLabel !== undefined ? (patch.privateLabel.trim() ? { privateLabel: patch.privateLabel.trim().slice(0, 80) } : { privateLabel: undefined }) : {}),
    ...(patch.personId !== undefined ? (patch.personId ? { personId: patch.personId } : { personId: undefined }) : {}),
    updatedAt: new Date().toISOString(),
  };
  const cleaned: MessageThread = { ...updated };
  if (cleaned.privateLabel === undefined) delete (cleaned as Partial<MessageThread>).privateLabel;
  if (!validThread({ ...cleaned, privateLabel: cleaned.privateLabel ?? undefined }, keyFor(owner)) && cleaned.privateLabel !== undefined) return { status: 'invalid-data', value: null };
  const saved = write(owner, loaded.value.map((t) => (t.id === id ? cleaned : t)), storage);
  return saved.status === 'ok' ? { status: 'ok', value: cleaned } : { status: saved.status, value: null };
}
export function deleteThread(owner: StorageOwner, id: string, storage?: StorageLike): ThreadResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.some((t) => t.id === id)) return { status: 'missing', value: null };
  const saved = write(owner, loaded.value.filter((t) => t.id !== id), storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}
export function addThreadMessage(owner: StorageOwner, threadId: string, input: { kind: ThreadMessageKind; text: string }, storage?: StorageLike): ThreadResult<ThreadMessage> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((t) => t.id === threadId);
  if (!current) return { status: 'missing', value: null };
  const text = input.text.trim();
  if (!text || text.length > 6000) return { status: 'invalid-data', value: null };
  const msg: ThreadMessage = { id: rid('thmsg'), kind: input.kind, text, createdAt: new Date().toISOString() };
  if (!validMessage(msg)) return { status: 'invalid-data', value: null };
  const updated: MessageThread = { ...current, messages: [...current.messages, msg], updatedAt: new Date().toISOString() };
  const saved = write(owner, loaded.value.map((t) => (t.id === threadId ? updated : t)), storage);
  return saved.status === 'ok' ? { status: 'ok', value: msg } : { status: saved.status, value: null };
}
export function removeThreadMessage(owner: StorageOwner, threadId: string, messageId: string, storage?: StorageLike): ThreadResult<MessageThread> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((t) => t.id === threadId);
  if (!current) return { status: 'missing', value: null };
  const updated: MessageThread = { ...current, messages: current.messages.filter((m) => m.id !== messageId), updatedAt: new Date().toISOString() };
  const saved = write(owner, loaded.value.map((t) => (t.id === threadId ? updated : t)), storage);
  return saved.status === 'ok' ? { status: 'ok', value: updated } : { status: saved.status, value: null };
}
export function linkThreadAnalysis(owner: StorageOwner, threadId: string, ref: { recordId: string; messageIds: string[]; direction: MessageDirection }, storage?: StorageLike): ThreadResult<ThreadAnalysisRef> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((t) => t.id === threadId);
  if (!current) return { status: 'missing', value: null };
  const entry: ThreadAnalysisRef = { ...ref, createdAt: new Date().toISOString() };
  if (!validRef(entry)) return { status: 'invalid-data', value: null };
  const updated: MessageThread = { ...current, analyses: [entry, ...current.analyses], updatedAt: new Date().toISOString() };
  const saved = write(owner, loaded.value.map((t) => (t.id === threadId ? updated : t)), storage);
  return saved.status === 'ok' ? { status: 'ok', value: entry } : { status: saved.status, value: null };
}

/** Build the ordered transcript sent for analysis: selected earlier messages plus the current text. */
export function buildThreadTranscript(included: ThreadMessage[], current: { kind: ThreadMessageKind | MessageDirection; text: string }): string {
  const label = (kind: string) => kind === 'incoming' ? 'They wrote' : kind === 'draft' ? 'Unsent draft (not sent)' : 'You wrote or plan to send';
  const lines: string[] = [];
  for (const m of included) lines.push(`${label(m.kind)}: ${m.text.trim()}`);
  lines.push(`${label(current.kind)}: ${current.text.trim()}`);
  return lines.join('\n\n').slice(0, 12000);
}
