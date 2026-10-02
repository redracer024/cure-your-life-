import type { AttachmentInterpretationHeuristics, AttachmentReadinessLevel } from '../../types/attachment';

/**
 * PRODUCT HEURISTICS for interpretation readiness.
 *
 * These are tunable product defaults, NOT validated psychometric cut-offs. They
 * only decide how much context caveat a result carries; they never change a
 * dimensional score, and no surface may present them as scientific thresholds.
 */
export const ATTACHMENT_INTERPRETATION_HEURISTICS: AttachmentInterpretationHeuristics = {
  layerDivergenceThreshold: 0.34,
  manyOptOutCount: 3,
  manyOptOutRatio: 0.4,
  minAnsweredForReadiness: 3,
  minAnsweredRatioForReadiness: 0.4,
};

/** Plain-language labels for interpretation readiness. */
export const ATTACHMENT_READINESS_LABELS: Record<AttachmentReadinessLevel, string> = {
  'enough-context': 'Enough context to read this',
  'some-limits': 'Some context limits',
  'substantial-limits': 'Substantial context limits',
  'insufficient-context': 'Not enough context yet',
};

export const ATTACHMENT_READINESS_NOTICE =
  'Readiness describes how much usable context exists. It is a product heuristic for wording, not a psychometric score, a threshold, or a diagnosis.';
