// Generic assessment platform contracts (Assessment Platform Part VI–VII).
//
// BodySignal has THREE assessment families:
//   1. Attachment Dynamics         — existing, wrapped as an adapter
//   2. Pattern Profile             — infrastructure + DEV fixtures
//   3. Relationship & Conflict     — infrastructure + DEV fixtures
//
// Everything here is machinery: schemas, tiers, versioning, typed result
// targets, and a result shape that supports several matches instead of one
// personality label. Production question banks for families 2 and 3 come from
// editorial — this module never authors them.
//
// Non-diagnostic rules baked into the types (§47, §50):
//  - a result carries matches/contrasts/uncertain sets, never a type label
//  - safety-relevant answers can only produce a POINTER to Safety & Harm
//    material, never a claim about what is happening in someone's life

/** Centralized so editorial naming can change without touching engine code. */
export type AssessmentFamilyId =
  | 'attachment-dynamics'
  | 'pattern-profile'
  | 'relationship-conflict-profile';

export type AssessmentTierId = 'quick' | 'deep';

export type AssessmentDomainId = 'attachment' | 'person-patterns' | 'relationship-dynamics';

/** Lifecycle: 'development' never appears as a runnable production card. */
export type AssessmentLifecycleStatus = 'live' | 'development';

export type QuestionStatus = 'draft' | 'reviewed' | 'published';

export type ResponseType = 'likert' | 'scenario-choice' | 'multi-select' | 'context-choice';

export type ResultTargetKind =
  /** A canonical person-pattern detail page. */
  | 'pattern'
  /** An Attachment concept / section (adapter family only). */
  | 'attachment-concept'
  /** A relationship tendency (loops between positions, not a person label). */
  | 'relationship-tendency'
  /** Safety-relevant answer content — never rendered as a result match. */
  | 'safety-context';

/** Where a result target should take the reader (typed — §49). */
export type ResultRoute =
  | { kind: 'pattern'; slug: string }
  | { kind: 'relationship-dynamic'; slug: string }
  | { kind: 'safety-construct' }
  | { kind: 'attachment-section'; sectionId: string }
  | { kind: 'none' };

export interface AssessmentTargetDecl {
  /** Stable, namespaced id — validated against every scoring reference. */
  id: string;
  kind: ResultTargetKind;
  /** Factual description of what the target measures — never a person label. */
  label: string;
  /** Paired opposite used for the contrasts[] section of a result. */
  contrastWith?: string;
  /** Minimum answered items before this target is reportable (else uncertain). */
  minAnswers?: number;
  route?: ResultRoute;
}

export interface OptionScore {
  targetId: string;
  /** 0..1 contribution when this option is chosen. */
  value: number;
}

export interface AssessmentOption {
  value: string;
  label: string;
  /** Choice / multi-select contribution. Likert items use scoringRefs instead. */
  scores?: OptionScore[];
}

/** A typed scoring reference: arbitrary strings can never become targets. */
export interface ScoringRef {
  targetId: string;
  /** 1 (more of the item ⇒ more of the target), -1 (inverse). Default 1. */
  direction?: 1 | -1;
}

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  responseType: ResponseType;
  options: AssessmentOption[];
  scoringRefs: ScoringRef[];
  /** Quick is a subset of Deep (validated). */
  tiers: AssessmentTierId[];
  /** Context dimensions this item speaks to, e.g. 'partner', 'under-stress'. */
  contexts?: string[];
  notApplicableAllowed?: boolean;
  clarification?: string;
  status: QuestionStatus;
  sourceNote?: string;
}

export interface AssessmentQuestionBank {
  /** Bank version — distinct from the assessment/scoring versions. */
  version: string;
  items: AssessmentQuestion[];
}

export interface AssessmentTierDef {
  id: AssessmentTierId;
  label: string;
  access: 'free' | 'premium';
  /** One honest sentence — depth, not truth (§44). */
  summary: string;
  /** Known item count when the bank exists. */
  itemCount?: number;
}

export interface AssessmentVersionInfo {
  version: string;
  scoringVersion: string;
}

export interface ScoringModel {
  kind: 'normalized-mean';
  likertMin: number;
  likertMax: number;
  /** ≥ primaryThreshold ⇒ primary match. */
  primaryThreshold: number;
  /** ≥ secondaryThreshold and below primary ⇒ secondary match. */
  secondaryThreshold: number;
}

export interface AssessmentDefinition {
  id: AssessmentFamilyId;
  title: string;
  description: string;
  domain: AssessmentDomainId;
  status: AssessmentLifecycleStatus;
  /**
   * 'attachment' delegates to the existing, untouched Attachment engine;
   * 'generic' runs questionBank items through runGenericAssessment.
   */
  implementation: 'attachment' | 'generic';
  currentVersion: AssessmentVersionInfo;
  versions: AssessmentVersionInfo[];
  tiers: AssessmentTierDef[];
  /** Declared result targets — the allow-list for scoring references. */
  targets: AssessmentTargetDecl[];
  /** Null for the Attachment adapter (its specialized items stay as they are). */
  questionBank: AssessmentQuestionBank | null;
  /** Result kinds this family may return (§49). */
  resultTargets: ResultTargetKind[];
  scoringModel: ScoringModel;
}

// ---------------------------------------------------------------------------
// Answers + results
// ---------------------------------------------------------------------------

export type AssessmentAnswer =
  | { itemId: string; kind: 'likert'; value: number }
  | { itemId: string; kind: 'choice'; value: string }
  | { itemId: string; kind: 'multi'; values: string[] }
  | { itemId: string; kind: 'not-applicable'; reason?: string };

export type AssessmentAnswerMap = Record<string, AssessmentAnswer>;

export interface AssessmentMatch {
  targetId: string;
  kind: ResultTargetKind;
  /** Factual target label ("appeasing under conflict"), never a person name. */
  label: string;
  /** 0..1 mean contribution across answered items referencing the target. */
  score: number;
  answeredCount: number;
  route?: ResultRoute;
}

export interface AssessmentContrast {
  match: AssessmentMatch;
  against: AssessmentMatch;
}

export interface AssessmentContextualResult {
  context: string;
  matches: AssessmentMatch[];
}

export interface AssessmentNextStep {
  kind: 'open-pattern' | 'open-relationship-dynamic' | 'open-attachment' | 'open-safety' | 'reflection';
  label: string;
  route?: ResultRoute;
}

export interface AssessmentRunResult {
  assessmentId: AssessmentFamilyId;
  version: string;
  scoringVersion: string;
  tier: AssessmentTierId;
  completedAt: string;
  itemCount: number;
  primary: AssessmentMatch[];
  secondary: AssessmentMatch[];
  contrasts: AssessmentContrast[];
  contextual: AssessmentContextualResult[];
  uncertain: AssessmentMatch[];
  nextSteps: AssessmentNextStep[];
  /**
   * §50: a pointer to Safety & Harm material, or null. Never a claim that
   * abuse, a trauma bond, or a Predator is present.
   */
  safetyNote: string | null;
}

export const SAFETY_RESULT_NOTE =
  'Some answers overlap with safety concerns. Review this Safety & Harm material.';
