import type {
  AttachmentSecurityCompositeDefinition,
  AttachmentSecurityCompositeId,
} from '../../types/attachment';

/**
 * BODYSIGNAL-CREATED security composites — DEVELOPMENT SCAFFOLD.
 *
 * The nine capacities are precise but fragmenting if all nine are surfaced. These
 * three groupings let a result show a comprehensible picture while the nine
 * domains remain scored underneath. They are BodySignal-created composites, NOT
 * validated subscales, and must always be labelled as such.
 */
export const ATTACHMENT_SECURITY_COMPOSITES: readonly AttachmentSecurityCompositeDefinition[] = [
  {
    id: 'support',
    label: 'Support',
    description: 'Asking for, receiving, and giving support without taking over the problem.',
    members: ['direct-support-seeking', 'receiving-care', 'responsive-support'],
    bodysignalCreated: true,
    development: true,
  },
  {
    id: 'autonomy',
    label: 'Autonomy',
    description: 'Staying connected while keeping a separate self and tolerating ordinary distance.',
    members: ['tolerating-ordinary-separateness', 'autonomy-with-connection', 'communicated-space'],
    bodysignalCreated: true,
    development: true,
  },
  {
    id: 'repair',
    label: 'Repair',
    description: 'Returning, repairing, and letting reassurance be enough after friction.',
    members: ['re-engagement', 'repair', 'flexible-reassurance'],
    bodysignalCreated: true,
    development: true,
  },
];

export function getAttachmentSecurityComposite(
  id: AttachmentSecurityCompositeId,
): AttachmentSecurityCompositeDefinition | undefined {
  return ATTACHMENT_SECURITY_COMPOSITES.find((composite) => composite.id === id);
}
