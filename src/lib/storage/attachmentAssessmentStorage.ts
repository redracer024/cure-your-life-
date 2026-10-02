// Owner-scoped persistence for Attachment Dynamics assessment results.
//
// Reuses the same key-namespacing convention as the rest of BodySignal: results
// are isolated per browser owner (stable Supabase user id, hashed) and never
// keyed by email or display name. This stores only the derived result; raw
// responses are contained inside it so a result is self-describing.

import { getOwnerKey, type StorageLike, type StorageOwner } from './ownerScopedStorage';
import type { AttachmentAssessmentResult } from '../../types/attachment';

export const ATTACHMENT_RESULT_STORAGE_KEY = 'bodysignal_attachment_result';
export const ATTACHMENT_RESULT_STORAGE_VERSION = 'v1';

export type AttachmentResultSaveStatus = 'saved' | 'unavailable' | 'invalid-owner' | 'write-failed';
export type AttachmentResultLoadStatus = 'loaded' | 'missing' | 'unavailable' | 'invalid-data' | 'read-failed';
export type AttachmentResultClearStatus = 'cleared' | 'unavailable' | 'invalid-owner' | 'remove-failed';

export interface AttachmentResultSaveResponse {
  status: AttachmentResultSaveStatus;
}
export type AttachmentResultLoadResponse =
  | { status: 'loaded'; result: AttachmentAssessmentResult }
  | { status: Exclude<AttachmentResultLoadStatus, 'loaded'>; result: null };

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function resolveOwner(owner: StorageOwner): StorageOwner | null {
  if (owner.kind === 'anonymous') return { kind: 'anonymous' };
  const userId = owner.userId.trim();
  if (userId.length === 0) return null;
  return { kind: 'user', userId };
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(ATTACHMENT_RESULT_STORAGE_KEY, ATTACHMENT_RESULT_STORAGE_VERSION, owner);
}

function isResult(value: unknown): value is AttachmentAssessmentResult {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<AttachmentAssessmentResult>;
  return (
    typeof candidate.definitionId === 'string' &&
    typeof candidate.definitionVersion === 'string' &&
    Array.isArray(candidate.scores) &&
    Array.isArray(candidate.responses) &&
    typeof candidate.createdAt === 'string'
  );
}

export function saveAttachmentResult(
  result: AttachmentAssessmentResult,
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentResultSaveResponse {
  const target = resolveStorage(storage);
  if (target === null) return { status: 'unavailable' };
  const normalized = resolveOwner(owner);
  if (normalized === null) return { status: 'invalid-owner' };
  try {
    target.setItem(keyFor(normalized), JSON.stringify(result));
  } catch {
    return { status: 'write-failed' };
  }
  return { status: 'saved' };
}

export function loadAttachmentResult(
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentResultLoadResponse {
  const target = resolveStorage(storage);
  if (target === null) return { status: 'unavailable', result: null };
  const normalized = resolveOwner(owner);
  if (normalized === null) return { status: 'invalid-data', result: null };

  let raw: string | null;
  try {
    raw = target.getItem(keyFor(normalized));
  } catch {
    return { status: 'read-failed', result: null };
  }
  if (raw === null) return { status: 'missing', result: null };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 'invalid-data', result: null };
  }
  if (!isResult(parsed)) return { status: 'invalid-data', result: null };
  return { status: 'loaded', result: parsed };
}

export function clearAttachmentResult(
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentResultClearStatus {
  const target = resolveStorage(storage);
  if (target === null) return 'unavailable';
  const normalized = resolveOwner(owner);
  if (normalized === null) return 'invalid-owner';
  try {
    target.removeItem(keyFor(normalized));
  } catch {
    return 'remove-failed';
  }
  return 'cleared';
}

export function attachmentResultStorageKey(owner: StorageOwner): string {
  const normalized = resolveOwner(owner) ?? { kind: 'anonymous' as const };
  return keyFor(normalized);
}
