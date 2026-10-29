// Assessment integrity validation (Part VII §59).
//
// Structural damage is an ERROR (the engine refuses to run on it); coverage
// and draft counts are INFORMATIONAL. Nothing here ever rewrites a bank.

import type {
  AssessmentDefinition,
  AssessmentQuestion,
  AssessmentQuestionBank,
} from './types';

export type AssessmentIssueCode =
  | 'duplicate-item-id'
  | 'unknown-target-ref'
  | 'missing-options'
  | 'missing-scoring-rule'
  | 'quick-deep-subset'
  | 'version-mismatch'
  | 'unknown-version'
  | 'orphan-target'
  | 'safety-target-in-results'
  | 'invalid-threshold'
  | 'empty-bank'
  | 'unknown-response-type';

export interface AssessmentIssue {
  code: AssessmentIssueCode;
  severity: 'error' | 'warning';
  detail: string;
  itemId?: string;
  targetId?: string;
}

const CHOICE_TYPES = new Set(['scenario-choice', 'multi-select', 'context-choice']);

function validateItems(
  items: readonly AssessmentQuestion[],
  definition: Pick<AssessmentDefinition, 'targets' | 'resultTargets' | 'scoringModel'>,
): AssessmentIssue[] {
  const issues: AssessmentIssue[] = [];
  const targetIds = new Set(definition.targets.map((target) => target.id));
  const seen = new Set<string>();

  for (const item of items) {
    if (seen.has(item.id)) {
      issues.push({ code: 'duplicate-item-id', severity: 'error', detail: `duplicate item id "${item.id}"`, itemId: item.id });
    }
    seen.add(item.id);

    if (CHOICE_TYPES.has(item.responseType)) {
      if (item.options.length < 2) {
        issues.push({ code: 'missing-options', severity: 'error', detail: `item "${item.id}" needs at least two options`, itemId: item.id });
      }
    } else if (item.responseType !== 'likert') {
      issues.push({ code: 'unknown-response-type', severity: 'error', detail: `item "${item.id}" has unknown response type "${item.responseType}"`, itemId: item.id });
    }

    const refs = item.scoringRefs.filter((ref) => ref.targetId !== 'not-applicable');
    const optionTargets = new Set(item.options.flatMap((option) => (option.scores ?? []).map((score) => score.targetId)));
    for (const ref of refs) {
      if (!targetIds.has(ref.targetId)) {
        issues.push({ code: 'unknown-target-ref', severity: 'error', detail: `item "${item.id}" scores unknown target "${ref.targetId}"`, itemId: item.id, targetId: ref.targetId });
      }
    }
    for (const targetId of optionTargets) {
      if (!targetIds.has(targetId)) {
        issues.push({ code: 'unknown-target-ref', severity: 'error', detail: `item "${item.id}" option scores unknown target "${targetId}"`, itemId: item.id, targetId });
      }
    }
    if (refs.length === 0 && optionTargets.size === 0) {
      issues.push({ code: 'missing-scoring-rule', severity: 'error', detail: `item "${item.id}" contributes to no target`, itemId: item.id });
    }

    if (item.responseType === 'likert') {
      for (const option of item.options) {
        if (option.scores?.length) {
          issues.push({ code: 'missing-scoring-rule', severity: 'warning', detail: `likert item "${item.id}" carries option scores that will be ignored`, itemId: item.id });
        }
      }
    }
    if (!item.tiers.includes('quick') && !item.tiers.includes('deep')) {
      issues.push({ code: 'quick-deep-subset', severity: 'error', detail: `item "${item.id}" belongs to no tier`, itemId: item.id });
    }
  }

  // Quick must be a subset of Deep (§59): nothing exists in Quick only.
  for (const item of items) {
    if (item.tiers.includes('quick') && !item.tiers.includes('deep')) {
      issues.push({ code: 'quick-deep-subset', severity: 'error', detail: `item "${item.id}" is in quick but not deep — quick must be a subset of deep`, itemId: item.id });
    }
  }

  return issues;
}

function validateTargets(definition: AssessmentDefinition, items: readonly AssessmentQuestion[]): AssessmentIssue[] {
  const issues: AssessmentIssue[] = [];
  const referenced = new Set<string>();
  for (const item of items) {
    for (const ref of item.scoringRefs) referenced.add(ref.targetId);
    for (const option of item.options) for (const score of option.scores ?? []) referenced.add(score.targetId);
  }
  for (const target of definition.targets) {
    if (!referenced.has(target.id)) {
      issues.push({ code: 'orphan-target', severity: 'error', detail: `declared target "${target.id}" is never scored by any item`, targetId: target.id });
    }
    if (target.contrastWith && !definition.targets.some((entry) => entry.id === target.contrastWith)) {
      issues.push({ code: 'unknown-target-ref', severity: 'error', detail: `target "${target.id}" contrasts with unknown target "${target.contrastWith}"`, targetId: target.id });
    }
    // Safety content is never a result match (§50).
    if (target.kind === 'safety-context' && definition.resultTargets.includes('safety-context')) {
      issues.push({ code: 'safety-target-in-results', severity: 'error', detail: 'safety-context must never be listed as a result target', targetId: target.id });
    }
  }
  return issues;
}

function validateVersions(definition: AssessmentDefinition, bank: AssessmentQuestionBank | null): AssessmentIssue[] {
  const issues: AssessmentIssue[] = [];
  const versions = definition.versions.map((entry) => `${entry.version}::${entry.scoringVersion}`);
  const current = `${definition.currentVersion.version}::${definition.currentVersion.scoringVersion}`;
  if (!versions.includes(current)) {
    issues.push({ code: 'unknown-version', severity: 'error', detail: `currentVersion "${current}" is not listed in versions` });
  }
  if (definition.versions.length === 0) {
    issues.push({ code: 'unknown-version', severity: 'error', detail: 'definition declares no versions' });
  }
  if (bank && bank.version.trim().length === 0) {
    issues.push({ code: 'version-mismatch', severity: 'error', detail: 'question bank has no version' });
  }
  const { primaryThreshold, secondaryThreshold } = definition.scoringModel;
  if (!(primaryThreshold > secondaryThreshold) || primaryThreshold > 1 || secondaryThreshold < 0) {
    issues.push({ code: 'invalid-threshold', severity: 'error', detail: 'scoring thresholds must satisfy 0 ≤ secondary < primary ≤ 1' });
  }
  return issues;
}

export interface AssessmentValidation {
  ok: boolean;
  issues: AssessmentIssue[];
  errors: AssessmentIssue[];
  warnings: AssessmentIssue[];
}

/** Full integrity check for a definition (+ its bank when it has one). */
export function validateAssessmentDefinition(
  definition: AssessmentDefinition,
  bank: AssessmentQuestionBank | null = definition.questionBank,
): AssessmentValidation {
  const issues: AssessmentIssue[] = [];
  if (definition.implementation === 'generic') {
    if (!bank || bank.items.length === 0) {
      issues.push({ code: 'empty-bank', severity: 'error', detail: `generic assessment "${definition.id}" has no question bank` });
    } else {
      issues.push(...validateItems(bank.items, definition));
      issues.push(...validateTargets(definition, bank.items));
    }
  } else if (definition.targets.length > 0 && bank === null) {
    // Adapter families (Attachment) declare no generic targets to score.
    issues.push(...validateTargets(definition, []));
  }
  issues.push(...validateVersions(definition, bank));
  const errors = issues.filter((issue) => issue.severity === 'error');
  return { ok: errors.length === 0, issues, errors, warnings: issues.filter((issue) => issue.severity === 'warning') };
}

/**
 * Production bank loading (§58): only `published` items are ever returned.
 * Draft and reviewed items stay visible to validation and editorial tooling.
 */
export function filterProductionQuestions(bank: AssessmentQuestionBank): {
  bank: AssessmentQuestionBank;
  excluded: AssessmentQuestion[];
} {
  const items = bank.items.filter((item) => item.status === 'published');
  return { bank: { version: bank.version, items }, excluded: bank.items.filter((item) => item.status !== 'published') };
}

/** Counts used by the hub/audit to describe a bank honestly. */
export function summariseBank(bank: AssessmentQuestionBank): {
  total: number;
  published: number;
  draft: number;
  reviewed: number;
  quick: number;
  deep: number;
} {
  return {
    total: bank.items.length,
    published: bank.items.filter((item) => item.status === 'published').length,
    draft: bank.items.filter((item) => item.status === 'draft').length,
    reviewed: bank.items.filter((item) => item.status === 'reviewed').length,
    quick: bank.items.filter((item) => item.tiers.includes('quick')).length,
    deep: bank.items.filter((item) => item.tiers.includes('deep')).length,
  };
}
