// Editorial completeness model (Phase 3 §16, §35, §44).
//
// A DETERMINISTIC, PAGE-SCOPED calculator. It describes how complete the
// PATTERN PAGE is, never the person. The vocabulary of person-level scoring
// — the s-words and p-words a clinical instrument would use — appears
// nowhere in this module (test §44 enforces mechanically).
//
// Every category resolves to 'complete' | 'partial' | 'missing' |
// 'not-applicable' from the canonical record alone. The optional aggregate is
// a deterministic weighted "editorial completeness" number — clearly labeled
// as content status in the UI, never a psychological measure.
//
// Typed relations count via the relationshipGraph module; guide counters come
// from the runtime catalog accessors so preview surfaces decide publication
// visibility upstream, exactly like product UI does.

import type { PatternDefinition } from './canonicalPattern';
import { getRelationsForPattern, type RelatedPatternRef } from './relationshipGraph';
import {
  getBrutalGuideForPattern,
  getRecoveryGuideForPattern,
} from './catalog';

export type CompletenessState = 'complete' | 'partial' | 'missing' | 'not-applicable';

export interface PatternCompleteness {
  metadata: CompletenessState;
  overview: CompletenessState;
  observed: CompletenessState;
  possibleFunction: CompletenessState;
  contexts: CompletenessState;
  distinctions: CompletenessState;
  relationships: CompletenessState;
  animal: CompletenessState;
  seriousTone: CompletenessState;
  wittyTone: CompletenessState;
  brutalTone: CompletenessState;
  brutalGuide: CompletenessState;
  recoveryGuide: CompletenessState;
  practices: CompletenessState;
  reflection: CompletenessState;
  classicCrosslink: CompletenessState;
  /** Deterministic weighted editorial completeness (0–100), page-scoped. */
  aggregate: number;
  /** Column name in the editorial dashboard: "Editorial completeness". */
  aggregateLabel: 'Editorial completeness';
}

const COMPLETE: Extract<CompletenessState, 'complete'> = 'complete';
const PARTIAL: Extract<CompletenessState, 'partial'> = 'partial';
const MISSING: Extract<CompletenessState, 'missing'> = 'missing';
const NOT_APPLICABLE: Extract<CompletenessState, 'not-applicable'> = 'not-applicable';

function metadataState(pattern: PatternDefinition): CompletenessState {
  const checks = [
    pattern.id && pattern.slug && pattern.title,
    pattern.description,
    pattern.families.length > 0,
    pattern.aliases.length > 0 || pattern.status !== 'draft',
  ];
  const passed = checks.filter(Boolean).length;
  if (passed === checks.length) return COMPLETE;
  if (passed >= checks.length - 2) return PARTIAL;
  return MISSING;
}

function overviewState(pattern: PatternDefinition): CompletenessState {
  return pattern.description && pattern.description.length >= 60 ? COMPLETE : pattern.description ? PARTIAL : MISSING;
}

function observedState(pattern: PatternDefinition): CompletenessState {
  const items = pattern.observed?.looksLike?.length ?? 0;
  if (items >= 3) return COMPLETE;
  if (items > 0) return PARTIAL;
  return MISSING;
}

function functionState(pattern: PatternDefinition): CompletenessState {
  const fn = pattern.observed?.possibleFunction;
  if (!fn) return MISSING;
  return fn.length >= 60 ? COMPLETE : PARTIAL;
}

function contextsState(pattern: PatternDefinition): CompletenessState {
  const items = pattern.observed?.commonContexts?.length ?? 0;
  if (items >= 2) return COMPLETE;
  if (items === 1) return PARTIAL;
  return MISSING;
}

function distinctionsState(pattern: PatternDefinition): CompletenessState {
  if (pattern.notAutomatically === undefined) return NOT_APPLICABLE;
  if (pattern.notAutomatically.length >= 2) return COMPLETE;
  if (pattern.notAutomatically.length === 1) return PARTIAL;
  return MISSING;
}

function relationshipsState(pattern: PatternDefinition, refs: RelatedPatternRef[]): CompletenessState {
  if (refs.length >= 2) return COMPLETE;
  if (refs.length === 1) return PARTIAL;
  return MISSING;
}

function animalState(pattern: PatternDefinition, hasSourceAnimal: boolean): CompletenessState {
  if (pattern.animals.length > 0) return COMPLETE;
  if (hasSourceAnimal) return COMPLETE;
  return NOT_APPLICABLE;
}

export function evaluatePatternCompleteness(
  pattern: PatternDefinition,
  context: { hasSourceAnimal?: boolean } = {},
): PatternCompleteness {
  const refs = getRelationsForPattern(pattern.id);
  const brutal = getBrutalGuideForPattern(pattern);
  const recovery = getRecoveryGuideForPattern(pattern);
  // Pattern-page tone profiles live in the classic dictionary (legacy rich
  // PatternEntry); a canonical↔classic crosslink (`legacyPatternId`) carries
  // the cross-reference. Brutal tone on the pattern page can only be
  // considered 'complete' when a classic link resolves.
  const classic = pattern.legacyPatternId ? COMPLETE : NOT_APPLICABLE;

  const result: PatternCompleteness = {
    metadata: metadataState(pattern),
    overview: overviewState(pattern),
    observed: observedState(pattern),
    possibleFunction: functionState(pattern),
    contexts: contextsState(pattern),
    distinctions: distinctionsState(pattern),
    relationships: relationshipsState(pattern, refs),
    animal: animalState(pattern, context.hasSourceAnimal ?? false),
    seriousTone: classic,
    wittyTone: classic,
    brutalTone: classic === COMPLETE ? COMPLETE : MISSING,
    brutalGuide: brutal ? COMPLETE : MISSING,
    recoveryGuide: recovery ? COMPLETE : MISSING,
    practices: pattern.relatedPracticeIds.length > 0 ? COMPLETE : NOT_APPLICABLE,
    reflection: pattern.reflectionPrompts && pattern.reflectionPrompts.length > 0 ? COMPLETE : NOT_APPLICABLE,
    classicCrosslink: classic,
    aggregate: 0,
    aggregateLabel: 'Editorial completeness',
  };

  // Deterministic weighted aggregate. Applicable categories only; weights
  // equal because the model deliberately has no importance ranking.
  const applicable: [CompletenessState, number][] = [
    [result.metadata, 2],
    [result.overview, 2],
    [result.observed, 1],
    [result.possibleFunction, 1],
    [result.contexts, 1],
    [result.relationships, 1],
    [result.brutalGuide, 1],
    [result.recoveryGuide, 1],
    [result.practices, 1],
    [result.classicCrosslink, 1],
  ];
  let earned = 0;
  let possible = 0;
  for (const [state, weight] of applicable) {
    if (state === NOT_APPLICABLE) continue;
    possible += weight;
    if (state === COMPLETE) earned += weight;
    else if (state === PARTIAL) earned += weight / 2;
  }
  result.aggregate = possible === 0 ? 0 : Math.round((earned / possible) * 100);
  return result;
}

/** Label mapping for the editorial dashboard columns (§17). */
export const COMPLETENESS_COLUMN_LABELS: { key: keyof Omit<PatternCompleteness, 'aggregate' | 'aggregateLabel'>; label: string }[] = [
  { key: 'metadata', label: 'Metadata' },
  { key: 'overview', label: 'Overview' },
  { key: 'observed', label: 'Observed' },
  { key: 'possibleFunction', label: 'Function' },
  { key: 'contexts', label: 'Context' },
  { key: 'distinctions', label: 'Distinctions' },
  { key: 'relationships', label: 'Relations' },
  { key: 'animal', label: 'Animal' },
  { key: 'seriousTone', label: 'Serious tone' },
  { key: 'wittyTone', label: 'Witty tone' },
  { key: 'brutalTone', label: 'Brutal tone' },
  { key: 'brutalGuide', label: 'Satirical Guide' },
  { key: 'recoveryGuide', label: 'Recovery' },
  { key: 'practices', label: 'Practice' },
  { key: 'reflection', label: 'Reflection' },
  { key: 'classicCrosslink', label: 'Classic Link' },
];

export const COMPLETENESS_STATE_LABELS: Record<CompletenessState, string> = {
  complete: 'Complete',
  partial: 'Partial',
  missing: 'Missing',
  'not-applicable': '—',
};

// ---------------------------------------------------------------------------
// Gap report helpers (§19): deterministic, importance-free.
// ---------------------------------------------------------------------------

export interface PatternGapEntry {
  patternId: string;
  title: string;
  published: boolean;
  /** True when a raw editorial handbook exists for this record's concept. */
  hasSourceMaterial: boolean;
  /** Categories not complete/not-applicable, ordered by column order. */
  gaps: string[];
  priority: number;
}

/**
 * Deterministic priority (§19): published first, then records whose raw
 * source material exists, then records visible in the classic library, then
 * family hubs (more relations / more families rank higher). No AI judgments.
 */
export function computePatternGaps(
  patterns: PatternDefinition[],
  context: {
    /** patternIds with raw handbook/source material. */
    sourceMaterialIds: ReadonlySet<string>;
    /** patternIds visible in the classic rich dictionary. */
    classicVisibleIds: ReadonlySet<string>;
    /** patternIds -> family count (registry-derived). */
    familyCounts: ReadonlyMap<string, number>;
  },
): PatternGapEntry[] {
  return patterns
    .map((pattern) => {
      const state = evaluatePatternCompleteness(pattern);
      const gaps = COMPLETENESS_COLUMN_LABELS
        .map(({ key, label }) => (state[key] === 'missing' || state[key] === 'partial' ? label : null))
        .filter((label): label is string => label !== null);
      const hasSourceMaterial = context.sourceMaterialIds.has(pattern.id);
      const classicVisible = context.classicVisibleIds.has(pattern.id);
      const families = context.familyCounts.get(pattern.id) ?? pattern.families.length;
      // Higher priority rank = more important: published 0/1, source 0/2,
      // classic-visible 0/1, family hubs 0..2. Deterministic sum + id order.
      const priority = (pattern.published ? 8 : 0) + (hasSourceMaterial ? 4 : 0) + (classicVisible ? 2 : 0) + Math.min(families, 3) + state.aggregate / 1000;
      return {
        patternId: pattern.id,
        title: pattern.title,
        published: pattern.published,
        hasSourceMaterial,
        gaps,
        priority,
      };
    })
    .sort((a, b) => b.priority - a.priority || a.patternId.localeCompare(b.patternId));
}
