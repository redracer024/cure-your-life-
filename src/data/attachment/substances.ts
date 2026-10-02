import type { AttachmentSubstanceStateDefinition, AttachmentSubstanceStateId } from '../../types/attachment';

/**
 * SUBSTANCE STATE — DEVELOPMENT SCAFFOLD.
 *
 * Behaviour under a substance state must not be read as a person's baseline
 * attachment orientation. These states are modelled independently so a result
 * can say "here is what happened while intoxicated" without implying "here is
 * who you are". `notBaselineOrientation` marks the states where that warning
 * applies.
 */
export const ATTACHMENT_SUBSTANCE_STATES: readonly AttachmentSubstanceStateDefinition[] = [
  {
    id: 'sober-baseline',
    label: 'Sober baseline',
    description: 'No substance involved; the moment reflects ordinary capacity.',
    notBaselineOrientation: false,
    development: true,
  },
  {
    id: 'intoxicated',
    label: 'Intoxicated / high',
    description: 'The reader was under the influence during the moment being described.',
    notBaselineOrientation: true,
    development: true,
  },
  {
    id: 'withdrawal-comedown',
    label: 'Withdrawal / comedown',
    description: 'A dysphoric rebound state that can look like relational withdrawal.',
    notBaselineOrientation: true,
    development: true,
  },
  {
    id: 'early-recovery',
    label: 'Early recovery',
    description: 'An early period of change where capacity and mood can shift widely.',
    notBaselineOrientation: true,
    development: true,
  },
  {
    id: 'partner-intoxicated',
    label: 'Partner intoxicated',
    description: 'The other person was under the influence; their behaviour may reflect state, not disposition.',
    notBaselineOrientation: true,
    development: true,
  },
  {
    id: 'both-intoxicated',
    label: 'Both intoxicated',
    description: 'Both parties were under the influence; the interaction is a state, not a baseline.',
    notBaselineOrientation: true,
    development: true,
  },
  {
    id: 'unknown',
    label: 'Not sure',
    description: 'Substance involvement is unclear, so a baseline reading is premature.',
    notBaselineOrientation: false,
    development: true,
  },
];

export function getAttachmentSubstanceState(
  id: AttachmentSubstanceStateId,
): AttachmentSubstanceStateDefinition | undefined {
  return ATTACHMENT_SUBSTANCE_STATES.find((state) => state.id === id);
}
