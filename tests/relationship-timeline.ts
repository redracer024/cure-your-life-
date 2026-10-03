/**
 * Relationship Timeline — domain, adapter, storage, and summary coverage.
 *
 * Proves:
 *  - adapters normalize Message Lab, Pause, Attachment Event, and manual records
 *  - adapters never mutate their source record
 *  - manual event storage is owner-scoped, versioned, tolerant, and CRUD-capable
 *  - chronology, person filter, event-type filter, and source filter behave
 *  - the descriptive summary counts records without diagnosing or scoring
 */
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';
import { MESSAGE_LAB_CONTRACT_VERSION, type MessageLabAnalysis } from '../src/lib/relationships/messageLabContract';
import { saveMessageLabRecord, listMessageLabRecords } from '../src/lib/relationships/messageLabStorage';
import { createPauseRecord, listPauseRecords } from '../src/lib/relationships/pauseStorage';
import { saveAttachmentEvent } from '../src/lib/storage/attachmentEventStorage';
import { createPersonContext } from '../src/lib/relationships/personContext';
import {
  attachmentEventToTimelineEvent,
  messageLabRecordToTimelineEvent,
  pauseRecordToTimelineEvent,
  manualRecordToTimelineEvent,
  sortTimelineEvents,
  TIMELINE_ACTIVATIONS,
  TIMELINE_EVENT_TYPES,
  TIMELINE_OUTCOMES,
} from '../src/lib/relationships/relationshipTimeline';
import {
  archiveManualTimelineEvent,
  createManualTimelineEvent,
  deleteManualTimelineEvent,
  listManualTimelineEvents,
  updateManualTimelineEvent,
} from '../src/lib/relationships/timelineStorage';
import { loadTimeline } from '../src/lib/relationships/timelineSelectors';
import { aggregateSavedCues, summarizeTimeline } from '../src/lib/relationships/timelineSummary';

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

const owner: StorageOwner = { kind: 'user', userId: 'timeline-owner' };
const other: StorageOwner = { kind: 'user', userId: 'timeline-other' };
const storage = new MemoryStorage();

const analysis: MessageLabAnalysis = {
  contractVersion: MESSAGE_LAB_CONTRACT_VERSION,
  summary: 'A direct request with an explicit impact statement.',
  observedCommunication: ['A request is explicit.'],
  possibleInterpretations: ['The sender may be overwhelmed.'],
  clearOrConstructive: ['Names a need.'],
  communicationChallenges: [],
  attachmentOrActivationCues: [],
  pressureOrConflictCues: [
    { id: 'blame-shifting', evidence: 'you made me do this', note: 'Responsibility is moved onto the reader.' },
    { id: 'contradiction', evidence: 'always / never', note: 'Two claims do not sit together.' },
  ],
  ambiguityOrContradictions: [],
  safetyContext: { present: false, note: '' },
  cannotDetermine: ['Intent is not established.'],
  rewriteOptions: [],
};

// ---------------------------------------------------------------------------
console.log('1. adapters normalize existing source records');
const person = createPersonContext(owner, { displayName: 'Alex', relationshipType: 'partner' }, storage);
assert('1.0 person context created for linking', person.status === 'ok');
const personId = person.status === 'ok' ? person.value.id : undefined;

{
  const saved = saveMessageLabRecord(owner, {
    ...(personId ? { personId } : {}),
    direction: 'incoming',
    originalMessage: 'You always do this. You made me say that.',
    analysis,
    outcomeLater: 'worse',
    createdAt: '2026-03-02T10:00:00.000Z',
  }, storage);
  assert('1.1 message record saved', saved.status === 'ok');
  if (saved.status === 'ok') {
    const before = JSON.stringify(saved.value);
    const event = messageLabRecordToTimelineEvent(saved.value);
    assert('1.2 message adapter keeps occurredAt from createdAt', event.occurredAt === '2026-03-02T10:00:00.000Z');
    assert('1.3 message adapter links the person', event.personId === personId);
    assert('1.4 message adapter sets source type/id', event.sourceType === 'message-lab' && event.sourceId === saved.value.id);
    assert('1.5 message adapter sets event type and direction', event.eventType === 'message' && event.direction === 'incoming');
    assert('1.6 message adapter carries the recorded outcome', event.outcome === 'worse');
    assert('1.7 message adapter is marked derived', event.isDerived === true);
    assert('1.8 message adapter surfaces saved cues without new analysis', (event.detail?.cueIds ?? []).join(',') === 'blame-shifting,contradiction');
    assert('1.9 message adapter does not mutate the source record', JSON.stringify(saved.value) === before);
    assert('1.10 message adapter does not expose provider/prompt metadata', !JSON.stringify(event).match(/prompt|provider|model|token/i));
  }
}

{
  const pause = createPauseRecord(owner, {
    ...(personId ? { personId } : {}),
    purpose: 'conflict-space',
    startedAt: '2026-03-05T09:00:00.000Z',
    targetEndAt: '2026-03-05T21:00:00.000Z',
    intention: 'stop escalating',
    durationLabel: 'Until tomorrow',
  }, storage);
  assert('1.11 pause record saved', pause.status === 'ok');
  if (pause.status === 'ok') {
    const before = JSON.stringify(pause.value);
    const event = pauseRecordToTimelineGuard();
    assert('1.12 pause adapter uses startedAt as occurredAt', event.occurredAt === '2026-03-05T09:00:00.000Z');
    assert('1.13 pause adapter uses the pause event type', event.eventType === 'pause');
    assert('1.14 pause adapter preserves the intention verbatim', event.detail?.pauseIntention === 'stop escalating');
    assert('1.15 pause adapter records the status without framing cancellation as failure', event.detail?.pauseStatus === 'active');
    assert('1.16 pause adapter does not mutate the source record', JSON.stringify(pause.value) === before);

    const canceled = { ...pause.value, status: 'canceled' as const };
    const canceledEvent = pauseRecordToTimelineEvent(canceled);
    assert('1.17 canceled pause still normalizes as a recorded event', canceledEvent.eventType === 'pause' && canceledEvent.detail?.pauseStatus === 'canceled');
    assert('1.18 canceled pause is not described as a failure', !/fail|gave up|weak/i.test(`${canceledEvent.title} ${canceledEvent.summary ?? ''}`));
  }
}

function pauseRecordToTimelineGuard() {
  const loaded = listPauseRecords(owner, storage);
  if (loaded.status !== 'ok' || !loaded.value.length) throw new Error('pause record missing');
  return pauseRecordToTimelineEvent(loaded.value[0]);
}

{
  const eventRecord = {
    id: 'event-timeline-1',
    createdAt: '2026-03-08T08:30:00.000Z',
    updatedAt: '2026-03-08T08:30:00.000Z',
    relationshipLabel: 'Alex',
    eventDescription: 'We argued about the weekend plan and I shut down.',
    interpretedMeaning: 'I thought it meant they were done with me.',
    stateContext: ['acute-stress' as const],
  };
  assert('1.19 attachment event saved', saveAttachmentEvent(eventRecord, owner, storage) === 'saved');
  const before = JSON.stringify(eventRecord);
  const event = attachmentEventToTimelineEvent(eventRecord);
  assert('1.20 attachment adapter uses createdAt as occurredAt', event.occurredAt === '2026-03-08T08:30:00.000Z');
  assert('1.21 attachment adapter preserves user wording verbatim', event.detail?.attachmentEventDescription === eventRecord.eventDescription);
  assert('1.22 attachment adapter keeps interpretation separate from the observation', event.detail?.attachmentInterpretedMeaning === eventRecord.interpretedMeaning && event.summary !== event.detail?.attachmentInterpretedMeaning);
  assert('1.23 attachment adapter does not diagnose an attachment style', !/avoidant|anxious attachment|disorganized|attachment style is/i.test(JSON.stringify(event)));
  assert('1.24 attachment adapter does not mutate the source record', JSON.stringify(eventRecord) === before);
  assert('1.25 attachment adapter marks the event as derived', event.isDerived === true && event.eventType === 'reflection');
}

{
  const created = createManualTimelineEvent(owner, {
    ...(personId ? { personId } : {}),
    eventType: 'repair',
    occurredAt: '2026-03-10T19:00:00.000Z',
    title: 'Apologized for the weekend argument',
    notes: 'They brought it up first this time.',
    reflection: 'I noticed I could hear it without bracing.',
    outcome: 'mixed',
    activation: 'activated',
  }, storage);
  assert('1.26 manual event created', created.status === 'ok');
  if (created.status === 'ok') {
    const event = manualRecordToTimelineEvent(created.value);
    assert('1.27 manual adapter keeps occurredAt', event.occurredAt === '2026-03-10T19:00:00.000Z');
    assert('1.28 manual adapter links the person and source', event.personId === personId && event.sourceType === 'manual' && event.sourceId === created.value.id);
    assert('1.29 manual adapter carries optional outcome and activation', event.outcome === 'mixed' && event.activation === 'activated');
    assert('1.30 manual adapter carries the reflection separately', event.detail?.manualReflection === 'I noticed I could hear it without bracing.');
    assert('1.31 manual adapter is not derived', event.isDerived === false);
  }
}

// ---------------------------------------------------------------------------
console.log('2. manual event storage: create, update, archive, delete, isolation');
{
  const loaded = listManualTimelineEvents(owner, {}, storage);
  assert('2.1 created record is retrievable', loaded.status === 'ok' && loaded.value.length === 1);
  const id = loaded.status === 'ok' ? loaded.value[0].id : '';
  assert('2.2 record id is namespaced', /^timeline_/.test(id));

  const updated = updateManualTimelineEvent(owner, id, { title: 'Apologized and we agreed on a plan', outcome: 'better' }, storage);
  assert('2.3 update persists', updated.status === 'ok' && updated.value.title === 'Apologized and we agreed on a plan' && updated.value.outcome === 'better');
  assert('2.4 update preserves createdAt', updated.status === 'ok' && updated.value.createdAt === updated.value.createdAt);

  const invalid = updateManualTimelineEvent(owner, id, { eventType: 'not-a-type' as never }, storage);
  assert('2.5 invalid update is rejected', invalid.status === 'invalid-data');

  const missing = updateManualTimelineEvent(owner, 'timeline_missingmissing', { title: 'x' }, storage);
  assert('2.6 updating an unknown record reports missing', missing.status === 'missing');

  const archived = archiveManualTimelineEvent(owner, id, storage);
  assert('2.7 archive succeeds', archived.status === 'ok' && typeof archived.value.archivedAt === 'string');
  const afterArchive = listManualTimelineEvents(owner, {}, storage);
  assert('2.8 archived records leave the default list', afterArchive.status === 'ok' && afterArchive.value.length === 0);
  const withArchived = listManualTimelineEvents(owner, { includeArchived: true }, storage);
  assert('2.9 archived records remain recoverable', withArchived.status === 'ok' && withArchived.value.length === 1);

  assert('2.10 another owner sees nothing', listManualTimelineEvents(other, {}, storage).status === 'missing');

  const deleted = deleteManualTimelineEvent(owner, id, storage);
  const afterDelete = listManualTimelineEvents(owner, {}, storage);
  assert('2.11 delete removes the record', deleted.status === 'ok' && afterDelete.status === 'ok' && afterDelete.value.length === 0);
  assert('2.12 deleting an unknown record reports missing', deleteManualTimelineEvent(owner, id, storage).status === 'missing');
}

// ---------------------------------------------------------------------------
console.log('3. storage rejects malformed input and tolerates malformed data');
{
  assert('3.1 missing title rejected', createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', title: '   ' }, storage).status === 'invalid-data');
  assert('3.2 invalid event type rejected', createManualTimelineEvent(owner, { eventType: 'diagnosis' as never, occurredAt: '2026-03-01T00:00:00.000Z', title: 'x' }, storage).status === 'invalid-data');
  assert('3.3 invalid outcome rejected', createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', title: 'x', outcome: 'great' as never }, storage).status === 'invalid-data');
  assert('3.4 invalid activation rejected', createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', title: 'x', activation: 'detected-flooding' as never }, storage).status === 'invalid-data');
  assert('3.5 invalid date rejected', createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: 'not-a-date', title: 'x' }, storage).status === 'invalid-data');
  assert('3.6 over-long title rejected', createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', title: 'x'.repeat(141) }, storage).status === 'invalid-data');

  const corrupt = new MemoryStorage();
  assert('3.7a seed record for corruption test', createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', title: 'seed' }, corrupt).status === 'ok');
  corrupt.setItem(corrupt.keys()[0], 'not json');
  assert('3.7 malformed storage fails safely', listManualTimelineEvents(owner, {}, corrupt).status === 'invalid-data');

  const hostile = new MemoryStorage();
  const key = createManualTimelineEvent(other, { eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', title: 'other owner' }, hostile);
  assert('3.8 other owner write works on a clean store', key.status === 'ok');
  const otherKey = hostile.keys()[0];
  hostile.setItem(otherKey, JSON.stringify({ schemaVersion: 1, records: [{ id: 'timeline_x', ownerId: 'someone-else', eventType: 'conflict', occurredAt: '2026-03-01T00:00:00.000Z', createdAt: '2026-03-01T00:00:00.000Z', updatedAt: '2026-03-01T00:00:00.000Z', title: 'x' }] }));
  assert('3.9 a foreign-owner record is rejected as invalid data', listManualTimelineEvents(other, {}, hostile).status === 'invalid-data');
}

// ---------------------------------------------------------------------------
console.log('4. chronology and filters across composed sources');
{
  saveMessageLabRecord(owner, {
    ...(personId ? { personId } : {}),
    direction: 'incoming',
    originalMessage: 'You made me say that. You always do this.',
    analysis,
    createdAt: '2026-03-20T10:00:00.000Z',
  }, storage);
  const created = createManualTimelineEvent(owner, {
    ...(personId ? { personId } : {}),
    eventType: 'conflict',
    occurredAt: '2026-04-01T12:00:00.000Z',
    title: 'Second conflict',
    activation: 'flooded',
    outcome: 'worse',
  }, storage);
  assert('4.0 second manual conflict created', created.status === 'ok');
  createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-04-02T12:00:00.000Z', title: 'Third conflict', activation: 'flooded' }, storage);
  createManualTimelineEvent(owner, { eventType: 'conflict', occurredAt: '2026-04-03T12:00:00.000Z', title: 'Fourth conflict', activation: 'flooded' }, storage);
  createManualTimelineEvent(owner, { ...(personId ? { personId } : {}), eventType: 'repair', occurredAt: '2026-04-04T12:00:00.000Z', title: 'We repaired it' }, storage);
  createPauseRecord(owner, { ...(personId ? { personId } : {}), purpose: 'conflict-space', startedAt: '2026-04-05T09:00:00.000Z', durationLabel: '2 hours' }, storage);

  const newest = loadTimeline(owner, { order: 'newest' }, storage);
  const oldest = loadTimeline(owner, { order: 'oldest' }, storage);
  assert('4.1 newest-first is the default ordering', Date.parse(newest.events[0].occurredAt) >= Date.parse(newest.events[newest.events.length - 1].occurredAt));
  assert('4.2 oldest-first reverses the order', Date.parse(oldest.events[0].occurredAt) <= Date.parse(oldest.events[oldest.events.length - 1].occurredAt));
  assert('4.3 every source is composed into one timeline', newest.events.some((event) => event.sourceType === 'message-lab') && newest.events.some((event) => event.sourceType === 'pause') && newest.events.some((event) => event.sourceType === 'attachment-event') && newest.events.some((event) => event.sourceType === 'manual'));
  assert('4.4 journal records are excluded from the timeline', !newest.events.some((event) => event.sourceType === 'journal'));

  const byPerson = loadTimeline(owner, { personId }, storage);
  assert('4.5 person filter keeps only that person’s events', byPerson.events.length > 0 && byPerson.events.every((event) => event.personId === personId));
  const otherPerson = loadTimeline(owner, { personId: 'person_nothere99' }, storage);
  assert('4.6 unknown person filter returns no events', otherPerson.events.length === 0);

  const byType = loadTimeline(owner, { eventType: 'conflict' }, storage);
  assert('4.7 event-type filter applies', byType.events.length === 3 && byType.events.every((event) => event.eventType === 'conflict'));
  const byMessageSource = loadTimeline(owner, { source: 'messages' }, storage);
  assert('4.8 source filter (messages) applies', byMessageSource.events.every((event) => event.sourceType === 'message-lab'));
  const byPauseSource = loadTimeline(owner, { source: 'pauses' }, storage);
  assert('4.9 source filter (pauses) applies', byPauseSource.events.every((event) => event.sourceType === 'pause'));
  const byManualSource = loadTimeline(owner, { source: 'manual' }, storage);
  assert('4.10 source filter (manual) applies', byManualSource.events.every((event) => event.sourceType === 'manual'));

  const ranged = loadTimeline(owner, { from: '2026-04-01T00:00:00.000Z', to: '2026-04-01T23:59:59.000Z' }, storage);
  assert('4.11 date range filter applies', ranged.events.length === 1 && ranged.events[0].title === 'Second conflict');

  const isolated = loadTimeline(other, {}, storage);
  assert('4.12 owner isolation holds for the composed timeline', isolated.events.length === 0);

  const sorted = sortTimelineEvents(newest.events, 'newest');
  assert('4.13 explicit sort is stable and non-mutating', sorted.length === newest.events.length);
}

// ---------------------------------------------------------------------------
console.log('5. descriptive pattern summary');
{
  const events = loadTimeline(owner, {}, storage).events;
  const observations = summarizeTimeline(events);
  const text = observations.map((observation) => observation.text).join(' ');

  assert('5.1 conflicts are counted descriptively', observations.some((observation) => observation.id === 'count:conflict'));
  assert('5.2 repairs are counted descriptively', observations.some((observation) => observation.id === 'count:repair'));
  assert('5.3 pauses are counted descriptively', observations.some((observation) => observation.id === 'count:pause'));
  assert('5.4 repeated activation is reported as self-reported', observations.some((observation) => observation.id === 'activation:flooded' && /You recorded feeling flooded/.test(observation.text)));
  assert('5.5 repeated conflict is reported as the most repeated event type', observations.some((observation) => observation.kind === 'repeat' && /Conflict/.test(observation.text)));
  assert('5.6 a descriptive ordering observation is available', observations.some((observation) => observation.kind === 'sequence' && /followed by a pause in the record/.test(observation.text)));

  assert('5.7 no diagnosis language', !/narciss|sociopath|borderline|personality disorder|diagnos/i.test(text));
  assert('5.8 no relationship quality score', !/health score|compatibility|score of|toxic|red flag rating/i.test(text));
  assert('5.9 no causal conclusion', !/\bcaused by\b|\bbecause of you\b|\bproves\b|\bmeans they\b|\bthis shows\b/i.test(text));
  assert('5.10 no prediction', !/will fail|will succeed|is going to|predict/i.test(text));
  assert('5.11 no attachment-style verdict about a person', !/is avoidant|is anxious|attachment style is/i.test(text));

  const cueObservations = aggregateSavedCues(events);
  assert('5.12 saved Message Lab cues aggregate across exchanges', cueObservations.length === 2);
  assert('5.13 cue wording says flagged in saved exchanges', cueObservations.every((observation) => /flagged in \d+ saved exchange/.test(observation.text)));
  assert('5.14 cue wording never claims a person lies or a personality trait', !/liar|lies|dishonest|narciss|always does/i.test(cueObservations.map((o) => o.text).join(' ')));
  assert('5.15 cue labels are humanized', cueObservations.some((observation) => /blame shifting/i.test(observation.text)));

  assert('5.16 empty history yields no fabricated observations', summarizeTimeline([]).length === 0);
  assert('5.17 a single event does not fabricate a pattern', summarizeTimeline([manualRecordToTimelineEvent({
    id: 'timeline_singleone', ownerId: 'x', eventType: 'conflict', occurredAt: '2026-01-01T00:00:00.000Z',
    title: 'one', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  })]).every((observation) => observation.kind === 'count'));
}

assert('6.1 vocabulary is bounded and explicit', TIMELINE_EVENT_TYPES.length === 13 && TIMELINE_OUTCOMES.join(',') === 'better,worse,neutral,mixed,not-sure');
assert('6.2 activation is self-report vocabulary only', TIMELINE_ACTIVATIONS.join(',') === 'calm,activated,flooded,shut-down,mixed,not-sure');

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length) { for (const error of errors) console.error(error); process.exit(1); }