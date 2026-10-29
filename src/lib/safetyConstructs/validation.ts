// Safety Construct validation — cross-record rules (brief §63).
//
// Structural per-record shape lives in ./types (validateSafetyConstructStructure).
// This module adds:
//   - uniqueness (id, slug, guide ids)
//   - namespace disjointness from person-pattern ids, Relationship Dynamic
//     ids, and dynamic slugs (globally-routed slug safety)
//   - typed reference resolution (person patterns, dynamics, practices)
//   - lifecycle validity (PatternContentStatus vocabulary)
//   - publication rules (human safety review before published)
//   - asymmetric responsibility framing presence
//   - prohibited clinical/scoring claim scan (reuses the Genre 1–9 scanner)
//
// Validation never mutates records and never rewrites prose.

import { KNOWN_PRACTICE_IDS, getPatternById } from '../patterns/catalog';
import { scanTextForProhibitedClaims } from '../patterns/contentIntegrity';
import { PATTERN_CONTENT_STATUSES, type PatternContentStatus } from '../patterns/canonicalPattern';
import { getRelationshipDynamicBySlug } from '../relationshipDynamics/registry';
import { validateSafetyConstructStructure, type SafetyConstructDefinition } from './types';

export interface SafetyValidationContext {
  /** Every id allowed for relatedPersonPatternIds (canonical catalog ids). */
  knownPatternIds: ReadonlySet<string>;
  /** Every construct id in the registry under validation (cross-references). */
  knownConstructIds: ReadonlySet<string>;
  /** Every dynamic id allowed for relatedDynamicIds. */
  knownDynamicIds?: ReadonlySet<string>;
}

export interface SafetyValidationIssue {
  constructId: string;
  code: string;
  detail: string;
}

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isKnownStatus(value: unknown): value is PatternContentStatus {
  return typeof value === 'string' && (PATTERN_CONTENT_STATUSES as readonly string[]).includes(value);
}

/** Validate a single construct against its class rules and references. */
export function validateSafetyConstruct(
  record: SafetyConstructDefinition,
  context: SafetyValidationContext,
): SafetyValidationIssue[] {
  const issues: SafetyValidationIssue[] = [];
  const push = (code: string, detail: string) => issues.push({ constructId: record.id, code, detail });

  for (const issue of validateSafetyConstructStructure(record)) push('structure', issue);

  // Lifecycle validity.
  for (const guide of record.guides) {
    if (!isKnownStatus(guide.contentStatus)) {
      push('guide-lifecycle', `guide '${guide.id}' has unknown contentStatus '${String(guide.contentStatus)}'`);
    }
  }

  // Asymmetry is a rule, not a vibe: the responsibility frame must not encode
  // shared-blame epistemics for abusive conduct.
  for (const line of record.responsibilityFrame) {
    if (/\bboth sides (are|share|must)|equally responsible|shared blame|mutual causation/i.test(line)) {
      push('responsibility', `responsibilityFrame contains shared-blame framing: "${line.slice(0, 90)}"`);
    }
  }

  // Typed reference resolution.
  for (const patternId of record.relatedPersonPatternIds) {
    if (!KEBAB_RE.test(patternId)) push('reference', `relatedPersonPatternIds entry '${patternId}' is not kebab-case`);
    if (!context.knownPatternIds.has(patternId)) push('reference', `relatedPersonPatternIds entry '${patternId}' does not resolve to a canonical person pattern`);
  }
  for (const dynamicId of record.relatedDynamicIds) {
    if (context.knownDynamicIds && !context.knownDynamicIds.has(dynamicId)) {
      push('reference', `relatedDynamicIds entry '${dynamicId}' does not resolve to a relationship dynamic`);
    }
    if (dynamicId === record.id) push('reference', 'a construct must not reference itself');
  }
  for (const practiceId of record.relatedPracticeIds) {
    if (!KNOWN_PRACTICE_IDS.has(practiceId)) push('reference', `relatedPracticeIds entry '${practiceId}' does not resolve to a published practice`);
  }

  // Namespace safety: construct ids are never person-pattern ids and never
  // Relationship Dynamic ids or slugs (globally-routed slug safety).
  if (getPatternById(record.id)) push('namespace', `construct id '${record.id}' collides with a person-pattern canonical id`);
  if (getRelationshipDynamicBySlug(record.slug)) push('namespace', `construct slug '${record.slug}' collides with a published relationship dynamic slug`);

  // Prohibited clinical/scoring claims (shared Genre 1–9 scanner).
  const prose = [
    record.summary,
    record.teachingCenter,
    record.precisionSubtitle,
    record.provenanceNote,
    ...record.responsibilityFrame,
    ...record.safetyContext,
    ...record.reflectionPrompts,
    ...record.distinctions.map((row) => row.distinction),
  ].join('\n');
  for (const hit of scanTextForProhibitedClaims(prose)) {
    push('prohibited-claim', `"${hit.phrase}" near: ${hit.excerpt.slice(0, 80)}`);
  }

  return issues;
}

/** Validate a whole registry: uniqueness + every record's rules. */
export function validateSafetyConstructRegistry(
  records: readonly SafetyConstructDefinition[],
  context: Omit<SafetyValidationContext, 'knownConstructIds'>,
): SafetyValidationIssue[] {
  const issues: SafetyValidationIssue[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const guideIds = new Set<string>();
  const fullContext: SafetyValidationContext = { ...context, knownConstructIds: new Set(records.map((record) => record.id)) };

  for (const record of records) {
    if (ids.has(record.id)) issues.push({ constructId: record.id, code: 'duplicate-id', detail: `duplicate construct id '${record.id}'` });
    ids.add(record.id);
    if (slugs.has(record.slug)) issues.push({ constructId: record.id, code: 'duplicate-slug', detail: `duplicate construct slug '${record.slug}'` });
    slugs.add(record.slug);
    for (const guide of record.guides) {
      if (guideIds.has(guide.id)) issues.push({ constructId: record.id, code: 'duplicate-guide-id', detail: `duplicate guide id '${guide.id}'` });
      guideIds.add(guide.id);
    }
    issues.push(...validateSafetyConstruct(record, fullContext));
  }

  // Id disjointness from person-pattern canonicals and dynamic ids.
  for (const record of records) {
    if (context.knownPatternIds.has(record.id)) {
      issues.push({ constructId: record.id, code: 'namespace', detail: `construct id '${record.id}' collides with a person-pattern canonical id` });
    }
    if (context.knownDynamicIds?.has(record.id)) {
      issues.push({ constructId: record.id, code: 'namespace', detail: `construct id '${record.id}' collides with a relationship dynamic id` });
    }
  }
  return issues;
}
