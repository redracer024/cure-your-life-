// Save-on-answer journal feed (Connected Exploration Part VIII).
//
// One action is enough: answering a `save-on-answer` question saves an
// observation automatically and surfaces a subtle "Saved to Journal" notice
// with undo where undo is safe (a freshly created entry — undoing into a
// cluster the user already built would delete their earlier answers).
//
// Saving never involves AI (Part XXXV), and owner isolation comes from the
// existing owner-scoped journal store.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { resolveListOwner, type StorageOwner } from '../lib/storage/ownerScopedStorage';
import {
  removeBodyObservationSignal,
  removeObservation,
  saveQuestionObservation,
  upsertBodyObservation,
  type ObservationSaveResult,
} from '../lib/journal/observationModel';
import type { BodySignalObservation, JournalQuestionSnapshot, JournalSource } from '../types/journal';

export type JournalFeedStatus = 'idle' | 'saved' | 'error' | 'unavailable';

export interface JournalFeedState {
  owner: StorageOwner | null;
  status: JournalFeedStatus;
  /** Entry id of the most recent save in this interaction (for undo). */
  undoTarget: { entryId: string } | null;
  recordAnswer: (
    question: JournalQuestionSnapshot,
    source: JournalSource,
    options?: { note?: string; bodySignals?: BodySignalObservation[] },
  ) => ObservationSaveResult;
  recordBodySignal: (source: JournalSource, signal: BodySignalObservation) => ObservationSaveResult & { added: boolean };
  undoBodySignal: (entryId: string, label: string) => void;
  undoLast: () => void;
  resetStatus: () => void;
}

const NOTICE_MS = 8000;

export function useQuestionJournalFeed(): JournalFeedState {
  const auth = useAuth();
  const owner = auth.authResolved ? resolveListOwner(auth.authResolved, auth.authUser) : null;

  const [status, setStatus] = useState<JournalFeedStatus>('idle');
  const [undoTarget, setUndoTarget] = useState<{ entryId: string } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (status === 'idle') return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      setUndoTarget(null);
    }, NOTICE_MS);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [status]);

  const applyStatus = useCallback((res: ObservationSaveResult, allowUndo: boolean) => {
    if (res.status === 'saved') {
      setStatus('saved');
      setUndoTarget(allowUndo && !res.clustered && res.entry ? { entryId: res.entry.id } : null);
    } else if (res.status === 'unavailable' || res.status === 'invalid-owner') {
      setStatus('unavailable');
      setUndoTarget(null);
    } else {
      setStatus('error');
      setUndoTarget(null);
    }
    return res;
  }, []);

  const recordAnswer = useCallback<JournalFeedState['recordAnswer']>(
    (question, source, options) => {
      if (!owner) {
        const res: ObservationSaveResult = { status: 'invalid-owner', entry: null, clustered: false };
        setStatus('unavailable');
        return res;
      }
      const res = saveQuestionObservation(owner, {
        question,
        source,
        note: options?.note,
        bodySignals: options?.bodySignals,
      });
      return applyStatus(res, true);
    },
    [owner, applyStatus],
  );

  const recordBodySignal = useCallback<JournalFeedState['recordBodySignal']>(
    (source, signal) => {
      if (!owner) {
        setStatus('unavailable');
        return { status: 'invalid-owner', entry: null, clustered: false, added: false };
      }
      const res = upsertBodyObservation(owner, { source, signal });
      applyStatus(res, false);
      return res;
    },
    [owner, applyStatus],
  );

  const undoBodySignal = useCallback(
    (entryId: string, label: string) => {
      if (!owner) return;
      const status = removeBodyObservationSignal(owner, { entryId, label });
      setStatus(status === 'saved' ? 'idle' : 'error');
      setUndoTarget(null);
    },
    [owner],
  );

  const undoLast = useCallback(() => {
    if (!owner || !undoTarget) return;
    const status = removeObservation(owner, undoTarget.entryId);
    setUndoTarget(null);
    setStatus(status === 'saved' ? 'idle' : 'error');
  }, [owner, undoTarget]);

  const resetStatus = useCallback(() => {
    setStatus('idle');
    setUndoTarget(null);
  }, []);

  return { owner, status, undoTarget, recordAnswer, recordBodySignal, undoBodySignal, undoLast, resetStatus };
}
