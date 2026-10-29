// Observation model helpers — BodySignal Connected Exploration (Parts IV–V,
// VIII, XXXIV).
//
// Storage stays the existing owner-scoped journal list
// (src/lib/storage/journalStorage.ts). Nothing here creates a parallel store.
// Field Notes remain their own explicit-save store for now (Part XXXVIII
// decides whether they join this store); ailment reflection sessions and
// dynamic observations likewise keep their dedicated schemas.
//
// Invariants:
//  - One use in one moment = ONE observation entry (clusterId + in-place
//    extension), not six journal cards.
//  - Saving an observation never requires AI (Part XXXV).
//  - BodySignalObservation is an observation, never a causal claim (Part V) —
//    the model has no field that can express "X caused Y".
//  - Owner isolation comes from the journal storage key (ownerScopedStorage);
//    entries themselves never carry a client-supplied owner id.

import type { SomaticJournalEntry } from '../../types';
import type {
  BodySignalObservation,
  JournalConnectionSnapshot,
  JournalEntryContext,
  JournalEntryType,
  JournalQuestionSnapshot,
  JournalSource,
} from '../../types/journal';
import { loadJournalEntries, saveJournalEntries } from '../storage/journalStorage';
import type { StorageLike, StorageOwner } from '../storage/ownerScopedStorage';

export const OBSERVATION_MODEL_VERSION = 1;

/** Free-text cap for observation notes / freeform entries. */
export const OBSERVATION_TEXT_MAX = 4000;
/** Question answers grouped into one observation within this window. */
export const OBSERVATION_CLUSTER_WINDOW_MS = 15 * 60 * 1000;
export const OBSERVATION_MAX_QUESTIONS = 8;
export const OBSERVATION_MAX_BODY_SIGNALS = 12;

/** Neutral fields for non-somatic entries (type predates the model). */
const NOTE_FIELD = 'Journal note';

export type ObservationSaveStatus =
  | 'saved'
  | 'unavailable'
  | 'invalid-owner'
  | 'invalid-input'
  | 'write-failed';

export interface ObservationSaveResult {
  status: ObservationSaveStatus;
  entry: SomaticJournalEntry | null;
  /** True when this answer joined an existing observation cluster. */
  clustered: boolean;
}

export interface QuestionObservationInput {
  question: JournalQuestionSnapshot;
  source: JournalSource;
  /** Optional one-line note captured with the same moment. */
  note?: string;
  /** Body signals noticed in the same moment (QuickBodyCheck). */
  bodySignals?: BodySignalObservation[];
  context?: JournalEntryContext;
  nowMs?: number;
}

function storageFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return (globalThis as { localStorage?: StorageLike }).localStorage ?? null;
  } catch {
    return null;
  }
}

export function makeObservationId(prefix = 'obs'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

/** Same display format the existing journal list uses. */
export function formatEntryDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Clamp/normalize a body signal; returns null when it carries no content. */
export function normalizeBodySignal(
  signal: BodySignalObservation,
  nowMs = Date.now(),
): BodySignalObservation | null {
  const label = (signal.label ?? '').trim();
  if (!label) return null;
  const intensity =
    typeof signal.intensity === 'number' && Number.isFinite(signal.intensity)
      ? Math.max(1, Math.min(10, Math.round(signal.intensity)))
      : undefined;
  return {
    ...(signal.symptomId ? { symptomId: signal.symptomId } : {}),
    label,
    ...(signal.location ? { location: signal.location.trim().slice(0, 120) } : {}),
    ...(intensity !== undefined ? { intensity } : {}),
    noticedAt: signal.noticedAt ?? new Date(nowMs).toISOString(),
    source: signal.source,
  };
}

/**
 * Add (or replace, when the same question id is re-answered in the same
 * moment) a question answer on an observation (returns a new entry).
 */
export function withQuestionAnswer(
  entry: SomaticJournalEntry,
  question: JournalQuestionSnapshot,
  nowMs = Date.now(),
): SomaticJournalEntry {
  const questions = [...(entry.questions ?? [])];
  const snapshot = { ...question, answeredAt: question.answeredAt ?? new Date(nowMs).toISOString() };
  const existingIdx = questions.findIndex((q) => q.id === question.id);
  if (existingIdx >= 0) {
    questions[existingIdx] = snapshot;
  } else {
    if (questions.length >= OBSERVATION_MAX_QUESTIONS) return entry;
    questions.push(snapshot);
  }
  return { ...entry, questions, updatedAt: new Date(nowMs).toISOString() };
}

/** Attach normalized body signals to an observation (returns a new entry). */
export function withBodySignals(
  entry: SomaticJournalEntry,
  signals: BodySignalObservation[],
  nowMs = Date.now(),
): SomaticJournalEntry {
  const existing = entry.bodySignals ?? [];
  const merged = [...existing];
  for (const signal of signals) {
    if (merged.length >= OBSERVATION_MAX_BODY_SIGNALS) break;
    const normalized = normalizeBodySignal(signal, nowMs);
    if (normalized) merged.push(normalized);
  }
  if (merged.length === existing.length) return entry;
  return { ...entry, bodySignals: merged, updatedAt: new Date(nowMs).toISOString() };
}

/** Entry types that may absorb further answers in the same moment. */
const CLUSTERABLE_TYPES: JournalEntryType[] = ['guided-question', 'symptom-observation'];

export function findRecentObservationCluster(
  entries: SomaticJournalEntry[],
  source: JournalSource,
  nowMs = Date.now(),
  windowMs = OBSERVATION_CLUSTER_WINDOW_MS,
): SomaticJournalEntry | null {
  for (const entry of entries) {
    if (!entry.clusterId) continue;
    if (!entry.entryType || !CLUSTERABLE_TYPES.includes(entry.entryType)) continue;
    if (entry.source?.type !== source.type || entry.source?.id !== source.id) continue;
    const at = entry.createdAt ? Date.parse(entry.createdAt) : Number.NaN;
    if (!Number.isFinite(at)) continue;
    if (nowMs - at > windowMs || nowMs - at < 0) continue;
    if ((entry.questions?.length ?? 0) >= OBSERVATION_MAX_QUESTIONS) continue;
    return entry;
  }
  return null;
}

function baseNoteEntry(
  entryType: JournalEntryType,
  date: Date,
  extra: Partial<SomaticJournalEntry> = {},
): SomaticJournalEntry {
  return {
    id: makeObservationId(),
    date: formatEntryDate(date),
    createdAt: date.toISOString(),
    entryType,
    physicalSymptom: NOTE_FIELD,
    emotionalState: NOTE_FIELD,
    descriptionOfDay: '',
    intensity: 0,
    ...extra,
  };
}

/**
 * Save a question answer as an observation. One action: the caller shows
 * "Saved to Journal" — no save button per answer beyond answering itself
 * (Part VIII). Joins the current moment's cluster when one is active.
 */
export function saveQuestionObservation(
  owner: StorageOwner,
  input: QuestionObservationInput,
  storage?: StorageLike,
): ObservationSaveResult {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', entry: null, clustered: false };
  const ownerKeyOk = typeof owner?.kind === 'string';
  if (!ownerKeyOk) return { status: 'invalid-owner', entry: null, clustered: false };

  const answer = String(input.question.answer ?? '').trim();
  const text = (input.note ?? '').trim();
  if (!answer && !text) return { status: 'invalid-input', entry: null, clustered: false };

  const nowMs = input.nowMs ?? Date.now();
  const loaded = loadJournalEntries(owner, storage);
  const entries = loaded.status === 'loaded' ? (loaded.items as SomaticJournalEntry[]) : [];

  const cluster = findRecentObservationCluster(entries, input.source, nowMs);
  let nextEntries: SomaticJournalEntry[];
  let entry: SomaticJournalEntry;
  let clustered = false;

  if (cluster) {
    let updated = withQuestionAnswer(cluster, input.question, nowMs);
    updated = withBodySignals(updated, input.bodySignals ?? [], nowMs);
    if (text) {
      updated = {
        ...updated,
        text: [updated.text, text].filter(Boolean).join('\n'),
        updatedAt: new Date(nowMs).toISOString(),
      };
    }
    if (input.context && !updated.context) updated = { ...updated, context: input.context };
    entry = updated;
    nextEntries = entries.map((e) => (e.id === updated.id ? updated : e));
    clustered = true;
  } else {
    const date = new Date(nowMs);
    let created = baseNoteEntry('guided-question', date, {
      clusterId: makeObservationId('cluster'),
      source: input.source,
      questions: [{ ...input.question, answeredAt: new Date(nowMs).toISOString() }],
      ...(text ? { text } : {}),
      ...(input.context ? { context: input.context } : {}),
    });
    created = withBodySignals(created, input.bodySignals ?? [], nowMs);
    entry = created;
    nextEntries = [created, ...entries];
  }

  const status = saveJournalEntries(nextEntries, owner, storage);
  if (status !== 'saved') return { status: 'write-failed', entry: null, clustered };
  return { status: 'saved', entry, clustered };
}

export interface FreeformObservationInput {
  text: string;
  source?: JournalSource;
  context?: JournalEntryContext;
  nowMs?: number;
}

/** Save a plain free-text observation (Journal → Today, voice-ready later). */
export function saveFreeformObservation(
  owner: StorageOwner,
  input: FreeformObservationInput,
  storage?: StorageLike,
): ObservationSaveResult {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', entry: null, clustered: false };
  if (typeof owner?.kind !== 'string') return { status: 'invalid-owner', entry: null, clustered: false };
  const text = (input.text ?? '').trim();
  if (!text || text.length > OBSERVATION_TEXT_MAX) {
    return { status: 'invalid-input', entry: null, clustered: false };
  }
  const nowMs = input.nowMs ?? Date.now();
  const loaded = loadJournalEntries(owner, storage);
  const entries = loaded.status === 'loaded' ? (loaded.items as SomaticJournalEntry[]) : [];
  const entry = baseNoteEntry('freeform', new Date(nowMs), {
    text,
    descriptionOfDay: text,
    ...(input.source ? { source: input.source } : {}),
    ...(input.context ? { context: input.context } : {}),
  });
  const status = saveJournalEntries([entry, ...entries], owner, storage);
  if (status !== 'saved') return { status: 'write-failed', entry: null, clustered: false };
  return { status: 'saved', entry, clustered: false };
}

/**
 * Record an AI connection snapshot on an existing observation without
 * touching the user's original text (Part XXXVI: snapshots, no overwrite).
 */
export function attachConnectionSnapshot(
  owner: StorageOwner,
  entryId: string,
  snapshot: JournalConnectionSnapshot,
  storage?: StorageLike,
): ObservationSaveStatus {
  const loaded = loadJournalEntries(owner, storage);
  if (loaded.status !== 'loaded') return 'unavailable';
  const entries = loaded.items as SomaticJournalEntry[];
  const idx = entries.findIndex((e) => e.id === entryId);
  if (idx === -1) return 'invalid-input';
  const entry = entries[idx];
  const aiConnections = [...(entry.aiConnections ?? []), snapshot];
  const next = [...entries];
  next[idx] = { ...entry, aiConnections, updatedAt: new Date().toISOString() };
  const status = saveJournalEntries(next, owner, storage);
  return status === 'saved' ? 'saved' : 'write-failed';
}

/**
 * Dismiss one AI connection candidate ("Not relevant"). The dismissal is
 * recorded as feedback only — never interpreted as psychological denial
 * (Part XXXVII).
 */
export function dismissConnectionCandidate(
  owner: StorageOwner,
  entryId: string,
  targetId: string,
  storage?: StorageLike,
): ObservationSaveStatus {
  if (!targetId) return 'invalid-input';
  const loaded = loadJournalEntries(owner, storage);
  if (loaded.status !== 'loaded') return 'unavailable';
  const entries = loaded.items as SomaticJournalEntry[];
  const idx = entries.findIndex((e) => e.id === entryId);
  if (idx === -1) return 'invalid-input';
  const entry = entries[idx];
  if (entry.dismissedConnections?.includes(targetId)) return 'saved';
  const next = [...entries];
  next[idx] = {
    ...entry,
    dismissedConnections: [...(entry.dismissedConnections ?? []), targetId],
    updatedAt: new Date().toISOString(),
  };
  const status = saveJournalEntries(next, owner, storage);
  return status === 'saved' ? 'saved' : 'write-failed';
}

/**
 * Record one body observation. Joins the current moment's cluster when one
 * exists for the same source, otherwise opens a standalone
 * `symptom-observation` entry (also clustered so later chips/questions in the
 * same moment join it). Observation only — no field here can express cause.
 */
export function upsertBodyObservation(
  owner: StorageOwner,
  input: { source: JournalSource; signal: BodySignalObservation; note?: string; nowMs?: number },
  storage?: StorageLike,
): ObservationSaveResult & { added: boolean } {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', entry: null, clustered: false, added: false };
  if (typeof owner?.kind !== 'string') {
    return { status: 'invalid-owner', entry: null, clustered: false, added: false };
  }
  const nowMs = input.nowMs ?? Date.now();
  const normalized = normalizeBodySignal(input.signal, nowMs);
  if (!normalized) return { status: 'invalid-input', entry: null, clustered: false, added: false };

  const loaded = loadJournalEntries(owner, storage);
  const entries = loaded.status === 'loaded' ? (loaded.items as SomaticJournalEntry[]) : [];
  const cluster = findRecentObservationCluster(entries, input.source, nowMs);

  let entry: SomaticJournalEntry;
  let nextEntries: SomaticJournalEntry[];
  let clustered = false;

  if (cluster) {
    const already = (cluster.bodySignals ?? []).some(
      (b) => b.label === normalized.label && (b.location ?? '') === (normalized.location ?? ''),
    );
    if (already) {
      return { status: 'saved', entry: cluster, clustered: true, added: false };
    }
    let updated = withBodySignals(cluster, [normalized], nowMs);
    if (input.note?.trim()) {
      updated = {
        ...updated,
        text: [updated.text, input.note.trim()].filter(Boolean).join('\n'),
        updatedAt: new Date(nowMs).toISOString(),
      };
    }
    entry = updated;
    nextEntries = entries.map((e) => (e.id === updated.id ? updated : e));
    clustered = true;
  } else {
    const date = new Date(nowMs);
    let created = baseNoteEntry('symptom-observation', date, {
      clusterId: makeObservationId('cluster'),
      source: input.source,
      bodySignals: [],
      ...(input.note?.trim() ? { text: input.note.trim() } : {}),
    });
    created = withBodySignals(created, [normalized], nowMs);
    entry = created;
    nextEntries = [created, ...entries];
  }

  const status = saveJournalEntries(nextEntries, owner, storage);
  if (status !== 'saved') return { status: 'write-failed', entry: null, clustered, added: false };
  return { status: 'saved', entry, clustered, added: true };
}

/**
 * Remove one body observation from an entry (chip deselection). If the entry
 * ends up with nothing left — no questions, signals, or text — the empty
 * observation is deleted rather than left as a husk.
 */
export function removeBodyObservationSignal(
  owner: StorageOwner,
  input: { entryId: string; label: string },
  storage?: StorageLike,
): ObservationSaveStatus {
  const loaded = loadJournalEntries(owner, storage);
  if (loaded.status !== 'loaded') return 'unavailable';
  const entries = loaded.items as SomaticJournalEntry[];
  const idx = entries.findIndex((e) => e.id === input.entryId);
  if (idx === -1) return 'invalid-input';
  const entry = entries[idx];
  const bodySignals = (entry.bodySignals ?? []).filter((b) => b.label !== input.label);
  const next = [...entries];
  const stripped: SomaticJournalEntry = { ...entry, bodySignals };
  const isEmpty =
    (stripped.questions?.length ?? 0) === 0 &&
    bodySignals.length === 0 &&
    !(stripped.text ?? '').trim();
  if (isEmpty) next.splice(idx, 1);
  else next[idx] = { ...stripped, updatedAt: new Date().toISOString() };
  const status = saveJournalEntries(next, owner, storage);
  return status === 'saved' ? 'saved' : 'write-failed';
}

/** Delete a whole observation entry (undo of a fresh save). */
export function removeObservation(
  owner: StorageOwner,
  entryId: string,
  storage?: StorageLike,
): ObservationSaveStatus {
  const loaded = loadJournalEntries(owner, storage);
  if (loaded.status !== 'loaded') return 'unavailable';
  const entries = loaded.items as SomaticJournalEntry[];
  const next = entries.filter((e) => e.id !== entryId);
  if (next.length === entries.length) return 'invalid-input';
  const status = saveJournalEntries(next, owner, storage);
  return status === 'saved' ? 'saved' : 'write-failed';
}

/** True when the entry is a legacy somatic check-in (or pre-model entry). */
export function isSomaticCheckin(entry: SomaticJournalEntry): boolean {
  return !entry.entryType || entry.entryType === 'somatic-checkin';
}
