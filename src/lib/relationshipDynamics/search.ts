// Relationship Dynamic search integration (model Part XV, brief §25/§26).
//
// Rules:
//   - results are typed 'relationship-dynamic' so the UI can badge them
//     "Relationship Dynamic — what happens between people, not a personal
//     label" (distinct from 'pattern' / 'pattern-dynamics')
//   - PUBLISHED-ONLY: the default input is the published registry, which is
//     empty today, so no unpublished dynamic is ever searchable in any build
//   - indexed text is limited to name / aliases / summary / searchTerms —
//     never module prose, source filenames, editorial notes, or hashes
//   - dynamics never enter buildPatternDynamicsSearchIndex() (person-pattern
//     search index); that separation is pinned by tests.
//
// The default parameter exists so tests can prove gating with an explicit
// record list without mutating the registry.

import type { UnifiedSearchResult } from '../search/unifiedSearch';
import { getRelationshipDynamics } from './registry';
import type { RelationshipDynamicDefinition } from './types';

/** Subtitle doubles as the visible content-class badge copy in search rows. */
export const RELATIONSHIP_DYNAMIC_SEARCH_SUBTITLE = 'What happens between people — not a personal label';

/** Build search entries for the given records (published-only by default). */
export function buildRelationshipDynamicSearchIndex(
  records: readonly RelationshipDynamicDefinition[] = getRelationshipDynamics(),
): UnifiedSearchResult[] {
  return records
    .filter((record) => record.published)
    .map((record) => ({
      id: `relationship-dynamic:${record.slug}`,
      type: 'relationship-dynamic' as const,
      title: record.title,
      subtitle: RELATIONSHIP_DYNAMIC_SEARCH_SUBTITLE,
      keywords: [record.id, record.slug, ...record.aliases, record.summary, ...(record.searchTerms ?? [])],
      destination: { tab: 'relationshipLab' as const, id: record.slug },
      priority: 0,
    }));
}
