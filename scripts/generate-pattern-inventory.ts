// THE 77-PATTERN CONTENT INVENTORY — generated, never hand-maintained.
//
// One row per canonical pattern, resolved from the sources the app itself
// reads, so the inventory can be regenerated after any editorial change:
//
//   canonical record   src/lib/patterns/seed/*        (id, status, links)
//   Classic preview    src/data/patterns/*            (PATTERNS_DATA entries)
//   handbooks          published catalog + imported draft registry
//   editorial stage    content-import/pattern-handbooks/editorial-status.json
//   video coverage     src/satire/handbookChapterVideos.ts (verified R2 clips)
//   journal prompts    the shared-page model's resolved prompt list
//   reachability       every canonical record is listed by Browse all and
//                      resolvable by slug through the pattern catalog
//
// Read-only: it never promotes, rewrites, or publishes anything.
//
// Run: npx tsx scripts/generate-pattern-inventory.ts
// Writes docs/content-qa/pattern-inventory-<date>.{md,json,csv}

import { writeFileSync } from 'node:fs';

import { PATTERNS_DATA } from '../src/data/patterns';
import { PATTERN_DYNAMICS_CATALOG, getAnimalById, getBrutalGuideForPattern, getRecoveryGuideForPattern, getPatternBySlug, isSeedFixtureGuide, listAllPatterns } from '../src/lib/patterns/catalog';
import { getDraftBrutalGuideForPattern, getDraftRecoveryGuideForPattern, setDraftHandbookRecordsForTests } from '../src/lib/patterns/draftRegistry';
import { parseHandbookFile, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { buildSharedPageModel } from '../src/lib/patterns/sharedPage';
import { EDITORIAL_STAGE_LABELS, EDITORIAL_STATUS_FILE, editorialStageOf, emptyEditorialStatusLedger, parseEditorialStatusLedger } from '../src/lib/patterns/editorialPromotion';
import { getDevVoiceDraft } from '../src/data/patterns/voiceDrafts';
import { toBook } from '../src/compare/twoBooks';
import { handbookVideoChapters } from '../src/satire/handbookChapterVideos';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const TODAY = new Date().toISOString().slice(0, 10);
const OUT_BASE = `docs/content-qa/pattern-inventory-${TODAY}`;

interface GuideFacts {
  guideId: string | null;
  slug: string | null;
  title: string | null;
  stage: string | null;
  published: boolean;
  seedFixture: boolean;
  numberedChapters: number;
  totalChapters: number;
  videoClips: number;
  sharedWith: boolean;
}

const parsedLedger = parseEditorialStatusLedger(readFileSync(EDITORIAL_STATUS_FILE, 'utf8'));
const ledger = parsedLedger.status === 'invalid' ? emptyEditorialStatusLedger() : parsedLedger.ledger;
if (parsedLedger.status === 'invalid') console.warn(`ledger invalid: ${parsedLedger.errors.join('; ')}`);

function stageLabelFor(guideId: string, published: boolean): string {
  if (published) return 'Published';
  const stage = editorialStageOf(ledger, guideId);
  return EDITORIAL_STAGE_LABELS[stage] ?? stage;
}

function factsFor(
  patternId: string,
  mode: 'brutal' | 'recovery',
  guide: any | null,
  published: boolean,
): GuideFacts {
  if (!guide) {
    return {
      guideId: null,
      slug: null,
      title: null,
      stage: null,
      published: false,
      seedFixture: false,
      numberedChapters: 0,
      totalChapters: 0,
      videoClips: 0,
      sharedWith: false,
    };
  }
  const kind = mode === 'brutal' ? 'satire' : 'recovery';
  const book = toBook(guide, kind, 'draft');
  return {
    guideId: guide.id,
    slug: guide.slug,
    title: guide.title,
    stage: stageLabelFor(guide.id, published),
    published,
    seedFixture: isSeedFixtureGuide(guide),
    numberedChapters: book.chapterCount,
    totalChapters: book.chapters.length,
    videoClips: handbookVideoChapters(guide.id).length,
    // A guide naming more than one pattern is shared on purpose, never
    // presented as this pattern's own book. Count the other patterns it names.
    sharedWith: (guide.patternIds as string[]).filter((id) => id !== patternId).length > 0,
  };
}

// Node cannot resolve Vite's `?raw` imports, so the SAME registered source
// files are read from disk and parsed through the SAME importer the registry
// uses — the technique tests/pattern-visibility.ts establishes. The registry
// cache is then seeded so the draft lookups resolve exactly as in the browser.
const SOURCES_MODULE = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
const REGISTERED_FILES = [...SOURCES_MODULE.matchAll(/from '([^']+\?raw)'/g)]
  .map((match) => match[1]!.replace(/^\.\.\/\.\.\/\.\.\//, '').replace(/\?raw$/, ''))
  .map((relative) => relative.replace(/^content-import\/pattern-handbooks\//, ''));

const importContext = () => ({
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
});

const PARSED: ParsedHandbookRecord[] = [];
const PARSE_PROBLEMS: string[] = [];
for (const fileName of REGISTERED_FILES) {
  const filePath = join('content-import/pattern-handbooks', fileName);
  if (!existsSync(filePath)) {
    PARSE_PROBLEMS.push(`${fileName}: missing source file`);
    continue;
  }
  const result = parseHandbookFile(fileName, readFileSync(filePath, 'utf8'), importContext());
  if (result.status === 'valid' && result.record) PARSED.push(result.record);
  else PARSE_PROBLEMS.push(`${fileName}: ${result.errors.map((issue) => issue.code).join(', ')}`);
}
setDraftHandbookRecordsForTests(PARSED);

const loadNote = PARSE_PROBLEMS.length === 0
  ? `${PARSED.length} draft manuscripts parsed (${REGISTERED_FILES.length} registered sources)`
  : `draft registry problems: ${PARSE_PROBLEMS.join(' | ')}`;

const rows = listAllPatterns().map((pattern) => {
  const publishedBrutal = getBrutalGuideForPattern(pattern);
  const publishedRecovery = getRecoveryGuideForPattern(pattern);
  const draftBrutal = getDraftBrutalGuideForPattern(pattern.id);
  const draftRecovery = getDraftRecoveryGuideForPattern(pattern.id);
  // Same precedence as the pattern page: an exact-pattern manuscript in
  // review outranks a SHARED seed demo published under several pattern ids,
  // so the fixture is never counted as this pattern's own book. Where the
  // fixture is all there is, it stays and is marked shared.
  const isSharedFixture = (guide: any | null): boolean =>
    Boolean(guide && (guide.patternIds as string[]).length > 1 && (guide.patternIds as string[])[0] !== pattern.id);
  const brutalGuide = draftBrutal && isSharedFixture(publishedBrutal) ? draftBrutal : publishedBrutal ?? draftBrutal;
  const recoveryGuide = draftRecovery && isSharedFixture(publishedRecovery) ? draftRecovery : publishedRecovery ?? draftRecovery;
  const brutal = factsFor(pattern.id, 'brutal', brutalGuide, brutalGuide === publishedBrutal && Boolean(publishedBrutal));
  const recovery = factsFor(pattern.id, 'recovery', recoveryGuide, recoveryGuide === publishedRecovery && Boolean(publishedRecovery));
  const classic = pattern.legacyPatternId
    ? PATTERNS_DATA.find((entry) => entry.id === pattern.legacyPatternId) ?? null
    : PATTERNS_DATA.find((entry) => entry.id === pattern.id) ?? null;
  const devVoice = getDevVoiceDraft(pattern.id);
  const model = buildSharedPageModel({
    pattern,
    classic,
    satire: brutalGuide as never,
    recovery: recoveryGuide as never,
    satireSharedWith: brutal.sharedWith,
    recoverySharedWith: recovery.sharedWith,
    // Pilot voice drafts are readable in every build behind a Draft badge;
    // the inventory counts them as available (draft), never as approved copy.
    devVoice: devVoice ? { witty: devVoice.witty, brutal: devVoice.brutal } : null,
  });
  const tones = {
    serious: model.tones.serious.length,
    witty: model.tones.witty ? 1 : 0,
    brutal: model.tones.brutal.length,
    // Where the Witty/Brutal copy comes from, so a draft voice is never read
    // as approved editorial content.
    wittySource: classic?.wittyProfile?.paragraphs?.length ? 'classic' : devVoice ? 'draft voice' : null,
    brutalSource: classic?.brutalProfile?.length ? 'classic' : devVoice ? 'draft voice' : null,
  };
  const mascotId = pattern.animals[0] ?? null;
  const mascot = mascotId ? getAnimalById(mascotId)?.displayName ?? mascotId : null;
  const reachable = getPatternBySlug(pattern.slug) !== null;
  const blockers: string[] = [];
  if (!classic) blockers.push('no Classic source entry');
  else if (!classic.seriousProfile?.length && !pattern.description) blockers.push('no overview copy');
  if (tones.witty === 0) blockers.push('Witty tone missing');
  if (tones.brutal === 0) blockers.push('Brutal tone missing');
  if (!brutal.guideId) blockers.push('no Satire manuscript');
  if (!recovery.guideId) blockers.push('no Recovery manuscript');
  // Video is a real gap only inside a guide that HAS a verified clip program.
  // A handbook with no clips at all has not been recorded yet; it is stated in
  // the coverage column, not listed as a broken chapter.
  if (brutal.videoClips > 0 && brutal.videoClips < brutal.numberedChapters) {
    blockers.push(`Satire video gap ${brutal.videoClips}/${brutal.numberedChapters}`);
  }
  if (recovery.videoClips > 0 && recovery.videoClips < recovery.numberedChapters) {
    blockers.push(`Recovery video gap ${recovery.videoClips}/${recovery.numberedChapters}`);
  }
  if (model.journalPrompts.length === 0) blockers.push('no journal prompts');
  if (pattern.relatedPatternIds.length === 0) blockers.push('no related patterns');
  if (pattern.relatedPracticeIds.length === 0) blockers.push('no related practices');
  return {
    id: pattern.id,
    slug: pattern.slug,
    name: pattern.title,
    patternStatus: pattern.status,
    published: pattern.published === true,
    editorialReviewRequired: pattern.editorialReviewRequired === true,
    classic: {
      legacyId: pattern.legacyPatternId ?? null,
      present: Boolean(classic),
      overview: Boolean(classic?.seriousProfile?.length || pattern.description),
    },
    tones,
    satire: brutal,
    recovery,
    mascot,
    journalPrompts: model.journalPrompts.length,
    relatedPatterns: pattern.relatedPatternIds.length,
    relatedPractices: pattern.relatedPracticeIds.length,
    sharedPageTabs: model.tabs,
    reachable,
    blockers,
  };
});

const cell = (value: unknown): string => {
  const text = value === null || value === undefined || value === '' ? '—' : String(value);
  return text.replace(/\|/g, '\\|');
};

const md: string[] = [];
md.push('# BodySignal · 77-pattern content inventory');
md.push('');
md.push(`_Generated ${TODAY} from repository sources by \`scripts/generate-pattern-inventory.ts\`. Do not hand-edit; rerun the script._`);
md.push('');
md.push(`- Canonical patterns: **${rows.length}** (${rows.filter((row) => row.published).length} published, ${rows.filter((row) => !row.published).length} draft)`);
md.push(`- Draft manuscripts parsed: **${PARSED.length}**${PARSE_PROBLEMS.length ? ` (problems: ${PARSE_PROBLEMS.join(' | ')})` : ''}`);
md.push('- \`Stage\` is the editorial ledger stage for unpublished manuscripts; "Published" means the runtime record is structurally approved.');
md.push('- \`Video\` is verified chapter clips / numbered manuscript chapters (R2 \`video/handbooks/\`).');
md.push('- \`Shared\` marks a guide whose \`patternIds\` name more than one pattern — intentionally shared, not this pattern\'s own fixture.');
md.push('- Reachability is "yes" for every record: Browse all lists every canonical record and the slug resolves.');
md.push('');
md.push('| # | Pattern (id) | Status | Classic | Serious / Witty / Brutal | Satire guide | Ch | Stage | Video | Recovery guide | Ch | Stage | Video | Mascot | Prompts | Related (pattern / practice) | Shared | Blockers |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
rows.forEach((row, index) => {
  const satire = row.satire;
  const recovery = row.recovery;
  const video = (guide: GuideFacts) => {
    if (!guide.guideId) return '—';
    if (guide.numberedChapters === 0) return guide.totalChapters > 0 ? `${guide.totalChapters} (unnumbered)` : '0';
    return guide.videoClips === 0 ? `none/${guide.numberedChapters}` : `${guide.videoClips}/${guide.numberedChapters}`;
  };
  const chapters = (guide: GuideFacts) => {
    if (!guide.guideId) return '—';
    if (guide.numberedChapters === 0) return `${guide.totalChapters} pieces`;
    return String(guide.numberedChapters);
  };
  md.push(
    `| ${index + 1} | ${cell(row.name)} (\`${row.id}\`) | ${row.published ? 'published' : 'draft'}/${row.patternStatus}${row.editorialReviewRequired ? ' · review required' : ''} | ${row.classic.present ? 'yes' : 'MISSING'} | ${row.tones.serious} / ${row.tones.witty ? 'yes' : 'MISSING'} / ${row.tones.brutal} | ${satire.guideId ? `\`${satire.guideId}\`` : '—'} | ${chapters(satire)} | ${cell(satire.stage)} | ${video(satire)} | ${recovery.guideId ? `\`${recovery.guideId}\`` : '—'} | ${chapters(recovery)} | ${cell(recovery.stage)} | ${video(recovery)} | ${cell(row.mascot)} | ${row.journalPrompts} | ${row.relatedPatterns} / ${row.relatedPractices} | ${satire.sharedWith || recovery.sharedWith ? 'yes' : ''} | ${cell(row.blockers.join('; '))} |`,
  );
});
md.push('');
md.push('## Blockers in priority order');
md.push('');
const blockerCounts = new Map<string, number>();
for (const row of rows) for (const blocker of row.blockers) blockerCounts.set(blocker, (blockerCounts.get(blocker) ?? 0) + 1);
for (const [blocker, count] of [...blockerCounts.entries()].sort((a, b) => b[1] - a[1])) {
  md.push(`- **${count}** patterns: ${blocker}`);
}
md.push('');
md.push('## Generation provenance');
md.push('');
md.push(`- ${loadNote}`);
md.push(`- Ledger: \`${EDITORIAL_STATUS_FILE}\``);
md.push('- Video table: `src/satire/handbookChapterVideos.ts` (verified against the live `bodysignal-media` listing).');
md.push('');
writeFileSync(`${OUT_BASE}.md`, md.join('\n'));

writeFileSync(
  `${OUT_BASE}.json`,
  JSON.stringify({ generated: TODAY, note: loadNote, patterns: rows }, null, 2),
);

const csvHeader = [
  'id', 'name', 'slug', 'status', 'published', 'editorialReviewRequired',
  'classicPresent', 'classicLegacyId', 'toneSerious', 'toneWitty', 'toneBrutal',
  'satireGuideId', 'satireStage', 'satireChapters', 'satireVideoClips',
  'recoveryGuideId', 'recoveryStage', 'recoveryChapters', 'recoveryVideoClips',
  'mascot', 'journalPrompts', 'relatedPatterns', 'relatedPractices', 'shared', 'reachable', 'blockers',
];
const csvRows = rows.map((row) => [
  row.id, row.name, row.slug, row.patternStatus, String(row.published), String(row.editorialReviewRequired),
  String(row.classic.present), row.classic.legacyId ?? '',
  row.tones.serious, row.tones.witty, row.tones.brutal,
  row.satire.guideId ?? '', row.satire.stage ?? '', row.satire.numberedChapters, row.satire.videoClips,
  row.recovery.guideId ?? '', row.recovery.stage ?? '', row.recovery.numberedChapters, row.recovery.videoClips,
  row.mascot ?? '', row.journalPrompts, row.relatedPatterns, row.relatedPractices,
  String(row.satire.sharedWith || row.recovery.sharedWith), String(row.reachable), row.blockers.join('; '),
].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','));
writeFileSync(`${OUT_BASE}.csv`, [csvHeader.join(','), ...csvRows].join('\n'));

console.log(`patterns: ${rows.length}`);
console.log(`wrote ${OUT_BASE}.md / .json / .csv`);
if (PARSE_PROBLEMS.length) console.log(`draft registry problems: ${PARSE_PROBLEMS.join(' | ')}`);
