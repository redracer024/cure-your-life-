// Editorial draft registry — DEVELOPMENT/EDITORIAL side only.
//
// The shipped catalog (./catalog) is the published-facing runtime record set.
// Imported handbooks are NOT part of it: they are parsed from the real source
// files in content-import/pattern-handbooks/ and stay draft + not-published by
// construction. This module gives reviewers a safe, explicit path to those
// draft records:
//
//  - draft lookups resolve ONLY through this module (never through the
//    published accessors), so production browse/search cannot reach a draft
//  - records are re-parsed from source (never hand-copied), so the source file
//    stays the single editorial source of truth
//  - the parser enforces draft + editorialReviewRequired + not-published; an
//    import that claims otherwise is rejected
//  - draft SOURCE TEXT lives behind the DEV-guarded dynamic import of
//    ./draftSources, so unpublished prose never enters the production bundle
//
// Editorial stage (draft → needs-review → approved → …) is intentionally NOT
// parsed from the .md frontmatter: the source files stay at import defaults
// and promotion state lives in the editorial ledger
// (content-import/pattern-handbooks/editorial-status.json, see
// ./editorialPromotion). The preview overlay adds the stage badge.

import type { BrutalGuide, PatternDefinition, RecoveryGuide } from './canonicalPattern';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getBrutalGuideForPattern, getRecoveryGuideForPattern } from './catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from './handbookImport';
import { EDITORIAL_STAGE_LABELS, editorialStageOf, type EditorialStatusLedger } from './editorialPromotion';

function importContext(): HandbookImportContext {
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
    existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
  };
}

let cachedRecords: ParsedHandbookRecord[] | null = null;
let cachedRecordsError: string | null = null;

/**
 * Parse-once, memoized import of every registered real handbook source.
 * Synchronous; returns whatever is loaded — call loadDraftHandbookRecords()
 * first (the React hook does).
 */
export function listDraftHandbookRecords(): ParsedHandbookRecord[] {
  return cachedRecords ?? [];
}

/** Last load failure detail, or null. Surfaces a clean editorial error. */
export function getDraftLoadError(): string | null {
  return cachedRecordsError;
}

/**
 * Loads and parses draft sources in development. Production no-op returning
 * [] without touching draftSources at all. A source that fails to parse
 * surfaces as loadError — never as silent absence.
 *
 * NOTE: the guard is the POSITIVE `if (import.meta.env.DEV)` form. Vite
 * replaces DEV with `false` in production builds and Rollup tree-shakes the
 * whole dead branch — including the dynamic import — BEFORE resolving it.
 * A negated `if (!DEV) return ...` early-return does NOT get that treatment
 * (statements after a folded `if (true)` are not proven dead), so keep the
 * positive form.
 */
export async function loadDraftHandbookRecords(): Promise<{ records: ParsedHandbookRecord[]; error: string | null }> {
  if (import.meta.env.DEV) {
    if (cachedRecords) return { records: cachedRecords, error: null };
    if (cachedRecordsError) return { records: [], error: cachedRecordsError };
    try {
      const { RAW_HANDBOOK_SOURCES } = await import('./draftSources');
      const context = importContext();
      const records: ParsedHandbookRecord[] = [];
      const problems: string[] = [];
      for (const { fileName, raw } of RAW_HANDBOOK_SOURCES) {
        const result = parseHandbookFile(fileName, raw, context);
        if (result.status === 'valid' && result.record) records.push(result.record);
        else problems.push(`${fileName}: ${result.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; ')}`);
      }
      if (problems.length > 0) {
        cachedRecordsError = problems.join(' | ');
        return { records: [], error: cachedRecordsError };
      }
      cachedRecords = records;
      return { records, error: null };
    } catch (error) {
      cachedRecordsError = error instanceof Error ? error.message : String(error);
      return { records: [], error: cachedRecordsError };
    }
  }
  return { records: [], error: null };
}

/** Test/dev reset for the module-level cache. */
export function resetDraftHandbookCacheForTests(): void {
  cachedRecords = null;
  cachedRecordsError = null;
}

/** Draft Brutal Guide lookup — draft records only, by slug. */
export function getDraftBrutalGuideBySlug(slug: string): BrutalGuide | null {
  const record = listDraftHandbookRecords().find((entry) => entry.contentType === 'brutal-guide' && entry.guide.slug === slug);
  if (!record || !('disclaimer' in record.guide) || record.guide.published) return null;
  return record.guide;
}

/** Draft Brutal Guide for a canonical pattern id (preview pairing lookup). */
export function getDraftBrutalGuideForPattern(patternId: string): BrutalGuide | null {
  const record = listDraftHandbookRecords().find((entry) => entry.contentType === 'brutal-guide' && entry.guide.published === false && entry.guide.patternIds.includes(patternId));
  if (!record || !('disclaimer' in record.guide)) return null;
  return record.guide;
}

/** Draft Recovery Guide lookup — draft records only, by slug. */
export function getDraftRecoveryGuideBySlug(slug: string): RecoveryGuide | null {
  const record = listDraftHandbookRecords().find((entry) => entry.contentType === 'recovery-guide' && entry.guide.slug === slug);
  if (!record || !('coreTheme' in record.guide) || record.guide.published) return null;
  return record.guide;
}

/** Draft Recovery Guide for a canonical pattern id (preview pairing lookup). */
export function getDraftRecoveryGuideForPattern(patternId: string): RecoveryGuide | null {
  const record = listDraftHandbookRecords().find((entry) => entry.contentType === 'recovery-guide' && entry.guide.published === false && entry.guide.patternIds.includes(patternId));
  if (!record || !('coreTheme' in record.guide)) return null;
  return record.guide;
}

// ---------------------------------------------------------------------------
// Handbook availability — what a library card can honestly promise
// ---------------------------------------------------------------------------

/**
 * Which handbook manuscripts exist for a canonical pattern, split by whether
 * the runtime catalog already publishes them.
 *
 * `draft` can only be non-empty in development: the draft registry is
 * populated exclusively by the DEV-guarded loader, so a production build
 * reports published guides or nothing at all. Callers use this to show that a
 * pattern HAS a handbook pair instead of leaving the imported work invisible
 * until you happen to open the page.
 */
export interface HandbookAvailability {
  published: { brutal: boolean; recovery: boolean };
  draft: { brutal: boolean; recovery: boolean };
}

export function handbookAvailabilityForPattern(pattern: PatternDefinition): HandbookAvailability {
  return {
    published: {
      brutal: getBrutalGuideForPattern(pattern) !== null,
      recovery: getRecoveryGuideForPattern(pattern) !== null,
    },
    draft: {
      brutal: getDraftBrutalGuideForPattern(pattern.id) !== null,
      recovery: getDraftRecoveryGuideForPattern(pattern.id) !== null,
    },
  };
}

/**
 * One honest sentence for a card, or null when there is no handbook to point
 * at (never a placeholder that implies content exists). Counts are resolved
 * from the availability record, so a "pair" is only claimed when both halves
 * exist.
 */
export function handbookAvailabilityLabel(availability: HandbookAvailability): string | null {
  const publishedCount = Number(availability.published.brutal) + Number(availability.published.recovery);
  if (publishedCount === 2) return 'Satirical + Recovery handbooks';
  if (publishedCount === 1) return availability.published.brutal ? 'Satirical handbook' : 'Recovery handbook';
  const draftCount = Number(availability.draft.brutal) + Number(availability.draft.recovery);
  if (draftCount === 0) return null;
  // Development visibility: the manuscripts exist and their state is stated
  // plainly rather than hidden, because a reader in DEV can open them.
  if (draftCount === 2) return 'Satirical + Recovery handbooks · draft';
  return availability.draft.brutal ? 'Satirical handbook · draft' : 'Recovery handbook · draft';
}

/** Draft editorial records for the development preview section. */
export interface EditorialDraftSummary {
  kind: 'pattern' | 'brutal-guide' | 'recovery-guide';
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  contentStatus: string;
  /** Human-readable stage label (Draft / Needs review / Approved / ...). */
  stageLabel: string;
  editorialReviewRequired: boolean;
  published: boolean;
  sourceFile?: string;
  sectionCount?: number;
}

/** Unpublished canonical patterns (registered editorial drafts). */
export function listDraftPatterns(): PatternDefinition[] {
  return PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => !pattern.published);
}

/**
 * Everything a reviewer can preview in development, in one list. The
 * editorial stage comes from the ledger (default draft for unpromoted
 * sources); pattern entries carry the canonical record's own status.
 */
export function listEditorialDrafts(ledger: EditorialStatusLedger): EditorialDraftSummary[] {
  const drafts: EditorialDraftSummary[] = listDraftPatterns().map((pattern) => ({
    kind: 'pattern',
    id: pattern.id,
    slug: pattern.slug,
    title: pattern.title,
    subtitle: pattern.description,
    contentStatus: pattern.status,
    stageLabel: EDITORIAL_STAGE_LABELS[pattern.status] ?? pattern.status,
    editorialReviewRequired: pattern.editorialReviewRequired === true,
    published: pattern.published,
  }));
  for (const record of listDraftHandbookRecords()) {
    const stage = editorialStageOf(ledger, record.guide.id);
    drafts.push({
      kind: record.contentType,
      id: record.guide.id,
      slug: record.guide.slug,
      title: record.guide.title,
      subtitle: record.guide.subtitle,
      contentStatus: stage,
      stageLabel: EDITORIAL_STAGE_LABELS[stage] ?? stage,
      editorialReviewRequired: record.guide.editorialReviewRequired === true,
      published: record.guide.published,
      sourceFile: record.sourceFile,
      sectionCount: record.guide.sections.length,
    });
  }
  return drafts;
}
