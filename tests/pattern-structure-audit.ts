// Canonical pattern structure audit — what exists, what is registered, what is
// missing, and whether every link resolves.
//
// This suite is deliberately mechanical: it reads the canonical catalog, the
// registered manuscript sources, the editorial ledger, the verified chapter
// video mapping, the genre browse index, and the relationship graph, and it
// reports the app's actual structure. It exists so "missing content" is a
// measured fact per pattern (and per chapter) instead of an impression from
// clicking around, and so a destination that silently disappears is a failure.
//
// Run: npx tsx tests/pattern-structure-audit.ts
// Writes: docs/content-qa/pattern-structure-audit-2026-11-11.json
//
// No manuscript prose is read into this report — only structure (counts,
// headings, ids, stages, filenames).

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  KNOWN_PRACTICE_IDS,
  PATTERN_DYNAMICS_CATALOG,
  getBrutalGuideForPattern,
  getPatternCatalogIntegrity,
  getPatternById,
  getPatternBySlug,
  getRecoveryGuideForPattern,
  listAllPatterns,
  listPublishedBrutalGuides,
  listPublishedRecoveryGuides,
} from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import {
  handbookEditionsFor,
  isSupersededEdition,
  primaryHandbookEdition,
} from '../src/lib/patterns/handbookEditions';
import { allHandbookChapterVideos, handbookVideoChapters } from '../src/satire/handbookChapterVideos';
import { getRelationsForPattern } from '../src/lib/patterns/relationshipGraph';
import { BROWSE_GENRES, genresForPattern } from '../src/lib/patterns/genreBrowse';
import { buildGuideChapters, sectionHasBody } from '../src/lib/patterns/guideChapters';
import { REVIEW_PENDING_STAGES } from '../src/lib/patterns/editorialPromotion';
import type { ContentSections } from '../src/lib/patterns/canonicalPattern';

const HANDBOOK_DIR = 'content-import/pattern-handbooks';
const LEDGER_PATH = join(HANDBOOK_DIR, 'editorial-status.json');
const OUT_PATH = 'docs/content-qa/pattern-structure-audit-2026-11-11.json';

let passed = 0;
let failed = 0;
function check(ok: boolean, label: string, detail = ''): void {
  if (ok) {
    passed += 1;
    return;
  }
  failed += 1;
  console.error(`  FAIL ${label}${detail ? ` — ${detail}` : ''}`);
}

// ---------------------------------------------------------------------------
// 1. Registered manuscript sources (the same files draftSources.ts registers)
// ---------------------------------------------------------------------------
const sourcesModule = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
const registeredFiles = [...sourcesModule.matchAll(/from\s+'\.\.\/\.\.\/\.\.\/content-import\/pattern-handbooks\/([^']+)\.md\?raw'/g)].map(
  (match) => `${match[1]}.md`,
);

const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const served: ParsedHandbookRecord[] = [];
const skippedSuperseded: string[] = [];
const parseFailures: string[] = [];
const servedByGuideId = new Map<string, ParsedHandbookRecord>();
for (const file of registeredFiles) {
  const path = join(HANDBOOK_DIR, file);
  if (!existsSync(path)) {
    parseFailures.push(`${file}: missing from disk`);
    continue;
  }
  const result = parseHandbookFile(file, readFileSync(path, 'utf8'), context);
  if (result.status !== 'valid' || !result.record) {
    parseFailures.push(`${file}: ${result.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; ')}`);
    continue;
  }
  const record = result.record;
  if (isSupersededEdition(record.guide.id, record.sourceFile)) {
    skippedSuperseded.push(`${file} → ${record.guide.id}`);
    continue;
  }
  if (servedByGuideId.has(record.guide.id)) {
    parseFailures.push(`${file}: duplicate guide id ${record.guide.id} (already served from ${servedByGuideId.get(record.guide.id)?.sourceFile})`);
    continue;
  }
  servedByGuideId.set(record.guide.id, record);
  served.push(record);
}

check(registeredFiles.length > 0, 'draftSources registers at least one manuscript');
check(parseFailures.length === 0, 'every registered manuscript parses and has one served edition per guide id', parseFailures.join(' | '));

// ---------------------------------------------------------------------------
// 2. Editorial ledger consistency (edition resolution + stages)
// ---------------------------------------------------------------------------
interface LedgerEntry {
  guideId: string;
  contentType: 'brutal-guide' | 'recovery-guide';
  sourceFile: string;
  stage: string;
}
const ledger = JSON.parse(readFileSync(LEDGER_PATH, 'utf8')) as { entries: LedgerEntry[] };
const ledgerByGuideId = new Map(ledger.entries.map((entry) => [entry.guideId, entry]));

for (const resolution of handbookEditionsFor('brutal-martyr-ledger').length > 0 ? [primaryHandbookEdition('brutal-martyr-ledger')!] : []) {
  const entry = ledgerByGuideId.get('brutal-martyr-ledger');
  check(entry?.sourceFile === resolution.sourceFile, 'the served Martyr edition is the source the editorial ledger records', `${entry?.sourceFile} vs ${resolution.sourceFile}`);
  check(servedByGuideId.get('brutal-martyr-ledger')?.sourceFile === resolution.sourceFile, 'the registry serves the resolved Martyr edition');
  for (const edition of handbookEditionsFor('brutal-martyr-ledger').filter((candidate) => !candidate.primary)) {
    check(existsSync(join(HANDBOOK_DIR, edition.sourceFile)), `the superseded Martyr edition stays on disk (${edition.label})`);
    check(!registeredFiles.includes(edition.sourceFile), `the superseded Martyr edition is not registered (${edition.label})`);
  }
}

// ---------------------------------------------------------------------------
// 3. Video mapping integrity
// ---------------------------------------------------------------------------
const videos = allHandbookChapterVideos();
const registeredGuideIds = new Set(served.map((record) => record.guide.id));
const catalogGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id));
for (const video of videos) {
  check(catalogGuideIds.has(video.guideId) || registeredGuideIds.has(video.guideId), `video mapping names a real guide (${video.guideId})`);
  const record = servedByGuideId.get(video.guideId);
  if (record && 'sections' in record.guide) {
    const numbered = (record.guide.sections as ContentSections[]).filter((section) => /^\s*Chapter\s+\d+/i.test(section.heading)).length;
    check(video.chapter <= numbered, `video chapter exists in the manuscript (${video.guideId} chapter ${video.chapter} of ${numbered})`);
  }
  check(/^https:\/\//.test(video.url), `video URL is absolute https (${video.guideId} c${video.chapter})`);
}
const videoKeys = videos.map((video) => `${video.guideId}:${video.chapter}`);
check(new Set(videoKeys).size === videoKeys.length, 'no guide has two clips for the same chapter');

// ---------------------------------------------------------------------------
// 4. Per-pattern structure rows
// ---------------------------------------------------------------------------
interface PatternRow {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  status: string;
  satire: {
    guideId: string | null;
    title: string | null;
    sourceFile: string | null;
    editionLabel: string | null;
    stageLabel: string;
    sections: number;
    chapters: number;
    chaptersWithoutText: number;
    videoChapters: number;
    videosMissingForChapters: number;
    published: boolean;
  };
  recovery: PatternRow['satire'];
  missing: string[];
}

const STAGE_LABELS: Record<string, string> = {
  draft: 'Draft',
  'needs-review': 'Needs review',
  approved: 'Approved',
  published: 'Published',
  archived: 'Archived',
};

function stageLabelFor(guideId: string | null, published: boolean): string {
  if (!guideId) return 'Not written';
  if (published) return 'Published';
  const entry = ledgerByGuideId.get(guideId);
  return entry ? STAGE_LABELS[entry.stage] ?? entry.stage : 'Draft';
}

function describeGuide(
  guideId: string | null,
  sections: readonly ContentSections[] | null,
  published: boolean,
  patternId: string,
): PatternRow['satire'] {
  if (!guideId || !sections) {
    return {
      guideId: null,
      title: null,
      sourceFile: null,
      editionLabel: null,
      stageLabel: 'Not written',
      sections: 0,
      chapters: 0,
      chaptersWithoutText: 0,
      videoChapters: 0,
      videosMissingForChapters: 0,
      published: false,
    };
  }
  const groups = buildGuideChapters(sections, { title: '', subtitle: undefined });
  const chaptersWithoutText = groups.filter(
    (group) => !group.sections.some((section) => sectionHasBody(section)),
  ).length;
  const numbered = sections.filter((section) => /^\s*Chapter\s+\d+/i.test(section.heading)).length;
  const clips = handbookVideoChapters(guideId).filter((chapter) => chapter <= numbered).length;
  const record = servedByGuideId.get(guideId);
  return {
    guideId,
    title: record?.guide.title ?? null,
    sourceFile: record?.sourceFile ?? null,
    editionLabel: primaryHandbookEdition(guideId)?.label ?? null,
    stageLabel: stageLabelFor(guideId, published),
    sections: sections.length,
    chapters: groups.filter((group) => group.kind === 'chapter').length,
    chaptersWithoutText,
    videoChapters: clips,
    videosMissingForChapters: numbered - clips,
    published,
  };
}

const rows: PatternRow[] = [];
for (const pattern of listAllPatterns()) {
  const publishedSatire = getBrutalGuideForPattern(pattern);
  const publishedRecovery = getRecoveryGuideForPattern(pattern);
  const draftSatire = served.find((record) => record.contentType === 'brutal-guide' && record.guide.patternIds.includes(pattern.id)) ?? null;
  const draftRecovery = served.find((record) => record.contentType === 'recovery-guide' && record.guide.patternIds.includes(pattern.id)) ?? null;
  const satireSections = (publishedSatire?.sections ?? (draftSatire && 'sections' in draftSatire.guide ? draftSatire.guide.sections : null)) as ContentSections[] | null;
  const recoverySections = (publishedRecovery?.sections ?? (draftRecovery && 'sections' in draftRecovery.guide ? draftRecovery.guide.sections : null)) as ContentSections[] | null;
  const satireId = publishedSatire?.id ?? draftSatire?.guide.id ?? null;
  const recoveryId = publishedRecovery?.id ?? draftRecovery?.guide.id ?? null;
  const missing: string[] = [];
  if (!satireSections) missing.push('Satire manuscript not added yet');
  if (!recoverySections) missing.push('Recovery manuscript not added yet');
  if (satireSections && satireId && handbookVideoChapters(satireId).length === 0) missing.push('Satire chapter video not uploaded');
  if (recoverySections && recoveryId && handbookVideoChapters(recoveryId).length === 0) missing.push('Recovery chapter video not uploaded');
  rows.push({
    id: pattern.id,
    title: pattern.title,
    slug: pattern.slug,
    published: pattern.published,
    status: pattern.status,
    satire: describeGuide(satireId, satireSections, Boolean(publishedSatire?.published), pattern.id),
    recovery: describeGuide(recoveryId, recoverySections, Boolean(publishedRecovery?.published), pattern.id),
    missing,
  });
}

// Structural invariants every row must satisfy.
check(getPatternCatalogIntegrity().length === 0, 'catalog integrity reports no issues', getPatternCatalogIntegrity().map((issue) => issue.code).join(', '));
for (const row of rows) {
  check(getPatternBySlug(row.slug)?.id === row.id, `pattern slug resolves to itself (${row.slug})`);
  check(getPatternById(row.id)?.slug === row.slug, `pattern id resolves to itself (${row.id})`);
}
const slugs = rows.map((row) => row.slug);
check(new Set(slugs).size === slugs.length, 'no two canonical patterns share a slug');

// Related-pattern links and genre entries must resolve to real patterns.
for (const pattern of listAllPatterns()) {
  for (const relation of getRelationsForPattern(pattern.id)) {
    check(Boolean(getPatternById(relation.pattern.id)), `related-pattern link resolves (${pattern.id} → ${relation.pattern.id})`);
  }
  for (const genre of genresForPattern(pattern.id)) {
    check(BROWSE_GENRES.some((entry) => entry.genreId === genre.genreId), `genre link resolves (${pattern.id} → ${genre.genreId})`);
  }
}

// Guides must point at real patterns, and drafts must never claim publication.
for (const record of served) {
  for (const patternId of record.guide.patternIds) {
    check(Boolean(getPatternById(patternId)), `manuscript backlink resolves (${record.sourceFile} → ${patternId})`);
  }
  check(record.guide.published === false, `a registered manuscript is readable but not published (${record.sourceFile})`);
}
for (const guide of [...listPublishedBrutalGuides(), ...listPublishedRecoveryGuides()]) {
  for (const patternId of guide.patternIds) {
    check(Boolean(getPatternById(patternId)), `published guide backlink resolves (${guide.id} → ${patternId})`);
  }
}

// ---------------------------------------------------------------------------
// 5. Report
// ---------------------------------------------------------------------------
const missingCounts = new Map<string, number>();
for (const row of rows) for (const item of row.missing) missingCounts.set(item, (missingCounts.get(item) ?? 0) + 1);

const gaps = rows.filter((row) => row.missing.length > 0);
const partialChapters = served
  .map((record) => ({
    guideId: record.guide.id,
    sourceFile: record.sourceFile,
    chaptersWithoutText: describeGuide(record.guide.id, ('sections' in record.guide ? record.guide.sections : null) as ContentSections[], false, record.guide.patternIds[0] ?? '')
      .chaptersWithoutText,
    videosMissingForChapters: describeGuide(record.guide.id, ('sections' in record.guide ? record.guide.sections : null) as ContentSections[], false, record.guide.patternIds[0] ?? '')
      .videosMissingForChapters,
  }))
  .filter((entry) => entry.chaptersWithoutText > 0 || entry.videosMissingForChapters > 0);

const report = {
  generatedAt: new Date().toISOString(),
  catalog: {
    patterns: rows.length,
    published: rows.filter((row) => row.published).length,
    unpublished: rows.filter((row) => !row.published).length,
    brutalGuidesPublished: PATTERN_DYNAMICS_CATALOG.brutalGuides.filter((guide) => guide.published).length,
    recoveryGuidesPublished: PATTERN_DYNAMICS_CATALOG.recoveryGuides.filter((guide) => guide.published).length,
    manuscriptsRegistered: served.length,
    reviewedNotPublished: served.filter((record) => {
      const stage = ledgerByGuideId.get(record.guide.id)?.stage;
      return stage !== undefined && !REVIEW_PENDING_STAGES.has(stage as never) && stage !== 'published';
    }).length,
  },
  missingCategories: Object.fromEntries([...missingCounts.entries()].sort((a, b) => b[1] - a[1])),
  editionResolutions: handbookEditionsFor('brutal-martyr-ledger').map((edition) => ({
    guideId: 'brutal-martyr-ledger',
    ...edition,
    onDisk: existsSync(join(HANDBOOK_DIR, edition.sourceFile)),
    registered: registeredFiles.includes(edition.sourceFile),
  })),
  skippedSuperseded,
  chapterGaps: partialChapters,
  patternsWithGaps: gaps,
  patterns: rows,
};

writeFileSync(OUT_PATH, `${JSON.stringify(report, null, 2)}\n`);

console.log('Pattern structure audit');
console.log(`  canonical patterns: ${report.catalog.patterns} (${report.catalog.published} published, ${report.catalog.unpublished} unpublished)`);
console.log(`  registered manuscripts: ${report.catalog.manuscriptsRegistered} · published guides: ${report.catalog.brutalGuidesPublished + report.catalog.recoveryGuidesPublished}`);
console.log(`  patterns with a missing category: ${gaps.length}/${rows.length}`);
for (const [label, count] of Object.entries(report.missingCategories)) console.log(`    ${count.toString().padStart(3)}  ${label}`);
console.log(`  manuscripts with chapter-level gaps: ${partialChapters.length}`);
for (const entry of partialChapters.slice(0, 12)) {
  console.log(`    ${entry.guideId}: ${entry.chaptersWithoutText} chapter(s) without text, ${entry.videosMissingForChapters} chapter(s) without a clip`);
}
console.log(`  report: ${OUT_PATH}`);
console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
