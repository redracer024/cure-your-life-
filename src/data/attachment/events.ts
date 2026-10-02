import type {
  AttachmentEvent,
  AttachmentEventStage,
  AttachmentEventStageId,
  AttachmentEventStrategy,
  AttachmentRepairOutcome,
  AttachmentSecurityShift,
  AttachmentSupportFit,
  AttachmentSupportReception,
} from '../../types/attachment';
import { DEVELOPMENT_TAG } from './common';

/**
 * EVENT MODEL, NOT DIAGNOSIS.
 *
 * The event structure traces a possible sequence from trigger to longer-term
 * learning. It exists so a person can slow an incident down and see its shape.
 * Nothing here classifies the person, and any value may be left null or marked
 * unclear. Final content and any guided flow are authored separately.
 */

export const ATTACHMENT_EVENT_STAGE_LABELS: Record<AttachmentEventStageId, string> = {
  trigger: 'Trigger',
  'perceived-threat': 'Perceived attachment threat',
  'body-arousal-cues': 'Body / arousal cues',
  'working-model-prediction': 'Working-model prediction',
  strategy: 'Strategy',
  'bid-action': 'Bid / action',
  'partner-response': 'Partner response',
  'support-fit': 'Support fit',
  'support-reception': 'Support reception',
  'state-security-change': 'State / security change',
  'repair-reengagement': 'Repair / re-engagement',
  'longer-term-learning': 'Longer-term learning',
};

export const ATTACHMENT_EVENT_STAGE_ORDER: readonly AttachmentEventStageId[] = [
  'trigger',
  'perceived-threat',
  'body-arousal-cues',
  'working-model-prediction',
  'strategy',
  'bid-action',
  'partner-response',
  'support-fit',
  'support-reception',
  'state-security-change',
  'repair-reengagement',
  'longer-term-learning',
];

/** An all-empty event, useful for a guided entry shell. */
export function createEmptyAttachmentEvent(
  id: string,
  nowIso: string = new Date().toISOString(),
): AttachmentEvent {
  const stage = <T,>(stageId: AttachmentEventStageId): AttachmentEventStage<T> => ({
    id: stageId,
    label: ATTACHMENT_EVENT_STAGE_LABELS[stageId],
    value: null,
  });
  return {
    id,
    createdAt: nowIso,
    updatedAt: nowIso,
    contextIds: [],
    stages: {
      trigger: stage<string>('trigger'),
      perceivedThreat: stage<string>('perceived-threat'),
      bodyArousalCues: stage<string[]>('body-arousal-cues'),
      workingModelPrediction: stage<string>('working-model-prediction'),
      strategy: stage<AttachmentEventStrategy>('strategy'),
      bidAction: stage<string>('bid-action'),
      partnerResponse: stage<string>('partner-response'),
      supportFit: stage<AttachmentSupportFit>('support-fit'),
      supportReception: stage<AttachmentSupportReception>('support-reception'),
      stateSecurityChange: stage<AttachmentSecurityShift>('state-security-change'),
      repairReengagement: stage<AttachmentRepairOutcome>('repair-reengagement'),
      longerTermLearning: stage<string>('longer-term-learning'),
    },
    confidence: 'low',
    development: true,
  };
}

/** A single fully-populated example used by the UI shell and contract tests. */
export const ATTACHMENT_EVENT_EXAMPLE: AttachmentEvent = {
  id: 'example-event',
  createdAt: '1970-01-01T00:00:00.000Z',
  updatedAt: '1970-01-01T00:00:00.000Z',
  contextIds: ['ordinary-separation'],
  stages: {
    trigger: { id: 'trigger', label: ATTACHMENT_EVENT_STAGE_LABELS.trigger, value: `${DEVELOPMENT_TAG} A partner was slower than usual to reply.` },
    perceivedThreat: { id: 'perceived-threat', label: ATTACHMENT_EVENT_STAGE_LABELS['perceived-threat'], value: `${DEVELOPMENT_TAG} A possible reading: something is wrong between us.` },
    bodyArousalCues: { id: 'body-arousal-cues', label: ATTACHMENT_EVENT_STAGE_LABELS['body-arousal-cues'], value: [`${DEVELOPMENT_TAG} chest tightness`, `${DEVELOPMENT_TAG} restlessness`] },
    workingModelPrediction: { id: 'working-model-prediction', label: ATTACHMENT_EVENT_STAGE_LABELS['working-model-prediction'], value: `${DEVELOPMENT_TAG} A possible prediction: I will be left.` },
    strategy: { id: 'strategy', label: ATTACHMENT_EVENT_STAGE_LABELS.strategy, value: 'hyperactivation' },
    bidAction: { id: 'bid-action', label: ATTACHMENT_EVENT_STAGE_LABELS['bid-action'], value: `${DEVELOPMENT_TAG} Sending several messages in a row.` },
    partnerResponse: { id: 'partner-response', label: ATTACHMENT_EVENT_STAGE_LABELS['partner-response'], value: `${DEVELOPMENT_TAG} A short reply, later than before.` },
    supportFit: { id: 'support-fit', label: ATTACHMENT_EVENT_STAGE_LABELS['support-fit'], value: 'unclear' },
    supportReception: { id: 'support-reception', label: ATTACHMENT_EVENT_STAGE_LABELS['support-reception'], value: 'partially-received' },
    stateSecurityChange: { id: 'state-security-change', label: ATTACHMENT_EVENT_STAGE_LABELS['state-security-change'], value: 'no-change' },
    repairReengagement: { id: 'repair-reengagement', label: ATTACHMENT_EVENT_STAGE_LABELS['repair-reengagement'], value: 'not-attempted' },
    longerTermLearning: { id: 'longer-term-learning', label: ATTACHMENT_EVENT_STAGE_LABELS['longer-term-learning'], value: `${DEVELOPMENT_TAG} Noticing the gap between the prediction and what happened.` },
  },
  confidence: 'low',
  development: true,
};
