import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import type { VideoResource } from '../../lib/media/types';
import { sanitizeMediaUrl } from '../../lib/media/urlSafety';
import { useMediaProgress } from '../../hooks/useMediaProgress';

interface VideoPlayerProps {
  resource: VideoResource;
  title?: string;
}

/** "9:14" style timestamp for the resume caption. */
function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

/**
 * Long-form video player with account-synced progress.
 *
 * This is the meaningful-media path (the pattern-page external resource). The
 * clip resumes where the listener left off — on this device or another — and
 * persistence is throttled by `useMediaProgress`. Decorative media
 * (`resource.decorative`) never writes anything.
 */
export const VideoPlayer: React.FC<VideoPlayerProps> = ({ resource, title }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasError, setHasError] = useState(false);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);
  const appliedFor = useRef<string | null>(null);
  // Applying a resume position is itself a seek. It must not be reported as a
  // user scrub, or simply opening a page would rewrite the saved row.
  const suppressResumeSeek = useRef(true);
  // Browsers emit a `timeupdate` for the seek target before `seeked`, so the
  // origin of a scrub is tracked here rather than read off the element.
  const lastPositionRef = useRef(0);
  const seekingRef = useRef(false);
  const safeUrl = sanitizeMediaUrl(resource.url);

  const progress = useMediaProgress({
    mediaId: resource.id,
    mediaType: 'video',
    ...(resource.relatedEntityType && resource.relatedEntityId
      ? { contentRef: { type: resource.relatedEntityType, id: resource.relatedEntityId } }
      : {}),
    persistable: !resource.decorative,
  });
  const { resumeAt, reportTime, flushNow, reportSeek, reportEnded } = progress;

  // Resume where the listener left off, once metadata (and therefore a seekable
  // timeline) is available. `data-resume-from` records the applied position so
  // the behaviour is observable without depending on codec playback.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !safeUrl) return;
    const onLoadedMetadata = () => {
      if (appliedFor.current === resource.id) return;
      appliedFor.current = resource.id;
      if (resumeAt > 0) {
        try { video.currentTime = resumeAt; } catch { /* a non-seekable source keeps 0 */ }
        setResumedFrom(resumeAt);
        suppressResumeSeek.current = true;
        lastPositionRef.current = resumeAt;
      } else {
        lastPositionRef.current = 0;
      }
    };
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    // Metadata may already have arrived before this effect ran.
    if (video.readyState >= 1) onLoadedMetadata();
    return () => video.removeEventListener('loadedmetadata', onLoadedMetadata);
  }, [resource.id, resumeAt, safeUrl]);

  const handleError = () => {
    setHasError(true);
  };

  const startOver = () => {
    const video = videoRef.current;
    appliedFor.current = resource.id;
    setResumedFrom(null);
    if (video) {
      try { video.currentTime = 0; } catch { /* ignore */ }
    }
    flushNow(0, video?.duration ?? 0);
  };

  if (!safeUrl) {
    return (
      <div className="w-full max-w-full">
        {title && (
          <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
            {title}
          </p>
        )}
        <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
          <AlertCircle className="w-6 h-6 text-slate-500" />
          <p className="text-xs text-slate-400 font-sans">
            This video could not be loaded. The media source is unavailable or invalid.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full">
      {title && (
        <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
          {title}
        </p>
      )}
      <div className="relative w-full rounded-2xl overflow-hidden bg-black border border-white/5">
        {hasError ? (
          <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
            <AlertCircle className="w-6 h-6 text-slate-500" />
            <p className="text-xs text-slate-400 font-sans">
              This video could not be loaded. The content may be unavailable or your network may be blocking external media.
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            className="w-full h-auto max-h-[70vh]"
            onError={handleError}
            onTimeUpdate={(event) => {
              // A timeupdate produced by a seek is not playback: ignoring it keeps
              // the scrub origin accurate.
              if (seekingRef.current) return;
              lastPositionRef.current = event.currentTarget.currentTime;
              reportTime(event.currentTarget.currentTime, event.currentTarget.duration);
            }}
            onSeeking={() => { seekingRef.current = true; }}
            onPause={(event) => {
              lastPositionRef.current = event.currentTarget.currentTime;
              flushNow(event.currentTarget.currentTime, event.currentTarget.duration);
            }}
            onSeeked={(event) => {
              seekingRef.current = false;
              const position = event.currentTarget.currentTime;
              if (suppressResumeSeek.current && resumedFrom !== null && Math.abs(position - resumedFrom) < 1) {
                suppressResumeSeek.current = false;
                lastPositionRef.current = position;
                return;
              }
              suppressResumeSeek.current = false;
              reportSeek(lastPositionRef.current, position, event.currentTarget.duration);
              lastPositionRef.current = position;
            }}
            onEnded={(event) => reportEnded(event.currentTarget.duration)}
            aria-label={resource.title}
            title={resource.title}
            data-media-id={resource.id}
            data-resume-from={resumedFrom ?? undefined}
          >
            <source key={safeUrl} src={safeUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        )}
      </div>
      {(resumedFrom !== null || (progress.hasResume && resumedFrom === null)) && !hasError && (
        <p role="status" className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-sans">
          {resumedFrom !== null ? `Resumed at ${formatClock(resumedFrom)}` : `Continue at ${formatClock(progress.resumeAt)}`}
          {progress.remaining && <span className="text-slate-500">· {progress.remaining}</span>}
          <button
            type="button"
            onClick={startOver}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] font-mono uppercase tracking-widest text-slate-300 hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RotateCcw size={11} aria-hidden="true" /> Start over
          </button>
        </p>
      )}
      {resource.description && (
        <p className="mt-2 text-[11px] text-slate-500 font-sans font-light leading-6">
          {resource.description}
        </p>
      )}
    </div>
  );
};
