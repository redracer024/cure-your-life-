// HANDBOOK VIDEO COVERAGE — one honest model of "what has a clip", built from
// the artifacts the sync already writes. No second mapping, no bucket listing,
// no filename guessing here.
//
// Inputs (each with exactly one writer, see docs/handbook-videos/README.md):
//
//   src/data/handbookChapterVideoMap.json      assigned clip per (guide, chapter)
//   src/data/handbookVideoCoverage.json        competing candidates, unmatched
//                                              objects, bucket totals
//   the unified handbook catalog               the manuscripts and their chapters
//
// The distinctions the dashboard must never blur:
//
//   object exists          ≠ assigned to a chapter   → `unmatched` objects
//   assigned               ≠ editorially approved    → `approval` is unrecorded
//                                                      until a decision is stored
//   two objects for one    ≠ two covered chapters    → coverage counts CHAPTERS;
//   chapter                                            alternates are candidates
//   chosen by the sync     ≠ chosen by a person      → `selection` says which
//   HEAD 200               ≠ plays in the browser     → `remote` and `playback`
//                                                      are separate, and playback
//                                                      is only ever set by a real
//                                                      decoded frame
//
// Chapter numbers are the MANUSCRIPT's own (`## Chapter N`), never a card index:
// the map is keyed by that number and a mismatch here would attach one chapter's
// clip to another chapter's prose.

import coverageArtifact from '../../data/handbookVideoCoverage.json';
import type { BookKind } from '../../compare/twoBooks';
import type { HandbookEntry } from '../library/handbookCatalog';
import { handbookChapterVideoDetail } from '../../satire/handbookChapterVideos';

/** How the sync arrived at the chosen object. */
export type MatchSource = 'single-candidate' | 'version-policy' | 'curated';

/** Who picked the object: the sync's policy, or a person (`--pin`). */
export type SelectionSource = 'automatic' | 'manual';

/**
 * Editorial approval. There is no approval record in the current system: the
 * sync chooses, and a curated pin is a selection decision, not a review of the
 * clip's content. Reporting `unrecorded` is the honest state — a dashboard that
 * printed "approved" here would be inventing a review that never happened.
 */
export type ApprovalState = 'unrecorded' | 'approved' | 'rejected';

/** What this app knows about the object's remote presence.
 *  `unobservable` is a real answer: the media origin sends no CORS headers, so a
 *  browser fetch cannot see its status even though a <video> can play it. The
 *  dashboard says so instead of calling a CORS refusal "unreachable". */
export type RemoteState = 'unchecked' | 'available' | 'unavailable' | 'unobservable';

/** What a real browser proved about the clip.
 *  `verified` means this browser decoded the object's media metadata and a
 *  frame size here — not that a reviewer watched it. */
export type PlaybackState = 'unverified' | 'verified' | 'failed';

export interface CoverageCandidate {
  /** Exact R2 object key, spaces and punctuation preserved. */
  key: string;
  /** `-vNN` suffix as an integer; 0 means no version suffix. */
  version: number;
  /** The object the reader would actually receive. */
  chosen: boolean;
}

export interface CoverageChapterRow {
  guideId: string;
  handbookTitle: string;
  kind: BookKind;
  patternIds: readonly string[];
  /** The manuscript's own chapter number; null for unnumbered front/back matter. */
  chapter: number | null;
  chapterTitle: string;
  /** Assigned object: the clipboard the reader would play. */
  bucketKey: string | null;
  filename: string | null;
  version: number | null;
  url: string | null;
  poster: string | null;
  matchSource: MatchSource | null;
  selection: SelectionSource;
  approval: ApprovalState;
  candidates: readonly CoverageCandidate[];
  /** Objects competing for this chapter. 0 when there is no clip. */
  candidateCount: number;
  /** True when more than one object exists for this chapter. */
  hasAlternates: boolean;
}

export interface HandbookCoverage {
  entry: HandbookEntry;
  guideId: string;
  title: string;
  kind: BookKind;
  patternIds: readonly string[];
  published: boolean;
  stageLabel: string;
  /** Numbered chapters only — unnumbered matter is not part of coverage. */
  chapters: CoverageChapterRow[];
  numberedChapters: number;
  coveredChapters: number;
  missingChapters: number;
  conflictChapters: number;
  manualSelections: number;
  /** `Videos: 8/12` — chapters, never files. */
  coverageLabel: string;
  /** Unnumbered matter, listed so a reader of the dashboard can see it was not forgotten. */
  unnumbered: { title: string; key: string }[];
}

export interface CoverageOverview {
  listedAt: string;
  bucket: string;
  prefix: string;
  handbooks: number;
  /** Numbered chapters across every shelved handbook. */
  chapters: number;
  chaptersWithVideo: number;
  chaptersWithoutVideo: number;
  /** Handbooks the bucket already has at least one clip for. */
  programmedHandbooks: number;
  /**
   * Chapters with no clip inside a handbook the bucket already covers — the
   * "done, except these" number. Every other missing chapter belongs to a
   * handbook with no clip program at all yet, which is a different fact.
   */
  chaptersMissingInProgrammed: number;
  chaptersWithAlternates: number;
  manuallySelected: number;
  approvedVideos: number;
  /* Bucket-side counts. These are FILE counts, not coverage. */
  bucketObjects: number;
  matchedObjects: number;
  competingObjects: number;
  unmatchedObjects: number;
}

export interface UnmatchedObject {
  key: string;
  reason: string;
  detail?: string;
}

export interface HandbookCoverageModel {
  overview: CoverageOverview;
  handbooks: HandbookCoverage[];
  /** Every numbered chapter, flat, in catalog order. */
  chapters: CoverageChapterRow[];
  unmatched: UnmatchedObject[];
  byGuideId: Map<string, HandbookCoverage>;
}

const ARTIFACT = coverageArtifact as unknown as {
  playbackBase: string;
  generatedAt: string;
  bucket: string;
  prefix: string;
  totals: Record<string, number>;
  candidates: Record<string, Record<string, CoverageCandidate[]>>;
  unmatched: UnmatchedObject[];
};

// The playback origin the sync recorded. The reader resolves the same origin
// through `handbookChapterVideos`, so the dashboard inspects exactly what a
// reader would be served — never a different host.
const PLAYBACK_BASE = ARTIFACT.playbackBase;

function filenameOf(key: string): string {
  const parts = key.split('/');
  return parts[parts.length - 1] ?? key;
}

/** Candidates for one chapter, with the chosen object marked. */
function candidatesFor(guideId: string, chapter: number, chosen: string | null): CoverageCandidate[] {
  const listed = ARTIFACT.candidates[guideId]?.[String(chapter)];
  if (!listed || listed.length === 0) {
    // A single-candidate chapter has no conflict record. Its only object is the
    // assigned one, which is still a candidate — reporting "0 candidates" for a
    // chapter that plays a clip would misread the mapping.
    return chosen
      ? [{ key: chosen, version: versionFromKey(chosen), chosen: true }]
      : [];
  }
  return listed.map((candidate) => ({ ...candidate, chosen: candidate.key === chosen }));
}

function versionFromKey(key: string): number {
  const match = /-v(\d+)\.mp4$/i.exec(key);
  return match ? Number(match[1]) : 0;
}

/**
 * A chapter card's manuscript number, from its card key.
 *
 * The paged book keys cards by their own heading (`chapter-7-the-endgame`), and
 * it numbers front/back matter by document order — the Stonewaller's epilogue
 * becomes card number 8 and its appendices 9 and 10. Those are NOT chapters: the
 * bucket has no `-b08` for them, and counting them would report three phantom
 * missing clips per handbook. Only a `chapter-<n>` card is a numbered chapter;
 * everything else is unnumbered matter, exactly as the map treats it.
 */
export function chapterNumberFromKey(key: string): number | null {
  const match = /^chapter-(\d+)(?:-|$)/.exec(key);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Build the coverage model for the shelved handbooks.
 *
 * Pure: same catalog in, same model out. The dashboard adds only runtime
 * observations (remote reachability, decoded frames) on top of this.
 */
export function buildHandbookCoverage(entries: readonly HandbookEntry[]): HandbookCoverageModel {
  const handbooks: HandbookCoverage[] = [];
  const chapters: CoverageChapterRow[] = [];

  for (const entry of entries) {
    const rows: CoverageChapterRow[] = [];
    const unnumbered: { title: string; key: string }[] = [];

    for (const chapter of entry.book.chapters) {
      const number = chapter.kind === 'chapter' ? chapterNumberFromKey(chapter.key) : null;
      if (number === null) {
        unnumbered.push({ title: chapter.title, key: chapter.key });
        continue;
      }
      const detail = handbookChapterVideoDetail(entry.guideId, number);
      const bucketKey = detail?.key ?? null;
      const candidates = candidatesFor(entry.guideId, number, bucketKey);
      const row: CoverageChapterRow = {
        guideId: entry.guideId,
        handbookTitle: entry.title,
        kind: entry.kind,
        patternIds: entry.patternIds,
        chapter: number,
        chapterTitle: chapter.title,
        bucketKey,
        filename: bucketKey ? filenameOf(bucketKey) : null,
        version: detail ? detail.version : null,
        url: bucketKey ? `${PLAYBACK_BASE}/${bucketKey}` : null,
        poster: detail?.poster ? `${PLAYBACK_BASE}/${detail.poster}` : null,
        matchSource: detail ? (detail.resolvedBy as MatchSource) : null,
        selection: detail?.resolvedBy === 'curated' ? 'manual' : 'automatic',
        approval: 'unrecorded',
        candidates,
        candidateCount: detail ? detail.candidates : 0,
        hasAlternates: (detail?.candidates ?? 0) > 1,
      };
      rows.push(row);
      chapters.push(row);
    }

    const covered = rows.filter((row) => row.bucketKey !== null).length;
    handbooks.push({
      entry,
      guideId: entry.guideId,
      title: entry.title,
      kind: entry.kind,
      patternIds: entry.patternIds,
      published: entry.published,
      stageLabel: entry.stageLabel,
      chapters: rows,
      numberedChapters: rows.length,
      coveredChapters: covered,
      missingChapters: rows.length - covered,
      conflictChapters: rows.filter((row) => row.hasAlternates).length,
      manualSelections: rows.filter((row) => row.selection === 'manual').length,
      coverageLabel: `Videos: ${covered}/${rows.length}`,
      unnumbered,
    });
  }

  const totals = ARTIFACT.totals ?? {};
  const programmed = handbooks.filter((handbook) => handbook.coveredChapters > 0);
  const overview: CoverageOverview = {
    listedAt: ARTIFACT.generatedAt,
    bucket: ARTIFACT.bucket,
    prefix: ARTIFACT.prefix,
    handbooks: handbooks.length,
    chapters: chapters.length,
    chaptersWithVideo: chapters.filter((row) => row.bucketKey !== null).length,
    chaptersWithoutVideo: chapters.filter((row) => row.bucketKey === null).length,
    programmedHandbooks: programmed.length,
    chaptersMissingInProgrammed: programmed.reduce((sum, handbook) => sum + handbook.missingChapters, 0),
    chaptersWithAlternates: chapters.filter((row) => row.hasAlternates).length,
    manuallySelected: chapters.filter((row) => row.selection === 'manual').length,
    // Nothing in the pipeline writes an approval record, so this is zero by
    // fact, not by omission — and the count is derived, so it moves the moment
    // a decision is stored.
    approvedVideos: chapters.filter((row) => row.approval === 'approved').length,
    bucketObjects: totals.objects ?? 0,
    matchedObjects: totals.matched ?? 0,
    competingObjects: totals.ambiguous ?? 0,
    unmatchedObjects: (ARTIFACT.unmatched ?? []).length,
  };

  return {
    overview,
    handbooks,
    chapters,
    unmatched: ARTIFACT.unmatched ?? [],
    byGuideId: new Map(handbooks.map((handbook) => [handbook.guideId, handbook])),
  };
}

/** Coverage for the shelf card: `Videos: 8/12` from the real chapter map. */
export function coverageLabelFor(model: HandbookCoverageModel, guideId: string): string | null {
  const handbook = model.byGuideId.get(guideId);
  if (!handbook || handbook.numberedChapters === 0) return null;
  return handbook.coverageLabel;
}

export type CoverageFilter = 'all' | 'missing' | 'conflicts' | 'manual' | 'automatic' | 'unreviewed';

export interface CoverageQuery {
  pattern: string;
  kind: 'all' | BookKind;
  filter: CoverageFilter;
  search: string;
}

export const EMPTY_COVERAGE_QUERY: CoverageQuery = { pattern: 'all', kind: 'all', filter: 'all', search: '' };

/** Apply the dashboard's filters to one chapter row. */
export function matchesCoverageQuery(row: CoverageChapterRow, query: CoverageQuery): boolean {
  if (query.kind !== 'all' && row.kind !== query.kind) return false;
  if (query.pattern !== 'all' && !row.patternIds.includes(query.pattern)) return false;
  if (query.filter === 'missing' && row.bucketKey !== null) return false;
  if (query.filter === 'conflicts' && !row.hasAlternates) return false;
  if (query.filter === 'manual' && row.selection !== 'manual') return false;
  if (query.filter === 'automatic' && row.selection !== 'automatic') return false;
  // Every assignment is unreviewed today; the filter stays meaningful the
  // moment an approval record exists, and it never claims otherwise.
  if (query.filter === 'unreviewed' && row.approval !== 'unrecorded') return false;
  const search = query.search.trim().toLowerCase();
  if (!search) return true;
  return (
    row.handbookTitle.toLowerCase().includes(search) ||
    row.chapterTitle.toLowerCase().includes(search) ||
    row.guideId.toLowerCase().includes(search) ||
    (row.filename ?? '').toLowerCase().includes(search)
  );
}

/** Patterns represented in the model, for the pattern filter. */
export function coveragePatterns(model: HandbookCoverageModel): string[] {
  const ids = new Set<string>();
  for (const handbook of model.handbooks) for (const id of handbook.patternIds) ids.add(id);
  return [...ids].sort();
}
