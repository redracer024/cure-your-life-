// Adjacent lenses: a typed model for the chips around a pattern (§30–§32).
//
// Not every comparison chip is a person pattern. This module says WHAT a chip
// points at before any component decides how it looks:
//   person-pattern        — another canonical person pattern (filled chip)
//   lookalike             — a normal/contextual lookalike distinction (outlined)
//   relationship-dynamic  — a loop between positions, not a person (badge)
//   safety-construct      — asymmetric harm / recognition education (badge)
//   clinical-concept      — a clinical or psychological reality concept (badge)
//
// Only data that actually exists is ever surfaced: the dynamic and safety
// registries are published-only and empty today, so this returns no chips for
// them until human review publishes records. Nothing is fabricated to fill a
// category.

import type { GroupedRelations, RelatedPatternRef } from './relationshipGraph';
import { getRelationshipDynamics } from '../relationshipDynamics/registry';
import { getSafetyConstructs } from '../safetyConstructs/registry';

export type LensChipKind =
  | 'person-pattern'
  | 'lookalike'
  | 'relationship-dynamic'
  | 'safety-construct'
  | 'clinical-concept';

export interface LensChip {
  kind: LensChipKind;
  /** Route target; 'clinical-concept' has no route (it is explanatory copy). */
  tab?: 'relationshipDynamics' | 'safetyConstructs';
  slug?: string;
  title: string;
  id: string;
}

/** How each relation group should read visually (§32). */
const RELATION_CHIP_KIND: Record<keyof GroupedRelations, LensChipKind> = {
  'can-look-similar-to': 'lookalike',
  'key-difference': 'lookalike',
  'commonly-confused-with': 'lookalike',
  'often-overlaps-with': 'person-pattern',
  'shares-behavior-with': 'person-pattern',
  'may-shift-toward-under-stress': 'person-pattern',
};

export function lensChipKindForRelation(type: keyof GroupedRelations): LensChipKind {
  return RELATION_CHIP_KIND[type] ?? 'person-pattern';
}

/** Filled = person pattern; outlined = normal/contextual lookalike (§32). */
export function isFilledLensChip(kind: LensChipKind): boolean {
  return kind === 'person-pattern';
}

export interface AdjacentLenses {
  relationshipDynamics: LensChip[];
  safetyConstructs: LensChip[];
}

/**
 * Typed lenses pointing AT this pattern from other content classes — one
 * direction only (`relatedPersonPatternIds` on the other side). Published-only,
 * exactly like every other production accessor.
 */
export function getAdjacentLenses(patternId: string): AdjacentLenses {
  const relationshipDynamics = getRelationshipDynamics()
    .filter((record) => record.relatedPersonPatternIds.includes(patternId))
    .map((record): LensChip => ({
      kind: 'relationship-dynamic',
      tab: 'relationshipDynamics',
      slug: record.slug,
      title: record.title,
      id: record.id,
    }));
  const safetyConstructs = getSafetyConstructs()
    .filter((record) => record.relatedPersonPatternIds.includes(patternId))
    .map((record): LensChip => ({
      kind: 'safety-construct',
      tab: 'safetyConstructs',
      slug: record.slug,
      title: record.displayTitle,
      id: record.id,
    }));
  return { relationshipDynamics, safetyConstructs };
}

/** Convenience: chip list for a grouped relation row. */
export function relationChip(ref: RelatedPatternRef): { kind: LensChipKind; title: string; slug: string; id: string } {
  return {
    kind: lensChipKindForRelation(ref.relation.type as keyof GroupedRelations),
    title: ref.pattern.title,
    slug: ref.pattern.slug,
    id: ref.pattern.id,
  };
}
