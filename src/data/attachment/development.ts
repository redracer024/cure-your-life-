import type { AttachmentDevelopmentInfluence } from '../../types/attachment';

/**
 * DEVELOPMENTAL INFLUENCE, NOT DESTINY — DEVELOPMENT SCAFFOLD.
 *
 * These entries exist to prove the schema can hold developmental content
 * WITHOUT asserting a cause. Every entry is marked `deterministic: false` and
 * explicitly offers "possible contribution" framing alongside later learning,
 * current context, life events, corrective experiences, and relationship-
 * specific change. No entry may read as "adult avoidance means caregiver
 * rejection" or any similar claim.
 */
export const ATTACHMENT_DEVELOPMENT_INFLUENCES: readonly AttachmentDevelopmentInfluence[] = [
  {
    id: 'early-care-possible-contribution',
    kind: 'possible-developmental-contribution',
    title: `Early care experiences`,
    text: `early experiences may contribute to how predictable closeness feels, without fixing how anyone turns out.`,
    deterministic: false,
    development: true,
  },
  {
    id: 'later-learning',
    kind: 'later-relational-learning',
    title: `Learning later in life`,
    text: `patterns can shift through new relationships and repeated experiences at any age.`,
    deterministic: false,
    development: true,
  },
  {
    id: 'current-context',
    kind: 'current-context',
    title: `Current context`,
    text: `what is happening now can matter as much as anything from the past.`,
    deterministic: false,
    development: true,
  },
  {
    id: 'major-life-event',
    kind: 'major-life-event',
    title: `Major life events`,
    text: `loss, moves, illness, or crisis can change how closeness feels for a while or for good.`,
    deterministic: false,
    development: true,
  },
  {
    id: 'corrective-experience',
    kind: 'corrective-experience',
    title: `Corrective experiences`,
    text: `an experience of being met reliably can change what someone expects next time.`,
    deterministic: false,
    development: true,
  },
  {
    id: 'relationship-specific-change',
    kind: 'relationship-specific-change',
    title: `Change within one relationship`,
    text: `the same person can feel different across relationships, and a single relationship can change over time.`,
    deterministic: false,
    development: true,
  },
];

export function getAttachmentDevelopmentInfluence(id: string): AttachmentDevelopmentInfluence | undefined {
  return ATTACHMENT_DEVELOPMENT_INFLUENCES.find((entry) => entry.id === id);
}
