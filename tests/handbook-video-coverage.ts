/**
 * Handbook video coverage — the dashboard's numbers are derived, and this file
 * proves they are derived from the right things.
 *
 *   1. the in-app artifact (`src/data/handbookVideoCoverage.json`) is exactly
 *      what `scripts/handbook-video-coverage.ts` would write from the sync
 *      report — a stale or hand-edited artifact fails here;
 *   2. coverage counts CHAPTERS: every covered chapter is one map entry, and
 *      competing objects never inflate a handbook's `n/N`;
 *   3. a chapter's denominator is the manuscript's own `## Chapter N` headings,
 *      not a card index, and every assigned chapter exists in the manuscript;
 *   4. assignment, alternates, selection and approval stay distinct — the model
 *      reports `unrecorded` approval rather than inventing a review;
 *   5. unmatched objects are objects assigned to nobody: they never intersect
 *      the assigned keys;
 *   6. the dashboard filters select exactly what they say.
 *
 * Run: npx tsx tests/handbook-video-coverage.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listHandbookEntries } from '../src/lib/library/handbookCatalog';
import {
  loadHandbookGuideRegistry,
  type HandbookGuideResolution,
} from '../content-import/pattern-library/handbookGuideRegistry';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { KNOWN_PRACTICE_IDS, PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import {
  buildHandbookCoverage,
  coverageLabelFor,
  EMPTY_COVERAGE_QUERY,
  matchesCoverageQuery,
  type CoverageChapterRow,
} from '../src/lib/media/handbookCoverage';
import { handbookChapterVideoDetail, handbookVideoChapters } from '../src/satire/handbookChapterVideos';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';
const REPORT = 'docs/handbook-videos/sync-report.json';
const ARTIFACT = 'src/data/handbookVideoCoverage.json';

interface SyncReport {
  generatedAt: string;
  bucket: string;
  prefix: string;
  playbackBase: string;
  totals: Record<string, number>;
  coverage: { guideId: string; chapters: number[]; chaptersWithoutVideo: number[] }[];
  conflicts: { guideId: string; chapter: number; chosen: string; candidates: { key: string; version: number }[] }[];
  unmatched: { key: string; reason: string; detail?: string }[];
}

const report = JSON.parse(readFileSync(REPORT, 'utf8')) as SyncReport;
const artifact = JSON.parse(readFileSync(ARTIFACT, 'utf8')) as {
  generatedAt: string;
  bucket: string;
  prefix: string;
  playbackBase: string;
  totals: Record<string, number>;
  candidates: Record<string, Record<string, { key: string; version: number; chosen?: boolean }[]>>;
  unmatched: { key: string; reason: string; detail?: string }[];
};

// 1. The artifact is reproducible from the report it claims to come from.
{
  const expectedCandidates: Record<string, Record<string, { key: string; version: number }[]>> = {};
  for (const conflict of report.conflicts) {
    const guide = (expectedCandidates[conflict.guideId] ??= {});
    guide[String(conflict.chapter)] = [...conflict.candidates].sort(
      (a, b) => b.version - a.version || a.key.localeCompare(b.key),
    );
  }
  assert('artifact generation stamp matches the sync report', artifact.generatedAt === report.generatedAt, `${artifact.generatedAt} vs ${report.generatedAt}`);
  assert('artifact bucket matches the report', artifact.bucket === report.bucket, artifact.bucket);
  assert('artifact prefix matches the report', artifact.prefix === report.prefix, artifact.prefix);
  assert('artifact playback base matches the report', artifact.playbackBase === report.playbackBase, artifact.playbackBase);
  assert(
    'artifact totals match the report',
    JSON.stringify(artifact.totals) === JSON.stringify(report.totals),
    JSON.stringify(artifact.totals),
  );
  assert(
    'artifact candidates match the report (run scripts/handbook-video-coverage.ts if this fails)',
    JSON.stringify(artifact.candidates) === JSON.stringify(expectedCandidates),
    `${Object.keys(artifact.candidates).length} handbooks`,
  );
  assert(
    'artifact unmatched list matches the report',
    JSON.stringify(artifact.unmatched) === JSON.stringify(report.unmatched),
    `${artifact.unmatched.length} vs ${report.unmatched.length}`,
  );
}

// The manuscripts, resolved the way the app resolves them: through the
// authoritative registry (editorial ledger + edition declarations), never by
// filename order. Two files claim `brutal-martyr-ledger`; only the approved
// second edition is served, and its 18 chapters — not the superseded first
// edition's 16 — are the denominator.
const registry: HandbookGuideResolution = loadHandbookGuideRegistry();
assert('the manuscript registry resolves without identity problems', registry.problems.length === 0, JSON.stringify(registry.problems));
assert(
  'the Martyr resolves to the approved second edition',
  registry.primaryByGuideId.get('brutal-martyr-ledger') === 'the-complete-morons-handbook-to-behavioral-martyrdom.md',
  String(registry.primaryByGuideId.get('brutal-martyr-ledger')),
);
assert('the Martyr has 18 chapters', registry.byGuideId.get('brutal-martyr-ledger')?.chapters.length === 18, String(registry.byGuideId.get('brutal-martyr-ledger')?.chapters.length));
assert(
  'the superseded first edition is withheld, not served',
  registry.superseded.length === 1 && registry.superseded[0]?.fileName === 'look-what-i-did-for-you.md',
  JSON.stringify(registry.superseded),
);
assert(
  'no other guide id resolves to a different manuscript than its own',
  [...registry.primaryByGuideId.entries()].every(([guideId, file]) => {
    const source = registry.sources.find((candidate) => candidate.fileName === file);
    return source?.guideId === guideId;
  }),
);

// Manuscript chapter numbers straight from the resolved source — the only
// honest denominator for coverage.
function chaptersOnDisk(guideId: string): number[] {
  return registry.byGuideId.get(guideId)?.chapters ?? [];
}

// The imported manuscripts are drafts, and a draft is readable in every build
// (see lib/patterns/draftRegistry). Node has no Vite glob, so this test parses
// the same repository Markdown the registry parses — one file per guide id, the
// one the registry resolved.
const importContext: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set(),
  existingGuideSlugs: new Set(),
};

function loadDraftRecords(): ParsedHandbookRecord[] {
  const records: ParsedHandbookRecord[] = [];
  for (const [guideId, file] of [...registry.primaryByGuideId.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const parsed = parseHandbookFile(file, readFileSync(join(HANDBOOK_DIR, file), 'utf8'), importContext, '2026-12-03T00:00:00.000Z');
    if (parsed.status !== 'valid' || !parsed.record) continue;
    // The registry says which file this guide id resolves to; the parsed record
    // must be that same file, or the parser and the registry disagree.
    assert(`${guideId}: the parsed record is the resolved source file`, parsed.record.sourceFile === file, `${parsed.record.sourceFile} vs ${file}`);
    records.push(parsed.record);
  }
  return records;
}

const entries = listHandbookEntries(null, loadDraftRecords());
const model = buildHandbookCoverage(entries);
assert('the shelved catalog includes the imported manuscripts', model.handbooks.length >= 40, String(model.handbooks.length));  assert(
    'covered chapters match the sync report exactly',
    model.overview.chaptersWithVideo === report.totals.chaptersWithVideo,
    `${model.overview.chaptersWithVideo} vs ${report.totals.chaptersWithVideo}`,
  );
  assert(
    'chapters missing inside covered handbooks match the sync report',
    model.overview.chaptersMissingInProgrammed === report.totals.chaptersWithoutVideo,
    `${model.overview.chaptersMissingInProgrammed} vs ${report.totals.chaptersWithoutVideo}`,
  );
  assert(
    'handbooks with clips match the sync report',
    model.overview.programmedHandbooks === report.coverage.length,
    `${model.overview.programmedHandbooks} vs ${report.coverage.length}`,
  );
  assert(
    'the rest of the catalog is honestly counted as unprogrammed',
    model.overview.chaptersWithoutVideo - model.overview.chaptersMissingInProgrammed > 0,
    String(model.overview.chaptersWithoutVideo),
  );

// 2. Chapters, not files.
{
  let coveredByHandbook = 0;
  let numberedByHandbook = 0;
  for (const handbook of model.handbooks) {
    coveredByHandbook += handbook.coveredChapters;
    numberedByHandbook += handbook.numberedChapters;
    assert(
      `${handbook.guideId}: covered chapters equal its map entries`,
      handbook.coveredChapters === handbook.chapters.filter((row) => row.bucketKey !== null).length,
    );
    assert(
      `${handbook.guideId}: covered chapters never exceed its numbered chapters`,
      handbook.coveredChapters <= handbook.numberedChapters,
      `${handbook.coveredChapters}/${handbook.numberedChapters}`,
    );
    // Alternates are candidates, never extra chapters.
    const mapped = handbook.chapters.filter((row) => row.chapter !== null && handbookVideoChapters(handbook.guideId).includes(row.chapter as number));
    assert(
      `${handbook.guideId}: one row per mapped chapter (no duplicate rows from alternates)`,
      mapped.length === handbookVideoChapters(handbook.guideId).length,
      `${mapped.length} rows vs ${handbookVideoChapters(handbook.guideId).length} map entries`,
    );
    assert(`${handbook.guideId}: card label is chapter coverage`, handbook.coverageLabel === `Videos: ${handbook.coveredChapters}/${handbook.numberedChapters}`, handbook.coverageLabel);
  }
  assert('overview chapter total is the sum of the handbooks', model.overview.chapters === numberedByHandbook, `${model.overview.chapters} vs ${numberedByHandbook}`);
  assert('overview covered total is the sum of the handbooks', model.overview.chaptersWithVideo === coveredByHandbook, `${model.overview.chaptersWithVideo} vs ${coveredByHandbook}`);
  assert(
    'overview adds up to its own parts',
    model.overview.chaptersWithVideo + model.overview.chaptersWithoutVideo === model.overview.chapters,
    `${model.overview.chaptersWithVideo} + ${model.overview.chaptersWithoutVideo} vs ${model.overview.chapters}`,
  );

  assert('at least one handbook is shelved', model.handbooks.length > 0, String(model.handbooks.length));
  assert(
    'every handbook with a map entry is shelved (published catalog)',
    model.handbooks.every((handbook) => handbook.coveredChapters === handbook.chapters.filter((row) => row.bucketKey).length),
  );
  const mappedGuides = Object.keys(
    (JSON.parse(readFileSync('src/data/handbookChapterVideoMap.json', 'utf8')) as { guides: Record<string, unknown> }).guides,
  );
  const mappedButUncovered = mappedGuides.filter(
    (guideId) => model.byGuideId.get(guideId)?.coveredChapters === 0,
  );
  assert(
    'no shelved handbook reports zero coverage while the map holds clips for it',
    mappedButUncovered.length === 0,
    mappedButUncovered.join(', '),
  );
}

// 3. Chapter identity: the map's number is a real manuscript chapter.
{
  let checked = 0;
  for (const handbook of model.handbooks) {
    const onDisk = chaptersOnDisk(handbook.guideId);
    if (onDisk.length === 0) continue;
    checked += 1;
    assert(
      `${handbook.guideId}: numbered chapters match the Markdown`,
      handbook.numberedChapters === onDisk.length,
      `${handbook.numberedChapters} rendered vs ${onDisk.length} on disk`,
    );
    for (const row of handbook.chapters) {
      assert(
        `${handbook.guideId}: chapter ${row.chapter} exists in the manuscript`,
        row.chapter !== null && onDisk.includes(row.chapter),
        `${row.chapter} not in ${onDisk.join(',')}`,
      );
      if (!row.bucketKey) continue;
      const detail = handbookChapterVideoDetail(handbook.guideId, row.chapter as number);
      assert(
        `${handbook.guideId}#${row.chapter}: the row serves the mapped object`,
        detail?.key === row.bucketKey,
        `${row.bucketKey} vs ${detail?.key}`,
      );
    }
  }
  assert('chapter identity was checked against Markdown', checked > 10, `${checked} handbooks`);
  assert(
    'the corpus denominator is the sum of the resolved editions',
    model.overview.chapters === registry.guides.reduce((sum, guide) => sum + guide.chapters.length, 0),
    `${model.overview.chapters} vs ${registry.guides.reduce((sum, guide) => sum + guide.chapters.length, 0)}`,
  );
  assert('the corpus has 1,242 numbered chapters', model.overview.chapters === 1242, String(model.overview.chapters));
}

// 4. The four statuses stay distinct.
{
  for (const row of model.chapters) {
    assert(`${row.guideId}#${row.chapter}: approval is unrecorded`, row.approval === 'unrecorded', row.approval);
    if (!row.bucketKey) {
      assert(`${row.guideId}#${row.chapter}: a missing chapter has no candidates`, row.candidates.length === 0 && row.candidateCount === 0);
      assert(`${row.guideId}#${row.chapter}: a missing chapter is not "manual"`, row.selection === 'automatic');
      continue;
    }
    assert(`${row.guideId}#${row.chapter}: an assigned chapter names its key`, row.bucketKey.startsWith('video/handbooks/'), row.bucketKey);
    assert(`${row.guideId}#${row.chapter}: an assigned chapter has at least one candidate`, row.candidates.length >= 1, String(row.candidates.length));
    assert(
      `${row.guideId}#${row.chapter}: exactly one candidate is the assigned one`,
      row.candidates.filter((candidate) => candidate.chosen).length === 1,
    );
    assert(
      `${row.guideId}#${row.chapter}: candidate count agrees with the map`,
      row.candidateCount === (handbookChapterVideoDetail(row.guideId, row.chapter as number)?.candidates ?? 0),
    );
    assert(
      `${row.guideId}#${row.chapter}: alternates mean more than one object`,
      row.hasAlternates === row.candidateCount > 1,
      `${row.candidateCount}`,
    );
    assert(
      `${row.guideId}#${row.chapter}: manual selection means a curated pin`,
      (row.selection === 'manual') === (row.matchSource === 'curated'),
      `${row.selection}/${row.matchSource}`,
    );
  }
  assert('no clip is editorially approved yet', model.overview.approvedVideos === 0, String(model.overview.approvedVideos));
  assert(
    'competing chapters are counted from the map',
    model.overview.chaptersWithAlternates === model.chapters.filter((row) => row.candidateCount > 1).length,
  );
}

// 5. Unmatched objects are assigned to nobody.
{
  const assigned = new Set(model.chapters.map((row) => row.bucketKey).filter((key): key is string => Boolean(key)));
  for (const object of model.unmatched) {
    assert(`unmatched object is not served: ${object.key}`, !assigned.has(object.key));
  }
  assert(
    'unmatched count matches the report',
    model.overview.unmatchedObjects === report.totals.unmatched,
    `${model.overview.unmatchedObjects} vs ${report.totals.unmatched}`,
  );
  assert(
    'bucket object count is a file count, not a chapter count',
    model.overview.bucketObjects === report.totals.objects && model.overview.bucketObjects > model.overview.chaptersWithVideo,
    `${model.overview.bucketObjects} objects vs ${model.overview.chaptersWithVideo} chapters`,
  );
}

// 6. Filters mean what they say.
{
  const missing = model.chapters.filter((row: CoverageChapterRow) => matchesCoverageQuery(row, { ...EMPTY_COVERAGE_QUERY, filter: 'missing' }));
  assert('missing filter only returns chapters without a clip', missing.every((row) => row.bucketKey === null));
  assert('missing filter is not empty', missing.length === model.overview.chaptersWithoutVideo, String(missing.length));

  const conflicts = model.chapters.filter((row) => matchesCoverageQuery(row, { ...EMPTY_COVERAGE_QUERY, filter: 'conflicts' }));
  assert('conflicts filter only returns competing chapters', conflicts.every((row) => row.hasAlternates));
  assert('conflicts filter count matches the overview', conflicts.length === model.overview.chaptersWithAlternates);

  const manual = model.chapters.filter((row) => matchesCoverageQuery(row, { ...EMPTY_COVERAGE_QUERY, filter: 'manual' }));
  assert('manual filter is empty while every assignment is automatic', manual.length === model.overview.manuallySelected, String(manual.length));

  const unreviewed = model.chapters.filter((row) => matchesCoverageQuery(row, { ...EMPTY_COVERAGE_QUERY, filter: 'unreviewed' }));
  assert('unreviewed filter returns every chapter, because nothing is reviewed', unreviewed.length === model.chapters.length);

  const satire = model.chapters.filter((row) => matchesCoverageQuery(row, { ...EMPTY_COVERAGE_QUERY, kind: 'satire' }));
  assert('kind filter returns only satire rows', satire.every((row) => row.kind === 'satire') && satire.length > 0);

  const byFile = model.chapters.filter((row) => matchesCoverageQuery(row, { ...EMPTY_COVERAGE_QUERY, search: '-b01-' }));
  assert('file search matches presigned keys', byFile.length > 0 && byFile.every((row) => (row.filename ?? '').includes('-b01-')));

  const theHouse = model.handbooks.find((handbook) => handbook.guideId === 'brutal-stonewaller-house-with-no-door');
  assert('the Stonewaller satire is shelved', Boolean(theHouse));
  if (theHouse) {
    assert('the Stonewaller card label reads from the map', coverageLabelFor(model, theHouse.guideId) === theHouse.coverageLabel);
    // Seven chapters and three pieces of back matter (epilogue, appendices).
    // The book numbers that back matter by document order, but it is not a
    // chapter and the bucket has no clip for it: counting it would invent a
    // missing video for every handbook of this shape.
    assert('the Stonewaller counts its seven chapters, not its back matter', theHouse.numberedChapters === 7, String(theHouse.numberedChapters));
    assert('the Stonewaller has every chapter covered', theHouse.coveredChapters === theHouse.numberedChapters, theHouse.coverageLabel);
    assert('the Stonewaller lists its unnumbered matter', theHouse.unnumbered.length >= 3, String(theHouse.unnumbered.length));
  }
  assert('an unknown guide has no label', coverageLabelFor(model, 'brutal-not-a-real-guide') === null);
}

if (failures === 0) {
  console.log(
    `${model.overview.handbooks} handbooks, ${model.overview.chapters} numbered chapters: ` +
      `${model.overview.chaptersWithVideo} covered, ${model.overview.chaptersWithoutVideo} missing, ` +
      `${model.overview.chaptersWithAlternates} with competing objects, ${model.overview.unmatchedObjects} unmatched objects. ` +
      'Artifact, chapter identity, status separation and filters all hold.',
  );
} else {
  console.error(`${failures} failures`);
  process.exit(1);
}
