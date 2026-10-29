/**
 * Recent content tests — a small, capped, owner-scoped record of deliberate
 * opens. Proves the cap, the dedupe, the ordering, and owner isolation.
 */
import {
  RECENT_CONTENT_LIMIT,
  RECENT_CONTENT_SURFACE_LIMIT,
  RECENT_TITLE_MAX_LENGTH,
  clearRecentContent,
  listRecentContent,
  recordRecentContent,
  sanitizeRecentTitle,
  updateRecentSubtitle,
} from '../src/lib/recent/recentContent';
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

const owner: StorageOwner = { kind: 'user', userId: 'recent-owner' };
const other: StorageOwner = { kind: 'user', userId: 'someone-else' };
let tick = 0;
const now = () => new Date(Date.UTC(2026, 9, 16, 12, 0, tick++)).toISOString();

// ---------------------------------------------------------------------------
console.log('1. recording meaningful opens');
{
  const storage = memoryStorage();
  const saved = recordRecentContent(owner, { kind: 'pattern', refId: 'the-controller', title: 'The Controller', tab: 'patternDynamics' }, storage, now);
  assert('1.1 a pattern open is recorded', saved.status === 'ok' && saved.value.kind === 'pattern');
  assert('1.2 it carries the tab to reopen', saved.status === 'ok' && saved.value.tab === 'patternDynamics');
  const list = listRecentContent(owner, storage);
  assert('1.3 it appears in the list', list.status === 'ok' && list.value.length === 1);
  assert('1.4 it is owner-namespaced', list.status === 'ok' && Boolean(list.value[0].ownerId));
  assert('1.5 another owner sees nothing', listRecentContent(other, storage).status === 'missing');
  assert('1.6 an unknown kind is refused', recordRecentContent(owner, { kind: 'hover' as never, refId: 'x', title: 'x', tab: 'home' }, storage, now).status === 'invalid-data');
  assert('1.7 an unsafe refId is refused', recordRecentContent(owner, { kind: 'pattern', refId: 'bad id!', title: 'x', tab: 'home' }, storage, now).status === 'invalid-data');
  assert('1.8 an empty title is refused after sanitising', recordRecentContent(owner, { kind: 'pattern', refId: 'ok-id', title: '   ', tab: 'home' }, storage, now).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('2. dedupe and ordering');
{
  const storage = memoryStorage();
  recordRecentContent(owner, { kind: 'symptom', refId: 'ibs', title: 'IBS', tab: 'dictionary' }, storage, now);
  recordRecentContent(owner, { kind: 'pattern', refId: 'the-controller', title: 'The Controller', tab: 'patternDynamics' }, storage, now);
  recordRecentContent(owner, { kind: 'symptom', refId: 'ibs', title: 'IBS', tab: 'dictionary' }, storage, now);
  const list = listRecentContent(owner, storage);
  assert('2.1 re-opening does not duplicate', list.status === 'ok' && list.value.length === 2);
  assert('2.2 the re-opened item moves to the front', list.status === 'ok' && list.value[0].refId === 'ibs');
  assert('2.3 newest first', list.status === 'ok' && Date.parse(list.value[0].openedAt) >= Date.parse(list.value[1].openedAt));
}

// ---------------------------------------------------------------------------
console.log('3. the cap is real');
{
  const storage = memoryStorage();
  for (let index = 0; index < RECENT_CONTENT_LIMIT + 8; index++) {
    recordRecentContent(owner, { kind: 'pattern', refId: `pattern-${index}`, title: `Pattern ${index}`, tab: 'patterns' }, storage, now);
  }
  const list = listRecentContent(owner, storage);
  assert('3.1 the store never exceeds the cap', list.status === 'ok' && list.value.length === RECENT_CONTENT_LIMIT);
  const raw = JSON.parse(storage.getItem(storage.keys()[0])!);
  assert('3.2 the persisted file is capped too', raw.records.length === RECENT_CONTENT_LIMIT);
  assert('3.3 the newest survives, the oldest is evicted', list.status === 'ok' && list.value[0].refId === `pattern-${RECENT_CONTENT_LIMIT + 7}` && !list.value.some((item) => item.refId === 'pattern-0'));
  assert('3.4 the Home surface limit is smaller than the store', RECENT_CONTENT_SURFACE_LIMIT < RECENT_CONTENT_LIMIT);
}

// ---------------------------------------------------------------------------
console.log('4. titles, subtitles, and cleanup');
{
  const storage = memoryStorage();
  const long = 'x'.repeat(RECENT_TITLE_MAX_LENGTH + 50);
  const saved = recordRecentContent(owner, { kind: 'media', refId: 'attachment-debate', title: long, subtitle: '8:46 remaining', tab: 'attachment', progressRef: 'attachment-debate' }, storage, now);
  assert('4.1 a long title is truncated, not rejected', saved.status === 'ok' && saved.value.title.length === RECENT_TITLE_MAX_LENGTH);
  assert('4.2 control characters are stripped', sanitizeRecentTitle('a\u0000b\nc') === 'a b c');
  assert('4.3 a progressRef is stored for resume lookups', saved.status === 'ok' && saved.value.progressRef === 'attachment-debate');

  updateRecentSubtitle(owner, { kind: 'media', refId: 'attachment-debate' }, '3:12 remaining', storage);
  const after = listRecentContent(owner, storage);
  assert('4.4 the subtitle can be refreshed in place', after.status === 'ok' && after.value[0].subtitle === '3:12 remaining');

  assert('4.5 clearing is owner-scoped', clearRecentContent(owner, storage) === 'cleared' && listRecentContent(owner, storage).status === 'missing');

  const malformed = memoryStorage();
  malformed.setItem('bodysignal-recent-content:v1:anonymous', JSON.stringify({ schemaVersion: 1, records: [{ kind: 'pattern' }] }));
  assert('4.6 malformed records read as invalid, never crash', listRecentContent({ kind: 'anonymous' }, malformed).status === 'invalid-data');
  assert('4.7 an unreadable store yields no items', listRecentContent({ kind: 'anonymous' }).status === 'unavailable');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
