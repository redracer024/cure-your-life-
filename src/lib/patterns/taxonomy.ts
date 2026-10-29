// Canonical Pattern Dynamics taxonomy: families, dimensions, provenance, and
// epistemic labels.
//
// Framing rules held by this module:
//  - families and dimensions are BodySignal REFLECTION LENSES, not diagnoses
//  - survival strategies are a reflection lens borrowed from stress-response
//    vocabulary; they are never presented as the proven root of all behavior
//    or as the cause of any diagnosis
//  - multiple membership is the norm: one canonical pattern may belong to
//    several families, strategies, and contexts without being duplicated
//  - every substantive content object carries provenance, and epistemic
//    labels keep observed behavior, possible function, satire, and recovery
//    narration in separate voices

// ---------------------------------------------------------------------------
// Families (lenses, not diagnoses)
// ---------------------------------------------------------------------------

export const PATTERN_FAMILY_IDS = [
  'fight-power-control',
  'flight-escape-avoidance',
  'freeze-shutdown-withdrawal',
  'fawn-appeasement-self-erasure',
  'attachment-pursuit',
  'attachment-push-pull',
  'self-regulation',
  'identity',
  'meta-intellectualization-observer',
  'relationship-dynamics',
  'trauma-response-related',
  'other-emerging',
] as const;
export type PatternFamilyId = (typeof PATTERN_FAMILY_IDS)[number];

export interface PatternFamily {
  id: PatternFamilyId;
  label: string;
  blurb: string;
  provenance: ContentProvenance;
}

export const PATTERN_FAMILIES: Record<PatternFamilyId, PatternFamily> = {
  'fight-power-control': { id: 'fight-power-control', label: 'Fight / power-control', blurb: 'Patterns organized around pushing back, taking charge, or dominating the field.', provenance: 'bodysignal-framework' },
  'flight-escape-avoidance': { id: 'flight-escape-avoidance', label: 'Flight / escape-avoidance', blurb: 'Patterns organized around leaving, numbing out, or staying out of reach.', provenance: 'bodysignal-framework' },
  'freeze-shutdown-withdrawal': { id: 'freeze-shutdown-withdrawal', label: 'Freeze / shutdown-withdrawal', blurb: 'Patterns organized around going quiet, pausing, or disappearing inward.', provenance: 'bodysignal-framework' },
  'fawn-appeasement-self-erasure': { id: 'fawn-appeasement-self-erasure', label: 'Fawn / appeasement-self-erasure', blurb: 'Patterns organized around keeping others comfortable at personal cost.', provenance: 'bodysignal-framework' },
  'attachment-pursuit': { id: 'attachment-pursuit', label: 'Attachment pursuit', blurb: 'Patterns organized around seeking closeness and reassurance.', provenance: 'bodysignal-framework' },
  'attachment-push-pull': { id: 'attachment-push-pull', label: 'Attachment push-pull', blurb: 'Patterns organized around moving close and away at once.', provenance: 'bodysignal-framework' },
  'self-regulation': { id: 'self-regulation', label: 'Self-regulation', blurb: 'Patterns organized around managing internal state day to day.', provenance: 'bodysignal-framework' },
  'identity': { id: 'identity', label: 'Identity', blurb: 'Patterns organized around self-worth, roles, and self-image.', provenance: 'bodysignal-framework' },
  'meta-intellectualization-observer': { id: 'meta-intellectualization-observer', label: 'Meta / intellectualization-observer', blurb: 'Patterns organized around watching and explaining instead of feeling.', provenance: 'bodysignal-framework' },
  'relationship-dynamics': { id: 'relationship-dynamics', label: 'Relationship dynamics', blurb: 'Patterns that primarily show up between people.', provenance: 'bodysignal-framework' },
  'trauma-response-related': { id: 'trauma-response-related', label: 'Trauma-response-related', blurb: 'Patterns that often travel with overwhelming experiences. A lens, not a diagnosis.', provenance: 'bodysignal-framework' },
  'other-emerging': { id: 'other-emerging', label: 'Other / emerging', blurb: 'Patterns that do not yet fit a family cleanly.', provenance: 'bodysignal-framework' },
};

// ---------------------------------------------------------------------------
// Independent dimensions
// ---------------------------------------------------------------------------

export const SURVIVAL_STRATEGY_IDS = ['fight', 'flight', 'freeze', 'fawn', 'flock', 'mixed', 'unknown'] as const;
export type SurvivalStrategyId = (typeof SURVIVAL_STRATEGY_IDS)[number];

export const SURVIVAL_STRATEGY_LABELS: Record<SurvivalStrategyId, string> = {
  'fight': 'Fight',
  'flight': 'Flight',
  'freeze': 'Freeze',
  'fawn': 'Fawn',
  'flock': 'Flock',
  'mixed': 'Mixed',
  'unknown': 'Not sure',
};

export const ATTACHMENT_CONTEXT_IDS = [
  'attachment-anxiety',
  'attachment-avoidance',
  'high-anxiety-high-avoidance',
  'secure-capacity',
  'mixed',
  'not-applicable',
  'unknown',
] as const;
export type AttachmentContextId = (typeof ATTACHMENT_CONTEXT_IDS)[number];

export const ATTACHMENT_CONTEXT_LABELS: Record<AttachmentContextId, string> = {
  'attachment-anxiety': 'Attachment anxiety',
  'attachment-avoidance': 'Attachment avoidance',
  'high-anxiety-high-avoidance': 'High anxiety + high avoidance',
  'secure-capacity': 'Secure capacity',
  'mixed': 'Mixed',
  'not-applicable': 'Not attachment-related',
  'unknown': 'Not sure',
};

export const PATTERN_DIRECTION_IDS = ['toward', 'away', 'against', 'within', 'mixed'] as const;
export type PatternDirectionId = (typeof PATTERN_DIRECTION_IDS)[number];

export const PATTERN_DIRECTION_LABELS: Record<PatternDirectionId, string> = {
  'toward': 'Toward',
  'away': 'Away',
  'against': 'Against',
  'within': 'Within',
  'mixed': 'Varies',
};

export const PATTERN_EXPRESSION_IDS = ['internal', 'external', 'relational', 'behavioral', 'cognitive', 'somatic', 'mixed'] as const;
export type PatternExpressionId = (typeof PATTERN_EXPRESSION_IDS)[number];

export const PATTERN_EXPRESSION_LABELS: Record<PatternExpressionId, string> = {
  'internal': 'Internal',
  'external': 'External',
  'relational': 'Relational',
  'behavioral': 'Behavioral',
  'cognitive': 'Cognitive',
  'somatic': 'Somatic',
  'mixed': 'Mixed',
};

/** Free-form themes a catalog may use for browsing. Kept open, validated loosely. */
export const PATTERN_THEME_IDS = [
  'approval',
  'control',
  'self-worth',
  'closeness',
  'distance',
  'overwhelm',
  'responsibility',
  'time-and-avoidance',
  'comparison',
  'communication',
] as const;
export type PatternThemeId = (typeof PATTERN_THEME_IDS)[number];

export const PATTERN_THEME_LABELS: Record<PatternThemeId, string> = {
  'approval': 'Approval & belonging',
  'control': 'Control & certainty',
  'self-worth': 'Self-worth',
  'closeness': 'Closeness',
  'distance': 'Distance',
  'overwhelm': 'Overwhelm',
  'responsibility': 'Responsibility',
  'time-and-avoidance': 'Time & avoidance',
  'comparison': 'Comparison',
  'communication': 'Communication',
};

// ---------------------------------------------------------------------------
// Provenance and epistemic labels
// ---------------------------------------------------------------------------

export const CONTENT_PROVENANCE_IDS = [
  'established-psychology',
  'named-author',
  'tradition-or-school',
  'bodysignal-framework',
  'bodysignal-satire',
  'bodysignal-recovery',
  'draft-import',
] as const;
export type ContentProvenance = (typeof CONTENT_PROVENANCE_IDS)[number];

export const CONTENT_PROVENANCE_LABELS: Record<ContentProvenance, string> = {
  'established-psychology': 'Established psychology',
  'named-author': 'Named author',
  'tradition-or-school': 'Tradition or school',
  'bodysignal-framework': 'BodySignal reflection framework',
  'bodysignal-satire': 'BodySignal satire',
  'bodysignal-recovery': 'BodySignal recovery narrative',
  'draft-import': 'Draft import (editorial review required)',
};

/**
 * Epistemic labels keep the different voices apart. Content objects tag their
 * sections so observed behavior is never flattened into satire, and a recovery
 * narrative is never mistaken for evidence.
 */
export const EPISTEMIC_LABEL_IDS = [
  'observed-behavior',
  'possible-function',
  'bodysignal-reflection-lens',
  'attachment-context',
  'evidence-supported-psychology',
  'satirical-interpretation',
  'recovery-narrative',
  'clinical-overlap',
] as const;
export type EpistemicLabelId = (typeof EPISTEMIC_LABEL_IDS)[number];

export const EPISTEMIC_LABEL_LABELS: Record<EpistemicLabelId, string> = {
  'observed-behavior': 'Observed behavior',
  'possible-function': 'Possible protective function',
  'bodysignal-reflection-lens': 'BodySignal reflection lens',
  'attachment-context': 'Attachment context',
  'evidence-supported-psychology': 'Evidence-supported psychology',
  'satirical-interpretation': 'Satirical interpretation',
  'recovery-narrative': 'Recovery narrative',
  'clinical-overlap': 'Clinical overlap note',
};

/** Framework provenance note shown wherever survival-strategy lenses appear. */
export const SURVIVAL_STRATEGY_FRAMEWORK_NOTE =
  'The fight/flight/freeze/fawn/flock words are a BodySignal reflection lens borrowed from stress-response vocabulary. They describe how a pattern may be organized — not a proven cause of behavior and not a diagnosis.';

/** Reusable accountability line. Used sparingly, not on every screen. */
export const ACCOUNTABILITY_LINE =
  'Understanding where a behavior came from does not remove responsibility for its impact.';
