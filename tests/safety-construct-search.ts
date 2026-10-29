/**
 * Safety Construct search tests (Genre 11 — brief §68).
 *
 *   - published:false records are excluded from the public index (both the
 *     published-registry default AND an explicit record list)
 *   - a hypothetical published record is typed 'safety-construct', badged
 *     "Safety Construct", and routes to the Safety Constructs tab
 *   - aliases resolve as keywords while displayTitle stays primary
 *   - the index never contains manuscript prose, package filenames, or
 *     editorial metadata
 *   - the person-pattern search index never absorbs a safety construct
 *   - unified search + dashboard + App wiring (source-pinned)
 *
 * Node-side only (tsx). `searchBodySignal` itself is NOT imported: unified
 * search pulls the Vite-only `import.meta.glob` data layer, so the public
 * behavior is proven by the empty published index + source wiring here, and
 * by the browser test.
 */
import { readFileSync } from 'node:fs';

import { buildPatternDynamicsSearchIndex } from '../src/lib/patterns/catalog';
import { SAFETY_CONSTRUCTS, getSafetyConstructs } from '../src/lib/safetyConstructs/registry';
import { buildSafetyConstructSearchIndex, SAFETY_CONSTRUCT_SEARCH_SUBTITLE } from '../src/lib/safetyConstructs/search';
import { SAFETY_CONSTRUCT_DRAFT_RECORDS } from '../content-import/safety-constructs/safety-construct-records';
import type { UnifiedSearchType } from '../src/lib/search/unifiedSearch';
import type { SafetyConstructDefinition } from '../src/lib/safetyConstructs/types';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const asPublished = (record: SafetyConstructDefinition): SafetyConstructDefinition => ({
  ...record,
  published: true,
  status: 'published',
  editorialReviewRequired: false,
  humanSafetyReviewRequired: false,
  guides: record.guides.map((guide) => ({ ...guide, contentStatus: 'published' as const })),
});

console.log('1. published-only default: zero safety-construct results today');
assert(SAFETY_CONSTRUCTS.length === 0, 'published registry is empty');
assert(getSafetyConstructs().length === 0, 'published-only listing is empty');
const defaultIndex = buildSafetyConstructSearchIndex();
assert(defaultIndex.length === 0, `default (published-only) index has 0 entries — got ${defaultIndex.length}`);

console.log('\n2. even an explicitly-passed unpublished record is excluded');
for (const record of SAFETY_CONSTRUCT_DRAFT_RECORDS) {
  assert(record.published === false, `${record.id}: draft record is unpublished`);
}
const forced = buildSafetyConstructSearchIndex(SAFETY_CONSTRUCT_DRAFT_RECORDS);
assert(forced.length === 0, `handing the draft records to the builder still yields 0 entries (published filter) — got ${forced.length}`);

console.log('\n3. shape of a would-be result (simulate a future published record)');
const simulated = buildSafetyConstructSearchIndex([asPublished(SAFETY_CONSTRUCT_DRAFT_RECORDS[0]!)]);
assert(simulated.length === 1, 'a published record produces exactly one result');
const result = simulated[0]!;
assert(result.type === 'safety-construct', `result type is 'safety-construct' — got '${result.type}'`);
const typeCheck: UnifiedSearchType = result.type;
assert(typeCheck === 'safety-construct', 'type satisfies the UnifiedSearchType union');
assert(result.title === 'Trauma Bonder', `result title is the visible title — got '${result.title}'`);
assert(result.subtitle === SAFETY_CONSTRUCT_SEARCH_SUBTITLE, 'subtitle carries the content-class badge copy');
assert(SAFETY_CONSTRUCT_SEARCH_SUBTITLE.includes('not a diagnosis'), 'badge copy explicitly denies being a diagnosis');
assert(SAFETY_CONSTRUCT_SEARCH_SUBTITLE.includes('a label for a person'), 'badge copy denies being a person label');
assert(result.destination.tab === 'safetyConstructs', `destination routes to the Safety Constructs tab — got '${result.destination.tab}'`);
assert(result.destination.id === 'trauma-bonder', `destination carries the construct slug — got '${result.destination.id}'`);

console.log('\n4. indexed-field minimization (brief §46)');
const record = SAFETY_CONSTRUCT_DRAFT_RECORDS[0]!;
const expectedKeywords = [record.id, record.slug, ...record.aliases, record.precisionSubtitle, record.summary, ...record.searchTerms];
assert(JSON.stringify(result.keywords) === JSON.stringify(expectedKeywords), 'keywords exactly [id, slug, ...aliases, precisionSubtitle, summary, ...searchTerms]');
for (const guide of record.guides) {
  const bodySample = readFileSync(`content-import/safety-constructs/${record.id}.${guide.guideType}.md`, 'utf8')
    .split('\n').find((line) => line.length > 60 && !line.startsWith('package') && !line.startsWith('body')) ?? '';
  const distinctive = bodySample.trim().slice(0, 40);
  if (distinctive.length >= 20) {
    assert(!result.keywords.some((keyword) => keyword.includes(distinctive)), `${record.id}/${guide.guideType}: manuscript prose snippet NOT indexed`);
  }
}
const serialized = JSON.stringify(result);
assert(!serialized.includes('BodySignal_') && !serialized.includes('Downloads'), 'no package filename or source path in the result');
assert(!serialized.includes('packageSha256') && !/[a-f0-9]{64}/.test(serialized), 'no source hash in the result');
assert(!serialized.includes('humanSafetyReviewRequired') && !serialized.includes('needs-review'), 'no editorial metadata in the result');

console.log('\n5. aliases resolve without outranking the visible title');
assert(result.title === 'Trauma Bonder' && result.keywords.includes('trauma bond') && result.keywords.includes('traumatic bonding'), 'Trauma Bonder aliases indexed as keywords');
const predatorResult = buildSafetyConstructSearchIndex([asPublished(SAFETY_CONSTRUCT_DRAFT_RECORDS[1]!)])[0]!;
assert(predatorResult.title === 'Predator', `Predator visible title stays primary — got '${predatorResult.title}'`);
assert(predatorResult.title !== 'Predatory Exploitation', 'the internal taxonomy id never becomes the visible title');
assert(predatorResult.keywords.includes('predatory exploitation'), 'predatory exploitation indexed as an alias keyword');
assert(predatorResult.keywords.includes('predator'), 'the internal id is searchable as a keyword');

console.log('\n6. safety constructs never enter the person-pattern search index');
const personIndex = buildPatternDynamicsSearchIndex();
for (const entry of SAFETY_CONSTRUCT_DRAFT_RECORDS) {
  assert(!personIndex.some((item) => item.id.includes(entry.id) || item.title === entry.displayTitle), `${entry.id}: absent from the person-pattern index`);
  assert(!personIndex.some((item) => item.type === 'safety-construct'), 'person-pattern index never emits safety-construct results');
}
assert(personIndex.every((item) => item.type === 'pattern-dynamics' || item.type === 'pattern'), `person-pattern index types stay person-pattern (${[...new Set(personIndex.map((item) => item.type))].join(', ')})`);

console.log('\n7. unified search + dashboard + App wiring (source-pinned)');
const unifiedSource = readFileSync('src/lib/search/unifiedSearch.ts', 'utf8');
assert(unifiedSource.includes("'safety-construct'"), 'UnifiedSearchType includes safety-construct');
assert(unifiedSource.includes('buildSafetyConstructSearchIndex'), 'unified search builds the safety-construct index');
assert(unifiedSource.includes('...safetyConstructs'), 'safety-construct results are merged into the unified index');
const dashboardSource = readFileSync('src/components/dashboard/HomeUnifiedSearch.tsx', 'utf8');
assert(dashboardSource.includes("'safety-construct': 'Safety Construct'"), 'dashboard labels the result class "Safety Construct" (never "Pattern" or "Diagnosis")');
assert(!dashboardSource.includes("'safety-construct': 'Pattern'"), 'the label is never Pattern');
const appSource = readFileSync('src/App.tsx', 'utf8');
assert(appSource.includes("result.type === 'safety-construct'"), 'App routes safety-construct search results');
assert(appSource.includes('setPendingSafetyConstructSlug'), 'App carries the construct slug into the tab');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL SAFETY CONSTRUCT SEARCH TESTS PASSED');
process.exit(0);
