/**
 * Attachment Dynamics scoring + storage guarantees.
 *
 * The central contract: an honest opt-out is NEVER converted into a numeric
 * midpoint. Opt-outs are excluded from the mean and reported separately, and
 * they reduce the confidence/completeness signal instead of hiding inside it.
 */
import {
  getAttachmentAssessmentDefinition,
  ATTACHMENT_SECURITY_CAPACITIES,
  ATTACHMENT_RELATIONSHIP_TARGETS,
} from '../src/data/attachment';
import {
  computeConfidence,
  deriveInterpretationReadiness,
  scoreAttachmentAssessment,
  scoreDimension,
  scoreSecurityCapacities,
  scoreSecurityComposites,
  toAttachmentResultSnapshot,
} from '../src/lib/attachment/scoring';
import {
  attachmentResultStorageKey,
  clearAttachmentResult,
  loadAttachmentResult,
  saveAttachmentResult,
} from '../src/lib/storage/attachmentAssessmentStorage';
import type { AttachmentResponse } from '../src/types/attachment';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const definition = getAttachmentAssessmentDefinition();
const items = definition.items;
const anxietyItems = items.filter((i) => i.scope === 'general' && i.dimension === 'anxiety');
const avoidanceItems = items.filter((i) => i.scope === 'general' && i.dimension === 'avoidance');

const numeric = (itemId: string, value: number): AttachmentResponse => ({ itemId, value });
const optOut = (itemId: string, reason: AttachmentResponse['nonNumericReason']): AttachmentResponse => ({ itemId, value: null, nonNumericReason: reason });

console.log('--- Attachment Dynamics Scoring ---\n');

// --- N/A never becomes the midpoint --------------------------------------
{
  // Three 5s and one honest opt-out. If the opt-out silently became 3 (the
  // midpoint), the mean would be 4.5. It must stay exactly 5.
  const responses = [
    numeric(anxietyItems[0].id, 5),
    numeric(anxietyItems[1].id, 5),
    numeric(anxietyItems[2].id, 5),
    optOut(anxietyItems[3].id, 'not-applicable'),
  ];
  const score = scoreDimension(items, responses, 'general', 'anxiety');
  assert(score.mean === 5, `an opt-out does not pull the mean toward the midpoint (mean ${score.mean})`);
  assert(score.normalized === 1, `normalized score is based on answered items only (${score.normalized})`);
  assert(
    score.answeredCount === 3 && score.excludedCount === anxietyItems.length - 3,
    'answered and excluded counts are separated',
  );
  assert(score.excludedByReason['not-applicable'] === 1, 'the opt-out reason is recorded');
  assert(score.excludedByReason['prefer-not-to-answer'] === 0, 'other opt-out reasons stay at zero');
  assert(score.complete === false, 'a band with an opt-out is not reported as complete');
}

// --- Every opt-out reason is distinguished --------------------------------
{
  const responses = [
    numeric(anxietyItems[0].id, 4),
    optOut(anxietyItems[1].id, 'insufficient-experience'),
    optOut(anxietyItems[2].id, 'depends-on-context'),
    optOut(anxietyItems[3].id, 'prefer-not-to-answer'),
  ];
  const score = scoreDimension(items, responses, 'general', 'anxiety');
  assert(score.excludedByReason['insufficient-experience'] === 1, "'haven't experienced this enough' is a distinct recorded reason");
  assert(score.excludedByReason['depends-on-context'] === 1, "'depends on context' is a distinct recorded reason");
  assert(score.excludedByReason['prefer-not-to-answer'] === 1, "'prefer not to answer' is a distinct recorded reason");
  assert(score.answeredCount === 1 && score.mean === 4, 'scoring uses only the single numeric answer');
}

// --- Reverse scoring -------------------------------------------------------
{
  const reverseItem = { ...anxietyItems[0], reverseScored: true };
  const responses = [numeric(reverseItem.id, 1)];
  const score = scoreDimension([reverseItem], responses, 'general', 'anxiety');
  assert(score.raw === 5 && score.mean === 5, 'a reverse-scored item is inverted before scoring');
}

// --- Scope isolation -------------------------------------------------------
{
  const first = items.find((i) => i.scope === 'current-relationship' && i.dimension === 'avoidance');
  const responses = first ? [numeric(first.id, 5)] : [];
  const general = scoreDimension(items, responses, 'general', 'avoidance');
  assert(general.answeredCount === 0 && general.normalized === null, 'a current-relationship answer cannot leak into the general band');
  const current = scoreDimension(items, responses, 'current-relationship', 'avoidance');
  assert(current.answeredCount === 1, 'the answer lands only in its own band');
}

// --- Confidence + insufficient data ---------------------------------------
{
  assert(computeConfidence(0, 4) === 'low', 'no answers is low confidence');
  assert(computeConfidence(2, 4) === 'low', 'two answers of four is low confidence');
  assert(computeConfidence(3, 4) === 'moderate', 'three answers of four is moderate confidence');
  assert(computeConfidence(4, 4) === 'high', 'a complete band is high confidence');
  const score = scoreDimension(items, [numeric(anxietyItems[0].id, 3)], 'general', 'anxiety');
  assert(score.hasInsufficientData === true, 'a single answer is not enough to describe a band');
}

// --- Full assessment + overlay --------------------------------------------
{
  const completeHigh = items.map((item) => numeric(item.id, item.reverseScored ? 1 : 5));
  const result = scoreAttachmentAssessment(definition, completeHigh, '1970-01-01T00:00:00.000Z');
  assert(result.scores.length >= 5, 'a full run produces separate general, current-relationship, security, and state dimensions where scored items exist');
  assert(result.completeness.answered === items.filter((item) => item.scored).length && result.completeness.excluded === 0, 'completeness counts scored items only; context prompts never enter denominators');
  assert(result.completeness.excludedByReason['not-applicable'] === 0, 'a full run reports no opt-outs');
  assert(!!result.overlay && result.overlay.overlay === true, 'an overlay is produced and flagged as an overlay');
  assert(result.overlay?.position === 'higher-anxiety-higher-avoidance', 'the overlay reflects the dimensional positions, not a type');
  assert(result.assessmentVersion === definition.version && result.scoringVersion.length > 0, 'assessment and scoring versions are recorded in each result');
  assert(result.development === false, 'production assessment results carry no development marker');

  const sparse = scoreAttachmentAssessment(definition, [numeric(anxietyItems[0].id, 5)]);
  assert(sparse.overlay === null, 'no overlay is produced when the general bands are incomplete');

  assert(scoreAttachmentAssessment(definition, []).scores.every((s) => s.normalized === null), 'an empty run produces only null scores, never zeros-as-midpoint');
}

// --- Owner-scoped storage --------------------------------------------------
{
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  const anon = { kind: 'anonymous' as const };
  const userA = { kind: 'user' as const, userId: 'user-a-123' };
  const userB = { kind: 'user' as const, userId: 'user-b-456' };

  const result = scoreAttachmentAssessment(definition, [numeric(anxietyItems[0].id, 5)]);

  assert(attachmentResultStorageKey(userA) !== attachmentResultStorageKey(userB), 'different owners resolve to different storage keys');
  assert(!attachmentResultStorageKey(userA).includes('user-a-123'), 'the raw user id never appears in the storage key');
  assert(attachmentResultStorageKey(anon).includes('anonymous'), 'anonymous results use the anonymous namespace');

  const saved = saveAttachmentResult(result, userA, storage);
  assert(saved.status === 'saved', 'a result saves for a resolved owner');
  const loaded = loadAttachmentResult(userA, storage);
  assert(loaded.status === 'loaded' && loaded.result?.definitionId === result.definitionId, 'the saved result loads back for its owner');
  assert(loadAttachmentResult(userB, storage).status === 'missing', "one owner cannot load another owner's result");
  assert(loadAttachmentResult({ kind: 'user', userId: '   ' }, storage).status === 'invalid-data', 'a blank user id is rejected rather than treated as anonymous');

  assert(clearAttachmentResult(userA, storage) === 'cleared', 'the result clears for its owner');
  assert(loadAttachmentResult(userA, storage).status === 'missing', 'the cleared result is gone');
}

// --- State does not overwrite trait ---------------------------------------
{
  const traitAnswers = items.filter((item) => item.scored).map((item) => numeric(item.id, item.reverseScored ? 1 : 4));
  const stateItem: (typeof items)[number] = {
    ...items.find((item) => !item.scored && item.band === 'recent-interaction')!,
    id: 'state-scoring-test', scope: 'state', dimension: 'activation', scored: true,
  };
  const scoringDefinition = { ...definition, items: [...items.filter((item) => item.scored), stateItem] };
  const withLowState = [...items.filter((item) => item.scored).map((item) => numeric(item.id, item.reverseScored ? 1 : 4)), numeric(stateItem.id, 1)];
  const withHighState = [...items.filter((item) => item.scored).map((item) => numeric(item.id, item.reverseScored ? 1 : 4)), numeric(stateItem.id, 5)];
  const base = scoreAttachmentAssessment(scoringDefinition, [...traitAnswers, numeric(stateItem.id, 3)], '1970-01-01T00:00:00.000Z');
  const low = scoreAttachmentAssessment(scoringDefinition, withLowState, '1970-01-01T00:00:00.000Z');
  const high = scoreAttachmentAssessment(scoringDefinition, withHighState, '1970-01-01T00:00:00.000Z');
  const traitAnxiety = base.scores.find((s) => s.scope === 'general' && s.dimension === 'anxiety');
  const lowTrait = low.scores.find((s) => s.scope === 'general' && s.dimension === 'anxiety');
  const highTrait = high.scores.find((s) => s.scope === 'general' && s.dimension === 'anxiety');
  assert(traitAnxiety?.normalized === lowTrait?.normalized, 'a low state reading leaves the general tendency unchanged');
  assert(traitAnxiety?.normalized === highTrait?.normalized, 'a high state reading cannot overwrite the general tendency');
  const lowState = low.scores.find((s) => s.scope === 'state' && s.dimension === 'activation');
  const highState = high.scores.find((s) => s.scope === 'state' && s.dimension === 'activation');
  assert(lowState?.normalized !== highState?.normalized, 'the state band still reflects the recent-state answers independently');
}

// --- Descriptive profile is secondary and can be switched off --------------
{
  const completeHigh = items.map((item) => numeric(item.id, item.reverseScored ? 1 : 5));
  const withProfile = scoreAttachmentAssessment(definition, completeHigh);
  const withoutProfile = scoreAttachmentAssessment(definition, completeHigh, { showDescriptiveProfile: false });
  assert(withProfile.overlay?.overlay === true, 'an overlay is flagged as an overlay, never the result');
  assert(withoutProfile.overlay === null, 'the descriptive profile can be switched off');
  assert(
    JSON.stringify(withoutProfile.scores) === JSON.stringify(withProfile.scores),
    'hiding the profile never changes a dimensional score',
  );
  assert(
    !/disorganiz/i.test(withProfile.overlay?.label ?? '') && !/disorganiz/i.test(withProfile.overlay?.note ?? ''),
    'the high-high overlay never reads as disorganized',
  );
  assert(withProfile.overlay?.position === 'higher-anxiety-higher-avoidance', 'high anxiety + high avoidance is a dimensional position, not a type');
}

// --- Security capacity is independently representable ---------------------
{
  const all = items.map((item) => numeric(item.id, 4));
  const capacities = scoreSecurityCapacities(items, all);
  assert(capacities.length === ATTACHMENT_SECURITY_CAPACITIES.length, 'every declared security capacity is scored separately');
  assert(
    ATTACHMENT_SECURITY_CAPACITIES.every((c) => capacities.some((s) => s.capacityId === c.id)),
    'security-capacity scores cover all candidate domains',
  );
  assert(capacities.every((c) => c.normalized !== null), 'answered security capacities produce a positive score');
  const optedOut = scoreSecurityCapacities(items, [optOut('sec-support-seeking-1', 'not-applicable'), optOut('sec-support-seeking-2', 'not-applicable')]);
  const support = optedOut.find((c) => c.capacityId === 'direct-support-seeking');
  assert(support?.normalized === null && support?.excludedCount === 2, 'opt-outs inside a capacity are excluded instead of scored as a midpoint');
  const partialSupport = scoreSecurityCapacities(items, [optOut('sec-support-seeking-1', 'not-applicable'), numeric('sec-support-seeking-2', 5)]).find((capacity) => capacity.capacityId === 'direct-support-seeking');
  assert(partialSupport?.mean === 5 && partialSupport.excludedCount === 1, 'one numeric capacity answer is never averaged with an opt-out midpoint');
  const withCapacities = scoreAttachmentAssessment(definition, all);
  assert(withCapacities.securityCapacity.length > 0, 'a full result carries its security capacities separately');
}

// --- Relationship target is stored separately ------------------------------
{
  const responses = items
    .filter((i) => i.scope !== 'current-relationship')
    .map((item) => numeric(item.id, item.reverseScored ? 1 : 4));
  const result = scoreAttachmentAssessment(definition, responses, { relationshipTarget: { id: 'current-romantic-partner' } });
  assert(result.relationshipTarget.id === 'current-romantic-partner', 'the result stores its relationship target');
  const general = result.scores.find((s) => s.scope === 'general' && s.dimension === 'anxiety');
  const current = result.scores.find((s) => s.scope === 'current-relationship' && s.dimension === 'anxiety');
  assert((general?.answeredCount ?? 0) > 0, 'general answers stay in the general band');
  assert(current?.answeredCount === 0, 'not answering current-relationship items never merges into the general band');
  assert(ATTACHMENT_RELATIONSHIP_TARGETS.some((t) => t.id === 'general' && t.general), 'a general (no single relationship) target exists');
}

// --- Interpretation readiness ---------------------------------------------
{
  const complete = items.map((item) => numeric(item.id, 4));
  const ready = scoreAttachmentAssessment(definition, complete, {
    relationshipTarget: { id: 'current-romantic-partner' },
  });
  assert(ready.interpretationReadiness.level === 'enough-context', 'a full, unambiguous run reads as enough context');
  assert(ready.interpretationReadiness.reasons.includes('sufficient-responses'), 'sufficient responses are recorded as a reason');
  assert(
    ready.interpretationReadiness.heuristics.layerDivergenceThreshold > 0,
    'readiness carries its product heuristics so they can be tuned and inspected',
  );
  const sparse = scoreAttachmentAssessment(definition, [numeric(anxietyItems[0].id, 4)]);
  assert(sparse.interpretationReadiness.level === 'insufficient-context', 'a sparse run reads as not enough context');
  assert(sparse.interpretationReadiness.reasons.includes('sparse-responses'), 'sparse responses are recorded as a reason');
  const manyOptOuts = items.map((item) => optOut(item.id, 'insufficient-experience'));
  const excludedRun = scoreAttachmentAssessment(definition, manyOptOuts);
  assert(excludedRun.interpretationReadiness.reasons.includes('many-opt-outs'), 'heavy opt-out use limits interpretation readiness');
  const divergent = scoreAttachmentAssessment(
    definition,
    items.map((item) => {
      if (item.scope === 'current-relationship') return numeric(item.id, item.reverseScored ? 1 : 5);
      return numeric(item.id, item.reverseScored ? 5 : 1);
    }),
  );
  assert(divergent.interpretationReadiness.layersDiverge === true, 'a general/current divergence is detected');
  assert(
    deriveInterpretationReadiness({ scores: divergent.scores, completeness: divergent.completeness, substanceState: 'intoxicated' }).reasons.includes(
      'heavy-substance-state-contamination',
    ),
    'substance-state contamination is recorded against interpretation readiness',
  );
  assert(
    !ready.interpretationReadiness.reasons.includes('unclear-relationship-target'),
    'an explicitly chosen general target is not treated as unclear',
  );
  assert(
    deriveInterpretationReadiness({ scores: ready.scores, completeness: ready.completeness }).reasons.includes(
      'unclear-relationship-target',
    ),
    'a genuinely missing target is flagged as unclear',
  );
}

// --- Context qualifiers never change stored trait scores ------------------
{
  const complete = items.map((item) => numeric(item.id, item.reverseScored ? 1 : 4));
  const plain = scoreAttachmentAssessment(definition, complete);
  const qualified = scoreAttachmentAssessment(definition, complete, {
    contextIds: ['hostility-yelling', 'acute-stress'],
    substanceState: 'intoxicated',
  });
  assert(
    JSON.stringify(plain.scores) === JSON.stringify(qualified.scores),
    'context and substance qualifiers never alter the stored dimensional scores',
  );
  const alteredResponses = complete.map((response, index) => index === 0 ? numeric(response.itemId, 5) : response);
  const eventIndependent = scoreAttachmentAssessment(definition, alteredResponses, { contextIds: ['hostility-yelling', 'acute-stress'], substanceState: 'intoxicated' });
  assert(JSON.stringify(plain.scores) !== JSON.stringify(eventIndependent.scores), 'changing a scored response changes its dimension independently of event metadata');
  const sameResponsesDifferentContext = scoreAttachmentAssessment(definition, complete, {
    contextIds: ['hostility-yelling', 'acute-stress'], substanceState: 'intoxicated',
  });
  assert(JSON.stringify(plain.scores) === JSON.stringify(sameResponsesDifferentContext.scores), 'changing event-independent context and substance metadata cannot feed trait scores');
  assert(qualified.substanceState === 'intoxicated', 'the substance state is stored separately from the scores');
}

// --- Security composites ---------------------------------------------------
{
  const complete = items.map((item) => numeric(item.id, 4));
  const scores = scoreSecurityCapacities(items, complete);
  const composites = scoreSecurityComposites(scores);
  assert(composites.length === 3, 'the nine capacities roll up into three composites');
  assert(composites.every((composite) => composite.memberCapacityIds.length === 3), 'each composite has three member capacities');
  assert(
    composites.every((composite) => composite.normalized !== null),
    'answered composites produce a score',
  );
  assert(composites.every((composite) => ['support', 'autonomy', 'repair'].includes(composite.compositeId) && composite.label), 'Support, Autonomy, and Repair remain explicitly named BodySignal groupings');
  const none = scoreSecurityComposites(scoreSecurityCapacities(items, []));
  assert(none.every((composite) => composite.normalized === null), 'unanswered composites stay null rather than defaulting to a midpoint');
  const quickSecurity = items.filter((item) => item.scored && item.quick && item.scope === 'security');
  const quickResponses = quickSecurity.map((item) => numeric(item.id, 4));
  const quickCapacities = scoreSecurityCapacities(quickSecurity, quickResponses, true);
  assert(quickCapacities.every((capacity) => capacity.normalized !== null && !capacity.hasInsufficientData), 'one answered Quick representative can describe each capacity without claiming high psychometric confidence');
  assert(scoreSecurityComposites(quickCapacities).every((composite) => composite.normalized !== null), 'Quick summaries include only the available capacity representatives');
}

// --- Longitudinal snapshot schema validates --------------------------------
{
  const withoutCurrent = items
    .filter((item) => item.scope !== 'current-relationship')
    .map((item) => numeric(item.id, item.reverseScored ? 1 : 4));
  const result = scoreAttachmentAssessment(definition, withoutCurrent, {
    relationshipTarget: { id: 'friend' },
    substanceState: 'sober-baseline',
  });
  const snapshot = toAttachmentResultSnapshot(result, 'snap-1', ['calm-safe']);
  assert(snapshot.snapshotId === 'snap-1' && snapshot.createdAt === result.createdAt, 'a snapshot records identity and time');
  assert(snapshot.relationshipTarget === 'friend', 'a snapshot keeps the relationship target');
  assert(typeof snapshot.general.anxiety === 'number' && typeof snapshot.general.avoidance === 'number', 'a snapshot stores general dimensional values');
  assert(snapshot.currentRelationship.anxiety === null, 'a snapshot stores null rather than a fake value for unanswered layers');
  assert(snapshot.contextIds.includes('calm-safe') && snapshot.development === false, 'a production snapshot carries context and clears the development marker');
  assert(snapshot.assessmentVersion === result.definitionVersion && snapshot.scoringVersion.length > 0, 'a snapshot records assessment and scoring versions');
  assert(snapshot.securityComposites.every((composite) => !!composite.label), 'BodySignal security summaries carry display labels');
  assert(JSON.parse(JSON.stringify(snapshot)).snapshotId === 'snap-1', 'a snapshot is plain, storage-safe JSON');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
