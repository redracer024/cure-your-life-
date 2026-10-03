/**
 * BodySignal onboarding domain tests.
 *
 * Covers: first-run detection, draft save/resume, start over, completion
 * (profile create + update), skip and defer semantics, returning users,
 * existing users without a profile, destination mapping, onboarding version,
 * malformed data, and account cleanup.
 */
import {
  ONBOARDING_DESTINATIONS,
  ONBOARDING_VERSION,
  completeOnboarding,
  deferOnboarding,
  hasExistingOwnerData,
  loadOnboardingState,
  resolveOnboardingOffer,
  restartOnboarding,
  saveOnboardingDraft,
  skipOnboarding,
  suggestedDestinations,
  clearOnboardingData,
  ONBOARDING_STORAGE_KEY,
  ONBOARDING_STORAGE_VERSION,
} from '../src/lib/profile/onboarding';
import { clearProfileData, hasProfile, loadProfile } from '../src/lib/profile/profileStorage';
import { saveJournalEntries } from '../src/lib/storage/journalStorage';
import { createPersonContext } from '../src/lib/relationships/personContext';
import { addPracticeFavorite } from '../src/lib/practices/practiceStorage';
import type { OnboardingDraft } from '../src/lib/profile/onboarding';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string): void { this.map.set(key, value); }
  removeItem(key: string): void { this.map.delete(key); }
  keys(): string[] { return Array.from(this.map.keys()); }
}

const ownerA: StorageOwner = { kind: 'user', userId: 'user-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'user-b' };

// ---------------------------------------------------------------------------
console.log('1. first-run state and draft saving');
{
  const storage = new MemoryStorage();
  const state = loadOnboardingState(ownerA, storage);
  assert('1.1 missing state reads as missing', state.status === 'missing');
  const offer = resolveOnboardingOffer(ownerA, storage);
  assert('1.2 brand-new owner gets the new-user offer', offer.offer === 'new-user');
  assert('1.3 draft save moves state to in-progress', saveOnboardingDraft(ownerA, { step: 2, preferredName: 'Nick' }, storage).status === 'ok');
  const saved = loadOnboardingState(ownerA, storage);
  assert('1.4 draft persists name and step', saved.value?.status === 'in-progress' && saved.value.draft.preferredName === 'Nick' && saved.value.currentStep === 2);
  assert('1.5 onboarding version stamped', saved.value?.onboardingVersion === ONBOARDING_VERSION);
  assert('1.6 storage key namespaced', storage.keys().some((key) => key.startsWith(`${ONBOARDING_STORAGE_KEY}:${ONBOARDING_STORAGE_VERSION}:user:`)));
  assert('1.7 invalid step rejected', saveOnboardingDraft(ownerA, { step: 9 }, storage).status === 'invalid-data');
  assert('1.8 invalid name rejected in draft', saveOnboardingDraft(ownerA, { step: 2, preferredName: 'x'.repeat(99) }, storage).status === 'invalid-data');
  assert('1.9 more than 4 goals rejected', saveOnboardingDraft(ownerA, { step: 3, primaryGoals: ['understand-body', 'journal-and-track', 'mostly-curious', 'help-when-overwhelmed', 'make-sense-of-symptoms'] }, storage).status === 'invalid-data');
  assert('1.10 unknown destination rejected', saveOnboardingDraft(ownerA, { step: 5, initialPath: 'moon' as never }, storage).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('2. resume a partial draft');
{
  const storage = new MemoryStorage();
  saveOnboardingDraft(ownerA, { step: 2, preferredName: 'Nick' }, storage);
  saveOnboardingDraft(ownerA, { step: 3, primaryGoals: ['understand-relationships'] }, storage);
  saveOnboardingDraft(ownerA, { step: 4, currentFocus: ['attachment'] }, storage);
  const resumed = loadOnboardingState(ownerA, storage);
  assert('2.1 earlier selections survive later steps', resumed.value?.draft.preferredName === 'Nick' && resumed.value?.draft.primaryGoals.join(',') === 'understand-relationships' && resumed.value?.draft.currentFocus.join(',') === 'attachment');
  assert('2.2 current step advances', resumed.value?.currentStep === 4);
  // A closed browser does not lose the draft: nothing else needed to resume.
  const offer = resolveOnboardingOffer(ownerA, storage);
  assert('2.3 in-progress state keeps offering', offer.offer === 'new-user' && offer.state?.status === 'in-progress');

  const restarted = restartOnboarding(ownerA, storage);
  assert('2.4 start over resets the draft and step', restarted.value?.currentStep === 1 && restarted.value?.draft.preferredName === '' && restarted.value?.draft.primaryGoals.length === 0);
}

// ---------------------------------------------------------------------------
console.log('3. completion creates and updates the profile');
{
  const storage = new MemoryStorage();
  const draft: OnboardingDraft = { preferredName: 'Nick', primaryGoals: ['understand-relationships'], currentFocus: ['attachment'], initialPath: 'check-a-message' };
  const result = completeOnboarding(ownerA, draft, storage);
  assert('3.1 completion succeeds', result.status === 'ok');
  const state = loadOnboardingState(ownerA, storage);
  assert('3.2 state completed with timestamp', state.value?.status === 'completed' && typeof state.value.completedAt === 'string');
  const profile = loadProfile(ownerA, storage);
  assert('3.3 profile created by completion', profile.status === 'ok' && profile.profile?.preferredName === 'Nick');
  assert('3.4 profile carries goals, focus, initial path', profile.profile?.onboarding.primaryGoals.join(',') === 'understand-relationships' && profile.profile?.onboarding.currentFocus.join(',') === 'attachment' && profile.profile?.onboarding.initialPath === 'check-a-message');
  assert('3.5 profile records the onboarding version', profile.profile?.onboarding.onboardingVersion === ONBOARDING_VERSION);

  // Completing again (e.g. via "Personalize" for an existing profile) updates, not duplicates.
  const again = completeOnboarding(ownerA, { preferredName: 'Nicholas', primaryGoals: ['understand-body'], currentFocus: [] }, storage);
  assert('3.6 re-completion succeeds', again.status === 'ok');
  const updated = loadProfile(ownerA, storage);
  assert('3.7 profile updated, not duplicated', updated.profile?.preferredName === 'Nicholas' && updated.profile?.createdAt === profile.profile?.createdAt);

  assert('3.8 completion with invalid draft fails', completeOnboarding(ownerA, { preferredName: 'x'.repeat(99), primaryGoals: [], currentFocus: [] }, storage).status === 'invalid-data');

  // Owner isolation
  completeOnboarding(ownerB, { preferredName: 'Bee', primaryGoals: [], currentFocus: [] }, storage);
  assert('3.9 owner B profile independent', loadProfile(ownerB, storage).profile?.preferredName === 'Bee');
  assert('3.10 owner A profile untouched', loadProfile(ownerA, storage).profile?.preferredName === 'Nicholas');
}

// ---------------------------------------------------------------------------
console.log('4. skip, defer, and returning users');
{
  const storage = new MemoryStorage();
  saveOnboardingDraft(ownerA, { step: 2, preferredName: 'Nick' }, storage);
  const skipped = skipOnboarding(ownerA, storage);
  assert('4.1 skip records skipped status', skipped.value?.status === 'skipped' && typeof skipped.value?.skippedAt === 'string');
  assert('4.2 skipped users are never auto-offered', resolveOnboardingOffer(ownerA, storage).offer === 'none');
  assert('4.3 skip keeps the draft for a later manual start', skipped.value?.draft.preferredName === 'Nick');
  assert('4.4 skip does not create a profile', hasProfile(ownerA, storage) === false);

  const deferred = deferOnboarding(ownerB, storage);
  assert('4.5 defer records deferred status', deferred.value?.status === 'deferred' && typeof deferred.value?.deferredAt === 'string');
  assert('4.6 deferred users are not nagged', resolveOnboardingOffer(ownerB, storage).offer === 'none');

  // Completed returning users: no flow, no offer.
  completeOnboarding(ownerA, { preferredName: 'Nick', primaryGoals: [], currentFocus: [] }, storage);
  assert('4.7 completed users are not re-offered', resolveOnboardingOffer(ownerA, storage).offer === 'none');
}

// ---------------------------------------------------------------------------
console.log('5. existing users without a profile');
{
  const storage = new MemoryStorage();
  // Existing data, no profile, no onboarding state.
  saveJournalEntries([{ id: 'j-1' }], ownerA, storage);
  assert('5.1 hasExistingOwnerData detects journal entries', hasExistingOwnerData(ownerA, storage) === true);
  assert('5.2 existing data yields the personalize offer (not new-user)', resolveOnboardingOffer(ownerA, storage).offer === 'personalize');

  const practiceStorage = new MemoryStorage();
  addPracticeFavorite(ownerB, 'practice-60-second-orientation', practiceStorage);
  assert('5.3 practice favorites count as existing data', hasExistingOwnerData(ownerB, practiceStorage) === true);

  const peopleStorage = new MemoryStorage();
  createPersonContext(ownerB, { displayName: 'Sam', relationshipType: 'friend' }, peopleStorage);
  assert('5.4 saved people count as existing data', hasExistingOwnerData(ownerB, peopleStorage) === true);

  const emptyStorage = new MemoryStorage();
  assert('5.5 no data means a new-user offer, not personalize', resolveOnboardingOffer(ownerB, emptyStorage).offer === 'new-user');
  assert('5.6 existing data + completed onboarding still no offer', (() => {
    completeOnboarding(ownerA, { preferredName: '', primaryGoals: [], currentFocus: [] }, storage);
    return resolveOnboardingOffer(ownerA, storage).offer === 'none';
  })());
}

// ---------------------------------------------------------------------------
console.log('6. explicit destination mapping');
{
  const none = suggestedDestinations({ primaryGoals: [], currentFocus: [] });
  assert('6.1 no selections still offers Home', none.join(',') === 'home');

  const relationship = suggestedDestinations({ primaryGoals: ['understand-relationships'], currentFocus: [] });
  assert('6.2 relationship goal suggests message check + attachment', relationship.includes('check-a-message') && relationship.includes('explore-attachment'));

  const body = suggestedDestinations({ primaryGoals: ['understand-body'], currentFocus: [] });
  assert('6.3 body goal suggests symptom lookup', body.includes('look-up-symptom'));

  const patterns = suggestedDestinations({ primaryGoals: [], currentFocus: ['repeating-patterns'] });
  assert('6.4 pattern focus suggests pattern exploration', patterns.includes('explore-patterns'));

  const overwhelm = suggestedDestinations({ primaryGoals: ['help-when-overwhelmed'], currentFocus: [] });
  assert('6.5 overwhelm goal suggests Calm & Reset', overwhelm.includes('calm-reset'));

  const journal = suggestedDestinations({ primaryGoals: ['journal-and-track'], currentFocus: [] });
  assert('6.6 journaling goal suggests the journal', journal.includes('journal'));

  const event = suggestedDestinations({ primaryGoals: ['going-through-something'], currentFocus: [] });
  assert('6.7 relationship event adds event reflection', event.includes('tell-what-happened'));

  const both = suggestedDestinations({ primaryGoals: ['understand-body', 'understand-relationships'], currentFocus: [] });
  assert('6.8 multiple selections union their destinations', both.includes('look-up-symptom') && both.includes('check-a-message'));
  assert('6.9 Home always present as an explicit choice', suggestedDestinations({ primaryGoals: ['understand-body'], currentFocus: [] }).includes('home'));
  assert('6.10 destinations have routes', ONBOARDING_DESTINATIONS['check-a-message'].route === 'messageLab' && ONBOARDING_DESTINATIONS['home'].route === 'home');
  assert('6.11 destinations never chosen by hidden algorithm: map is explicit data', Object.keys(ONBOARDING_DESTINATIONS).length === 8);
}

// ---------------------------------------------------------------------------
console.log('7. malformed data tolerance and cleanup');
{
  const storage = new MemoryStorage();
  saveOnboardingDraft(ownerA, { step: 2, preferredName: 'Nick' }, storage);
  const key = storage.keys()[0] ?? '';
  assert('7.1 onboarding key exists', key.startsWith(ONBOARDING_STORAGE_KEY));

  storage.setItem(key, '{not json');
  assert('7.2 invalid JSON reads as invalid-data', loadOnboardingState(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 1, onboardingVersion: ONBOARDING_VERSION, status: 'banana', currentStep: 2, updatedAt: '2026-01-01T00:00:00.000Z', draft: { preferredName: '', primaryGoals: [], currentFocus: [] } }));
  assert('7.3 invalid status reads as invalid-data', loadOnboardingState(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 1, onboardingVersion: ONBOARDING_VERSION, status: 'in-progress', currentStep: 42, updatedAt: '2026-01-01T00:00:00.000Z', draft: { preferredName: '', primaryGoals: [], currentFocus: [] } }));
  assert('7.4 out-of-range step reads as invalid-data', loadOnboardingState(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 2, onboardingVersion: ONBOARDING_VERSION, status: 'in-progress', currentStep: 1, updatedAt: '2026-01-01T00:00:00.000Z', draft: {} }));
  assert('7.5 future schema version fails safe', loadOnboardingState(ownerA, storage).status === 'invalid-data');

  // Operations on malformed state fail safely instead of throwing.
  assert('7.6 skip on malformed state fails safe', skipOnboarding(ownerA, storage).status === 'invalid-data');
  // An EXPLICIT completion is a deliberate user action: it replaces the
  // malformed record with a valid one (repair-by-write), never throws.
  assert('7.7 explicit completion repairs malformed state', completeOnboarding(ownerA, { preferredName: '', primaryGoals: [], currentFocus: [] }, storage).status === 'ok');
  assert('7.8 repaired state reads back valid', loadOnboardingState(ownerA, storage).status === 'ok' && loadOnboardingState(ownerA, storage).value?.status === 'completed');

  // Cleanup removes both onboarding and (via deletion wiring) profile records.
  const fresh = new MemoryStorage();
  completeOnboarding(ownerA, { preferredName: 'Nick', primaryGoals: [], currentFocus: [] }, fresh);
  assert('7.9 cleanup clears onboarding', clearOnboardingData(ownerA, fresh) === 'cleared');
  assert('7.10 cleanup clears profile in the same pass', clearProfileData(ownerA, fresh) === 'cleared');
  assert('7.11 both keys gone', fresh.keys().length === 0);
  assert('7.12 clearing missing keys still reports cleared', clearOnboardingData(ownerB, new MemoryStorage()) === 'cleared');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
