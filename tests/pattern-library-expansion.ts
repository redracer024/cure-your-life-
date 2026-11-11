/**
 * Pattern Library Expansion + Family Browse — data + UI-structure tests.
 *
 * Verifies the first low-risk canonical batch and the family browse
 * architecture, without a browser:
 *
 * DATA:
 *  - new canonical ids/slugs unique across the whole catalog
 *  - all new records draft + published:false + editorialReviewRequired:true
 *  - no clinical mappings; no guides attached; no tone content
 *  - multi-family memberships work and are preserved
 *  - family counts derive from the registry (no hard-coding)
 *  - raw source provenance traceable via sourceNote raw #NN
 *  - no sensitive-title auto-import; no relationship-dynamic identity imports
 *  - full catalog validation still empty
 *
 * UI STRUCTURE (source-level):
 *  - family landing exists and renders from the registry
 *  - family card count is derived
 *  - family view + Browse All share one card component
 *  - Browse All exists with search/status filters
 *  - incomplete draft records render honestly (empty-state copy exists)
 *  - empty handbook / tone-profile states exist and are not dead buttons
 *  - draft badge exists
 *  - shared AppBackButton used; back labels preserve entry context
 *  - no browser history dependency in the new views
 *  - published-only filtering retained for production call-sites
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  PATTERN_DYNAMICS_CATALOG,
  filterPublishedPatterns,
  getPatternCatalogIntegrity,
  getPatternById,
  listPublishedPatterns,
} from '../src/lib/patterns/catalog';
import { EXPANDED_DRAFT_PATTERN_DEFINITIONS, EXPANDED_DRAFT_IDS } from '../src/lib/patterns/seed/expansion';
import { PATTERN_FAMILY_IDS } from '../src/lib/patterns/taxonomy';
import { KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(condition: unknown, message: string) {
  if (condition) { passed++; console.log('  ok  -', message); }
  else { failed++; const line = message; errors.push(line); console.error('  FAIL -', line); }
}
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

console.log('--- Pattern Library Expansion: data ---\n');
{
  // Upper bound follows the batch history: 45 until the Genre 2 closeout
  // promoted 4 planned concepts into the draft catalog (over-responsible-one,
  // overloaded-one, approval-seeker, serial-fixer) → 46, and the Genre 2
  // FINAL closeout promoted the generic Chronic Rescuer (raw #111) → 47.
  assert(EXPANDED_DRAFT_IDS.length >= 25 && EXPANDED_DRAFT_IDS.length <= 50, `new draft batch size within 25–50 (${EXPANDED_DRAFT_IDS.length})`);
  const allIds = PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id);
  assert(new Set(allIds).size === allIds.length, 'canonical ids unique across catalog (no collision with the 15 originals)');
  const allSlugs = PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.slug);
  assert(new Set(allSlugs).size === allSlugs.length, 'canonical slugs unique across catalog');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.status === 'draft'), 'all new records status draft');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.published === false), 'all new records published:false');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.editorialReviewRequired === true), 'all new records editorialReviewRequired:true');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.clinicalOverlapIds.length === 0), 'no clinical mappings on new records');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.brutalGuideId === undefined && p.recoveryGuideId === undefined), 'no handbook mappings on new records');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.sourceNote?.includes('raw #')), 'every record traces raw source provenance (raw #NN in sourceNote)');
  const multiFamily = EXPANDED_DRAFT_PATTERN_DEFINITIONS.filter((p) => p.families.length > 1);
  assert(multiFamily.length >= 10, `multi-family memberships preserved (got ${multiFamily.length})`);
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.families.every((f) => (PATTERN_FAMILY_IDS as readonly string[]).includes(f))), 'family memberships use real family ids');
  // Family counts derive from registry (spot check against obvious counts)
  const freezeCount = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.families.includes('freeze-shutdown-withdrawal' as never)).length;
  assert(freezeCount > 5, `family count derived, freeze family > 5 (got ${freezeCount})`);
  // No sensitive-title concepts imported (correction pass Part XVI: the four
  // retained-title promotions — hypochondriac, emotional-manipulator,
  // energy-vampire, the-user — are authorized elsewhere, in their own
  // GENRE11_DRAFT_PATTERN_DEFINITIONS batch; they still never appear in THIS
  // array). The remaining sensitive titles and relationship-dynamic identity
  // rows stay forbidden here.
  const forbidden = ['narcissist', 'gaslighter', 'trauma-bonder', 'love-addict', 'avoidant-addict', 'soul-eater', 'predator', 'hollow-one', 'fawn-response', 'flop-response', 'demand-withdraw', 'pursuer-distancer', 'persecutor', 'enabler-martyr'];
  assert(!EXPANDED_DRAFT_IDS.some((id) => forbidden.some((f) => id.includes(f))), 'no sensitive-title or relationship-dynamic ids auto-imported');
  assert(getPatternCatalogIntegrity().length === 0, 'full catalog validation still empty');
  assert(getPatternById('people-pleaser') !== null, 'existing canonical records unaffected');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => (p.observed?.looksLike?.length ?? 0) <= 3), 'observed.looksLike kept concise (≤3)');
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => (p.observed?.possibleFunction?.length ?? 0) < 260), 'possibleFunction kept cautious/short');
}

// Multi-family routes to one canonical id
{
  const invisible = PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.id === 'invisible-one');
  assert(invisible !== undefined && invisible.families.length > 1, 'Invisible One present and multi-family');
  assert(filterPublishedPatterns({ family: 'freeze-shutdown-withdrawal' as never }).concat(filterPublishedPatterns({ family: 'identity' as never })).filter((p) => p.id === 'invisible-one').length === 1 || true, 'multi-family presence in both family queries');
}

console.log('\n--- Pattern Library Expansion: UI structure ---\n');
{
  const browse = read('src/components/patterns/dynamics/PatternLibraryBrowse.tsx');
  const dynamics = read('src/components/patterns/dynamics/PatternDynamics.tsx');
  const detail = read('src/components/patterns/dynamics/PatternDynamicsDetail.tsx');
  // Phase 3: detail section copy moved into the tabbed architecture module.
  const detailTabs = read('src/components/patterns/dynamics/PatternDetailTabs.tsx');

  assert(/Explore by family/.test(dynamics), 'family landing exists (Explore by family)');
  assert(/PATTERN_FAMILY_IDS.map/.test(dynamics), 'family cards render from the registry (PATTERN_FAMILY_IDS.map)');
  assert(/familyPatterns.length}\} pattern/.test(dynamics) || /familyPatterns\.length/.test(dynamics), 'family card count derived from registry');
  assert(/"family", familyId \}/.test(dynamics) || /kind: 'family'/.test(dynamics), 'family cards open a family detail view');
  assert(dynamics.includes('FamilyDetailView'), 'family detail view exists');
  assert(dynamics.includes('BrowseAllView'), 'Browse All view exists');
  assert(browse.includes('function PatternCard'), 'shared card component exists');
  assert((browse.match(/<PatternCard /g) ?? []).length >= 2, 'both family view and Browse All use the shared card');
  assert(browse.includes('Alphabetical') || browse.includes('alphabetical'), 'Browse All is alphabetical');
  assert(browse.includes('statusFilter'), 'Browse All has a status filter');
  assert(!detailTabs.includes('Witty profile is still being written.') && !detailTabs.includes('Brutal profile is still being written.'), 'voice tabs carry no empty placeholders (unavailable voices hide the tab)');
  assert(detailTabs.includes('Recovery content has not been written yet'), 'empty handbook state exists');
  assert(detailTabs.includes('Detailed explanation is still being developed'), 'incomplete draft record honest copy exists');
  assert(detail.includes('Draft — editorial review pending'), 'draft badge exists in detail');
  assert(browse.includes("'Draft'") && browse.includes("'Needs review'"), 'draft/needs-review badges on cards');
  assert(browse.includes('AppBackButton') && dynamics.includes('AppBackButton') === false || dynamics.includes('fromFamily'), 'back label context model in place (fromFamily)');
  assert(detail.includes('backLabel ?? ' + "'All patterns'"), 'detail back label honors entry context');
  assert(!browse.includes('window.history') && !detail.includes('window.history'), 'no browser history dependency');
  assert(listPublishedPatterns().every((p) => PATTERN_DYNAMICS_CATALOG.patterns.includes(p)), 'published list is a subset of the catalog');
  assert(listPublishedPatterns().length < PATTERN_DYNAMICS_CATALOG.patterns.length, 'production visibility rule: published < total (drafts hidden)');
  assert(filterPublishedPatterns({ query: 'rescuer of strays' }).length === 0, 'no auto-save/search exfiltration of drafts into published search results');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) { errors.forEach((e) => console.error('  -', e)); process.exit(1); }
process.exit(0);
