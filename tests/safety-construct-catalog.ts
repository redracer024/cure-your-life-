/**
 * Safety Construct catalog tests (Genre 11 — brief §63).
 *
 * Registry/domain rules over the two imported records:
 *   - structural validation passes (summary, teaching center, precision
 *     subtitle, responsibility frame, safety context, distinctions, guides,
 *     reflection, search terms)
 *   - unique ids, slugs, guide ids; valid visible titles; content class
 *   - guide references resolve to real manuscript files
 *   - character references resolve in the shared mascot registry
 *   - typed relationships resolve (person patterns / dynamics / practices)
 *   - editorial stage + publication gating (published registry empty,
 *     publication readiness false while review is open)
 *   - namespace disjointness from person patterns and Relationship Dynamics
 *   - negative fixtures prove the rules actually fire
 *
 * Node-side only (tsx).
 */
import { existsSync } from 'node:fs';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternById } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { RELATIONSHIP_DYNAMICS, getRelationshipDynamicBySlug } from '../src/lib/relationshipDynamics/registry';
import { SAFETY_CONSTRUCT_DRAFT_RECORDS } from '../content-import/safety-constructs/safety-construct-records';
import { SAFETY_CONSTRUCTS, getSafetyConstruct, getSafetyConstructs, listPublishedSafetyConstructIds } from '../src/lib/safetyConstructs/registry';
import { deriveSafetyConstructEditorialStage, isSafetyPublicationReady } from '../src/lib/safetyConstructs/editorial';
import { validateSafetyConstruct, validateSafetyConstructRegistry, validateSafetyConstructStructure } from '../src/lib/safetyConstructs';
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
const knownPatternIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id));
const knownDynamicIds = new Set(RELATIONSHIP_DYNAMICS.map((record) => record.id));

console.log('1. roster shape');
assert(RECORDS.length === 2, `exactly 2 initial safety constructs (got ${RECORDS.length})`);
assert(RECORDS.map((record) => record.id).sort().join(',') === 'predatory-exploitation,trauma-bonder', 'roster is exactly trauma-bonder + predatory-exploitation (no other content migrated in)');

console.log('\n2. full registry validation');
const issues = validateSafetyConstructRegistry(RECORDS, { knownPatternIds, knownDynamicIds });
for (const issue of issues) console.error(`  [${issue.code}] ${issue.constructId}: ${issue.detail}`);
assert(issues.length === 0, `registry validates clean (got ${issues.length} issues)`);

console.log('\n3. uniqueness + titles + content class');
const ids = RECORDS.map((record) => record.id);
const slugs = RECORDS.map((record) => record.slug);
const guideIds = RECORDS.flatMap((record) => record.guides.map((guide) => guide.id));
assert(new Set(ids).size === ids.length, 'ids unique');
assert(new Set(slugs).size === slugs.length, 'slugs unique');
assert(new Set(guideIds).size === guideIds.length, `guide ids unique (${guideIds.length})`);
assert(RECORDS.every((record) => record.displayTitle.trim().length >= 2), 'every record has a visible title');
assert(new Set(RECORDS.map((record) => record.displayTitle)).size === RECORDS.length, 'visible titles unique');
assert(RECORDS.every((record) => record.contentClass === 'safety-construct'), 'every record carries contentClass safety-construct');

console.log('\n4. required content fields');
for (const record of RECORDS) {
  assert(record.precisionSubtitle.length > 0, `${record.id}: precision subtitle present`);
  assert(record.summary.length > 40, `${record.id}: summary present`);
  assert(record.teachingCenter.length > 40, `${record.id}: teaching center present`);
  assert(record.responsibilityFrame.length > 0, `${record.id}: responsibility frame present`);
  assert(record.safetyContext.length > 0, `${record.id}: safety context present`);
  assert(record.distinctions.length >= 5, `${record.id}: distinctions present (${record.distinctions.length})`);
  assert(record.distinctions.every((row) => row.neighbor && row.distinction), `${record.id}: every distinction row is complete`);
  assert(record.reflectionPrompts.length === 6, `${record.id}: 6 unscored reflection prompts (got ${record.reflectionPrompts.length})`);
  assert(record.searchTerms.length > 0, `${record.id}: search terms present`);
}

console.log('\n5. guide + character references resolve');
for (const record of RECORDS) {
  const kinds = record.guides.map((guide) => guide.guideType).sort().join(',');
  assert(kinds === 'recovery,satirical', `${record.id}: both manuscript kinds declared (got ${kinds})`);
  for (const guide of record.guides) {
    assert(existsSync(`content-import/safety-constructs/${record.id}.${guide.guideType}.md`), `${record.id}/${guide.guideType}: manuscript file exists`);
    assert(guide.title.length >= 2, `${record.id}/${guide.guideType}: guide title present`);
    assert(guide.slug === guide.id, `${record.id}/${guide.guideType}: slug mirrors id`);
  }
  const animal = SEED_PATTERN_ANIMALS.find((entry) => entry.id === record.characterId);
  assert(Boolean(animal), `${record.id}: character '${record.characterId}' resolves in the mascot registry`);
  assert(animal?.status === 'needs-review', `${record.id}: mascot status needs-review (unpublished character)`);
}

console.log('\n6. typed relationships resolve (and nothing is invented)');
for (const record of RECORDS) {
  for (const patternId of record.relatedPersonPatternIds) {
    assert(Boolean(getPatternById(patternId)), `${record.id}: related person pattern '${patternId}' resolves`);
  }
  for (const dynamicId of record.relatedDynamicIds) {
    assert(RELATIONSHIP_DYNAMICS.some((entry) => entry.id === dynamicId), `${record.id}: related dynamic '${dynamicId}' resolves`);
  }
  for (const practiceId of record.relatedPracticeIds) {
    assert(KNOWN_PRACTICE_IDS.has(practiceId), `${record.id}: related practice '${practiceId}' resolves`);
  }
  assert(record.relatedDynamicIds.length === 0, `${record.id}: no fabricated dynamic links (packages propose none)`);
  assert(record.relatedPracticeIds.length === 0, `${record.id}: no fabricated practice links (packages propose none)`);
  assert(record.relatedAttachmentConcepts.length === 0, `${record.id}: no fabricated attachment links (packages propose none)`);
}
assert(RECORDS.some((record) => record.relatedPersonPatternIds.length > 0), 'package-supported person-pattern links exist');

console.log('\n7. editorial stage + publication gating');
for (const record of RECORDS) {
  assert(deriveSafetyConstructEditorialStage(record) === 'needs-review', `${record.id}: derived stage needs-review`);
  assert(record.status === 'needs-review' && record.published === false, `${record.id}: status needs-review, published false`);
  assert(record.humanSafetyReviewRequired === true, `${record.id}: human safety review required`);
  assert(isSafetyPublicationReady(record) === false, `${record.id}: not publication-ready while review gates are open`);
}
assert(SAFETY_CONSTRUCTS.length === 0, 'published registry is empty');
assert(listPublishedSafetyConstructIds().length === 0, 'published id list is empty');
assert(getSafetyConstructs().length === 0, 'published-only listing returns nothing');
assert(getSafetyConstruct('trauma-bonder') === null, 'published accessor cannot resolve the draft trauma-bonder');
assert(getSafetyConstruct('predatory-exploitation') === null, 'published accessor cannot resolve the draft Predator construct');

console.log('\n8. namespace disjointness');
for (const record of RECORDS) {
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === record.id), `${record.id}: not a person-pattern canonical id`);
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.slug === record.slug), `${record.id}: slug not a person-pattern slug`);
  assert(!RELATIONSHIP_DYNAMICS.some((dynamic) => dynamic.id === record.id || dynamic.slug === record.slug), `${record.id}: not a Relationship Dynamic id/slug`);
  assert(getRelationshipDynamicBySlug(record.slug) === null, `${record.id}: published dynamic lookup cannot resolve this slug`);
}

console.log('\n9. negative fixtures prove the rules fire');
const base = RECORDS[0];

const missingResponsibility = { ...base, responsibilityFrame: [] };
assert(validateSafetyConstructStructure(missingResponsibility).some((issue) => issue.includes('responsibilityFrame must be non-empty')), 'dropping the responsibility frame fails structure validation');

const missingSafetyContext = { ...base, safetyContext: [] };
assert(validateSafetyConstructStructure(missingSafetyContext).some((issue) => issue.includes('safetyContext must be non-empty')), 'dropping the safety context fails structure validation');

const missingSatire = { ...base, guides: base.guides.filter((guide) => guide.guideType !== 'satirical') };
assert(validateSafetyConstructStructure(missingSatire).some((issue) => issue.includes('Satirical Guide is missing')), 'a construct without its Satirical Guide fails structure validation');

const wrongClass = { ...base, contentClass: 'pattern' as unknown as SafetyConstructDefinition['contentClass'] };
assert(validateSafetyConstructStructure(wrongClass).some((issue) => issue.includes('contentClass must be safety-construct')), 'a non-safety content class fails structure validation');

const forcedPublish = { ...base, published: true, status: 'published' as const };
assert(validateSafetyConstructStructure(forcedPublish).some((issue) => issue.includes('human safety review')), 'publishing while human safety review is required fails');

const rogueScore = JSON.parse(JSON.stringify(base)) as SafetyConstructDefinition & { score: number };
rogueScore.score = 87;
assert(validateSafetyConstructStructure(rogueScore).some((issue) => issue.includes("'score'")), 'a score field fails structure validation');

const unknownPattern = { ...base, relatedPersonPatternIds: ['not-a-real-pattern'] };
assert(validateSafetyConstruct(unknownPattern, { knownPatternIds, knownDynamicIds, knownConstructIds: new Set(ids) }).some((issue) => issue.code === 'reference'), 'an unresolvable person-pattern link fails validation');

const sharedBlame = { ...base, responsibilityFrame: ['Both sides are equally responsible for the abuse.'] };
assert(validateSafetyConstruct(sharedBlame, { knownPatternIds, knownDynamicIds, knownConstructIds: new Set(ids) }).some((issue) => issue.code === 'responsibility'), 'shared-blame responsibility framing fails validation');

const duplicateId = [...RECORDS, { ...RECORDS[1], id: RECORDS[0].id }];
assert(validateSafetyConstructRegistry(duplicateId, { knownPatternIds, knownDynamicIds }).some((issue) => issue.code === 'duplicate-id'), 'duplicate ids fail registry validation');

console.log('\n10. schema carries no loop/role machinery');
for (const record of RECORDS) {
  const keys = Object.keys(record);
  assert(!keys.includes('positions') && !keys.includes('loopSteps') && !keys.includes('asymmetryNote'), `${record.id}: no loop/position fields exist in the schema`);
  assert(!keys.includes('score') && !keys.includes('diagnosis'), `${record.id}: no assessment fields exist in the schema`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL SAFETY CONSTRUCT CATALOG TESTS PASSED');
process.exit(0);
