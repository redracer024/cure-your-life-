import type { AttachmentRelationshipTargetId, AttachmentResultSnapshot } from '../../types/attachment';
import { areAttachmentSnapshotsComparable } from '../attachment/scoring';
import { getOwnerKey, type StorageLike, type StorageOwner } from './ownerScopedStorage';

export const ATTACHMENT_SNAPSHOT_STORAGE_KEY = 'bodysignal_attachment_snapshots';
export const ATTACHMENT_SNAPSHOT_STORAGE_VERSION = 'v1';
export const ATTACHMENT_SNAPSHOT_SCHEMA_VERSION = 1;

export type AttachmentSnapshotStorageStatus = 'saved' | 'unavailable' | 'invalid-owner' | 'invalid-data' | 'write-failed';
export type AttachmentSnapshotClearStatus = 'cleared' | 'unavailable' | 'invalid-owner' | 'remove-failed';
export type AttachmentSnapshotListStatus = 'loaded' | 'missing' | 'unavailable' | 'invalid-data' | 'read-failed';
export type AttachmentSnapshotListResult =
  | { status: 'loaded'; snapshots: AttachmentResultSnapshot[] }
  | { status: Exclude<AttachmentSnapshotListStatus, 'loaded'>; snapshots: [] };

interface SnapshotEnvelope {
  schemaVersion: typeof ATTACHMENT_SNAPSHOT_SCHEMA_VERSION;
  snapshots: AttachmentResultSnapshot[];
}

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
  return getOwnerKey(ATTACHMENT_SNAPSHOT_STORAGE_KEY, ATTACHMENT_SNAPSHOT_STORAGE_VERSION, owner);
}

export function isAttachmentResultSnapshot(value: unknown): value is AttachmentResultSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<AttachmentResultSnapshot>;
  const numericOrNull = (n: unknown) => n === null || (typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1);
  const optionalNumericOrNull = (n: unknown) => n === undefined || numericOrNull(n);
  const dimensions = [item.general?.anxiety, item.general?.avoidance, item.currentRelationship?.anxiety, item.currentRelationship?.avoidance, item.state?.activation];
  return typeof item.snapshotId === 'string' && item.snapshotId.length > 0 &&
    typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt)) &&
    item.development === false &&
    typeof item.definitionId === 'string' && typeof item.definitionVersion === 'string' &&
    typeof item.assessmentVersion === 'string' && typeof item.scoringVersion === 'string' &&
    ['general', 'current-relationship', 'recent-interaction'].includes(item.scope ?? '') &&
    optionalNumericOrNull(item.securityCapacityOverall) &&
    (item.relationshipTarget === undefined || typeof item.relationshipTarget === 'string') &&
    typeof item.general === 'object' && item.general !== null &&
    typeof item.currentRelationship === 'object' && item.currentRelationship !== null &&
    typeof item.state === 'object' && item.state !== null &&
    dimensions.every(optionalNumericOrNull) &&
    (item.securityCapacities === undefined || (Array.isArray(item.securityCapacities) && item.securityCapacities.every((entry) => typeof entry.capacityId === 'string' && optionalNumericOrNull(entry.normalized)))) &&
    (item.securityComposites === undefined || (Array.isArray(item.securityComposites) && item.securityComposites.every((entry) => typeof entry.compositeId === 'string' && typeof entry.label === 'string' && optionalNumericOrNull(entry.normalized) && Array.isArray(entry.memberCapacityIds)))) &&
    ['enough-context', 'some-limits', 'substantial-limits', 'insufficient-context'].includes(item.interpretationReadiness ?? '') &&
    (item.relationshipLabel === undefined || typeof item.relationshipLabel === 'string') &&
    (item.substanceState === undefined || typeof item.substanceState === 'string') &&
    (item.contextIds === undefined || Array.isArray(item.contextIds)) && (item.completeness === undefined || (typeof item.completeness === 'object' && item.completeness !== null));
}

function chronological(snapshots: AttachmentResultSnapshot[]): AttachmentResultSnapshot[] {
  return [...snapshots].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

function readSnapshots(target: StorageLike, key: string): AttachmentSnapshotListResult {
  let raw: string | null;
  try { raw = target.getItem(key); } catch { return { status: 'read-failed', snapshots: [] }; }
  if (raw === null) return { status: 'missing', snapshots: [] };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { status: 'invalid-data', snapshots: [] }; }
  const snapshots = Array.isArray(parsed) ? parsed :
    typeof parsed === 'object' && parsed !== null && (parsed as Partial<SnapshotEnvelope>).schemaVersion === ATTACHMENT_SNAPSHOT_SCHEMA_VERSION
      ? (parsed as SnapshotEnvelope).snapshots : null;
  if (!Array.isArray(snapshots) || !snapshots.every(isAttachmentResultSnapshot)) return { status: 'invalid-data', snapshots: [] };
  return { status: 'loaded', snapshots: chronological(snapshots) };
}

export function listAttachmentSnapshots(
  owner: StorageOwner,
  filters: { relationshipTarget?: AttachmentRelationshipTargetId; scope?: AttachmentResultSnapshot['scope'] } = {},
  storage?: StorageLike,
): AttachmentSnapshotListResult {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target || !normalized) return { status: 'unavailable', snapshots: [] };
  const result = readSnapshots(target, keyFor(normalized));
  if (result.status !== 'loaded') return result;
  return {
    status: 'loaded',
    snapshots: result.snapshots.filter((snapshot) =>
      (!filters.relationshipTarget || snapshot.relationshipTarget === filters.relationshipTarget) &&
      (!filters.scope || snapshot.scope === filters.scope),
    ),
  };
}

export function saveAttachmentSnapshot(
  snapshot: AttachmentResultSnapshot,
  owner: StorageOwner,
  storage?: StorageLike,
): AttachmentSnapshotStorageStatus {
  if (!isAttachmentResultSnapshot(snapshot)) return 'invalid-data';
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  const current = readSnapshots(target, keyFor(normalized));
  if (current.status === 'invalid-data') return 'invalid-data';
  if (current.status === 'read-failed') return 'write-failed';
  const snapshots = current.status === 'loaded' ? current.snapshots : [];
  const existing = snapshots.find((entry) => entry.snapshotId === snapshot.snapshotId);
  // Snapshot IDs are immutable: accidental duplicate saves cannot rewrite the
  // original point in the Journey timeline.
  if (existing) {
    const comparable = (a: AttachmentResultSnapshot, b: AttachmentResultSnapshot) =>
      a.snapshotId === b.snapshotId && a.createdAt === b.createdAt && a.assessmentVersion === b.assessmentVersion && a.scoringVersion === b.scoringVersion &&
      areAttachmentSnapshotsComparable(a, b) &&
      JSON.stringify(a.general) === JSON.stringify(b.general) && JSON.stringify(a.currentRelationship) === JSON.stringify(b.currentRelationship) &&
      JSON.stringify(a.securityCapacities) === JSON.stringify(b.securityCapacities) && JSON.stringify(a.securityComposites) === JSON.stringify(b.securityComposites) &&
      a.interpretationReadiness === b.interpretationReadiness && JSON.stringify(a.contextIds) === JSON.stringify(b.contextIds) && a.substanceState === b.substanceState;
    return comparable(existing, snapshot) ? 'saved' : 'invalid-data';
  }
  const next = chronological([snapshot, ...snapshots]);
  try {
    const envelope: SnapshotEnvelope = { schemaVersion: ATTACHMENT_SNAPSHOT_SCHEMA_VERSION, snapshots: next };
    target.setItem(keyFor(normalized), JSON.stringify(envelope));
    return 'saved';
  } catch { return 'write-failed'; }
}

export function clearAttachmentSnapshots(owner: StorageOwner, storage?: StorageLike): AttachmentSnapshotClearStatus {
  const target = resolveStorage(storage);
  const normalized = resolveOwner(owner);
  if (!target) return 'unavailable';
  if (!normalized) return 'invalid-owner';
  try { target.removeItem(keyFor(normalized)); return 'cleared'; } catch { return 'remove-failed'; }
}
