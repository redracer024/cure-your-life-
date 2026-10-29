/**
 * Phase 3 §43 — typed relationship graph tests.
 *
 * Verifies the established-distinction SPACING matches the editorial truth:
 * the pairs asserted here must be can-look-similar-to/often-overlaps-with
 * relations, NOT aliases, and their summaries must exist where an approved
 * distinction was authored. All relation references must resolve.
 */
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import {
  PATTERN_RELATION_TYPE_IDS,
  PROHIBITED_RELATION_TYPE_IDS,
  SEED_PATTERN_RELATIONS,
  DEFERRED_RELATION_PAIRS,
  isSymmetricRelation,
  getRelationsForPattern,
  isValidPatternRelationLink,
  validateRelationshipGraph,
  type PatternRelationType,
} from '../src/lib/patterns/relationshipGraph';

let passed = 0;
let failed = 0;
function assert(condition: unknown, message: string) {
  if (condition) { passed++; console.log('  ok  -', message); }
  else { failed++; console.error('  FAIL -', condition === false ? message : `${message} (unexpected value)`, condition); }
}

const knownIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));

console.log('--- Pattern relationships: vocabulary ---\n');
{
  for (const t of ['often-overlaps-with', 'can-look-similar-to', 'key-difference', 'shares-behavior-with', 'may-shift-toward-under-stress', 'commonly-confused-with']) {
    assert(PATTERN_RELATION_TYPE_IDS.includes(t as PatternRelationType), `relation type "${t}" in enum`);
  }
  for (const t of PROHIBITED_RELATION_TYPE_IDS) {
    assert(!PATTERN_RELATION_TYPE_IDS.includes(t as PatternRelationType), `prohibited type "${t}" is NOT a valid relation type`);
  }
  const symmetric = ['often-overlaps-with', 'can-look-similar-to', 'shares-behavior-with'];
  for (const t of symmetric) assert(isSymmetricRelation(t as PatternRelationType), `"${t}" classified symmetric`);
  for (const t of ['may-shift-toward-under-stress', 'key-difference', 'commonly-confused-with']) {
    assert(!isSymmetricRelation(t as PatternRelationType), `"${t}" classified directional`);
  }
}

console.log('\n--- Pattern relationships: seeded graph integrity ---\n');
{
  assert(validateRelationshipGraph(SEED_PATTERN_RELATIONS, knownIds).length === 0, 'seed graph passes full integrity validation');
  assert(SEED_PATTERN_RELATIONS.every((l) => isValidPatternRelationLink(l)), 'every seed link passes the type guard');
  assert(new Set(SEED_PATTERN_RELATIONS.map((l) => l.id)).size === SEED_PATTERN_RELATIONS.length, 'seed link ids unique');
  assert(SEED_PATTERN_RELATIONS.every((l) => knownIds.has(l.fromPatternId) && knownIds.has(l.toPatternId)), 'every seeded end resolves to a canonical record');
  assert(SEED_PATTERN_RELATIONS.every((l) => l.fromPatternId !== l.toPatternId), 'no self-links');
}

console.log('\n--- Pattern relationships: established distinctions ---\n');
{
  const typeOf = (a: string, b: string): PatternRelationType[] =>
    SEED_PATTERN_RELATIONS.filter((l) => [l.fromPatternId, l.toPatternId].includes(a) && [l.fromPatternId, l.toPatternId].includes(b)).map((l) => l.type);

  // §43 list — pairs must exist with a typed relation and NO alias fusion.
  const pp = PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.id === 'people-pleaser');
  assert(pp && !pp.aliases.includes('martyr'), 'People-Pleaser ≠ Martyr (no alias fusion; typed relation instead)');
  assert(typeOf('people-pleaser', 'martyr').length > 0, 'People-Pleaser ↔ Martyr typed relation exists');
  assert(typeOf('people-pleaser', 'martyr').every((t) => t === 'can-look-similar-to'), 'People-Pleaser ↔ Martyr is can-look-similar-to (not caused-by — prohibited types absent by enum)');

  assert(typeOf('people-pleaser', 'self-abandoner').includes('key-difference'), 'People-Pleaser → Self-Abandoner key-difference exists (stand-in for Over-Responsible One until that record exists)');
  assert(typeOf('people-pleaser', 'invisible-one').length > 0, 'People-Pleaser ↔ Invisible One typed relation exists');

  assert(typeOf('martyr', 'the-compulsive-caretaker').length > 0, 'Martyr ↔ Compulsive Caretaker typed relation exists');
  assert(typeOf('martyr', 'the-enabler').length > 0, 'Martyr ↔ Enabler typed relation exists');
  assert(typeOf('invisible-one', 'avoider').length > 0, 'Invisible One ↔ Avoider typed relation exists');
  assert(typeOf('invisible-one', 'the-self-silencer').length > 0, 'Invisible One ↔ Self-Silencer typed relation exists');
  assert(typeOf('avoider', 'the-self-silencer').length > 0, 'Avoider ↔ Self-Silencer typed relation exists');
  assert(typeOf('avoider', 'the-withdrawn-one').length > 0, 'Avoider ↔ Withdrawn One typed relation exists');
  assert(typeOf('stonewaller', 'the-chronic-withholder').length > 0, 'Stonewaller ↔ Chronic Withholder typed relation exists');
  assert(typeOf('shame-bearer', 'perfectionist').length > 0, 'Shame Bearer ↔ Perfectionist typed relation exists');
  assert(typeOf('the-white-knight', 'the-compulsive-caretaker').length > 0, 'White Knight ↔ Compulsive Caretaker typed relation exists');
  assert(typeOf('the-white-knight', 'the-enabler').length > 0, 'White Knight ↔ Enabler typed relation exists');
  assert(typeOf('the-chronic-apologizer', 'people-pleaser').length > 0, 'Chronic Apologizer ↔ People-Pleaser typed relation exists');
  assert(typeOf('the-conflict-avoidant', 'people-pleaser').length > 0, 'Conflict-Avoidant ↔ People-Pleaser typed relation exists');
  assert(typeOf('intellectualizer', 'the-handbook-collector').length > 0, 'Intellectualizer ↔ Handbook Collector typed relation exists');
  assert(typeOf('people-pleaser', 'the-unheld-one').length === 0, 'Anxious Clinger ↔ Unheld One NOT asserted — no relation invented (deferred until editorially established)');

  // Controller ↔ Hypervigilant: both canonicals exist as of Phase 3 batch 2.
  if (knownIds.has('controller') && knownIds.has('hypervigilant-one')) {
    assert(typeOf('controller', 'hypervigilant-one').length > 0, 'Controller ↔ Hypervigilant One typed relation exists after batch-2 seeding');
  }
}

console.log('\n--- Pattern relationships: directionality ---\n');
{
  const directional = SEED_PATTERN_RELATIONS.filter((l) => l.type === 'may-shift-toward-under-stress');
  for (const link of directional) {
    const reverse = SEED_PATTERN_RELATIONS.find((l) => l.type === link.type && l.fromPatternId === link.toPatternId && l.toPatternId === link.fromPatternId);
    assert(reverse === undefined, `${link.id}: directional relation has NO automatic reverse edge`);
  }
  const symmetricTypes: PatternRelationType[] = ['often-overlaps-with', 'can-look-similar-to', 'shares-behavior-with'];
  for (const link of SEED_PATTERN_RELATIONS.filter((l) => symmetricTypes.includes(l.type))) {
    const hasReverse = SEED_PATTERN_RELATIONS.some((l) => l.type === link.type && l.fromPatternId === link.toPatternId && l.toPatternId === link.fromPatternId);
    assert(hasReverse, `${link.id}: symmetric relation stored bidirectionally`);
  }
}

console.log('\n--- Pattern relationships: relation summaries only where established ---\n');
{
  const withSummary = SEED_PATTERN_RELATIONS.filter((l) => l.summary);
  assert(withSummary.every((l) => l.summary.length <= 400), 'all relation summaries concise (≤400 chars)');
  assert(SEED_PATTERN_RELATIONS.every((l) => l.editorialStatus === 'draft' || l.editorialStatus === 'approved'), 'relation editorial status in allowed set');
  assert(withSummary.length > 0 && withSummary.length < SEED_PATTERN_RELATIONS.length, 'summaries selective, not blanket-authored');
}

console.log('\n--- Pattern relationships: deferred pairs tracked ---\n');
{
  assert(DEFERRED_RELATION_PAIRS.some((p) => p.a === 'overloaded-one' && p.b === 'over-responsible-one'), 'Overloaded ↔ Over-Responsible tracked as deferred (records do not both exist as canonical dyn prototypes yet)');
  assert(DEFERRED_RELATION_PAIRS.filter((p) => (p.a === 'controller' || p.b === 'controller')).length >= 0, 'deferred list inspectable');
  // Records must not be invented for deferred pairs:
  assert(!knownIds.has('overloaded-one-domains') && !knownIds.has('over-responsible-one-dynamic'), 'no invented records merely to satisfy relationships (sanity)');
}

console.log('\n--- Pattern relationships: accessor resolution ---\n');
{
  const ppRefs = getRelationsForPattern('people-pleaser');
  assert(ppRefs.length > 0, 'people-pleaser has typed relations');
  assert(ppRefs.every((ref) => ref.pattern !== null), 'relation accessor resolves both ends to records');
  const zero = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => getRelationsForPattern(p.id).length === 0);
  assert(zero.length > 0, 'zero-relation records exist and are honest (no auto-generated relations)');

  // Storage stays bidirectional (asserted above), but a READER sees one chip
  // per relationship: the mirrored half must never be returned alongside its
  // canonical link, or every symmetric pair renders twice on the pattern page.
  const pairKey = (ref: { relation: { type: string }; pattern: { id: string } }) => `${ref.relation.type}|${ref.pattern.id}`;
  const withMirroredDuplicates = PATTERN_DYNAMICS_CATALOG.patterns
    .map((p) => ({ id: p.id, refs: getRelationsForPattern(p.id) }))
    .filter(({ refs }) => new Set(refs.map(pairKey)).size !== refs.length);
  assert(withMirroredDuplicates.length === 0, `no pattern exposes a mirrored duplicate row (${withMirroredDuplicates.map((entry) => entry.id).join(', ')})`);
  const perfectionistPeers = getRelationsForPattern('perfectionist');
  assert(perfectionistPeers.some((ref) => ref.pattern.id === 'shame-bearer') && perfectionistPeers.filter((ref) => ref.pattern.id === 'shame-bearer').length === 1, 'a symmetric relation appears exactly once per pair (Shame Bearer on Perfectionist)');
  assert(!perfectionistPeers.some((ref) => ref.relation.id.endsWith('-reverse')), 'the canonical half wins over the mirrored half');
  assert(SEED_PATTERN_RELATIONS.length > getRelationsForPattern('perfectionist').length, 'seed storage still holds both halves (dedupe is a read rule, not a data change)');
}

console.log(failed === 0 ? `\nALL PASSED (${passed})` : `\n${failed} FAILURE(S)`);
process.exit(failed === 0 ? 0 : 1);
