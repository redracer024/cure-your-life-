// The Martyr has TWO books, and this module is the comparison gallery's one
// source for both of them.
//
//   SATIRE   `brutal-martyr-ledger`  — "The Complete Moron's Handbook to
//            Behavioral Martyrdom" (18 chapters, 2 appendices)
//   RECOVERY `recovery-martyr-giving-without-a-receipt` — "Ledger's Guide to
//            Giving Without a Receipt" (12 chapters)
//
// They share a mascot (Ledger the Sphynx) and a pattern. They do not share a
// chapter count, a voice, or a structure, so nothing here maps them by index.
// See ./crossBookMap for the subject mapping and its status.
//
// Both books are draft/not-published records and are reached ONLY through the
// DEV-guarded draft registry, exactly like every other preview surface. In a
// production build the registry returns [] and this loader reports `empty`.

import type { ContentSections } from '../lib/patterns/canonicalPattern';
import { buildGuideChapters, sectionBlocks, type GuideChapterGroup } from '../lib/patterns/guideChapters';
import { CHAPTER_PREFIX, type ManuscriptChapter, type ManuscriptSection } from './compareData';

export type BookKind = 'satire' | 'recovery';

export const SATIRE_ID = 'brutal-martyr-ledger';
export const RECOVERY_ID = 'recovery-martyr-giving-without-a-receipt';

export interface Book {
  kind: BookKind;
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  /** One line of interface framing, never a claim about the prose. */
  label: string;
  mascotId: string | null;
  /** Editorial stage, read from the ledger that promotion writes. */
  stage: 'approved' | 'needs-review' | 'draft';
  /** The satire carries its own disclaimer in frontmatter; recovery does not. */
  disclaimer: string | null;
  chapters: ManuscriptChapter[];
  chapterCount: number;
  words: number;
  sections: number;
}

export type TwoBookState =
  | { status: 'loading' }
  | { status: 'ready'; satire: Book; recovery: Book }
  | { status: 'empty'; reason: string }
  | { status: 'error'; message: string };

export type SingleBookState =
  | { status: 'loading' }
  | { status: 'ready'; book: Book }
  | { status: 'empty'; reason: string }
  | { status: 'error'; message: string };

/** Editorial stage by guide id, as recorded by the promotion ledger. */
const STAGE: Record<string, Book['stage']> = {
  [SATIRE_ID]: 'approved',
  [RECOVERY_ID]: 'needs-review',
};

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * A card key that survives grouping: the manuscript's own chapter number when
 * the heading states one, otherwise the kind of front/back matter it is.
 * Chapter grouping numbers cards in document order, so the number on the card
 * is NOT the number in the book — the heading is the only reliable source.
 */
export function cardKeyOf(heading: string, cardKind: 'opening' | 'chapter', kind: BookKind): string {
  const prefix = kind === 'satire' ? 's' : 'r';
  const numbered = /^\s*chapter\s+(\d+)/i.exec(heading);
  if (numbered) return `${prefix}:c${numbered[1]}`;
  // Appendices are keyed by their own letter: two appendices without distinct
  // keys would share one index entry and silently lose a cross-book target.
  const appendix = /^\s*appendix\s+([a-z])\b/i.exec(heading);
  if (appendix) return `${prefix}:appendix-${appendix[1].toLowerCase()}`;
  if (/^\s*introduction\b/i.test(heading)) return `${prefix}:introduction`;
  if (/conclusion/i.test(heading)) return `${prefix}:conclusion`;
  if (/reflection/i.test(heading)) return `${prefix}:reflection`;
  if (cardKind === 'opening') return `${prefix}:opening`;
  return `${prefix}:other`;
}

function toSection(section: ContentSections): ManuscriptSection {
  return {
    id: section.id,
    heading: section.heading,
    blocks: sectionBlocks(section).map((block) => ({
      kind: block.kind,
      text: block.text,
      ...(block.kind === 'table' ? { rows: block.rows } : {}),
    })),
  };
}

function toChapters(groups: readonly GuideChapterGroup[], kind: BookKind): ManuscriptChapter[] {
  return groups.map((group) => {
    const sections = group.sections.map(toSection);
    const heading = group.lead.heading;
    return {
      key: group.lead.id,
      kind: group.kind,
      number: group.number,
      title:
        group.kind === 'opening'
          ? heading
          : CHAPTER_PREFIX.test(heading)
            ? heading.replace(CHAPTER_PREFIX, '').trim()
            : heading,
      sections,
      words: sections.reduce(
        (sum, section) => sum + section.blocks.reduce((n, block) => n + words(block.text), 0),
        0,
      ),
      cardKey: cardKeyOf(heading, group.kind, kind),
    };
  });
}

interface ParsedGuideLike {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  sections: readonly ContentSections[];
  animalId?: string | null;
  disclaimer?: string;
}

/**
 * Any parsed handbook record as a paged book — the Martyr pair are the first
 * two, not a special case. Shared by the comparison gallery, the Handbook
 * Library, and the Media Center so one manuscript never gets two paginations.
 */
export function toBook(guide: ParsedGuideLike, kind: BookKind): Book {
  const groups = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  const chapters = toChapters(groups, kind);
  const disclaimer = typeof guide.disclaimer === 'string' ? guide.disclaimer : null;
  return {
    kind,
    id: guide.id,
    slug: guide.slug,
    title: guide.title,
    subtitle: guide.subtitle ?? '',
    label:
      kind === 'satire'
        ? 'The satirical book · a story, not a softer wording'
        : 'The recovery book · direct guidance for the same pattern',
    mascotId: typeof guide.animalId === 'string' ? guide.animalId : null,
    stage: STAGE[guide.id] ?? 'draft',
    disclaimer,
    chapters,
    /** Numbered chapters only: front matter and closing reflections are not chapters. */
    chapterCount: chapters.filter((chapter) => /^\s*chapter\s+\d+/i.test(chapter.sections[0]?.heading ?? '')).length,
    words: chapters.reduce((sum, chapter) => sum + chapter.words, 0),
    sections: groups.reduce((sum, group) => sum + group.sections.length, 0),
  };
}

let promise: Promise<TwoBookState> | null = null;

export function preloadTwoBooks(): Promise<TwoBookState> {
  if (!promise) {
    promise = (async (): Promise<TwoBookState> => {
      // Production never loads the draft registry: the positive DEV guard lets
      // the production build eliminate the dynamic import (and its chunk)
      // entirely, while development keeps the lab behavior verbatim.
      if (!import.meta.env.DEV) {
        return {
          status: 'empty',
          reason: 'Published handbooks read through the Library; drafts are development-only.',
        };
      }
      try {
        const { loadDraftHandbookRecords } = await import('../lib/patterns/draftRegistry');
        const { records, error } = await loadDraftHandbookRecords();
        if (error) return { status: 'error', message: error };
        const satireRecord = records.find((entry) => entry.contentType === 'brutal-guide' && entry.guide.id === SATIRE_ID);
        const recoveryRecord = records.find((entry) => entry.contentType === 'recovery-guide' && entry.guide.id === RECOVERY_ID);
        if (!satireRecord || !recoveryRecord) {
          return {
            status: 'empty',
            reason:
              'This build cannot see both manuscripts. They are unpublished drafts, reachable only through the development draft registry — a production build shows no handbook at all.',
          };
        }
        if (satireRecord.guide.published || recoveryRecord.guide.published) {
          return { status: 'empty', reason: 'A manuscript reports itself as published, which this gallery does not expect; neither was opened.' };
        }
        return {
          status: 'ready',
          satire: toBook(satireRecord.guide as unknown as ParsedGuideLike, 'satire'),
          recovery: toBook(recoveryRecord.guide as unknown as ParsedGuideLike, 'recovery'),
        };
      } catch (caught) {
        return { status: 'error', message: caught instanceof Error ? caught.message : String(caught) };
      }
    })();
  }
  return promise;
}

/**
 * One handbook record as a paged book, by guide id. The Martyr pair load
 * through preloadTwoBooks; every other handbook loads here — same parser,
 * same pagination, no second implementation.
 */
export async function preloadSingleBook(contentType: 'brutal-guide' | 'recovery-guide', guideId: string): Promise<SingleBookState> {
  // Same production elimination as preloadTwoBooks: drafts are DEV-only.
  if (!import.meta.env.DEV) {
    return {
      status: 'empty',
      reason: 'Published handbooks read through the Library; drafts are development-only.',
    };
  }
  try {
    const { loadDraftHandbookRecords } = await import('../lib/patterns/draftRegistry');
    const { records, error } = await loadDraftHandbookRecords();
    if (error) return { status: 'error', message: error };
    const record = records.find((entry) => entry.contentType === contentType && entry.guide.id === guideId);
    if (!record) {
      return {
        status: 'empty',
        reason:
          'This manuscript is an unpublished draft, reachable only through the development draft registry — a production build shows no handbook at all.',
      };
    }
    if (record.guide.published) {
      return { status: 'empty', reason: 'A manuscript reports itself as published, which this reader does not expect; it was not opened.' };
    }
    return {
      status: 'ready',
      book: toBook(record.guide as unknown as ParsedGuideLike, contentType === 'brutal-guide' ? 'satire' : 'recovery'),
    };
  } catch (caught) {
    return { status: 'error', message: caught instanceof Error ? caught.message : String(caught) };
  }
}

/** One-line description of the two-book pair, counted from the parsed books. */
export function pairSummary(state: TwoBookState): string {
  if (state.status !== 'ready') return 'Two books · none loaded';
  return `${state.satire.chapterCount + state.recovery.chapterCount} chapters across two books · ${(
    (state.satire.words + state.recovery.words) /
    1000
  ).toFixed(1)}k words`;
}
