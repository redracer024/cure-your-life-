// RELATIONSHIP DYNAMICS — Genre 10 content class (content-model ruling:
// docs/BodySignal-genre10-relationship-dynamics-model.md, Parts I–XVI).
//
// A Relationship Dynamic is a recurring interaction system with named
// POSITIONS, where the LOOP — not any participant — is the teaching subject.
// These records are NOT PatternDefinitions: they never enter the person-pattern
// canonical registry, the Pattern Dynamics catalog, the person relationship
// graph, or the person-pattern search index. Ids live in their own namespace,
// disjoint from person-pattern / practice / attachment ids (pinned by
// tests/relationship-dynamics-catalog.ts).
//
// Lifecycle vocabulary is deliberately REUSED from Genres 1–9
// (PatternContentStatus), so the editorial vocabulary stays shared. Module
// completeness — not a Satirical/Recovery pair — is the unit of editorial
// completeness for this class.

import type { PatternContentStatus, SourceMaterialStatus } from '../patterns/canonicalPattern';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const DYNAMIC_CONTENT_CLASSES = ['interaction-loop', 'role-loop', 'safety-construct'] as const;
export type DynamicContentClass = (typeof DYNAMIC_CONTENT_CLASSES)[number];

export const DYNAMIC_CONTENT_CLASS_LABELS: Record<DynamicContentClass, string> = {
  'interaction-loop': 'Interaction loop',
  'role-loop': 'Role loop',
  'safety-construct': 'Safety construct',
};

export const DYNAMIC_PROVENANCE_LEVELS = [
  'established-psychology', // peer-reviewed construct lineage
  'named-model', // a specific authored model (e.g. Karpman 1968)
  'tradition-or-school', // therapy/practitioner formulation, not an empirical construct
  'bodysignal-framework', // BodySignal-created teaching structure
] as const;
export type DynamicProvenanceLevel = (typeof DYNAMIC_PROVENANCE_LEVELS)[number];

/** Reader-facing module kinds (model V.3). Package marker names are 1:1. */
export const DYNAMIC_MODULE_KINDS = [
  'understand',
  'loop-map',
  'positions',
  'reality-check',
  'repair',
  'safety',
  'satirical-dynamic',
  'conversation-examples',
  'practice',
] as const;
export type DynamicModuleKind = (typeof DYNAMIC_MODULE_KINDS)[number];

export const DYNAMIC_MODULE_KIND_LABELS: Record<DynamicModuleKind, string> = {
  understand: 'Understand',
  'loop-map': 'Loop Map',
  positions: 'Positions',
  'reality-check': 'Reality Check',
  repair: 'Repair',
  safety: 'Safety',
  'satirical-dynamic': 'Satirical Dynamic',
  'conversation-examples': 'Conversation Examples',
  practice: 'Practice',
};

function isLoopClass(contentClass: DynamicContentClass): boolean {
  return contentClass === 'interaction-loop' || contentClass === 'role-loop';
}

/**
 * Class-gated module requirements (model V.3).
 * Publication requirement = every required module approved. There is NO
 * Satirical/Recovery pair rule in this content class.
 */
export const REQUIRED_DYNAMIC_MODULES: Record<DynamicContentClass, readonly DynamicModuleKind[]> = {
  'interaction-loop': ['understand', 'loop-map', 'positions', 'reality-check', 'repair', 'safety'],
  'role-loop': ['understand', 'loop-map', 'positions', 'reality-check', 'repair', 'safety'],
  'safety-construct': ['understand', 'reality-check', 'safety'],
};

export const FORBIDDEN_DYNAMIC_MODULES: Record<DynamicContentClass, readonly DynamicModuleKind[]> = {
  'interaction-loop': [],
  'role-loop': [],
  // Safety-construct content models no co-equal loop: no loop map, no
  // positions, no mutual repair, and satire is categorically forbidden.
  'safety-construct': ['loop-map', 'positions', 'repair', 'satirical-dynamic'],
};

// ---------------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------------

/**
 * A temporary interaction POSITION inside a loop — never a user type, never
 * an identity. Positions are occupiable by either person and switchable.
 */
export interface DynamicPosition {
  /** e.g. 'pressing', 'withdrawing', 'one-down' */
  id: string;
  /** Display label. Dual-label rules apply (function first for the Triangle). */
  label: string;
  /** The named model's own role name, when the source has one (Karpman). */
  sourceName?: string;
  /** The position's function inside the loop. */
  description: string;
  /** How/when people enter, leave, or hold this position. */
  switchingNote: string;
}

/** One reader-facing module reference: kind + module lifecycle status. */
export interface DynamicModuleRef {
  kind: DynamicModuleKind;
  contentStatus: PatternContentStatus;
}

export interface RelationshipDynamicDefinition {
  /** Separate namespace; disjoint from every person-pattern canonical id. */
  id: string;
  slug: string;
  title: string;
  aliases: string[];
  /** Reused Genre 1–9 editorial lifecycle vocabulary. */
  status: PatternContentStatus;
  editorialReviewRequired?: boolean;
  contentClass: DynamicContentClass;
  /** One paragraph. */
  summary: string;
  /** The single sentence the whole module hangs on. */
  teachingCenter: string;
  provenance: DynamicProvenanceLevel;
  /** What is source-attributable vs BodySignal interpretation. */
  provenanceNote: string;
  /** >= 2 for loops; FORBIDDEN (must be absent/empty) for safety-construct. */
  positions: DynamicPosition[];
  /** Ordered recurring sequence. Required for loops, forbidden for safety. */
  loopSteps?: string[];
  /** How the loop commonly starts (plural on purpose). */
  entryPoints?: string[];
  /** What re-enters / tightens the loop. */
  reinforcingMoves?: string[];
  /** What changes the loop without blaming either position. */
  deEscalatingMoves?: string[];
  /** "What does NOT automatically count". */
  notAutomatically?: string[];
  /** Cultural/context limits; MUST include the coercionCheck entry (Part VII). */
  contextNotes: string[];
  /** Pinned safety override text; mandatory non-empty for safety-construct. */
  safetyNotes?: string[];
  /**
   * Required metadata for loop classes (handoff §19 asymmetry rule): the
   * package's own "Asymmetry and responsibility" statement, verbatim. The UI
   * must be able to say that both positions participate while responsibility
   * is not necessarily equal. Empty/absent for safety-construct (there is no
   * shared-responsibility framing in abusive power-imbalanced content).
   */
  asymmetryNote?: string;
  /** Typed references into canonical person patterns (one direction only). */
  relatedPersonPatternIds: string[];
  /** Prose-level attachment links — concepts, never scores or assignment. */
  relatedAttachmentConcepts?: string[];
  /** Typed references into this registry (commonly-confused / related). */
  relatedDynamicIds: string[];
  /** Unscored, context-sensitive, role-flexible. Never a quiz. */
  reflectionPrompts?: string[];
  repairPrinciples?: string[];
  /** Real published Guided Practice ids only. */
  relatedPracticeIds: string[];
  relatedToolIds: string[];
  /** Search support (name/aliases/summary/searchTerms, brief §25). */
  searchTerms?: string[];
  /** Reader-facing modules with per-module lifecycle status. */
  modules: DynamicModuleRef[];
  sourceMaterialStatus?: SourceMaterialStatus;
  sourceNote?: string;
  version: string;
  published: boolean;
}

// ---------------------------------------------------------------------------
// Structural validation (model V.2) — data shape only; content rules live in
// ../relationshipDynamics/safetyRules.ts and validation.ts.
// ---------------------------------------------------------------------------

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Per-class structural validation. Returns human-readable issues; empty means
 * the record's SHAPE is valid for its content class. Cross-record rules
 * (uniqueness, id disjointness, reference resolution) live in validation.ts.
 */
export function validateRelationshipDynamicStructure(record: RelationshipDynamicDefinition): string[] {
  const issues: string[] = [];
  const loop = isLoopClass(record.contentClass);

  if (!KEBAB_RE.test(record.id)) issues.push(`id '${record.id}' is not kebab-case`);
  if (!KEBAB_RE.test(record.slug)) issues.push(`slug '${record.slug}' is not kebab-case`);
  if (record.title.trim().length < 2) issues.push('title is required');
  if (!record.summary.trim()) issues.push('summary is required');
  if (!record.teachingCenter.trim()) issues.push('teachingCenter is required');
  if (!record.provenanceNote.trim()) issues.push('provenanceNote is required');
  if (record.contextNotes.length === 0) issues.push('contextNotes must be non-empty (coercion check lives here)');
  if (record.version.trim().length === 0) issues.push('version is required');
  if (!Array.isArray(record.modules) || record.modules.length === 0) issues.push('at least one reader module is required');

  if (loop) {
    if (record.positions.length < 2) issues.push(`${record.contentClass}: at least 2 positions are required (got ${record.positions.length})`);
    if (!record.loopSteps || record.loopSteps.length === 0) issues.push(`${record.contentClass}: loopSteps are required`);
    if (!record.asymmetryNote || !record.asymmetryNote.trim()) issues.push(`${record.contentClass}: asymmetryNote is required (responsibility is not implied equal)`);
  } else {
    // safety-construct: no co-equal roles, no loop.
    if (record.positions.length !== 0) issues.push('safety-construct: positions must be empty');
    if (record.loopSteps && record.loopSteps.length > 0) issues.push('safety-construct: loopSteps must be empty');
    if (record.asymmetryNote) issues.push('safety-construct: asymmetryNote must be absent (no shared-responsibility framing)');
    if (!record.safetyNotes || record.safetyNotes.length === 0) issues.push('safety-construct: safetyNotes are required');
  }

  for (const position of record.positions) {
    if (!KEBAB_RE.test(position.id)) issues.push(`position id '${position.id}' is not kebab-case`);
    if (!position.label.trim()) issues.push(`position '${position.id}' needs a display label`);
    if (!position.description.trim()) issues.push(`position '${position.id}' needs a description`);
    if (!position.switchingNote.trim()) issues.push(`position '${position.id}' needs a switching note (positions are never identities)`);
  }

  // Module gates (V.3).
  const kinds = record.modules.map((module) => module.kind);
  if (new Set(kinds).size !== kinds.length) issues.push('duplicate module kinds are not allowed');
  for (const kind of REQUIRED_DYNAMIC_MODULES[record.contentClass]) {
    if (!kinds.includes(kind)) issues.push(`${record.contentClass}: required module '${kind}' is missing`);
  }
  for (const kind of kinds) {
    if (FORBIDDEN_DYNAMIC_MODULES[record.contentClass].includes(kind)) {
      issues.push(`${record.contentClass}: module '${kind}' is forbidden for this class`);
    }
  }

  // No assessment surface anywhere in the schema.
  const forbiddenKeys = ['score', 'scores', 'percentage', 'result', 'severity', 'diagnosis', 'quiz', 'assessment'];
  const flat = JSON.stringify(record).toLowerCase();
  for (const key of forbiddenKeys) {
    if (flat.includes(`"${key}"`)) issues.push(`forbidden assessment-style field '${key}' present`);
  }
  // Animal/mascot policy (Part X): dynamics never carry mascots.
  if (flat.includes('"animal')) issues.push('dynamics never carry animal/mascot metadata');

  return issues;
}

export function isDynamicContentClass(value: unknown): value is DynamicContentClass {
  return typeof value === 'string' && (DYNAMIC_CONTENT_CLASSES as readonly string[]).includes(value);
}
