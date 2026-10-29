// Account sync engine — the single place that decides WHAT syncs, in what
// order, and what happens when the network does not cooperate.
//
// Deliberately framework-free: the React provider in
// `hooks/useAccountSync.tsx` owns lifecycle and retry timing, and this module
// owns the sequence. That split is what lets the whole thing be tested against
// a fake transport with no browser and no Supabase project.
//
// ORDER (local-first, never blocking first paint):
//   1. preferences  → pull, reconcile, adopt, push only if this device is ahead
//   2. recent       → only when the person has recent-activity sync enabled
//   3. media        → pull, reconcile per record, push only what is ahead
// Each step is independent: one failing concern never stops the others, and a
// failure never throws into render.
//
// OWNERSHIP: `owner` must be derived from the SAME authenticated user id the
// transport writes with. The engine refuses a mismatch rather than writing one
// person's state under another's key.
//
// STALENESS: every mutation of local state is guarded by `isCurrent()`. If the
// person signed out or switched accounts while a request was in flight, the
// response is dropped instead of being applied to the new owner.

import { isDevRuntime } from '../env';
import type { StorageLike, StorageOwner } from '../storage/ownerScopedStorage';
import {
  clearMediaProgress,
  listMediaProgress,
  reconcileMediaProgress,
  type MediaProgressRecord,
} from '../media/mediaProgress';
import {
  clearRecentContent,
  listRecentContent,
  recentContentOwnerKey,
  saveRecentContentSnapshot,
  type RecentContentRecord,
} from '../recent/recentContent';
import {
  clearHomePreferences,
  loadHomePreferences,
  saveHomePreferences,
} from '../profile/homePreferencesStorage';
import { loadProfile } from '../profile/profileStorage';
import {
  clearSetupState,
  isSetupSettled,
  saveSetupState,
} from '../profile/setupState';
import { resolveLocalSetupState } from '../profile/onboarding';
import {
  pushHomePreferencesIfMissing,
  reconcileMediaProgressSet,
  syncRecentContent,
  syncSetupState,
  type CrossDeviceTransport,
  type SyncReport,
} from './crossDeviceState';
import {
  clearRemoteClearPending,
  loadSyncSettings,
  markRemoteClearPending,
  type SyncSettings,
} from './syncSettings';

export interface AccountSyncReport {
  status: 'synced' | 'partial' | 'local-only' | 'abandoned';
  preferences: SyncReport | null;
  /** Account-level setup completion (the first-run-offer fact). */
  setup: SyncReport | null;
  recent: SyncReport | null;
  media: SyncReport | null;
  /** True when local storage changed, so the caller should re-render Home. */
  localStateChanged: boolean;
  /** True when at least one concern still owes the account a write. */
  hasPendingWork: boolean;
}

export interface SyncAccountStateArgs {
  userId: string;
  /** Must be `{ kind: 'user', userId }` for the same id. */
  owner: StorageOwner;
  transport: CrossDeviceTransport;
  /** False once the session changed; responses are then dropped, not applied. */
  isCurrent: () => boolean;
  settings?: SyncSettings;
  storage?: StorageLike;
}

function devLog(message: string): void {
  // Development diagnostics only: concern + outcome, never row contents, titles,
  // owner ids or tokens. Production stays silent.
  if (!isDevRuntime()) return;
  try {
    console.info(`[sync] ${message}`);
  } catch {
    // logging must never break a sync
  }
}

const ABANDONED: AccountSyncReport = {
  status: 'abandoned',
  preferences: null,
  setup: null,
  recent: null,
  media: null,
  localStateChanged: false,
  hasPendingWork: false,
};

function report(outcome: SyncReport['outcome'], detail: string, localStorageChanged = false): SyncReport {
  return { outcome, detail, localStorageChanged };
}

/**
 * Claims setup completion and Home personalization made while signed out for
 * the account that signs in next.
 *
 * On a device that never had an account, the anonymous namespace is where setup
 * actually happened. Signing in must not force that person through setup again,
 * so a settled anonymous setup record (and anonymous Home preferences) is
 * copied into the account namespace once.
 *
 * The anonymous copies are then removed: continuity state belongs to the
 * account that claimed it, and leaving it behind would let a SECOND new account
 * on the same browser inherit the first person's setup. This function never
 * overwrites state the signed-in account already has.
 */
export function migrateAnonymousContinuity(owner: StorageOwner, storage?: StorageLike): boolean {
  if (owner.kind !== 'user') return false;
  const anonymous: StorageOwner = { kind: 'anonymous' };
  let migrated = false;

  if (!isSetupSettled(resolveLocalSetupState(owner, storage))) {
    const anonymousSetup = resolveLocalSetupState(anonymous, storage);
    if (isSetupSettled(anonymousSetup)) {
      if (saveSetupState(owner, anonymousSetup, storage).status === 'ok') {
        clearSetupState(anonymous, storage);
        migrated = true;
      }
    }
  }

  if (loadHomePreferences(owner, storage).status !== 'ok') {
    const anonymousPreferences = loadHomePreferences(anonymous, storage);
    if (anonymousPreferences.status === 'ok') {
      if (saveHomePreferences(owner, anonymousPreferences.value, storage).status === 'ok') {
        clearHomePreferences(anonymous, storage);
        migrated = true;
      }
    }
  }

  return migrated;
}

/**
 * Reconciles the whole media set. Adopted remote records are written into local
 * storage one at a time through `reconcileMediaProgress`, which re-validates and
 * re-stamps the owner namespace — the engine never hand-writes a raw row.
 *
 * Only records already in the local store are considered, and that store refuses
 * `clip` / decorative media at the write boundary, so `progressPolicy: 'none'`
 * media can never reach the account from here.
 */
async function syncMediaSet(args: {
  userId: string;
  owner: StorageOwner;
  transport: CrossDeviceTransport;
  isCurrent: () => boolean;
  storage?: StorageLike;
}): Promise<{ report: SyncReport; localStateChanged: boolean; pendingWrites: boolean }> {
  const localResult = listMediaProgress(args.owner, {}, args.storage);
  const local: MediaProgressRecord[] = localResult.status === 'ok' ? localResult.value : [];

  const read = await args.transport.fetchMediaProgress(args.userId);
  if (!args.isCurrent()) return { report: report('error', 'Session changed; media reconcile skipped.'), localStateChanged: false, pendingWrites: false };
  // An empty array would mark every local record as "the account has never seen
  // this" and re-upload the whole set over newer rows. A failure must not.
  if (!read.ok) {
    return {
      report: report('error', 'Could not read your listening progress; it stays on this device.'),
      localStateChanged: false,
      pendingWrites: true,
    };
  }

  const set = reconcileMediaProgressSet(local, read.data);

  let localStateChanged = false;
  for (const record of set.adoptedFromRemote) {
    if (!args.isCurrent()) break;
    const reconciled = reconcileMediaProgress(args.owner, record, args.storage);
    if (reconciled.status === 'ok' && reconciled.value.adoptedRemote) localStateChanged = true;
  }

  let uploaded = 0;
  let failed = 0;
  for (const record of set.shouldPush) {
    if (!args.isCurrent()) break;
    try {
      const ok = await args.transport.upsertMediaProgress(args.userId, {
        ...record,
        // The remote row carries no local namespace; ownership comes from the
        // authenticated session on the server side.
        ownerId: args.userId,
      });
      if (ok) uploaded++;
      else failed++;
    } catch {
      failed++;
    }
  }

  if (failed > 0) {
    return {
      report: report('error', 'Some listening progress has not synced yet.', localStateChanged),
      localStateChanged,
      pendingWrites: true,
    };
  }
  if (uploaded > 0) {
    return {
      report: report('pushed-local', 'Newer listening progress was synced to your account.', localStateChanged),
      localStateChanged,
      pendingWrites: false,
    };
  }
  if (localStateChanged) {
    return {
      report: report('adopted-remote', 'Listening progress from your account was applied on this device.', true),
      localStateChanged: true,
      pendingWrites: false,
    };
  }
  return {
    report: report('kept-local', 'Listening progress was already up to date.'),
    localStateChanged: false,
    pendingWrites: false,
  };
}

/**
 * Runs one full reconcile for one signed-in account. Never throws; every
 * failure is reported as an outcome so the caller can schedule a retry.
 */
export async function syncAccountState(args: SyncAccountStateArgs): Promise<AccountSyncReport> {
  if (args.owner.kind !== 'user' || args.owner.userId !== args.userId) {
    devLog('refused: owner does not match the authenticated user');
    return { ...ABANDONED, status: 'local-only' };
  }
  if (!args.isCurrent()) return ABANDONED;

  // Claim anything set up while signed out BEFORE deciding whether sync can
  // run: the local hand-off matters even offline, and it must happen before the
  // preferences upload so the account receives the same choices.
  const migratedAnonymousState = migrateAnonymousContinuity(args.owner, args.storage);
  if (!args.isCurrent()) return ABANDONED;

  if (!args.transport.isAvailable()) {
    devLog('skipped: transport unavailable (local-only)');
    return { ...ABANDONED, status: 'local-only', localStateChanged: migratedAnonymousState };
  }

  const settings = args.settings ?? loadSyncSettings(args.owner, args.storage);
  devLog('started');
  let localStateChanged = migratedAnonymousState;
  let hasPendingWork = false;

  // A clear that could not reach the account must be completed BEFORE any pull,
  // otherwise the rows it removed locally would come straight back.
  if (settings.pendingRemoteClearAt) {
    let clearedRemote = true;
    try {
      const [recentOk, mediaOk] = await Promise.all([
        args.transport.deleteRecentContent(args.userId),
        args.transport.deleteMediaProgress(args.userId),
      ]);
      clearedRemote = recentOk && mediaOk;
    } catch {
      clearedRemote = false;
    }
    if (!args.isCurrent()) return ABANDONED;
    if (!clearedRemote) {
      devLog('clear still pending: remote delete unavailable');
      return {
        status: 'partial',
        preferences: null,
        setup: null,
        recent: report('error', 'Clearing synced activity is still pending.', false),
        media: null,
        localStateChanged: false,
        hasPendingWork: true,
      };
    }
    clearRemoteClearPending(args.owner, args.storage);
  }

  // 1. Home preferences. Read local state now — never wait on the network for it.
  //
  // The master personalization switch is device-local (a remote row must not be
  // able to turn it back on), so the engine has to read it rather than assume
  // it. Passing `true` unconditionally made the policy's "personalization off"
  // guard unreachable and let a remote row repopulate local preferences.
  const profile = loadProfile(args.owner, args.storage);
  const personalizationEnabled = profile.status === 'ok'
    ? profile.profile.preferences.personalizationEnabled
    : true;

  let preferences: SyncReport;
  const localPreferences = (() => {
    const loaded = loadHomePreferences(args.owner, args.storage);
    return loaded.status === 'ok' ? loaded.value : null;
  })();
  try {
    // `pushHomePreferencesIfMissing` is the correct entry point: a brand-new
    // account has no row yet, and a local setup must be uploaded rather than
    // reported as "nothing to do" (same first-sync rule as recent content and
    // media progress).
    preferences = await pushHomePreferencesIfMissing({
      userId: args.userId,
      local: localPreferences,
      personalizationEnabled,
      transport: args.transport,
      isCurrent: args.isCurrent,
      persistLocal: (next) => {
        if (!args.isCurrent()) return;
        saveHomePreferences(args.owner, next, args.storage);
      },
    });
  } catch {
    preferences = report('error', 'Could not reach your account; local Home settings were kept.');
  }
  if (!args.isCurrent()) return ABANDONED;
  if (preferences.localStorageChanged) localStateChanged = true;
  if (preferences.outcome === 'error') hasPendingWork = true;
  devLog(`preferences: ${preferences.outcome}`);

  // 2. Setup completion. Uploaded only after Home preferences are known to be
  // in the account: a failed preferences write must not create a preferences
  // row from the setup write, because that row's defaults would then look
  // newer than this device's real choices. A deferred setup write is retried
  // on the next sync like any other pending concern.
  let setup: SyncReport;
  if (preferences.outcome === 'error') {
    setup = report('error', 'Setup status will sync once your account can be reached.');
    hasPendingWork = true;
    devLog('setup: deferred (preferences not synced)');
  } else {
    try {
      setup = await syncSetupState({
        userId: args.userId,
        local: resolveLocalSetupState(args.owner, args.storage),
        transport: args.transport,
        isCurrent: args.isCurrent,
        persistLocal: (next) => {
          if (!args.isCurrent()) return;
          saveSetupState(args.owner, next, args.storage);
        },
      });
    } catch {
      setup = report('error', 'Could not reach your account; setup status stays on this device.');
    }
    if (!args.isCurrent()) return ABANDONED;
    if (setup.localStorageChanged) localStateChanged = true;
    if (setup.outcome === 'error') hasPendingWork = true;
    devLog(`setup: ${setup.outcome}`);
  }

  // 3. Recent content (privacy-controlled).
  let recent: SyncReport;
  if (!settings.recentActivitySyncEnabled) {
    recent = report('kept-local', 'Recent activity sync is off on this device.');
    devLog('recent: skipped (disabled on this device)');
  } else {
    const localRecent = listRecentContent(args.owner, args.storage);
    const records: RecentContentRecord[] = localRecent.status === 'ok' ? localRecent.value : [];
    try {
      recent = await syncRecentContent({
        userId: args.userId,
        local: records,
        ownerId: recentContentOwnerKey(args.owner),
        transport: args.transport,
        isCurrent: args.isCurrent,
        persistLocal: (next) => {
          if (!args.isCurrent()) return;
          saveRecentContentSnapshot(args.owner, next, args.storage);
        },
      });
    } catch {
      recent = report('error', 'Could not reach your account; recent activity stays on this device.');
    }
    if (!args.isCurrent()) return ABANDONED;
    if (recent.localStorageChanged) localStateChanged = true;
    if (recent.outcome === 'error') hasPendingWork = true;
    devLog(`recent: ${recent.outcome}`);
  }

  // 4. Media progress. Guarded like every other step: a transport that throws
  // here used to reject the whole reconcile, leaving the session stuck on
  // "reconciling" with no retry scheduled.
  let media: { report: SyncReport; localStateChanged: boolean; pendingWrites: boolean };
  try {
    media = await syncMediaSet({
      userId: args.userId,
      owner: args.owner,
      transport: args.transport,
      isCurrent: args.isCurrent,
      storage: args.storage,
    });
  } catch {
    media = { report: report('error', 'Listening progress has not synced yet.'), localStateChanged: false, pendingWrites: true };
  }
  if (!args.isCurrent()) return ABANDONED;
  if (media.localStateChanged) localStateChanged = true;
  if (media.pendingWrites) hasPendingWork = true;
  devLog(`media: ${media.report.outcome}`);

  return {
    status: hasPendingWork ? 'partial' : 'synced',
    preferences,
    setup,
    recent,
    media: media.report,
    localStateChanged,
    hasPendingWork,
  };
}

// ---------------------------------------------------------------------------
// Clear synced activity
// ---------------------------------------------------------------------------

export interface ClearSyncedActivityArgs {
  userId: string;
  owner: StorageOwner;
  transport: CrossDeviceTransport | null;
  storage?: StorageLike;
  now?: () => string;
}

/**
 * A clear result may only change the ACTIVE account's sync status. If the person
 * switched accounts while the remote delete was in flight, the local clear has
 * already happened under A's owner namespace and the server delete was scoped to
 * A's authenticated request; A's outcome must not become B's pending/cleared
 * status.
 */
export function isSameSyncAccount(requestedUserId: string, activeUserId: string | null): boolean {
  return activeUserId === requestedUserId;
}

export interface ClearSyncedActivityResult {
  /** `pending-remote` means local state is clear but the account still has rows. */
  status: 'cleared' | 'pending-remote' | 'local-only' | 'refused';
  removedRecent: number;
  removedMedia: number;
}

/**
 * Clears CONTINUITY state only: remote recent content + media progress and their
 * local caches. Journal, assessments, profile and saved patterns are untouched —
 * this is not account deletion, it is "stop carrying my recent activity around".
 *
 * Local state is cleared first so the control feels immediate and works offline.
 * If the remote delete does not land, `pendingRemoteClearAt` is recorded and the
 * next sync retries it BEFORE pulling, so nothing cleared can resurrect.
 */
export async function clearSyncedActivity(args: ClearSyncedActivityArgs): Promise<ClearSyncedActivityResult> {
  if (args.owner.kind !== 'user' || args.owner.userId !== args.userId) {
    return { status: 'refused', removedRecent: 0, removedMedia: 0 };
  }

  const now = args.now ?? (() => new Date().toISOString());
  const localRecent = listRecentContent(args.owner, args.storage);
  const localMedia = listMediaProgress(args.owner, {}, args.storage);
  const removedRecent = localRecent.status === 'ok' ? localRecent.value.length : 0;
  const removedMedia = localMedia.status === 'ok' ? localMedia.value.length : 0;

  clearRecentContent(args.owner, args.storage);
  clearMediaProgress(args.owner, args.storage);

  if (!args.transport || !args.transport.isAvailable()) {
    markRemoteClearPending(args.owner, now(), args.storage);
    return { status: 'local-only', removedRecent, removedMedia };
  }

  let remoteOk = true;
  try {
    const [recentOk, mediaOk] = await Promise.all([
      args.transport.deleteRecentContent(args.userId),
      args.transport.deleteMediaProgress(args.userId),
    ]);
    remoteOk = recentOk && mediaOk;
  } catch {
    remoteOk = false;
  }

  if (!remoteOk) {
    markRemoteClearPending(args.owner, now(), args.storage);
    return { status: 'pending-remote', removedRecent, removedMedia };
  }
  clearRemoteClearPending(args.owner, args.storage);
  return { status: 'cleared', removedRecent, removedMedia };
}

// ---------------------------------------------------------------------------
// Retry policy
// ---------------------------------------------------------------------------

/**
 * Two controlled retries, then stop and wait for the next meaningful event
 * (a local change, a reconnect, or the person returning to the tab). Never an
 * infinite loop, never a permanent spinner.
 */
export const SYNC_RETRY_DELAYS_MS: readonly number[] = [4_000, 20_000];

export function nextRetryDelay(attempt: number): number | null {
  if (!Number.isInteger(attempt) || attempt < 0) return null;
  return attempt < SYNC_RETRY_DELAYS_MS.length ? SYNC_RETRY_DELAYS_MS[attempt] : null;
}

export const SYNC_MAX_ATTEMPTS = 1 + SYNC_RETRY_DELAYS_MS.length;
