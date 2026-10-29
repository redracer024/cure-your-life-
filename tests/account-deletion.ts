/**
 * Account-deletion browser-local cleanup coverage.
 *
 * Proves that deleting owner A clears every owner-scoped personal store for A:
 *  - journal entries
 *  - reflection logs
 *  - ailment reflections + drafts
 *  - attachment events / snapshots / current result
 *  - current signal (symptom text and notes)
 *
 * Negative cases:
 *  - owner B's data survives owner A's deletion (shared browser profile)
 *  - malformed storage entries never break deletion
 *  - missing keys never break deletion
 */
import { deleteCurrentAccount } from '../src/lib/account/deleteAccount';
import type { DeleteAccountDependencies } from '../src/lib/account/deleteAccount';
import {
  saveJournalEntries,
  loadJournalEntries,
  clearJournalEntryDraft,
  getJournalOwnerKey,
} from '../src/lib/storage/journalStorage';
import {
  saveReflectionLogs,
  loadReflectionLogs,
  getReflectionOwnerKey,
} from '../src/lib/storage/reflectionStorage';
import {
  saveAilmentReflections,
  loadAilmentReflections,
  getAilmentReflectionOwnerKey,
  ailmentReflectionDraftKey,
} from '../src/lib/storage/ailmentReflectionStorage';
import { clearCurrentSignal, saveCurrentSignal, loadCurrentSignal, getCurrentSignalOwnerKey, createDefaultSignal } from '../src/lib/storage/currentSignalStorage';
import { saveAttachmentEvent, saveAttachmentEventDraft, listAttachmentEvents, loadAttachmentEventDraft } from '../src/lib/storage/attachmentEventStorage';
import { saveAttachmentSnapshot, listAttachmentSnapshots } from '../src/lib/storage/attachmentJourneyStorage';
import { saveAttachmentResult, loadAttachmentResult } from '../src/lib/storage/attachmentAssessmentStorage';
import { clearJournalEntries } from '../src/lib/storage/journalStorage';
import { clearReflectionLogs } from '../src/lib/storage/reflectionStorage';
import { clearAilmentReflectionData } from '../src/lib/storage/ailmentReflectionStorage';
import { clearAttachmentEvents } from '../src/lib/storage/attachmentEventStorage';
import { clearAttachmentSnapshots } from '../src/lib/storage/attachmentJourneyStorage';
import { clearAttachmentResult } from '../src/lib/storage/attachmentAssessmentStorage';
import { clearPersonContexts, createPersonContext, listPersonContexts } from '../src/lib/relationships/personContext';
import { clearMessageLabRecords, listMessageLabRecords } from '../src/lib/relationships/messageLabStorage';
import { clearPauseRecords, createPauseRecord, listPauseRecords } from '../src/lib/relationships/pauseStorage';
import { clearTimelineEvents, createManualTimelineEvent, listManualTimelineEvents } from '../src/lib/relationships/timelineStorage';
import { addPracticeFavorite, listPracticeFavorites, savePracticeReflection, listPracticeReflections, startPracticeHistory, listPracticeHistory, clearPracticeData } from '../src/lib/practices/practiceStorage';
import { createAndSaveProfile, loadProfile, clearProfileData, PROFILE_STORAGE_KEY, PROFILE_STORAGE_VERSION } from '../src/lib/profile/profileStorage';
import { saveOnboardingDraft, loadOnboardingState, clearOnboardingData, ONBOARDING_STORAGE_KEY, ONBOARDING_STORAGE_VERSION } from '../src/lib/profile/onboarding';
import { clearSetupState } from '../src/lib/profile/setupState';
import { saveProductFeedback, listProductFeedback, saveMicroFeedback, listMicroFeedback, clearFeedbackData, FEEDBACK_STORAGE_KEY, FEEDBACK_STORAGE_VERSION } from '../src/lib/profile/feedbackStorage';
import { savePattern, listSavedPatterns, clearSavedPatternData } from '../src/lib/patterns/savedPatternStorage';
import { getOwnerKey, type StorageLike, type StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  get length(): number {
    return this.map.size;
  }
  keys(): string[] {
    return Array.from(this.map.keys());
  }
}

const ownerA: StorageOwner = { kind: 'user', userId: 'user-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'user-b' };

function makeDeps(storage: StorageLike, deletedIds: string[]): DeleteAccountDependencies {
  return {
    requestDelete: async () => new Response('{}', { status: 200 }),
    clearAssessment: () => ({ status: 'cleared' }),
    clearJournal: (owner) => clearJournalEntries(owner, storage),
    clearJournalDraft: (owner) => clearJournalEntryDraft(owner, storage),
    clearReflection: (owner) => clearReflectionLogs(owner, storage),
    clearAilmentReflections: (owner) => clearAilmentReflectionData(owner, storage),
    clearAttachmentEvents: (owner) => clearAttachmentEvents(owner, storage),
    clearAttachmentSnapshots: (owner) => clearAttachmentSnapshots(owner, storage),
    clearAttachmentResult: (owner) => clearAttachmentResult(owner, storage),
    clearCurrentSignal: (owner) => {
      deletedIds.push(getCurrentSignalOwnerKey(owner));
      return clearCurrentSignal(owner, storage);
    },
    clearPeople: (owner) => clearPersonContexts(owner, storage),
    clearMessageLab: (owner) => clearMessageLabRecords(owner, storage),
    clearPauses: (owner) => clearPauseRecords(owner, storage),
    clearTimeline: (owner) => clearTimelineEvents(owner, storage),
    clearPractices: (owner) => clearPracticeData(owner, storage),
    clearProfile: (owner) => clearProfileData(owner, storage),
    clearOnboarding: (owner) => clearOnboardingData(owner, storage),
    clearSetup: (owner) => clearSetupState(owner, storage),
    clearFeedback: (owner) => clearFeedbackData(owner, storage),
    clearSavedPatterns: (owner) => clearSavedPatternData(owner, storage),
    signOut: async () => {},
    getCurrentUserId: () => 'user-a',
  };
}

function seedOwner(storage: StorageLike, owner: StorageOwner, tag: string): void {
  saveJournalEntries([{ id: `j-${tag}` }], owner, storage);
  storage.setItem(`${getJournalOwnerKey(owner)}:entry-draft:v1`, JSON.stringify({ physicalSymptom: `draft-${tag}` }));
  saveReflectionLogs([{ id: `r-${tag}` }], owner, storage);
  saveAilmentReflections([
    {
      id: `a-${tag}`,
      type: 'ailment-reflection',
      date: 'Jan 1, 2026',
      ailmentId: 'x',
      ailmentTitle: 'X',
      answeredCount: 0,
      totalPrompts: 1,
      sections: [],
      prompts: {},
      answers: {},
    } as never,
  ], owner, storage);
  storage.setItem(ailmentReflectionDraftKey(owner, 'x'), JSON.stringify({ draft: tag }));
  saveCurrentSignal(createDefaultSignal({ symptomText: `signal-${tag}` }), owner, storage);
  createPersonContext(owner, { displayName: `Person ${tag}`, relationshipType: 'friend' }, storage);
  createPauseRecord(owner, { purpose: 'cool-down', startedAt: '2026-01-01T00:00:00.000Z', durationLabel: '20 minutes' }, storage);
  createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-01-01T00:00:00.000Z', title: `Event ${tag}` }, storage);
  saveAttachmentEvent({ id: `ev-${tag}`, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' } as never, owner, storage);
  saveAttachmentEventDraft({ id: `ev-draft-${tag}`, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', eventDescription: `draft-${tag}` }, owner, storage);
  saveAttachmentSnapshot({
    snapshotId: `s-${tag}`,
    createdAt: '2026-01-01T00:00:00.000Z',
    development: false,
    definitionId: 'bodysignal-attachment-assessment',
    definitionVersion: 'attachment-assessment-v3',
    assessmentVersion: 'attachment-assessment-v3',
    scoringVersion: 'bodysignal-scoring-v2',
    scope: 'general',
    relationshipTarget: 'general',
    general: { anxiety: 0.2, avoidance: 0.2 },
    currentRelationship: { anxiety: null, avoidance: null },
    state: { activation: null },
    interpretationReadiness: 'enough-context',
  } as never, owner, storage);
  saveAttachmentResult({ id: `res-${tag}`, createdAt: '2026-01-01' } as never, owner, storage);
  addPracticeFavorite(owner, 'practice-60-second-orientation', storage);
  startPracticeHistory(owner, { practiceId: 'practice-60-second-orientation', mode: 'guided' }, storage);
  savePracticeReflection(owner, { practiceId: 'practice-60-second-orientation', response: 'a-little-calmer' }, storage);
  createAndSaveProfile(owner, { preferredName: `Name ${tag}`, primaryGoals: ['understand-relationships'], currentFocus: ['attachment'] }, storage);
  saveOnboardingDraft(owner, { step: 2, preferredName: `Name ${tag}` }, storage);
  saveProductFeedback(owner, {
    category: 'idea',
    message: `feedback ${tag}`,
    technicalContext: { route: 'home', deviceClass: 'desktop', browserFamily: 'chromium', createdAt: '2026-01-01T00:00:00.000Z', authState: 'authenticated' },
    createdAt: '2026-01-01T00:00:00.000Z',
  }, storage);
  saveMicroFeedback(owner, { surfaceId: 'guided-practices-chooser', response: 'useful', createdAt: '2026-01-01T00:00:00.000Z' }, storage);
  savePattern(owner, 'self-abandoner', undefined, storage);
}

// ---------------------------------------------------------------------------
console.log('1. deleting owner A clears A from every owner-scoped store');
{
  const storage = new MemoryStorage();
  seedOwner(storage, ownerA, 'a');
  const deletedIds: string[] = [];
  const result = await deleteCurrentAccount('user-a', makeDeps(storage, deletedIds));

  assert('1.1 deletion succeeds', result.status === 'deleted');
  assert('1.2 no cleanup warning', result.cleanupWarning === false);
  assert('1.3 journal cleared', loadJournalEntries(ownerA, storage).status === 'missing');
  assert('1.3a unsent journal draft cleared', storage.getItem(`${getJournalOwnerKey(ownerA)}:entry-draft:v1`) === null);
  assert('1.4 reflections cleared', loadReflectionLogs(ownerA, storage).status === 'missing');
  assert('1.5 ailment reflections cleared', loadAilmentReflections(ownerA, storage).status === 'missing');
  assert('1.6 ailment draft cleared', storage.getItem(ailmentReflectionDraftKey(ownerA, 'x')) === null);
  assert('1.7 current signal cleared', loadCurrentSignal(ownerA, storage).status === 'missing');
  assert('1.8 attachment events cleared', listAttachmentEvents(ownerA, {}, storage).events.length === 0);
  assert('1.8a attachment event draft cleared', loadAttachmentEventDraft(ownerA, storage).status === 'missing');
  assert('1.9 attachment snapshots cleared', listAttachmentSnapshots(ownerA, {}, storage).snapshots.length === 0);
  assert('1.10 attachment result cleared', loadAttachmentResult(ownerA, storage).status !== 'loaded');
  assert('1.11 current signal was included in cleanup', deletedIds.includes(getCurrentSignalOwnerKey(ownerA)));
  assert('1.12 person contexts cleared', listPersonContexts(ownerA, storage).status === 'missing');
  assert('1.13 pauses cleared', listPauseRecords(ownerA, storage).status === 'missing');
  assert('1.14 Message Lab history cleared', listMessageLabRecords(ownerA, {}, storage).status === 'missing');
  assert('1.15 manual timeline events cleared', listManualTimelineEvents(ownerA, {}, storage).status === 'missing');
  assert('1.16 practice favorites cleared', listPracticeFavorites(ownerA, storage).status === 'missing');
  assert('1.17 practice history cleared', listPracticeHistory(ownerA, storage).status === 'missing');
  assert('1.18 saved practice reflections cleared', listPracticeReflections(ownerA, storage).status === 'missing');
  assert('1.19 profile cleared', loadProfile(ownerA, storage).status === 'missing');
  assert('1.20 onboarding state cleared', loadOnboardingState(ownerA, storage).status === 'missing');
  assert('1.21 feedback records cleared', listProductFeedback(ownerA, storage).status === 'missing');
  assert('1.22 micro-feedback cleared', listMicroFeedback(ownerA, storage).status === 'missing');
  assert('1.23 saved patterns cleared', listSavedPatterns(ownerA, storage).status === 'missing');
}

// ---------------------------------------------------------------------------
console.log("2. owner B survives owner A's deletion (shared browser profile)");
{
  const storage = new MemoryStorage();
  seedOwner(storage, ownerA, 'a');
  seedOwner(storage, ownerB, 'b');
  const result = await deleteCurrentAccount('user-a', makeDeps(storage, []));

  assert('2.1 deletion succeeds', result.status === 'deleted');
  assert('2.2 B journal survives', loadJournalEntries(ownerB, storage).items.length === 1);
  assert('2.2a B unsent journal draft survives', storage.getItem(`${getJournalOwnerKey(ownerB)}:entry-draft:v1`) !== null);
  assert('2.3 B reflections survive', loadReflectionLogs(ownerB, storage).items.length === 1);
  assert('2.4 B ailment reflections survive', loadAilmentReflections(ownerB, storage).items.length === 1);
  assert('2.5 B ailment draft survives', storage.getItem(ailmentReflectionDraftKey(ownerB, 'x')) !== null);
  assert('2.6 B current signal survives', loadCurrentSignal(ownerB, storage).status === 'loaded');
  assert('2.7 B attachment events survive', listAttachmentEvents(ownerB, {}, storage).events.length === 1);
  assert('2.7a B attachment event draft survives', loadAttachmentEventDraft(ownerB, storage).status === 'loaded');
  assert('2.8 B attachment snapshots survive', listAttachmentSnapshots(ownerB, {}, storage).snapshots.length === 1);
  assert('2.9 A is cleared', loadJournalEntries(ownerA, storage).status === 'missing');
  assert('2.10 owner B people survive', listPersonContexts(ownerB, storage).status === 'ok' && listPersonContexts(ownerB, storage).value[0]?.displayName === 'Person b');
  assert('2.11 owner B pause survives', listPauseRecords(ownerB, storage).status === 'ok');
  assert('2.12 owner B manual timeline events survive', listManualTimelineEvents(ownerB, {}, storage).status === 'ok' && listManualTimelineEvents(ownerB, {}, storage).value.length === 1);
  assert('2.13 A manual timeline events cleared', listManualTimelineEvents(ownerA, {}, storage).status === 'missing');
  assert('2.14 owner B practice favorites survive', listPracticeFavorites(ownerB, storage).status === 'ok' && listPracticeFavorites(ownerB, storage).status === 'ok');
  assert('2.15 owner B practice history survives', listPracticeHistory(ownerB, storage).status === 'ok');
  assert('2.16 owner B saved practice reflections survive', listPracticeReflections(ownerB, storage).status === 'ok');
  assert('2.17 A practice favorites cleared', listPracticeFavorites(ownerA, storage).status === 'missing');
  assert('2.18 owner B profile survives', loadProfile(ownerB, storage).status === 'ok' && loadProfile(ownerB, storage).profile?.preferredName === 'Name b');
  assert('2.19 owner B onboarding survives', loadOnboardingState(ownerB, storage).status === 'ok' && loadOnboardingState(ownerB, storage).value?.draft.preferredName === 'Name b');
  assert('2.20 owner B feedback survives', listProductFeedback(ownerB, storage).status === 'ok' && listProductFeedback(ownerB, storage).value?.length === 1);
  assert('2.21 owner B micro-feedback survives', listMicroFeedback(ownerB, storage).status === 'ok' && listMicroFeedback(ownerB, storage).value?.length === 1);
  assert('2.22 owner B saved patterns survive', listSavedPatterns(ownerB, storage).status === 'ok' && listSavedPatterns(ownerB, storage).value?.length === 1);
}

// ---------------------------------------------------------------------------
console.log('3. malformed storage never breaks deletion');
{
  const storage = new MemoryStorage();
  storage.setItem(getJournalOwnerKey(ownerA), '{not json');
  storage.setItem(`${getJournalOwnerKey(ownerA)}:entry-draft:v1`, '{not json');
  storage.setItem(getReflectionOwnerKey(ownerA), '[1,2,');
  storage.setItem(getAilmentReflectionOwnerKey(ownerA), '"just a string"');
  storage.setItem(ailmentReflectionDraftKey(ownerA, 'y'), 'nonsense');
  storage.setItem(getCurrentSignalOwnerKey(ownerA), '\u0000\u0000');
  createManualTimelineEvent(ownerA, { eventType: 'conflict', occurredAt: '2026-01-01T00:00:00.000Z', title: 'malformed neighbor' }, storage);
  const timelineKey = [...storage.keys()].find((key) => key.startsWith('bodysignal-relationship-timeline')) ?? '';
  storage.setItem(timelineKey, '}{not json');
  addPracticeFavorite(ownerA, 'practice-60-second-orientation', storage);
  const practiceKey = [...storage.keys()].find((key) => key.startsWith('bodysignal-guided-practices')) ?? '';
  storage.setItem(practiceKey, '}{not json');
  const anonymousFeedbackKey = getOwnerKey(FEEDBACK_STORAGE_KEY, FEEDBACK_STORAGE_VERSION, { kind: 'anonymous' });
  storage.setItem(anonymousFeedbackKey, '}{not json');
  const result = await deleteCurrentAccount('user-a', makeDeps(storage, []));
  assert('3.1 deletion still succeeds', result.status === 'deleted');
  assert('3.1a malformed journal draft cleanup does not crash', result.cleanupWarning === false);
  assert('3.2 malformed journal key removed', storage.getItem(getJournalOwnerKey(ownerA)) === null);
  assert('3.2a malformed journal draft removed', storage.getItem(`${getJournalOwnerKey(ownerA)}:entry-draft:v1`) === null);
  assert('3.3 malformed signal key removed', storage.getItem(getCurrentSignalOwnerKey(ownerA)) === null);
  assert('3.3a malformed timeline data does not block cleanup', result.cleanupWarning === false && storage.getItem(timelineKey) === null);
  assert('3.4 malformed practice data does not block cleanup', result.cleanupWarning === false && storage.getItem(practiceKey) === null);
  createAndSaveProfile(ownerA, { preferredName: 'Anyone' }, storage);
  saveOnboardingDraft(ownerA, { step: 1 }, storage);
  saveProductFeedback(ownerA, { category: 'other', message: 'x', technicalContext: { route: 'home', deviceClass: 'desktop', browserFamily: 'chromium', createdAt: '2026-01-01T00:00:00.000Z', authState: 'anonymous' } }, storage);
  const profileKey = getOwnerKey(PROFILE_STORAGE_KEY, PROFILE_STORAGE_VERSION, ownerA);
  const onboardingKey = getOwnerKey(ONBOARDING_STORAGE_KEY, ONBOARDING_STORAGE_VERSION, ownerA);
  const realFeedbackKey = getOwnerKey(FEEDBACK_STORAGE_KEY, FEEDBACK_STORAGE_VERSION, ownerA);
  storage.setItem(profileKey, '}{not json');
  storage.setItem(onboardingKey, '}{not json');
  storage.setItem(realFeedbackKey, '}{not json');
  const savedPatternsKey = getOwnerKey('bodysignal-saved-patterns', 'v1', ownerA);
  storage.setItem(savedPatternsKey, '}{not json');
  const malformedResult = await deleteCurrentAccount('user-a', makeDeps(storage, []));
  assert('3.5 malformed profile/onboarding/feedback data does not block cleanup', malformedResult.status === 'deleted' && malformedResult.cleanupWarning === false);
  assert('3.6 malformed profile key removed', storage.getItem(profileKey) === null);
  assert('3.7 malformed onboarding key removed', storage.getItem(onboardingKey) === null);
  assert('3.8 malformed feedback key removed', storage.getItem(realFeedbackKey) === null);
  assert('3.8a malformed saved-patterns key removed', storage.getItem(savedPatternsKey) === null);
  assert('3.9 unrelated anonymous feedback key untouched by owner A deletion', storage.getItem(anonymousFeedbackKey) === '}{not json');
}

// ---------------------------------------------------------------------------
console.log('4. missing keys never break deletion');
{
  const storage = new MemoryStorage();
  const result = await deleteCurrentAccount('user-a', makeDeps(storage, []));
  assert('4.1 deletion succeeds on empty storage', result.status === 'deleted');
  assert('4.2 no cleanup warning for absent keys', result.cleanupWarning === false);
}

// ---------------------------------------------------------------------------
console.log('5. sign-out and request failure paths');
{
  const storage = new MemoryStorage();
  seedOwner(storage, ownerA, 'a');
  let signedOut = false;
  const result = await deleteCurrentAccount('user-a', {
    ...makeDeps(storage, []),
    signOut: async () => {
      signedOut = true;
    },
    getCurrentUserId: () => 'user-a',
  });
  assert('5.1 current user is signed out', signedOut && result.status === 'deleted' && result.signedOut);

  const networkResult = await deleteCurrentAccount('user-a', {
    ...makeDeps(storage, []),
    requestDelete: async () => {
      throw new Error('offline');
    },
  });
  assert('5.2 network failure reported without cleanup', networkResult.status === 'network-error' && networkResult.cleanupWarning === false);

  const serverResult = await deleteCurrentAccount('user-a', {
    ...makeDeps(storage, []),
    requestDelete: async () => new Response('nope', { status: 500 }),
  });
  assert('5.3 server failure reported without cleanup', serverResult.status === 'server-error' && serverResult.cleanupWarning === false);

  const blankResult = await deleteCurrentAccount('   ', makeDeps(storage, []));
  assert('5.4 blank user id rejected', blankResult.status === 'server-error');
}

// ---------------------------------------------------------------------------
console.log('6. a throwing store marks cleanupWarning but does not abort the rest');
{
  const storage = new MemoryStorage();
  seedOwner(storage, ownerA, 'a');
  const result = await deleteCurrentAccount('user-a', {
    ...makeDeps(storage, []),
    clearJournal: () => {
      throw new Error('storage exploded');
    },
    clearJournalDraft: () => 'cleared',
  });
  assert('6.1 deletion still completes', result.status === 'deleted');
  assert('6.2 cleanup warning raised', result.cleanupWarning === true);
  assert('6.3 remaining stores still cleared', loadCurrentSignal(ownerA, storage).status === 'missing');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
