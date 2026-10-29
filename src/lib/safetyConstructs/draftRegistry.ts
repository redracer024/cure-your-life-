// Editorial draft registry for Safety Constructs — DEVELOPMENT/EDITORIAL
// only, mirroring src/lib/patterns/draftRegistry.ts and
// src/lib/relationshipDynamics/draftRegistry.ts exactly:
//
//  - draft lookups resolve ONLY through this module; published accessors in
//    ./registry never see a draft record, so production browse/search/detail
//    cannot reach an unpublished construct
//  - manuscript prose is re-read from the real source files registered in
//    ./draftSources (?raw) behind a POSITIVE import.meta.env.DEV branch, so
//    Rollup tree-shakes the whole chunk out of production builds — no
//    unpublished manuscript prose, package filename, or editorial metadata
//    reaches dist (brief §30/§71)
//  - every record and manuscript is validated on load (structure, reference
//    resolution, lifecycle, frontmatter agreement); a failure surfaces as
//    `error`, never as silent absence
//
// Node-side tests never call the loader (Vite-only import.meta.env / ?raw);
// they validate the same sources with fs through
// tests/safety-construct-import.ts.

import { PATTERN_DYNAMICS_CATALOG } from '../patterns/catalog';
import { RELATIONSHIP_DYNAMICS } from '../relationshipDynamics/registry';
import { stripGuideFrontmatter, isSafetyGuideKindString } from './guideFormat';
import type { SafetyConstructDefinition, SafetyGuideKind } from './types';
import { validateSafetyConstructRegistry } from './validation';

export interface DraftSafetyGuide {
  constructId: string;
  guideType: SafetyGuideKind;
  contentStatus: string;
  /** Verbatim manuscript body (frontmatter stripped, nothing rewritten). */
  body: string;
}

let cachedRecords: SafetyConstructDefinition[] | null = null;
let cachedGuides: Map<string, DraftSafetyGuide[]> | null = null;
let cachedError: string | null = null;

/**
 * Loads and validates draft safety constructs in development. Production
 * no-op returning [] without touching draftSources at all (positive DEV
 * guard — keep the `if (import.meta.env.DEV)` form so Rollup proves the
 * dynamic imports dead before resolving them).
 */
export async function loadDraftSafetyConstructs(): Promise<{ records: SafetyConstructDefinition[]; error: string | null }> {
  if (import.meta.env.DEV) {
    if (cachedRecords) return { records: cachedRecords, error: null };
    if (cachedError) return { records: [], error: cachedError };
    try {
      const [recordsModule, sourcesModule] = await Promise.all([
        import('../../../content-import/safety-constructs/safety-construct-records'),
        import('./draftSources'),
      ]);
      const records = [...recordsModule.SAFETY_CONSTRUCT_DRAFT_RECORDS];
      const problems: string[] = [];

      // Record-level validation (structure, responsibility, references, lifecycle).
      const issues = validateSafetyConstructRegistry(records, {
        knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
        knownDynamicIds: new Set(RELATIONSHIP_DYNAMICS.map((record) => record.id)),
      });
      for (const issue of issues) problems.push(`${issue.constructId}: [${issue.code}] ${issue.detail}`);

      // Manuscript-level validation: frontmatter, kind, status agreement.
      const guidesByConstruct = new Map<string, DraftSafetyGuide[]>();
      for (const source of sourcesModule.SAFETY_CONSTRUCT_GUIDE_SOURCES) {
        if (!isSafetyGuideKindString(source.guideType)) {
          problems.push(`${source.fileName}: unknown guide kind '${source.guideType}'`);
          continue;
        }
        const stripped = stripGuideFrontmatter(source.raw);
        if (!stripped) {
          problems.push(`${source.fileName}: missing/invalid frontmatter`);
          continue;
        }
        const { frontmatter, body } = stripped;
        const record = records.find((entry) => entry.id === source.constructId);
        if (!record) {
          problems.push(`${source.fileName}: no draft record for construct '${source.constructId}'`);
          continue;
        }
        if (frontmatter.constructId !== source.constructId || frontmatter.guideType !== source.guideType) {
          problems.push(`${source.fileName}: frontmatter identity mismatch`);
          continue;
        }
        const declared = record.guides.find((guide) => guide.guideType === source.guideType);
        if (!declared) {
          problems.push(`${source.fileName}: guide '${source.guideType}' is not declared by the record`);
          continue;
        }
        if (frontmatter.contentStatus !== declared.contentStatus) {
          problems.push(`${source.fileName}: frontmatter status '${frontmatter.contentStatus}' disagrees with record status '${declared.contentStatus}'`);
          continue;
        }
        if (!body.trim()) {
          problems.push(`${source.fileName}: empty guide body`);
          continue;
        }
        const list = guidesByConstruct.get(source.constructId) ?? [];
        list.push({ constructId: source.constructId, guideType: source.guideType, contentStatus: declared.contentStatus, body });
        guidesByConstruct.set(source.constructId, list);
      }

      // Every declared guide must have a registered source file.
      for (const record of records) {
        const loaded = guidesByConstruct.get(record.id) ?? [];
        for (const guide of record.guides) {
          if (!loaded.some((entry) => entry.guideType === guide.guideType)) {
            problems.push(`${record.id}: declared guide '${guide.guideType}' has no registered source file`);
          }
        }
      }

      if (problems.length > 0) {
        cachedError = problems.join(' | ');
        return { records: [], error: cachedError };
      }
      cachedRecords = records;
      cachedGuides = guidesByConstruct;
      return { records, error: null };
    } catch (error) {
      cachedError = error instanceof Error ? error.message : String(error);
      return { records: [], error: cachedError };
    }
  }
  return { records: [], error: null };
}

/** Draft records loaded so far (empty in production by construction). */
export function listDraftSafetyConstructs(): SafetyConstructDefinition[] {
  return cachedRecords ?? [];
}

/** Last load failure detail, or null. Surfaces a clean editorial error. */
export function getDraftSafetyConstructError(): string | null {
  return cachedError;
}

/** Draft record lookup by id or slug (editorial/dev surfaces only). */
export function getDraftSafetyConstruct(idOrSlug: string): SafetyConstructDefinition | null {
  return (cachedRecords ?? []).find((record) => record.id === idOrSlug || record.slug === idOrSlug) ?? null;
}

/** All loaded guide bodies for one construct, in declared guide order. */
export function getDraftSafetyGuides(constructId: string): DraftSafetyGuide[] {
  const record = getDraftSafetyConstruct(constructId);
  const loaded = cachedGuides?.get(record?.id ?? constructId) ?? [];
  if (!record) return loaded;
  return record.guides
    .map((guide) => loaded.find((entry) => entry.guideType === guide.guideType))
    .filter((entry): entry is DraftSafetyGuide => Boolean(entry));
}

/** One guide body (editorial/dev detail views). */
export function getDraftSafetyGuide(constructId: string, guideType: SafetyGuideKind): DraftSafetyGuide | null {
  return getDraftSafetyGuides(constructId).find((entry) => entry.guideType === guideType) ?? null;
}

/** Test/dev reset for the module-level caches. */
export function resetDraftSafetyConstructCacheForTests(): void {
  cachedRecords = null;
  cachedGuides = null;
  cachedError = null;
}
