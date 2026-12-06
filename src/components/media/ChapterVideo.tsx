// One handbook chapter's video — the shared player for the R2
// `video/handbooks/` clips, used in Book view, Continuous view, and the
// pattern Media tab alike.
//
// Playback contract (same as the chapter films, plus the reader's rules):
//   • user-initiated only — no autoplay, `preload="none"`, native controls,
//     keyboard-usable, `playsInline`;
//   • one soundtrack at a time — starting one pauses every other mounted
//     video (the chapter-film bus) and cancels read-aloud speech, so audio
//     can never overlap;
//   • leaving never leaves audio behind — scrolling out of view pauses,
//     unmounting (a chapter, view, or tab switch) pauses via cleanup;
//   • a load failure collapses to one line of text, never an empty frame.
//
// A player renders ONLY for a verified, connected mapping; the availability
// resolver decides present / missing / disconnected, and the element's own
// error event adds the fourth state (contacted, but couldn't load). Text and
// video are independent: a chapter can play a clip and still say its text is
// missing, or read fully and say its clip is missing.

import React, { useEffect, useRef, useState } from 'react';
import { sanitizeMediaUrl } from '../../lib/media/urlSafety';
import { CHAPTER_FILM_PAUSE_EVENT } from '../../satire/ChapterFilm';
import {
  CHAPTER_VIDEO_FAILED_NOTE,
  CHAPTER_TEXT_MISSING_NOTE,
  resolveChapterTextAvailability,
  resolveChapterVideoAvailability,
} from '../../lib/media/chapterAvailability';

function cancelSpeech(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    /* a browser refusing cancel must not break the page */
  }
}

export function ChapterVideo({
  url,
  title,
  chapterLabel,
  poster,
}: {
  url: string;
  title: string;
  chapterLabel: string;
  /** Optional still shown before the first frame is fetched. */
  poster?: string | null;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [failed, setFailed] = useState(false);
  // Orientation decides the frame's width, not the source's: a 9:16 clip is
  // never stretched, cropped, or blown up past the reading column.
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const safeUrl = sanitizeMediaUrl(url);
  const safePoster = poster ? sanitizeMediaUrl(poster) : null;
  useEffect(() => setFailed(false), [url]);

  // Out of view pauses — a chapter jump never leaves audio behind.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => !entry.isIntersecting)) video.pause();
      },
      { threshold: 0.15 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [safeUrl]);

  // One soundtrack at a time, both directions: a play elsewhere pauses this
  // player, and this player's play pauses everything else plus read-aloud.
  // Unmounting pauses, so chapter, view, and tab switches end the sound.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onElsewhere = (event: Event) => {
      if ((event as CustomEvent).detail !== video && !video.paused) video.pause();
    };
    const onPlay = () => {
      window.dispatchEvent(new CustomEvent(CHAPTER_FILM_PAUSE_EVENT, { detail: video }));
      cancelSpeech();
    };
    window.addEventListener(CHAPTER_FILM_PAUSE_EVENT, onElsewhere);
    video.addEventListener('play', onPlay);
    return () => {
      window.removeEventListener(CHAPTER_FILM_PAUSE_EVENT, onElsewhere);
      video.removeEventListener('play', onPlay);
      video.pause();
    };
  }, [safeUrl]);

  if (!safeUrl) return null;

  return (
    <figure
      className="space-y-1.5"
      data-handbook-video={chapterLabel}
      data-chapter-video-state={failed ? 'failed' : 'present'}
      data-video-orientation={orientation}
    >
      {/* Centred so a portrait clip sits in the text column at a comfortable
          size instead of being stretched across it. */}
      <div className="relative flex w-full justify-center overflow-hidden rounded-xl border border-white/10 bg-black">
        {failed ? (
          <p role="note" className="p-4 text-xs leading-relaxed text-slate-400">
            {CHAPTER_VIDEO_FAILED_NOTE}
          </p>
        ) : (
          // `src` on the element, not a <source> child: a <source> failure
          // never reaches the element's `error` event, so a broken or
          // codec-less clip would sit on a blank frame forever. With `src`
          // the fourth state (contacted, could not load) is real.
          <video
            ref={videoRef}
            controls
            playsInline
            preload="none"
            poster={safePoster ?? undefined}
            src={safeUrl}
            className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full"
            aria-label={`${chapterLabel}: ${title}`}
            onLoadedMetadata={(event) => {
              const element = event.currentTarget;
              setOrientation(element.videoHeight > element.videoWidth ? 'portrait' : 'landscape');
            }}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <figcaption className="text-[10px] uppercase tracking-wider text-slate-500">{chapterLabel} · video</figcaption>
    </figure>
  );
}

/**
 * A chapter's media block for the handbook readers. Text and video resolve
 * independently, so each half names its own state:
 *
 *   • clip present      → the player, and nothing about a missing clip
 *   • clip missing      → "No chapter video has been recorded for this chapter yet."
 *   • clip disconnected → "…its media source is not connected right now."
 *   • clip failed       → the player's own one-line load failure
 *   • no text           → "The written text for this chapter has not been added yet."
 *
 * Every handbook gets the slot, chapter by chapter: most manuscripts have no
 * clips recorded yet, and their chapters say so in one line rather than
 * rendering nothing. Unnumbered matter never claims a numbered clip is missing.
 */
export function HandbookChapterVideo({
  guideId,
  chapter,
  hasBody,
}: {
  guideId: string;
  /** The manuscript's own chapter number; null for unnumbered matter. */
  chapter: number | null;
  /** Whether the chapter carries any written text. */
  hasBody: boolean;
}) {
  // Connectivity is live: going offline disconnects the source, coming back
  // restores the player without a reload.
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setOnline(navigator.onLine !== false);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  const video = resolveChapterVideoAvailability(guideId, chapter, { online });
  const text = resolveChapterTextAvailability(hasBody);
  // The RESOLVER decides what may be said: it is the only place that knows
  // whether this chapter is numbered, whether the guide has a clip program,
  // and whether a recorded clip is reachable. Re-deriving a sentence here from
  // `state` alone would tell a reader that unnumbered matter "has no chapter
  // video recorded" — a claim about a chapter that does not exist. Text stays
  // independent of the video program: a chapter with no clip program at all
  // can still lack its written text, and must say so. When there is nothing at
  // all to report, the block renders nothing.
  const note = video.programmed ? video.note : null;
  if (!note && text.state === 'present' && video.state !== 'present') return null;
  return (
    <div className="space-y-1.5" data-chapter-media={video.programmed ? video.state : 'none'} data-chapter-text={text.state}>
      {video.state === 'present' && video.url && video.label && (
        <ChapterVideo url={video.url} title={video.label} chapterLabel={video.label} poster={video.poster} />
      )}
      {note && (
        <p role="note" className="rounded-xl border border-dashed border-white/15 p-3 text-xs leading-relaxed text-slate-400">
          {note}
        </p>
      )}
      {text.state === 'missing' && (
        <p role="note" className="rounded-xl border border-dashed border-white/15 p-3 text-xs leading-relaxed text-slate-400">
          {CHAPTER_TEXT_MISSING_NOTE}
        </p>
      )}
    </div>
  );
}
