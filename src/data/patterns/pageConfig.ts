// Shared pattern page — per-pattern configuration, keyed by CANONICAL pattern
// id. This is the only place pattern-specific values live; the renderer
// (src/components/patterns/dynamics/SharedPatternPage.tsx) reads everything
// else from the existing Classic, canonical, handbook, media and journal
// sources. Enabling a new pattern is a data entry here, never a new page.
//
// Rules held by this file:
//   - Unknown ids are allowed: a pattern with no entry simply renders the
//     shared page with no hero line, no extra notes, and the resolved
//     catalog content. Nothing here is required for the page to work.
//   - Every string is editorial copy owned by this pattern, not a claim the
//     renderer invents. Absence renders nothing.
//   - No clinical language, no diagnosis, no invented physiology.

export type RelationshipLensContextId = 'partnership' | 'friendships' | 'family' | 'work';

/** One relationship lens's own example, impact, and repair agreement. */
export interface RelationshipLensDetail {
  /** A concrete, everyday illustration of this lens. */
  example: string;
  /** What the pattern does to this relationship. */
  impact: string;
  /** One agreement both people could actually make. */
  repair: string;
}

/** Sections the shared page can be told to omit for a pattern. */
export type SharedSectionId = 'body' | 'clinical' | 'perspectives' | 'visuals';

export interface PatternPageConfig {
  /**
   * The hero strip line. Rendered in the existing symptom-page gold strip,
   * uppercased by the renderer. Absence renders no strip.
   */
  heroLine?: string;
  /** One short context note, placed near the top under the hero. */
  contextNote?: string;
  /** A concise educational note, replacing the generic clinical panel. */
  educationalNote?: string;
  /** Situational triggers — what sets the pattern off in the moment. */
  triggers?: string[];
  /** Developmental origins — where the pattern may have been learned. */
  developmentalOrigins?: string[];
  /** Per-context example / impact / repair copy for the Relationship panels. */
  lensDetails?: Partial<Record<RelationshipLensContextId, RelationshipLensDetail>>;
  /** Sections to omit because this pattern has no substantive content for them. */
  hiddenSections?: SharedSectionId[];
  /**
   * Loop-stage label overrides, keyed by the Classic stage key
   * (origin, belief, trigger, thought, behavior, reward, cost, reinforce).
   * Applied to this pattern only; the Classic record and every other
   * pattern keep their labels.
   */
  loopStageLabels?: Partial<Record<string, string>>;
}

const PATTERN_PAGE_CONFIG: Record<string, PatternPageConfig> = {
  // Chronic Interrupter — fuller test of the shared renderer. Everything
  // structural carries over from the Classic record + canonical wiring;
  // this entry supplies only the per-pattern chrome (hero line, notes).
  // Triggers, developmental origins, and lens details are omitted on
  // purpose: no authored source exists for them, so origins fall back to
  // the Classic where-it-often-starts list and lenses render prose only.
  'the-chronic-interrupter': {
    loopStageLabels: { origin: 'Situation' },
    heroLine: 'FINISHING YOUR SENTENCE BEFORE YOU DO.',
    contextNote:
      'Speech pace, processing, hearing, memory, language, and access differ — no single cause is inferred and none of this assigns one. Where interruption is part of control or punishment, the priority is safety and support, not turn-taking practice.',
    educationalNote:
      'This page describes a conversational pattern, not a diagnosis. Persistent difficulty, exhaustion, or distress deserves appropriate professional assessment; nothing here replaces that.',
  },
  // People-Pleaser — sparse test of the shared renderer. Same minimal
  // mapping: hero line plus notes; everything else resolves from the
  // Classic record, canonical wiring, and the seed/shared handbooks.
  'people-pleaser': {
    heroLine: 'KEEP THEM HAPPY, STAY OKAY.',
    contextNote:
      'Flexibility, tact, and chosen accommodation are healthy — and accommodation can be a reasonable response to real threat. Where coercion, danger, or abuse is present, the priority is safety and concrete support, not becoming more confrontational.',
    educationalNote:
      'This page describes a relational pattern, not a diagnosis. Persistent difficulty, exhaustion, or distress deserves appropriate professional assessment; nothing here replaces that.',
  },
  'chronic-procrastinator': {
    // Same per-pattern override as the Interrupter: the first loop stage
    // reads Situation here. The Classic record keeps Origin; only this
    // pattern's shared page relabels it.
    loopStageLabels: { origin: 'Situation' },
    heroLine: 'READY TO START. ANY DAY NOW.',
    contextNote:
      'Not every delay is procrastination. Missing resources, illness, disability, unclear requirements, competing priorities, and real danger each have their own remedy — support, clarification, honest refusal, or protection.',
    educationalNote:
      'This page describes a behavioral pattern, not a diagnosis. Persistent task difficulty, exhaustion, or distress deserves appropriate professional assessment; nothing here replaces that.',
    triggers: [
      'First contact with the task: not knowing which document goes where, the folder not yet arrived, the process unclear.',
      'A task tied to judgment, where beginning risks doing it badly.',
      'A deadline far enough away to feel like permission.',
      'Someone asking whether you started, before you have an accurate status to give.',
      'A day that is already full of smaller, easier, genuinely useful tasks.',
    ],
    developmentalOrigins: [
      'A long practice of navigating overwhelming tasks with insufficient conditions, until postponement runs ahead of intention.',
      'Tasks framed as monuments early on — “do taxes”, “get healthy” — until starting them feels impossible rather than ordinary.',
      'Environments where beginning badly was costly, so waiting for the right conditions became the safer move.',
      'Imposed or unfair tasks where delay was also resistance — the task may not genuinely be yours.',
      'Or none of these: no single origin covers every delay, and different postponements have different builders.',
    ],
    lensDetails: {
      partnership: {
        example:
          'The taxes were promised for three weeks. Your partner asks on Sunday whether they were done, and you describe the folder you ordered instead of the form you did not open.',
        impact:
          'Your partner learns to ask earlier, follow up, or quietly do it themselves. Trust in your timelines bends, and neither of you can tell whether that is care or resignation.',
        repair:
          'Agree that status updates are answered with the accurate state and one feasible commitment — “I have not started. I can do this section Tuesday” — and that a missed commitment gets revised openly rather than re-promised.',
      },
      friendships: {
        example:
          'You are the friend with the great plan and the flexible arrival time. The trip is discussed, costed, and rescheduled — the booking never happens.',
        impact:
          'The friendship becomes one-sided without anyone being selfish: your friend carries the follow-up, and stops proposing things that require you to act.',
        repair:
          'Agree that plans are confirmed with a time and a part you can actually do — “I can book the first night, tonight” — and that “soon” means a date or it means no.',
      },
      family: {
        example:
          'You are always about to handle the school form, the repair, the call to the insurance company. The household reminds, follows up, and eventually does it.',
        impact:
          'The reminder becomes the relationship. Family members learn that your “I’ll do it” is a mood rather than a plan, and the tension lands on whoever chases.',
        repair:
          'Agree that anything you accept has an owner, a time, and a named first step — and that declining openly is allowed, so nobody has to guess which promises are real.',
      },
      work: {
        example:
          'The report is untouched for two weeks, then finished in one long night before the deadline. You mention the pressure as though it were a method.',
        impact:
          'Colleagues plan around a version of you that is not accurate: unavailable before, reliable at the last minute, and expensive for whoever reviewed late.',
        repair:
          'Agree that blocked work is raised when it blocks — with the bar flying, the actual next action, and what you need — rather than at the point where only urgency can finish it.',
      },
    },
    hiddenSections: ['body', 'clinical'],
  },
};

import { getHeroTagline } from './heroTaglines';

/** Config for one canonical pattern id. Unknown ids get an empty, valid config. */
export function getPatternPageConfig(patternId: string): PatternPageConfig {
  return PATTERN_PAGE_CONFIG[patternId] ?? {};
}

/** All configured pattern ids (used by tests and the editorial preview). */
export function listConfiguredPatternIds(): string[] {
  return Object.keys(PATTERN_PAGE_CONFIG).sort();
}

export function isSharedPageConfigured(patternId: string): boolean {
  return Object.prototype.hasOwnProperty.call(PATTERN_PAGE_CONFIG, patternId);
}

/**
 * Shared-page availability: an explicit config entry OR a canonical hero
 * tagline. The tagline map covers all 77 catalog patterns so every pattern
 * has a page the moment its data lands — patterns without a Classic record
 * yet render the honest minimal page (hero + definition + empty states),
 * never invented content. Publication/preview visibility is unchanged (the
 * Detail's published gate still applies); this only decides WHICH renderer
 * a visible pattern uses.
 */
export function isSharedPageAvailable(patternId: string): boolean {
  return isSharedPageConfigured(patternId) || getHeroTagline(patternId) !== null;
}
