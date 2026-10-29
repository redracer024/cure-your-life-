// playerProgress — the headless progress controller shared by real players.
//
// WHY THIS EXISTS
// The rules for "what is worth remembering about playback" are not React
// concerns: they are a small state machine over media events (timeupdate, pause,
// seek, ended) and storage. Keeping it headless means the exact behaviour a
// listener gets in the browser can be verified deterministically in tests —
// without a network asset, a codec, or a clock.
//
// It reads/writes through `lib/media/mediaProgress`, so:
//  - decorative `clip` media is refused outright (never persisted),
//  - writes are THROTTLED (pause/completion/seek/interval only),
//  - completion is a threshold, not 100.000%,
//  - completed media restarts instead of resuming,
//  - the latest meaningful `updatedAt` wins across devices,
//  - everything is owner-scoped.
//
// Callers: `hooks/useMediaProgress` (React) and the long-form players
// (`components/media/VideoPlayer`, `AudioPlayer`).

import {
  SIGNIFICANT_SEEK_SECONDS,
  formatRemaining,
  getMediaProgress,
  isMediaComplete,
  reconcileMediaProgress,
  resolveResumePosition,
  saveMediaProgress,
  shouldFlush,
  type MediaProgressRecord,
  type MediaProgressType,
} from './mediaProgress';
import type { StorageLike, StorageOwner } from '../storage/ownerScopedStorage';

export interface MediaProgressControllerOptions {
  /** Null (anonymous-and-not-yet-resolved) disables persistence. */
  owner: StorageOwner | null;
  mediaId: string;
  mediaType: MediaProgressType;
  contentRef?: { type: string; id: string };
  /** Decorative media never persists, however far it is played. */
  persistable?: boolean;
  storage?: StorageLike;
  now?: () => string;
}

export interface MediaProgressState {
  record: MediaProgressRecord | null;
  /** Where playback should start: 0 for new, nearly-fresh, or completed media. */
  resumeAt: number;
  remaining: string | null;
  completed: boolean;
  hasRecord: boolean;
  /** Unfinished, meaningful progress that a UI may offer to resume. */
  hasResume: boolean;
  position: number;
}

export interface MediaProgressController {
  readonly mediaId: string;
  readonly persistable: boolean;
  /** Reads persisted progress. Called at mount and after a reconcile. */
  load(): MediaProgressRecord | null;
  /** timeupdate — throttled; returns the record only when a write happened. */
  reportTime(positionSeconds: number, durationSeconds: number): MediaProgressRecord | null;
  /** pause / pagehide / visibilitychange — always writes when persistable. */
  flush(positionSeconds?: number, durationSeconds?: number): MediaProgressRecord | null;
  /**
   * seeked — a significant scrub is never lost.
   *
   * `previousPositionSeconds` is the position playback was at BEFORE the scrub.
   * It must be supplied: browsers emit a `timeupdate` for the seek target before
   * `seeked`, so a controller that measured the jump against its own last known
   * position would always compute a delta of zero and drop every scrub.
   */
  reportSeek(previousPositionSeconds: number, positionSeconds: number, durationSeconds: number): MediaProgressRecord | null;
  /** ended — stores the full duration and marks completion. */
  reportEnded(durationSeconds: number): MediaProgressRecord | null;
  /** Explicit replay of completed media: starts a fresh pass at 0. */
  replay(): MediaProgressRecord | null;
  /** Cross-device init. True when a strictly newer remote record was adopted. */
  adoptRemote(remote: MediaProgressRecord | null): boolean;
  /** Latest position the controller was told about. */
  position(): number;
  /** Whether the player reported any real playback fact (time/seek/pause/end). */
  hasReportedPlayback(): boolean;
  /** Immutable view for rendering. */
  state(): MediaProgressState;
  /** Writes performed so far — the throttle contract, observable. */
  readonly writeCount: number;
}

export function createMediaProgressController(options: MediaProgressControllerOptions): MediaProgressController {
  const { owner, mediaId, mediaType, contentRef, storage, now } = options;
  const persistable = options.persistable ?? true;

  let record: MediaProgressRecord | null = null;
  let currentPosition = 0;
  // Playback seconds elapsed when the last write happened, and the position then.
  let lastFlushSeconds = 0;
  let lastFlushPosition = 0;
  let writeCount = 0;
  // Has the player reported any real playback fact yet? Opening a page and
  // leaving it must NOT create a 0-second "you were here" row, which would show
  // up as unfinished media in every Continue surface.
  let reportedPlayback = false;

  const input = (positionSeconds: number, durationSeconds: number) => ({
    mediaId,
    mediaType,
    ...(contentRef ? { contentRef } : {}),
    positionSeconds,
    ...(Number.isFinite(durationSeconds) && durationSeconds > 0 ? { durationSeconds } : {}),
  });

  const write = (positionSeconds: number, durationSeconds: number): MediaProgressRecord | null => {
    if (!owner || !persistable) return null;
    const saved = saveMediaProgress(owner, input(positionSeconds, durationSeconds), storage, now);
    if (saved.status !== 'ok') return null;
    record = saved.value;
    writeCount += 1;
    lastFlushSeconds = positionSeconds;
    lastFlushPosition = positionSeconds;
    return saved.value;
  };

  const maybeWrite = (positionSeconds: number, durationSeconds: number, extra: { paused?: boolean; seekDeltaSeconds?: number } = {}) => {
    if (!owner || !persistable) return null;
    const decision = shouldFlush({
      secondsSinceLastFlush: positionSeconds - lastFlushSeconds,
      positionDeltaSeconds: Math.abs(positionSeconds - lastFlushPosition),
      paused: extra.paused,
      completed: isMediaComplete(positionSeconds, durationSeconds),
      seekDeltaSeconds: extra.seekDeltaSeconds,
      persistable,
    });
    if (!decision.flush) return null;
    return write(positionSeconds, durationSeconds);
  };

  const state = (): MediaProgressState => ({
    record,
    resumeAt: record ? resolveResumePosition(record) : 0,
    remaining: record ? formatRemaining(record) : null,
    completed: record?.completed ?? false,
    hasRecord: Boolean(record),
    hasResume: Boolean(record && !record.completed && resolveResumePosition(record) > 0),
    position: currentPosition,
  });

  return {
    mediaId,
    persistable,
    get writeCount() { return writeCount; },
    load() {
      if (!owner) { record = null; return null; }
      const loaded = getMediaProgress(owner, mediaId, storage);
      record = loaded.status === 'ok' ? loaded.value : null;
      currentPosition = record?.positionSeconds ?? 0;
      lastFlushSeconds = currentPosition;
      lastFlushPosition = currentPosition;
      return record;
    },
    reportTime(positionSeconds, durationSeconds) {
      currentPosition = positionSeconds;
      reportedPlayback = true;
      return maybeWrite(positionSeconds, durationSeconds);
    },
    flush(positionSeconds, durationSeconds) {
      // Called with no arguments this is the document-lifecycle flush
      // (unmount / visibility change): it is only worth writing when the player
      // actually reported something. Otherwise pass the position explicitly
      // (a deliberate pause), which always persists.
      if (positionSeconds === undefined) {
        // Nothing was played, so there is nothing new to remember.
        if (!reportedPlayback) return null;
        return write(currentPosition, durationSeconds ?? record?.durationSeconds ?? 0);
      }
      currentPosition = positionSeconds;
      reportedPlayback = true;
      return write(positionSeconds, durationSeconds ?? record?.durationSeconds ?? 0);
    },
    reportSeek(previousPositionSeconds, positionSeconds, durationSeconds) {
      const seekDelta = Math.abs(positionSeconds - previousPositionSeconds);
      currentPosition = positionSeconds;
      reportedPlayback = true;
      return maybeWrite(positionSeconds, durationSeconds, {
        seekDeltaSeconds: seekDelta >= SIGNIFICANT_SEEK_SECONDS ? seekDelta : 0,
      });
    },
    reportEnded(durationSeconds) {
      currentPosition = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : currentPosition;
      reportedPlayback = true;
      return write(currentPosition, durationSeconds);
    },
    replay() {
      // A fresh pass: position 0, not completed, so the row accumulates again.
      currentPosition = 0;
      return write(0, record?.durationSeconds ?? 0);
    },
    adoptRemote(remote) {
      if (!owner) return false;
      const reconciled = reconcileMediaProgress(owner, remote, storage);
      if (reconciled.status !== 'ok') return false;
      if (!reconciled.value.adoptedRemote) return false;
      record = reconciled.value.record;
      currentPosition = record?.positionSeconds ?? 0;
      lastFlushSeconds = currentPosition;
      lastFlushPosition = currentPosition;
      return true;
    },
    position() { return currentPosition; },
    hasReportedPlayback() { return reportedPlayback; },
    state,
  };
}
