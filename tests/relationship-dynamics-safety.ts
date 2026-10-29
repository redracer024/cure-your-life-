/**
 * Relationship Dynamics safety tests (Genre 10 — brief §52, model Part VII).
 *
 * Safety override is data-model + UI law:
 *   - the pinned coercionCheck context note on every record, verbatim
 *   - the pinned safety override reproduced in safetyNotes and in every SAFETY
 *     module body, verbatim
 *   - the Drama Triangle actual-victimization guardrail pinned verbatim in
 *     record safetyNotes AND in the triangle's SAFETY module body
 *   - UI affordance: the detail component renders the safety banner constant
 *     and routes to the Safety module (source-pinned)
 *   - a record lacking the safety override fails validation (not a warning)
 *   - safety-construct rules exist and are enforced (no satire, no roles,
 *     safety module first) even though no safety-construct record ships in
 *     THIS registry (safety constructs have their own)
 *   - no "it takes two" / equal-responsibility epistemics anywhere in records
 *     or module bodies
 *   - Trauma Bonder is consumed by the SAFETY CONSTRUCT import (own registry,
 *     own manuscripts), never by Relationship Dynamics: no dynamic record, no
 *     dynamic module file, package referenced only as safety-row provenance
 *
 * Node-side only (tsx). Reads source files; writes nothing.
 */
import { existsSync, readFileSync } from 'node:fs';

import { RELATIONSHIP_DYNAMIC_DRAFT_RECORDS } from '../content-import/relationship-dynamics/dynamic-records';
import {
  ACTUAL_VICTIMIZATION_GUARDRAIL,
  COERCION_CHECK_CONTEXT_PREFIX,
  COERCION_CHECK_NOTE,
  FORBIDDEN_SYMMETRY_PHRASES,
  hasActualVictimizationGuardrail,
  hasCoercionCheck,
  hasSafetyOverrideNote,
  scanForSymmetryPhrases,
  validateDynamicSafety,
} from '../src/lib/relationshipDynamics/safetyRules';
import { validateRelationshipDynamic, validateRelationshipDynamicRegistry } from '../src/lib/relationshipDynamics/validation';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { stripModuleFrontmatter } from '../src/lib/relationshipDynamics/moduleFormat';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const RECORDS = [...RELATIONSHIP_DYNAMIC_DRAFT_RECORDS];

console.log('1. coercion check present + verbatim on every record');
for (const record of RECORDS) {
  assert(hasCoercionCheck(record), `${record.id}: contextNotes carries the coercionCheck-prefixed pinned note`);
  assert(record.contextNotes.some((note) => note === `${COERCION_CHECK_CONTEXT_PREFIX}${COERCION_CHECK_NOTE}`), `${record.id}: coercionCheck is verbatim (byte-equal to the pinned constant)`);
  assert(hasSafetyOverrideNote(record), `${record.id}: safetyNotes reproduce the pinned safety override`);
}

console.log('\n2. safety module present on every record, body reproduces the override');
for (const record of RECORDS) {
  assert(record.modules.some((module) => module.kind === 'safety'), `${record.id}: a safety reader module exists`);
  const file = readFileSync(`content-import/relationship-dynamics/${record.id}.safety.md`, 'utf8');
  const stripped = stripModuleFrontmatter(file);
  assert(stripped !== null && stripped.body.includes(COERCION_CHECK_NOTE), `${record.id}: SAFETY module body reproduces the pinned override verbatim`);
}

console.log('\n3. Drama Triangle actual-victimization guardrail (test-pinned copy)');
const triangle = RECORDS.find((record) => record.id === 'drama-triangle');
assert(Boolean(triangle), 'drama-triangle record exists');
if (triangle) {
  assert(hasActualVictimizationGuardrail(triangle), 'triangle safetyNotes reproduce the guardrail verbatim');
  assert(triangle.safetyNotes!.includes(ACTUAL_VICTIMIZATION_GUARDRAIL), 'guardrail byte-equal to the model constant');
  const safetyBody = stripModuleFrontmatter(readFileSync('content-import/relationship-dynamics/drama-triangle.safety.md', 'utf8'))!.body;
  assert(safetyBody.includes(ACTUAL_VICTIMIZATION_GUARDRAIL), 'triangle SAFETY module body reproduces the guardrail verbatim');
  const understandBody = stripModuleFrontmatter(readFileSync('content-import/relationship-dynamics/drama-triangle.understand.md', 'utf8'))!.body;
  assert(understandBody.includes("names a position in a conflict drama"), 'understand module also carries the position-not-identity framing');
}
for (const record of RECORDS) {
  if (record.id === 'drama-triangle') continue;
  // The guardrail is mandatory for role-loops; other classes must not claim it.
  assert(!hasActualVictimizationGuardrail(record), `${record.id}: does not claim the triangle-specific guardrail`);
}

console.log('\n4. a record lacking the safety override FAILS validation');
const mutated = { ...RECORDS[0]!, contextNotes: ['some other note'], safetyNotes: ['generic note without the pinned override'] };
const mutatedIssues = validateDynamicSafety(mutated);
assert(mutatedIssues.some((issue) => issue.includes('coercionCheck')), 'removing the coercionCheck fails validation');
assert(mutatedIssues.some((issue) => issue.includes('safetyNotes')), 'replacing safetyNotes fails validation');
const noSafetyModule = { ...RECORDS[0]!, modules: RECORDS[0]!.modules.filter((module) => module.kind !== 'safety') };
assert(validateDynamicSafety(noSafetyModule).some((issue) => issue.includes("'safety' reader module is required")), 'removing the safety module fails validation');
// And the full validator surfaces those issues as errors, not warnings.
const validationIssues = validateRelationshipDynamic(mutated, { knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id)), knownDynamicIds: new Set(RECORDS.map((r) => r.id)) });
assert(validationIssues.some((issue) => issue.code === 'safety'), 'cross-record validator reports safety issues');
assert(!mutated.published, 'mutated fixture is unpublished (a published record with safety issues is doubly rejected)');

console.log('\n5. safety-construct class rules (no record ships; rules pinned anyway)');
const fakeSafetyConstruct = {
  ...RECORDS[0]!,
  id: 'fake-safety-construct',
  contentClass: 'safety-construct' as const,
  positions: [],
  loopSteps: undefined,
  asymmetryNote: undefined,
  safetyNotes: [COERCION_CHECK_NOTE],
  modules: [
    { kind: 'safety' as const, contentStatus: 'needs-review' as const },
    { kind: 'understand' as const, contentStatus: 'needs-review' as const },
    { kind: 'reality-check' as const, contentStatus: 'needs-review' as const },
    { kind: 'satirical-dynamic' as const, contentStatus: 'needs-review' as const },
  ],
};
const safetyConstructIssues = validateDynamicSafety(fakeSafetyConstruct);
assert(safetyConstructIssues.some((issue) => issue.includes('satire is forbidden')), 'safety-construct: satire module forbidden');
// Safety IS first in the fixture, so that rule must pass; flip the order to
// prove the rule actually fires.
assert(!safetyConstructIssues.some((issue) => issue.includes('safety module must come first')), 'safety-construct: safety-first ordering satisfied by the fixture');
const safetyNotFirst = { ...fakeSafetyConstruct, modules: [...fakeSafetyConstruct.modules].sort((a, b) => (a.kind === 'safety' ? 1 : 0) - (b.kind === 'safety' ? 1 : 0)) };
assert(safetyNotFirst.modules[0].kind !== 'safety' && validateDynamicSafety(safetyNotFirst).some((issue) => issue.includes('safety module must come first')), 'safety-construct: safety module must open the page (violated fixture fails)');
const fakeWithLoop = { ...fakeSafetyConstruct, loopSteps: ['step one'], modules: fakeSafetyConstruct.modules.filter((m) => m.kind !== 'satirical-dynamic'), safetyNotes: [COERCION_CHECK_NOTE] };
const structural = validateRelationshipDynamic(fakeWithLoop, { knownPatternIds: new Set(), knownDynamicIds: new Set() });
assert(structural.some((issue) => issue.detail.includes('loopSteps must be empty')), 'safety-construct: loopSteps must be empty');
const fakeWithPositions = { ...fakeWithLoop, loopSteps: undefined, positions: [{ id: 'x', label: 'X', description: 'd', switchingNote: 's' }] };
assert(validateRelationshipDynamic(fakeWithPositions, { knownPatternIds: new Set(), knownDynamicIds: new Set() }).some((issue) => issue.detail.includes('positions must be empty')), 'safety-construct: positions must be empty (no co-equal roles in abusive power imbalance)');

console.log('\n6. no equal-responsibility epistemics anywhere (records + module bodies)');
for (const record of RECORDS) {
  const recordText = [
    record.summary, record.teachingCenter, record.asymmetryNote ?? '',
    ...(record.contextNotes ?? []), ...(record.safetyNotes ?? []), ...(record.notAutomatically ?? []),
    ...(record.repairPrinciples ?? []), ...(record.deEscalatingMoves ?? []), ...(record.reflectionPrompts ?? []),
  ].join('\n');
  const hits = scanForSymmetryPhrases(recordText);
  assert(hits.length === 0, `${record.id}: no forbidden symmetry phrase in record prose (${hits.join(', ')})`);
  for (const module of record.modules) {
    const body = stripModuleFrontmatter(readFileSync(`content-import/relationship-dynamics/${record.id}.${module.kind}.md`, 'utf8'))!.body;
    const moduleHits = scanForSymmetryPhrases(body);
    assert(moduleHits.length === 0, `${record.id}/${module.kind}: no forbidden symmetry phrase (${moduleHits.join(', ')})`);
  }
}
assert(FORBIDDEN_SYMMETRY_PHRASES.includes('it takes two'), 'the "it takes two" phrase is in the forbidden list');
for (const record of RECORDS) {
  const allText = JSON.stringify(record).toLowerCase();
  assert(!allText.includes('it takes two'), `${record.id}: never encodes "it takes two"`);
}

console.log('\n7. asymmetry capability (handoff §19)');
for (const record of RECORDS) {
  assert(Boolean(record.asymmetryNote), `${record.id}: asymmetryNote present`);
  assert(record.asymmetryNote!.includes('not divided into equal shares'), `${record.id}: asymmetry note states responsibility is not divided into equal shares`);
  assert(record.asymmetryNote!.includes('Nobody is responsible for making another person stop abusive behavior'), `${record.id}: asymmetry note carries the no-perfect-communication-protection statement`);
}

console.log('\n8. UI safety affordance source-pinned');
const detailSource = readFileSync('src/components/relationships/dynamics/DynamicDetail.tsx', 'utf8');
assert(detailSource.includes('SAFETY_BANNER_LABEL'), 'detail component imports/uses the safety banner label');
assert(detailSource.includes('COERCION_CHECK_NOTE'), 'detail component renders the pinned coercion check');
assert(detailSource.includes("setTab('safety')"), 'safety banner routes to the Safety module');
assert(detailSource.includes("record.contentClass === 'safety-construct' ? 'safety'"), 'safety-construct pages open on Safety');
const browseSource = readFileSync('src/components/relationships/dynamics/RelationshipDynamicsBrowse.tsx', 'utf8');
assert(browseSource.includes('not a label for a person'), 'browse card carries the content-class badge copy');

console.log('\n9. Trauma Bonder is consumed by the SAFETY CONSTRUCT import — never by Relationship Dynamics');
assert(!RECORDS.some((record) => record.id.includes('trauma')), 'no trauma record in the Relationship Dynamic registry');
const planSource = readFileSync('content-import/pattern-library/handbook-production-plan.ts', 'utf8');
assert(/Trauma Bonder[\s\S]*?safety-construct-implemented/.test(planSource), 'plan row: Trauma Bonder disposition safety-construct-implemented (Genre 10 reconciliation)');
assert(/Trauma-Bonder[\s\S]*?blocked-taxonomy|blocked-taxonomy[\s\S]*?Trauma-Bonder/.test(planSource) || planSource.includes("'Trauma-Bonder'"), 'Genre 11 Trauma-Bonder row still present as a planned ref (taxonomy-ruled)');
assert(planSource.includes('BodySignal_Trauma_Bonder_Companion_Editorial_Package.md'), 'the companion package is now consumed: it is referenced as provenance on both safety-construct rows');
assert(planSource.includes("safetyConstructId: 'trauma-bonder'"), 'both plan rows point at the safety-construct record id');
// The consumption destination is the dedicated safety-construct import, not
// the dynamic module pipeline: no dynamic module file exists for it.
assert(!existsSync('content-import/relationship-dynamics/trauma-bonder.safety.md'), 'no Relationship Dynamic module manuscript for Trauma Bonder');
assert(existsSync('content-import/safety-constructs/trauma-bonder.satirical.md'), 'Satirical manuscript lives in content-import/safety-constructs/');
assert(existsSync('content-import/safety-constructs/trauma-bonder.recovery.md'), 'Recovery manuscript lives in content-import/safety-constructs/');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL RELATIONSHIP DYNAMICS SAFETY TESTS PASSED');
process.exit(0);
