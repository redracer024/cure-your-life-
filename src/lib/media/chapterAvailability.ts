// Chapter availability — text and video are resolved INDEPENDENTLY.
//
// A handbook chapter can exist as written prose, as a clip, as both, or as
// neither, and each half states its own status. Nothing here guesses:
//
//   text   — present when the parsed chapter carries any body block;
//            missing when the heading exists but no prose does.
//   video  — present when a verified clip is recorded for this manuscript
//            chapter; missing when the clip program covers the guide but this
//            chapter has no clip yet; disconnected when a clip IS recorded but
//            its source cannot be reached from this app (offline, blank/unsafe
//            URL, or an origin other than the connected media origin).
//
// A load failure AFTER a connected source was contacted is a different state
// and belongs to the player (it knows when the element errors); see
// components/media/ChapterVideo.tsx.
//
// Every handbook is judged chapter by chapter. The clip program currently
// covers 20 of the shelved manuscripts, so most chapters resolve to `missing`
// and say so in one line: a reader is never told a chapter has a video it does
// not have, and never shown an empty frame where one belongs. Unnumbered matter
// (introduction, appendix) never claims a numbered clip is missing.

import { R2_MEDIA_BASE } from '../../data/patternMedia';
import { handbookChapterVideo } from '../../satire/handbookChapterVideos';

export type ChapterVideoState = 'present' | 'missing' | 'disconnected';
export type ChapterTextState = 'present' | 'missing';

export const CHAPTER_TEXT_MISSING_NOTE = 'The written text for this chapter has not been added yet.';
export const CHAPTER_VIDEO_MISSING_NOTE = 'No chapter video has been recorded for this chapter yet.';
export const CHAPTER_VIDEO_DISCONNECTED_NOTE =
  'The chapter video is recorded, but its media source is not connected right now.';
export const CHAPTER_VIDEO_FAILED_NOTE = 'The chapter video could not be loaded. The written chapter stands on its own.';

export interface ChapterVideoAvailability {
  /** True when this chapter's clip can be judged at all — i.e. it is numbered.
   *  Unnumbered matter is not part of the numbering, so nothing is claimed. */
  programmed: boolean;
  state: ChapterVideoState;
  url: string | null;
  label: string | null;
  /** Optional still for the player, when a curated poster exists. */
  poster: string | null;
  /** Specific, user-facing sentence for the state; null when there is nothing to say. */
  note: string | null;
}

export interface ChapterTextAvailability {
  state: ChapterTextState;
  note: string | null;
}

/**
 * Resolve one chapter's clip.
 *
 * `online` defaults to the browser's own connectivity signal; tests pass it
 * explicitly so the three states are provable without a network.
 */
export function resolveChapterVideoAvailability(
  guideId: string,
  chapter: number | null,
  options: { online?: boolean; origin?: string } = {},
): ChapterVideoAvailability {
  const clip = chapter === null ? null : handbookChapterVideo(guideId, chapter);
  if (!clip) {
    // Unnumbered matter (introduction, appendix) is not a missing chapter: it
    // simply never has a numbered clip. Only a numbered chapter can be missing,
    // and a numbered chapter is missing whenever the bucket holds no clip for
    // it — the handbook still gets the slot, and this sentence is what it says.
    return {
      programmed: chapter !== null,
      state: 'missing',
      url: null,
      label: null,
      poster: null,
      note: chapter === null ? null : CHAPTER_VIDEO_MISSING_NOTE,
    };
  }
  const expectedOrigin = options.origin ?? R2_MEDIA_BASE;
  const online = options.online ?? (typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const sameOrigin = clip.url.startsWith(`${expectedOrigin}/`);
  if (!online || !sameOrigin) {
    return {
      programmed: true,
      state: 'disconnected',
      url: null,
      label: clip.label,
      poster: null,
      note: CHAPTER_VIDEO_DISCONNECTED_NOTE,
    };
  }
  return { programmed: true, state: 'present', url: clip.url, label: clip.label, poster: clip.poster, note: null };
}

/** Resolve one chapter's written text from whether it carries any body block. */
export function resolveChapterTextAvailability(hasBody: boolean): ChapterTextAvailability {
  return hasBody
    ? { state: 'present', note: null }
    : { state: 'missing', note: CHAPTER_TEXT_MISSING_NOTE };
}
