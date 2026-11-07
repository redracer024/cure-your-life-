// Chapter model shared by the paged-book loader and the readers.
//
// This is a deliberate slim port of the experimental worktree's
// `compare/compareData.ts`: only the chapter model travels into the main
// application. The comparison-gallery model (RECORD, PATTERN, QUESTIONS,
// manuscript preload from the preview room) stays in `.lab` — it belongs to
// the DEV design gallery, not to the product.

/**
 * One block as the readers receive it. A table keeps its cells (`rows`) so a
 * surface can print the columns, and its `text` so a surface that only prints
 * text still prints every cell in order.
 */
export interface ManuscriptBlock {
  kind: 'paragraph' | 'bullet' | 'table';
  text: string;
  rows?: string[][];
}

export interface ManuscriptSection {
  id: string;
  heading: string;
  blocks: ManuscriptBlock[];
}

export interface ManuscriptChapter {
  key: string;
  kind: 'opening' | 'chapter';
  number: number | null;
  title: string;
  sections: ManuscriptSection[];
  words: number;
  /** Cross-book key (see twoBooks.cardKeyOf); only set by the two-book loader. */
  cardKey?: string;
}

/**
 * The part of a heading that numbers it, so a card's title is the title and not
 * "Chapter 6: The Bait…". Appendices and the introduction are prefixes too:
 * their numeral is printed by the page, and repeating it inside the heading
 * gave the contents rail "Appendix A: Appendix A: …".
 */
export const CHAPTER_PREFIX = /^\s*(?:chapter\s+\d+|appendix\s+[a-z]|introduction)\s*:?\s*/i;

export function chapterTitle(heading: string): string {
  return heading.replace(CHAPTER_PREFIX, '').trim() || heading;
}

export function chapterById(chapters: readonly ManuscriptChapter[], id: string | null): ManuscriptChapter | null {
  if (!id) return null;
  return chapters.find((chapter) => chapter.key === id) ?? null;
}

/** The chapter's own "find the omitted sentence" section, if it has one. */
export function omittedSentenceFor(chapter: ManuscriptChapter | null): ManuscriptSection | null {
  if (!chapter) return null;
  return chapter.sections.find((section) => /omitted sentence/i.test(section.heading)) ?? null;
}
