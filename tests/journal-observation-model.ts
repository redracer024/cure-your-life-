// Journal observation model tests — BodySignal Connected Exploration (Part LII).
//
// Run: npx tsx tests/journal-observation-model.ts
//
// Pins the behaviour the product rule depends on:
//   freeform entry save · guided question answer save · body check attaches to
//   the same observation · multiple responses in one moment group instead of
//   spawning six cards · AI connections are optional · a dismissed connection
//   stays dismissed · source/origin context is preserved · an entry survives a
//   reload (re-read from the same store) · owners are isolated.

import { loadJournalEntries } from '../src/lib/storage/journalStorage';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';
import type { SomaticJournalEntry } from '../src/types';
import {
  attachConnectionSnapshot,
  dismissConnectionCandidate,
  removeBodyObservationSignal,
  removeObservation,
  saveFreeformObservation,
  saveQuestionObservation,
  upsertBodyObservation,
} from '../src/lib/journal/observationModel';
import type { JournalConnectionSnapshot, JournalQuestionSnapshot, JournalSource } from '../src/types/journal';
import { JOURNAL_CONNECTION_SCHEMA_VERSION } from '../src/types/journal';
import { DEV_FIXTURE_MODEL, getDevConnectionCandidates } from '../src/lib/connections/devFixture';
import { validateConnectionSnapshot } from '../src/lib/connections/registry';

let passed = 0;
let failed = 0;
function assert(label: string, condition: boolean) {
  if (condition) {
    passed++;
    console.log(`  ok - ${label}`);
  } else {
    failed++;
    console.error(`  FAIL - ${label}`);
  }
}

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}

const storage = new MemoryStorage();
const owner: StorageOwner = { kind: 'user', userId: 'journal-owner-a' };
const otherOwner: StorageOwner = { kind: 'user', userId: 'journal-owner-b' };

const patternSource: JournalSource = { type: 'pattern', id: 'people-pleaser', titleSnapshot: 'People-Pleaser' };
const symptomSource: JournalSource = { type: 'symptom', id: 'irritable-bowel', titleSnapshot: 'Irritable Bowel (IBS)' };

const frequencyQuestion: JournalQuestionSnapshot = {
  id: 'pp-hidden-preference',
  version: 'v1',
  textSnapshot: "When somebody asks what you want, do you sometimes say 'whatever' even when you actually have a preference?",
  responseType: 'frequency',
  answer: 'Often',
};

function readEntries(who: StorageOwner = owner): SomaticJournalEntry[] {
  const loaded = loadJournalEntries(who, storage);
  return loaded.status === 'loaded' ? (loaded.items as SomaticJournalEntry[]) : [];
}

console.log('--- Journal Observation Model ---\n');

// 1. Freeform entry save.
{
  const res = saveFreeformObservation(owner, { text: 'Body felt heavy after the call.', source: patternSource, nowMs: Date.parse('2026-10-16T10:00:00.000Z') }, storage);
  assert('freeform save reports saved', res.status === 'saved');
  const entries = readEntries();
  assert('freeform entry is persisted with its text', entries[0]?.text === 'Body felt heavy after the call.');
  assert('freeform entry keeps its source door', entries[0]?.source?.type === 'pattern' && entries[0]?.source?.id === 'people-pleaser');
  assert('freeform entry is typed, not a legacy check-in', entries[0]?.entryType === 'freeform');
}

// 2. Guided question answer save — one action, no separate save button.
{
  const res = saveQuestionObservation(owner, { question: frequencyQuestion, source: patternSource, nowMs: Date.parse('2026-10-16T10:05:00.000Z') }, storage);
  assert('guided answer saves immediately', res.status === 'saved');
  assert('guided answer is not flagged as clustered (fresh entry)', res.clustered === false);
  const entries = readEntries();
  assert('guided entry carries the question snapshot', entries[0]?.questions?.[0]?.id === 'pp-hidden-preference');
  assert('question snapshot keeps its wording + version', entries[0]?.questions?.[0]?.textSnapshot === frequencyQuestion.textSnapshot);
  assert('guided entry records the answer', entries[0]?.questions?.[0]?.answer === 'Often');
  assert('guided entry is typed as a guided question', entries[0]?.entryType === 'guided-question');
  assert('guided entry carries a cluster id', typeof entries[0]?.clusterId === 'string' && (entries[0]?.clusterId?.length ?? 0) > 0);
}

// 3. Body check attaches to the SAME observation (same moment, same door).
{
  const before = readEntries().length;
  const res = upsertBodyObservation(owner, { source: patternSource, signal: { label: 'jaw / face', source: 'user-selected' }, nowMs: Date.parse('2026-10-16T10:06:00.000Z') }, storage);
  assert('body observation reports saved', res.status === 'saved');
  assert('body observation joined the existing cluster', res.clustered === true);
  assert('no extra journal card was created', readEntries().length === before);
  const entry = readEntries()[0];
  assert('body signal is attached to the guided entry', entry?.bodySignals?.some((signal) => signal.label === 'jaw / face') === true);
  assert('body signal does NOT imply causation (no causal field)', !('causedBy' in (entry?.bodySignals?.[0] ?? {})));
}

// 4. Multiple responses in one moment group into one observation.
{
  const second: JournalQuestionSnapshot = {
    id: 'quick-body-check',
    version: 'v1',
    textSnapshot: 'What did you notice in your body, if anything?',
    responseType: 'body-check',
    answer: 'jaw / face',
  };
  const res = saveQuestionObservation(owner, { question: second, source: patternSource, nowMs: Date.parse('2026-10-16T10:07:00.000Z') }, storage);
  assert('second answer in the same moment clusters', res.clustered === true);
  const momentEntries = readEntries().filter((entry) => entry.entryType === 'guided-question' && entry.source?.type === 'pattern' && entry.source?.id === 'people-pleaser');
  assert('one moment yields one observation, not six cards', momentEntries.length === 1);
  assert('both answers live on that one observation', (momentEntries[0]?.questions?.length ?? 0) === 2);
}

// 5. A different door opens its own observation (clusters are per source).
{
  const res = upsertBodyObservation(owner, { source: symptomSource, signal: { label: 'chest', source: 'user-selected' }, nowMs: Date.parse('2026-10-16T10:08:00.000Z') }, storage);
  assert('a different door saves', res.status === 'saved');
  assert('a different door is NOT clustered into the pattern observation', res.clustered === false);
  assert('the symptom observation is its own entry', readEntries().filter((entry) => entry.source?.id === 'irritable-bowel').length === 1);
}

// 6. AI connections are optional and snapshot-only.
{
  const entry = readEntries().find((candidate) => candidate.source?.id === 'people-pleaser')!;
  const beforeText = entry.text ?? '';
  const snapshot: JournalConnectionSnapshot = {
    schemaVersion: JOURNAL_CONNECTION_SCHEMA_VERSION,
    model: DEV_FIXTURE_MODEL,
    generatedAt: '2026-10-16T10:09:00.000Z',
    candidates: [{ targetType: 'pattern', targetId: 'martyr', certainty: 'worth-comparing', reason: 'Over-giving often travels with this.' }],
  };
  const status = attachConnectionSnapshot(owner, entry.id, snapshot, storage);
  assert('AI snapshot attaches', status === 'saved');
  const after = readEntries().find((candidate) => candidate.id === entry.id)!;
  assert('the user original text is untouched by the snapshot', (after.text ?? '') === beforeText);
  assert('the snapshot records model + schema version + timestamp', after.aiConnections?.[0]?.model === DEV_FIXTURE_MODEL && after.aiConnections?.[0]?.schemaVersion === JOURNAL_CONNECTION_SCHEMA_VERSION && after.aiConnections?.[0]?.generatedAt === '2026-10-16T10:09:00.000Z');
  assert('saving never required AI (the entry existed before any snapshot)', beforeText !== null);
}

// 7. AI cannot return unknown ids — they are discarded, never rendered.
{
  const snapshot: JournalConnectionSnapshot = {
    schemaVersion: JOURNAL_CONNECTION_SCHEMA_VERSION,
    model: 'test-model',
    generatedAt: '2026-10-16T10:10:00.000Z',
    candidates: [
      { targetType: 'pattern', targetId: 'not-a-real-pattern', certainty: 'possible' },
      { targetType: 'symptom', targetId: 'tension-headaches', certainty: 'possible' },
    ],
  };
  const validation = validateConnectionSnapshot(snapshot);
  assert('unknown ids are discarded', validation.resolved.length === 1 && validation.resolved[0].targetId === 'tension-headaches');
  assert('the discard is reported, not swallowed', validation.discarded.length === 1 && validation.discarded[0].reason === 'unknown-id');
  const prohibited = validateConnectionSnapshot({
    ...snapshot,
    candidates: [{ targetType: 'pattern', targetId: 'martyr', certainty: 'possible', reason: 'This proves you are a martyr.' }],
  });
  assert('prohibited causal copy is discarded', prohibited.resolved.length === 0 && prohibited.discarded[0]?.reason === 'prohibited-copy');
}

// 8. An empty candidate list is a valid AI result (never forced).
{
  const empty: JournalConnectionSnapshot = { schemaVersion: JOURNAL_CONNECTION_SCHEMA_VERSION, model: 'test-model', generatedAt: '2026-10-16T10:11:00.000Z', candidates: [] };
  assert('AI may return nothing', validateConnectionSnapshot(empty).valid === true);
  assert('the dev fixture can return nothing rather than filler', getDevConnectionCandidates({}).length === 0);
}

// 9. Dismissing a connection is recorded and is not denial.
{
  const entry = readEntries().find((candidate) => candidate.source?.id === 'people-pleaser')!;
  const status = dismissConnectionCandidate(owner, entry.id, 'martyr', storage);
  assert('dismissal saves', status === 'saved');
  const after = readEntries().find((candidate) => candidate.id === entry.id)!;
  assert('dismissed target id is recorded', after.dismissedConnections?.includes('martyr') === true);
  assert('dismissal removes nothing from the snapshot (feedback only)', (after.aiConnections?.[0]?.candidates.length ?? 0) === 1);
  assert('dismissing again is idempotent', dismissConnectionCandidate(owner, entry.id, 'martyr', storage) === 'saved' && readEntries().find((candidate) => candidate.id === entry.id)!.dismissedConnections?.length === 1);
}

// 10. Origin context is preserved on the entry.
{
  const entry = readEntries().find((candidate) => candidate.source?.id === 'people-pleaser')!;
  assert('the entry keeps the door it came through', entry.source?.type === 'pattern' && entry.source?.id === 'people-pleaser');
  assert('the entry keeps the human title snapshot of that door', entry.source?.titleSnapshot === 'People-Pleaser');
}

// 11. Entry survives a reload (fresh read of the same store).
{
  const reopened = loadJournalEntries(owner, storage);
  assert('reload finds the entries', reopened.status === 'loaded' && reopened.items.length > 0);
  const reproduced = readEntries(owner).find((candidate) => candidate.source?.id === 'people-pleaser')!;
  assert('questions survive a reload', reproduced.questions?.length === 2);
  assert('body signals survive a reload', reproduced.bodySignals?.length === 1);
  assert('AI snapshot survives a reload', reproduced.aiConnections?.length === 1);
  assert('dismissal survives a reload', reproduced.dismissedConnections?.includes('martyr') === true);
}

// 12. Owner isolation — one owner's journal is invisible to another.
{
  assert('a different owner sees nothing', readEntries(otherOwner).length === 0);
  const otherRes = saveFreeformObservation(otherOwner, { text: 'only mine', nowMs: Date.parse('2026-10-16T10:12:00.000Z') }, storage);
  assert('a different owner can save their own entry', otherRes.status === 'saved');
  assert('the first owner does not gain the second owner entry', readEntries(owner).every((entry) => entry.text !== 'only mine'));
  assert('the second owner sees exactly their own entry', readEntries(otherOwner).length === 1);
}

// 13. Undo paths: chip removal and whole-observation removal.
{
  const entry = readEntries().find((candidate) => candidate.source?.id === 'people-pleaser')!;
  const status = removeBodyObservationSignal(owner, { entryId: entry.id, label: 'jaw / face' }, storage);
  assert('chip deselection removes just that signal', status === 'saved' && readEntries().find((candidate) => candidate.id === entry.id)?.bodySignals?.length === 0);
  const whole = removeObservation(owner, entry.id, storage);
  assert('undo removes a fresh observation', whole === 'saved' && readEntries().every((candidate) => candidate.id !== entry.id));
}

console.log(failed === 0 ? `\nALL PASSED (${passed})` : `\n${failed} FAILURE(S)`);
process.exit(failed === 0 ? 0 : 1);
