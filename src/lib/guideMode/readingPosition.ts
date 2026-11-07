// Reading position: where a person actually was inside a guide.
//
// The Brutal and Recovery guides are two views of one pattern, and switching
// between them used to inherit a *mapped* section id. That mapping is a guess
// built from heading slugs, and for imported handbooks the two manuscripts name
// their sections differently — so the guess often failed and the reader landed
// back at the top of a guide they had already been halfway through.
//
// This module stores the real thing instead: the section that was in view and
// how far into it the reader had scrolled (0–1, so it survives a different
// viewport height or window size on the next visit).
//
// Storage is owner-scoped exactly like every other browser-authored list
// (journal, saved patterns, practice history): the key namespace carries a hash
// of the authenticated user id, so a shared device cannot hand one person's
// place to another. Signed-out readers get the anonymous namespace, which is
// also what the app uses before auth resolves.
//
// The value is deliberately tiny and index-free: one record per
// `mode:patternId`, pruned oldest-first past `GUIDE_READING_POSITION_LIMIT`.

import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';

export const GUIDE_READING_POSITION_BASE_KEY = 'bodysignal-guide-reading-position';
export const GUIDE_READING_POSITION_VERSION = 'v1';
export const GUIDE_READING_POSITION_SCHEMA_VERSION = 1;
/** Enough for every pattern in both modes; oldest entries are dropped first. */
export const GUIDE_READING_POSITION_LIMIT = 400;

export type GuideReaderMode = 'brutal' | 'recovery';

export interface GuideReadingPosition {
  /** Section id without the `guide-section-` prefix. */
  sectionId: string;
  /**
   * How far through that section the reader was, as a fraction of the
   * section's own height. Usually 0–1; a negative value means the reading
   * viewport was still *above* the section (the guide header, the satire
   * notice, the acknowledgement gate), so it is never rounded up to the
   * section's top.
   */
  offsetRatio: number;
  /**
   * Exact scroll offset (container-relative px) at save time, with the anchor
   * section's own offset beside it. When the layout has not moved since the
   * save, restore uses the exact offset instead of re-deriving it from the
   * ratio — so header-zone positions (negative ratios) survive new content
   * above the sections instead of shifting by its height.
   */
  absoluteTop?: number;
  anchorTop?: number;
  updatedAt: string;
}

interface PositionStore {
  schemaVersion: number;
  entries: Record<string, GuideReadingPosition>;
}

const EMPTY_STORE: PositionStore = { schemaVersion: GUIDE_READING_POSITION_SCHEMA_VERSION, entries: {} };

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

function readStore(owner: StorageOwner, storage?: StorageLike): PositionStore {
  const target = resolveStorage(storage);
  if (!target) return { ...EMPTY_STORE, entries: {} };
  let raw: string | null;
  try {
    raw = target.getItem(readingPositionKey(owner));
  } catch {
    return { ...EMPTY_STORE, entries: {} };
  }
  if (raw === null) return { ...EMPTY_STORE, entries: {} };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed) || parsed.schemaVersion !== GUIDE_READING_POSITION_SCHEMA_VERSION) {
      return { ...EMPTY_STORE, entries: {} };
    }
    const entries: Record<string, GuideReadingPosition> = {};
    if (isObject(parsed.entries)) {
      for (const [key, value] of Object.entries(parsed.entries)) {
        const record = normalizePosition(value);
        if (record) entries[key] = record;
      }
    }
    return { schemaVersion: GUIDE_READING_POSITION_SCHEMA_VERSION, entries };
  } catch {
    return { ...EMPTY_STORE, entries: {} };
  }
}

function normalizePosition(value: unknown): GuideReadingPosition | null {
  if (!isObject(value)) return null;
  if (typeof value.sectionId !== 'string' || value.sectionId.trim().length === 0) return null;
  if (typeof value.offsetRatio !== 'number' || !Number.isFinite(value.offsetRatio)) return null;
  if (typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) return null;
  const absoluteTop =
    typeof value.absoluteTop === 'number' && Number.isFinite(value.absoluteTop) && value.absoluteTop >= 0
      ? value.absoluteTop
      : undefined;
  const anchorTop =
    typeof value.anchorTop === 'number' && Number.isFinite(value.anchorTop) && value.anchorTop >= 0
      ? value.anchorTop
      : undefined;
  return {
    sectionId: value.sectionId.trim().slice(0, 120),
    offsetRatio: Math.min(1, Math.max(-1, value.offsetRatio)),
    ...(absoluteTop !== undefined && anchorTop !== undefined ? { absoluteTop, anchorTop } : {}),
    updatedAt: value.updatedAt,
  };
}

function normalizeGuideKey(guideKey: string): string {
  return guideKey.trim().slice(0, 120);
}

function entryKey(mode: GuideReaderMode, guideKey: string): string {
  return `${mode}:${normalizeGuideKey(guideKey)}`;
}

export function readingPositionKey(owner: StorageOwner): string {
  return getOwnerKey(GUIDE_READING_POSITION_BASE_KEY, GUIDE_READING_POSITION_VERSION, owner);
}

/** The remembered place for one guide in one mode, or null when there is none. */
export function loadGuideReadingPosition(
  owner: StorageOwner | null,
  mode: GuideReaderMode,
  guideKey: string | null,
  storage?: StorageLike,
): GuideReadingPosition | null {
  if (!owner || !guideKey) return null;
  const key = entryKey(mode, guideKey);
  return readStore(owner, storage).entries[key] ?? null;
}

/**
 * Records where the reader stopped. Returns false (rather than throwing) when
 * browser storage is unavailable, because a reading position is never worth
 * breaking a reader over.
 */
export function saveGuideReadingPosition(
  owner: StorageOwner,
  mode: GuideReaderMode,
  guideKey: string,
  position: GuideReadingPosition,
  storage?: StorageLike,
): boolean {
  const normalized = normalizePosition(position);
  if (!normalized) return false;
  const target = resolveStorage(storage);
  if (!target) return false;
  const store = readStore(owner, storage);
  store.entries[entryKey(mode, guideKey)] = normalized;

  const entries = Object.entries(store.entries);
  if (entries.length > GUIDE_READING_POSITION_LIMIT) {
    entries
      .sort((a, b) => Date.parse(a[1].updatedAt) - Date.parse(b[1].updatedAt))
      .slice(0, entries.length - GUIDE_READING_POSITION_LIMIT)
      .forEach(([key]) => delete store.entries[key]);
  }

  try {
    target.setItem(readingPositionKey(owner), JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
