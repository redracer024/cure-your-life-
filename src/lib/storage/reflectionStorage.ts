// Account-scoped persistence for Reflections / Daily Prompts.
//
// Legacy single-key data (`cure-life-reflection-logs`, unknown owner) is
// migrated conservatively to the anonymous namespace and capped at 25 entries,
// mirroring the pre-Batch-13 trim-on-write behaviour.
import {
  loadOwnerList,
  saveOwnerList,
  clearOwnerList,
  ownerListKey,
  type OwnerListConfig,
  type StorageLike,
  type StorageItem,
  type StorageOwner,
  type OwnerListLoadResult,
  type OwnerListSaveStatus,
  type OwnerListClearStatus,
} from './ownerScopedStorage';

const REFLECTION_BASE_KEY = 'cure-life-reflection-logs';
const REFLECTION_NAMESPACE_VERSION = 'v2';
const REFLECTION_CAPACITY = 25;
const REFLECTION_DRAFT_BASE_KEY = 'cure-life-reflection-drafts';
const REFLECTION_DRAFT_VERSION = 'v1';

export interface DailyReflectionDraft {
  promptTitle: string;
  prompt: string;
  category: string;
  bodyZone: string;
  entry: string;
  updatedAt: number;
}

export type ReflectionDraftLoadResult =
  | { status: 'loaded'; draft: DailyReflectionDraft }
  | { status: 'missing' | 'unavailable' | 'invalid-data'; draft: null };

export const REFLECTION_STORAGE_KEY = REFLECTION_BASE_KEY;

export const REFLECTION_STORAGE_CONFIG: OwnerListConfig = {
  baseKey: REFLECTION_BASE_KEY,
  version: REFLECTION_NAMESPACE_VERSION,
  capacity: REFLECTION_CAPACITY,
};

export function getReflectionOwnerKey(owner: StorageOwner): string {
  return ownerListKey(owner, REFLECTION_STORAGE_CONFIG);
}

export function loadReflectionLogs(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListLoadResult {
  return loadOwnerList(owner, REFLECTION_STORAGE_CONFIG, storage);
}

export function saveReflectionLogs(
  items: StorageItem[],
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListSaveStatus {
  return saveOwnerList(items, owner, REFLECTION_STORAGE_CONFIG, storage);
}

export function clearReflectionLogs(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListClearStatus {
  const recordsStatus = clearOwnerList(owner, REFLECTION_STORAGE_CONFIG, storage);
  if (recordsStatus !== 'cleared') return recordsStatus;
  return clearReflectionDrafts(owner, storage);
}

function resolveDraftStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
}

function reflectionDraftOwnerKey(owner: StorageOwner): string {
  return `${REFLECTION_DRAFT_BASE_KEY}:${REFLECTION_DRAFT_VERSION}:${getReflectionOwnerKey(owner)}`;
}

export function getReflectionDraftId(promptTitle: string): string {
  return encodeURIComponent(promptTitle.normalize('NFKC').trim().toLowerCase());
}

function isDailyReflectionDraft(value: unknown): value is DailyReflectionDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Partial<DailyReflectionDraft>;
  return typeof draft.promptTitle === 'string' &&
    typeof draft.prompt === 'string' &&
    typeof draft.category === 'string' &&
    typeof draft.bodyZone === 'string' &&
    typeof draft.entry === 'string' &&
    Number.isFinite(draft.updatedAt);
}

export function loadReflectionDraft(
  owner: StorageOwner,
  promptTitle: string,
  storage?: StorageLike,
): ReflectionDraftLoadResult {
  const target = resolveDraftStorage(storage);
  if (!target) return { status: 'unavailable', draft: null };
  let raw: string | null;
  try { raw = target.getItem(reflectionDraftOwnerKey(owner)); }
  catch { return { status: 'unavailable', draft: null }; }
  if (raw === null) return { status: 'missing', draft: null };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { return { status: 'invalid-data', draft: null }; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { status: 'invalid-data', draft: null };
  const candidate = (parsed as Record<string, unknown>)[getReflectionDraftId(promptTitle)];
  if (candidate === undefined) return { status: 'missing', draft: null };
  return isDailyReflectionDraft(candidate)
    ? { status: 'loaded', draft: candidate }
    : { status: 'invalid-data', draft: null };
}

export function saveReflectionDraft(
  draft: DailyReflectionDraft,
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListSaveStatus {
  const target = resolveDraftStorage(storage);
  if (!target) return 'unavailable';
  if (!isDailyReflectionDraft(draft)) return 'invalid-owner';
  const key = reflectionDraftOwnerKey(owner);
  try {
    const raw = target.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'write-failed';
    const drafts = parsed as Record<string, DailyReflectionDraft>;
    const id = getReflectionDraftId(draft.promptTitle);
    target.setItem(key, JSON.stringify({ ...drafts, [id]: draft }));
    return 'saved';
  } catch {
    return 'write-failed';
  }
}

export function clearReflectionDraft(
  owner: StorageOwner,
  promptTitle: string,
  storage?: StorageLike,
): OwnerListClearStatus {
  const target = resolveDraftStorage(storage);
  if (!target) return 'unavailable';
  const key = reflectionDraftOwnerKey(owner);
  try {
    const raw = target.getItem(key);
    if (raw === null) return 'cleared';
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'remove-failed';
    const drafts = { ...(parsed as Record<string, unknown>) };
    delete drafts[getReflectionDraftId(promptTitle)];
    if (Object.keys(drafts).length === 0) target.removeItem(key);
    else target.setItem(key, JSON.stringify(drafts));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}

export function clearReflectionDrafts(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListClearStatus {
  const target = resolveDraftStorage(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(reflectionDraftOwnerKey(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}