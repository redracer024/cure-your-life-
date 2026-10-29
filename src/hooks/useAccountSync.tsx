// Account sync lifecycle.
//
// WHAT THIS OWNS
//   * when the transport is created (only after auth resolves to a signed-in id)
//   * when it is discarded (logout, account switch, unmount)
//   * bounded retries when the network is unavailable
//   * a generation token so a response that arrives after the session changed is
//     dropped instead of being applied to the new account
//
// WHAT THIS DOES NOT OWN
//   * rendering. Home reads local storage synchronously and re-renders from the
//     `profile-updated` event after a reconcile adopts something. Nothing waits
//     on a remote round trip before first paint.
//
// Anything here failing leaves the app fully usable in local-only mode.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { notifyProfileUpdated } from './useProfile';
import { resolveListOwner, type StorageOwner } from '../lib/storage/ownerScopedStorage';
import {
  clearSyncedActivity as clearSyncedActivityState,
  isSameSyncAccount,
  type ClearSyncedActivityResult,
} from '../lib/sync/accountSync';
import { createSyncSession } from '../lib/sync/accountSyncSession';
import { createAccountTransport } from '../lib/sync/transportProvider';
import { loadSyncSettings, setRecentActivitySync as persistRecentActivitySync } from '../lib/sync/syncSettings';
import { ACCOUNT_SYNC_REQUESTED_EVENT } from '../lib/sync/syncSignal';
import type { CrossDeviceTransport } from '../lib/sync/crossDeviceState';

export type AccountSyncStatus = 'signed-out' | 'local-only' | 'reconciling' | 'synced' | 'pending';

export interface AccountSyncContextValue {
  status: AccountSyncStatus;
  /** True when the person is signed in (controls are meaningful only then). */
  signedIn: boolean;
  recentActivitySyncEnabled: boolean;
  /** Some concern still owes the account a write; retried automatically. */
  pendingWork: boolean;
  lastSyncedAt: string | null;
  /** Persist the choice locally, then stop/start recent-activity sync. */
  setRecentActivitySync: (enabled: boolean) => Promise<void>;
  /** Clear remote + local continuity state (never journal/assessments/profile). */
  clearSyncedActivity: () => Promise<ClearSyncedActivityResult>;
  /** Manual reconcile (settings "try now", tests). */
  syncNow: () => void;
}

const DEFAULT_VALUE: AccountSyncContextValue = {
  status: 'signed-out',
  signedIn: false,
  recentActivitySyncEnabled: true,
  pendingWork: false,
  lastSyncedAt: null,
  setRecentActivitySync: async () => {},
  clearSyncedActivity: async () => ({ status: 'refused', removedRecent: 0, removedMedia: 0 }),
  syncNow: () => {},
};

const AccountSyncContext = createContext<AccountSyncContextValue>(DEFAULT_VALUE);

export function useAccountSync(): AccountSyncContextValue {
  return useContext(AccountSyncContext);
}

const LOCAL_ONLY: ClearSyncedActivityResult = { status: 'local-only', removedRecent: 0, removedMedia: 0 };

export function AccountSyncProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const resolved = auth.authResolved;
  const userId = auth.authUser?.id ?? null;

  const owner = useMemo<StorageOwner | null>(
    () => resolveListOwner(resolved, auth.authUser),
    [resolved, auth.authUser],
  );

  const [status, setStatus] = useState<AccountSyncStatus>('signed-out');
  const [pendingWork, setPendingWork] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [syncTick, setSyncTick] = useState(0);

  const mountedRef = useRef(true);
  const transportRef = useRef<CrossDeviceTransport | null>(null);
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = userId;

  const recentActivitySyncEnabled = useMemo(
    () => loadSyncSettings(owner).recentActivitySyncEnabled,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, settingsVersion],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    // Every dependency change starts a NEW session. The previous session is
    // disposed first (React runs cleanup before the next effect), which
    // invalidates its in-flight responses and cancels its retry timer. That is
    // the whole stale-response guarantee: only the active session may apply a
    // result or change sync status.
    transportRef.current = null;

    if (!resolved) {
      setStatus('reconciling');
      return;
    }
    if (!userId || auth.authStatus !== 'authenticated') {
      setStatus('signed-out');
      setPendingWork(false);
      setLastSyncedAt(null);
      return;
    }

    const activeOwner: StorageOwner = { kind: 'user', userId };
    const transport = createAccountTransport();
    if (!transport || !transport.isAvailable()) {
      setStatus('local-only');
      setPendingWork(false);
      return;
    }
    transportRef.current = transport;

    const session = createSyncSession({
      userId,
      owner: activeOwner,
      transport,
      settings: loadSyncSettings(activeOwner),
      isMounted: () => mountedRef.current,
      onStatus: (next) => setStatus(next),
      onReport: (report) => {
        setPendingWork(report.hasPendingWork);
        if (!report.hasPendingWork) setLastSyncedAt(new Date().toISOString());
      },
      onLocalStateChanged: () => notifyProfileUpdated(),
    });

    session.start();
    return () => session.dispose();
    // `syncTick` and `settingsVersion` intentionally re-run the reconcile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved, userId, auth.authStatus, syncTick, settingsVersion]);

  // Reconcile when the connection returns or the person comes back to the tab.
  // These are events, not a poll: no timer runs while nothing is happening.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const bump = () => {
      if (!userIdRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setSyncTick((tick) => tick + 1);
    };
    window.addEventListener('online', bump);
    window.addEventListener('focus', bump);
    document.addEventListener('visibilitychange', bump);
    return () => {
      window.removeEventListener('online', bump);
      window.removeEventListener('focus', bump);
      document.removeEventListener('visibilitychange', bump);
    };
  }, []);

  const syncNow = useCallback(() => { setSyncTick((tick) => tick + 1); }, []);

  // A local write that matters (edited Home preference, deliberate content open,
  // paused player) asks for a reconcile. Debounced so a burst of saves — pausing
  // and scrubbing twice in a row, say — is still ONE network write, not five.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let timer: number | null = null;
    const schedule = () => {
      if (!userIdRef.current) return;
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        setSyncTick((tick) => tick + 1);
      }, 1200);
    };
    window.addEventListener(ACCOUNT_SYNC_REQUESTED_EVENT, schedule);
    return () => {
      window.removeEventListener(ACCOUNT_SYNC_REQUESTED_EVENT, schedule);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, []);

  const setRecentActivitySync = useCallback(async (enabled: boolean): Promise<void> => {
    const activeUserId = userIdRef.current;
    if (!activeUserId) return;
    const activeOwner: StorageOwner = { kind: 'user', userId: activeUserId };
    persistRecentActivitySync(activeOwner, enabled);
    setSettingsVersion((version) => version + 1);

    if (!enabled) {
      // Stop future sync, and remove what this account already uploaded so other
      // devices do not keep receiving it. Local history is deliberately kept.
      const transport = transportRef.current;
      if (transport && transport.isAvailable()) {
        try {
          await transport.deleteRecentContent(activeUserId);
        } catch {
          // A failed cleanup is not worth interrupting the person; this device
          // has already stopped uploading and pulling.
        }
      }
    }
    notifyProfileUpdated();
  }, []);

  const clearSyncedActivity = useCallback(async (): Promise<ClearSyncedActivityResult> => {
    const activeUserId = userIdRef.current;
    if (!activeUserId) return LOCAL_ONLY;
    const activeOwner: StorageOwner = { kind: 'user', userId: activeUserId };
    const result = await clearSyncedActivityState({
      userId: activeUserId,
      owner: activeOwner,
      transport: transportRef.current,
    });
    if (result.status === 'refused') return result;
    // The local clear is scoped to A's owner namespace and has already happened.
    // If the person switched accounts while the delete was in flight, A's result
    // must not become B's sync status. (The server delete is scoped by A's
    // authenticated request/RLS either way.)
    if (!isSameSyncAccount(activeUserId, userIdRef.current)) return result;
    setPendingWork(result.status === 'pending-remote');
    notifyProfileUpdated();
    return result;
  }, []);

  const value = useMemo<AccountSyncContextValue>(() => ({
    status,
    signedIn: Boolean(userId),
    recentActivitySyncEnabled,
    pendingWork,
    lastSyncedAt,
    setRecentActivitySync,
    clearSyncedActivity,
    syncNow,
  }), [status, userId, recentActivitySyncEnabled, pendingWork, lastSyncedAt, setRecentActivitySync, clearSyncedActivity, syncNow]);

  return <AccountSyncContext.Provider value={value}>{children}</AccountSyncContext.Provider>;
}
