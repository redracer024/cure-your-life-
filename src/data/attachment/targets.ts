import type { AttachmentRelationshipTargetId } from '../../types/attachment';

/**
 * RELATIONSHIP TARGETS — DEVELOPMENT SCAFFOLD.
 *
 * A result must be able to say which relationship it is about, so "how I am in
 * relationships generally" is never silently merged with "how I am with this
 * person". Romantic partnership is the first primary use case, but the list is
 * deliberately not limited to it and the type system makes adding more cheap.
 */
export interface AttachmentRelationshipTargetOption {
  id: AttachmentRelationshipTargetId;
  label: string;
  /** True when this option measures no single relationship. */
  general: boolean;
}

export const ATTACHMENT_RELATIONSHIP_TARGETS: readonly AttachmentRelationshipTargetOption[] = [
  { id: 'general', label: 'Relationships in general', general: true },
  { id: 'current-romantic-partner', label: 'My current romantic partner', general: false },
  { id: 'recent-romantic-partner', label: 'A recent romantic partner', general: false },
  { id: 'parent', label: 'A parent', general: false },
  { id: 'friend', label: 'A close friend', general: false },
  { id: 'other-close-relationship', label: 'Another close relationship', general: false },
];

export function getAttachmentRelationshipTargetOption(
  id: AttachmentRelationshipTargetId,
): AttachmentRelationshipTargetOption | undefined {
  return ATTACHMENT_RELATIONSHIP_TARGETS.find((target) => target.id === id);
}
