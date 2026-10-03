// Lightweight Home ordering from EXPLICIT profile selections only.
//
// Guarantees:
//  - same tools, different order/prominence only; nothing is ever hidden
//  - no heuristics, no frequency tracking, no inferred emotional state
//  - no profile or empty selections → the exact default Home order
//  - deterministic and explainable: the active ordering and its source are
//    returned so the UI can label it honestly

import type { BodySignalProfile } from './userProfile';

export type HomeToolId =
  | 'check-a-message'
  | 'calm-reset'
  | 'use-a-script'
  | 'speak-to-void'
  | 'journal-what-happened'
  | 'explore-attachment'
  | 'explore-patterns'
  | 'look-up-symptom'
  | 'record-what-im-noticing'
  | 'my-body-signal';

export const HOME_TOOL_ROUTES: Record<HomeToolId, { label: string; kind: 'tab' | 'decoder'; tab?: string }> = {
  'check-a-message': { label: 'Check a message', kind: 'tab', tab: 'messageLab' },
  'calm-reset': { label: 'Calm my body', kind: 'tab', tab: 'guidedPractices' },
  'use-a-script': { label: 'Use a script', kind: 'tab', tab: 'safeScripts' },
  'speak-to-void': { label: 'Speak to the Void', kind: 'tab', tab: 'speakToVoid' },
  'journal-what-happened': { label: 'Journal what happened', kind: 'tab', tab: 'journal' },
  'explore-attachment': { label: 'Explore Attachment', kind: 'tab', tab: 'attachment' },
  'explore-patterns': { label: 'Explore patterns', kind: 'tab', tab: 'patterns' },
  'look-up-symptom': { label: 'Look up a symptom', kind: 'tab', tab: 'dictionary' },
  'record-what-im-noticing': { label: 'Record what I’m noticing', kind: 'tab', tab: 'journal' },
  'my-body-signal': { label: 'My BodySignal', kind: 'tab', tab: 'myBodySignal' },
};

/** Exactly the current default Quick Tools order. No profile → this. */
export const DEFAULT_HOME_ORDER: HomeToolId[] = [
  'check-a-message',
  'calm-reset',
  'use-a-script',
  'speak-to-void',
  'journal-what-happened',
];

/** Every tool that can appear in a personalized order. */
export const PERSONALIZED_TOOL_POOL: HomeToolId[] = [
  'check-a-message',
  'calm-reset',
  'use-a-script',
  'speak-to-void',
  'journal-what-happened',
  'explore-attachment',
  'explore-patterns',
  'look-up-symptom',
  'record-what-im-noticing',
];

const RELATIONSHIP_FIRST_ORDER: HomeToolId[] = [
  'check-a-message',
  'calm-reset',
  'use-a-script',
  'explore-attachment',
  'explore-patterns',
  'speak-to-void',
  'journal-what-happened',
];

const BODY_FIRST_ORDER: HomeToolId[] = [
  'look-up-symptom',
  'explore-patterns',
  'record-what-im-noticing',
  'calm-reset',
  'check-a-message',
  'journal-what-happened',
  'explore-attachment',
];

export type HomeOrderingSource = 'default' | 'relationship-focus' | 'body-focus' | 'combined-focus';

export interface HomeOrderingResult {
  order: HomeToolId[];
  source: HomeOrderingSource;
  /** Human-readable explanation the UI may show verbatim. */
  explanation: string;
}

function isRelationshipSignal(goals: readonly string[], focus: readonly string[]): boolean {
  return (
    goals.includes('understand-relationships') ||
    goals.includes('going-through-something') ||
    focus.includes('relationships') ||
    focus.includes('attachment') ||
    focus.includes('communication')
  );
}

function isBodySignal(goals: readonly string[], focus: readonly string[]): boolean {
  return (
    goals.includes('understand-body') ||
    goals.includes('make-sense-of-symptoms') ||
    focus.includes('body-symptoms') ||
    focus.includes('stress-overwhelm')
  );
}

/**
 * Deterministic, explainable ordering. Explicit CURRENT FOCUS is more
 * immediate than onboarding goals: if the saved focus signals an emphasis, it
 * decides the order. Goals decide only when the focus is silent. If goals
 * themselves signal both emphases, the order is the relationship-first list
 * with remaining body-first tools appended, so both emphases stay visible.
 */
export function resolveHomeOrdering(profile: BodySignalProfile | null | undefined): HomeOrderingResult {
  if (!profile || !profile.preferences.personalizationEnabled) {
    return { order: [...DEFAULT_HOME_ORDER], source: 'default', explanation: 'Default order. Personalization is not active.' };
  }
  const focus = profile.onboarding.currentFocus.filter((entry) => entry !== 'not-sure-yet');
  const goals = profile.onboarding.primaryGoals.filter((goal) => goal !== 'mostly-curious' && goal !== 'something-else');
  if (focus.length === 0 && goals.length === 0) {
    return { order: [...DEFAULT_HOME_ORDER], source: 'default', explanation: 'Default order. You haven’t saved any goals or focus yet.' };
  }

  // Current focus wins: it reflects what matters right now.
  if (isRelationshipSignal([], focus)) {
    return { order: [...RELATIONSHIP_FIRST_ORDER], source: 'relationship-focus', explanation: 'Ordered from your saved relationship focus.' };
  }
  if (isBodySignal([], focus)) {
    return { order: [...BODY_FIRST_ORDER], source: 'body-focus', explanation: 'Ordered from your saved body focus.' };
  }

  const relationship = isRelationshipSignal(goals, []);
  const body = isBodySignal(goals, []);

  if (relationship && body) {
    const merged: HomeToolId[] = [];
    for (const tool of [...RELATIONSHIP_FIRST_ORDER, ...BODY_FIRST_ORDER]) {
      if (!merged.includes(tool)) merged.push(tool);
    }
    return { order: merged, source: 'combined-focus', explanation: 'Ordered from your saved relationship and body focus.' };
  }
  if (relationship) {
    return { order: [...RELATIONSHIP_FIRST_ORDER], source: 'relationship-focus', explanation: 'Ordered from your saved relationship focus.' };
  }
  if (body) {
    return { order: [...BODY_FIRST_ORDER], source: 'body-focus', explanation: 'Ordered from your saved body focus.' };
  }
  // Explicit selections exist but match neither emphasis: fall back to default.
  return { order: [...DEFAULT_HOME_ORDER], source: 'default', explanation: 'Default order. Your saved focus doesn’t change tool prominence yet.' };
}
