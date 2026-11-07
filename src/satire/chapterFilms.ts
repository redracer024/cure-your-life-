// Chapter films for the facing-page edition.
//
// Twelve chapter videos live in the public R2 bucket under `video/`, one per
// manuscript chapter I–XII. The exact object keys are `video/martyr I.mp4`
// through `video/martyr XII.mp4` — a space, a capital roman numeral, `.mp4` —
// verified against a live bucket listing (all twelve resolve as `video/mp4`
// with byte-range support). Chapters XIII and later have no film yet, and the
// reader prints no player for them.
//
// Playback uses the public R2 domain plus the exact key. No credentials, no
// listing, no tokens in app code — the `r2.dev` domain is the documented
// development origin (see `docs/media-content-workflow.md`); a custom media
// domain can replace this base without touching the mapping.
//
// The mapping is keyed on the manuscript's own chapter number — the `s:cN`
// card key — never on the chapter's position in the book or its slug, so
// reordering the contents or retitling a chapter cannot move a film.
export const CHAPTER_FILM_BASE = 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const;

export interface ChapterFilmEntry {
  /** The manuscript's chapter number, 1–12. */
  chapter: number;
  roman: (typeof ROMAN)[number];
  /** Public playback URL: the R2 domain plus the exact object key. */
  url: string;
}

/**
 * The film for a chapter, or null when the chapter has none. Accepts the
 * chapter's card key (`s:c6`) so the lookup survives retitling; anything that
 * is not a numbered chapter I–XII — front matter, appendices, XIII and later —
 * has no film and gets no player.
 */
export function filmForCardKey(cardKey: string | undefined): ChapterFilmEntry | null {
  const match = /^\s*s:c(\d+)\s*$/.exec(cardKey ?? '');
  const chapter = match ? Number(match[1]) : 0;
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > ROMAN.length) return null;
  const roman = ROMAN[chapter - 1];
  return {
    chapter,
    roman,
    url: `${CHAPTER_FILM_BASE}/video/${encodeURIComponent(`martyr ${roman}.mp4`)}`,
  };
}
