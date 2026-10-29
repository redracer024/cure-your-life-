// SAFETY CONSTRUCT REGISTRY — the published-facing runtime record set.
//
// PUBLICATION-TARGET REGISTRY: this module statically holds only records that
// are part of the production runtime. Today it is EMPTY on purpose — both
// imported Genre 11 safety constructs are needs-review, published:false, and
// carry humanSafetyReviewRequired:true. An unpublished safety construct must
// never reach production search, browse, deep links, or recommendation
// surfaces (brief §30), so the published accessors can never resolve them.
//
// Draft records + manuscript prose are NOT in this module's graph. They load
// through the DEV-guarded ./draftRegistry (same build-time tree-shaking
// idiom as ../patterns/draftSources.ts and ../relationshipDynamics/
// draftSources.ts), so unpublished safety prose never enters a production
// bundle.
//
// Promotion path (future, human-gated): after human safety review a record
// moves into SAFETY_CONSTRUCTS below with status 'published' and
// published:true; only then do search, browse, and public detail accessors
// see it.
//
// This registry never intersects the person-pattern canonical registry,
// PATTERN_DYNAMICS_CATALOG, the person relationship graph, or the
// Relationship Dynamic registry — pinned by tests/safety-construct-catalog.ts.

import type { SafetyConstructDefinition } from './types';

/**
 * Published Safety Constructs. Empty until the first record passes human
 * safety review — no fabricated metadata records ship here.
 */
export const SAFETY_CONSTRUCTS: readonly SafetyConstructDefinition[] = [];

export interface SafetyConstructQuery {
  /**
   * Defaults to true. Production surfaces must never pass false; the explicit
   * option exists so editorial tooling can be unambiguous about intent.
   */
  publishedOnly?: boolean;
}

/** All registered constructs (published-only by default). */
export function getSafetyConstructs(query?: SafetyConstructQuery): readonly SafetyConstructDefinition[] {
  const publishedOnly = query?.publishedOnly ?? true;
  return publishedOnly ? SAFETY_CONSTRUCTS.filter((record) => record.published) : SAFETY_CONSTRUCTS;
}

/** Published-only lookup by id or slug (production detail accessors). */
export function getSafetyConstruct(idOrSlug: string): SafetyConstructDefinition | null {
  return SAFETY_CONSTRUCTS.find((record) => record.published && (record.id === idOrSlug || record.slug === idOrSlug)) ?? null;
}

/** Published-only lookup by slug. */
export function getSafetyConstructBySlug(slug: string): SafetyConstructDefinition | null {
  return SAFETY_CONSTRUCTS.find((record) => record.published && record.slug === slug) ?? null;
}

/** Every id in the published registry (namespace assertions in tests). */
export function listPublishedSafetyConstructIds(): string[] {
  return getSafetyConstructs().map((record) => record.id);
}
