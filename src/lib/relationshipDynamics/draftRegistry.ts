// Editorial draft registry for Relationship Dynamics — DEVELOPMENT/EDITORIAL
// only, mirroring src/lib/patterns/draftRegistry.ts exactly:
//
//  - draft lookups resolve ONLY through this module; published accessors in
//    ./registry never see a draft record, so production browse/search/detail
//    cannot reach unpublished dynamics
//  - module prose is re-read from the real source files registered in
//    ./draftSources (?raw) behind a POSITIVE import.meta.env.DEV branch, so
//    Rollup tree-shakes the whole chunk out of production builds — no
//    unpublished prose, package filename, or editorial metadata reaches dist
//  - every record and module is validated on load (structure, safety override,
//    class gates, reference resolution); a failure surfaces as `error`, never
//    as silent absence
//
// Node-side tests never call the loader (Vite-only import.meta.env / ?raw);
// they validate the same sources with fs through
// tests/relationship-dynamics-import.ts.

import type { PatternContentStatus } from '../patterns/canonicalPattern';
import { PATTERN_DYNAMICS_CATALOG } from '../patterns/catalog';
import { stripModuleFrontmatter, isDynamicModuleKind } from './moduleFormat';
import type { DynamicModuleKind, RelationshipDynamicDefinition } from './types';
import { validateRelationshipDynamicRegistry } from './validation';

export interface DraftDynamicModule {
  dynamicId: string;
  kind: DynamicModuleKind;
  contentStatus: PatternContentStatus;
  /** Verbatim reader module body (frontmatter stripped, nothing rewritten). */
  body: string;
}

let cachedRecords: RelationshipDynamicDefinition[] | null = null;
let cachedModules: Map<string, DraftDynamicModule[]> | null = null;
let cachedError: string | null = null;

/**
 * Loads and validates draft dynamics in development. Production no-op
 * returning [] without touching draftSources at all (positive DEV guard —
 * see the note in ../patterns/draftRegistry: keep the `if (import.meta.env.DEV)`
 * form so Rollup proves the dynamic imports dead before resolving them).
 */
export async function loadDraftRelationshipDynamics(): Promise<{ records: RelationshipDynamicDefinition[]; error: string | null }> {
  if (import.meta.env.DEV) {
    if (cachedRecords) return { records: cachedRecords, error: null };
    if (cachedError) return { records: [], error: cachedError };
    try {
      const [recordsModule, sourcesModule] = await Promise.all([
        import('../../../content-import/relationship-dynamics/dynamic-records'),
        import('./draftSources'),
      ]);
      const records = [...recordsModule.RELATIONSHIP_DYNAMIC_DRAFT_RECORDS];
      const problems: string[] = [];

      // Record-level validation (structure, safety, references, lifecycle).
      const issues = validateRelationshipDynamicRegistry(records, {
        knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
      });
      for (const issue of issues) problems.push(`${issue.dynamicId}: [${issue.code}] ${issue.detail}`);

      // Module-level validation: frontmatter, kind, status agreement.
      const modulesByDynamic = new Map<string, DraftDynamicModule[]>();
      for (const source of sourcesModule.RELATIONSHIP_DYNAMIC_MODULE_SOURCES) {
        if (!isDynamicModuleKind(source.kind)) {
          problems.push(`${source.fileName}: unknown module kind '${source.kind}'`);
          continue;
        }
        const stripped = stripModuleFrontmatter(source.raw);
        if (!stripped) {
          problems.push(`${source.fileName}: missing/invalid frontmatter`);
          continue;
        }
        const { frontmatter, body } = stripped;
        const record = records.find((entry) => entry.id === source.dynamicId);
        if (!record) {
          problems.push(`${source.fileName}: no draft record for dynamic '${source.dynamicId}'`);
          continue;
        }
        if (frontmatter.dynamicId !== source.dynamicId || frontmatter.moduleKind !== source.kind) {
          problems.push(`${source.fileName}: frontmatter identity mismatch`);
          continue;
        }
        const declared = record.modules.find((module) => module.kind === source.kind);
        if (!declared) {
          problems.push(`${source.fileName}: module '${source.kind}' is not declared by the record`);
          continue;
        }
        if (frontmatter.contentStatus !== declared.contentStatus) {
          problems.push(`${source.fileName}: frontmatter status '${frontmatter.contentStatus}' disagrees with record status '${declared.contentStatus}'`);
          continue;
        }
        if (!body.trim()) {
          problems.push(`${source.fileName}: empty module body`);
          continue;
        }
        const list = modulesByDynamic.get(source.dynamicId) ?? [];
        list.push({ dynamicId: source.dynamicId, kind: source.kind, contentStatus: declared.contentStatus, body });
        modulesByDynamic.set(source.dynamicId, list);
      }

      // Every declared module must have a registered source.
      for (const record of records) {
        const loaded = modulesByDynamic.get(record.id) ?? [];
        for (const module of record.modules) {
          if (!loaded.some((entry) => entry.kind === module.kind)) {
            problems.push(`${record.id}: declared module '${module.kind}' has no registered source file`);
          }
        }
      }

      if (problems.length > 0) {
        cachedError = problems.join(' | ');
        return { records: [], error: cachedError };
      }
      cachedRecords = records;
      cachedModules = modulesByDynamic;
      return { records, error: null };
    } catch (error) {
      cachedError = error instanceof Error ? error.message : String(error);
      return { records: [], error: cachedError };
    }
  }
  return { records: [], error: null };
}

/** Draft records loaded so far (empty in production by construction). */
export function listDraftRelationshipDynamics(): RelationshipDynamicDefinition[] {
  return cachedRecords ?? [];
}

/** Last load failure detail, or null. Surfaces a clean editorial error. */
export function getDraftRelationshipDynamicError(): string | null {
  return cachedError;
}

/** Draft record lookup by id or slug (editorial/dev surfaces only). */
export function getDraftRelationshipDynamic(idOrSlug: string): RelationshipDynamicDefinition | null {
  return (cachedRecords ?? []).find((record) => record.id === idOrSlug || record.slug === idOrSlug) ?? null;
}

/** All loaded module bodies for one dynamic, in declared module order. */
export function getDraftRelationshipDynamicModules(dynamicId: string): DraftDynamicModule[] {
  const record = getDraftRelationshipDynamic(dynamicId);
  const loaded = cachedModules?.get(record?.id ?? dynamicId) ?? [];
  if (!record) return loaded;
  return record.modules
    .map((module) => loaded.find((entry) => entry.kind === module.kind))
    .filter((entry): entry is DraftDynamicModule => Boolean(entry));
}

/** One module body (editorial/dev detail views). */
export function getDraftRelationshipDynamicModule(dynamicId: string, kind: DynamicModuleKind): DraftDynamicModule | null {
  return getDraftRelationshipDynamicModules(dynamicId).find((entry) => entry.kind === kind) ?? null;
}

/** Test/dev reset for the module-level caches. */
export function resetDraftRelationshipDynamicCacheForTests(): void {
  cachedRecords = null;
  cachedModules = null;
  cachedError = null;
}
