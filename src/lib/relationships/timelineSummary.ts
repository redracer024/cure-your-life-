// Relationship Timeline — descriptive pattern summary ("What keeps showing up?").
//
// This is DESCRIPTIVE, not causal. It counts what the user recorded and reports
// simple local observations. It never diagnoses a person, never scores a
// relationship's quality, and never asserts that one event caused another.
//
// Forbidden outputs (enforced by tests): "toxic", "narcissist", "avoidant
// attachment" as a verdict, "proves", "caused by", "health score", diagnosis,
// or a prediction that a relationship will succeed or fail.
import {
  cueLabel,
  type RelationshipTimelineEvent,
  type TimelineActivation,
  type TimelineEventType,
  type TimelineOutcome,
  TIMELINE_EVENT_TYPE_LABELS,
  TIMELINE_ACTIVATION_LABELS,
  TIMELINE_OUTCOME_LABELS,
} from './relationshipTimeline';

export type TimelineObservationKind = 'count' | 'repeat' | 'sequence' | 'cue' | 'activation' | 'outcome';

export interface TimelineObservation {
  id: string;
  kind: TimelineObservationKind;
  /** Descriptive sentence. Always about what was recorded, never about why. */
  text: string;
  /** How many recorded events support this observation. */
  evidenceCount: number;
}

const CUE_MIN_COUNT = 2;
const REPEAT_MIN_COUNT = 3;
const SEQUENCE_CONFLICT_WINDOW = 5;

function countByEventType(events: RelationshipTimelineEvent[]): Map<TimelineEventType, number> {
  const counts = new Map<TimelineEventType, number>();
  for (const event of events) counts.set(event.eventType, (counts.get(event.eventType) ?? 0) + 1);
  return counts;
}

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count === 1 ? singular : pluralForm;
}

function chronological(events: RelationshipTimelineEvent[]): RelationshipTimelineEvent[] {
  return [...events].sort((a, b) => {
    const aTime = Date.parse(a.occurredAt) || Date.parse(a.createdAt) || 0;
    const bTime = Date.parse(b.occurredAt) || Date.parse(b.createdAt) || 0;
    if (aTime !== bTime) return aTime - bTime;
    return a.id.localeCompare(b.id);
  });
}

/** Aggregate saved Message Lab cues. "flagged in saved exchanges" — never a personality claim. */
export function aggregateSavedCues(events: RelationshipTimelineEvent[]): TimelineObservation[] {
  const counts = new Map<string, number>();
  for (const event of events) {
    if (event.sourceType !== 'message-lab') continue;
    for (const cueId of event.detail?.cueIds ?? []) {
      counts.set(cueId, (counts.get(cueId) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= CUE_MIN_COUNT)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cueId, count]) => ({
      id: `cue:${cueId}`,
      kind: 'cue' as const,
      text: `${cueLabel(cueId)} was flagged in ${count} saved ${plural(count, 'exchange')}.`,
      evidenceCount: count,
    }));
}

/**
 * Build the descriptive observations shown under "What keeps showing up?".
 * Returns an empty array when nothing meaningful is recorded, so the UI can
 * stay honest rather than fabricate a pattern.
 */
export function summarizeTimeline(events: RelationshipTimelineEvent[]): TimelineObservation[] {
  if (events.length === 0) return [];
  const observations: TimelineObservation[] = [];
  const counts = countByEventType(events);

  const conflictCount = counts.get('conflict') ?? 0;
  if (conflictCount > 0) {
    observations.push({
      id: 'count:conflict',
      kind: 'count',
      text: `${conflictCount} ${plural(conflictCount, 'conflict')} ${conflictCount === 1 ? 'is' : 'are'} recorded in this timeline.`,
      evidenceCount: conflictCount,
    });
  }

  const repairCount = counts.get('repair') ?? 0;
  if (repairCount > 0) {
    observations.push({
      id: 'count:repair',
      kind: 'count',
      text: `${repairCount} repair or apology ${plural(repairCount, 'event')} ${repairCount === 1 ? 'is' : 'are'} recorded.`,
      evidenceCount: repairCount,
    });
  }

  const pauseCount = counts.get('pause') ?? 0;
  if (pauseCount > 0) {
    observations.push({
      id: 'count:pause',
      kind: 'count',
      text: `${pauseCount} ${plural(pauseCount, 'pause')} ${pauseCount === 1 ? 'is' : 'are'} recorded.`,
      evidenceCount: pauseCount,
    });
  }

  const mostRepeated = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (mostRepeated && mostRepeated[1] >= REPEAT_MIN_COUNT) {
    const [eventType, count] = mostRepeated;
    observations.push({
      id: `repeat:${eventType}`,
      kind: 'repeat',
      text: `${TIMELINE_EVENT_TYPE_LABELS[eventType]} is the most repeated recorded event type (${count} times).`,
      evidenceCount: count,
    });
  }

  // Repeated user-reported activation labels.
  const activationCounts = new Map<TimelineActivation, number>();
  for (const event of events) {
    if (!event.activation) continue;
    activationCounts.set(event.activation, (activationCounts.get(event.activation) ?? 0) + 1);
  }
  for (const [activation, count] of activationCounts) {
    if (count < REPEAT_MIN_COUNT) continue;
    observations.push({
      id: `activation:${activation}`,
      kind: 'activation',
      text: `You recorded feeling ${TIMELINE_ACTIVATION_LABELS[activation].toLowerCase()} in ${count} recent ${plural(count, 'event')}.`,
      evidenceCount: count,
    });
  }

  // Repeated user-reported outcomes.
  const outcomeCounts = new Map<TimelineOutcome, number>();
  for (const event of events) {
    if (!event.outcome) continue;
    outcomeCounts.set(event.outcome, (outcomeCounts.get(event.outcome) ?? 0) + 1);
  }
  for (const [outcome, count] of outcomeCounts) {
    if (count < REPEAT_MIN_COUNT) continue;
    observations.push({
      id: `outcome:${outcome}`,
      kind: 'outcome',
      text: `You recorded feeling ${TIMELINE_OUTCOME_LABELS[outcome].toLowerCase()} afterward in ${count} recorded ${plural(count, 'event')}.`,
      evidenceCount: count,
    });
  }

  // Descriptive ordering only: conflicts that were later followed by a pause.
  const ordered = chronological(events);
  const recentConflicts = ordered.filter((event) => event.eventType === 'conflict').slice(-SEQUENCE_CONFLICT_WINDOW);
  if (recentConflicts.length >= 2) {
    const followedByPause = recentConflicts.filter((conflict) => {
      const conflictTime = Date.parse(conflict.occurredAt) || Date.parse(conflict.createdAt) || 0;
      return ordered.some((event) => {
        if (event.eventType !== 'pause') return false;
        const pauseTime = Date.parse(event.occurredAt) || Date.parse(event.createdAt) || 0;
        return pauseTime >= conflictTime;
      });
    }).length;
    if (followedByPause > 0) {
      observations.push({
        id: 'sequence:conflict-pause',
        kind: 'sequence',
        text: `${followedByPause} of the last ${recentConflicts.length} recorded ${plural(recentConflicts.length, 'conflict')} ${followedByPause === 1 ? 'was' : 'were'} followed by a pause in the record.`,
        evidenceCount: followedByPause,
      });
    }
  }

  observations.push(...aggregateSavedCues(events));
  return observations;
}
