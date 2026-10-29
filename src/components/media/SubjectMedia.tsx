import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  aspectRatioValue,
  getManifestByRatio,
  selectManifestEntry,
  type ManifestAspectRatio,
  type MediaManifestEntry,
} from '../../data/mediaManifest';
import { sanitizeMediaUrl } from '../../lib/media/urlSafety';
import { useMediaProgress } from '../../hooks/useMediaProgress';

interface SubjectMediaProps {
  /** Canonical content id (a pattern id, not a filename). */
  contentId: string;
  /** Development preview surfaces label themselves; production renders plainly. */
  previewLabel?: string;
}

/**
 * DEVELOPMENT-ONLY aspect-ratio comparison harness.
 *
 * `?mediaRatio=21:9` (or `16:9`) forces one delivered asset regardless of
 * viewport, so both ratios can be compared *at the same width* on the real
 * pattern page — which is the only way to judge crop and subject visibility.
 * It is inert in production and never changes which asset a real visitor sees.
 */
function devRatioOverride(): ManifestAspectRatio | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('mediaRatio');
  return value === '21:9' || value === '16:9' ? value : null;
}

/**
 * The pattern-page media component. Renders the manifest entry whose ratio fits
 * the current viewport (21:9 wide, 16:9 narrow — see the docs for the measured
 * rationale), respects prefers-reduced-motion by never autoplaying, and resumes
 * from saved progress for non-decorative media.
 */
export function SubjectMedia({ contentId, previewLabel }: SubjectMediaProps) {
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth));
  const [reducedMotion, setReducedMotion] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // See the long-form players: a seek's own timeupdate must not be mistaken for
  // playback, so the scrub origin is tracked explicitly.
  const lastPositionRef = useRef(0);
  const seekingRef = useRef(false);

  // Viewport decides the delivered asset (21:9 wide / 16:9 narrow); the DEV
  // comparison override only exists so both ratios can be rendered side by side
  // at one width.
  const entry: MediaManifestEntry | undefined = useMemo(() => {
    const forced = devRatioOverride();
    if (forced) return getManifestByRatio(contentId, forced) ?? selectManifestEntry(contentId, width);
    return selectManifestEntry(contentId, width);
  }, [contentId, width]);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(query.matches);
    const listener = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  const progress = useMediaProgress({
    mediaId: entry?.mediaId ?? 'unplaced-subject-media',
    mediaType: 'video',
    contentRef: { type: 'pattern', id: contentId },
    // Micro-clips are decorative: they never persist progress.
    persistable: Boolean(entry) && !entry!.decorative,
  });

  if (!entry) return null;
  const safeSource = sanitizeMediaUrl(entry.source);
  if (!safeSource) return null;

  const ratioStyle = { aspectRatio: `${aspectRatioValue(entry.aspectRatio)}` } as React.CSSProperties;

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) { void video.play(); setPlaying(true); }
    else { video.pause(); setPlaying(false); }
  };

  return (
    <figure className="w-full space-y-2" data-media-id={entry.mediaId} data-aspect-ratio={entry.aspectRatio} data-forced-ratio={devRatioOverride() ?? undefined}>
      {previewLabel && (
        <figcaption className="text-[10px] font-mono uppercase tracking-widest text-amber-200">
          {previewLabel}
          {devRatioOverride() ? ` · forced ${devRatioOverride()}` : ''}
        </figcaption>
      )}
      <div className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black" style={ratioStyle}>
        <video
          ref={videoRef}
          controls
          playsInline
          muted
          // Reduced motion: never start moving content on its own.
          autoPlay={false}
          preload="metadata"
          poster={entry.poster}
          className="h-full w-full object-contain"
          aria-label={`${entry.title} (${entry.aspectRatio})`}
          onTimeUpdate={(event) => {
            if (seekingRef.current) return;
            lastPositionRef.current = event.currentTarget.currentTime;
            progress.reportTime(event.currentTarget.currentTime, event.currentTarget.duration);
          }}
          onSeeking={() => { seekingRef.current = true; }}
          onPause={(event) => {
            lastPositionRef.current = event.currentTarget.currentTime;
            progress.flushNow(event.currentTarget.currentTime, event.currentTarget.duration);
          }}
          onSeeked={(event) => {
            seekingRef.current = false;
            const position = event.currentTarget.currentTime;
            progress.reportSeek(lastPositionRef.current, position, event.currentTarget.duration);
            lastPositionRef.current = position;
          }}
          onEnded={(event) => { setPlaying(false); progress.reportEnded(event.currentTarget.duration); }}
        >
          <source src={safeSource} type="video/mp4" />
        </video>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={playing}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        {progress.hasRecord && !progress.completed && (
          <button
            type="button"
            onClick={() => { const video = videoRef.current; if (video) video.currentTime = progress.resumeAt; }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RotateCcw size={14} aria-hidden="true" /> Resume{progress.remaining ? ` · ${progress.remaining}` : ''}
          </button>
        )}
        {reducedMotion && <span className="text-[11px] text-slate-500">Motion is paused to respect your reduced-motion setting.</span>}
      </div>
    </figure>
  );
}
