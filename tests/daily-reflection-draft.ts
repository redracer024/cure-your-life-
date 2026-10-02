import {
  clearReflectionDraft,
  clearReflectionDrafts,
  getReflectionDraftId,
  loadReflectionDraft,
  saveReflectionDraft,
  type DailyReflectionDraft,
} from '../src/lib/storage/reflectionStorage';
import { deleteCurrentAccount } from '../src/lib/account/deleteAccount';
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
const ownerA: StorageOwner = { kind: 'user', userId: 'daily-owner-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'daily-owner-b' };
const draft: DailyReflectionDraft = {
  promptTitle: 'The Quiet You Are Avoiding',
  prompt: 'Why does quiet feel unsafe right now?',
  category: 'Avoidance',
  bodyZone: 'Whole Body',
  entry: 'I wrote a long response\nwith multiple lines.',
  updatedAt: 100,
};
const secondDraft: DailyReflectionDraft = {
  ...draft,
  promptTitle: 'A second prompt',
  prompt: 'What would you like to notice?',
  entry: 'Second prompt work in progress',
  updatedAt: 200,
};

console.log('--- Daily Reflection Drafts ---');
assert('missing draft has explicit missing state', loadReflectionDraft(ownerA, draft.promptTitle, storage).status === 'missing');
assert('draft save succeeds without creating a reflection record', saveReflectionDraft(draft, ownerA, storage) === 'saved');
assert('draft restores full prompt and multiline response', loadReflectionDraft(ownerA, draft.promptTitle, storage).status === 'loaded' && loadReflectionDraft(ownerA, draft.promptTitle, storage).draft?.entry === draft.entry);
assert('draft ids are stable for normalized prompt titles', getReflectionDraftId(draft.promptTitle) === getReflectionDraftId(`  ${draft.promptTitle.toUpperCase()}  `));
assert('other owners do not read this draft', loadReflectionDraft(ownerB, draft.promptTitle, storage).status === 'missing');
assert('another prompt draft can coexist without fragmenting permanent history', saveReflectionDraft(secondDraft, ownerA, storage) === 'saved' && loadReflectionDraft(ownerA, secondDraft.promptTitle, storage).status === 'loaded');
assert('changing prompts preserves the prior draft so it can be resumed later', loadReflectionDraft(ownerA, draft.promptTitle, storage).status === 'loaded');
assert('the latest prompt-switch draft value can replace the earlier autosave', saveReflectionDraft({ ...draft, entry: 'Latest text before leaving', updatedAt: 300 }, ownerA, storage) === 'saved' && loadReflectionDraft(ownerA, draft.promptTitle, storage).status === 'loaded' && loadReflectionDraft(ownerA, draft.promptTitle, storage).draft?.entry === 'Latest text before leaving');
assert('completing a prompt removes only its draft', clearReflectionDraft(ownerA, draft.promptTitle, storage) === 'cleared' && loadReflectionDraft(ownerA, draft.promptTitle, storage).status === 'missing' && loadReflectionDraft(ownerA, secondDraft.promptTitle, storage).status === 'loaded');
assert('restoring an existing prompt draft leaves all drafts unchanged', (() => { const before = [...storage.values.entries()]; loadReflectionDraft(ownerA, secondDraft.promptTitle, storage); return JSON.stringify([...storage.values.entries()]) === JSON.stringify(before); })());
assert('malformed stored draft is safe and not overwritten', (() => { const key = [...storage.values.keys()][0]; storage.setItem(key, '{broken'); return loadReflectionDraft(ownerA, secondDraft.promptTitle, storage).status === 'invalid-data' && saveReflectionDraft(secondDraft, ownerA, storage) === 'write-failed'; })());

const cleanupStorage = new MemoryStorage();
saveReflectionDraft(draft, ownerA, cleanupStorage);
saveReflectionDraft(draft, ownerB, cleanupStorage);
await deleteCurrentAccount('daily-owner-a', {
  requestDelete: async () => new Response('{}', { status: 200 }),
  clearAssessment: () => ({ status: 'cleared' }),
  clearJournal: () => 'cleared',
  clearJournalDraft: () => 'cleared',
  clearReflection: (owner) => clearReflectionDrafts(owner, cleanupStorage),
  clearAilmentReflections: () => 'cleared',
  clearAttachmentEvents: () => 'cleared',
  clearAttachmentSnapshots: () => 'cleared',
  clearAttachmentResult: () => 'cleared',
  clearCurrentSignal: () => 'cleared',
  signOut: async () => {},
  getCurrentUserId: () => 'daily-owner-a',
});
assert('account deletion removes the deleted owner draft', loadReflectionDraft(ownerA, draft.promptTitle, cleanupStorage).status === 'missing');
assert('account deletion preserves a different owner draft', loadReflectionDraft(ownerB, draft.promptTitle, cleanupStorage).status === 'loaded');

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
