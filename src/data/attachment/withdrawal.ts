import type { AttachmentSpaceSignal } from '../../types/attachment';

/**
 * SPACE / WITHDRAWAL — DEVELOPMENT SCAFFOLD.
 *
 * This is the structural counterweight to "taking space = avoidant attachment".
 * A communicated, purposeful, non-punitive pause that ends in re-engagement is
 * not the same thing as repeated unannounced exits or punitive withdrawal — and
 * neither one is labelled healthy or unhealthy here. The examples below hold
 * the ingredients apart so a later, contextual reading is possible.
 *
 * No specific return-time rule is treated as a validated universal script; the
 * data records whether a return was discussed and whether it happened.
 */
export const ATTACHMENT_SPACE_NOTICE =
  'This records the shape of a pause, not a verdict about it. Whether space is regulating or disengaging depends on context, and taking space is never automatically an avoidance pattern.';

export const ATTACHMENT_SPACE_SIGNALS: readonly AttachmentSpaceSignal[] = [
  {
    id: 'space-example-communicated',
    createdAt: '1970-01-01T00:00:00.000Z',
    contextIds: ['overstimulation', 'acute-stress'],
    purpose: 'regulate-overload',
    communicated: true,
    returnIntended: true,
    returnTimeDiscussed: true,
    returned: true,
    renegotiatedReturn: false,
    punitiveIntent: false,
    partnerPerceivedAbandonment: false,
    userPerceivedThreat: false,
    hostileContext: false,
    intoxicatingContext: false,
    recurringPattern: false,
    interpretation: null,
    development: true,
  },
  {
    id: 'space-example-repeated-exit',
    createdAt: '1970-01-01T00:00:00.000Z',
    contextIds: ['relationship-instability'],
    purpose: 'unreflective-exit',
    communicated: false,
    returnIntended: null,
    returnTimeDiscussed: false,
    returned: false,
    renegotiatedReturn: false,
    punitiveIntent: null,
    partnerPerceivedAbandonment: true,
    userPerceivedThreat: null,
    hostileContext: false,
    intoxicatingContext: false,
    recurringPattern: true,
    interpretation: null,
    development: true,
  },
] as const;

export function getAttachmentSpaceSignal(id: string): AttachmentSpaceSignal | undefined {
  return ATTACHMENT_SPACE_SIGNALS.find((signal) => signal.id === id);
}
