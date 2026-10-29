// Canonical journal observation model — BodySignal Connected Exploration
// (Parts IV–V, XI, XXXIV).
//
// The journal store stays the existing owner-scoped `somatic_journal_logs`
// list (src/lib/storage/journalStorage.ts); these types extend the entry shape
// so question answers, body observations, and source context can accumulate in
// ONE observation instead of parallel stores. Entries written before this model
// exist simply omit the optional fields and behave as legacy somatic check-ins.
//
// INVARIANT (Part V): a BodySignalObservation records "I noticed X in my
// body." It deliberately has no field that can express causation between a
// psychological source and a body symptom. Never add `causedBy`, `because`,
// `derivedFromPattern`, or similar. A test pins this.

/** What kind of journal entry this is. Absent on legacy entries. */
export type JournalEntryType =
  | 'somatic-checkin'
  | 'freeform'
  | 'guided-question'
  | 'assessment-reflection'
  | 'practice-reflection'
  | 'symptom-observation';

/** Where an observation came from (the "door" the user entered through). */
export type JournalSourceType =
  | 'symptom'
  | 'pattern'
  | 'attachment'
  | 'relationship-dynamic'
  | 'safety-construct'
  | 'assessment'
  | 'practice'
  | 'script'
  | 'tool'
  | 'journal'
  | 'search'
  | 'daily-prompt';

export interface JournalSource {
  type: JournalSourceType;
  id: string;
  titleSnapshot?: string;
  sectionId?: string;
  lensId?: string;
}

/** Response shapes questions may use (Part VII registry aligns with this). */
export type JournalResponseType =
  | 'chips'
  | 'boolean'
  | 'single-choice'
  | 'multi-choice'
  | 'frequency'
  | 'short-text'
  | 'long-text'
  | 'body-check';

/** A question and the answer captured at save time (Part VIII snapshot). */
export interface JournalQuestionSnapshot {
  id: string;
  version: string;
  textSnapshot: string;
  responseType: JournalResponseType;
  answer: unknown;
  answeredAt?: string;
}

export interface JournalEntryContext {
  relationshipContext?: string;
  situation?: string;
  userTags?: string[];
}

/**
 * A body observation. Observation, NOT a psychosomatic causal claim:
 * "I noticed jaw tension" — never "my relationship pattern caused TMJ".
 */
export interface BodySignalObservation {
  symptomId?: string;
  label: string;
  location?: string;
  /** 1..10 self-rated intensity at notice time. */
  intensity?: number;
  noticedAt?: string;
  source: 'user-selected' | 'user-text' | 'ai-extracted';
}

// ── AI connection router (Parts XI–XV, XVI) ──────────────────────────────────

export type ConnectionTargetType =
  | 'symptom'
  | 'pattern'
  | 'attachment'
  | 'relationship-dynamic'
  | 'safety-context'
  | 'practice'
  | 'script'
  | 'recovery-section'
  | 'tool';

export type ConnectionCertainty = 'possible' | 'worth-comparing' | 'explicitly-mentioned';

/** One AI-suggested candidate. targetId must resolve against a real registry. */
export interface ConnectionCandidate {
  targetType: ConnectionTargetType;
  targetId: string;
  reason?: string;
  certainty: ConnectionCertainty;
  evidenceSnippet?: string;
}

/** Saved AI output: versioned snapshot, never overwrites the entry itself. */
export interface JournalConnectionSnapshot {
  /** Connection schema version (bump when the candidate shape changes). */
  schemaVersion: number;
  /** Provider/model abstraction identifier (never a secret). */
  model: string;
  generatedAt: string;
  candidates: ConnectionCandidate[];
}

export const JOURNAL_CONNECTION_SCHEMA_VERSION = 1;
