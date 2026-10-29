// Editorial lifecycle for Safety Constructs.
//
// Deliberately reused vocabulary: statuses come from PatternContentStatus
// (Genres 1–9), and the derived stage mirrors the Genre 10 stage ladder so
// editorial tooling speaks one language across content classes.
//
// Publication requirement for this class = BOTH required guides
// (Satirical + Recovery) present AND every review gate cleared:
//   editorial review + HUMAN SAFETY REVIEW (brief §29) before published:true.

import type { PatternContentStatus } from '../patterns/canonicalPattern';
import type { SafetyConstructDefinition } from './types';

export const SAFETY_EDITORIAL_STAGES = [
  'source-ready', // record exists, guides not yet drafted
  'draft-content', // guides present, all still draft
  'needs-review', // at least one guide awaits editorial review
  'approved', // every guide approved, human safety review still open
  'published', // published record
] as const;

export type SafetyEditorialStage = (typeof SAFETY_EDITORIAL_STAGES)[number];

export const SAFETY_EDITORIAL_STAGE_LABELS: Record<SafetyEditorialStage, string> = {
  'source-ready': 'Source ready (no guide content yet)',
  'draft-content': 'Draft content',
  'needs-review': 'Needs review',
  approved: 'Approved (unpublished)',
  published: 'Published',
};

const STATUS_ORDER: PatternContentStatus[] = ['draft', 'needs-review', 'approved', 'published', 'archived'];

function worstStatus(guides: SafetyConstructDefinition['guides']): PatternContentStatus | null {
  return guides.reduce<PatternContentStatus | null>((acc, guide) => {
    if (!acc) return guide.contentStatus;
    return STATUS_ORDER.indexOf(guide.contentStatus) < STATUS_ORDER.indexOf(acc) ? guide.contentStatus : acc;
  }, null);
}

/** Derive the per-record editorial stage. Null record = source-ready. */
export function deriveSafetyConstructEditorialStage(
  record: SafetyConstructDefinition | null | undefined,
): SafetyEditorialStage {
  if (!record) return 'source-ready';
  if (record.published && record.status === 'published') return 'published';
  const worst = worstStatus(record.guides);
  if (worst === null) return 'source-ready';
  if (record.guides.every((guide) => guide.contentStatus === 'draft')) return 'draft-content';
  if (record.status === 'needs-review' || record.guides.some((guide) => guide.contentStatus === 'needs-review' || guide.contentStatus === 'draft')) {
    return 'needs-review';
  }
  if (record.status === 'approved' && !record.humanSafetyReviewRequired && !record.editorialReviewRequired) return 'approved';
  return 'needs-review';
}

/** True when every human gate on this record is cleared. Never auto-derived
 *  from content alone: the human safety review flag is a recorded decision. */
export function isSafetyPublicationReady(record: SafetyConstructDefinition): boolean {
  return (
    record.guides.length === 2 &&
    record.guides.every((guide) => guide.contentStatus === 'approved') &&
    !record.editorialReviewRequired &&
    !record.humanSafetyReviewRequired
  );
}
