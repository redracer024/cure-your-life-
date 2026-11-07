// Previous / Next pattern navigation (Guide Experience Foundation Part IV).
//
// A lightweight navigation context: where the reader entered the catalog from
// (family, browse-all, search, discovery, assessment results, related lenses)
// decides the order ‹ Previous / Next › follows. When no context exists —
// deep links, refreshes, direct entries — the canonical catalog order is used.
// The order is always stable; nothing is shuffled.

import { PATTERN_DYNAMICS_CATALOG, getPatternById } from './catalog';
import type { PatternDefinition } from './canonicalPattern';

export type PatternNavSourceType =
  | 'library'
  | 'family'
  | 'genre'
  | 'browse'
  | 'search'
  | 'discovery'
  | 'assessment'
  | 'related'
  | 'canonical';

export interface PatternNavigationContext {
  sourceType: PatternNavSourceType;
  orderedPatternIds: string[];
  currentIndex?: number;
}

export interface AdjacentPattern {
  id: string;
  slug: string;
  title: string;
}

let context: PatternNavigationContext | null = null;
const listeners = new Set<() => void>();

/** Stable canonical order: the catalog's own seeding order, never randomized. */
export function canonicalPatternOrder(): string[] {
  return PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id);
}

/** Records the browsing order the reader is currently moving through (§25). */
export function rememberPatternNavContext(next: PatternNavigationContext): void {
  if (next.orderedPatternIds.length === 0) {
    clearPatternNavContext();
    return;
  }
  const validIndex =
    typeof next.currentIndex === 'number' &&
    Number.isInteger(next.currentIndex) &&
    next.currentIndex >= 0 &&
    next.currentIndex < next.orderedPatternIds.length
      ? next.currentIndex
      : undefined;
  context = {
    sourceType: next.sourceType,
    orderedPatternIds: [...next.orderedPatternIds],
    ...(validIndex !== undefined ? { currentIndex: validIndex } : {}),
  };
  emit();
}

/** Clears context — the next ‹ Previous / Next › falls back to canonical order. */
export function clearPatternNavContext(): void {
  if (!context) return;
  context = null;
  emit();
}

export function getPatternNavContext(): PatternNavigationContext | null {
  return context;
}

export function subscribePatternNavContext(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(): void {
  for (const listener of [...listeners]) listener();
}

export interface AdjacentPatternsResult {
  previous: AdjacentPattern | null;
  next: AdjacentPattern | null;
  /** True when the controls should both fall back to canonical order. */
  usingCanonicalOrder: boolean;
  sourceType: PatternNavSourceType;
}

function toAdjacent(pattern: PatternDefinition | null): AdjacentPattern | null {
  if (!pattern) return null;
  return { id: pattern.id, slug: pattern.slug, title: pattern.title };
}

/**
 * Resolves the neighbors of `patternId` in the current browsing order (§26):
 * the remembered context when it contains this pattern, canonical order
 * otherwise. First and last items return null instead of wrapping (§27).
 */
export function resolveAdjacentPatterns(patternId: string): AdjacentPatternsResult {
  const active = context && context.orderedPatternIds.includes(patternId) ? context : null;
  const order = active ? active.orderedPatternIds : canonicalPatternOrder();
  const index = order.indexOf(patternId);
  const usingCanonicalOrder = active === null;
  const sourceType: PatternNavSourceType = active ? active.sourceType : 'canonical';

  if (index < 0) {
    // Not part of either order (e.g. a draft preview): no safe neighbors.
    return { previous: null, next: null, usingCanonicalOrder, sourceType };
  }
  const previousId = index > 0 ? order[index - 1] : null;
  const nextId = index < order.length - 1 ? order[index + 1] : null;
  return {
    previous: previousId ? toAdjacent(getPatternById(previousId)) : null,
    next: nextId ? toAdjacent(getPatternById(nextId)) : null,
    usingCanonicalOrder,
    sourceType,
  };
}

/** Test hook: drops any remembered browsing order. */
export function resetPatternNavContextForTests(): void {
  context = null;
  emit();
}
