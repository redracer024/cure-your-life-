// CORPUS-WIDE READER INTEGRITY AUDIT.
//
//   npx tsx scripts/audit-handbook-reader-integrity.ts
//   npx tsx scripts/audit-handbook-reader-integrity.ts --json docs/handbook-reader-integrity.json
//
// Answers one question for every shelved handbook: can it be opened and read
// through without missing chapters, duplicated chapters, broken ordering,
// truncated prose, malformed chapter structure, invisible content, incorrect
// identifiers, or renderer failures?
//
// It uses the application's OWN chain, not a parallel one:
//
//   manuscript source  →  parseHandbookFile()      (the registry's parser)
//   parsed guide       →  listHandbookEntries()    (the shelf's catalog)
//   catalog entry      →  toBook()                 (the paged reader's model)
//   paged book         →  chapterUnits()           (the reader's block model)
//
// The one deliberate duplicate is the SOURCE-side text extraction: it is
// written without reuse of the parser's splitter so that a parser that drops a
// paragraph cannot hide the drop by being the thing that reports it.
//
// Output categories: FAIL (reader correctness at risk, mechanically
// actionable), WARNING (worth a human look, suite stays green), PASS.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  listHandbookEntries,
  chapterKeyForSection,
  type HandbookEntry,
} from '../src/lib/library/handbookCatalog';
import {
  parseHandbookFile,
  type HandbookImportContext,
  type ParsedHandbookRecord,
} from '../src/lib/patterns/handbookImport';
import {
  KNOWN_PRACTICE_IDS,
  PATTERN_DYNAMICS_CATALOG,
  listPublishedBrutalGuides,
  listPublishedRecoveryGuides,
} from '../src/lib/patterns/catalog';
import { isSupersededEdition } from '../src/lib/patterns/handbookEditions';
import { buildHandbookCoverage, chapterNumberFromKey } from '../src/lib/media/handbookCoverage';
import { chapterUnits } from '../src/satire/satireReader';
import { chapterVideoForCardKey, handbookChapterVideoDetail } from '../src/satire/handbookChapterVideos';
import type { Book } from '../src/compare/twoBooks';
import type { ManuscriptChapter } from '../src/compare/compareData';

const HANDBOOK_DIR = 'content-import/pattern-handbooks';
const DRAFT_SOURCES = 'src/lib/patterns/draftSources.ts';
const VIDEO_MAP = 'src/data/handbookChapterVideoMap.json';

type Severity = 'FAIL' | 'WARNING';

interface Issue {
  severity: Severity;
  code: string;
  guideId: string | null;
  detail: string;
}

interface ChapterRow {
  key: string;
  cardKey: string;
  kind: string;
  /** Chapter number the coverage map keys on (from the card key); null = unnumbered matter. */
  number: number | null;
  /** Chapter number the READER looks a clip up by (`s:cN` / `r:cN` from the heading); null = unnumbered. */
  readerNumber: number | null;
  /** The manuscript's own `Chapter N`, when the heading states one. */
  manuscriptNumber: number | null;
  title: string;
  sectionIds: string[];
  units: number;
  words: number;
}

interface HandbookReport {
  guideId: string;
  title: string;
  kind: 'satire' | 'recovery';
  published: boolean;
  sourceFile: string | null;
  catalogPosition: number;
  families: string[];
  source: {
    numberedChapters: number[];
    level2: number;
    level3: number;
    chunks: number;
  } | null;
  parsed: { sections: number; blocks: number };
  book: {
    chapters: number;
    numbered: number;
    unnumbered: number;
    chapterNumbers: number[];
    words: number;
  };
  chapters: ChapterRow[];
  paragraph: { checked: number; missing: string[]; duplicated: string[] };
  issues: Issue[];
}

// --------------------------------------------------------------- utilities

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function frontmatterOf(text: string): { meta: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    meta[line.slice(0, colon).trim()] = line.slice(colon + 1).trim().replace(/^["']|["']$/g, '');
  }
  return { meta, body: text.slice(match[0].length) };
}

/**
 * Independent source-side chunk extraction. Mirrors the manuscript FORMAT, not
 * the parser's implementation: paragraphs are blank-line separated, headings
 * are their own line, list items and table rows are their own chunk. Written
 * this way on purpose so a parser bug can be detected by it.
 */
interface SourceChunk {
  text: string;
  /** A `#`-style heading line (its own block in the model) or body text. */
  kind: 'heading' | 'text';
  /** Manuscript chapter number this chunk belongs to, when it sits under `## Chapter N`. */
  chapter: number | null;
}

function sourceChunks(body: string): SourceChunk[] {
  const chunks: SourceChunk[] = [];
  let buffer: string[] = [];
  let chapter: number | null = null;
  /** True while consecutive `| … |` lines are being folded into one table block. */
  let inTable = false;
  const flush = () => {
    inTable = false;
    if (buffer.length > 0) {
      chunks.push({ text: buffer.join(' '), kind: 'text', chapter });
      buffer = [];
    }
  };
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line === '---') {
      flush();
      continue;
    }
    if (!/^\|.*\|$/.test(line)) inTable = false;
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1].length;
      const text = heading[2].replace(/\s*\[epistemic:[a-z0-9-]+\]\s*$/i, '').trim();
      if (level === 2) chapter = manuscriptNumber(text);
      // The parser only promotes `##`/`###`; a deeper heading stays in prose,
      // hashes and all — keep it verbatim on the source side too.
      if (level <= 3) {
        chunks.push({ text, kind: 'heading', chapter });
        continue;
      }
    }
    if (/^\|.*\|$/.test(line)) {
      if (/^\|[\s:|-]+\|$/.test(line)) continue; // column widths only
      const row = line
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.trim())
        .join(' · ');
      // A table is ONE block: rows join with ` | `, exactly as the model
      // serialises them, so the whole table is compared as one string.
      const previous = chunks[chunks.length - 1];
      if (inTable && previous) {
        previous.text = `${previous.text} | ${row}`;
      } else {
        buffer = buffer.length > 0 ? buffer : [];
        if (buffer.length > 0) flush();
        chunks.push({ text: row, kind: 'text', chapter });
      }
      inTable = true;
      continue;
    }
    if (line.startsWith('- ')) {
      flush();
      chunks.push({ text: line.slice(2).trim(), kind: 'text', chapter });
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      flush();
      chunks.push({ text: line, kind: 'text', chapter });
      continue;
    }
    buffer.push(line);
  }
  flush();
  return chunks
    .map((chunk) => ({ ...chunk, text: normalize(chunk.text) }))
    .filter((chunk) => chunk.text.length > 0);
}

function sourceChapterNumbers(body: string): number[] {
  const numbers: number[] = [];
  for (const line of body.split(/\r?\n/)) {
    const match = /^##\s*chapter\s+(\d+)\b/i.exec(line);
    if (match) numbers.push(Number(match[1]));
  }
  return numbers;
}

function manuscriptNumber(heading: string): number | null {
  const match = /^\s*chapter\s+(\d+)\b/i.exec(heading);
  return match ? Number(match[1]) : null;
}

/** Format family labels for the handbook, read from its source headings. */
function formatFamilies(body: string, isSeed: boolean): string[] {
  const families = new Set<string>();
  const level2 = body.split(/\r?\n/).filter((line) => /^##\s+/.test(line.trim())).map((line) => line.trim());
  if (isSeed) families.add('seed-fixture');
  if (level2.length === 0) families.add('no-level-2-sections');
  if (level2.some((line) => /^##\s*chapter\s+\d+\b/i.test(line))) families.add('chapter-arabic');
  if (level2.some((line) => /^##\s*chapter\s+(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i.test(line))) {
    families.add('chapter-word-numeral');
  }
  if (level2.some((line) => /^##\s*chapter\s+[ivx]+\b/i.test(line))) families.add('chapter-roman-numeral');
  if (level2.some((line) => /^##\s*\d+\.\s/.test(line))) families.add('numbered-heading');
  if (level2.some((line) => /^##\s*(introduction|before we begin|opening)\b/i.test(line))) families.add('introduction');
  if (level2.some((line) => /^##\s*appendix\s+[a-z]\b/i.test(line))) families.add('appendix');
  if (level2.some((line) => /^##\s*(epilogue|conclusion|closing|afterword)\b/i.test(line))) families.add('closing-matter');
  if (level2.some((line) => /^##\s*(field notes|notes|reflection|exercises?)\b/i.test(line))) families.add('notes-or-exercises');
  if (body.split(/\r?\n/).some((line) => /^###\s+/.test(line.trim()))) families.add('subsections');
  if (level2.length > 0 && !level2.some((line) => /^##\s*chapter\s+\d+\b/i.test(line)) && !families.has('numbered-heading')) {
    families.add('unnumbered-level-2');
  }
  return [...families];
}

function cardKeyNumber(cardKey: string): number | null {
  const match = /^\s*[sr]:c(\d+)\s*$/.exec(cardKey);
  const value = match ? Number(match[1]) : 0;
  return Number.isInteger(value) && value > 0 ? value : null;
}

function bookChapters(chapter: ManuscriptChapter): ChapterRow {
  const heading = chapter.sections[0]?.heading ?? '';
  const units = chapterUnits(chapter);
  return {
    key: chapter.key,
    cardKey: chapter.cardKey,
    kind: chapter.kind,
    number: chapter.kind === 'chapter' ? chapterNumberFromKey(chapter.key) : null,
    readerNumber: chapter.kind === 'chapter' ? cardKeyNumber(chapter.cardKey) : null,
    manuscriptNumber: manuscriptNumber(heading),
    title: chapter.title,
    sectionIds: chapter.sections.map((section) => section.id),
    units: units.length,
    words: chapter.words,
  };
}

/**
 * Everything the paged reader can print for a handbook, normalized.
 *
 * `withTitle: false` drops the masthead text, so a heading that deliberately
 * echoes the book's own title is not counted as duplicated prose.
 */
function renderedText(book: Book, disclaimer: string | null, withTitle = true): string {
  const parts: string[] = [];
  if (disclaimer) parts.push(disclaimer);
  if (withTitle) parts.push(book.title, book.subtitle);
  for (const chapter of book.chapters) {
    for (const section of chapter.sections) {
      parts.push(section.heading);
      for (const block of section.blocks) parts.push(block.text);
    }
  }
  return normalize(parts.join(' '));
}

export interface AuditResult {
  totals: {
    handbooks: number;
    drafts: number;
    seedFixtures: number;
    numberedChapters: number;
    unnumberedMatter: number;
    cards: number;
    words: number;
    /** Chapters whose source word count was compared with the reader's. */
    chapterWordChecks: number;
  };
  familyCounts: Record<string, number>;
  video: {
    mappedGuides: number;
    mappedChapters: number;
    resolved: number;
    unresolved: string[];
    ambiguous: string[];
  };
  issues: Issue[];
  handbooks: HandbookReport[];
  /** The coverage dashboard's own model, over this corpus. */
  coverage: {
    handbooks: number;
    chapters: number;
    chaptersWithVideo: number;
    handbooksWithClips: number;
    competingChapters: number;
    unmatchedObjects: number;
    bucketObjects: number;
  };
}

/** The whole audit, pure with respect to the repository: it only reads. */
export function auditHandbookCorpus(): AuditResult {
  // ------------------------------------------------------- corpus discovery

  const draftSourceText = readFileSync(DRAFT_SOURCES, 'utf8');
  const registeredSources = [...draftSourceText.matchAll(/\{\s*fileName:\s*'([^']+)',\s*raw:/g)].map((match) => match[1]);
  const onDisk = readdirSync(HANDBOOK_DIR).filter((name) => name.endsWith('.md')).sort();

  const issues: Issue[] = [];
  const addIssue = (severity: Severity, code: string, guideId: string | null, detail: string) => {
    issues.push({ severity, code, guideId, detail });
  };

  if (registeredSources.length === 0) {
    addIssue('FAIL', 'registry-empty', null, `No registered sources found in ${DRAFT_SOURCES}.`);
  }
  for (const file of registeredSources) {
    if (!onDisk.includes(file)) addIssue('FAIL', 'registered-source-missing', null, `${file} is registered but not on disk.`);
  }
  for (const file of onDisk) {
    if (registeredSources.includes(file)) continue;
    // A declared earlier edition is deliberately unserved; anything else that is
    // on disk but unregistered is a manuscript the shelf cannot open.
    const parsed = parseHandbookFile(join(HANDBOOK_DIR, file), readFileSync(join(HANDBOOK_DIR, file), 'utf8'), emptyContext());
    const guideId = parsed.record?.guide.id ?? null;
    if (guideId && isSupersededEdition(guideId, file)) continue;
    addIssue('FAIL', 'unregistered-source', guideId, `${file} exists in the manuscript folder but is not registered in draftSources.ts, so no reader can open it.`);
  }

  function emptyContext(): HandbookImportContext {
    return {
      knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
      knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
      knownPracticeIds: KNOWN_PRACTICE_IDS,
      existingGuideIds: new Set<string>(),
      existingGuideSlugs: new Set<string>(),
    };
  }

  // The registry parses every registered source with one shared context, so
  // remaining guide-id collisions surface exactly as the app surfaces them.
  const context = emptyContext();
  const records: ParsedHandbookRecord[] = [];
  const servedBy = new Map<string, string>();
  const sourceMeta = new Map<string, { body: string; raw: string }>();
  for (const file of registeredSources) {
    const path = join(HANDBOOK_DIR, file);
    const raw = readFileSync(path, 'utf8');
    sourceMeta.set(file, { body: frontmatterOf(raw).body, raw });
    const parsed = parseHandbookFile(file, raw, context);
    if (parsed.status !== 'valid' || !parsed.record) {
      addIssue(
        'FAIL',
        'source-parse-failed',
        null,
        `${file}: ${parsed.errors.map((error) => `${error.code}: ${error.detail}`).join('; ')}`,
      );
      continue;
    }
    const guideId = parsed.record.guide.id;
    const previous = servedBy.get(guideId);
    if (previous) {
      addIssue('FAIL', 'duplicate-guide-id', guideId, `${file} and ${previous} both claim this guide id; the registry refuses to load any handbook.`);
      continue;
    }
    servedBy.set(guideId, file);
    records.push(parsed.record);
  }

  const entries = listHandbookEntries(null, records);
  const publishedSeeds = [...listPublishedBrutalGuides(), ...listPublishedRecoveryGuides()];

  // One entry per guide id is what the shelf and the reader resolve on.
  const entryById = new Map<string, HandbookEntry>();
  for (const entry of entries) {
    if (entryById.has(entry.guideId)) {
      addIssue('FAIL', 'duplicate-catalog-entry', entry.guideId, 'Two shelf entries share this guide id; a shelf card could open the wrong book.');
    }
    entryById.set(entry.guideId, entry);
  }

  // Every readable manuscript and every published guide must be reachable on the
  // shelf: a record the catalog drops is a handbook no reader route can open.
  for (const record of records) {
    if (!entryById.has(record.guide.id)) {
      addIssue('FAIL', 'record-not-shelved', record.guide.id, `${record.sourceFile} parses but no shelf entry exposes it.`);
    }
  }
  for (const guide of publishedSeeds) {
    if (!entryById.has(guide.id)) {
      addIssue('FAIL', 'published-guide-not-shelved', guide.id, 'A published guide is missing from the shelf catalog.');
    }
  }

  // ------------------------------------------------------------------- audit

  const handbookReports: HandbookReport[] = [];
  let chapterWordChecks = 0;

  entries.forEach((entry, catalogPosition) => {
    const guideId = entry.guideId;
    const book = entry.book;
    const localIssues: Issue[] = [];
    const note = (severity: Severity, code: string, detail: string) => {
      localIssues.push({ severity, code, guideId, detail });
      addIssue(severity, code, guideId, detail);
    };

    // The guide the catalog entry was built from (for section/block counts).
    const seed = publishedSeeds.find((guide) => guide.id === guideId);
    const record = records.find((candidate) => candidate.guide.id === guideId);
    const guide = (seed ?? record?.guide) as { sections?: readonly { blocks?: unknown[]; paragraphs?: unknown[]; bullets?: unknown[] }[] } | undefined;
    const sourceFile = record?.sourceFile ?? null;
    const source = sourceFile ? sourceMeta.get(sourceFile) ?? null : null;

    const chapters = book.chapters.map(bookChapters);
    const numbered = chapters.filter((chapter) => chapter.number !== null);
    const rendered = renderedText(book, entry.disclaimer);
    const renderedBody = renderedText(book, entry.disclaimer, false);

    // --- identity ---
    const seenKeys = new Set<string>();
  for (const chapter of chapters) {
    if (seenKeys.has(chapter.key)) note('FAIL', 'duplicate-chapter-key', `Chapter key "${chapter.key}" appears twice.`);
    seenKeys.add(chapter.key);
  }
  // `cardKey` is the cross-book/clip lookup identity (`s:c7`, `r:introduction`).
  // Only numbered and named matter get a unique one; several unnumbered
  // sections legitimately share `:opening`. Reported, never repaired: no
  // consumer keys on those, and renaming them is an editorial decision.
  const cardKeys = new Map<string, number>();
  for (const chapter of chapters) cardKeys.set(chapter.cardKey, (cardKeys.get(chapter.cardKey) ?? 0) + 1);
  for (const [cardKey, count] of cardKeys) {
    if (count > 1 && !/:[a-z-]*c\d+$/.test(cardKey)) {
      note('WARNING', 'shared-card-key', `${count} unnumbered cards share the identity "${cardKey}" (opening/other matter only; no clip lookup uses it).`);
    }
  }
    const seenSections = new Map<string, string>();
    for (const chapter of chapters) {
      for (const sectionId of chapter.sectionIds) {
        const previous = seenSections.get(sectionId);
        if (previous) note('FAIL', 'duplicate-section-id', `Section "${sectionId}" appears in both "${previous}" and "${chapter.key}".`);
        seenSections.set(sectionId, chapter.key);
      }
    }
    const numbersSeen = new Map<number, string[]>();
    for (const chapter of numbered) {
      numbersSeen.set(chapter.number as number, [...(numbersSeen.get(chapter.number as number) ?? []), chapter.key]);
    }
    for (const [number, keys] of numbersSeen) {
      if (keys.length > 1) {
        note('FAIL', 'duplicate-chapter-number', `Chapter ${number} resolves to ${keys.length} cards (${keys.join(', ')}); the clip map and the chapter list cannot tell them apart.`);
      }
    }
    const titlesSeen = new Map<string, number>();
    for (const chapter of chapters) {
      const title = normalize(chapter.title).toLowerCase();
      if (!title) {
        note('FAIL', 'empty-chapter-title', `Card "${chapter.key}" has no title.`);
        continue;
      }
      titlesSeen.set(title, (titlesSeen.get(title) ?? 0) + 1);
    }
    for (const [title, count] of titlesSeen) {
      if (count > 1) note('WARNING', 'duplicate-chapter-title', `${count} cards are titled "${title}".`);
    }

    // --- structure / body ---
    for (const chapter of chapters) {
      const source = book.chapters.find((candidate) => candidate.key === chapter.key);
      if (source) {
        const unitWords = chapterUnits(source)
          .filter((unit) => unit.kind !== 'subhead')
          .reduce((sum, unit) => sum + words(unit.text), 0);
        const blockWords = source.sections.reduce(
          (sum, section) => sum + section.blocks.reduce((inner, block) => inner + words(block.text), 0),
          0,
        );
        if (unitWords !== blockWords) {
          note('FAIL', 'block-model-drops-text', `Card "${chapter.key}" holds ${blockWords} words but the reader's block model carries ${unitWords}.`);
        }
      }
      if (chapter.units === 0) note('FAIL', 'chapter-without-blocks', `Card "${chapter.key}" ("${chapter.title}") carries no printable block.`);
      else if (chapter.words === 0) note('FAIL', 'chapter-without-text', `Card "${chapter.key}" has blocks but no words.`);
      else if (chapter.words < 40 && chapter.kind === 'chapter') note('WARNING', 'very-short-chapter', `Chapter "${chapter.title}" is ${chapter.words} words.`);
    }

    // --- chapter numbering (manuscript vs rendered) ---
    const renderedNumbers = numbered.map((chapter) => chapter.number as number);
    const manuscriptNumbers = numbered.map((chapter) => chapter.manuscriptNumber).filter((value): value is number => value !== null);
    for (const chapter of numbered) {
      if (chapter.manuscriptNumber !== null && chapter.manuscriptNumber !== chapter.number) {
        note(
          'FAIL',
          'chapter-number-mismatch',
          `Card "${chapter.key}" is addressed as chapter ${chapter.number} but its heading says chapter ${chapter.manuscriptNumber}.`,
        );
      }
      // The dashboard addresses a chapter by its card key (the section id), the
      // reader by `s:cN` / `r:cN` (the heading). If those disagree, the coverage
      // panel and the reader are talking about different chapters.
      if (chapter.readerNumber !== chapter.number) {
        note(
          'FAIL',
          'chapter-identity-drift',
          `Card "${chapter.key}" is chapter ${chapter.number} for the clip map but chapter ${chapter.readerNumber} for the reader.`,
        );
      }
    }
    const gaps = (numbers: number[]): number[] => {
      const unique = [...new Set(numbers)].sort((a, b) => a - b);
      const missing: number[] = [];
      for (let value = 1; value <= (unique[unique.length - 1] ?? 0); value += 1) {
        if (!unique.includes(value)) missing.push(value);
      }
      return missing;
    };
    const bookGaps = gaps(renderedNumbers);
    if (bookGaps.length > 0) note('FAIL', 'chapter-number-gap', `Rendered chapter numbers skip ${bookGaps.join(', ')}.`);
    for (let index = 1; index < renderedNumbers.length; index += 1) {
      if (renderedNumbers[index] <= renderedNumbers[index - 1]) {
        note('FAIL', 'chapter-order', `Chapter ${renderedNumbers[index]} is rendered after chapter ${renderedNumbers[index - 1]}.`);
        break;
      }
    }
    const firstChapterIndex = chapters.findIndex((chapter) => chapter.kind === 'chapter');
    if (firstChapterIndex > 0 && chapters.slice(firstChapterIndex).some((chapter) => chapter.kind === 'opening')) {
      note('FAIL', 'opening-after-chapter', 'Front matter is rendered after the first chapter.');
    }
    // A chapter's own heading must not be repeated as its first line of prose.
    for (const chapter of chapters) {
      const section = book.chapters.find((candidate) => candidate.key === chapter.key)?.sections[0];
      const firstBlock = section?.blocks[0]?.text;
      if (firstBlock && normalize(firstBlock) === normalize(chapter.title)) {
        note('WARNING', 'heading-repeated-in-prose', `Card "${chapter.key}" repeats its heading as its first line of prose.`);
      }
    }

    // --- source vs parsed vs rendered ---
    let sourceReport: HandbookReport['source'] = null;
    const missingChunks: string[] = [];
    const duplicatedChunks: string[] = [];
    if (source) {
      const body = source.body;
      const sourceNumbers = sourceChapterNumbers(body);
      const chunks = sourceChunks(body);
      sourceReport = {
        numberedChapters: sourceNumbers,
        level2: body.split(/\r?\n/).filter((line) => /^##\s+/.test(line.trim())).length,
        level3: body.split(/\r?\n/).filter((line) => /^###\s+/.test(line.trim())).length,
        chunks: chunks.length,
      };
      if (sourceNumbers.length !== renderedNumbers.length) {
        note(
          'FAIL',
          'source-render-chapter-count',
          `Source has ${sourceNumbers.length} numbered chapters (${sourceNumbers.join(',')}); the reader renders ${renderedNumbers.length} (${renderedNumbers.join(',')}).`,
        );
      } else if (sourceNumbers.join(',') !== renderedNumbers.join(',')) {
        note(
          'FAIL',
          'source-render-chapter-identity',
          `Source chapters ${sourceNumbers.join(',')} ≠ rendered chapters ${renderedNumbers.join(',')}.`,
        );
      }
    // Numbering styles the model does not recognise. Content is unaffected —
    // every section still becomes a card — but those chapters are addressed as
    // unnumbered matter, so they are excluded from the clip denominator and
    // print as "opening" in the contents. Reported, never silently renumbered.
    const spelled = body.split(/\r?\n/).filter((line) => /^##\s*chapter\s+(?!\d)([a-z]+)\b/i.test(line.trim())).length;
    const dotted = body.split(/\r?\n/).filter((line) => /^##\s*\d+\.\s+/.test(line.trim())).length;
    if (spelled >= 2) {
      note('WARNING', 'unrecognized-chapter-numbering', `${spelled} headings say "Chapter <word>" (spelled numerals); the model addresses them as unnumbered matter.`);
    }
    if (dotted >= 2) {
      note('WARNING', 'unrecognized-chapter-numbering', `${dotted} headings are numbered "## N." rather than "## Chapter N"; the model addresses them as unnumbered matter.`);
    }

    // Every `##`/`###` heading is one parsed section; a shortfall means the
    // parser dropped a section (or a card silently swallowed a chapter).
      const expectedSections = sourceReport.level2 + sourceReport.level3;
      if (expectedSections !== (guide?.sections?.length ?? 0)) {
        note(
          'FAIL',
          'source-parsed-section-count',
          `Source has ${expectedSections} sections (${sourceReport.level2} × ## + ${sourceReport.level3} × ###); the parser produced ${guide?.sections?.length ?? 0}.`,
        );
      }

    // --- paragraph preservation (source → the text the reader can print) ---
    for (const chunk of chunks) {
      if (chunk.text.length < 3) continue;
      if (!rendered.includes(chunk.text)) missingChunks.push(chunk.text.slice(0, 160));
    }
    if (missingChunks.length > 0) {
      note('FAIL', 'source-text-not-rendered', `${missingChunks.length} source chunk(s) never reach the reader, e.g. "${missingChunks[0]}".`);
    }
    // Duplicated prose: a long source chunk that appears more than once in the
    // rendered BODY was introduced by parsing or pagination, not by the author.
    for (const chunk of chunks) {
      if (chunk.text.length < 60) continue;
      const first = renderedBody.indexOf(chunk.text);
      if (first === -1) continue;
      if (renderedBody.indexOf(chunk.text, first + chunk.text.length) !== -1) duplicatedChunks.push(chunk.text.slice(0, 120));
    }
    // Per-chapter word counts: the strongest source↔render check available
    // without a browser. Each `## Chapter N` owns the body text up to the next
    // `##`; the reader's card must carry exactly that many words. A chapter
    // that inherited its neighbour's text, lost a paragraph, or doubled one
    // cannot pass this.
    const wordsBySourceChapter = new Map<number, number>();
    for (const chunk of chunks) {
      if (chunk.kind !== 'text' || chunk.chapter === null) continue;
      wordsBySourceChapter.set(chunk.chapter, (wordsBySourceChapter.get(chunk.chapter) ?? 0) + words(chunk.text));
    }
    for (const chapter of numbered) {
      const expected = wordsBySourceChapter.get(chapter.number as number);
      if (expected === undefined) continue;
      chapterWordChecks += 1;
      if (expected !== chapter.words) {
        note(
          'FAIL',
          'chapter-word-count-drift',
          `Chapter ${chapter.number} ("${chapter.title}") holds ${chapter.words} words in the reader and ${expected} in the manuscript.`,
        );
      }
    }
      if (duplicatedChunks.length > 0) {
        note('WARNING', 'duplicated-prose', `${duplicatedChunks.length} long chunk(s) appear more than once in the rendered book, e.g. "${duplicatedChunks[0]}".`);
      }
      // Content the parser keeps but no reader path prints.
      for (const section of guide?.sections ?? []) {
        const sectionLike = section as { id?: string; heading?: string; blocks?: { text?: string }[]; paragraphs?: string[]; bullets?: string[] };
        const texts = [
          ...(sectionLike.blocks ?? []).map((block) => block.text ?? ''),
          ...(sectionLike.paragraphs ?? []),
          ...(sectionLike.bullets ?? []),
        ].map(normalize).filter(Boolean);
        for (const text of texts) {
          if (text.length >= 20 && !rendered.includes(text)) {
            note('FAIL', 'parsed-text-not-rendered', `Section "${sectionLike.heading ?? sectionLike.id}" holds text the reader never prints: "${text.slice(0, 120)}".`);
          }
        }
      }
    }

    // --- prose hygiene ---
    const flags: { code: string; pattern: RegExp; detail: string }[] = [
      { code: 'literal-markdown-strong', pattern: /\*\*/, detail: 'literal ** remains in rendered prose' },
      { code: 'literal-markdown-link', pattern: /\]\(/, detail: 'literal markdown link remains in rendered prose' },
      { code: 'literal-markdown-heading', pattern: /(^|\s)#{1,6}\s/, detail: 'literal heading hashes remain in rendered prose' },
      { code: 'literal-epistemic-marker', pattern: /\[epistemic:/i, detail: 'an epistemic marker leaked into rendered prose' },
      { code: 'replacement-character', pattern: /\uFFFD/, detail: 'U+FFFD replacement character in rendered prose' },
      { code: 'html-fragment', pattern: /<\/?[a-z][^>]{0,40}>/i, detail: 'markup fragment in rendered prose' },
    ];
    for (const flag of flags) {
      if (flag.pattern.test(rendered)) note('WARNING', flag.code, flag.detail);
    }

    // --- navigation model ---
    for (const chapter of chapters) {
      if (chapterKeyForSection(book, chapter.key) !== chapter.key) {
        note('FAIL', 'chapter-key-unresolvable', `Card "${chapter.key}" is not resolvable as a chapter key.`);
      }
      for (const sectionId of chapter.sectionIds) {
        if (chapterKeyForSection(book, sectionId) !== chapter.key) {
          note('FAIL', 'section-key-unresolvable', `Section "${sectionId}" does not resolve to its card "${chapter.key}".`);
        }
      }
    }
    if (chapters.length > 0) {
      const first = chapters[0];
      const last = chapters[chapters.length - 1];
      if (chapterKeyForSection(book, first.key) === null) note('FAIL', 'first-chapter-unopenable', `First card "${first.key}" cannot be opened.`);
      if (chapterKeyForSection(book, last.key) === null) note('FAIL', 'last-chapter-unopenable', `Last card "${last.key}" cannot be opened.`);
    } else {
      note('FAIL', 'book-without-chapters', 'The book has no chapters at all.');
    }

    handbookReports.push({
      guideId,
      title: entry.title,
      kind: entry.kind,
      published: entry.published,
      sourceFile,
      catalogPosition,
      families: formatFamilies(source?.body ?? '', Boolean(seed)),
      source: sourceReport,
      parsed: {
        sections: guide?.sections?.length ?? 0,
        blocks: (guide?.sections ?? []).reduce(
          (sum, section) =>
            sum +
            ((section as { blocks?: unknown[] }).blocks?.length ??
              ((section as { paragraphs?: unknown[] }).paragraphs?.length ?? 0) +
                ((section as { bullets?: unknown[] }).bullets?.length ?? 0)),
          0,
        ),
      },
      book: {
        chapters: chapters.length,
        numbered: numbered.length,
        unnumbered: chapters.length - numbered.length,
        chapterNumbers: renderedNumbers,
        words: book.words,
      },
      chapters,
      paragraph: { checked: sourceReport?.chunks ?? 0, missing: missingChunks, duplicated: duplicatedChunks },
      issues: localIssues,
    });
  });

  // ------------------------------------------------------- video-map cross-check

  const videoMap = JSON.parse(readFileSync(VIDEO_MAP, 'utf8')) as {
    guides: Record<string, Record<string, { key: string }>>;
  };
  const mappedGuides = Object.keys(videoMap.guides);
  let mappedChapters = 0;
  let mappedResolved = 0;
  const mappedUnresolved: string[] = [];
  const mappedAmbiguous: string[] = [];
  for (const guideId of mappedGuides) {
    const report = handbookReports.find((candidate) => candidate.guideId === guideId);
    if (!report) {
      addIssue('FAIL', 'video-map-guide-missing', guideId, 'The clip map holds chapters for a handbook the shelf does not shelve.');
      continue;
    }
    for (const chapter of Object.keys(videoMap.guides[guideId])) {
      mappedChapters += 1;
      const number = Number(chapter);
      const rows = report.chapters.filter((row) => row.number === number);
      if (rows.length === 1) {
        mappedResolved += 1;
        // The reader resolves this chapter's clip from the CARD KEY, the coverage
        // panel from the chapter number. Both must name the same object.
        const cardKey = rows[0].cardKey;
        const readerClip = chapterVideoForCardKey(guideId, cardKey);
        const mappedClip = handbookChapterVideoDetail(guideId, number);
        if (!readerClip || readerClip.url.split('/').pop() !== mappedClip?.key.split('/').pop()) {
          addIssue(
            'FAIL',
            'video-reader-lookup-mismatch',
            guideId,
            `Chapter ${number} (card "${cardKey}") serves ${mappedClip?.key ?? 'nothing'} to the coverage panel but ${readerClip?.url ?? 'nothing'} to the reader.`,
          );
        }
        continue;
      }
      if (rows.length === 0) mappedUnresolved.push(`${guideId}#${number}`);
      else mappedAmbiguous.push(`${guideId}#${number} (${rows.map((row) => row.key).join(', ')})`);
    }
  }
  if (mappedUnresolved.length > 0) {
    addIssue('FAIL', 'video-map-chapter-unresolved', null, `${mappedUnresolved.length} mapped chapter(s) do not resolve to exactly one reader chapter: ${mappedUnresolved.slice(0, 8).join(', ')}.`);
  }
  if (mappedAmbiguous.length > 0) {
    addIssue('FAIL', 'video-map-chapter-ambiguous', null, `${mappedAmbiguous.length} mapped chapter(s) resolve to more than one reader chapter: ${mappedAmbiguous.slice(0, 8).join(', ')}.`);
  }

  // ------------------------------------------------------------------ report

  const totals = {
    handbooks: handbookReports.length,
    drafts: handbookReports.filter((report) => report.sourceFile !== null).length,
    seedFixtures: handbookReports.filter((report) => report.sourceFile === null).length,
    numberedChapters: handbookReports.reduce((sum, report) => sum + report.book.numbered, 0),
    unnumberedMatter: handbookReports.reduce((sum, report) => sum + report.book.unnumbered, 0),
    cards: handbookReports.reduce((sum, report) => sum + report.book.chapters, 0),
    words: handbookReports.reduce((sum, report) => sum + report.book.words, 0),
    chapterWordChecks,
  };
  const familyCounts: Record<string, number> = {};
  for (const report of handbookReports) {
    for (const family of report.families) familyCounts[family] = (familyCounts[family] ?? 0) + 1;
  }

  const failIssues = issues.filter((issue) => issue.severity === 'FAIL');
  const warningIssues = issues.filter((issue) => issue.severity === 'WARNING');

  const coverage = buildHandbookCoverage(entries).overview;

  return {
    totals,
    familyCounts,
    coverage: {
      handbooks: coverage.handbooks,
      chapters: coverage.chapters,
      chaptersWithVideo: coverage.chaptersWithVideo,
      handbooksWithClips: coverage.programmedHandbooks,
      competingChapters: coverage.chaptersWithAlternates,
      unmatchedObjects: coverage.unmatchedObjects,
      bucketObjects: coverage.bucketObjects,
    },
    video: {
      mappedGuides: mappedGuides.length,
      mappedChapters,
      resolved: mappedResolved,
      unresolved: mappedUnresolved,
      ambiguous: mappedAmbiguous,
    },
    issues: [...failIssues, ...warningIssues],
    handbooks: handbookReports,
  };
}

const isCli = process.argv[1] !== undefined && process.argv[1].endsWith('audit-handbook-reader-integrity.ts');
const jsonFlag = process.argv.indexOf('--json');

if (isCli) {
  const result = auditHandbookCorpus();
  const { totals, familyCounts, video } = result;
  const failIssues = result.issues.filter((issue) => issue.severity === 'FAIL');
  const warningIssues = result.issues.filter((issue) => issue.severity === 'WARNING');

  if (jsonFlag >= 0) {
    const target = process.argv[jsonFlag + 1] ?? 'docs/handbook-reader-integrity.json';
    writeFileSync(target, `${JSON.stringify({ generatedAt: new Date().toISOString(), ...result }, null, 2)}\n`);
  }

  console.log(`Handbook reader integrity`);
  console.log(`  handbooks       ${totals.handbooks} (${totals.drafts} manuscripts + ${totals.seedFixtures} seed fixtures)`);
  console.log(`  chapters        ${totals.numberedChapters} numbered, ${totals.unnumberedMatter} unnumbered cards, ${totals.words} words`);
  console.log(`  word parity     ${totals.chapterWordChecks} chapters compared word-for-word with their manuscript`);
  console.log(`  format families ${Object.entries(familyCounts).sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name}:${count}`).join(' ')}`);
  console.log(`  video map       ${video.resolved}/${video.mappedChapters} mapped chapters resolve to exactly one reader chapter`);
  console.log(`  coverage model  ${result.coverage.chaptersWithVideo}/${result.coverage.chapters} chapters, ${result.coverage.handbooksWithClips} handbooks with clips, ${result.coverage.competingChapters} competing, ${result.coverage.unmatchedObjects} unmatched objects`);
  console.log(`  issues          ${failIssues.length} FAIL, ${warningIssues.length} WARNING`);

  const printGrouped = (severity: Severity) => {
    const group = result.issues.filter((issue) => issue.severity === severity);
    if (group.length === 0) return;
    console.log(`\n${severity}`);
    const byCode = new Map<string, Issue[]>();
    for (const issue of group) byCode.set(issue.code, [...(byCode.get(issue.code) ?? []), issue]);
    for (const [code, issues] of byCode) {
      console.log(`  ${code} × ${issues.length}`);
      for (const issue of issues.slice(0, 8)) console.log(`    ${issue.guideId ?? 'corpus'}: ${issue.detail}`);
      if (issues.length > 8) console.log(`    … ${issues.length - 8} more`);
    }
  };
  printGrouped('FAIL');
  printGrouped('WARNING');

  console.log(`\n${failIssues.length === 0 ? 'PASS' : 'FAIL'} — ${totals.handbooks} handbooks, ${totals.numberedChapters} chapters audited.`);
  process.exit(failIssues.length === 0 ? 0 : 1);
}
