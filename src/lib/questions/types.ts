// ReflectionQuestionDefinition — shared question architecture
// (BodySignal Connected Exploration, Part VII; provenance per Part XLVIII).
//
// One registry, one vocabulary:
//  - `responseType` IS JournalResponseType (src/types/journal.ts) so the
//    question layer and the journal answer snapshot can never drift.
//  - Status reuses the editorial lifecycle vocabulary
//    (draft | needs-review | approved | published | archived) shared across
//    content classes, so Writer tooling speaks one language.
//  - `provenance` carries source file + source hash for imported wording
//    (no silent paraphrase — an integrity test recomputes the hash).

import type { JournalResponseType } from '../../types/journal';

export const QUESTION_SOURCE_TYPES = [
  'symptom',
  'pattern',
  'attachment',
  'relationship-dynamic',
  'safety-construct',
  'practice',
  /**
   * Shared, attachable-anywhere questions (e.g. QuickBodyCheck). Added beyond
   * the brief's example list: a reusable question has no single content
   * parent, and its id resolves against the registry itself rather than a
   * content registry. Integrity tests treat 'shared' as self-resolving.
   */
  'shared',
] as const;
export type QuestionSourceType = (typeof QUESTION_SOURCE_TYPES)[number];

export const QUESTION_RESPONSE_TYPES = [
  'chips',
  'boolean',
  'single-choice',
  'multi-choice',
  'frequency',
  'short-text',
  'long-text',
  'body-check',
] satisfies readonly JournalResponseType[];
export type QuestionResponseType = (typeof QUESTION_RESPONSE_TYPES)[number];

export const QUESTION_JOURNAL_BEHAVIORS = ['save-on-answer', 'offer-save', 'do-not-save'] as const;
export type QuestionJournalBehavior = (typeof QUESTION_JOURNAL_BEHAVIORS)[number];

/** Where a question is placed on its host page (Part XXVI). */
export const QUESTION_PLACEMENTS = [
  'after-intro',
  'after-section',
  'after-guide',
  'before-tools',
  'field-notes',
] as const;
export type QuestionPlacement = (typeof QUESTION_PLACEMENTS)[number];

/**
 * Editorial lifecycle. Only 'approved' and 'published' questions are
 * reachable from the production accessor (draft/needs-review/archived are
 * DEV/editorial-preview only — Part XLVII).
 */
export const QUESTION_STATUSES = ['draft', 'needs-review', 'approved', 'published', 'archived'] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export const QUESTION_PROVENANCE_LEVELS = [
  /** Wording traced to a source file; sourceFile + sourceHash required. */
  'source-supported',
  /** BodySignal-authored reflection structure (brief/framework content). */
  'bodysignal-framework',
  /** Editorial authoring with no external source file. */
  'editorial',
] as const;
export type QuestionProvenanceLevel = (typeof QUESTION_PROVENANCE_LEVELS)[number];

export interface QuestionProvenance {
  level: QuestionProvenanceLevel;
  /** Repo-relative source file. Required (and verified) for source-supported. */
  sourceFile?: string;
  /** sha256 hex of the raw stored source value, computed at authoring time. */
  sourceHash?: string;
  /** Section/field locator inside the source (e.g. "journalPrompts[3]"). */
  section?: string;
}

export interface QuestionOption {
  id: string;
  label: string;
}

export interface ReflectionQuestionDefinition {
  /** Stable, unique across the registry. */
  id: string;
  /** Question wording version, e.g. "v1". Bump on any visible wording change. */
  version: string;
  /** Exact visible question text. */
  prompt: string;
  sourceType: QuestionSourceType;
  sourceId: string;
  sectionId?: string;
  lensId?: string;
  responseType: QuestionResponseType;
  options?: QuestionOption[];
  /** Default placement on the host page; content metadata may override. */
  placement?: QuestionPlacement;
  journalBehavior: QuestionJournalBehavior;
  status: QuestionStatus;
  provenance: QuestionProvenance;
}
