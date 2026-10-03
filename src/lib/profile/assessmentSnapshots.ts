// Generic, versioned assessment snapshot access for the profile layer.
//
// BodySignalAssessmentSnapshot is a GENERIC reference model: it points at
// assessment records that live in their own feature storage. Attachment
// snapshots remain the single source of truth in attachmentJourneyStorage;
// this module adapts them without duplicating or rewriting them.
//
// Language rules enforced here:
//  - summaries are factual ("Attachment self-report, general scope")
//  - no identity labels ("You are anxiously attached" is never produced)
//  - history is preserved: a new completion is a new snapshot, never an
//    overwrite of a previous one

import {
  listAttachmentSnapshots,
  type AttachmentSnapshotListStatus,
} from '../storage/attachmentJourneyStorage';
import type { AttachmentResultSnapshot } from '../../types/attachment';
import { ownerKeyFor } from './userProfile';
import type { StorageLike, StorageOwner } from '../storage/ownerScopedStorage';

export const PROFILE_SNAPSHOT_MODEL_VERSION = 1;

export type BodySignalAssessmentType = 'attachment' | (string & {});

export interface BodySignalAssessmentSnapshot<TStructured = unknown> {
  /** Stable id of the underlying snapshot. Immutable once saved. */
  id: string;
  /** Opaque hashed owner namespace. Never rendered. */
  ownerId: string;
  assessmentType: BodySignalAssessmentType;
  /** Version of the assessment that produced the snapshot. */
  assessmentVersion: string;
  /** Version of the scoring code, where the source records one. */
  scoringVersion?: string;
  completedAt: string;
  /** Context the assessment was taken in (e.g. 'general' | 'current-relationship'). */
  scope?: string;
  /** Optional person/relationship id the snapshot refers to, when the source has one. */
  targetId?: string;
  /** Factual one-line description. Never an identity label. */
  summary: string;
  /** Source-specific structured fields, passed through unchanged. */
  structuredResults: TStructured;
}

export interface AssessmentSnapshotAccessResult {
  status: 'loaded' | 'missing' | 'unavailable' | 'invalid-data' | 'read-failed';
  snapshots: BodySignalAssessmentSnapshot[];
}

const INTERPRETATION_READINESS_LABELS: Record<string, string> = {
  'enough-context': 'enough context for a careful read',
  'some-limits': 'some limits on interpretation',
  'substantial-limits': 'substantial limits on interpretation',
  'insufficient-context': 'insufficient context for interpretation',
};

/**
 * Factual summary for an Attachment snapshot. Deliberately describes the
 * measurement and its context — never the person.
 */
export function describeAttachmentSnapshot(snapshot: AttachmentResultSnapshot): string {
  const scope = snapshot.scope ?? 'general';
  const readiness = INTERPRETATION_READINESS_LABELS[snapshot.interpretationReadiness ?? ''] ?? 'interpretation readiness recorded';
  const parts = [`Attachment self-report (${scope} scope)`, readiness];
  if (snapshot.relationshipTarget) parts.push(`about one relationship (${snapshot.relationshipTarget})`);
  return parts.join(' — ');
}

/**
 * Adapter: reference an existing Attachment snapshot without copying it into
 * profile storage. Structured results keep the source's own shape.
 */
export function attachmentSnapshotToAssessmentSnapshot(
  snapshot: AttachmentResultSnapshot,
  owner: StorageOwner,
): BodySignalAssessmentSnapshot {
  return {
    id: snapshot.snapshotId,
    ownerId: ownerKeyFor(owner),
    assessmentType: 'attachment',
    assessmentVersion: snapshot.assessmentVersion,
    scoringVersion: snapshot.scoringVersion,
    completedAt: snapshot.createdAt,
    scope: snapshot.scope,
    ...(snapshot.relationshipTarget ? { targetId: snapshot.relationshipTarget } : {}),
    summary: describeAttachmentSnapshot(snapshot),
    structuredResults: {
      general: snapshot.general,
      currentRelationship: snapshot.currentRelationship,
      state: snapshot.state,
      interpretationReadiness: snapshot.interpretationReadiness,
      securityCapacityCount: snapshot.securityCapacities?.length ?? 0,
    },
  };
}

export type AssessmentTypeFilter = { assessmentType?: BodySignalAssessmentType };

/**
 * Lists assessment snapshots for an owner across integrated assessments,
 * newest first. History is preserved by the source stores; this read never
 * writes, so it can never overwrite anything.
 */
export function listAssessmentSnapshots(owner: StorageOwner, filters: AssessmentTypeFilter = {}, storage?: StorageLike): AssessmentSnapshotAccessResult {
  if (filters.assessmentType !== undefined && filters.assessmentType !== 'attachment') {
    // Only Attachment is integrated so far; unknown types have no source yet.
    return { status: 'missing', snapshots: [] };
  }
  const result = listAttachmentSnapshots(owner, {}, storage);
  const status: AttachmentSnapshotListStatus = result.status;
  if (status !== 'loaded') {
    return { status, snapshots: [] };
  }
  const adapted = result.snapshots
    .map((snapshot) => attachmentSnapshotToAssessmentSnapshot(snapshot, owner))
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  return { status: 'loaded', snapshots: adapted };
}

/** Newest snapshot of one assessment type, or null. */
export function latestAssessmentSnapshot(owner: StorageOwner, filters: AssessmentTypeFilter = {}, storage?: StorageLike): BodySignalAssessmentSnapshot | null {
  const result = listAssessmentSnapshots(owner, filters, storage);
  return result.status === 'loaded' ? result.snapshots[0] ?? null : null;
}

/** Presentation line for About Me. Source-labeled, never an identity label. */
export function describeLatestSnapshotForProfile(snapshot: BodySignalAssessmentSnapshot | null): string | null {
  if (!snapshot) return null;
  const date = new Date(snapshot.completedAt);
  const when = Number.isFinite(date.getTime()) ? date.toLocaleDateString() : '';
  if (snapshot.assessmentType === 'attachment') {
    return when ? `Your latest Attachment assessment showed a ${snapshot.summary} (saved ${when}).` : `Your latest Attachment assessment showed a ${snapshot.summary}.`;
  }
  return when ? `${snapshot.summary} (saved ${when}).` : snapshot.summary;
}
