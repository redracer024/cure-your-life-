/**
 * Reading-position storage (guide reader memory).
 *
 * Covers the rules the readers depend on:
 *   - one record per (mode, pattern), so Brutal and Recovery keep separate places
 *   - owner isolation: a different authenticated user never sees another's place
 *   - offset ratio is clamped to 0–1 and survives a reload
 *   - unreadable / wrong-schema storage falls back to "no position" instead of throwing
 *   - the store is pruned oldest-first past its cap
 *
 * The browser store is injected, exactly as the app does when `window` exists.
 */
import { stubLocalStorage } from './helpers/localStorageStub';

import {
  GUIDE_READING_POSITION_LIMIT,
  loadGuideReadingPosition,
  readingPositionKey,
  saveGuideReadingPosition,
  type GuideReaderMode,
} from '../src/lib/guideMode/readingPosition';
import type { StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const storage = stubLocalStorage;
const load = (owner: StorageOwner | null, mode: GuideReaderMode, guideKey: string | null) =>
  loadGuideReadingPosition(owner, mode, guideKey, storage);
const save = (
  owner: StorageOwner,
  mode: GuideReaderMode,
  guideKey: string,
  position: { sectionId: string; offsetRatio: number; updatedAt: string },
) => saveGuideReadingPosition(owner, mode, guideKey, position, storage);

const ownerA = { kind: 'user' as const, userId: 'reading-position-user-a' };
const ownerB = { kind: 'user' as const, userId: 'reading-position-user-b' };
const ANONYMOUS = { kind: 'anonymous' as const };

console.log('1. save / load per mode');
assert(load(ownerA, 'brutal', 'the-self-abandoner') === null, 'no position before anything is saved');
assert(
  save(ownerA, 'brutal', 'the-self-abandoner', {
    sectionId: 'daily-practice',
    offsetRatio: 0.42,
    updatedAt: '2026-10-18T10:00:00.000Z',
  }) === true,
  'a position saves',
);
const brutal = load(ownerA, 'brutal', 'the-self-abandoner');
assert(brutal?.sectionId === 'daily-practice', 'the section id round-trips');
assert(brutal?.offsetRatio === 0.42, 'the offset ratio round-trips');
assert(load(ownerA, 'recovery', 'the-self-abandoner') === null, 'the other mode is untouched');
save(ownerA, 'recovery', 'the-self-abandoner', {
  sectionId: 'recognition',
  offsetRatio: 0.1,
  updatedAt: '2026-10-18T10:05:00.000Z',
});
assert(load(ownerA, 'recovery', 'the-self-abandoner')?.sectionId === 'recognition', 'both modes keep their own place');
assert(load(ownerA, 'brutal', 'another-pattern') === null, 'positions are keyed per pattern');
assert(load(ownerA, 'brutal', null) === null, 'a missing guide key has no position');

console.log('2. owner isolation');
assert(load(ownerB, 'brutal', 'the-self-abandoner') === null, 'another account starts at the top');
assert(load(ANONYMOUS, 'brutal', 'the-self-abandoner') === null, 'the anonymous namespace is separate');
assert(readingPositionKey(ownerA) !== readingPositionKey(ownerB), 'owner keys differ');
save(ANONYMOUS, 'brutal', 'the-self-abandoner', {
  sectionId: 'doctrine',
  offsetRatio: 0,
  updatedAt: '2026-10-18T10:06:00.000Z',
});
assert(load(ownerA, 'brutal', 'the-self-abandoner')?.sectionId === 'daily-practice', 'writing anonymous state never overwrites an account record');

console.log('3. values are sanitized');
save(ownerA, 'brutal', 'clamped', {
  sectionId: '  padded  ',
  offsetRatio: 5,
  updatedAt: '2026-10-18T11:00:00.000Z',
});
const clamped = load(ownerA, 'brutal', 'clamped');
assert(clamped?.sectionId === 'padded', 'the section id is trimmed');
assert(clamped?.offsetRatio === 1, 'an over-large ratio clamps to 1');
save(ownerA, 'brutal', 'negative', {
  sectionId: 'x',
  offsetRatio: -3,
  updatedAt: '2026-10-18T11:00:00.000Z',
});
assert(load(ownerA, 'brutal', 'negative')?.offsetRatio === -1, 'a very negative ratio clamps to -1 (header position, never rounded to the section top)');
save(ownerA, 'brutal', 'header', {
  sectionId: 'doctrine',
  offsetRatio: -0.35,
  updatedAt: '2026-10-18T11:00:00.000Z',
});
assert(load(ownerA, 'brutal', 'header')?.offsetRatio === -0.35, 'a small negative ratio is stored exactly, so a header position restores');
assert(
  save(ownerA, 'brutal', 'bad-date', { sectionId: 'x', offsetRatio: 0, updatedAt: 'not-a-date' }) === false,
  'a record without a real timestamp is refused',
);
assert(
  save(ownerA, 'brutal', 'blank-section', { sectionId: '   ', offsetRatio: 0, updatedAt: '2026-10-18T11:00:00.000Z' }) === false,
  'a blank section id is refused',
);

console.log('4. corrupt storage is tolerated');
storage.setItem(readingPositionKey(ownerA), '{not json');
assert(load(ownerA, 'brutal', 'the-self-abandoner') === null, 'unparseable storage reads as no position');
storage.setItem(readingPositionKey(ownerA), JSON.stringify({ schemaVersion: 999, entries: { 'brutal:x': { sectionId: 'x', offsetRatio: 0.5, updatedAt: '2026-10-18T11:00:00.000Z' } } }));
assert(load(ownerA, 'brutal', 'x') === null, 'a different schema version is ignored');
storage.setItem(readingPositionKey(ownerA), JSON.stringify({ schemaVersion: 1, entries: { 'brutal:x': { sectionId: 42 } } }));
assert(load(ownerA, 'brutal', 'x') === null, 'a malformed entry is dropped, not returned');

console.log('5. the store stays bounded');
for (let index = 0; index < GUIDE_READING_POSITION_LIMIT + 5; index++) {
  save(ownerA, 'brutal', `pattern-${index}`, {
    sectionId: 's',
    offsetRatio: 0,
    updatedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, index)).toISOString(),
  });
}
const stored = JSON.parse(storage.getItem(readingPositionKey(ownerA)) ?? '{}');
const entryCount = Object.keys(stored.entries ?? {}).length;
assert(entryCount <= GUIDE_READING_POSITION_LIMIT, `the store is capped (${entryCount} <= ${GUIDE_READING_POSITION_LIMIT})`);
assert(load(ownerA, 'brutal', `pattern-${GUIDE_READING_POSITION_LIMIT + 4}`) !== null, 'the newest position survives pruning');
assert(load(ownerA, 'brutal', 'pattern-0') === null, 'the oldest position is the one dropped');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL GUIDE READING POSITION TESTS PASSED');
process.exit(0);
