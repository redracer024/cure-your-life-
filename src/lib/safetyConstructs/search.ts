// Safety Construct search integration (brief §46/§47/§48).
//
// Rules:
//   - results are typed 'safety-construct' so the UI badges them
//     "Safety Construct — recognition, not a diagnosis or a label for a person"
//     (never 'Pattern', never 'Relationship Dynamic', never 'Diagnosis')
//   - PUBLISHED-ONLY: the default input is the published registry, which is
//     empty today, so no unpublished construct is searchable in any build
//   - indexed text is limited to displayTitle / aliases / summary /
//     searchTerms — never manuscript prose, source filenames, editorial
//     notes, or hashes
//   - displayTitle always outranks aliases: a query for "trauma bond" can
//     resolve to the construct, but the rendered title stays 'Trauma Bonder'
//   - safety constructs never enter buildPatternDynamicsSearchIndex()
//     (person-pattern search) or buildRelationshipDynamicSearchIndex()
//
// The default parameter exists so tests can prove gating with an explicit
// record list without mutating the registry.

import type { UnifiedSearchResult } from '../search/unifiedSearch';
import { getSafetyConstructs } from './registry';
import type { SafetyConstructDefinition } from './types';

/** Subtitle doubles as the visible content-class badge copy in search rows. */
export const SAFETY_CONSTRUCT_SEARCH_SUBTITLE = 'Safety Construct — recognition, not a diagnosis or a label for a person';

/** Build search entries for the given records (published-only by default). */
export function buildSafetyConstructSearchIndex(
  records: readonly SafetyConstructDefinition[] = getSafetyConstructs(),
): UnifiedSearchResult[] {
  return records
    .filter((record) => record.published)
    .map((record) => ({
      id: `safety-construct:${record.slug}`,
      type: 'safety-construct' as const,
      title: record.displayTitle,
      subtitle: SAFETY_CONSTRUCT_SEARCH_SUBTITLE,
      keywords: [record.id, record.slug, ...record.aliases, record.precisionSubtitle, record.summary, ...record.searchTerms],
      destination: { tab: 'safetyConstructs' as const, id: record.slug },
      priority: 0,
    }));
}
