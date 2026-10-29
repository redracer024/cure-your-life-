/**
 * Media player ←→ progress integration tests (deterministic, no network).
 *
 * The real long-form players (`components/media/VideoPlayer` / `AudioPlayer`)
 * do not own the persistence rules: they report media events to the headless
 * controller in `lib/media/playerProgress`. This suite drives that controller
 * with a fake media element, a fake clock and in-memory storage, so the exact
 * behaviour a listener gets can be verified WITHOUT downloading the production
 * asset (which lives on R2 and must never gate CI).
 *
 * Covered:
 *  - saved progress is loaded
 *  - the resume position is applied on metadata (player-side behaviour)
 *  - pause flushes progress
 *  - a significant seek updates progress immediately
 *  - completion clears unfinished/resume state
 *  - reload restores unfinished progress
 *  - stale local state never overwrites newer remote state
 *  - owner isolation holds
 *  - decorative media writes nothing at all
 *
 * The browser-visible resume affordance is asserted separately (and with the
 * same deterministic fixture state) in tests/media-progress-ui.spec.ts.
 */
import {
  formatRemaining,
  listMediaProgress,
  type MediaProgressRecord,
} from '../src/lib/media/mediaProgress';
import { createMediaProgressController, type MediaProgressController } from '../src/lib/media/playerProgress';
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

const owner: StorageOwner = { kind: 'user', userId: 'listener-a' };
const other: StorageOwner = { kind: 'user', userId: 'listener-b' };
const MEDIA_ID = 'pain-reflects-emotions';
const DURATION = 1080; // the 18-minute teaching clip

let tick = 0;
const clock = () => new Date(Date.UTC(2026, 9, 16, 12, 0, tick++)).toISOString();

function makeController(storage: StorageLike, overrides: Partial<Parameters<typeof createMediaProgressController>[0]> = {}) {
  return createMediaProgressController({
    owner,
    mediaId: MEDIA_ID,
    mediaType: 'video',
    storage,
    now: clock,
    ...overrides,
  });
}

/**
 * The smallest faithful model of a media element: it owns a position and a
 * duration, and it reports every event the real players report.
 */
class FakeMediaElement {
  currentTime = 0;
  duration = 0;
  paused = true;
  appliedResumeAt: number | null = null;
  private applied = false;

  constructor(private readonly controller: MediaProgressController) {}

  /** Metadata arrives: this is where a real player applies the resume point. */
  loadedmetadata(duration: number) {
    this.duration = duration;
    if (this.applied) return;
    this.applied = true;
    const { resumeAt } = this.controller.state();
    if (resumeAt > 0) {
      this.currentTime = resumeAt;
      this.appliedResumeAt = resumeAt;
    }
  }

  play() { this.paused = false; }

  /** One second of playback per tick, exactly like a timeupdate stream. */
  playSeconds(seconds: number) {
    for (let i = 0; i < seconds; i++) {
      this.currentTime += 1;
      this.controller.reportTime(this.currentTime, this.duration);
    }
  }

  pause() {
    this.paused = true;
    this.controller.flush(this.currentTime, this.duration);
  }

  /**
   * A scrub, reported the way the real players report it.
   *
   * Browsers emit a `timeupdate` for the seek TARGET before `seeked`; the
   * players ignore that timeupdate (it is not playback) and hand the controller
   * the position playback was at beforehand. Hence the explicit origin here:
   * measuring the jump against the controller's own last known position would
   * always compute as zero.
   */
  seek(to: number) {
    const origin = this.currentTime;
    this.currentTime = to;
    this.controller.reportSeek(origin, to, this.duration);
  }

  end() {
    this.currentTime = this.duration;
    this.controller.reportEnded(this.duration);
  }
}

// ---------------------------------------------------------------------------
console.log('1. saved progress is loaded and the resume position is applied');
{
  const storage = memoryStorage();
  // A listener who got 554s (9:14) into the clip on another session/device.
  const seed = makeController(storage);
  seed.load();
  const seeder = new FakeMediaElement(seed);
  seeder.loadedmetadata(DURATION);
  seeder.play();
  seeder.seek(554); // a deliberate scrub: recorded immediately
  assert('1.1 the scrub was persisted', seed.writeCount === 1, `writes=${seed.writeCount}`);

  // A brand new controller for the same listener (e.g. a page reload).
  const resumed = makeController(storage);
  const loaded = resumed.load();
  assert('1.2 saved progress is loaded', loaded !== null && loaded.positionSeconds === 554);
  assert('1.3 remaining is derived from the saved row', resumed.state().remaining === '8:46 remaining');
  assert('1.4 it is offered as a resume, not a fresh start', resumed.state().hasResume === true);
  assert('1.5 resumeAt is the saved position', resumed.state().resumeAt === 554);

  const player = new FakeMediaElement(resumed);
  player.loadedmetadata(DURATION);
  assert('1.6 the player applies the resume position on metadata', player.currentTime === 554, `currentTime=${player.currentTime}`);
  assert('1.7 the applied resume point is observable', player.appliedResumeAt === 554);

  // …and playback continues from there (no jump back to 0).
  player.play();
  player.playSeconds(3);
  assert('1.8 playback continues past the resume point', player.currentTime === 557);

  // A nearly-fresh position is not worth resuming.
  const fresh = memoryStorage();
  const tiny = makeController(fresh, { owner: { kind: 'user', userId: 'listener-a' } });
  tiny.load();
  const tinyPlayer = new FakeMediaElement(tiny);
  tinyPlayer.loadedmetadata(DURATION);
  tinyPlayer.seek(3);
  const afterTiny = makeController(fresh);
  afterTiny.load();
  assert('1.9 sub-5s positions do not resume', afterTiny.state().resumeAt === 0 && afterTiny.state().hasResume === false);
}

// ---------------------------------------------------------------------------
console.log('2. write policy: pause, seek, interval — never per tick');
{
  const storage = memoryStorage();
  const controller = makeController(storage);
  controller.load();
  const player = new FakeMediaElement(controller);
  player.loadedmetadata(DURATION);
  player.play();

  player.playSeconds(5);
  assert('2.1 five seconds of playback writes nothing', controller.writeCount === 0, `writes=${controller.writeCount}`);
  player.playSeconds(10); // 15s elapsed, 15s moved
  assert('2.2 the interval flush fires once at 15s', controller.writeCount === 1, `writes=${controller.writeCount}`);
  player.playSeconds(5);
  assert('2.3 still only one write at 20s (interval not elapsed again)', controller.writeCount === 1, `writes=${controller.writeCount}`);

  // A 20-minute listen must not write once per second.
  for (let i = 0; i < 100; i++) player.playSeconds(1);
  const writesIn120s = controller.writeCount;
  assert('2.4 writing stays ~once per interval, not per tick', writesIn120s <= 2 + Math.ceil(105 / 15) && writesIn120s >= 4, `writes=${writesIn120s}`);

  // Pause always persists, even immediately after a write.
  const before = controller.writeCount;
  player.pause();
  assert('2.5 pause flushes progress', controller.writeCount === before + 1, `writes=${controller.writeCount - before}`);
  const stored = listMediaProgress(owner, {}, storage);
  assert('2.6 the paused position is the stored position', stored.status === 'ok' && stored.value[0].positionSeconds === Math.floor(player.currentTime));
  assert('2.7 exactly one row exists for the media', stored.status === 'ok' && stored.value.length === 1);

  // A significant seek is never lost, whatever the throttle says.
  const beforeSeek = controller.writeCount;
  player.seek(900);
  assert('2.8 a large seek writes immediately', controller.writeCount === beforeSeek + 1, `writes=${controller.writeCount - beforeSeek}`);
  assert('2.9 the seek target is stored', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 900; })());
  // Regression guard: the seek origin is what makes this work. If the delta were
  // measured against the controller's last known position (already moved by the
  // seek's own timeupdate), the jump above would have computed as zero.
  const beforeFarSeek = controller.writeCount;
  player.seek(100);
  assert('2.9b a backwards scrub is measured from the pre-seek position', controller.writeCount === beforeFarSeek + 1, `writes=${controller.writeCount - beforeFarSeek}`);
  assert('2.9c the backwards scrub is stored', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 100; })());
  // A small nudge is not a seek worth a write.
  const beforeNudge = controller.writeCount;
  player.seek(102);
  assert('2.10 a trivial nudge is throttled', controller.writeCount === beforeNudge);
}

// ---------------------------------------------------------------------------
console.log('3. completion clears unfinished/resume state');
{
  const storage = memoryStorage();
  const controller = makeController(storage);
  controller.load();
  const player = new FakeMediaElement(controller);
  player.loadedmetadata(DURATION);
  player.play();
  player.playSeconds(60);
  assert('3.1 unfinished media offers a resume', controller.state().hasResume === true);

  player.end();
  assert('3.2 completion is recorded', controller.state().completed === true);
  assert('3.3 the completed row keeps the full duration', controller.state().record?.positionSeconds === DURATION);
  assert('3.4 completed media is no longer offered as unfinished', controller.state().hasResume === false);
  assert('3.5 completed media has no resume point', controller.state().resumeAt === 0);
  assert('3.6 completed media has no remaining label', controller.state().remaining === null);
  assert('3.7 the row is retained, not deleted', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value.length === 1 && row.value[0].completed === true; })());

  // A new pass: reload still does not treat it as unfinished…
  const reopened = makeController(storage);
  reopened.load();
  assert('3.8 reloading completed media does not resume it', reopened.state().resumeAt === 0 && reopened.state().hasResume === false);
  // …until it is explicitly replayed, at which point it starts a fresh pass.
  const replayWrites = reopened.writeCount;
  reopened.replay();
  assert('3.9 an explicit replay writes a fresh 0 position', reopened.writeCount === replayWrites + 1 && reopened.state().record?.positionSeconds === 0);
  assert('3.10 the replayed row is no longer complete', reopened.state().completed === false);
  const player2 = new FakeMediaElement(reopened);
  player2.loadedmetadata(DURATION);
  assert('3.11 the replay starts at the beginning', player2.currentTime === 0);
}

// ---------------------------------------------------------------------------
console.log('4. reload restores unfinished progress');
{
  const storage = memoryStorage();
  const first = makeController(storage);
  first.load();
  const player = new FakeMediaElement(first);
  player.loadedmetadata(DURATION);
  player.play();
  player.playSeconds(40);
  player.pause();

  // Same listener, new session, same storage.
  const second = makeController(storage);
  second.load();
  assert('4.1 the unfinished position survives a reload', second.state().record?.positionSeconds === player.currentTime);
  assert('4.2 it is offered as a resume', second.state().hasResume === true);
  assert('4.3 the remaining label matches', second.state().remaining === formatRemaining({ positionSeconds: player.currentTime, durationSeconds: DURATION, completed: false }));
  const player2 = new FakeMediaElement(second);
  player2.loadedmetadata(DURATION);
  assert('4.4 the reloaded player resumes there', player2.currentTime === player.currentTime);
}

// ---------------------------------------------------------------------------
console.log('5. conflict policy: stale local never overwrites newer remote');
{
  const storage = memoryStorage();
  const controller = makeController(storage);
  controller.load();
  const player = new FakeMediaElement(controller);
  player.loadedmetadata(DURATION);
  player.play();
  player.seek(420); // local at 420, stamped 12:00:00

  const localRow = listMediaProgress(owner, {}, storage);
  assert('5.1 the local row exists', localRow.status === 'ok' && localRow.value.length === 1);
  const local = localRow.status === 'ok' ? localRow.value[0] : null;

  // Another device (a phone) reports an OLDER position: it must lose.
  const staleRemote: MediaProgressRecord = { ...(local as MediaProgressRecord), id: 'mp_remote_stale', positionSeconds: 100, updatedAt: '2026-10-16T11:00:00.000Z' };
  const adoptedStale = controller.adoptRemote(staleRemote);
  assert('5.2 a stale remote row is not adopted', adoptedStale === false);
  assert('5.3 the newer local position survives', controller.state().record?.positionSeconds === 420);
  assert('5.4 storage still holds the local position', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 420; })());

  // A genuinely newer row from another device is adopted.
  const newerRemote: MediaProgressRecord = { ...(local as MediaProgressRecord), id: 'mp_remote_new', positionSeconds: 900, updatedAt: '2026-10-16T13:00:00.000Z' };
  const adoptedNewer = controller.adoptRemote(newerRemote);
  assert('5.5 a strictly newer remote row is adopted', adoptedNewer === true);
  assert('5.6 the adopted position is the remote one', controller.state().record?.positionSeconds === 900);
  assert('5.7 the adopted row is re-stamped into this owner namespace', controller.state().record?.ownerId !== undefined);
  // …and a fresh session picks the adopted row up.
  const nextSession = makeController(storage);
  nextSession.load();
  assert('5.8 the next session resumes from the adopted row', nextSession.state().resumeAt === 900);

  // An equal timestamp (a tie) keeps the device that is ahead.
  const tieRemote: MediaProgressRecord = { ...(local as MediaProgressRecord), id: 'mp_remote_tie', positionSeconds: 5, updatedAt: controller.state().record!.updatedAt };
  assert('5.9 a tie does not clobber the local position', controller.adoptRemote(tieRemote) === false);
  assert('5.10 the tied row is ignored', controller.state().record?.positionSeconds === 900);
}

// ---------------------------------------------------------------------------
console.log('6. owner isolation and decorative exclusion');
{
  const storage = memoryStorage();
  const mine = makeController(storage);
  mine.load();
  const player = new FakeMediaElement(mine);
  player.loadedmetadata(DURATION);
  player.play();
  player.seek(600);
  player.pause();

  // Another signed-in listener on the same device sees nothing.
  const theirs = makeController(storage, { owner: other });
  theirs.load();
  assert('6.1 another owner loads no progress', theirs.state().hasRecord === false && theirs.state().resumeAt === 0);
  const theirPlayer = new FakeMediaElement(theirs);
  theirPlayer.loadedmetadata(DURATION);
  assert('6.2 another owner starts from the beginning', theirPlayer.currentTime === 0);
  assert('6.3 another owner re-reading still sees nothing', (() => { const row = listMediaProgress(other, {}, storage); return row.status !== 'ok' || row.value.length === 0; })());
  assert('6.4 the first owner is untouched', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 600; })());

  // Decorative media: played, paused, sought — still nothing written.
  const decorative = makeController(storage, { owner: { kind: 'user', userId: 'listener-c' }, mediaId: 'decorative-loop', persistable: false });
  decorative.load();
  const clip = new FakeMediaElement(decorative);
  clip.loadedmetadata(12);
  clip.play();
  clip.playSeconds(12);
  clip.seek(6);
  clip.pause();
  clip.end();
  assert('6.5 decorative media never writes', decorative.writeCount === 0, `writes=${decorative.writeCount}`);
  assert('6.6 decorative media leaves no row', (() => { const row = listMediaProgress({ kind: 'user', userId: 'listener-c' }, {}, storage); return row.status !== 'ok' || row.value.length === 0; })());
}

// ---------------------------------------------------------------------------
console.log('7. opening and leaving a media page writes nothing');
{
  const storage = memoryStorage();
  const controller = makeController(storage);
  controller.load();
  // A page visit: metadata arrives, nothing is played, then the page unmounts
  // (or the tab is backgrounded) — the lifecycle flush must not invent a
  // 0-second "you were here" row that would pollute every Continue surface.
  const player = new FakeMediaElement(controller);
  player.loadedmetadata(DURATION);
  controller.flush(); // the lifecycle flush, called with no position
  assert('7.1 a bare visit writes nothing', controller.writeCount === 0, `writes=${controller.writeCount}`);
  assert('7.2 no row is created', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'missing' || (row.status === 'ok' && row.value.length === 0); })());
  assert('7.3 nothing is offered to resume', controller.state().hasResume === false && controller.state().resumeAt === 0);

  // Once the listener actually plays, the lifecycle flush is worth something.
  player.play();
  player.playSeconds(6);
  player.pause(); // explicit position: always persists
  assert('7.4 a real pause still persists', controller.writeCount === 1, `writes=${controller.writeCount}`);
  controller.flush();
  assert('7.5 after playback, the lifecycle flush persists the position', controller.writeCount === 2);
  assert('7.6 the stored position is the listened position', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 6; })());
  // A resumed session that is opened and left alone must not rewrite the row.
  const reopened = makeController(storage);
  reopened.load();
  const before = (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' ? row.value[0].updatedAt : ''; })();
  const player2 = new FakeMediaElement(reopened);
  player2.loadedmetadata(DURATION);
  reopened.flush();
  const after = (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' ? row.value[0].updatedAt : ''; })();
  assert('7.7 merely reopening does not bump the saved row', before === after && reopened.writeCount === 0, `${before} -> ${after}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
