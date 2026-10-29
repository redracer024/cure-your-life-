// DEV-ONLY fixture question banks (§38, §94).
//
// These are NOT production assessments and NOT authored psychology content:
// they are scaffolding fixtures that prove the generic engine, tiering,
// validation, result routing, and snapshot versioning work end to end while
// editorial writes the real banks.
//
// Every prompt starts with `DEV FIXTURE —` so:
//  - any accidental appearance in a production bundle is caught by the leak
//    scan (§89), and
//  - the DEV runner can label itself honestly.
//
// This module is reachable only through the positive `import.meta.env.DEV`
// dynamic import in src/lib/assessments/registry.ts, which Rollup tree-shakes
// from production builds. All items are `status: 'draft'` — the production
// filter (filterProductionQuestions) would drop every one of them anyway.

import type { AssessmentQuestion, AssessmentQuestionBank } from '../../lib/assessments/types';

const likertOptions = [
  { value: '1', label: 'Not at all like me' },
  { value: '2', label: 'Slightly like me' },
  { value: '3', label: 'Somewhat like me' },
  { value: '4', label: 'Mostly like me' },
  { value: '5', label: 'Very much like me' },
];

const fixture = (
  question: Omit<AssessmentQuestion, 'status' | 'responseType' | 'options' | 'sourceNote'> & {
    responseType?: AssessmentQuestion['responseType'];
    options?: AssessmentQuestion['options'];
  },
): AssessmentQuestion => ({
  responseType: 'likert',
  options: likertOptions,
  status: 'draft',
  sourceNote: 'Development fixture — not editorial content.',
  ...question,
});

// ---------------------------------------------------------------------------
// Pattern Profile fixture
// ---------------------------------------------------------------------------

const PATTERN_PROFILE_ITEMS: AssessmentQuestion[] = [
  fixture({
    id: 'fp-pp-01',
    prompt: 'DEV FIXTURE — When plans change, I go along with it rather than say what I would prefer.',
    scoringRefs: [{ targetId: 'pattern-people-pleaser' }, { targetId: 'pattern-self-assertion', direction: -1 }],
    tiers: ['quick', 'deep'],
    contexts: ['under-stress'],
    notApplicableAllowed: true,
  }),
  fixture({
    id: 'fp-pp-02',
    prompt: 'DEV FIXTURE — I soften or add a disclaimer before stating a disagreement.',
    scoringRefs: [{ targetId: 'pattern-people-pleaser' }],
    tiers: ['quick', 'deep'],
    contexts: ['with-others'],
  }),
  fixture({
    id: 'fp-perf-01',
    prompt: 'DEV FIXTURE — I raise my own bar before I let myself start.',
    scoringRefs: [{ targetId: 'pattern-perfectionist' }],
    tiers: ['quick', 'deep'],
    contexts: ['under-stress'],
  }),
  fixture({
    id: 'fp-perf-02',
    prompt: 'DEV FIXTURE — A draft is due today and one paragraph is rough. You…',
    responseType: 'scenario-choice',
    options: [
      { value: 'hold', label: 'Hold it back and keep polishing', scores: [{ targetId: 'pattern-perfectionist', value: 1 }] },
      { value: 'send', label: 'Send it with the rough part noted', scores: [] },
      { value: 'ask', label: 'Ask someone whether it is good enough first', scores: [{ targetId: 'pattern-people-pleaser', value: 0.6 }] },
    ],
    scoringRefs: [],
    tiers: ['quick', 'deep'],
  }),
  fixture({
    id: 'fp-ctrl-01',
    prompt: 'DEV FIXTURE — When a task matters to me, I end up steering how other people do their part.',
    scoringRefs: [{ targetId: 'pattern-over-control' }],
    tiers: ['quick', 'deep'],
    contexts: ['with-others'],
  }),
  fixture({
    id: 'fp-pp-03',
    prompt: 'DEV FIXTURE — I notice I have agreed to something I do not have time for.',
    scoringRefs: [{ targetId: 'pattern-people-pleaser' }],
    tiers: ['quick', 'deep'],
    contexts: ['with-others'],
  }),
  fixture({
    id: 'fp-assert-01',
    prompt: 'DEV FIXTURE — I can say a clear no without adding three reasons.',
    scoringRefs: [{ targetId: 'pattern-self-assertion' }],
    tiers: ['deep'],
  }),
  fixture({
    id: 'fp-perf-03',
    prompt: 'DEV FIXTURE — I delay showing work until it feels finished.',
    scoringRefs: [{ targetId: 'pattern-perfectionist' }],
    tiers: ['deep'],
    contexts: ['under-stress'],
  }),
  fixture({
    id: 'fp-ctrl-02',
    prompt: 'DEV FIXTURE — When a plan feels off, I…',
    responseType: 'multi-select',
    options: [
      { value: 'rewrite', label: 'Rework it myself', scores: [{ targetId: 'pattern-over-control', value: 1 }] },
      { value: 'delegate', label: 'Split it up with other people', scores: [] },
      { value: 'ask', label: 'Ask what others think first', scores: [{ targetId: 'pattern-people-pleaser', value: 0.4 }] },
    ],
    scoringRefs: [],
    tiers: ['deep'],
    notApplicableAllowed: true,
  }),
  fixture({
    id: 'fp-pp-04',
    prompt: 'DEV FIXTURE — I take on extra work to avoid disappointing someone.',
    scoringRefs: [{ targetId: 'pattern-people-pleaser' }],
    tiers: ['deep'],
    contexts: ['under-stress'],
  }),
  fixture({
    id: 'fp-assert-02',
    prompt: 'DEV FIXTURE — I can hold a position after someone pushes back once.',
    scoringRefs: [{ targetId: 'pattern-self-assertion' }, { targetId: 'pattern-people-pleaser', direction: -1 }],
    tiers: ['deep'],
    contexts: ['with-others'],
  }),
];

export const PATTERN_PROFILE_FIXTURE_BANK: AssessmentQuestionBank = {
  version: 'pattern-profile-fixture-v0',
  items: PATTERN_PROFILE_ITEMS,
};

// ---------------------------------------------------------------------------
// Relationship & Conflict fixture
// ---------------------------------------------------------------------------

const RELATIONSHIP_CONFLICT_ITEMS: AssessmentQuestion[] = [
  fixture({
    id: 'rc-appease-01',
    prompt: 'DEV FIXTURE — During disagreement, my first move is to lower the temperature by giving ground.',
    scoringRefs: [{ targetId: 'tendency-appease' }],
    tiers: ['quick', 'deep'],
    contexts: ['with-partner'],
    notApplicableAllowed: true,
  }),
  fixture({
    id: 'rc-express-01',
    prompt: 'DEV FIXTURE — I say what I want from the exchange rather than waiting to be asked.',
    scoringRefs: [{ targetId: 'tendency-express' }, { targetId: 'tendency-appease', direction: -1 }],
    tiers: ['quick', 'deep'],
    contexts: ['with-partner'],
  }),
  fixture({
    id: 'rc-pursuit-01',
    prompt: 'DEV FIXTURE — When something feels off, I bring it up the same day.',
    scoringRefs: [{ targetId: 'tendency-pursue' }],
    tiers: ['quick', 'deep'],
    contexts: ['under-stress'],
  }),
  fixture({
    id: 'rc-withdraw-01',
    prompt: 'DEV FIXTURE — When things get heavy, I step back before I can talk about it.',
    scoringRefs: [{ targetId: 'tendency-withdraw' }, { targetId: 'tendency-pursue', direction: -1 }],
    tiers: ['quick', 'deep'],
    contexts: ['under-stress'],
  }),
  fixture({
    id: 'rc-repair-01',
    prompt: 'DEV FIXTURE — After a rupture, I come back to it even when it is uncomfortable.',
    scoringRefs: [{ targetId: 'tendency-repair' }],
    tiers: ['quick', 'deep'],
  }),
  fixture({
    id: 'rc-safety-01',
    prompt: 'DEV FIXTURE — In the situation you are answering about, I stay quiet because of how the reaction might land.',
    scoringRefs: [{ targetId: 'safety-coercion-overlap' }],
    tiers: ['quick', 'deep'],
    contexts: ['under-stress'],
    notApplicableAllowed: true,
  }),
  fixture({
    id: 'rc-appease-02',
    prompt: 'DEV FIXTURE — A disagreement ends when I decide it is not worth continuing.',
    responseType: 'scenario-choice',
    options: [
      { value: 'drop', label: 'Drop it to keep the evening intact', scores: [{ targetId: 'tendency-appease', value: 1 }] },
      { value: 'name', label: 'Name that it is unresolved and come back to it', scores: [{ targetId: 'tendency-repair', value: 0.8 }] },
      { value: 'defer', label: 'Leave it entirely to them to raise again', scores: [{ targetId: 'tendency-withdraw', value: 0.7 }] },
    ],
    scoringRefs: [],
    tiers: ['deep'],
    contexts: ['with-partner'],
  }),
  fixture({
    id: 'rc-reassure-01',
    prompt: 'DEV FIXTURE — I look for reassurance when a relationship feels uncertain.',
    scoringRefs: [{ targetId: 'tendency-reassurance-seeking' }],
    tiers: ['deep'],
    contexts: ['with-partner'],
  }),
  fixture({
    id: 'rc-express-02',
    prompt: 'DEV FIXTURE — I can ask for something specific instead of hinting.',
    scoringRefs: [{ targetId: 'tendency-express' }],
    tiers: ['deep'],
    contexts: ['with-others'],
  }),
  fixture({
    id: 'rc-safety-02',
    prompt: 'DEV FIXTURE — Choose what fits the situation you are answering about.',
    responseType: 'multi-select',
    options: [
      { value: 'afraid', label: 'I have been afraid of the reaction', scores: [{ targetId: 'safety-coercion-overlap', value: 1 }] },
      { value: 'tense', label: 'It is tense but not frightening', scores: [] },
      { value: 'na', label: 'Not applicable', scores: [] },
    ],
    scoringRefs: [],
    tiers: ['deep'],
    notApplicableAllowed: true,
  }),
  fixture({
    id: 'rc-repair-02',
    prompt: 'DEV FIXTURE — I return to the unfinished conversation rather than waiting for the other person to.',
    scoringRefs: [{ targetId: 'tendency-repair' }, { targetId: 'tendency-withdraw', direction: -1 }],
    tiers: ['deep'],
    contexts: ['under-stress'],
  }),
  fixture({
    id: 'rc-pursuit-02',
    prompt: 'DEV FIXTURE — I keep raising the same point until it gets a real answer.',
    scoringRefs: [{ targetId: 'tendency-pursue' }],
    tiers: ['deep'],
    contexts: ['with-partner'],
  }),
];

export const RELATIONSHIP_CONFLICT_FIXTURE_BANK: AssessmentQuestionBank = {
  version: 'relationship-conflict-fixture-v0',
  items: RELATIONSHIP_CONFLICT_ITEMS,
};
