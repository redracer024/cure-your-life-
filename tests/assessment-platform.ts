/**
 * Assessment Platform tests (Parts VI–VIII, XIII §78–§82).
 *
 * Covers:
 *   - three registered families with explicit versions and tiers
 *   - generic definition validation: duplicate ids, unknown target refs,
 *     missing options/scoring, quick⊆deep, orphan targets, safety-in-results
 *   - DEV fixture banks: draft status only, engine-valid, catalog routes
 *   - engine behaviour on fixtures: primary/secondary/contrasts/uncertain,
 *     typed routes, and the safety pointer rule (§50)
 *   - draft exclusion in production loading (§58)
 *   - snapshot versioning: id/version/tier/scoringVersion pinned, append-only
 *   - entitlement rules (free Quick, premium Deep)
 *
 * Node-side only (tsx).
 */
import { stubLocalStorage } from './helpers/localStorageStub';

import {
  getAssessmentDefinition,
  listAssessmentDefinitions,
  ASSESSMENT_FAMILY_IDS,
} from '../src/lib/assessments/registry';
import {
  filterProductionQuestions,
  summariseBank,
  validateAssessmentDefinition,
} from '../src/lib/assessments/validation';
import { runGenericAssessment, RESULT_FRAMING } from '../src/lib/assessments/engine';
import { SAFETY_RESULT_NOTE, type AssessmentDefinition, type AssessmentQuestionBank } from '../src/lib/assessments/types';
import {
  PATTERN_PROFILE_FIXTURE_BANK,
  RELATIONSHIP_CONFLICT_FIXTURE_BANK,
} from '../src/data/assessments/devFixtureBanks';
import { getPatternBySlug } from '../src/lib/patterns/catalog';
import {
  listGenericAssessmentSnapshots,
  saveGenericAssessmentSnapshot,
} from '../src/lib/assessments/snapshotStorage';
import { decideTierAccess } from '../src/lib/assessments/entitlement';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

function cloneBank(bank: AssessmentQuestionBank): AssessmentQuestionBank {
  return JSON.parse(JSON.stringify(bank)) as AssessmentQuestionBank;
}

const ATTACHMENT = getAssessmentDefinition('attachment-dynamics');
const PATTERN = getAssessmentDefinition('pattern-profile');
const RELATIONSHIP = getAssessmentDefinition('relationship-conflict-profile');

console.log('1. three families are registered with explicit identity + versions');
assert(JSON.stringify(ASSESSMENT_FAMILY_IDS) === JSON.stringify(['attachment-dynamics', 'pattern-profile', 'relationship-conflict-profile']), 'family ids are the three expected ones');
assert(listAssessmentDefinitions().length === 3, 'three definitions listed for the hub');
assert(ATTACHMENT.status === 'live' && ATTACHMENT.implementation === 'attachment', 'Attachment is live and adapter-based');
assert(PATTERN.status === 'development' && PATTERN.implementation === 'generic', 'Pattern Profile is development + generic');
assert(RELATIONSHIP.status === 'development' && RELATIONSHIP.implementation === 'generic', 'Relationship & Conflict is development + generic');
for (const definition of listAssessmentDefinitions()) {
  assert(definition.versions.length > 0, `${definition.id} declares versions`);
  assert(
    definition.versions.some((entry) => entry.version === definition.currentVersion.version && entry.scoringVersion === definition.currentVersion.scoringVersion),
    `${definition.id} currentVersion is listed in versions (never silently reinterpreted)`,
  );
  assert(definition.tiers.length === 2, `${definition.id} declares quick + deep`);
  assert(definition.tiers.find((tier) => tier.id === 'quick')?.access === 'free', `${definition.id} quick is free`);
  assert(definition.tiers.find((tier) => tier.id === 'deep')?.access === 'premium', `${definition.id} deep is premium`);
}
assert(ATTACHMENT.currentVersion.version === 'attachment-assessment-v3', 'Attachment assessment version untouched');
assert(ATTACHMENT.currentVersion.scoringVersion === 'bodysignal-scoring-v2', 'Attachment scoring version untouched');

console.log('2. definitions validate (§59)');
assert(validateAssessmentDefinition(ATTACHMENT).ok, 'the Attachment adapter definition validates');
assert(validateAssessmentDefinition(PATTERN, PATTERN_PROFILE_FIXTURE_BANK).ok, 'Pattern Profile validates against its bank');
assert(validateAssessmentDefinition(RELATIONSHIP, RELATIONSHIP_CONFLICT_FIXTURE_BANK).ok, 'Relationship & Conflict validates against its bank');

console.log('3. validation catches structural damage');
const definitionCopy: AssessmentDefinition = JSON.parse(JSON.stringify(PATTERN)) as AssessmentDefinition;
const duplicateBank = cloneBank(PATTERN_PROFILE_FIXTURE_BANK);
duplicateBank.items.push({ ...duplicateBank.items[0] });
assert(!validateAssessmentDefinition(definitionCopy, duplicateBank).ok, 'duplicate item ids fail validation');
assert(validateAssessmentDefinition(definitionCopy, duplicateBank).errors.some((issue) => issue.code === 'duplicate-item-id'), 'duplicate item id is named');

const unknownTargetBank = cloneBank(PATTERN_PROFILE_FIXTURE_BANK);
unknownTargetBank.items[0].scoringRefs = [{ targetId: 'pattern-does-not-exist' }];
assert(validateAssessmentDefinition(definitionCopy, unknownTargetBank).errors.some((issue) => issue.code === 'unknown-target-ref'), 'unknown target refs fail validation');

const noOptionsBank = cloneBank(PATTERN_PROFILE_FIXTURE_BANK);
const choiceItem = noOptionsBank.items.find((item) => item.responseType === 'scenario-choice');
if (choiceItem) choiceItem.options = [{ value: 'only', label: 'Only option' }];
assert(validateAssessmentDefinition(definitionCopy, noOptionsBank).errors.some((issue) => issue.code === 'missing-options'), 'choice items need options');

const noScoreBank = cloneBank(PATTERN_PROFILE_FIXTURE_BANK);
noScoreBank.items[0].scoringRefs = [];
if (choiceItem) {
  const target = noScoreBank.items.find((item) => item.id === 'fp-perf-02');
  if (target) target.options = target.options.map((option) => ({ ...option, scores: [] }));
}
assert(validateAssessmentDefinition(definitionCopy, noScoreBank).errors.some((issue) => issue.code === 'missing-scoring-rule'), 'items must contribute to a target');

const quickOnlyBank = cloneBank(PATTERN_PROFILE_FIXTURE_BANK);
quickOnlyBank.items[0].tiers = ['quick'];
assert(validateAssessmentDefinition(definitionCopy, quickOnlyBank).errors.some((issue) => issue.code === 'quick-deep-subset'), 'quick must be a subset of deep');

const orphanTargetDefinition: AssessmentDefinition = JSON.parse(JSON.stringify(PATTERN)) as AssessmentDefinition;
orphanTargetDefinition.targets.push({ id: 'pattern-orphan-target', kind: 'pattern', label: 'Orphan' });
assert(validateAssessmentDefinition(orphanTargetDefinition, PATTERN_PROFILE_FIXTURE_BANK).errors.some((issue) => issue.code === 'orphan-target'), 'declared-but-unscored targets fail');

const unsafeDefinition: AssessmentDefinition = JSON.parse(JSON.stringify(RELATIONSHIP)) as AssessmentDefinition;
unsafeDefinition.resultTargets.push('safety-context');
assert(validateAssessmentDefinition(unsafeDefinition, RELATIONSHIP_CONFLICT_FIXTURE_BANK).errors.some((issue) => issue.code === 'safety-target-in-results'), 'safety content can never be a result target (§50)');

console.log('4. fixture banks are DEV-only material, honestly labeled');
for (const bank of [PATTERN_PROFILE_FIXTURE_BANK, RELATIONSHIP_CONFLICT_FIXTURE_BANK]) {
  const summary = summariseBank(bank);
  assert(summary.total > 0, 'fixture bank has items');
  assert(summary.draft === summary.total, 'every fixture item is status draft');
  assert(summary.published === 0, 'no fixture item claims published');
  assert(summary.quick > 0 && summary.deep > summary.quick, 'quick is a strict subset of deep');
  assert(bank.items.every((item) => item.prompt.startsWith('DEV FIXTURE')), 'every prompt is labeled DEV FIXTURE (leak-scan marker)');
  assert(bank.items.every((item) => item.sourceNote === 'Development fixture — not editorial content.'), 'every item records its fixture provenance');
  assert(filterProductionQuestions(bank).bank.items.length === 0, 'production loading drops every draft item (§58)');
  assert(filterProductionQuestions(bank).excluded.length === bank.items.length, 'excluded items are accounted for, not silently lost');
}
assert(PATTERN_PROFILE_FIXTURE_BANK.items.every((item) => item.responseType === 'likert' || item.responseType === 'scenario-choice' || item.responseType === 'multi-select'), 'generic engine supports likert + scenario + multi-select');
assert(RELATIONSHIP_CONFLICT_FIXTURE_BANK.items.some((item) => item.notApplicableAllowed === true), 'N/A handling exists in the fixture bank');
assert(RELATIONSHIP_CONFLICT_FIXTURE_BANK.items.some((item) => (item.contexts ?? []).length > 0), 'context dimensions exist in the fixture bank');

console.log('5. pattern routes are real catalog patterns (§48)');
for (const target of PATTERN.targets) {
  if (target.route?.kind !== 'pattern') continue;
  assert(getPatternBySlug(target.route.slug) !== null, `route slug "${target.route.slug}" exists in the catalog`);
}
assert(PATTERN.resultTargets.includes('pattern'), 'Pattern Profile may return pattern targets');
assert(RELATIONSHIP.resultTargets.includes('relationship-tendency'), 'Relationship & Conflict may return tendency targets');
assert(!RELATIONSHIP.resultTargets.includes('safety-context'), 'neither family returns safety targets as matches');

console.log('6. engine produces a multi-lens result (§47)');
const patternAnswers = Object.fromEntries(
  PATTERN_PROFILE_FIXTURE_BANK.items
    .filter((item) => item.responseType === 'likert' && item.tiers.includes('quick'))
    .map((item) => [item.id, { itemId: item.id, kind: 'likert' as const, value: 5 }]),
);
const patternRun = runGenericAssessment({
  definition: PATTERN,
  bank: { version: 'test', items: PATTERN_PROFILE_FIXTURE_BANK.items.filter((item) => item.tiers.includes('quick')) },
  answers: patternAnswers,
  tier: 'quick',
  completedAt: '2026-10-15T12:00:00.000Z',
});
assert(patternRun.primary.length > 0, 'a clear answer pattern produces primary matches');
assert(patternRun.primary.every((match) => match.kind !== 'safety-context'), 'no safety target ever appears as a match');
assert(patternRun.primary.every((match) => match.route?.kind === 'pattern'), 'primary matches carry typed pattern routes');
assert(patternRun.nextSteps.some((step) => step.kind === 'open-pattern'), 'results recommend routing into Pattern Dynamics');
assert(patternRun.assessmentId === 'pattern-profile' && patternRun.version === PATTERN.currentVersion.version && patternRun.scoringVersion === PATTERN.currentVersion.scoringVersion, 'the result is pinned to id + version + scoring version');
assert(patternRun.tier === 'quick' && patternRun.completedAt === '2026-10-15T12:00:00.000Z', 'tier and completion time are recorded');
assert(patternRun.safetyNote === null, 'no safety note without safety-relevant answers');
assert(typeof patternRun.primary[0].label === 'string' && patternRun.primary[0].label.length > 0, 'matches carry factual labels');

// Contrasts need the opposite target to have enough answers and score low:
// a deep run where people-pleasing is high and self-assertion stays low.
const contrastRun = runGenericAssessment({
  definition: PATTERN,
  bank: { version: 'test', items: PATTERN_PROFILE_FIXTURE_BANK.items },
  answers: {
    'fp-pp-01': { itemId: 'fp-pp-01', kind: 'likert', value: 5 },
    'fp-pp-02': { itemId: 'fp-pp-02', kind: 'likert', value: 5 },
    'fp-pp-03': { itemId: 'fp-pp-03', kind: 'likert', value: 5 },
    'fp-pp-04': { itemId: 'fp-pp-04', kind: 'likert', value: 5 },
    'fp-assert-01': { itemId: 'fp-assert-01', kind: 'likert', value: 1 },
    'fp-assert-02': { itemId: 'fp-assert-02', kind: 'likert', value: 1 },
    'fp-perf-01': { itemId: 'fp-perf-01', kind: 'likert', value: 3 },
    'fp-perf-03': { itemId: 'fp-perf-03', kind: 'likert', value: 3 },
    'fp-ctrl-01': { itemId: 'fp-ctrl-01', kind: 'likert', value: 1 },
    'fp-perf-02': { itemId: 'fp-perf-02', kind: 'choice', value: 'hold' },
    'fp-ctrl-02': { itemId: 'fp-ctrl-02', kind: 'multi', values: ['delegate'] },
  },
  tier: 'deep',
});
assert(
  contrastRun.contrasts.some((contrast) => contrast.match.targetId === 'pattern-people-pleaser' && contrast.against.targetId === 'pattern-self-assertion'),
  'declared contrasts are surfaced when the opposite scores low',
);
assert(contrastRun.primary.some((match) => match.targetId === 'pattern-people-pleaser'), 'the high target is primary in the contrast run');

console.log('7. uncertain targets stay uncertain (§36)');
const sparseAnswers = {
  'fp-perf-01': { itemId: 'fp-perf-01', kind: 'likert' as const, value: 5 },
};
const sparseRun = runGenericAssessment({
  definition: PATTERN,
  bank: { version: 'test', items: PATTERN_PROFILE_FIXTURE_BANK.items },
  answers: sparseAnswers,
  tier: 'deep',
});
assert(sparseRun.uncertain.some((match) => match.targetId === 'pattern-perfectionist'), 'one answer is not enough to report a target');
assert(sparseRun.primary.length === 0, 'sparse answers produce no confident primary match');

console.log('8. safety answers only ever produce the Safety & Harm pointer (§50)');
const safetyAnswers = Object.fromEntries(
  RELATIONSHIP_CONFLICT_FIXTURE_BANK.items
    .filter((item) => item.tiers.includes('quick'))
    .map((item) =>
      item.responseType === 'likert'
        ? [item.id, { itemId: item.id, kind: 'likert' as const, value: item.id === 'rc-safety-01' ? 5 : 3 }]
        : [item.id, { itemId: item.id, kind: 'choice' as const, value: item.options[0].value }],
    ),
);
const safetyRun = runGenericAssessment({
  definition: RELATIONSHIP,
  bank: { version: 'test', items: RELATIONSHIP_CONFLICT_FIXTURE_BANK.items.filter((item) => item.tiers.includes('quick')) },
  answers: safetyAnswers,
  tier: 'quick',
});
assert(safetyRun.safetyNote === SAFETY_RESULT_NOTE, 'a safety-relevant answer raises the standard pointer');
const allMatches = [...safetyRun.primary, ...safetyRun.secondary, ...safetyRun.uncertain];
assert(!allMatches.some((match) => match.kind === 'safety-context'), 'safety targets never surface as matches');
assert(safetyRun.nextSteps.some((step) => step.kind === 'open-safety'), 'the result recommends reviewing Safety & Harm material');
assert(!/you are being abused|trauma bond|predator/i.test(JSON.stringify(allMatches)), 'no diagnosis-by-score language anywhere in matches');

console.log('9. context dimensions produce contextual results');
const contextualRun = runGenericAssessment({
  definition: RELATIONSHIP,
  bank: { version: 'test', items: RELATIONSHIP_CONFLICT_FIXTURE_BANK.items },
  answers: Object.fromEntries(
    RELATIONSHIP_CONFLICT_FIXTURE_BANK.items.map((item) =>
      item.responseType === 'likert'
        ? [item.id, { itemId: item.id, kind: 'likert' as const, value: 4 }]
        : item.responseType === 'multi-select'
          ? [item.id, { itemId: item.id, kind: 'multi' as const, values: [item.options[0].value] }]
          : [item.id, { itemId: item.id, kind: 'choice' as const, value: item.options[0].value }],
    ),
  ),
  tier: 'deep',
});
assert(contextualRun.contextual.length > 0, 'context-tagged items produce contextual results');
assert(contextualRun.contextual.every((entry) => entry.matches.every((match) => match.kind !== 'safety-context')), 'contextual results also exclude safety targets');

console.log('10. snapshots are versioned and append-only (§40, §53, §81)');
const owner = { kind: 'user' as const, userId: 'assessment-platform-test-user' };
stubLocalStorage.clear();
const first = saveGenericAssessmentSnapshot(owner, patternRun, 'Primary: first');
assert(first.status === 'saved', 'a snapshot saves');
const second = saveGenericAssessmentSnapshot(owner, { ...patternRun, completedAt: '2026-10-16T09:00:00.000Z' }, 'Primary: second');
assert(second.status === 'saved', 'a later snapshot saves without rewriting the first');
const listed = listGenericAssessmentSnapshots(owner);
assert(listed.status === 'loaded' && listed.snapshots.length === 2, 'both snapshots are kept');
const [newest, older] = listed.status === 'loaded' ? listed.snapshots : [];
assert(newest?.completedAt === '2026-10-16T09:00:00.000Z', 'newest first ordering');
assert(older?.summary === 'Primary: first', 'the older snapshot is untouched');
assert(older?.version === PATTERN.currentVersion.version && older?.scoringVersion === PATTERN.currentVersion.scoringVersion, 'old results stay pinned to their version and scoring version');
assert(older?.tier === 'quick', 'snapshot records the tier it was taken with');
const otherOwner = { kind: 'user' as const, userId: 'assessment-platform-other-user' };
assert(listGenericAssessmentSnapshots(otherOwner).snapshots.length === 0, 'snapshots are owner-scoped');
assert(listGenericAssessmentSnapshots(owner, { assessmentId: 'relationship-conflict-profile' }).snapshots.length === 0, 'assessment filter works');

console.log('11. entitlement rules (§41, §80)');
assert(decideTierAccess(ATTACHMENT, 'quick', false).allowed === true, 'free: Quick allowed');
assert(decideTierAccess(ATTACHMENT, 'deep', false).allowed === false, 'free: Deep locked');
assert(decideTierAccess(ATTACHMENT, 'quick', true).allowed === true, 'premium: Quick allowed');
assert(decideTierAccess(ATTACHMENT, 'deep', true).allowed === true, 'premium: Deep allowed');
assert(decideTierAccess(PATTERN, 'deep', false).allowed === false, 'development families use the same entitlement rules');

console.log('12. non-diagnostic framing strings exist and are shared (§44, §54)');
assert(RESULT_FRAMING.responses.includes('this time'), 'results are framed as a moment, not a profile');
assert(RESULT_FRAMING.deepDepth.includes('depth, not a different truth'), 'Deep never implies the free answer is wrong');
assert(RESULT_FRAMING.notDiagnosis.includes('not a diagnosis'), 'non-diagnostic framing is present');
assert(SAFETY_RESULT_NOTE.startsWith('Some answers overlap with safety concerns'), 'the safety note points at material, never a verdict');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL ASSESSMENT PLATFORM TESTS PASSED');
process.exit(0);
