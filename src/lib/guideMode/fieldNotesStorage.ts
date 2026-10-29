// Field Notes — optional, explicit, owner-scoped, local-only (§68).
//
// ARCHITECTURE (Connected Exploration Part XXXVIII): Field Notes are NOT a
// parallel notes store. They are ordinary Journal observations with source
// metadata — the same owner-scoped `somatic_journal_logs` store every other
// observation uses (src/lib/storage/journalStorage.ts). A note stores WHERE the
// thought happened (pattern, guide mode, section) on the observation's
// `source`, tagged so the guide reader can list its own notes.
//
// Only an explicit save writes: reading a guide never records anything, and
// there is no gamification — no streaks, points, badges, or scores for reading
// mental-health material (§69).
//
// The legacy `bodysignal-guide-field-notes` key is no longer written. It is
// kept exported (and read once, for migration) so a reader who wrote notes
// before this change still sees them listed.

import type { JournalSource } from '../../types/journal';
import type { SomaticJournalEntry } from '../../types';
import { loadJournalEntries } from '../storage/journalStorage';
import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import { saveFreeformObservation, OBSERVATION_TEXT_MAX } from '../journal/observationModel';
import type { GuideMode } from './guideMode';

/** Legacy key, read-only: notes written before Part XXXVIII. */
export const FIELD_NOTE_STORAGE_KEY = 'bodysignal-guide-field-notes';
export const FIELD_NOTE_STORAGE_VERSION = 'v1';
export const FIELD_NOTE_SCHEMA_VERSION = 1;
export const FIELD_NOTE_LIMIT = 200;
export const FIELD_NOTE_MAX_LENGTH = 600;

/** Context tag marking an observation as a guide Field Note. */
const FIELD_NOTE_TAG = 'guide-field-note';

export interface FieldNoteRecord {
  id: string;
  patternId: string;
  guideMode: GuideMode;
  sectionId?: string | null;
  note: string;
  createdAt: string;
  /** Optional PersonContext id the note was written under. */
  personContextId?: string;
}

export interface FieldNoteInput {
  patternId: string;
  guideMode: GuideMode;
  sectionId?: string | null;
  note: string;
  personContextId?: string | null;
  nowIso?: string;
}

export type FieldNoteSaveResult =
  | { status: 'saved'; note: FieldNoteRecord }
  | { status: 'unavailable' | 'invalid-owner' | 'invalid-note' | 'write-failed'; note: null };

export type FieldNoteListResult =
  | { status: 'loaded'; notes: FieldNoteRecord[] }
  | { status: 'unavailable' | 'invalid-data'; notes: [] };

const PATTERN_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SECTION_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function storageFor(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    const candidate = (globalThis as { localStorage?: StorageLike }).localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

function toRecord(entry: SomaticJournalEntry): FieldNoteRecord {
  const source = entry.source;
  return {
    id: entry.id,
    patternId: source?.id ?? '',
    guideMode: source?.lensId === 'brutal' ? 'brutal' : 'recovery',
    sectionId: source?.sectionId ?? null,
    note: entry.text ?? '',
    createdAt: entry.createdAt ?? '',
  };
}

function isFieldNote(entry: SomaticJournalEntry): boolean {
  return (
    entry.entryType === 'freeform' &&
    entry.source?.type === 'pattern' &&
    (entry.context?.userTags ?? []).includes(FIELD_NOTE_TAG)
  );
}

/** Legacy store: notes written before this module used the journal store. */
function readLegacyNotes(owner: StorageOwner, storage?: StorageLike): FieldNoteRecord[] {
  const target = storageFor(storage);
  if (!target) return [];
  const key = getOwnerKey(FIELD_NOTE_STORAGE_KEY, FIELD_NOTE_STORAGE_VERSION, owner);
  if (!key) return [];
  const raw = target.getItem(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as { notes?: unknown };
    if (!parsed || !Array.isArray(parsed.notes)) return [];
    return parsed.notes.filter((entry): entry is FieldNoteRecord => {
      if (typeof entry !== 'object' || entry === null) return false;
      const record = entry as Record<string, unknown>;
      return typeof record.id === 'string' && typeof record.patternId === 'string' && typeof record.note === 'string';
    });
  } catch {
    return [];
  }
}

/**
 * Save a Field Note as a Journal observation with source metadata. One
 * explicit action; nothing is written by reading.
 */
export function saveFieldNote(owner: StorageOwner, input: FieldNoteInput, storage?: StorageLike): FieldNoteSaveResult {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', note: null };
  const note = input.note.trim();
  if (
    note.length === 0 ||
    note.length > FIELD_NOTE_MAX_LENGTH ||
    note.length > OBSERVATION_TEXT_MAX ||
    !PATTERN_ID_RE.test(input.patternId) ||
    (input.sectionId !== undefined && input.sectionId !== null && !SECTION_ID_RE.test(input.sectionId))
  ) {
    return { status: 'invalid-note', note: null };
  }

  const source: JournalSource = {
    type: 'pattern',
    id: input.patternId,
    // The guide the reader was in IS the reading lens; used to restore the
    // "Brutal / Recovery" filter without a second store.
    lensId: input.guideMode,
    ...(input.sectionId ? { sectionId: input.sectionId } : {}),
  };

  const res = saveFreeformObservation(
    owner,
    {
      text: note,
      source,
      context: { userTags: [FIELD_NOTE_TAG] },
      ...(input.nowIso ? { nowMs: Date.parse(input.nowIso) } : {}),
    },
    target,
  );

  if (res.status === 'saved' && res.entry) {
    const record = toRecord(res.entry);
    if (input.personContextId) {
      return { status: 'saved', note: { ...record, personContextId: input.personContextId } };
    }
    return { status: 'saved', note: record };
  }
  if (res.status === 'invalid-input') return { status: 'invalid-note', note: null };
  if (res.status === 'invalid-owner') return { status: 'invalid-owner', note: null };
  if (res.status === 'unavailable') return { status: 'unavailable', note: null };
  return { status: 'write-failed', note: null };
}

/**
 * List Field Notes for an owner from the SHARED journal store, plus any legacy
 * notes still sitting in the retired key (so nothing a reader wrote is lost).
 */
export function listFieldNotes(
  owner: StorageOwner,
  filter: { patternId?: string; guideMode?: GuideMode } = {},
  storage?: StorageLike,
): FieldNoteListResult {
  const target = storageFor(storage);
  if (!target) return { status: 'unavailable', notes: [] };
  const loaded = loadJournalEntries(owner, target);
  if (loaded.status !== 'loaded') {
    if (loaded.status === 'unavailable') return { status: 'unavailable', notes: [] };
    return { status: 'invalid-data', notes: [] };
  }
  const fromJournal = (loaded.items as SomaticJournalEntry[]).filter(isFieldNote).map(toRecord);
  const legacy = readLegacyNotes(owner, target).filter(
    (record) => !fromJournal.some((note) => note.id === record.id),
  );
  const notes = [...fromJournal, ...legacy]
    .filter(
      (record) =>
        (filter.patternId === undefined || record.patternId === filter.patternId) &&
        (filter.guideMode === undefined || record.guideMode === filter.guideMode),
    )
    .slice(0, FIELD_NOTE_LIMIT);
  return { status: 'loaded', notes };
}
