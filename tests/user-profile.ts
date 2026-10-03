/**
 * BodySignal profile domain + storage tests.
 *
 * Covers: create profile, preferred name validation, goal/focus updates,
 * permission toggles, reset personalization, owner isolation, malformed data
 * tolerance, and the v0 -> v1 schema migration path.
 */
import {
  DEFAULT_PREFERENCES,
  DEFAULT_PERSONALIZATION_PERMISSIONS,
  PREFERRED_NAME_MAX_LENGTH,
  applyProfileUpdate,
  createProfile,
  resetPersonalizationInPlace,
  validatePreferredName,
} from '../src/lib/profile/userProfile';
import {
  clearProfileData,
  createAndSaveProfile,
  hasProfile,
  loadProfile,
  resetPersonalization,
  saveProfile,
  updateProfile,
  PROFILE_STORAGE_KEY,
  PROFILE_STORAGE_VERSION,
} from '../src/lib/profile/profileStorage';
import type { BodySignalProfile } from '../src/lib/profile/userProfile';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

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
  getItem(key: string): string | null { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string): void { this.map.set(key, value); }
  removeItem(key: string): void { this.map.delete(key); }
  keys(): string[] { return Array.from(this.map.keys()); }
}

const ownerA: StorageOwner = { kind: 'user', userId: 'user-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'user-b' };
const anonymous: StorageOwner = { kind: 'anonymous' };
const FIXED_NOW = () => '2026-10-03T12:00:00.000Z';

// ---------------------------------------------------------------------------
console.log('1. profile creation');
{
  const profile = createProfile(ownerA, {
    preferredName: 'Nick',
    primaryGoals: ['understand-relationships', 'journal-and-track'],
    currentFocus: ['attachment'],
    initialPath: 'check-a-message',
    onboardingVersion: 'onboarding-v1',
  }, FIXED_NOW);
  assert('1.1 profile created', profile !== null);
  assert('1.2 schema version present', profile?.schemaVersion === 1);
  assert('1.3 owner id is the hashed namespace, never the raw user id', profile?.ownerId !== 'user-a' && (profile?.ownerId.includes('user-a') === false));
  assert('1.4 timestamps set', profile?.createdAt === FIXED_NOW() && profile?.updatedAt === FIXED_NOW());
  assert('1.5 name stored', profile?.preferredName === 'Nick');
  assert('1.6 goals stored', profile?.onboarding.primaryGoals.join(',') === 'understand-relationships,journal-and-track');
  assert('1.7 focus stored', profile?.onboarding.currentFocus.join(',') === 'attachment');
  assert('1.8 initial path stored', profile?.onboarding.initialPath === 'check-a-message');
  assert('1.9 onboarding marked completed', profile?.onboarding.completed === true && profile?.onboarding.completedAt === FIXED_NOW());
  assert('1.10 onboarding version recorded', profile?.onboarding.onboardingVersion === 'onboarding-v1');
  assert('1.11 conservative permission defaults', JSON.stringify(profile?.personalization) === JSON.stringify(DEFAULT_PERSONALIZATION_PERMISSIONS));
  assert('1.12 permission defaults: Message Lab OFF', profile?.personalization.useMessageLabHistory === false);
  assert('1.13 permission defaults: Timeline OFF', profile?.personalization.useTimelineHistory === false);
  assert('1.14 preference defaults', profile?.preferences.personalizationEnabled === true && profile?.preferences.greetingEnabled === true);

  const anonymousProfile = createProfile(anonymous, { preferredName: 'Anon' }, FIXED_NOW);
  assert('1.15 anonymous owner gets its own namespace', anonymousProfile !== null && anonymousProfile.ownerId !== profile?.ownerId);
  assert('1.16 unknown goal ids are filtered', createProfile(ownerA, { primaryGoals: ['not-a-goal' as never] }, FIXED_NOW)?.onboarding.primaryGoals.length === 0);
}

// ---------------------------------------------------------------------------
console.log('2. preferred name validation');
{
  const nameValue = (input: unknown): string => {
    const result = validatePreferredName(input);
    return result.ok === true ? result.value : `<<invalid>>`;
  };
  const nameOk = (input: unknown): boolean => validatePreferredName(input).ok === true;
  assert('2.1 plain name accepted', nameOk('Nick') && nameValue('Nick') === 'Nick');
  assert('2.2 whitespace trimmed and collapsed', nameValue('  Nick   Bos ') === 'Nick Bos');
  assert('2.3 empty string is valid (name is optional)', nameOk('') && nameValue('') === '');
  assert('2.4 undefined is valid (optional)', nameOk(undefined));
  assert('2.5 over-long name rejected', nameOk('a'.repeat(PREFERRED_NAME_MAX_LENGTH + 1)) === false);
  assert('2.6 max-length name accepted', nameOk('a'.repeat(PREFERRED_NAME_MAX_LENGTH)) === true);
  assert('2.7 control characters stripped', nameValue('Ni\u0000ck') === 'Nick');
  assert('2.8 non-string rejected', nameOk(42) === false);
  assert('2.9 no name inference from email', nameValue('nick@example.com') === 'nick@example.com' && createProfile(ownerA, {})?.preferredName === undefined);
  assert('2.10 createProfile with invalid name fails closed', createProfile(ownerA, { preferredName: 'x'.repeat(99) }, FIXED_NOW) === null);
}

// ---------------------------------------------------------------------------
console.log('3. storage round-trip and updates');
{
  const storage = new MemoryStorage();
  const created = createAndSaveProfile(ownerA, { preferredName: 'Nick', primaryGoals: ['understand-body'] }, storage);
  assert('3.1 create-and-save succeeds', created.status === 'ok');
  const loaded = loadProfile(ownerA, storage);
  assert('3.2 load returns the saved profile', loaded.status === 'ok' && loaded.profile?.preferredName === 'Nick');
  assert('3.3 storage key carries base + version + owner namespace', storage.keys().some((key) => key.startsWith(`${PROFILE_STORAGE_KEY}:${PROFILE_STORAGE_VERSION}:user:`)));
  assert('3.4 hasProfile true after save', hasProfile(ownerA, storage) === true);
  assert('3.5 hasProfile false for other owner', hasProfile(ownerB, storage) === false);

  const updated = updateProfile(ownerA, { primaryGoals: ['understand-relationships'], currentFocus: ['communication'] }, storage);
  assert('3.6 goals/focus update', updated.status === 'ok' && updated.profile?.onboarding.primaryGoals.join(',') === 'understand-relationships' && updated.profile?.onboarding.currentFocus.join(',') === 'communication');
  assert('3.7 updatedAt moves on update', updated.profile?.updatedAt !== updated.profile?.createdAt);
  assert('3.8 createdAt preserved across update', updated.profile?.createdAt === created.profile?.createdAt);

  const toggled = updateProfile(ownerA, { personalization: { useMessageLabHistory: true, useTimelineHistory: true } }, storage);
  assert('3.9 permission toggles persist', toggled.profile?.personalization.useMessageLabHistory === true && toggled.profile?.personalization.useTimelineHistory === true);
  const toggledOff = updateProfile(ownerA, { personalization: { useMessageLabHistory: false } }, storage);
  assert('3.10 permission can be toggled back off', toggledOff.profile?.personalization.useMessageLabHistory === false);

  const preference = updateProfile(ownerA, { preferences: { greetingEnabled: false, communicationStyle: 'direct' } }, storage);
  assert('3.11 preference update', preference.profile?.preferences.greetingEnabled === false && preference.profile?.preferences.communicationStyle === 'direct');
  const badPreference = updateProfile(ownerA, { preferences: { greetingEnabled: 'yes' as never } }, storage);
  assert('3.12 invalid preference rejected', badPreference.status === 'invalid-data');
  assert('3.13 invalid preference left profile untouched', loadProfile(ownerA, storage).profile?.preferences.greetingEnabled === false);

  assert('3.14 update on missing profile does not create one', updateProfile(ownerB, { preferredName: 'B' }, storage).status === 'missing' && hasProfile(ownerB, storage) === false);
  assert('3.15 invalid update payload rejected', updateProfile(ownerA, { preferredName: 'x'.repeat(999) }, storage).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('4. applyProfileUpdate and reset (pure helpers)');
{
  const base = createProfile(ownerA, { preferredName: 'Nick', primaryGoals: ['understand-body'], currentFocus: ['body-symptoms'] }, FIXED_NOW)!;
  const renamed = applyProfileUpdate(base, { preferredName: '   ' }, FIXED_NOW);
  assert('4.1 clearing the name is allowed (optional)', renamed.ok === true && (renamed.ok === true ? renamed.profile.preferredName === undefined : false));
  const bad = applyProfileUpdate(base, { primaryGoals: ['made-up' as never] }, FIXED_NOW);
  assert('4.2 unknown goal rejected with error', bad.ok === false && (bad.ok === false ? bad.error.length > 0 : false));

  const snapshotish = { ...base, createdAt: base.createdAt };
  const reset = resetPersonalizationInPlace(snapshotish, FIXED_NOW);
  assert('4.3 reset clears goals and focus', reset.onboarding.primaryGoals.length === 0 && reset.onboarding.currentFocus.length === 0);
  assert('4.4 reset keeps the preferred name', reset.preferredName === 'Nick');
  assert('4.5 reset keeps the onboarding completion marker', reset.onboarding.completed === true);
  assert('4.6 reset restores default permissions', JSON.stringify(reset.personalization) === JSON.stringify(DEFAULT_PERSONALIZATION_PERMISSIONS));
  assert('4.7 reset restores default preferences', JSON.stringify(reset.preferences) === JSON.stringify(DEFAULT_PREFERENCES));
  assert('4.8 reset bumps updatedAt', reset.updatedAt === FIXED_NOW());
}

// ---------------------------------------------------------------------------
console.log('5. resetPersonalization via storage');
{
  const storage = new MemoryStorage();
  createAndSaveProfile(ownerA, { preferredName: 'Nick', primaryGoals: ['understand-body'] }, storage);
  updateProfile(ownerA, { personalization: { useTimelineHistory: true }, preferences: { greetingEnabled: false } }, storage);
  const result = resetPersonalization(ownerA, storage);
  assert('5.1 reset succeeds', result.status === 'ok');
  assert('5.2 goals cleared', result.profile?.onboarding.primaryGoals.length === 0);
  assert('5.3 name kept', result.profile?.preferredName === 'Nick');
  assert('5.4 permissions back to defaults', result.profile?.personalization.useTimelineHistory === false);
  assert('5.5 greeting preference back to default', result.profile?.preferences.greetingEnabled === true);
}

// ---------------------------------------------------------------------------
console.log('6. owner isolation');
{
  const storage = new MemoryStorage();
  createAndSaveProfile(ownerA, { preferredName: 'Alice' }, storage);
  createAndSaveProfile(ownerB, { preferredName: 'Bob' }, storage);
  createAndSaveProfile(anonymous, { preferredName: 'Guest' }, storage);
  assert('6.1 A sees only A', loadProfile(ownerA, storage).profile?.preferredName === 'Alice');
  assert('6.2 B sees only B', loadProfile(ownerB, storage).profile?.preferredName === 'Bob');
  assert('6.3 anonymous sees only anonymous', loadProfile(anonymous, storage).profile?.preferredName === 'Guest');
  updateProfile(ownerA, { preferredName: 'Alicia' }, storage);
  assert('6.4 A update does not touch B', loadProfile(ownerB, storage).profile?.preferredName === 'Bob');
  assert('6.5 A update does not touch anonymous', loadProfile(anonymous, storage).profile?.preferredName === 'Guest');
  const tampered = loadProfile(ownerA, storage).profile as BodySignalProfile;
  assert('6.6 saving a profile under a different owner namespace fails closed', saveProfile(ownerB, tampered, storage).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('7. malformed data tolerance');
{
  const storage = new MemoryStorage();
  createAndSaveProfile(ownerA, { preferredName: 'Nick' }, storage);
  const key = storage.keys()[0] ?? '';
  assert('7.1 profile key exists', key.startsWith(PROFILE_STORAGE_KEY));

  storage.setItem(key, '{not json');
  assert('7.2 invalid JSON reads as invalid-data', loadProfile(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 1, profile: { nonsense: true } }));
  assert('7.3 wrong shape reads as invalid-data', loadProfile(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 1, profile: { schemaVersion: 1, ownerId: key, createdAt: 'nope', updatedAt: 'nope', onboarding: {}, preferences: {}, personalization: {} } }));
  assert('7.4 bad timestamps read as invalid-data', loadProfile(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 99, profile: {} }));
  assert('7.5 unknown future schema version fails safe', loadProfile(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, '"just a string"');
  assert('7.6 non-object envelope reads as invalid-data', loadProfile(ownerA, storage).status === 'invalid-data');

  // foreign-owner payload must be rejected: ownerId must match THIS owner's key
  const profileB = createProfile(ownerB, { preferredName: 'Bob' }, FIXED_NOW)!;
  storage.setItem(key, JSON.stringify({ schemaVersion: 1, profile: profileB }));
  assert('7.7 foreign-owner payload rejected as invalid-data', loadProfile(ownerA, storage).status === 'invalid-data');

  storage.setItem(key, '{broken');
  assert('7.8 clearProfileData tolerates malformed data', clearProfileData(ownerA, storage) === 'cleared');
  assert('7.9 cleared key is gone', storage.getItem(key) === null);
  assert('7.10 clearing a missing key still reports cleared', clearProfileData(ownerB, new MemoryStorage()) === 'cleared');
}

// ---------------------------------------------------------------------------
console.log('8. version migration path (v0 -> v1)');
{
  const storage = new MemoryStorage();
  const legacyKey = `${PROFILE_STORAGE_KEY}:v1:user:legacy`;
  storage.setItem(legacyKey, JSON.stringify({
    schemaVersion: 0,
    profile: {
      schemaVersion: 0,
      preferredName: 'Legacy Nick',
      primaryGoals: ['understand-relationships'],
      currentFocus: [],
    },
  }));
  // Load through the same owner namespace the legacy record was written under.
  const migrated = loadProfile(ownerA, storage);
  assert('8.1 v0 record under a different namespace does not leak', migrated.status === 'missing' || migrated.status === 'invalid-data');

  // Write a v0 envelope under owner A's actual key by round-tripping the key.
  createAndSaveProfile(ownerA, { preferredName: 'tmp' }, storage);
  const ownerAKey = storage.keys().find((key) => key !== legacyKey) ?? '';
  storage.setItem(ownerAKey, JSON.stringify({
    schemaVersion: 0,
    profile: { schemaVersion: 0, preferredName: 'Legacy Nick', primaryGoals: ['understand-relationships'], currentFocus: [] },
  }));
  const result = loadProfile(ownerA, storage);
  assert('8.2 v0 envelope migrates to v1', result.status === 'ok' && result.profile?.schemaVersion === 1);
  assert('8.3 migrated name preserved', result.profile?.preferredName === 'Legacy Nick');
  assert('8.4 migrated goals preserved', result.profile?.onboarding.primaryGoals.join(',') === 'understand-relationships');
  assert('8.5 migration supplies defaults for preferences', result.profile?.preferences.personalizationEnabled === DEFAULT_PREFERENCES.personalizationEnabled);
  assert('8.6 migration supplies conservative permission defaults', result.profile?.personalization.useMessageLabHistory === false);
  assert('8.7 migrated record re-saves cleanly as v1', saveProfile(ownerA, result.profile!, storage).status === 'ok');
  assert('8.8 second read is a plain v1 read', loadProfile(ownerA, storage).status === 'ok');

  storage.setItem(ownerAKey, JSON.stringify({ schemaVersion: 0, profile: { schemaVersion: 0, preferredName: 42 } }));
  assert('8.9 garbage v0 record fails closed, never guessed into existence', loadProfile(ownerA, storage).status === 'invalid-data');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
