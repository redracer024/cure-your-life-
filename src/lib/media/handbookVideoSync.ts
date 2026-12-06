// Handbook chapter video SYNC — key parsing, matching, and conflict
// resolution, with no filesystem and no network.
//
// The bucket is the source of truth. This module turns a listing of
// `video/handbooks/**` objects into a mapping of (guide id, manuscript chapter)
// → chosen object key, and reports everything it refused to guess:
//
//   • a folder that no existing pattern owns, or a pattern that does not have
//     exactly one brutal and one recovery handbook;
//   • a filename that does not carry a mode + two-digit chapter;
//   • a mode this code does not understand (`bs`, `rs` are reported, never
//     guessed at);
//   • a chapter number the manuscript does not have (a `b09` for a six-chapter
//     book is a dangling clip, not chapter nine of something else);
//   • more than one candidate for the same chapter — the conflict is recorded
//     with every candidate, and an existing curated choice is never replaced.
//
// Chapter 4 matches `## Chapter 4` and nothing else: the `batch4__prompt-090__`
// generation prefix is metadata and is stripped before parsing, so a prompt
// number can never be read as a chapter number. Brutal (`b`) and recovery (`r`)
// resolve to different handbooks and are never substituted for one another.

export interface HandbookGuideRecord {
  /** Canonical guide id from the manuscript frontmatter (`id:`). */
  guideId: string;
  /** `brutal-guide` or `recovery-guide`. */
  contentType: string;
  /** Canonical pattern id from the frontmatter (`patternIds:`). */
  patternId: string;
  /** Manuscript chapter numbers, from `## Chapter N` headings, in order. */
  chapters: number[];
  sourcePath: string;
}

export interface ListingObject {
  key: string;
  size?: number;
  modified?: string;
}

export type HandbookVideoMode = 'b' | 'r';

/** Modes present in the corpus that this sync does not interpret. */
export const UNRECOGNIZED_MODES = ['bs', 'rs'] as const;

export interface ParsedHandbookObject {
  key: string;
  folder: string;
  folderToken: string;
  mode: HandbookVideoMode | null;
  /** Raw mode token, kept even when unrecognized so the report can name it. */
  rawMode: string;
  chapter: number | null;
  /** `-v03` → 3; a filename with no version suffix is version 0. */
  version: number;
  size: number;
  modified: string;
}

export type UnmatchedReason =
  | 'not-an-mp4'
  | 'unexpected-key-shape'
  | 'unrecognized-filename'
  | 'unrecognized-mode'
  | 'folder-does-not-match-pattern'
  | 'pattern-has-no-unique-handbook-pair'
  | 'chapter-not-in-manuscript';

export interface UnmatchedObject {
  key: string;
  reason: UnmatchedReason;
  detail: string;
}

export interface ChapterCandidate extends ParsedHandbookObject {
  guideId: string;
  contentType: string;
  patternId: string;
}

export interface ResolvedChapterVideo {
  key: string;
  version: number;
  guideId: string;
  chapter: number;
  /** How this key was chosen; `curated` always wins over the version policy. */
  resolvedBy: 'single-candidate' | 'version-policy' | 'curated';
  /** Every other candidate for the same chapter, newest first. */
  alternatives: { key: string; version: number }[];
  size: number;
  modified: string;
}

export interface GuideVideoCoverage {
  guideId: string;
  contentType: string;
  patternId: string;
  /** Manuscript chapters that have no chosen clip. */
  chaptersWithoutVideo: number[];
  /** Manuscript chapters in the book, in order. */
  chapters: number[];
}

export interface HandbookVideoSyncResult {
  guides: Record<string, Record<string, ResolvedChapterVideo>>;
  coverage: GuideVideoCoverage[];
  unmatched: UnmatchedObject[];
  conflicts: { guideId: string; chapter: number; chosen: string; candidates: { key: string; version: number }[] }[];
  /** Folder path → canonical pattern id, for the folders that resolved. */
  folderPatterns: Record<string, string>;
  totals: {
    objects: number;
    folders: number;
    matched: number;
    brutalMatched: number;
    recoveryMatched: number;
    unmatched: number;
    ambiguous: number;
    chaptersWithVideo: number;
    chaptersWithoutVideo: number;
  };
}

const GENERATION_PREFIX = /^batch\d+__prompt-\d+__/i;
const FILE_PATTERN = /^(?<folderToken>.+?)-(?<mode>b|r|bs|rs)(?<chapter>\d{2})(?:-v(?<version>\d{1,3}))?$/;

/** `-`/space/case-insensitive comparison key for a pattern or folder. */
export function patternKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/^the-/, '');
}

/** Strip the generation prefix; it is metadata, never a chapter number. */
export function stripGenerationPrefix(filename: string): string {
  return filename.replace(GENERATION_PREFIX, '');
}

/**
 * Parse one object key. A key that cannot be parsed is returned with `null`
 * mode/chapter rather than a guess; `parseFailure` names why.
 */
export function parseHandbookObject(object: ListingObject): {
  parsed: ParsedHandbookObject | null;
  failure: UnmatchedReason | null;
} {
  const key = object.key;
  if (!key.toLowerCase().endsWith('.mp4')) return { parsed: null, failure: 'not-an-mp4' };
  const parts = key.split('/');
  if (parts.length !== 4 || parts[0] !== 'video' || parts[1] !== 'handbooks') {
    return { parsed: null, failure: 'unexpected-key-shape' };
  }
  const folder = parts[2] ?? '';
  const filename = (parts[3] ?? '').replace(/\.mp4$/i, '');
  const stem = stripGenerationPrefix(filename);
  const match = FILE_PATTERN.exec(stem);
  if (!match?.groups) return { parsed: null, failure: 'unrecognized-filename' };

  const rawMode = (match.groups.mode ?? '').toLowerCase();
  const mode = rawMode === 'b' || rawMode === 'r' ? (rawMode as HandbookVideoMode) : null;
  return {
    parsed: {
      key,
      folder,
      folderToken: match.groups.folderToken ?? '',
      mode,
      rawMode,
      chapter: Number(match.groups.chapter),
      version: match.groups.version ? Number(match.groups.version) : 0,
      size: object.size ?? 0,
      modified: object.modified ?? '',
    },
    failure: null,
  };
}

/** Every brutal/recovery guide for a folder, following frontmatter pattern ids. */
export function guidesForFolder(
  folder: string,
  folderToken: string,
  guides: readonly HandbookGuideRecord[],
): { brutal: HandbookGuideRecord[]; recovery: HandbookGuideRecord[] } {
  // Identity comes from the manuscripts' own `patternIds`, never from the
  // folder's spelling: `the-withdrawn-one` owns `withdrawn-one/`, and a folder
  // named with a space still matches `negative-nelly`.
  const folderKeys = new Set([patternKey(folder), patternKey(folderToken)]);
  const owned = guides.filter((guide) => folderKeys.has(patternKey(guide.patternId)));
  return {
    brutal: owned.filter((guide) => guide.contentType === 'brutal-guide'),
    recovery: owned.filter((guide) => guide.contentType === 'recovery-guide'),
  };
}

/**
 * Overrides are human decisions: `{ "<guideId>": { "<chapter>": "<objectKey>" } }`.
 * `null` means "no video for this chapter" and is respected until changed;
 * `{ poster }` adds a still without touching the clip.
 */
export type HandbookVideoOverride =
  | string
  | null
  | {
      key?: string | null;
      poster?: string | null;
      note?: string;
      /**
       * Where the choice came from. A `manifest` entry was written by the video
       * manifest importer and a later manifest may revise it; anything else
       * (no `source`, or `curation`) is a person's pin and is only replaced
       * after an explicit conflict decision. The sync itself ignores this field.
       */
      source?: 'manifest' | 'curation';
    };
export type HandbookVideoOverrides = Record<string, Record<string, HandbookVideoOverride>>;

function pickHighest(candidates: ChapterCandidate[]): ChapterCandidate {
  return [...candidates].sort((a, b) => b.version - a.version || a.key.localeCompare(b.key))[0]!;
}

/**
 * Match every listing object and resolve one clip per (guide, chapter).
 *
 * Deterministic: the same listing and the same overrides always produce the
 * same mapping, in the same order — re-running cannot create a second
 * association for a chapter.
 */
export function buildHandbookVideoMap({
  objects,
  guides,
  overrides = {},
}: {
  objects: readonly ListingObject[];
  guides: readonly HandbookGuideRecord[];
  overrides?: HandbookVideoOverrides;
}): HandbookVideoSyncResult {
  const guideById = new Map(guides.map((guide) => [guide.guideId, guide]));
  const unmatched: UnmatchedObject[] = [];
  const candidates = new Map<string, ChapterCandidate[]>();
  const folderPatterns: Record<string, string> = {};
  const folders = new Set<string>();
  let folderAmbiguous = 0;

  for (const object of objects) {
    const { parsed, failure } = parseHandbookObject(object);
    if (!parsed) {
      unmatched.push({ key: object.key, reason: failure ?? 'unrecognized-filename', detail: 'cannot be placed' });
      continue;
    }
    folders.add(parsed.folder);
    if (!parsed.mode) {
      unmatched.push({
        key: parsed.key,
        reason: 'unrecognized-mode',
        detail: `mode "${parsed.rawMode}" is not b (brutal) or r (recovery); not guessed`,
      });
      continue;
    }
    const pair = guidesForFolder(parsed.folder, parsed.folderToken, guides);
    const target = parsed.mode === 'b' ? pair.brutal : pair.recovery;
    if (target.length !== 1) {
      if (target.length > 1) folderAmbiguous += 1;
      unmatched.push({
        key: parsed.key,
        reason: target.length === 0 ? 'folder-does-not-match-pattern' : 'pattern-has-no-unique-handbook-pair',
        detail:
          target.length === 0
            ? `no ${parsed.mode === 'b' ? 'brutal' : 'recovery'} handbook claims pattern "${patternKey(parsed.folderToken)}"`
            : `${target.length} ${parsed.mode === 'b' ? 'brutal' : 'recovery'} handbooks claim pattern "${patternKey(parsed.folderToken)}": ${target
                .map((guide) => guide.guideId)
                .join(', ')}`,
      });
      continue;
    }
    const guide = target[0]!;
    if (!guide.chapters.includes(parsed.chapter ?? 0)) {
      unmatched.push({
        key: parsed.key,
        reason: 'chapter-not-in-manuscript',
        detail: `${guide.guideId} has chapters ${guide.chapters.join(', ') || 'none'}; no chapter ${parsed.chapter}`,
      });
      continue;
    }
    folderPatterns[parsed.folder] = guide.patternId;
    const mapKey = `${guide.guideId}\u0000${parsed.chapter}`;
    const list = candidates.get(mapKey) ?? [];
    list.push({ ...parsed, guideId: guide.guideId, contentType: guide.contentType, patternId: guide.patternId });
    candidates.set(mapKey, list);
  }

  const resolved = new Map<string, ResolvedChapterVideo>();
  const conflicts: HandbookVideoSyncResult['conflicts'] = [];

  for (const [mapKey, list] of candidates) {
    const [guideId, chapterText] = mapKey.split('\u0000');
    const chapter = Number(chapterText);
    const guide = guideById.get(guideId!);
    if (!guide) continue;
    const ordered = [...list].sort((a, b) => b.version - a.version || a.key.localeCompare(b.key));
    const override = overrides[guideId!]?.[chapterText!];
    // `null` (or `{ key: null }`) means "this chapter has no video". An object
    // WITHOUT a key is not a removal — it may only carry a poster, and the
    // chapter still follows the sync's own choice.
    const overrideIsRemoval =
      override === null || (typeof override === 'object' && override !== null && override.key === null);
    const overrideKey =
      typeof override === 'string'
        ? override
        : override && typeof override === 'object' && typeof override.key === 'string'
          ? override.key
          : null;

    if (overrideIsRemoval) {
      // An explicit "no video" decision is respected, not overwritten.
      continue;
    }

    let chosen: ChapterCandidate | undefined;
    let resolvedBy: ResolvedChapterVideo['resolvedBy'] = 'single-candidate';

    if (overrideKey) {
      chosen = ordered.find((candidate) => candidate.key === overrideKey);
      if (!chosen) {
        unmatched.push({
          key: overrideKey,
          reason: 'unexpected-key-shape',
          detail: `curated choice for ${guideId} chapter ${chapter} is not a current candidate; left unassigned until it is fixed`,
        });
        continue;
      }
      // A curated choice is a deliberate exception to "newest wins"; if newer
      // uploads exist it is still reported so the choice is visible.
      resolvedBy = 'curated';
      if (ordered.length > 1) {
        conflicts.push({
          guideId: guideId!,
          chapter,
          chosen: chosen.key,
          candidates: ordered.map(({ key, version }) => ({ key, version })),
        });
      }
    } else if (ordered.length === 1) {
      chosen = ordered[0];
    } else {
      chosen = pickHighest(ordered);
      resolvedBy = 'version-policy';
      conflicts.push({
        guideId: guideId!,
        chapter,
        chosen: chosen!.key,
        candidates: ordered.map(({ key, version }) => ({ key, version })),
      });
    }

    if (!chosen) continue;
    if (resolved.has(mapKey)) continue; // never a second association
    resolved.set(mapKey, {
      key: chosen.key,
      version: chosen.version,
      guideId: guideId!,
      chapter,
      resolvedBy,
      alternatives: ordered.filter((candidate) => candidate.key !== chosen!.key).map(({ key, version }) => ({ key, version })),
      size: chosen.size,
      modified: chosen.modified,
    });
  }

  const byGuide: Record<string, Record<string, ResolvedChapterVideo>> = {};
  for (const guide of [...guides].sort((a, b) => a.guideId.localeCompare(b.guideId))) {
    const entries = [...resolved.values()]
      .filter((entry) => entry.guideId === guide.guideId)
      .sort((a, b) => a.chapter - b.chapter);
    if (entries.length === 0) continue;
    const chapters: Record<string, ResolvedChapterVideo> = {};
    for (const entry of entries) chapters[String(entry.chapter)] = entry;
    byGuide[guide.guideId] = chapters;
  }

  const coverage: GuideVideoCoverage[] = Object.keys(byGuide).map((guideId) => {
    const guide = guideById.get(guideId)!;
    const covered = new Set(Object.keys(byGuide[guideId]!).map(Number));
    return {
      guideId,
      contentType: guide.contentType,
      patternId: guide.patternId,
      chapters: guide.chapters,
      chaptersWithoutVideo: guide.chapters.filter((chapter) => !covered.has(chapter)),
    };
  });

  const allResolved = [...resolved.values()];
  return {
    guides: byGuide,
    coverage,
    unmatched,
    conflicts,
    folderPatterns,
    totals: {
      objects: objects.length,
      folders: folders.size,
      matched: allResolved.length,
      brutalMatched: allResolved.filter((entry) => guideById.get(entry.guideId)?.contentType === 'brutal-guide').length,
      recoveryMatched: allResolved.filter((entry) => guideById.get(entry.guideId)?.contentType === 'recovery-guide').length,
      unmatched: unmatched.length,
      ambiguous: conflicts.length + folderAmbiguous,
      chaptersWithVideo: allResolved.length,
      chaptersWithoutVideo: coverage.reduce((total, entry) => total + entry.chaptersWithoutVideo.length, 0),
    },
  };
}

/**
 * Catch registry mistakes that would make matching unsafe (a manuscript whose
 * frontmatter claims a contentType the sync cannot map). A handbook with no
 * `## Chapter N` headings is NOT an error — it simply cannot receive numbered
 * chapter clips, and its clips are reported as unmatched instead.
 */
export function guideRegistryProblems(guides: readonly HandbookGuideRecord[]): string[] {
  const problems: string[] = [];
  for (const guide of guides) {
    if (!['brutal-guide', 'recovery-guide'].includes(guide.contentType)) {
      problems.push(`${guide.guideId}: unexpected contentType ${guide.contentType}`);
    }
  }
  return problems;
}

/** Two files claiming one guide id: reported, never silently merged. */
export function duplicateGuideIds(guides: readonly HandbookGuideRecord[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const guide of guides) {
    if (seen.has(guide.guideId)) duplicates.add(guide.guideId);
    seen.add(guide.guideId);
  }
  return [...duplicates].sort();
}
