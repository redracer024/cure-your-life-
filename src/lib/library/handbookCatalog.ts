// Unified handbook catalog — the Handbook Library's single source of truth.
//
// Two sources, one list, no duplication:
//
//   - the published runtime catalog (`lib/patterns/catalog`) — always visible;
//   - the DEV draft registry (`lib/patterns/draftRegistry`) — development
//     only; production builds resolve exactly what they did before (published
//     guides or nothing).
//
// Every entry becomes a paged `Book` through the same `toBook` pagination the
// readers use, so the library, the reader, and the Media Center never give
// one manuscript two paginations. Publication and editorial gates are
// enforced here, not in the UI: drafts never enter this list in production.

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
  contentType: 'brutal-guide' | 'recovery-guide';
  kind: BookKind;
  title: string;
  subtitle: string;
  patternIds: string[];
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
 * All handbooks: published first, then the given DEV draft records.
 * Synchronous and production-safe: it never touches the draft registry
 * itself (no static import — that keeps the registry out of lazy chunks and
 * the production graph identical to before). Draft records arrive through
 * `loadHandbookCatalog`, which dynamic-imports the registry inside an
 * explicit DEV branch the production build eliminates.
 */
export function listHandbookEntries(
  ledger: EditorialStatusLedger | null = null,
  draftRecords: readonly ParsedHandbookRecord[] = [],
): HandbookEntry[] {
  const entries: HandbookEntry[] = listPublishedBrutalGuides().map((guide) => ({
    guideId: guide.id,
    contentType: 'brutal-guide' as const,
    kind: 'satire' as const,
    title: guide.title,
    subtitle: guide.subtitle ?? '',
    patternIds: [...guide.patternIds],
    animalId: typeof guide.animalId === 'string' ? guide.animalId : null,
    disclaimer: typeof guide.disclaimer === 'string' ? guide.disclaimer : null,
    book: toBook(guide, 'satire'),
    published: true,
    stageLabel: 'Published',
    isSeedFixture: isSeedFixtureGuide(guide),
  }));
  for (const guide of listPublishedRecoveryGuides()) {
    entries.push({
      guideId: guide.id,
      contentType: 'recovery-guide' as const,
      kind: 'recovery' as const,
      title: guide.title,
      subtitle: guide.subtitle ?? '',
      patternIds: [...guide.patternIds],
      animalId: typeof guide.animalId === 'string' ? guide.animalId : null,
      disclaimer: null,
      book: toBook(guide, 'recovery'),
      published: true,
      stageLabel: 'Published',
      isSeedFixture: isSeedFixtureGuide(guide),
    });
  }
  // Draft records arrive as arguments (loaded by `loadHandbookCatalog`'s
  // DEV-guarded dynamic import), never through a static registry import —
  // that keeps this shared module free of edges the production build must
  // eliminate.
  {
    const publishedIds = new Set(entries.map((entry) => entry.guideId));
    for (const record of draftRecords) {
      if (publishedIds.has(record.guide.id)) continue;
      const kind: BookKind = record.contentType === 'brutal-guide' ? 'satire' : 'recovery';
      const guide = record.guide as unknown as {
        id: string;
        title: string;
        subtitle?: string;
        patternIds: string[];
        animalId?: string | null;
        disclaimer?: string;
      };
      const stage = stageOfLedger(ledger, record.guide.id);
      entries.push({
        guideId: record.guide.id,
        contentType: record.contentType,
        kind,
        title: guide.title,
        subtitle: guide.subtitle ?? '',
        patternIds: [...guide.patternIds],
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
 * Mirrors the experimental worktree's `loadHandbookCatalog` shape so the
 * ported rooms keep their loading/error states. Production resolves published
 * guides only without ever importing draft sources or the ledger.
 */
export async function loadHandbookCatalog(): Promise<{ entries: HandbookEntry[]; error: string | null }> {
  // Positive DEV form with a tsx-safe conjunct: vite's define still folds the
  // whole condition to false in production (eliminating the dynamic imports
  // below), while node test runtimes — where import.meta.env is undefined —
  // short-circuit instead of crashing. Do not rewrite as a negated
  // early-return; that form defeats the elimination (see draftRegistry).
  if (typeof import.meta.env !== 'undefined' && import.meta.env.DEV) {
    try {
      const ledgerModule = await import('virtual:editorial-ledger');
      const ledger = ledgerModule.default as EditorialStatusLedger;
      const { loadDraftHandbookRecords } = await import('../patterns/draftRegistry');
      const { records, error } = await loadDraftHandbookRecords();
      if (error) return { entries: [], error };
      return { entries: listHandbookEntries(ledger, records), error: null };
    } catch (caught) {
      return { entries: [], error: caught instanceof Error ? caught.message : String(caught) };
    }
  }
  return { entries: listHandbookEntries(null), error: null };
}

/** Guide id for a handbook slug (published first, DEV drafts included) —
 * lets existing `guide:<slug>` deep links resolve into the unified Library.
 * Async because draft resolution dynamic-imports the registry inside an
 * explicit DEV branch (no static edge from shared chunks into it). */
export async function resolveHandbookGuideIdBySlug(slug: string): Promise<string | null> {
  const published = getBrutalGuideBySlug(slug) ?? getRecoveryGuideBySlug(slug);
  if (published) return published.id;
  // Same tsx-safe positive form as loadHandbookCatalog above.
  if (typeof import.meta.env !== 'undefined' && import.meta.env.DEV) {
    const { getDraftBrutalGuideBySlug, getDraftRecoveryGuideBySlug } = await import('../patterns/draftRegistry');
    const draft = getDraftBrutalGuideBySlug(slug) ?? getDraftRecoveryGuideBySlug(slug);
    if (draft) return draft.id;
  }
  return null;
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

/** A reader that has a stored place, for Continue Reading. Keys match the
 * reader's own storage exactly — one namespace per handbook. */
export { bookPlaceKeyForGuide as entryPlaceKey };
