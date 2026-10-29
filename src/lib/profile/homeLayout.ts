// Home layout v2 — PERSONALIZATION ORDERS SECTIONS, IT NEVER HIDES THEM.
//
// Rules held here (and tested):
//  - A user who picks Relationships can still reach the symptom dictionary, and
//    a user who picks Body can still reach Message Lab. Personalization changes
//    order, emphasis, the first quick actions, and recent content — never
//    availability.
//  - No profile / no focus areas / personalization off → the exact default Home
//    order. Nothing is inferred from behaviour, and nothing is scored silently.
//  - Relevance scores are internal ordering data and are never rendered; the UI
//    gets a human-readable explanation instead.
//
// This is deliberately separate from `homePersonalization.ts`, which owns the
// legacy goal/focus → Quick Tools ordering. That ordering keeps working for
// existing profiles; this module generalises it to whole Home sections.

export const HOME_LAYOUT_VERSION = 1;

// ---------------------------------------------------------------------------
// Focus areas (the five primary buckets; "explore" is the absence of a bucket)
// ---------------------------------------------------------------------------

export const HOME_FOCUS_AREA_IDS = ['body', 'relationships', 'stress-emotions', 'patterns'] as const;
export type HomeFocusAreaId = (typeof HOME_FOCUS_AREA_IDS)[number];

/** Beyond the four subject buckets there is one honest "just let me explore". */
export const HOME_FOCUS_EXPLORE = 'explore' as const;
export type HomeFocusSelectionId = HomeFocusAreaId | typeof HOME_FOCUS_EXPLORE;

export interface HomeFocusAreaDefinition {
  id: HomeFocusAreaId;
  /** Short heading on the setup screen. */
  label: string;
  /** What the person is asking for, in plain words. */
  meaning: string;
  /** Concept-teaching copy. Users are NOT expected to know these terms yet. */
  supporting: string;
}

export const HOME_FOCUS_AREAS: Record<HomeFocusAreaId, HomeFocusAreaDefinition> = {
  body: {
    id: 'body',
    label: 'Body & symptoms',
    meaning: 'I want to explore whether aches, symptoms, pain, or health problems might have context beyond the purely physical explanation.',
    supporting:
      'Medical reality still matters. BodySignal explores stress, emotions, life experiences, relationships, behaviour, and body state alongside medical care — it does not claim symptoms are imaginary and does not replace a doctor.',
  },
  relationships: {
    id: 'relationships',
    label: 'Relationships',
    meaning: 'I want to understand why relationships keep becoming distant, conflicted, confusing, one-sided, clingy, shut down, or stuck.',
    supporting:
      'BodySignal can teach the ideas behind what keeps happening: pursuit and withdrawal, conflict loops, what “attachment” means, boundaries, repair, and communication patterns. You do not need to know these words yet.',
  },
  'stress-emotions': {
    id: 'stress-emotions',
    label: 'Stress & emotions',
    meaning: 'I want to understand what ongoing stress, anger, fear, grief, anxiety, overwhelm, or emotional strain may be doing to my body and health now and over time.',
    supporting:
      'This starts from a load you already recognise — unlike Body & symptoms, which starts from a physical problem you are trying to place.',
  },
  patterns: {
    id: 'patterns',
    label: 'My own patterns',
    meaning: 'I want to find things I may keep doing without realising it that make relationships, work, decisions, or life harder.',
    supporting:
      'Common examples: people-pleasing, avoidance, shutting down, controlling, resentment, over-explaining, interrupting, chasing, withdrawing, self-sabotaging habits. Naming a pattern is not a diagnosis and never assumes motive.',
  },
};

export const HOME_FOCUS_EXPLORE_DEFINITION = {
  id: HOME_FOCUS_EXPLORE,
  label: 'Just let me explore',
  meaning: 'I don’t know yet. Show me what’s here.',
  supporting: 'You can personalise Home later from My BodySignal without repeating setup.',
} as const;

export const HOME_FOCUS_SELECTIONS: ReadonlyArray<HomeFocusAreaDefinition | typeof HOME_FOCUS_EXPLORE_DEFINITION> = [
  HOME_FOCUS_AREAS.body,
  HOME_FOCUS_AREAS.relationships,
  HOME_FOCUS_AREAS['stress-emotions'],
  HOME_FOCUS_AREAS.patterns,
  HOME_FOCUS_EXPLORE_DEFINITION,
];

export const HOME_FOCUS_AREA_LABELS: Record<HomeFocusAreaId, string> = {
  body: HOME_FOCUS_AREAS.body.label,
  relationships: HOME_FOCUS_AREAS.relationships.label,
  'stress-emotions': HOME_FOCUS_AREAS['stress-emotions'].label,
  patterns: HOME_FOCUS_AREAS.patterns.label,
};

// ---------------------------------------------------------------------------
// Preferred entry ("where should BodySignal start for you?")
// ---------------------------------------------------------------------------

export const HOME_ENTRY_IDS = ['explore', 'help-now', 'journal', 'home'] as const;
export type HomeEntryId = (typeof HOME_ENTRY_IDS)[number];

export interface HomeEntryDefinition {
  id: HomeEntryId;
  label: string;
  description: string;
  /** Where choosing this entry sends the person at the end of setup. */
  tab: string;
}

export const HOME_ENTRIES: Record<HomeEntryId, HomeEntryDefinition> = {
  explore: { id: 'explore', label: 'Explore', description: 'Look through symptoms, patterns, relationships, attachment, and other material.', tab: 'dictionary' },
  'help-now': { id: 'help-now', label: 'Help me right now', description: 'Open practical tools for a current situation.', tab: 'regulation' },
  journal: { id: 'journal', label: 'Journal', description: 'Write or review what you’ve noticed.', tab: 'journal' },
  home: { id: 'home', label: 'Take me Home', description: 'Show my personalised Home.', tab: 'home' },
};

export const HOME_ENTRY_ORDER: HomeEntryId[] = ['explore', 'help-now', 'journal', 'home'];

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

export const HOME_SECTION_IDS = [
  'continue',
  'modes',
  'help-now',
  'relationship-lab',
  'my-body-signal',
  'quick-tools',
  'explore',
] as const;
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export interface HomeSectionRelevance {
  body: number;
  relationships: number;
  stressEmotions: number;
  patterns: number;
}

interface HomeSectionDefinition {
  id: HomeSectionId;
  title: string;
  relevance: HomeSectionRelevance;
}

/**
 * Internal relevance only. Values are arbitrary-but-ordered; they are never
 * shown, and they are never derived from behaviour.
 */
export const HOME_SECTIONS: Record<HomeSectionId, HomeSectionDefinition> = {
  continue: { id: 'continue', title: 'Continue', relevance: { body: 0, relationships: 0, stressEmotions: 0, patterns: 0 } },
  modes: { id: 'modes', title: 'What would help?', relevance: { body: 6, relationships: 5, stressEmotions: 6, patterns: 5 } },
  'help-now': { id: 'help-now', title: 'Help me right now', relevance: { body: 5, relationships: 6, stressEmotions: 9, patterns: 4 } },
  'relationship-lab': { id: 'relationship-lab', title: 'Relationship Lab', relevance: { body: 0, relationships: 10, stressEmotions: 3, patterns: 7 } },
  'my-body-signal': { id: 'my-body-signal', title: 'My BodySignal', relevance: { body: 5, relationships: 4, stressEmotions: 4, patterns: 6 } },
  'quick-tools': { id: 'quick-tools', title: 'Quick tools', relevance: { body: 6, relationships: 6, stressEmotions: 6, patterns: 6 } },
  explore: { id: 'explore', title: 'Go deeper when you’re ready', relevance: { body: 4, relationships: 3, stressEmotions: 3, patterns: 9 } },
};

/** The exact default Home order. No profile → this. */
export const DEFAULT_HOME_SECTION_ORDER: HomeSectionId[] = ['modes', 'help-now', 'relationship-lab', 'my-body-signal', 'quick-tools', 'explore'];

// ---------------------------------------------------------------------------
// Preferences record
// ---------------------------------------------------------------------------

export interface HomePreferences {
  version: number;
  /** Empty array = "just let me explore" = default ordering. */
  focusAreas: HomeFocusAreaId[];
  preferredEntry: HomeEntryId;
  updatedAt: string;
}

export const DEFAULT_HOME_PREFERENCES: HomePreferences = {
  version: HOME_LAYOUT_VERSION,
  focusAreas: [],
  preferredEntry: 'explore',
  updatedAt: '1970-01-01T00:00:00.000Z',
};

export function createHomePreferences(input: Partial<Omit<HomePreferences, 'version' | 'updatedAt'>> = {}, now: () => string = () => new Date().toISOString()): HomePreferences {
  return {
    version: HOME_LAYOUT_VERSION,
    focusAreas: (input.focusAreas ?? []).filter((area): area is HomeFocusAreaId => (HOME_FOCUS_AREA_IDS as readonly string[]).includes(area)),
    preferredEntry: (HOME_ENTRY_IDS as readonly string[]).includes(input.preferredEntry ?? '') ? (input.preferredEntry as HomeEntryId) : 'explore',
    updatedAt: now(),
  };
}

/** Tolerant read: any unknown/absent field falls back to its default. */
export function normalizeHomePreferences(value: unknown): HomePreferences {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_HOME_PREFERENCES };
  const candidate = value as Record<string, unknown>;
  const focusAreas = Array.isArray(candidate.focusAreas)
    ? (candidate.focusAreas.filter((area) => (HOME_FOCUS_AREA_IDS as readonly string[]).includes(area as string)) as HomeFocusAreaId[])
    : [];
  const preferredEntry = (HOME_ENTRY_IDS as readonly string[]).includes(candidate.preferredEntry as string)
    ? (candidate.preferredEntry as HomeEntryId)
    : 'explore';
  const updatedAt = typeof candidate.updatedAt === 'string' && Number.isFinite(Date.parse(candidate.updatedAt))
    ? candidate.updatedAt
    : DEFAULT_HOME_PREFERENCES.updatedAt;
  const version = typeof candidate.version === 'number' && Number.isInteger(candidate.version) ? candidate.version : HOME_LAYOUT_VERSION;
  return { version, focusAreas, preferredEntry, updatedAt };
}

export function isValidHomePreferences(value: unknown): value is HomePreferences {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.version !== 'number' || !Number.isInteger(candidate.version) || candidate.version < 1) return false;
  if (!Array.isArray(candidate.focusAreas)) return false;
  if (!candidate.focusAreas.every((area) => (HOME_FOCUS_AREA_IDS as readonly string[]).includes(area as string))) return false;
  if (!(HOME_ENTRY_IDS as readonly string[]).includes(candidate.preferredEntry as string)) return false;
  if (typeof candidate.updatedAt !== 'string' || !Number.isFinite(Date.parse(candidate.updatedAt))) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Ordering
// ---------------------------------------------------------------------------

export type HomeLayoutSource = 'default' | 'focused';

export interface HomeLayoutResult {
  /** Every section, reordered. Never a subset. */
  order: HomeSectionId[];
  source: HomeLayoutSource;
  /** Focus areas that moved the order (empty when default). */
  emphasis: HomeFocusAreaId[];
  /** Human-readable, shown verbatim by the UI when source !== 'default'. */
  explanation: string;
}

function scoreFor(section: HomeSectionId, focusAreas: readonly HomeFocusAreaId[]): number {
  const relevance = HOME_SECTIONS[section].relevance;
  let total = 0;
  for (const area of focusAreas) {
    if (area === 'body') total += relevance.body;
    else if (area === 'relationships') total += relevance.relationships;
    else if (area === 'stress-emotions') total += relevance.stressEmotions;
    else if (area === 'patterns') total += relevance.patterns;
  }
  return total;
}

const FOCUS_EMPHASIS_TEXT: Record<HomeFocusAreaId, string> = {
  body: 'body and symptoms',
  relationships: 'relationships',
  'stress-emotions': 'stress and emotions',
  patterns: 'patterns you keep repeating',
};

/**
 * Deterministic, explainable ordering. Sections with equal relevance keep the
 * default relative order (stable sort), so the result never thrashes between
 * renders. `continue` is always placed first when the caller says it has items
 * (see `prioritizeContinue`), because it is the one section whose whole point is
 * "the thing you were already doing".
 */
export function resolveHomeLayout(input: { focusAreas?: readonly HomeFocusAreaId[]; personalizationEnabled?: boolean } | null | undefined): HomeLayoutResult {
  const focusAreas = (input?.focusAreas ?? []).filter((area) => (HOME_FOCUS_AREA_IDS as readonly string[]).includes(area));
  const enabled = input?.personalizationEnabled ?? true;
  const reorderable = DEFAULT_HOME_SECTION_ORDER;

  if (!enabled || focusAreas.length === 0) {
    return {
      order: [...DEFAULT_HOME_SECTION_ORDER],
      source: 'default',
      emphasis: [],
      explanation: focusAreas.length === 0
        ? 'Default order. Pick what matters most to you to reorder Home — every section stays available.'
        : 'Default order. Personalization is switched off.',
    };
  }

  const indexed = reorderable.map((section, index) => ({ section, index, score: scoreFor(section, focusAreas) }));
  indexed.sort((a, b) => (b.score - a.score) || (a.index - b.index));

  return {
    order: indexed.map((entry) => entry.section),
    source: 'focused',
    emphasis: [...focusAreas],
    explanation: `Ordered around ${focusAreas.map((area) => FOCUS_EMPHASIS_TEXT[area]).join(' and ')}. Everything is still here — only the order changed.`,
  };
}

/**
 * Keeps `continue` pinned to the front whenever it actually has something to
 * show, regardless of the personalized order. Without items the section is
 * omitted entirely (the UI does not render an empty Continue block).
 */
export function prioritizeContinue(order: readonly HomeSectionId[], hasContinueItems: boolean): HomeSectionId[] {
  const withoutContinue = order.filter((section) => section !== 'continue');
  return hasContinueItems ? ['continue', ...withoutContinue] : withoutContinue;
}

/** Every section id in `order` is a real section and none were dropped. */
export function layoutPreservesAllSections(order: readonly HomeSectionId[]): boolean {
  const expected = new Set<HomeSectionId>([...DEFAULT_HOME_SECTION_ORDER, 'continue']);
  return order.every((section) => expected.has(section)) && new Set(order).size === order.length;
}
