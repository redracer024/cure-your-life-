// Handbook ingestion — DEVELOPMENT/EDITORIAL utility domain.
// SHAME / PERFORMANCE genre 5 editorial imports (approved editorial packages in
// src/app/editorial-packages/body-signal) are authored verbatim here. The imported
// manuscripts live in content-import/pattern-handbooks/ and are validated against the
// canonical registry at import time. The staging file src/lib/patterns/canonical-pattern-staging.ts
// is the temporary import target for these approved packages and is promoted into
// the canonical registry only after editorial review passes.
//
// Long handbooks live outside the repo (email etc.). This module defines the
// safe import format and the validator so they can enter the pipeline later:
//
//   import -> validate -> editorial review -> approved -> publish (manual)
//
// Hard guarantees:
//  - imported content is NEVER auto-published: records are built with
//    status 'draft', published=false, editorialReviewRequired=true
//  - a source file claiming published=true or a non-draft status is REJECTED
//  - unknown pattern ids, unknown practice ids, unknown animal ids, duplicate
//    guide ids, missing satire disclaimer, and wrong provenance are REJECTED
//  - prose is never rewritten; only metadata is enforced
//
// Supported formats (in the designated import folder, e.g.
// content-import/pattern-handbooks/):
//
// 1) JSON: a single object with the metadata fields below plus `sections`.
// 2) Markdown with frontmatter: a `---` fenced block of `key: value` lines
//    (string values only), then a body split into sections by `## Heading`
//    lines and `### Sub-heading` lines (level 3). Paragraphs become
// Required metadata: contentType, id, slug, title, patternIds, version,
// sourceNote. Brutal guides additionally require the exact satire disclaimer
// (frontmatter `disclaimer` or the first body paragraph).

import {
  BRUTAL_GUIDE_DISCLAIMER,
  isValidBrutalGuide,
  isValidRecoveryGuide,
  type BrutalGuide,
  type ContentBlock,
  type ContentSections,
  type RecoveryGuide,
} from './canonicalPattern';
import { EPISTEMIC_LABEL_IDS } from './taxonomy';
import { scanTextForProhibitedClaims } from './contentIntegrity';

export type HandbookContentType = 'brutal-guide' | 'recovery-guide';

export interface HandbookImportContext {
  knownPatternIds: ReadonlySet<string>;
  knownAnimalIds?: ReadonlySet<string>;
  knownPracticeIds?: ReadonlySet<string>;
  /** Guide ids already in the catalog or earlier in the batch. */
  existingGuideIds: ReadonlySet<string>;
  /** Slugs already in the catalog or earlier in the batch. */
  existingGuideSlugs: ReadonlySet<string>;
}

export interface ParsedHandbookRecord {
  guide: BrutalGuide | RecoveryGuide;
  contentType: HandbookContentType;
  sourceFile: string;
  importedAt: string;
  sourceNote?: string;
  relatedGuideIds: string[];
}

export interface HandbookImportIssue {
  code: string;
  detail: string;
}

export interface HandbookParseResult {
  status: 'valid' | 'invalid';
  /** Always set, even on the invalid path, so manifests can name the file. */
  sourceFile: string;
  record?: ParsedHandbookRecord;
  errors: HandbookImportIssue[];
  warnings: HandbookImportIssue[];
}

export interface ManifestEntry {
  sourceFile: string;
  guideId: string | null;
  contentType: HandbookContentType | null;
  patternIds: string[];
  importedAt: string;
  validationStatus: 'valid' | 'invalid';
  editorialStatus: 'editorial-review-required';
  publishedStatus: 'not-published';
  errors: string[];
}

export interface ImportManifest {
  generatedAt: string;
  entries: ManifestEntry[];
  validCount: number;
  invalidCount: number;
}

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFrontmatter(content: string): { meta: Record<string, string>; body: string } | null {
  const match = FRONTMATTER_RE.exec(content);
  if (!match) return null;
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = trimmed.indexOf(':');
    if (colon === -1) return null;
    meta[trimmed.slice(0, colon).trim()] = trimmed.slice(colon + 1).trim();
  }
  return { meta, body: content.slice(match[0].length) };
}

function splitList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((entry): entry is string => typeof entry === 'string');
  if (typeof value === 'string') {
    return value.split(',').map((entry) => entry.trim()).filter(Boolean);
  }
  return [];
}

interface RawMetadata {
  contentType?: unknown;
  id?: unknown;
  slug?: unknown;
  title?: unknown;
  subtitle?: unknown;
  patternIds?: unknown;
  animalId?: unknown;
  coreTheme?: unknown;
  disclaimer?: unknown;
  version?: unknown;
  sourceNote?: unknown;
  relatedPracticeIds?: unknown;
  relatedToolIds?: unknown;
  relatedGuideIds?: unknown;
  published?: unknown;
  contentStatus?: unknown;
  provenance?: unknown;
  sections?: unknown;
}

interface ParsedSections {
  sections: ContentSections[];
  /** First paragraph found before the first `##` heading (disclaimer candidate). */
  preamble: string;
  errors: HandbookImportIssue[];
}

/**
 * Splits markdown body into sections on `## Heading` (level 2) and
 * `### Heading` (level 3) lines. Never rewrites prose. `---` horizontal rules
 * are pure formatting and are dropped; consecutive `1. `/`2. ` numbered lines
 * each stay verbatim as their own paragraphs instead of being merged.
 * Content before the first heading is kept as a separate preamble (the
 * satire-disclaimer candidate) instead of becoming a fake section. A heading
 * followed directly by another heading (no body) is kept as a heading-only
 * section — approved headings are never silently deleted. A trailing
 * `[epistemic:<label-id>]` on a heading is stripped and attached to the
 * section; unknown label ids are errors, never silent.
 */
function parseMarkdownSections(body: string): ParsedSections {
  const errors: HandbookImportIssue[] = [];
  const lines = body.split(/\r?\n/);
  const sections: ParsedSections['sections'] = [];
  let current: { heading: string; level: 2 | 3; epistemicLabel?: ContentSections['epistemicLabel']; blocks: ContentBlock[]; buffer: string[] } | null = null;
  const preambleBlocks: ContentBlock[] = [];
  let preambleBuffer: string[] = [];

  const flushBufferInto = (blocks: ContentBlock[], buffer: string[]) => {
    if (buffer.length > 0) {
      blocks.push({ kind: 'paragraph', text: buffer.join(' ').trim() });
      buffer.length = 0;
    }
  };

  const flush = () => {
    const section = current;
    if (!section) return;
    current = null;
    flushBufferInto(section.blocks, section.buffer);
    // A heading with no body of its own (a parent heading immediately
    // followed by a sub-heading) is still approved editorial copy: keep it as
    // a heading-only section rather than silently deleting the heading text.
    // Existing handbook sources never trigger this branch, so prior records
    // are unaffected; an empty `blocks` list is schema-valid and renders as
    // just the heading, exactly like the source document.
    sections.push({
      id: section.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `section-${sections.length + 1}`,
      heading: section.heading,
      ...(section.epistemicLabel ? { epistemicLabel: section.epistemicLabel } : {}),
      level: section.level,
      blocks: section.blocks,
    });
  };

  const startSection = (rawHeading: string, level: 2 | 3) => {
    flush();
    let heading = rawHeading.trim();
    let epistemicLabel: ContentSections['epistemicLabel'];
    const marker = /\s*\[epistemic:([a-z0-9-]+)\]\s*$/i.exec(heading);
    if (marker) {
      heading = heading.slice(0, marker.index).trimEnd();
      const labelId = marker[1];
      if (!(EPISTEMIC_LABEL_IDS as readonly string[]).includes(labelId)) {
        errors.push({ code: 'invalid-epistemic-label', detail: `Heading "${heading}" carries unknown epistemic label "${labelId}".` });
      } else {
        epistemicLabel = labelId as ContentSections['epistemicLabel'];
      }
    }
    current = { heading, level, ...(epistemicLabel ? { epistemicLabel } : {}), blocks: [], buffer: [] };
  };

  for (const line of lines) {
    const trimmedLine = line.trim();
    // A pipe table is content, not formatting: consecutive `| a | b |` lines
    // become ONE table block carrying every cell, so a comparison table keeps
    // its columns instead of collapsing into prose. A separator row
    // (`|---|---|`) only states column widths, which the page decides.
    if (/^\|.*\|$/.test(trimmedLine)) {
      const target = current ? current : null;
      if (!target) {
        flushBufferInto(preambleBlocks, preambleBuffer);
        preambleBlocks.push({ kind: 'paragraph', text: trimmedLine });
        continue;
      }
      flushBufferInto(target.blocks, target.buffer);
      const cells = (value: string) =>
        value
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());
      const previous = target.blocks[target.blocks.length - 1];
      const table = previous && previous.kind === 'table' ? previous : null;
      if (/^\|[\s:|-]+\|$/.test(trimmedLine)) continue;
      if (table) {
        table.rows.push(cells(trimmedLine));
        table.text = table.rows.map((row) => row.join(' · ')).join(' | ');
      } else {
        const rows = [cells(trimmedLine)];
        target.blocks.push({ kind: 'table', rows, text: rows[0]?.join(' · ') ?? '' });
      }
      continue;
    }
    const level3Match = /^###\s+(.+)$/.exec(line.trim());
    if (level3Match) {
      startSection(level3Match[1], 3);
      continue;
    }
    const level2Match = /^##\s+(.+)$/.exec(line.trim());
    if (level2Match) {
      startSection(level2Match[1], 2);
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === '---') continue; // horizontal rule: formatting only
    if (!current) {
      // Preamble: captured separately, never turned into a section.
      if (!trimmed) {
        flushBufferInto(preambleBlocks, preambleBuffer);
      } else if (trimmed.startsWith('- ')) {
        flushBufferInto(preambleBlocks, preambleBuffer);
        preambleBlocks.push({ kind: 'bullet', text: trimmed.slice(2).trim() });
      } else if (/^\d+\.\s+/.test(trimmed)) {
        flushBufferInto(preambleBlocks, preambleBuffer);
        preambleBlocks.push({ kind: 'paragraph', text: trimmed });
      } else {
        preambleBuffer.push(trimmed);
      }
      continue;
    }
    if (!trimmed) {
      flushBufferInto(current.blocks, current.buffer);
      continue;
    }
    if (trimmed.startsWith('- ')) {
      flushBufferInto(current.blocks, current.buffer);
      current.blocks.push({ kind: 'bullet', text: trimmed.slice(2).trim() });
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      // Numbered list entries keep their text (including the number) verbatim
      // and are never merged into neighboring prose.
      flushBufferInto(current.blocks, current.buffer);
      current.blocks.push({ kind: 'paragraph', text: trimmed });
      continue;
    }
    current.buffer.push(trimmed);
  }
  flush();
  flushBufferInto(preambleBlocks, preambleBuffer);
  const preamble = preambleBlocks.find((block) => block.kind === 'paragraph')?.text ?? '';
  if (sections.length === 0) errors.push({ code: 'empty-body', detail: 'Markdown body produced no `##` sections.' });
  // Real editorial manuscripts legitimately repeat short headings across
  // chapters (e.g. a recurring "The Principle" beat). Section ids are
  // derived from heading text, so deterministically disambiguate repeats
  // (-2, -3, …) instead of rejecting the manuscript. Headings and prose are
  // never touched; only the derived id becomes unique.
  const ids = new Map<string, number>();
  for (const section of sections) {
    const seen = ids.get(section.id) ?? 0;
    ids.set(section.id, seen + 1);
    if (seen > 0) section.id = `${section.id}-${seen + 1}`;
  }
  return { sections, preamble, errors };
}

/**
 * Parses and validates one handbook source file. Pure: no fs, no mutation of
 * anything outside the returned result. Enforced metadata is applied to the
 * BUILT record; the source is rejected if it claims otherwise.
 */
export function parseHandbookFile(fileName: string, content: string, context: HandbookImportContext, nowIso: string = new Date().toISOString()): HandbookParseResult {
  const errors: HandbookImportIssue[] = [];
  const warnings: HandbookImportIssue[] = [];

  const jsonParse = tryParseJson(content);
  let meta: RawMetadata;
  let sectionsSource: ParsedSections | null = null;
  let firstBodyParagraph: string | undefined;

  if (jsonParse.ok && isObject(jsonParse.value)) {
    meta = jsonParse.value as unknown as RawMetadata;
    if (Array.isArray(meta.sections)) {
      // Structure is checked by isValidBrutalGuide/isValidRecoveryGuide below.
      sectionsSource = { sections: meta.sections as ContentSections[], preamble: '', errors: [] };
    } else {
      errors.push({ code: 'missing-sections', detail: 'JSON handbooks need a sections array.' });
    }
  } else if (fileName.endsWith('.md') || fileName.endsWith('.markdown')) {
    const parsed = parseFrontmatter(content);
    if (!parsed) {
      return { status: 'invalid', sourceFile: fileName, errors: [{ code: 'missing-frontmatter', detail: 'Markdown handbooks must start with a --- frontmatter block.' }], warnings };
    }
    meta = parsed.meta as unknown as RawMetadata;
    const body = parsed.body;
    const parsedSections = parseMarkdownSections(body);
    sectionsSource = parsedSections;
    errors.push(...parsedSections.errors);
    firstBodyParagraph = parsedSections.preamble || parsedSections.sections[0]?.paragraphs?.[0];
  } else {
    return { status: 'invalid', sourceFile: fileName, errors: [{ code: 'unparseable', detail: 'File is neither valid JSON nor markdown with frontmatter.' }], warnings };
  }
  const preamble = sectionsSource?.preamble ?? '';

  // ---- content type ----
  const contentType = meta.contentType;
  if (contentType !== 'brutal-guide' && contentType !== 'recovery-guide') {
    errors.push({ code: 'invalid-content-type', detail: `contentType must be 'brutal-guide' or 'recovery-guide', got: ${String(contentType)}` });
    return { status: 'invalid', sourceFile: fileName, errors, warnings };
  }

  // ---- enforced editorial status: reject anything claiming otherwise ----
  if (meta.published === true || meta.published === 'true') {
    errors.push({ code: 'import-claims-published', detail: 'Handbook imports can never be published at import time.' });
  }
  if (meta.contentStatus !== undefined && meta.contentStatus !== 'draft') {
    errors.push({ code: 'import-claims-non-draft', detail: `Imported content must start as draft, got: ${String(meta.contentStatus)}` });
  }
  if (meta.provenance !== undefined && meta.provenance !== 'draft-import') {
    errors.push({ code: 'invalid-import-provenance', detail: `Imported content must use provenance 'draft-import', got: ${String(meta.provenance)}` });
  }

  // ---- ids and titles ----
  const id = typeof meta.id === 'string' ? meta.id : '';
  const slug = typeof meta.slug === 'string' ? meta.slug : '';
  const title = typeof meta.title === 'string' ? meta.title : '';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) errors.push({ code: 'invalid-guide-id', detail: String(meta.id) });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push({ code: 'invalid-guide-slug', detail: String(meta.slug) });
  if (title.length < 2 || title.length > 120) errors.push({ code: 'invalid-title', detail: String(meta.title) });
  if (id && context.existingGuideIds.has(id)) errors.push({ code: 'duplicate-guide-id', detail: id });
  if (slug && context.existingGuideSlugs.has(slug)) errors.push({ code: 'duplicate-guide-slug', detail: slug });
  if (typeof meta.version !== 'string' || meta.version.length === 0) errors.push({ code: 'missing-version', detail: 'version is required' });
  if (typeof meta.sourceNote !== 'string' || meta.sourceNote.trim().length === 0) {
    errors.push({ code: 'missing-source-note', detail: 'sourceNote is required so reviewers know where this came from.' });
  }

  // ---- pattern references ----
  const patternIds = splitList(meta.patternIds);
  if (patternIds.length === 0) {
    errors.push({ code: 'missing-pattern-ids', detail: 'At least one pattern id is required.' });
  } else {
    for (const patternId of patternIds) {
      if (!context.knownPatternIds.has(patternId)) errors.push({ code: 'unknown-pattern-id', detail: patternId });
    }
  }

  const relatedGuideIds = splitList(meta.relatedGuideIds);
  for (const relatedGuideId of relatedGuideIds) {
    if (!context.existingGuideIds.has(relatedGuideId) && relatedGuideId !== id) warnings.push({ code: 'unresolved-related-guide', detail: relatedGuideId });
  }

  const baseFields = {
    id,
    slug,
    title,
    subtitle: typeof meta.subtitle === 'string' && meta.subtitle.length > 0 ? meta.subtitle : undefined,
    version: typeof meta.version === 'string' ? meta.version : 'draft',
  };

  const animalId = typeof meta.animalId === 'string' && meta.animalId.length > 0 ? meta.animalId : undefined;
  if (animalId && context.knownAnimalIds && !context.knownAnimalIds.has(animalId)) {
    errors.push({ code: 'unknown-animal-id', detail: animalId });
  }

  let guide: BrutalGuide | RecoveryGuide | null = null;
  if (contentType === 'brutal-guide') {
    const disclaimer = typeof meta.disclaimer === 'string' && meta.disclaimer.length > 0 ? meta.disclaimer : firstBodyParagraph;
    if (disclaimer !== BRUTAL_GUIDE_DISCLAIMER) {
      errors.push({ code: 'missing-satire-disclaimer', detail: 'Brutal guides require the exact satire disclaimer (frontmatter or first body paragraph).' });
    }
    if (sectionsSource && sectionsSource.sections.length > 0 && !sectionsSource.sections.some((section) => section.epistemicLabel === 'satirical-interpretation')) {
      warnings.push({ code: 'no-satire-label', detail: 'No section carries the satirical-interpretation epistemic label.' });
    }
    if (preamble && disclaimer !== preamble) {
      warnings.push({ code: 'preamble-not-section', detail: 'Content before the first ## heading was kept as preamble (disclaimer candidate) and not turned into a section; confirm nothing was lost.' });
    }
    guide = {
      ...baseFields,
      patternIds,
      ...(animalId ? { animalId } : {}),
      sections: sectionsSource?.sections ?? [],
      disclaimer: BRUTAL_GUIDE_DISCLAIMER,
      contentStatus: 'draft',
      editorialReviewRequired: true,
      provenance: 'bodysignal-satire',
      published: false,
    } satisfies BrutalGuide;
    if (!isValidBrutalGuide(guide)) errors.push({ code: 'invalid-brutal-guide', detail: 'Built record failed BrutalGuide validation.' });
  } else {
    const coreTheme = typeof meta.coreTheme === 'string' ? meta.coreTheme : '';
    if (coreTheme.length < 3) errors.push({ code: 'missing-core-theme', detail: 'Recovery guides require a coreTheme.' });
    if (preamble) {
      warnings.push({ code: 'preamble-not-section', detail: 'Content before the first ## heading was kept as preamble and not turned into a section; confirm nothing was lost.' });
    }
    const relatedPracticeIds = splitList(meta.relatedPracticeIds);
    for (const practiceId of relatedPracticeIds) {
      if (context.knownPracticeIds && !context.knownPracticeIds.has(practiceId)) errors.push({ code: 'unknown-practice-id', detail: practiceId });
    }
    guide = {
      ...baseFields,
      patternIds,
      ...(animalId ? { animalId } : {}),
      coreTheme,
      sections: sectionsSource?.sections ?? [],
      relatedPracticeIds,
      relatedToolIds: splitList(meta.relatedToolIds),
      contentStatus: 'draft',
      editorialReviewRequired: true,
      provenance: 'bodysignal-recovery',
      published: false,
    } satisfies RecoveryGuide;
    if (!isValidRecoveryGuide(guide)) errors.push({ code: 'invalid-recovery-guide', detail: 'Built record failed RecoveryGuide validation.' });
  }

  // ---- prohibited claim scan (report only; never rewrite) ----
  // Editorial copy fields are user-facing prose too, so they are scanned
  // alongside the section bodies.
  const editorialCopy = [title, typeof meta.subtitle === 'string' ? meta.subtitle : '', typeof meta.coreTheme === 'string' ? meta.coreTheme : ''].join('\n');
  const bodyText = `${editorialCopy}\n${JSON.stringify(sectionsSource?.sections ?? {})}`;
  for (const hit of scanTextForProhibitedClaims(bodyText)) {
    errors.push({ code: 'prohibited-claim', detail: `"${hit.phrase}" near: ${hit.excerpt.slice(0, 80)}` });
  }

  // ---- broken pairing report ----
  for (const patternId of patternIds) {
    warnings.push({ code: 'pairing-backlink-unverified', detail: `Pattern ${patternId} does not yet reference guide ${id}; set it during editorial review.` });
  }

  if (errors.length > 0 || !guide) {
    return { status: 'invalid', sourceFile: fileName, errors, warnings };
  }
  return {
    status: 'valid',
    sourceFile: fileName,
    record: { guide, contentType, sourceFile: fileName, importedAt: nowIso, sourceNote: typeof meta.sourceNote === 'string' ? meta.sourceNote : undefined, relatedGuideIds },
    errors,
    warnings,
  };
}

function tryParseJson(content: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(content) };
  } catch {
    return { ok: false };
  }
}

/** Builds the import manifest from parsed results. */
export function buildImportManifest(results: HandbookParseResult[], generatedAt: string): ImportManifest {
  const entries: ManifestEntry[] = results.map((result) => ({
    sourceFile: result.sourceFile,
    guideId: result.record?.guide.id ?? null,
    contentType: result.record?.contentType ?? null,
    patternIds: result.record?.guide.patternIds ?? [],
    importedAt: result.record?.importedAt ?? generatedAt,
    validationStatus: result.status,
    editorialStatus: 'editorial-review-required',
    publishedStatus: 'not-published',
    errors: result.errors.map((issue) => `${issue.code}: ${issue.detail}`),
  }));
  return {
    generatedAt,
    entries,
    validCount: entries.filter((entry) => entry.validationStatus === 'valid').length,
    invalidCount: entries.filter((entry) => entry.validationStatus === 'invalid').length,
  };
}
