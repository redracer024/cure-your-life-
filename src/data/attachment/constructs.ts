import type { AttachmentConstruct } from '../../types/attachment';
import { ATTACHMENT_DEVELOPMENT_NOTICE, DEVELOPMENT_TAG } from './common';

/**
 * DEVELOPMENT CONSTRUCTS ONLY.
 *
 * These exist to prove the content schema and render the UI shell. They are not
 * researched Attachment Dynamics content and must not be read as guidance. Every
 * claim is marked `bodysignal-interpretation` with a conservative evidence band
 * and no fabricated sources. Researched constructs replace these wholesale.
 *
 * CROSS-LINK RULE: attachment constructs link to Patterns only with guarded
 * relations ('related' | 'commonly-overlapping' | 'conceptually-distinct' |
 * 'possible-interaction'). There is no relation that equates or causally links
 * a Pattern to an attachment tendency.
 */
export const ATTACHMENT_CONSTRUCTS: readonly AttachmentConstruct[] = [
  {
    id: 'closeness-seeking-leaning',
    name: 'Closeness-seeking leaning',
    shortDescription: 'A working construct for the higher-anxiety end of the anxiety dimension.',
    focus: ['anxiety'],
    sections: [
      {
        id: 'overview',
        title: 'Overview',
        summary: ATTACHMENT_DEVELOPMENT_NOTICE,
        claims: [
          {
            id: 'cs-ov-1',
            text: `${DEVELOPMENT_TAG} Placeholder describing heightened attention to closeness, availability, and signs of distance.`,
            origin: 'bodysignal-interpretation',
            evidence: 'emerging',
            sourceIds: [],
            caution: 'Illustrative structure only; not researched content.',
          },
        ],
      },
      {
        id: 'reassurance',
        title: 'Reassurance',
        claims: [
          {
            id: 'cs-re-1',
            text: `${DEVELOPMENT_TAG} Placeholder describing reassurance-seeking as one possible response to uncertainty, never as a fixed trait.`,
            origin: 'bodysignal-interpretation',
            evidence: 'emerging',
            sourceIds: [],
          },
        ],
      },
    ],
    perspectives: [
      {
        id: 'relational-system',
        label: 'Relational-system lens',
        question: 'What is the loop between two people, rather than one person’s flaw?',
        content: `${DEVELOPMENT_TAG} Placeholder perspective text.`,
        reflection: `${DEVELOPMENT_TAG} What does the loop look like from outside the moment?`,
      },
      {
        id: 'body-nervous-system',
        label: 'Body & nervous-system lens',
        question: 'What does closeness or distance feel like in the body?',
        content: `${DEVELOPMENT_TAG} Placeholder perspective text.`,
        reflection: `${DEVELOPMENT_TAG} Where do you notice it first?`,
      },
    ],
    exercises: [
      {
        id: 'cs-ex-1',
        title: `${DEVELOPMENT_TAG} Name the bid`,
        summary: 'Placeholder exercise scaffolding for a proposed reflection practice.',
      },
    ],
    reflectionPrompts: [
      { id: 'cs-rp-1', prompt: `${DEVELOPMENT_TAG} What am I reaching for in this moment?` },
      { id: 'cs-rp-2', prompt: `${DEVELOPMENT_TAG} What would clarity, rather than reassurance, look like here?` },
    ],
    relatedPatterns: [
      {
        patternId: 'entangled-one',
        relation: 'commonly-overlapping',
        note: 'May share themes; this is a possible overlap to explore, not an equivalence or a cause.',
      },
      {
        patternId: 'over-responsible-one',
        relation: 'related',
        note: 'Both can involve attention to others’ states. Distinct constructs that may co-occur.',
      },
    ],
    relatedConstructs: [
      {
        constructId: 'self-reliant-leaning',
        relation: 'possible-interaction',
        note: 'Opposite-dimension scaffolding used to render pairing structure.',
      },
    ],
    cautions: [
      'Higher anxiety is not a defect, a diagnosis, or a fixed type.',
      'Context can fully explain a reaction; do not read attachment into a hostile or unsafe situation.',
    ],
    development: true,
  },
  {
    id: 'self-reliant-leaning',
    name: 'Self-reliant leaning',
    shortDescription: 'A working construct for the higher-avoidance end of the avoidance dimension.',
    focus: ['avoidance'],
    sections: [
      {
        id: 'overview',
        title: 'Overview',
        summary: ATTACHMENT_DEVELOPMENT_NOTICE,
        claims: [
          {
            id: 'sr-ov-1',
            text: `${DEVELOPMENT_TAG} Placeholder describing self-reliance and distance as one possible response to uncertainty, never as coldness or a fixed trait.`,
            origin: 'bodysignal-interpretation',
            evidence: 'emerging',
            sourceIds: [],
            caution: 'Illustrative structure only; not researched content.',
          },
        ],
      },
      {
        id: 'space-and-independence',
        title: 'Space & Independence',
        claims: [
          {
            id: 'sr-sp-1',
            text: `${DEVELOPMENT_TAG} Placeholder distinguishing communicated, temporary space from chronic distancing.`,
            origin: 'bodysignal-interpretation',
            evidence: 'emerging',
            sourceIds: [],
          },
        ],
      },
    ],
    perspectives: [
      {
        id: 'relational-system',
        label: 'Relational-system lens',
        question: 'What does distance protect, and what does it cost?',
        content: `${DEVELOPMENT_TAG} Placeholder perspective text.`,
        reflection: `${DEVELOPMENT_TAG} When has distance been a reasonable choice?`,
      },
      {
        id: 'somatic-reflective',
        label: 'Somatic-reflective lens',
        question: 'What happens in the body as closeness increases?',
        content: `${DEVELOPMENT_TAG} Placeholder perspective text.`,
        reflection: `${DEVELOPMENT_TAG} What shifts just before you pull back?`,
      },
    ],
    exercises: [
      {
        id: 'sr-ex-1',
        title: `${DEVELOPMENT_TAG} Signal the space`,
        summary: 'Placeholder exercise scaffolding for a proposed reflection practice.',
      },
    ],
    reflectionPrompts: [
      { id: 'sr-rp-1', prompt: `${DEVELOPMENT_TAG} What am I protecting by creating distance?` },
      { id: 'sr-rp-2', prompt: `${DEVELOPMENT_TAG} How could I communicate space instead of disappearing?` },
    ],
    relatedPatterns: [
      {
        patternId: 'avoidant-one',
        relation: 'commonly-overlapping',
        note: 'Their names sound alike but they are conceptually distinct: one is a learned BodySignal Pattern, the other a dimensional attachment tendency. Neither causes the other.',
      },
      {
        patternId: 'controller',
        relation: 'possible-interaction',
        note: 'Distance and control can interact in a relationship, but they are not the same construct.',
      },
      {
        patternId: 'invisible-one',
        relation: 'conceptually-distinct',
        note: 'Kept separate on purpose; do not equate withdrawal with feeling unseen.',
      },
    ],
    relatedConstructs: [
      {
        constructId: 'closeness-seeking-leaning',
        relation: 'possible-interaction',
        note: 'Opposite-dimension scaffolding used to render pairing structure.',
      },
    ],
    cautions: [
      'Higher avoidance is not coldness, a diagnosis, or a fixed type.',
      'Leaving a hostile or coercive situation is a reasonable action, not a pattern.',
    ],
    development: true,
  },
];

export function getAttachmentConstruct(id: string): AttachmentConstruct | undefined {
  return ATTACHMENT_CONSTRUCTS.find((construct) => construct.id === id);
}
