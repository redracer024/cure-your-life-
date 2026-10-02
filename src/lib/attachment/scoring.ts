// Attachment Dynamics — assessment scoring engine (pure, no React, no I/O).
//
// This is a BodySignal-authored, unvalidated reflection tool, not a diagnostic
// or independently validated psychometric instrument. It has no clinical thresholds.
//
// The single most important rule here: an honest opt-out ("not applicable",
// "haven't experienced this enough", "depends on the context", "prefer not to
// answer") MUST NOT silently become the numeric midpoint. Opt-outs are excluded
// from scoring and reported separately, and they reduce confidence/completeness.
//
// Scoring is DIMENSIONAL FIRST. Any familiar style shorthand is a descriptive
// overlay derived from the dimensions; it is never the primary stored result.
//
// Scopes are isolated: a general-tendency answer can never contribute to a
// current-relationship score, and state/activation is separate from both.

import type {
  AttachmentAssessmentDefinition,
  AttachmentAssessmentItemDefinition,
  AttachmentAssessmentResult,
  AttachmentCompletenessSummary,
  AttachmentConfidence,
  AttachmentDescriptiveOverlay,
  AttachmentDimension,
  AttachmentDimensionScore,
  AttachmentInterpretationReadiness,
  AttachmentInterpretationReadinessReason,
  AttachmentNonNumericReason,
  AttachmentRelationshipTarget,
  AttachmentResponse,
  AttachmentResponseFormat,
  AttachmentResultSnapshot,
  AttachmentScoreKey,
  AttachmentScope,
  AttachmentScaleAnchor,
  AttachmentSecurityCapacityId,
  AttachmentSecurityCapacityScore,
  AttachmentSecurityCompositeDefinition,
  AttachmentSecurityCompositeScore,
  AttachmentStateContextId,
  AttachmentSubstanceStateId,
} from '../../types/attachment';
import { ATTACHMENT_SECURITY_CAPACITIES } from '../../data/attachment/security';
import { ATTACHMENT_INTERPRETATION_HEURISTICS } from '../../data/attachment/readiness';
import { ATTACHMENT_SECURITY_COMPOSITES } from '../../data/attachment/securityComposites';

// ---------------------------------------------------------------------------
// Scale + opt-out vocabulary
// ---------------------------------------------------------------------------

export const ATTACHMENT_FREQUENCY_SCALE: readonly AttachmentScaleAnchor[] = [
  { value: 1, label: 'Not at all like me' },
  { value: 2, label: 'Slightly like me' },
  { value: 3, label: 'Somewhat like me' },
  { value: 4, label: 'Mostly like me' },
  { value: 5, label: 'Very much like me' },
];

export const ATTACHMENT_AGREEMENT_SCALE = ATTACHMENT_FREQUENCY_SCALE;

export function getScaleForFormat(format: AttachmentResponseFormat): readonly AttachmentScaleAnchor[] {
  return format === 'agreement' ? ATTACHMENT_AGREEMENT_SCALE : ATTACHMENT_FREQUENCY_SCALE;
}

export const ATTACHMENT_NON_NUMERIC_REASONS: readonly AttachmentNonNumericReason[] = [
  'not-applicable',
  'insufficient-experience',
  'depends-on-context',
  'prefer-not-to-answer',
];

export const ATTACHMENT_NON_NUMERIC_LABELS: Record<AttachmentNonNumericReason, string> = {
  'not-applicable': 'Not applicable to me',
  'insufficient-experience': "I haven't experienced this enough to know",
  'depends-on-context': 'Depends on the relationship or context',
  'prefer-not-to-answer': 'Prefer not to answer',
};

/** Numeric responses are the only ones that may enter a score. */
export function isNumericResponse(response: AttachmentResponse): boolean {
  return typeof response.value === 'number' && Number.isFinite(response.value) && response.value >= 1 && response.value <= 5;
}

export function emptyExcludedCounts(): Record<AttachmentNonNumericReason, number> {
  return {
    'not-applicable': 0,
    'insufficient-experience': 0,
    'depends-on-context': 0,
    'prefer-not-to-answer': 0,
  };
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

/** Scale width used to normalise a mean onto 0..1. Not a clinical threshold. */
const SCALE_MIN = 1;
const SCALE_MAX = 5;

/** Minimum numeric responses before a band may claim more than "low". */
const MIN_ANSWERED_FOR_MODERATE = 3;
const MIN_ANSWERED_FOR_HIGH = 4;

export function scoreKey(scope: AttachmentScope, dimension: AttachmentDimension): AttachmentScoreKey {
  return `${scope}:${dimension}`;
}

function reverseIfNeeded(value: number, reverseScored: boolean): number {
  return reverseScored ? SCALE_MIN + SCALE_MAX - value : value;
}

export function computeConfidence(answeredCount: number, itemCount: number): AttachmentConfidence {
  if (answeredCount === 0 || itemCount === 0) return 'low';
  const ratio = answeredCount / itemCount;
  if (answeredCount >= MIN_ANSWERED_FOR_HIGH && ratio >= 0.8) return 'high';
  if (answeredCount >= MIN_ANSWERED_FOR_MODERATE && ratio >= 0.5) return 'moderate';
  return 'low';
}

/**
 * Score a single (scope, dimension) band. Opt-outs are counted and excluded;
 * they never contribute a numeric value.
 */
export function scoreDimension(
  items: AttachmentAssessmentItemDefinition[],
  responses: AttachmentResponse[],
  scope: AttachmentScope,
  dimension: AttachmentDimension,
): AttachmentDimensionScore {
  const relevantItems = items.filter((item) => item.scored !== false && item.scope === scope && item.dimension === dimension);
  const responseById = new Map(responses.map((r) => [r.itemId, r]));

  const excludedByReason = emptyExcludedCounts();
  let raw = 0;
  let answeredCount = 0;

  for (const item of relevantItems) {
    const response = responseById.get(item.id);
    if (!response || !isNumericResponse(response)) {
      if (response?.nonNumericReason) {
        excludedByReason[response.nonNumericReason] += 1;
      }
      continue;
    }
    raw += reverseIfNeeded(response.value as number, item.reverseScored);
    answeredCount += 1;
  }

  const itemCount = relevantItems.length;
  const excludedCount = itemCount - answeredCount;
  const mean = answeredCount > 0 ? raw / answeredCount : null;
  const normalized = mean === null ? null : (mean - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);

  return {
    scope,
    dimension,
    key: scoreKey(scope, dimension),
    raw,
    mean,
    normalized,
    itemCount,
    answeredCount,
    excludedCount,
    excludedByReason,
    complete: itemCount > 0 && answeredCount === itemCount,
    hasInsufficientData: answeredCount < MIN_ANSWERED_FOR_MODERATE || itemCount === 0,
    confidence: computeConfidence(answeredCount, itemCount),
  };
}

/** Bands present in a definition, de-duplicated and in a stable order. */
export function definitionBands(
  definition: AttachmentAssessmentDefinition,
): { scope: AttachmentScope; dimension: AttachmentDimension }[] {
  const seen = new Set<AttachmentScoreKey>();
  const bands: { scope: AttachmentScope; dimension: AttachmentDimension }[] = [];
  for (const item of definition.items) {
    if (item.scored === false) continue;
    const key = scoreKey(item.scope, item.dimension);
    if (seen.has(key)) continue;
    seen.add(key);
    bands.push({ scope: item.scope, dimension: item.dimension });
  }
  return bands;
}

function summarizeCompleteness(
  scores: AttachmentDimensionScore[],
  totalItems: number,
): AttachmentCompletenessSummary {
  const excludedByReason = emptyExcludedCounts();
  let answered = 0;
  let excluded = 0;
  for (const score of scores) {
    answered += score.answeredCount;
    excluded += score.excludedCount;
    for (const reason of ATTACHMENT_NON_NUMERIC_REASONS) {
      excludedByReason[reason] += score.excludedByReason[reason];
    }
  }
  const ratio = totalItems > 0 ? answered / totalItems : 0;
  const overallConfidence: AttachmentConfidence =
    totalItems > 0 && answered >= MIN_ANSWERED_FOR_HIGH && ratio >= 0.8
      ? 'high'
      : totalItems > 0 && answered >= MIN_ANSWERED_FOR_MODERATE && ratio >= 0.5
        ? 'moderate'
        : 'low';
  return { totalItems, answered, excluded, excludedByReason, overallConfidence };
}

/**
 * Descriptive overlay from dimensional positions. 0.5 is only the arithmetic
 * midpoint of the response scale — explicitly NOT a clinical cut-off.
 */
export function deriveDescriptiveOverlay(
  anxiety: AttachmentDimensionScore,
  avoidance: AttachmentDimensionScore,
): AttachmentDescriptiveOverlay | null {
  if (anxiety.hasInsufficientData || avoidance.hasInsufficientData) return null;
  if (anxiety.normalized === null || avoidance.normalized === null) return null;

  const highAnxiety = anxiety.normalized > 0.5;
  const highAvoidance = avoidance.normalized > 0.5;

  const position =
    !highAnxiety && !highAvoidance
      ? 'lower-anxiety-lower-avoidance'
      : highAnxiety && !highAvoidance
        ? 'higher-anxiety-lower-avoidance'
        : !highAnxiety && highAvoidance
          ? 'lower-anxiety-higher-avoidance'
          : 'higher-anxiety-higher-avoidance';

  const labels: Record<Exclude<typeof position, 'indeterminate'>, string> = {
    'lower-anxiety-lower-avoidance': 'Comfortable with closeness and with distance',
    'higher-anxiety-lower-avoidance': 'Tends toward reassurance and closeness-seeking',
    'lower-anxiety-higher-avoidance': 'Tends toward self-reliance and distance',
    'higher-anxiety-higher-avoidance': 'Tends toward both seeking and distancing',
  };

  return {
    position,
    label: labels[position],
    overlay: true,
    note:
      'This is a rough descriptive overlay of two continuous scores, offered for reflection only. ' +
      'It is not a type, a diagnosis, or a fixed trait, and it can change across relationships and time.',
  };
}

export function getScore(
  scores: AttachmentDimensionScore[],
  scope: AttachmentScope,
  dimension: AttachmentDimension,
): AttachmentDimensionScore | undefined {
  return scores.find((s) => s.scope === scope && s.dimension === dimension);
}

// ---------------------------------------------------------------------------
// Security capacities (Phase 4) — scored positively, per capacity domain.
// ---------------------------------------------------------------------------

const SECURITY_CAPACITY_LABELS: Record<AttachmentSecurityCapacityId, string> = Object.fromEntries(
  ATTACHMENT_SECURITY_CAPACITIES.map((capacity) => [capacity.id, capacity.label]),
) as Record<AttachmentSecurityCapacityId, string>;

/**
 * Score each security-capacity domain separately. Capacities are measured in
 * their own right rather than inferred from low anxiety + low avoidance. A
 * domain with no items or no answers reports null rather than a fake midpoint.
 */
export function scoreSecurityCapacities(
  items: AttachmentAssessmentItemDefinition[],
  responses: AttachmentResponse[],
  includeAllCapacities = false,
): AttachmentSecurityCapacityScore[] {
  const responseById = new Map(responses.map((r) => [r.itemId, r]));
  const capacityIds = includeAllCapacities
    ? ATTACHMENT_SECURITY_CAPACITIES.map((capacity) => capacity.id)
    : Array.from(new Set(items.map((item) => item.securityCapacity).filter(Boolean)))
        .filter((id): id is AttachmentSecurityCapacityId => Boolean(id));

  return capacityIds.map((capacityId) => {
    const relevant = items.filter((item) => item.scored !== false && item.securityCapacity === capacityId);
    let raw = 0;
    let answeredCount = 0;
    let excludedCount = 0;
    for (const item of relevant) {
      const response = responseById.get(item.id);
      if (!response || !isNumericResponse(response)) {
        excludedCount += 1;
        continue;
      }
      raw += reverseIfNeeded(response.value as number, item.reverseScored);
      answeredCount += 1;
    }
    const itemCount = relevant.length;
    const mean = answeredCount > 0 ? raw / answeredCount : null;
    const normalized = mean === null ? null : (mean - SCALE_MIN) / (SCALE_MAX - SCALE_MIN);
    return {
      capacityId,
      label: SECURITY_CAPACITY_LABELS[capacityId] ?? capacityId,
      mean,
      normalized,
      itemCount,
      answeredCount,
      excludedCount,
      // A capacity is displayable only when every selected item in that
      // capacity was answered. Quick includes one item; Deep includes two.
      hasInsufficientData: itemCount === 0 || answeredCount < itemCount,
      confidence: computeConfidence(answeredCount, itemCount),
    };
  });
}

/**
 * Roll the nine capacity scores up into the three BodySignal-created composites
 * so a result can be shown without nine fragments. A composite is null when none
 * of its members could be scored.
 */
export function scoreSecurityComposites(
  capacityScores: AttachmentSecurityCapacityScore[],
  composites: readonly AttachmentSecurityCompositeDefinition[] = ATTACHMENT_SECURITY_COMPOSITES,
): AttachmentSecurityCompositeScore[] {
  return composites.map((composite) => {
    const members = composite.members
      .map((id) => capacityScores.find((score) => score.capacityId === id))
      .filter((score): score is AttachmentSecurityCapacityScore => Boolean(score));
    const scorable = members.filter((member) => member.normalized !== null && !member.hasInsufficientData);
    const normalized =
      scorable.length === 0
        ? null
        : scorable.reduce((sum, member) => sum + (member.normalized ?? 0), 0) / scorable.length;
    const answeredCount = members.reduce((sum, member) => sum + member.answeredCount, 0);
    const itemCount = members.reduce((sum, member) => sum + member.itemCount, 0);
    const excludedCount = members.reduce((sum, member) => sum + member.excludedCount, 0);
    return {
      compositeId: composite.id,
      label: composite.label,
      normalized,
      answeredCount,
      itemCount,
      excludedCount,
      hasInsufficientData: answeredCount < MIN_ANSWERED_FOR_MODERATE || itemCount === 0,
      memberCapacityIds: [...composite.members],
    };
  });
}

// ---------------------------------------------------------------------------
// Interpretation readiness (Phase 6/8)
// ---------------------------------------------------------------------------
//
// Readiness is described in plain language (enough context / some limits /
// substantial limits / not enough context). It never alters a dimensional score,
// and the thresholds behind it are labelled product heuristics rather than
// validated cut-offs.

export interface InterpretationReadinessInput {
  scores: AttachmentDimensionScore[];
  completeness: AttachmentCompletenessSummary;
  relationshipTarget?: AttachmentRelationshipTarget;
  substanceState?: AttachmentSubstanceStateId;
  contextIds?: AttachmentStateContextId[];
}

function layerDiverges(scores: AttachmentDimensionScore[]): boolean {
  const pairs: [AttachmentScope, AttachmentScope, AttachmentDimension][] = [
    ['general', 'current-relationship', 'anxiety'],
    ['general', 'current-relationship', 'avoidance'],
  ];
  return pairs.some(([a, b, dimension]) => {
    const first = getScore(scores, a, dimension);
    const second = getScore(scores, b, dimension);
    if (!first || !second) return false;
    if (first.normalized === null || second.normalized === null) return false;
    return Math.abs(first.normalized - second.normalized) > ATTACHMENT_INTERPRETATION_HEURISTICS.layerDivergenceThreshold;
  });
}

/**
 * Describe how much usable context exists for interpretation. This never alters
 * a dimensional score and is explicitly not diagnostic confidence.
 */
export function deriveInterpretationReadiness(
  input: InterpretationReadinessInput,
): AttachmentInterpretationReadiness {
  const heuristic = ATTACHMENT_INTERPRETATION_HEURISTICS;
  const { scores, completeness } = input;
  const reasons: AttachmentInterpretationReadinessReason[] = [];
  const ratio = completeness.totalItems > 0 ? completeness.answered / completeness.totalItems : 0;
  const sufficient =
    completeness.answered >= heuristic.minAnsweredForReadiness && ratio >= heuristic.minAnsweredRatioForReadiness;
  reasons.push(sufficient ? 'sufficient-responses' : 'sparse-responses');
  if (
    completeness.excluded >= heuristic.manyOptOutCount ||
    (completeness.totalItems > 0 && completeness.excluded / completeness.totalItems > heuristic.manyOptOutRatio)
  ) {
    reasons.push('many-opt-outs');
  }
  // A general target is a VALID explicit choice, not an unclear one. Only records
  // 'unclear-relationship-target' when no target was provided at all.
  if (!input.relationshipTarget) reasons.push('unclear-relationship-target');
  if (input.substanceState === 'unknown') reasons.push('unknown-sober-baseline');
  if (
    input.substanceState === 'intoxicated' ||
    input.substanceState === 'withdrawal-comedown' ||
    input.substanceState === 'early-recovery' ||
    input.substanceState === 'partner-intoxicated' ||
    input.substanceState === 'both-intoxicated'
  ) {
    reasons.push('heavy-substance-state-contamination');
  }
  if ((input.contextIds ?? []).some((id) => !['calm-safe', 'ordinary-separation'].includes(id))) {
    reasons.push('recent-unusual-stress');
  }
  const layersDiverge = layerDiverges(scores);
  if (layersDiverge) reasons.push('general-and-partner-specific-diverge');

  const problems = reasons.filter((reason) => reason !== 'sufficient-responses');
  const level: AttachmentInterpretationReadiness['level'] = !sufficient
    ? 'insufficient-context'
    : problems.length >= 2
      ? 'substantial-limits'
      : problems.length === 1
        ? 'some-limits'
        : 'enough-context';
  return { level, reasons, layersDiverge, heuristics: heuristic };
}

export interface ScoreAttachmentOptions {
  nowIso?: string;
  relationshipTarget?: AttachmentRelationshipTarget;
  /** When false, the descriptive overlay is never produced. Defaults to true. */
  showDescriptiveProfile?: boolean;
  substanceState?: AttachmentSubstanceStateId;
  contextIds?: AttachmentStateContextId[];
}

const DEFAULT_RELATIONSHIP_TARGET: AttachmentRelationshipTarget = { id: 'general' };

/**
 * Score an entire assessment. Dimensional scores always come first; the
 * overlay is optional, easy to disable, and only derived from the GENERAL
 * anxiety/avoidance band. Security capacities are scored separately.
 */
export function scoreAttachmentAssessment(
  definition: AttachmentAssessmentDefinition,
  responses: AttachmentResponse[],
  options: ScoreAttachmentOptions | string = {},
): AttachmentAssessmentResult {
  const opts: ScoreAttachmentOptions = typeof options === 'string' ? { nowIso: options } : options;
  const scoredItems = definition.items.filter((item) => item.scored !== false);
  const scores = definitionBands(definition).map((band) =>
    scoreDimension(scoredItems, responses, band.scope, band.dimension),
  );

  const showDescriptiveProfile = opts.showDescriptiveProfile !== false;
  const generalAnxiety = getScore(scores, 'general', 'anxiety');
  const generalAvoidance = getScore(scores, 'general', 'avoidance');
  const overlay =
    showDescriptiveProfile && generalAnxiety && generalAvoidance
      ? deriveDescriptiveOverlay(generalAnxiety, generalAvoidance)
      : null;
  const completeness = summarizeCompleteness(scores, scoredItems.length);
  const relationshipTarget = opts.relationshipTarget ?? DEFAULT_RELATIONSHIP_TARGET;
  const securityCapacityScores = scoreSecurityCapacities(scoredItems, responses, true);

  return {
    definitionId: definition.id,
    definitionVersion: definition.version,
    assessmentVersion: definition.version,
    scoringVersion: ATTACHMENT_SCORING_VERSION,
    responses,
    scores,
    relationshipTarget,
    securityCapacity: securityCapacityScores,
    securityComposites: scoreSecurityComposites(securityCapacityScores),
    interpretationReadiness: deriveInterpretationReadiness({
      scores,
      completeness,
      relationshipTarget,
      substanceState: opts.substanceState,
      contextIds: opts.contextIds,
    }),
    substanceState: opts.substanceState,
    contextIds: opts.contextIds ? [...opts.contextIds] : [],
    showDescriptiveProfile,
    overlay,
    completeness,
    createdAt: opts.nowIso ?? new Date().toISOString(),
    development: definition.development,
  };
}

// ---------------------------------------------------------------------------
// Longitudinal snapshot (Phase 9) — preparation, not a charting subsystem
// ---------------------------------------------------------------------------

export const ATTACHMENT_SCORING_VERSION = 'bodysignal-scoring-v2';

function normalizedOf(
  scores: AttachmentDimensionScore[],
  scope: AttachmentScope,
  dimension: AttachmentDimension,
): number | null {
  const score = getScore(scores, scope, dimension);
  if (!score || score.hasInsufficientData) return null;
  return score.normalized;
}

/**
 * Flatten a result into a compact, versioned snapshot for Journey Across Time.
 * Stores derived values plus the context that makes them readable.
 */
export function areAttachmentSnapshotsComparable(
  first: AttachmentResultSnapshot,
  second: AttachmentResultSnapshot,
): boolean {
  return first.scope === second.scope &&
    first.relationshipTarget === second.relationshipTarget &&
    first.assessmentVersion === second.assessmentVersion &&
    first.scoringVersion === second.scoringVersion;
}

export function toAttachmentResultSnapshot(
  result: AttachmentAssessmentResult,
  snapshotId: string,
  contextIds: AttachmentStateContextId[] = [],
): AttachmentResultSnapshot {
  const securityScored = result.securityCapacity.filter((capacity) => capacity.normalized !== null && !capacity.hasInsufficientData);
  const securityCapacityOverall =
    securityScored.length === 0
      ? null
      : securityScored.reduce((sum, capacity) => sum + (capacity.normalized ?? 0), 0) / securityScored.length;
  const general = {
    anxiety: normalizedOf(result.scores, 'general', 'anxiety'),
    avoidance: normalizedOf(result.scores, 'general', 'avoidance'),
  };
  const currentRelationship = {
    anxiety: normalizedOf(result.scores, 'current-relationship', 'anxiety'),
    avoidance: normalizedOf(result.scores, 'current-relationship', 'avoidance'),
  };
  const state = { activation: normalizedOf(result.scores, 'state', 'activation') };
  const scope: AttachmentResultSnapshot['scope'] = result.relationshipTarget.id === 'general' ? 'general' : 'current-relationship';
  return {
    snapshotId,
    createdAt: result.createdAt,
    definitionId: result.definitionId,
    definitionVersion: result.definitionVersion,
    assessmentVersion: result.definitionVersion,
    scoringVersion: ATTACHMENT_SCORING_VERSION,
    scope,
    relationshipTarget: result.relationshipTarget.id,
    relationshipLabel: result.relationshipTarget.label,
    general,
    currentRelationship,
    state,
    securityCapacityOverall,
    securityCapacities: result.securityCapacity.map((capacity) => ({
      capacityId: capacity.capacityId,
      normalized: capacity.normalized,
    })),
    securityComposites: ATTACHMENT_SECURITY_COMPOSITES.map((composite) => ({
      compositeId: composite.id,
      label: composite.label,
      normalized: result.securityComposites.find((score) => score.compositeId === composite.id && !score.hasInsufficientData)?.normalized ?? null,
      memberCapacityIds: [...composite.members],
    })),
    interpretationReadiness: result.interpretationReadiness.level,
    completeness: result.completeness,
    contextIds: [...new Set([...contextIds, ...(result.contextIds ?? [])])],
    substanceState: result.substanceState,
    development: result.development,
  };
}
