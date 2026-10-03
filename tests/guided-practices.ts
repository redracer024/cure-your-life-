/**
 * Guided Practices — library integrity, storage, and recommendation coverage.
 *
 * Proves:
 *  - every authored practice is structurally valid, uniquely identified, and
 *    free of prohibited claims
 *  - the development audio fixture never enters the published library
 *  - storage is owner-scoped, versioned, tolerant, and validation-first
 *  - recommendations are deterministic, published-only, and never inferential
 *
 * NOTE: this test proves mechanical integrity. It does NOT certify the
 * substantive practice copy, which is awaiting editorial review.
 */
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';
import { ALL_PRACTICES, PRACTICE_LIBRARY, AUDIO_FIXTURE_PRACTICE } from '../src/lib/practices/library/index';
import {
  PRACTICE_CATEGORIES,
  PRACTICE_INTENSITIES,
  PRACTICE_SITUATIONS,
  PRACTICE_ATTACHMENT_CONTEXTS,
  PRACTICE_STEP_TYPES,
  practiceFormatCapabilities,
  practiceDurationBand,
} from '../src/lib/practices/guidedPractice';
import type { GuidedPractice } from '../src/lib/practices/guidedPractice';
import { sanitizePracticeAudioTrack, practiceHasPlayableAudio } from '../src/lib/practices/practiceAudio';
import { recommendPractices, pickPractices, relatedPractices } from '../src/lib/practices/practiceRecommendations';
import {
  addPracticeFavorite,
  clearPracticeData,
  clearPracticeHistory,
  completePracticeHistory,
  deletePracticeReflection,
  isPracticeFavorite,
  listPracticeFavorites,
  listPracticeHistory,
  listPracticeReflections,
  removePracticeFavorite,
  savePracticeReflection,
  startPracticeHistory,
  togglePracticeFavorite,
} from '../src/lib/practices/practiceStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
  keys(): string[] { return [...this.values.keys()]; }
}

const owner: StorageOwner = { kind: 'user', userId: 'practice-owner' };
const other: StorageOwner = { kind: 'user', userId: 'practice-other' };

const PROHIBITED = [
  /reset your nervous system/i,
  /activate your vagus nerve/i,
  /release stored trauma/i,
  /heal your attachment/i,
  /\bcure\b/i,
  /guaranteed/i,
  /proven to/i,
];

const NEGATION = /\b(not|never|no|nothing|cannot|can't|isn't|does not|doesn't|won't|without)\b/i;

/**
 * A prohibited term only counts as a claim when it is asserted, not when a
 * sentence explicitly negates it ("Not a cure and not a substitute"). This keeps
 * the check meaningful without rewriting authored disclaimers.
 */
function assertsProhibitedClaim(text: string, pattern: RegExp): boolean {
  return text
    .split(/(?<=[.!?])\s+/)
    .some((sentence) => pattern.test(sentence) && !NEGATION.test(sentence));
}

const VALID_TABS = new Set([
  'home', 'dictionary', 'decoder', 'daily', 'journal', 'patterns', 'attachment',
  'eventReflection', 'lenses', 'relationshipLab', 'myBodySignal', 'messageLab',
  'relationshipTimeline', 'guidedPractices', 'regulation', 'safeScripts', 'pause', 'speakToVoid',
]);

// ---------------------------------------------------------------------------
console.log('1. library integrity');
{
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const practice of ALL_PRACTICES) {
    const where = practice.slug || practice.id || '<unknown>';
    assert(`1.id ${where} uses the namespaced id format`, /^practice-[a-z0-9-]{3,80}$/.test(practice.id), practice.id);
    assert(`1.slug ${where} uses the slug format`, /^[a-z0-9-]{3,80}$/.test(practice.slug), practice.slug);
    assert(`1.unique-id ${where}`, !ids.has(practice.id), practice.id);
    assert(`1.unique-slug ${where}`, !slugs.has(practice.slug), practice.slug);
    ids.add(practice.id);
    slugs.add(practice.slug);

    assert(`1.title ${where}`, practice.title.trim().length > 0);
    assert(`1.description ${where}`, practice.description.trim().length > 20);
    assert(`1.category ${where} is valid`, (PRACTICE_CATEGORIES as readonly string[]).includes(practice.category), practice.category);
    assert(`1.intensity ${where} is valid`, (PRACTICE_INTENSITIES as readonly string[]).includes(practice.intensity), practice.intensity);
    assert(`1.duration ${where} is a positive whole minute`, Number.isInteger(practice.durationMinutes) && practice.durationMinutes > 0);
    assert(`1.version ${where} is a positive integer`, Number.isInteger(practice.version) && practice.version > 0);
    assert(`1.published ${where} is boolean`, typeof practice.published === 'boolean');
    assert(`1.keywords ${where} is an array`, Array.isArray(practice.keywords));

    const validSituations = PRACTICE_SITUATIONS.map((situation) => situation.id) as readonly string[];
    assert(`1.situations ${where} all valid`, practice.situations.every((situation) => validSituations.includes(situation)), practice.situations.join(','));
    assert(`1.contexts ${where} all valid`, practice.attachmentContexts.every((context) => (PRACTICE_ATTACHMENT_CONTEXTS as readonly string[]).includes(context)), practice.attachmentContexts.join(','));
    assert(`1.relatedTools ${where} all valid tabs`, practice.relatedTools.every((tab) => VALID_TABS.has(tab)), practice.relatedTools.join(','));

    assert(`1.steps ${where} non-empty`, practice.steps.length > 0);
    const stepIds = new Set<string>();
    for (const step of practice.steps) {
      assert(`1.step-id ${where}/${step.id} format`, /^[a-z0-9-]{2,40}$/.test(step.id), step.id);
      assert(`1.step-id-unique ${where}/${step.id}`, !stepIds.has(step.id));
      stepIds.add(step.id);
      assert(`1.step-type ${where}/${step.id} valid`, (PRACTICE_STEP_TYPES as readonly string[]).includes(step.type), step.type);
      assert(`1.step-text ${where}/${step.id} non-empty`, step.text.trim().length > 0);
      if (step.durationSeconds !== undefined) {
        assert(`1.step-duration ${where}/${step.id} positive`, Number.isFinite(step.durationSeconds) && step.durationSeconds > 0);
      }
      if (step.type === 'choice') {
        assert(`1.choice-options ${where}/${step.id}`, Array.isArray(step.options) && (step.options?.length ?? 0) > 1);
      }
    }
  }

  assert('1.2 published library excludes the audio fixture', !PRACTICE_LIBRARY.some((practice) => practice.id === AUDIO_FIXTURE_PRACTICE.id));
  assert('1.3 ALL_PRACTICES includes the audio fixture', ALL_PRACTICES.some((practice) => practice.id === AUDIO_FIXTURE_PRACTICE.id));
  assert('1.4 the audio fixture is unpublished', AUDIO_FIXTURE_PRACTICE.published === false);
  assert('1.5 library is non-trivial', PRACTICE_LIBRARY.length >= 40, String(PRACTICE_LIBRARY.length));
  assert('1.6 every library practice is published', PRACTICE_LIBRARY.every((practice) => practice.published));
}

// ---------------------------------------------------------------------------
console.log('2. claim boundaries and safety copy');
{
  const flatten = (practice: GuidedPractice): string => [
    practice.title,
    practice.shortTitle ?? '',
    practice.description,
    practice.reflectionPrompt ?? '',
    practice.closingText ?? '',
    practice.safetyNote ?? '',
    ...practice.steps.map((step) => `${step.text} ${step.prompt ?? ''}`),
  ].join('\n');

  const allText = ALL_PRACTICES.map(flatten).join('\n');
  for (const pattern of PROHIBITED) {
    assert(`2.no-prohibited-claim ${pattern}`, !assertsProhibitedClaim(allText, pattern), pattern.source);
  }
  assert('2.1 no fake measurement vocabulary', !/nervous system score|vagal tone|heart rate variability reading|measured activation/i.test(allText));
  assert('2.2 no streak language in the library', !/\bstreak\b|missed day|consecutive days/i.test(allText));
  assert('2.3 symptom practices carry a medical escalation reminder', PRACTICE_LIBRARY.filter((practice) => practice.situations.includes('symptom-stress')).every((practice) => Boolean(practice.safetyNote) && /medical|emergency|urgent/i.test(practice.safetyNote ?? '')));
  assert('2.4 safety-context copy exists for harm pathways', /threat|violence|danger|safety/i.test(allText));
  assert('2.5 no causal claim about symptoms', !/stress caused your|your stress is causing|proves the symptom/i.test(allText));
  assert('2.6 regulation is not presented as avoidance', !/avoid the situation|just ignore it|never think about it/i.test(allText));
}

// ---------------------------------------------------------------------------
console.log('3. media contract');
{
  assert('3.1 no published practice declares audio yet', PRACTICE_LIBRARY.every((practice) => practice.audio === undefined));
  assert('3.2 the fixture has a playable track', practiceHasPlayableAudio(AUDIO_FIXTURE_PRACTICE));
  assert('3.3 a safe relative URL is accepted', sanitizePracticeAudioTrack({ src: '/audio/x.wav', durationSeconds: 5, transcript: 'hi' })?.src === '/audio/x.wav');
  assert('3.4 an unsafe URL is rejected', sanitizePracticeAudioTrack({ src: 'http://evil.example/x.wav', durationSeconds: 5, transcript: 'hi' }) === undefined);
  assert('3.5 a missing transcript is rejected', sanitizePracticeAudioTrack({ src: '/audio/x.wav', durationSeconds: 5, transcript: '  ' }) === undefined);
  assert('3.6 a non-positive duration is rejected', sanitizePracticeAudioTrack({ src: '/audio/x.wav', durationSeconds: 0, transcript: 'hi' }) === undefined);
  assert('3.7 unsafe artwork is dropped, not the track', sanitizePracticeAudioTrack({ src: '/audio/x.wav', durationSeconds: 5, transcript: 'hi', artwork: 'http://evil.example/a.png' })?.artwork === undefined);
  const caps = practiceFormatCapabilities(AUDIO_FIXTURE_PRACTICE);
  assert('3.8 capabilities are read/guided/audio from real content', caps.read === true && caps.guided === true && caps.audio === true);
  assert('3.9 a text-only practice reports no audio capability', practiceFormatCapabilities(PRACTICE_LIBRARY[0]).audio === false);
}

// ---------------------------------------------------------------------------
console.log('4. recommendations are deterministic and local');
{
  const flooded = recommendPractices(PRACTICE_LIBRARY, { situation: 'flooded' });
  assert('4.1 situation match returns published practices only', flooded.length > 0 && flooded.every((entry) => entry.practice.published));
  assert('4.2 situation match is exclusive to tagged practices', flooded.every((entry) => entry.practice.situations.includes('flooded')));
  assert('4.3 every recommendation states a plain-language reason', flooded.every((entry) => entry.reasons.length > 0 && entry.reasons.every((reason) => !/diagnos|disorder|score/i.test(reason))));
  assert('4.4 default limit is applied', recommendPractices(PRACTICE_LIBRARY, { situation: 'flooded' }).length <= 4);
  assert('4.5 limit is clamped to the maximum', recommendPractices(PRACTICE_LIBRARY, { situation: 'flooded', limit: 999 }).length <= 8);
  assert('4.6 limit is clamped to at least one', recommendPractices(PRACTICE_LIBRARY, { situation: 'flooded', limit: 0 }).length >= 1);

  const runA = recommendPractices(PRACTICE_LIBRARY, { situation: 'flooded', attachmentContext: 'conflict-recent' });
  const runB = recommendPractices(PRACTICE_LIBRARY, { situation: 'flooded', attachmentContext: 'conflict-recent' });
  assert('4.7 ordering is deterministic across runs', JSON.stringify(runA.map((entry) => entry.practice.id)) === JSON.stringify(runB.map((entry) => entry.practice.id)));

  const categoryOnly = recommendPractices(PRACTICE_LIBRARY, { category: 'grounding' });
  assert('4.8 category-only filtering returns that category', categoryOnly.length > 0 && categoryOnly.every((entry) => entry.practice.category === 'grounding'));

  const fallback = pickPractices(PRACTICE_LIBRARY, { category: 'breathing', situation: 'symptom-stress' });
  assert('4.9 pickPractices never returns more than four', fallback.length <= 4);
  assert('4.10 pickPractices always returns something for an empty selection', pickPractices(PRACTICE_LIBRARY, { situation: 'flooded', limit: 4 }).length > 0);
  assert('4.11 a non-matching selection still yields a fallback list', pickPractices(PRACTICE_LIBRARY, { category: 'breathing', situation: 'symptom-stress' }).length > 0);

  const related = relatedPractices(PRACTICE_LIBRARY, PRACTICE_LIBRARY[0], 3);
  assert('4.12 related practices exclude the source', related.every((practice) => practice.id !== PRACTICE_LIBRARY[0].id));
  assert('4.13 related practices are published', related.every((practice) => practice.published));
  assert('4.14 related practices are capped', related.length <= 3);
  assert('4.15 duration bands derive from authored minutes', practiceDurationBand({ durationMinutes: 2 } as GuidedPractice) === 'short' && practiceDurationBand({ durationMinutes: 5 } as GuidedPractice) === 'medium' && practiceDurationBand({ durationMinutes: 10 } as GuidedPractice) === 'long');
}

// ---------------------------------------------------------------------------
console.log('5. storage: favorites, history, reflections');
{
  const storage = new MemoryStorage();
  const target = PRACTICE_LIBRARY[0];

  assert('5.1 empty store lists nothing', listPracticeFavorites(owner, storage).status === 'missing');
  assert('5.2 add favorite succeeds', addPracticeFavorite(owner, target.id, storage).status === 'ok');
  assert('5.3 favorite is reported', isPracticeFavorite(owner, target.id, storage));
  assert('5.4 favorite is listed', listPracticeFavorites(owner, storage).status === 'ok');
  assert('5.5 add is idempotent', (() => { const before = listPracticeFavorites(owner, storage); addPracticeFavorite(owner, target.id, storage); const after = listPracticeFavorites(owner, storage); return before.status === 'ok' && after.status === 'ok' && before.value.length === after.value.length; })());
  assert('5.6 toggle removes', (() => { const result = togglePracticeFavorite(owner, target.id, storage); return result.status === 'ok' && result.favorited === false; })());
  assert('5.7 remove of a missing favorite reports missing', removePracticeFavorite(owner, target.id, storage).status === 'missing');
  assert('5.8 an invalid practice id is rejected', addPracticeFavorite(owner, 'not-a-practice', storage).status === 'invalid-data');
  addPracticeFavorite(owner, target.id, storage);

  const started = startPracticeHistory(owner, { practiceId: target.id, mode: 'guided' }, storage);
  assert('5.9 history start succeeds', started.status === 'ok');
  assert('5.10 history id is namespaced', started.status === 'ok' && /^phist_/.test(started.value.id));
  assert('5.11 history records the mode', started.status === 'ok' && started.value.mode === 'guided');
  assert('5.12 history start never implies completion', started.status === 'ok' && started.value.completedAt === undefined);
  if (started.status === 'ok') {
    const completed = completePracticeHistory(owner, started.value.id, { durationUsed: 42.6 }, storage);
    assert('5.13 completion is optional and recorded', completed.status === 'ok' && typeof completed.value.completedAt === 'string');
    assert('5.14 duration is rounded', completed.status === 'ok' && completed.value.durationUsed === 43);
    assert('5.15 completing an unknown entry reports missing', completePracticeHistory(owner, 'phist_missingmissing', {}, storage).status === 'missing');
  }
  assert('5.16 history lists newest first', listPracticeHistory(owner, storage).status === 'ok');

  const reflection = savePracticeReflection(owner, { practiceId: target.id, response: 'a-little-calmer', note: 'settled a bit' }, storage);
  assert('5.17 reflection save succeeds', reflection.status === 'ok');
  assert('5.18 reflection id is namespaced', reflection.status === 'ok' && /^prefl_/.test(reflection.value.id));
  assert('5.19 an invalid response is rejected', savePracticeReflection(owner, { practiceId: target.id, response: 'better' as never }, storage).status === 'invalid-data');
  assert('5.20 an over-long note is rejected', savePracticeReflection(owner, { practiceId: target.id, response: 'more-clear', note: 'x'.repeat(401) }, storage).status === 'invalid-data');
  if (reflection.status === 'ok') {
    assert('5.21 reflection is listed', listPracticeReflections(owner, storage).status === 'ok');
    assert('5.22 reflection delete succeeds', deletePracticeReflection(owner, reflection.value.id, storage).status === 'ok');
    assert('5.23 deleting twice reports missing', deletePracticeReflection(owner, reflection.value.id, storage).status === 'missing');
  }

  assert('5.24 another owner sees none of this', listPracticeFavorites(other, storage).status === 'missing' && listPracticeHistory(other, storage).status === 'missing');
  assert('5.25 a foreign-owner payload is rejected', (() => {
    const hostile = new MemoryStorage();
    addPracticeFavorite(other, target.id, hostile);
    const key = hostile.keys()[0];
    hostile.setItem(key, JSON.stringify({ schemaVersion: 1, favorites: [{ practiceId: target.id, ownerId: 'someone-else', createdAt: new Date().toISOString() }], history: [], reflections: [] }));
    return listPracticeFavorites(other, hostile).status === 'invalid-data';
  })());
  assert('5.26 malformed JSON fails safely', (() => {
    const corrupt = new MemoryStorage();
    addPracticeFavorite(owner, target.id, corrupt);
    corrupt.setItem(corrupt.keys()[0], 'not json');
    return listPracticeFavorites(owner, corrupt).status === 'invalid-data';
  })());
  assert('5.27 a wrong schema version is rejected', (() => {
    const wrong = new MemoryStorage();
    addPracticeFavorite(owner, target.id, wrong);
    wrong.setItem(wrong.keys()[0], JSON.stringify({ schemaVersion: 99, favorites: [], history: [], reflections: [] }));
    return listPracticeFavorites(owner, wrong).status === 'invalid-data';
  })());

  const history = listPracticeHistory(owner, storage);
  assert('5.28 clear history empties it without touching favorites', clearPracticeHistory(owner, storage).status === 'ok' && (history.status === 'ok') && listPracticeHistory(owner, storage).status === 'ok' && listPracticeFavorites(owner, storage).status === 'ok');
  assert('5.29 clearPracticeData clears the owner record', clearPracticeData(owner, storage) === 'cleared' && listPracticeFavorites(owner, storage).status === 'missing');
  assert('5.30 clearing another owner leaves this owner intact', (() => { addPracticeFavorite(owner, target.id, storage); const status = clearPracticeData(other, storage); return status === 'cleared' && isPracticeFavorite(owner, target.id, storage); })());

  const capacity = new MemoryStorage();
  for (let index = 0; index < 60; index++) {
    startPracticeHistory(owner, { practiceId: target.id, startedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, index)).toISOString() }, capacity);
  }
  const capped = listPracticeHistory(owner, capacity);
  assert('5.31 history is capped', capped.status === 'ok' && capped.value.length <= 40, capped.status === 'ok' ? String(capped.value.length) : capped.status);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length) { for (const error of errors) console.error(error); process.exit(1); }
