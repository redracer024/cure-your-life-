// Handbook chapter videos — the R2 `video/handbooks/` clips, keyed by
// manuscript chapter number.
//
// Verified against a live listing of the `bodysignal-media` bucket (53
// objects, three folders: `controller`, `stonewaller`, `withdrawn-one`).
// The filename convention is `{folder}-{b|r}{NN}.mp4`, where the two-digit
// number is the MANUSCRIPT chapter number (`## Chapter N`) — `b` clips
// belong to the brutal (Satire) handbook, `r` to the recovery handbook.
// Introductions, epilogues, and appendices carry no number and therefore no
// clip: `withdrawn-one-b01` is Chapter 1, never the introduction. Folder to
// canonical pattern is verified against each manuscript's frontmatter
// `patternIds` (the `withdrawn-one` folder belongs to `the-withdrawn-one`).
//
// One gap is real: `recovery-controller-not-a-permit` has 12 manuscript
// chapters but only `r01`–`r06` exist — chapters 7–12 have no clip. Every
// other numbered chapter of the six handbooks has exactly one clip; no
// extra, mis-numbered, or ambiguous files exist.
//
// Playback uses the same public R2 origin as the chapter films and the
// pattern-media registry. No credentials, no listing, no tokens in app
// code. A video URL never implies its handbook is published: players render
// only inside readers the handbook already opened (preview/draft rules
// unchanged), and the Media tab lists clips only for the handbooks the
// page resolved.

import { R2_MEDIA_BASE } from '../data/patternMedia';

export interface HandbookChapterVideo {
  /** Canonical guide id this clip belongs to (never inferred from folders). */
  guideId: string;
  /** The manuscript's chapter number (`## Chapter N`), 1-based. */
  chapter: number;
  /** Playback label: `Satire · Chapter N` or `Recovery · Chapter N`. */
  label: string;
  /** Public playback URL: the R2 origin plus the exact object key. */
  url: string;
}

interface HandbookVideoEntry {
  guideId: string;
  folder: string;
  /** `b` (Satire) or `r` (Recovery) — the filename's mode letter. */
  mode: 'b' | 'r';
  /** Verified manuscript chapters that have a clip. */
  chapters: readonly number[];
}

const HANDBOOK_VIDEO_ENTRIES: readonly HandbookVideoEntry[] = [
  {
    guideId: 'brutal-controller-my-way',
    folder: 'controller',
    mode: 'b',
    chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  {
    guideId: 'recovery-controller-not-a-permit',
    folder: 'controller',
    mode: 'r',
    // Manuscript has 12 chapters; r07–r12 were never uploaded.
    chapters: [1, 2, 3, 4, 5, 6],
  },
  {
    guideId: 'brutal-stonewaller-house-with-no-door',
    folder: 'stonewaller',
    mode: 'b',
    chapters: [1, 2, 3, 4, 5, 6, 7],
  },
  {
    guideId: 'recovery-stonewaller-door-a-pause-a-way-back',
    folder: 'stonewaller',
    mode: 'r',
    chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  {
    guideId: 'brutal-withdrawn-one-human-ghost',
    folder: 'withdrawn-one',
    mode: 'b',
    chapters: [1, 2, 3, 4, 5, 6, 7, 8],
  },
  {
    guideId: 'recovery-withdrawn-one-way-back-that-fits',
    folder: 'withdrawn-one',
    mode: 'r',
    chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
];

function objectKey(entry: HandbookVideoEntry, chapter: number): string {
  const nn = String(chapter).padStart(2, '0');
  return `video/handbooks/${entry.folder}/${entry.folder}-${entry.mode}${nn}.mp4`;
}

/**
 * The verified clip for a handbook's manuscript chapter, or null when the
 * chapter has none (unnumbered matter, a chapter past the uploads, or a
 * handbook outside the verified set). Accepts the manuscript's own chapter
 * number — never a position, slug, or card order.
 */
export function handbookChapterVideo(guideId: string, chapter: number): HandbookChapterVideo | null {
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  const entry = HANDBOOK_VIDEO_ENTRIES.find((candidate) => candidate.guideId === guideId);
  if (!entry || !entry.chapters.includes(chapter)) return null;
  return {
    guideId: entry.guideId,
    chapter,
    label: `${entry.mode === 'b' ? 'Satire' : 'Recovery'} · Chapter ${chapter}`,
    url: `${R2_MEDIA_BASE}/${objectKey(entry, chapter)}`,
  };
}

/**
 * The verified clip for a paged-book chapter card (`s:cN` / `r:cN`), or
 * null for unnumbered matter (introductions, epilogues, appendices) and
 * handbooks outside the verified set. Same table as the reader lookup —
 * the card key's number IS the manuscript chapter number.
 */
export function chapterVideoForCardKey(guideId: string, cardKey: string | undefined): HandbookChapterVideo | null {
  const match = /^\s*[sr]:c(\d+)\s*$/.exec(cardKey ?? '');
  const chapter = match ? Number(match[1]) : 0;
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  return handbookChapterVideo(guideId, chapter);
}

/** Manuscript chapters with a verified clip, in order. Empty outside the set. */
export function handbookVideoChapters(guideId: string): readonly number[] {
  return HANDBOOK_VIDEO_ENTRIES.find((entry) => entry.guideId === guideId)?.chapters ?? [];
}

/** Whether a handbook has any verified chapter clip (gates the video UI). */
export function guideHasChapterVideos(guideId: string): boolean {
  return handbookVideoChapters(guideId).length > 0;
}

/** Every verified clip (53), for the Media tab, audits, and tests. */
export function allHandbookChapterVideos(): HandbookChapterVideo[] {
  return HANDBOOK_VIDEO_ENTRIES.flatMap((entry) =>
    entry.chapters.map(
      (chapter): HandbookChapterVideo => ({
        guideId: entry.guideId,
        chapter,
        label: `${entry.mode === 'b' ? 'Satire' : 'Recovery'} · Chapter ${chapter}`,
        url: `${R2_MEDIA_BASE}/${objectKey(entry, chapter)}`,
      }),
    ),
  );
}
