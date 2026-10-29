/**
 * Relationship Dynamics editorial-status tests (Genre 10 — brief §38–§40, §53).
 *
 * Consistency across the three Genre 10 surfaces:
 *   - plan (handbook-production-plan.ts): 5 rows, each with a disposition
 *   - registry (draft records): exactly the 3 imported loop dynamics
 *   - board (handbookProductionBoard.ts): derives honest per-row states —
 *     imported-needs-review × 3, crossover-only × 1, safety-construct-
 *     implemented × 1 (Genre 10's Trauma Bonder row now points at the
 *     implemented Safety Construct in src/lib/safetyConstructs/) — and
 *     never forces a dynamic row into a Satirical/Recovery pair column
 *
 * Also pins:
 *   - the crossover-only row never renders as a missing package
 *   - the safety-construct row is imported-needs-review and unpublished —
 *     human safety review remains the publication gate
 *   - the Genre 11 sensitive-title roster (incl. Trauma-Bonder) is untouched
 *     structurally: still a planned ref, still no person canonical id
 *   - all three imports remain needs-review / published:false (production
 *     exclusion from search + public accessors, verified in the other suites)
 *   - no dynamic row inflates the person-pair queues or pair counts
 *
 * Node-side only (tsx).
 */
import {
  buildHandbookBoard,
  type BoardGuideInput,
} from '../content-import/pattern-library/handbookProductionBoard';
import {
  HANDBOOK_GENRES,
  HANDBOOK_PRODUCTION_STATUSES,
  HANDBOOK_PRODUCTION_STATUS_LABELS,
  RELATIONSHIP_DYNAMIC_DISPOSITIONS,
  RELATIONSHIP_DYNAMIC_DISPOSITION_LABELS,
  getHandbookGenre,
  sensitiveTitleRefs,
} from '../content-import/pattern-library/handbook-production-plan';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { SEED_BRUTAL_GUIDES, SEED_RECOVERY_GUIDES } from '../src/lib/patterns/seed/guides';
import { RELATIONSHIP_DYNAMIC_DRAFT_RECORDS } from '../content-import/relationship-dynamics/dynamic-records';
import { deriveDynamicEditorialStage } from '../src/lib/relationshipDynamics/editorial';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

console.log('1. plan schema extension is complete and labeled');
assert((HANDBOOK_PRODUCTION_STATUSES as readonly string[]).includes('crossover-only'), 'status model includes crossover-only');
assert((HANDBOOK_PRODUCTION_STATUSES as readonly string[]).includes('safety-class'), 'status model includes safety-class');
assert(Boolean(HANDBOOK_PRODUCTION_STATUS_LABELS['crossover-only']), 'crossover-only has a label');
assert(Boolean(HANDBOOK_PRODUCTION_STATUS_LABELS['safety-class']), 'safety-class has a label');
for (const disposition of RELATIONSHIP_DYNAMIC_DISPOSITIONS) {
  assert(Boolean(RELATIONSHIP_DYNAMIC_DISPOSITION_LABELS[disposition]), `disposition '${disposition}' has a label`);
}

console.log('\n2. board derivation over the real plan (empty guide inputs)');
const emptyGuides: BoardGuideInput[] = [];
const board = buildHandbookBoard({
  patterns: PATTERN_DYNAMICS_CATALOG.patterns,
  seedGuides: emptyGuides,
  importedGuides: emptyGuides,
  ledger: { version: 1, description: 'test', entries: [] },
  knownAnimalIds: new Set(SEED_PATTERN_ANIMALS.map((animal) => animal.id)),
});
const dynamicRows = board.rows.filter((row) => row.kind === 'relationship-dynamic');
assert(dynamicRows.length === 5, `board renders all 5 Genre 10 rows — got ${dynamicRows.length}`);
const byDisposition = (disposition: string) => dynamicRows.filter((row) => row.dynamicDisposition === disposition);
assert(byDisposition('imported-needs-review').length === 3, '3 rows imported-needs-review');
assert(byDisposition('crossover-only').length === 1, '1 row crossover-only');
assert(byDisposition('safety-class-await-rewrite').length === 0, '0 rows still awaiting the safety-module rewrite (the Genre 11 rewrite landed as a Safety Construct)');
assert(byDisposition('safety-construct-implemented').length === 1, '1 row safety-construct-implemented (Trauma Bonder)');
for (const row of byDisposition('imported-needs-review')) {
  assert(row.productionStatus === 'imported-needs-review', `${row.title}: board productionStatus imported-needs-review`);
  assert(row.nextAction === 'Review dynamic package modules', `${row.title}: next action is module review (got '${row.nextAction}')`);
  assert(row.dynamicContentClass === 'interaction-loop' || row.dynamicContentClass === 'role-loop', `${row.title}: content class carried on the row`);
  assert(Boolean(row.dynamicModuleState) && row.dynamicModuleState!.includes('needs-review'), `${row.title}: module state honestly reports needs-review`);
  assert(!row.satirical && !row.recovery, `${row.title}: NO pair columns filled (pair rule does not exist for this class)`);
  assert(row.patternId === null, `${row.title}: never mapped to a person-pattern id`);
}
const retiredRow = byDisposition('crossover-only')[0]!;
assert(retiredRow.title === 'Enabler/Martyr Combo', 'retired row is Enabler/Martyr Combo');
assert(retiredRow.productionStatus === 'crossover-only', 'retired row productionStatus crossover-only');
assert(retiredRow.nextAction.includes('No action'), `retired row next action is a no-op (got '${retiredRow.nextAction}')`);
assert(!retiredRow.nextAction.includes('Write') && !retiredRow.nextAction.includes('Await source'), 'retired row never renders as a missing package');
assert(retiredRow.dynamicModuleState!.includes('no dynamic record'), 'retired row module state says no record/modules');
const safetyRow = byDisposition('safety-construct-implemented')[0]!;
assert(safetyRow.title === 'Trauma Bonder', 'safety-construct row is Trauma Bonder (visible title per the fixed product ruling)');
assert(safetyRow.productionStatus === 'imported-needs-review', 'safety-construct row productionStatus imported-needs-review');
assert(safetyRow.nextAction.includes('Safety Constructs'), `safety-construct next action points at the Safety Constructs registry (got '${safetyRow.nextAction}')`);
assert(safetyRow.dynamicContentClass === 'safety-construct', 'safety-construct row content class safety-construct');
assert(safetyRow.safetyConstructId === 'trauma-bonder', 'safety-construct row carries the registry id');
assert(safetyRow.patternId === null, 'safety-construct row never mapped to a person-pattern id');
assert(!safetyRow.satirical && !safetyRow.recovery, 'safety-construct row carries NO pair columns');

console.log('\n3. Genre 10 aggregate view');
assert(board.relationshipDynamics.total === 5, `aggregate total 5 — got ${board.relationshipDynamics.total}`);
assert(board.relationshipDynamics.importedNeedsReview === 3, 'aggregate imported-needs-review 3');
assert(board.relationshipDynamics.crossoverOnly === 1, 'aggregate crossover-only 1');
assert(board.relationshipDynamics.safetyClassPending === 0, 'aggregate safety-class pending 0 (implemented)');
assert(board.relationshipDynamics.safetyConstructImplemented === 1, 'aggregate safety-construct implemented 1');
assert(board.relationshipDynamics.published === 0, 'aggregate published 0');
assert(board.relationshipDynamics.awaitPackage === 0, 'aggregate awaiting-package 0 (all three arrived)');

console.log('\n4. Genre 10 rows never pollute the person-pair queues or counts');
assert(board.queue.needsEditorialReview.every((row) => row.kind !== 'relationship-dynamic'), 'pair review queue excludes dynamic rows');
assert(board.queue.needsRecovery.every((row) => row.kind !== 'relationship-dynamic'), 'needs-Recovery queue excludes dynamic rows');
assert(board.queue.needsSatirical.every((row) => row.kind !== 'relationship-dynamic'), 'needs-Satirical queue excludes dynamic rows');
assert(board.queue.done.every((row) => row.productionStatus === 'published'), 'done queue still contains only published rows (crossover-only is not in it)');
assert(board.counts.totalCanonicalPatterns === PATTERN_DYNAMICS_CATALOG.patterns.length, `canonical count unchanged — ${board.counts.totalCanonicalPatterns}`);

console.log('\n5. genre progress view counts honestly');
const genreView = board.genres.find((view) => view.genre.genreId === 'relationship-dynamics');
assert(Boolean(genreView), 'genre view exists');
assert(genreView!.progress.total === 5, `genre progress total 5 — got ${genreView!.progress.total}`);
assert(genreView!.progress.done === 1, `genre progress done = 1 (crossover-only is terminal) — got ${genreView!.progress.done}`);
assert(genreView!.progress.blocked === 0, `genre progress blocked = 0 (nothing awaits the safety-module rewrite anymore) — got ${genreView!.progress.blocked}`);
assert(genreView!.progress.inProgress === 4, `genre progress in-progress = 4 (3 dynamics + 1 safety construct, all imported-needs-review) — got ${genreView!.progress.inProgress}`);
assert(genreView!.progress.notStarted === 0, `genre progress not-started = 0 — got ${genreView!.progress.notStarted}`);

console.log('\n6. plan ↔ registry consistency');
const genre = getHandbookGenre('relationship-dynamics')!;
const planImported = genre.refs
  .filter((ref) => ref.dynamicDisposition === 'imported-needs-review')
  .map((ref) => ref.ref);
assert(planImported.length === RELATIONSHIP_DYNAMIC_DRAFT_RECORDS.length, `plan imported rows (${planImported.length}) match draft records (${RELATIONSHIP_DYNAMIC_DRAFT_RECORDS.length})`);
for (const record of RELATIONSHIP_DYNAMIC_DRAFT_RECORDS) {
  assert(record.status === 'needs-review' && record.published === false, `${record.id}: needs-review + unpublished`);
  assert(deriveDynamicEditorialStage(record) === 'needs-review', `${record.id}: derived stage needs-review`);
  assert(record.modules.every((module) => module.contentStatus === 'needs-review'), `${record.id}: all modules needs-review`);
}
assert(genre.refs.every((ref) => ref.kind === 'relationship-dynamic'), 'every Genre 10 ref is kind relationship-dynamic');
assert(genre.refs.every((ref) => !ref.targetPatternId), 'no Genre 10 ref carries a person-pattern canonical id');

console.log('\n7. sensitive-title roster (Genre 11) untouched');
const sensitive = sensitiveTitleRefs();
assert(sensitive.length === 12, `12 sensitive titles — got ${sensitive.length}`);
const traumaBonder = sensitive.find((entry) => entry.entry.ref === 'Trauma-Bonder');
assert(Boolean(traumaBonder), 'Trauma-Bonder row still present in Genre 11');
assert(traumaBonder!.entry.kind === 'planned' && !traumaBonder!.entry.targetPatternId, 'Trauma-Bonder stays a planned ref with no canonical id');
assert(traumaBonder!.genreId === 'sensitive-title-review', 'Trauma-Bonder lives in the Sensitive Title Review genre (taxonomy-ruled)');
assert(traumaBonder!.entry.safetyConstructId === 'trauma-bonder', 'Trauma-Bonder row points at its safety-construct record');
assert(traumaBonder!.entry.taxonomyFinalName === 'Trauma Bonder', 'Trauma-Bonder visible title is Trauma Bonder');
assert(traumaBonder!.entry.sourcePackage === 'BodySignal_Trauma_Bonder_Companion_Editorial_Package.md', 'the companion package is now consumed and referenced as provenance');
const predator = sensitive.find((entry) => entry.entry.ref === 'Predator');
assert(predator?.entry.safetyConstructId === 'predatory-exploitation', 'Predator row points at its safety-construct record');
assert(predator?.entry.taxonomyFinalName === 'Predator', 'Predator visible title is Predator');
assert(predator?.entry.kind === 'planned' && !predator?.entry.targetPatternId, 'Predator stays a planned ref with no canonical id');

console.log('\n8. Genres 1–9 unaffected (statuses additive only)');
const genres = HANDBOOK_GENRES.map((entry) => entry.genreId);
assert(genres.length === 12, `12 genres — got ${genres.length}`);
for (const genreEntry of HANDBOOK_GENRES) {
  if (genreEntry.genreId === 'relationship-dynamics') continue;
  for (const ref of genreEntry.refs) {
    assert(ref.dynamicDisposition === undefined && ref.dynamicContentClass === undefined && ref.dynamicModuleState === undefined, `${genreEntry.genreId}/${ref.ref}: no Genre 10 fields on non-Genre-10 rows`);
  }
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL RELATIONSHIP DYNAMICS EDITORIAL-STATUS TESTS PASSED');
process.exit(0);
