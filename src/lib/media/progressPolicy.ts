// Media progress policy — what kind of remembering a piece of media deserves.
//
// WHY A POLICY EXISTS AT ALL
// "Remember where you were" is right for a 22-minute narrated teaching and wrong
// for a 12-second decorative loop or a two-minute grounding practice that a
// listener wants to hear again from the top. Duration alone is a poor proxy, so
// policy is resolved in this order:
//
//   1. explicit metadata on the media entry (`progressPolicy`) — always wins;
//   2. `decorative` / `clip` media → 'none', whatever it measures;
//   3. a known duration → 'resume' for long-form, 'restart' for short real
//      content, 'none' for a sound-effect-length asset. The line between
//      "long-form" and "short" is three minutes: shorter than that, a listener
//      almost always hears it in one sitting, and a resume row is clutter;
//   4. unknown duration → the declared type decides: meaningful types (audio,
//      video, debate, guided-practice, lesson) default to 'resume', because an
//      entry only reaches a player by being declared meaningful.
//
// WHAT EACH POLICY MEANS
//   none     — nothing is ever written. Decorative media leaves no trace.
//   restart  — real content that always begins at the top. Completion is
//              recorded (so history and "recently explored" can be honest), but
//              no mid-playback position is stored, so a short practice never
//              shows up as unfinished media to resume.
//   resume   — throttled positions are written and playback resumes where the
//              listener stopped, on this device or another.
//
// The policy is deliberately expressed as *which playback facts a player may
// report*, so the headless controller in `lib/media/playerProgress` needs no
// knowledge of it and stays testable.

import type { MediaProgressType } from './mediaProgress';

export const MEDIA_PROGRESS_POLICIES = ['none', 'restart', 'resume'] as const;
export type MediaProgressPolicy = (typeof MEDIA_PROGRESS_POLICIES)[number];

/**
 * At or above this, media is long-form enough that resuming is kind.
 *
 * Three minutes, chosen against the shipped narration rather than in the
 * abstract: the pattern library's overviews measure 1:31–22:45, so this puts the
 * three one-and-a-half-minute overviews on `restart` and every other narrated
 * talk (twenty of them) on `resume`.
 */
export const RESUME_MIN_DURATION_SECONDS = 180;
/** Between this and the resume threshold: real, but short — restart it. */
export const RESTART_MIN_DURATION_SECONDS = 45;

/** The declared-policy default for each media category (step 4 above). */
const TYPE_DEFAULT: Record<MediaProgressType, MediaProgressPolicy> = {
  audio: 'resume',
  video: 'resume',
  debate: 'resume',
  'guided-practice': 'resume',
  lesson: 'resume',
  clip: 'none',
};

export interface MediaProgressPolicyInput {
  /** Explicit metadata on the media entry. Beats every heuristic. */
  explicit?: MediaProgressPolicy | undefined;
  mediaType?: MediaProgressType | undefined;
  /** Decorative micro-clips, ambience, loops. */
  decorative?: boolean | undefined;
  /** Known duration, when the entry declares one. */
  durationSeconds?: number | undefined;
}

export function isMediaProgressPolicy(value: unknown): value is MediaProgressPolicy {
  return typeof value === 'string' && (MEDIA_PROGRESS_POLICIES as readonly string[]).includes(value);
}

export function resolveMediaProgressPolicy(input: MediaProgressPolicyInput = {}): MediaProgressPolicy {
  if (isMediaProgressPolicy(input.explicit)) return input.explicit;
  if (input.decorative) return 'none';
  if (input.mediaType === 'clip') return 'none';

  const duration = input.durationSeconds;
  if (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) {
    if (duration >= RESUME_MIN_DURATION_SECONDS) return 'resume';
    if (duration >= RESTART_MIN_DURATION_SECONDS) return 'restart';
    return 'none';
  }

  return input.mediaType ? TYPE_DEFAULT[input.mediaType] : 'resume';
}

export interface ProgressReporting {
  /** timeupdate positions may be reported (throttled by the controller). */
  time: boolean;
  /** scrubs may be reported. */
  seek: boolean;
  /** pause / background may be reported. */
  pause: boolean;
  /** completion may be reported. */
  ended: boolean;
}

/**
 * Which playback facts a player is allowed to report for a policy. A player
 * under 'none' reports nothing at all; under 'restart' it reports only the end
 * of playback; under 'resume' it reports everything.
 */
export function progressReportingFor(policy: MediaProgressPolicy): ProgressReporting {
  switch (policy) {
    case 'none':
      return { time: false, seek: false, pause: false, ended: false };
    case 'restart':
      return { time: false, seek: false, pause: false, ended: true };
    case 'resume':
      return { time: true, seek: true, pause: true, ended: true };
  }
}

/** Whether stored progress for this policy may be offered as a resume point. */
export function policyResumes(policy: MediaProgressPolicy): boolean {
  return policy === 'resume';
}

/** Whether any write may happen at all. */
export function policyPersists(policy: MediaProgressPolicy): boolean {
  return policy !== 'none';
}

/** Short, user-facing label for sync/status surfaces. */
export function describeMediaProgressPolicy(policy: MediaProgressPolicy): string {
  switch (policy) {
    case 'none':
      return 'Not remembered';
    case 'restart':
      return 'Starts from the beginning';
    case 'resume':
      return 'Resumes where you stopped';
  }
}
