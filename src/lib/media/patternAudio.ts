// Pattern audio overview identity + policy.
//
// Kept out of the player component so the identity rules can be verified
// without a browser (and so React/motion never leaks into the domain suite).
//
// Identity: a narrated overview is keyed by the canonical pattern id plus the
// track ordinal — NEVER by its delivery filename
// (`/audio/patterns/Stop-being-useful-to-feel-valuab.mp3` is a delivery detail
// and would also fail the progress store's id pattern).
//
// Policy: narrated overviews are long-form teaching and therefore `resume`,
// unless the entry declares otherwise. See `lib/media/progressPolicy`.

import type { PatternAudioOverview } from '../../types/patterns';
import { resolveMediaProgressPolicy, type MediaProgressPolicy } from './progressPolicy';

/** Filesystem-safe, filename-free media key for one overview of one pattern. */
export function patternAudioMediaId(patternId: string, name: string, index: number): string {
  const base = (patternId || name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'pattern';
  return `pattern-audio-${base}-${index + 1}`;
}

/** The progress policy a narrated overview resolves to. */
export function resolvePatternAudioPolicy(
  overview: Pick<PatternAudioOverview, 'progressPolicy' | 'durationSeconds'> | undefined,
): MediaProgressPolicy {
  return resolveMediaProgressPolicy({
    explicit: overview?.progressPolicy,
    mediaType: 'audio',
    decorative: false,
    durationSeconds: overview?.durationSeconds,
  });
}
