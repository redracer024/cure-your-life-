import React, { useEffect, useRef, useState } from 'react';
import { sanitizeMediaUrl } from '../lib/media/urlSafety';
import type { ChapterFilmEntry } from './chapterFilms';

/**
 * One chapter's film, embedded on the chapter's opening leaf beneath the
 * heading and the argument — a player on the page, never a link away from it.
 * Chapters without a film render nothing at all, so their openings keep their
 * composed shape instead of holding an empty frame.
 *
 * Playback rules, all local:
 *   • user-initiated only — no autoplay, `preload="metadata"`, native
 *     controls (keyboard-usable: arrows seek when the video has focus, and
 *     the reader's own arrow-key turning stands aside for it);
 *   • one film at a time — starting one pauses any other mounted film, and a
 *     film that scrolls or turns out of view pauses itself;
 *   • leaving the page or the chapter never leaves audio behind — hiding the
 *     spread (a page turn) pauses, unmounting (a chapter change) pauses;
 *   • a failed load collapses to one line of text, never an empty container.
 */
/** Shared bus: a play dispatches its own element, and every other mounted video pauses. Handbook chapter clips join the same bus. */
export const CHAPTER_FILM_PAUSE_EVENT = 'sat-book:pause-films';

const PAUSE_OTHERS = CHAPTER_FILM_PAUSE_EVENT;

export function ChapterFilm({ film, title }: { film: ChapterFilmEntry; title: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // Reserve the 16:9 frame every delivered film has measured at, so the leaf
  // does not jump when the bytes arrive; corrected from the real metadata.
  const [ratio, setRatio] = useState('16 / 9');
  const [failed, setFailed] = useState(false);
  const safeUrl = sanitizeMediaUrl(film.url);

  // A hidden spread keeps its video mounted and playing, so visibility — not
  // mounting — decides: turning or scrolling the film out of view pauses it.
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
  }, []);

  // A play tells every other mounted film to stop, carrying its own element so
  // it never mutes itself; unmounting pauses, so a chapter change ends the
  // sound with the page.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onElsewhere = (event: Event) => {
      if ((event as CustomEvent).detail !== video && !video.paused) video.pause();
    };
    const onPlay = () => window.dispatchEvent(new CustomEvent(PAUSE_OTHERS, { detail: video }));
    window.addEventListener(PAUSE_OTHERS, onElsewhere);
    video.addEventListener('play', onPlay);
    return () => {
      window.removeEventListener(PAUSE_OTHERS, onElsewhere);
      video.removeEventListener('play', onPlay);
      video.pause();
    };
  }, []);

  if (!safeUrl) return null;

  return (
    <figure className="sat-book__film" data-chapter-film={film.roman}>
      <div className="sat-book__film-top" aria-hidden="true">
        <span>Chapter film {film.roman}</span>
        <span>The edition</span>
      </div>
      <div className="sat-book__film-stage" style={{ aspectRatio: ratio }}>
        {failed ? (
          <p className="sat-book__film-error" role="note">
            The chapter film could not be loaded.
          </p>
        ) : (
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            aria-label={`Chapter film ${film.roman}: ${title}`}
            onLoadedMetadata={(event) => {
              const target = event.currentTarget;
              if (target.videoWidth > 0 && target.videoHeight > 0) {
                setRatio(`${target.videoWidth} / ${target.videoHeight}`);
              }
            }}
            onError={() => setFailed(true)}
          >
            <source src={safeUrl} type="video/mp4" />
          </video>
        )}
      </div>
    </figure>
  );
}
