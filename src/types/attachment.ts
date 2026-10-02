// Attachment Dynamics — data contracts.
//
// Attachment Dynamics is a first-class BodySignal section that asks a different
// question from the Medical Dictionary ("what is happening in the body?") and
// the Pattern Dictionary ("what protective role or strategy do I fall into?").
//
// It asks: what happens to closeness, distance, reassurance, dependence, trust,
// vulnerability, autonomy, and repair when an important relationship feels
// uncertain?
//
// ARCHITECTURE PRINCIPLE: attachment is modelled as two continuous dimensions
// (anxiety and avoidance), not fixed categorical types. Familiar style names
// (secure / anxious / avoidant / high-anxiety-high-avoidance) are optional
// DESCRIPTIVE OVERLAYS derived from dimensional positions. They are never the
// primary stored result and are never required.
//
// SCOPE PRINCIPLE: general tendency, relationship-specific attachment, and
// state/recent-interaction activation are SEPARATE measurements. Behaviour alone
// must never be read as an attachment verdict — context is modelled alongside.
//
// NO DIAGNOSIS: nothing in this module is a clinical instrument, threshold, or
// diagnostic. Final researched psychology content is authored separately; this
// task ships the architecture only.

// ---------------------------------------------------------------------------
// Dimensions & scopes
// ---------------------------------------------------------------------------

/** The continuous dimensions Attachment Dynamics measures. */
export type AttachmentDimension = 'anxiety' | 'avoidance' | 'security' | 'activation';

/** Where a measurement applies. Kept separate on purpose. */
export type AttachmentScope = 'general' | 'current-relationship' | 'state' | 'security';

/** Stable composite key for a dimensional score band. */
export type AttachmentScoreKey = `${AttachmentScope}:${AttachmentDimension}`;

export type AttachmentConfidence = 'low' | 'moderate' | 'high';

/**
 * A single partner's dimensional position, matching AttachmentDescriptivePosition
 * without the indeterminate case.
 */
export type AttachmentDimensionalPositionId = Exclude<AttachmentDescriptivePosition, 'indeterminate'>;

/**
 * A dyadic configuration id: two dimensional positions joined by '--'. These
 * ids are INTERNAL and purely dimensional. They replaced the older style-ish
 * ids (secure-*, anxious-*, avoidant-*, high-high-*). Familiar style names
 * survive only as optional secondary metadata on a pairing profile — never as
 * ids, never as the stored result, and never as 'disorganized'. There is no
 * separate "fearful-avoidant" token: high anxiety + high avoidance is simply the
 * dimensional position `higher-anxiety-higher-avoidance`.
 */
export type AttachmentConfigurationId = `${AttachmentDimensionalPositionId}--${AttachmentDimensionalPositionId}`;

/** A rough descriptive position derived from the two dimensions. Overlay only. */
export type AttachmentDescriptivePosition =
  | 'lower-anxiety-lower-avoidance'
  | 'higher-anxiety-lower-avoidance'
  | 'lower-anxiety-higher-avoidance'
  | 'higher-anxiety-higher-avoidance'
  | 'indeterminate';

// ---------------------------------------------------------------------------
// Relationship targeting (Phase 8)
// ---------------------------------------------------------------------------

/**
 * Which relationship a result describes. `general` means the result is about no
 * single relationship. A result must never silently mix "relationships in
 * general" with "this specific person".
 */
export type AttachmentRelationshipTargetId =
  | 'general'
  | 'current-romantic-partner'
  | 'recent-romantic-partner'
  | 'parent'
  | 'friend'
  | 'other-close-relationship';

export interface AttachmentRelationshipTarget {
  id: AttachmentRelationshipTargetId;
  /** Optional free-form local label. Never an identity, never required. */
  label?: string;
}

// ---------------------------------------------------------------------------
// Security capacities (Phase 4) — measured positively, never just "low anxiety
// + low avoidance". No invented validated scale and no clinical threshold.
// ---------------------------------------------------------------------------

export type AttachmentSecurityCapacityId =
  | 'direct-support-seeking'
  | 'receiving-care'
  | 'tolerating-ordinary-separateness'
  | 'autonomy-with-connection'
  | 'communicated-space'
  | 're-engagement'
  | 'repair'
  | 'flexible-reassurance'
  | 'responsive-support';

export interface AttachmentSecurityCapacityDefinition {
  id: AttachmentSecurityCapacityId;
  label: string;
  description: string;
  development: true;
}

export interface AttachmentSecurityCapacityScore {
  capacityId: AttachmentSecurityCapacityId;
  label: string;
  /** Mean of the capacity's scorable items, or null when nothing was scorable. */
  mean: number | null;
  /** Normalised 0..1 across the scale, or null. */
  normalized: number | null;
  itemCount: number;
  answeredCount: number;
  excludedCount: number;
  hasInsufficientData: boolean;
  confidence: AttachmentConfidence;
}

/**
 * Broader BodySignal-created groupings of the nine capacities, so the result can
 * surface three comprehensible areas instead of nine fragments. These are NOT
 * validated subscales.
 */
export type AttachmentSecurityCompositeId = 'support' | 'autonomy' | 'repair';

export interface AttachmentSecurityCompositeDefinition {
  id: AttachmentSecurityCompositeId;
  label: string;
  description: string;
  members: AttachmentSecurityCapacityId[];
  /** Always true: composites are BodySignal-created, not validated subscales. */
  bodysignalCreated: true;
  development: true;
}

export interface AttachmentSecurityCompositeScore {
  compositeId: AttachmentSecurityCompositeId;
  label: string;
  normalized: number | null;
  answeredCount: number;
  itemCount: number;
  excludedCount: number;
  hasInsufficientData: boolean;
  memberCapacityIds: AttachmentSecurityCapacityId[];
}

// ---------------------------------------------------------------------------
// Substance state (Phase 13) — kept distinct from baseline orientation.
// ---------------------------------------------------------------------------

export type AttachmentSubstanceStateId =
  | 'sober-baseline'
  | 'intoxicated'
  | 'withdrawal-comedown'
  | 'early-recovery'
  | 'partner-intoxicated'
  | 'both-intoxicated'
  | 'unknown';

export interface AttachmentSubstanceStateDefinition {
  id: AttachmentSubstanceStateId;
  label: string;
  description: string;
  /**
   * True when behaviour in this state should NOT be read as the person's
   * baseline attachment orientation.
   */
  notBaselineOrientation: boolean;
  development: true;
}

// ---------------------------------------------------------------------------
// Interpretation readiness (Phase 6/8) — how much usable context exists. This is
// described in plain language, NOT as a psychometric confidence score, and it
// never changes a dimensional score.
// ---------------------------------------------------------------------------

export type AttachmentInterpretationReadinessReason =
  | 'sufficient-responses'
  | 'sparse-responses'
  | 'many-opt-outs'
  | 'unclear-relationship-target'
  | 'unknown-sober-baseline'
  | 'recent-unusual-stress'
  | 'heavy-substance-state-contamination'
  | 'general-and-partner-specific-diverge';

/**
 * Descriptive interpretation-readiness levels. These are deliberately NOT called
 * confidence scores and imply no psychometric precision.
 */
export type AttachmentReadinessLevel =
  | 'enough-context'
  | 'some-limits'
  | 'substantial-limits'
  | 'insufficient-context';

/**
 * Product heuristics used to derive readiness. They are TUNABLE PRODUCT
 * DEFAULTS, explicitly not validated cut-offs.
 */
export interface AttachmentInterpretationHeuristics {
  layerDivergenceThreshold: number;
  manyOptOutCount: number;
  manyOptOutRatio: number;
  minAnsweredForReadiness: number;
  minAnsweredRatioForReadiness: number;
}

export interface AttachmentInterpretationReadiness {
  level: AttachmentReadinessLevel;
  reasons: AttachmentInterpretationReadinessReason[];
  /**
   * True when the general tendency and the current-relationship pattern differ.
   * This is a normal, expected difference — NOT a contradiction.
   */
  layersDiverge: boolean;
  /** The product heuristics behind this reading. Not evidence of validity. */
  heuristics: AttachmentInterpretationHeuristics;
}

// ---------------------------------------------------------------------------
// Evidence & provenance (mirrors the epistemic discipline of the Lenses system)
// ---------------------------------------------------------------------------

/**
 * How strongly a claim is supported. Deliberately reuses the five-band framing
 * already used by Understanding the Lenses so authors learn one vocabulary.
 */
export type AttachmentEvidenceClass =
  | 'established'
  | 'plausible'
  | 'emerging'
  | 'traditional'
  | 'not-established';

export type AttachmentSourceKind =
  | 'meta-analysis'
  | 'longitudinal-study'
  | 'review'
  | 'theory'
  | 'clinical-guide'
  | 'self-report-measure'
  | 'unspecified';

/** What kind of publication a source is. */
export type AttachmentSourceType =
  | 'foundational-theory'
  | 'peer-reviewed-primary'
  | 'meta-analysis'
  | 'systematic-review'
  | 'psychometric'
  | 'longitudinal'
  | 'dyadic'
  | 'practical-secondary'
  | 'book'
  | 'clinical-secondary';

/**
 * How thoroughly a citation has been checked. Deliberately not binary: a source
 * remembered from a research tool is weaker than one checked against the work
 * itself, and records must not pretend otherwise.
 */
export type AttachmentSourceVerification =
  | 'verified-bibliographic'
  | 'verified-from-research-output'
  | 'partially-verified'
  | 'needs-verification';

/** Whether a source should be prioritised when loading the research corpus. */
export type AttachmentNotebookLmPriority = 'high' | 'medium' | 'low' | 'none';

export interface AttachmentSourceReference {
  id: string;
  /** Human-readable citation label. */
  label: string;
  kind: AttachmentSourceKind;
  authors: string[];
  /** Null when the exact year is not established in the current record. */
  year: number | null;
  title: string;
  /** Journal, publisher, or outlet; null when unknown. */
  publication: string | null;
  sourceType: AttachmentSourceType;
  /** Conservative evidence tier (1 = strongest). */
  tier: AttachmentSourceTier;
  topics: string[];
  /** How this source may legitimately be used in claims. */
  evidenceUse: string;
  verification: AttachmentSourceVerification;
  /** True only when a human has verified the citation against the source itself. */
  verified: boolean;
  /** Never invented: null when the DOI is unknown. */
  doi: string | null;
  /** Never invented: null when the URL is unknown. */
  url: string | null;
  /** Null when full-text availability is unknown. */
  fullTextAvailable: boolean | null;
  notes?: string;
  cautions?: string[];
  /**
   * True when the source's framework (e.g. polyvagal theory) must NEVER be
   * presented as the scientific mechanism of adult attachment. Such a source
   * may inform a prohibition or a non-scientific perspective frame, but never a
   * scientific-attachment claim.
   */
  separateFromScientific?: boolean;
  /**
   * Set when the DeepSeek and Qwen research runs disagreed about this source or
   * its findings. The disagreement is preserved rather than averaged away.
   */
  disagreementNote?: string;
  notebookLmPriority: AttachmentNotebookLmPriority;
  /** Authoring-manifest target ids this source supports. */
  usedByTargetIds: string[];
  development: true;
}

/**
 * Distinguishes an established construct from a BodySignal interpretation.
 * An interpretation may be offered as a lens; it must never read as doctrine.
 */
export type AttachmentClaimOrigin = 'established-construct' | 'bodysignal-interpretation';

export interface AttachmentClaim {
  id: string;
  text: string;
  origin: AttachmentClaimOrigin;
  evidence: AttachmentEvidenceClass;
  /** Source ids resolved against the source registry. */
  sourceIds: string[];
  /** Optional frank caution shown with the claim. */
  caution?: string;
}

// ---------------------------------------------------------------------------
// Content sections
// ---------------------------------------------------------------------------

/** The full Attachment Dynamics section taxonomy. */
export type AttachmentSectionId =
  | 'overview'
  | 'origins'
  | 'relationships'
  | 'conflict'
  | 'communication'
  | 'reassurance'
  | 'space-and-independence'
  | 'sex-and-intimacy'
  | 'receiving-care'
  | 'separation'
  | 'repair'
  | 'body-and-nervous-system'
  | 'context-and-activation'
  | 'substances-and-state'
  | 'attachment-or-context'
  | 'perspectives'
  | 'toward-security'
  | 'attachment-event-reflection'
  | 'journal'
  | 'pairings'
  | 'journey-across-time'
  | 'assessment';

export interface AttachmentSectionMeta {
  id: AttachmentSectionId;
  label: string;
  /** Short supporting line for navigation. */
  blurb: string;
  /** Grouping used by the section nav. */
  group: 'foundations' | 'dynamics' | 'patterns' | 'reflection' | 'tools';
  /** Whether the section is a tool/shell rather than prose content. */
  kind: 'content' | 'tool';
}

export interface AttachmentPerspective {
  id: string;
  label: string;
  question: string;
  content: string;
  reflection: string;
  /**
   * Which epistemic frame this perspective belongs to. Traditional and symbolic
   * frames must never be blended into scientific attachment content.
   */
  perspectiveKind?: AttachmentPerspectiveKind;
}

export interface AttachmentExercise {
  id: string;
  title: string;
  summary: string;
}

export interface AttachmentReflectionPrompt {
  id: string;
  prompt: string;
}

export interface AttachmentRelatedPatternLink {
  patternId: string;
  /**
   * How the Pattern and the attachment construct are related. These are
   * deliberately guarded words. There is NO 'causes' or 'equals' relation.
   */
  relation: 'related' | 'commonly-overlapping' | 'conceptually-distinct' | 'possible-interaction';
  note: string;
}

export interface AttachmentRelatedConstructLink {
  constructId: string;
  relation: 'related' | 'commonly-overlapping' | 'conceptually-distinct' | 'possible-interaction';
  note: string;
}

/** A content block within a construct, e.g. "Conflict" inside "Avoidant leaning". */
export interface AttachmentContentSection {
  id: AttachmentSectionId;
  title: string;
  summary?: string;
  claims: AttachmentClaim[];
}

/**
 * A named attachment construct. In this task there is no authoritative content:
 * constructs exist to prove the schema and render the shell. Every construct is
 * flagged `development: true` until researched copy replaces it.
 */
export interface AttachmentConstruct {
  id: string;
  name: string;
  shortDescription: string;
  /** Dimensional focus used for grouping/filtering, not for scoring. */
  focus: AttachmentDimension[];
  sections: AttachmentContentSection[];
  perspectives: AttachmentPerspective[];
  exercises: AttachmentExercise[];
  reflectionPrompts: AttachmentReflectionPrompt[];
  relatedPatterns: AttachmentRelatedPatternLink[];
  relatedConstructs: AttachmentRelatedConstructLink[];
  /** Explicit caution block; must be present whenever a claim is interpretive. */
  cautions: string[];
  development: true;
}

// ---------------------------------------------------------------------------
// Context model (Phase 5)
// ---------------------------------------------------------------------------

export type AttachmentContextCategory = 'relational' | 'substance' | 'state' | 'unknown';

export type AttachmentStateContextId =
  | 'calm-safe'
  | 'ordinary-separation'
  | 'relationship-instability'
  | 'betrayal'
  | 'hostility-yelling'
  | 'repeated-interruption'
  | 'coercion-threat'
  | 'intoxication'
  | 'withdrawal-comedown'
  | 'user-intoxicated'
  | 'partner-intoxicated'
  | 'both-intoxicated'
  | 'fatigue'
  | 'overstimulation'
  | 'acute-stress'
  | 'grief'
  | 'illness'
  | 'early-recovery'
  | 'recent-breakup'
  | 'major-conflict'
  | 'unclear';

export interface AttachmentContextDefinition {
  id: AttachmentStateContextId;
  label: string;
  category: AttachmentContextCategory;
  /** Links a substance context to the substance-state vocabulary, when relevant. */
  substanceState?: AttachmentSubstanceStateId;
  description: string;
  /**
   * True when the context itself may fully explain the behaviour, so attachment
   * interpretation would be premature. Used by the "Attachment or a Reasonable
   * Reaction?" architecture.
   */
  mayExplainBehaviourWithoutAttachment: boolean;
}

// ---------------------------------------------------------------------------
// Event model (Phase 6)
// ---------------------------------------------------------------------------

export type AttachmentEventStrategy =
  | 'direct-support-seeking'
  | 'hyperactivation'
  | 'deactivation'
  | 'mixed-approach-avoid'
  | 'secure-response'
  | 'contextual-disengagement'
  | 'unclear';

export type AttachmentEventStageId =
  | 'trigger'
  | 'perceived-threat'
  | 'body-arousal-cues'
  | 'working-model-prediction'
  | 'strategy'
  | 'bid-action'
  | 'partner-response'
  | 'support-fit'
  | 'support-reception'
  | 'state-security-change'
  | 'repair-reengagement'
  | 'longer-term-learning';

export type AttachmentSupportFit = 'well-matched' | 'partially-matched' | 'mismatched' | 'unclear';
export type AttachmentSupportReception = 'received' | 'partially-received' | 'not-received' | 'unclear';
export type AttachmentSecurityShift = 'toward-security' | 'no-change' | 'toward-insecurity' | 'unclear';
export type AttachmentRepairOutcome = 'repaired' | 'partially-repaired' | 'not-repaired' | 'not-attempted' | 'unclear';

export interface AttachmentEventStage<TValue = unknown> {
  id: AttachmentEventStageId;
  label: string;
  value: TValue | null;
  note?: string;
}

/**
 * An extensible single-incident analysis. It describes a possible sequence; it
 * is NOT an automated diagnosis and never scores the person.
 */
export interface AttachmentEvent {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Relationship this event belongs to, if known. Free-form local ref. */
  relationshipRef?: string;
  /** One or more contexts active during the event. */
  contextIds: AttachmentStateContextId[];
  stages: {
    trigger: AttachmentEventStage<string>;
    perceivedThreat: AttachmentEventStage<string>;
    bodyArousalCues: AttachmentEventStage<string[]>;
    workingModelPrediction: AttachmentEventStage<string>;
    strategy: AttachmentEventStage<AttachmentEventStrategy>;
    bidAction: AttachmentEventStage<string>;
    partnerResponse: AttachmentEventStage<string>;
    supportFit: AttachmentEventStage<AttachmentSupportFit>;
    supportReception: AttachmentEventStage<AttachmentSupportReception>;
    stateSecurityChange: AttachmentEventStage<AttachmentSecurityShift>;
    repairReengagement: AttachmentEventStage<AttachmentRepairOutcome>;
    longerTermLearning: AttachmentEventStage<string>;
  };
  confidence: AttachmentConfidence;
  development: true;
}

/** Context labels used by saved event reflections; always descriptive, never scored. */
export type AttachmentEventStateContextId =
  | 'sober'
  | 'user-intoxicated'
  | 'withdrawal-comedown'
  | 'early-recovery'
  | 'partner-intoxicated'
  | 'both-intoxicated'
  | 'sleep-deprived'
  | 'illness'
  | 'grief'
  | 'acute-stress'
  | 'other';

export type AttachmentEventSafetyContextId =
  | 'none-noted'
  | 'yelling'
  | 'intimidation'
  | 'coercion'
  | 'threat'
  | 'violence'
  | 'blocked-exit'
  | 'severe-intoxication'
  | 'other';

export type AttachmentEventHelpfulness = 'helped' | 'partly-helped' | 'did-not-help' | 'unclear' | 'not-applicable';
export type AttachmentContribution = 'not-noticed' | 'some' | 'a-lot' | 'unclear' | 'not-applicable';

/** A user-authored local reflection record. It is not an assessment response or score. */
export interface AttachmentEventRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  relationshipTarget?: AttachmentRelationshipTargetId;
  relationshipLabel?: string;
  eventDescription?: string;
  interpretedMeaning?: string;
  bodySignals?: string[];
  strategySignals?: AttachmentEventStrategy[];
  strategyFreeText?: string;
  partnerResponseSignals?: string[];
  partnerResponseFreeText?: string;
  strategyHelpfulness?: AttachmentEventHelpfulness;
  strategyProtectedFrom?: string;
  strategyCost?: string;
  contextFactors?: string[];
  attachmentContribution?: AttachmentContribution;
  contextContribution?: AttachmentContribution;
  nextFlexibleMove?: string;
  stateContext?: AttachmentEventStateContextId[];
  safetyContext?: AttachmentEventSafetyContextId[];
}


// ---------------------------------------------------------------------------
// Withdrawal / space model (Phase 5)
// ---------------------------------------------------------------------------
//
// A temporary, communicated, non-punitive pause that ends in re-engagement is
// NOT the same thing as repeated unannounced exits or punitive withdrawal. This
// structure deliberately records the ingredients of that distinction without
// encoding "taking space = avoidant attachment" and without treating any
// specific return-time rule as a validated universal script. It never returns a
// healthy/unhealthy verdict; interpretation happens later, with context.

export type AttachmentPausePurpose =
  | 'regulate-overload'
  | 'protect-from-hostility'
  | 'avoid-vulnerability'
  | 'punish-or-send-a-message'
  | 'unreflective-exit'
  | 'unclear';

export interface AttachmentSpaceSignal {
  id: string;
  createdAt: string;
  /** Contexts active around the pause. */
  contextIds: AttachmentStateContextId[];
  /** Why the pause happened, as far as it can be described. */
  purpose: AttachmentPausePurpose | null;
  /** Was the pause communicated rather than silent? */
  communicated: boolean | null;
  /** Was a return expected at all? */
  returnIntended: boolean | null;
  /** Was an approximate return time discussed? */
  returnTimeDiscussed: boolean | null;
  /** Did re-engagement actually happen? */
  returned: boolean | null;
  /** Was the return renegotiated rather than missed? */
  renegotiatedReturn: boolean | null;
  /** Was the pause intended as punishment or a message? */
  punitiveIntent: boolean | null;
  /** How each side seemed to read the pause. */
  partnerPerceivedAbandonment: boolean | null;
  userPerceivedThreat: boolean | null;
  /** Context flags kept explicit so they cannot be ignored by a later verdict. */
  hostileContext: boolean | null;
  intoxicatingContext: boolean | null;
  /** Did this repeat as a pattern rather than remain a one-off? */
  recurringPattern: boolean | null;
  /**
   * Always null: this model never emits a healthy/unhealthy classification.
   * Any interpretation is made later, with context.
   */
  interpretation: null;
  development: true;
}

// ---------------------------------------------------------------------------
// Developmental influence (Phase 11) — influence, never destiny
// ---------------------------------------------------------------------------
//
// Supports developmental content without forcing causal claims such as "adult
// avoidance means caregiver rejection". Every entry is explicitly non-
// deterministic and may describe later learning, current context, major life
// events, corrective experiences, or relationship-specific change.

export type AttachmentDevelopmentFactorKind =
  | 'possible-developmental-contribution'
  | 'later-relational-learning'
  | 'current-context'
  | 'major-life-event'
  | 'corrective-experience'
  | 'relationship-specific-change';

export interface AttachmentDevelopmentInfluence {
  id: string;
  kind: AttachmentDevelopmentFactorKind;
  title: string;
  text: string;
  /** Always false: these are possible contributions, never causal claims. */
  deterministic: false;
  development: true;
}

// ---------------------------------------------------------------------------
// Pairings (Phase 9) — descriptive, never a compatibility ranking
// ---------------------------------------------------------------------------

export interface AttachmentPairingProfile {
  /** Canonical, order-insensitive pair of dimensional regions. */
  id: AttachmentConfigurationId;
  label: string;
  participantAPosition: AttachmentDimensionalPositionId;
  participantBPosition: AttachmentDimensionalPositionId;
  /** Optional shorthand is secondary metadata only, never an assessment result. */
  familiarLabels?: string[];
  development: false;
}

export type AttachmentPairingParticipantSource =
  | 'own-assessment-result'
  | 'independent-assessment-result'
  | 'manual-estimate'
  | 'unknown'
  | 'hypothetical';

export interface AttachmentPairingParticipant {
  source: AttachmentPairingParticipantSource;
  position?: AttachmentDimensionalPositionId;
  /** True for an estimate; it must never be persisted as an independent result. */
  estimated: boolean;
}

export interface AttachmentPairingInput {
  participantA: AttachmentPairingParticipant;
  participantB: AttachmentPairingParticipant;
  hypothetical: boolean;
}

// ---------------------------------------------------------------------------
// Assessment (Phase 4)
// ---------------------------------------------------------------------------

/**
 * A response can be numeric or one of several honest opt-outs. The opt-outs are
 * first-class and MUST NOT collapse to a numeric midpoint.
 */
export type AttachmentNonNumericReason =
  | 'not-applicable'
  | 'insufficient-experience'
  | 'depends-on-context'
  | 'prefer-not-to-answer';

export type AttachmentResponseFormat = 'frequency' | 'agreement' | 'context-multi-select' | 'context-choice';
export type AttachmentAssessmentMode = 'quick' | 'deep';

export interface AttachmentAssessmentResponseOption {
  value: string;
  label: string;
}

/**
 * What kind of situation an item asks about, so a questionnaire can distinguish
 * "how do you respond when closeness is safe?" from "how do you respond during
 * hostile conflict?".
 */
export type AttachmentItemCondition =
  | 'baseline'
  | 'safe-calm'
  | 'conflict'
  | 'separation'
  | 'recovery'
  | 'unspecified';

export interface AttachmentScaleAnchor {
  value: 1 | 2 | 3 | 4 | 5;
  label: string;
}

export interface AttachmentAssessmentItemDefinition {
  id: string;
  band: AttachmentAssessmentBandId;
  construct: string;
  family: string;
  scope: AttachmentScope;
  dimension: AttachmentDimension;
  text: string;
  responseFormat: AttachmentResponseFormat;
  /** These BodySignal-authored items have not been independently validated. */
  scored: boolean;
  capacity?: AttachmentSecurityCapacityId;
  quick: boolean;
  deep: boolean;
  version: string;
  sourceBasis: string;
  bodySignalAuthored: true;
  options?: AttachmentAssessmentResponseOption[];
  /** Reverse-scored items subtract from the high pole when scored. */
  reverseScored: boolean;
  /** Which relationship the item is asked about. Defaults to the result target. */
  relationshipTarget?: AttachmentRelationshipTargetId;
  /** Situational condition the item asks about (safe/calm vs conflict, etc.). */
  condition?: AttachmentItemCondition;
  /** True when the item is about recent-interaction activation, not a tendency. */
  stateSensitive?: boolean;
  /** True when the item's answer depends on substance state. */
  substanceSensitive?: boolean;
  /** Contexts that must apply for the item to be meaningful. */
  contextPrerequisite?: AttachmentStateContextId[];
  /**
   * Whether honest opt-outs are offered for this item. Defaults to true; keep
   * false only when an opt-out would be meaningless (rare).
   */
  allowNonNumeric?: boolean;
  /** When set, the item contributes to a security-capacity subdimension. */
  securityCapacity?: AttachmentSecurityCapacityId;
  /** Optional evidence/source metadata; stays empty until research lands. */
  evidence?: AttachmentEvidenceClass;
  sourceIds?: string[];
  development: boolean;
}

export interface AttachmentAssessmentDefinition {
  id: string;
  version: string;
  title: string;
  items: AttachmentAssessmentItemDefinition[];
  development: boolean;
}

export interface AttachmentResponse {
  itemId: string;
  /** Numeric 1..5 when answered on the scale; null for opt-outs and unscored prompts. */
  value: number | null;
  /** Present only when `value` is null. */
  nonNumericReason?: AttachmentNonNumericReason;
  /** Choice for an unscored context/state prompt. */
  choice?: string;
  /** Multiple choices for an unscored context/state prompt. */
  selectedOptions?: string[];
}

export interface AttachmentDimensionScore {
  scope: AttachmentScope;
  dimension: AttachmentDimension;
  key: AttachmentScoreKey;
  /** Sum of scored numeric values after reverse scoring. */
  raw: number;
  /** Mean of scored numeric values, or null when nothing was scorable. */
  mean: number | null;
  /** Normalised 0..1 across the scale, or null when nothing was scorable. */
  normalized: number | null;
  itemCount: number;
  answeredCount: number;
  excludedCount: number;
  excludedByReason: Record<AttachmentNonNumericReason, number>;
  /** True when every applicable item has a numeric response. */
  complete: boolean;
  /** True when too little data exists to say anything. */
  hasInsufficientData: boolean;
  confidence: AttachmentConfidence;
}

/** Optional, non-authoritative overlay derived from dimensional positions. */
export interface AttachmentDescriptiveOverlay {
  position: AttachmentDescriptivePosition;
  label: string;
  /** Always true — this is never the primary stored result. */
  overlay: true;
  note: string;
}

export interface AttachmentCompletenessSummary {
  totalItems: number;
  answered: number;
  excluded: number;
  excludedByReason: Record<AttachmentNonNumericReason, number>;
  overallConfidence: AttachmentConfidence;
}

export interface AttachmentAssessmentResult {
  definitionId: string;
  definitionVersion: string;
  assessmentVersion: string;
  scoringVersion: string;
  responses: AttachmentResponse[];
  scores: AttachmentDimensionScore[];
  /** Which relationship this result describes. Never silently mixed. */
  relationshipTarget: AttachmentRelationshipTarget;
  /** Positive capacities, scored separately from anxiety/avoidance. */
  securityCapacity: AttachmentSecurityCapacityScore[];
  /** Broader groupings of the capacities for display; BodySignal-created. */
  securityComposites: AttachmentSecurityCompositeScore[];
  /** How readable the context is — plain language, not diagnostic confidence. */
  interpretationReadiness: AttachmentInterpretationReadiness;
  /** Substance state this result describes, when one applies. */
  substanceState?: AttachmentSubstanceStateId;
  /**
   * Whether the descriptive overlay is permitted to be shown. The overlay
   * itself is always derived; this flag makes it easy to hide later.
   */
  showDescriptiveProfile: boolean;
  /** Descriptive overlay; null when hidden or when there is not enough data. */
  overlay: AttachmentDescriptiveOverlay | null;
  completeness: AttachmentCompletenessSummary;
  /** Unscored event/state context qualifiers carried into a later snapshot. */
  contextIds?: AttachmentStateContextId[];
  createdAt: string;
  development: boolean;
}

/**
 * A compact, storage-safe snapshot of a result for a future "Journey Across
 * Time" comparison. It is deliberately flat and only stores derived values plus
 * the context that makes them interpretable. No analytics subsystem implied.
 */
export interface AttachmentResultSnapshot {
  snapshotId: string;
  createdAt: string;
  definitionId: string;
  definitionVersion: string;
  /** Explicit assessment-version alias for downstream results integrations. */
  assessmentVersion: string;
  /** Version of the BodySignal scoring implementation, not a validation claim. */
  scoringVersion: string;
  scope: 'general' | 'current-relationship' | 'recent-interaction';
  relationshipTarget?: AttachmentRelationshipTargetId;
  relationshipLabel?: string;
  general: { anxiety?: number | null; avoidance?: number | null };
  currentRelationship: { anxiety?: number | null; avoidance?: number | null };
  state: { activation?: number | null };
  securityCapacityOverall?: number | null;
  securityCapacities?: Pick<AttachmentSecurityCapacityScore, 'capacityId' | 'normalized'>[];
  /** BodySignal-created summaries; labels are explicit and do not imply validated subscales. */
  securityComposites?: Pick<AttachmentSecurityCompositeScore, 'compositeId' | 'label' | 'normalized' | 'memberCapacityIds'>[];
  interpretationReadiness: AttachmentReadinessLevel;
  completeness: AttachmentCompletenessSummary;
  contextIds?: AttachmentStateContextId[];
  substanceState?: AttachmentSubstanceStateId;
  development: boolean;
}

/** One side of a relationship-specific comparison. */
export interface AttachmentComparison {
  general: Pick<AttachmentDimensionScore, 'scope' | 'dimension' | 'normalized' | 'confidence' | 'hasInsufficientData'>[];
  currentRelationship: Pick<AttachmentDimensionScore, 'scope' | 'dimension' | 'normalized' | 'confidence' | 'hasInsufficientData'>[];
  state: Pick<AttachmentDimensionScore, 'scope' | 'dimension' | 'normalized' | 'confidence' | 'hasInsufficientData'>[];
}

// ---------------------------------------------------------------------------
// "Attachment or a Reasonable Reaction?" (Phase 8)
// ---------------------------------------------------------------------------

export interface AttachmentOrContextCase {
  id: string;
  title: string;
  /**
   * The recurring BodySignal contrast. Both readings stay live: the goal is to
   * slow interpretation down, not to pick a winner.
   */
  patternReading: string;
  reasonableReaction: string;
  /** Contexts that make a non-attachment reading plausible. */
  contextIds: AttachmentStateContextId[];
  /** Question that helps a reader distinguish the two. */
  discriminationQuestion: string;
  development: true;
}

// ---------------------------------------------------------------------------
// Content modes, status, claim strength, and source tiers (Phases 2, 10–12)
// ---------------------------------------------------------------------------
//
// Every authored unit of Attachment Dynamics content declares WHAT KIND of thing
// it is (mode), HOW STRONGLY it is supported (claim strength), WHAT LEVEL of
// source it needs (tier), and HOW FAR THROUGH REVIEW it is (status). This keeps
// final content from arriving as ad hoc prose blobs and keeps scientific
// attachment theory separate from traditional or symbolic perspectives.

export type AttachmentContentMode =
  | 'educational'
  | 'reflective'
  | 'assessment'
  | 'contextual'
  | 'practice'
  | 'perspective';

export type AttachmentContentStatus =
  | 'development'
  | 'draft'
  | 'research-reviewed'
  | 'editorial-reviewed'
  | 'production';

/**
 * How strongly a claim is supported. Bands mirror the broader BodySignal
 * epistemic discipline; they are authoring/governance metadata, not user-facing
 * labels unless a surface already supports them.
 */
export type AttachmentClaimStrength =
  | 'well-supported'
  | 'plausible'
  | 'interpretive'
  | 'uncertain';

/** 1 = foundational peer-reviewed, 4 = BodySignal-created synthesis. */
export type AttachmentSourceTier = 1 | 2 | 3 | 4;

export interface AttachmentSourceTierDefinition {
  tier: AttachmentSourceTier;
  label: string;
  description: string;
  /** True when material at this tier is BodySignal-created, never presented as settled evidence. */
  bodySignalCreated: boolean;
}

/** Bodies of knowledge that must remain epistemically separate. */
export type AttachmentPerspectiveKind =
  | 'scientific-attachment'
  | 'traditional-perspective'
  | 'bodysignal-symbolic';

export type AttachmentPerspectiveTradition =
  | 'buddhism'
  | 'stoicism'
  | 'somatic'
  | 'chakric-yogic'
  | 'symbolic'
  | 'mythology'
  | 'tcm-ayurveda';

export interface AttachmentPerspectiveFrame {
  id: string;
  kind: AttachmentPerspectiveKind;
  tradition?: AttachmentPerspectiveTradition;
  label: string;
  /** What the frame may claim within its own logic, and its limits. */
  epistemicNote: string;
  /** True when the frame must never be merged with scientific attachment content. */
  separateFromScience: boolean;
  development: true;
}

// ---------------------------------------------------------------------------
// Production content contract (Phase 3)
// ---------------------------------------------------------------------------

/**
 * How a SUBsection's copy should be read. Module-level `claimStrength` and
 * `evidenceClass` describe the module's scientific backbone, not every
 * sentence. Because a single module mixes established findings with BodySignal
 * framing, each subsection declares its own framing so contextual synthesis can
 * never masquerade as a direct empirical finding.
 *
 * - `established-finding`          — reports a replicated research finding.
 * - `evidence-supported-synthesis` — BodySignal synthesis of supported findings.
 * - `bodysignal-contextual-synthesis` — BodySignal framing/boundaries (no single
 *   finding is being reported; e.g. "not the only explanation").
 * - `reflective-editorial`         — guidance/reflection framing, not evidence.
 */
export type AttachmentContentFraming =
  | 'established-finding'
  | 'evidence-supported-synthesis'
  | 'bodysignal-contextual-synthesis'
  | 'reflective-editorial';

/**
 * One titled subsection of an authored content module. Paragraphs are stored as
 * separate entries so the exact approved copy is preserved and the renderer can
 * keep paragraph spacing consistent. The model is reusable for every target.
 */
export interface AttachmentContentSubsection {
  title: string;
  /** How this subsection's copy should be read. Required — no silent synthesis. */
  framing: AttachmentContentFraming;
  /** One verbatim paragraph per entry. */
  paragraphs: string[];
}

/**
 * The single contract an authored content module must satisfy. It replaces
 * ad hoc prose blobs so later authoring tasks can be measured against a target.
 */
export interface AttachmentContentModule {
  id: string;
  sectionId: AttachmentSectionId;
  title: string;
  summary: string;
  mode: AttachmentContentMode;
  status: AttachmentContentStatus;
  /** Only present when the module rests on an established construct. */
  establishedConstruct?: string;
  /**
   * The module's scientific backbone. Does NOT certify every sentence — use each
   * subsection's `framing` for the per-subsection reading (see
   * `AttachmentContentSubsection`).
   */
  evidenceClass?: AttachmentEvidenceClass;
  /** Scientific backbone only; per-subsection detail lives in `framing`. */
  claimStrength: AttachmentClaimStrength;
  /** Opening paragraph(s) of the module body, before any subsection. */
  body?: string[];
  /** Titled subsections rendered after the opening body copy. */
  subsections?: AttachmentContentSubsection[];
  examples?: string[];
  distinctions?: string[];
  cautions?: string[];
  reflectionPrompts?: string[];
  exercises?: string[];
  relatedConstructIds?: string[];
  relatedPatternIds?: string[];
  sourceIds?: string[];
  /** The minimum source tier this module requires before it can reach production. */
  sourceTierRequired: AttachmentSourceTier;
  applicability?: string;
  developmentalRelevance?: boolean;
  relationshipRelevance?: boolean;
  substanceRelevance?: boolean;
  /**
   * Explicit so that a production module can never be silently mistaken for a
   * scaffold: production content sets this to false and carries no dev tag.
   */
  development: boolean;
}

// ---------------------------------------------------------------------------
// Assessment blueprint (Phases 4–6)
// ---------------------------------------------------------------------------

export type AttachmentAssessmentBandId =
  | 'general-romantic'
  | 'current-relationship'
  | 'secure-functioning'
  | 'context-state-check'
  | 'recent-interaction';

export interface AttachmentAssessmentBandDefinition {
  id: AttachmentAssessmentBandId;
  label: string;
  /** Plain-language purpose of the band. */
  intent: string;
  /** The scope the band scores into; absent when the band is unscored. */
  scope?: AttachmentScope;
  dimensions: AttachmentDimension[];
  /** True when the band is part of the standard quick check. */
  required: boolean;
  /** True when the band contributes to a primary dimensional score. */
  contributesToScore: boolean;
  /** True when the band only qualifies interpretation and is never scored. */
  qualifiesInterpretationOnly: boolean;
  /** True when the band can be taken on its own and repeated over time. */
  repeatableIndependently: boolean;
  itemFamilyIds: string[];
  development: boolean;
}

/** Which bands a length profile includes, and how many scored items it targets. */
export interface AttachmentAssessmentLengthProfile {
  id: 'quick' | 'deep';
  label: string;
  /** Inclusive [min, max] SCORED item count. Context items are not scored. */
  targetScoredItems: [number, number];
  includesBands: AttachmentAssessmentBandId[];
  description: string;
  development: boolean;
}

export interface AttachmentAssessmentBlueprint {
  id: string;
  version: string;
  bands: AttachmentAssessmentBandDefinition[];
  lengthProfiles: AttachmentAssessmentLengthProfile[];
  development: boolean;
}

// ---------------------------------------------------------------------------
// Item families (Phase 5)
// ---------------------------------------------------------------------------

/**
 * A family groups production items that share one construct and one measurement
 * intent. Item families are the unit authoring works against; they are not
 * themselves validated scales.
 */
export interface AttachmentItemFamilyDefinition {
  id: string;
  dimension: AttachmentDimension;
  /** The construct the family is intended to measure. */
  construct: string;
  measures: string;
  /** Things this family must NOT accidentally measure. */
  mustNotMeasure: string[];
  /** Contexts that commonly confound this family. */
  contextualConfounds: AttachmentStateContextId[];
  reverseScoringAppropriate: boolean;
  /** Inclusive [min, max] production item count for this family. */
  targetItemCount: [number, number];
  /** Scopes this family may be used at. Never silently mixed. */
  scopeCompatibility: AttachmentScope[];
  /** Whether honest opt-outs are essential rather than merely available. */
  naEssential: boolean;
  substanceSensitive: boolean;
  cultureNote: string;
  sourceTierRequired: AttachmentSourceTier;
  /** When set, the family targets a security-capacity domain. */
  securityCapacity?: AttachmentSecurityCapacityId;
  /** Composite this family rolls up into, when part of secure functioning. */
  securityComposite?: AttachmentSecurityCompositeId;
  /** True when the family is a BodySignal-created synthesis. */
  bodysignalCreated?: boolean;
  development: true;
}

// ---------------------------------------------------------------------------
// Authoring manifest (Phase 15)
// ---------------------------------------------------------------------------

export type AttachmentAuthoringDepth = 'brief' | 'standard' | 'deep';

export type AttachmentClaimSensitivity = 'high' | 'moderate' | 'low';

/** One final content target a future authoring pass must satisfy. */
export interface AttachmentAuthoringTarget {
  id: string;
  sectionId: AttachmentSectionId;
  mode: AttachmentContentMode;
  requiredDepth: AttachmentAuthoringDepth;
  requiredSourceTier: AttachmentSourceTier;
  claimSensitivity: AttachmentClaimSensitivity;
  userFacing: boolean;
  requiredRelatedConstructs: string[];
  assessmentRelevance: boolean;
  contextRelevance: boolean;
  status: AttachmentContentStatus;
  /**
   * True until the target's module reaches production. A production target must
   * set this to false (enforced by tests), so finished content can never be
   * silently mistaken for a scaffold.
   */
  development: boolean;
}

export interface AttachmentAuthoringManifest {
  version: string;
  targets: AttachmentAuthoringTarget[];
  development: boolean;
}

// ---------------------------------------------------------------------------
// Source coverage, research gaps, and authoring readiness (Phases 4–8)
// ---------------------------------------------------------------------------

export type AttachmentAuthoringReadiness = 'ready' | 'partially-ready' | 'research-needed' | 'blocked';

export interface AttachmentSourceCoverageEntry {
  /** References an AttachmentAuthoringTarget id; does not duplicate it. */
  targetId: string;
  primarySourceIds: string[];
  supportingSourceIds: string[];
  requiredTier: AttachmentSourceTier;
  currentCoverage: 'strong' | 'adequate' | 'thin' | 'none';
  claimSensitivity: AttachmentClaimSensitivity;
  /** Research-gap ids affecting this target. */
  gaps: string[];
  authoringReadiness: AttachmentAuthoringReadiness;
  development: true;
}

export type AttachmentResearchGapPriority = 'P0' | 'P1' | 'P2';

export interface AttachmentResearchGap {
  id: string;
  topic: string;
  whyItMatters: string;
  affectedTargetIds: string[];
  currentCoverage: string;
  neededSourceType: string;
  priority: AttachmentResearchGapPriority;
  /** True when authoring should not proceed until the gap is resolved. */
  blocking: boolean;
  development: true;
}

export interface AttachmentAuthoringReadinessSummary {
  total: number;
  ready: number;
  partiallyReady: number;
  researchNeeded: number;
  blocked: number;
  blockedTargetIds: string[];
  p0BlockingGapIds: string[];
}

// ---------------------------------------------------------------------------
// Claim governance (Phase 16) — explicit prohibitions against claims the
// evidence does not support, and preserved disagreements between the two
// research runs.
// ---------------------------------------------------------------------------

/** The governed topic areas for explicit claim prohibitions. */
export type AttachmentClaimDomain = 'substance-state' | 'body-and-nervous-system' | 'context' | 'pairings';

/**
 * A claim that must never be made. Prohibitions are governance data, not copy:
 * a future authoring pass reads them to keep user-facing content inside the
 * evidence.
 */
export interface AttachmentClaimProhibition {
  id: string;
  domain: AttachmentClaimDomain;
  /** The prohibited claim, in the exact form to avoid. */
  prohibitedClaim: string;
  /** Why the evidence does not support it. */
  reason: string;
  /** The conservative framing that may be used instead. */
  safeFraming: string;
  /** Source ids that bound the claim, when relevant. */
  sourceIds: string[];
  development: true;
}

/**
 * A disagreement between the DeepSeek and Qwen research runs, preserved rather
 * than averaged into fake consensus. BodySignal adopts the more conservative
 * reading and records whatever remains unresolved as a research gap.
 */
export interface AttachmentSourceConflict {
  id: string;
  topic: string;
  affectedTargetIds: string[];
  /** Position taken by the DeepSeek run. */
  positionA: string;
  /** Position taken by the Qwen run. */
  positionB: string;
  /** The conservative resolution BodySignal governance adopts. */
  conservativeResolution: string;
  /** Gap ids recording whatever remains unresolved. */
  relatedGapIds: string[];
  /** Source ids relevant to the disagreement. */
  relatedSourceIds: string[];
  development: true;
}
