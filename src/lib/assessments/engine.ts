// Generic assessment engine (Part VI §30, §47; Part VII §57).
//
// Pure functions over a validated definition + answer map. No React, no
// storage, no prose authoring: the engine turns answers into a multi-lens
// result — primary matches, secondary matches, contrasts, contextual results,
// uncertain targets, recommended next steps, and at most a pointer to Safety
// & Harm material.
//
// Deliberate non-features:
//  - no single winner / personality type (§36)
//  - no diagnosis language (§50)
//  - uncertain targets stay uncertain instead of guessing (§36 "not enough
//    information")
//  - safety-context targets never surface as matches; they only raise the
//    safety note (§50)

import type {
  AssessmentAnswer,
  AssessmentAnswerMap,
  AssessmentContextualResult,
  AssessmentContrast,
  AssessmentDefinition,
  AssessmentMatch,
  AssessmentNextStep,
  AssessmentQuestion,
  AssessmentQuestionBank,
  AssessmentRunResult,
  AssessmentTargetDecl,
  ResultTargetKind,
} from './types';
import { SAFETY_RESULT_NOTE } from './types';

const DEFAULT_MIN_ANSWERS = 2;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Numeric 0..1 meaning of one answered item toward one target. */
function contributionFor(
  item: AssessmentQuestion,
  answer: AssessmentAnswer,
  targetId: string,
  likertMin: number,
  likertMax: number,
): number | null {
  if (answer.kind === 'not-applicable') return null;
  if (answer.kind === 'likert') {
    const ref = item.scoringRefs.find((entry) => entry.targetId === targetId);
    if (!ref) return null;
    const span = likertMax - likertMin;
    if (span <= 0) return null;
    const normalized = clamp01((answer.value - likertMin) / span);
    return ref.direction === -1 ? 1 - normalized : normalized;
  }
  if (answer.kind === 'choice') {
    const option = item.options.find((entry) => entry.value === answer.value);
    const score = option?.scores?.find((entry) => entry.targetId === targetId);
    return score ? clamp01(score.value) : null;
  }
  // multi-select: the strongest selected contribution toward this target.
  let best: number | null = null;
  for (const value of answer.values) {
    const option = item.options.find((entry) => entry.value === value);
    const score = option?.scores?.find((entry) => entry.targetId === targetId);
    if (score) {
      const clamped = clamp01(score.value);
      best = best === null ? clamped : Math.max(best, clamped);
    }
  }
  return best;
}

interface Tally {
  sum: number;
  count: number;
}

function tallyTargets(
  items: readonly AssessmentQuestion[],
  answers: AssessmentAnswerMap,
  targetIds: readonly string[],
  definition: AssessmentDefinition,
): Map<string, Tally> {
  const tallies = new Map<string, Tally>();
  for (const targetId of targetIds) tallies.set(targetId, { sum: 0, count: 0 });
  for (const item of items) {
    const answer = answers[item.id];
    if (!answer) continue;
    for (const targetId of targetIds) {
      const contribution = contributionFor(item, answer, targetId, definition.scoringModel.likertMin, definition.scoringModel.likertMax);
      if (contribution === null) continue;
      const tally = tallies.get(targetId);
      if (!tally) continue;
      tally.sum += contribution;
      tally.count += 1;
    }
  }
  return tallies;
}

function toMatch(target: AssessmentTargetDecl, tally: Tally | undefined, minAnswers: number): AssessmentMatch | null {
  if (!tally || tally.count === 0) return null;
  return {
    targetId: target.id,
    kind: target.kind,
    label: target.label,
    score: clamp01(tally.sum / tally.count),
    answeredCount: tally.count,
    ...(target.route ? { route: target.route } : {}),
  };
}

function isReportable(match: AssessmentMatch | null, minAnswers: number): match is AssessmentMatch {
  return match !== null && match.answeredCount >= minAnswers;
}

export interface GenericAssessmentInput {
  definition: AssessmentDefinition;
  bank: AssessmentQuestionBank;
  answers: AssessmentAnswerMap;
  tier: 'quick' | 'deep';
  completedAt?: string;
}

function safetyAnswered(items: readonly AssessmentQuestion[], answers: AssessmentAnswerMap, definition: AssessmentDefinition): boolean {
  const safetyTargets = new Set(
    definition.targets.filter((target) => target.kind === 'safety-context').map((target) => target.id),
  );
  if (safetyTargets.size === 0) return false;
  for (const item of items) {
    const answer = answers[item.id];
    if (!answer || answer.kind === 'not-applicable') continue;
    for (const targetId of safetyTargets) {
      const contribution = contributionFor(item, answer, targetId, definition.scoringModel.likertMin, definition.scoringModel.likertMax);
      if (contribution !== null && contribution >= 0.5) return true;
    }
  }
  return false;
}

function nextStepsFor(primary: readonly AssessmentMatch[], hasSafety: boolean): AssessmentNextStep[] {
  const steps: AssessmentNextStep[] = [];
  for (const match of primary) {
    const route = match.route;
    if (route?.kind === 'pattern') {
      steps.push({ kind: 'open-pattern', label: `Explore “${match.label}” in Pattern Dynamics`, route });
      continue;
    }
    if (route?.kind === 'relationship-dynamic') {
      steps.push({ kind: 'open-relationship-dynamic', label: `See the loop behind “${match.label}”`, route });
      continue;
    }
    if (route?.kind === 'attachment-section') {
      steps.push({ kind: 'open-attachment', label: `Open Attachment Dynamics — ${match.label}`, route });
      continue;
    }
    steps.push({ kind: 'reflection', label: `Sit with “${match.label}” for a moment before deciding what it means` });
  }
  if (hasSafety) {
    steps.push({ kind: 'open-safety', label: 'Review the Safety & Harm material' });
  }
  if (steps.length === 0) {
    steps.push({ kind: 'reflection', label: 'Read a few patterns and see which ones describe situations rather than identity' });
  }
  return steps;
}

/**
 * Runs a generic assessment and builds the multi-lens result. Structural
 * validation is the caller's gate — run on an unvalidated bank it would still
 * produce numbers, so tests validate first and the hub validates before use.
 */
export function runGenericAssessment(input: GenericAssessmentInput): AssessmentRunResult {
  const { definition, bank, answers, tier } = input;
  const items = bank.items;
  const reportableTargets = definition.targets.filter((target) => target.kind !== 'safety-context');
  const tallies = tallyTargets(items, answers, reportableTargets.map((target) => target.id), definition);

  const matches: AssessmentMatch[] = [];
  const uncertain: AssessmentMatch[] = [];
  for (const target of reportableTargets) {
    const minAnswers = target.minAnswers ?? DEFAULT_MIN_ANSWERS;
    const match = toMatch(target, tallies.get(target.id), minAnswers);
    if (match === null) continue;
    if (match.answeredCount < minAnswers) {
      uncertain.push(match);
    } else {
      matches.push(match);
    }
  }

  const { primaryThreshold, secondaryThreshold } = definition.scoringModel;
  const reportable = matches.filter((match) => match.score >= secondaryThreshold);
  const primary = reportable
    .filter((match) => match.score >= primaryThreshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  const primaryIds = new Set(primary.map((match) => match.targetId));
  const secondary = reportable
    .filter((match) => !primaryIds.has(match.targetId))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // Contrasts: the declared opposite of a primary match, when it scored low.
  const targetById = new Map(definition.targets.map((target) => [target.id, target]));
  const matchById = new Map(matches.map((match) => [match.targetId, match]));
  const contrasts: AssessmentContrast[] = [];
  for (const match of primary) {
    const contrastId = targetById.get(match.targetId)?.contrastWith;
    if (!contrastId) continue;
    const against = matchById.get(contrastId);
    if (against && against.score < match.score && against.score <= 1 - secondaryThreshold) {
      contrasts.push({ match, against });
    }
  }

  // Contextual results: items tagged with a context, scored on their own.
  const contextIds = [...new Set(items.flatMap((item) => item.contexts ?? []))];
  const contextual: AssessmentContextualResult[] = contextIds
    .map((context) => {
      const contextItems = items.filter((item) => (item.contexts ?? []).includes(context));
      const contextTallies = tallyTargets(contextItems, answers, reportableTargets.map((target) => target.id), definition);
      const contextMatches = reportableTargets
        .map((target) => toMatch(target, contextTallies.get(target.id), target.minAnswers ?? DEFAULT_MIN_ANSWERS))
        .filter((match): match is AssessmentMatch => match !== null && match.score >= secondaryThreshold)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
      return { context, matches: contextMatches };
    })
    .filter((entry) => entry.matches.length > 0);

  const hasSafety = safetyAnswered(items, answers, definition);
  const answeredCount = Object.values(answers).filter((answer) => answer.kind !== 'not-applicable').length;

  return {
    assessmentId: definition.id,
    version: definition.currentVersion.version,
    scoringVersion: definition.currentVersion.scoringVersion,
    tier,
    completedAt: input.completedAt ?? new Date().toISOString(),
    itemCount: answeredCount,
    primary,
    secondary,
    contrasts,
    contextual,
    uncertain,
    nextSteps: nextStepsFor(primary, hasSafety),
    safetyNote: hasSafety ? SAFETY_RESULT_NOTE : null,
  };
}

/** Non-diagnostic framing lines shared by result renderers (§54). */
export const RESULT_FRAMING = {
  responses: 'Your responses this time describe the situations you answered about — not a permanent profile.',
  notDiagnosis: 'These are reflection lenses, not a diagnosis, and not a label for anyone else.',
  quickStart: 'This Quick pass is a starting point: fewer situations, a concise result.',
  deepDepth: 'The Deep pass adds more situations and finer distinctions — depth, not a different truth.',
} as const;

/** Typed routing helper for the result renderer (§48–§49). */
export function routeKindForTarget(kind: ResultTargetKind): AssessmentNextStep['kind'] {
  switch (kind) {
    case 'pattern':
      return 'open-pattern';
    case 'relationship-tendency':
      return 'open-relationship-dynamic';
    case 'attachment-concept':
      return 'open-attachment';
    default:
      return 'reflection';
  }
}
