import type { AttachmentSourceConflict } from '../../types/attachment';

/**
 * SOURCE CONFLICTS — DEVELOPMENT SCAFFOLD (governance data).
 *
 * Where the DeepSeek and Qwen research runs disagreed, the disagreement is
 * preserved here rather than averaged into fake consensus. BodySignal adopts the
 * more conservative reading, and whatever stays unresolved is recorded as a
 * research gap so it cannot be quietly authored.
 */

const conflict = (
  entry: Omit<AttachmentSourceConflict, 'development'>,
): AttachmentSourceConflict => ({ ...entry, development: true });

export const ATTACHMENT_SOURCE_CONFLICTS: readonly AttachmentSourceConflict[] = [
  conflict({
    id: 'conflict-avoidant-decoupling',
    topic: 'Avoidant subjective/physiological decoupling',
    affectedTargetIds: ['body-and-nervous-system'],
    positionA: 'DeepSeek: the pattern of low subjective distress with elevated physiological arousal in avoidant individuals is well replicated.',
    positionB: 'Qwen: avoidant attachment shows no consistent autonomic signature and the decoupling pattern is not consistently demonstrated.',
    conservativeResolution: 'Do not treat decoupling as settled. Mark it limited / needs-verification and keep an explicit research gap; avoidants are never described as physiologically shut down, and are never guaranteed to be aroused.',
    relatedGapIds: ['gap-avoidant-decoupling-consistency'],
    relatedSourceIds: ['diamond-fagundes-2010', 'quirin-2008', 'meyer-2020', 'gander-2015'],
  }),
  conflict({
    id: 'conflict-hrv-direction',
    topic: 'HRV / RSA and attachment security',
    affectedTargetIds: ['body-and-nervous-system', 'assessment'],
    positionA: 'DeepSeek: HRV evidence is mixed; some studies link insecure attachment to lower resting HRV with small, confounded effects.',
    positionB: 'Qwen: secure attachment was associated with LOWER RSA activation during attachment tasks and anxious attachment with heightened RSA; the popular secure-equals-high-HRV equation is unsupported.',
    conservativeResolution: 'Adopt the Qwen reading. HRV is not an attachment-security biomarker and secure attachment is not equivalent to high HRV. HRV must never become an attachment scoring input.',
    relatedGapIds: ['gap-adult-autonomic-signatures'],
    relatedSourceIds: ['gander-2015', 'groh-2019', 'hu-2024'],
  }),
  conflict({
    id: 'conflict-attachment-pain',
    topic: 'Attachment and pain',
    affectedTargetIds: ['body-and-nervous-system'],
    positionA: 'DeepSeek: found evidence linking attachment anxiety to pain catastrophising and higher reported pain intensity.',
    positionB: 'Qwen: found no studies directly testing adult attachment as a predictor of pain perception or chronic pain.',
    conservativeResolution: 'Keep pain as an unresolved research gap and needs-verification item. Do not teach an attachment-pain link; at most note the absence of direct evidence.',
    relatedGapIds: ['gap-attachment-pain'],
    relatedSourceIds: ['meredith-2006'],
  }),
  conflict({
    id: 'conflict-partner-support-generalisation',
    topic: 'Partner support and physiology',
    affectedTargetIds: ['body-and-nervous-system', 'receiving-care'],
    positionA: 'DeepSeek: avoidant individuals show blunted or negative physiological responses to partner support and may reject it.',
    positionB: 'Qwen: the direct experimental evidence is narrow; avoidant attachment did NOT moderate the support-recovery association, while highly anxious women benefited less.',
    conservativeResolution: 'Do not generalise that avoidants reject support physiologically. Preserve only the specific supported findings (anxious individuals may benefit less; avoidance predicted less coregulation in one gazing task).',
    relatedGapIds: ['gap-attachment-partner-support-physiology'],
    relatedSourceIds: ['meuwly-2012', 'helm-2011', 'kent-de-grey-2019'],
  }),
  conflict({
    id: 'conflict-avoidant-substance-pathway',
    topic: 'Avoidant attachment and substance use',
    affectedTargetIds: ['substance-state'],
    positionA: 'DeepSeek: avoidance is linked to solitary drinking and enhancement motives.',
    positionB: 'Qwen: avoidant-attachment pathways to substance use are weaker and inconsistent; at least one study found the hypothesised avoidant association unsupported.',
    conservativeResolution: 'State that avoidant findings are weaker and less consistent than anxious findings, and refuse specific avoidant motive claims until replicated.',
    relatedGapIds: ['gap-avoidant-substance-pathway'],
    relatedSourceIds: ['berry-2021', 'schindler-2019', 'levitt-2015'],
  }),
];

export function getAttachmentSourceConflict(id: string): AttachmentSourceConflict | undefined {
  return ATTACHMENT_SOURCE_CONFLICTS.find((entry) => entry.id === id);
}
