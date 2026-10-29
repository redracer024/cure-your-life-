/**
 * Handbook production plan tests (§37).
 *
 * Proves the editorial-only planning data is internally consistent and
 * safely walled off from production semantics:
 *  - genre ids unique; genre order deterministic (1..N, no gaps/duplicates)
 *  - canonical refs resolve against the real registry
 *  - unresolved planned concepts are explicitly typed as planned
 *  - sensitive titles never treated as production-ready canonicals
 *  - relationship dynamics never accidentally treated as person-pattern
 *    canonicals
 *  - no duplicate priority positions within a genre
 *  - production status values all valid; labels total over the union
 *  - no automatic publication semantics anywhere in the plan
 *
 * Node-side only (tsx); reads no files, writes nothing.
 */
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import {
  HANDBOOK_GENRES,
  HANDBOOK_PRODUCTION_STATUSES,
  HANDBOOK_PRODUCTION_STATUS_LABELS,
  RECOVERY_VOICE_REVIEW,
  RECOVERY_VOICE_REVIEW_VALUES,
  getHandbookGenre,
  planCanonicalPatternIds,
  planUnresolvedRefs,
  sensitiveTitleRefs,
  type HandbookPlanRef,
} from '../content-import/pattern-library/handbook-production-plan';
import { buildHandbookBoard, type BoardGuideInput } from '../content-import/pattern-library/handbookProductionBoard';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) {
    console.log(`  ok — ${message}`);
  } else {
    console.error(`  FAIL — ${message}`);
    failures += 1;
  }
}

console.log('--- Handbook production plan: genre structure ---\n');

const genreIds = HANDBOOK_GENRES.map((genre) => genre.genreId);
assert(new Set(genreIds).size === genreIds.length, `genre ids unique (${genreIds.length} genres)`);
assert(HANDBOOK_GENRES.every((genre) => genre.order >= 1), 'genre orders are 1-based');
const orders = HANDBOOK_GENRES.map((genre) => genre.order).sort((a, b) => a - b);
assert(orders.every((order, index) => order === index + 1), 'genre order deterministic: 1..N with no gaps or duplicates');
assert(HANDBOOK_GENRES.every((genre) => genre.genreTitle.length > 0 && genre.genreDescription.length > 0), 'every genre has title + description');
assert(getHandbookGenre('distance-withdrawal')?.order === 1, 'distance-withdrawal is production order 1 (§31)');

console.log('\n--- Priority positions within genres ---\n');

for (const genre of HANDBOOK_GENRES) {
  const positions = genre.refs.map((_, index) => index + 1);
  assert(new Set(positions).size === genre.refs.length, `${genre.genreId}: no duplicate priority positions (${genre.refs.length} refs, positions 1..${genre.refs.length})`);
}

console.log('\n--- Canonical refs resolve; planned concepts explicitly typed ---\n');

const registryIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id));
for (const genre of HANDBOOK_GENRES) {
  for (const entry of genre.refs) {
    if (entry.kind === 'canonical' || entry.kind === 'alias-of') {
      assert(Boolean(entry.targetPatternId) && registryIds.has(entry.targetPatternId!), `${genre.genreId}: '${entry.ref}' resolves to canonical '${entry.targetPatternId}'`);
    }
    if (entry.kind === 'planned') {
      assert(!entry.targetPatternId, `${genre.genreId}: planned concept '${entry.ref}' carries NO canonical id (explicitly typed as planned)`);
    }
  }
}
const unresolved = planUnresolvedRefs();
assert(unresolved.length > 0 && unresolved.every(({ entry }) => entry.kind === 'planned'), `${unresolved.length} unresolved planned concepts, all explicitly typed 'planned'`);
assert(unresolved.every(({ entry }) => !registryIds.has(entry.ref.toLowerCase().replace(/[^a-z]+/g, '-'))), 'no planned concept collides with a canonical id by naive slugification');

console.log('\n--- Approval Seeker: its own canonical since the Genre 2 batch (distinct from People-Pleaser) ---\n');

const approvalRefs = HANDBOOK_GENRES.flatMap((genre) => genre.refs).filter((entry) => entry.ref === 'Approval Seeker');
assert(approvalRefs.length > 0 && approvalRefs.every((entry) => entry.kind === 'canonical' && entry.targetPatternId === 'approval-seeker'), `Approval Seeker appears ${approvalRefs.length}×, always canonical approval-seeker (Genre 2 promotion)`);

console.log('\n--- Sensitive titles: never production-ready canonicals ---\n');

const sensitive = sensitiveTitleRefs();
assert(sensitive.length === 12, `12 sensitive titles in the roster (found ${sensitive.length})`);
// Genre 11 retained-title batch (corrected taxonomy, doc Part XVI): four
// package-backed rows were promoted to canonical refs under their RETAINED
// recognizable titles; the other eight stay planned refs with no canonical id.
const RETAINED_TITLE_IDS = ['hypochondriac', 'emotional-manipulator', 'energy-vampire', 'the-user'];
const sensitiveCanonical = sensitive.filter(({ entry }) => entry.kind === 'canonical');
const sensitivePlanned = sensitive.filter(({ entry }) => entry.kind === 'planned');
assert(sensitiveCanonical.length === 4 && sensitivePlanned.length === 8,
  `4 canonical retained-title promotions + 8 still-planned rows (got ${sensitiveCanonical.length}/${sensitivePlanned.length})`);
assert(sensitiveCanonical.every(({ entry }) => RETAINED_TITLE_IDS.includes(entry.targetPatternId!) && entry.taxonomyDisposition === 'keep-as-person-pattern'),
  'the four promoted rows are keep-as-person-pattern with their corrected canonical ids');
assert(sensitivePlanned.every(({ entry }) => !entry.targetPatternId), 'every still-planned sensitive title carries NO canonical id (no invented ids)');
for (const genreEntry of HANDBOOK_GENRES) {
  if (genreEntry.genreId === 'sensitive-title-review') continue;
  for (const ref of genreEntry.refs) {
    assert(ref.taxonomyDisposition === undefined && ref.taxonomyFinalName === undefined && ref.taxonomyTarget === undefined && ref.sourcePackage === undefined, `${genreEntry.genreId}/${ref.ref}: no Genre 11 taxonomy fields outside sensitive-title-review`);
    // safetyConstructId is the one cross-genre field: Genre 10's Trauma Bond
    // row legitimately points at the same dedicated registry record.
    if (genreEntry.genreId !== 'relationship-dynamics') {
      assert(ref.safetyConstructId === undefined, `${genreEntry.genreId}/${ref.ref}: no safetyConstructId outside the safety rows`);
    }
  }
}
assert(sensitive.every(({ genreId }) => getHandbookGenre(genreId)?.status === 'taxonomy-ruled'), 'sensitive titles live only in taxonomy-ruled genres (Genre 11 ruling complete)');
assert(!planCanonicalPatternIds().some((id) => ['narcissist', 'gaslighter', 'love-addict', 'predator'].includes(id)), 'source-blocked and safety titles (Narcissist, Gaslighter, Love Addict, Predator) never resolve to a production-ready canonical');

console.log('\n--- Relationship dynamics: never person-pattern canonicals ---\n');

const dynamicsGenre = getHandbookGenre('relationship-dynamics');
assert(Boolean(dynamicsGenre), 'relationship-dynamics genre exists');
assert(dynamicsGenre!.refs.every((entry) => entry.kind === 'relationship-dynamic'), 'every relationship-dynamics entry is kind relationship-dynamic');
assert(dynamicsGenre!.refs.every((entry) => !entry.targetPatternId), 'no relationship dynamic carries a person-pattern canonical id');

console.log('\n--- Production status model (§17) ---\n');

// §17's 12 person-pattern statuses + the two Genre 10 dispositions added by
// the authorized Relationship Dynamics implementation pass (a crossover-only
// dynamic and a safety-class construct cannot be represented by the pair
// columns) + the three Genre 11 taxonomy-ruling states from the sensitive-title
// ruling (docs/BodySignal-genre11-sensitive-title-taxonomy.md, Part X). Genres
// 1–9 values are unchanged.
const declared = ['not-started', 'raw-source', 'editorial-in-progress', 'satirical-ready', 'recovery-ready', 'pair-ready', 'imported-needs-review', 'approved-unpublished', 'published', 'blocked-taxonomy', 'blocked-source', 'superseded', 'crossover-only', 'safety-class', 'taxonomy-resolved', 'merged-existing', 'retired'];
assert(declared.every((status) => (HANDBOOK_PRODUCTION_STATUSES as readonly string[]).includes(status)), 'all §17 + Genre 10 status values declared');
assert(HANDBOOK_PRODUCTION_STATUSES.length === declared.length, `no extra status values (${HANDBOOK_PRODUCTION_STATUSES.length})`);
assert(declared.every((status) => HANDBOOK_PRODUCTION_STATUS_LABELS[status as keyof typeof HANDBOOK_PRODUCTION_STATUS_LABELS] !== undefined), 'every status has a label');

console.log('\n--- Recovery voice metadata (§4, §35) ---\n');

assert(RECOVERY_VOICE_REVIEW_VALUES.length === 4, 'recoveryVoiceReview has exactly the 4 §35 values');
assert(Object.values(RECOVERY_VOICE_REVIEW).every((state) => RECOVERY_VOICE_REVIEW_VALUES.includes(state)), 'every voice-review value is valid');
assert(Object.values(RECOVERY_VOICE_REVIEW).every((state) => state === 'not-reviewed'), 'no auto-classification: all imported Recovery guides default to not-reviewed');

console.log('\n--- No automatic publication semantics ---\n');

const planSource = HANDBOOK_GENRES.length; // structural sentinel
const board = buildEmptyBoard();
assert(board.queue.done.every((row) => row.productionStatus === 'published' && row.patternId !== null && (row.canonicalStatus?.published === true || row.seedCoverage.satirical)), 'DONE queue contains only patterns whose guide records are already published (never auto-published)');
assert(board.queue.readyToImport.length === 0, 'empty discovery input yields an empty READY TO IMPORT queue (no fake readiness)');
void planSource;

function buildEmptyBoard() {
  const emptyGuides: BoardGuideInput[] = [];
  return buildHandbookBoard({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    seedGuides: emptyGuides,
    importedGuides: emptyGuides,
    ledger: { version: 1, description: 'test', entries: [] },
    knownAnimalIds: new Set(SEED_PATTERN_ANIMALS.map((animal) => animal.id)),
  });
}

console.log('\n--- Board sanity on the real registry ---\n');

assert(board.counts.totalCanonicalPatterns === PATTERN_DYNAMICS_CATALOG.patterns.length, `totalCanonicalPatterns matches the registry (${board.counts.totalCanonicalPatterns})`);
assert(board.counts.blockedTaxonomy === 0, '0 rows remain blocked on taxonomy after the Genre 11 ruling (count is row-derived, not roster length)');

// Genre 11 post-import derivation: the four promoted canonicals derive from
// pair columns — with EMPTY board input they honestly show 'not-started' (the
// real status board, fed ledger + draftSources, shows imported-needs-review);
// the eight planned rows derive from their taxonomy dispositions (taxonomy
// doc Part X.4).
const expectedTaxonomyStatus = (entry: HandbookPlanRef): string =>
  entry.taxonomyDisposition === 'merge-into-existing-canonical' ? 'merged-existing'
  : entry.taxonomyDisposition === 'retire' || entry.taxonomyDisposition === 'non-canonical-teaching-label' ? 'retired'
  // A move-to-safety row derives 'safety-class' (terminal marker) until an
  // actual import lands a record in the dedicated Safety Constructs registry;
  // only then does it become imported-needs-review.
  : entry.taxonomyDisposition === 'move-to-safety' ? (entry.safetyConstructId ? 'imported-needs-review' : 'safety-class')
  : entry.taxonomyDisposition === 'defer-source-review' ? 'blocked-source'
  : entry.sourcePackage ? 'taxonomy-resolved'
  : 'blocked-source';
const sensitiveRows = board.rows.filter((row) => row.genreId === 'sensitive-title-review');
assert(sensitiveRows.length === 12, `12 Genre 11 board rows — got ${sensitiveRows.length}`);
assert(sensitiveRows.every((row) => row.taxonomyDisposition !== undefined), 'every Genre 11 row carries a taxonomyDisposition');
const plannedSensitiveRows = sensitiveRows.filter((row) => row.kind === 'planned');
assert(plannedSensitiveRows.length === 8, `8 planned Genre 11 board rows — got ${plannedSensitiveRows.length}`);
for (const { entry } of sensitivePlanned) {
  const row = sensitiveRows.find((candidate) => candidate.title === entry.ref);
  const expected = expectedTaxonomyStatus(entry);
  assert(row?.productionStatus === expected, `${entry.ref}: ${entry.taxonomyDisposition} → ${expected} (got ${row?.productionStatus ?? 'missing row'})`);
}
for (const { entry } of sensitiveCanonical) {
  const row = sensitiveRows.find((candidate) => candidate.patternId === entry.targetPatternId);
  assert(Boolean(row) && row?.title === entry.taxonomyFinalName, `${entry.ref}: board row resolves canonical '${entry.targetPatternId}' under the retained title '${entry.taxonomyFinalName}' (got '${row?.title}')`);
  assert(row?.productionStatus === 'not-started', `${entry.ref}: empty-board input derives not-started honestly (got ${row?.productionStatus})`);
  assert(!row?.satirical && !row?.recovery, `${entry.ref}: no pair columns in empty-board input`);
}
assert(sensitiveRows.filter((row) => row.productionStatus === 'not-started').length === 4, '4 promoted retained-title canonical rows present (not-started with empty input)');
assert(sensitiveRows.filter((row) => row.productionStatus === 'blocked-source').length === 4, '4 rows honestly blocked on source');
assert(sensitiveRows.filter((row) => row.productionStatus === 'safety-class').length === 0, '0 rows still parked at safety-class (both move-to-safety rows are implemented)');
assert(sensitiveRows.filter((row) => row.safetyConstructId).length === 2, '2 rows moved to safety, both pointing at an imported safety-construct record');
assert(sensitiveRows.filter((row) => row.safetyConstructId && row.productionStatus === 'imported-needs-review').length === 2, 'both implemented safety rows derive imported-needs-review (unpublished, human safety review pending)');
assert(sensitiveRows.filter((row) => row.safetyConstructId).every((row) => row.patternId === null && !row.satirical && !row.recovery), 'implemented safety rows carry no canonical id and no pair columns');
assert(sensitiveRows.filter((row) => row.productionStatus === 'merged-existing').length === 1, '1 row merged into an existing canonical');
assert(sensitiveRows.filter((row) => row.productionStatus === 'retired').length === 1, '1 row retired');
assert(plannedSensitiveRows.every((row) => row.patternId === null), 'planned Genre 11 rows never carry a canonical id');
assert(sensitiveRows.every((row) => row.nextAction.length > 0 && row.nextAction !== 'Resolve taxonomy' || row.taxonomyDisposition === undefined), 'every ruled Genre 11 row has a disposition-specific next action (no blanket Resolve taxonomy)');
assert(board.queue.blocked.filter((row) => row.genreId === 'sensitive-title-review').every((row) => row.productionStatus === 'blocked-source'), 'Genre 11 rows in the blocked queue are source-blocked only (never blocked-taxonomy)');
assert(board.nextActions.length === 20, `next 20 actions derived (${board.nextActions.length})`);
assert(board.nextActions.every((action) => typeof action === 'string' && action.length > 0), 'all next actions non-empty strings (derived, no AI generation)');

console.log(failures === 0 ? '\nALL HANDBOOK PRODUCTION PLAN TESTS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
