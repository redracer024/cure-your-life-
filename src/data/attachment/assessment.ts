import type {
  AttachmentAssessmentDefinition,
  AttachmentAssessmentItemDefinition,
  AttachmentAssessmentMode,
  AttachmentAssessmentResponseOption,
  AttachmentRelationshipTargetId,
  AttachmentSecurityCapacityId,
} from '../../types/attachment';

export const ATTACHMENT_ASSESSMENT_VERSION = 'attachment-assessment-v3';
export const ATTACHMENT_ASSESSMENT_NOTICE =
  'This assessment uses BodySignal-authored items informed by established attachment constructs. It is not a clinical diagnostic instrument and has not been independently validated as a psychometric scale.';
export const ATTACHMENT_BASELINE_GUIDANCE =
  'Answer based on how you usually experience close romantic relationships when you are relatively calm, sober, and not in the middle of an unusually intense conflict or crisis. Some reactions may be specific to one relationship or situation. You can explore those separately.';
const BASIS = 'Original BodySignal wording informed by adult attachment dimensional and relationship-specific construct literature; not an official item from a published questionnaire.';

type ScoredInput = {
  id: string; band: AttachmentAssessmentItemDefinition['band']; scope: AttachmentAssessmentItemDefinition['scope'];
  dimension: AttachmentAssessmentItemDefinition['dimension']; construct: string; family: string; text: string;
  quick: boolean; deep: boolean; capacity?: AttachmentSecurityCapacityId; target?: AttachmentRelationshipTargetId;
};
const scored = (input: ScoredInput): AttachmentAssessmentItemDefinition => ({
  ...input, responseFormat: 'agreement', scored: true, version: ATTACHMENT_ASSESSMENT_VERSION,
  sourceBasis: input.dimension === 'anxiety' ? ANXIETY_FAMILY_SOURCE_BASIS : input.dimension === 'avoidance' ? AVOIDANCE_FAMILY_SOURCE_BASIS : `${BASIS} Construct framing: BodySignal-created security capacities related to support, autonomy, and repair; not a validated subscale.`, bodySignalAuthored: true, reverseScored: false,
  relationshipTarget: input.target ?? (input.scope === 'current-relationship' ? 'current-romantic-partner' : 'general'),
  condition: input.family.startsWith('anx-safe') || input.family.startsWith('avo-safe') ? 'safe-calm' : input.family.endsWith('difficulty') ? 'conflict' : 'baseline', stateSensitive: false, allowNonNumeric: true,
  securityCapacity: input.capacity, sourceIds: [], development: false,
});
const option = (value: string, label: string): AttachmentAssessmentResponseOption => ({ value, label });
const ANXIETY_FAMILY_SOURCE_BASIS = `${BASIS} Construct framing: anxiety about loss, availability, reassurance, ambiguous distance, rejection, and relationship security.`;
const AVOIDANCE_FAMILY_SOURCE_BASIS = `${BASIS} Construct framing: discomfort with dependence, receiving care, vulnerability, self-reliance, closeness, needs disclosure, and autonomy.`;
const contextItem = (
  id: string, band: 'context-state-check' | 'recent-interaction', text: string,
  responseFormat: 'context-multi-select' | 'context-choice', options: AttachmentAssessmentResponseOption[],
): AttachmentAssessmentItemDefinition => ({
  id, band, scope: 'state', dimension: 'activation',
  construct: band === 'context-state-check' ? 'Current context and state' : 'One recent interaction',
  family: band === 'context-state-check' ? 'ctx-state-context' : 'state-recent-interaction', text, responseFormat,
  scored: false, quick: band === 'context-state-check', deep: true, version: ATTACHMENT_ASSESSMENT_VERSION,
  sourceBasis: 'BodySignal-authored, unscored context prompt; never part of an attachment dimension or capacity score.',
  bodySignalAuthored: true, reverseScored: false, relationshipTarget: 'general', condition: 'unspecified',
  stateSensitive: true, allowNonNumeric: true, options, sourceIds: [], development: false,
});

const anxietyItems = [
  scored({ id: 'anx-loss-closeness', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-fear-abandonment', text: 'When someone important feels distant, I quickly worry that the closeness between us may be changing.', quick: true, deep: true }),
  scored({ id: 'anx-availability', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-availability-uncertainty', text: 'When I cannot tell how available someone important is, I find it hard to feel settled about where we stand.', quick: true, deep: true }),
  scored({ id: 'anx-reassurance', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-reassurance-sensitivity', text: 'Clear signs that an important relationship is okay can feel reassuring for a while, then I may need them again.', quick: true, deep: true }),
  scored({ id: 'anx-ambiguous-distance', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-ambiguous-distance', text: 'An unclear shift in closeness can stay on my mind even when I do not know what caused it.', quick: true, deep: true }),
  scored({ id: 'anx-preoccupation', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-threat-monitoring', text: 'When a relationship matters to me, I can spend a lot of attention checking whether things still feel secure.', quick: true, deep: true }),
  scored({ id: 'anx-mattering', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-self-worth', text: 'I sometimes worry that I am not important enough to the people I feel close to.', quick: true, deep: true }),
  scored({ id: 'anx-ordinary-separation', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-ordinary-separation', text: 'Routine time apart can be harder for me when I am unsure when we will next connect.', quick: false, deep: true }),
  scored({ id: 'anx-followup', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-reassurance-sensitivity', text: 'After a reassuring conversation, I may keep replaying parts of it to check whether I understood correctly.', quick: false, deep: true }),
  scored({ id: 'anx-rejection-concern', band: 'general-romantic', scope: 'general', dimension: 'anxiety', construct: 'Attachment anxiety', family: 'anx-self-worth', text: 'I can worry that a small disagreement says something lasting about how valued I am.', quick: false, deep: true }),

];
const avoidanceItems = [
  scored({ id: 'avo-disclose-needs', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-suppression', text: 'I often keep relationship needs to myself rather than risk opening a difficult conversation.', quick: true, deep: true }),
  scored({ id: 'avo-dependence', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-dependence-discomfort', text: 'Depending on someone emotionally can feel uncomfortable when closeness seems to leave little room for my own choices.', quick: true, deep: true }),
  scored({ id: 'avo-receiving-care', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-receiving-support', text: 'When someone offers care, I can feel an urge to brush it off or manage on my own.', quick: true, deep: true }),
  scored({ id: 'avo-vulnerability', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-vulnerability', text: 'Letting someone see how much I need support can feel exposing.', quick: false, deep: true }),
  scored({ id: 'avo-self-reliance', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-self-reliance', text: 'When I am struggling, I usually prefer to handle it privately rather than lean on someone close.', quick: true, deep: true }),
  scored({ id: 'avo-closeness-intensity', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-safe-closeness-distancing', text: 'When closeness becomes intense, part of me may want more distance, even if nothing unsafe is happening.', quick: true, deep: true }),

  scored({ id: 'avo-reengage', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-re-engagement-difficulty', text: 'After taking distance during a difficult moment, returning to the conversation can be hard for me.', quick: false, deep: true }),
  scored({ id: 'avo-autonomy', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-dependence-discomfort', text: 'I can feel crowded when someone expects emotional closeness at a time that does not feel right to me.', quick: false, deep: true }),
  scored({ id: 'avo-vulnerable-disclosure', band: 'general-romantic', scope: 'general', dimension: 'avoidance', construct: 'Attachment avoidance', family: 'avo-vulnerability', text: 'I sometimes choose a practical explanation over sharing the more vulnerable feeling underneath.', quick: false, deep: true }),
];
const capacityItem = (id: string, capacity: AttachmentSecurityCapacityId, text: string, quick = false) => scored({
  id, band: 'secure-functioning', scope: 'security', dimension: 'security', construct: 'Secure-functioning capacity',
  family: `sec-${capacity}`, capacity, text, quick, deep: true,
});
const securityItems = [
  capacityItem('sec-support-seeking-1', 'direct-support-seeking', 'I can name the kind of support I want before a situation becomes urgent.', true),
  capacityItem('sec-support-seeking-2', 'direct-support-seeking', 'When I need help, I can make a clear request rather than hoping someone will guess.'),
  capacityItem('sec-receiving-care-1', 'receiving-care', 'I can let care from someone close reach me without immediately minimizing it.', true),
  capacityItem('sec-receiving-care-2', 'receiving-care', 'I can accept support without assuming I must repay it in the same way.'),
  capacityItem('sec-separateness-1', 'tolerating-ordinary-separateness', 'I can usually stay connected in my mind during ordinary time apart.', true),
  capacityItem('sec-separateness-2', 'tolerating-ordinary-separateness', 'I can make room for a loved one’s separate plans while keeping my own.'),
  capacityItem('sec-autonomy-1', 'autonomy-with-connection', 'I can keep interests and choices of my own while remaining emotionally connected.', true),
  capacityItem('sec-autonomy-2', 'autonomy-with-connection', 'I can disagree about a choice without treating difference as a threat to the bond.'),
  capacityItem('sec-space-1', 'communicated-space', 'If I need a pause, I can communicate that I intend to reconnect when possible.', true),
  capacityItem('sec-space-2', 'communicated-space', 'I can explain a need for space without using silence to make a point.'),
  capacityItem('sec-reengagement-1', 're-engagement', 'After a pause, I can take a step back toward contact when I am ready.', true),
  capacityItem('sec-reengagement-2', 're-engagement', 'I can reopen a conversation after tension rather than leaving it unresolved by default.'),
  capacityItem('sec-repair-1', 'repair', 'After a misunderstanding, I can try to understand and acknowledge my part.', true),
  capacityItem('sec-repair-2', 'repair', 'I can work toward repair while still keeping appropriate boundaries.'),
  capacityItem('sec-reassurance-1', 'flexible-reassurance', 'I can ask for reassurance directly and notice when it has helped for now.', true),
  capacityItem('sec-reassurance-2', 'flexible-reassurance', 'I can receive reassurance while also checking whether the situation itself needs attention.'),
  capacityItem('sec-responsive-support-1', 'responsive-support', 'I can ask what kind of support someone wants instead of taking over.', true),
  capacityItem('sec-responsive-support-2', 'responsive-support', 'I can stay present with someone’s difficulty without assuming I must solve it.'),

];
const currentItems: AttachmentAssessmentItemDefinition[] = [
  ...([['cur-anx-distance', 'anx-fear-abandonment', 'With this person, a change in closeness can make me wonder whether the relationship is shifting.'], ['cur-anx-availability', 'anx-availability-uncertainty', 'With this person, not knowing when we will reconnect can be hard for me to settle.'], ['cur-anx-reassurance', 'anx-reassurance-sensitivity', 'With this person, reassurance may help briefly before uncertainty returns.'], ['cur-anx-ambiguous', 'anx-ambiguous-distance', 'With this person, an unclear interaction can remain on my mind after it is over.'], ['cur-anx-rejection', 'anx-self-worth', 'With this person, I sometimes wonder how much I matter to them.']] as const).map(([id, family, text]) => scored({ id, band: 'current-relationship', scope: 'current-relationship', dimension: 'anxiety', construct: 'Relationship-specific attachment anxiety', family, text, quick: false, deep: true, target: 'current-romantic-partner' })),
  ...([['cur-avo-dependence', 'avo-dependence-discomfort', 'With this person, depending on them emotionally can feel uncomfortable.'], ['cur-avo-care', 'avo-receiving-support', 'With this person, I can find it difficult to accept care when it is offered.'], ['cur-avo-vulnerability', 'avo-vulnerability', 'With this person, sharing a vulnerable need can feel exposing.'], ['cur-avo-distance', 'avo-safe-closeness-distancing', 'With this person, I sometimes want distance when closeness feels especially intense.'], ['cur-avo-needs', 'avo-suppression', 'With this person, I may keep a concern to myself rather than bring it up.']] as const).map(([id, family, text]) => scored({ id, band: 'current-relationship', scope: 'current-relationship', dimension: 'avoidance', construct: 'Relationship-specific attachment avoidance', family, text, quick: false, deep: true, target: 'current-romantic-partner' })),
];
const contextItems = [
  contextItem('ctx-current-factors', 'context-state-check', 'Which circumstances may be affecting how you feel right now? Select any that apply.', 'context-multi-select', [option('major-relationship-conflict', 'Major relationship conflict'), option('recent-betrayal-breakup', 'Recent betrayal or breakup'), option('severe-stress', 'Severe stress'), option('grief', 'Grief'), option('poor-sleep', 'Poor sleep'), option('illness', 'Illness'), option('user-intoxicated', 'I am intoxicated'), option('withdrawal-comedown', 'Withdrawal or comedown'), option('early-recovery', 'Early recovery'), option('partner-intoxicated', 'Partner intoxication'), option('both-intoxicated', 'Both people intoxicated'), option('fear-intimidation-coercion', 'Fear, intimidation, or coercion'), option('other-instability', 'Other acute instability'), option('none', 'None of these'), option('prefer-not-to-answer', 'Prefer not to answer')]),
  contextItem('ctx-state-description', 'context-state-check', 'Which best describes your state while answering?', 'context-choice', [option('relatively-calm-sober', 'Relatively calm and sober'), option('high-stress-or-conflict', 'High stress or unusually intense conflict'), option('user-intoxicated', 'I am intoxicated'), option('withdrawal-comedown', 'Withdrawal or comedown'), option('early-recovery', 'Early recovery'), option('partner-intoxicated', 'Partner intoxication is affecting this'), option('both-intoxicated', 'Both people are intoxicated'), option('prefer-not-to-answer', 'Prefer not to answer')]),
];
const recentItems = [
  contextItem('recent-movement', 'recent-interaction', 'In one recent interaction, what did you notice yourself wanting to do?', 'context-choice', [option('toward-reassurance', 'Move toward contact or reassurance'), option('toward-distance', 'Move toward distance'), option('both', 'Feel both pulls'), option('neither', 'Neither / something else'), option('prefer-not-to-answer', 'Prefer not to answer')]),
  contextItem('recent-instability', 'recent-interaction', 'Did the situation itself include clear instability, an agreement being broken, or a significant unresolved problem?', 'context-choice', [option('yes', 'Yes'), option('no', 'No'), option('unsure', 'Unsure'), option('prefer-not-to-answer', 'Prefer not to answer')]),
  contextItem('recent-safety', 'recent-interaction', 'Was there yelling, intimidation, fear, or coercion?', 'context-choice', [option('yes', 'Yes'), option('no', 'No'), option('unsure', 'Unsure'), option('prefer-not-to-answer', 'Prefer not to answer')]),
  contextItem('recent-substance-state', 'recent-interaction', 'Was either person intoxicated, in withdrawal / comedown, or in early recovery during that interaction?', 'context-choice', [option('user', 'I was'), option('partner', 'The other person was'), option('both', 'Both of us were'), option('neither', 'Neither'), option('unsure', 'Unsure'), option('prefer-not-to-answer', 'Prefer not to answer')]),
  contextItem('recent-repair', 'recent-interaction', 'Did someone later return and make an effort toward repair?', 'context-choice', [option('yes', 'Yes'), option('partly', 'Partly'), option('no', 'No'), option('not-applicable', 'Not applicable'), option('prefer-not-to-answer', 'Prefer not to answer')]),
  contextItem('recent-return-path', 'recent-interaction', 'If there was a pause, was there a clear expectation or path for returning to the conversation?', 'context-choice', [option('yes', 'Yes'), option('no', 'No'), option('no-pause', 'There was no pause'), option('unsure', 'Unsure'), option('prefer-not-to-answer', 'Prefer not to answer')]),
];

export const ATTACHMENT_ASSESSMENT_DEFINITION: AttachmentAssessmentDefinition = {
  id: 'attachment-dynamics-self-reflection', version: ATTACHMENT_ASSESSMENT_VERSION,
  title: 'Attachment Dynamics self-reflection', development: false,
  items: [...anxietyItems, ...avoidanceItems, ...currentItems, ...securityItems, ...contextItems, ...recentItems],
};
export const ATTACHMENT_ASSESSMENT_ITEM_COUNTS: Record<AttachmentAssessmentMode, number> = {
  quick: ATTACHMENT_ASSESSMENT_DEFINITION.items.filter((item) => item.quick && item.scored).length,
  deep: ATTACHMENT_ASSESSMENT_DEFINITION.items.filter((item) => item.deep && item.scored).length,
};
export function getAttachmentAssessmentItems(mode: AttachmentAssessmentMode, includeCurrentRelationship: boolean): AttachmentAssessmentItemDefinition[] {
  return ATTACHMENT_ASSESSMENT_DEFINITION.items.filter((item) => mode === 'quick'
    ? item.quick
    : item.deep && (includeCurrentRelationship || item.band !== 'current-relationship'));
}
export function getAttachmentAssessmentDefinition(): AttachmentAssessmentDefinition { return ATTACHMENT_ASSESSMENT_DEFINITION; }
