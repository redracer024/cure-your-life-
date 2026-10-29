// useMediaProgress — resume + THROTTLED persistence for meaningful media.
//
// This hook is a thin React wrapper over the headless controller in
// `lib/media/playerProgress`. The player reports raw playback facts (position,
// duration, paused, ended, seeked) and the controller decides what is worth
// writing: on pause, on completion, on a significant seek, and at the documented
// interval — never on every timeupdate.
//
// The rules themselves live in the controller so they can be verified
// deterministically (see tests/media-player-integration.ts).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { resolveListOwner } from '../lib/storage/ownerScopedStorage';
import {
  FLUSH_INTERVAL_SECONDS,
  FLUSH_POSITION_DELTA_SECONDS,
  SIGNIFICANT_SEEK_SECONDS,
  formatRemaining,
  getMediaProgress,
  listMediaProgress,
  resolveResumePosition,
  type MediaProgressRecord,
  type MediaProgressType,
} from '../lib/media/mediaProgress';
import {
  createMediaProgressController,
  type MediaProgressController,
} from '../lib/media/playerProgress';
import { requestAccountSync } from '../lib/sync/syncSignal';

export interface UseMediaProgressOptions {
  mediaId: string;
  mediaType: MediaProgressType;
  contentRef?: { type: string; id: string };
  /** Decorative media never persists anything. */
  persistable?: boolean;
}

export interface UseMediaProgressResult {
  /** Where playback should start. 0 for new, nearly-fresh, or completed media. */
  resumeAt: number;
  /** Human-readable remaining label, when the duration is known. */
  remaining: string | null;
  completed: boolean;
  hasRecord: boolean;
  /** Unfinished progress worth offering to resume. */
  hasResume: boolean;
  /** Call from the media element's timeupdate. */
  reportTime: (positionSeconds: number, durationSeconds: number) => void;
  /** Call on pause and on visibilitychange/pagehide. Always persists. */
  flushNow: (positionSeconds: number, durationSeconds: number) => void;
  /** Call when playback ends. */
  reportEnded: (durationSeconds: number) => void;
  /**
   * Call on a seek so a scrub is never lost. `previousPositionSeconds` is where
   * playback was before the scrub — browsers fire a timeupdate for the seek
   * target first, so it cannot be inferred from the element's current time.
   */
  reportSeek: (previousPositionSeconds: number, positionSeconds: number, durationSeconds: number) => void;
  /** Clears a completed record so the item can be played again from the start. */
  replay: () => void;
  /** Refreshes from storage (e.g. after a cross-device reconcile). */
  reload: () => void;
}

export function useMediaProgress({ mediaId, mediaType, contentRef, persistable = true }: UseMediaProgressOptions): UseMediaProgressResult {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [record, setRecord] = useState<MediaProgressRecord | null>(null);
  const [version, setVersion] = useState(0);

  // Callers build `contentRef` inline, so key the controller on its identity
  // string rather than the object's reference (otherwise every render would
  // rebuild the controller and re-read storage in a loop).
  const contentRefKey = contentRef ? `${contentRef.type}:${contentRef.id}` : '';
  const controller = useMemo(
    () => createMediaProgressController({
      owner,
      mediaId,
      mediaType,
      ...(contentRefKey ? { contentRef: { type: contentRefKey.split(':')[0], id: contentRefKey.slice(contentRefKey.indexOf(':') + 1) } } : {}),
      persistable,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, mediaId, mediaType, contentRefKey, persistable, version],
  );

  // Re-read persisted progress whenever the controller changes (mount, owner
  // resolution, media change, or an explicit reconcile/reload).
  useEffect(() => {
    setRecord(controller.load());
  }, [controller]);

  const controllerRef = useRef<MediaProgressController>(controller);
  controllerRef.current = controller;

  const apply = useCallback((next: MediaProgressRecord | null) => {
    if (!next) return;
    setRecord(next);
    // Only an actual persisted write reaches here, so a decorative or
    // non-persistable player never asks for a sync.
    requestAccountSync();
  }, []);

  const reportTime = useCallback((positionSeconds: number, durationSeconds: number) => {
    apply(controllerRef.current.reportTime(positionSeconds, durationSeconds));
  }, [apply]);

  const flushNow = useCallback((positionSeconds: number, durationSeconds: number) => {
    apply(controllerRef.current.flush(positionSeconds, durationSeconds));
  }, [apply]);

  const reportEnded = useCallback((durationSeconds: number) => {
    apply(controllerRef.current.reportEnded(durationSeconds));
  }, [apply]);

  const reportSeek = useCallback((previousPositionSeconds: number, positionSeconds: number, durationSeconds: number) => {
    apply(controllerRef.current.reportSeek(previousPositionSeconds, positionSeconds, durationSeconds));
  }, [apply]);

  const replay = useCallback(() => {
    apply(controllerRef.current.replay());
  }, [apply]);

  // Background/unload flush. Kept outside the controller because it is a
  // document-lifecycle concern, not a playback one.
  useEffect(() => {
    if (!owner || !persistable) return;
    const onHidden = () => {
      if (document.visibilityState !== 'hidden') return;
      const flushed = controllerRef.current.flush();
      if (flushed) requestAccountSync();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      controllerRef.current.flush();
    };
  }, [owner, persistable, controller]);

  return {
    resumeAt: record ? resolveResumePosition(record) : 0,
    remaining: record ? formatRemaining(record) : null,
    completed: record?.completed ?? false,
    hasRecord: Boolean(record),
    hasResume: Boolean(record && !record.completed && resolveResumePosition(record) > 0),
    reportTime,
    flushNow,
    reportEnded,
    reportSeek,
    replay,
    reload: () => setVersion((value) => value + 1),
  };
}

/** Whether the owner should be offered a "continue listening" row for a media id. */
export function hasUnfinishedProgress(owner: ReturnType<typeof resolveListOwner>, mediaId: string): boolean {
  if (!owner) return false;
  const loaded = getMediaProgress(owner, mediaId);
  return loaded.status === 'ok' && !loaded.value.completed;
}

/** The throttling constants are part of the contract. */
export const MEDIA_PROGRESS_THROTTLE = {
  intervalSeconds: FLUSH_INTERVAL_SECONDS,
  positionDeltaSeconds: FLUSH_POSITION_DELTA_SECONDS,
  significantSeekSeconds: SIGNIFICANT_SEEK_SECONDS,
} as const;

/** Unused-import guard for the list helper (kept for callers that want the set). */
export const listOwnerMediaProgress = listMediaProgress;
