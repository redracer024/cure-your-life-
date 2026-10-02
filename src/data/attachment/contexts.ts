import type { AttachmentContextDefinition, AttachmentStateContextId } from '../../types/attachment';

/**
 * Context is modelled separately from attachment orientation. Behaviour alone
 * must never decide an attachment reading: a hostile, coercive, intoxicated, or
 * acutely-stressed context can fully explain a reaction without any attachment
 * pattern being involved.
 *
 * `mayExplainBehaviourWithoutAttachment` is intentionally true for contexts
 * where an attachment interpretation would be premature.
 */
export const ATTACHMENT_CONTEXTS: readonly AttachmentContextDefinition[] = [
  {
    id: 'calm-safe',
    label: 'Calm, safe interaction',
    category: 'relational',
    description: 'The relationship feels steady and there is no active threat.',
    mayExplainBehaviourWithoutAttachment: false,
  },
  {
    id: 'ordinary-separation',
    label: 'Ordinary separation',
    category: 'relational',
    description: 'Routine distance such as a trip, a busy period, or time apart.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'relationship-instability',
    label: 'Actual relationship instability',
    category: 'relational',
    description: 'Repeated unreliability, mixed signals, or real uncertainty about the relationship.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'betrayal',
    label: 'Betrayal',
    category: 'relational',
    description: 'A real breach of trust rather than an anticipated one.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'hostility-yelling',
    label: 'Hostility or yelling',
    category: 'relational',
    description: 'A context of aggression or intimidation.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'repeated-interruption',
    label: 'Repeated interruption',
    category: 'relational',
    description: 'Being consistently cut off, overridden, or not heard.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'coercion-threat',
    label: 'Coercion or threat',
    category: 'relational',
    description: 'Pressure, control, or threat that makes distancing a protective act.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'intoxication',
    label: 'Intoxication (unspecified)',
    category: 'substance',
    substanceState: 'unknown',
    description: 'Substance effects present, party not specified.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'withdrawal-comedown',
    label: 'Withdrawal or comedown',
    category: 'substance',
    substanceState: 'withdrawal-comedown',
    description: 'A dysphoric rebound state that can look like relational withdrawal.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'user-intoxicated',
    label: 'I was intoxicated',
    category: 'substance',
    substanceState: 'intoxicated',
    description: 'The reader’s own state was altered.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'partner-intoxicated',
    label: 'They were intoxicated',
    category: 'substance',
    substanceState: 'partner-intoxicated',
    description: 'The other person’s state was altered.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'both-intoxicated',
    label: 'We were both intoxicated',
    category: 'substance',
    substanceState: 'both-intoxicated',
    description: 'Both parties’ states were altered.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'fatigue',
    label: 'Fatigue',
    category: 'state',
    description: 'Exhaustion that lowers capacity for connection.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'overstimulation',
    label: 'Overstimulation',
    category: 'state',
    description: 'Sensory or emotional load that makes distance feel necessary.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'acute-stress',
    label: 'Acute stress',
    category: 'state',
    description: 'Short-term pressure outside the relationship.',
    mayExplainBehaviourWithoutAttachment: true,
  },
  {
    id: 'unclear',
    label: 'Unclear',
    category: 'unknown',
    description: 'Not enough is known to place the reaction in context.',
    mayExplainBehaviourWithoutAttachment: false,
  },
];

export function getAttachmentContext(id: AttachmentStateContextId): AttachmentContextDefinition | undefined {
  return ATTACHMENT_CONTEXTS.find((context) => context.id === id);
}
