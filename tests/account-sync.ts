/**
 * Account sync engine tests — the mounted lifecycle's decision layer, verified
 * against a fake account with no network and no Supabase project.
 *
 * The fake cloud below has real upsert semantics (one preferences row per
 * user, media keyed by mediaId, recent keyed by kind+refId), so "sync twice"
 * can prove idempotency rather than assert a mock's call count.
 */
import {
  clearSyncedActivity,
  isSameSyncAccount,
  nextRetryDelay,
  syncAccountState,
  SYNC_MAX_ATTEMPTS,
  type AccountSyncReport,
} from '../src/lib/sync/accountSync';
import {
  loadSyncSettings,
  markRemoteClearPending,
  setRecentActivitySync,
  syncSettingsKey,
  DEFAULT_SYNC_SETTINGS,
} from '../src/lib/sync/syncSettings';
import {
  loadHomePreferences,
  applyHomePersonalization,
  resolveHomePreferencesOrDefault,
} from '../src/lib/profile/homePreferencesStorage';
import { listRecentContent, recordRecentContent } from '../src/lib/recent/recentContent';
import { listMediaProgress, saveMediaProgress } from '../src/lib/media/mediaProgress';
import { loadJournalEntries, saveJournalEntries } from '../src/lib/storage/journalStorage';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';
import type {
  CrossDeviceTransport,
  RemoteHomePreferences,
  RemoteMediaProgressRow,
  RemoteRecentContentRow,
  RemoteSetupState,
} from '../src/lib/sync/crossDeviceState';
import {
  isSetupSettled,
  loadSetupState,
  markSetupCompleted,
  markSetupSkipped,
} from '../src/lib/profile/setupState';
import {
  deferOnboarding,
  resolveLocalSetupState,
  resolveOnboardingOffer,
  restartOnboarding,
  skipOnboarding,
} from '../src/lib/profile/onboarding';
import { createAndSaveProfile, resetPersonalization, updateProfile } from '../src/lib/profile/profileStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => { map.set(key, value); },
    removeItem: (key) => { map.delete(key); },
  };
}

interface FakeCloud {
  prefs: Map<string, RemoteHomePreferences>;
  setup: Map<string, RemoteSetupState>;
  recent: Map<string, RemoteRecentContentRow[]>;
  media: Map<string, RemoteMediaProgressRow[]>;
  recentWrites: number;
  mediaWrites: number;
  setupWrites: number;
  available: boolean;
  throwOnFetch: boolean;
  throwOnPrefsUpsert: boolean;
  failSetupWrites: boolean;
  failDeletes: boolean;
  /** Reads resolve `{ ok: false }` — the production failure shape. */
  failReads: boolean;
  failRecentWrites: boolean;
  /** Records every user id a write was attempted for, to prove ownership. */
  writtenUserIds: string[];
}

function cloud(): FakeCloud {
  return {
    prefs: new Map(), setup: new Map(), recent: new Map(), media: new Map(),
    recentWrites: 0, mediaWrites: 0, setupWrites: 0,
    available: true, throwOnFetch: false, throwOnPrefsUpsert: false, failSetupWrites: false, failDeletes: false,
    failReads: false, failRecentWrites: false,
    writtenUserIds: [],
  };
}

function transportFor(state: FakeCloud): CrossDeviceTransport {
  const userRecent = (userId: string) => state.recent.get(userId) ?? [];
  const userMedia = (userId: string) => state.media.get(userId) ?? [];
  return {
    isAvailable: () => state.available,
    async fetchHomePreferences(userId) {
      if (state.throwOnFetch) throw new Error('network down');
      if (state.failReads) return { ok: false };
      return { ok: true, data: state.prefs.get(userId) ?? null };
    },
    async upsertHomePreferences(userId, value) {
      state.writtenUserIds.push(userId);
      if (state.throwOnPrefsUpsert) throw new Error('preferences write failed');
      state.prefs.set(userId, value);
      return true;
    },
    async fetchSetupState(userId) {
      if (state.failReads) return { ok: false };
      return { ok: true, data: state.setup.get(userId) ?? null };
    },
    async upsertSetupState(userId, value) {
      state.writtenUserIds.push(userId);
      if (state.failSetupWrites) return false;
      state.setupWrites++;
      state.setup.set(userId, value);
      return true;
    },
    async fetchMediaProgress(userId) {
      if (state.failReads) return { ok: false };
      return { ok: true, data: userMedia(userId) };
    },
    async upsertMediaProgress(userId, row) {
      state.writtenUserIds.push(userId);
      state.mediaWrites++;
      const rows = userMedia(userId).filter((entry) => entry.mediaId !== row.mediaId);
      state.media.set(userId, [...rows, row]);
      return true;
    },
    async fetchRecentContent(userId) {
      if (state.failReads) return { ok: false };
      return { ok: true, data: userRecent(userId) };
    },
    async upsertRecentContent(userId, row) {
      state.writtenUserIds.push(userId);
      if (state.failRecentWrites) return false;
      state.recentWrites++;
      const rows = userRecent(userId).filter((entry) => !(entry.kind === row.kind && entry.refId === row.refId));
      state.recent.set(userId, [...rows, row]);
      return true;
    },
    async deleteRecentContent(userId) {
      if (state.failDeletes) return false;
      state.recent.set(userId, []);
      return true;
    },
    async deleteMediaProgress(userId) {
      if (state.failDeletes) return false;
      state.media.set(userId, []);
      return true;
    },
  };
}

const USER_A = 'user-aaaa-1111';
const USER_B = 'user-bbbb-2222';
const ownerA: StorageOwner = { kind: 'user', userId: USER_A };
const ownerB: StorageOwner = { kind: 'user', userId: USER_B };

const prefsRow = (focusAreas: string[], updatedAt: string): RemoteHomePreferences => ({
  focusAreas, preferredEntry: 'home', preferencesVersion: 1, updatedAt,
});

async function sync(storage: StorageLike, state: FakeCloud, owner: StorageOwner, extra: {
  settingsOverride?: ReturnType<typeof loadSyncSettings>;
  isCurrent?: () => boolean;
} = {}): Promise<AccountSyncReport> {
  const userId = owner.kind === 'user' ? owner.userId : '';
  return syncAccountState({
    userId,
    owner,
    transport: transportFor(state),
    isCurrent: extra.isCurrent ?? (() => true),
    settings: extra.settingsOverride ?? loadSyncSettings(owner, storage),
    storage,
  });
}

// ---------------------------------------------------------------------------
console.log('1. first-ever sync uploads every concern');
{
  const storage = memoryStorage();
  const state = cloud();
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, storage, () => '2026-10-17T09:00:00.000Z');
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, storage, () => '2026-10-17T09:05:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'why-unwept-grief', mediaType: 'audio', positionSeconds: 600, durationSeconds: 1200 }, storage, () => '2026-10-17T09:06:00.000Z');

  const report = await sync(storage, state, ownerA);
  assert('1.1 first sync succeeds', report.status === 'synced', JSON.stringify(report));
  assert('1.2 preferences reached the account on the first sync', state.prefs.get(USER_A)?.focusAreas.join(',') === 'relationships');
  assert('1.3 the first recent item was uploaded (regression lock)', (state.recent.get(USER_A) ?? []).length === 1 && state.recent.get(USER_A)![0].refId === 'people-pleaser');
  assert('1.4 the first media record was uploaded (regression lock)', (state.media.get(USER_A) ?? []).length === 1 && state.media.get(USER_A)![0].positionSeconds === 600);
  assert('1.5 every write targeted the authenticated owner', state.writtenUserIds.every((id) => id === USER_A));
  assert('1.6 nothing is reported pending', report.hasPendingWork === false);
}

// ---------------------------------------------------------------------------
console.log('2. remote-newer adoption and stale-local protection');
{
  const storage = memoryStorage();
  const state = cloud();
  // Local is newer than nothing; remote is newer than local.
  applyHomePersonalization(ownerA, { focusAreas: ['body'], preferredEntry: 'home' }, storage, () => '2026-10-17T08:00:00.000Z');
  state.prefs.set(USER_A, prefsRow(['relationships'], '2026-10-17T10:00:00.000Z'));

  const report = await sync(storage, state, ownerA);
  const local = loadHomePreferences(ownerA, storage);
  assert('2.1 newer remote preferences are adopted', report.preferences?.outcome === 'adopted-remote');
  assert('2.2 local cache is updated to the remote value', local.status === 'ok' && local.value!.focusAreas.join(',') === 'relationships');
  assert('2.3 the adopted value is never pushed back over the account', state.prefs.get(USER_A)?.updatedAt === '2026-10-17T10:00:00.000Z');
  assert('2.4 a local change is reported for re-render', report.localStateChanged === true);

  // Now local is strictly newer: it must win and overwrite nothing stale.
  applyHomePersonalization(ownerA, { focusAreas: ['patterns'], preferredEntry: 'journal' }, storage, () => '2026-10-17T11:00:00.000Z');
  await sync(storage, state, ownerA);
  assert('2.5 newer local preferences are pushed', state.prefs.get(USER_A)?.focusAreas.join(',') === 'patterns');
  assert('2.6 pushed row carries the newer timestamp', state.prefs.get(USER_A)?.updatedAt === '2026-10-17T11:00:00.000Z');
}

// ---------------------------------------------------------------------------
console.log('3. idempotency');
{
  const storage = memoryStorage();
  const state = cloud();
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, storage, () => '2026-10-17T09:00:00.000Z');
  recordRecentContent(ownerA, { kind: 'symptom', refId: 'fatigue', title: 'Fatigue', tab: 'dictionary' }, storage, () => '2026-10-17T09:01:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'debate-one', mediaType: 'debate', positionSeconds: 120, durationSeconds: 900 }, storage, () => '2026-10-17T09:02:00.000Z');

  await sync(storage, state, ownerA);
  const afterFirst = { recent: state.recent.get(USER_A)!.length, media: state.media.get(USER_A)!.length, writes: state.recentWrites };
  const second = await sync(storage, state, ownerA);
  assert('3.1 repeating the sync adds no recent rows', state.recent.get(USER_A)!.length === afterFirst.recent);
  assert('3.2 repeating the sync adds no media rows', state.media.get(USER_A)!.length === afterFirst.media);
  assert('3.3 repeating the sync issues no further recent writes', state.recentWrites === afterFirst.writes);
  assert('3.4 one preferences row per account', state.prefs.size === 1);
  assert('3.5 the second run is a no-op, not a churn', second.localStateChanged === false);
}

// ---------------------------------------------------------------------------
console.log('4. two devices, newest state wins');
{
  const deviceA = memoryStorage();
  const deviceB = memoryStorage();
  const state = cloud();

  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, deviceA, () => '2026-10-17T09:00:00.000Z');
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore', progressRef: 'why-unwept-grief' }, deviceA, () => '2026-10-17T09:01:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'why-unwept-grief', mediaType: 'audio', positionSeconds: 600, durationSeconds: 1200 }, deviceA, () => '2026-10-17T09:02:00.000Z');
  await sync(deviceA, state, ownerA);

  const bReport = await sync(deviceB, state, ownerA);
  assert('4.1 device B adopts Home preferences', resolveHomePreferencesOrDefault(ownerA, deviceB).focusAreas.join(',') === 'relationships');
  assert('4.2 device B adopts the recent item', (listRecentContent(ownerA, deviceB).value ?? [])[0]?.refId === 'people-pleaser');
  assert('4.3 device B adopts the media position', (listMediaProgress(ownerA, {}, deviceB).value ?? [])[0]?.positionSeconds === 600);
  assert('4.4 device B reports adoption for re-render', bReport.status === 'synced' && bReport.localStateChanged === true);

  // B moves on.
  applyHomePersonalization(ownerA, { focusAreas: ['patterns'], preferredEntry: 'home' }, deviceB, () => '2026-10-17T10:00:00.000Z');
  recordRecentContent(ownerA, { kind: 'symptom', refId: 'fatigue', title: 'Fatigue', tab: 'dictionary' }, deviceB, () => '2026-10-17T10:01:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'why-unwept-grief', mediaType: 'audio', positionSeconds: 900, durationSeconds: 1200 }, deviceB, () => '2026-10-17T10:02:00.000Z');
  await sync(deviceB, state, ownerA);
  assert('4.5 B pushes its newer preferences', state.prefs.get(USER_A)?.focusAreas.join(',') === 'patterns');
  assert('4.6 B pushes its newer media position', (state.media.get(USER_A) ?? []).find((row) => row.mediaId === 'why-unwept-grief')?.positionSeconds === 900);

  // Stale A reconnects.
  const staleReport = await sync(deviceA, state, ownerA);
  assert('4.7 stale A adopts the newer preferences', resolveHomePreferencesOrDefault(ownerA, deviceA).focusAreas.join(',') === 'patterns');
  assert('4.8 stale A adopts the newer media position', (listMediaProgress(ownerA, {}, deviceA).value ?? []).find((row) => row.mediaId === 'why-unwept-grief')?.positionSeconds === 900);
  assert('4.9 stale A never overwrites the newer account media row', staleReport.media?.outcome !== 'pushed-local');
  assert('4.10 no duplicate recent rows after the whole exchange', state.recent.get(USER_A)!.length === 2);
}

// ---------------------------------------------------------------------------
console.log('5. recent-activity privacy switch');
{
  const storage = memoryStorage();
  const state = cloud();
  state.prefs.set(USER_A, prefsRow(['body'], '2026-10-17T10:00:00.000Z'));
  state.recent.set(USER_A, [{ kind: 'symptom', refId: 'fatigue', title: 'Fatigue', tab: 'dictionary', openedAt: '2026-10-17T09:00:00.000Z' }]);
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, storage, () => '2026-10-17T09:30:00.000Z');

  const off = setRecentActivitySync(ownerA, false, storage);
  assert('5.1 disabling persists locally', off.recentActivitySyncEnabled === false && loadSyncSettings(ownerA, storage).recentActivitySyncEnabled === false);
  // Setup completion is not recent activity: the privacy switch must not gate it.
  markSetupCompleted(ownerA, storage, () => '2026-10-17T09:31:00.000Z');

  const report = await sync(storage, state, ownerA);
  assert('5.2 remote recent activity is not pulled while off', (listRecentContent(ownerA, storage).value ?? []).every((entry) => entry.refId !== 'fatigue'));
  assert('5.3 local recent activity is not pushed while off', (state.recent.get(USER_A) ?? []).every((entry) => entry.refId !== 'people-pleaser'));
  assert('5.4 disabling keeps local history', (listRecentContent(ownerA, storage).value ?? []).some((entry) => entry.refId === 'people-pleaser'));
  assert('5.5 preferences still sync while recent sync is off', resolveHomePreferencesOrDefault(ownerA, storage).focusAreas.join(',') === 'body');
  assert('5.5a setup completion still syncs while recent sync is off', state.setup.get(USER_A)?.status === 'completed');
  assert('5.6 the switch itself is device-local, never uploaded', state.prefs.get(USER_A) !== null && !syncSettingsKey(ownerA).includes('remote'));

  setRecentActivitySync(ownerA, true, storage);
  await sync(storage, state, ownerA);
  assert('5.7 re-enabling resumes recent sync', (state.recent.get(USER_A) ?? []).some((entry) => entry.refId === 'people-pleaser'));
}

// ---------------------------------------------------------------------------
console.log('6. ownership and staleness guards');
{
  const storage = memoryStorage();
  const state = cloud();
  applyHomePersonalization(ownerA, { focusAreas: ['body'], preferredEntry: 'home' }, storage, () => '2026-10-17T09:00:00.000Z');

  const mismatch = await syncAccountState({
    userId: USER_B,
    owner: ownerA,
    transport: transportFor(state),
    isCurrent: () => true,
    storage,
  });
  assert('6.1 a mismatched owner is refused', mismatch.status === 'local-only' && state.writtenUserIds.length === 0);

  const stale = await sync(storage, state, ownerA, { isCurrent: () => false });
  assert('6.2 a superseded session does nothing', stale.status === 'abandoned' && state.prefs.size === 0);

  const offline = await sync(storage, { ...cloud(), available: false }, ownerA);
  assert('6.3 an unavailable transport degrades to local-only', offline.status === 'local-only');
}

// ---------------------------------------------------------------------------
console.log('7. clear synced activity');
{
  const storage = memoryStorage();
  const state = cloud();
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, storage, () => '2026-10-17T09:00:00.000Z');
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, storage, () => '2026-10-17T09:01:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'why-unwept-grief', mediaType: 'audio', positionSeconds: 300, durationSeconds: 900 }, storage, () => '2026-10-17T09:02:00.000Z');
  saveJournalEntries([{ id: 'journal-1' } as never], ownerA, storage);
  await sync(storage, state, ownerA);
  // Another account's rows must be untouched by a clear.
  state.recent.set(USER_B, [{ kind: 'symptom', refId: 'fatigue', title: 'Fatigue', tab: 'dictionary', openedAt: '2026-10-17T09:00:00.000Z' }]);
  state.media.set(USER_B, [{ id: 'mp_b', mediaId: 'b-media', mediaType: 'audio', positionSeconds: 10, completed: false, updatedAt: '2026-10-17T09:00:00.000Z', ownerId: USER_B }]);

  const cleared = await clearSyncedActivity({ userId: USER_A, owner: ownerA, transport: transportFor(state), storage, now: () => '2026-10-17T12:00:00.000Z' });
  assert('7.1 clear succeeds', cleared.status === 'cleared', JSON.stringify(cleared));
  assert('7.2 remote recent rows are gone', (state.recent.get(USER_A) ?? []).length === 0);
  assert('7.3 remote media rows are gone', (state.media.get(USER_A) ?? []).length === 0);
  assert('7.4 local Continue state is gone', (listRecentContent(ownerA, storage).value ?? []).length === 0 || listRecentContent(ownerA, storage).status === 'missing');
  assert('7.5 local media progress is gone', (listMediaProgress(ownerA, {}, storage).value ?? []).length === 0 || listMediaProgress(ownerA, {}, storage).status === 'missing');
  assert('7.6 journal entries survive the clear', loadJournalEntries(ownerA, storage).items.length === 1);
  assert('7.7 the other account\\u2019s rows are untouched', (state.recent.get(USER_B) ?? []).length === 1 && (state.media.get(USER_B) ?? []).length === 1);
  assert('7.8 Home preferences are not part of "clear synced activity"', loadHomePreferences(ownerA, storage).status === 'ok');

  // A clear must not immediately re-upload what it just removed.
  const writesBefore = state.recentWrites + state.mediaWrites;
  await sync(storage, state, ownerA);
  assert('7.9 a sync after a clear re-uploads nothing', state.recentWrites + state.mediaWrites === writesBefore);
  assert('7.10 and the account stays empty', (state.recent.get(USER_A) ?? []).length === 0 && (state.media.get(USER_A) ?? []).length === 0);
}

// ---------------------------------------------------------------------------
console.log('8. a clear that cannot reach the account stays pending');
{
  const storage = memoryStorage();
  const state = cloud();
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, storage, () => '2026-10-17T09:01:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'why-unwept-grief', mediaType: 'audio', positionSeconds: 300, durationSeconds: 900 }, storage, () => '2026-10-17T09:02:00.000Z');
  await sync(storage, state, ownerA);

  state.failDeletes = true;
  const cleared = await clearSyncedActivity({ userId: USER_A, owner: ownerA, transport: transportFor(state), storage, now: () => '2026-10-17T12:00:00.000Z' });
  assert('8.1 a failed remote delete is reported, not swallowed', cleared.status === 'pending-remote');
  assert('8.2 local state is still cleared immediately', (listRecentContent(ownerA, storage).value ?? []).length === 0 || listRecentContent(ownerA, storage).status === 'missing');
  assert('8.3 the clear is remembered for a retry', loadSyncSettings(ownerA, storage).pendingRemoteClearAt !== null);

  // Next sync while still failing: nothing is pulled back in.
  const pending = await sync(storage, state, ownerA);
  assert('8.4 the pending clear is reported as outstanding work', pending.hasPendingWork === true);
  assert('8.5 cleared rows are not resurrected while the delete is pending', (listRecentContent(ownerA, storage).value ?? []).length === 0 || listRecentContent(ownerA, storage).status === 'missing');

  // Remote comes back: the delete lands and the sync proceeds.
  state.failDeletes = false;
  const recovered = await sync(storage, state, ownerA);
  assert('8.6 the retried clear lands', (state.recent.get(USER_A) ?? []).length === 0 && (state.media.get(USER_A) ?? []).length === 0);
  assert('8.7 the pending marker is cleared', loadSyncSettings(ownerA, storage).pendingRemoteClearAt === null);
  assert('8.8 the sync completes after the clear', recovered.status === 'synced');
}

// ---------------------------------------------------------------------------
console.log('9. defaults and retry policy');
{
  const storage = memoryStorage();
  assert('9.1 recent-activity sync defaults on for a new account', DEFAULT_SYNC_SETTINGS.recentActivitySyncEnabled === true);
  assert('9.2 settings fall back to the default when storage is empty', loadSyncSettings(ownerA, storage).recentActivitySyncEnabled === true);
  const markPending = markRemoteClearPending(ownerA, '2026-10-17T12:00:00.000Z', storage);
  assert('9.3 a pending clear round-trips', markPending.pendingRemoteClearAt === '2026-10-17T12:00:00.000Z' && loadSyncSettings(ownerA, storage).pendingRemoteClearAt !== null);

  assert('9.4 the first retry is short', nextRetryDelay(0) === 4_000);
  assert('9.5 the second retry backs off', nextRetryDelay(1) === 20_000);
  assert('9.6 retries stop (no infinite loop)', nextRetryDelay(2) === null && nextRetryDelay(99) === null);
  assert('9.7 the attempt budget is small and bounded', SYNC_MAX_ATTEMPTS === 3);
  assert('9.8 a bad attempt index is not treated as retryable', nextRetryDelay(-1) === null && nextRetryDelay(1.5) === null);
}

// ---------------------------------------------------------------------------
console.log('10. completion and start-over propagate');
{
  const storage = memoryStorage();
  const state = cloud();

  // Finish a 900 s item: the completion flag is what other devices must see.
  saveMediaProgress(ownerA, { mediaId: 'long-form', mediaType: 'audio', positionSeconds: 900, durationSeconds: 900 }, storage, () => '2026-10-17T09:00:00.000Z');
  await sync(storage, state, ownerA);
  const completedRow = (state.media.get(USER_A) ?? []).find((row) => row.mediaId === 'long-form');
  assert('10.1 completion propagates as completed', completedRow?.completed === true);
  assert('10.2 the remote position is the full duration', completedRow?.positionSeconds === 900);

  // Start over writes position 0 with a newer timestamp (what the player does).
  saveMediaProgress(ownerA, { mediaId: 'long-form', mediaType: 'audio', positionSeconds: 0, durationSeconds: 900 }, storage, () => '2026-10-17T10:00:00.000Z');
  await sync(storage, state, ownerA);
  const replayRow = (state.media.get(USER_A) ?? []).find((row) => row.mediaId === 'long-form');
  assert('10.3 start over un-completes the remote row', replayRow?.completed === false);
  assert('10.4 start over moves the remote position back to the start', replayRow?.positionSeconds === 0);
  assert('10.5 no duplicate media row is created by a replay', (state.media.get(USER_A) ?? []).filter((row) => row.mediaId === 'long-form').length === 1);
}

// ---------------------------------------------------------------------------
console.log('11. setup completion travels with the account');
{
  const deviceA = memoryStorage();
  const deviceB = memoryStorage();
  const state = cloud();

  const done = markSetupCompleted(ownerA, deviceA, () => '2026-10-17T09:00:00.000Z');
  assert('11.1 local completion is recorded', done.status === 'ok' && isSetupSettled(resolveLocalSetupState(ownerA, deviceA)));
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, deviceA, () => '2026-10-17T09:00:00.000Z');
  assert('11.2 Home still offers nothing after setup', resolveOnboardingOffer(ownerA, deviceA).offer === 'none');

  const aReport = await sync(deviceA, state, ownerA);
  assert('11.3 the account receives setup completion', state.setup.get(USER_A)?.status === 'completed');
  assert('11.4 the uploaded timestamp is the setup timestamp', state.setup.get(USER_A)?.updatedAt === '2026-10-17T09:00:00.000Z');
  assert('11.5 the setup step succeeds', aReport.status === 'synced' && aReport.setup?.outcome === 'pushed-local', JSON.stringify(aReport.setup));

  // ---- Device B: the same account, no local setup record at all ------------
  const bReport = await sync(deviceB, state, ownerA);
  assert('11.6 device B adopts setup completion', resolveLocalSetupState(ownerA, deviceB).status === 'completed');
  assert('11.7 device B never offers first-run setup', resolveOnboardingOffer(ownerA, deviceB).offer === 'none');
  assert('11.8 device B reports the adoption for re-render', bReport.setup?.outcome === 'adopted-remote' && bReport.localStateChanged === true);
  assert('11.9 device B still gets the same personalized Home', resolveHomePreferencesOrDefault(ownerA, deviceB).focusAreas.join(',') === 'relationships');
  assert('11.10 adopting setup uploads nothing back', state.setupWrites === 1);
}

// ---------------------------------------------------------------------------
console.log('12. skipping setup is a decision, not a blank state');
{
  const deviceA = memoryStorage();
  const deviceB = memoryStorage();
  const state = cloud();

  skipOnboarding(ownerA, deviceA);
  markSetupSkipped(ownerA, deviceA, () => '2026-10-17T09:10:00.000Z');
  await sync(deviceA, state, ownerA);
  assert('12.1 a skip reaches the account', state.setup.get(USER_A)?.status === 'skipped');

  await sync(deviceB, state, ownerA);
  assert('12.2 a second device adopts the skip', resolveLocalSetupState(ownerA, deviceB).status === 'skipped');
  assert('12.3 the first-run offer does not reappear on a second device', resolveOnboardingOffer(ownerA, deviceB).offer === 'none');
}

// ---------------------------------------------------------------------------
console.log('13. deferring the gentle offer behaves like a skip across devices');
{
  const deviceA = memoryStorage();
  const deviceB = memoryStorage();
  const state = cloud();

  // A v1 owner who pressed "Not now" has no setup record, only onboarding state.
  deferOnboarding(ownerA, deviceA);
  assert('13.1 a deferral is derived as a settled skip', resolveLocalSetupState(ownerA, deviceA).status === 'skipped');

  const report = await sync(deviceA, state, ownerA);
  assert('13.2 the derived skip is uploaded on first sync', state.setup.get(USER_A)?.status === 'skipped');
  assert('13.3 the first sync reports the push', report.setup?.outcome === 'pushed-local');

  await sync(deviceB, state, ownerA);
  assert('13.4 the second device inherits the deferral', resolveOnboardingOffer(ownerA, deviceB).offer === 'none');
}

// ---------------------------------------------------------------------------
console.log('14. first-sync rules: empty local never erases a settled account');
{
  const deviceB = memoryStorage();
  const state = cloud();
  state.prefs.set(USER_A, prefsRow(['body'], '2026-10-17T10:00:00.000Z'));
  state.setup.set(USER_A, { status: 'completed', completedAt: '2026-10-17T10:00:00.000Z', setupVersion: 1, updatedAt: '2026-10-17T10:00:00.000Z' });

  const report = await sync(deviceB, state, ownerA);
  assert('14.1 an empty device adopts a settled remote setup', resolveLocalSetupState(ownerA, deviceB).status === 'completed');
  assert('14.2 it does not push its "not started" state', state.setup.get(USER_A)?.status === 'completed' && state.setupWrites === 0);
  assert('14.3 the offer is suppressed', resolveOnboardingOffer(ownerA, deviceB).offer === 'none', JSON.stringify(report.setup));

  // A device that finished setup LATER (e.g. offline) pushes its newer record.
  const newerDevice = memoryStorage();
  markSetupCompleted(ownerA, newerDevice, () => '2026-10-17T12:00:00.000Z');
  await sync(newerDevice, state, ownerA);
  assert('14.4 a newer local setup wins over an older remote one', state.setup.get(USER_A)?.updatedAt === '2026-10-17T12:00:00.000Z');

  // A malformed remote record is ignored, never treated as "setup complete".
  const junkDevice = memoryStorage();
  state.setup.set(USER_A, { status: 'completed', updatedAt: 'not-a-date', setupVersion: 1 } as never);
  await sync(junkDevice, state, ownerA);
  assert('14.5 malformed remote setup does not suppress the offer', resolveOnboardingOffer(ownerA, junkDevice).offer !== 'none');
}

// ---------------------------------------------------------------------------
console.log('15. editing or restarting setup never makes a person new');
{
  const device = memoryStorage();
  const state = cloud();
  markSetupCompleted(ownerA, device, () => '2026-10-17T09:00:00.000Z');
  await sync(device, state, ownerA);

  // "Personalize Home again" only writes Home preferences.
  applyHomePersonalization(ownerA, { focusAreas: ['patterns'], preferredEntry: 'journal' }, device, () => '2026-10-17T11:00:00.000Z');
  assert('15.1 changing Home choices keeps setup complete', resolveLocalSetupState(ownerA, device).status === 'completed');
  assert('15.2 the first-run offer stays gone', resolveOnboardingOffer(ownerA, device).offer === 'none');

  // "Start over" in the setup flow is an edit, not a reset to brand-new.
  restartOnboarding(ownerA, device);
  assert('15.3 restarting the flow does not clear setup completion', isSetupSettled(resolveLocalSetupState(ownerA, device)));
  assert('15.4 and does not bring the first-run offer back', resolveOnboardingOffer(ownerA, device).offer === 'none');

  // Profile-level reset is a separate store and cannot touch setup state.
  resetPersonalization(ownerA, device);
  assert('15.5 resetting personalization keeps setup complete', resolveLocalSetupState(ownerA, device).status === 'completed');
}

// ---------------------------------------------------------------------------
console.log('16. account switch isolation');
{
  const state = cloud();
  const deviceA = memoryStorage();
  const deviceB = memoryStorage();

  // A has completed setup; B has never set anything up.
  markSetupCompleted(ownerA, deviceA, () => '2026-10-17T09:00:00.000Z');
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, deviceA, () => '2026-10-17T09:00:00.000Z');
  await sync(deviceA, state, ownerA);

  await sync(deviceB, state, ownerB);
  assert('16.1 B never inherits A\u2019s setup completion', !isSetupSettled(resolveLocalSetupState(ownerB, deviceB)));
  assert('16.2 B is still offered its own setup', resolveOnboardingOffer(ownerB, deviceB).offer !== 'none');
  // B now registers a placeholder preferences row (epoch timestamp, no choices):
  // that is what keeps a later setup-only insert from outranking a real device.
  // It still carries none of A's state.
  assert(
    '16.3 B registers only an empty placeholder row',
    (state.prefs.get(USER_B)?.focusAreas ?? []).length === 0
      && state.prefs.get(USER_B)?.updatedAt === '1970-01-01T00:00:00.000Z'
      && !state.setup.has(USER_B),
  );
  assert('16.4 A\u2019s account state is untouched by B\u2019s sync', state.setup.get(USER_A)?.status === 'completed');

  // The converse: B completes, A was incomplete. B's state must not reach A.
  const deviceB2 = memoryStorage();
  markSetupCompleted(ownerB, deviceB2, () => '2026-10-17T10:00:00.000Z');
  await sync(deviceB2, state, ownerB);
  const deviceA2 = memoryStorage();
  await sync(deviceA2, state, ownerA);
  assert('16.5 A adopts only A\u2019s setup state', resolveLocalSetupState(ownerA, deviceA2).status === 'completed');
  assert('16.6 B\u2019s newer completion never leaks into A', state.setup.get(USER_A)?.updatedAt === '2026-10-17T09:00:00.000Z');
}

// ---------------------------------------------------------------------------
console.log('17. anonymous setup is claimed by the account that signs in');
{
  const storage = memoryStorage();
  const state = cloud();
  const anonymous: StorageOwner = { kind: 'anonymous' };

  markSetupCompleted(anonymous, storage, () => '2026-10-17T08:00:00.000Z');
  applyHomePersonalization(anonymous, { focusAreas: ['relationships'], preferredEntry: 'explore' }, storage, () => '2026-10-17T08:00:00.000Z');

  const report = await sync(storage, state, ownerA);
  assert('17.1 the account inherits anonymous setup completion', state.setup.get(USER_A)?.status === 'completed');
  assert('17.2 it inherits the anonymous Home choices too', (state.prefs.get(USER_A)?.focusAreas ?? []).join(',') === 'relationships');
  assert('17.3 the local hand-off is reported for re-render', report.localStateChanged === true);
  assert('17.4 the local account record is settled', isSetupSettled(resolveLocalSetupState(ownerA, storage)));
  assert('17.5 anonymous copies are not left for the next account', loadSetupState(anonymous, storage).status === 'missing');

  // A different new account on the same browser does not inherit it again.
  await sync(storage, state, ownerB);
  assert('17.6 a second new account starts clean', !state.setup.has(USER_B) && !isSetupSettled(resolveLocalSetupState(ownerB, storage)));
}

// ---------------------------------------------------------------------------
console.log('18. setup write failures stay pending and never create bogus preferences');
{
  const storage = memoryStorage();
  const state = cloud();
  markSetupCompleted(ownerA, storage, () => '2026-10-17T09:00:00.000Z');
  applyHomePersonalization(ownerA, { focusAreas: ['body'], preferredEntry: 'home' }, storage, () => '2026-10-17T09:00:00.000Z');

  state.failSetupWrites = true;
  const failed = await sync(storage, state, ownerA);
  assert('18.1 a failed setup upload is reported, not swallowed', failed.setup?.outcome === 'error');
  assert('18.2 it keeps work pending for a retry', failed.hasPendingWork === true && failed.status === 'partial');

  state.failSetupWrites = false;
  const recovered = await sync(storage, state, ownerA);
  assert('18.3 the retry uploads setup', state.setup.get(USER_A)?.status === 'completed' && recovered.setup?.outcome === 'pushed-local');
  assert('18.4 the retry settles the sync', recovered.status === 'synced');

  // If Home preferences cannot be written, setup must not be written either:
  // an insert from the setup write would create a row whose default preferences
  // then look newer than this device's real choices.
  const gatedStorage = memoryStorage();
  const gated = cloud();
  markSetupCompleted(ownerA, gatedStorage, () => '2026-10-17T09:00:00.000Z');
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, gatedStorage, () => '2026-10-17T09:00:00.000Z');
  gated.throwOnPrefsUpsert = true;
  const blocked = await sync(gatedStorage, gated, ownerA);
  assert('18.5 setup is deferred when preferences did not sync', gated.setup.size === 0 && blocked.setup?.outcome === 'error');
  assert('18.6 the deferral is retried as pending work', blocked.hasPendingWork === true);

  gated.throwOnPrefsUpsert = false;
  const unblocked = await sync(gatedStorage, gated, ownerA);
  assert('18.7 once preferences land, setup follows in the same row', gated.setup.get(USER_A)?.status === 'completed' && gated.prefs.has(USER_A));
  assert('18.8 the deferred concern settles without a duplicate write', unblocked.status === 'synced' && gated.setupWrites === 1);
}

// ---------------------------------------------------------------------------
console.log('19. a clear result cannot become the next account\u2019s status');
{
  assert('19.1 the same account applies its clear result', isSameSyncAccount(USER_A, USER_A) === true);
  assert('19.2 a switched account does not', isSameSyncAccount(USER_A, USER_B) === false);
  assert('19.3 signing out does not apply a late clear result', isSameSyncAccount(USER_A, null) === false);
}

// ---------------------------------------------------------------------------
console.log('20. a failed read writes nothing (the production failure shape)');
{
  const storage = memoryStorage();
  const state = cloud();
  applyHomePersonalization(ownerA, { focusAreas: ['body'], preferredEntry: 'home' }, storage, () => '2026-10-17T09:00:00.000Z');
  markSetupCompleted(ownerA, storage, () => '2026-10-17T09:00:00.000Z');
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, storage, () => '2026-10-17T09:01:00.000Z');
  saveMediaProgress(ownerA, { mediaId: 'why-unwept-grief', mediaType: 'audio', positionSeconds: 300, durationSeconds: 900 }, storage, () => '2026-10-17T09:02:00.000Z');

  // The transport RESOLVES `{ ok: false }` rather than throwing — exactly what
  // supabase-js reports on a 500 or a DNS blip, and what the old fakes could
  // not express.
  state.failReads = true;
  const report = await sync(storage, state, ownerA);

  assert('20.1 every concern reports pending work', report.status === 'partial' && report.hasPendingWork === true);
  assert('20.2 nothing was written to the account', state.writtenUserIds.length === 0);
  assert('20.3 the account still has no rows', state.prefs.size === 0 && state.setup.size === 0 && (state.recent.get(USER_A) ?? []).length === 0 && (state.media.get(USER_A) ?? []).length === 0);
  assert('20.4 local preferences are untouched', resolveHomePreferencesOrDefault(ownerA, storage).focusAreas.join(',') === 'body');
  assert('20.5 the local refresh is not claimed as a change', report.localStateChanged === false);

  // Once the reads work again the same device uploads normally.
  state.failReads = false;
  const recovered = await sync(storage, state, ownerA);
  assert('20.6 recovery uploads what the failure held back', recovered.status === 'synced' && state.prefs.has(USER_A));
}

// ---------------------------------------------------------------------------
console.log('21. a device with no choices cannot look newer than the account');
{
  const deviceB = memoryStorage();
  const state = cloud();
  markSetupSkipped(ownerA, deviceB, () => '2026-10-17T09:00:00.000Z');
  await sync(deviceB, state, ownerA);

  // The row is created for the setup fact, stamped with the documented default
  // (1970) rather than `now()` — otherwise it would outrank every real choice.
  assert('21.1 the placeholder row carries the default timestamp', state.prefs.get(USER_A)?.updatedAt === '1970-01-01T00:00:00.000Z');
  assert('21.2 the setup fact still landed', state.setup.get(USER_A)?.status === 'skipped');

  const deviceA = memoryStorage();
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'home' }, deviceA, () => '2026-10-17T08:00:00.000Z');
  await sync(deviceA, state, ownerA);
  assert('21.3 a real choice from yesterday beats the placeholder', state.prefs.get(USER_A)?.focusAreas.join(',') === 'relationships');

  await sync(deviceB, state, ownerA);
  assert('21.4 the placeholder device adopts the real choice', resolveHomePreferencesOrDefault(ownerA, deviceB).focusAreas.join(',') === 'relationships');
}

// ---------------------------------------------------------------------------
console.log('22. a rejected upload is pending work, not a success');
{
  const storage = memoryStorage();
  const state = cloud();
  recordRecentContent(ownerA, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, storage, () => '2026-10-17T09:01:00.000Z');

  state.failRecentWrites = true;
  const report = await sync(storage, state, ownerA);
  assert('22.1 a rejected recent upload is an error', report.recent?.outcome === 'error');
  assert('22.2 it stays pending for a retry', report.hasPendingWork === true);
  assert('22.3 the row did not land', (state.recent.get(USER_A) ?? []).length === 0);
}

// ---------------------------------------------------------------------------
console.log('23. the master personalization switch is honoured');
{
  const storage = memoryStorage();
  const state = cloud();
  createAndSaveProfile(ownerA, {}, storage);
  updateProfile(ownerA, { preferences: { personalizationEnabled: false } }, storage);
  state.prefs.set(USER_A, prefsRow(['relationships'], '2026-10-17T10:00:00.000Z'));

  const report = await sync(storage, state, ownerA);
  assert('23.1 a remote row does not repopulate local preferences while off', loadHomePreferences(ownerA, storage).status === 'missing');
  assert('23.2 the account row is left alone', state.prefs.get(USER_A)?.focusAreas.join(',') === 'relationships');
  assert('23.3 the concern is reported as kept, not adopted', report.preferences?.outcome === 'kept-local');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
