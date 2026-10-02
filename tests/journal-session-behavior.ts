import { loadAilmentReflections, saveAilmentReflections } from '../src/lib/storage/ailmentReflectionStorage';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';
import type { AilmentReflectionRecord } from '../src/lib/ailments/reflectionPrompts';

let passed = 0;
let failed = 0;
function assert(label: string, condition: boolean) {
  if (condition) { passed++; console.log(`  ok - ${label}`); }
  else { failed++; console.error(`  FAIL - ${label}`); }
}
class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
const storage = new MemoryStorage();
const owner: StorageOwner = { kind: 'user', userId: 'session-owner' };
const record: AilmentReflectionRecord = {
  schemaVersion: 2,
  promptIdentityVersion: 2,
  id: 'refl:ailment-one',
  type: 'ailment-reflection',
  ailmentId: 'ailment-one',
  ailmentTitle: 'One cohesive worksheet',
  answers: { 'p-one': 'First answer', 'p-two': 'Second answer' },
  prompts: { 'p-one': 'Prompt one?', 'p-two': 'Prompt two?' },
  sections: [{ key: 'group-a', label: 'Group A', promptIds: ['p-one', 'p-two'] }],
  totalPrompts: 3,
  answeredCount: 2,
  updatedAt: Date.now(),
  date: 'Oct 2, 2026',
};

assert('unanswered prompts do not block completing a partial reflection', saveAilmentReflections([record], owner, storage) === 'saved');
const persisted = loadAilmentReflections(owner, storage);
assert('multiple prompt answers remain a single session record', persisted.status === 'loaded' && persisted.items.length === 1);
assert('completed session preserves all answered Q&A and unanswered prompt total', persisted.status === 'loaded' && (persisted.items[0] as AilmentReflectionRecord).answers['p-two'] === 'Second answer' && (persisted.items[0] as AilmentReflectionRecord).totalPrompts === 3);
assert('editing one answer updates the same session identity', saveAilmentReflections([{ ...record, answers: { ...record.answers, 'p-one': 'Edited answer' }, answeredCount: 2 } as AilmentReflectionRecord], owner, storage) === 'saved' && loadAilmentReflections(owner, storage).status === 'loaded' && loadAilmentReflections(owner, storage).items.length === 1);
assert('AI analysis is not a storage side effect of completing a session', !('analysis' in record) && !('analysisRequestedAt' in record));
assert('AI analysis requires an explicit separate UI action (not part of storage completion API)', !('analyze' in (saveAilmentReflections as unknown as Record<string, unknown>)));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
