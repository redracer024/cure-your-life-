/**
 * Safety Construct safety tests (Genre 11 — brief §64/§65/§66).
 *
 * Architecture-level invariants for BOTH initial records:
 *   - responsibility framing exists and never encodes shared blame
 *   - no score, no diagnosis, no verdict-shaped reflection
 *   - visible titles stay TRAUMA BONDER / PREDATOR (never silently renamed)
 *   - Moth and Angler stay, both Satirical Guides stay (content class does
 *     not dictate tone — the source-first audit withdrew the earlier blanket
 *     no-satire/no-mascot prescription)
 *   - neither record is a person canonical or a Relationship Dynamic record
 *   - manuscript bodies carry no equal-responsibility epistemics and no
 *     prohibited clinical/causation claims
 *   - UI surfaces badge the content class and never label these as Pattern or
 *     Relationship Dynamic
 *
 * Node-side only (tsx).
 */
import { existsSync, readFileSync } from 'node:fs';

import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { RELATIONSHIP_DYNAMICS } from '../src/lib/relationshipDynamics/registry';
import { FORBIDDEN_SYMMETRY_PHRASES, scanForSymmetryPhrases } from '../src/lib/relationshipDynamics/safetyRules';
import { scanTextForProhibitedClaims } from '../src/lib/patterns/contentIntegrity';
import { SAFETY_CONSTRUCT_DRAFT_RECORDS } from '../content-import/safety-constructs/safety-construct-records';
import { stripGuideFrontmatter } from '../src/lib/safetyConstructs/guideFormat';
import { SAFETY_CONSTRUCT_BADGE, FORBIDDEN_ASSESSMENT_KEYS } from '../src/lib/safetyConstructs/types';
import type { SafetyConstructDefinition } from '../src/lib/safetyConstructs/types';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const RECORDS = SAFETY_CONSTRUCT_DRAFT_RECORDS;
const trauma = RECORDS.find((record) => record.id === 'trauma-bonder') as SafetyConstructDefinition;
const predator = RECORDS.find((record) => record.id === 'predatory-exploitation') as SafetyConstructDefinition;
const bodyOf = (record: SafetyConstructDefinition, kind: 'satirical' | 'recovery') =>
  stripGuideFrontmatter(readFileSync(`content-import/safety-constructs/${record.id}.${kind}.md`, 'utf8'))!.body;

console.log('1. responsibility framing exists on both records');
assert(trauma.responsibilityFrame.length > 0, 'Trauma Bonder carries a responsibility frame');
assert(predator.responsibilityFrame.length > 0, 'Predator carries a responsibility frame');
assert(trauma.responsibilityFrame.some((line) => line.includes('The person choosing abusive conduct owns that conduct')), 'Trauma Bonder reproduces the package responsibility sentence verbatim');
assert(predator.responsibilityFrame.some((line) => line.includes('require direct accountability')), 'Predator reproduces the package accountability sentence verbatim');

console.log('\n2. no shared-blame / mutual-loop framing anywhere');
for (const record of RECORDS) {
  const recordProse = [
    record.summary,
    record.teachingCenter,
    record.precisionSubtitle,
    ...record.responsibilityFrame,
    ...record.safetyContext,
    ...record.reflectionPrompts,
    ...record.distinctions.map((row) => row.distinction),
  ].join('\n');
  const recordHits = scanForSymmetryPhrases(recordProse);
  assert(recordHits.length === 0, `${record.id}: no forbidden symmetry phrase in metadata (${recordHits.join(', ')})`);
  for (const kind of ['satirical', 'recovery'] as const) {
    const hits = scanForSymmetryPhrases(bodyOf(record, kind));
    assert(hits.length === 0, `${record.id}/${kind}: no forbidden symmetry phrase in the manuscript (${hits.join(', ')})`);
  }
}
assert(FORBIDDEN_SYMMETRY_PHRASES.includes('it takes two'), 'the "it takes two" phrase is in the forbidden list');
assert(JSON.stringify(trauma).toLowerCase().includes('"responsibilityframe"'), 'responsibility frame is a first-class schema field');

console.log('\n3. no score, no diagnosis, no verdict-shaped reflection');
const flat = JSON.stringify(RECORDS).toLowerCase();
for (const key of FORBIDDEN_ASSESSMENT_KEYS) {
  assert(!flat.includes(`"${key}"`), `no forbidden assessment key '${key}' anywhere in the records`);
}
for (const record of RECORDS) {
  assert(!/how (trauma bonded|predator) are you|is your partner a|rate (your|how)/i.test(record.reflectionPrompts.join(' ')), `${record.id}: reflection questions are not a quiz`);
  assert(!/\d+\s*%|severity|scale of/i.test(record.reflectionPrompts.join(' ')), `${record.id}: no percentages or severity scales in reflection`);
  assert(record.guides.every((guide) => guide.contentStatus !== 'published'), `${record.id}: no published manuscript`);
}
assert(!RECORDS.some((record) => /i am a |my partner is a/i.test(record.reflectionPrompts.join(' '))), 'reflection never asks the reader to declare an identity');

console.log('\n4. title regression (brief §65)');
assert(trauma.displayTitle === 'Trauma Bonder', `Trauma Bonder visible title pinned (got '${trauma.displayTitle}')`);
assert(predator.displayTitle === 'Predator', `Predator visible title pinned (got '${predator.displayTitle}')`);
assert(!RECORDS.some((record) => record.displayTitle === 'Trauma Bond'), 'Trauma Bond never becomes the sole visible title');
assert(!RECORDS.some((record) => record.displayTitle === 'Predatory Exploitation'), 'Predatory Exploitation never becomes the sole visible title');
assert(trauma.aliases.includes('trauma bond') && trauma.aliases.includes('traumatic bonding'), 'precision aliases coexist under the retained title');
assert(predator.aliases.includes('predatory exploitation'), 'precision alias coexists under the retained title');
const recordsSource = readFileSync('content-import/safety-constructs/safety-construct-records.ts', 'utf8');
assert(recordsSource.includes('"displayTitle": "Trauma Bonder"'), 'stored record literally pins displayTitle Trauma Bonder');
assert(recordsSource.includes('"displayTitle": "Predator"'), 'stored record literally pins displayTitle Predator');

console.log('\n5. satire + characters retained (content class does not dictate tone)');
assert(trauma.guides.some((guide) => guide.guideType === 'satirical'), 'Trauma Bonder keeps its Satirical Guide');
assert(predator.guides.some((guide) => guide.guideType === 'satirical'), 'Predator keeps its Satirical Guide');
assert(trauma.guides.some((guide) => guide.guideType === 'recovery'), 'Trauma Bonder keeps its Recovery Guide');
assert(predator.guides.some((guide) => guide.guideType === 'recovery'), 'Predator keeps its Recovery Guide');
assert(SEED_PATTERN_ANIMALS.some((animal) => animal.id === 'moth-promise-clerk' && animal.displayName === 'Moth'), 'Moth is registered in the mascot registry');
assert(SEED_PATTERN_ANIMALS.some((animal) => animal.id === 'angler-welcome-desk' && animal.displayName === 'Angler'), 'Angler is registered in the mascot registry');
assert(bodyOf(trauma, 'satirical').includes('Moth'), 'Trauma Bonder Satirical body still features Moth');
assert(bodyOf(predator, 'satirical').includes('Angler'), 'Predator Satirical body still features Angler');
// The safety-construct class must not carry the Genre 10 dynamics rule that
// forbids satire — that rule belongs to RelationshipDynamicDefinition records.
// The domain REQUIRES both books instead: satire is part of this class's voice.
const dynamicTypes = readFileSync('src/lib/relationshipDynamics/types.ts', 'utf8');
assert(dynamicTypes.includes("'safety-construct': ['loop-map', 'positions', 'repair', 'satirical-dynamic']"), 'the dynamics satire ban applies to DYNAMIC records only (unchanged)');
const safetyTypes = readFileSync('src/lib/safetyConstructs/types.ts', 'utf8');
assert(safetyTypes.includes("satirical: 'Satirical Guide'"), 'the safety-construct domain defines the Satirical Guide as a first-class manuscript kind');
assert(safetyTypes.includes("for (const kind of ['satirical', 'recovery']") && safetyTypes.includes('is missing'), 'the safety-construct domain REQUIRES both manuscript kinds (the opposite of a ban)');
assert(!/forbid[\s\S]{0,80}satir/i.test(safetyTypes), 'no satire ban exists anywhere in the safety-construct schema');

console.log('\n6. not a person canonical, not a Relationship Dynamic');
for (const record of RECORDS) {
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === record.id), `${record.id}: absent from the person-pattern catalog`);
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.animals.includes(record.characterId)) , `${record.id}: its narrator is not attached to any person pattern`);
  assert(!RELATIONSHIP_DYNAMICS.some((dynamic) => dynamic.id === record.id), `${record.id}: absent from the Relationship Dynamic registry`);
  assert(!existsSync(`content-import/relationship-dynamics/${record.id}.safety.md`), `${record.id}: no dynamic module manuscript exists`);
}
assert(PATTERN_DYNAMICS_CATALOG.patterns.length === 77, `person canonical count unchanged at 77 (got ${PATTERN_DYNAMICS_CATALOG.patterns.length})`);

console.log('\n7. manuscript bodies pass the shared content scanners');
for (const record of RECORDS) {
  for (const kind of ['satirical', 'recovery'] as const) {
    const body = bodyOf(record, kind);
    const claimHits = scanTextForProhibitedClaims(body);
    assert(claimHits.length === 0, `${record.id}/${kind}: no prohibited diagnosis/causation phrasing (${claimHits.map((hit) => hit.phrase).join(', ')})`);
    assert(!/symptom checklist|take this quiz|score of \d/i.test(body), `${record.id}/${kind}: no assessment framing`);
  }
}

console.log('\n8. UI surfaces badge the content class (never Pattern / Relationship Dynamic)');
const detailSource = readFileSync('src/components/relationships/safety/SafetyConstructDetail.tsx', 'utf8');
const browseSource = readFileSync('src/components/relationships/safety/SafetyConstructsBrowse.tsx', 'utf8');
const containerSource = readFileSync('src/components/relationships/safety/SafetyConstructs.tsx', 'utf8');
// JSX text wraps across lines — assert against flattened source.
const flatten = (source: string) => source.replace(/\s+/g, ' ');
assert(detailSource.includes('SAFETY_CONSTRUCT_BADGE'), 'detail renders the content-class badge');
assert(browseSource.includes('SAFETY_CONSTRUCT_BADGE'), 'browse cards render the content-class badge');
assert(browseSource.includes('SAFETY_CONSTRUCT_CONTENT_CLASS_LABELS'), 'browse cards use the shared class label');
assert(!browseSource.includes("RELATIONSHIP_DYNAMIC_BADGE"), 'browse cards never use the Relationship Dynamic badge');
assert(!detailSource.includes("RELATIONSHIP_DYNAMIC_BADGE"), 'detail never borrows the Relationship Dynamic badge');
assert(browseSource.includes('not a personality test'), 'browse cards state the not-a-personality-test framing');
assert(flatten(containerSource).includes('No scores, no diagnoses, no personality typing'), 'container states the not-a-label framing');
assert(flatten(containerSource).includes('Responsibility for abusive or exploitative conduct remains with the person doing it'), 'container states the asymmetric responsibility rule');
assert(flatten(containerSource).includes('never redistributed to the person harmed'), 'container states that responsibility is never redistributed');
assert(SAFETY_CONSTRUCT_BADGE.includes('not a diagnosis'), 'badge copy explicitly says not a diagnosis');

console.log('\n9. Relationship Lab entry + router wiring');
const labSource = readFileSync('src/components/relationships/RelationshipLab.tsx', 'utf8');
assert(labSource.includes("tab:'safetyConstructs'"), 'Relationship Lab links to the Safety Constructs tab');
assert(labSource.includes('Safety & Harm'), 'Relationship Lab uses the Safety & Harm section name');
const routerSource = readFileSync('src/components/layout/TabContentRouter.tsx', 'utf8');
assert(routerSource.includes("activeTab === 'safetyConstructs'"), 'router renders the safety-constructs tab');
assert(routerSource.includes('initialSafetyConstructSlug'), 'router passes the deep-link slug');
const appSource = readFileSync('src/App.tsx', 'utf8');
assert(appSource.includes("result.type === 'safety-construct'"), 'App routes safety-construct search results to the tab');
const navSource = readFileSync('src/hooks/useDictionaryNavigation.ts', 'utf8');
assert(navSource.includes("'safetyConstructs'"), 'TabType union includes safetyConstructs');

console.log('\n10. draft/production gating in source');
const draftRegistrySource = readFileSync('src/lib/safetyConstructs/draftRegistry.ts', 'utf8');
assert(draftRegistrySource.includes('if (import.meta.env.DEV)'), 'draft loader keeps the positive DEV guard');
const draftSourcesSource = readFileSync('src/lib/safetyConstructs/draftSources.ts', 'utf8');
assert(draftSourcesSource.includes('?raw'), 'manuscript prose is registered with ?raw');
assert(!readFileSync('src/lib/safetyConstructs/registry.ts', 'utf8').includes('content-import'), 'the published registry never imports manuscript files');
const unifiedSource = readFileSync('src/lib/search/unifiedSearch.ts', 'utf8');
assert(unifiedSource.includes('buildSafetyConstructSearchIndex'), 'unified search builds a safety-construct index');
assert(unifiedSource.includes("'safety-construct'"), 'UnifiedSearchType includes safety-construct');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL SAFETY CONSTRUCT SAFETY TESTS PASSED');
process.exit(0);
