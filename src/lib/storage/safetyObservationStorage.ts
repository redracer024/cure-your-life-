// Saved Safety Observations — owner-scoped, versioned, local-only.
//
// The save unit is an OBSERVATION of conduct or context, never a label on a
// person:
//   "I noticed the promises keep arriving before anything changes" — representable
//   "my partner IS a Predator"                          — NOT representable:
//       there is no field for a person label, a partner verdict, a diagnosis,
//       a score, or a role assignment anywhere in this schema.
//
// Conventions follow dynamicObservationStorage / savedPatternStorage /
// attachmentEventStorage: opaque owner namespace, explicit write only (saving
// is always a deliberate user action), deletable, never scored, never synced
// into profile claims, never used for inference. The storage key is separate
// from saved-pattern and dynamic-observation storage so the three save models
// can never mix (pinned by tests/safety-construct-storage.ts).

import { getOwnerKey, type StorageLike, type StorageOwner } from './ownerScopedStorage';

export const SAFETY_OBSERVATION_STORAGE_KEY = 'bodysignal-safety-observations';
export const SAFETY_OBSERVATION_STORAGE_VERSION = 'v1';
export const SAFETY_OBSERVATION_SCHEMA_VERSION = 1;
export const SAFETY_OBSERVATION_LIMIT = 100;
export const SAFETY_OBSERVATION_MAX_LENGTH = 1000;

export interface SafetyObservationRecord {
  id: string;
  /** Opaque owner namespace. Never rendered. */
  ownerId: string;
  /** Safety construct id — registry ids only, never a person id. */
  safetyConstructId: string;
  /** Optional relationship/person context this observation belongs to. */
  personContextId?: string;
  /** Free observation text, first person, ≤ 1000 chars. */
  observation: string;
  /** When the observation was noticed (ISO). Defaults to save time. */
  observedAt: string;
  /** Optional marker that the construct's unscored reflection was worked through. */
  reflected?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SafetyObservationStore {
  schemaVersion: typeof SAFETY_OBSERVATION_SCHEMA_VERSION;
  observations: SafetyObservationRecord[];
}

export type SafetyObservationStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

export interface SaveSafetyObservationInput {
  safetyConstructId: string;
  observation: string;
  personContextId?: string;
  observedAt?: string;
  reflected?: boolean;
}

export interface SafetyObservationOptions {
  storage?: StorageLike;
  /** When provided, safetyConstructId must be a known construct id. */
  knownConstructIds?: ReadonlySet<string>;
}

const CONSTRUCT_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ENTRY_ID_RE = /^safeobs_[a-zA-Z0-9_-]{6,90}$/;
const CONTEXT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

/** Fields that must never exist in a record — no person verdicts, ever. */
export const FORBIDDEN_SAFETY_OBSERVATION_KEYS = [
  'personLabel',
  'partnerLabel',
  'score',
  'diagnosis',
  'verdict',
  'roleAssigned',
  'isPredator',
] as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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
  return getOwnerKey(SAFETY_OBSERVATION_STORAGE_KEY, SAFETY_OBSERVATION_STORAGE_VERSION, owner);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `safeobs_${crypto.randomUUID()}`;
  return `safeobs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function isObservationRecord(value: unknown, ownerKey: string): value is SafetyObservationRecord {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !ENTRY_ID_RE.test(value.id)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (typeof value.safetyConstructId !== 'string' || !CONSTRUCT_ID_RE.test(value.safetyConstructId)) return false;
  if (typeof value.observation !== 'string' || !value.observation.trim() || value.observation.length > SAFETY_OBSERVATION_MAX_LENGTH) return false;
  if (!validIso(value.observedAt) || !validIso(value.createdAt) || !validIso(value.updatedAt)) return false;
  if (value.personContextId !== undefined && (typeof value.personContextId !== 'string' || !CONTEXT_ID_RE.test(value.personContextId))) return false;
  if (value.reflected !== undefined && typeof value.reflected !== 'boolean') return false;
  // Language contract: the schema has no person-label / score / verdict field.
  return !FORBIDDEN_SAFETY_OBSERVATION_KEYS.some((key) => key in value);
}

function read(owner: StorageOwner, options?: SafetyObservationOptions): SafetyObservationStorageResult<SafetyObservationStore> {
  const target = storageFor(options?.storage);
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
    if (!isObject(parsed) || parsed.schemaVersion !== SAFETY_OBSERVATION_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(parsed.observations) || !parsed.observations.every((entry) => isObservationRecord(entry, keyFor(owner)))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: parsed as unknown as SafetyObservationStore };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function readOrEmpty(owner: StorageOwner, options?: SafetyObservationOptions): SafetyObservationStorageResult<SafetyObservationStore> {
  const loaded = read(owner, options);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: { schemaVersion: SAFETY_OBSERVATION_SCHEMA_VERSION, observations: [] } };
  return loaded;
}

function write(owner: StorageOwner, store: SafetyObservationStore, options?: SafetyObservationOptions): SafetyObservationStorageResult<SafetyObservationStore> {
  const target = storageFor(options?.storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ ...store, schemaVersion: SAFETY_OBSERVATION_SCHEMA_VERSION } satisfies SafetyObservationStore));
    return { status: 'ok', value: store };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

/** Explicit save of one observation. Never inferred, never scored. */
export function saveSafetyObservation(
  owner: StorageOwner,
  input: SaveSafetyObservationInput,
  options?: SafetyObservationOptions,
): SafetyObservationStorageResult<SafetyObservationRecord> {
  if (typeof input.safetyConstructId !== 'string' || !CONSTRUCT_ID_RE.test(input.safetyConstructId)) return { status: 'invalid-data', value: null };
  if (options?.knownConstructIds && !options.knownConstructIds.has(input.safetyConstructId)) return { status: 'invalid-data', value: null };
  const observation = input.observation.replace(/\s+$/g, '').trim();
  if (!observation || observation.length > SAFETY_OBSERVATION_MAX_LENGTH) return { status: 'invalid-data', value: null };
  if (input.personContextId !== undefined && !CONTEXT_ID_RE.test(input.personContextId)) return { status: 'invalid-data', value: null };
  if (input.observedAt !== undefined && !validIso(input.observedAt)) return { status: 'invalid-data', value: null };
  const loaded = readOrEmpty(owner, options);
  if (loaded.status !== 'ok') return loaded;

  const now = new Date().toISOString();
  const record: SafetyObservationRecord = {
    id: makeId(),
    ownerId: keyFor(owner),
    safetyConstructId: input.safetyConstructId,
    ...(input.personContextId ? { personContextId: input.personContextId } : {}),
    observation,
    observedAt: input.observedAt ?? now,
    ...(input.reflected !== undefined ? { reflected: input.reflected } : {}),
    createdAt: now,
    updatedAt: now,
  };
  if (!isObservationRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(
    owner,
    { ...loaded.value, observations: [record, ...loaded.value.observations].slice(0, SAFETY_OBSERVATION_LIMIT) },
    options,
  );
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function listSafetyObservations(
  owner: StorageOwner,
  filter?: { safetyConstructId?: string },
  options?: SafetyObservationOptions,
): SafetyObservationStorageResult<SafetyObservationRecord[]> {
  const loaded = read(owner, options);
  if (loaded.status !== 'ok') return loaded;
  const all = loaded.value.observations.filter((entry) => !filter?.safetyConstructId || entry.safetyConstructId === filter.safetyConstructId);
  return { status: 'ok', value: [...all].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
}

export function deleteSafetyObservation(
  owner: StorageOwner,
  id: string,
  options?: SafetyObservationOptions,
): SafetyObservationStorageResult<null> {
  const loaded = read(owner, options);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.observations.some((entry) => entry.id === id)) return { status: 'missing', value: null };
  const saved = write(
    owner,
    { ...loaded.value, observations: loaded.value.observations.filter((entry) => entry.id !== id) },
    options,
  );
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

/** Account cleanup: removes the whole owner namespace. Tolerates malformed data. */
export function clearSafetyObservationData(owner: StorageOwner, options?: SafetyObservationOptions): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(options?.storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
