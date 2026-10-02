import {
  clearAttachmentEvents,
  loadAttachmentEventDraft,
  saveAttachmentEventDraft,
} from '../src/lib/storage/attachmentEventStorage';
import type { AttachmentEventRecord } from '../src/types/attachment';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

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
const owner: StorageOwner = { kind: 'user', userId: 'event-draft-owner' };
const other: StorageOwner = { kind: 'user', userId: 'event-draft-other' };
const event: AttachmentEventRecord = {
  id: 'draft-event',
  createdAt: '2026-10-02T00:00:00.000Z',
  updatedAt: '2026-10-02T00:01:00.000Z',
  eventDescription: 'One event across eight prompts',
  interpretedMeaning: 'I had more than one interpretation',
};

assert('draft writes successfully', saveAttachmentEventDraft(event, owner, storage) === 'saved');
const restored = loadAttachmentEventDraft(owner, storage);
assert('one draft restores all populated answers', restored.status === 'loaded' && restored.event.eventDescription === event.eventDescription && restored.event.interpretedMeaning === event.interpretedMeaning);
assert('another owner cannot read the draft', loadAttachmentEventDraft(other, storage).status === 'missing');
assert('draft is one item, not one record per field', storage.values.size === 1);
assert('empty fields remain optional', restored.status === 'loaded' && restored.event.strategySignals === undefined);
assert('malformed draft is reported safely', (() => { const key = [...storage.values.keys()][0]; storage.setItem(key, '{bad'); return loadAttachmentEventDraft(owner, storage).status === 'invalid-data'; })());
assert('owner cleanup removes draft', clearAttachmentEvents(owner, storage) === 'cleared' && loadAttachmentEventDraft(owner, storage).status === 'missing');

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
