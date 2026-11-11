// Unified handbook catalog — the Handbook Library's single source of truth.
//
// Two sources, one list, no duplication:
//
//   - the published runtime catalog (`lib/patterns/catalog`) — published;
//   - the draft registry (`lib/patterns/draftRegistry`) — readable in every
//     build, unpublished, and labelled with its real editorial stage.
//
// Every entry becomes a paged `Book` through the same `toBook` pagination the
// readers use, so the library, the reader, and the Media Center never give
// one manuscript two paginations. Approval is a STATUS on an entry, not a
// visibility gate: `published` stays false for drafts, and the stage label
// says Draft / Needs review / Approved.

import { toBook, type Book, type BookKind } from '../../compare/twoBooks';
import {
  getBrutalGuideBySlug,
  getRecoveryGuideBySlug,
  isSeedFixtureGuide,
  listPublishedBrutalGuides,
  listPublishedRecoveryGuides,
} from '../patterns/catalog';
import type { ParsedHandbookRecord } from '../patterns/handbookImport';
import { EDITORIAL_STAGE_LABELS, editorialStageOf, type EditorialStatusLedger } from '../patterns/editorialPromotion';
import { placeKeyForGuide as bookPlaceKeyForGuide } from '../../satire/bookPrefs';

export interface HandbookEntry {
  /** Stable guide id from the manuscript frontmatter, e.g. 'brutal-martyr-ledger'. */
  guideId: string;
  /** The guide's slug — the key the continuous readers resolve manuscripts by. */
  slug: string;
  contentType: 'brutal-guide' | 'recovery-guide';
  kind: BookKind;
  title: string;
  subtitle: string;
  patternIds: string[];
  /**
   * Every pattern this guide legitimately names, when it names more than one.
   * A shared seed fixture is shelved once, but its card states the other
   * patterns it also serves instead of posing as one pattern's own book.
   */
  sharedPatternIds: string[];
  animalId: string | null;
  disclaimer: string | null;
  /** The paged book: chapters, word counts, integrity-checked by the packer. */
  book: Book;
  /** Runtime publication — always true for catalog entries, always false for drafts. */
  published: boolean;
  /** Human-readable editorial stage (Published / Approved / Needs review / Draft). */
  stageLabel: string;
  /**
   * True when the shelved book is a SHORT seed fixture, not the full
   * manuscript. Published fixtures stay readable, but the card must badge
   * them as demo content — `published` alone would present them as complete.
   */
  isSeedFixture: boolean;
}

export interface HandbookPair {
  patternId: string;
  satire: HandbookEntry | null;
  recovery: HandbookEntry | null;
}

function stageOfLedger(ledger: EditorialStatusLedger | null, guideId: string): Book['stage'] {
  if (!ledger) return 'draft';
  const stage = editorialStageOf(ledger, guideId);
  if (stage === 'approved' || stage === 'needs-review' || stage === 'draft') return stage;
  return 'draft';
}

function stageLabelFor(entry: { published: boolean; stage: Book['stage'] }): string {
  if (entry.published) return 'Published';
  return EDITORIAL_STAGE_LABELS[entry.stage] ?? entry.stage;
}

/**
 * All handbooks: published first, then the given draft records.
 * Synchronous and side-effect free: it never loads the registry itself.
 * Draft records arrive through `loadHandbookCatalog`, which dynamic-imports
 * the registry so the manuscript chunk is fetched only when a library room
 * actually needs it.
 */
export function listHandbookEntries(
  ledger: EditorialStatusLedger | null = null,
  draftRecords: readonly ParsedHandbookRecord[] = [],
): HandbookEntry[] {
  const entries: HandbookEntry[] = listPublishedBrutalGuides().map((guide) => ({
    guideId: guide.id,
    slug: guide.slug,
    contentType: 'brutal-guide' as const,
    kind: 'satire' as const,
    title: guide.title,
    subtitle: guide.subtitle ?? '',
    patternIds: [...guide.patternIds],
    animalId: typeof guide.animalId === 'string' ? guide.animalId : null,
    disclaimer: typeof guide.disclaimer === 'string' ? guide.disclaimer : null,
    sharedPatternIds: guide.patternIds.length > 1 ? [...guide.patternIds] : [],
    book: toBook(guide, 'satire'),
    published: true,
    stageLabel: 'Published',
    isSeedFixture: isSeedFixtureGuide(guide),
  }));
  for (const guide of listPublishedRecoveryGuides()) {
    entries.push({
      guideId: guide.id,
      slug: guide.slug,
      contentType: 'recovery-guide' as const,
      kind: 'recovery' as const,
      title: guide.title,
      subtitle: guide.subtitle ?? '',
      patternIds: [...guide.patternIds],
      animalId: typeof guide.animalId === 'string' ? guide.animalId : null,
      disclaimer: null,
      sharedPatternIds: guide.patternIds.length > 1 ? [...guide.patternIds] : [],
      book: toBook(guide, 'recovery'),
      published: true,
      stageLabel: 'Published',
      isSeedFixture: isSeedFixtureGuide(guide),
    });
  }
  // Draft records arrive as arguments (loaded by `loadHandbookCatalog`'s
  // dynamic import), never through a static registry import — that keeps this
  // shared module free of a hard edge into the manuscript chunk.
  {
    const publishedIds = new Set(entries.map((entry) => entry.guideId));
    for (const record of draftRecords) {
      if (publishedIds.has(record.guide.id)) continue;
      const kind: BookKind = record.contentType === 'brutal-guide' ? 'satire' : 'recovery';
      const guide = record.guide as unknown as {
        id: string;
        slug: string;
        title: string;
        subtitle?: string;
        patternIds: string[];
        animalId?: string | null;
        disclaimer?: string;
      };
      const stage = stageOfLedger(ledger, record.guide.id);
      entries.push({
        guideId: record.guide.id,
        slug: guide.slug,
        contentType: record.contentType,
        kind,
        title: guide.title,
        subtitle: guide.subtitle ?? '',
        patternIds: [...guide.patternIds],
        sharedPatternIds: guide.patternIds.length > 1 ? [...guide.patternIds] : [],
        animalId: typeof guide.animalId === 'string' ? guide.animalId : null,
        disclaimer: typeof guide.disclaimer === 'string' ? guide.disclaimer : null,
        book: { ...toBook(record.guide, kind), stage },
        published: false,
        stageLabel: stageLabelFor({ published: false, stage }),
        isSeedFixture: false,
      });
    }
  }
  entries.sort((a, b) => a.title.localeCompare(b.title));
  return entries;
}

/**
 * Async catalog load for rooms that mount before the draft registry is warm.
 * Every build resolves the same list: published guides plus readable drafts,
 * each with its ledger stage (the production ledger projection carries
 * stages only — no reviewers, history, or private notes).
 */
export async function loadHandbookCatalog(): Promise<{ entries: HandbookEntry[]; error: string | null }> {
  // The ledger is a VIRTUAL module (vite.config.ts). Non-Vite runtimes get
  // null instead of a failure: stage badges then fall back to Draft, while the
  // manuscripts themselves stay readable.
  let ledger: EditorialStatusLedger | null = null;
  try {
    const ledgerModule = await import('virtual:editorial-ledger');
    ledger = ledgerModule.default as EditorialStatusLedger;
  } catch {
    ledger = null;
  }
  try {
    const { loadDraftHandbookRecords } = await import('../patterns/draftRegistry');
    const { records, error } = await loadDraftHandbookRecords();
    if (error) return { entries: [], error };
    return { entries: listHandbookEntries(ledger, records), error: null };
  } catch (caught) {
    return { entries: [], error: caught instanceof Error ? caught.message : String(caught) };
  }
}

/** Guide id for a handbook slug (published first, then drafts) — lets
 * existing `guide:<slug>` deep links resolve into the unified Library.
 * Async because draft resolution dynamic-imports the manuscript registry
 * (no static edge from shared chunks into that chunk). */
export async function resolveHandbookGuideIdBySlug(slug: string): Promise<string | null> {
  const published = getBrutalGuideBySlug(slug) ?? getRecoveryGuideBySlug(slug);
  if (published) return published.id;
  const { loadDraftHandbookRecords, getDraftBrutalGuideBySlug, getDraftRecoveryGuideBySlug } = await import('../patterns/draftRegistry');
  await loadDraftHandbookRecords();
  const draft = getDraftBrutalGuideBySlug(slug) ?? getDraftRecoveryGuideBySlug(slug);
  return draft ? draft.id : null;
}

/** The satire/recovery pair for one pattern, for companion links and grouping. */
export function pairForPattern(entries: readonly HandbookEntry[], patternId: string): HandbookPair {
  const pair = entries.filter((entry) => entry.patternIds.includes(patternId));
  return {
    patternId,
    satire: pair.find((entry) => entry.kind === 'satire') ?? null,
    recovery: pair.find((entry) => entry.kind === 'recovery') ?? null,
  };
}

/** Every pattern with at least one handbook, each with its pair. */
export function pairsByPattern(entries: readonly HandbookEntry[]): HandbookPair[] {
  const ids = new Map<string, true>();
  for (const entry of entries) for (const patternId of entry.patternIds) ids.set(patternId, true);
  return [...ids.keys()].sort().map((patternId) => pairForPattern(entries, patternId));
}

/** The companion book for a reader: the same pattern's other channel. */
export function companionFor(
  entries: readonly HandbookEntry[],
  guideId: string,
): HandbookEntry | null {
  const entry = entries.find((candidate) => candidate.guideId === guideId);
  if (!entry) return null;
  for (const patternId of entry.patternIds) {
    const pair = pairForPattern(entries, patternId);
    const other = entry.kind === 'satire' ? pair.recovery : pair.satire;
    if (other) return other;
  }
  return null;
}

/**
 * The paged book's chapter key for a section the continuous reader reports.
 * A chapter's key is its lead section id, so a lead matches directly; any
 * section inside the chapter resolves to that chapter's key. Used when a
 * view switch must carry the chapter from Continuous view into Book view.
 */
export function chapterKeyForSection(book: Book, sectionId: string | null): string | null {
  if (!sectionId) return null;
  for (const chapter of book.chapters) {
    if (chapter.key === sectionId) return chapter.key;
    if (chapter.sections.some((section) => section.id === sectionId)) return chapter.key;
  }
  return null;
}

/** The chapter title a view switch announces, or null when the section is
 * not part of a chapter in this book. */
export function chapterTitleForSection(book: Book, sectionId: string | null): string | null {
  const key = chapterKeyForSection(book, sectionId);
  if (!key) return null;
  return book.chapters.find((chapter) => chapter.key === key)?.title ?? null;
}

/** A reader that has a stored place, for Continue Reading. Keys match the
 * reader's own storage exactly — one namespace per handbook. */
export { bookPlaceKeyForGuide as entryPlaceKey };
