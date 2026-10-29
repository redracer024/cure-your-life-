/**
 * Media progress tests — throttling, completion, resume, conflict, isolation.
 */
import {
  FLUSH_INTERVAL_SECONDS,
  FLUSH_POSITION_DELTA_SECONDS,
  MIN_RESUME_SECONDS,
  SIGNIFICANT_SEEK_SECONDS,
  clearMediaProgress,
  formatRemaining,
  getMediaProgress,
  isMediaComplete,
  listMediaProgress,
  newerProgressRecord,
  reconcileMediaProgress,
  resolveResumePosition,
  saveMediaProgress,
  shouldFlush,
  type MediaProgressRecord,
} from '../src/lib/media/mediaProgress';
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

const owner: StorageOwner = { kind: 'user', userId: 'progress-owner' };
const other: StorageOwner = { kind: 'user', userId: 'someone-else' };
let clock = 0;
const now = () => new Date(Date.UTC(2026, 9, 16, 0, 0, clock++)).toISOString();

// ---------------------------------------------------------------------------
console.log('1. completion rule');
{
  assert('1.1 far from the end is not complete', !isMediaComplete(60, 1080));
  assert('1.2 exactly at the tail threshold is complete', isMediaComplete(1080 - 15, 1080));
  assert('1.3 just inside the tail threshold is complete', isMediaComplete(1080 - 4, 1080));
  // The 97% ratio rule dominates the 15s tail on short media, so the boundary
  // that actually matters is the ratio: well below it is unfinished.
  assert('1.4 well below the ratio threshold is not complete', !isMediaComplete(972, 1080));
  assert('1.4b the tail rule dominates on very short media', isMediaComplete(45 - 15, 45) && !isMediaComplete(45 - 16, 45));
  assert('1.5 >=97% ratio is complete', isMediaComplete(1048, 1080));
  assert('1.6 unknown duration never completes', !isMediaComplete(9999, undefined));
  assert('1.7 zero duration never completes', !isMediaComplete(0, 0));
}

// ---------------------------------------------------------------------------
console.log('2. resume behaviour');
{
  assert('2.1 a real position resumes', resolveResumePosition({ positionSeconds: 554, completed: false }) === 554);
  assert('2.2 a near-zero position restarts', resolveResumePosition({ positionSeconds: MIN_RESUME_SECONDS - 1, completed: false }) === 0);
  assert('2.3 completed media starts over', resolveResumePosition({ positionSeconds: 1080, completed: true }) === 0);
  assert('2.4 completed media can be replayed explicitly', resolveResumePosition({ positionSeconds: 1080, completed: true }, { replay: true }) === 0);
  assert('2.5 remaining label formats as m:ss', formatRemaining({ positionSeconds: 28, durationSeconds: 554, completed: false }) === '8:46 remaining');
  assert('2.6 completed media has no remaining label', formatRemaining({ positionSeconds: 1080, durationSeconds: 1080, completed: true }) === null);
  assert('2.7 unknown duration has no remaining label', formatRemaining({ positionSeconds: 10, durationSeconds: undefined, completed: false }) === null);
}

// ---------------------------------------------------------------------------
console.log('3. throttling');
{
  assert('3.1 decorative media is never persisted', shouldFlush({ secondsSinceLastFlush: 999, positionDeltaSeconds: 999, persistable: false }).flush === false);
  assert('3.2 completion always flushes', shouldFlush({ secondsSinceLastFlush: 1, positionDeltaSeconds: 1, completed: true }).flush === true);
  assert('3.3 pause always flushes', shouldFlush({ secondsSinceLastFlush: 1, positionDeltaSeconds: 1, paused: true }).flush === true);
  assert('3.4 a large seek flushes', shouldFlush({ secondsSinceLastFlush: 1, positionDeltaSeconds: 1, seekDeltaSeconds: SIGNIFICANT_SEEK_SECONDS }).flush === true);
  assert('3.5 too soon is suppressed', shouldFlush({ secondsSinceLastFlush: FLUSH_INTERVAL_SECONDS - 1, positionDeltaSeconds: 5 }).flush === false);
  assert('3.6 interval but no movement is suppressed', shouldFlush({ secondsSinceLastFlush: FLUSH_INTERVAL_SECONDS, positionDeltaSeconds: FLUSH_POSITION_DELTA_SECONDS - 1 }).flush === false);
  assert('3.7 interval plus movement flushes', shouldFlush({ secondsSinceLastFlush: FLUSH_INTERVAL_SECONDS, positionDeltaSeconds: FLUSH_POSITION_DELTA_SECONDS }).flush === true);
  // A 20-minute listen at 1s timeupdate ticks flushes a tiny minority of the time.
  let flushes = 0;
  let lastFlushAt = 0;
  for (let second = 0; second <= 1200; second++) {
    const decision = shouldFlush({ secondsSinceLastFlush: second - lastFlushAt, positionDeltaSeconds: second - lastFlushAt });
    if (decision.flush) { flushes++; lastFlushAt = second; }
  }
  assert('3.8 long playback writes ~once per interval, not per tick', flushes <= 1200 / FLUSH_INTERVAL_SECONDS + 1 && flushes > 0, `flushes=${flushes}`);
}

// ---------------------------------------------------------------------------
console.log('4. persistence + owner isolation');
{
  const storage = memoryStorage();
  const saved = saveMediaProgress(owner, { mediaId: 'attachment-debate-anxious-avoidant', mediaType: 'debate', positionSeconds: 554, durationSeconds: 1080 }, storage, now);
  assert('4.1 save succeeds', saved.status === 'ok');
  assert('4.2 saved position is kept', saved.status === 'ok' && saved.value.positionSeconds === 554);
  assert('4.3 remaining is computable from the record', saved.status === 'ok' && formatRemaining(saved.value) === '8:46 remaining');

  const readBack = getMediaProgress(owner, 'attachment-debate-anxious-avoidant', storage);
  assert('4.4 reads back for the same owner', readBack.status === 'ok' && readBack.value.positionSeconds === 554);
  const crossOwner = getMediaProgress(other, 'attachment-debate-anxious-avoidant', storage);
  assert('4.5 another owner sees nothing', crossOwner.status === 'missing');
  assert('4.6 exactly one record was written', JSON.parse(storage.getItem(storage.keys()[0])!).records.length === 1);

  const updated = saveMediaProgress(owner, { mediaId: 'attachment-debate-anxious-avoidant', mediaType: 'debate', positionSeconds: 700, durationSeconds: 1080 }, storage, now);
  assert('4.7 an update does not duplicate the row', updated.status === 'ok' && JSON.parse(storage.getItem(storage.keys()[0])!).records.length === 1);
  assert('4.8 the update moved forward', updated.status === 'ok' && updated.value.positionSeconds === 700);

  const completed = saveMediaProgress(owner, { mediaId: 'attachment-debate-anxious-avoidant', mediaType: 'debate', positionSeconds: 1079, durationSeconds: 1080 }, storage, now);
  assert('4.9 a near-end position is marked complete', completed.status === 'ok' && completed.value.completed === true);
  // Completed rows are RETAINED (progress is never destroyed) and marked, so the
  // resume helper restarts them and Home's Continue surface filters them out.
  const listAfterComplete = listMediaProgress(owner, {}, storage);
  assert('4.10 completed media is retained and flagged', listAfterComplete.status === 'ok' && listAfterComplete.value.length === 1 && listAfterComplete.value[0].completed === true);
  assert('4.10b completed media restarts instead of resuming', resolveResumePosition(listAfterComplete.status === 'ok' ? listAfterComplete.value[0] : { positionSeconds: 0, completed: false }) === 0);

  assert('4.11 decorative clips are refused outright', saveMediaProgress(owner, { mediaId: 'decorative-loop', mediaType: 'clip', positionSeconds: 5 }, storage, now).status === 'invalid-data');
  assert('4.12 bad media id is refused', saveMediaProgress(owner, { mediaId: 'bad id!', mediaType: 'audio', positionSeconds: 5 }, storage, now).status === 'invalid-data');
  assert('4.13 negative position is refused', saveMediaProgress(owner, { mediaId: 'lesson-1', mediaType: 'lesson', positionSeconds: -5 }, storage, now).status === 'invalid-data');
  assert('4.14 malformed stored data reads as invalid, not a crash', (() => { const bad = memoryStorage(); bad.setItem('bodysignal-media-progress:v1:anonymous', '{oops'); return listMediaProgress({ kind: 'anonymous' }, {}, bad).status === 'invalid-data'; })());
  assert('4.15 clearing is owner-scoped and safe', clearMediaProgress(owner, storage) === 'cleared' && getMediaProgress(owner, 'attachment-debate-anxious-avoidant', storage).status === 'missing');
}

// ---------------------------------------------------------------------------
console.log('5. conflict policy — latest meaningful updatedAt wins');
{
  const storage = memoryStorage();
  const local: MediaProgressRecord = {
    id: 'mp_local0001', mediaId: 'lesson-boundaries', mediaType: 'lesson', positionSeconds: 300,
    durationSeconds: 600, completed: false, updatedAt: '2026-10-16T10:00:00.000Z', ownerId: 'x',
  };
  const newerRemote: MediaProgressRecord = { ...local, id: 'mp_remote001', positionSeconds: 420, updatedAt: '2026-10-16T11:00:00.000Z' };
  const olderRemote: MediaProgressRecord = { ...local, id: 'mp_remote002', positionSeconds: 100, updatedAt: '2026-10-16T09:00:00.000Z' };
  const tieRemote: MediaProgressRecord = { ...local, id: 'mp_remote003', positionSeconds: 999, updatedAt: '2026-10-16T10:00:00.000Z' };

  assert('5.1 a newer remote record wins', newerProgressRecord(local, newerRemote) === newerRemote);
  assert('5.2 a stale remote record loses', newerProgressRecord(local, olderRemote) === local);
  assert('5.3 an equal-timestamp remote never overwrites an in-flight local position', newerProgressRecord(local, tieRemote) === local);
  assert('5.4 no local record → remote is used', newerProgressRecord(null, newerRemote) === newerRemote);
  assert('5.5 no remote record → local is used', newerProgressRecord(local, null) === local);
  assert('5.6 two nulls → null', newerProgressRecord(null, null) === null);

  // Initialisation must not lose the device that is ahead.
  const seeded = memoryStorage();
  // Local device is at 10:00; the stale row is 09:00 and the newer row 11:00.
  saveMediaProgress(owner, { mediaId: 'lesson-boundaries', mediaType: 'lesson', positionSeconds: 420, durationSeconds: 600 }, seeded, () => '2026-10-16T10:00:00.000Z');
  const adopted = reconcileMediaProgress(owner, { ...local, updatedAt: '2026-10-16T09:00:00.000Z' }, seeded);
  assert('5.7 stale remote during init does not overwrite newer local', adopted.status === 'ok' && adopted.value.adoptedRemote === false);
  assert('5.8 newer local position survives init', (() => { const read = getMediaProgress(owner, 'lesson-boundaries', seeded); return read.status === 'ok' && read.value.positionSeconds === 420; })());
  const adoptedNewer = reconcileMediaProgress(owner, newerRemote, seeded);
  assert('5.9 a strictly newer remote is adopted', adoptedNewer.status === 'ok' && adoptedNewer.value.adoptedRemote === true);
  assert('5.10 adopted position is the remote one', adoptedNewer.status === 'ok' && adoptedNewer.value.record?.positionSeconds === 420);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
