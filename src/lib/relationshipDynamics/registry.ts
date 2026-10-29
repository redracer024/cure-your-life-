// RELATIONSHIP DYNAMIC REGISTRY — the published-facing runtime record set.
//
// PUBLICATION-TARGET REGISTRY (model Part XV): this module statically holds
// only records that are part of the production runtime. Today it is EMPTY on
// purpose — all three imported Genre 10 dynamics are needs-review and
// published:false, and an unpublished record must never reach production
// accessors, search, or the production bundle (leak rule, brief §53/§55).
//
// Draft records + module prose are NOT in this module's graph. They load
// through the DEV-guarded ./draftRegistry (same build-time tree-shaking
// idiom as ../patterns/draftSources.ts + ../patterns/draftRegistry.ts), so
// unpublished metadata and prose never enter a production bundle.
//
// Promotion path (future, human-gated): a reviewed record moves into
// RELATIONSHIP_DYNAMICS below with status 'published' and published:true;
// only then do search, browse, and public detail accessors see it.
//
// This registry never intersects the person-pattern canonical registry,
// PATTERN_DYNAMICS_CATALOG, EXPANDED_DRAFT_IDS, or the person relationship
// graph — pinned by tests/relationship-dynamics-catalog.ts.

import type { RelationshipDynamicDefinition } from './types';

/**
 * Published Relationship Dynamics. Empty until the first record passes human
 * editorial review — no fabricated metadata records ship here.
 */
export const RELATIONSHIP_DYNAMICS: readonly RelationshipDynamicDefinition[] = [];

export interface RelationshipDynamicQuery {
  /**
   * Defaults to true. Production surfaces must never pass false; the explicit
   * option exists so editorial tooling can be unambiguous about intent.
   */
  publishedOnly?: boolean;
}

/** All registered dynamics (published-only by default). */
export function getRelationshipDynamics(query?: RelationshipDynamicQuery): readonly RelationshipDynamicDefinition[] {
  const publishedOnly = query?.publishedOnly ?? true;
  return publishedOnly ? RELATIONSHIP_DYNAMICS.filter((record) => record.published) : RELATIONSHIP_DYNAMICS;
}

/** Published-only lookup by id (production detail accessors use this). */
export function getRelationshipDynamic(id: string): RelationshipDynamicDefinition | null {
  return RELATIONSHIP_DYNAMICS.find((record) => record.published && (record.id === id || record.slug === id)) ?? null;
}

/** Published-only lookup by slug. */
export function getRelationshipDynamicBySlug(slug: string): RelationshipDynamicDefinition | null {
  return RELATIONSHIP_DYNAMICS.find((record) => record.published && record.slug === slug) ?? null;
}

/** Every id in the published registry (namespace assertions in tests). */
export function listPublishedRelationshipDynamicIds(): string[] {
  return getRelationshipDynamics().map((record) => record.id);
}
