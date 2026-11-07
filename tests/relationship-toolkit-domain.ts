import { SAFE_SCRIPT_CATEGORIES, SAFE_SCRIPTS, SAFE_SCRIPT_TONES, getSafeScript } from '../src/lib/relationships/safeScripts';
import { PAUSE_STORAGE_KEY, PAUSE_STORAGE_VERSION, clearPauseRecords, createPauseRecord, listPauseRecords, setPauseStatus } from '../src/lib/relationships/pauseStorage';
import { getOwnerKey, type StorageLike, type StorageOwner } from '../src/lib/storage/ownerScopedStorage';

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
let failed = 0;
const assert = (condition: unknown, label: string) => { if (!condition) { failed++; console.error(`FAIL ${label}`); } else console.log(`ok ${label}`); };
const storage = new MemoryStorage();
const ownerA: StorageOwner = { kind: 'user', userId: 'toolkit-owner-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'toolkit-owner-b' };

assert(SAFE_SCRIPT_CATEGORIES.length === 19, 'Safe Scripts has nineteen curated situations');
assert(SAFE_SCRIPTS.length === 76, 'Safe Scripts stays bounded at seventy-six templates');
assert(SAFE_SCRIPT_TONES.join(',') === 'soft,direct,vulnerable,boundaried,low-pressure,repair-focused', 'six supported script tones are explicit');
assert(SAFE_SCRIPT_CATEGORIES.every((category) => SAFE_SCRIPTS.some((script) => script.category === category.id)), 'every category has locally available copy');
assert(SAFE_SCRIPTS.every((script) => script.text.trim().length > 0), 'templates contain authored text');
assert(getSafeScript('boundary', 'boundaried')?.text.includes('If it continues'), 'category and tone select the matching script');

const startedAt = '2026-02-01T12:00:00.000Z';
const twentyMinutesLater = '2026-02-01T12:20:00.000Z';
const pause = createPauseRecord(ownerA, { purpose: 'cool-down', startedAt, targetEndAt: twentyMinutesLater, durationLabel: '20 minutes', intention: 'stop escalating' }, storage);
assert(pause.status === 'ok' && pause.value.status === 'active', 'create pause starts in active state');
if (pause.status === 'ok') {
  assert(pause.value.ownerId !== ownerA.userId, 'pause payload contains opaque owner scope, not raw owner id');
  assert(Date.parse(pause.value.targetEndAt!) - Date.parse(pause.value.startedAt) === 20 * 60_000, 'preset review time persists as an exact local target');
  const completed = setPauseStatus(ownerA, pause.value.id, 'completed', storage);
  assert(completed.status === 'ok' && completed.value.status === 'completed' && !!completed.value.completedAt, 'pause can be completed with completion time');
  const canceled = createPauseRecord(ownerA, { purpose: 'breakup', startedAt, targetEndAt: '2026-02-04T12:00:00.000Z', durationLabel: 'custom: 72 hours' }, storage);
  assert(canceled.status === 'ok' && setPauseStatus(ownerA, canceled.value.id, 'canceled', storage).status === 'ok', 'custom-duration pause can be canceled');
  assert(setPauseStatus(ownerA, pause.value.id, 'completed', storage).status === 'ok', 'completed state can be persisted');
}
assert(createPauseRecord(ownerB, { purpose: 'boundary', startedAt, durationLabel: 'Open-ended' }, storage).status === 'ok', 'another owner can keep independent pause records');
assert(listPauseRecords(ownerA, storage).status === 'ok' && listPauseRecords(ownerA, storage).value.length === 2, 'owner A lists only its pauses');
assert(listPauseRecords(ownerB, storage).status === 'ok' && listPauseRecords(ownerB, storage).value.length === 1, 'owner B data remains isolated');
assert(createPauseRecord(ownerA, { purpose: 'custom', startedAt, targetEndAt: 'not-a-date', durationLabel: 'custom' }, storage).status === 'invalid-data', 'malformed custom target is rejected');
assert(createPauseRecord(ownerA, { purpose: 'custom', startedAt, targetEndAt: '2026-02-01T11:00:00.000Z', durationLabel: 'past' }, storage).status === 'invalid-data', 'review target cannot precede pause start');
const malformedKey = getOwnerKey(PAUSE_STORAGE_KEY, PAUSE_STORAGE_VERSION, ownerA);
storage.setItem(malformedKey, '{not json');
assert(listPauseRecords(ownerA, storage).status === 'invalid-data', 'malformed pause storage fails safely');
assert(listPauseRecords({ kind: 'anonymous' }, storage).status === 'missing', 'unrelated anonymous owner data stays separate');
storage.setItem(malformedKey, JSON.stringify({ schemaVersion: 1, records: [] }));
assert(clearPauseRecords(ownerA, storage) === 'cleared' && listPauseRecords(ownerA, storage).status === 'missing', 'account cleanup removes the pause namespace');
assert(listPauseRecords(ownerB, storage).status === 'ok', 'cleanup leaves other owners untouched');

assert(failed === 0, `${failed} domain assertions failed`);
if (failed) process.exit(1);
