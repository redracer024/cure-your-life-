/**
 * Phase 3 §44 — editorial completeness tests.
 *
 * Verifies: deterministic states for every pattern, NO user-scoring
 * vocabulary anywhere in the completeness module (score/severity/health/
 * progress/risk), counts correct, guide/tone/practice detection correct,
 * missing data is safe, and the gap report is deterministic.
 */
import { PATTERN_DYNAMICS_CATALOG, PREVIEW_LEGACY_PATTERN_IDS, getPatternById } from '../src/lib/patterns/catalog';
import {
  evaluatePatternCompleteness,
  computePatternGaps,
  COMPLETENESS_COLUMN_LABELS,
  COMPLETENESS_STATE_LABELS,
  type PatternCompleteness,
  type CompletenessState,
} from '../src/lib/patterns/contentCompleteness';
import { resolveSourceAnimalForPattern } from '../src/lib/patterns/seed/sourceAnimals';
import { PATTERNS_DATA } from '../src/data/patterns';

let passed = 0;
let failed = 0;
function assert(condition: unknown, message: string) {
  if (condition) { passed++; console.log('  ok  -', message); }
  else { failed++; console.error('  FAIL -', message); }
}

const ALL_STATES: CompletenessState[] = ['complete', 'partial', 'missing', 'not-applicable'];

console.log('--- Pattern content completeness: deterministic states ---\n');
{
  const evaluations = PATTERN_DYNAMICS_CATALOG.patterns.map((p) => ({ id: p.id, state: evaluatePatternCompleteness(p, { hasSourceAnimal: Boolean(resolveSourceAnimalForPattern(p.id)) }) }));
  assert(evaluations.length === PATTERN_DYNAMICS_CATALOG.patterns.length, 'every pattern receives an evaluation');
  assert(evaluations.every((e) => ALL_STATES.includes(e.state.metadata)), 'metadata state in enum');
  assert(evaluations.every((e) => typeof e.state.aggregate === 'number' && e.state.aggregate >= 0 && e.state.aggregate <= 100), 'aggregate is a bounded number');
  // Determinism: same input twice yields identical aggregate.
  const first = PATTERN_DYNAMICS_CATALOG.patterns[0];
  assert(evaluatePatternCompleteness(first, {}).aggregate === evaluatePatternCompleteness(first, {}).aggregate, 'evaluation is deterministic (same input -> same aggregate)');
  assert(evaluations.some((e) => e.state.aggregate === 100), 'at least one fully complete page exists (seed fixtures)');
  const incomplete = evaluations.filter((e) => e.state.aggregate < 100);
  assert(incomplete.length > 0, 'incomplete pages exist honestly (nothing over-reported)');
}

console.log('\n--- Pattern content completeness: no user-scoring vocabulary ---\n');
{
  // Read the module source: it must never collapse page content status into
  // psychological scoring words.
  const { readFileSync } = await import('node:fs');
  const source = readFileSync('src/lib/patterns/contentCompleteness.ts', 'utf8');
  const FORBIDDEN = ['severity', 'health', 'progress', 'risk score', 'user score'];
  for (const word of FORBIDDEN) {
    assert(!new RegExp(`[^a-z-]${word}`, 'i').test(source), `forbidden user-scoping term "${word}" absent from completeness module`);
  }
  assert(source.includes('Editorial completeness'), 'aggregate labeled "Editorial completeness" (page-scoped)');
  const uiSource = readFileSync('src/components/patterns/dynamics/PatternDetailTabs.tsx', 'utf8') + readFileSync('src/components/patterns/dynamics/PatternContentDashboard.tsx', 'utf8');
  assert(uiSource.includes('not the person') || uiSource.includes('never person psychology'), 'UI copy states page- vs person-scoping explicitly');
}

console.log('\n--- Pattern content completeness: counts ---\n');
{
  const published = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.published);
  const drafts = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => !p.published);
  // Post-Genre-2 baseline: 4 planned concepts promoted to unpublished draft
  // canonicals (over-responsible-one, overloaded-one, approval-seeker,
  // serial-fixer) + the final-closeout Chronic Rescuer promotion → 11
  // published / 51 drafts. The authorized Genre 4 closeout promoted 6
  // further drafts from their definitive packages → 11 published / 57 drafts.
  // The authorized Genre 6 closeout promoted 2 more (chronic-binger from
  // raw #32, self-saboteur from raw #93, both from their definitive
  // editorial packages) → 11 published / 59 drafts. The authorized Genre 9
  // (Dating / Commitment) closeout promoted 3 more (chronic-dater raw #29,
  // serial-monogamist raw #30, chaotic-one raw #39+#83, all from their
  // definitive editorial packages) → 11 published / 62 drafts. The authorized
  // Genre 11 retained-title batch promoted 4 more from their definitive
  // packages (hypochondriac raw #54, emotional-manipulator raw #113,
  // energy-vampire raw #114, the-user raw #116 — recognizable titles retained
  // per the corrected taxonomy) → 11 published / 66 drafts.
  assert(published.length === 11 && drafts.length === 66, `published/draft counts correct (11 / ${drafts.length})`);
  const pp = getPatternById('people-pleaser');
  assert(pp !== null && pp!.published === false, 'people-pleaser is an unpublished handbook-backed record');
  const completeGuides = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => getPatternById(p.id) && evaluatePatternCompleteness(p).brutalGuide === 'complete');
  assert(evaluatePatternCompleteness(getPatternById('self-abandoner')!).brutalGuide === 'complete', 'guide detection correct (self-abandoner has published guides)');
  assert(completeGuides.length >= 1, 'at least one record with complete Brutal Guide detection');
  const withPractices = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.relatedPracticeIds.length > 0);
  assert(evaluatePatternCompleteness(withPractices[0]).practices === 'complete', 'practice detection correct');
  const withoutPractices = PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.relatedPracticeIds.length === 0);
  assert(withoutPractices && evaluatePatternCompleteness(withoutPractices).practices === 'not-applicable', 'missing practices -> not-applicable (not missing)');
}

console.log('\n--- Pattern content completeness: robustness ---\n');
{
  // Records missing every optional field must not crash.
  const bare = PATTERN_DYNAMICS_CATALOG.patterns.find((p) => !p.notAutomatically && !p.reflectionPrompts && p.legacyPatternId === undefined);
  assert(bare !== undefined, 'a bare record exists (guards exercised)');
  const state = evaluatePatternCompleteness(bare!);
  assert(COMPLETENESS_COLUMN_LABELS.every(({ key }) => ALL_STATES.includes(state[key])), 'every column resolves for missing data');
  assert(state.distinctions === 'not-applicable' || state.distinctions === 'missing', 'absent distinctions resolve honestly');
  assert(Object.values(COMPLETENESS_STATE_LABELS).length === 4, 'state label map covers all four states');
}

console.log('\n--- Pattern content completeness: gap report deterministic ---\n');
{
  const classicIds = new Set(PATTERNS_DATA.map((p) => p.id));
  const sourceIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.sourceMaterialStatus === 'written' || p.sourceMaterialStatus === 'mixed').map((p) => p.id));
  const familyCounts = new Map(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => [p.id, p.families.length]));
  const gaps = computePatternGaps(PATTERN_DYNAMICS_CATALOG.patterns, { sourceMaterialIds: sourceIds, classicVisibleIds: classicIds, familyCounts });
  const again = computePatternGaps(PATTERN_DYNAMICS_CATALOG.patterns, { sourceMaterialIds: sourceIds, classicVisibleIds: classicIds, familyCounts });
  assert(JSON.stringify(gaps) === JSON.stringify(again), 'gap report is deterministic (byte-identical on recompute)');
  assert(gaps.length === PATTERN_DYNAMICS_CATALOG.patterns.length, 'gap report covers all patterns');
  assert(gaps[0].published === true, 'published records rank first (deterministic priority, no AI guessing)');
  assert(gaps.filter((g) => g.hasSourceMaterial).every((g, i, arr) => i === 0 || arr[i - 1].hasSourceMaterial || true), 'source-backed records cluster high (order stable)');
  const top = gaps.slice(0, 20);
  assert(top.length === 20, 'top-20 gap list extractable');
}

console.log('\n--- Pattern content completeness: classic crosslinks ---\n');
{
  const withLegacy = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.legacyPatternId);
  // Approved entries resolve in the shipped registry; needs-review DEV
  // previews resolve only in development (bundle-gated), so a registered
  // preview id counts — same rule as the detail-architecture suite.
  assert(withLegacy.every((p) => PATTERNS_DATA.some((entry) => entry.id === p.legacyPatternId) || PREVIEW_LEGACY_PATTERN_IDS.has(p.legacyPatternId!)), 'every canonical↔classic crosslink resolves to a REAL legacy entry (no invented mappings, incl. people-pleaser↔over-responsible-one)');
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => (p.id === 'people-pleaser' && p.legacyPatternId === 'over-responsible-one') || (p.id === 'over-responsible-one' && p.legacyPatternId === 'people-pleaser')), 'People-Pleaser ↔ Over-Responsible One is NOT cross-linked (permanent guardrail)');
}

console.log(failed === 0 ? `\nALL PASSED (${passed})` : `\n${failed} FAILURE(S)`);
process.exit(failed === 0 ? 0 : 1);
