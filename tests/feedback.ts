/**
 * Product feedback + micro-feedback domain tests.
 *
 * Proves:
 *  - records save with the truthful 'saved-locally' status (no fake delivery)
 *  - all seven categories and the importance scale work
 *  - feature-idea details are optional and structured
 *  - technical context is an allowlist: private content can never ride along
 *  - owner isolation, malformed tolerance, cap limits, account cleanup
 */
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_IMPORTANCE_LEVELS,
  FEEDBACK_RECORD_LIMIT,
  MICRO_FEEDBACK_RECORD_LIMIT,
  saveProductFeedback,
  listProductFeedback,
  deleteProductFeedback,
  saveMicroFeedback,
  listMicroFeedback,
  hasMicroFeedbackForSurface,
  clearFeedbackData,
  isValidTechnicalContext,
  type FeedbackTechnicalContext,
} from '../src/lib/profile/feedbackStorage';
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

const ownerA: StorageOwner = { kind: 'user', userId: 'fb-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'fb-b' };
const anonymous: StorageOwner = { kind: 'anonymous' };

const baseContext: FeedbackTechnicalContext = {
  route: 'feedback',
  deviceClass: 'desktop',
  browserFamily: 'chromium',
  createdAt: '2026-10-03T10:00:00.000Z',
  authState: 'authenticated',
};

// ---------------------------------------------------------------------------
console.log('1. creating feedback with truthful status');
{
  const storage = new MemoryStorage();
  const result = saveProductFeedback(ownerA, {
    category: 'not-working',
    title: 'Button looks off',
    message: 'The save button double-fires sometimes.',
    technicalContext: baseContext,
    createdAt: '2026-10-03T10:01:00.000Z',
  }, storage);
  assert('1.1 save succeeds', result.status === 'ok');
  assert('1.2 submissionStatus is saved-locally, never sent', result.value?.submissionStatus === 'saved-locally');
  assert('1.3 category and title stored', result.value?.category === 'not-working' && result.value?.title === 'Button looks off');
  assert('1.4 technical context attached as given', result.value?.technicalContext.route === 'feedback' && result.value?.technicalContext.authState === 'authenticated');
  assert('1.5 contact permission defaults to false', result.value?.contactPermission === false);
  assert('1.6 record id is namespaced', (result.value?.id ?? '').startsWith('pf_'));

  const all = listProductFeedback(ownerA, storage);
  assert('1.7 list returns the record newest-first', all.status === 'ok' && all.value?.length === 1);

  assert('1.8 unknown category rejected', saveProductFeedback(ownerA, { category: 'shouting' as never, message: 'x', technicalContext: baseContext }, storage).status === 'invalid-data');
  assert('1.9 empty message rejected', saveProductFeedback(ownerA, { category: 'other', message: '   ', technicalContext: baseContext }, storage).status === 'invalid-data');
  assert('1.10 over-long message rejected', saveProductFeedback(ownerA, { category: 'other', message: 'x'.repeat(4001), technicalContext: baseContext }, storage).status === 'invalid-data');
  assert('1.11 over-long title rejected', saveProductFeedback(ownerA, { category: 'other', message: 'ok', title: 'x'.repeat(121), technicalContext: baseContext }, storage).status === 'invalid-data');
  assert('1.12 unknown importance rejected', saveProductFeedback(ownerA, { category: 'other', message: 'ok', importance: 'critical' as never, technicalContext: baseContext }, storage).status === 'invalid-data');
  assert('1.13 malformed technical context rejected', saveProductFeedback(ownerA, { category: 'other', message: 'ok', technicalContext: { ...baseContext, route: '' } }, storage).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('2. categories and importance scale');
{
  const storage = new MemoryStorage();
  let index = 0;
  for (const category of FEEDBACK_CATEGORIES) {
    const result = saveProductFeedback(ownerA, { category, message: `m-${category}`, technicalContext: baseContext, createdAt: `2026-01-0${(index % 9) + 1}T00:00:00.000Z` }, storage);
    assert(`2.${index + 1} category ${category} saves`, result.status === 'ok');
    index++;
  }
  assert('2.8 all seven categories present in storage', listProductFeedback(ownerA, storage).value?.length === FEEDBACK_CATEGORIES.length);
  for (const importance of FEEDBACK_IMPORTANCE_LEVELS) {
    assert(`2.9 importance ${importance} valid`, saveProductFeedback(ownerA, { category: 'idea', message: 'i', importance, technicalContext: baseContext }, storage).status === 'ok');
  }
}

// ---------------------------------------------------------------------------
console.log('3. feature idea details');
{
  const storage = new MemoryStorage();
  const result = saveProductFeedback(ownerA, {
    category: 'idea',
    message: 'Add a weekly summary.',
    featureIdeaDetails: {
      wantsWhat: 'A weekly summary of what I noticed.',
      problemSolved: 'I forget patterns between sessions.',
      expectedLocation: 'My BodySignal',
    },
    technicalContext: baseContext,
  }, storage);
  assert('3.1 idea details stored', result.value?.featureIdeaDetails?.wantsWhat === 'A weekly summary of what I noticed.');
  assert('3.2 all three idea fields stored', result.value?.featureIdeaDetails?.problemSolved === 'I forget patterns between sessions.' && result.value?.featureIdeaDetails?.expectedLocation === 'My BodySignal');

  const partial = saveProductFeedback(ownerA, { category: 'feature-request', message: 'x', featureIdeaDetails: { wantsWhat: 'Only one field' }, technicalContext: baseContext }, storage);
  assert('3.3 partial idea details allowed', partial.status === 'ok' && partial.value?.featureIdeaDetails?.problemSolved === undefined);
  assert('3.4 unknown idea-detail keys rejected', saveProductFeedback(ownerA, { category: 'idea', message: 'x', featureIdeaDetails: { sneaky: 'private note' } as never, technicalContext: baseContext }, storage).status === 'invalid-data');
  const plain = saveProductFeedback(ownerA, { category: 'confusing', message: 'no details needed', technicalContext: baseContext }, storage);
  assert('3.5 non-idea categories save without idea details', plain.status === 'ok' && plain.value?.featureIdeaDetails === undefined);
}

// ---------------------------------------------------------------------------
console.log('4. technical context allowlist — no private content');
{
  assert('4.1 valid context accepted', isValidTechnicalContext(baseContext) === true);
  assert('4.2 unknown keys invalidate the whole context', isValidTechnicalContext({ ...baseContext, journalText: 'private thought' } as never) === false);
  assert('4.3 message draft content rejected', isValidTechnicalContext({ ...baseContext, unsentDraft: 'I never sent this' } as never) === false);
  assert('4.4 assessment answers rejected', isValidTechnicalContext({ ...baseContext, answers: { q1: 'yes' } } as never) === false);
  assert('4.5 invalid authState rejected', isValidTechnicalContext({ ...baseContext, authState: 'superuser' } as never) === false);
  assert('4.6 invalid deviceClass rejected', isValidTechnicalContext({ ...baseContext, deviceClass: 'mainframe' } as never) === false);
  assert('4.7 bad timestamp rejected', isValidTechnicalContext({ ...baseContext, createdAt: 'yesterday' } as never) === false);
  assert('4.8 optional appVersion accepted', isValidTechnicalContext({ ...baseContext, appVersion: '0.0.0' }) === true);
  assert('4.9 save refuses records with private extras', saveProductFeedback(ownerA, { category: 'other', message: 'x', technicalContext: { ...baseContext, journal: 'secret' } as never }, new MemoryStorage()).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('5. owner isolation');
{
  const storage = new MemoryStorage();
  saveProductFeedback(ownerA, { category: 'idea', message: 'a idea', technicalContext: baseContext }, storage);
  saveProductFeedback(ownerB, { category: 'other', message: 'b note', technicalContext: baseContext }, storage);
  saveProductFeedback(anonymous, { category: 'other', message: 'anon note', technicalContext: { ...baseContext, authState: 'anonymous' } }, storage);
  assert('5.1 A sees only their records', listProductFeedback(ownerA, storage).value?.length === 1 && listProductFeedback(ownerA, storage).value?.[0]?.message === 'a idea');
  assert('5.2 B sees only their records', listProductFeedback(ownerB, storage).value?.length === 1 && listProductFeedback(ownerB, storage).value?.[0]?.message === 'b note');
  assert('5.3 anonymous sees only anonymous records', listProductFeedback(anonymous, storage).value?.length === 1 && listProductFeedback(anonymous, storage).value?.[0]?.message === 'anon note');
  deleteProductFeedback(ownerA, listProductFeedback(ownerA, storage).value?.[0]?.id ?? '', storage);
  assert('5.4 deleting A record leaves B untouched', listProductFeedback(ownerB, storage).value?.length === 1);
  assert('5.5 deleting a missing id reports missing', deleteProductFeedback(ownerA, 'pf_nonexistent', storage).status === 'missing');
}

// ---------------------------------------------------------------------------
console.log('6. micro-feedback');
{
  const storage = new MemoryStorage();
  assert('6.1 not asked before first response', hasMicroFeedbackForSurface(ownerA, 'guided-practices-chooser', storage) === false);
  const saved = saveMicroFeedback(ownerA, { surfaceId: 'guided-practices-chooser', response: 'somewhat', note: 'needed a body practice option', createdAt: '2026-10-03T11:00:00.000Z' }, storage);
  assert('6.2 micro feedback saves truthfully', saved.status === 'ok' && saved.value?.submissionStatus === 'saved-locally');
  assert('6.3 note stored', saved.value?.note === 'needed a body practice option');
  assert('6.4 surface marked asked', hasMicroFeedbackForSurface(ownerA, 'guided-practices-chooser', storage) === true);
  assert('6.5 other surface still unasked', hasMicroFeedbackForSurface(ownerA, 'message-lab', storage) === false);
  assert('6.6 invalid response rejected', saveMicroFeedback(ownerA, { surfaceId: 'x', response: 'maybe' as never }, storage).status === 'invalid-data');
  assert('6.7 empty surfaceId rejected', saveMicroFeedback(ownerA, { surfaceId: '', response: 'useful' }, storage).status === 'invalid-data');
  assert('6.8 over-long note rejected', saveMicroFeedback(ownerA, { surfaceId: 'x', response: 'useful', note: 'y'.repeat(401) }, storage).status === 'invalid-data');
  assert('6.9 list returns the record', listMicroFeedback(ownerA, storage).value?.length === 1);
  assert('6.10 owner isolation for micro feedback', listMicroFeedback(ownerB, storage).status === 'missing');

  const capped = new MemoryStorage();
  for (let i = 0; i < MICRO_FEEDBACK_RECORD_LIMIT + 5; i++) {
    saveMicroFeedback(ownerA, { surfaceId: `surface-${i}`, response: 'useful' }, capped);
  }
  assert('6.11 micro feedback capped', listMicroFeedback(ownerA, capped).value?.length === MICRO_FEEDBACK_RECORD_LIMIT);
}

// ---------------------------------------------------------------------------
console.log('7. caps, malformed data, cleanup');
{
  const storage = new MemoryStorage();
  for (let i = 0; i < FEEDBACK_RECORD_LIMIT + 5; i++) {
    saveProductFeedback(ownerA, { category: 'other', message: `msg-${i}`, technicalContext: baseContext, createdAt: `2026-02-${String((i % 27) + 1).padStart(2, '0')}T00:00:00.000Z` }, storage);
  }
  assert('7.1 records capped at the limit', listProductFeedback(ownerA, storage).value?.length === FEEDBACK_RECORD_LIMIT);

  const records = listProductFeedback(ownerA, storage).value ?? [];
  const key = storage.keys()[0] ?? '';
  storage.setItem(key, '{not json');
  assert('7.2 malformed storage reads as invalid-data', listProductFeedback(ownerA, storage).status === 'invalid-data');
  assert('7.3 save on malformed store fails safely (no silent overwrite of unknown data)', saveProductFeedback(ownerA, { category: 'other', message: 'after corruption', technicalContext: baseContext }, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 9, records: [], microFeedback: [] }));
  assert('7.4 future schema version fails safe', listProductFeedback(ownerA, storage).status === 'invalid-data');
  storage.setItem(key, JSON.stringify({ schemaVersion: 1, records: [{ id: 'bad', category: 'idea' }], microFeedback: [] }));
  assert('7.5 invalid record shape fails safe', listProductFeedback(ownerA, storage).status === 'invalid-data');
  void records;

  assert('7.6 cleanup clears feedback for the owner', clearFeedbackData(ownerA, storage) === 'cleared');
  assert('7.7 cleanup tolerates missing keys', clearFeedbackData(ownerB, new MemoryStorage()) === 'cleared');
  const cleared = new MemoryStorage();
  clearFeedbackData(ownerA, cleared);
  assert('7.8 empty store after cleanup', listProductFeedback(ownerA, cleared).status === 'missing');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
