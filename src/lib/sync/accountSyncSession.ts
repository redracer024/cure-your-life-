// One sync session = one authenticated owner generation.
//
// The React provider owns WHEN a session exists (mount, sign-in, account switch,
// unmount). This module owns the one invariant that cannot be left to review:
// **only the currently active session may apply a result**.
//
// Every `syncAccountState` response is checked against `isCurrent()` — which is
// false after `dispose()` (logout, account switch, provider unmount) — before it
// may write local state, mutate sync status, or schedule a retry. Retry timers
// are owned by the session too, so a timer scheduled for account A can never
// fire after B became active.
//
// Deliberately framework-free and timer-injectable: the race variants (delayed
// A response, stale failure, retry invalidation, unmount) are forced with
// deferred promises in `tests/account-sync-session.ts`, not with sleeps.

import type { StorageLike, StorageOwner } from '../storage/ownerScopedStorage';
import type { SyncSettings } from './syncSettings';
import type { CrossDeviceTransport } from './crossDeviceState';
import { nextRetryDelay, syncAccountState, type AccountSyncReport } from './accountSync';

export type SyncSessionStatus = 'reconciling' | 'pending' | 'synced';

export interface SyncSession {
  /** Begins attempt 0. Safe to call once per session. */
  start: () => void;
  /** Invalidates every in-flight response and cancels a scheduled retry. */
  dispose: () => void;
  /** The single guard every async continuation must consult. */
  isCurrent: () => boolean;
}

export interface SyncSessionArgs {
  userId: string;
  owner: StorageOwner;
  transport: CrossDeviceTransport;
  settings: SyncSettings;
  /** Injected by tests; production reads the browser store. */
  storage?: StorageLike;
  /** False when the provider unmounted; combined with `dispose()`. */
  isMounted: () => boolean;
  onStatus: (status: SyncSessionStatus) => void;
  /** Called only for the current session, with a non-abandoned report. */
  onReport: (report: AccountSyncReport) => void;
  onLocalStateChanged: () => void;
  /** Injection points used only by tests. */
  sync?: typeof syncAccountState;
  setTimeoutFn?: (handler: () => void, delayMs: number) => number;
  clearTimeoutFn?: (handle: number) => void;
}

const defaultSetTimeout = (handler: () => void, delayMs: number): number => window.setTimeout(handler, delayMs);
const defaultClearTimeout = (handle: number): void => window.clearTimeout(handle);

export function createSyncSession(args: SyncSessionArgs): SyncSession {
  const runSync = args.sync ?? syncAccountState;
  const setTimer = args.setTimeoutFn ?? defaultSetTimeout;
  const clearTimer = args.clearTimeoutFn ?? defaultClearTimeout;

  let disposed = false;
  let retryTimer: number | null = null;

  const isCurrent = (): boolean => !disposed && args.isMounted();

  const runAttempt = async (attempt: number): Promise<void> => {
    if (!isCurrent()) return;
    // A first attempt is "reconciling"; a retry keeps the calmer "pending".
    args.onStatus(attempt === 0 ? 'reconciling' : 'pending');

    let report: AccountSyncReport | null = null;
    try {
      report = await runSync({
        userId: args.userId,
        owner: args.owner,
        transport: args.transport,
        settings: args.settings,
        storage: args.storage,
        isCurrent,
      });
    } catch {
      // Every concern inside `syncAccountState` already fails soft, but a
      // transport can still throw in a path nobody anticipated. An escaping
      // rejection would leave the session on "reconciling" forever with no
      // retry, so treat it as ordinary pending work.
      report = null;
    }

    // The invariant: a response from a previous owner generation is dropped
    // here, before any of the branches below can touch state or status.
    if (!isCurrent()) return;
    if (report && report.status === 'abandoned') return;

    if (report) {
      if (report.localStateChanged) args.onLocalStateChanged();
      args.onReport(report);
      if (!report.hasPendingWork) {
        args.onStatus('synced');
        return;
      }
    } else {
      args.onStatus('pending');
    }

    const delay = nextRetryDelay(attempt);
    if (delay === null) return;
    if (retryTimer !== null) clearTimer(retryTimer);
    retryTimer = setTimer(() => {
      retryTimer = null;
      void runAttempt(attempt + 1);
    }, delay);
  };

  return {
    start: () => { void runAttempt(0); },
    dispose: () => {
      disposed = true;
      if (retryTimer !== null) {
        clearTimer(retryTimer);
        retryTimer = null;
      }
    },
    isCurrent,
  };
}
