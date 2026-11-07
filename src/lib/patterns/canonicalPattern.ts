// Canonical Pattern Dynamics content model.
//
// Core rule: patterns are CANONICAL records. One pattern may belong to many
// families, survival strategies, attachment contexts, themes, and expression
// types — it is never duplicated to appear in another family.
//
// Content-status semantics (deliberate, documented):
//  - `status` is the editorial lifecycle: draft | needs-review | approved | published | archived
//  - `published` is the product-visibility gate for browse/search
//  - shipped seed records may be published while status is 'draft' ONLY when
//    editorialReviewRequired is true, and the UI must show a draft banner.
//    Handbook IMPORTS may never set published=true — the importer and the
//    validator both reject that.
//
// Clinical overlap is MODEL + VALIDATION only: no diagnosis claims are seeded,
// and nothing here may express "pattern + severity = diagnosis".

import {
  ATTACHMENT_CONTEXT_IDS,
  CONTENT_PROVENANCE_IDS,
  PATTERN_DIRECTION_IDS,
  PATTERN_EXPRESSION_IDS,
  PATTERN_FAMILY_IDS,
  PATTERN_THEME_IDS,
  SURVIVAL_STRATEGY_IDS,
  type AttachmentContextId,
  type ContentProvenance,
  type PatternDirectionId,
  type PatternExpressionId,
  type PatternFamilyId,
  type PatternThemeId,
  type SurvivalStrategyId,
} from './taxonomy';

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

export const PATTERN_CONTENT_STATUSES = ['draft', 'needs-review', 'approved', 'published', 'archived'] as const;
export type PatternContentStatus = (typeof PATTERN_CONTENT_STATUSES)[number];

// ---------------------------------------------------------------------------
// Raw source material status (Pattern Phase 3; §22)
// ---------------------------------------------------------------------------

/**
 * Typed status of the underlying RAW editorial source material for a record.
 * Recorded so dashboards/reports can report it without parsing `sourceNote`
 * prose. Purely editorial metadata: never user-facing copy.
 */
export const PATTERN_SOURCE_MATERIAL_STATUSES = [
  'written',
  'written-thin',
  'written-redo',
  'written-rewrite',
  'unwritten',
  'mixed',
  'unknown',
] as const;
export type SourceMaterialStatus = (typeof PATTERN_SOURCE_MATERIAL_STATUSES)[number];

export function isValidSourceMaterialStatus(value: unknown): value is SourceMaterialStatus {
  return (PATTERN_SOURCE_MATERIAL_STATUSES as readonly string[]).includes(value as string);
}

/**
 * One ordered content unit inside a section. Markdown-imported handbooks use
 * `blocks` so bullets stay exactly where the approved prose puts them (e.g. a
 * reflection list followed by closing paragraphs); the legacy `paragraphs` /
 * `bullets` fields remain the compact JSON/seed form (paragraphs first, then
 * bullets).
 */
/**
 * One block of manuscript prose.
 *
 * `table` is a real table, not a paragraph that looks like one: the Martyr
 * handbook's closing appendix is a three-column comparison, and its columns are
 * the joke. `text` carries a plain serialization of the same cells (row by row,
 * cells separated by ` · `) so every existing surface that prints `block.text`
 * still prints every cell in order instead of dropping the block.
 */
export type ContentBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'table'; text: string; rows: string[][] };

export interface ContentSections {
  /** Ordered sections; epistemic labels keep the voices apart. */
  id: string;
  heading: string;
  /** Epistemic label for this section's voice. */
  epistemicLabel?: import('./taxonomy').EpistemicLabelId;
  /** Recovery-arc stage, for Recovery Guide sections. Optional. */
  arcStage?: RecoveryArcStageId;
  /**
   * Heading level inside the guide: 2 = chapter-level, 3 = sub-heading within
   * a chapter. Defaults to 2. Long-form imported handbooks carry both.
   */
  level?: 2 | 3;
  paragraphs?: string[];
  bullets?: string[];
  /** Ordered alternative to paragraphs/bullets; preserves document order. */
  blocks?: ContentBlock[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function isValidContentProvenance(value: unknown): value is ContentProvenance {
  return (CONTENT_PROVENANCE_IDS as readonly string[]).includes(value as string);
}

export function isValidContentStatus(value: unknown): value is PatternContentStatus {
  return (PATTERN_CONTENT_STATUSES as readonly string[]).includes(value as string);
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_RE = /^[a-z0-9.-]+$/i;

export function isValidSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 2 && value.length <= 80 && SLUG_RE.test(value);
}

export function isStringList(value: unknown, max: number): value is string[] {
  return Array.isArray(value) && value.length <= max && value.every((entry) => typeof entry === 'string' && entry.length > 0 && entry.length <= 120);
}

export function isSectionList(value: unknown, maxSections: number): value is ContentSections[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > maxSections) return false;
  return value.every((section) => {
    if (!isObject(section)) return false;
    if (typeof section.id !== 'string' || !ID_RE.test(section.id)) return false;
    // Raised from 120 for the same reason the section caps were raised: real
    // long-form handbooks carry subtitle-length headings (Genre 5's
    // "I Apologize for My Own Reflection" opens with a 140-char heading).
    // Approved manuscripts are never rewritten to fit fixture-era limits.
    if (typeof section.heading !== 'string' || section.heading.length === 0 || section.heading.length > 160) return false;
    if (section.epistemicLabel !== undefined && !(EPISTEMIC_LABELS as readonly string[]).includes(section.epistemicLabel as string)) return false;
    if (section.arcStage !== undefined && !(RECOVERY_ARC_STAGE_IDS as readonly string[]).includes(section.arcStage as string)) return false;
    if (section.level !== undefined && section.level !== 2 && section.level !== 3) return false;
    const paragraphsOk = section.paragraphs === undefined || (Array.isArray(section.paragraphs) && section.paragraphs.every((p) => typeof p === 'string' && p.length > 0 && p.length <= 2000));
    const bulletsOk = section.bullets === undefined || (Array.isArray(section.bullets) && section.bullets.length <= 20 && section.bullets.every((b) => typeof b === 'string' && b.length > 0 && b.length <= 300));
    const blocksOk = section.blocks === undefined || (Array.isArray(section.blocks) && section.blocks.length <= 40 && section.blocks.every((block) => {
      if (!isObject(block) || typeof block.text !== 'string' || block.text.length === 0) return false;
      if (block.kind === 'table') {
        if (block.text.length > 6000) return false;
        if (!Array.isArray(block.rows) || block.rows.length === 0 || block.rows.length > 40) return false;
        return block.rows.every((row) => Array.isArray(row) && row.length > 0 && row.length <= 6 && row.every((cell) => typeof cell === 'string' && cell.length > 0 && cell.length <= 300));
      }
      if (block.kind !== 'paragraph' && block.kind !== 'bullet') return false;
      return block.text.length <= (block.kind === 'paragraph' ? 2000 : 300);
    }));
    return paragraphsOk && bulletsOk && blocksOk && (section.paragraphs !== undefined || section.bullets !== undefined || section.blocks !== undefined);
  });
}

const EPISTEMIC_LABELS = ['observed-behavior', 'possible-function', 'bodysignal-reflection-lens', 'attachment-context', 'evidence-supported-psychology', 'satirical-interpretation', 'recovery-narrative', 'clinical-overlap'];

// ---------------------------------------------------------------------------
// PatternDefinition
// ---------------------------------------------------------------------------

export interface PatternAnimal {
  id: string;
  name: string;
  species: string;
  displayName: string;
  description?: string;
  /** Reference only; no images are generated or required in this phase. */
  imageRef?: string;
  status: PatternContentStatus;
  provenance: ContentProvenance;
}

/**
 * SOURCE animal metadata (Phase 3 §20–§21): the raw editorial source assigns
 * some concepts an animal metaphor ("Gunther the Goose", "Waffles the Border
 * Collie"). Where one source row and no conflicting second row exist, the
 * animal is copied here as FICTIONAL METAPHOR metadata — never a claim about
 * behavior, cause, or treatment. Multi-row conflicts stay unseeded pending
 * editorial review (task §21 rule). This registry is SEPARATE from
 * SEED_PATTERN_ANIMALS (the handbook-pair character registry);
 * getPatternAnimalSource() is the source-animal lookup surface.
 */
export interface PatternSourceAnimal {
  id: string;
  /** Display name, e.g. "Gunther the Goose". */
  displayName: string;
  /** Raw source ordinal(s) the name came from (traceability). */
  sourceOrdinals: number[];
  /** One-sentence metaphor framing. Deliberately brief; no psychology. */
  description: string;
}

/**
 * Typed access to a pattern's SOURCE animal where the raw inventory granted
 * one unambiguously. Returns null when the pattern has none — callers must
 * not render an invented metaphor.
 */
export function getPatternAnimalSource(patternId: string, assignments: readonly { patternId: string; animalId: string }[] | undefined, lookup: (id: string) => PatternSourceAnimal | null): PatternSourceAnimal | null {
  if (!assignments) return null;
  const entry = assignments.find((a) => a.patternId === patternId);
  return entry ? lookup(entry.animalId) : null;
}

/** Raw-inventory source-animal registry entry (patternId-bound). */
export interface PatternSourceAnimalAssignment {
  patternId: string;
  animalId: string;
}

export interface PatternDefinition {
  id: string;
  slug: string;
  title: string;
  shortTitle?: string;
  /**
   * Precision subtitle — the one-line behavioral definition under a
   * recognizable user-facing title (Genre 11 corrected-title architecture,
   * docs/BodySignal-genre11-sensitive-title-taxonomy.md Part XVI): recognition
   * at the surface, accuracy underneath. Generic optional field (any pattern
   * may carry one), never a Genre-11-only hack. Absence = no subtitle.
   */
  precisionSubtitle?: string;
  aliases: string[];
  status: PatternContentStatus;
  /** Editorial honesty marker shown in the UI while content is unreviewed. */
  editorialReviewRequired?: boolean;
  description?: string;
  primaryFamily?: PatternFamilyId;
  families: PatternFamilyId[];
  survivalStrategies: SurvivalStrategyId[];
  attachmentContexts: AttachmentContextId[];
  directions: PatternDirectionId[];
  expressions: PatternExpressionId[];
  themes: PatternThemeId[];
  animals: string[];
  /** Optional link into the legacy rich Pattern Dictionary. */
  legacyPatternId?: string;
  brutalGuideId?: string;
  recoveryGuideId?: string;
  relatedPatternIds: string[];
  relatedPracticeIds: string[];
  relatedToolIds: string[];
  clinicalOverlapIds: string[];
  /** What it can look like / possible function / common contexts. Kept short. */
  observed?: { looksLike?: string[]; possibleFunction?: string; commonContexts?: string[] };
  // ---------------------------------------------------------------------------
  // Phase 3 optional fields (all optional; absence = section not rendered)
  // ---------------------------------------------------------------------------
  /** "What it is NOT" — distinction boundaries, ONLY where editorially established (§6). */
  notAutomatically?: string[];
  /** Context/safety notes — coercion, danger, medical context, cultural norms (§7). */
  contextNotes?: string[];
  /** Reflection prompts for self-exploration — never scored, never diagnostic (§28). */
  reflectionPrompts?: string[];
  /** Typed raw-source material status for dashboards/reports (§22). */
  sourceMaterialStatus?: SourceMaterialStatus;
  provenance: ContentProvenance;
  /** Origin note for imported or framework content. */
  sourceNote?: string;
  version: string;
  published: boolean;
}

const TOOL_IDS = ['guided-practices', 'event-reflection', 'message-lab', 'journal', 'attachment-dynamics', 'relationship-timeline'] as const;
export type PatternToolId = (typeof TOOL_IDS)[number];
export const PATTERN_TOOL_IDS: PatternToolId[] = [...TOOL_IDS];

export function isValidPatternDefinition(value: unknown, knownIds?: ReadonlySet<string>): value is PatternDefinition {
  if (!isObject(value)) return false;
  const p = value as Record<string, unknown>;
  if (typeof p.id !== 'string' || !ID_RE.test(p.id)) return false;
  if (!isValidSlug(p.slug)) return false;
  if (typeof p.title !== 'string' || p.title.length < 2 || p.title.length > 80) return false;
  if (p.shortTitle !== undefined && (typeof p.shortTitle !== 'string' || p.shortTitle.length > 40)) return false;
  if (p.precisionSubtitle !== undefined && (typeof p.precisionSubtitle !== 'string' || p.precisionSubtitle.length === 0 || p.precisionSubtitle.length > 180)) return false;
  if (!isStringList(p.aliases, 10)) return false;
  if (!isValidContentStatus(p.status)) return false;
  if (p.editorialReviewRequired !== undefined && typeof p.editorialReviewRequired !== 'boolean') return false;
  // Partial draft records (Pattern Library expansion): a never-published draft
  // may omit description, directions/expressions defaults, and observed.altogether — the UI renders honest empty states for these. Publication- or
  // editorial-review-bound records must still carry a description so user-
  // facing surfaces are never blank.
  const isUnpublishedDraft = p.published === false && (p.status === 'draft' || (p.editorialReviewRequired === true));
  if (p.description !== undefined && (typeof p.description !== 'string' || p.description.length > 600)) return false;
  if (p.description === undefined && !isUnpublishedDraft) return false;
  const familyList = (p.families ?? []);
  if (!Array.isArray(familyList) || familyList.length === 0 || familyList.length > 6 || !familyList.every((f) => (PATTERN_FAMILY_IDS as readonly string[]).includes(f as string))) return false;
  if (p.primaryFamily !== undefined && !(PATTERN_FAMILY_IDS as readonly string[]).includes(p.primaryFamily as string)) return false;
  if (!Array.isArray(p.survivalStrategies) || p.survivalStrategies.length > 4 || !p.survivalStrategies.every((s) => (SURVIVAL_STRATEGY_IDS as readonly string[]).includes(s as string))) return false;
  if (!Array.isArray(p.attachmentContexts) || p.attachmentContexts.length > 4 || !p.attachmentContexts.every((s) => (ATTACHMENT_CONTEXT_IDS as readonly string[]).includes(s as string))) return false;
  if (!Array.isArray(p.directions) || p.directions.length === 0 || p.directions.length > 3 || !p.directions.every((s) => (PATTERN_DIRECTION_IDS as readonly string[]).includes(s as string))) return false;
  if (!Array.isArray(p.expressions) || p.expressions.length === 0 || p.expressions.length > 4 || !p.expressions.every((s) => (PATTERN_EXPRESSION_IDS as readonly string[]).includes(s as string))) return false;
  if (!Array.isArray(p.themes) || p.themes.length > 4 || !p.themes.every((s) => (PATTERN_THEME_IDS as readonly string[]).includes(s as string))) return false;
  if (!Array.isArray(p.animals) || p.animals.length > 3 || !p.animals.every((a) => typeof a === 'string' && ID_RE.test(a))) return false;
  if (p.legacyPatternId !== undefined && (typeof p.legacyPatternId !== 'string' || !ID_RE.test(p.legacyPatternId))) return false;
  if (p.brutalGuideId !== undefined && (typeof p.brutalGuideId !== 'string' || !ID_RE.test(p.brutalGuideId))) return false;
  if (p.recoveryGuideId !== undefined && (typeof p.recoveryGuideId !== 'string' || !ID_RE.test(p.recoveryGuideId))) return false;
  if (!Array.isArray(p.relatedPatternIds) || p.relatedPatternIds.length > 8 || !p.relatedPatternIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (!Array.isArray(p.relatedPracticeIds) || p.relatedPracticeIds.length > 6 || !p.relatedPracticeIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (!Array.isArray(p.relatedToolIds) || p.relatedToolIds.length > 6 || !p.relatedToolIds.every((id) => (TOOL_IDS as readonly string[]).includes(id as string))) return false;
  if (!Array.isArray(p.clinicalOverlapIds) || p.clinicalOverlapIds.length > 6 || !p.clinicalOverlapIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (p.observed !== undefined) {
    if (!isObject(p.observed)) return false;
    const observed = p.observed as Record<string, unknown>;
    if (observed.looksLike !== undefined && !isStringList(observed.looksLike, 10)) return false;
    if (observed.possibleFunction !== undefined && (typeof observed.possibleFunction !== 'string' || observed.possibleFunction.length > 400)) return false;
    if (observed.commonContexts !== undefined && !isStringList(observed.commonContexts, 8)) return false;
  }
  // Phase 3 optional fields. Distinction lists must be non-empty when present
  // (an empty list is a half-written section, not a valid one).
  if (p.notAutomatically !== undefined && (!Array.isArray(p.notAutomatically) || p.notAutomatically.length === 0 || !isStringList(p.notAutomatically, 8))) return false;
  if (p.contextNotes !== undefined && (!Array.isArray(p.contextNotes) || p.contextNotes.length === 0 || !isStringList(p.contextNotes, 6))) return false;
  if (p.reflectionPrompts !== undefined && !isStringList(p.reflectionPrompts, 6)) return false;
  if (p.sourceMaterialStatus !== undefined && !isValidSourceMaterialStatus(p.sourceMaterialStatus)) return false;
  if (!isValidContentProvenance(p.provenance)) return false;
  if (p.sourceNote !== undefined && (typeof p.sourceNote !== 'string' || p.sourceNote.length > 300)) return false;
  if (typeof p.version !== 'string' || !VERSION_RE.test(p.version)) return false;
  if (typeof p.published !== 'boolean') return false;
  // Visibility rules: published seeds must carry the review marker unless the
  // record has completed editorial review; never published while archived.
  if (p.published && p.status === 'archived') return false;
  if (knownIds) {
    for (const related of p.relatedPatternIds as string[]) {
      if (related === p.id) return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Guides
// ---------------------------------------------------------------------------

export const BRUTAL_GUIDE_DISCLAIMER =
  'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.';

/**
 * Section cap for Brutal Guides. Raised from 12 when the first real long-form
 * handbook proved the fixture-era cap was overbroad, then raised again when the
 * Martyr handbook's approved second edition arrived: 18 chapters, 41
 * sub-headings and 2 appendices is 61 sections before the satire notice, and an
 * approved manuscript is never cut down to fit a fixture-era limit.
 */
export const MAX_BRUTAL_GUIDE_SECTIONS = 72;
/**
 * Long-form recovery handbooks run longer than the original seed-fixture era
 * allowed (12 sections cannot hold a 12-stage recovery arc + epilogue). Match
 * the brutal-guide cap so real handbooks import without prose rewrites.
 */
export const MAX_RECOVERY_GUIDE_SECTIONS = 48;

export interface BrutalGuide {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  patternIds: string[];
  /** Optional animal/character metadata, mirroring RecoveryGuide. */
  animalId?: string;
  sections: ContentSections[];
  disclaimer: string;
  contentStatus: PatternContentStatus;
  editorialReviewRequired?: boolean;
  /** Always 'bodysignal-satire' in practice; validated. */
  provenance: ContentProvenance;
  version: string;
  published: boolean;
}

export function isValidBrutalGuide(value: unknown): value is BrutalGuide {
  if (!isObject(value)) return false;
  const g = value as Record<string, unknown>;
  if (typeof g.id !== 'string' || !ID_RE.test(g.id)) return false;
  if (!isValidSlug(g.slug)) return false;
  if (typeof g.title !== 'string' || g.title.length < 2 || g.title.length > 120) return false;
  if (g.subtitle !== undefined && (typeof g.subtitle !== 'string' || g.subtitle.length > 200)) return false;
  if (!Array.isArray(g.patternIds) || g.patternIds.length === 0 || g.patternIds.length > 6 || !g.patternIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (g.animalId !== undefined && (typeof g.animalId !== 'string' || !ID_RE.test(g.animalId))) return false;
  if (!isSectionList(g.sections, MAX_BRUTAL_GUIDE_SECTIONS)) return false;
  if (g.disclaimer !== BRUTAL_GUIDE_DISCLAIMER) return false;
  if (!isValidContentStatus(g.contentStatus)) return false;
  if (g.editorialReviewRequired !== undefined && typeof g.editorialReviewRequired !== 'boolean') return false;
  if (g.provenance !== 'bodysignal-satire') return false;
  if (typeof g.version !== 'string' || !VERSION_RE.test(g.version)) return false;
  if (typeof g.published !== 'boolean') return false;
  if (g.published && g.contentStatus === 'archived') return false;
  return true;
}

/** The editorial recovery arc. Stages are optional; order is defined. */
export const RECOVERY_ARC_STAGE_IDS = ['recognition', 'resistance', 'small-step', 'setback', 'return', 'loosening', 'new-normal', 'epilogue'] as const;
export type RecoveryArcStageId = (typeof RECOVERY_ARC_STAGE_IDS)[number];

export const RECOVERY_ARC_STAGE_LABELS: Record<RecoveryArcStageId, string> = {
  'recognition': 'Recognition',
  'resistance': 'Resistance',
  'small-step': 'Small step',
  'setback': 'Setback',
  'return': 'Return',
  'loosening': 'Loosening',
  'new-normal': 'New normal',
  'epilogue': 'Epilogue',
};

export interface RecoveryGuide {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  patternIds: string[];
  animalId?: string;
  coreTheme: string;
  sections: ContentSections[];
  relatedPracticeIds: string[];
  relatedToolIds: string[];
  contentStatus: PatternContentStatus;
  editorialReviewRequired?: boolean;
  /** Always 'bodysignal-recovery' in practice; validated. */
  provenance: ContentProvenance;
  version: string;
  published: boolean;
}

export function isValidRecoveryGuide(value: unknown): value is RecoveryGuide {
  if (!isObject(value)) return false;
  const g = value as Record<string, unknown>;
  if (typeof g.id !== 'string' || !ID_RE.test(g.id)) return false;
  if (!isValidSlug(g.slug)) return false;
  if (typeof g.title !== 'string' || g.title.length < 2 || g.title.length > 120) return false;
  if (g.subtitle !== undefined && (typeof g.subtitle !== 'string' || g.subtitle.length > 200)) return false;
  if (!Array.isArray(g.patternIds) || g.patternIds.length === 0 || g.patternIds.length > 6 || !g.patternIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (g.animalId !== undefined && (typeof g.animalId !== 'string' || !ID_RE.test(g.animalId))) return false;
  if (typeof g.coreTheme !== 'string' || g.coreTheme.length < 3 || g.coreTheme.length > 200) return false;
  if (!isSectionList(g.sections, MAX_RECOVERY_GUIDE_SECTIONS)) return false;
  if (!Array.isArray(g.relatedPracticeIds) || g.relatedPracticeIds.length > 6 || !g.relatedPracticeIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (!Array.isArray(g.relatedToolIds) || g.relatedToolIds.length > 6 || !g.relatedToolIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return false;
  if (!isValidContentStatus(g.contentStatus)) return false;
  if (g.editorialReviewRequired !== undefined && typeof g.editorialReviewRequired !== 'boolean') return false;
  if (g.provenance !== 'bodysignal-recovery') return false;
  if (typeof g.version !== 'string' || !VERSION_RE.test(g.version)) return false;
  if (typeof g.published !== 'boolean') return false;
  if (g.published && g.contentStatus === 'archived') return false;
  return true;
}

// ---------------------------------------------------------------------------
// Clinical overlap (MODEL + SAFEGUARDS ONLY — no seeded diagnosis claims)
// ---------------------------------------------------------------------------

export const CLINICAL_OVERLAP_TYPES = [
  'may-share-feature',
  'differential-consideration',
  'commonly-confused',
  'clinically-distinct',
  'requires-professional-evaluation',
] as const;
export type ClinicalOverlapType = (typeof CLINICAL_OVERLAP_TYPES)[number];

export interface ClinicalOverlap {
  id: string;
  /** External condition reference id from a governed list — never free text. */
  conditionId: string;
  patternId: string;
  overlapType: ClinicalOverlapType;
  summary: string;
  evidenceStatus: 'supported' | 'mixed' | 'limited' | 'editorial-judgment';
  sourceRefs: string[];
  editorialStatus: PatternContentStatus;
}

export function isValidClinicalOverlap(value: unknown): value is ClinicalOverlap {
  if (!isObject(value)) return false;
  const c = value as Record<string, unknown>;
  if (typeof c.id !== 'string' || !ID_RE.test(c.id)) return false;
  if (typeof c.conditionId !== 'string' || c.conditionId.length === 0 || c.conditionId.length > 60) return false;
  if (typeof c.patternId !== 'string' || !ID_RE.test(c.patternId)) return false;
  if (!(CLINICAL_OVERLAP_TYPES as readonly string[]).includes(c.overlapType as string)) return false;
  if (typeof c.summary !== 'string' || c.summary.length === 0 || c.summary.length > 500) return false;
  if (!['supported', 'mixed', 'limited', 'editorial-judgment'].includes(c.evidenceStatus as string)) return false;
  if (!Array.isArray(c.sourceRefs) || c.sourceRefs.length > 10 || !c.sourceRefs.every((ref) => typeof ref === 'string' && ref.length > 0 && ref.length <= 200)) return false;
  if (!isValidContentStatus(c.editorialStatus)) return false;
  return true;
}

/** Generic framing shown in the product; no disorder explanations here. */
export const CLINICAL_OVERLAP_GENERIC_COPY =
  'Some clinical conditions can involve experiences or behaviors that overlap with this pattern. Similar-looking behavior does not mean the same cause or diagnosis.';

// ---------------------------------------------------------------------------
// Catalog integrity
// ---------------------------------------------------------------------------

export interface CatalogIntegrityIssue {
  code: string;
  detail: string;
}

/**
 * Cross-record integrity for a full catalog: unique ids/slugs, resolvable
 * references, pairing symmetry, and visibility rules. Returns every issue, not
 * just the first.
 */
export function validateCatalog(input: {
  patterns: PatternDefinition[];
  brutalGuides: BrutalGuide[];
  recoveryGuides: RecoveryGuide[];
  animals?: PatternAnimal[];
  clinicalOverlaps?: ClinicalOverlap[];
  /** Practice ids that exist in the Guided Practices library. */
  knownPracticeIds?: ReadonlySet<string>;
  /** Legacy pattern ids from the classic Pattern Dictionary. */
  knownLegacyPatternIds?: ReadonlySet<string>;
  /**
   * Canonical ids that ALSO exist in the classic Pattern Dictionary but are
   * intentionally a conceptually distinct record. See the shared-id rule below.
   */
  sharedLegacyIdExemptions?: ReadonlySet<string>;
  /**
   * Guide ids that are legitimately unpublished while sitting in a runtime
   * catalog position (registered editorial fixtures). The production catalog
   * passes nothing here: an unpublished guide in the shipped runtime catalog
   * without this registration is an integrity issue, because approval is not
   * publication and only published guides may ship to users.
   */
  knownEditorialGuideIds?: ReadonlySet<string>;
}): CatalogIntegrityIssue[] {
  const issues: CatalogIntegrityIssue[] = [];
  const patternIds = new Set<string>();
  const patternSlugs = new Set<string>();
  for (const pattern of input.patterns) {
    if (patternIds.has(pattern.id)) issues.push({ code: 'duplicate-pattern-id', detail: pattern.id });
    if (patternSlugs.has(pattern.slug)) issues.push({ code: 'duplicate-pattern-slug', detail: pattern.slug });
    patternIds.add(pattern.id);
    patternSlugs.add(pattern.slug);
  }
  const guideIds = new Set<string>();
  const guideSlugs = new Set<string>();
  for (const guide of [...input.brutalGuides, ...input.recoveryGuides]) {
    if (guideIds.has(guide.id)) issues.push({ code: 'duplicate-guide-id', detail: guide.id });
    if (guideSlugs.has(guide.slug)) issues.push({ code: 'duplicate-guide-slug', detail: guide.slug });
    guideIds.add(guide.id);
    guideSlugs.add(guide.slug);
  }
  const animalIds = new Set((input.animals ?? []).map((animal) => animal.id));

  for (const pattern of input.patterns) {
    if (!patternIds.has(pattern.id)) continue;
    for (const family of pattern.families) {
      if (!(PATTERN_FAMILY_IDS as readonly string[]).includes(family)) {
        issues.push({ code: 'invalid-family', detail: `${pattern.id}:${family}` });
      }
    }
    for (const strategy of pattern.survivalStrategies) {
      if (!(SURVIVAL_STRATEGY_IDS as readonly string[]).includes(strategy)) {
        issues.push({ code: 'invalid-survival-strategy', detail: `${pattern.id}:${strategy}` });
      }
    }
    for (const context of pattern.attachmentContexts) {
      if (!(ATTACHMENT_CONTEXT_IDS as readonly string[]).includes(context)) {
        issues.push({ code: 'invalid-attachment-context', detail: `${pattern.id}:${context}` });
      }
    }
    for (const related of pattern.relatedPatternIds) {
      if (!patternIds.has(related)) issues.push({ code: 'unknown-related-pattern', detail: `${pattern.id} -> ${related}` });
    }
    for (const practiceId of pattern.relatedPracticeIds) {
      if (input.knownPracticeIds && !input.knownPracticeIds.has(practiceId)) {
        issues.push({ code: 'unknown-practice', detail: `${pattern.id} -> ${practiceId}` });
      }
    }
    if (pattern.legacyPatternId && input.knownLegacyPatternIds && !input.knownLegacyPatternIds.has(pattern.legacyPatternId)) {
      issues.push({ code: 'unknown-legacy-pattern', detail: `${pattern.id} -> ${pattern.legacyPatternId}` });
    }
    // Shared canonical/legacy ids (the two registries are never merged): when a
    // canonical id also exists in the classic dictionary the record must say
    // which legacy entry it means. The default expectation is the same id —
    // both entries describe the same concept — so an absent link or a link to a
    // DIFFERENT legacy entry is only allowed when the id is explicitly named as
    // an intentional conceptual divergence.
    if (input.knownLegacyPatternIds?.has(pattern.id) && !(input.sharedLegacyIdExemptions?.has(pattern.id) ?? false)) {
      if (!pattern.legacyPatternId) {
        issues.push({ code: 'shared-legacy-id-without-link', detail: pattern.id });
      } else if (pattern.legacyPatternId !== pattern.id) {
        issues.push({ code: 'shared-legacy-id-linked-elsewhere', detail: `${pattern.id} -> ${pattern.legacyPatternId}` });
      }
    }
    if (pattern.brutalGuideId && !input.brutalGuides.some((guide) => guide.id === pattern.brutalGuideId)) {
      issues.push({ code: 'unknown-brutal-guide', detail: `${pattern.id} -> ${pattern.brutalGuideId}` });
    }
    if (pattern.recoveryGuideId && !input.recoveryGuides.some((guide) => guide.id === pattern.recoveryGuideId)) {
      issues.push({ code: 'unknown-recovery-guide', detail: `${pattern.id} -> ${pattern.recoveryGuideId}` });
    }
    for (const animalId of pattern.animals) {
      if (input.animals && !animalIds.has(animalId)) issues.push({ code: 'unknown-animal', detail: `${pattern.id} -> ${animalId}` });
    }
    for (const overlapId of pattern.clinicalOverlapIds) {
      if (input.clinicalOverlaps && !input.clinicalOverlaps.some((overlap) => overlap.id === overlapId)) {
        issues.push({ code: 'unknown-clinical-overlap', detail: `${pattern.id} -> ${overlapId}` });
      }
    }
    if (pattern.published && pattern.status === 'archived') {
      issues.push({ code: 'published-archived', detail: pattern.id });
    }
    if (pattern.published && pattern.status !== 'published' && pattern.editorialReviewRequired !== true) {
      issues.push({ code: 'published-without-editorial-marker', detail: pattern.id });
    }
  }

  for (const guide of input.brutalGuides) {
    if (!guide.published && !(input.knownEditorialGuideIds?.has(guide.id) ?? false)) {
      issues.push({ code: 'unpublished-guide-in-catalog', detail: guide.id });
    }
    for (const patternId of guide.patternIds) {
      if (!patternIds.has(patternId)) issues.push({ code: 'unknown-pattern-in-brutal-guide', detail: `${guide.id} -> ${patternId}` });
    }
    if (guide.animalId && input.animals && !animalIds.has(guide.animalId)) {
      issues.push({ code: 'unknown-animal', detail: `${guide.id} -> ${guide.animalId}` });
    }
    if (guide.published && guide.contentStatus !== 'published' && guide.editorialReviewRequired !== true) {
      issues.push({ code: 'published-without-editorial-marker', detail: guide.id });
    }
  }
  for (const guide of input.recoveryGuides) {
    if (!guide.published && !(input.knownEditorialGuideIds?.has(guide.id) ?? false)) {
      issues.push({ code: 'unpublished-guide-in-catalog', detail: guide.id });
    }
    for (const patternId of guide.patternIds) {
      if (!patternIds.has(patternId)) issues.push({ code: 'unknown-pattern-in-recovery-guide', detail: `${guide.id} -> ${patternId}` });
    }
    for (const practiceId of guide.relatedPracticeIds) {
      if (input.knownPracticeIds && !input.knownPracticeIds.has(practiceId)) {
        issues.push({ code: 'unknown-practice', detail: `${guide.id} -> ${practiceId}` });
      }
    }
    if (guide.animalId && input.animals && !animalIds.has(guide.animalId)) {
      issues.push({ code: 'unknown-animal', detail: `${guide.id} -> ${guide.animalId}` });
    }
    if (guide.published && guide.contentStatus !== 'published' && guide.editorialReviewRequired !== true) {
      issues.push({ code: 'published-without-editorial-marker', detail: guide.id });
    }
  }
  for (const overlap of input.clinicalOverlaps ?? []) {
    if (!patternIds.has(overlap.patternId)) issues.push({ code: 'unknown-pattern-in-clinical-overlap', detail: `${overlap.id} -> ${overlap.patternId}` });
  }
  return issues;
}
