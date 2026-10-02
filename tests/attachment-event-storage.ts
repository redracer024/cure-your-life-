import { getAttachmentAssessmentDefinition } from '../src/data/attachment/assessment';
import { scoreAttachmentAssessment } from '../src/lib/attachment/scoring';
import {
  ATTACHMENT_EVENT_SCHEMA_VERSION,
  ATTACHMENT_EVENT_STORAGE_KEY,
  ATTACHMENT_EVENT_STORAGE_VERSION,
  getAttachmentEvent,
  listAttachmentEvents,
  saveAttachmentEvent,
  deleteAttachmentEvent,
  clearAttachmentEvents,
} from '../src/lib/storage/attachmentEventStorage';
import type { AttachmentEventRecord, AttachmentResponse } from '../src/types/attachment';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else { failures++; console.error('  FAIL -', message); }
}
const data = new Map<string, string>();
const storage = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => { data.set(key, value); },
  removeItem: (key: string) => { data.delete(key); },
};
const owner = { kind: 'user' as const, userId: 'event-owner' };
const otherOwner = { kind: 'user' as const, userId: 'other-owner' };
const event = (id: string, createdAt: string, updatedAt: string, extra: Partial<AttachmentEventRecord> = {}): AttachmentEventRecord => ({
  id, createdAt, updatedAt, relationshipTarget: 'current-romantic-partner', ...extra,
});

console.log('--- Attachment Event Storage ---\n');
const first = event('event-1', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', {
  eventDescription: 'A difficult conversation',
  stateContext: ['sleep-deprived', 'acute-stress'],
  safetyContext: ['yelling'],
  strategySignals: ['direct-support-seeking'],
  contextFactors: ['work deadline'],
});
assert(saveAttachmentEvent(first, owner, storage) === 'saved', 'a reflection can be created');
const savedEnvelope = JSON.parse([...data.values()][0]) as { schemaVersion: number };
assert(savedEnvelope.schemaVersion === ATTACHMENT_EVENT_SCHEMA_VERSION, 'saved events use a versioned envelope');
assert(getAttachmentEvent('event-1', owner, storage)?.eventDescription === first.eventDescription, 'a saved draft can be resumed by id');
assert(getAttachmentEvent('event-1', otherOwner, storage) === null, 'events are owner-isolated');
assert(ATTACHMENT_EVENT_STORAGE_VERSION === 'v1' && [...data.keys()][0].startsWith(`${ATTACHMENT_EVENT_STORAGE_KEY}:v1:`), 'event keys carry an explicit owner namespace version');
assert(listAttachmentEvents(otherOwner, {}, storage).status === 'missing', 'foreign-owner event records are not returned by list');
assert(saveAttachmentEvent(event('foreign-event', '2026-02-01T00:00:00.000Z', '2026-02-01T00:00:00.000Z'), otherOwner, storage) === 'saved', 'another owner can save independently');
assert(listAttachmentEvents(owner, {}, storage).status === 'loaded' && listAttachmentEvents(owner, {}, storage).events.every((entry) => entry.id !== 'foreign-event'), 'foreign-owner records never leak into this owner’s list');
assert([...data.keys()].length === 2, 'event records use isolated per-owner storage keys');
const edited = { ...first, updatedAt: '2026-02-01T00:00:00.000Z', eventDescription: 'Edited reflection' };
assert(saveAttachmentEvent(edited, owner, storage) === 'saved', 'saving the same id edits the existing event');
assert(listAttachmentEvents(owner, {}, storage).status === 'loaded' && listAttachmentEvents(owner, {}, storage).events.length === 1, 'updates do not duplicate event records');
const second = event('event-2', '2026-03-01T00:00:00.000Z', '2026-03-01T00:00:00.000Z', { relationshipTarget: 'friend' });
assert(saveAttachmentEvent(second, owner, storage) === 'saved', 'a second relationship event can be saved');
const all = listAttachmentEvents(owner, {}, storage);
assert(all.status === 'loaded' && all.events[0]?.id === 'event-2', 'events list newest-first');
const filtered = listAttachmentEvents(owner, { relationshipTarget: 'current-romantic-partner' }, storage);
assert(filtered.status === 'loaded' && filtered.events.length === 1 && filtered.events[0].id === 'event-1', 'relationship filters preserve targets');
const contextualEvent = all.status === 'loaded' ? all.events.find((entry) => entry.id === 'event-1') : undefined;
assert(contextualEvent?.stateContext?.includes('acute-stress') && contextualEvent.safetyContext?.includes('yelling'), 'state and safety contexts survive storage');
assert(all.status === 'loaded' && all.events[0]?.relationshipTarget === 'friend', 'relationship target survives storage');
assert(all.status === 'loaded' && all.events[0]?.eventDescription === undefined, 'all reflection fields remain optional');
assert(deleteAttachmentEvent('event-2', owner, storage) === 'deleted', 'an event can be deleted');
assert(getAttachmentEvent('event-2', owner, storage) === null, 'deleted event is no longer returned');

const key = [...data.keys()][0];
storage.setItem(key, '{malformed');
const before = storage.getItem(key);
assert(listAttachmentEvents(owner, {}, storage).status === 'invalid-data', 'malformed JSON fails safely');
assert(listAttachmentEvents(otherOwner, {}, storage).status === 'loaded', 'malformed event data for one owner does not affect another owner');
assert(storage.getItem(key) === before, 'malformed data is not destructively rewritten');
assert(saveAttachmentEvent(event('no-overwrite', new Date().toISOString(), new Date().toISOString()), owner, storage) === 'invalid-data', 'invalid prior data is never silently overwritten');

const definition = getAttachmentAssessmentDefinition();
const responses: AttachmentResponse[] = definition.items.map((item) => ({ itemId: item.id, value: item.reverseScored ? 1 : 4 }));
const originalScore = scoreAttachmentAssessment(definition, responses, '2026-01-01T00:00:00.000Z');
const scoreBefore = JSON.stringify({ scores: originalScore.scores, capacities: originalScore.securityCapacity, composites: originalScore.securityComposites });
const reflected = event('score-isolation', '2026-04-01T00:00:00.000Z', '2026-04-01T00:00:00.000Z', { stateContext: ['user-intoxicated'], safetyContext: ['threat'] });
saveAttachmentEvent(reflected, { kind: 'user', userId: 'isolated-owner' }, storage);
const scoreAfter = scoreAttachmentAssessment(definition, responses, '2026-01-01T00:00:00.000Z');
assert(scoreBefore === JSON.stringify({ scores: scoreAfter.scores, capacities: scoreAfter.securityCapacity, composites: scoreAfter.securityComposites }), 'creating a contextual reflection cannot mutate anxiety, avoidance, or security scoring');

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
