// Unified BodySignal pattern system — ONE canonical registry, many ways to explore it.
//
// ARCHITECTURE RULE (correction directive):
//   - `PATTERN_DYNAMICS_CATALOG` (src/lib/patterns/catalog.ts) is the single
//     source of truth for pattern identity. This module never creates a
//     second registry.
//   - The classic Pattern Dictionary (`src/data/patterns/*`, PATTERNS_DATA)
//     is a LEGACY VIEW LAYER: rich educational prose preserved and browsable,
//     but identity resolves to canonical records through the explicit maps
//     below — never by title guessing.
//   - Genres classify patterns; they never define new patterns.
//   - Handbook / media registries attach to canonical ids; no duplicates.
//
// Relation kinds:
//   exact            — same concept, same or renamed id (self-link verified)
//   alias-subtype    — legacy sub-pattern lived as a facet of the canonical
//   broader-narrower — legacy entry is a renamed umbrella or a narrower facet
//   related-concept  — genuinely different concept, editorially related
//   distinct         — no canonical equivalent; retained on its own terms

import { PATTERN_DYNAMICS_CATALOG, getPatternById, getPatternBySlug } from './catalog';
import { PATTERNS_DATA } from '../../data/patterns';
import type { PatternDefinition } from './canonicalPattern';

export type UnifiedRelationKind =
  | 'exact'
  | 'alias-subtype'
  | 'broader-narrower'
  | 'related-concept'
  | 'distinct';

export interface LegacyEntryMapping {
  /** Legacy dictionary entry id (PATTERNS_DATA id). */
  legacyId: string;
  legacyName: string;
  /** Canonical pattern id, or null when no equivalent exists. */
  canonicalId: string | null;
  relation: UnifiedRelationKind;
  /** Human-readable rationale; ambiguous merges are flagged, never silently merged. */
  note: string;
  /** True when a human must rule before any merge/migration. */
  needsHumanDecision?: boolean;
}

function canonicalExists(id: string): boolean {
  return getPatternById(id) !== null;
}

function entryName(legacyId: string): string {
  return PATTERNS_DATA.find((e) => e.id === legacyId)?.name ?? legacyId;
}

function map(legacyId: string, canonicalId: string | null, relation: UnifiedRelationKind, note: string, needsHumanDecision = false): LegacyEntryMapping {
  return { legacyId, legacyName: entryName(legacyId), canonicalId, relation, note, needsHumanDecision: needsHumanDecision || undefined };
}

// ---------------------------------------------------------------------------
// Explicit legacy-entry reconciliation (audited 2026-11-03).
//
// 12 canonical records carry a verified `legacyPatternId` self-link; those
// are `exact` by construction. The remaining 5 legacy entries are ruled
// below conservatively — renames stay renames, umbrellas stay umbrellas.
// The Self-Abandoner, Avoider, Stonewaller, Chronic Interrupter, and Chronic
// Procrastinator classic entries (needs-review DEV previews) join as 13th–17th
// exact self-links only where the DEV preview registry includes them, so production and test
// builds (DEV falsy) keep the audited 12-and-5 shape. The Avoider preview
// coexists with the published avoidant-one → avoider rename mapping; the
// canonical record keeps pointing at avoidant-one, so public crosslinks are
// unchanged. The People-Pleaser Classic preview reuses the existing exact
// self-link (same id, DEV-swapped record), so it needs no additional entry.
// ---------------------------------------------------------------------------

export const LEGACY_ENTRY_MAP: readonly LegacyEntryMapping[] = [
  map('martyr', 'martyr', 'exact', 'Verified self-link: same concept, same id.'),
  map('overloaded-one', 'overloaded-one', 'exact', 'Verified self-link: same concept, same id.'),
  map('unheld-one', 'the-unheld-one', 'exact', 'Verified self-link: renamed id, same concept (canonical the-unheld-one).'),
  map('controller', 'controller', 'exact', 'Verified self-link: same concept, same id.'),
  map('invisible-one', 'invisible-one', 'exact', 'Verified self-link: same concept, same id.'),
  map('perfectionist', 'perfectionist', 'exact', 'Verified self-link: same concept, same id.'),
  map('shame-bearer', 'shame-bearer', 'exact', 'Verified self-link: same concept, same id.'),
  map('over-responsible-one', 'over-responsible-one', 'exact', 'Verified self-link: same concept, same id.'),
  map('people-pleaser', 'people-pleaser', 'exact', 'Verified self-link: same concept, same id.'),
  map('avoidant-one', 'avoider', 'exact', 'Verified self-link: renamed id (legacy avoidant-one → canonical avoider), same concept.'),
  map('hypervigilant-one', 'hypervigilant-one', 'exact', 'Verified self-link: same concept, same id.'),
  map('chronic-liar', 'chronic-liar', 'exact', 'Verified self-link: same concept, same id.'),
  // DEV previews: present exactly when the preview records are registered.
  // Keeps the 1.1/1.2 map-coverage tests green in every build by construction.
  ...(import.meta.env?.DEV === true
    ? [
        map('self-abandoner', 'self-abandoner', 'exact', 'Verified self-link: same concept, same id (needs-review DEV preview).'),
        map('avoider', 'avoider', 'exact', 'Verified self-link: same concept, same id (needs-review DEV preview).'),
        map('stonewaller', 'stonewaller', 'exact', 'Verified self-link: same concept, same id (needs-review DEV preview).'),
        map('the-chronic-interrupter', 'the-chronic-interrupter', 'exact', 'Verified self-link: same concept, same id (needs-review DEV preview).'),
        map('chronic-procrastinator', 'chronic-procrastinator', 'exact', 'Verified self-link: same concept, same id (needs-review DEV preview).'),
      ]
    : []),
  // -- The five without a self-link: conservative rulings, no silent merges --
  map(
    'silenced-one',
    canonicalExists('the-self-silencer') ? 'the-self-silencer' : null,
    'broader-narrower',
    'Legacy Silenced One is the broader umbrella (people-pleasing, conflict avoidance, tension-and-silence, blurt-or-freeze); canonical the-self-silencer is the narrower voice-suppression center. Route to the canonical; keep the legacy entry as the umbrella view.',
    true,
  ),
  map(
    'grief-bearer',
    canonicalExists('grief-bearer') ? 'grief-bearer' : null,
    canonicalExists('grief-bearer') ? 'exact' : 'distinct',
    'No canonical grief-bearer record and no verified self-link; grief media stays unlinked. Distinct until an approved canonical + package exist — never force-mapped.',
    true,
  ),
  map(
    'entangled-one',
    null,
    'distinct',
    'Relational entanglement umbrella (rescuer/pursuer/appeaser/crisis-pair facets). No single canonical equivalent; overlaps fearful-avoidant and pursuer-side canonicals without being any one of them. Retained as its own concept.',
    true,
  ),
  map(
    'anger-shield',
    canonicalExists('the-angry-one') ? 'the-angry-one' : null,
    'broader-narrower',
    'Legacy Anger Shield is a shield-style umbrella (explosive, cold, contempt, debater, sniper); canonical anger-defense-control patterns are narrower centers. No verified self-link — route by genre, do not merge silently.',
    true,
  ),
  map(
    'rescuer',
    canonicalExists('the-white-knight') ? 'the-white-knight' : null,
    'related-concept',
    'Legacy Rescuer/White Knight umbrella vs canonical the-white-knight + the-enabler split. Related but not identical — cross-link, never merge without human ruling.',
    true,
  ),
];

export const LEGACY_TO_CANONICAL: ReadonlyMap<string, LegacyEntryMapping> = new Map(
  LEGACY_ENTRY_MAP.map((m) => [m.legacyId, m]),
);

export function getLegacyMapping(legacyId: string): LegacyEntryMapping | null {
  return LEGACY_TO_CANONICAL.get(legacyId) ?? null;
}

export function getLegacyEntryForCanonical(canonicalId: string): LegacyEntryMapping | null {
  // Exact self-links first (authoritative), then any mapping naming this canonical.
  const pattern = getPatternById(canonicalId);
  if (pattern?.legacyPatternId) {
    const m = LEGACY_TO_CANONICAL.get(pattern.legacyPatternId);
    if (m) return m;
  }
  return LEGACY_ENTRY_MAP.find((m) => m.canonicalId === canonicalId) ?? null;
}

// ---------------------------------------------------------------------------
// Single-identity resolution: canonical id/slug, legacy id, alias, or title
// all resolve to ONE canonical PatternDefinition (or null — never invented).
// ---------------------------------------------------------------------------

const normalize = (s: string): string => s.trim().toLowerCase();

export function resolveUnifiedPattern(query: string): PatternDefinition | null {
  const q = normalize(query);
  if (!q) return null;
  const byId = getPatternById(q);
  if (byId) return byId;
  const bySlug = getPatternBySlug(q);
  if (bySlug) return bySlug;
  const legacy = LEGACY_TO_CANONICAL.get(q);
  if (legacy?.canonicalId) return getPatternById(legacy.canonicalId);
  // Alias / title match across the canonical registry (exact normalized match
  // only — no fuzzy guessing that could merge distinct concepts).
  for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
    if (normalize(p.title) === q || normalize(p.shortTitle ?? '') === q) return p;
    if (p.aliases.some((a) => normalize(a) === q)) return p;
  }
  // Legacy entry name → mapped canonical (lets old Dictionary links land).
  for (const entry of PATTERNS_DATA) {
    if (normalize(entry.name) === q) {
      const m = LEGACY_TO_CANONICAL.get(entry.id);
      if (m?.canonicalId) return getPatternById(m.canonicalId);
    }
  }
  return null;
}

/** Legacy Dictionary route → canonical slug (for redirects). Null = no equivalent; keep the legacy view. */
export function legacyDictionaryRouteToCanonicalSlug(legacyId: string): string | null {
  const m = LEGACY_TO_CANONICAL.get(legacyId);
  if (!m?.canonicalId) return null;
  return getPatternById(m.canonicalId)?.slug ?? null;
}

/** Canonical pattern → legacy Dictionary entry id for "classic view" links. Null = none. */
export function canonicalToLegacyId(canonicalId: string): string | null {
  return getLegacyEntryForCanonical(canonicalId)?.legacyId ?? null;
}

export interface UnifiedPatternView {
  canonical: PatternDefinition;
  legacyMapping: LegacyEntryMapping | null;
  isExactMatch: boolean;
  needsHumanDecision: boolean;
}

export function getUnifiedPatternView(canonicalId: string): UnifiedPatternView | null {
  const canonical = getPatternById(canonicalId);
  if (!canonical) return null;
  const legacyMapping = getLegacyEntryForCanonical(canonicalId);
  return {
    canonical,
    legacyMapping,
    isExactMatch: legacyMapping?.relation === 'exact',
    needsHumanDecision: legacyMapping?.needsHumanDecision ?? false,
  };
}

/** Reconciliation census for reports and tests (no prose invented). */
export function unifiedSystemCensus(): {
  canonicalTotal: number;
  legacyEntries: number;
  exact: number;
  nonExact: number;
  distinct: number;
  needsHumanDecision: string[];
} {
  const needsHumanDecision = LEGACY_ENTRY_MAP.filter((m) => m.needsHumanDecision).map((m) => m.legacyId);
  return {
    canonicalTotal: PATTERN_DYNAMICS_CATALOG.patterns.length,
    legacyEntries: PATTERNS_DATA.length,
    exact: LEGACY_ENTRY_MAP.filter((m) => m.relation === 'exact').length,
    nonExact: LEGACY_ENTRY_MAP.filter((m) => m.relation !== 'exact').length,
    distinct: LEGACY_ENTRY_MAP.filter((m) => m.relation === 'distinct').length,
    needsHumanDecision,
  };
}
