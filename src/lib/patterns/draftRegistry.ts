// Draft handbook registry — readability and approval are separate statuses.
//
// The shipped catalog (./catalog) is the published runtime record set.
// Imported handbooks are NOT part of it: they are parsed from the real source
// files in content-import/pattern-handbooks/ and stay draft + not-published by
// construction. This module is the single path to those records, in EVERY
// build:
//
//  - draft lookups resolve ONLY through this module, so `published: true`
//    keeps exactly one meaning (structural approval/publication) even though
//    the prose itself is readable everywhere
//  - records are re-parsed from source (never hand-copied), so the source file
//    stays the single editorial source of truth
//  - the parser enforces draft + editorialReviewRequired + not-published; an
//    import that claims otherwise is rejected
//  - draft SOURCE TEXT lives behind a dynamic import of ./draftSources, so
//    the prose is a lazily-fetched chunk, never part of the initial bundle
//
// Readability ≠ approval. A draft manuscript is available through the normal
// library and pattern pages in development AND production, and every surface
// states its real editorial stage (Draft / Needs review / Approved) plus
// "Not published". Opening a draft never marks it approved or published.
//
// Protected material is separate from prose: review notes, reviewer identity,
// credentials, and user journal data never live in this module or its ledger
// projection (vite.config.ts ships guide stages only to production).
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
import { isSupersededEdition, primaryHandbookEdition } from './handbookEditions';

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
let inFlight: Promise<{ records: ParsedHandbookRecord[]; error: string | null }> | null = null;
/** guideId → stage label from the editorial ledger projection. */
let cachedStageLabels: Record<string, string> = {};

/**
 * The ledger stage of a readable draft, or null when this runtime has no
 * ledger. Callers use it so an imported manuscript is named by its real stage
 * (Approved / Needs review / Draft) rather than its import default. The
 * production projection carries stages only — no reviewers, history, or notes.
 */
export function draftStageLabelFor(guideId: string): string | null {
  return cachedStageLabels[guideId] ?? null;
}

async function loadStageLabels(): Promise<void> {
  try {
    const ledgerModule = await import('virtual:editorial-ledger');
    const ledger = ledgerModule.default as EditorialStatusLedger;
    const labels: Record<string, string> = {};
    for (const entry of ledger.entries ?? []) {
      const stage = editorialStageOf(ledger, entry.guideId);
      labels[entry.guideId] = EDITORIAL_STAGE_LABELS[stage] ?? entry.stage;
    }
    cachedStageLabels = labels;
  } catch {
    // No ledger in this runtime (Node tests, non-Vite host): labels fall back
    // to the import default, prose stays readable.
    cachedStageLabels = {};
  }
}

/**
 * Parse-once, memoized import of every registered real handbook source.
 * Synchronous; returns whatever is loaded — call ensureDraftHandbookRecords()
 * (or the React hook) first.
 */
export function listDraftHandbookRecords(): ParsedHandbookRecord[] {
  return cachedRecords ?? [];
}

/** Last load failure detail, or null. Surfaces a clean editorial error. */
export function getDraftLoadError(): string | null {
  return cachedRecordsError;
}

/**
 * Loads and parses every registered draft source, in every build. A source
 * that fails to parse surfaces as `error` — never as silent absence, so a
 * reader can distinguish "no material yet" from "the material failed to
 * load".
 *
 * The import stays DYNAMIC: the prose is a separate, lazily fetched chunk, so
 * adding the manuscript library never inflates the initial payload.
 */
export async function loadDraftHandbookRecords(): Promise<{ records: ParsedHandbookRecord[]; error: string | null }> {
  if (cachedRecords) return { records: cachedRecords, error: null };
  if (cachedRecordsError) return { records: [], error: cachedRecordsError };
  try {
    await loadStageLabels();
    const { RAW_HANDBOOK_SOURCES } = await import('./draftSources');
    const context = importContext();
    const records: ParsedHandbookRecord[] = [];
    const problems: string[] = [];
    // guide id → source file that won. A guide id resolves to exactly one
    // edition (see ./handbookEditions); a second manuscript for the same id is
    // either a declared earlier edition (skipped) or a collision (an error).
    const servedGuideIds = new Map<string, string>();
    for (const { fileName, raw } of RAW_HANDBOOK_SOURCES) {
      const result = parseHandbookFile(fileName, raw, context);
      if (result.status !== 'valid' || !result.record) {
        problems.push(`${fileName}: ${result.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; ')}`);
        continue;
      }
      const record = result.record;
      const guideId = record.guide.id;
      if (isSupersededEdition(guideId, record.sourceFile)) {
        // A declared earlier edition: kept in the repository as editorial
        // history, never served under the shared guide id. Silence is correct —
        // the resolution states which edition is current.
        continue;
      }
      const primary = primaryHandbookEdition(guideId);
      if (primary && record.sourceFile !== primary.sourceFile) {
        problems.push(
          `${fileName}: edition-mismatch: ${guideId} resolves to ${primary.sourceFile}, not ${record.sourceFile}`,
        );
        continue;
      }
      const alreadyServed = servedGuideIds.get(guideId);
      if (alreadyServed) {
        problems.push(
          `${fileName}: duplicate-guide-id: ${guideId} is already served from ${alreadyServed}; declare the editions in handbookEditions.ts`,
        );
        continue;
      }
      servedGuideIds.set(guideId, record.sourceFile);
      records.push(record);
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

/**
 * One shared load per page: concurrent callers (pattern page + reader + book
 * view) await the same parse instead of repeating it. Synchronous lookups
 * become reliable once this resolves.
 */
export function ensureDraftHandbookRecords(): Promise<{ records: ParsedHandbookRecord[]; error: string | null }> {
  if (cachedRecords) return Promise.resolve({ records: cachedRecords, error: null });
  if (cachedRecordsError) return Promise.resolve({ records: [], error: cachedRecordsError });
  if (!inFlight) {
    inFlight = loadDraftHandbookRecords().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

/** Test/dev reset for the module-level cache. */
export function resetDraftHandbookCacheForTests(): void {
  cachedRecords = null;
  cachedRecordsError = null;
  inFlight = null;
  cachedStageLabels = {};
}

/**
 * Test-only seed for the parsed cache. Node test runtimes cannot resolve
 * Vite's raw-markdown imports, so suites parse the registered sources
 * through the same importer and hand the result to the registry. Never used by
 * app code.
 */
export function setDraftHandbookRecordsForTests(
  records: ParsedHandbookRecord[],
  error: string | null = null,
): void {
  cachedRecords = error ? null : records;
  cachedRecordsError = error;
  inFlight = null;
}

/**
 * Test-only seed for the ledger projection. Node test runtimes cannot resolve
 * the Vite virtual ledger module, so suites hand the stage labels in directly
 * to prove the interface names a promoted manuscript by its real stage.
 */
export function setDraftStageLabelsForTests(labels: Record<string, string>): void {
  cachedStageLabels = { ...labels };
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
 * the runtime catalog already publishes them. Both halves are meaningful in
 * every build: `draft` names a readable, unpublished manuscript — its
 * editorial stage is stated separately, never used to hide it.
 */
export interface HandbookAvailability {
  published: { brutal: boolean; recovery: boolean };
  draft: { brutal: boolean; recovery: boolean };
}

/** The draft guide ids attached to a pattern, so a card can label each half
 * with its real editorial stage instead of a generic "draft". */
export function draftGuideIdsForPattern(patternId: string): { brutal: string | null; recovery: string | null } {
  return {
    brutal: getDraftBrutalGuideForPattern(patternId)?.id ?? null,
    recovery: getDraftRecoveryGuideForPattern(patternId)?.id ?? null,
  };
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
 * exist. The optional stage labels (resolved from the ledger) are appended
 * so a readable draft is named as the draft it is.
 */
export function handbookAvailabilityLabel(
  availability: HandbookAvailability,
  stages: { brutal?: string | null; recovery?: string | null } = {},
): string | null {
  const publishedCount = Number(availability.published.brutal) + Number(availability.published.recovery);
  if (publishedCount === 2) return 'Satirical + Recovery handbooks';
  if (publishedCount === 1) return availability.published.brutal ? 'Satirical handbook' : 'Recovery handbook';
  const draftCount = Number(availability.draft.brutal) + Number(availability.draft.recovery);
  if (draftCount === 0) return null;
  const stageOf = (mode: 'brutal' | 'recovery') => {
    const label = availability.draft[mode] ? stages[mode] : null;
    return label ? ` · ${label.toLowerCase()}` : ' · draft';
  };
  if (draftCount === 2) {
    const brutal = stageOf('brutal');
    const recovery = stageOf('recovery');
    return brutal === recovery
      ? `Satirical + Recovery handbooks${brutal}`
      : `Satirical handbook${brutal} · Recovery handbook${recovery}`;
  }
  return availability.draft.brutal ? `Satirical handbook${stageOf('brutal')}` : `Recovery handbook${stageOf('recovery')}`;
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
