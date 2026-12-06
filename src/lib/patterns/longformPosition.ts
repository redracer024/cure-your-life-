// Where a reader actually was inside one pattern's long-form manuscript.
//
// The guide readers keep their place with ./guideMode/readingPosition (a
// section id plus a fraction of that section). A manuscript reader needs the
// same idea, but it also has a tone profile and a relationship context on
// screen, and those are part of "where you were" as much as the scroll offset
// is. Rather than widen that record (which would make every guide carry two
// fields it can never use), this module stores one small record per pattern and
// reuses the same storage rules:
//
//   - owner-scoped key namespace (anonymous readers included), so a shared
//     device cannot hand one person's place to another;
//   - one record per canonical pattern id, pruned oldest-first past the limit;
//   - absolutely no manuscript text, no journal answers, no personal data.
//
// Restoration is deliberately conservative: only when the reader did not
// arrive through an explicit topic link, and only when the remembered topic is
// still in the manuscript they are looking at.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const LONGFORM_POSITION_BASE_KEY = 'bodysignal-longform-position';
export const LONGFORM_POSITION_VERSION = 'v1';
export const LONGFORM_POSITION_SCHEMA_VERSION = 1;
/** Every pattern with a manuscript, with room to spare. */
export const LONGFORM_POSITION_LIMIT = 120;

export type LongformToneKey = 'serious' | 'witty' | 'brutal';
export type LongformContextKey = 'partnership' | 'friendships' | 'family' | 'work';

export interface LongformPosition {
  /** Topic id without the `longform-` prefix (e.g. `roadmap`). */
  topicId: string;
  /** How far into that topic the reader was, 0–1, so it survives a new viewport. */
  offsetRatio: number;
  tone: LongformToneKey | null;
  context: LongformContextKey | null;
  /**
   * Topic ids the reader had expanded.
   *
   * The reader is an accordion, so "where you were" includes which panels were
   * open: restoring a scroll offset inside a collapsed panel would put the
   * reader at nothing. Topic ids only — never manuscript text. Optional, so a
   * record written before the accordion existed still loads.
   */
  openTopicIds?: string[];
  updatedAt: string;
}

interface PositionStore {
  schemaVersion: number;
  entries: Record<string, LongformPosition>;
}

const EMPTY_STORE: PositionStore = { schemaVersion: LONGFORM_POSITION_SCHEMA_VERSION, entries: {} };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function longformPositionKey(owner: StorageOwner): string {
  return getOwnerKey(LONGFORM_POSITION_BASE_KEY, LONGFORM_POSITION_VERSION, owner);
}

function normalizeTone(value: unknown): LongformToneKey | null {
  return value === 'serious' || value === 'witty' || value === 'brutal' ? value : null;
}

function normalizeContext(value: unknown): LongformContextKey | null {
  return value === 'partnership' || value === 'friendships' || value === 'family' || value === 'work'
    ? value
    : null;
}

function normalizeOpenTopics(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim().slice(0, 80))
    .filter((entry) => entry.length > 0);
  // Bounded by the manuscript's own topic count (13 today) with room to spare.
  return Array.from(new Set(ids)).slice(0, 40);
}

function normalizePosition(value: unknown): LongformPosition | null {
  if (!isObject(value)) return null;
  if (typeof value.topicId !== 'string' || value.topicId.trim().length === 0) return null;
  if (typeof value.offsetRatio !== 'number' || !Number.isFinite(value.offsetRatio)) return null;
  if (typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) return null;
  return {
    topicId: value.topicId.trim().slice(0, 120),
    offsetRatio: Math.min(1, Math.max(0, value.offsetRatio)),
    tone: normalizeTone(value.tone),
    context: normalizeContext(value.context),
    openTopicIds: normalizeOpenTopics(value.openTopicIds),
    updatedAt: value.updatedAt,
  };
}

function readStore(owner: StorageOwner, storage?: StorageLike): PositionStore {
  const target = resolveStorage(storage);
  if (!target) return { ...EMPTY_STORE, entries: {} };
  let raw: string | null;
  try {
    raw = target.getItem(longformPositionKey(owner));
  } catch {
    return { ...EMPTY_STORE, entries: {} };
  }
  if (raw === null) return { ...EMPTY_STORE, entries: {} };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed) || parsed.schemaVersion !== LONGFORM_POSITION_SCHEMA_VERSION) {
      return { ...EMPTY_STORE, entries: {} };
    }
    const entries: Record<string, LongformPosition> = {};
    if (isObject(parsed.entries)) {
      for (const [key, value] of Object.entries(parsed.entries)) {
        const record = normalizePosition(value);
        if (record) entries[key] = record;
      }
    }
    return { schemaVersion: LONGFORM_POSITION_SCHEMA_VERSION, entries };
  } catch {
    return { ...EMPTY_STORE, entries: {} };
  }
}

/** The remembered place for one pattern, or null when there is none. */
export function loadLongformPosition(
  owner: StorageOwner | null,
  patternId: string | null,
  storage?: StorageLike,
): LongformPosition | null {
  if (!owner || !patternId) return null;
  return readStore(owner, storage).entries[patternId] ?? null;
}

/**
 * Records where the reader stopped. Returns false (rather than throwing) when
 * browser storage is refused: a reading position is never worth breaking a
 * reader over.
 */
export function saveLongformPosition(
  owner: StorageOwner,
  patternId: string,
  position: LongformPosition,
  storage?: StorageLike,
): boolean {
  const normalized = normalizePosition(position);
  if (!normalized) return false;
  const target = resolveStorage(storage);
  if (!target) return false;
  const store = readStore(owner, storage);
  store.entries[patternId.slice(0, 120)] = normalized;

  const entries = Object.entries(store.entries);
  if (entries.length > LONGFORM_POSITION_LIMIT) {
    entries
      .sort((a, b) => Date.parse(a[1].updatedAt) - Date.parse(b[1].updatedAt))
      .slice(0, entries.length - LONGFORM_POSITION_LIMIT)
      .forEach(([key]) => delete store.entries[key]);
  }

  try {
    target.setItem(longformPositionKey(owner), JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
