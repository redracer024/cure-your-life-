// Genre browsing projection — production-safe handbook-genre navigation.
//
// The editorial production plan (`content-import/pattern-library/
// handbook-production-plan.ts`) defines eleven genres: nine content genres
// (orders 1–9) plus Relationship Dynamics (an interaction-level category that
// is explicitly NOT person-pattern canonicals) and Sensitive Title Review
// (a taxonomy ruling list, not browsable content). This module projects ONLY
// the nine content genres into a runtime-safe shape: genre id, title,
// description, and the ordered canonical pattern ids from the plan's refs.
//
// PRODUCTION SAFETY
// The plan module is editorial planning data and must never enter the
// production bundle, so this file mirrors its nine content genres by hand
// instead of importing it. Drift is caught mechanically: tests assert every
// projected genre matches the plan's id/title/description and that every
// `canonical` ref target appears here exactly once per genre — a plan edit
// without a matching projection edit fails the suite, and nothing is
// invented to fill a gap.
//
// VISIBILITY
// Genres name patterns; they publish nothing. Callers filter to published
// patterns in production and show everything in DEV, exactly like the
// family views. A genre that names only unpublished patterns renders its
// honest empty state in production rather than a padded one.

export interface BrowseGenre {
  /** Stable genre id from the production plan (e.g. 'distance-withdrawal'). */
  genreId: string;
  genreTitle: string;
  genreDescription: string;
  /** 1-based editorial production order from the plan. */
  order: number;
  /** Canonical pattern ids, in the plan's priority order. */
  patternIds: string[];
}

export const BROWSE_GENRES: readonly BrowseGenre[] = [
  {
    genreId: 'distance-withdrawal',
    genreTitle: 'Distance / Withdrawal',
    genreDescription: 'Patterns that create space, go quiet, or leave the room — the current primary production genre.',
    order: 1,
    patternIds: [
      'avoider',
      'invisible-one',
      'the-self-silencer',
      'the-withdrawn-one',
      'the-conflict-avoidant',
      'stonewaller',
      'the-chronic-withholder',
      'the-undersharer',
      'the-deflector',
      'commitment-phobe',
      'the-chronic-escapist',
      'the-avoidant-anxious-pendulum',
    ],
  },
  {
    genreId: 'caretaking-approval',
    genreTitle: 'Caretaking / Approval',
    genreDescription: 'Patterns organized around earning safety through service, agreement, or approval.',
    order: 2,
    patternIds: [
      'people-pleaser',
      'martyr',
      'over-responsible-one',
      'the-compulsive-caretaker',
      'the-enabler',
      'the-white-knight',
      'the-boundary-less-one',
      'overloaded-one',
      'self-abandoner',
      'approval-seeker',
      'the-chronic-apologizer',
      'chronic-rescuer',
      'serial-fixer',
      'the-chronic-rescuer-of-strays',
    ],
  },
  {
    genreId: 'pursuit-reassurance',
    genreTitle: 'Pursuit / Reassurance',
    genreDescription: 'Patterns that move toward others for regulation — contact, checking, reassurance.',
    order: 3,
    patternIds: [
      'anxious-clinger',
      'the-unheld-one',
      'approval-seeker',
      'chronic-comparer',
      'the-jealous-one',
      'the-envious-one',
      'the-resentful-one',
      'emotional-flooder',
      'fearful-avoidant',
      'the-avoidant-anxious-pendulum',
    ],
  },
  {
    genreId: 'anger-defense-control',
    genreTitle: 'Anger / Defense / Control',
    genreDescription: 'Patterns that use anger, defense, or control to prevent vulnerability or regain power.',
    order: 4,
    patternIds: [
      'the-angry-one',
      'the-defensive-one',
      'the-passive-aggressive-one',
      'im-not-angry-one',
      'controller',
      'hypervigilant-one',
      'guilt-tripper',
      'persecutor',
      'self-righteous-one',
      'the-chronic-interrupter',
      'the-over-explainer',
      'negative-nelly',
      'cynic',
      'the-resentful-one',
    ],
  },
  {
    genreId: 'shame-performance',
    genreTitle: 'Shame / Performance',
    genreDescription: 'Patterns organized around shame management and performed selves.',
    order: 5,
    patternIds: [
      'perfectionist',
      'shame-bearer',
      'chronic-comparer',
      'approval-seeker',
      'self-abandoner',
      'the-performer',
      'the-mask',
    ],
  },
  {
    genreId: 'escape-regulation',
    genreTitle: 'Escape / Regulation',
    genreDescription: 'Patterns that regulate state through escape, avoidance of feeling, or behavioral extremes.',
    order: 6,
    patternIds: [
      'the-workaholic',
      'chronic-procrastinator',
      'chronic-binger',
      'the-chronic-escapist',
      'the-doom-spiraler',
      'the-restrictor',
      'the-over-exerciser',
      'the-saboteur',
      'self-saboteur',
      'emotional-flooder',
      'the-chronic-insomniac',
    ],
  },
  {
    genreId: 'identity-visibility',
    genreTitle: 'Identity / Visibility',
    genreDescription: 'Patterns about taking up space, being seen, and keeping a self present.',
    order: 7,
    patternIds: [
      'invisible-one',
      'self-abandoner',
      'approval-seeker',
      'chronic-comparer',
      'the-naive-one',
      'the-fantasy-prone-one',
      'the-mask',
      'the-performer',
    ],
  },
  {
    genreId: 'meta-intellectualization',
    genreTitle: 'Meta / Intellectualization',
    genreDescription: 'Patterns that manage experience through analysis, abstraction, or meta-commentary.',
    order: 8,
    patternIds: [
      'intellectualizer',
      'the-handbook-collector',
      'the-handbook-writer',
      'the-over-explainer',
      'the-doom-spiraler',
      'the-pollyanna',
      'the-spiritual-bypasser',
      'the-naive-one',
      'the-fantasy-prone-one',
    ],
  },
  {
    genreId: 'dating-commitment',
    genreTitle: 'Dating / Commitment',
    genreDescription: 'Patterns that show up specifically in dating, exclusivity, and commitment decisions.',
    order: 9,
    patternIds: [
      'commitment-phobe',
      'fearful-avoidant',
      'chronic-dater',
      'serial-monogamist',
      'chaotic-one',
      'the-avoidant-anxious-pendulum',
    ],
  },
];

export function getBrowseGenre(genreId: string): BrowseGenre | null {
  return BROWSE_GENRES.find((genre) => genre.genreId === genreId) ?? null;
}

/**
 * Every genre that names this pattern (many-to-many membership is the norm —
 * one pattern can belong to several genres without being duplicated).
 */
export function genresForPattern(patternId: string): BrowseGenre[] {
  return BROWSE_GENRES.filter((genre) => genre.patternIds.includes(patternId));
}

/** Every pattern id named by at least one genre. */
export function genrePatternIds(): string[] {
  return [...new Set(BROWSE_GENRES.flatMap((genre) => genre.patternIds))].sort();
}
