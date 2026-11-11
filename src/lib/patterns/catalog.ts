// Catalog assembly and access for Pattern Dynamics.
//
// Everything product-facing reads through this module so that visibility rules
// (published-only in browse/search) and pairing resolution live in one place.

import { PRACTICE_LIBRARY } from '../practices/library/index';
import { PATTERNS_DATA } from '../../data/patterns';
import type { UnifiedSearchResult } from '../search/unifiedSearch';
import {
  validateCatalog,
  type BrutalGuide,
  type CatalogIntegrityIssue,
  type PatternDefinition,
  type RecoveryGuide,
  type PatternAnimal,
} from './canonicalPattern';
import {
  ATTACHMENT_CONTEXT_IDS,
  PATTERN_FAMILY_IDS,
  SURVIVAL_STRATEGY_IDS,
  type AttachmentContextId,
  type PatternFamilyId,
  type SurvivalStrategyId,
} from './taxonomy';
import { SEED_PATTERN_ANIMALS, SEED_PATTERN_DEFINITIONS } from './seed/catalog';
import { SEED_BRUTAL_GUIDES, SEED_RECOVERY_GUIDES } from './seed/guides';
import { EXPANDED_DRAFT_PATTERN_DEFINITIONS, GENRE4_DRAFT_PATTERN_DEFINITIONS, GENRE6_DRAFT_PATTERN_DEFINITIONS, GENRE9_DRAFT_PATTERN_DEFINITIONS, GENRE11_DRAFT_PATTERN_DEFINITIONS } from './seed/expansion';

export interface PatternDynamicsCatalog {
  patterns: PatternDefinition[];
  brutalGuides: BrutalGuide[];
  recoveryGuides: RecoveryGuide[];
  animals: PatternAnimal[];
}

export const PATTERN_DYNAMICS_CATALOG: PatternDynamicsCatalog = {
  patterns: [...SEED_PATTERN_DEFINITIONS, ...EXPANDED_DRAFT_PATTERN_DEFINITIONS, ...GENRE4_DRAFT_PATTERN_DEFINITIONS, ...GENRE6_DRAFT_PATTERN_DEFINITIONS, ...GENRE9_DRAFT_PATTERN_DEFINITIONS, ...GENRE11_DRAFT_PATTERN_DEFINITIONS],
  brutalGuides: SEED_BRUTAL_GUIDES,
  recoveryGuides: SEED_RECOVERY_GUIDES,
  animals: SEED_PATTERN_ANIMALS,
};

/** Known practice ids for reference validation (published library only). */
export const KNOWN_PRACTICE_IDS: ReadonlySet<string> = new Set(PRACTICE_LIBRARY.map((practice) => practice.id));

/**
 * Classic ids with authored records that are intentionally bundle-gated
 * (needs-review DEV previews, registered in src/data/patterns behind the
 * DEV guard). They are known link targets in every build, so a canonical
 * self-link validates in production too; rendering guards (hasLegacyEntry)
 * keep an unregistered entry from producing a dead crosslink where the
 * preview prose is excluded. Remove an id here when its preview graduates
 * into the shipped registry.
 */
export const PREVIEW_LEGACY_PATTERN_IDS: ReadonlySet<string> = new Set(['self-abandoner', 'the-chronic-interrupter', 'chronic-procrastinator']);

/** Legacy rich-pattern ids from the classic Pattern Dictionary, plus previews. */
export const KNOWN_LEGACY_PATTERN_IDS: ReadonlySet<string> = new Set([
  ...PATTERNS_DATA.map((pattern) => pattern.id),
  ...PREVIEW_LEGACY_PATTERN_IDS,
]);

/**
 * Canonical ids that also exist in the classic Pattern Dictionary but must
 * NOT self-link today (never the same record described twice).
 *
 * `avoider`: the verified link stays at the approved `avoidant-one` classic
 * (a genuine rename: legacy avoidant-one → canonical avoider, same concept).
 * The same-name `avoider` classic is needs-review draft prose whose mapping is
 * still under editorial review — flagging it here keeps the uncertainty
 * explicit instead of silently repointing the page. Adding an id here is an
 * editorial statement, never a merge.
 */
export const SHARED_LEGACY_ID_EXEMPTIONS: ReadonlySet<string> = new Set<string>(['avoider']);

/** Cross-record integrity of the shipped catalog. Empty in a healthy catalog. */
export function getPatternCatalogIntegrity(): CatalogIntegrityIssue[] {
  return validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS,
    sharedLegacyIdExemptions: SHARED_LEGACY_ID_EXEMPTIONS,
  });
}

// ---------------------------------------------------------------------------
// Accessors — complete-structure visibility: product surfaces list every
// canonical record with its honest status (Draft / Needs review / Not
// published badges), so the library, search, and cross-links expose the
// whole structure. Publication stays a separate status: nothing here marks
// a draft approved or published; the `published` flag keeps that meaning.
// ---------------------------------------------------------------------------

export function listPublishedPatterns(): PatternDefinition[] {
  return PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => pattern.published);
}

/** Every canonical pattern, published or not — the library/search default. */
export function listAllPatterns(): PatternDefinition[] {
  return [...PATTERN_DYNAMICS_CATALOG.patterns];
}

export function getPatternBySlug(slug: string): PatternDefinition | null {
  return PATTERN_DYNAMICS_CATALOG.patterns.find((pattern) => pattern.slug === slug) ?? null;
}

export function getPatternById(id: string): PatternDefinition | null {
  return PATTERN_DYNAMICS_CATALOG.patterns.find((pattern) => pattern.id === id) ?? null;
}

export function listPublishedBrutalGuides(): BrutalGuide[] {
  return PATTERN_DYNAMICS_CATALOG.brutalGuides.filter((guide) => guide.published);
}

export function listPublishedRecoveryGuides(): RecoveryGuide[] {
  return PATTERN_DYNAMICS_CATALOG.recoveryGuides.filter((guide) => guide.published);
}

export function getBrutalGuideById(id: string): BrutalGuide | null {
  return PATTERN_DYNAMICS_CATALOG.brutalGuides.find((guide) => guide.id === id) ?? null;
}

export function getRecoveryGuideById(id: string): RecoveryGuide | null {
  return PATTERN_DYNAMICS_CATALOG.recoveryGuides.find((guide) => guide.id === id) ?? null;
}

export function getBrutalGuideBySlug(slug: string): BrutalGuide | null {
  return PATTERN_DYNAMICS_CATALOG.brutalGuides.find((guide) => guide.slug === slug) ?? null;
}

export function getRecoveryGuideBySlug(slug: string): RecoveryGuide | null {
  return PATTERN_DYNAMICS_CATALOG.recoveryGuides.find((guide) => guide.slug === slug) ?? null;
}

/**
 * True for the SHORT architecture fixtures (`version: 'seed-N'`) that prove
 * the pairing architecture. Seeds are honest demo content, not complete
 * handbooks: every surface that names a guide's completeness must branch on
 * this, because `published` alone cannot distinguish a fixture from a
 * fully reviewed manuscript.
 */
export function isSeedFixtureGuide(guide: { version?: unknown } | null | undefined): boolean {
  return !!guide && typeof guide.version === 'string' && guide.version.startsWith('seed-');
}

export function getAnimalById(id: string): PatternAnimal | null {
  return PATTERN_DYNAMICS_CATALOG.animals.find((animal) => animal.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Published-guide resolution (pattern -> guide)
//
// `guide.patternIds[]` is the relationship source: a guide that legitimately
// names a pattern is reachable from that pattern. `pattern.brutalGuideId` /
// `pattern.recoveryGuideId` remain optional EXPLICIT editorial preferences —
// they win when they name a published guide, but a missing/unpublished pointer
// must never hide a published guide that references the pattern.
//
// Deterministic multiple-match rule (never an arbitrary pick):
//   1. the explicit pointer, when it names a PUBLISHED guide;
//   2. otherwise every published guide whose patternIds[] includes the pattern,
//      ordered by (a) primary association first — the guide names this pattern
//      as patternIds[0] — then (b) catalog declaration order (stable);
//   3. the first of that order is THE guide; the whole ordered list is
//      available through listPublished*GuidesForPattern() for shared guides.
//
// Unpublished guides are never returned: `published` is the product-visibility
// gate, so an imported draft can never reach a product surface through here.
// ---------------------------------------------------------------------------

function orderPublishedGuidesForPattern<T extends { patternIds: string[]; published: boolean }>(
  pattern: PatternDefinition,
  guides: readonly T[],
): T[] {
  return guides
    .map((guide, index) => ({ guide, index }))
    .filter((entry) => entry.guide.published && entry.guide.patternIds.includes(pattern.id))
    .sort((a, b) => {
      const aPrimary = a.guide.patternIds[0] === pattern.id ? 0 : 1;
      const bPrimary = b.guide.patternIds[0] === pattern.id ? 0 : 1;
      return aPrimary - bPrimary || a.index - b.index;
    })
    .map((entry) => entry.guide);
}

/** Every published brutal guide that names this pattern, in resolution order. */
export function listPublishedBrutalGuidesForPattern(pattern: PatternDefinition): BrutalGuide[] {
  return orderPublishedGuidesForPattern(pattern, PATTERN_DYNAMICS_CATALOG.brutalGuides);
}

/** Every published recovery guide that names this pattern, in resolution order. */
export function listPublishedRecoveryGuidesForPattern(pattern: PatternDefinition): RecoveryGuide[] {
  return orderPublishedGuidesForPattern(pattern, PATTERN_DYNAMICS_CATALOG.recoveryGuides);
}

/** Canonical pattern -> its published brutal guide, or null (never a dead link). */
export function getBrutalGuideForPattern(pattern: PatternDefinition): BrutalGuide | null {
  if (pattern.brutalGuideId) {
    const explicit = getBrutalGuideById(pattern.brutalGuideId);
    if (explicit && explicit.published) return explicit;
  }
  return listPublishedBrutalGuidesForPattern(pattern)[0] ?? null;
}

/** Canonical pattern -> its published recovery guide, or null (never a dead link). */
export function getRecoveryGuideForPattern(pattern: PatternDefinition): RecoveryGuide | null {
  if (pattern.recoveryGuideId) {
    const explicit = getRecoveryGuideById(pattern.recoveryGuideId);
    if (explicit && explicit.published) return explicit;
  }
  return listPublishedRecoveryGuidesForPattern(pattern)[0] ?? null;
}

/** Guide -> patterns (every linked record; status badges stay on the chips). */
export function getPatternsForGuide(guide: BrutalGuide | RecoveryGuide): PatternDefinition[] {
  return guide.patternIds
    .map((id) => getPatternById(id))
    .filter((pattern): pattern is PatternDefinition => Boolean(pattern));
}

/** Related patterns resolved to every linked canonical record. */
export function getRelatedPatterns(pattern: PatternDefinition): PatternDefinition[] {
  return pattern.relatedPatternIds
    .map((id) => getPatternById(id))
    .filter((related): related is PatternDefinition => Boolean(related));
}

// ---------------------------------------------------------------------------
// Library filtering
// ---------------------------------------------------------------------------

export interface PatternLibraryFilters {
  query?: string;
  family?: PatternFamilyId | 'all';
  survivalStrategy?: SurvivalStrategyId | 'all';
  attachmentContext?: AttachmentContextId | 'all';
}

export function filterPublishedPatterns(filters: PatternLibraryFilters): PatternDefinition[] {
  const query = filters.query?.trim().toLowerCase() ?? '';
  return listPublishedPatterns().filter((pattern) => {
    if (filters.family && filters.family !== 'all' && !pattern.families.includes(filters.family)) return false;
    if (filters.survivalStrategy && filters.survivalStrategy !== 'all' && !pattern.survivalStrategies.includes(filters.survivalStrategy)) return false;
    if (filters.attachmentContext && filters.attachmentContext !== 'all' && !pattern.attachmentContexts.includes(filters.attachmentContext)) return false;
    if (query) {
      const haystack = [pattern.title, pattern.shortTitle ?? '', pattern.description ?? '', ...pattern.aliases, ...pattern.families].join(' ').toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// Guided discovery (exploratory, never diagnostic)
// ---------------------------------------------------------------------------

export interface DiscoveryAnswers {
  /** How the person tends to move under threat. */
  direction: 'toward' | 'away' | 'against' | 'within' | 'varies';
  /** What the move is mostly trying to do. */
  aim: 'keep-the-peace' | 'stay-out-of-reach' | 'hold-the-line' | 'make-sense-of-it' | 'get-closer';
}

export interface DiscoverySuggestion {
  pattern: PatternDefinition;
  /** Honest framing: these are suggestions, not results. */
  reason: string;
}

/**
 * A tiny exploratory flow. Returns SUGGESTIONS with a stated reason; never a
 * diagnosis, never a score.
 */
export function suggestPatternsFromDiscovery(answers: DiscoveryAnswers): DiscoverySuggestion[] {
  const suggestions: DiscoverySuggestion[] = [];
  const patterns = listAllPatterns();
  const add = (pattern: PatternDefinition | undefined, reason: string) => {
    if (pattern && !suggestions.some((entry) => entry.pattern.id === pattern.id)) suggestions.push({ pattern, reason });
  };

  const byDirection = (direction: string) => patterns.filter((pattern) => pattern.directions.includes(direction as PatternDefinition['directions'][number]));
  const byStrategy = (strategy: SurvivalStrategyId) => patterns.filter((pattern) => pattern.survivalStrategies.includes(strategy));

  if (answers.aim === 'keep-the-peace') {
    add(getPatternById('people-pleaser'), 'You chose keeping the peace — appeasement-organized patterns may be worth a look.');
    add(getPatternById('self-abandoner'), 'Keeping the peace often travels with quietly dropping your own needs.');
  } else if (answers.aim === 'stay-out-of-reach') {
    add(getPatternById('avoider'), 'You chose staying out of reach — distance-organized patterns may be worth a look.');
    add(getPatternById('stonewaller'), 'Distance sometimes arrives as shutdown rather than avoidance.');
  } else if (answers.aim === 'hold-the-line') {
    add(getPatternById('perfectionist'), 'You chose holding the line — control-organized patterns may be worth a look.');
    add(getPatternById('emotional-flooder'), 'Holding the line under pressure can also look like flooding.');
  } else if (answers.aim === 'make-sense-of-it') {
    add(getPatternById('intellectualizer'), 'You chose making sense of it — observer-mode patterns may be worth a look.');
    add(getPatternById('chronic-comparer'), 'Making sense of where you stand can harden into constant comparison.');
  } else if (answers.aim === 'get-closer') {
    add(getPatternById('anxious-clinger'), 'You chose getting closer — pursuit-organized patterns may be worth a look.');
    add(getPatternById('fearful-avoidant'), 'Wanting closeness and bracing against it can show up together.');
  }

  if (answers.direction === 'varies') {
    for (const pattern of byStrategy('mixed')) add(pattern, 'You chose "varies" — mixed-strategy patterns may fit better than one single move.');
  } else {
    for (const pattern of byDirection(answers.direction)) add(pattern, `You chose moving ${answers.direction}.`);
  }
  return suggestions.slice(0, 5);
}

// ---------------------------------------------------------------------------
// Unified search indexing (published only; aliases + families included)
// ---------------------------------------------------------------------------

export function buildPatternDynamicsSearchIndex(): UnifiedSearchResult[] {
  const results: UnifiedSearchResult[] = [];
  for (const pattern of listAllPatterns()) {
    // §38: typed relation TARGET TITLES may also be indexed (title only —
    // never editorial notes, raw comments, or unpublished handbook prose).
    const relationTargetTitles = getRelatedPatterns(pattern).map((related) => related.title);
    results.push({
      id: `pattern-dynamics:${pattern.slug}`,
      type: 'pattern-dynamics',
      title: pattern.title,
      subtitle: pattern.description ?? 'Pattern Dynamics',
      keywords: [pattern.slug, pattern.id, ...pattern.aliases, ...pattern.families, ...pattern.themes, ...relationTargetTitles],
      destination: { tab: 'patternDynamics', id: pattern.slug },
      priority: 8,
    });
  }
  for (const guide of listPublishedBrutalGuides()) {
    results.push({
      id: `brutal-guide:${guide.slug}`,
      type: 'pattern-dynamics',
      title: `${guide.title} (Brutal Guide)`,
      subtitle: 'Satirical recognition — this is satire.',
      keywords: [guide.slug, guide.id, 'brutal guide', 'satire', ...guide.patternIds],
      destination: { tab: 'patternDynamics', id: `guide:${guide.slug}` },
      priority: 6,
    });
  }
  for (const guide of listPublishedRecoveryGuides()) {
    results.push({
      id: `recovery-guide:${guide.slug}`,
      type: 'pattern-dynamics',
      title: `${guide.title} (Recovery Guide)`,
      subtitle: guide.coreTheme,
      keywords: [guide.slug, guide.id, 'recovery guide', ...guide.patternIds],
      destination: { tab: 'patternDynamics', id: `guide:${guide.slug}` },
      priority: 7,
    });
  }
  return results;
}
