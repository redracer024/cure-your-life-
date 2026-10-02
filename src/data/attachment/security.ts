import type { AttachmentSecurityCapacityDefinition, AttachmentSecurityCapacityId } from '../../types/attachment';

/**
 * SECURITY CAPACITY DOMAINS — DEVELOPMENT SCAFFOLD.
 *
 * Security is modelled as capacities that can be practised and built, not as
 * merely the absence of anxiety and avoidance. These nine domains are candidate
 * dimensions for future authored items; none of them is a validated scale and
 * there is no clinical threshold anywhere. Final questionnaire wording is
 * authored separately.
 */
export const ATTACHMENT_SECURITY_CAPACITIES: readonly AttachmentSecurityCapacityDefinition[] = [
  {
    id: 'direct-support-seeking',
    label: 'Direct support seeking',
    description: 'Asking clearly for support rather than hinting, testing, or waiting to be noticed.',
    development: true,
  },
  {
    id: 'receiving-care',
    label: 'Receiving care',
    description: 'Letting support land without deflecting it, minimising it, or treating it as a debt.',
    development: true,
  },
  {
    id: 'tolerating-ordinary-separateness',
    label: 'Tolerating ordinary separateness',
    description: 'Staying settled through routine distance that is not a threat.',
    development: true,
  },
  {
    id: 'autonomy-with-connection',
    label: 'Autonomy with connection',
    description: 'Keeping a separate self while staying connected, rather than choosing one.',
    development: true,
  },
  {
    id: 'communicated-space',
    label: 'Communicated space',
    description: 'Signalling a pause instead of disappearing into one.',
    development: true,
  },
  {
    id: 're-engagement',
    label: 'Re-engagement',
    description: 'Returning after a pause and picking connection back up.',
    development: true,
  },
  {
    id: 'repair',
    label: 'Repair',
    description: 'Moving toward reconnection after a rupture, including when partly at fault.',
    development: true,
  },
  {
    id: 'flexible-reassurance',
    label: 'Flexible reassurance',
    description: 'Asking for reassurance directly and letting it be enough for now.',
    development: true,
  },
  {
    id: 'responsive-support',
    label: 'Responsive support',
    description: 'Supporting a partner without taking over, controlling, or needing to fix it.',
    development: true,
  },
];

export function getAttachmentSecurityCapacity(
  id: AttachmentSecurityCapacityId,
): AttachmentSecurityCapacityDefinition | undefined {
  return ATTACHMENT_SECURITY_CAPACITIES.find((capacity) => capacity.id === id);
}
