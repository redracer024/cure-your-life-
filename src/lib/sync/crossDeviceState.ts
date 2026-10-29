// Cross-device state: local cache + Supabase-synced state, reconciled
// deterministically.
//
// Design (the same policy is written out in docs/BodySignal-cross-device-state.md):
//
//  1. RENDER FAST FROM LOCAL. Every read path returns local storage immediately;
//     nothing on Home waits on the network.
//  2. RECONCILE AFTER AUTH. Once the session resolves, `pullRemoteState` fetches
//     the remote rows and reconciles them into local storage.
//  3. LATEST MEANINGFUL updated_at WINS. A local record NEVER overwrites a
//     strictly newer remote record during initialisation. Ties keep local.
//  4. PUSH AFTER RECONCILE. Only records strictly newer than the reconciled
//     remote row are pushed, so a device that is behind does not clobber a
//     device that is ahead.
//  5. A FAILED READ IS NOT AN EMPTY ACCOUNT. Reads return `RemoteRead`, so a
//     network failure can never be mistaken for "the account has nothing" —
//     which would trigger rule 4's first-sync upload and overwrite a newer
//     account state with this device's older copy.
//
// The transport is injected so the whole policy is testable without a network
// or a live Supabase project. `createSupabaseStateTransport` (in
// `supabaseStateTransport.ts`) is the only place that knows about supabase-js,
// and it is guarded by `isSupabaseConfigured`.

import type { HomePreferences } from '../profile/homeLayout';
import { normalizeHomePreferences } from '../profile/homeLayout';
import type { MediaProgressRecord } from '../media/mediaProgress';
import { newerProgressRecord } from '../media/mediaProgress';
import type { RecentContentKind, RecentContentRecord } from '../recent/recentContent';
import { RECENT_CONTENT_KINDS, RECENT_CONTENT_LIMIT, sanitizeRecentTitle } from '../recent/recentContent';
import {
  SETUP_STATE_SCHEMA_VERSION,
  emptySetupState,
  isSetupSettled,
  isValidSetupState,
  type SetupState,
} from '../profile/setupState';

/**
 * A read is either data or a failure — never silently "empty".
 *
 * `{ ok: true, data: null }` means the account really has no row, which is what
 * lets a first sync upload this device's state. `{ ok: false }` means the read
 * failed: nothing may be written, and the caller keeps local state untouched.
 */
export type RemoteRead<T> = { ok: true; data: T } | { ok: false };

export type SyncOutcome = 'adopted-remote' | 'kept-local' | 'pushed-local' | 'no-remote' | 'error';

export interface SyncReport {
  outcome: SyncOutcome;
  detail: string;
  /** True when the caller should re-render from storage. */
  localStorageChanged: boolean;
}

/**
 * The remote row holds only what actually crosses devices. The master
 * personalization switch is deliberately absent: it is a local-only decision,
 * so a remote row can never turn personalization back on for someone who
 * switched it off.
 */
export interface RemoteHomePreferences {
  focusAreas: string[];
  preferredEntry: string;
  preferencesVersion: number;
  updatedAt: string;
}

/**
 * Setup completion as the account stores it. `not-started` is never uploaded:
 * the absence of a settled setup is the absence of a row, which is what lets a
 * fresh device adopt "this account already set up" instead of overwriting it.
 */
export interface RemoteSetupState {
  status: 'completed' | 'skipped';
  completedAt?: string;
  skippedAt?: string;
  setupVersion: number;
  updatedAt: string;
}

export interface RemoteMediaProgressRow extends MediaProgressRecord {}

/**
 * A recent-content row as it exists remotely. The local `id` and `ownerId` are
 * device-local identity, so they are not part of the remote row: the remote
 * table keys a row by `(user_id, kind, ref_id)`, which is what makes an upload
 * replay-safe.
 */
export interface RemoteRecentContentRow {
  kind: RecentContentKind;
  refId: string;
  title: string;
  subtitle?: string;
  tab: string;
  progressRef?: string;
  openedAt: string;
}

/** Everything the sync layer needs from "the cloud". Injected in tests. */
export interface CrossDeviceTransport {
  isAvailable(): boolean;
  fetchHomePreferences(userId: string): Promise<RemoteRead<RemoteHomePreferences | null>>;
  upsertHomePreferences(userId: string, value: RemoteHomePreferences): Promise<boolean>;
  fetchMediaProgress(userId: string): Promise<RemoteRead<RemoteMediaProgressRow[]>>;
  upsertMediaProgress(userId: string, row: RemoteMediaProgressRow): Promise<boolean>;
  fetchRecentContent(userId: string): Promise<RemoteRead<RemoteRecentContentRow[]>>;
  upsertRecentContent(userId: string, row: RemoteRecentContentRow): Promise<boolean>;
  /**
   * Account-level setup completion. `{ ok: true, data: null }` means this
   * account has not told us anything about setup yet — which is NOT the same as
   * "setup is incomplete", and not the same as a failed read.
   */
  fetchSetupState(userId: string): Promise<RemoteRead<RemoteSetupState | null>>;
  upsertSetupState(userId: string, value: RemoteSetupState): Promise<boolean>;
  /**
   * Account-scoped deletes used by "Clear synced activity". Both must delete
   * only rows the authenticated session owns (enforced by RLS as well), and
   * both must report failure instead of throwing so the caller can keep the
   * local clear pending for a retry.
   */
  deleteRecentContent(userId: string): Promise<boolean>;
  deleteMediaProgress(userId: string): Promise<boolean>;
}

// ---------------------------------------------------------------------------
// Home preferences
// ---------------------------------------------------------------------------

function isRemoteHomePreferences(value: unknown): value is RemoteHomePreferences {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return Array.isArray(candidate.focusAreas)
    && typeof candidate.preferredEntry === 'string'
    && typeof candidate.preferencesVersion === 'number'
    && typeof candidate.updatedAt === 'string'
    && Number.isFinite(Date.parse(candidate.updatedAt));
}

/**
 * Reconciles a remote preferences row against the local one.
 *
 * Returns the value the caller should use to render, and whether local storage
 * changed. A remote row that is strictly newer is adopted; otherwise local is
 * kept (and reported as pushable when it is strictly newer).
 */
export function reconcileHomePreferences(
  local: HomePreferences | null,
  remote: unknown,
  options: { personalizationEnabled?: boolean } = {},
): { preferences: HomePreferences; outcome: SyncOutcome; localStorageChanged: boolean; shouldPush: boolean } {
  const enabled = options.personalizationEnabled ?? true;
  const normalizedLocal = local ? normalizeHomePreferences(local) : null;
  const validRemote = isRemoteHomePreferences(remote) ? remote : null;

  if (!validRemote) {
    return {
      preferences: normalizedLocal ?? normalizeHomePreferences(null),
      outcome: 'no-remote',
      localStorageChanged: false,
      shouldPush: false,
    };
  }

  const remoteAsLocal = normalizeHomePreferences({
    version: validRemote.preferencesVersion,
    focusAreas: validRemote.focusAreas,
    preferredEntry: validRemote.preferredEntry,
    updatedAt: validRemote.updatedAt,
  });

  // The master personalization switch is a local-only decision: a remote row
  // never turns personalization back on for someone who switched it off.
  if (!enabled) {
    return { preferences: normalizedLocal ?? remoteAsLocal, outcome: 'kept-local', localStorageChanged: false, shouldPush: false };
  }

  const remoteTime = Date.parse(validRemote.updatedAt);
  const localTime = normalizedLocal ? Date.parse(normalizedLocal.updatedAt) : Number.NEGATIVE_INFINITY;

  if (remoteTime > localTime) {
    return { preferences: remoteAsLocal, outcome: 'adopted-remote', localStorageChanged: true, shouldPush: false };
  }
  // Equal or newer local: never push a stale value over remote during init.
  return { preferences: normalizedLocal ?? remoteAsLocal, outcome: 'kept-local', localStorageChanged: false, shouldPush: remoteTime < localTime };
}

export function toRemoteHomePreferences(preferences: HomePreferences): RemoteHomePreferences {
  return {
    focusAreas: [...preferences.focusAreas],
    preferredEntry: preferences.preferredEntry,
    preferencesVersion: preferences.version,
    updatedAt: preferences.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// Setup completion
// ---------------------------------------------------------------------------

function isRemoteSetupState(value: unknown): value is RemoteSetupState {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (candidate.status !== 'completed' && candidate.status !== 'skipped') return false;
  if (typeof candidate.setupVersion !== 'number' || !Number.isInteger(candidate.setupVersion) || candidate.setupVersion < 1) return false;
  if (typeof candidate.updatedAt !== 'string' || !Number.isFinite(Date.parse(candidate.updatedAt))) return false;
  if (candidate.completedAt !== undefined && (typeof candidate.completedAt !== 'string' || !Number.isFinite(Date.parse(candidate.completedAt)))) return false;
  if (candidate.skippedAt !== undefined && (typeof candidate.skippedAt !== 'string' || !Number.isFinite(Date.parse(candidate.skippedAt)))) return false;
  return true;
}

/** Projects a settled local setup record onto the remote shape. */
export function toRemoteSetupState(state: SetupState): RemoteSetupState | null {
  if (!isSetupSettled(state)) return null;
  return {
    status: state.status as 'completed' | 'skipped',
    ...(state.completedAt ? { completedAt: state.completedAt } : {}),
    ...(state.skippedAt ? { skippedAt: state.skippedAt } : {}),
    setupVersion: state.version,
    updatedAt: state.updatedAt,
  };
}

export function fromRemoteSetupState(remote: RemoteSetupState): SetupState {
  return {
    schemaVersion: SETUP_STATE_SCHEMA_VERSION,
    version: remote.setupVersion,
    status: remote.status,
    ...(remote.completedAt ? { completedAt: remote.completedAt } : {}),
    ...(remote.skippedAt ? { skippedAt: remote.skippedAt } : {}),
    updatedAt: remote.updatedAt,
  };
}

/**
 * Reconciles setup completion. Two rules matter more than timestamps here:
 *
 *  1. A settled remote record ALWAYS beats an unsettled local one. A brand-new
 *     device's empty local state must never make an account that already set up
 *     look new again.
 *  2. Between two settled records, the newer `updatedAt` wins and ties keep
 *     local, exactly like every other synced concern.
 */
export function reconcileSetupState(
  local: SetupState | null,
  remote: unknown,
): { state: SetupState; outcome: SyncOutcome; localStorageChanged: boolean; shouldPush: boolean } {
  const settledLocal = local && isValidSetupState(local) && isSetupSettled(local) ? local : null;
  const validRemote = isRemoteSetupState(remote) ? remote : null;

  if (!validRemote) {
    if (!settledLocal) {
      return { state: local ?? emptySetupState(), outcome: 'no-remote', localStorageChanged: false, shouldPush: false };
    }
    // First sync for this account: upload the completed/skipped fact.
    return { state: settledLocal, outcome: 'no-remote', localStorageChanged: false, shouldPush: true };
  }

  if (!settledLocal) {
    return { state: fromRemoteSetupState(validRemote), outcome: 'adopted-remote', localStorageChanged: true, shouldPush: false };
  }

  const remoteTime = Date.parse(validRemote.updatedAt);
  const localTime = Date.parse(settledLocal.updatedAt);
  if (remoteTime > localTime) {
    return { state: fromRemoteSetupState(validRemote), outcome: 'adopted-remote', localStorageChanged: true, shouldPush: false };
  }
  if (remoteTime < localTime) {
    return { state: settledLocal, outcome: 'kept-local', localStorageChanged: false, shouldPush: true };
  }
  return { state: settledLocal, outcome: 'kept-local', localStorageChanged: false, shouldPush: false };
}

export interface SyncSetupStateArgs {
  userId: string;
  local: SetupState | null;
  transport: CrossDeviceTransport;
  persistLocal: (next: SetupState) => void;
  /** False once the session changed; no stale response may write or push. */
  isCurrent?: () => boolean;
}

/** Pull → reconcile → push when this device is ahead. Never throws. */
export async function syncSetupState(args: SyncSetupStateArgs): Promise<SyncReport> {
  try {
    if (!args.transport.isAvailable()) {
      return { outcome: 'no-remote', detail: 'Sync transport unavailable; setup stays on this device.', localStorageChanged: false };
    }
    const read = await args.transport.fetchSetupState(args.userId);
    if (isStale(args.isCurrent)) return STALE;
    // A failed read must not be read as "this account knows nothing about
    // setup": that would upload this device's settled setup over a newer one,
    // or let an empty device claim a settled account is new.
    if (!read.ok) {
      return { outcome: 'error', detail: 'Could not read your setup status; it stays on this device.', localStorageChanged: false };
    }
    const reconciled = reconcileSetupState(args.local, read.data);
    if (reconciled.localStorageChanged) args.persistLocal(reconciled.state);

    if (!reconciled.shouldPush) {
      return {
        outcome: reconciled.outcome,
        detail: reconciled.outcome === 'adopted-remote'
          ? 'This account already finished setup; the first-run offer stays hidden.'
          : 'Setup status was already up to date.',
        localStorageChanged: reconciled.localStorageChanged,
      };
    }

    const payload = toRemoteSetupState(reconciled.state);
    if (!payload) {
      return { outcome: 'kept-local', detail: 'Setup status was not uploaded.', localStorageChanged: reconciled.localStorageChanged };
    }
    if (isStale(args.isCurrent)) return STALE;
    const ok = await args.transport.upsertSetupState(args.userId, payload);
    if (!ok) {
      return { outcome: 'error', detail: 'Setup status has not synced yet.', localStorageChanged: reconciled.localStorageChanged };
    }
    return {
      outcome: 'pushed-local',
      detail: 'Your setup status was saved to your account.',
      localStorageChanged: reconciled.localStorageChanged,
    };
  } catch {
    return { outcome: 'error', detail: 'Could not reach your account; setup stays on this device.', localStorageChanged: false };
  }
}

// ---------------------------------------------------------------------------
// Media progress
// ---------------------------------------------------------------------------

/**
 * Reconciles remote media rows into the local set, one row at a time, with the
 * same latest-wins rule. Returns the merged set plus which records must be
 * pushed back (those where local is strictly newer).
 */
export function reconcileMediaProgressSet(
  local: readonly MediaProgressRecord[],
  remote: readonly unknown[],
): { records: MediaProgressRecord[]; adoptedFromRemote: MediaProgressRecord[]; shouldPush: MediaProgressRecord[] } {
  const localById = new Map<string, MediaProgressRecord>();
  for (const record of local) localById.set(record.mediaId, record);

  const remoteById = new Map<string, MediaProgressRecord>();
  const adoptedFromRemote: MediaProgressRecord[] = [];
  for (const candidate of remote) {
    if (!candidate || typeof candidate !== 'object') continue;
    const row = candidate as MediaProgressRecord;
    if (typeof row.mediaId !== 'string' || typeof row.updatedAt !== 'string' || !Number.isFinite(Date.parse(row.updatedAt))) continue;
    const existing = localById.get(row.mediaId) ?? null;
    const winner = newerProgressRecord(existing, row);
    remoteById.set(row.mediaId, row);
    if (winner === row && existing !== row) adoptedFromRemote.push(row);
  }

  const records = new Map<string, MediaProgressRecord>(localById);
  for (const row of adoptedFromRemote) records.set(row.mediaId, row);

  // Push what the account has never seen, plus what this device knows better.
  // A record that is only local is the ordinary "first listen on this device"
  // case and must be uploaded rather than ignored.
  const shouldPush: MediaProgressRecord[] = [];
  for (const localRecord of local) {
    const match = remoteById.get(localRecord.mediaId);
    if (!match || Date.parse(localRecord.updatedAt) > Date.parse(match.updatedAt)) shouldPush.push(localRecord);
  }

  return { records: [...records.values()], adoptedFromRemote, shouldPush };
}

// ---------------------------------------------------------------------------
// Recent content
// ---------------------------------------------------------------------------

/** Stable identity for a recent item: one row per kind + canonical ref. */
function recentKey(kind: string, refId: string): string {
  return `${kind}\u0000${refId}`;
}

function isValidRecentRow(value: unknown): value is RemoteRecentContentRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  if (!(RECENT_CONTENT_KINDS as readonly string[]).includes(row.kind as string)) return false;
  if (typeof row.refId !== 'string' || row.refId.length === 0 || row.refId.length > 80) return false;
  if (typeof row.title !== 'string' || row.title.trim().length === 0) return false;
  if (typeof row.tab !== 'string' || row.tab.length === 0) return false;
  if (row.subtitle !== undefined && typeof row.subtitle !== 'string') return false;
  if (row.progressRef !== undefined && typeof row.progressRef !== 'string') return false;
  return typeof row.openedAt === 'string' && Number.isFinite(Date.parse(row.openedAt));
}

/** Projects a local record onto the remote row shape (strips device identity). */
export function toRemoteRecentContent(row: RecentContentRecord): RemoteRecentContentRow {
  return {
    kind: row.kind,
    refId: row.refId,
    title: sanitizeRecentTitle(row.title),
    ...(row.subtitle ? { subtitle: sanitizeRecentTitle(row.subtitle) } : {}),
    tab: row.tab,
    ...(row.progressRef ? { progressRef: row.progressRef } : {}),
    openedAt: row.openedAt,
  };
}

/** Turns a remote row into a local record under `ownerId` (id is deterministic). */
export function fromRemoteRecentContent(row: RemoteRecentContentRow, ownerId: string): RecentContentRecord {
  const progressRef = row.progressRef;
  const subtitle = row.subtitle ? sanitizeRecentTitle(row.subtitle) : undefined;
  return {
    id: `rc_${`${row.kind}-${row.refId}`.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 70)}`,
    kind: row.kind,
    refId: row.refId,
    title: sanitizeRecentTitle(row.title),
    ...(subtitle ? { subtitle } : {}),
    tab: row.tab,
    ...(progressRef ? { progressRef } : {}),
    openedAt: row.openedAt,
    ownerId,
  };
}

/**
 * Reconciles recent content with the same latest-wins rule as everything else.
 *
 * Identity is `(kind, refId)` rather than the local record id, because the same
 * item opened on two devices produces two different local ids. The merged list
 * is newest-first and capped, so a remote store that grew past the cap cannot
 * inflate Home's "Continue" surface.
 */
export function reconcileRecentContentSet(
  local: readonly RecentContentRecord[],
  remote: readonly unknown[],
  ownerId: string,
): { records: RecentContentRecord[]; adoptedFromRemote: RecentContentRecord[]; shouldPush: RecentContentRecord[] } {
  const byKey = new Map<string, RecentContentRecord>();
  for (const record of local) byKey.set(recentKey(record.kind, record.refId), record);

  const adoptedFromRemote: RecentContentRecord[] = [];
  for (const candidate of remote) {
    if (!isValidRecentRow(candidate)) continue;
    const key = recentKey(candidate.kind, candidate.refId);
    const existing = byKey.get(key);
    if (!existing) {
      const adopted = fromRemoteRecentContent(candidate, ownerId);
      byKey.set(key, adopted);
      adoptedFromRemote.push(adopted);
      continue;
    }
    // Strictly newer remote wins; ties keep local (a device mid-session keeps
    // the subtitle it is actively updating).
    if (Date.parse(candidate.openedAt) > Date.parse(existing.openedAt)) {
      const adopted = fromRemoteRecentContent(candidate, ownerId);
      byKey.set(key, adopted);
      adoptedFromRemote.push(adopted);
    }
  }

  // Push what the account has never seen, plus what this device knows better.
  // An item that is only local is exactly the "first item from this device"
  // case, so it must be uploaded rather than ignored.
  const shouldPush: RecentContentRecord[] = [];
  for (const record of local) {
    const remoteKeyMatch = remote.find((candidate) => isValidRecentRow(candidate)
      && candidate.kind === record.kind && candidate.refId === record.refId) as RemoteRecentContentRow | undefined;
    if (!remoteKeyMatch || Date.parse(record.openedAt) > Date.parse(remoteKeyMatch.openedAt)) shouldPush.push(record);
  }

  const records = [...byKey.values()]
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))
    .slice(0, RECENT_CONTENT_LIMIT);
  return { records, adoptedFromRemote, shouldPush };
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

export interface SyncHomePreferencesArgs {
  userId: string;
  local: HomePreferences | null;
  personalizationEnabled: boolean;
  transport: CrossDeviceTransport;
  persistLocal: (next: HomePreferences) => void;
  /** False once the session changed; no stale response may write or push. */
  isCurrent?: () => boolean;
}

const STALE: SyncReport = { outcome: 'error', detail: 'Session changed; nothing was applied.', localStorageChanged: false };

function isStale(isCurrent?: () => boolean): boolean {
  return Boolean(isCurrent && !isCurrent());
}

/**
 * Pull → reconcile → (optionally) push. Never throws: any transport failure is
 * reported as `error` so the caller keeps rendering local state.
 */
export async function syncHomePreferences(args: SyncHomePreferencesArgs): Promise<SyncReport> {
  try {
    if (!args.transport.isAvailable()) return { outcome: 'no-remote', detail: 'Sync transport unavailable; Home renders from local state.', localStorageChanged: false };
    const read = await args.transport.fetchHomePreferences(args.userId);
    if (isStale(args.isCurrent)) return STALE;
    // The old transport reported a failed read as `null`, which the policy then
    // treated as "no remote row" and answered by uploading local state.
    if (!read.ok) {
      return { outcome: 'error', detail: 'Could not read your Home settings; this device kept its own.', localStorageChanged: false };
    }
    const reconciled = reconcileHomePreferences(args.local, read.data, { personalizationEnabled: args.personalizationEnabled });
    if (reconciled.localStorageChanged) args.persistLocal(reconciled.preferences);
    if (reconciled.shouldPush) {
      if (isStale(args.isCurrent)) return STALE;
      const pushed = await args.transport.upsertHomePreferences(args.userId, toRemoteHomePreferences(reconciled.preferences));
      if (!pushed) {
        return { outcome: 'error', detail: 'Your Home settings have not synced yet; they stay on this device.', localStorageChanged: reconciled.localStorageChanged };
      }
      return { outcome: 'pushed-local', detail: 'Local preferences were newer and were synced to your account.', localStorageChanged: reconciled.localStorageChanged };
    }
    return {
      outcome: reconciled.outcome,
      detail: reconciled.outcome === 'adopted-remote'
        ? 'Preferences from your account were applied on this device.'
        : 'Local preferences were already up to date.',
      localStorageChanged: reconciled.localStorageChanged,
    };
  } catch {
    return { outcome: 'error', detail: 'Could not reach your account; local state was kept.', localStorageChanged: false };
  }
}

export interface SyncRecentContentArgs {
  userId: string;
  local: readonly RecentContentRecord[];
  /** Local owner namespace used when adopting a remote record. */
  ownerId: string;
  transport: CrossDeviceTransport;
  persistLocal: (records: RecentContentRecord[]) => void;
  /** False once the session changed; no stale response may write or push. */
  isCurrent?: () => boolean;
}

/**
 * Pull → reconcile → push the records this device is ahead on. Never throws.
 *
 * Uploading is idempotent: each row is keyed remotely by `(user_id, kind,
 * ref_id)`, so replaying the same sync cannot create a second row.
 */
export async function syncRecentContent(args: SyncRecentContentArgs): Promise<SyncReport> {
  try {
    if (!args.transport.isAvailable()) return { outcome: 'no-remote', detail: 'Sync transport unavailable; recent items stay on this device.', localStorageChanged: false };
    const read = await args.transport.fetchRecentContent(args.userId);
    if (isStale(args.isCurrent)) return STALE;
    // An empty array would mean "every local item is unknown to the account"
    // and re-upload the whole list over newer rows. A failure must not.
    if (!read.ok) {
      return { outcome: 'error', detail: 'Could not read recent activity; it stays on this device.', localStorageChanged: false };
    }
    const reconciled = reconcileRecentContentSet(args.local, read.data, args.ownerId);
    if (reconciled.adoptedFromRemote.length > 0) args.persistLocal(reconciled.records);

    const pushes = reconciled.shouldPush.slice(0, RECENT_CONTENT_LIMIT);
    if (pushes.length === 0) {
      return {
        outcome: reconciled.adoptedFromRemote.length > 0 ? 'adopted-remote' : 'kept-local',
        detail: reconciled.adoptedFromRemote.length > 0
          ? 'Recent items from your account were merged on this device.'
          : 'Recent items were already up to date.',
        localStorageChanged: reconciled.adoptedFromRemote.length > 0,
      };
    }

    let uploaded = 0;
    let failed = 0;
    for (const record of pushes) {
      if (isStale(args.isCurrent)) return STALE;
      const ok = await args.transport.upsertRecentContent(args.userId, toRemoteRecentContent(record));
      if (ok) uploaded++;
      else failed++;
    }
    // Any failed row is pending work, even when the rest landed: reporting
    // `pushed-local` here would leave the failure with no retry.
    if (failed > 0) {
      return { outcome: 'error', detail: 'Some recent items have not synced yet; they stay on this device.', localStorageChanged: reconciled.adoptedFromRemote.length > 0 };
    }
    if (uploaded === 0) return { outcome: 'kept-local', detail: 'Recent items were already up to date.', localStorageChanged: reconciled.adoptedFromRemote.length > 0 };
    return {
      outcome: 'pushed-local',
      detail: 'Recent items newer than your account were synced.',
      localStorageChanged: reconciled.adoptedFromRemote.length > 0,
    };
  } catch {
    return { outcome: 'error', detail: 'Could not reach your account; recent items were kept locally.', localStorageChanged: false };
  }
}

/**
 * Ensures the account has a `user_preferences` row, uploading this device's
 * choices when it is the first one to arrive.
 *
 * The row is written even when this device has no choices yet, stamped with the
 * documented default timestamp (1970). That matters beyond tidiness: setup
 * completion lives on this same row, and an INSERT from a device with no
 * preferences would otherwise carry `updated_at = now()`, making default
 * preferences look newer than the real choices of the person's other device.
 */
export async function pushHomePreferencesIfMissing(args: SyncHomePreferencesArgs): Promise<SyncReport> {
  const report = await syncHomePreferences(args);
  if (report.outcome !== 'no-remote') return report;
  if (isStale(args.isCurrent)) return STALE;
  const local = normalizeHomePreferences(args.local);
  try {
    const pushed = await args.transport.upsertHomePreferences(args.userId, toRemoteHomePreferences(local));
    if (!pushed) {
      return { outcome: 'error', detail: 'Your Home settings have not synced yet; they stay on this device.', localStorageChanged: false };
    }
    return {
      outcome: 'pushed-local',
      detail: args.local
        ? 'Local preferences were uploaded to your account.'
        : 'This device registered Home settings with your account.',
      localStorageChanged: false,
    };
  } catch {
    return { outcome: 'error', detail: 'Could not upload local preferences; they stay on this device.', localStorageChanged: false };
  }
}
