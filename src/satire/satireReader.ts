// The satire reader round: one manuscript chapter, three visual compositions.
//
// Everything here is shared mechanics, never a visual identity. All three
// contenders read the SAME book through the SAME development-only draft
// registry, open the SAME chapter by default, and keep the SAME reading
// controls. What differs between them lives in their own component and
// stylesheet.
//
// The manuscript is not copied into this folder. It is loaded at runtime from
// the draft registry (which returns nothing in a production build), and no
// sentence of it is authored here — including the chapter title, which is read
// from the manuscript's own heading.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { preloadSingleBook, preloadTwoBooks, toBook, type Book } from '../compare/twoBooks';
import { getBrutalGuideById, getRecoveryGuideById } from '../lib/patterns/catalog';
import type { ManuscriptChapter } from '../compare/compareData';

/**
 * The chapter every contender opens on: the one with hidden strings in it.
 *
 * Matched by subject, never by number. Chapter numbers are property of the
 * current edition — the approved second edition moved this chapter from 6 to 6
 * again but moved two others, and the illustrated chapters are found by what
 * they are about.
 */
export const TARGET_CHAPTER = /give\s+to\s+get/i;

export type SatireState =
  | { status: 'loading' }
  | { status: 'ready'; book: Book }
  | { status: 'empty'; message: string }
  | { status: 'error'; message: string };

/**
 * One load per page. The loader is module-cached, so three contenders visited in
 * sequence never parse the book twice, and a failure is reported rather than
 * papered over with invented prose.
 */
export function useSatireBook(): SatireState {
  const [state, setState] = useState<SatireState>({ status: 'loading' });

  useEffect(() => {
    let live = true;
    preloadTwoBooks().then((next) => {
      if (!live) return;
      if (next.status === 'ready') {
        setState({ status: 'ready', book: next.satire });
        return;
      }
      if (next.status === 'error') {
        setState({ status: 'error', message: next.message });
        return;
      }
      if (next.status === 'empty') {
        setState({ status: 'empty', message: next.reason });
        return;
      }
      setState({ status: 'empty', message: 'The draft registry reported no book.' });
    });
    return () => {
      live = false;
    };
  }, []);

  return state;
}

/**
 * Any one handbook as a book, by guide id. The Martyr satire keeps its own
 * hook below; every other handbook loads here — same registry, same paging.
 */
export function useDraftBook(contentType: 'brutal-guide' | 'recovery-guide', guideId: string, enabled = true): SatireState {
  const [state, setState] = useState<SatireState>({ status: 'loading' });

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    preloadSingleBook(contentType, guideId).then((next) => {
      if (!live) return;
      if (next.status === 'ready') {
        setState({ status: 'ready', book: next.book });
        return;
      }
      if (next.status === 'error') {
        setState({ status: 'error', message: next.message });
        return;
      }
      if (next.status === 'empty') {
        setState({ status: 'empty', message: next.reason });
        return;
      }
      setState({ status: 'empty', message: 'The draft registry reported no book.' });
    });
    return () => {
      live = false;
    };
  }, [contentType, enabled, guideId]);

  return state;
}

const ROMAN = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
];

/** The chapter's heading, with the manuscript's own "Chapter N:" prefix removed. */
export function chapterTitle(chapter: ManuscriptChapter): string {
  return chapter.title;
}

/**
 * "Chapter 6" for numbered chapters, the manuscript's own label otherwise.
 *
 * `tone` names the reader the label is printed in: a satire handbook's opening
 * chapter *is* the satire notice, while a recovery handbook opens on a plain
 * note — printing "Satire notice" over a recovery book mislabels the surface.
 */
export function chapterLabel(chapter: ManuscriptChapter, tone: 'satire' | 'recovery' = 'satire'): string {
  const heading = chapter.sections[0]?.heading ?? '';
  const numbered = /^\s*chapter\s+(\d+)/i.exec(heading);
  if (numbered) return `Chapter ${numbered[1]}`;
  const appendix = /^\s*appendix\s+([a-z])\b/i.exec(heading);
  if (appendix) return `Appendix ${appendix[1].toUpperCase()}`;
  if (/^\s*introduction\b/i.test(heading)) return 'Introduction';
  if (chapter.kind === 'opening') return tone === 'recovery' ? 'Opening note' : 'Satire notice';
  if (/conclusion/i.test(heading)) return 'Conclusion';
  if (/reflection/i.test(heading)) return 'Reflection';
  return chapter.title;
}

/**
 * Any handbook as a book, published or draft. Published guides resolve
 * synchronously from the runtime catalog (always visible); anything else
 * loads through the draft registry exactly like the satire round. This is the
 * loader the unified Library uses — the draft-only hooks above stay as they
 * are for the experimental rooms.
 */
export function useLibraryBook(
  contentType: 'brutal-guide' | 'recovery-guide',
  guideId: string,
  enabled = true,
): SatireState {
  const publishedBook = useMemo(() => {
    if (contentType === 'brutal-guide') {
      const guide = getBrutalGuideById(guideId);
      return guide ? toBook(guide, 'satire') : null;
    }
    const guide = getRecoveryGuideById(guideId);
    return guide ? toBook(guide, 'recovery') : null;
  }, [contentType, guideId]);
  const draft = useDraftBook(contentType, guideId, enabled && !publishedBook);
  if (publishedBook) return { status: 'ready', book: publishedBook };
  if (!enabled) return { status: 'loading' };
  return draft;
}

/**
 * A rail numeral: the manuscript's own chapter number as a roman numeral, `fin`
 * for the conclusion, `nota` for front matter that precedes chapter one.
 * Nothing is invented — an unnumbered chapter gets a mark, not a fake number.
 */
export function railNumeral(chapter: ManuscriptChapter): string {
  const heading = chapter.sections[0]?.heading ?? '';
  const numbered = /^\s*chapter\s+(\d+)/i.exec(heading);
  if (numbered) {
    const value = Number(numbered[1]);
    return ROMAN[value - 1] ?? String(value);
  }
  // Appendix letters are the manuscript's own labels, not numerals: printing
  // "Appendix A" as "I" would number it as a chapter it is not.
  const appendix = /^\s*appendix\s+([a-z])\b/i.exec(heading);
  if (appendix) return appendix[1].toUpperCase();
  if (/^\s*introduction\b/i.test(heading)) return 'intro';
  if (chapter.kind === 'opening') return 'nota';
  if (/conclusion/i.test(heading)) return 'fin';
  if (/reflection/i.test(heading)) return 'quest';
  return '·';
}

/** Index of the chapter this round opens on. */
export function targetChapterIndex(chapters: readonly ManuscriptChapter[]): number {
  const index = chapters.findIndex((chapter) => TARGET_CHAPTER.test(chapter.sections[0]?.heading ?? ''));
  return index >= 0 ? index : 0;
}

/**
 * Chapter position, remembered per contender.
 *
 * The first visit always opens on "Give With Hidden Strings"; after that a
 * reader returns where they left off, which is what the Atlas already does.
 */
export function useChapterPosition(chapters: readonly ManuscriptChapter[], storageKey: string) {
  const [index, setIndex] = useState<number>(0);
  const restored = useRef(false);

  // One restore, after the book arrives. Reading and writing are kept apart so a
  // save can never overwrite the stored place with the chapter we happened to
  // render while the manuscript was still loading.
  useEffect(() => {
    if (restored.current || chapters.length === 0) return;
    restored.current = true;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const found = chapters.findIndex((chapter) => chapter.key === saved);
        if (found >= 0) {
          setIndex(found);
          return;
        }
      }
    } catch {
      /* a lost place is not an error */
    }
    setIndex(targetChapterIndex(chapters));
  }, [chapters, storageKey]);

  const select = useCallback(
    (next: number) => {
      const bounded = Math.max(0, Math.min(chapters.length - 1, next));
      setIndex(bounded);
      const chapter = chapters[bounded];
      if (!chapter) return;
      try {
        window.localStorage.setItem(storageKey, chapter.key);
      } catch {
        /* presentation only */
      }
    },
    [chapters, storageKey],
  );

  return {
    index,
    chapter: chapters[index] ?? null,
    select,
    previous: index > 0 ? chapters[index - 1] : null,
    next: index < chapters.length - 1 ? chapters[index + 1] : null,
  };
}

/** Blocks of a chapter in manuscript order, with their section id attached. */
export interface ChapterUnit {
  kind: 'subhead' | 'paragraph' | 'bullet' | 'table';
  text: string;
  /** Cells, for a table block only: `rows[0]` is the header row. */
  rows?: string[][];
  sectionId: string;
  /** Position of the section among the chapter's sections (0 = lead). */
  sectionIndex: number;
}

export function chapterUnits(chapter: ManuscriptChapter): ChapterUnit[] {
  return chapter.sections.flatMap((section, sectionIndex) => [
    ...(sectionIndex > 0
      ? [{ kind: 'subhead' as const, text: section.heading, sectionId: section.id, sectionIndex }]
      : []),
    ...section.blocks.map((block) => ({
      kind: block.kind,
      text: block.text,
      ...(block.kind === 'table' ? { rows: block.rows ?? [] } : {}),
      sectionId: section.id,
      sectionIndex,
    })),
  ]);
}

/** Quote lines in this manuscript are the spoken ones; the layout may set them. */
export function isSpoken(text: string): boolean {
  return /^[“"]/.test(text.trim());
}

/** True for the manuscript's own "Translation:" cue lines. */
export function isCue(text: string): boolean {
  return /^translation:\s*$/i.test(text.trim());
}

/** A four-digit volume of interface time, used as a printed-date device. */
export function printedYear(): string {
  return String(new Date().getFullYear());
}
