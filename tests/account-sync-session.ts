/**
 * Provider-lifecycle race coverage — the generation invariant, forced.
 *
 * The React provider owns WHEN a session exists. `createSyncSession` owns the
 * invariant: only the currently active session may apply a result, change sync
 * status, write to storage, or schedule a retry.
 *
 * Every variant below uses a deferred promise (no sleeps) so the ordering is
 * exact:
 *
 *   A. sign-out while a request is in flight
 *   B. account A → account B while A is in flight
 *   C. attempt 1 delayed, attempt 2 completes first
 *   D. provider unmount while a request is pending
 *   E. a scheduled retry is invalidated by a switch
 *   F. a stale FAILURE (not a stale success) cannot touch the new account
 *
 * `flush()` yields the microtask queue so an ignored continuation would have
 * run before the assertion — a stale response that applied anything would be
 * caught, not hidden.
 */
import { createSyncSession, type SyncSessionStatus } from '../src/lib/sync/accountSyncSession';
import { nextRetryDelay } from '../src/lib/sync/accountSync';
import type {
  CrossDeviceTransport,
  RemoteHomePreferences,
  RemoteMediaProgressRow,
  RemoteRead,
  RemoteRecentContentRow,
  RemoteSetupState,
} from '../src/lib/sync/crossDeviceState';
import { markSetupCompleted } from '../src/lib/profile/setupState';
import { applyHomePersonalization } from '../src/lib/profile/homePreferencesStorage';
import { DEFAULT_SYNC_SETTINGS } from '../src/lib/sync/syncSettings';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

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

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
  settled: boolean;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  const handle: Deferred<T> = {
    promise,
    settled: false,
    resolve: (value) => { handle.settled = true; resolve(value); },
    reject: (reason) => { handle.settled = true; reject(reason); },
  };
  return handle;
}

/** Yields one macrotask so every pending continuation has had its chance. */
async function flush(): Promise<void> {
  await new Promise<void>((resolve) => { setTimeout(resolve, 0); });
}

interface Harness {
  transport: CrossDeviceTransport;
  writes: string[];
  setupAttempts: number;
  prefsFetches: number;
  resolvePrefs: (value: RemoteHomePreferences | null) => void;
  rejectPrefs: (reason: unknown) => void;
  prefsPending: Deferred<RemoteRead<RemoteHomePreferences | null>>;
}

function harness(options: {
  prefetch?: () => Promise<RemoteHomePreferences | null>;
  setup?: RemoteSetupState | null;
  failSetupWrite?: boolean;
  /** Throws from the media read — a transport failing outside its own guards. */
  throwOnMediaRead?: boolean;
} = {}): Harness {
  const writes: string[] = [];
  const prefsPending = deferred<RemoteRead<RemoteHomePreferences | null>>();
  const state: Harness = {
    transport: null as unknown as CrossDeviceTransport,
    writes,
    setupAttempts: 0,
    prefsFetches: 0,
    resolvePrefs: (value) => prefsPending.resolve({ ok: true, data: value }),
    rejectPrefs: prefsPending.reject,
    prefsPending,
  };
  state.transport = {
    isAvailable: () => true,
    fetchHomePreferences: async (userId: string) => {
      state.prefsFetches++;
      void userId;
      if (options.prefetch) return { ok: true, data: await options.prefetch() };
      return prefsPending.promise;
    },
    upsertHomePreferences: async (userId) => { writes.push(userId); return true; },
    fetchSetupState: async () => ({ ok: true, data: options.setup ?? null }),
    upsertSetupState: async (userId) => {
      state.setupAttempts++;
      if (options.failSetupWrite) return false;
      writes.push(userId);
      return true;
    },
    fetchMediaProgress: async () => {
      if (options.throwOnMediaRead) throw new Error('network down');
      return { ok: true, data: [] as RemoteMediaProgressRow[] };
    },
    upsertMediaProgress: async (userId) => { writes.push(userId); return true; },
    fetchRecentContent: async () => ({ ok: true, data: [] as RemoteRecentContentRow[] }),
    upsertRecentContent: async (userId) => { writes.push(userId); return true; },
    deleteRecentContent: async () => true,
    deleteMediaProgress: async () => true,
  };
  return state;
}

const USER_A = 'user-aaaa-1111';
const USER_B = 'user-bbbb-2222';
const ownerA: StorageOwner = { kind: 'user', userId: USER_A };
const ownerB: StorageOwner = { kind: 'user', userId: USER_B };

function seedA(storage: StorageLike): void {
  applyHomePersonalization(ownerA, { focusAreas: ['relationships'], preferredEntry: 'explore' }, storage, () => '2026-10-17T09:00:00.000Z');
  markSetupCompleted(ownerA, storage, () => '2026-10-17T09:00:00.000Z');
}

interface Trace {
  statuses: SyncSessionStatus[];
  reports: number;
  localChanges: number;
}

function sessionFor(args: {
  harness: Harness;
  storage: StorageLike;
  owner: StorageOwner;
  userId: string;
  isMounted?: () => boolean;
  timers?: { scheduled: Array<() => void>; cleared: number[] };
}): { session: ReturnType<typeof createSyncSession>; trace: Trace } {
  const trace: Trace = { statuses: [], reports: 0, localChanges: 0 };
  const session = createSyncSession({
    userId: args.userId,
    owner: args.owner,
    transport: args.harness.transport,
    settings: DEFAULT_SYNC_SETTINGS,
    storage: args.storage,
    isMounted: args.isMounted ?? (() => true),
    onStatus: (status) => trace.statuses.push(status),
    onReport: () => { trace.reports++; },
    onLocalStateChanged: () => { trace.localChanges++; },
    setTimeoutFn: args.timers
      ? (handler) => { args.timers!.scheduled.push(handler); return args.timers!.scheduled.length; }
      : undefined,
    clearTimeoutFn: args.timers
      ? (handle) => { args.timers!.cleared.push(handle); }
      : undefined,
  });
  return { session, trace };
}

// ---------------------------------------------------------------------------
console.log('A. sign-out while a request is in flight');
{
  const storage = memoryStorage();
  seedA(storage);
  const a = harness();
  const { session, trace } = sessionFor({ harness: a, storage, owner: ownerA, userId: USER_A });

  session.start();
  assert('A.1 the session starts reconciling', trace.statuses[0] === 'reconciling');
  assert('A.2 the request is genuinely in flight', a.prefsFetches === 1 && !a.prefsPending.settled);

  // Sign-out: the provider disposes the A session before the response arrives.
  session.dispose();
  assert('A.3 the disposed session is no longer current', session.isCurrent() === false);
  a.resolvePrefs(null);
  await flush();

  assert('A.4 the late response is discarded', trace.reports === 0 && trace.localChanges === 0);
  assert('A.5 it never writes to the account after sign-out', a.writes.length === 0, JSON.stringify(a.writes));
  assert('A.6 it never flips sync status after sign-out', trace.statuses.length === 1);
}

// ---------------------------------------------------------------------------
console.log('B. account A → account B while A is in flight');
{
  const storageA = memoryStorage();
  const storageB = memoryStorage();
  seedA(storageA);

  const a = harness();
  const b = harness({
    prefetch: async () => null,
    setup: { status: 'completed', completedAt: '2026-10-17T10:00:00.000Z', setupVersion: 1, updatedAt: '2026-10-17T10:00:00.000Z' },
  });

  const sessionA = sessionFor({ harness: a, storage: storageA, owner: ownerA, userId: USER_A });
  sessionA.session.start();

  // Account switch: A is disposed, then B becomes the active generation.
  sessionA.session.dispose();
  const sessionB = sessionFor({ harness: b, storage: storageB, owner: ownerB, userId: USER_B });
  sessionB.session.start();
  await flush();

  assert('B.1 B completes normally', sessionB.trace.statuses.includes('synced'));
  assert('B.2 B wrote only to B\\u2019s own account', b.writes.every((id) => id === USER_B));
  assert('B.3 B adopted its setup completion', sessionB.trace.localChanges === 1);

  // The delayed A response finally lands.
  a.resolvePrefs({ focusAreas: ['body'], preferredEntry: 'home', preferencesVersion: 1, updatedAt: '2026-10-17T12:00:00.000Z' });
  await flush();

  assert('B.4 A\\u2019s late response is discarded', sessionA.trace.reports === 0 && sessionA.trace.localChanges === 0);
  assert('B.5 A wrote nothing after the switch', a.writes.length === 0, JSON.stringify(a.writes));
  assert('B.6 B\\u2019s status is not touched by A', sessionB.trace.statuses.filter((status) => status === 'synced').length === 1);
  assert('B.7 B\\u2019s account received no A data', b.writes.every((id) => id !== USER_A));
}

// ---------------------------------------------------------------------------
console.log('C. attempt 1 delayed, attempt 2 completes first');
{
  const storage = memoryStorage();
  seedA(storage);

  const late = harness();
  const early = harness({ prefetch: async () => null });

  const first = sessionFor({ harness: late, storage, owner: ownerA, userId: USER_A });
  first.session.start();
  assert('C.1 attempt 1 is in flight', late.prefsFetches === 1);

  // A newer reconcile for the SAME account supersedes the first attempt.
  first.session.dispose();
  const second = sessionFor({ harness: early, storage, owner: ownerA, userId: USER_A });
  second.session.start();
  await flush();
  assert('C.2 attempt 2 completes first', second.trace.statuses.includes('synced') && early.writes.length > 0);
  const writesAfterSecond = early.writes.length;

  // The delayed first attempt resolves against an account that already has data.
  late.resolvePrefs(null);
  await flush();

  assert('C.3 the delayed attempt reports nothing', first.trace.reports === 0);
  assert('C.4 it issues no duplicate write', late.writes.length === 0 && early.writes.length === writesAfterSecond);
  assert('C.5 the newer attempt\\u2019s status stands', second.trace.statuses.filter((status) => status === 'synced').length === 1);
}

// ---------------------------------------------------------------------------
console.log('D. provider unmount while a request is pending');
{
  const storage = memoryStorage();
  seedA(storage);
  const a = harness();
  let mounted = true;
  const { session, trace } = sessionFor({
    harness: a, storage, owner: ownerA, userId: USER_A, isMounted: () => mounted,
  });

  session.start();
  mounted = false;
  session.dispose();
  a.resolvePrefs(null);
  await flush();

  assert('D.1 an unmounted provider applies nothing', trace.reports === 0 && trace.localChanges === 0);
  assert('D.2 it writes nothing', a.writes.length === 0);
  assert('D.3 it changes no status after unmount', trace.statuses.length === 1);
}

// ---------------------------------------------------------------------------
console.log('E. a scheduled retry is invalidated by a switch');
{
  const storage = memoryStorage();
  seedA(storage);
  const a = harness({ prefetch: async () => null, failSetupWrite: true });
  const timers = { scheduled: [] as Array<() => void>, cleared: [] as number[] };
  const { session, trace } = sessionFor({
    harness: a, storage, owner: ownerA, userId: USER_A, timers,
  });

  session.start();
  await flush();

  assert('E.1 the failed write is reported once', trace.reports === 1);
  assert('E.2 a retry is scheduled with the documented first delay', timers.scheduled.length === 1 && nextRetryDelay(0) === 4_000);
  const fetchesBefore = a.prefsFetches;

  // Switch away: the timer must be cancelled, and firing it must do nothing.
  session.dispose();
  assert('E.3 the scheduled retry is cleared', timers.cleared.length === 1);
  for (const handler of timers.scheduled) handler();
  await flush();

  assert('E.4 a cancelled retry never runs', a.prefsFetches === fetchesBefore);
  assert('E.5 no further status or report is emitted', trace.reports === 1 && trace.statuses.filter((status) => status === 'pending').length === 0);
}

// ---------------------------------------------------------------------------
console.log('F. a stale FAILURE cannot touch the new account');
{
  const storageA = memoryStorage();
  const storageB = memoryStorage();
  seedA(storageA);
  const a = harness();
  const b = harness({
    prefetch: async () => null,
    setup: { status: 'skipped', skippedAt: '2026-10-17T10:00:00.000Z', setupVersion: 1, updatedAt: '2026-10-17T10:00:00.000Z' },
  });

  const sessionA = sessionFor({ harness: a, storage: storageA, owner: ownerA, userId: USER_A });
  sessionA.session.start();
  sessionA.session.dispose();

  const sessionB = sessionFor({ harness: b, storage: storageB, owner: ownerB, userId: USER_B });
  sessionB.session.start();
  await flush();
  const bStatusesAfterSuccess = [...sessionB.trace.statuses];

  a.rejectPrefs(new Error('network down for account A'));
  await flush();

  assert('F.1 A\\u2019s failure is never reported to B', sessionA.trace.reports === 0);
  assert('F.2 B\\u2019s status is unchanged by A\\u2019s failure', JSON.stringify(sessionB.trace.statuses) === JSON.stringify(bStatusesAfterSuccess), JSON.stringify(sessionB.trace.statuses));
  assert('F.3 B is not marked pending because of A', sessionB.trace.statuses[sessionB.trace.statuses.length - 1] === 'synced');
  assert('F.4 A wrote nothing on failure', a.writes.length === 0);
}

// ---------------------------------------------------------------------------
console.log('G. a throwing transport ends in pending work, never a silent hang');
{
  const storage = memoryStorage();
  seedA(storage);
  const a = harness({ prefetch: async () => null, throwOnMediaRead: true });
  const timers = { scheduled: [] as Array<() => void>, cleared: [] as number[] };
  const { session, trace } = sessionFor({
    harness: a, storage, owner: ownerA, userId: USER_A, timers,
  });

  session.start();
  await flush();

  // Before the guards, this throw escaped `runAttempt` as an unhandled
  // rejection: status stayed on "reconciling", no report was emitted, and no
  // retry was ever scheduled.
  assert('G.1 the reconcile still finishes and reports', trace.reports === 1);
  assert('G.2 a retry is scheduled instead of hanging', timers.scheduled.length === 1);
  assert('G.3 it never claims success', !trace.statuses.includes('synced'));

  timers.scheduled[0]();
  await flush();
  assert('G.4 the retry reports again', trace.reports === 2);
  assert('G.5 and backoff continues', timers.scheduled.length === 2);

  session.dispose();
  assert('G.6 the session can still be disposed cleanly', session.isCurrent() === false);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
