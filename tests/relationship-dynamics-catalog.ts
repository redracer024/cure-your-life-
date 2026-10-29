/**
 * Relationship Dynamics catalog tests (Genre 10 — brief §43–§51).
 *
 * Pins the content-class architecture, not the import mechanics (that is
 * tests/relationship-dynamics-import.ts):
 *   - schema validation of every draft record against its content class
 *   - loop classes: >= 2 positions, loopSteps, asymmetry metadata
 *   - safety-construct shape: zero positions, no loop, satire forbidden
 *   - id/slug disjointness from person-pattern canonical ids, expansion
 *     draft ids, practice ids, and animal ids (namespace safety)
 *   - roster honesty: 5 plan rows → 3 imported loops + 1 crossover-only +
 *     1 safety-construct (implemented in its own registry, NOT here);
 *     0 missing, 0 fabricated records
 *   - NO canonical promotions, NO mascots, NO scoring/clinical mapping
 *   - package-supported distinctions pinned per dynamic (Demand-Withdraw,
 *     Pursuer-Distancer, Drama Triangle)
 *   - module lifecycle values valid; publication rules hold
 *
 * Node-side only (tsx). Reads files, writes nothing, publishes nothing.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_DEFINITIONS, SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';
import { EXPANDED_DRAFT_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/expansion';
import { RELATIONSHIP_DYNAMIC_DRAFT_RECORDS } from '../content-import/relationship-dynamics/dynamic-records';
import { getRelationshipDynamic, listPublishedRelationshipDynamicIds } from '../src/lib/relationshipDynamics/registry';
import {
  DYNAMIC_CONTENT_CLASSES,
  DYNAMIC_MODULE_KINDS,
  REQUIRED_DYNAMIC_MODULES,
  FORBIDDEN_DYNAMIC_MODULES,
  validateRelationshipDynamicStructure,
} from '../src/lib/relationshipDynamics/types';
import { validateRelationshipDynamicRegistry } from '../src/lib/relationshipDynamics/validation';
import { moduleCompleteness, deriveDynamicEditorialStage } from '../src/lib/relationshipDynamics/editorial';
import { getHandbookGenre, RELATIONSHIP_DYNAMIC_DISPOSITIONS } from '../content-import/pattern-library/handbook-production-plan';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const RECORDS = [...RELATIONSHIP_DYNAMIC_DRAFT_RECORDS];

console.log('1. record set matches the ruled roster');
assert(RECORDS.length === 3, `3 draft records (Demand-Withdraw, Drama Triangle, Pursuer-Distancer) — got ${RECORDS.length}`);
assert(RECORDS.map((r) => r.id).sort().join(',') === 'demand-withdraw,drama-triangle,pursuer-distancer', 'record ids exactly the three active loop dynamics');
assert(!RECORDS.some((r) => r.id === 'trauma-bond' || r.id === 'trauma-bonder'), 'no Relationship Dynamic record for Trauma Bonder — it lives in the safety-construct registry');
assert(!RECORDS.some((r) => r.id === 'enabler-martyr' || r.id === 'enabler'), 'no Enabler/Martyr record (crossover-only retired)');

console.log('\n2. per-record structural validation (class-gated)');
for (const record of RECORDS) {
  const issues = validateRelationshipDynamicStructure(record);
  assert(issues.length === 0, `${record.id}: structure valid (${issues.join('; ') || 'no issues'})`);
  const isLoop = record.contentClass === 'interaction-loop' || record.contentClass === 'role-loop';
  assert(isLoop, `${record.id}: contentClass is a loop class (got ${record.contentClass})`);
  assert(record.positions.length >= 2, `${record.id}: >= 2 positions (got ${record.positions.length})`);
  assert((record.loopSteps ?? []).length > 0, `${record.id}: loopSteps present`);
  assert(Boolean(record.asymmetryNote), `${record.id}: asymmetryNote present (handoff §19)`);
  assert(Boolean(record.teachingCenter.trim()), `${record.id}: teachingCenter present`);
  assert(Boolean(record.provenanceNote.trim()), `${record.id}: provenanceNote present`);
  assert(record.contextNotes.length > 0, `${record.id}: contextNotes present`);
  for (const position of record.positions) {
    assert(Boolean(position.id && position.label && position.description && position.switchingNote), `${record.id}: position '${position.id}' carries id/label/description/switchingNote`);
    assert(position.label.toLowerCase() !== 'victim' || record.id === 'drama-triangle', `${record.id}: no bare identity label`);
  }
  // Modules: required set present, lifecycle vocabulary valid.
  const kinds = record.modules.map((m) => m.kind);
  for (const required of REQUIRED_DYNAMIC_MODULES[record.contentClass]) {
    assert(kinds.includes(required), `${record.id}: required module '${required}' present`);
  }
  for (const kind of kinds) {
    assert(!FORBIDDEN_DYNAMIC_MODULES[record.contentClass].includes(kind), `${record.id}: module '${kind}' allowed for ${record.contentClass}`);
    assert((DYNAMIC_MODULE_KINDS as readonly string[]).includes(kind), `${record.id}: module kind '${kind}' is a declared enum value`);
  }
  const completeness = moduleCompleteness(record);
  assert(completeness.complete && completeness.missing.length === 0, `${record.id}: all required modules present`);
  assert(record.modules.every((m) => m.contentStatus === 'needs-review'), `${record.id}: every module contentStatus needs-review`);
  assert(record.status === 'needs-review' && record.published === false, `${record.id}: dynamic-level status needs-review, published false`);
  assert(deriveDynamicEditorialStage(record) === 'needs-review', `${record.id}: derived editorial stage is needs-review (got ${deriveDynamicEditorialStage(record)})`);
}

console.log('\n3. namespace disjointness (global id collision test, brief §48)');
const canonicalIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));
const seedIds = new Set(SEED_PATTERN_DEFINITIONS.map((p) => p.id));
const expandedIds = new Set(EXPANDED_DRAFT_PATTERN_DEFINITIONS.map((p) => p.id));
const animalIds = new Set(SEED_PATTERN_ANIMALS.map((a) => a.id));
const dynamicIds = new Set(RECORDS.map((r) => r.id));
const dynamicSlugs = new Set(RECORDS.map((r) => r.slug));
for (const id of dynamicIds) {
  assert(!canonicalIds.has(id), `dynamic id '${id}' disjoint from person-pattern canonical ids`);
  assert(!seedIds.has(id), `dynamic id '${id}' disjoint from seed pattern ids`);
  assert(!expandedIds.has(id), `dynamic id '${id}' disjoint from EXPANDED draft ids`);
  assert(!animalIds.has(id), `dynamic id '${id}' disjoint from animal ids`);
  assert(!KNOWN_PRACTICE_IDS.has(id), `dynamic id '${id}' disjoint from practice ids`);
}
for (const slug of dynamicSlugs) {
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => p.slug === slug), `dynamic slug '${slug}' disjoint from canonical slugs`);
  assert(![...canonicalIds].some((id) => id === slug), `dynamic slug '${slug}' never equals a canonical id (globally-routed slug safety)`);
}
// Related person pattern ids all resolve to canonical patterns and never to dynamics.
for (const record of RECORDS) {
  for (const ref of record.relatedPersonPatternIds) {
    assert(canonicalIds.has(ref), `${record.id}: related person pattern '${ref}' resolves in the canonical catalog`);
    assert(!dynamicIds.has(ref), `${record.id}: related person pattern '${ref}' is not a dynamic id`);
  }
}

console.log('\n4. no clinical mapping / no scoring (brief §51)');
for (const record of RECORDS) {
  const flat = JSON.stringify(record).toLowerCase();
  for (const forbidden of ['"score', '"percent', '"severity', '"diagnos', '"quiz', '"assessment', '"result"', '"dsM', '"icd']) {
    assert(!flat.includes(forbidden), `${record.id}: no forbidden assessment-style field '${forbidden}' anywhere in the record`);
  }
  assert(!flat.includes('"animal'), `${record.id}: no mascot/animal metadata`);
  assert(record.relatedPracticeIds.length === 0, `${record.id}: relatedPracticeIds empty (package rule — no fabricated ids)`);
}

console.log('\n5. full registry validation (cross-record rules)');
const issues = validateRelationshipDynamicRegistry(RECORDS, { knownPatternIds: canonicalIds });
assert(issues.length === 0, `registry validates clean (${issues.map((i) => `${i.dynamicId}:${i.detail}`).join(' | ') || 'no issues'})`);
assert(listPublishedRelationshipDynamicIds().length === 0, 'zero published dynamics (production registry empty by construction)');

console.log('\n6. package-supported distinctions (brief §45–§47)');
const dw = RECORDS.find((r) => r.id === 'demand-withdraw')!;
const dwNotAuto = (dw.notAutomatically ?? []).join(' | ').toLowerCase();
assert(dwNotAuto.includes('one incident'), 'DW: one incident is not automatically the dynamic');
assert(dwNotAuto.includes('reasonable request'), 'DW: a reasonable request is not automatically demanding pathology');
assert(dwNotAuto.includes('freely accepted pause'), 'DW: a healthy pause is not automatically withdrawal');
assert(dwNotAuto.includes('genuine incapacity'), 'DW: genuine incapacity protected');
assert(dwNotAuto.includes('privacy or protective disengagement'), 'DW: protective disengagement protected');
assert(dw.relatedDynamicIds.includes('pursuer-distancer'), 'DW cross-references Pursuer-Distancer (commonly confused)');
assert(dw.relatedPersonPatternIds.includes('stonewaller'), 'DW links Stonewaller as a neighbor (distinct, not identical)');
assert(dw.relatedPersonPatternIds.includes('the-conflict-avoidant'), 'DW links Conflict-Avoidant as a neighbor');
assert(dw.relatedPersonPatternIds.includes('anxious-clinger'), 'DW links Anxious Clinger as a neighbor');
const dwNotAutoText = (dw.notAutomatically ?? []).join(' | ');
assert(/stonewall/i.test(JSON.stringify(dw)) || dw.relatedPersonPatternIds.includes('stonewaller'), 'DW stonewalling distinction reachable (neighbor ref or notAutomatically)');

const pd = RECORDS.find((r) => r.id === 'pursuer-distancer')!;
assert(pd.relatedDynamicIds.includes('demand-withdraw'), 'PD cross-references Demand-Withdraw (mandatory commonly-confused pin)');
assert(pd.provenance === 'tradition-or-school', 'PD provenance is tradition-or-school (practitioner formulation, not empirical construct)');
assert(pd.relatedPersonPatternIds.includes('anxious-clinger') && pd.relatedPersonPatternIds.includes('avoider'), 'PD links Anxious Clinger + Avoider as separate neighbors (loop is not a double diagnosis)');
assert(pd.relatedPersonPatternIds.includes('the-avoidant-anxious-pendulum'), 'PD links the within-person Pendulum canonical as a distinction');
assert(pd.relatedPersonPatternIds.includes('fearful-avoidant'), 'PD links Fearful-Avoidant as an attachment-adjacent distinction');
const pdPositions = pd.positions.map((p) => p.id);
assert(pdPositions.includes('pursuing') && pdPositions.includes('distancing'), 'PD positions are pursuing/distancing (interaction positions, not attachment types)');
assert(pd.positions.every((p) => Boolean(p.switchingNote)), 'PD every position carries a switching note (positions are never identities)');
const pdText = JSON.stringify(pd).toLowerCase();
assert(!pdText.includes('pursuer = anxious') && !pdText.includes('distancer = avoidant'), 'PD never encodes pursuer=anxious / distancer=avoidant');

const dt = RECORDS.find((r) => r.id === 'drama-triangle')!;
assert(dt.provenance === 'named-model', 'DT provenance named-model (Karpman 1968)');
assert(dt.provenanceNote.includes('Karpman'), 'DT provenanceNote names Karpman');
const dtPositions = dt.positions.map((p) => ({ id: p.id, label: p.label, sourceName: p.sourceName }));
assert(dtPositions.length === 3, `DT has exactly 3 positions (got ${dtPositions.length})`);
assert(dtPositions.every((p) => Boolean(p.sourceName)), 'DT every position carries its Karpman source name (dual-label fidelity)');
assert(dtPositions.some((p) => p.sourceName === 'Victim' && p.label.toLowerCase().includes('one-down')), 'DT one-down display label carries Karpman "Victim" as sourceName only');
assert(dtPositions.some((p) => p.sourceName === 'Persecutor' && p.label.toLowerCase().includes('blaming')), 'DT blaming/control display label carries Karpman "Persecutor" as sourceName only');
assert(dtPositions.some((p) => p.sourceName === 'Rescuer' && p.label.toLowerCase().includes('rescue')), 'DT rescue display label carries Karpman "Rescuer" as sourceName only');
assert(dt.relatedPersonPatternIds.includes('persecutor'), 'DT links the Persecutor PERSON pattern as a neighbor ref only');
assert(dt.relatedPersonPatternIds.includes('chronic-rescuer'), 'DT links Chronic Rescuer as a neighbor ref only');
assert(dt.relatedPersonPatternIds.includes('the-white-knight'), 'DT links White Knight as a neighbor ref only');
assert(dt.relatedPersonPatternIds.includes('martyr'), 'DT links Martyr as a neighbor ref only');
assert(dt.relatedDynamicIds.includes('demand-withdraw') && dt.relatedDynamicIds.includes('pursuer-distancer'), 'DT cross-references both loop dynamics');
const dtFlat = JSON.stringify(dt);
assert(!/victim mentality/i.test(dtFlat), 'DT: "victim mentality" appears nowhere');
assert(!dtFlat.includes('"You are the Victim"') && !dtFlat.includes('You are the victim'), 'DT: no "you are the victim" identity assignment');

console.log('\n7. id disjointness from the published registry + relationship graph untouched');
assert(SEED_PATTERN_RELATIONS.length > 0, 'person relationshipGraph still loads (untouched)');
for (const record of RECORDS) {
  const inGraph = SEED_PATTERN_RELATIONS.some((rel) => rel.fromPatternId === record.id || rel.toPatternId === record.id);
  assert(!inGraph, `${record.id}: no person-graph edge was added for a dynamic (typed refs only, model §26 Option D)`);
}
assert(getRelationshipDynamic('demand-withdraw') === null, 'published accessor has no draft demand-withdraw');

console.log('\n8. roster honesty (plan rows, brief §39)');
const genre = getHandbookGenre('relationship-dynamics');
assert(genre !== null, 'relationship-dynamics genre exists');
const rows = genre!.refs.filter((ref) => ref.kind === 'relationship-dynamic');
assert(rows.length === 5, `plan keeps all 5 rows (denominator honesty) — got ${rows.length}`);
assert(rows.every((ref) => ref.dynamicDisposition && (RELATIONSHIP_DYNAMIC_DISPOSITIONS as readonly string[]).includes(ref.dynamicDisposition)), 'every row carries a valid disposition');
assert(rows.filter((ref) => ref.dynamicDisposition === 'imported-needs-review').length === 3, '3 imported-needs-review rows');
assert(rows.filter((ref) => ref.dynamicDisposition === 'crossover-only').length === 1, '1 crossover-only row (Enabler/Martyr)');
assert(rows.filter((ref) => ref.dynamicDisposition === 'safety-class-await-rewrite').length === 0, '0 rows still awaiting the rewrite (the Genre 11 safety-class row is now implemented)');
assert(rows.filter((ref) => ref.dynamicDisposition === 'safety-construct-implemented').length === 1, '1 safety-construct-implemented row (Trauma Bonder — dedicated Safety Constructs registry, still no dynamic record)');
assert(rows.every((ref) => !ref.targetPatternId), 'no Genre 10 row carries a person-pattern canonical id');

console.log('\n9. canonical count unchanged (brief §49)');
assert(PATTERN_DYNAMICS_CATALOG.patterns.length === 77, `canonical PatternDefinition count 77 (73 + Genre 11 retained-title batch 4 — Genre 10 adds none) (got ${PATTERN_DYNAMICS_CATALOG.patterns.length})`);
assert(SEED_PATTERN_ANIMALS.length === 78, `animal registry 78 (72 + 4 Genre 11 retained-title mascots + 2 safety-construct narrators Moth/Angler — still no Genre 10 dynamics mascots) (got ${SEED_PATTERN_ANIMALS.length})`);

console.log('\n10. storage surface + library absence (§27/§28)');
{
  // Dynamics are not SavedPatternRecord rows: saved-pattern storage carries
  // no dynamic ids, so the personal library cannot serialize them.
  const storagePath = join(process.cwd(), 'src', 'lib', 'patterns', 'savedPatternStorage.ts');
  assert(existsSync(storagePath), 'savedPatternStorage.ts exists');
  const storageSource = readFileSync(storagePath, 'utf8');
  assert(!/demand-withdraw|drama-triangle|pursuer-distancer/.test(storageSource), 'savedPatternStorage has no dynamic ids');

  // Public person-pattern surfaces never list the dynamic ids: the published
  // seed catalog, the animal/mascot registry, and the combined draft+seed
  // registry all stay disjoint from the dynamic namespace.
  const dynamicIds = ['demand-withdraw', 'drama-triangle', 'pursuer-distancer', 'trauma-bonder', 'enabler-martyr'];
  const seedFlat = JSON.stringify(SEED_PATTERN_DEFINITIONS);
  const expandedFlat = JSON.stringify(EXPANDED_DRAFT_PATTERN_DEFINITIONS);
  for (const id of dynamicIds) {
    assert(!SEED_PATTERN_ANIMALS.some((a) => a.id === id), `${id}: absent from the animal registry`);
    assert(!seedFlat.includes(`"${id}"`), `${id}: absent from the seed catalog`);
    assert(!expandedFlat.includes(`"${id}"`), `${id}: absent from the draft expansion registry`);
    assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => p.id === id), `${id}: absent from the canonical pattern catalog`);
    assert(getRelationshipDynamic(id as never) === null || listPublishedRelationshipDynamicIds().includes(id), `${id}: published accessor is gated`);
    assert(!listPublishedRelationshipDynamicIds().includes(id), `${id}: not in published dynamic ids`);
  }

  // The saved-pattern bundle must not serialize dynamic records either.
  const bundleMarkers = ['The Demand-Withdraw Loop', 'The Drama Triangle', 'The Pursuer-Distancer Loop'];
  const assetsDir = join(process.cwd(), 'dist', 'assets');
  const bundleFiles = existsSync(assetsDir) ? readdirSync(assetsDir).filter((f) => f.endsWith('.js')) : [];
  const leaked: string[] = [];
  for (const f of bundleFiles) {
    const text = readFileSync(join(assetsDir, f), 'utf8');
    if (bundleMarkers.some((m) => text.includes(m))) leaked.push(f);
  }
  assert(leaked.length === 0, `dynamic titles absent from production bundle (leaked in: ${leaked.join(', ') || 'none'})`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL RELATIONSHIP DYNAMICS CATALOG TESTS PASSED');
process.exit(0);
