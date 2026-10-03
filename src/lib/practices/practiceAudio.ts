// Practice audio — validation for the optional media contract.
//
// Practices are text-first. Most have no audio asset, and the UI must never
// imply audio exists when it does not. This module is the single place that
// decides whether a declared audio track may actually be played.

import { isMediaUrlSafe } from '../media/urlSafety';
import type { PracticeAudioTrack, GuidedPractice } from './guidedPractice';

/**
 * A track is usable only when it points at a safe URL, has a plausible
 * duration, and ships a readable transcript (audio-only instructions are not
 * acceptable).
 */
export function sanitizePracticeAudioTrack(track: PracticeAudioTrack | undefined): PracticeAudioTrack | undefined {
  if (!track) return undefined;
  const src = track.src.trim();
  if (!isMediaUrlSafe(src)) return undefined;
  if (!Number.isFinite(track.durationSeconds) || track.durationSeconds <= 0) return undefined;
  if (typeof track.transcript !== 'string' || track.transcript.trim().length === 0) return undefined;
  if (track.artwork !== undefined && !isMediaUrlSafe(track.artwork)) {
    return { src, durationSeconds: track.durationSeconds, transcript: track.transcript };
  }
  return {
    src,
    durationSeconds: track.durationSeconds,
    transcript: track.transcript,
    ...(track.artwork ? { artwork: track.artwork } : {}),
  };
}

export function practiceHasPlayableAudio(practice: GuidedPractice): boolean {
  return sanitizePracticeAudioTrack(practice.audio) !== undefined;
}

export function getPracticeAudio(practice: GuidedPractice): PracticeAudioTrack | undefined {
  return sanitizePracticeAudioTrack(practice.audio);
}
