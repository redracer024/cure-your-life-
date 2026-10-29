// SAFETY CONSTRUCTS — Genre 11 content class.
//
// A Safety Construct teaches RECOGNITION of harmful, coercive, or exploitative
// conduct in an asymmetric situation: power, harm, responsibility, freedom,
// and risk are not balanced, and responsibility for abusive or exploitative
// conduct stays with the person doing it.
//
// It is deliberately its OWN content class, disjoint from every other registry:
//   - NOT a PatternDefinition        (never a person label; the person
//                                      canonical count does not move; never in
//                                      the Pattern Dynamics person graph)
//   - NOT a RelationshipDynamicDefinition (no mutual loop, no positions, no
//                                      shared-responsibility framing)
//   - NOT a diagnosis, NOT a scored assessment, NOT an identity verdict
//
// CONTENT CLASS DOES NOT DICTATE TONE. The class does not require solemn,
// disclaimer-shaped copy. These records keep their actual BodySignal voice:
// satire, dark humor, a fictional animal narrator, blunt language, a
// Satirical Guide, a Recovery book, and theatrical staging are all retained
// (the source-first audit explicitly withdrew the earlier blanket
// no-satire / no-mascot prescriptions). What the class controls is:
//   - how responsibility is represented (asymmetric, never mutual)
//   - how search and navigation categorize the content
//   - what safety/context metadata exists
//   - what claims may be made (no diagnosis, no score, no motive-reading)
//   - how saves are framed (observation, never a person label)
//   - publication review gating (human safety review before publication)
//
// Governed by docs/BodySignal-genre11-sensitive-title-taxonomy.md (Parts V,
// VII, VI.10, XVI), the source-first audit in the approved source location,
// and the fixed product rulings for the two initial records.

import type { PatternContentStatus, SourceMaterialStatus } from '../patterns/canonicalPattern';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

/** The one and only content class this registry admits. */
export const SAFETY_CONSTRUCT_CONTENT_CLASS = 'safety-construct' as const;
export type SafetyConstructContentClass = typeof SAFETY_CONSTRUCT_CONTENT_CLASS;

export const SAFETY_CONSTRUCT_CONTENT_CLASS_LABELS: Record<SafetyConstructContentClass, string> = {
  'safety-construct': 'Safety Construct',
};

/**
 * Reader-facing badge copy: one clear structural distinction is enough —
 * this is recognition education, not a diagnosis and not a personality test.
 */
export const SAFETY_CONSTRUCT_BADGE = 'Safety Construct — recognition, not a diagnosis or a label for a person';

/** The two manuscript kinds the companion packages actually contain. */
export const SAFETY_GUIDE_KINDS = ['satirical', 'recovery'] as const;
export type SafetyGuideKind = (typeof SAFETY_GUIDE_KINDS)[number];

export const SAFETY_GUIDE_KIND_LABELS: Record<SafetyGuideKind, string> = {
  satirical: 'Satirical Guide',
  recovery: 'Recovery Guide',
};

export function isSafetyGuideKind(value: unknown): value is SafetyGuideKind {
  return typeof value === 'string' && (SAFETY_GUIDE_KINDS as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------------

/** A neighbor row imported verbatim from the package's distinctions table. */
export interface SafetyConstructDistinction {
  /** Neighbor or situation as the package names it. */
  neighbor: string;
  /** The package's own distinction sentence. */
  distinction: string;
}

/** One reader-facing guide reference (Satirical or Recovery book). */
export interface SafetyConstructGuideRef {
  guideType: SafetyGuideKind;
  /** Guide id, e.g. 'safety-trauma-bonder-satirical'. */
  id: string;
  slug: string;
  /** The book's own visible title, verbatim from the package. */
  title: string;
  contentStatus: PatternContentStatus;
}

export interface SafetyConstructDefinition {
  /** Separate namespace; disjoint from person-pattern and dynamic ids. */
  id: string;
  slug: string;
  /**
   * The VISIBLE user-facing title, exactly as the product ruling pins it:
   * 'Trauma Bonder' and 'Predator'. Never silently normalized to
   * 'Trauma Bond' or 'Predatory Exploitation' (precision terms live in
   * precisionSubtitle / aliases, where they may coexist).
   */
  displayTitle: string;
  /** Precision subtitle — the behavioral definition under the title. */
  precisionSubtitle: string;
  contentClass: SafetyConstructContentClass;
  /** One paragraph describing the companion's subject and limits. */
  summary: string;
  /** The single sentence the whole construct hangs on. */
  teachingCenter: string;
  /**
   * Package distinctions, verbatim: neighbors, ordinary situations, and
   * non-examples that must NOT collapse into one safety label.
   */
  distinctions: SafetyConstructDistinction[];
  /**
   * Responsibility framing, imported verbatim from the package's own safety
   * section. Asymmetric by construction: responsibility for abusive or
   * exploitative conduct remains with the person doing it.
   */
  responsibilityFrame: string[];
  /**
   * Real-world context from the package (coercion, violence, threats,
   * stalking, financial control, withheld resources, isolation, sexual
   * pressure, monitored communication, practical dependency, children,
   * housing, disability, shared legal/practical responsibilities...).
   * Source-driven: a construct carries the contexts its package names.
   */
  safetyContext: string[];
  /** Fictional narrator/metaphor character from the shared mascot registry. */
  characterId: string;
  /** Both manuscript kinds are required — the packages contain both. */
  guides: SafetyConstructGuideRef[];
  /** Unscored, private, self-reflective. Never a quiz, never a verdict. */
  reflectionPrompts: string[];
  /** Secondary names. displayTitle always outranks aliases in priority. */
  aliases: string[];
  /** Source-supported search terms only. */
  searchTerms: string[];
  /** Typed links into canonical person patterns (one direction only). */
  relatedPersonPatternIds: string[];
  /** Typed links into the Relationship Dynamic registry (may be empty). */
  relatedDynamicIds: string[];
  /** Prose-level attachment links — concepts, never causes, never scores. */
  relatedAttachmentConcepts: string[];
  /** Real published Guided Practice ids only (never invented). */
  relatedPracticeIds: string[];
  /** Reused Genre 1–9 editorial lifecycle vocabulary. */
  status: PatternContentStatus;
  /** Ordinary editorial gate. */
  editorialReviewRequired: boolean;
  /**
   * Stronger gate this class carries by default: human safety review of the
   * safety-sensitive copy is required before publication. Editorial/publication
   * gate only — never a runtime alarm shown to readers.
   */
  humanSafetyReviewRequired: boolean;
  provenance: 'bodysignal-framework';
  /** What is source-attributable vs BodySignal presentation. */
  provenanceNote: string;
  /** Approved-source package filename (editorial provenance). */
  sourcePackage: string;
  /** The package's own declared id, preserved verbatim as provenance. */
  sourceProposedId: string;
  sourceMaterialStatus: SourceMaterialStatus;
  sourceNote: string;
  version: string;
  published: boolean;
}

// ---------------------------------------------------------------------------
// Structural validation (data shape only)
// ---------------------------------------------------------------------------

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Assessment-shaped fields that may never appear anywhere in the schema. */
export const FORBIDDEN_ASSESSMENT_KEYS = [
  'score',
  'scores',
  'scored',
  'percentage',
  'result',
  'severity',
  'diagnosis',
  'quiz',
  'assessment',
] as const;

/**
 * Per-record structural validation. Empty result means the record's SHAPE is
 * valid for the safety-construct content class. Cross-record rules
 * (uniqueness, namespace disjointness, reference resolution) live in
 * ./validation.
 */
export function validateSafetyConstructStructure(record: SafetyConstructDefinition): string[] {
  const issues: string[] = [];

  if (!KEBAB_RE.test(record.id)) issues.push(`id '${record.id}' is not kebab-case`);
  if (!KEBAB_RE.test(record.slug)) issues.push(`slug '${record.slug}' is not kebab-case`);
  if (record.contentClass !== SAFETY_CONSTRUCT_CONTENT_CLASS) issues.push('contentClass must be safety-construct');
  if (record.displayTitle.trim().length < 2) issues.push('displayTitle is required');
  if (record.precisionSubtitle.trim().length === 0) issues.push('precisionSubtitle is required');
  if (!record.summary.trim()) issues.push('summary is required');
  if (!record.teachingCenter.trim()) issues.push('teachingCenter is required');
  if (!record.provenanceNote.trim()) issues.push('provenanceNote is required');
  if (!record.sourceNote.trim()) issues.push('sourceNote is required');
  if (!record.sourcePackage.trim()) issues.push('sourcePackage is required');
  if (!record.sourceProposedId.trim()) issues.push('sourceProposedId is required');
  if (record.version.trim().length === 0) issues.push('version is required');

  // Responsibility model: this class must be ABLE to say who owns the harm.
  if (record.responsibilityFrame.length === 0) {
    issues.push('responsibilityFrame must be non-empty (responsibility stays with the person choosing the conduct)');
  }
  if (record.safetyContext.length === 0) {
    issues.push('safetyContext must be non-empty (real-world context is part of this class)');
  }
  if (record.distinctions.length === 0) issues.push('at least one distinction is required');
  for (const row of record.distinctions) {
    if (!row.neighbor.trim()) issues.push('every distinction needs a neighbor/situation');
    if (!row.distinction.trim()) issues.push(`distinction for '${row.neighbor || '?'}' needs text`);
  }

  // Character / theatrical staging (kept: content class does not dictate tone).
  if (!record.characterId.trim()) issues.push('characterId is required (the package defines a fictional narrator)');
  if (!KEBAB_RE.test(record.characterId)) issues.push(`characterId '${record.characterId}' is not kebab-case`);

  // Both manuscript kinds are required.
  const kinds = record.guides.map((guide) => guide.guideType);
  if (new Set(kinds).size !== kinds.length) issues.push('duplicate guide kinds are not allowed');
  for (const kind of ['satirical', 'recovery'] as SafetyGuideKind[]) {
    if (!kinds.includes(kind)) issues.push(`required ${SAFETY_GUIDE_KIND_LABELS[kind]} is missing`);
  }
  const guideIds = new Set<string>();
  for (const guide of record.guides) {
    if (!guide.id.trim()) issues.push('every guide needs an id');
    if (guideIds.has(guide.id)) issues.push(`duplicate guide id '${guide.id}'`);
    guideIds.add(guide.id);
    if (!KEBAB_RE.test(guide.slug)) issues.push(`guide slug '${guide.slug}' is not kebab-case`);
    if (guide.title.trim().length < 2) issues.push(`guide '${guide.id}' needs a visible title`);
    if (guide.contentStatus !== record.status) {
      issues.push(`guide '${guide.id}' contentStatus '${guide.contentStatus}' disagrees with record status '${record.status}'`);
    }
  }

  if (record.reflectionPrompts.length === 0) issues.push('reflectionPrompts must be non-empty (unscored reflection ships with the construct)');
  if (record.aliases.some((alias) => !alias.trim())) issues.push('aliases must be non-empty strings');
  if (record.searchTerms.length === 0) issues.push('searchTerms must be non-empty');

  // Publication rules.
  if (record.published) {
    if (record.status !== 'published') issues.push(`published record must carry status 'published', got '${record.status}'`);
    if (record.editorialReviewRequired) issues.push('a published record cannot still require editorial review');
    if (record.humanSafetyReviewRequired) issues.push('a published record cannot still require human safety review');
    if (record.guides.some((guide) => guide.contentStatus !== 'published')) issues.push('a published record may not carry unpublished guides');
  } else {
    if (record.status === 'published') issues.push('unpublished record must not carry status published');
    if (record.guides.some((guide) => guide.contentStatus === 'published')) issues.push('unpublished record may not carry published guides');
  }

  // No assessment surface anywhere in the schema (keys, not prose values).
  const flat = JSON.stringify(record).toLowerCase();
  for (const key of FORBIDDEN_ASSESSMENT_KEYS) {
    if (flat.includes(`"${key}"`)) issues.push(`forbidden assessment-style field '${key}' present`);
  }

  return issues;
}

export function isSafetyConstructContentClass(value: unknown): value is SafetyConstructContentClass {
  return value === SAFETY_CONSTRUCT_CONTENT_CLASS;
}
