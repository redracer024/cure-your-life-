import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Play, Pause, X, ChevronLeft, ChevronRight, AlertCircle, RotateCcw } from 'lucide-react';
import { usePremium } from '../../context/PremiumContext';
import type { PatternAudioOverview } from '../../types/patterns';
import { sanitizeMediaUrl } from '../../lib/media/urlSafety';
import { useMediaProgress } from '../../hooks/useMediaProgress';
import { policyResumes, progressReportingFor } from '../../lib/media/progressPolicy';
import { patternAudioMediaId, resolvePatternAudioPolicy } from '../../lib/media/patternAudio';
import { resolveEntitlement } from '../../lib/assessments/devEntitlementFixture';

interface PatternAudioPlayerProps {
  audioOverviews: PatternAudioOverview[];
  patternName: string;
  color: string;
  /** Canonical pattern id. Preferred over the display name for media identity. */
  patternId?: string;
}

/** "9:14" style timestamp. */
function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

/**
 * Narrated pattern overview player.
 *
 * These overviews are long-form narrated teaching (the shortest in the library is
 * minutes long), so they use the same account-synced progress path as the
 * long-form video player: the headless controller in `lib/media/playerProgress`
 * decides what is worth writing (pause, significant seek, completion, or one
 * interval flush — never every second), and progress is owner-scoped, so another
 * device can pick the talk up where this one stopped.
 *
 * Two deliberate limits:
 *  - The progress policy comes from `lib/media/progressPolicy`. Narrated
 *    overviews resolve to `resume`; an entry can override it (`progressPolicy`),
 *    and `none` writes nothing.
 *  - Only listeners who can actually hear the talk accumulate resume state. Free
 *    listeners get a 30-second preview, and a resume row that only ever leads
 *    back into the paywall is worse than no row at all. An already-saved
 *    position is still honored for them — it is their place, not the app's.
 */
export const PatternAudioPlayer: React.FC<PatternAudioPlayerProps> = ({
  audioOverviews,
  patternName,
  color,
  patternId,
}) => {
  const premium = usePremium();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showPaywall, setShowPaywall] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);

  const currentAudio = audioOverviews[currentIndex];
  const safeSrc = sanitizeMediaUrl(currentAudio?.src || '');
  const hasValidAudio = audioOverviews.length > 0 && audioOverviews.some(a => sanitizeMediaUrl(a.src));

  // The effective entitlement honors the DEV fixture (inert in production), so a
  // test can exercise the real listening path without touching billing.
  const entitled = resolveEntitlement(premium.isPremium);
  const policy = resolvePatternAudioPolicy(currentAudio);
  const reporting = progressReportingFor(policy);
  const canPersist = policy !== 'none' && entitled;

  const mediaId = patternAudioMediaId(patternId ?? '', patternName, currentIndex);
  const progress = useMediaProgress({
    mediaId,
    mediaType: 'audio',
    ...(patternId ? { contentRef: { type: 'pattern', id: patternId } } : {}),
    persistable: canPersist,
  });
  const { resumeAt, reportTime, flushNow, reportSeek, reportEnded } = progress;

  // Applying a resume point is itself a seek: it must never be written back as a
  // deliberate scrub. Browsers also emit a timeupdate for the seek target before
  // `seeked`, so the scrub origin is tracked here rather than read off the element.
  const suppressResumeSeek = useRef(true);
  const lastPositionRef = useRef(0);
  const seekingRef = useRef(false);
  /** Which media id has already had its saved position applied. */
  const appliedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!hasValidAudio) {
      setAudioError(true);
      return;
    }
    setAudioError(false);
    const audio = new Audio(safeSrc);
    audioRef.current = audio;
    // A new element means a new track: the resume point may be applied again.
    appliedFor.current = null;
    suppressResumeSeek.current = true;

    const updateTime = () => {
      setCurrentTime(audio.currentTime);
      if (seekingRef.current) return;
      lastPositionRef.current = audio.currentTime;
      if (reporting.time) reportTime(audio.currentTime, audio.duration);
    };
    const updateDuration = () => {
      setDuration(audio.duration || 0);
      setCurrentTime(audio.currentTime);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (reporting.ended) reportEnded(audio.duration || 0);
    };
    const handleError = () => {
      setAudioError(true);
      setIsPlaying(false);
    };
    const handleSeeking = () => { seekingRef.current = true; };
    const handleSeeked = () => {
      seekingRef.current = false;
      const position = audio.currentTime;
      if (suppressResumeSeek.current && resumedFrom !== null && Math.abs(position - resumedFrom) < 1) {
        suppressResumeSeek.current = false;
        lastPositionRef.current = position;
        return;
      }
      suppressResumeSeek.current = false;
      if (reporting.seek) reportSeek(lastPositionRef.current, position, audio.duration);
      lastPositionRef.current = position;
    };
    const handlePause = () => {
      if (reporting.pause) flushNow(audio.currentTime, audio.duration);
    };
    // The preview cut uses the SAME effective entitlement as the progress gate,
    // so a fixture-driven test and production agree on what "premium" means.
    const checkPreviewLimit = () => {
      if (!entitled && audio.currentTime >= 30) {
        audio.pause();
        setIsPlaying(false);
        setShowPaywall(true);
      }
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('seeking', handleSeeking);
    audio.addEventListener('seeked', handleSeeked);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('timeupdate', checkPreviewLimit);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('seeking', handleSeeking);
      audio.removeEventListener('seeked', handleSeeked);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('timeupdate', checkPreviewLimit);
      audio.src = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, safeSrc, entitled, hasValidAudio, mediaId, canPersist, policy]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio && hasValidAudio) {
      audio.src = safeSrc;
      audio.load();
      setCurrentTime(0);
      setIsPlaying(false);
      setAudioError(false);
      setResumedFrom(null);
    }
  }, [currentIndex, safeSrc, hasValidAudio]);

  // Apply a saved position once per track, when a seekable timeline exists.
  // This lives in its own effect because progress arrives AFTER the element is
  // created (the store is read in an effect of its own), and it must not rebuild
  // the element — that would restart the talk on every throttled write.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !hasValidAudio) return;
    const apply = () => {
      if (appliedFor.current === mediaId) return;
      appliedFor.current = mediaId;
      suppressResumeSeek.current = true;
      if (!policyResumes(policy) || resumeAt <= 0) {
        lastPositionRef.current = 0;
        return;
      }
      try { audio.currentTime = resumeAt; } catch { /* a non-seekable source keeps 0 */ }
      setCurrentTime(resumeAt);
      setResumedFrom(resumeAt);
      lastPositionRef.current = resumeAt;
    };
    audio.addEventListener('loadedmetadata', apply);
    if (audio.readyState >= 1) apply();
    return () => audio.removeEventListener('loadedmetadata', apply);
  }, [mediaId, resumeAt, policy, hasValidAudio]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !hasValidAudio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.currentTime = currentTime;
      audio.play().catch((error: unknown) => {
        console.error('Audio play failed:', error);
        setIsPlaying(false);
      });
    }
    setIsPlaying(!isPlaying);
    setIsExpanded(true);
  };

  const handleSeek = (newTime: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const boundedTime = Math.max(0, Math.min(duration, newTime));
    audio.currentTime = boundedTime;
    setCurrentTime(boundedTime);
  };

  /** Explicit new pass: back to the top, and the stored row follows. */
  const startOver = useCallback(() => {
    const audio = audioRef.current;
    setResumedFrom(null);
    suppressResumeSeek.current = true;
    lastPositionRef.current = 0;
    if (audio) {
      try { audio.currentTime = 0; } catch { /* ignore */ }
      setCurrentTime(0);
    }
    if (reporting.pause) flushNow(0, audio?.duration ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flushNow, reporting.pause]);

  const handleClose = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      setIsPlaying(false);
    }
    setIsExpanded(false);
  };

  const nextTrack = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      setIsPlaying(false);
    }
    setCurrentIndex(i => (i + 1) % audioOverviews.length);
  };

  const prevTrack = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      setIsPlaying(false);
    }
    setCurrentIndex(i => (i - 1 + audioOverviews.length) % audioOverviews.length);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  useEffect(() => {
    if (showPaywall) {
      premium.setShowPaywall(true);
      setShowPaywall(false);
    }
  }, [showPaywall, premium.setShowPaywall]);

  if (!hasValidAudio) {
    return (
      <div className="w-full max-w-full">
        <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
          Audio Overview
        </p>
        <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
          <AlertCircle className="w-5 h-5 text-slate-500" />
          <p className="text-xs text-slate-400 font-sans">
            No audio overview is currently available for this pattern.
          </p>
        </div>
      </div>
    );
  }

  const resumable = policyResumes(policy);
  const showResumeRow = resumable && !audioError && (resumedFrom !== null || progress.hasResume);

  if (!isExpanded) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className="fixed bottom-20 right-6 z-50"
      >
        <button
          onClick={togglePlay}
          className="w-12 h-12 rounded-full flex items-center justify-center border border-white/10 bg-black/80 backdrop-blur-sm shadow-lg hover:bg-white/10 transition-all cursor-pointer"
          style={{ color }}
          data-media-id={mediaId}
          data-resume-from={resumable && resumedFrom !== null ? resumedFrom : undefined}
          aria-label={
            resumable && (resumedFrom !== null || progress.hasResume)
              ? `Resume audio overview for ${patternName} at ${formatClock(resumedFrom ?? progress.resumeAt)}`
              : `Play audio overview for ${patternName}`
          }
        >
          <Play className="w-5 h-5" />
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      <div
        className="rounded-xl border border-white/10 bg-black/80 backdrop-blur-sm shadow-2xl"
        style={{ borderColor: color + '20' }}
        data-media-id={mediaId}
        data-progress-policy={policy}
        data-resume-from={resumable && resumedFrom !== null ? resumedFrom : undefined}
      >
        {audioError ? (
          <div className="p-3 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-slate-500 shrink-0" />
            <p className="text-xs text-slate-400 font-sans flex-1">
              This audio could not be loaded. The content may be unavailable.
            </p>
            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-full flex items-center justify-center border border-white/5 hover:bg-white/5 transition-colors shrink-0"
              aria-label="Close audio player"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 p-3">
              {audioOverviews.length > 1 && (
                <button
                  onClick={prevTrack}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/5 transition-colors hover:bg-white/5"
                  aria-label="Previous track"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                </button>
              )}

              <button
                onClick={togglePlay}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                style={{ background: color + '20', color }}
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>

              {audioOverviews.length > 1 && (
                <button
                  onClick={nextTrack}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/5 transition-colors hover:bg-white/5"
                  aria-label="Next track"
                >
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}

              <div className="min-w-[6rem] flex-1">
                <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest truncate">
                  {currentAudio.title || patternName} — Audio Overview
                </div>
              </div>

              <div className="text-[10px] font-mono text-slate-500 shrink-0">
                {formatTime(currentTime)} / {audioOverviews[currentIndex].duration || formatTime(duration)}
              </div>

              <button
                onClick={handleClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/5 transition-colors hover:bg-white/5"
                aria-label="Close audio player"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <input
              type="range"
              min={0}
              max={duration || 0}
              step={1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(event) => handleSeek(Number(event.currentTarget.value))}
              disabled={!duration}
              aria-label={`Seek ${currentAudio.title || patternName} audio overview`}
              aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
              className="mx-3 mb-2 h-11 w-[calc(100%-1.5rem)] cursor-pointer disabled:cursor-not-allowed"
              style={{ accentColor: color }}
            />

            {showResumeRow && (
              <p
                role="status"
                className="mx-3 mb-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-sans"
              >
                {resumedFrom !== null
                  ? `Resumed at ${formatClock(resumedFrom)}`
                  : `Continue listening · from ${formatClock(progress.resumeAt)}`}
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
          </>
        )}
      </div>
    </motion.div>
  );
};
