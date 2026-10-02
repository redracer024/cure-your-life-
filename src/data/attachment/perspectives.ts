import type { AttachmentPerspectiveFrame } from '../../types/attachment';

/**
 * PERSPECTIVE GOVERNANCE — DEVELOPMENT SCAFFOLD.
 *
 * Scientific attachment theory, traditional perspectives, and BodySignal's own
 * symbolic reflections are three different frames. They may sit beside each
 * other and must never be blended into one voice. `separateFromScience` is true
 * for everything except the scientific frame itself.
 */
export const ATTACHMENT_PERSPECTIVE_FRAMES: readonly AttachmentPerspectiveFrame[] = [
  {
    id: 'scientific-attachment',
    kind: 'scientific-attachment',
    label: 'Scientific attachment theory',
    epistemicNote: 'Claims here must trace to Tier 1/2 sources and use claim-strength bands. This is the only frame presented as evidence.',
    separateFromScience: false,
    development: true,
  },
  {
    id: 'buddhist-perspective',
    kind: 'traditional-perspective',
    tradition: 'buddhism',
    label: 'Buddhist perspective',
    epistemicNote: 'Presented faithfully within its own logic. Not evidence about attachment, and not blended with the scientific frame.',
    separateFromScience: true,
    development: true,
  },
  {
    id: 'stoic-perspective',
    kind: 'traditional-perspective',
    tradition: 'stoicism',
    label: 'Stoic perspective',
    epistemicNote: 'Presented faithfully within its own logic. Not evidence about attachment, and not blended with the scientific frame.',
    separateFromScience: true,
    development: true,
  },
  {
    id: 'somatic-perspective',
    kind: 'traditional-perspective',
    tradition: 'somatic',
    label: 'Somatic perspective',
    epistemicNote: 'Body-based framing offered as a lens. Distinct from the scientific frame and never merged with it.',
    separateFromScience: true,
    development: true,
  },
  {
    id: 'chakric-yogic-perspective',
    kind: 'traditional-perspective',
    tradition: 'chakric-yogic',
    label: 'Chakric / yogic perspective',
    epistemicNote: 'Presented within its own tradition. Not a scientific claim and never merged with the scientific frame.',
    separateFromScience: true,
    development: true,
  },
  {
    id: 'symbolic-perspective',
    kind: 'bodysignal-symbolic',
    tradition: 'symbolic',
    label: 'BodySignal symbolic reflection',
    epistemicNote: 'A BodySignal-created reflection lens, clearly labelled as interpretation, never as evidence.',
    separateFromScience: true,
    development: true,
  },
  {
    id: 'mythological-perspective',
    kind: 'bodysignal-symbolic',
    tradition: 'mythology',
    label: 'Mythological reflection',
    epistemicNote: 'A BodySignal-created reflection lens drawn from myth, clearly labelled as interpretation, never as evidence.',
    separateFromScience: true,
    development: true,
  },
];

export function getAttachmentPerspectiveFrame(id: string): AttachmentPerspectiveFrame | undefined {
  return ATTACHMENT_PERSPECTIVE_FRAMES.find((frame) => frame.id === id);
}
