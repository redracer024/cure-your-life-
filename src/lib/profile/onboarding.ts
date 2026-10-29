// Onboarding state — owner-scoped draft/completion/skip/defer records.
//
// Onboarding is optional and skippable. A draft is saved after every step so a
// closed browser or tab never loses explicit selections. Completing onboarding
// creates/updates the profile; skipping never blocks any feature.
//
// Onboarding versioning: ONBOARDING_VERSION records which flow produced the
// state. Schema bumps must not force completed users through the flow again.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import { loadJournalEntries } from '../storage/journalStorage';
import { listAttachmentSnapshots } from '../storage/attachmentJourneyStorage';
import { listMessageLabRecords } from '../relationships/messageLabStorage';
import { listPersonContexts } from '../relationships/personContext';
import { listPauseRecords } from '../relationships/pauseStorage';
import { listPracticeFavorites, listPracticeHistory } from '../practices/practiceStorage';
import {
  FOCUS_AREA_IDS,
  ONBOARDING_GOAL_IDS,
  validatePreferredName,
  type FocusAreaId,
  type OnboardingGoalId,
} from './userProfile';
import { createAndSaveProfile, updateProfile } from './profileStorage';
import {
  SETUP_STATE_SCHEMA_VERSION,
  SETUP_STATE_VERSION,
  emptySetupState,
  isSetupSettled,
  loadSetupState,
  type SetupState,
} from './setupState';

export const ONBOARDING_STORAGE_KEY = 'bodysignal-onboarding';
export const ONBOARDING_STORAGE_VERSION = 'v1';
export const ONBOARDING_STORAGE_SCHEMA_VERSION = 1;
export const ONBOARDING_VERSION = 'onboarding-v1';

export type OnboardingStatus = 'not-started' | 'in-progress' | 'completed' | 'skipped' | 'deferred';

export interface OnboardingDraft {
  preferredName: string;
  primaryGoals: OnboardingGoalId[];
  currentFocus: FocusAreaId[];
  initialPath?: string;
}

export interface OnboardingState {
  schemaVersion: typeof ONBOARDING_STORAGE_SCHEMA_VERSION;
  /** Which flow version produced/updated this state. */
  onboardingVersion: string;
  status: OnboardingStatus;
  currentStep: number;
  startedAt?: string;
  updatedAt: string;
  completedAt?: string;
  skippedAt?: string;
  /** A deferred offer means "not now" — never re-offered automatically. */
  deferredAt?: string;
  draft: OnboardingDraft;
}

export type OnboardingStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const MAX_GOALS = 4;
const MAX_FOCUS = 4;

function storageFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(ONBOARDING_STORAGE_KEY, ONBOARDING_STORAGE_VERSION, owner);
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function validGoals(value: unknown): value is OnboardingGoalId[] {
  return Array.isArray(value) && value.length <= MAX_GOALS && value.every((goal) => (ONBOARDING_GOAL_IDS as readonly string[]).includes(goal as string));
}

function validFocus(value: unknown): value is FocusAreaId[] {
  return Array.isArray(value) && value.length <= MAX_FOCUS && value.every((entry) => (FOCUS_AREA_IDS as readonly string[]).includes(entry as string));
}

function validStatus(value: unknown): value is OnboardingStatus {
  return ['not-started', 'in-progress', 'completed', 'skipped', 'deferred'].includes(value as string);
}

function validDraft(value: unknown, ownerKey: string): value is OnboardingDraft {
  if (!isObject(value)) return false;
  if (typeof value.preferredName !== 'string') return false;
  if (validatePreferredName(value.preferredName).ok === false) return false;
  if (!validGoals(value.primaryGoals) || !validFocus(value.currentFocus)) return false;
  if (value.initialPath !== undefined && (typeof value.initialPath !== 'string' || value.initialPath.length === 0 || value.initialPath.length > 60)) return false;
  return true;
}

function isValidOnboardingState(value: unknown): value is OnboardingState {
  if (!isObject(value)) return false;
  if (value.schemaVersion !== ONBOARDING_STORAGE_SCHEMA_VERSION) return false;
  if (value.onboardingVersion !== ONBOARDING_VERSION && typeof value.onboardingVersion !== 'string') return false;
  if (!validStatus(value.status)) return false;
  if (typeof value.currentStep !== 'number' || !Number.isInteger(value.currentStep) || value.currentStep < 1 || value.currentStep > 5) return false;
  if (value.updatedAt === undefined || !validIso(value.updatedAt)) return false;
  if (value.startedAt !== undefined && !validIso(value.startedAt)) return false;
  if (value.completedAt !== undefined && !validIso(value.completedAt)) return false;
  if (value.skippedAt !== undefined && !validIso(value.skippedAt)) return false;
  if (value.deferredAt !== undefined && !validIso(value.deferredAt)) return false;
  return validDraft(value.draft, '');
}

export function emptyDraft(): OnboardingDraft {
  return { preferredName: '', primaryGoals: [], currentFocus: [] };
}

function emptyState(nowIso: string): OnboardingState {
  return {
    schemaVersion: ONBOARDING_STORAGE_SCHEMA_VERSION,
    onboardingVersion: ONBOARDING_VERSION,
    status: 'not-started',
    currentStep: 1,
    updatedAt: nowIso,
    draft: emptyDraft(),
  };
}

function readState(owner: StorageOwner, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  let raw: string | null;
  try {
    raw = target.getItem(keyFor(owner));
  } catch {
    return { status: 'unavailable', value: null };
  }
  if (raw === null) return { status: 'missing', value: null };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidOnboardingState(parsed)) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: parsed };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

/** Missing state reads as a fresh not-started record so callers can act. */
function readOrEmpty(owner: StorageOwner, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const loaded = readState(owner, storage);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') {
    return { status: 'ok', value: emptyState(new Date().toISOString()) };
  }
  return loaded;
}

function writeState(owner: StorageOwner, state: OnboardingState, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const next: OnboardingState = { ...state, schemaVersion: ONBOARDING_STORAGE_SCHEMA_VERSION, onboardingVersion: ONBOARDING_VERSION, updatedAt: new Date().toISOString() };
  if (!isValidOnboardingState(next)) return { status: 'invalid-data', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify(next));
    return { status: 'ok', value: next };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

export function loadOnboardingState(owner: StorageOwner, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  return readState(owner, storage);
}

// ---------------------------------------------------------------------------
// Draft lifecycle
// ---------------------------------------------------------------------------

export interface SaveDraftInput {
  step: number;
  preferredName?: string;
  primaryGoals?: OnboardingGoalId[];
  currentFocus?: FocusAreaId[];
  initialPath?: string;
}

/** Saves explicit selections after every step. Never stores anything implicit. */
export function saveOnboardingDraft(owner: StorageOwner, input: SaveDraftInput, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  if (!Number.isInteger(input.step) || input.step < 1 || input.step > 5) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  const state = loaded.value;
  const draft: OnboardingDraft = { ...state.draft };
  if (input.preferredName !== undefined) {
    const name = validatePreferredName(input.preferredName);
    if (!name.ok) return { status: 'invalid-data', value: null };
    draft.preferredName = name.value;
  }
  if (input.primaryGoals !== undefined) {
    if (!validGoals(input.primaryGoals)) return { status: 'invalid-data', value: null };
    draft.primaryGoals = [...input.primaryGoals];
  }
  if (input.currentFocus !== undefined) {
    if (!validFocus(input.currentFocus)) return { status: 'invalid-data', value: null };
    draft.currentFocus = [...input.currentFocus];
  }
  if (input.initialPath !== undefined) {
    if (typeof input.initialPath !== 'string' || !(ONBOARDING_DESTINATION_IDS as readonly string[]).includes(input.initialPath)) {
      return { status: 'invalid-data', value: null };
    }
    draft.initialPath = input.initialPath;
  }
  return writeState(owner, {
    ...state,
    status: state.status === 'not-started' || state.status === 'in-progress' ? 'in-progress' : state.status,
    currentStep: input.step,
    startedAt: state.startedAt ?? new Date().toISOString(),
    draft,
  }, storage);
}

/** Discard the draft and return to the first step ("Start over"). */
export function restartOnboarding(owner: StorageOwner, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return writeState(owner, { ...emptyState(new Date().toISOString()), status: 'in-progress' }, storage);
}

/**
 * Complete onboarding: persists the state and writes the profile (create or
 * update). Existing profiles keep their createdAt; only onboarding fields are
 * updated from explicit selections.
 */
export function completeOnboarding(owner: StorageOwner, draft: OnboardingDraft, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const name = validatePreferredName(draft.preferredName);
  if (!name.ok) return { status: 'invalid-data', value: null };
  if (!validGoals(draft.primaryGoals) || !validFocus(draft.currentFocus)) return { status: 'invalid-data', value: null };
  if (draft.initialPath !== undefined && !(ONBOARDING_DESTINATION_IDS as readonly string[]).includes(draft.initialPath)) {
    return { status: 'invalid-data', value: null };
  }
  const nowIso = new Date().toISOString();
  const state: OnboardingState = {
    schemaVersion: ONBOARDING_STORAGE_SCHEMA_VERSION,
    onboardingVersion: ONBOARDING_VERSION,
    status: 'completed',
    currentStep: 5,
    startedAt: nowIso,
    updatedAt: nowIso,
    completedAt: nowIso,
    draft: { ...draft },
  };
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };

  const existingState = readState(owner, storage);
  const storedState: OnboardingState = existingState.status === 'ok'
    ? { ...existingState.value, ...state, startedAt: existingState.value.startedAt ?? nowIso, draft: { ...draft } }
    : state;
  const written = writeState(owner, storedState, storage);
  if (written.status !== 'ok') return written;

  const profileUpdate = updateProfile(owner, {
    preferredName: draft.preferredName,
    primaryGoals: draft.primaryGoals,
    currentFocus: draft.currentFocus,
    initialPath: draft.initialPath,
  }, storage);
  if (profileUpdate.status === 'ok') return written;
  if (profileUpdate.status === 'missing') {
    const created = createAndSaveProfile(owner, {
      preferredName: draft.preferredName,
      primaryGoals: draft.primaryGoals,
      currentFocus: draft.currentFocus,
      initialPath: draft.initialPath,
      onboardingVersion: ONBOARDING_VERSION,
      onboardingCompleted: true,
    }, storage);
    if (created.status !== 'ok') return { status: created.status, value: null };
    return written;
  }
  return { status: profileUpdate.status, value: null };
}

/**
 * "Skip for now": the app stays fully usable, nothing is inferred, and the
 * flow is not automatically re-offered (a gentle offer may live in
 * My BodySignal).
 */
export function skipOnboarding(owner: StorageOwner, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  const nowIso = new Date().toISOString();
  return writeState(owner, {
    ...loaded.value,
    status: 'skipped',
    skippedAt: nowIso,
    draft: loaded.value.draft,
  }, storage);
}

/** "Not now" for the gentle offer: record a deferral so we do not nag. */
export function deferOnboarding(owner: StorageOwner, storage?: StorageLike): OnboardingStorageResult<OnboardingState> {
  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return writeState(owner, { ...loaded.value, status: 'deferred', deferredAt: new Date().toISOString() }, storage);
}

// ---------------------------------------------------------------------------
// Setup continuity
// ---------------------------------------------------------------------------

/**
 * The setup fact that Home's first-run offer depends on.
 *
 * A stored account-level record wins. When there is none (existing users, or a
 * device that has never synced), the record is derived from this device's
 * onboarding state, so v1 users are recognised as already set up without any
 * migration step. Derivation is read-only: nothing is written until a real
 * setup event or a remote adoption explicitly saves it.
 *
 * "Deferred" ("Not now" on the gentle offer) is treated as a skip: the person
 * declined setup, and that decision must travel with the account like a skip.
 */
export function resolveLocalSetupState(
  owner: StorageOwner,
  storage?: StorageLike,
  now: () => string = () => new Date().toISOString(),
): SetupState {
  const stored = loadSetupState(owner, storage);
  if (stored.status === 'ok') return stored.value;

  const onboarding = loadOnboardingState(owner, storage);
  if (onboarding.status === 'ok') {
    const state = onboarding.value;
    if (state.status === 'completed') {
      const at = state.completedAt ?? state.updatedAt;
      return {
        schemaVersion: SETUP_STATE_SCHEMA_VERSION,
        version: SETUP_STATE_VERSION,
        status: 'completed',
        completedAt: at,
        updatedAt: at,
      };
    }
    if (state.status === 'skipped' || state.status === 'deferred') {
      const at = state.skippedAt ?? state.deferredAt ?? state.updatedAt;
      return {
        schemaVersion: SETUP_STATE_SCHEMA_VERSION,
        version: SETUP_STATE_VERSION,
        status: 'skipped',
        skippedAt: at,
        updatedAt: at,
      };
    }
    return emptySetupState(() => state.updatedAt);
  }

  return emptySetupState(now);
}

// ---------------------------------------------------------------------------
// Offer logic (new user vs existing user, never destructive)
// ---------------------------------------------------------------------------

/**
 * True when the owner already has real saved data in any existing store.
 * Existing users without a profile get a "Personalize BodySignal" offer —
 * never the destructive new-user treatment.
 */
export function hasExistingOwnerData(owner: StorageOwner, storage?: StorageLike): boolean {
  const journal = loadJournalEntries(owner, storage);
  if (journal.status === 'loaded' && journal.items.length > 0) return true;
  const snapshots = listAttachmentSnapshots(owner, {}, storage);
  if (snapshots.status === 'loaded' && snapshots.snapshots.length > 0) return true;
  const people = listPersonContexts(owner, storage);
  if (people.status === 'ok' && people.value.length > 0) return true;
  const messages = listMessageLabRecords(owner, {}, storage);
  if (messages.status === 'ok' && messages.value.length > 0) return true;
  const pauses = listPauseRecords(owner, storage);
  if (pauses.status === 'ok' && pauses.value.length > 0) return true;
  const history = listPracticeHistory(owner, storage);
  if (history.status === 'ok' && history.value.length > 0) return true;
  const favorites = listPracticeFavorites(owner, storage);
  if (favorites.status === 'ok' && favorites.value.length > 0) return true;
  return false;
}

export type OnboardingOffer = 'none' | 'new-user' | 'personalize';

/**
 * Decides what Home should offer:
 *  - completed/skipped/deferred → never auto-offer again
 *  - in-progress → the draft exists; offer to continue
 *  - new owner with no data and no profile → gentle new-user offer
 *  - owner with existing data but no profile → "Personalize BodySignal"
 */
export function resolveOnboardingOffer(owner: StorageOwner, storage?: StorageLike): { offer: OnboardingOffer; state: OnboardingState | null } {
  // Setup completed or skipped on ANOTHER device (adopted into the account-level
  // setup record) suppresses the first-run offer here too. Without this, a
  // second device could render a personalized Home while calling the person new.
  const storedSetup = loadSetupState(owner, storage);
  if (storedSetup.status === 'ok' && isSetupSettled(storedSetup.value)) {
    const loaded = readOrEmpty(owner, storage);
    return { offer: 'none', state: loaded.status === 'ok' ? loaded.value : null };
  }

  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { offer: 'none', state: null };
  const state = loaded.value;
  if (state.status === 'completed' || state.status === 'skipped' || state.status === 'deferred') {
    return { offer: 'none', state };
  }
  if (state.status === 'in-progress') {
    return { offer: hasExistingOwnerData(owner, storage) ? 'personalize' : 'new-user', state };
  }
  return { offer: hasExistingOwnerData(owner, storage) ? 'personalize' : 'new-user', state };
}

// ---------------------------------------------------------------------------
// Explicit destination mapping (no opaque algorithm)
// ---------------------------------------------------------------------------

export const ONBOARDING_DESTINATION_IDS = [
  'look-up-symptom',
  'explore-patterns',
  'explore-attachment',
  'tell-what-happened',
  'check-a-message',
  'calm-reset',
  'journal',
  'home',
] as const;
export type OnboardingDestinationId = (typeof ONBOARDING_DESTINATION_IDS)[number];

export interface OnboardingDestination {
  id: OnboardingDestinationId;
  label: string;
  description: string;
  route: 'home' | 'dictionary' | 'patterns' | 'attachment' | 'eventReflection' | 'messageLab' | 'regulation' | 'journal';
}

export const ONBOARDING_DESTINATIONS: Record<OnboardingDestinationId, OnboardingDestination> = {
  'look-up-symptom': { id: 'look-up-symptom', label: 'Look up a symptom', description: 'Browse the medical dictionary', route: 'dictionary' },
  'explore-patterns': { id: 'explore-patterns', label: 'Explore patterns', description: 'Pattern dictionary and repeating loops', route: 'patterns' },
  'explore-attachment': { id: 'explore-attachment', label: 'Explore Attachment', description: 'Attachment dynamics and journey', route: 'attachment' },
  'tell-what-happened': { id: 'tell-what-happened', label: 'Tell me what happened', description: 'Slow one event down', route: 'eventReflection' },
  'check-a-message': { id: 'check-a-message', label: 'Check a message', description: 'Message Lab outgoing or incoming', route: 'messageLab' },
  'calm-reset': { id: 'calm-reset', label: 'Calm & Reset', description: 'Regulation tools for right now', route: 'regulation' },
  'journal': { id: 'journal', label: 'Journal', description: 'Write privately about what you noticed', route: 'journal' },
  'home': { id: 'home', label: 'Just take me Home', description: 'Start from the top', route: 'home' },
};

/**
 * Explicit, documented mapping from selections to suggested destinations.
 * Every matched destination is offered as a visible choice; nothing is chosen
 * by a hidden algorithm — the final pick is always the person's.
 */
export function suggestedDestinations(draft: Pick<OnboardingDraft, 'primaryGoals' | 'currentFocus'>): OnboardingDestinationId[] {
  const goals = new Set<OnboardingGoalId>(draft.primaryGoals);
  const focus = new Set<FocusAreaId>(draft.currentFocus);
  const matched: OnboardingDestinationId[] = [];
  const add = (id: OnboardingDestinationId) => { if (!matched.includes(id)) matched.push(id); };

  const bodySignals = goals.has('understand-body') || goals.has('make-sense-of-symptoms') || focus.has('body-symptoms');
  const relationshipSignals = goals.has('understand-relationships') || goals.has('going-through-something') || focus.has('relationships') || focus.has('attachment') || focus.has('communication');
  const patternSignals = goals.has('understand-repeating-patterns') || focus.has('repeating-patterns');
  const overwhelmSignals = goals.has('help-when-overwhelmed') || focus.has('stress-overwhelm') || focus.has('emotional-regulation');
  const journalSignals = goals.has('journal-and-track') || focus.has('self-understanding');

  if (bodySignals) add('look-up-symptom');
  if (relationshipSignals) { add('check-a-message'); add('explore-attachment'); }
  if (patternSignals) add('explore-patterns');
  if (overwhelmSignals) add('calm-reset');
  if (journalSignals) add('journal');
  if (goals.has('going-through-something')) add('tell-what-happened');

  add('home');
  return matched;
}

// ---------------------------------------------------------------------------
// v2 consolidation: five focus buckets → profile + Home selections
// ---------------------------------------------------------------------------
//
// The v2 flow asks ONE personalization question (what feels most important?) and
// ONE navigation question (where should BodySignal start?). The five buckets are
// mapped onto the existing, strictly-validated goal/focus catalogs so nothing
// about the v1 domain or its suites changes, and Home gets the richer v2 focus
// areas through `homePreferencesStorage`.

export type OnboardingBucketId = 'body' | 'relationships' | 'stress-emotions' | 'patterns' | 'explore';
export const ONBOARDING_BUCKET_IDS: OnboardingBucketId[] = ['body', 'relationships', 'stress-emotions', 'patterns', 'explore'];

/** Documented, explicit mapping. `explore` deliberately selects nothing. */
export const BUCKET_TO_GOALS: Record<OnboardingBucketId, OnboardingGoalId[]> = {
  body: ['understand-body', 'make-sense-of-symptoms'],
  relationships: ['understand-relationships', 'going-through-something'],
  'stress-emotions': ['help-when-overwhelmed'],
  patterns: ['understand-repeating-patterns'],
  explore: [],
};

export const BUCKET_TO_FOCUS: Record<OnboardingBucketId, FocusAreaId[]> = {
  body: ['body-symptoms'],
  relationships: ['relationships', 'attachment'],
  'stress-emotions': ['stress-overwhelm', 'emotional-regulation'],
  patterns: ['repeating-patterns'],
  explore: ['not-sure-yet'],
};

export interface BucketSelectionResult {
  primaryGoals: OnboardingGoalId[];
  currentFocus: FocusAreaId[];
}

/**
 * Expands bucket selections into the v1 goal/focus catalogs, capped at the v1
 * maximums (4 each) so a saved draft is always valid. `explore` contributes only
 * the neutral `not-sure-yet` focus, which orders nothing.
 */
export function bucketsToProfileSelections(buckets: readonly OnboardingBucketId[]): BucketSelectionResult {
  const valid = buckets.filter((bucket) => ONBOARDING_BUCKET_IDS.includes(bucket));
  const makesSense = valid.includes('body') && valid.includes('stress-emotions');
  const goals: OnboardingGoalId[] = [];
  const focus: FocusAreaId[] = [];
  for (const bucket of valid) {
    for (const goal of BUCKET_TO_GOALS[bucket]) {
      // `make-sense-of-symptoms` duplicates `understand-body`'s ordering signal;
      // keep one so the 4-goal cap is not spent on the same emphasis.
      if (makesSense && goal === 'make-sense-of-symptoms') continue;
      if (!goals.includes(goal)) goals.push(goal);
    }
    for (const area of BUCKET_TO_FOCUS[bucket]) if (!focus.includes(area)) focus.push(area);
  }
  return { primaryGoals: goals.slice(0, MAX_GOALS), currentFocus: focus.slice(0, MAX_FOCUS) };
}

/** v2 "where should BodySignal start" → the v1 destination record. */
export const ENTRY_TO_DESTINATION: Record<'explore' | 'help-now' | 'journal' | 'home', OnboardingDestinationId> = {
  explore: 'look-up-symptom',
  'help-now': 'calm-reset',
  journal: 'journal',
  home: 'home',
};

// ---------------------------------------------------------------------------
// Account cleanup
// ---------------------------------------------------------------------------

export function clearOnboardingData(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
