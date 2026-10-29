// Saved Relationship Dynamic observations — owner-scoped, versioned, local-only
// (Genre 10 model Part X, brief §27/§28).
//
// The save unit is an OBSERVATION OF A LOOP, never a label on a person:
//   "I see a demand-withdraw loop in this relationship"  — representable
//   "my partner is a Withdrawer"                         — NOT representable:
//       there is no field for a person label, a diagnosis, a score, or a
//       partner verdict anywhere in this schema.
//
// Conventions follow attachmentEventStorage / savedPatternStorage: opaque
// owner namespace, explicit write only (saving is always a deliberate user
// action), deletable, never scored, never synced into attachment or profile
// claims, never used for inference.

import { getOwnerKey, type StorageLike, type StorageOwner } from './ownerScopedStorage';

export const DYNAMIC_OBSERVATION_STORAGE_KEY = 'bodysignal-dynamic-observations';
export const DYNAMIC_OBSERVATION_STORAGE_VERSION = 'v1';
export const DYNAMIC_OBSERVATION_SCHEMA_VERSION = 1;
export const DYNAMIC_OBSERVATION_LIMIT = 100;
export const DYNAMIC_OBSERVATION_MAX_LENGTH = 1000;
export const DYNAMIC_OBSERVATION_POSITIONS_MAX = 12;

export interface DynamicObservationRecord {
  id: string;
  /** Opaque owner namespace. Never rendered. */
  ownerId: string;
  /** Relationship dynamic id — registry ids only, never a person id. */
  dynamicId: string;
  /** Optional relationship/person context this observation belongs to. */
  personContextId?: string;
  /** Free observation text, first person, ≤ 1000 chars. */
  observation: string;
  /** Optional position ids noticed IN that dynamic (interaction positions). */
  positionsNoticed?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DynamicObservationStore {
  schemaVersion: typeof DYNAMIC_OBSERVATION_SCHEMA_VERSION;
  observations: DynamicObservationRecord[];
}

export type DynamicObservationStorageResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

export interface SaveDynamicObservationInput {
  dynamicId: string;
  observation: string;
  personContextId?: string;
  positionsNoticed?: string[];
}

export interface DynamicObservationOptions {
  storage?: StorageLike;
  /** When provided, dynamicId must be a registry id (brief §27). */
  knownDynamicIds?: ReadonlySet<string>;
  /** When provided, positionsNoticed must be ids of that dynamic. */
  knownPositionIds?: ReadonlySet<string>;
}

const DYNAMIC_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ENTRY_ID_RE = /^dynobs_[a-zA-Z0-9_-]{6,90}$/;
const CONTEXT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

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
  return getOwnerKey(DYNAMIC_OBSERVATION_STORAGE_KEY, DYNAMIC_OBSERVATION_STORAGE_VERSION, owner);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `dynobs_${crypto.randomUUID()}`;
  return `dynobs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function validIso(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function isObservationRecord(value: unknown, ownerKey: string): value is DynamicObservationRecord {
  if (!isObject(value)) return false;
  if (typeof value.id !== 'string' || !ENTRY_ID_RE.test(value.id)) return false;
  if (value.ownerId !== ownerKey) return false;
  if (typeof value.dynamicId !== 'string' || !DYNAMIC_ID_RE.test(value.dynamicId)) return false;
  if (typeof value.observation !== 'string' || !value.observation.trim() || value.observation.length > DYNAMIC_OBSERVATION_MAX_LENGTH) return false;
  if (!validIso(value.createdAt) || !validIso(value.updatedAt)) return false;
  if (value.personContextId !== undefined && (typeof value.personContextId !== 'string' || !CONTEXT_ID_RE.test(value.personContextId))) return false;
  if (value.positionsNoticed !== undefined) {
    if (!Array.isArray(value.positionsNoticed) || value.positionsNoticed.length > DYNAMIC_OBSERVATION_POSITIONS_MAX) return false;
    if (!value.positionsNoticed.every((entry) => typeof entry === 'string' && DYNAMIC_ID_RE.test(entry))) return false;
  }
  // Language contract: the schema has no person-label / score / verdict field.
  const forbiddenKeys = ['personLabel', 'partnerLabel', 'score', 'diagnosis', 'verdict', 'roleAssigned'];
  return !forbiddenKeys.some((key) => key in value);
}

function read(owner: StorageOwner, options?: DynamicObservationOptions): DynamicObservationStorageResult<DynamicObservationStore> {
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
    if (!isObject(parsed) || parsed.schemaVersion !== DYNAMIC_OBSERVATION_SCHEMA_VERSION) return { status: 'invalid-data', value: null };
    if (!Array.isArray(parsed.observations) || !parsed.observations.every((entry) => isObservationRecord(entry, keyFor(owner)))) return { status: 'invalid-data', value: null };
    return { status: 'ok', value: parsed as unknown as DynamicObservationStore };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function readOrEmpty(owner: StorageOwner, options?: DynamicObservationOptions): DynamicObservationStorageResult<DynamicObservationStore> {
  const loaded = read(owner, options);
  if (loaded.status === 'ok') return loaded;
  if (loaded.status === 'missing') return { status: 'ok', value: { schemaVersion: DYNAMIC_OBSERVATION_SCHEMA_VERSION, observations: [] } };
  return loaded;
}

function write(owner: StorageOwner, store: DynamicObservationStore, options?: DynamicObservationOptions): DynamicObservationStorageResult<DynamicObservationStore> {
  const target = storageFor(options?.storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ ...store, schemaVersion: DYNAMIC_OBSERVATION_SCHEMA_VERSION } satisfies DynamicObservationStore));
    return { status: 'ok', value: store };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

/** Explicit save of one observation. Never inferred, never scored. */
export function saveDynamicObservation(
  owner: StorageOwner,
  input: SaveDynamicObservationInput,
  options?: DynamicObservationOptions,
): DynamicObservationStorageResult<DynamicObservationRecord> {
  if (typeof input.dynamicId !== 'string' || !DYNAMIC_ID_RE.test(input.dynamicId)) return { status: 'invalid-data', value: null };
  if (options?.knownDynamicIds && !options.knownDynamicIds.has(input.dynamicId)) return { status: 'invalid-data', value: null };
  const observation = input.observation.replace(/\s+$/g, '').trim();
  if (!observation || observation.length > DYNAMIC_OBSERVATION_MAX_LENGTH) return { status: 'invalid-data', value: null };
  if (input.personContextId !== undefined && !CONTEXT_ID_RE.test(input.personContextId)) return { status: 'invalid-data', value: null };
  if (input.positionsNoticed !== undefined) {
    if (input.positionsNoticed.length > DYNAMIC_OBSERVATION_POSITIONS_MAX) return { status: 'invalid-data', value: null };
    if (!input.positionsNoticed.every((id) => DYNAMIC_ID_RE.test(id))) return { status: 'invalid-data', value: null };
    if (options?.knownPositionIds && input.positionsNoticed.some((id) => !options.knownPositionIds!.has(id))) return { status: 'invalid-data', value: null };
  }
  const loaded = readOrEmpty(owner, options);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };

  const now = new Date().toISOString();
  const record: DynamicObservationRecord = {
    id: makeId(),
    ownerId: keyFor(owner),
    dynamicId: input.dynamicId,
    ...(input.personContextId ? { personContextId: input.personContextId } : {}),
    observation,
    ...(input.positionsNoticed && input.positionsNoticed.length > 0 ? { positionsNoticed: [...input.positionsNoticed] } : {}),
    createdAt: now,
    updatedAt: now,
  };
  if (!isObservationRecord(record, keyFor(owner))) return { status: 'invalid-data', value: null };
  const saved = write(
    owner,
    { ...loaded.value, observations: [record, ...loaded.value.observations].slice(0, DYNAMIC_OBSERVATION_LIMIT) },
    options,
  );
  return saved.status === 'ok' ? { status: 'ok', value: record } : { status: saved.status, value: null };
}

export function listDynamicObservations(
  owner: StorageOwner,
  filter?: { dynamicId?: string },
  options?: DynamicObservationOptions,
): DynamicObservationStorageResult<DynamicObservationRecord[]> {
  const loaded = read(owner, options);
  if (loaded.status !== 'ok') return loaded;
  const all = loaded.value.observations.filter((entry) => !filter?.dynamicId || entry.dynamicId === filter.dynamicId);
  return { status: 'ok', value: [...all].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
}

export function deleteDynamicObservation(
  owner: StorageOwner,
  id: string,
  options?: DynamicObservationOptions,
): DynamicObservationStorageResult<null> {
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
export function clearDynamicObservationData(owner: StorageOwner, options?: DynamicObservationOptions): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = storageFor(options?.storage);
  if (!target) return 'unavailable';
  try {
    target.removeItem(keyFor(owner));
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}
