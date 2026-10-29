// BodySignal user profile — structured domain model.
//
// The profile stores ONLY what the person explicitly told BodySignal (preferred
// name, goals, focus, preferences) plus explicit personalization permissions.
// Nothing here is inferred from behavior, AI output, or private content.
//
// Principles held in this module:
//  - structured fields, never one untyped blob
//  - the preferred name is optional, standalone, and never derived from email
//  - conservative permission defaults; Message Lab and Timeline history stay
//    out of AI context unless the person explicitly allows it
//  - assessment snapshots live in their own storage (see assessmentSnapshots);
//    the profile never copies assessment results into itself

import { getOwnerKey, type StorageOwner } from '../storage/ownerScopedStorage';

export const PROFILE_SCHEMA_VERSION = 1;
export const PREFERRED_NAME_MAX_LENGTH = 40;

// ---------------------------------------------------------------------------
// Explicit choice catalogs (ids are stable; labels are presentation-only)
// ---------------------------------------------------------------------------

export const ONBOARDING_GOAL_IDS = [
  'understand-body',
  'understand-relationships',
  'understand-repeating-patterns',
  'help-when-overwhelmed',
  'journal-and-track',
  'make-sense-of-symptoms',
  'going-through-something',
  'mostly-curious',
  'something-else',
] as const;
export type OnboardingGoalId = (typeof ONBOARDING_GOAL_IDS)[number];

export const ONBOARDING_GOAL_LABELS: Record<OnboardingGoalId, string> = {
  'understand-body': 'Understand what my body is doing',
  'understand-relationships': 'Understand myself in relationships',
  'understand-repeating-patterns': 'Understand patterns I keep repeating',
  'help-when-overwhelmed': 'Get help when I feel overwhelmed',
  'journal-and-track': 'Journal and track what I notice',
  'make-sense-of-symptoms': 'Make sense of symptoms',
  'going-through-something': 'I’m going through something with someone',
  'mostly-curious': 'I’m mostly curious',
  'something-else': 'Something else',
};

export const FOCUS_AREA_IDS = [
  'body-symptoms',
  'relationships',
  'attachment',
  'emotional-regulation',
  'communication',
  'repeating-patterns',
  'stress-overwhelm',
  'self-understanding',
  'not-sure-yet',
] as const;
export type FocusAreaId = (typeof FOCUS_AREA_IDS)[number];

export const FOCUS_AREA_LABELS: Record<FocusAreaId, string> = {
  'body-symptoms': 'Body symptoms',
  'relationships': 'Relationships',
  'attachment': 'Attachment',
  'emotional-regulation': 'Emotional regulation',
  'communication': 'Communication',
  'repeating-patterns': 'Repeating patterns',
  'stress-overwhelm': 'Stress / overwhelm',
  'self-understanding': 'Self-understanding',
  'not-sure-yet': 'Not sure yet',
};

export const PRACTICE_LENGTH_PREFERENCES = ['short', 'medium', 'long', 'no-preference'] as const;
export type PracticeLengthPreference = (typeof PRACTICE_LENGTH_PREFERENCES)[number];

export const COMMUNICATION_STYLES = ['plain', 'direct', 'gentle', 'no-preference'] as const;
export type CommunicationStyle = (typeof COMMUNICATION_STYLES)[number];

/** Optional humor/guide-tone preference for editorial content (Pattern Dynamics guides). */
export const GUIDE_TONE_PREFERENCES = ['standard', 'direct', 'dark-humor'] as const;
export type GuideTonePreference = (typeof GUIDE_TONE_PREFERENCES)[number];

// ---------------------------------------------------------------------------
// Permissions and preferences (conservative defaults)
// ---------------------------------------------------------------------------

export interface BodySignalPersonalizationPermissions {
  /** Completed assessment snapshots may inform tool ordering and permitted AI context. */
  useAssessmentResults: boolean;
  /** Explicitly saved person/relationship labels may be referenced. */
  useRelationshipContext: boolean;
  /** Message Lab history must NEVER silently become AI context. Default: off. */
  useMessageLabHistory: boolean;
  /** Practice favorites/history may inform practice suggestions. */
  usePracticeHistory: boolean;
  /** Timeline history is reserved for future longitudinal work. Default: off. */
  useTimelineHistory: boolean;
}

export interface BodySignalPreferences {
  preferredPracticeLength?: PracticeLengthPreference;
  communicationStyle?: CommunicationStyle;
  /** Editorial tone for guides. Never inferred; only set explicitly. */
  guideTone?: GuideTonePreference;
  /** Master switch. When off, no personalization ordering or AI context at all. */
  personalizationEnabled: boolean;
  greetingEnabled: boolean;
}

export const DEFAULT_PERSONALIZATION_PERMISSIONS: BodySignalPersonalizationPermissions = {
  useAssessmentResults: true,
  useRelationshipContext: true,
  useMessageLabHistory: false,
  usePracticeHistory: true,
  useTimelineHistory: false,
};

export const DEFAULT_PREFERENCES: BodySignalPreferences = {
  personalizationEnabled: true,
  greetingEnabled: true,
};

// ---------------------------------------------------------------------------
// Profile shape
// ---------------------------------------------------------------------------

export interface BodySignalOnboardingRecord {
  completed: boolean;
  completedAt?: string;
  /** Version of the onboarding flow that produced this profile. */
  onboardingVersion?: string;
  primaryGoals: OnboardingGoalId[];
  currentFocus: FocusAreaId[];
  /** The explicit destination the person chose at the end of onboarding. */
  initialPath?: string;
}

export interface BodySignalProfile {
  schemaVersion: typeof PROFILE_SCHEMA_VERSION;
  /** Opaque hashed owner namespace. Never a raw user id, never rendered. */
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  preferredName?: string;
  onboarding: BodySignalOnboardingRecord;
  preferences: BodySignalPreferences;
  personalization: BodySignalPersonalizationPermissions;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/g;

export type PreferredNameValidation =
  | { ok: true; value: string }
  | { ok: false; error: string };

/**
 * Preferred name is free text the person typed about themselves. It is trimmed,
 * capped, stripped of control characters, and never inferred from an email.
 * Rendering is React-escaped, but we additionally refuse control characters.
 */
export function validatePreferredName(input: unknown): PreferredNameValidation {
  if (input === undefined || input === null) return { ok: true, value: '' };
  if (typeof input !== 'string') return { ok: false, error: 'Name must be text.' };
  const cleaned = input.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length > PREFERRED_NAME_MAX_LENGTH) {
    return { ok: false, error: `Name can be at most ${PREFERRED_NAME_MAX_LENGTH} characters.` };
  }
  return { ok: true, value: cleaned };
}

export function isValidIsoTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function isGoalList(value: unknown): value is OnboardingGoalId[] {
  return Array.isArray(value) && value.every((entry) => (ONBOARDING_GOAL_IDS as readonly string[]).includes(entry as string));
}

function isFocusList(value: unknown): value is FocusAreaId[] {
  return Array.isArray(value) && value.every((entry) => (FOCUS_AREA_IDS as readonly string[]).includes(entry as string));
}

function isPermissions(value: unknown): value is BodySignalPersonalizationPermissions {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.useAssessmentResults === 'boolean' &&
    typeof candidate.useRelationshipContext === 'boolean' &&
    typeof candidate.useMessageLabHistory === 'boolean' &&
    typeof candidate.usePracticeHistory === 'boolean' &&
    typeof candidate.useTimelineHistory === 'boolean'
  );
}

function isPreferences(value: unknown): value is BodySignalPreferences {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.personalizationEnabled !== 'boolean') return false;
  if (typeof candidate.greetingEnabled !== 'boolean') return false;
  if (candidate.preferredPracticeLength !== undefined && !(PRACTICE_LENGTH_PREFERENCES as readonly string[]).includes(candidate.preferredPracticeLength as string)) return false;
  if (candidate.communicationStyle !== undefined && !(COMMUNICATION_STYLES as readonly string[]).includes(candidate.communicationStyle as string)) return false;
  if (candidate.guideTone !== undefined && !(GUIDE_TONE_PREFERENCES as readonly string[]).includes(candidate.guideTone as string)) return false;
  return true;
}

function isOnboardingRecord(value: unknown): value is BodySignalOnboardingRecord {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.completed !== 'boolean') return false;
  if (candidate.completedAt !== undefined && !isValidIsoTimestamp(candidate.completedAt)) return false;
  if (candidate.onboardingVersion !== undefined && typeof candidate.onboardingVersion !== 'string') return false;
  if (!isGoalList(candidate.primaryGoals)) return false;
  if (!isFocusList(candidate.currentFocus)) return false;
  if (candidate.initialPath !== undefined && (typeof candidate.initialPath !== 'string' || candidate.initialPath.length === 0 || candidate.initialPath.length > 60)) return false;
  return true;
}

/** Structural validation used on every read. Malformed data fails safely. */
export function isValidProfile(value: unknown): value is BodySignalProfile {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (candidate.schemaVersion !== PROFILE_SCHEMA_VERSION) return false;
  if (typeof candidate.ownerId !== 'string' || candidate.ownerId.length === 0) return false;
  if (!isValidIsoTimestamp(candidate.createdAt) || !isValidIsoTimestamp(candidate.updatedAt)) return false;
  if (candidate.preferredName !== undefined && typeof candidate.preferredName !== 'string') return false;
  if (candidate.preferredName !== undefined && !isValidPreferredNameStored(candidate.preferredName)) return false;
  if (!isOnboardingRecord(candidate.onboarding)) return false;
  if (!isPreferences(candidate.preferences)) return false;
  if (!isPermissions(candidate.personalization)) return false;
  return true;
}

function isValidPreferredNameStored(name: unknown): boolean {
  return validatePreferredName(name).ok;
}

// ---------------------------------------------------------------------------
// Construction / updates (pure helpers; storage lives in profileStorage)
// ---------------------------------------------------------------------------

export interface CreateProfileInput {
  preferredName?: string;
  primaryGoals?: OnboardingGoalId[];
  currentFocus?: FocusAreaId[];
  initialPath?: string;
  onboardingVersion?: string;
  onboardingCompleted?: boolean;
  preferences?: Partial<BodySignalPreferences>;
  personalization?: Partial<BodySignalPersonalizationPermissions>;
}

export function ownerKeyFor(owner: StorageOwner): string {
  return getOwnerKey('bodysignal-profile', 'v1', owner);
}

export function createProfile(owner: StorageOwner, input: CreateProfileInput = {}, now: () => string = () => new Date().toISOString()): BodySignalProfile | null {
  const name = validatePreferredName(input.preferredName);
  if (!name.ok) return null;
  const goals = (input.primaryGoals ?? []).filter((goal) => (ONBOARDING_GOAL_IDS as readonly string[]).includes(goal));
  const focus = (input.currentFocus ?? []).filter((entry) => (FOCUS_AREA_IDS as readonly string[]).includes(entry));
  const timestamp = now();
  const completed = input.onboardingCompleted ?? true;
  const profile: BodySignalProfile = {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    ownerId: ownerKeyFor(owner),
    createdAt: timestamp,
    updatedAt: timestamp,
    ...(name.value ? { preferredName: name.value } : {}),
    onboarding: {
      completed,
      ...(completed ? { completedAt: timestamp } : {}),
      ...(input.onboardingVersion ? { onboardingVersion: input.onboardingVersion } : {}),
      primaryGoals: goals,
      currentFocus: focus,
      ...(input.initialPath ? { initialPath: input.initialPath } : {}),
    },
    preferences: { ...DEFAULT_PREFERENCES, ...(input.preferences ?? {}) },
    personalization: { ...DEFAULT_PERSONALIZATION_PERMISSIONS, ...(input.personalization ?? {}) },
  };
  return isValidProfile(profile) ? profile : null;
}

export type ProfileUpdateResult =
  | { ok: true; profile: BodySignalProfile }
  | { ok: false; error: string };

/** Applies validated edits onto an existing profile. Never touches snapshots. */
export function applyProfileUpdate(current: BodySignalProfile, update: Partial<CreateProfileInput> & { preferences?: Partial<BodySignalPreferences>; personalization?: Partial<BodySignalPersonalizationPermissions> }, now: () => string = () => new Date().toISOString()): ProfileUpdateResult {
  const next: BodySignalProfile = {
    ...current,
    updatedAt: now(),
    onboarding: { ...current.onboarding },
    preferences: { ...current.preferences },
    personalization: { ...current.personalization },
  };

  if (update.preferredName !== undefined) {
    const name = validatePreferredName(update.preferredName);
    if (name.ok === false) return { ok: false, error: name.error };
    if (name.value) next.preferredName = name.value;
    else delete next.preferredName;
  }
  if (update.primaryGoals !== undefined) {
    if (!update.primaryGoals.every((goal) => (ONBOARDING_GOAL_IDS as readonly string[]).includes(goal))) {
      return { ok: false, error: 'Unknown goal selected.' };
    }
    next.onboarding.primaryGoals = [...update.primaryGoals];
  }
  if (update.currentFocus !== undefined) {
    if (!update.currentFocus.every((entry) => (FOCUS_AREA_IDS as readonly string[]).includes(entry))) {
      return { ok: false, error: 'Unknown focus selected.' };
    }
    next.onboarding.currentFocus = [...update.currentFocus];
  }
  if (update.initialPath !== undefined) {
    if (typeof update.initialPath !== 'string' || update.initialPath.length === 0 || update.initialPath.length > 60) {
      return { ok: false, error: 'Invalid starting destination.' };
    }
    next.onboarding.initialPath = update.initialPath;
  }
  if (update.preferences !== undefined) {
    const merged = { ...next.preferences, ...update.preferences };
    if (!isPreferences(merged)) return { ok: false, error: 'Invalid preference value.' };
    next.preferences = merged;
  }
  if (update.personalization !== undefined) {
    const merged = { ...next.personalization, ...update.personalization };
    if (!isPermissions(merged)) return { ok: false, error: 'Invalid permission value.' };
    next.personalization = merged;
  }

  return isValidProfile(next) ? { ok: true, profile: next } : { ok: false, error: 'Updated profile failed validation.' };
}

/**
 * Reset personalization: clears explicit goals/focus and restores default
 * preferences and permissions. Deliberately KEEPS the preferred name, the
 * onboarding completion marker, and every assessment/snapshot. Deleting
 * assessments happens only through account/data deletion.
 */
export function resetPersonalizationInPlace(current: BodySignalProfile, now: () => string = () => new Date().toISOString()): BodySignalProfile {
  return {
    ...current,
    updatedAt: now(),
    onboarding: {
      ...current.onboarding,
      primaryGoals: [],
      currentFocus: [],
      initialPath: undefined,
    },
    preferences: { ...DEFAULT_PREFERENCES },
    personalization: { ...DEFAULT_PERSONALIZATION_PERMISSIONS },
  };
}
