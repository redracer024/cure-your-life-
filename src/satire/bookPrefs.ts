// Preferences and place-keeping for the facing-page edition.
//
// This mirrors the Atlas's reading preferences exactly — the same three sizes
// and the same three page lights, imported from the Atlas's own module so the
// two cannot drift — but stores them under the book's own key, because the
// gallery must not rewrite the Atlas experiment's settings.
//
// The place is stored as (chapter, unit), never as a page number. A page
// number is a property of the current page geometry and type size; the unit is
// a property of the manuscript, so a reader who raises the type size and
// reloads comes back to the passage they were reading, not to whatever text
// happened to land on page 3 afterwards.
//
// Both records are browser-local. Nothing here is sent anywhere, and the place
// is written only when the reader turns a page or chooses a chapter — an
// action, not passive reading.
//
// Ported from the experimental worktree: the size/light types lived in the
// Atlas preference module there. They are defined here instead (same three
// sizes, same three lights, same scale numbers and labels) so the book reader
// does not pull the Atlas experiment into the main application. Storage keys
// are unchanged, so existing readers resume exactly where they left off.

import { useCallback, useEffect, useRef, useState } from 'react';

export type ReadingSize = 0 | 1 | 2;
export type LampLevel = 'full' | 'dim' | 'lamp';

export const READING_SCALE: Record<ReadingSize, number> = { 0: 0.94, 1: 1, 2: 1.12 };
export const LAMP_LABEL: Record<LampLevel, string> = { full: 'Full', dim: 'Dim', lamp: 'Lamplight' };

const PREFS_KEY = 'bodysignal.satire.book.prefs.v1';
const PLACE_KEY = 'bodysignal.satire.book.place.v1';
const VERSION = 1;

/**
 * Storage namespace for one handbook. The Martyr pair keep the original keys
 * — existing readers resume exactly where they left off — while every other
 * handbook gets its own prefs and place, so reading positions are
 * independent per book.
 */
export type BookStorageScope = { prefsKey?: string; placeKey?: string };

function prefsKeyFor(scope: BookStorageScope | undefined): string {
  return scope?.prefsKey ?? PREFS_KEY;
}

function placeKeyFor(scope: BookStorageScope | undefined): string {
  return scope?.placeKey ?? PLACE_KEY;
}

/** The stored-place key for a handbook by guide id, for Continue Reading
 * lists that must peek without opening the book. */
export function placeKeyForGuide(guideId: string): string {
  return placeKeyFor(storageScopeForGuide(guideId));
}

/** Namespace keys for a handbook by guide id. The Martyr satire keeps the
 * original un-namespaced keys — existing readers resume exactly where they
 * left off — while Ledger's recovery guide (new with the library) and every
 * other handbook get their own prefs and place, so reading positions are
 * independent per book. */
export function storageScopeForGuide(guideId: string): BookStorageScope {
  // Key continuity for the approved second edition, in every build: the same
  // guide id must restore the same place wherever it is read.
  if (guideId === 'brutal-martyr-ledger') return {};
  const safe = guideId.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  return {
    prefsKey: `bodysignal.book.prefs.${safe}.v1`,
    placeKey: `bodysignal.book.place.${safe}.v1`,
  };
}

interface Prefs {
  size: ReadingSize;
  lamp: LampLevel;
}

const DEFAULT_PREFS: Prefs = { size: 1, lamp: 'full' };

function isSize(value: unknown): value is ReadingSize {
  return value === 0 || value === 1 || value === 2;
}

function isLamp(value: unknown): value is LampLevel {
  return value === 'full' || value === 'dim' || value === 'lamp';
}

function readPrefs(scope: BookStorageScope | undefined): Prefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(prefsKeyFor(scope));
    if (!raw) return DEFAULT_PREFS;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFS;
    const candidate = parsed as Record<string, unknown>;
    if (candidate.version !== VERSION) return DEFAULT_PREFS;
    return {
      size: isSize(candidate.size) ? candidate.size : DEFAULT_PREFS.size,
      lamp: isLamp(candidate.lamp) ? candidate.lamp : DEFAULT_PREFS.lamp,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export interface BookPreferences {
  size: ReadingSize;
  lamp: LampLevel;
  setSize: (size: ReadingSize) => void;
  setLamp: (lamp: LampLevel) => void;
}

export function useBookPreferences(scope?: BookStorageScope): BookPreferences {
  const key = prefsKeyFor(scope);
  // Read in the initialiser so the first effect cannot persist the defaults
  // over a stored preference before the read has happened.
  const [prefs, setPrefs] = useState<Prefs>(() => readPrefs(scope));
  const hydrated = useRef(false);

  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    try {
      window.localStorage.setItem(key, JSON.stringify({ version: VERSION, ...prefs }));
    } catch {
      // A preference that cannot be stored is still a preference for this visit.
    }
  }, [key, prefs]);

  const setSize = useCallback((size: ReadingSize) => setPrefs((current) => ({ ...current, size })), []);
  const setLamp = useCallback((lamp: LampLevel) => setPrefs((current) => ({ ...current, lamp })), []);

  return { ...prefs, setSize, setLamp };
}

export interface BookPlace {
  chapterKey: string;
  /** Index of the manuscript unit the reader stopped at. */
  unit: number;
  /**
   * The block the page opens with, e.g. `u12` for a passage or `i12-0` for the
   * edition's insert on that passage. A unit alone is ambiguous: one unit can
   * print as both a passage and an insert, on two different pages.
   */
  block?: string;
  /**
   * Which piece of that unit the page opens on: 0 for the passage's first page,
   * then 1, 2… for the pages that continue it. A long paragraph spans pages, and
   * without this the place would always resolve to where the passage started.
   */
  part?: number;
  /**
   * A place that is not inside a passage: the chapter's motion plate, its
   * title page, or its end. Absent means the place is the manuscript unit
   * above.
   */
  at?: 'plate' | 'opening' | 'end';
}

export function readPlace(scope?: BookStorageScope): BookPlace | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(placeKeyFor(scope));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate = parsed as Record<string, unknown>;
    if (candidate.version !== VERSION) return null;
    if (typeof candidate.chapterKey !== 'string') return null;
    // Unit -1 is the edition's apparatus (an argument or device leaf), stored
    // with its anchor block so the place still resolves after a reload. It is
    // only accepted with that block: a bare -1 cannot resolve to a leaf.
    if (typeof candidate.unit !== 'number' || candidate.unit < -1) return null;
    const at =
      candidate.at === 'plate' || candidate.at === 'opening' || candidate.at === 'end'
        ? (candidate.at as 'plate' | 'opening' | 'end')
        : undefined;
    const part =
      typeof candidate.part === 'number' && candidate.part >= 0 ? Math.floor(candidate.part) : undefined;
    const block = typeof candidate.block === 'string' ? candidate.block : undefined;
    if (candidate.unit === -1 && block === undefined) return null;
    return { chapterKey: candidate.chapterKey, unit: Math.floor(candidate.unit), block, part, at };
  } catch {
    return null;
  }
}

export function writePlace(place: BookPlace, scope?: BookStorageScope): void {
  try {
    window.localStorage.setItem(
      placeKeyFor(scope),
      JSON.stringify({
        version: VERSION,
        chapterKey: place.chapterKey,
        unit: place.unit,
        block: place.block,
        part: place.part,
        at: place.at,
      }),
    );
  } catch {
    // Losing the place is not an error, and must never interrupt reading.
  }
}
