// Product feedback + contextual micro-feedback storage.
//
// Submission truthfulness: this build has NO feedback backend. Nothing here
// ever claims "sent". Records are saved locally with submissionStatus
// 'saved-locally', and the UI must present them as saved-on-device with
// submission unavailable. A future endpoint flips status to 'submitted' and
// nothing else in this contract changes.
//
// Privacy: technical context is an explicit ALLOWLIST of low-risk fields.
// Unknown keys are rejected on write, so journal text, message text, timeline
// records, assessment answers, health entries, and drafts can never ride along.
// There is no screenshot/file upload.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const FEEDBACK_STORAGE_KEY = 'bodysignal-product-feedback';
export const FEEDBACK_STORAGE_VERSION = 'v1';
export const FEEDBACK_STORAGE_SCHEMA_VERSION = 1;

export const FEEDBACK_RECORD_LIMIT = 25;
export const MICRO_FEEDBACK_RECORD_LIMIT = 50;

export const FEEDBACK_MESSAGE_MAX_LENGTH = 4000;
export const FEEDBACK_TITLE_MAX_LENGTH = 120;
export const MICRO_FEEDBACK_NOTE_MAX_LENGTH = 400;

export const FEEDBACK_CATEGORIES = [
  'not-working',
  'confusing',
  'idea',
  'feature-request',
  'content-feedback',
  'privacy-safety',
  'other',
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  'not-working': 'Something isn’t working',
  'confusing': 'Something is confusing',
  'idea': 'I have an idea',
  'feature-request': 'I want this feature',
  'content-feedback': 'Content feedback',
  'privacy-safety': 'Privacy or safety concern',
  'other': 'Other',
};

export const FEEDBACK_IMPORTANCE_LEVELS = ['nice-to-have', 'useful', 'important', 'use-constantly'] as const;
export type FeedbackImportance = (typeof FEEDBACK_IMPORTANCE_LEVELS)[number];

export const FEEDBACK_IMPORTANCE_LABELS: Record<FeedbackImportance, string> = {
  'nice-to-have': 'Nice to have',
  'useful': 'Useful',
  'important': 'Important',
  'use-constantly': 'I’d use this constantly',
};

export const MICRO_FEEDBACK_RESPONSES = ['useful', 'somewhat', 'not-useful'] as const;
export type MicroFeedbackResponse = (typeof MICRO_FEEDBACK_RESPONSES)[number];

export const MICRO_FEEDBACK_RESPONSE_LABELS: Record<MicroFeedbackResponse, string> = {
  'useful': 'Yes',
  'somewhat': 'Somewhat',
  'not-useful': 'No',
};

export type FeedbackSubmissionStatus = 'saved-locally' | 'submitted';

export interface FeedbackTechnicalContext {
  /** App/package version when available. */
  appVersion?: string;
  /** Current route or section id, e.g. 'home' | 'messageLab'. */
  route: string;
  /** Coarse device class: 'phone' | 'tablet' | 'desktop'. */
  deviceClass: string;
  /** Coarse browser family, e.g. 'chromium' | 'firefox' | 'webkit'. */
  browserFamily: string;
  createdAt: string;
  /** Whether the person was signed in when writing feedback. */
  authState: 'authenticated' | 'anonymous';
}

export interface FeedbackFeatureIdeaDetails {
  /** “What would you like BodySignal to do?” */
  wantsWhat?: string;
  /** “What problem would this solve for you?” */
  problemSolved?: string;
  /** “Where would you expect to find it?” */
  expectedLocation?: string;
}

export interface ProductFeedback {
  id: string;
  /** Opaque hashed owner namespace. Never rendered. */
  ownerId?: string;
  category: FeedbackCategory;
  title?: string;
  message: string;
  featureIdeaDetails?: FeedbackFeatureIdeaDetails;
  importance?: FeedbackImportance;
  /** Explicit permission to be contacted. No contact data is collected here. */
  contactPermission: boolean;
  technicalContext: FeedbackTechnicalContext;
  createdAt: string;
  submissionStatus: FeedbackSubmissionStatus;
}

export interface MicroFeedbackRecord {
  id: string;
  /** Opaque hashed owner namespace. Never rendered. */
  ownerId: string;
  surfaceId: string;
  response: MicroFeedbackResponse;
  note?: string;
  createdAt: string;
  submissionStatus: FeedbackSubmissionStatus;
}

export interface FeedbackStore {
  schemaVersion: typeof FEEDBACK_STORAGE_SCHEMA_VERSION;
  records: ProductFeedback[];
  microFeedback: MicroFeedbackRecord[];
}

export type FeedbackStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const FEEDBACK_ID_RE = /^pf_[a-zA-Z0-9_-]{6,90}$/;
const MICRO_ID_RE = /^pmf_[a-zA-Z0-9_-]{6,90}$/;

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
  return getOwnerKey(FEEDBACK_STORAGE_KEY, FEEDBACK_STORAGE_VERSION, owner);
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `${prefix}_${crypto.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/g;

function cleanText(value: string): string {
  return value.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim();
}

export function isValidTechnicalContext(value: unknown): value is FeedbackTechnicalContext {
  if (!isObject(value)) return false;
  // Allowlist: exactly these keys, nothing else. Extra keys (which could carry
  // private content) invalidate the record instead of being silently kept.
  const allowedKeys = ['appVersion', 'route', 'deviceClass', 'browserFamily', 'createdAt', 'authState'];
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) return false;
  }
  if (value.appVersion !== undefined && (typeof value.appVersion !== 'string' || value.appVersion.length > 40)) return false;
  if (typeof value.route !== 'string' || value.route.length === 0 || value.route.length > 80) return false;
  if (typeof value.deviceClass !== 'string' || !['phone', 'tablet', 'desktop', 'unknown'].includes(value.deviceClass)) return false;
  if (typeof value.browserFamily !== 'string' || value.browserFamily.length === 0 || value.browserFamily.length > 40) return false;
  if (!validIso(value.createdAt)) return false;
  if (!['authenticated', 'anonymous'].includes(value.authState as string)) return false;
  return true;
}

function isFeatureIdeaDetails(value: unknown): value is FeedbackFeatureIdeaDetails {
  if (value === undefined) return true;
  if (!isObject(value)) return false;
  for (const key of Object.keys(value)) {
    if (!['wantsWhat', 'problemSolved', 'expectedLocation'].includes(key)) return false;
    const text = value[key];
    if (text !== undefined && (typeof text !== 'string' || text.length > FEEDBACK_MESSAGE_MAX_LENGTH)) return false;
  }
  return true;
}

function isRecord(value: unknown, ownerKey: string): value is ProductFeedback {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !FEEDBACK_ID_RE.test(value.id)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (!(FEEDBACK_CATEGORIES as readonly string[]).includes(value.category as string)) return false;
  if (typeof value.message !== 'string' || value.message.length === 0 || value.message.length > FEEDBACK_MESSAGE_MAX_LENGTH) return false;
  if (value.title !== undefined && (typeof value.title !== 'string' || value.title.length > FEEDBACK_TITLE_MAX_LENGTH)) return false;
  if (!isFeatureIdeaDetails(value.featureIdeaDetails)) return false;
  if (value.importance !== undefined && !(FEEDBACK_IMPORTANCE_LEVELS as readonly string[]).includes(value.importance as string)) return false;
  if (typeof value.contactPermission !== 'boolean') return false;
  if (!isValidTechnicalContext(value.technicalContext)) return false;
  if (!validIso(value.createdAt)) return false;
  if (!['saved-locally', 'submitted'].includes(value.submissionStatus as string)) return false;
  return true;
}

function isMicroRecord(value: unknown, ownerKey: string): value is MicroFeedbackRecord {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !MICRO_ID_RE.test(value.id)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (!(MICRO_FEEDBACK_RESPONSES as readonly string[]).includes(value.response as string)) return false;
  if (typeof value.surfaceId !== 'string' || value.surfaceId.length === 0 || value.surfaceId.length > 80) return false;
  if (value.note !== undefined && (typeof value.note !== 'string' || value.note.length > MICRO_FEEDBACK_NOTE_MAX_LENGTH)) return false;
  if (!validIso(value.createdAt)) return false;
  if (!['saved-locally', 'submitted'].includes(value.submissionStatus as string)) return false;
  return true;
}

function emptyStore(): FeedbackStore {
  return { schemaVersion: FEEDBACK_STORAGE_SCHEMA_VERSION, records: [], microFeedback: [] };
}

function read(owner: StorageOwner, storage?: StorageLike): FeedbackStorageResult<FeedbackStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  const key = keyFor(owner);
  let raw: string | null;
  try {
    raw = target.getItem(key);
  } catch {
    return { status: 'unavailable', value: null };
  }
  if (raw === null) return { status: 'missing', value: null };
  try {
    const value: unknown = JSON.parse(raw);
    if (!isObject(value) || value.schemaVersion !== FEEDBACK_STORAGE_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(value.records) || !value.records.every((record) => isRecord(record, key))) return { status: 'invalid-data', value: null };
    if (!Array.isArray(value.microFeedback) || !value.microFeedback.every((record) => isMicroRecord(record, key))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: value as unknown as FeedbackStore };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function readOrEmpty(owner: StorageOwner, storage?: StorageLike): FeedbackStorageResult<FeedbackStore> {
  const loaded = read(owner, storage);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: emptyStore() };
  return loaded;
}

function write(owner: StorageOwner, store: FeedbackStore, storage?: StorageLike): FeedbackStorageResult<FeedbackStore> {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ ...store, schemaVersion: FEEDBACK_STORAGE_SCHEMA_VERSION } satisfies FeedbackStore));
    return { status: 'ok', value: store };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

// ---------------------------------------------------------------------------
// Product feedback
// ---------------------------------------------------------------------------

export interface SaveFeedbackInput {
  category: FeedbackCategory;
  title?: string;
  message: string;
  featureIdeaDetails?: FeedbackFeatureIdeaDetails;
  importance?: FeedbackImportance;
  contactPermission?: boolean;
  technicalContext: FeedbackTechnicalContext;
  createdAt?: string;
}

export type SaveFeedbackStatus = 'ok' | 'missing' | 'unavailable' | 'invalid-data' | 'write-failed';

/**
 * Saves feedback with the truthful 'saved-locally' status. There is no
 * submission endpoint in this build; nothing here can report 'submitted'.
 */
export function saveProductFeedback(owner: StorageOwner, input: SaveFeedbackInput, storage?: StorageLike): { status: SaveFeedbackStatus; value: ProductFeedback | null } {
  if (!(FEEDBACK_CATEGORIES as readonly string[]).includes(input.category)) return { status: 'invalid-data', value: null };
  const message = typeof input.message === 'string' ? input.message.replace(/\s+$/g, '') : '';
  if (message.length === 0 || message.length > FEEDBACK_MESSAGE_MAX_LENGTH) return { status: 'invalid-data', value: null };
  const title = input.title !== undefined ? cleanText(input.title) : undefined;
  if (title !== undefined && title.length > FEEDBACK_TITLE_MAX_LENGTH) return { status: 'invalid-data', value: null };
  if (input.importance !== undefined && !(FEEDBACK_IMPORTANCE_LEVELS as readonly string[]).includes(input.importance)) return { status: 'invalid-data', value: null };
  if (!isValidTechnicalContext(input.technicalContext)) return { status: 'invalid-data', value: null };
  if (input.featureIdeaDetails !== undefined && !isFeatureIdeaDetails(input.featureIdeaDetails)) return { status: 'invalid-data', value: null };

  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };

  const record: ProductFeedback = {
    id: makeId('pf'),
    ownerId: keyFor(owner),
    category: input.category,
    message,
    ...(title ? { title } : {}),
    ...(input.featureIdeaDetails ? { featureIdeaDetails: input.featureIdeaDetails } : {}),
    ...(input.importance ? { importance: input.importance } : {}),
    contactPermission: input.contactPermission === true,
    technicalContext: input.technicalContext,
    createdAt: input.createdAt ?? new Date().toISOString(),
    submissionStatus: 'saved-locally',
  };
  if (!isRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };

  const records = [record, ...loaded.value.records].slice(0, FEEDBACK_RECORD_LIMIT);
  const saved = write(owner, { ...loaded.value, records }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function listProductFeedback(owner: StorageOwner, storage?: StorageLike): FeedbackStorageResult<ProductFeedback[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value.records].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
}

export function deleteProductFeedback(owner: StorageOwner, feedbackId: string, storage?: StorageLike): FeedbackStorageResult<null> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.records.some((record) => record.id === feedbackId)) return { status: 'missing', value: null };
  const saved = write(owner, { ...loaded.value, records: loaded.value.records.filter((record) => record.id !== feedbackId) }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

// ---------------------------------------------------------------------------
// Micro-feedback ("Was this useful?")
// ---------------------------------------------------------------------------

export interface SaveMicroFeedbackInput {
  surfaceId: string;
  response: MicroFeedbackResponse;
  note?: string;
  createdAt?: string;
}

export function saveMicroFeedback(owner: StorageOwner, input: SaveMicroFeedbackInput, storage?: StorageLike): { status: SaveFeedbackStatus; value: MicroFeedbackRecord | null } {
  if (typeof input.surfaceId !== 'string' || input.surfaceId.length === 0 || input.surfaceId.length > 80) return { status: 'invalid-data', value: null };
  if (!(MICRO_FEEDBACK_RESPONSES as readonly string[]).includes(input.response)) return { status: 'invalid-data', value: null };
  const note = input.note !== undefined ? cleanText(input.note) : undefined;
  if (note !== undefined && note.length > MICRO_FEEDBACK_NOTE_MAX_LENGTH) return { status: 'invalid-data', value: null };

  const loaded = readOrEmpty(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const record: MicroFeedbackRecord = {
    id: makeId('pmf'),
    ownerId: keyFor(owner),
    surfaceId: input.surfaceId,
    response: input.response,
    createdAt: input.createdAt ?? new Date().toISOString(),
    submissionStatus: 'saved-locally',
    ...(note ? { note } : {}),
  };
  if (!isMicroRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };
  const microFeedback = [record, ...loaded.value.microFeedback].slice(0, MICRO_FEEDBACK_RECORD_LIMIT);
  const saved = write(owner, { ...loaded.value, microFeedback }, storage);
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function listMicroFeedback(owner: StorageOwner, storage?: StorageLike): FeedbackStorageResult<MicroFeedbackRecord[]> {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: [...loaded.value.microFeedback].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
}

/** Has this person already rated a surface? Surfaces ask once per owner. */
export function hasMicroFeedbackForSurface(owner: StorageOwner, surfaceId: string, storage?: StorageLike): boolean {
  const loaded = read(owner, storage);
  if (loaded.status !== 'ok') return false;
  return loaded.value.microFeedback.some((record) => record.surfaceId === surfaceId);
}

// ---------------------------------------------------------------------------
// Account cleanup
// ---------------------------------------------------------------------------

export function clearFeedbackData(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
