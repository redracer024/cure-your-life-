import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const PERSON_CONTEXT_STORAGE_KEY = 'bodysignal-person-contexts';
export const PERSON_CONTEXT_STORAGE_VERSION = 'v1';
export const PERSON_CONTEXT_SCHEMA_VERSION = 1;

export const RELATIONSHIP_TYPES = [
  'dating', 'partner', 'spouse', 'situationship', 'long-distance', 'ex', 'friend', 'family', 'coworker', 'other',
] as const;
export type RelationshipType = typeof RELATIONSHIP_TYPES[number];

export interface BodySignalPersonContext {
  id: string;
  /** Opaque owner namespace, never the raw account id. */
  ownerId: string;
  displayName: string;
  relationshipType: RelationshipType;
  customRelationshipLabel?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

interface PersonEnvelope {
  schemaVersion: typeof PERSON_CONTEXT_SCHEMA_VERSION;
  people: BodySignalPersonContext[];
}

export type PersonStorageResult<T> = { status: 'ok'; value: T } | { status: 'missing' | 'unavailable' | 'invalid-data' | 'write-failed'; value: null };

function getStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
}

function keyFor(owner: StorageOwner): string {
  return getOwnerKey(PERSON_CONTEXT_STORAGE_KEY, PERSON_CONTEXT_STORAGE_VERSION, owner);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isRelationshipType(value: unknown): value is RelationshipType {
  return typeof value === 'string' && (RELATIONSHIP_TYPES as readonly string[]).includes(value);
}

function isPerson(value: unknown, ownerKey: string): value is BodySignalPersonContext {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(value.id) &&
    value.ownerId === ownerKey && typeof value.displayName === 'string' && value.displayName.trim().length > 0 && value.displayName.length <= 80 &&
    isRelationshipType(value.relationshipType) &&
    (value.customRelationshipLabel === undefined || (typeof value.customRelationshipLabel === 'string' && value.customRelationshipLabel.length <= 80)) &&
    (value.notes === undefined || (typeof value.notes === 'string' && value.notes.length <= 1000)) &&
    typeof value.createdAt === 'string' && Number.isFinite(Date.parse(value.createdAt)) &&
    typeof value.updatedAt === 'string' && Number.isFinite(Date.parse(value.updatedAt)) &&
    (value.archivedAt === undefined || (typeof value.archivedAt === 'string' && Number.isFinite(Date.parse(value.archivedAt))));
}

function readPeople(owner: StorageOwner, storage?: StorageLike): PersonStorageResult<BodySignalPersonContext[]> {
  const target = getStorage(storage);
  if (!target) return { status: 'unavailable', value: null };
  const key = keyFor(owner);
  let raw: string | null;
  try { raw = target.getItem(key); } catch { return { status: 'unavailable', value: null }; }
  if (raw === null) return { status: 'missing', value: null };
  try {
    const envelope: unknown = JSON.parse(raw);
    if (!isRecord(envelope) || envelope.schemaVersion !== PERSON_CONTEXT_SCHEMA_VERSION || !Array.isArray(envelope.people) || !envelope.people.every((person) => isPerson(person, key))) {
      return { status: 'invalid-data', value: null };
    }
    return { status: 'ok', value: envelope.people };
  } catch {
    return { status: 'invalid-data', value: null };
  }
}

function writePeople(owner: StorageOwner, people: BodySignalPersonContext[], storage?: StorageLike): PersonStorageResult<BodySignalPersonContext[]> {
  const target = getStorage(storage);
  if (!target) return { status: 'unavailable', value: null };
  try {
    target.setItem(keyFor(owner), JSON.stringify({ schemaVersion: PERSON_CONTEXT_SCHEMA_VERSION, people } satisfies PersonEnvelope));
    return { status: 'ok', value: people };
  } catch {
    return { status: 'write-failed', value: null };
  }
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `person_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function validText(value: string | undefined, max: number): boolean {
  return value === undefined || (typeof value === 'string' && value.length <= max);
}

export function listPersonContexts(owner: StorageOwner, storage?: StorageLike, includeArchived = false): PersonStorageResult<BodySignalPersonContext[]> {
  const loaded = readPeople(owner, storage);
  if (loaded.status !== 'ok') return loaded;
  return { status: 'ok', value: includeArchived ? loaded.value : loaded.value.filter((person) => !person.archivedAt) };
}

export function getPersonContext(owner: StorageOwner, id: string, storage?: StorageLike): PersonStorageResult<BodySignalPersonContext> {
  const loaded = readPeople(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const person = loaded.value.find((item) => item.id === id && !item.archivedAt);
  return person ? { status: 'ok', value: person } : { status: 'missing', value: null };
}

export function createPersonContext(owner: StorageOwner, input: Pick<BodySignalPersonContext, 'displayName' | 'relationshipType'> & Partial<Pick<BodySignalPersonContext, 'customRelationshipLabel' | 'notes'>>, storage?: StorageLike): PersonStorageResult<BodySignalPersonContext> {
  const name = input.displayName.trim();
  if (!name || name.length > 80 || !isRelationshipType(input.relationshipType) || !validText(input.customRelationshipLabel, 80) || !validText(input.notes, 1000)) return { status: 'invalid-data', value: null };
  const loaded = readPeople(owner, storage);
  const people = loaded.status === 'ok' ? loaded.value : loaded.status === 'missing' ? [] : null;
  if (!people) return { status: loaded.status, value: null };
  const now = new Date().toISOString();
  const person: BodySignalPersonContext = {
    id: makeId(), ownerId: keyFor(owner), displayName: name, relationshipType: input.relationshipType,
    ...(input.customRelationshipLabel?.trim() ? { customRelationshipLabel: input.customRelationshipLabel.trim() } : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}), createdAt: now, updatedAt: now,
  };
  const saved = writePeople(owner, [person, ...people], storage);
  return saved.status === 'ok' ? { status: 'ok', value: person } : { status: saved.status, value: null };
}

export function updatePersonContext(owner: StorageOwner, id: string, patch: Partial<Pick<BodySignalPersonContext, 'displayName' | 'relationshipType' | 'customRelationshipLabel' | 'notes'>>, storage?: StorageLike): PersonStorageResult<BodySignalPersonContext> {
  const loaded = readPeople(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((person) => person.id === id && !person.archivedAt);
  if (!current) return { status: 'missing', value: null };
  const name = patch.displayName === undefined ? current.displayName : patch.displayName.trim();
  const relationshipType = patch.relationshipType ?? current.relationshipType;
  if (!name || name.length > 80 || !isRelationshipType(relationshipType) || !validText(patch.customRelationshipLabel, 80) || !validText(patch.notes, 1000)) return { status: 'invalid-data', value: null };
  const updated: BodySignalPersonContext = {
    ...current, displayName: name, relationshipType,
    ...(patch.customRelationshipLabel !== undefined ? (patch.customRelationshipLabel.trim() ? { customRelationshipLabel: patch.customRelationshipLabel.trim() } : { customRelationshipLabel: undefined }) : {}),
    ...(patch.notes !== undefined ? (patch.notes.trim() ? { notes: patch.notes.trim() } : { notes: undefined }) : {}),
    updatedAt: new Date().toISOString(),
  };
  const saved = writePeople(owner, loaded.value.map((person) => person.id === id ? updated : person), storage);
  return saved.status === 'ok' ? { status: 'ok', value: updated } : { status: saved.status, value: null };
}

export function archivePersonContext(owner: StorageOwner, id: string, storage?: StorageLike): PersonStorageResult<BodySignalPersonContext> {
  const loaded = readPeople(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  const current = loaded.value.find((person) => person.id === id && !person.archivedAt);
  if (!current) return { status: 'missing', value: null };
  const now = new Date().toISOString();
  const archived = { ...current, archivedAt: now, updatedAt: now };
  const saved = writePeople(owner, loaded.value.map((person) => person.id === id ? archived : person), storage);
  return saved.status === 'ok' ? { status: 'ok', value: archived } : { status: saved.status, value: null };
}

export function deletePersonContext(owner: StorageOwner, id: string, storage?: StorageLike): PersonStorageResult<null> {
  const loaded = readPeople(owner, storage);
  if (loaded.status !== 'ok') return { status: loaded.status, value: null };
  if (!loaded.value.some((person) => person.id === id)) return { status: 'missing', value: null };
  const saved = writePeople(owner, loaded.value.filter((person) => person.id !== id), storage);
  return saved.status === 'ok' ? { status: 'ok', value: null } : { status: saved.status, value: null };
}

export function clearPersonContexts(owner: StorageOwner, storage?: StorageLike): 'cleared' | 'unavailable' | 'remove-failed' {
  const target = getStorage(storage);
  if (!target) return 'unavailable';
  try { target.removeItem(keyFor(owner)); return 'cleared'; } catch { return 'remove-failed'; }
}
