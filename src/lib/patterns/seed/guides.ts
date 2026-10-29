// SEED guides for Pattern Dynamics — SHORT architecture fixtures.
//
// Brutal Guides are explicit satire (provenance 'bodysignal-satire', required
// disclaimer, exaggerated bad advice that is unmistakably not advice). Recovery
// Guides are the counterpart narrative (provenance 'bodysignal-recovery') and
// support the editorial arc stages without requiring all of them.
//
// These two pairs prove the pairing architecture. The full handbook editorial
// import is a later, human-reviewed pipeline.

import type { BrutalGuide, RecoveryGuide } from '../canonicalPattern';

export const SEED_BRUTAL_GUIDES: BrutalGuide[] = [
  {
    id: 'brutal-self-abandoner',
    slug: 'how-to-disappear-politely',
    title: 'How to Disappear Politely',
    subtitle: 'A field guide to abandoning yourself with excellent manners',
    patternIds: ['self-abandoner', 'people-pleaser'],
    sections: [
      {
        id: 'doctrine',
        heading: 'The doctrine',
        epistemicLabel: 'satirical-interpretation',
        paragraphs: ['Rule one: your preferences are rude. Rule two: see rule one.'],
      },
      {
        id: 'daily-practice',
        heading: 'Daily practice (of making it worse)',
        epistemicLabel: 'satirical-interpretation',
        bullets: [
          'Never finish the sentence "I would rather…" — it doesn’t have an ending you’re allowed to use.',
          'When someone asks what you want, say "whatever works for you" until it becomes your entire personality.',
          'Keep a mental ledger of everyone’s needs; lose your own page immediately.',
        ],
      },
      {
        id: 'cost',
        heading: 'The cost, glorified',
        epistemicLabel: 'satirical-interpretation',
        paragraphs: ['Congratulations: you are the easiest person in every room and no one in it has ever met you.'],
      },
    ],
    disclaimer: 'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.',
    contentStatus: 'draft',
    editorialReviewRequired: true,
    provenance: 'bodysignal-satire',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'brutal-avoider',
    slug: 'the-noble-art-of-never-being-reachable',
    title: 'The Noble Art of Never Being Reachable',
    subtitle: 'Because nothing says intimacy like a well-timed hobby',
    patternIds: ['avoider', 'stonewaller'],
    sections: [
      {
        id: 'doctrine',
        heading: 'The doctrine',
        epistemicLabel: 'satirical-interpretation',
        paragraphs: ['Closeness is a doorbell. You are a cat. You know what to do.'],
      },
      {
        id: 'daily-practice',
        heading: 'Daily practice (of making it worse)',
        epistemicLabel: 'satirical-interpretation',
        bullets: [
          'Start a new project the evening your relationship asks a real question.',
          'Answer "how are you" with the weather forecast.',
          'Treat every honest conversation like a subscription you can cancel.',
        ],
      },
      {
        id: 'cost',
        heading: 'The cost, glorified',
        epistemicLabel: 'satirical-interpretation',
        paragraphs: ['You have achieved perfect safety: nothing gets in, and nothing — notably you — gets out.'],
      },
    ],
    disclaimer: 'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.',
    contentStatus: 'draft',
    editorialReviewRequired: true,
    provenance: 'bodysignal-satire',
    version: 'seed-1',
    published: true,
  },
];

export const SEED_RECOVERY_GUIDES: RecoveryGuide[] = [
  {
    id: 'recovery-self-abandoner',
    slug: 'coming-back-to-yourself',
    title: 'Coming Back to Yourself',
    subtitle: 'The un-polite version: taking up a little room',
    patternIds: ['self-abandoner', 'people-pleaser'],
    animalId: 'animal-chameleon',
    coreTheme: 'Taking up a little room without needing permission to exist',
    sections: [
      {
        id: 'recognition',
        heading: 'Recognition',
        arcStage: 'recognition',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['It starts with catching one dropped preference — a restaurant, an evening, a "no" you swallowed.'],
      },
      {
        id: 'small-step',
        heading: 'Small step',
        arcStage: 'small-step',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['State one preference out loud per day, sized so small it almost cannot fail.'],
      },
      {
        id: 'setback',
        heading: 'Setback',
        arcStage: 'setback',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['Some days the old reflex wins. That is the pattern being old, not you failing.'],
      },
      {
        id: 'new-normal',
        heading: 'New normal',
        arcStage: 'new-normal',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['Over time, having preferences stops feeling like a request and starts feeling like a fact.'],
      },
    ],
    relatedPracticeIds: ['practice-repair-without-self-erasure', 'practice-what-is-my-boundary'],
    relatedToolIds: ['journal', 'event-reflection'],
    contentStatus: 'draft',
    editorialReviewRequired: true,
    provenance: 'bodysignal-recovery',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'recovery-avoider',
    slug: 'staying-within-reach',
    title: 'Staying Within Reach',
    subtitle: 'Less exit, more arrival',
    patternIds: ['avoider', 'stonewaller'],
    animalId: 'animal-hedgehog',
    coreTheme: 'Staying in the room at your own pace, without vanishing',
    sections: [
      {
        id: 'recognition',
        heading: 'Recognition',
        arcStage: 'recognition',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['Notice the exact moment you start organizing your exit — the yawn, the subject change, the sudden errand.'],
      },
      {
        id: 'small-step',
        heading: 'Small step',
        arcStage: 'small-step',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['Trade one silent departure for one named need: "I need twenty minutes, and I’m coming back."'],
      },
      {
        id: 'setback',
        heading: 'Setback',
        arcStage: 'setback',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['You will still disappear sometimes. The return is the practice, not the proof of failure.'],
      },
      {
        id: 'loosening',
        heading: 'Loosening',
        arcStage: 'loosening',
        epistemicLabel: 'recovery-narrative',
        paragraphs: ['Closeness starts to register as tolerable before it registers as good. That is normal.'],
      },
    ],
    relatedPracticeIds: ['practice-ask-for-space-clearly', 'practice-break-without-disappearing', 'practice-step-back-without-vanishing'],
    relatedToolIds: ['guided-practices', 'relationship-timeline'],
    contentStatus: 'draft',
    editorialReviewRequired: true,
    provenance: 'bodysignal-recovery',
    version: 'seed-1',
    published: true,
  },
];
