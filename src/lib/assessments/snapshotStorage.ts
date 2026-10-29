// Generic assessment snapshots (Part VI §40, §53; Part XIII §81).
//
// Owner-scoped, local-only, append-only: a new completion creates a NEW
// snapshot and never rewrites an older one. Every snapshot is pinned to the
// assessment id, its version, its tier, and its scoring version, so an old
// result is never silently reinterpreted by newer code.
//
// Attachment results keep their own storage (attachmentJourneyStorage) — this
// store covers the generic families, and My BodySignal history reads both.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import type { AssessmentRunResult, AssessmentTierId } from './types';

export const ASSESSMENT_SNAPSHOT_STORAGE_KEY = 'bodysignal-assessment-snapshots';
export const ASSESSMENT_SNAPSHOT_STORAGE_VERSION = 'v1';
export const ASSESSMENT_SNAPSHOT_SCHEMA_VERSION = 1;
export const ASSESSMENT_SNAPSHOT_LIMIT = 100;

export interface AssessmentSnapshotRecord {
  id: string;
  assessmentId: string;
  version: string;
  scoringVersion: string;
  tier: AssessmentTierId;
  completedAt: string;
  /** Factual one-liner — never an identity label. */
  summary: string;
  /** Structured result kept verbatim for later comparison. */
  result: AssessmentRunResult;
}

export type SnapshotSaveResult =
  | { status: 'saved'; snapshot: AssessmentSnapshotRecord }
  | { status: 'unavailable' | 'invalid-owner' | 'write-failed'; snapshot: null };

export type SnapshotListResult =
  | { status: 'loaded'; snapshots: AssessmentSnapshotRecord[] }
  | { status: 'unavailable' | 'invalid-data'; snapshots: [] };

function storageFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    const candidate = (globalThis as { localStorage?: StorageLike }).localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(ASSESSMENT_SNAPSHOT_STORAGE_KEY, ASSESSMENT_SNAPSHOT_STORAGE_VERSION, owner);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `asn_${crypto.randomUUID()}`;
  return `asn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseSnapshots(raw: string | null): SnapshotListResult {
  if (raw === null) return { status: 'loaded', snapshots: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 'invalid-data', snapshots: [] };
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.snapshots)) return { status: 'invalid-data', snapshots: [] };
  const snapshots = parsed.snapshots.filter((entry): entry is AssessmentSnapshotRecord => {
    if (!isRecord(entry)) return false;
    return (
      typeof entry.id === 'string' &&
      typeof entry.assessmentId === 'string' &&
      typeof entry.version === 'string' &&
      typeof entry.scoringVersion === 'string' &&
      (entry.tier === 'quick' || entry.tier === 'deep') &&
      typeof entry.completedAt === 'string' &&
      typeof entry.summary === 'string' &&
      isRecord(entry.result)
    );
  }) as AssessmentSnapshotRecord[];
  return { status: 'loaded', snapshots };
}

/** Appends a snapshot. Never mutates or replaces an existing one. */
export function saveGenericAssessmentSnapshot(
  owner: StorageOwner,
  result: AssessmentRunResult,
  summary: string,
  storage?: StorageLike,
): SnapshotSaveResult {
  const target = storageFor(storage);
  if (target === null) return { status: 'unavailable', snapshot: null };
  const ownerKey = keyFor(owner);
  if (!ownerKey) return { status: 'invalid-owner', snapshot: null };

  const record: AssessmentSnapshotRecord = {
    id: makeId(),
    assessmentId: result.assessmentId,
    version: result.version,
    scoringVersion: result.scoringVersion,
    tier: result.tier,
    completedAt: result.completedAt,
    summary,
    result,
  };
  const existing = parseSnapshots(target.getItem(ownerKey));
  const next = [record, ...(existing.status === 'loaded' ? existing.snapshots : [])].slice(0, ASSESSMENT_SNAPSHOT_LIMIT);
  try {
    target.setItem(ownerKey, JSON.stringify({ schemaVersion: ASSESSMENT_SNAPSHOT_SCHEMA_VERSION, snapshots: next }));
  } catch {
    return { status: 'write-failed', snapshot: null };
  }
  return { status: 'saved', snapshot: record };
}

/** Newest first. Older snapshots are preserved exactly as saved. */
export function listGenericAssessmentSnapshots(
  owner: StorageOwner,
  filter: { assessmentId?: string } = {},
  storage?: StorageLike,
): SnapshotListResult {
  const target = storageFor(storage);
  if (target === null) return { status: 'unavailable', snapshots: [] };
  const ownerKey = keyFor(owner);
  if (!ownerKey) return { status: 'unavailable', snapshots: [] };
  const loaded = parseSnapshots(target.getItem(ownerKey));
  if (loaded.status !== 'loaded') return loaded;
  const snapshots = loaded.snapshots
    .filter((entry) => filter.assessmentId === undefined || entry.assessmentId === filter.assessmentId)
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  return { status: 'loaded', snapshots };
}
