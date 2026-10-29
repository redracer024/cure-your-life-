/**
 * Narrated pattern-audio progress: policy + the resume path (§3–§8 of the brief).
 *
 * Two layers are covered, both deterministically and with no network asset:
 *
 *  1. `lib/media/progressPolicy` — which media is remembered, and how. Explicit
 *     metadata beats every heuristic; decorative/clip media is never remembered;
 *     duration decides between "resume" and "restart" when nothing is declared.
 *  2. The narrated pattern overviews, driven through the SAME headless controller
 *     the real player uses (`lib/media/playerProgress`): a saved position is
 *     loaded and applied, pause and a significant scrub persist, a reload
 *     resumes, completion clears unfinished state, "Start over" writes a fresh 0,
 *     a stale device cannot overwrite a newer one, owners stay isolated, and a
 *     `none`/`restart` policy never accumulates resume state.
 *
 * The pattern library itself is also asserted: every narrated overview in the
 * catalog must resolve to a policy that persists, and its media id must be
 * unique and filename-free.
 */
import { PATTERNS_DATA } from '../src/data/patterns/index';
import { patternAudioMediaId, resolvePatternAudioPolicy } from '../src/lib/media/patternAudio';
import {
  MEDIA_PROGRESS_POLICIES,
  RESUME_MIN_DURATION_SECONDS,
  describeMediaProgressPolicy,
  isMediaProgressPolicy,
  policyPersists,
  policyResumes,
  progressReportingFor,
  resolveMediaProgressPolicy,
  type MediaProgressPolicy,
} from '../src/lib/media/progressPolicy';
import { listMediaProgress, type MediaProgressRecord } from '../src/lib/media/mediaProgress';
import { createMediaProgressController } from '../src/lib/media/playerProgress';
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

let tick = 0;
const clock = () => new Date(Date.UTC(2026, 9, 16, 12, 0, tick++)).toISOString();

// The narration under test: a ~22-minute teaching file, keyed like the real one.
const PATTERN_ID = 'invisible-one';
const MEDIA_ID = patternAudioMediaId(PATTERN_ID, 'The Invisible One', 0);
const DURATION = 1364; // seconds, measured from the shipped mp3

/** A pattern-audio player: reports only the facts its policy allows. */
function audioController(storage: StorageLike, policy: MediaProgressPolicy, overrides: Record<string, unknown> = {}) {
  return createMediaProgressController({
    owner,
    mediaId: MEDIA_ID,
    mediaType: 'audio',
    contentRef: { type: 'pattern', id: PATTERN_ID },
    persistable: policyPersists(policy),
    storage,
    now: clock,
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
console.log('1. policy resolution');
{
  assert('1.1 only the three documented policies exist', MEDIA_PROGRESS_POLICIES.join(',') === 'none,restart,resume');
  assert('1.2 the policy guard accepts the documented values', MEDIA_PROGRESS_POLICIES.every(isMediaProgressPolicy));
  assert('1.3 the policy guard rejects anything else', !isMediaProgressPolicy('always') && !isMediaProgressPolicy(undefined));

  // Explicit metadata wins over every heuristic, in both directions.
  assert('1.4 explicit "none" beats a long duration', resolveMediaProgressPolicy({ explicit: 'none', mediaType: 'audio', durationSeconds: 3600 }) === 'none');
  assert('1.5 explicit "restart" beats a long duration', resolveMediaProgressPolicy({ explicit: 'restart', mediaType: 'audio', durationSeconds: 3600 }) === 'restart');
  assert('1.6 explicit "resume" beats a tiny duration', resolveMediaProgressPolicy({ explicit: 'resume', mediaType: 'clip', durationSeconds: 8 }) === 'resume');
  assert('1.7 an unset explicit value falls through to the heuristics', resolveMediaProgressPolicy({ explicit: undefined, mediaType: 'audio', durationSeconds: 600 }) === 'resume');

  // Decorative media is never remembered, whatever it measures.
  assert('1.8 decorative media is never remembered', resolveMediaProgressPolicy({ decorative: true, mediaType: 'video', durationSeconds: 3600 }) === 'none');
  assert('1.9 a clip is never remembered', resolveMediaProgressPolicy({ mediaType: 'clip', durationSeconds: 600 }) === 'none');

  // Duration bands.
  assert('1.10 long-form resumes', resolveMediaProgressPolicy({ mediaType: 'audio', durationSeconds: RESUME_MIN_DURATION_SECONDS }) === 'resume');
  assert('1.11 a short practice restarts', resolveMediaProgressPolicy({ mediaType: 'guided-practice', durationSeconds: 120 }) === 'restart');
  assert('1.12 a sound-effect-length asset is not remembered', resolveMediaProgressPolicy({ mediaType: 'audio', durationSeconds: 12 }) === 'none');
  assert('1.13 a zero/NaN duration is treated as unknown', resolveMediaProgressPolicy({ mediaType: 'audio', durationSeconds: 0 }) === 'resume' && resolveMediaProgressPolicy({ mediaType: 'audio', durationSeconds: Number.NaN }) === 'resume');

  // Unknown duration: the declared type decides.
  assert('1.14 meaningful declared types default to resume', (['audio', 'video', 'debate', 'guided-practice', 'lesson'] as const).every((type) => resolveMediaProgressPolicy({ mediaType: type }) === 'resume'));
  assert('1.15 an undeclared type still defaults to resume', resolveMediaProgressPolicy({}) === 'resume');

  // Reporting matrix.
  assert('1.16 a "none" asset reports nothing', Object.values(progressReportingFor('none')).every((allowed) => allowed === false));
  assert('1.17 a "restart" asset reports only the end', (() => { const r = progressReportingFor('restart'); return r.ended === true && !r.time && !r.seek && !r.pause; })());
  assert('1.18 a "resume" asset reports everything', Object.values(progressReportingFor('resume')).every((allowed) => allowed === true));
  assert('1.19 only "resume" is offered as a resume point', policyResumes('resume') && !policyResumes('restart') && !policyResumes('none'));
  assert('1.20 only "none" refuses to persist', !policyPersists('none') && policyPersists('restart') && policyPersists('resume'));
  assert('1.21 every policy has plain-language copy', MEDIA_PROGRESS_POLICIES.every((policy) => describeMediaProgressPolicy(policy).length > 5));
}

// ---------------------------------------------------------------------------
console.log('2. the narrated pattern library resolves to explicable policies and filename-free ids');
{
  const overviews = PATTERNS_DATA.flatMap((pattern) =>
    (pattern.audioOverviews ?? []).map((overview, index) => ({ pattern, overview, index })),
  );
  const policies = overviews.map(({ overview }) => resolvePatternAudioPolicy(overview));
  assert('2.1 the library ships narrated overviews', overviews.length > 0, `${overviews.length}`);
  assert('2.2 every narrated overview declares its measured duration', overviews.every(({ overview }) => typeof overview.durationSeconds === 'number' && overview.durationSeconds > 0));
  assert('2.3 long-form narration resumes', overviews.filter(({ overview }) => (overview.durationSeconds ?? 0) >= RESUME_MIN_DURATION_SECONDS).every(({ overview }) => resolvePatternAudioPolicy(overview) === 'resume'));
  assert('2.4 short narration restarts instead of resuming', overviews.filter(({ overview }) => (overview.durationSeconds ?? 0) < RESUME_MIN_DURATION_SECONDS).every(({ overview }) => resolvePatternAudioPolicy(overview) === 'restart'),
    policies.join(','));
  assert('2.5 the library actually exercises both policies', policies.includes('resume') && policies.includes('restart'), [...new Set(policies)].join(','));
  assert('2.6 no narrated overview is left unremembered', policies.every((policy) => policy !== 'none'));

  const ids = overviews.map(({ pattern, index }) => patternAudioMediaId(pattern.id, pattern.name, index));
  assert('2.3 every media id is unique', new Set(ids).size === ids.length);
  assert('2.4 no media id is a filename', ids.every((id) => !id.includes('.mp3') && !id.includes('/') && !id.includes(' ')));
  assert('2.5 every media id matches the progress store id pattern', ids.every((id) => /^[a-z0-9][a-z0-9-]{0,119}$/.test(id)), ids.find((id) => !/^[a-z0-9][a-z0-9-]{0,119}$/.test(id)));
  assert('2.6 the id is stable for the same pattern and track', patternAudioMediaId(PATTERN_ID, 'The Invisible One', 0) === MEDIA_ID);
  assert('2.7 a pattern with two overviews keys them separately', patternAudioMediaId('invisible-one', 'x', 0) !== patternAudioMediaId('invisible-one', 'x', 1));
  assert('2.8 an id never starts or ends with a separator', patternAudioMediaId('The Martyr!', 'The Martyr!', 0).startsWith('pattern-audio-the-martyr-1'));
  assert('2.9 an explicit entry override is respected', resolvePatternAudioPolicy({ progressPolicy: 'none' }) === 'none');
  assert('2.10 a declared short duration restarts', resolvePatternAudioPolicy({ durationSeconds: 90 }) === 'restart');
}

// ---------------------------------------------------------------------------
console.log('3. a saved narrated position is loaded and applied');
{
  const storage = memoryStorage();
  const seeder = audioController(storage, 'resume');
  seeder.load();
  // The listener got 18:12 into the talk on her laptop.
  seeder.reportSeek(0, 1092, DURATION);
  assert('3.1 the scrub is persisted', seeder.writeCount === 1, `writes=${seeder.writeCount}`);

  const resumed = audioController(storage, 'resume');
  const loaded = resumed.load();
  assert('3.2 saved audio progress is loaded', loaded !== null && loaded.positionSeconds === 1092);
  assert('3.3 the media id is the pattern-audio key, not a filename', loaded?.mediaId === MEDIA_ID);
  assert('3.4 the content reference points back at the pattern', loaded?.contentRef?.type === 'pattern' && loaded?.contentRef?.id === PATTERN_ID);
  assert('3.5 the remaining label is human-readable', resumed.state().remaining === '4:32 remaining', String(resumed.state().remaining));
  assert('3.6 it is offered as a resume', resumed.state().hasResume === true && resumed.state().resumeAt === 1092);
  assert('3.7 a nearly-fresh listen is not resumed', (() => {
    const fresh = memoryStorage();
    const tiny = audioController(fresh, 'resume');
    tiny.load();
    tiny.reportSeek(0, 3, DURATION);
    const next = audioController(fresh, 'resume');
    next.load();
    return next.state().resumeAt === 0 && next.state().hasResume === false;
  })());
}

// ---------------------------------------------------------------------------
console.log('4. audio write triggers: pause, significant scrub, interval — never per tick');
{
  const storage = memoryStorage();
  const controller = audioController(storage, 'resume');
  controller.load();

  // A second-by-second timeupdate stream, exactly like the element emits.
  for (let second = 1; second <= 5; second++) controller.reportTime(second, DURATION);
  assert('4.1 five seconds of listening writes nothing', controller.writeCount === 0, `writes=${controller.writeCount}`);
  for (let second = 6; second <= 15; second++) controller.reportTime(second, DURATION);
  assert('4.2 the interval flush fires once at 15s', controller.writeCount === 1, `writes=${controller.writeCount}`);
  for (let second = 0; second < 300; second++) controller.reportTime(16 + second, DURATION);
  const writesIn300s = controller.writeCount;
  assert('4.3 a five-minute listen writes a handful of times, not 300', writesIn300s <= 2 + Math.ceil(300 / 15) && writesIn300s >= 10, `writes=${writesIn300s}`);

  const beforePause = controller.writeCount;
  controller.flush(316, DURATION);
  assert('4.4 pausing persists immediately', controller.writeCount === beforePause + 1);
  assert('4.5 exactly one row exists for the talk', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value.length === 1 && row.value[0].mediaId === MEDIA_ID; })());

  const beforeSeek = controller.writeCount;
  controller.reportSeek(316, 900, DURATION);
  assert('4.6 a significant scrub persists immediately', controller.writeCount === beforeSeek + 1);
  assert('4.7 the scrub target is stored', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 900; })());
  const beforeNudge = controller.writeCount;
  controller.reportSeek(900, 902, DURATION);
  assert('4.8 a trivial nudge is throttled', controller.writeCount === beforeNudge);

  // Opening the talk and leaving must not invent a 0-second row.
  const untouched = memoryStorage();
  const visited = audioController(untouched, 'resume');
  visited.load();
  visited.flush();
  assert('4.9 opening and leaving the talk writes nothing', visited.writeCount === 0);
  assert('4.10 no phantom row is created', (() => { const row = listMediaProgress(owner, {}, untouched); return row.status !== 'ok' || row.value.length === 0; })());
}

// ---------------------------------------------------------------------------
console.log('5. reload resumes, completion clears unfinished state, Start over resets');
{
  const storage = memoryStorage();
  const first = audioController(storage, 'resume');
  first.load();
  first.reportSeek(0, 240, DURATION);
  first.flush(255, DURATION);

  const second = audioController(storage, 'resume');
  second.load();
  assert('5.1 the unfinished position survives a reload', second.state().record?.positionSeconds === 255);
  assert('5.2 the reloaded listener is offered their place back', second.state().hasResume === true);

  // Start over: an explicit flush at 0, not a deleted row and not a duplicate.
  const before = second.writeCount;
  second.flush(0, DURATION);
  assert('5.3 Start over writes a fresh 0 position', second.writeCount === before + 1 && second.state().record?.positionSeconds === 0);
  assert('5.4 Start over does not create a duplicate row', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value.length === 1; })());
  assert('5.5 the reset row is not offered as a resume', second.state().resumeAt === 0 && second.state().hasResume === false);
  assert('5.6 the reset row is not reported complete', second.state().completed === false);

  // Completion.
  const third = audioController(storage, 'resume');
  third.load();
  third.reportSeek(0, 300, DURATION);
  third.flush(300, DURATION);
  third.reportEnded(DURATION);
  assert('5.7 reaching the end marks the talk complete', third.state().completed === true);
  assert('5.8 completed narration is no longer unfinished', third.state().hasResume === false && third.state().resumeAt === 0);
  assert('5.9 completed narration has no remaining label', third.state().remaining === null);
  assert('5.10 the completed row is retained, not deleted', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value.length === 1 && row.value[0].completed === true; })());
  assert('5.11 reopening completed narration does not silently resume it', (() => {
    const reopened = audioController(storage, 'resume');
    reopened.load();
    return reopened.state().resumeAt === 0 && reopened.state().hasResume === false;
  })());
}

// ---------------------------------------------------------------------------
console.log('6. conflict policy and owner isolation');
{
  const storage = memoryStorage();
  const controller = audioController(storage, 'resume');
  controller.load();
  controller.reportSeek(0, 600, DURATION);
  const localRow = listMediaProgress(owner, {}, storage);
  const local = localRow.status === 'ok' ? localRow.value[0] : null;
  assert('6.1 the local audio row exists', local !== null);

  const stale: MediaProgressRecord = { ...(local as MediaProgressRecord), id: 'mp_audio_stale', positionSeconds: 120, updatedAt: '2026-10-16T10:00:00.000Z' };
  assert('6.2 a stale device cannot overwrite a newer position', controller.adoptRemote(stale) === false);
  assert('6.3 the newer local position survives', controller.state().record?.positionSeconds === 600);

  const newer: MediaProgressRecord = { ...(local as MediaProgressRecord), id: 'mp_audio_newer', positionSeconds: 1320, updatedAt: '2026-10-16T14:00:00.000Z' };
  assert('6.4 a strictly newer device is adopted', controller.adoptRemote(newer) === true);
  assert('6.5 the adopted position is the newer one', controller.state().record?.positionSeconds === 1320);
  assert('6.6 the adopted row is re-stamped into this device namespace', controller.state().record?.ownerId !== undefined && controller.state().record?.ownerId !== '');
  assert('6.7 the next session resumes from the adopted row', (() => {
    const next = audioController(storage, 'resume');
    next.load();
    return next.state().resumeAt === 1320;
  })());

  // Owner isolation: another listener on the same device sees nothing.
  const theirs = audioController(storage, 'resume', { owner: other });
  theirs.load();
  assert('6.8 another owner loads no progress', theirs.state().hasRecord === false && theirs.state().resumeAt === 0);
  assert('6.9 another owner reading the store sees nothing', (() => { const row = listMediaProgress(other, {}, storage); return row.status !== 'ok' || row.value.length === 0; })());
  assert('6.10 the first owner is untouched', (() => { const row = listMediaProgress(owner, {}, storage); return row.status === 'ok' && row.value[0].positionSeconds === 1320; })());
}

// ---------------------------------------------------------------------------
console.log('7. a "none" policy and a "restart" policy never accumulate resume state');
{
  // 'none' (decorative): reported facts are refused by the controller anyway, and
  // the caller additionally reports nothing — either way, no row.
  const none = memoryStorage();
  const decorative = audioController(none, 'none');
  decorative.load();
  const noneFlags = progressReportingFor('none');
  assert('7.0 a "none" asset reports no facts at all', !noneFlags.time && !noneFlags.seek && !noneFlags.pause && !noneFlags.ended);
  if (noneFlags.time) decorative.reportTime(30, 30);
  if (noneFlags.seek) decorative.reportSeek(0, 20, 30);
  if (noneFlags.pause) decorative.flush(30, 30);
  if (noneFlags.ended) decorative.reportEnded(30);
  decorative.flush();
  assert('7.1 a "none" asset writes nothing', decorative.writeCount === 0, `writes=${decorative.writeCount}`);
  assert('7.2 a "none" asset leaves no row', (() => { const row = listMediaProgress(owner, {}, none); return row.status !== 'ok' || row.value.length === 0; })());

  // 'restart' (short practice): the caller reports only completion, so a listener
  // who plays half of it and leaves has no unfinished media clutter.
  const restart = memoryStorage();
  const practice = audioController(restart, 'restart');
  practice.load();
  // The player reports only what `progressReportingFor('restart')` allows:
  // timeupdate, pause and scrubs are silent; only the end of playback is sent.
  const restartFlags = progressReportingFor('restart');
  for (let second = 1; second <= 90; second++) { if (restartFlags.time) practice.reportTime(second, 180); }
  if (restartFlags.pause) practice.flush(90, 180);
  if (restartFlags.seek) practice.reportSeek(90, 95, 180);
  practice.flush();
  assert('7.3 a mid-playback position is never reported for a "restart" asset', practice.writeCount === 0, `writes=${practice.writeCount}`);
  const restartAgain = audioController(restart, 'restart');
  restartAgain.load();
  assert('7.4 nothing is offered to resume for a "restart" asset', restartAgain.state().resumeAt === 0 && restartAgain.state().hasResume === false);
  assert('7.5 a "restart" asset leaves no unfinished row', (() => { const row = listMediaProgress(owner, {}, restart); return row.status !== 'ok' || row.value.length === 0; })());
  // …but finishing it is still recorded, so history can be honest.
  if (restartFlags.ended) practice.reportEnded(180);
  assert('7.6 finishing a "restart" asset is recorded as complete', practice.state().completed === true && practice.state().hasResume === false);
  assert('7.7 exactly one completed row exists', (() => { const row = listMediaProgress(owner, {}, restart); return row.status === 'ok' && row.value.length === 1 && row.value[0].completed === true; })());
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
