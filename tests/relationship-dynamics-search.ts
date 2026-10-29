/**
 * Relationship Dynamics search tests (Genre 10 — brief §25/§26).
 *
 * Rules pinned here:
 *   - results are typed 'relationship-dynamic' (UI badges them "Relationship
 *     Dynamic", never "Pattern")
 *   - PUBLISHED-ONLY: the default index is built from the published registry,
 *     which is empty today → zero dynamic results in any build
 *   - an explicitly-passed unpublished record is still excluded (the filter
 *     is on record.published, not on which list you hand in)
 *   - indexed fields are name/aliases/summary/searchTerms ONLY — no module
 *     prose, no source filenames, no editorial notes, no source hashes
 *   - zero dynamics leak into the person-pattern search index
 *   - destination routes to the Relationship Lab, carrying the slug
 *   - unified search + dashboard + app routing wire the new type end-to-end
 *
 * Node-side only (tsx).
 */
import { readFileSync } from 'node:fs';

import { RELATIONSHIP_DYNAMIC_DRAFT_RECORDS } from '../content-import/relationship-dynamics/dynamic-records';
import { buildPatternDynamicsSearchIndex } from '../src/lib/patterns/catalog';
import { RELATIONSHIP_DYNAMIC_SEARCH_SUBTITLE, buildRelationshipDynamicSearchIndex } from '../src/lib/relationshipDynamics/search';
import { getRelationshipDynamics } from '../src/lib/relationshipDynamics/registry';
import type { UnifiedSearchType } from '../src/lib/search/unifiedSearch';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

console.log('1. published-only default: zero dynamic results today');
assert(getRelationshipDynamics().length === 0, 'published registry is empty');
const defaultIndex = buildRelationshipDynamicSearchIndex();
assert(defaultIndex.length === 0, `default (published-only) index has 0 entries — got ${defaultIndex.length}`);

console.log('\n2. even an explicitly-passed unpublished record is excluded');
for (const record of RELATIONSHIP_DYNAMIC_DRAFT_RECORDS) {
  assert(record.published === false, `${record.id}: draft record is unpublished`);
}
const forced = buildRelationshipDynamicSearchIndex(RELATIONSHIP_DYNAMIC_DRAFT_RECORDS);
assert(forced.length === 0, `handing the draft records to the builder still yields 0 entries (published filter) — got ${forced.length}`);

console.log('\n3. shape of a would-be result (simulate a future published record)');
const simulated = buildRelationshipDynamicSearchIndex([{ ...RELATIONSHIP_DYNAMIC_DRAFT_RECORDS[0]!, published: true }]);
assert(simulated.length === 1, 'a published record produces exactly one result');
const result = simulated[0]!;
assert(result.type === 'relationship-dynamic', `result type is 'relationship-dynamic' — got '${result.type}'`);
const typeCheck: UnifiedSearchType = result.type;
assert(typeCheck === 'relationship-dynamic', 'type satisfies the UnifiedSearchType union');
assert(result.title === 'The Demand-Withdraw Loop', 'title is the record title');
assert(result.subtitle === RELATIONSHIP_DYNAMIC_SEARCH_SUBTITLE, 'subtitle carries the content-class badge copy');
assert(RELATIONSHIP_DYNAMIC_SEARCH_SUBTITLE.includes('not a personal label'), 'badge copy distinguishes it from a personal label');
assert(result.destination.tab === 'relationshipLab', 'destination routes to the Relationship Lab');
assert(result.destination.id === 'demand-withdraw', 'destination carries the dynamic slug');

console.log('\n4. indexed-field minimization (brief §26)');
const record = RELATIONSHIP_DYNAMIC_DRAFT_RECORDS[0]!;
const expectedKeywords = [record.id, record.slug, ...record.aliases, record.summary, ...(record.searchTerms ?? [])];
assert(JSON.stringify(result.keywords) === JSON.stringify(expectedKeywords), 'keywords exactly [id, slug, ...aliases, summary, ...searchTerms]');
for (const module of record.modules) {
  const bodySample = readFileSync(`content-import/relationship-dynamics/${record.id}.${module.kind}.md`, 'utf8')
    .split('\n').find((line) => line.length > 60 && !line.startsWith('package')) ?? '';
  const distinctive = bodySample.trim().slice(0, 40);
  if (distinctive.length >= 20) {
    assert(!result.keywords.some((keyword) => keyword.includes(distinctive)), `${record.id}: module prose snippet "${distinctive.slice(0, 24)}…" NOT indexed`);
  }
}
const serialized = JSON.stringify(result);
assert(!serialized.includes('BodySignal_') && !serialized.includes('Downloads'), 'no package filename or source path in the result');
assert(!serialized.includes('packageSha256') && !/[a-f0-9]{64}/.test(serialized), 'no source hash in the result');
assert(!serialized.includes('editorialReviewRequired') && !serialized.includes('needs-review'), 'no editorial metadata in the result');

console.log('\n5. zero dynamics in the person-pattern search index');
const personIndex = buildPatternDynamicsSearchIndex();
for (const dyn of RELATIONSHIP_DYNAMIC_DRAFT_RECORDS) {
  assert(!personIndex.some((entry) => entry.id.includes(dyn.id) || entry.title === dyn.title), `${dyn.id}: absent from the person-pattern index`);
  assert(!personIndex.some((entry) => entry.type === 'relationship-dynamic'), 'person-pattern index never emits relationship-dynamic results');
}
assert(personIndex.every((entry) => entry.type === 'pattern-dynamics' || entry.type === 'pattern'), `person-pattern index types stay person-pattern (${[...new Set(personIndex.map((e) => e.type))].join(', ')})`);

console.log('\n6. unified search + dashboard wiring (source-pinned)');
const unifiedSource = readFileSync('src/lib/search/unifiedSearch.ts', 'utf8');
assert(unifiedSource.includes("'relationship-dynamic'"), 'UnifiedSearchType includes relationship-dynamic');
assert(unifiedSource.includes('buildRelationshipDynamicSearchIndex'), 'unified search builds the dynamic index');
assert(unifiedSource.includes('...relationshipDynamics'), 'dynamic results are merged into the unified index');
const dashboardSource = readFileSync('src/components/dashboard/HomeUnifiedSearch.tsx', 'utf8');
assert(dashboardSource.includes("'relationship-dynamic': 'Relationship Dynamic'"), 'dashboard labels the result class "Relationship Dynamic" (not "Pattern")');
const appSource = readFileSync('src/App.tsx', 'utf8');
assert(appSource.includes("result.type === 'relationship-dynamic'"), 'App routes relationship-dynamic search results');
assert(appSource.includes('setPendingRelationshipDynamicSlug'), 'App carries the dynamic slug into the tab');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL RELATIONSHIP DYNAMICS SEARCH TESTS PASSED');
process.exit(0);
