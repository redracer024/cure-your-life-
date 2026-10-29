// Editorial lifecycle for Relationship Dynamics (model V.4).
//
// Two levels, deliberately:
//   - MODULE lifecycle: each reader module carries its own PatternContentStatus
//     (draft → needs-review → approved → published), shared vocabulary with
//     Genres 1–9.
//   - DYNAMIC editorial stage: DERIVED from the modules + record flags:
//       model-required → source-ready → draft-content → needs-review →
//       approved → published
//     plus the terminal planning markers cross-over-only and safety-class
//     (plan-row dispositions; a retired/deferred roster row has no record).
//
// Publication requirement = every REQUIRED module approved. The Satirical +
// Recovery pair rule of Genres 1–9 does not apply to this content class.

import { REVIEW_PENDING_STAGES } from '../patterns/editorialPromotion';
import type { PatternContentStatus } from '../patterns/canonicalPattern';
import type { DynamicContentClass, DynamicModuleKind, RelationshipDynamicDefinition } from './types';
import { REQUIRED_DYNAMIC_MODULES } from './types';

export const DYNAMIC_EDITORIAL_STAGES = [
  'model-required', // roster row ruled, no source package yet
  'source-ready', // record exists, modules not yet drafted
  'draft-content', // modules present, all still draft
  'needs-review', // at least one module awaits editorial review
  'approved', // every required module approved, not published
  'published', // published record
  'cross-over-only', // terminal planning marker: retired roster row, no record
  'safety-class', // terminal planning marker: safety-class construct deferred
] as const;

export type DynamicEditorialStage = (typeof DYNAMIC_EDITORIAL_STAGES)[number];

export const DYNAMIC_EDITORIAL_STAGE_LABELS: Record<DynamicEditorialStage, string> = {
  'model-required': 'Model required (await source)',
  'source-ready': 'Source ready (no module content yet)',
  'draft-content': 'Draft content',
  'needs-review': 'Needs review',
  approved: 'Approved (unpublished)',
  published: 'Published',
  'cross-over-only': 'Crossover-only (retired as a dynamic)',
  'safety-class': 'Safety class (moved to safety)',
};

export interface DynamicModuleCompleteness {
  required: readonly DynamicModuleKind[];
  present: DynamicModuleKind[];
  missing: DynamicModuleKind[];
  /** 0–1 over required modules. */
  ratio: number;
  complete: boolean;
  /** Highest-signal lifecycle state across required modules. */
  worstRequiredStatus: PatternContentStatus | null;
  /** True when every module (required + optional) is approved or better. */
  allApproved: boolean;
}

const STATUS_ORDER: PatternContentStatus[] = ['draft', 'needs-review', 'approved', 'published', 'archived'];

function isReviewPending(status: PatternContentStatus): boolean {
  return REVIEW_PENDING_STAGES.has(status);
}

/** Module completeness for a record (the unit of editorial completeness). */
export function moduleCompleteness(record: RelationshipDynamicDefinition): DynamicModuleCompleteness {
  const required = REQUIRED_DYNAMIC_MODULES[record.contentClass];
  const present = record.modules.map((module) => module.kind);
  const missing = required.filter((kind) => !present.includes(kind));
  const requiredStatuses = required.map((kind) => record.modules.find((module) => module.kind === kind)?.contentStatus ?? null);
  const worst = requiredStatuses.reduce<PatternContentStatus | null>((acc, status) => {
    if (!status) return acc;
    if (!acc) return status;
    return STATUS_ORDER.indexOf(status) < STATUS_ORDER.indexOf(acc) ? status : acc;
  }, null);
  return {
    required,
    present,
    missing,
    ratio: required.length === 0 ? 1 : (required.length - missing.length) / required.length,
    complete: missing.length === 0,
    worstRequiredStatus: worst,
    allApproved: required.length > 0 && required.every((kind) => {
      const status = record.modules.find((module) => module.kind === kind)?.contentStatus;
      return status === 'approved' || status === 'published';
    }),
  };
}

/**
 * Derive the per-dynamic editorial stage. `disposition` (plan-row ruling) can
 * short-circuit to the terminal planning markers; a record-less roster row
 * derives 'model-required'.
 */
export function deriveDynamicEditorialStage(
  record: RelationshipDynamicDefinition | null,
  options?: { disposition?: 'crossover-only' | 'safety-class' | 'active-loop' },
): DynamicEditorialStage {
  if (options?.disposition === 'crossover-only') return 'cross-over-only';
  if (options?.disposition === 'safety-class' && !record) return 'safety-class';
  if (!record) return 'model-required';
  if (record.published && record.status === 'published') return 'published';
  const completeness = moduleCompleteness(record);
  if (!completeness.complete) return 'source-ready';
  if (record.modules.every((module) => module.contentStatus === 'draft')) return 'draft-content';
  if (completeness.allApproved) return 'approved';
  if (record.modules.some((module) => isReviewPending(module.contentStatus)) || record.status === 'needs-review') return 'needs-review';
  return 'draft-content';
}

/** True when the record meets the module-completeness publication bar. */
export function isPublicationReady(record: RelationshipDynamicDefinition): boolean {
  const completeness = moduleCompleteness(record);
  return completeness.complete && completeness.allApproved && !record.editorialReviewRequired;
}
