// Relationship Timeline — read-time composition of every source into normalized
// timeline events, plus filters and chronology.
//
// Nothing here writes to a source store. Message Lab, Pause, and Attachment
// Event records are adapted on read, so there is no second copy to drift.
import { getOwnerKey, type StorageLike, type StorageOwner } from '../storage/ownerScopedStorage';
import { listMessageLabRecords, type MessageLabRecord } from './messageLabStorage';
import { listPauseRecords, type PauseRecord } from './pauseStorage';
import { listAttachmentEvents } from '../storage/attachmentEventStorage';
import { listPersonContexts, type BodySignalPersonContext } from './personContext';
import { listManualTimelineEvents } from './timelineStorage';
import {
  attachmentEventToTimelineEvent,
  manualRecordToTimelineEvent,
  messageLabRecordToTimelineEvent,
  pauseRecordToTimelineEvent,
  sortTimelineEvents,
  type RelationshipTimelineEvent,
  type TimelineEventType,
  type TimelineOrder,
  type TimelineSourceType,
} from './relationshipTimeline';

export const TIMELINE_SOURCE_FILTERS = ['all', 'messages', 'pauses', 'reflections', 'manual'] as const;
export type TimelineSourceFilter = typeof TIMELINE_SOURCE_FILTERS[number];

export const TIMELINE_SOURCE_FILTER_LABELS: Record<TimelineSourceFilter, string> = {
  all: 'All',
  messages: 'Messages',
  pauses: 'Pauses',
  reflections: 'Reflections',
  manual: 'Manual',
};

function sourceMatchesFilter(sourceType: TimelineSourceType, filter: TimelineSourceFilter): boolean {
  switch (filter) {
    case 'all': return true;
    case 'messages': return sourceType === 'message-lab';
    case 'pauses': return sourceType === 'pause';
    case 'reflections': return sourceType === 'attachment-event' || sourceType === 'journal';
    case 'manual': return sourceType === 'manual';
    default: return true;
  }
}

export interface TimelineQuery {
  personId?: string;
  eventType?: TimelineEventType;
  source?: TimelineSourceFilter;
  from?: string;
  to?: string;
  order?: TimelineOrder;
}

export interface TimelineSnapshot {
  events: RelationshipTimelineEvent[];
  people: BodySignalPersonContext[];
  /** True when at least one source store held readable data. */
  loaded: boolean;
  /** Source-specific availability, so empty states stay honest. */
  available: {
    messages: boolean;
    pauses: boolean;
    attachmentEvents: boolean;
    manual: boolean;
  };
}

/**
 * Load and normalize every timeline source for an owner.
 *
 * JOURNAL EXCLUSION: the Somatic Journal stores symptom and reflection entries
 * with no reliable person linkage, so journal records are deliberately NOT
 * pulled into the relationship timeline. Including them would risk dumping
 * private symptom entries into a relationship view. Journal records may enter
 * the timeline only in a later phase once an explicit person association
 * exists on the entry itself.
 */
export function loadTimeline(owner: StorageOwner, query: TimelineQuery = {}, storage?: StorageLike): TimelineSnapshot {
  const peopleResult = listPersonContexts(owner, storage);
  const people = peopleResult.status === 'ok' ? peopleResult.value : [];

  const messagesResult = listMessageLabRecords(owner, query.personId ? { personId: query.personId } : {}, storage);
  const messages: MessageLabRecord[] = messagesResult.status === 'ok' ? messagesResult.value : [];

  const pausesResult = listPauseRecords(owner, storage);
  const pauses: PauseRecord[] = pausesResult.status === 'ok' ? pausesResult.value : [];

  const attachmentResult = listAttachmentEvents(owner, {}, storage);
  const attachmentEvents = attachmentResult.status === 'loaded' ? attachmentResult.events : [];

  const manualResult = listManualTimelineEvents(owner, query.personId ? { personId: query.personId } : {}, storage);
  const manual = manualResult.status === 'ok' ? manualResult.value : [];

  const person = query.personId ? people.find((item) => item.id === query.personId) : undefined;

  const events: RelationshipTimelineEvent[] = [
    ...messages.map(messageLabRecordToTimelineEvent),
    ...pauses.map(pauseRecordToTimelineEvent),
    ...attachmentEvents
      .filter((event) => attachmentEventBelongsToPerson(event.relationshipLabel, person))
      .map((event) => ({
        ...attachmentEventToTimelineEvent(event),
        ownerId: ownerToken(owner),
        ...(person ? { personId: person.id } : {}),
      })),
    ...manual.map(manualRecordToTimelineEvent),
  ];

  const from = query.from ? Date.parse(query.from) : NaN;
  const to = query.to ? Date.parse(query.to) : NaN;
  const source = query.source ?? 'all';
  const filtered = events.filter((event) => {
    if (query.personId && event.personId !== query.personId) return false;
    if (query.eventType && event.eventType !== query.eventType) return false;
    if (!sourceMatchesFilter(event.sourceType, source)) return false;
    const time = Date.parse(event.occurredAt) || Date.parse(event.createdAt) || 0;
    if (Number.isFinite(from) && time < from) return false;
    if (Number.isFinite(to) && time > to) return false;
    return true;
  });

  return {
    events: sortTimelineEvents(filtered, query.order ?? 'newest'),
    people,
    loaded: messagesResult.status === 'ok' || pausesResult.status === 'ok' || attachmentResult.status === 'loaded' || manualResult.status === 'ok',
    available: {
      messages: messagesResult.status === 'ok',
      pauses: pausesResult.status === 'ok',
      attachmentEvents: attachmentResult.status === 'loaded',
      manual: manualResult.status === 'ok',
    },
  };
}

/**
 * Attachment Event Reflections do not store a PersonContext id, only an optional
 * free-form relationship label. A reflection joins a person's timeline only when
 * that label matches the person's display label (case-insensitive). This is a
 * conservative, documented limitation, not a guess.
 */
function attachmentEventBelongsToPerson(label: string | undefined, person: BodySignalPersonContext | undefined): boolean {
  if (!person) return true; // "All relationships" view
  if (!label || !label.trim()) return false;
  return label.trim().toLowerCase() === person.displayName.trim().toLowerCase();
}

/** Opaque owner namespace token — never the raw account id. */
function ownerToken(owner: StorageOwner): string {
  return getOwnerKey('bodysignal-relationship-timeline', 'v1', owner);
}
