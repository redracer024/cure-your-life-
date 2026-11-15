// Prompt-label → canonical pattern resolution.
//
// The event prompts name their subject in the first line, in the prompt's own
// words: `SALEM-01 WHITE KNIGHT | …`, `SALEM-13 WHITE KNIGHT X MARTYR | …`,
// `TITANIC-12 OVER RESPONSIBLE | …`. Those words are evidence, not an id, so
// they have to be resolved against the canonical catalog — and the resolution
// rule has to be exact, because this catalog contains near-neighbours
// (`the-chronic-rescuer` vs `the-chronic-rescuer-of-strays`).
//
// ---------------------------------------------------------------------------
// Why `SELF-RIGHTEOUS` is the regression this module exists to prevent
// ---------------------------------------------------------------------------
// `self-righteous-one` has always existed (src/lib/patterns/seed/expansion.ts,
// status `draft`, `published: false`). Its fields are:
//
//   id:         self-righteous-one
//   slug:       self-righteous-one
//   title:      The Self-Righteous One
//   shortTitle: Self-Righteous
//   aliases:    [propriety-certifier, certainty-holder]
//
// `SELF-RIGHTEOUS` normalises to `self righteous`, which is `shortTitle` and
// nothing else. A resolver that indexes id/slug/title/aliases therefore misses
// it and reports "no canonical record" — which is what the first audit pass did.
// The catalog was never wrong; the lookup surface was incomplete. Including
// `shortTitle` resolves it, and `shortTitle` is exactly the vocabulary these
// prompts use (`PROCRASTINATOR` → chronic-procrastinator, `OVER RESPONSIBLE` →
// over-responsible-one, `APPROVAL SEEKER` → approval-seeker).
//
// No duplicate pattern is created here, and no record is renamed. A label with
// no record stays unresolved.

import { listAllPatterns } from '../patterns/catalog';
import type { PatternDefinition } from '../patterns/canonicalPattern';
import type { PatternMatchedVia, PatternMatchState } from './types';

/** Case, accents, punctuation and a leading "The" are not identity. */
export function normalizePatternLabel(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the /, '')
    .replace(/\s+/g, ' ');
}

/** Every field of a pattern record that may legitimately name it. */
export function patternLookupKeys(pattern: PatternDefinition): string[] {
  const keys = [pattern.id, pattern.slug, pattern.title, pattern.shortTitle ?? '', ...(pattern.aliases ?? [])];
  return keys.map(normalizePatternLabel).filter((key) => key.length > 0);
}

export interface PatternIndexEntry {
  patternId: string;
  matchedVia: Exclude<PatternMatchedVia, 'manual'>;
  raw: string;
}

export type PatternIndex = Map<string, PatternIndexEntry[]>;

/**
 * Built once per import. A key that points at two different records is kept as
 * two entries so the resolver can report `ambiguous` instead of picking one.
 */
export function buildPatternIndex(patterns: PatternDefinition[] = listAllPatterns()): PatternIndex {
  const index: PatternIndex = new Map();
  const add = (raw: string | undefined, patternId: string, matchedVia: PatternIndexEntry['matchedVia']) => {
    if (!raw) return;
    const key = normalizePatternLabel(raw);
    if (!key) return;
    const entries = index.get(key) ?? [];
    if (!entries.some((entry) => entry.patternId === patternId)) entries.push({ patternId, matchedVia, raw });
    index.set(key, entries);
  };
  for (const pattern of patterns) {
    add(pattern.id, pattern.id, 'prompt-label');
    add(pattern.slug, pattern.id, 'prompt-label');
    add(pattern.title, pattern.id, 'prompt-label');
    add(pattern.shortTitle, pattern.id, 'prompt-label');
    for (const alias of pattern.aliases ?? []) add(alias, pattern.id, 'prompt-label');
  }
  return index;
}

export interface ResolvedLabel {
  label: string;
  state: PatternMatchState;
  patternId: string | null;
  matchedVia: PatternMatchedVia | null;
  candidates: string[];
  /** Human-readable reason when the label did not resolve to exactly one record. */
  reason: string | null;
}

export function resolvePatternLabel(label: string, index: PatternIndex = buildPatternIndex()): ResolvedLabel {
  const trimmed = label.trim().replace(/\s+/g, ' ');
  const key = normalizePatternLabel(trimmed);
  const entries = key ? index.get(key) ?? [] : [];
  const patternIds = [...new Set(entries.map((entry) => entry.patternId))];

  if (patternIds.length === 1) {
    return {
      label: trimmed,
      state: 'confirmed',
      patternId: patternIds[0],
      matchedVia: 'prompt-label',
      candidates: patternIds,
      reason: null,
    };
  }

  if (patternIds.length > 1) {
    return {
      label: trimmed,
      state: 'ambiguous',
      patternId: null,
      matchedVia: null,
      candidates: patternIds,
      reason: `label matches ${patternIds.length} canonical records`,
    };
  }

  return {
    label: trimmed,
    state: 'unresolved',
    patternId: null,
    matchedVia: null,
    candidates: [],
    reason: 'no canonical record uses this name',
  };
}

/**
 * Multi-pattern sketches join labels with `X` (`WHITE KNIGHT X MARTYR`). The
 * separator is only ever one of these three tokens, never an internal hyphen:
 * `SELF-RIGHTEOUS` is one label, not two.
 */
export function splitPatternLabels(label: string): string[] {
  return label
    .split(/\s+X\s+|\s+&\s+|\s+and\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}
