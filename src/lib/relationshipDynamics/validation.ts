// Relationship Dynamic validation — cross-record rules (brief §42).
//
// Structural per-record shape lives in ./types (validateRelationshipDynamicStructure)
// and safety rules in ./safetyRules. This module adds:
//   - uniqueness (id, slug)
//   - namespace disjointness from person-pattern / practice ids
//   - typed reference resolution (person patterns, dynamics, practices, tools)
//   - module lifecycle validity (PatternContentStatus vocabulary)
//   - publication rules (all required modules approved before published)
//   - prohibited clinical/scoring claim scan (reuses the Genre 1–9 scanner)
//
// Validation never mutates records and never rewrites prose.

import { KNOWN_PRACTICE_IDS, getPatternById } from '../patterns/catalog';
import { scanTextForProhibitedClaims } from '../patterns/contentIntegrity';
import { PATTERN_CONTENT_STATUSES, type PatternContentStatus } from '../patterns/canonicalPattern';
import { validateDynamicSafety } from './safetyRules';
import {
  DYNAMIC_MODULE_KINDS,
  REQUIRED_DYNAMIC_MODULES,
  validateRelationshipDynamicStructure,
  type DynamicModuleKind,
  type RelationshipDynamicDefinition,
} from './types';

export interface DynamicValidationContext {
  /** Every id allowed for relatedPersonPatternIds (canonical catalog ids). */
  knownPatternIds: ReadonlySet<string>;
  /** Every dynamic id in the registry under validation (for cross-references). */
  knownDynamicIds: ReadonlySet<string>;
  /** Known tool ids (Relationship Lab surfaces etc.); empty set allowed. */
  knownToolIds?: ReadonlySet<string>;
}

export interface DynamicValidationIssue {
  dynamicId: string;
  code: string;
  detail: string;
}

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isKnownModuleStatus(value: unknown): value is PatternContentStatus {
  return typeof value === 'string' && (PATTERN_CONTENT_STATUSES as readonly string[]).includes(value);
}

/** Validate a single dynamic record against its class rules and references. */
export function validateRelationshipDynamic(
  record: RelationshipDynamicDefinition,
  context: DynamicValidationContext,
): DynamicValidationIssue[] {
  const issues: DynamicValidationIssue[] = [];
  const push = (code: string, detail: string) => issues.push({ dynamicId: record.id, code, detail });

  for (const issue of validateRelationshipDynamicStructure(record)) push('structure', issue);
  for (const issue of validateDynamicSafety(record)) push('safety', issue);

  // Module lifecycle validity.
  for (const module of record.modules) {
    if (!isKnownModuleStatus(module.contentStatus)) {
      push('module-lifecycle', `module '${module.kind}' has unknown contentStatus '${String(module.contentStatus)}'`);
    }
    if (module.contentStatus === 'published' && !record.published) {
      push('module-lifecycle', `module '${module.kind}' is published while the dynamic itself is unpublished`);
    }
  }
  const publishedKinds = record.modules.filter((m) => m.contentStatus === 'published').map((m) => m.kind);
  if (record.published) {
    const missing = REQUIRED_DYNAMIC_MODULES[record.contentClass].filter(
      (kind) => !record.modules.some((module) => module.kind === kind && module.contentStatus === 'approved'),
    );
    if (missing.length > 0) {
      push('published-rules', `published record has unapproved required modules: ${missing.join(', ')} (pair rule does NOT apply — module completeness does)`);
    }
    if (record.status !== 'published') push('published-rules', `published record must carry status 'published', got '${record.status}'`);
    if (record.editorialReviewRequired) push('published-rules', 'a published record cannot still require editorial review');
  } else {
    if (publishedKinds.length > 0) push('published-rules', `unpublished record has published modules: ${publishedKinds.join(', ')}`);
    if (record.status === 'published') push('published-rules', 'unpublished record must not carry status published');
  }

  // Typed reference resolution.
  for (const patternId of record.relatedPersonPatternIds) {
    if (!KEBAB_RE.test(patternId)) push('reference', `relatedPersonPatternIds entry '${patternId}' is not kebab-case`);
    if (!context.knownPatternIds.has(patternId)) push('reference', `relatedPersonPatternIds entry '${patternId}' does not resolve to a canonical person pattern`);
  }
  for (const dynamicId of record.relatedDynamicIds) {
    if (!context.knownDynamicIds.has(dynamicId)) push('reference', `relatedDynamicIds entry '${dynamicId}' does not resolve to a relationship dynamic`);
    if (dynamicId === record.id) push('reference', 'a dynamic must not reference itself');
  }
  for (const practiceId of record.relatedPracticeIds) {
    if (!KNOWN_PRACTICE_IDS.has(practiceId)) push('reference', `relatedPracticeIds entry '${practiceId}' does not resolve to a published practice`);
  }
  for (const toolId of record.relatedToolIds) {
    if (context.knownToolIds && !context.knownToolIds.has(toolId)) push('reference', `relatedToolIds entry '${toolId}' does not resolve to a known tool`);
  }

  // Namespace safety: dynamic ids are never person-pattern ids.
  if (getPatternById(record.id)) push('namespace', `dynamic id '${record.id}' collides with a person-pattern canonical id`);

  // Prohibited clinical/scoring claims (shared Genre 1–9 scanner).
  const prose = [
    record.summary,
    record.teachingCenter,
    record.provenanceNote,
    ...(record.contextNotes ?? []),
    ...(record.safetyNotes ?? []),
    ...(record.notAutomatically ?? []),
    ...(record.reflectionPrompts ?? []),
    ...(record.repairPrinciples ?? []),
    record.asymmetryNote ?? '',
  ].join('\n');
  for (const hit of scanTextForProhibitedClaims(prose)) {
    push('prohibited-claim', `"${hit.phrase}" near: ${hit.excerpt.slice(0, 80)}`);
  }

  return issues;
}

/** Validate a whole registry: uniqueness + every record's rules. */
export function validateRelationshipDynamicRegistry(
  records: readonly RelationshipDynamicDefinition[],
  context: Omit<DynamicValidationContext, 'knownDynamicIds'>,
): DynamicValidationIssue[] {
  const issues: DynamicValidationIssue[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const knownDynamicIds = new Set(records.map((record) => record.id));
  const fullContext: DynamicValidationContext = { ...context, knownDynamicIds };

  for (const record of records) {
    if (ids.has(record.id)) issues.push({ dynamicId: record.id, code: 'duplicate-id', detail: `duplicate dynamic id '${record.id}'` });
    ids.add(record.id);
    if (slugs.has(record.slug)) issues.push({ dynamicId: record.id, code: 'duplicate-slug', detail: `duplicate dynamic slug '${record.slug}'` });
    slugs.add(record.slug);
    issues.push(...validateRelationshipDynamic(record, fullContext));
  }

  // Id disjointness from person-pattern canonicals (model Part I rule 6).
  for (const record of records) {
    if (context.knownPatternIds.has(record.id)) {
      issues.push({ dynamicId: record.id, code: 'namespace', detail: `dynamic id '${record.id}' collides with a person-pattern canonical id` });
    }
  }
  return issues;
}

/** Convenience: module kinds present, in package order. */
export function moduleKinds(record: RelationshipDynamicDefinition): DynamicModuleKind[] {
  return record.modules.map((module) => module.kind).filter((kind): kind is DynamicModuleKind => (DYNAMIC_MODULE_KINDS as readonly string[]).includes(kind));
}
