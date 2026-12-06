// Handbook chapter videos — the R2 `video/handbooks/` clips, keyed by
// manuscript chapter number.
//
// The mapping is GENERATED from the bucket, not maintained by hand:
// `scripts/sync-handbook-videos.ts` lists `video/handbooks/`, parses each
// filename for folder / mode (b = brutal, r = recovery) / chapter / version,
// matches the folder to the pattern each manuscript's frontmatter declares,
// checks the chapter against that manuscript's own `## Chapter N` headings, and
// writes `src/data/handbookChapterVideoMap.json` (this module's only input).
//
// Two rules the sync enforces, and this module cannot undo:
//   • Chapter 4 is `## Chapter 4`. The `batch4__prompt-090__` generation prefix
//     is stripped before parsing, so a prompt number is never read as a chapter.
//   • Brutal and recovery clips belong to different handbooks. A `-b04` object
//     never resolves for the recovery book, and `-r04` never for the brutal one.
//
// Playback uses the same public R2 origin as the chapter films and the
// pattern-media registry (`R2_MEDIA_BASE`, the bucket's managed `r2.dev`
// domain). No credentials, no listing, no tokens in app code. A video URL never
// implies its handbook is published: players render only inside readers the
// handbook already opened (preview/draft rules unchanged), and the Media tab
// lists clips only for the handbooks the page resolved.
//
// Chapters without a key are simply absent — the reader renders the chapter's
// prose without a player and without an error.

import { R2_MEDIA_BASE } from '../data/patternMedia';
import handbookChapterVideoMap from '../data/handbookChapterVideoMap.json';

export interface HandbookChapterVideo {
  /** Canonical guide id this clip belongs to (never inferred from folders). */
  guideId: string;
  /** The manuscript's chapter number (`## Chapter N`), 1-based. */
  chapter: number;
  /** Playback label: `Satire · Chapter N` or `Recovery · Chapter N`. */
  label: string;
  /** Public playback URL: the R2 origin plus the exact object key. */
  url: string;
  /** Optional still, when a curated poster exists; null otherwise. */
  poster: string | null;
}

/** The generated entry: what the bucket holds for this chapter. */
interface MapChapter {
  key: string;
  version: number;
  resolvedBy: 'single-candidate' | 'version-policy' | 'curated';
  /** How many objects exist for this chapter (more than one is a reported conflict). */
  candidates: number;
  poster?: string;
}

interface VideoMap {
  playbackBase: string;
  listedAt: string;
  guides: Record<string, Record<string, MapChapter>>;
}

const MAP = handbookChapterVideoMap as unknown as VideoMap;

/** The chosen clip for a handbook's chapter, with provenance, or null. */
export function handbookChapterVideoDetail(
  guideId: string,
  chapter: number,
): { key: string; version: number; resolvedBy: MapChapter['resolvedBy']; candidates: number; poster: string | null } | null {
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  const entry = MAP.guides[guideId]?.[String(chapter)];
  if (!entry) return null;
  return {
    key: entry.key,
    version: entry.version,
    resolvedBy: entry.resolvedBy,
    candidates: entry.candidates,
    poster: entry.poster ?? null,
  };
}

function labelFor(guideId: string, chapter: number): string {
  const mode = guideId.startsWith('recovery-') ? 'Recovery' : 'Satire';
  return `${mode} · Chapter ${chapter}`;
}

/** Version 0 means the object carries no `-vNN` suffix (the original upload). */
export function handbookVideoVersionLabel(version: number): string {
  return version === 0 ? 'unversioned' : `v${String(version).padStart(2, '0')}`;
}

/**
 * The clip for a handbook's manuscript chapter, or null when the chapter has
 * none (unnumbered matter, a chapter past the uploads, or a handbook outside the
 * synced set). Accepts the manuscript's own chapter number — never a position,
 * slug, or card order.
 */
export function handbookChapterVideo(guideId: string, chapter: number): HandbookChapterVideo | null {
  const entry = handbookChapterVideoDetail(guideId, chapter);
  if (!entry) return null;
  return {
    guideId,
    chapter,
    label: labelFor(guideId, chapter),
    url: `${R2_MEDIA_BASE}/${entry.key}`,
    poster: entry.poster ? `${R2_MEDIA_BASE}/${entry.poster}` : null,
  };
}

/**
 * The clip for a paged-book chapter card (`s:cN` / `r:cN`), or null for
 * unnumbered matter (introductions, epilogues, appendices) and handbooks
 * outside the synced set. The card key's number IS the manuscript chapter
 * number.
 */
export function chapterVideoForCardKey(guideId: string, cardKey: string | undefined): HandbookChapterVideo | null {
  const match = /^\s*[sr]:c(\d+)\s*$/.exec(cardKey ?? '');
  const chapter = match ? Number(match[1]) : 0;
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  return handbookChapterVideo(guideId, chapter);
}

/** Manuscript chapters with a clip, in order. Empty outside the synced set. */
export function handbookVideoChapters(guideId: string): readonly number[] {
  return Object.keys(MAP.guides[guideId] ?? {})
    .map(Number)
    .sort((a, b) => a - b);
}

/** Whether a handbook has any synced chapter clip (gates the video UI). */
export function guideHasChapterVideos(guideId: string): boolean {
  return handbookVideoChapters(guideId).length > 0;
}

/** Guide ids with at least one clip, for the admin panel and audits. */
export function handbookVideoGuideIds(): string[] {
  return Object.keys(MAP.guides).sort();
}

/** Every synced clip, for the Media tab, audits, and tests. */
export function allHandbookChapterVideos(): HandbookChapterVideo[] {
  return handbookVideoGuideIds().flatMap((guideId) =>
    handbookVideoChapters(guideId).map((chapter) => handbookChapterVideo(guideId, chapter)!),
  );
}

/** When the bucket was listed for this mapping (surfaced in admin/audits). */
export const HANDBOOK_VIDEO_LISTED_AT = MAP.listedAt;
