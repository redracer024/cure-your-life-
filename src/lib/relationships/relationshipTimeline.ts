// Relationship Timeline — normalized domain model and source adapters.
//
// The timeline answers a narrow question: "What has actually been happening over
// time?" It is a chronological record of interactions, reflections, checks,
// pauses, repairs, recurring patterns, and user-observed outcomes.
//
// It is deliberately NOT a relationship health score, a compatibility score, a
// narcissism/manipulation score, or a prediction. Nothing here is sent to an AI
// provider, and no adapter invents a causal claim.
//
// Existing Message Lab, Pause, and Attachment Event records are ADAPTED into
// timeline events for display rather than copied into a second database. Only
// manually-created timeline events have their own persistent store
// (see timelineStorage.ts). Adapters never mutate their source record.

import type { MessageLabRecord } from './messageLabStorage';
import type { PauseRecord, PausePurpose } from './pauseStorage';
import type { AttachmentEventRecord } from '../../types/attachment';

export const TIMELINE_SOURCE_TYPES = ['message-lab', 'pause', 'attachment-event', 'journal', 'manual'] as const;
export type TimelineSourceType = typeof TIMELINE_SOURCE_TYPES[number];

export const TIMELINE_EVENT_TYPES = [
  'message', 'call', 'met-up', 'conflict', 'repair', 'boundary', 'pause',
  'reassurance', 'withdrawal', 'reconnection', 'reflection', 'symptom-flare', 'other',
] as const;
export type TimelineEventType = typeof TIMELINE_EVENT_TYPES[number];

export type TimelineDirection = 'incoming' | 'outgoing';

/** Optional, self-reported only. Never presented as an objective judgment. */
export const TIMELINE_OUTCOMES = ['better', 'worse', 'neutral', 'mixed', 'not-sure'] as const;
export type TimelineOutcome = typeof TIMELINE_OUTCOMES[number];

/** Optional, self-reported body context. BodySignal never infers this. */
export const TIMELINE_ACTIVATIONS = ['calm', 'activated', 'flooded', 'shut-down', 'mixed', 'not-sure'] as const;
export type TimelineActivation = typeof TIMELINE_ACTIVATIONS[number];

export const TIMELINE_EVENT_TYPE_LABELS: Record<TimelineEventType, string> = {
  message: 'Texted / messaged',
  call: 'Called',
  'met-up': 'Met up',
  conflict: 'Conflict',
  repair: 'Repair / apology',
  boundary: 'Set a boundary',
  pause: 'Took space',
  reassurance: 'Reassurance',
  withdrawal: 'Withdrew / pulled away',
  reconnection: 'Reconnected',
  reflection: 'Reflection',
  'symptom-flare': 'Symptom flare',
  other: 'Something else',
};

export const TIMELINE_OUTCOME_LABELS: Record<TimelineOutcome, string> = {
  better: 'Better',
  worse: 'Worse',
  neutral: 'Neutral',
  mixed: 'Mixed',
  'not-sure': 'Not sure',
};

export const TIMELINE_ACTIVATION_LABELS: Record<TimelineActivation, string> = {
  calm: 'Calm',
  activated: 'Activated',
  flooded: 'Flooded',
  'shut-down': 'Shut down',
  mixed: 'Mixed',
  'not-sure': 'Not sure',
};

export const TIMELINE_SOURCE_LABELS: Record<TimelineSourceType, string> = {
  'message-lab': 'Message Lab',
  pause: 'Pause / No Contact',
  'attachment-event': 'Attachment Event Reflection',
  journal: 'Journal',
  manual: 'Added by you',
};

/**
 * A normalized, display-oriented timeline event. It is derived at read time for
 * source-backed records (isDerived: true) and only manually-created events have
 * their own persistent record (isDerived: false).
 */
export interface RelationshipTimelineEvent {
  id: string;
  /** Opaque owner namespace. Never rendered in the UI. */
  ownerId: string;
  personId?: string;
  sourceType: TimelineSourceType;
  sourceId?: string;
  occurredAt: string;
  createdAt: string;
  title: string;
  summary?: string;
  eventType: TimelineEventType;
  direction?: TimelineDirection;
  outcome?: TimelineOutcome;
  activation?: TimelineActivation;
  notes?: string;
  tags?: string[];
  isDerived: boolean;
  /** Derived-only detail, kept small so a card never dumps a raw record. */
  detail?: TimelineEventDetail;
}

export interface TimelineEventDetail {
  /** Original user text, already trimmed for display. */
  originalText?: string;
  /** Saved Message Lab cues, as "flagged in saved exchanges" evidence labels. */
  savedCues?: string[];
  /** Saved Message Lab cue ids, for aggregate counting only. */
  cueIds?: string[];
  /** Pause intention, verbatim. */
  pauseIntention?: string;
  pauseStatus?: PauseRecord['status'];
  pausePurpose?: PausePurpose;
  /** Attachment Event Reflection wording, preserved verbatim. */
  attachmentEventDescription?: string;
  attachmentInterpretedMeaning?: string;
  /** Manual reflection text. */
  manualReflection?: string;
  /** A person-safe label captured on the source record, if any. */
  relationshipLabel?: string;
}

export const TIMELINE_SUMMARY_PREVIEW_LENGTH = 180;

function trimPreview(value: string | undefined, max = TIMELINE_SUMMARY_PREVIEW_LENGTH): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) return undefined;
  return normalized.length > max ? `${normalized.slice(0, max - 1)}…` : normalized;
}

function validIso(value: string | undefined, fallback: string): string {
  if (typeof value === 'string' && Number.isFinite(Date.parse(value))) return value;
  return fallback;
}

export function isTimelineEventType(value: unknown): value is TimelineEventType {
  return typeof value === 'string' && (TIMELINE_EVENT_TYPES as readonly string[]).includes(value);
}

export function isTimelineOutcome(value: unknown): value is TimelineOutcome {
  return typeof value === 'string' && (TIMELINE_OUTCOMES as readonly string[]).includes(value);
}

export function isTimelineActivation(value: unknown): value is TimelineActivation {
  return typeof value === 'string' && (TIMELINE_ACTIVATIONS as readonly string[]).includes(value);
}

const MESSAGE_OUTCOME_MAP: Record<NonNullable<MessageLabRecord['outcomeLater']>, TimelineOutcome | undefined> = {
  better: 'better',
  worse: 'worse',
  neutral: 'neutral',
  mixed: 'mixed',
  unknown: 'not-sure',
};

const PAUSE_PURPOSE_LABELS: Record<PausePurpose, string> = {
  'cool-down': 'Cool down before replying',
  reassurance: 'Stop reassurance chasing',
  'conflict-space': 'Take space after conflict',
  breakup: 'Breakup no-contact',
  boundary: 'Boundary protection',
  'respect-request': 'Respect their request for space',
  logistics: 'Limit contact to logistics',
  custom: 'Custom pause',
};

export function pausePurposeLabel(purpose: PausePurpose): string {
  return PAUSE_PURPOSE_LABELS[purpose] ?? 'Pause';
}

/** Collect saved Message Lab cue ids from an analysis, without generating new AI output. */
export function collectSavedCueIds(record: MessageLabRecord): string[] {
  const ids = [
    ...record.analysis.pressureOrConflictCues.map((cue) => cue.id),
    ...record.analysis.attachmentOrActivationCues.map((cue) => cue.id),
  ];
  return Array.from(new Set(ids));
}

/** Human label for a cue id, e.g. "blame-shifting" -> "Blame shifting". */
export function cueLabel(cueId: string): string {
  return cueId.replace(/-/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

/**
 * Adapt a saved Message Lab record. Incoming/outgoing is preserved as direction.
 * No new analysis is produced; only the saved cues already stored are surfaced.
 */
export function messageLabRecordToTimelineEvent(record: MessageLabRecord): RelationshipTimelineEvent {
  const createdAt = validIso(record.createdAt, new Date(0).toISOString());
  const cueIds = collectSavedCueIds(record);
  return {
    id: `message-lab:${record.id}`,
    ownerId: record.ownerId,
    ...(record.personId ? { personId: record.personId } : {}),
    sourceType: 'message-lab',
    sourceId: record.id,
    occurredAt: createdAt,
    createdAt,
    title: record.direction === 'incoming' ? 'Incoming message' : 'Outgoing message',
    ...(trimPreview(record.originalMessage) ? { summary: trimPreview(record.originalMessage) } : {}),
    eventType: 'message',
    direction: record.direction,
    ...(record.outcomeLater && MESSAGE_OUTCOME_MAP[record.outcomeLater] ? { outcome: MESSAGE_OUTCOME_MAP[record.outcomeLater] } : {}),
    isDerived: true,
    detail: {
      ...(trimPreview(record.originalMessage, 600) ? { originalText: trimPreview(record.originalMessage, 600) } : {}),
      ...(cueIds.length ? { cueIds, savedCues: cueIds.map(cueLabel) } : {}),
    },
  };
}

/** Adapt a Pause / No Contact record. Canceled pauses are recorded, never framed as failures. */
export function pauseRecordToTimelineEvent(record: PauseRecord): RelationshipTimelineEvent {
  const occurredAt = validIso(record.startedAt, new Date(0).toISOString());
  const purposeLabel = pausePurposeLabel(record.purpose);
  return {
    id: `pause:${record.id}`,
    ownerId: record.ownerId,
    ...(record.personId ? { personId: record.personId } : {}),
    sourceType: 'pause',
    sourceId: record.id,
    occurredAt,
    createdAt: occurredAt,
    title: `Pause · ${purposeLabel}`,
    summary: record.intention ? trimPreview(record.intention) : `Review point: ${record.durationLabel}`,
    eventType: 'pause',
    notes: record.durationLabel,
    isDerived: true,
    detail: {
      pausePurpose: record.purpose,
      pauseStatus: record.status,
      ...(record.intention ? { pauseIntention: record.intention } : {}),
    },
  };
}

/**
 * Adapt an Attachment Event Reflection. The user's own wording is preserved
 * verbatim; it is never converted into a fixed attachment-style diagnosis.
 */
export function attachmentEventToTimelineEvent(record: AttachmentEventRecord): RelationshipTimelineEvent {
  const createdAt = validIso(record.createdAt, validIso(record.updatedAt, new Date(0).toISOString()));
  const description = trimPreview(record.eventDescription);
  return {
    id: `attachment-event:${record.id}`,
    ownerId: '',
    sourceType: 'attachment-event',
    sourceId: record.id,
    occurredAt: createdAt,
    createdAt,
    title: description ? trimPreview(record.eventDescription, 80) ?? 'Event reflection' : 'Event reflection',
    ...(description ? { summary: description } : {}),
    eventType: 'reflection',
    isDerived: true,
    detail: {
      ...(record.eventDescription ? { attachmentEventDescription: record.eventDescription } : {}),
      ...(record.interpretedMeaning ? { attachmentInterpretedMeaning: record.interpretedMeaning } : {}),
      ...(record.relationshipLabel ? { relationshipLabel: record.relationshipLabel } : {}),
    },
  };
}

export interface ManualTimelineEventRecord {
  id: string;
  ownerId: string;
  personId?: string;
  eventType: TimelineEventType;
  occurredAt: string;
  title: string;
  notes?: string;
  reflection?: string;
  outcome?: TimelineOutcome;
  activation?: TimelineActivation;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

/** Adapt a manual timeline record into the shared display shape. */
export function manualRecordToTimelineEvent(record: ManualTimelineEventRecord): RelationshipTimelineEvent {
  const occurredAt = validIso(record.occurredAt, validIso(record.createdAt, new Date(0).toISOString()));
  const createdAt = validIso(record.createdAt, occurredAt);
  return {
    id: `manual:${record.id}`,
    ownerId: record.ownerId,
    ...(record.personId ? { personId: record.personId } : {}),
    sourceType: 'manual',
    sourceId: record.id,
    occurredAt,
    createdAt,
    title: record.title,
    ...(record.notes ? { summary: trimPreview(record.notes) } : {}),
    eventType: record.eventType,
    ...(record.outcome ? { outcome: record.outcome } : {}),
    ...(record.activation ? { activation: record.activation } : {}),
    ...(record.notes ? { notes: record.notes } : {}),
    ...(record.tags && record.tags.length ? { tags: [...record.tags] } : {}),
    isDerived: false,
    ...(record.reflection ? { detail: { manualReflection: record.reflection } } : {}),
  };
}

/** Chronological sort helper: occurredAt first, createdAt as a safe fallback. */
export function compareTimelineEvents(a: RelationshipTimelineEvent, b: RelationshipTimelineEvent): number {
  const aTime = Date.parse(a.occurredAt) || Date.parse(a.createdAt) || 0;
  const bTime = Date.parse(b.occurredAt) || Date.parse(b.createdAt) || 0;
  if (aTime !== bTime) return aTime - bTime;
  return a.id.localeCompare(b.id);
}

export type TimelineOrder = 'newest' | 'oldest';

export function sortTimelineEvents(events: RelationshipTimelineEvent[], order: TimelineOrder = 'newest'): RelationshipTimelineEvent[] {
  const sorted = [...events].sort(compareTimelineEvents);
  return order === 'newest' ? sorted.reverse() : sorted;
}
