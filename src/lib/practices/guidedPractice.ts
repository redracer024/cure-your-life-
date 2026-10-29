// Guided Practices — practice model, step model, and media contract.
//
// The guided practice layer answers a narrow question: what could help right
// now? It is authored BodySignal content plus a shape that can be read, paced,
// and later recorded. It is NOT a second regulation subsystem: paced breathing,
// Message Lab, Pause, Void, Timeline, and Attachment Dynamics keep their own
// behaviour and this layer links to them rather than replacing them.
//
// Hard boundaries held by this module and enforced by
// tests/guided-practices-content.ts:
//  - no inferred psychological state and no mental-health score
//  - no classification of a person (no diagnosis, no attachment verdict)
//  - no claimed physiological mechanism ("activates your vagus nerve",
//    "resets your nervous system")
//
// Regulation is not avoidance. "Regulation helps you respond more clearly. It
// does not require you to tolerate conditions that keep harming you."
//
// Steps are structured rather than one text blob so the same authored material
// can serve read mode, paced guided mode, and (later) recorded audio without
// being re-authored.

import type { TabType } from '../../hooks/useDictionaryNavigation';

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export const PRACTICE_CATEGORIES = [
  'grounding',
  'breathing',
  'emotional-regulation',
  'attachment-anxiety',
  'attachment-avoidance',
  'anger',
  'conflict',
  'boundaries',
  'repair',
  'reassurance',
  'vulnerability',
  'space-and-return',
  'body-awareness',
  'self-compassion',
  'clarity',
] as const;
export type PracticeCategory = (typeof PRACTICE_CATEGORIES)[number];

export const PRACTICE_CATEGORY_LABELS: Record<PracticeCategory, string> = {
  grounding: 'Grounding',
  breathing: 'Breathing',
  'emotional-regulation': 'Emotional regulation',
  'attachment-anxiety': 'Closeness anxiety',
  'attachment-avoidance': 'Distance and withdrawal',
  anger: 'Anger',
  conflict: 'Conflict',
  boundaries: 'Boundaries',
  repair: 'Repair',
  reassurance: 'Reassurance',
  vulnerability: 'Vulnerability',
  'space-and-return': 'Space and return',
  'body-awareness': 'Body awareness',
  'self-compassion': 'Self-compassion',
  clarity: 'Clarity',
};

/**
 * How much of the person a practice asks for. This is a pacing label, not a
 * medical severity classification, and must never be presented as one.
 */
export const PRACTICE_INTENSITIES = ['gentle', 'standard', 'active'] as const;
export type PracticeIntensity = (typeof PRACTICE_INTENSITIES)[number];

export const PRACTICE_INTENSITY_LABELS: Record<PracticeIntensity, string> = {
  gentle: 'Gentle',
  standard: 'Standard',
  active: 'More active',
};

// ---------------------------------------------------------------------------
// Situations — what the person says is happening, in their own words
// ---------------------------------------------------------------------------
//
// Practical states, never disorders. A situation is chosen by the user; nothing
// in this module infers it.

export type PracticeSituationId =
  | 'slow-down'
  | 'flooded'
  | 'spiraling'
  | 'reassurance-again'
  | 'angry'
  | 'reactive-message'
  | 'need-space'
  | 'shutdown'
  | 'pulling-away'
  | 'trapped-overwhelmed'
  | 'boundary'
  | 'return-after-space'
  | 'repair'
  | 'receiving-care'
  | 'numb-disconnected'
  | 'symptom-stress'
  | 'short-reset';

export interface PracticeSituation {
  id: PracticeSituationId;
  label: string;
  /** Search terms for this state. Never a diagnostic label. */
  keywords: string[];
}

export const PRACTICE_SITUATIONS: readonly PracticeSituation[] = [
  { id: 'slow-down', label: 'I need to slow down', keywords: ['slow down', 'overwhelmed', 'racing', 'pause', 'settle'] },
  { id: 'flooded', label: 'I’m emotionally flooded', keywords: ['flooded', 'overload', 'too much', 'activated', 'crying', 'cant think'] },
  { id: 'spiraling', label: 'I’m spiraling / overthinking', keywords: ['spiraling', 'overthinking', 'looping', 'rumination', 'what if', 'checking'] },
  { id: 'reassurance-again', label: 'I want reassurance again', keywords: ['reassurance', 'checking', 'reassurance seeking', 'need to hear it again', 'repeatedly asking'] },
  { id: 'angry', label: 'I’m angry', keywords: ['angry', 'anger', 'furious', 'rage', 'resentment', 'irritated'] },
  { id: 'reactive-message', label: 'I want to send something reactive', keywords: ['reactive', 'send', 'text', 'reply', 'impulse', 'message'] },
  { id: 'need-space', label: 'I need space', keywords: ['space', 'distance', 'alone', 'break', 'step away'] },
  { id: 'shutdown', label: 'I shut down and can’t find the words', keywords: ['shutdown', 'shut down', 'numb', 'words', 'blank', 'withdraw'] },
  { id: 'pulling-away', label: 'I’m scared they’re pulling away', keywords: ['pulling away', 'distance', 'leaving', 'abandonment', 'closeness', 'scared'] },
  { id: 'trapped-overwhelmed', label: 'I’m scared of being trapped / overwhelmed', keywords: ['trapped', 'overwhelmed', 'suffocated', 'pressure', 'no way out', 'escape'] },
  { id: 'boundary', label: 'I need to set a boundary', keywords: ['boundary', 'no', 'limits', 'stop', 'protect', 'ask for'] },
  { id: 'return-after-space', label: 'I need to come back after taking space', keywords: ['return', 're-entry', 'come back', 'after space', 'reconnect', 're-engage'] },
  { id: 'repair', label: 'I want to repair something', keywords: ['repair', 'apologize', 'apology', 'accountability', 'make it right', 'own my part'] },
  { id: 'receiving-care', label: 'I’m having trouble receiving care', keywords: ['receiving care', 'help', 'support', 'affection', 'deflect', 'minimize'] },
  { id: 'numb-disconnected', label: 'I feel numb / disconnected', keywords: ['numb', 'disconnected', 'flat', 'unreal', 'checked out', 'detached'] },
  { id: 'symptom-stress', label: 'I’m stressed about a body symptom', keywords: ['symptom', 'flare', 'body', 'health worry', 'medical', 'stress about symptom'] },
  { id: 'short-reset', label: 'I just need a short reset', keywords: ['reset', 'short', 'quick', 'one minute', 'grounding', 'right now'] },
];

export const PRACTICE_SITUATION_LABELS: Record<PracticeSituationId, string> = Object.fromEntries(
  PRACTICE_SITUATIONS.map((situation) => [situation.id, situation.label]),
) as Record<PracticeSituationId, string>;

export function getPracticeSituation(id: string): PracticeSituation | undefined {
  return PRACTICE_SITUATIONS.find((situation) => situation.id === id);
}

// ---------------------------------------------------------------------------
// Attachment contexts — explicit user-chosen context, never inferred.
// ---------------------------------------------------------------------------

export type PracticeAttachmentContext =
  | 'closeness-anxiety'
  | 'need-for-distance'
  | 'both-closeness-and-distance'
  | 'conflict-recent'
  | 'recent-separation'
  | 'receiving-care'
  | 'after-space'
  | 'safety-concern'
  | 'none';

export const PRACTICE_ATTACHMENT_CONTEXTS: readonly PracticeAttachmentContext[] = [
  'closeness-anxiety',
  'need-for-distance',
  'both-closeness-and-distance',
  'conflict-recent',
  'recent-separation',
  'receiving-care',
  'after-space',
  'safety-concern',
  'none',
];

export const PRACTICE_ATTACHMENT_CONTEXT_LABELS: Record<PracticeAttachmentContext, string> = {
  'closeness-anxiety': 'Closeness feels uncertain right now',
  'need-for-distance': 'I need distance right now',
  'both-closeness-and-distance': 'I want closeness and distance at the same time',
  'conflict-recent': 'We just had a conflict',
  'recent-separation': 'We have been apart or out of touch',
  'receiving-care': 'Someone is trying to care for me',
  'after-space': 'I took space and want to return',
  'safety-concern': 'Something may not be safe',
  none: 'No particular context',
};

// ---------------------------------------------------------------------------
// Step model
// ---------------------------------------------------------------------------

export const PRACTICE_STEP_TYPES = [
  'instruction',
  'breath',
  'pause',
  'body-check',
  'orientation',
  'reflection',
  'choice',
  'reframe',
  'closing',
] as const;
export type PracticeStepType = (typeof PRACTICE_STEP_TYPES)[number];

/**
 * Step types whose `durationSeconds` is a window for DOING something (sitting
 * with a sensation, breathing, pausing). Every other type carries a duration as
 * a reading-pace estimate only — the guided player must not present that as a
 * countdown to perform, which read as "approach someone for thirty seconds".
 */
export const PACED_PRACTICE_STEP_TYPES = ['pause', 'breath', 'body-check'] as const;

export function isPacedPracticeStep(type: PracticeStepType): boolean {
  return (PACED_PRACTICE_STEP_TYPES as readonly PracticeStepType[]).includes(type);
}

export const PRACTICE_STEP_TYPE_LABELS: Record<PracticeStepType, string> = {
  instruction: 'Instruction',
  breath: 'Breath',
  pause: 'Pause',
  'body-check': 'Notice',
  orientation: 'Orientation',
  reflection: 'Reflection',
  choice: 'Choice',
  reframe: 'Another way to read it',
  closing: 'Closing',
};

export interface PracticeStep {
  id: string;
  type: PracticeStepType;
  text: string;
  /** Only for timed steps. Guidance only — the person can always move on. */
  durationSeconds?: number;
  /** A prompt to answer silently, or to note locally if the person chooses. */
  prompt?: string;
  /** Present on `choice` steps. */
  options?: string[];
}

// ---------------------------------------------------------------------------
// Media contract
// ---------------------------------------------------------------------------

export interface PracticeAudioTrack {
  /** Root-relative or https URL. Validated with sanitizePracticeAudioTrack.
   *  A practice with no audio asset must not declare this object at all. */
  src: string;
  durationSeconds: number;
  /** Readable transcript. Always required when audio exists. */
  transcript: string;
  /** Decorative when the title already labels the player. */
  artwork?: string;
}

/** Formats a practice can actually offer. Derived from the authored content. */
export interface PracticeFormatCapabilities {
  read: true;
  guided: true;
  /** True only when a real audio asset exists. */
  audio: boolean;
}

// ---------------------------------------------------------------------------
// Practice model
// ---------------------------------------------------------------------------

export interface GuidedPractice {
  id: string;
  slug: string;
  title: string;
  shortTitle?: string;
  description: string;
  category: PracticeCategory;
  situations: PracticeSituationId[];
  attachmentContexts: PracticeAttachmentContext[];
  /** Authored estimate in whole minutes. Never a measurement. */
  durationMinutes: number;
  intensity: PracticeIntensity;
  steps: PracticeStep[];
  reflectionPrompt?: string;
  closingText?: string;
  safetyNote?: string;
  /** In-app destinations a person may want next. */
  relatedTools: TabType[];
  audio?: PracticeAudioTrack;
  version: number;
  published: boolean;
  /** Extra search terms. */
  keywords: string[];
}

// ---------------------------------------------------------------------------
// Derived helpers
// ---------------------------------------------------------------------------

export type PracticeDurationBand = 'short' | 'medium' | 'long';

export function practiceFormatCapabilities(practice: GuidedPractice): PracticeFormatCapabilities {
  return { read: true, guided: true, audio: Boolean(practice.audio) };
}

export function practiceDurationBand(practice: GuidedPractice): PracticeDurationBand {
  if (practice.durationMinutes <= 3) return 'short';
  if (practice.durationMinutes <= 7) return 'medium';
  return 'long';
}

export const PRACTICE_DURATION_BAND_LABELS: Record<PracticeDurationBand, string> = {
  short: 'Short · 1–3 min',
  medium: 'Medium · 4–7 min',
  long: 'Longer · 8–15 min',
};

export function getPublishedPractices(practices: readonly GuidedPractice[]): GuidedPractice[] {
  return practices.filter((practice) => practice.published);
}

export function getPracticeBySlug(practices: readonly GuidedPractice[], slug: string): GuidedPractice | undefined {
  return practices.find((practice) => practice.slug === slug);
}

export function getPracticeById(practices: readonly GuidedPractice[], id: string): GuidedPractice | undefined {
  return practices.find((practice) => practice.id === id);
}

export function totalStepSeconds(practice: GuidedPractice): number {
  return practice.steps.reduce((total, step) => total + (step.durationSeconds ?? 0), 0);
}
