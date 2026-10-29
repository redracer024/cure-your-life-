/**
 * Cross-device state tests — the documented conflict policy, verified without a
 * network. Uses a fake transport so every branch is deterministic.
 */
import {
  reconcileHomePreferences,
  reconcileMediaProgressSet,
  reconcileRecentContentSet,
  reconcileSetupState,
  syncHomePreferences,
  syncRecentContent,
  syncSetupState,
  pushHomePreferencesIfMissing,
  toRemoteHomePreferences,
  toRemoteSetupState,
  fromRemoteSetupState,
  type CrossDeviceTransport,
  type RemoteHomePreferences,
  type RemoteMediaProgressRow,
  type RemoteRecentContentRow,
  type RemoteSetupState,
} from '../src/lib/sync/crossDeviceState';
import {
  emptySetupState,
  loadSetupState,
  markSetupCompleted,
  markSetupSkipped,
  saveSetupState,
} from '../src/lib/profile/setupState';
import { listRecentContent, recordRecentContent, type RecentContentRecord } from '../src/lib/recent/recentContent';
import { DEFAULT_HOME_PREFERENCES, createHomePreferences } from '../src/lib/profile/homeLayout';
import { applyHomePersonalization, loadHomePreferences, resolveHomePreferencesOrDefault, saveHomePreferences } from '../src/lib/profile/homePreferencesStorage';
import type { MediaProgressRecord } from '../src/lib/media/mediaProgress';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

function memoryStorage(): StorageLike & { keys(): string[] } {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => { map.set(key, value); },
    removeItem: (key) => { map.delete(key); },
    keys: () => [...map.keys()],
  };
}

const owner: StorageOwner = { kind: 'user', userId: 'cross-device-owner' };
const LOCAL = (focusAreas: never[], preferredEntry: string, updatedAt: string) => createHomePreferences(
  { focusAreas, preferredEntry: preferredEntry as never },
  () => updatedAt,
);

function fakeTransport(config: {
  available?: boolean;
  remotePrefs?: unknown;
  remoteMedia?: unknown[];
  remoteRecent?: unknown[];
  remoteSetup?: unknown;
  /** Throws instead of resolving — the shape the fakes originally used. */
  throwOnFetch?: boolean;
  /**
   * Resolves `{ ok: false }` instead of throwing. This is what the production
   * transport does on a failed request, and it is why the old policies could
   * mistake a failure for an empty account.
   */
  failReads?: boolean;
  failWrites?: boolean;
} = {}): CrossDeviceTransport & {
  pushes: unknown[];
  setupPushes: RemoteSetupState[];
  recentPushes: RemoteRecentContentRow[];
} {
  const pushes: unknown[] = [];
  const setupPushes: RemoteSetupState[] = [];
  const recentPushes: RemoteRecentContentRow[] = [];
  const read = <T,>(value: T): { ok: true; data: T } | { ok: false } => (
    config.failReads ? { ok: false } : { ok: true, data: value }
  );
  return {
    pushes,
    setupPushes,
    recentPushes,
    isAvailable: () => config.available ?? true,
    fetchHomePreferences: async () => {
      if (config.throwOnFetch) throw new Error('network down');
      return read((config.remotePrefs ?? null) as never);
    },
    upsertHomePreferences: async (_userId, value) => { pushes.push(value); return !config.failWrites; },
    fetchSetupState: async () => {
      if (config.throwOnFetch) throw new Error('network down');
      return read((config.remoteSetup ?? null) as never);
    },
    upsertSetupState: async (_userId, value) => { setupPushes.push(value); return !config.failWrites; },
    fetchMediaProgress: async () => read((config.remoteMedia ?? []) as never),
    upsertMediaProgress: async () => !config.failWrites,
    fetchRecentContent: async () => read((config.remoteRecent ?? []) as never),
    upsertRecentContent: async (_userId, value) => { recentPushes.push(value); return !config.failWrites; },
    deleteRecentContent: async () => !config.failWrites,
    deleteMediaProgress: async () => !config.failWrites,
  };
}

// ---------------------------------------------------------------------------
console.log('1. local-only baseline');
{
  const storage = memoryStorage();
  assert('1.1 no stored preferences → documented default', resolveHomePreferencesOrDefault(owner, storage).focusAreas.length === 0);
  const saved = applyHomePersonalization(owner, { focusAreas: ['relationships'], preferredEntry: 'explore' }, storage, () => '2026-10-16T09:00:00.000Z');
  assert('1.2 personalization saves locally', saved.status === 'ok');
  const loaded = loadHomePreferences(owner, storage);
  assert('1.3 it reads back', loaded.status === 'ok' && loaded.value.focusAreas.join(',') === 'relationships');
  const other = loadHomePreferences({ kind: 'user', userId: 'other-person' }, storage);
  assert('1.4 another owner cannot read it', other.status === 'missing');
}

// ---------------------------------------------------------------------------
console.log('2. Home preferences conflict policy');
{
  const local = LOCAL(['body'] as never[], 'home', '2026-10-16T10:00:00.000Z');
  const newerRemote = { focusAreas: ['relationships'], preferredEntry: 'journal', preferencesVersion: 1, updatedAt: '2026-10-16T11:00:00.000Z' };
  const staleRemote = { focusAreas: ['patterns'], preferredEntry: 'explore', preferencesVersion: 1, updatedAt: '2026-10-16T09:00:00.000Z' };
  const tieRemote = { focusAreas: ['patterns'], preferredEntry: 'explore', preferencesVersion: 1, updatedAt: '2026-10-16T10:00:00.000Z' };

  const newer = reconcileHomePreferences(local, newerRemote);
  assert('2.1 a newer remote is adopted', newer.outcome === 'adopted-remote' && newer.preferences.focusAreas.join(',') === 'relationships');
  assert('2.2 adoption reports a local change', newer.localStorageChanged === true);
  assert('2.3 adoption does not push back', newer.shouldPush === false);

  const stale = reconcileHomePreferences(local, staleRemote);
  assert('2.4 a stale remote never overwrites newer local', stale.outcome === 'kept-local' && stale.preferences.focusAreas.join(',') === 'body');
  assert('2.5 a newer local is pushable', stale.shouldPush === true);

  const tie = reconcileHomePreferences(local, tieRemote);
  assert('2.6 a tie keeps local', tie.preferences.focusAreas.join(',') === 'body' && tie.shouldPush === false);

  const none = reconcileHomePreferences(local, null);
  assert('2.7 no remote row → local kept, nothing pushed', none.outcome === 'no-remote' && none.preferences.focusAreas.join(',') === 'body');

  const malformed = reconcileHomePreferences(local, { focusAreas: 'nope', updatedAt: 'x' });
  assert('2.8 malformed remote → local kept', malformed.outcome === 'no-remote' && malformed.preferences.focusAreas.join(',') === 'body');

  // The master switch is local-only: a remote row never turns it back on.
  const disabled = reconcileHomePreferences(local, newerRemote, { personalizationEnabled: false });
  assert('2.9 personalization off ignores the remote row', disabled.outcome === 'kept-local' && disabled.shouldPush === false);

  const noLocal = reconcileHomePreferences(null, newerRemote);
  assert('2.10 no local record → remote adopted', noLocal.outcome === 'adopted-remote');
  assert('2.11 default with no local and no remote', reconcileHomePreferences(null, null).preferences.updatedAt === DEFAULT_HOME_PREFERENCES.updatedAt);
}

// ---------------------------------------------------------------------------
console.log('3. media progress set reconciliation');
{
  const row = (mediaId: string, positionSeconds: number, updatedAt: string): MediaProgressRecord => ({
    id: `mp_${mediaId.replace(/-/g, '')}`, mediaId, mediaType: 'lesson', positionSeconds,
    durationSeconds: 1080, completed: false, updatedAt, ownerId: 'remote-namespace',
  });
  const local = [row('lesson-a', 300, '2026-10-16T10:00:00.000Z')];
  const set = reconcileMediaProgressSet(local, [
    row('lesson-a', 100, '2026-10-16T09:00:00.000Z'),   // stale — must not win
    row('lesson-b', 500, '2026-10-16T11:00:00.000Z'),   // new item from another device
  ]);
  assert('3.1 stale remote row does not overwrite local', set.records.find((entry) => entry.mediaId === 'lesson-a')!.positionSeconds === 300);
  assert('3.2 a new remote row is adopted', set.records.find((entry) => entry.mediaId === 'lesson-b')!.positionSeconds === 500);
  assert('3.3 only the genuinely newer local record is pushed', set.shouldPush.length === 1 && set.shouldPush[0].mediaId === 'lesson-a');
  assert('3.4 adopted list names the remote record', set.adoptedFromRemote.length === 1 && set.adoptedFromRemote[0].mediaId === 'lesson-b');
  assert('3.5 malformed remote rows are ignored', reconcileMediaProgressSet(local, [{ mediaId: 'x' }, null, 42]).records.length === 1);
}

// ---------------------------------------------------------------------------
console.log('4. orchestration over the injected transport');
{
  const storage = memoryStorage();
  applyHomePersonalization(owner, { focusAreas: ['body'], preferredEntry: 'home' }, storage, () => '2026-10-16T10:00:00.000Z');
  const transport = fakeTransport({ remotePrefs: { focusAreas: ['patterns'], preferredEntry: 'explore', preferencesVersion: 1, updatedAt: '2026-10-16T11:00:00.000Z' } });

  const report = await syncHomePreferences({
    userId: 'cross-device-owner',
    local: resolveHomePreferencesOrDefault(owner, storage),
    personalizationEnabled: true,
    transport,
    persistLocal: (next) => { saveHomePreferences(owner, next, storage); },
  });
  assert('4.1 remote wins over older local', report.outcome === 'adopted-remote');
  assert('4.2 adopted value was persisted locally', loadHomePreferences(owner, storage).status === 'ok' && loadHomePreferences(owner, storage).value!.focusAreas.join(',') === 'patterns');
  assert('4.3 nothing was pushed when adopting', transport.pushes.length === 0);

  // A newer local pushes once.
  applyHomePersonalization(owner, { focusAreas: ['relationships'], preferredEntry: 'journal' }, storage, () => '2026-10-16T12:00:00.000Z');
  const pushReport = await syncHomePreferences({
    userId: 'cross-device-owner',
    local: resolveHomePreferencesOrDefault(owner, storage),
    personalizationEnabled: true,
    transport,
    persistLocal: () => { /* already current */ },
  });
  assert('4.4 a newer local is pushed', pushReport.outcome === 'pushed-local' && transport.pushes.length === 1);

  // Transport failure is reported, never thrown.
  const failing = await syncHomePreferences({
    userId: 'cross-device-owner',
    local: resolveHomePreferencesOrDefault(owner, storage),
    personalizationEnabled: true,
    transport: fakeTransport({ throwOnFetch: true }),
    persistLocal: () => { /* no-op */ },
  });
  assert('4.5 a transport failure degrades to local, no throw', failing.outcome === 'error' && failing.localStorageChanged === false);

  // Unavailable transport (Supabase not configured) is a normal state.
  const offline = await syncHomePreferences({
    userId: 'cross-device-owner',
    local: resolveHomePreferencesOrDefault(owner, storage),
    personalizationEnabled: true,
    transport: fakeTransport({ available: false }),
    persistLocal: () => { /* no-op */ },
  });
  assert('4.6 unconfigured transport is a documented no-op', offline.outcome === 'no-remote');

  // Anonymous → account migration: a local setup is uploaded on first sign-in.
  const anonStorage = memoryStorage();
  const anon: StorageOwner = { kind: 'anonymous' };
  applyHomePersonalization(anon, { focusAreas: ['patterns'], preferredEntry: 'explore' }, anonStorage, () => '2026-10-16T08:00:00.000Z');
  const anonTransport = fakeTransport({ remotePrefs: null });
  const migrated = await pushHomePreferencesIfMissing({
    userId: 'cross-device-owner',
    local: resolveHomePreferencesOrDefault(anon, anonStorage),
    personalizationEnabled: true,
    transport: anonTransport,
    persistLocal: () => { /* anonymous record is kept */ },
  });
  assert('4.7 anonymous local setup is uploaded on first sign-in', migrated.outcome === 'pushed-local' && anonTransport.pushes.length === 1);
  assert('4.8 the uploaded payload carries the anonymous selections', JSON.stringify(anonTransport.pushes[0]).includes('patterns'));
  // A device with no choices still registers the row, stamped with the
  // documented default (1970). Otherwise a later setup-only INSERT would carry
  // `updated_at = now()` and make default preferences look newer than the real
  // choices of the person's other device.
  const emptyTransport = fakeTransport({ remotePrefs: null });
  const emptyReport = await pushHomePreferencesIfMissing({
    userId: 'cross-device-owner', local: null, personalizationEnabled: true, transport: emptyTransport, persistLocal: () => { /* no-op */ },
  });
  assert('4.9 an empty device still registers the account row', emptyReport.outcome === 'pushed-local' && emptyTransport.pushes.length === 1);
  assert('4.9a that row can never beat a real device', (emptyTransport.pushes[0] as RemoteHomePreferences).updatedAt === DEFAULT_HOME_PREFERENCES.updatedAt);

  const payload = toRemoteHomePreferences(LOCAL(['body'] as never[], 'home', '2026-10-16T10:00:00.000Z'));
  assert('4.10 the remote payload shape is the documented one', payload.focusAreas.join(',') === 'body' && payload.preferredEntry === 'home' && payload.preferencesVersion === 1);
}

// ---------------------------------------------------------------------------
console.log('5. recent content conflict policy');
{
  const localRecord = (kind: RecentContentRecord['kind'], refId: string, openedAt: string, title = 'Item'): RecentContentRecord => ({
    id: `rc_${kind}`, kind, refId, title, tab: 'explore', openedAt, ownerId: ownerKey,
  });
  const ownerKey = 'local-namespace';
  const remoteRow = (kind: string, refId: string, openedAt: string, extra: Record<string, unknown> = {}) => ({
    kind, refId, title: 'Remote title', tab: 'explore', openedAt, ...extra,
  });

  const local = [localRecord('pattern', 'people-pleaser', '2026-10-16T10:00:00.000Z')];
  const set = reconcileRecentContentSet(local, [
    remoteRow('pattern', 'people-pleaser', '2026-10-16T09:00:00.000Z'),
    remoteRow('symptom', 'fatigue', '2026-10-16T11:00:00.000Z'),
  ], ownerKey);
  assert('5.1 identical item on another device is deduped, not duplicated', set.records.filter((entry) => entry.refId === 'people-pleaser').length === 1);
  assert('5.2 stale remote row does not overwrite local', set.records.find((entry) => entry.refId === 'people-pleaser')!.openedAt === '2026-10-16T10:00:00.000Z');
  assert('5.3 an item only the account has is adopted', set.records.some((entry) => entry.refId === 'fatigue'));
  assert('5.4 merged list is newest-first', set.records[0].refId === 'fatigue');
  assert('5.5 a newer local item is pushable', set.shouldPush.length === 1 && set.shouldPush[0].refId === 'people-pleaser');
  assert('5.6 adopted records carry this device\u2019s owner namespace', set.records.every((entry) => entry.ownerId === ownerKey));
  assert('5.7 adopted local ids are valid local ids', set.records.every((entry) => /^rc_[a-zA-Z0-9_-]{4,80}$/.test(entry.id)));

  const tie = reconcileRecentContentSet(local, [remoteRow('pattern', 'people-pleaser', '2026-10-16T10:00:00.000Z')], ownerKey);
  assert('5.8 a tie keeps local', tie.records[0].openedAt === '2026-10-16T10:00:00.000Z' && tie.shouldPush.length === 0);

  const junk = reconcileRecentContentSet(local, [{ kind: 'nope', refId: 'x' }, null, 7, { kind: 'pattern' }], ownerKey);
  assert('5.9 malformed remote rows are ignored', junk.records.length === 1);

  // The cap is honoured so a bloated remote store cannot grow Home.
  const many = Array.from({ length: 20 }, (_, index) => remoteRow('guide', `guide-${index}`, `2026-10-16T${String(10 + index).padStart(2, '0')}:00:00.000Z`));
  assert('5.10 the merged list is capped', reconcileRecentContentSet([], many, ownerKey).records.length <= 12);
}

// ---------------------------------------------------------------------------
console.log('6. two devices sharing one account');
{
  // One fake "cloud" with real upsert semantics: recent rows keyed by
  // (kind, refId), media rows by mediaId. This is what makes replay testable.
  const cloud = {
    prefs: null as RemoteHomePreferences | null,
    setup: null as RemoteSetupState | null,
    recent: new Map<string, RemoteRecentContentRow>(),
    media: new Map<string, RemoteMediaProgressRow>(),
  };
  let recentWrites = 0;

  const transport = (): CrossDeviceTransport => ({
    isAvailable: () => true,
    fetchHomePreferences: async () => ({ ok: true, data: cloud.prefs }),
    upsertHomePreferences: async (_userId, value) => { cloud.prefs = value; return true; },
    fetchSetupState: async () => ({ ok: true, data: cloud.setup }),
    upsertSetupState: async (_userId, value) => { cloud.setup = value; return true; },
    fetchMediaProgress: async () => ({ ok: true, data: [...cloud.media.values()] }),
    upsertMediaProgress: async (_userId, row) => { cloud.media.set(row.mediaId, row); return true; },
    fetchRecentContent: async () => ({ ok: true, data: [...cloud.recent.values()].sort((a, b) => b.openedAt.localeCompare(a.openedAt)) }),
    upsertRecentContent: async (_userId, row) => {
      recentWrites++;
      const key = `${row.kind}\u0000${row.refId}`;
      const existing = cloud.recent.get(key);
      if (!existing || Date.parse(row.openedAt) >= Date.parse(existing.openedAt)) cloud.recent.set(key, row);
      return true;
    },
    deleteRecentContent: async () => { cloud.recent.clear(); return true; },
    deleteMediaProgress: async () => { cloud.media.clear(); return true; },
  });

  const deviceA = memoryStorage();
  const deviceB = memoryStorage();
  const deviceAOwner: StorageOwner = { kind: 'user', userId: 'shared-account' };
  const deviceBOwner: StorageOwner = { kind: 'user', userId: 'shared-account' };
  const ownerKeyA = 'ns-a';
  const ownerKeyB = 'ns-b';

  // Device A opens a pattern and syncs.
  recordRecentContent(deviceAOwner, { kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser', tab: 'explore' }, deviceA, () => '2026-10-16T10:00:00.000Z');
  const firstSync = await syncRecentContent({
    userId: 'shared-account',
    local: listRecentContent(deviceAOwner, deviceA).value!,
    ownerId: ownerKeyA,
    transport: transport(),
    persistLocal: () => { /* nothing to adopt yet */ },
  });
  assert('6.1 device A uploads its recent item', firstSync.outcome === 'pushed-local' && cloud.recent.size === 1);

  // Replaying the same sync must not duplicate the row.
  await syncRecentContent({
    userId: 'shared-account',
    local: listRecentContent(deviceAOwner, deviceA).value!,
    ownerId: ownerKeyA,
    transport: transport(),
    persistLocal: () => { /* no-op */ },
  });
  assert('6.2 replaying the sync does not duplicate the row', cloud.recent.size === 1);

  // Device B (fresh) pulls and sees it.
  const adopted: RecentContentRecord[][] = [];
  const bSync = await syncRecentContent({
    userId: 'shared-account',
    local: [],
    ownerId: ownerKeyB,
    transport: transport(),
    persistLocal: (records) => { adopted.push(records); },
  });
  assert('6.3 device B adopts the item from the account', bSync.outcome === 'adopted-remote' && adopted[0][0].refId === 'people-pleaser');
  assert('6.4 adopted records belong to device B\u2019s namespace', adopted[0][0].ownerId === ownerKeyB);

  // Device B opens a different item later; only that one is pushed.
  recordRecentContent(deviceBOwner, { kind: 'symptom', refId: 'fatigue', title: 'Fatigue', tab: 'explore' }, deviceB, () => '2026-10-16T11:00:00.000Z');
  const bPush = await syncRecentContent({
    userId: 'shared-account',
    local: listRecentContent(deviceBOwner, deviceB).value!,
    ownerId: ownerKeyB,
    transport: transport(),
    persistLocal: () => { /* no-op */ },
  });
  assert('6.5 device B pushes only what it is ahead on', bPush.outcome === 'pushed-local' && cloud.recent.size === 2);

  // A stale device reconnecting cannot resurrect an old item over a newer one.
  recordRecentContent(deviceAOwner, { kind: 'symptom', refId: 'fatigue', title: 'Fatigue', tab: 'explore' }, deviceA, () => '2026-10-16T09:00:00.000Z');
  await syncRecentContent({
    userId: 'shared-account',
    local: listRecentContent(deviceAOwner, deviceA).value!,
    ownerId: ownerKeyA,
    transport: transport(),
    persistLocal: (records) => { adopted.push(records); },
  });
  assert('6.6 a stale reconnect does not overwrite the newer row', cloud.recent.get('symptom\u0000fatigue')!.openedAt === '2026-10-16T11:00:00.000Z');
  assert('6.7 the stale device repairs itself from the account', adopted[adopted.length - 1].find((entry) => entry.refId === 'fatigue')!.openedAt === '2026-10-16T11:00:00.000Z');
  assert('6.8 writes stayed bounded (no retry storm)', recentWrites <= 6);

  // Media progress across the same two devices.
  await syncRecentContent({ userId: 'shared-account', local: [], ownerId: ownerKeyB, transport: transport(), persistLocal: () => { /* no-op */ } });
  const sharedMedia: RemoteMediaProgressRow = {
    id: 'mp_lessona', mediaId: 'lesson-a', mediaType: 'lesson', positionSeconds: 300,
    durationSeconds: 600, completed: false, updatedAt: '2026-10-16T10:00:00.000Z', ownerId: 'shared-account',
  };
  const cloudTransport = transport();
  await cloudTransport.upsertMediaProgress('shared-account', sharedMedia);
  const mediaRead = await cloudTransport.fetchMediaProgress('shared-account');
  assert('6.9 the media read succeeds', mediaRead.ok === true);
  const mediaSet = reconcileMediaProgressSet([], mediaRead.ok ? mediaRead.data : []);
  assert('6.9a media progress written by one device is readable by the other', mediaSet.records.length === 1 && mediaSet.records[0].positionSeconds === 300);
}

// ---------------------------------------------------------------------------
console.log('7. setup completion conflict policy');
{
  const settled = (status: 'completed' | 'skipped', updatedAt: string) => ({
    schemaVersion: 1 as const, version: 1, status, ...(status === 'completed' ? { completedAt: updatedAt } : { skippedAt: updatedAt }), updatedAt,
  });
  const remote = (status: 'completed' | 'skipped', updatedAt: string): RemoteSetupState => ({
    status, ...(status === 'completed' ? { completedAt: updatedAt } : { skippedAt: updatedAt }), setupVersion: 1, updatedAt,
  });

  const empty = emptySetupState(() => '2026-10-16T09:00:00.000Z');
  assert('7.1 nothing anywhere stays not-started with nothing to push', reconcileSetupState(null, null).state.status === 'not-started' && reconcileSetupState(null, null).shouldPush === false);
  assert('7.2 an unsettled local is never uploaded', reconcileSetupState(empty, null).shouldPush === false);

  const firstUpload = reconcileSetupState(settled('completed', '2026-10-16T10:00:00.000Z'), null);
  assert('7.3 a local completion is uploaded on first sync', firstUpload.shouldPush === true && firstUpload.outcome === 'no-remote');

  const adopted = reconcileSetupState(null, remote('completed', '2026-10-16T10:00:00.000Z'));
  assert('7.4 a fresh device adopts a settled account', adopted.outcome === 'adopted-remote' && adopted.state.status === 'completed');
  assert('7.5 adoption reports a local change', adopted.localStorageChanged === true && adopted.shouldPush === false);

  const emptyLocalBeatsNothing = reconcileSetupState(empty, remote('skipped', '2026-10-16T08:00:00.000Z'));
  assert('7.6 an empty local never erases a settled account, however old', emptyLocalBeatsNothing.outcome === 'adopted-remote' && emptyLocalBeatsNothing.state.status === 'skipped');

  const newerLocal = reconcileSetupState(settled('completed', '2026-10-16T12:00:00.000Z'), remote('skipped', '2026-10-16T11:00:00.000Z'));
  assert('7.7 a newer settled local wins and pushes', newerLocal.outcome === 'kept-local' && newerLocal.shouldPush === true && newerLocal.state.status === 'completed');

  const newerRemote = reconcileSetupState(settled('skipped', '2026-10-16T10:00:00.000Z'), remote('completed', '2026-10-16T11:00:00.000Z'));
  assert('7.8 a newer settled remote wins and is adopted', newerRemote.outcome === 'adopted-remote' && newerRemote.state.status === 'completed' && newerRemote.shouldPush === false);

  const tie = reconcileSetupState(settled('completed', '2026-10-16T10:00:00.000Z'), remote('completed', '2026-10-16T10:00:00.000Z'));
  assert('7.9 a tie keeps local and pushes nothing', tie.outcome === 'kept-local' && tie.shouldPush === false);

  const malformed = reconcileSetupState(settled('completed', '2026-10-16T10:00:00.000Z'), { status: 'completed', updatedAt: 'yesterday' });
  assert('7.10 a malformed remote is ignored, never adopted', malformed.outcome === 'no-remote' && malformed.shouldPush === true);

  const notStartedRemote = reconcileSetupState(settled('completed', '2026-10-16T10:00:00.000Z'), { status: 'not-started', updatedAt: '2026-10-16T10:00:00.000Z' });
  assert('7.11 a remote "not-started" is treated as nothing known', notStartedRemote.outcome === 'no-remote' && notStartedRemote.shouldPush === true);

  const payload = toRemoteSetupState(settled('skipped', '2026-10-16T10:00:00.000Z'));
  assert('7.12 the remote payload is minimal and versioned', payload?.status === 'skipped' && payload.setupVersion === 1 && payload.updatedAt === '2026-10-16T10:00:00.000Z');
  assert('7.13 an unsettled record has no remote payload', toRemoteSetupState(empty) === null);
  assert('7.14 a remote record round-trips', fromRemoteSetupState(remote('completed', '2026-10-16T10:00:00.000Z')).status === 'completed');

  // Orchestration.
  const storage = memoryStorage();
  markSetupCompleted(owner, storage, () => '2026-10-16T10:00:00.000Z');
  const pushTransport = fakeTransport();
  const pushReport = await syncSetupState({
    userId: 'cross-device-owner',
    local: loadSetupState(owner, storage).value,
    transport: pushTransport,
    persistLocal: (next) => { saveSetupState(owner, next, storage); },
  });
  assert('7.15 an empty account receives this device\u2019s completion', pushReport.outcome === 'pushed-local' && pushTransport.setupPushes.length === 1);

  const adoptStorage = memoryStorage();
  const adoptReport = await syncSetupState({
    userId: 'cross-device-owner',
    local: null,
    transport: fakeTransport({ remoteSetup: remote('skipped', '2026-10-16T11:00:00.000Z') }),
    persistLocal: (next) => { saveSetupState(owner, next, adoptStorage); },
  });
  assert('7.16 adopting a remote skip persists it locally', adoptReport.outcome === 'adopted-remote' && loadSetupState(owner, adoptStorage).status === 'ok' && loadSetupState(owner, adoptStorage).value!.status === 'skipped');

  const failing = await syncSetupState({
    userId: 'cross-device-owner',
    local: loadSetupState(owner, storage).value,
    transport: fakeTransport({ throwOnFetch: true }),
    persistLocal: () => { /* no-op */ },
  });
  assert('7.17 a transport failure degrades to local, never throws', failing.outcome === 'error' && failing.localStorageChanged === false);

  const staleStore = memoryStorage();
  markSetupSkipped(owner, staleStore, () => '2026-10-16T12:00:00.000Z');
  const staleTransport = fakeTransport();
  const stale = await syncSetupState({
    userId: 'cross-device-owner',
    local: loadSetupState(owner, staleStore).value,
    transport: staleTransport,
    persistLocal: () => { /* guarded by the engine */ },
    isCurrent: () => false,
  });
  assert('7.18 a superseded session pushes nothing', stale.outcome === 'error' && staleTransport.setupPushes.length === 0);
}

// ---------------------------------------------------------------------------
console.log('8. a failed read is not an empty account');
{
  const storage = memoryStorage();
  applyHomePersonalization(owner, { focusAreas: ['body'], preferredEntry: 'home' }, storage, () => '2026-10-16T10:00:00.000Z');
  const localPreferences = resolveHomePreferencesOrDefault(owner, storage);

  // Home preferences: a failed read used to look like `no-remote`, which the
  // first-sync rule answered by uploading this device's older copy.
  const failingPrefs = fakeTransport({ failReads: true });
  const prefsReport = await syncHomePreferences({
    userId: 'cross-device-owner',
    local: localPreferences,
    personalizationEnabled: true,
    transport: failingPrefs,
    persistLocal: () => { throw new Error('a failed read must not persist'); },
  });
  assert('8.1 a failed preferences read is an error, not "no remote"', prefsReport.outcome === 'error');
  assert('8.2 it uploads nothing over the account', failingPrefs.pushes.length === 0);
  assert('8.3 it changes no local state', prefsReport.localStorageChanged === false);

  // The helper is the path that actually forced the overwrite.
  const failingHelper = fakeTransport({ failReads: true });
  const helperReport = await pushHomePreferencesIfMissing({
    userId: 'cross-device-owner',
    local: localPreferences,
    personalizationEnabled: true,
    transport: failingHelper,
    persistLocal: () => { throw new Error('a failed read must not persist'); },
  });
  assert('8.4 the first-sync helper refuses to push when the read failed', helperReport.outcome === 'error' && failingHelper.pushes.length === 0);

  // Setup: an empty remote used to mean "this device is ahead, upload it".
  const setupStorage = memoryStorage();
  markSetupCompleted(owner, setupStorage, () => '2026-10-16T10:00:00.000Z');
  const failingSetup = fakeTransport({ failReads: true });
  const setupReport = await syncSetupState({
    userId: 'cross-device-owner',
    local: loadSetupState(owner, setupStorage).value,
    transport: failingSetup,
    persistLocal: () => { throw new Error('a failed read must not persist'); },
  });
  assert('8.5 a failed setup read does not upload this device\u2019s completion', setupReport.outcome === 'error' && failingSetup.setupPushes.length === 0);

  // Recent: an empty list used to mark every local item as unknown to the account.
  const localRecent: RecentContentRecord = {
    id: 'rc_pattern', kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser',
    tab: 'explore', openedAt: '2026-10-16T10:00:00.000Z', ownerId: 'local-namespace',
  };
  const failingRecent = fakeTransport({ failReads: true });
  const recentReport = await syncRecentContent({
    userId: 'cross-device-owner',
    local: [localRecent],
    ownerId: 'local-namespace',
    transport: failingRecent,
    persistLocal: () => { throw new Error('a failed read must not persist'); },
  });
  assert('8.6 a failed recent read does not re-upload the list', recentReport.outcome === 'error' && failingRecent.recentPushes.length === 0);

  // Writes: an upsert that reports failure is pending work, not a success.
  const failingWrite = fakeTransport({ remotePrefs: null, failWrites: true });
  const writeReport = await pushHomePreferencesIfMissing({
    userId: 'cross-device-owner',
    local: localPreferences,
    personalizationEnabled: true,
    transport: failingWrite,
    persistLocal: () => { /* no-op */ },
  });
  assert('8.7 a rejected preferences write is an error', writeReport.outcome === 'error');
  assert('8.8 it still reports the attempt rather than pretending', failingWrite.pushes.length === 1);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
