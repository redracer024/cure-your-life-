/**
 * Long-form reading state — the small records that let a reader come back.
 *
 * Nothing here touches the manuscripts. What it pins:
 *
 *   1. a position is scoped to one pattern (topic id, 0–1 offset, tone,
 *      context) and never carries manuscript text;
 *   2. the key namespace is owner-scoped exactly like the journal's, so a
 *      shared device cannot hand one person's place to another, and the
 *      anonymous namespace is separate;
 *   3. a corrupt, foreign or out-of-range record is ignored rather than
 *      crashing a reader or landing them somewhere impossible;
 *   4. the store is bounded — oldest positions are dropped past the limit;
 *   5. storage refusal degrades to "no remembered place", never a thrown error.
 *
 * Run: npx tsx tests/longform-reading-state.ts
 */
import { readFileSync } from 'node:fs';
import {
  LONGFORM_POSITION_BASE_KEY,
  LONGFORM_POSITION_LIMIT,
  LONGFORM_POSITION_VERSION,
  loadLongformPosition,
  longformPositionKey,
  saveLongformPosition,
} from '../src/lib/patterns/longformPosition';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let failures = 0;
function assert(name: string, condition: boolean, extra = ''): void {
  if (condition) return;
  failures += 1;
  console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  keys(): string[] {
    return [...this.map.keys()];
  }
}

const alice: StorageOwner = { kind: 'user', userId: 'alice-user-id' };
const bob: StorageOwner = { kind: 'user', userId: 'bob-user-id' };
const anonymous: StorageOwner = { kind: 'anonymous' };
const at = (iso: string) => ({ topicId: 'roadmap', offsetRatio: 0.4, tone: 'serious' as const, context: 'family' as const, updatedAt: iso });

// 1. Round trip, and the record holds nothing but the four facts.
{
  const storage = new MemoryStorage();
  assert('an empty store has no position', loadLongformPosition(alice, 'chronic-binger', storage) === null);
  assert(
    'a position saves',
    saveLongformPosition(alice, 'chronic-binger', at('2026-11-12T10:00:00.000Z'), storage),
  );
  const loaded = loadLongformPosition(alice, 'chronic-binger', storage);
  assert('the position loads again', loaded?.topicId === 'roadmap' && loaded.offsetRatio === 0.4);
  assert('tone and context survive', loaded?.tone === 'serious' && loaded?.context === 'family');

  const raw = storage.getItem(longformPositionKey(alice)) ?? '';
  assert('the payload is only the reading state', raw.length < 400, `${raw.length} bytes`);
  assert('no manuscript prose is stored', !/paragraph|the pattern|editorial/i.test(raw));
  assert('no personal data is stored', !/alice|email|user@/i.test(raw));

  const manuscript = readFileSync('content-import/pattern-longforms/The_Chronic_Binger_Editorial_Final.md', 'utf8');
  const firstSentence = manuscript.split('\n').find((line) => line.trim().length > 120)?.trim().slice(0, 40) ?? '';
  assert('no source sentence leaks into storage', firstSentence.length === 0 || !raw.includes(firstSentence));
}

// 2. Owner scope: alice, bob and the anonymous namespace are three keys.
{
  const storage = new MemoryStorage();
  saveLongformPosition(alice, 'chronic-binger', at('2026-11-12T10:00:00.000Z'), storage);
  assert('bob has no position', loadLongformPosition(bob, 'chronic-binger', storage) === null);
  assert('anonymous has no position', loadLongformPosition(anonymous, 'chronic-binger', storage) === null);
  assert(
    'three owners, three keys',
    new Set([
      longformPositionKey(alice),
      longformPositionKey(bob),
      longformPositionKey(anonymous),
    ]).size === 3,
  );
  assert('the key names the store', longformPositionKey(alice).startsWith(`${LONGFORM_POSITION_BASE_KEY}:${LONGFORM_POSITION_VERSION}:`));
  saveLongformPosition(anonymous, 'chronic-binger', { ...at('2026-11-12T10:00:00.000Z'), topicId: 'journal' }, storage);
  assert('alice keeps her own topic', loadLongformPosition(alice, 'chronic-binger', storage)?.topicId === 'roadmap');
  assert('anonymous keeps its own topic', loadLongformPosition(anonymous, 'chronic-binger', storage)?.topicId === 'journal');
}

// 3. Patterns never share a position.
{
  const storage = new MemoryStorage();
  saveLongformPosition(alice, 'chronic-binger', at('2026-11-12T10:00:00.000Z'), storage);
  assert('another pattern is untouched', loadLongformPosition(alice, 'cynic', storage) === null);
  saveLongformPosition(alice, 'cynic', { ...at('2026-11-12T10:01:00.000Z'), topicId: 'tones' }, storage);
  assert('each pattern keeps its own topic', loadLongformPosition(alice, 'chronic-binger', storage)?.topicId === 'roadmap');
  assert('the second pattern kept its own', loadLongformPosition(alice, 'cynic', storage)?.topicId === 'tones');
}

// 4. Hostile or damaged records are ignored, not trusted.
{
  const storage = new MemoryStorage();
  const key = longformPositionKey(alice);
  storage.setItem(key, 'not json');
  assert('unparsable storage is ignored', loadLongformPosition(alice, 'chronic-binger', storage) === null);

  storage.setItem(key, JSON.stringify({ schemaVersion: 99, entries: { 'chronic-binger': at('2026-11-12T10:00:00.000Z') } }));
  assert('a future schema is ignored', loadLongformPosition(alice, 'chronic-binger', storage) === null);

  storage.setItem(
    key,
    JSON.stringify({
      schemaVersion: 1,
      entries: {
        'chronic-binger': { topicId: '  ', offsetRatio: 0.2, updatedAt: '2026-11-12T10:00:00.000Z' },
        cynic: { topicId: 'roadmap', offsetRatio: Number.POSITIVE_INFINITY, updatedAt: '2026-11-12T10:00:00.000Z' },
        'negative-nelly': { topicId: 'roadmap', offsetRatio: 0.5, updatedAt: 'yesterday' },
      },
    }),
  );
  assert('an empty topic id is refused', loadLongformPosition(alice, 'chronic-binger', storage) === null);
  assert('a non-finite offset is refused', loadLongformPosition(alice, 'cynic', storage) === null);
  assert('an unparsable timestamp is refused', loadLongformPosition(alice, 'negative-nelly', storage) === null);

  // Out-of-range ratios are clamped, not discarded: a viewport change can
  // legitimately produce 1.0000001 without meaning the record is garbage.
  assert(
    'a ratio past one is clamped',
    saveLongformPosition(alice, 'cynic', { ...at('2026-11-12T10:00:00.000Z'), offsetRatio: 1.8 }, storage) &&
      loadLongformPosition(alice, 'cynic', storage)?.offsetRatio === 1,
  );
  assert(
    'a negative ratio is clamped',
    saveLongformPosition(alice, 'cynic', { ...at('2026-11-12T10:00:00.000Z'), offsetRatio: -0.4 }, storage) &&
      loadLongformPosition(alice, 'cynic', storage)?.offsetRatio === 0,
  );
  assert(
    'an unknown tone is dropped, not stored',
    saveLongformPosition(
      alice,
      'cynic',
      { ...at('2026-11-12T10:00:00.000Z'), tone: 'shouty' as unknown as 'brutal' },
      storage,
    ) && loadLongformPosition(alice, 'cynic', storage)?.tone === null,
  );
}

// 5. Bounded: the store keeps the newest LONGFORM_POSITION_LIMIT records.
{
  const storage = new MemoryStorage();
  const total = LONGFORM_POSITION_LIMIT + 25;
  for (let index = 0; index < total; index += 1) {
    saveLongformPosition(
      alice,
      `pattern-${index}`,
      { topicId: 'roadmap', offsetRatio: 0.1, tone: null, context: null, updatedAt: new Date(2026, 0, 1, 0, 0, index).toISOString() },
      storage,
    );
  }
  const stored = JSON.parse(storage.getItem(longformPositionKey(alice)) ?? '{}') as { entries?: Record<string, unknown> };
  const kept = Object.keys(stored.entries ?? {}).length;
  assert('the store is bounded', kept <= LONGFORM_POSITION_LIMIT, `${kept} records`);
  assert('the newest record survives', loadLongformPosition(alice, `pattern-${total - 1}`, storage) !== null);
  assert('the oldest record was dropped', loadLongformPosition(alice, 'pattern-0', storage) === null);
}

// 6. A browser that refuses storage yields "no place", never an exception.
{
  const refusing: StorageLike = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    },
    removeItem() {
      throw new Error('denied');
    },
  };
  assert('a refused read is null', loadLongformPosition(alice, 'chronic-binger', refusing) === null);
  assert('a refused write reports failure', saveLongformPosition(alice, 'chronic-binger', at('2026-11-12T10:00:00.000Z'), refusing) === false);
  assert('no owner means no read', loadLongformPosition(null, 'chronic-binger', refusing) === null);
}

if (failures === 0) {
  console.log('Reading state verified: owner scope, per-pattern records, hostile input, bounds, refusal.');
} else {
  console.error(`${failures} failures`);
  process.exit(1);
}
