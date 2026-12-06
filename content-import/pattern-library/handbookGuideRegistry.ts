// HANDBOOK GUIDE REGISTRY — one resolution of "which manuscript is this guide",
// for the NODE-side tools that read the manuscripts directly.
//
// The app already resolves this question at runtime: `src/lib/patterns/
// handbookEditions` declares the editions and `draftRegistry` refuses to serve
// two sources under one guide id. The scripts and harnesses that read
// `content-import/pattern-handbooks/` on disk did not — each of them kept "the
// first file in filename order" for a duplicated guide id, which is not a
// resolution rule. It only looked like one:
//
//   `look-what-i-did-for-you.md`   (16 chapters, first edition, superseded)
//   `the-complete-morons-…md`      (18 chapters, second edition, primary)
//
// Both carry `id: brutal-martyr-ledger`. Sorted alphabetically the superseded
// edition wins, so the media harness counted 1,240 chapters while the reader
// served 1,242 — the same app, two answers, decided by a filename.
//
// This module makes the declaration authoritative and filename order
// irrelevant. A source resolves to a guide id through ONE of:
//
//   1. the editorial ledger (`editorial-status.json` → `sourceFile`) — the
//      file the editorial record names for that guide id;
//   2. the edition declaration (`handbookEditions.ts` → `primary: true`).
//
// Both are consulted. They must agree; if they disagree, nothing is resolved
// for that guide. Two sources for one guide id with no declaration naming the
// primary is an AMBIGUOUS identity, not a tie to break: it is reported, the
// guide is withheld, and every caller that matches clips against the registry
// sees the problem instead of a silently wrong book.
//
// NODE-ONLY: reads the manuscript folder. Never imported by browser code.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { HandbookGuideRecord } from '../../src/lib/media/handbookVideoSync';
import type { ManifestHandbookRef } from '../../src/lib/media/videoManifestImport';
import {
  handbookEditionsFor,
  listHandbookEditionResolutions,
  type HandbookEdition,
  type HandbookEditionResolution,
} from '../../src/lib/patterns/handbookEditions';

/** The single approved manuscript folder (same value as handbookSourceDiscovery). */
export const HANDBOOK_DIR = 'content-import/pattern-handbooks';
/** The editorial ledger that declares each guide id's approved source file. */
export const EDITORIAL_LEDGER_PATH = `${HANDBOOK_DIR}/editorial-status.json`;

/** One manuscript file as the registry reads it. */
export interface HandbookSourceFile {
  fileName: string;
  guideId: string;
  contentType: string;
  /** Frontmatter `patternIds`, split on commas. */
  patternIds: string[];
  /** Manuscript chapter numbers, from `## Chapter N` headings. */
  chapters: number[];
  slug: string;
}

/** A declared non-primary edition that is present on disk. */
export interface SupersededHandbookSource {
  guideId: string;
  fileName: string;
  label: string;
  note: string | null;
}

export type HandbookIdentityCode =
  /** Several files claim one guide id and nothing declares which is served. */
  | 'missing-primary'
  /** The declared source file is not in the manuscript folder. */
  | 'primary-missing-source'
  /** The editorial ledger and the edition declaration name different files. */
  | 'ledger-edition-disagreement'
  /** A second file claims a guide id without being declared as an edition of it. */
  | 'duplicate-guide-id'
  /** A declared non-primary edition is the only source on disk. */
  | 'superseded-listed-as-primary'
  /** A declaration calls a file non-primary while also serving it. */
  | 'primary-marked-superseded'
  /** Frontmatter that cannot be matched safely (no id, unknown contentType). */
  | 'malformed-source';

export interface HandbookIdentityProblem {
  code: HandbookIdentityCode;
  guideId: string | null;
  detail: string;
}

export interface HandbookIdentityInput {
  sources: readonly HandbookSourceFile[];
  /** `{ guideId, sourceFile }` records from the editorial ledger. */
  ledger: readonly { guideId: string; sourceFile?: string | null }[];
  /** Edition declarations (default: `handbookEditions.ts`). */
  editions?: readonly HandbookEditionResolution[];
}

export interface HandbookGuideResolution {
  /** Exactly one record per guide id: the edition the app serves. */
  guides: HandbookGuideRecord[];
  sources: HandbookSourceFile[];
  /** Declared earlier editions present on disk, and therefore not served. */
  superseded: SupersededHandbookSource[];
  /** Identity faults that make matching unsafe. Non-empty ⇒ do not match. */
  problems: HandbookIdentityProblem[];
  /** Informational: a declared source that is absent, an unmatched ledger row. */
  notes: string[];
  /** guideId → the file that resolved for it. */
  primaryByGuideId: Map<string, string>;
  byGuideId: Map<string, HandbookGuideRecord>;
}

function slugOf(fileName: string): string {
  return fileName.replace(/\.md$/, '');
}

/** Parse the frontmatter subset the registry needs. Pure. */
export function parseHandbookSource(fileName: string, text: string): HandbookSourceFile {
  const head = text.slice(0, 4000);
  const meta: Record<string, string> = {};
  for (const line of head.split('\n')) {
    const match = /^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/.exec(line);
    if (match?.[1]) meta[match[1]] = (match[2] ?? '').trim().replace(/^["']|["']$/g, '');
  }
  const body = text.replace(/^---[\s\S]*?\n---\n?/, '');
  return {
    fileName,
    guideId: meta.id ?? '',
    contentType: meta.contentType ?? '',
    patternIds: (meta.patternIds ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    chapters: manuscriptChapters(body),
    slug: slugOf(fileName),
  };
}

/** `## Chapter N` headings, in document order. */
export function manuscriptChapters(body: string): number[] {
  const numbers: number[] = [];
  for (const line of body.split('\n')) {
    const match = /^##\s*chapter\s+(\d+)\b/i.exec(line);
    if (match) numbers.push(Number(match[1]));
  }
  return numbers;
}

interface DeclaredPrimary {
  fileName: string | null;
  fromLedger: string | null;
  fromEdition: string | null;
  editions: readonly HandbookEdition[];
}

function declaredPrimary(
  guideId: string,
  ledger: readonly { guideId: string; sourceFile?: string | null }[],
  editions: readonly HandbookEditionResolution[],
): DeclaredPrimary {
  const ledgerRow = ledger.find((row) => row.guideId === guideId);
  const resolution = editions.find((entry) => entry.guideId === guideId);
  const declaredEditions = resolution?.editions ?? [];
  return {
    fileName: null,
    fromLedger: ledgerRow?.sourceFile ?? null,
    fromEdition: declaredEditions.find((edition) => edition.primary)?.sourceFile ?? null,
    editions: declaredEditions,
  };
}

/**
 * Resolve every source to at most one guide id. Pure; `sources` is never
 * mutated and the result does not depend on the order it is given in.
 */
export function resolveGuideIdentities({
  sources,
  ledger,
  editions = [],
}: HandbookIdentityInput): HandbookGuideResolution {
  const problems: HandbookIdentityProblem[] = [];
  const notes: string[] = [];
  const superseded: SupersededHandbookSource[] = [];
  const primaryByGuideId = new Map<string, string>();
  const served: HandbookSourceFile[] = [];

  // Grouped by guide id; every pass below is over a set, never over positions.
  const byGuideId = new Map<string, HandbookSourceFile[]>();
  for (const source of sources) {
    if (source.guideId.length === 0) {
      problems.push({
        code: 'malformed-source',
        guideId: null,
        detail: `${source.fileName} carries no frontmatter \`id:\`, so it cannot be matched to a guide.`,
      });
      continue;
    }
    byGuideId.set(source.guideId, [...(byGuideId.get(source.guideId) ?? []), source]);
  }

  for (const guideId of [...byGuideId.keys()].sort()) {
    const files = [...byGuideId.get(guideId)!].sort((a, b) => a.fileName.localeCompare(b.fileName));
    const declared = declaredPrimary(guideId, ledger, editions);

    // The two declarations must be the same statement, or there is no rule.
    if (declared.fromLedger && declared.fromEdition && declared.fromLedger !== declared.fromEdition) {
      problems.push({
        code: 'ledger-edition-disagreement',
        guideId,
        detail: `the editorial ledger names ${declared.fromLedger} and handbookEditions names ${declared.fromEdition}; neither is served until they agree.`,
      });
      continue;
    }
    const primaryFile = declared.fromLedger ?? declared.fromEdition;

    for (const file of files) {
      const contentTypeOk = ['brutal-guide', 'recovery-guide'].includes(file.contentType);
      if (!contentTypeOk) {
        problems.push({
          code: 'malformed-source',
          guideId,
          detail: `${file.fileName} claims contentType "${file.contentType}"; the sync only maps brutal-guide and recovery-guide.`,
        });
      }
    }

    if (files.length === 1) {
      const only = files[0]!;
      if (primaryFile && primaryFile !== only.fileName) {
        problems.push({
          code: 'primary-missing-source',
          guideId,
          detail: `the declared source for this guide is ${primaryFile}, but only ${only.fileName} is on disk.`,
        });
        continue;
      }
      const edition = declared.editions.find((entry) => entry.sourceFile === only.fileName);
      if (edition && !edition.primary) {
        problems.push({
          code: 'superseded-listed-as-primary',
          guideId,
          detail: `${only.fileName} is declared "${edition.label}" (not primary) yet it is the only source for ${guideId}; the served edition is missing.`,
        });
        continue;
      }
      served.push(only);
      primaryByGuideId.set(guideId, only.fileName);
      continue;
    }

    // More than one file for this guide id. Only an explicit declaration can
    // choose; a tie is reported, never broken by filename order.
    if (!primaryFile) {
      problems.push({
        code: 'missing-primary',
        guideId,
        detail: `${files.length} manuscripts claim ${guideId} (${files
          .map((file) => file.fileName)
          .join(', ')}) and neither editorial-status.json nor handbookEditions.ts declares a primary.`,
      });
      continue;
    }

    const primary = files.find((file) => file.fileName === primaryFile);
    if (!primary) {
      problems.push({
        code: 'primary-missing-source',
        guideId,
        detail: `the declared source for this guide is ${primaryFile}, but the files on disk are ${files
          .map((file) => file.fileName)
          .join(', ')}.`,
      });
      continue;
    }
    const primaryEdition = declared.editions.find((entry) => entry.sourceFile === primaryFile);
    if (primaryEdition && !primaryEdition.primary) {
      problems.push({
        code: 'primary-marked-superseded',
        guideId,
        detail: `${primaryFile} is declared "${primaryEdition.label}" as well as primary; the declaration contradicts itself.`,
      });
      continue;
    }

    let ambiguous = false;
    for (const file of files) {
      if (file.fileName === primaryFile) continue;
      const edition = declared.editions.find((entry) => entry.sourceFile === file.fileName);
      if (edition && !edition.primary) {
        superseded.push({ guideId, fileName: file.fileName, label: edition.label, note: edition.note });
        continue;
      }
      ambiguous = true;
      problems.push({
        code: 'duplicate-guide-id',
        guideId,
        detail: `${file.fileName} claims ${guideId} alongside the served ${primaryFile} without being declared as an earlier edition. Declare it in handbookEditions.ts, or it cannot be told apart from a duplicate.`,
      });
    }
    if (ambiguous) continue;

    for (const edition of declared.editions) {
      if (!edition.primary && !files.some((file) => file.fileName === edition.sourceFile)) {
        notes.push(`${guideId}: declared edition "${edition.label}" (${edition.sourceFile}) is not in the manuscript folder.`);
      }
    }

    served.push(primary);
    primaryByGuideId.set(guideId, primary.fileName);
  }

  // Ledger rows that name no file on disk are the ledger's business, not a
  // matching fault: report them, never invent a source.
  for (const row of ledger) {
    if (!byGuideId.has(row.guideId)) notes.push(`editorial ledger names ${row.guideId}, which has no manuscript on disk.`);
  }

  const guides: HandbookGuideRecord[] = served
    .filter((source) => source.guideId.length > 0)
    .map((source) => ({
      guideId: source.guideId,
      contentType: source.contentType,
      // The sync matches a folder against this string, exactly as before.
      patternId: source.patternIds.join(','),
      chapters: source.chapters,
      sourcePath: join(HANDBOOK_DIR, source.fileName),
    }))
    .sort((a, b) => a.guideId.localeCompare(b.guideId));

  return {
    guides,
    sources: [...sources],
    superseded: superseded.sort((a, b) => a.fileName.localeCompare(b.fileName)),
    problems,
    notes,
    primaryByGuideId,
    byGuideId: new Map(guides.map((guide) => [guide.guideId, guide])),
  };
}

/** Read every manuscript in the approved folder. Order is irrelevant to resolution. */
export function readHandbookSources(dir: string = HANDBOOK_DIR): HandbookSourceFile[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => parseHandbookSource(file, readFileSync(join(dir, file), 'utf8')));
}

/** The editorial ledger's `{ guideId, sourceFile }` rows. Missing file ⇒ none. */
export function readEditorialLedger(
  path: string = EDITORIAL_LEDGER_PATH,
): { guideId: string; sourceFile: string | null }[] {
  let ledger: { entries?: { guideId?: string; sourceFile?: string }[] };
  try {
    ledger = JSON.parse(readFileSync(path, 'utf8')) as typeof ledger;
  } catch {
    return [];
  }
  return (ledger.entries ?? [])
    .filter((entry): entry is { guideId: string; sourceFile?: string } => typeof entry.guideId === 'string')
    .map((entry) => ({ guideId: entry.guideId, sourceFile: entry.sourceFile ?? null }));
}

/**
 * The registry over the repository, resolved once per process.
 *
 * `problems` is the whole point: a caller that matches clips, counts chapters,
 * or imports assignments must treat a non-empty list as "the manuscripts do
 * not resolve" rather than picking a file.
 */
export function loadHandbookGuideRegistry({
  dir = HANDBOOK_DIR,
  ledgerPath = EDITORIAL_LEDGER_PATH,
  editions = listHandbookEditionResolutions(),
}: { dir?: string; ledgerPath?: string; editions?: readonly HandbookEditionResolution[] } = {}): HandbookGuideResolution {
  return resolveGuideIdentities({
    sources: readHandbookSources(dir),
    ledger: readEditorialLedger(ledgerPath),
    editions,
  });
}

/**
 * The handbooks as an importer may name them: one ref per guide id, carrying the
 * served chapters, the declared edition, and the withheld editions' names and
 * chapters. This is what lets a manifest import say "that is the superseded
 * edition" instead of "unknown handbook" or, worse, resolve it silently.
 */
export function manifestHandbookRefs(resolution: HandbookGuideResolution = loadHandbookGuideRegistry()): ManifestHandbookRef[] {
  const byFileName = new Map(resolution.sources.map((source) => [source.fileName, source]));
  return resolution.guides.map((guide) => {
    const sourceFile = resolution.primaryByGuideId.get(guide.guideId) ?? '';
    const source = byFileName.get(sourceFile);
    const editions = handbookEditionsFor(guide.guideId);
    const declared = editions.find((edition) => edition.primary) ?? null;
    const withheld = editions.filter((edition) => !edition.primary);
    const supersededChapters = withheld
      .map((edition) => ({
        label: edition.label,
        sourceFile: edition.sourceFile,
        chapters: (byFileName.get(edition.sourceFile)?.chapters ?? []).filter(
          (chapter) => !guide.chapters.includes(chapter),
        ),
      }))
      .filter((edition) => edition.chapters.length > 0);
    return {
      guideId: guide.guideId,
      slug: source?.slug ?? guide.guideId,
      contentType: guide.contentType as ManifestHandbookRef['contentType'],
      patternIds: (source?.patternIds ?? guide.patternId.split(',')).map((value) => value.trim()).filter(Boolean),
      chapters: guide.chapters,
      ...(declared ? { edition: { label: declared.label, sourceFile: declared.sourceFile } } : {}),
      ...(withheld.length > 0
        ? {
            supersededAliases: withheld.flatMap((edition) => [
              edition.sourceFile,
              edition.sourceFile.replace(/\.md$/, ''),
            ]),
          }
        : {}),
      ...(supersededChapters.length > 0 ? { supersededChapters } : {}),
    } satisfies ManifestHandbookRef;
  });
}

/** One-line summary for a CLI header. */
export function describeResolution(resolution: HandbookGuideResolution): string {
  const parts = [
    `${resolution.guides.length} guides`,
    `${resolution.sources.length} manuscripts`,
    `${resolution.superseded.length} superseded edition${resolution.superseded.length === 1 ? '' : 's'} withheld`,
  ];
  if (resolution.problems.length > 0) parts.push(`${resolution.problems.length} identity problem${resolution.problems.length === 1 ? '' : 's'}`);
  return parts.join(' · ');
}
