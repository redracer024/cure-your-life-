import { readFileSync } from 'node:fs';
import { ATTACHMENT_ASSESSMENT_DEFINITION, ATTACHMENT_ASSESSMENT_NOTICE, ATTACHMENT_ASSESSMENT_VERSION, ATTACHMENT_BASELINE_GUIDANCE, getAttachmentAssessmentItems } from '../src/data/attachment/assessment';
import { ATTACHMENT_ITEM_FAMILIES } from '../src/data/attachment/itemFamilies';
import { ATTACHMENT_SECURITY_CAPACITIES } from '../src/data/attachment/security';
import { ATTACHMENT_SECURITY_COMPOSITES } from '../src/data/attachment/securityComposites';
import { ATTACHMENT_NON_NUMERIC_LABELS, scoreAttachmentAssessment, scoreDimension, toAttachmentResultSnapshot } from '../src/lib/attachment/scoring';
import { ATTACHMENT_AUTHORED_MODULES } from '../src/data/attachment/contentModules';
import { ATTACHMENT_AUTHORING_TARGETS } from '../src/data/attachment/authoringManifest';
import { ATTACHMENT_ASSESSMENT_LENGTH_PROFILES } from '../src/data/attachment/assessmentBlueprint';
import type { AttachmentResponse } from '../src/types/attachment';

let failures = 0;
const assert = (condition: unknown, message: string) => {
  if (condition) console.log(`  ok - ${message}`);
  else { failures++; console.error(`  FAIL - ${message}`); }
};
const all = ATTACHMENT_ASSESSMENT_DEFINITION.items;
const quick = getAttachmentAssessmentItems('quick', false);
const deep = getAttachmentAssessmentItems('deep', false);
const deepWithCurrent = getAttachmentAssessmentItems('deep', true);
console.log('--- Attachment Assessment Functionality ---\n');

assert(quick.filter((item) => item.scored).length === 20, 'Quick contains twenty scored items');
assert(quick.filter((item) => item.scored && item.scope === 'general' && item.dimension === 'anxiety').length === 6, 'Quick covers six general anxiety items');
assert(quick.filter((item) => item.scored && item.scope === 'general' && item.dimension === 'avoidance').length === 5, 'Quick covers five general avoidance items');
assert(quick.filter((item) => item.scored && item.scope === 'security').length === 9, 'Quick covers nine security capacities');
assert(deep.filter((item) => item.scored).length === 36, 'Deep without current relationship contains thirty-six scored items');
assert(deepWithCurrent.filter((item) => item.scored).length === 46, 'Deep with current relationship contains forty-six scored items');
assert(deep.filter((item) => item.scored && item.scope === 'general' && item.dimension === 'anxiety').length === 9, 'Deep covers nine general anxiety items');
assert(deep.filter((item) => item.scored && item.scope === 'general' && item.dimension === 'avoidance').length === 9, 'Deep covers nine general avoidance items');
assert(deepWithCurrent.filter((item) => item.band === 'current-relationship' && item.scored).length === 10, 'the current-relationship option adds five anxiety and five avoidance items');
assert(deep.filter((item) => item.band === 'current-relationship').length === 0, 'skipping current relationship cleanly removes that branch');

const anxietyFamilies = new Set(deep.filter((item) => item.scope === 'general' && item.dimension === 'anxiety').map((item) => item.family));
const expectedAnxiety = ['anx-fear-abandonment', 'anx-availability-uncertainty', 'anx-reassurance-sensitivity', 'anx-ambiguous-distance', 'anx-threat-monitoring', 'anx-self-worth', 'anx-ordinary-separation'];
assert(expectedAnxiety.every((family) => anxietyFamilies.has(family)), 'all seven anxiety families are covered');
const avoidanceFamilies = new Set(deep.filter((item) => item.scope === 'general' && item.dimension === 'avoidance').map((item) => item.family));
const expectedAvoidance = ['avo-dependence-discomfort', 'avo-receiving-support', 'avo-vulnerability', 'avo-self-reliance', 'avo-safe-closeness-distancing', 'avo-suppression', 'avo-re-engagement-difficulty'];
assert(expectedAvoidance.every((family) => avoidanceFamilies.has(family)), 'all seven avoidance families are covered');
assert(ATTACHMENT_ITEM_FAMILIES.filter((family) => family.dimension === 'anxiety').length === 7, 'blueprint retains seven anxiety families');
assert(ATTACHMENT_ITEM_FAMILIES.filter((family) => family.dimension === 'avoidance').length === 7, 'blueprint retains seven avoidance families');
assert(ATTACHMENT_SECURITY_CAPACITIES.every((capacity) => deep.some((item) => item.securityCapacity === capacity.id)), 'Deep represents all nine security capacities');
for (const composite of ATTACHMENT_SECURITY_COMPOSITES) {
  assert(composite.members.some((id) => quick.some((item) => item.securityCapacity === id)), `Quick meaningfully represents ${composite.label}`);
}
assert(quick.filter((item) => item.scored && item.scope === 'security').length === 9 && ATTACHMENT_SECURITY_CAPACITIES.every((capacity) => quick.filter((item) => item.scored && item.securityCapacity === capacity.id).length === 1), 'Quick has one representative for every security capacity');

const stateItems = all.filter((item) => item.band === 'context-state-check');
const recentItems = all.filter((item) => item.band === 'recent-interaction');
assert(stateItems.length === 2 && stateItems.every((item) => !item.scored), 'the two required state/context items are unscored');
assert(recentItems.length === 6 && recentItems.every((item) => !item.scored), 'six optional recent-interaction questions remain unscored');
const contextValues = stateItems[0].options?.map((option) => option.value) ?? [];
assert(['major-relationship-conflict', 'recent-betrayal-breakup', 'severe-stress', 'grief', 'poor-sleep', 'illness', 'user-intoxicated', 'withdrawal-comedown', 'early-recovery', 'partner-intoxicated', 'both-intoxicated', 'fear-intimidation-coercion', 'other-instability', 'none', 'prefer-not-to-answer'].every((value) => contextValues.includes(value)), 'context check offers all requested state and acute-context choices');
assert(new Set(all.map((item) => item.id)).size === all.length, 'all assessment item IDs are unique');
assert(all.every((item) => item.bodySignalAuthored && item.version === ATTACHMENT_ASSESSMENT_VERSION), 'all items are BodySignal-authored and assessment-versioned');
assert(all.filter((item) => item.scored).every((item) => /BodySignal/.test(item.sourceBasis) && /not an official item/.test(item.sourceBasis) && (item.dimension === 'security' || /construct framing:/i.test(item.sourceBasis))), 'scored item sources describe construct inspiration, not questionnaire ownership');
assert(ATTACHMENT_ASSESSMENT_NOTICE.includes('not a clinical diagnostic instrument') && ATTACHMENT_ASSESSMENT_NOTICE.includes('not been independently validated'), 'the assessment is disclosed as unvalidated and non-diagnostic');
assert(/relatively calm, sober/.test(ATTACHMENT_BASELINE_GUIDANCE) && /unusually intense conflict/.test(ATTACHMENT_BASELINE_GUIDANCE) && ATTACHMENT_BASELINE_GUIDANCE.includes('Some reactions may be specific to one relationship'), 'baseline guidance distinguishes ordinary conditions from relationship-specific reactions');
assert(!/validated questionnaires screen for sobriety|ECR.*sobriety screen/i.test(ATTACHMENT_BASELINE_GUIDANCE), 'baseline guidance makes no false claim about published instrument screening');

const quickDefinition = { ...ATTACHMENT_ASSESSMENT_DEFINITION, items: quick.filter((item) => item.scored) };
const quickResponses: AttachmentResponse[] = quickDefinition.items.map((item) => ({ itemId: item.id, value: 4 }));
const baseline = scoreAttachmentAssessment(quickDefinition, quickResponses, { relationshipTarget: { id: 'general' } });
const contextual = scoreAttachmentAssessment(quickDefinition, [...quickResponses, { itemId: stateItems[0].id, value: null, selectedOptions: ['user-intoxicated'] }], { relationshipTarget: { id: 'general' }, contextIds: ['user-intoxicated'], substanceState: 'intoxicated' });
assert(JSON.stringify(baseline.scores) === JSON.stringify(contextual.scores), 'context and state never modify dimensional scores');
assert(contextual.interpretationReadiness.reasons.includes('heavy-substance-state-contamination'), 'acute state changes readiness only');
assert(baseline.completeness.totalItems === quickDefinition.items.length, 'unscored context and recent-event items do not enter scoring denominators');

const anxietyItems = quickDefinition.items.filter((item) => item.scope === 'general' && item.dimension === 'anxiety');
const reasons: AttachmentResponse['nonNumericReason'][] = ['not-applicable', 'insufficient-experience', 'prefer-not-to-answer', 'depends-on-context', 'not-applicable', 'insufficient-experience'];
const allOptedOut = anxietyItems.map((item, index) => ({ itemId: item.id, value: null, nonNumericReason: reasons[index] } as AttachmentResponse));
const optOutScore = scoreDimension(quickDefinition.items, allOptedOut, 'general', 'anxiety');
assert(optOutScore.mean === null && optOutScore.normalized === null && optOutScore.answeredCount === 0, 'all opt-outs produce insufficient data and no midpoint');
assert(['not-applicable', 'insufficient-experience', 'prefer-not-to-answer'].every((reason) => optOutScore.excludedByReason[reason as keyof typeof optOutScore.excludedByReason] > 0), 'N/A, unknown, and prefer-not-to-answer each remain excluded');
assert(ATTACHMENT_NON_NUMERIC_LABELS['not-applicable'] === 'Not applicable to me' && ATTACHMENT_NON_NUMERIC_LABELS['insufficient-experience'] === "I haven't experienced this enough to know" && ATTACHMENT_NON_NUMERIC_LABELS['prefer-not-to-answer'] === 'Prefer not to answer', 'all required opt-out labels are exact');

const deepScored = deepWithCurrent.filter((item) => item.scored);
const scoredDefinition = { ...ATTACHMENT_ASSESSMENT_DEFINITION, items: deepScored };
const scoredResponses: AttachmentResponse[] = deepScored.map((item) => ({ itemId: item.id, value: item.reverseScored ? 1 : 5 }));
const currentResult = scoreAttachmentAssessment(scoredDefinition, scoredResponses, { relationshipTarget: { id: 'current-romantic-partner' } });
assert(currentResult.scores.some((score) => score.scope === 'current-relationship' && score.dimension === 'anxiety' && score.answeredCount === 5), 'current-relationship anxiety is scored independently');
assert(currentResult.scores.some((score) => score.scope === 'current-relationship' && score.dimension === 'avoidance' && score.answeredCount === 5), 'current-relationship avoidance is scored independently');
assert(!scoreAttachmentAssessment({ ...scoredDefinition, items: deep.filter((item) => item.scored) }, scoredResponses, { relationshipTarget: { id: 'general' } }).scores.some((score) => score.scope === 'current-relationship'), 'omitted current-relationship branch creates no current score');
assert(ATTACHMENT_ASSESSMENT_LENGTH_PROFILES.every((profile) => profile.development === false), 'Quick and Deep profiles are production');
assert(ATTACHMENT_AUTHORING_TARGETS.every((target) => target.status === 'production' && target.development === false), 'all authoring targets are production and non-development');
assert(['results-comparison', 'journey-across-time'].every((id) => ATTACHMENT_AUTHORED_MODULES.some((module) => module.id === id)), 'both final authored modules are present');

const snapshot = toAttachmentResultSnapshot(baseline, 'assessment-flow-snapshot');
assert(snapshot.assessmentVersion === ATTACHMENT_ASSESSMENT_VERSION && Boolean(snapshot.scoringVersion), 'snapshots record assessment and scoring versions');
assert(snapshot.createdAt === baseline.createdAt && snapshot.relationshipTarget === 'general' && snapshot.scope === 'general', 'snapshots preserve createdAt, scope, and relationship target');
assert(snapshot.securityCapacities.length === 9 && snapshot.securityComposites.length === 3 && snapshot.interpretationReadiness === baseline.interpretationReadiness.level, 'snapshots preserve capacities, composites, and readiness');

const assessmentSource = readFileSync('src/data/attachment/assessment.ts', 'utf8');
const resultShell = readFileSync('src/components/attachment/AttachmentAssessmentShell.tsx', 'utf8');
const journeyShell = readFileSync('src/components/attachment/AttachmentJourneyShell.tsx', 'utf8');
assert(assessmentSource.includes("'attachment-assessment-v3'"), 'assessment wording and Quick membership are intentionally versioned');
assert(resultShell.includes('1 · Your dimensions') && resultShell.indexOf('1 · Your dimensions') < resultShell.indexOf('5 · Optional familiar shorthand'), 'dimensions lead before familiar shorthand');
assert(resultShell.includes('adult disorganized attachment') && resultShell.includes('What this does not mean') && resultShell.includes('a relationship is safe') && resultShell.includes('leaving hostile conflict'), 'high-high and negative-boundary caveats include relationship-safety limitations');
assert(resultShell.includes('BodySignal-created summary groupings') && resultShell.includes('not validated clinical subscales'), 'security summaries are clearly BodySignal-created, not validated subscales');
assert(resultShell.includes('not psychometric confidence') && resultShell.includes('The current-relationship score is'), 'readiness is separated and scope differences remain neutral');
assert(resultShell.includes('Save result and snapshot') && resultShell.includes('saveAttachmentSnapshot'), 'saving a snapshot requires a clear user action');
assert(!/this partner makes you anxious/i.test(resultShell), 'results do not infer partner causation');
assert(/areAttachmentSnapshotsComparable/.test(journeyShell) && /different relationship scope, target, assessment version, or scoring version/.test(journeyShell), 'Journey withholds direct comparisons across incompatible versions or contexts');

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
