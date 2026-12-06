/**
 * Draft visibility contract — the behavior the user asked for, not bundle
 * exclusion.
 *
 *   1. every registered manuscript is READABLE in every build (the registry
 *      loads it through a lazy chunk with no DEV gate);
 *   2. editorial stage is a STATUS, separate from readability: unpublished
 *      records keep `published: false` and carry Draft / Needs review labels;
 *   3. every pattern resolves ITS OWN handbook (no cross-pattern leakage, and
 *      a uniquely named pattern resolves exactly that guide);
 *   4. text and video resolve independently, with distinct missing /
 *      disconnected / present states and specific placeholder copy;
 *   5. protected material stays protected: no credentials, private review
 *      fields, or user journal data in the draft surface or its ledger
 *      projection.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  getDraftBrutalGuideBySlug,
  getDraftBrutalGuideForPattern,
  getDraftRecoveryGuideBySlug,
  getDraftRecoveryGuideForPattern,
  handbookAvailabilityForPattern,
  listDraftHandbookRecords,
  listEditorialDrafts,
  resetDraftHandbookCacheForTests,
  setDraftHandbookRecordsForTests,
} from '../src/lib/patterns/draftRegistry';
import { parseHandbookFile, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { KNOWN_PRACTICE_IDS, PATTERN_DYNAMICS_CATALOG, getPatternById, listAllPatterns } from '../src/lib/patterns/catalog';
import { listHandbookEntries } from '../src/lib/library/handbookCatalog';
import { EDITORIAL_STAGE_LABELS, emptyEditorialStatusLedger, type EditorialStatusLedger } from '../src/lib/patterns/editorialPromotion';
import {
  CHAPTER_TEXT_MISSING_NOTE,
  CHAPTER_VIDEO_DISCONNECTED_NOTE,
  CHAPTER_VIDEO_MISSING_NOTE,
  resolveChapterTextAvailability,
  resolveChapterVideoAvailability,
} from '../src/lib/media/chapterAvailability';
import { R2_MEDIA_BASE } from '../src/data/patternMedia';
import { allHandbookChapterVideos } from '../src/satire/handbookChapterVideos';
import { build, type Plugin } from 'esbuild';

/**
 * Unified search pulls the Vite-only data layer (`import.meta.glob`) and the
 * `?raw` manuscript imports, neither of which a Node test runtime can resolve.
 * Bundle it the way the ailments contract does — a stub glob plus a `?raw`
 * loader — so the REAL search function runs against the REAL registered
 * manuscripts instead of being asserted from source.
 */
const rawMarkdown: Plugin = {
  name: 'raw-markdown',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /\?raw$/ }, (args) => ({
      path: resolve(args.resolveDir, args.path.replace(/\?raw$/, '')),
      namespace: 'raw',
    }));
    pluginBuild.onLoad({ filter: /.*/, namespace: 'raw' }, (args) => ({
      contents: readFileSync(args.path, 'utf8'),
      loader: 'text',
    }));
  },
};

/**
 * The editorial ledger is a Vite virtual module. Stand one in for the bundle so
 * the REAL registry reads a real stage projection instead of falling back to
 * the import default. `brutal-martyr-ledger` is at needs-review here, matching
 * the source ledger.
 */
const virtualLedger: Plugin = {
  name: 'virtual-editorial-ledger',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^virtual:editorial-ledger$/ }, () => ({ path: 'editorial-ledger', namespace: 'ledger' }));
    pluginBuild.onLoad({ filter: /.*/, namespace: 'ledger' }, () => ({
      contents: `export default ${JSON.stringify({
        version: 1,
        description: 'test ledger projection',
        entries: [{ guideId: 'brutal-martyr-ledger', stage: 'needs-review' }],
      })};`,
      loader: 'js',
    }));
  },
};

async function loadUnifiedSearch(): Promise<typeof import('../src/lib/search/unifiedSearch')> {
  const result = await build({
    entryPoints: ['src/lib/search/unifiedSearch.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'silent',
    loader: { '.json': 'json' },
    plugins: [rawMarkdown, virtualLedger],
    define: { 'import.meta.glob': '__testGlob' },
    banner: { js: 'const __testGlob = () => ({});' },
  });
  const code = result.outputFiles[0]?.text ?? '';
  const encoded = Buffer.from(code).toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

// Node test runtimes cannot resolve Vite's `?raw` imports, so this suite reads
// the SAME registered sources from disk and parses them through the SAME
// importer the registry uses, then seeds the registry cache for the lookups.
// (The registry's own dynamic import is exercised by the production build and
// the browser check.)
const SOURCES_MODULE = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
const REGISTERED_FILES = [...SOURCES_MODULE.matchAll(/from '([^']+\?raw)'/g)]
  .map((match) => match[1]!.replace(/^\.\.\/\.\.\/\.\.\//, '').replace(/\?raw$/, ''))
  .map((relative) => relative.replace(/^content-import\/pattern-handbooks\//, ''));

function importContext() {
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
    existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
  };
}

const PARSED: ParsedHandbookRecord[] = [];
const PARSE_PROBLEMS: string[] = [];
for (const fileName of REGISTERED_FILES) {
  const path = join('content-import/pattern-handbooks', fileName);
  if (!existsSync(path)) {
    PARSE_PROBLEMS.push(`${fileName}: missing source file`);
    continue;
  }
  const result = parseHandbookFile(fileName, readFileSync(path, 'utf8'), importContext());
  if (result.status === 'valid' && result.record) PARSED.push(result.record);
  else PARSE_PROBLEMS.push(`${fileName}: ${result.errors.map((issue) => issue.code).join(', ')}`);
}

// ---------------------------------------------------------------------------
console.log('1. the registered manuscripts are readable in every build');
resetDraftHandbookCacheForTests();
{
  assert('1.0 the registry starts empty before a load (async, lazy)', listDraftHandbookRecords().length === 0);
  assert('1.1 every registered source file exists on disk', REGISTERED_FILES.every((fileName) => existsSync(join('content-import/pattern-handbooks', fileName))), REGISTERED_FILES.filter((fileName) => !existsSync(join('content-import/pattern-handbooks', fileName))).join(', '));
  assert('1.2 every registered source parses through the importer', PARSE_PROBLEMS.length === 0 && PARSED.length === REGISTERED_FILES.length, PARSE_PROBLEMS.join(' | '));
  setDraftHandbookRecordsForTests(PARSED);
  const records = PARSED;
  assert('1.3 the synchronous lookup is populated after the load', listDraftHandbookRecords().length === records.length);
  assert(
    '1.4 every record stays draft + review-required + unpublished',
    records.every((record) => record.guide.published === false && record.guide.contentStatus === 'draft' && record.guide.editorialReviewRequired === true),
  );
  assert('1.5 no source file is empty', records.every((record) => record.guide.sections.length > 0));
  assert('1.6 the loader has no DEV gate (source-level)', !readFileSync('src/lib/patterns/draftRegistry.ts', 'utf8').includes('import.meta.env.DEV'));
  assert('1.7 the sources stay a dynamic chunk, never a static import', !readFileSync('src/lib/patterns/draftRegistry.ts', 'utf8').includes("from './draftSources'"));
}

// ---------------------------------------------------------------------------
console.log('2. editorial approval is a STATUS, not a readability gate');
{
  const records = listDraftHandbookRecords();
  const summaries = listEditorialDrafts(emptyEditorialStatusLedger());
  const guides = summaries.filter((summary) => summary.kind !== 'pattern');
  assert('2.1 every readable manuscript appears with a summary', guides.length === records.length, `${guides.length} vs ${records.length}`);
  assert('2.2 an unpromoted manuscript reports Draft', guides.every((guide) => guide.stageLabel === 'Draft'));
  assert('2.3 no summary claims publication', guides.every((guide) => guide.published === false));
  assert('2.4 the label mapping is the single source of stage names', EDITORIAL_STAGE_LABELS.draft === 'Draft' && EDITORIAL_STAGE_LABELS['needs-review'] === 'Needs review');

  // A ledger promotion changes the LABEL, never the readability or the record.
  const target = records[0];
  const ledger = {
    version: 1,
    description: 'test ledger',
    entries: [{ guideId: target.guide.id, stage: 'needs-review' }],
  } as unknown as EditorialStatusLedger;
  const entries = listHandbookEntries(ledger, records);
  const entry = entries.find((candidate) => candidate.guideId === target.guide.id);
  assert('2.5 a promoted stage renders as its label', entry?.stageLabel === 'Needs review', entry?.stageLabel ?? 'missing');
  assert('2.6 promotion never flips publication', entry?.published === false);
  assert('2.7 the manuscript is still in the shelf list', entry !== undefined);
}

// ---------------------------------------------------------------------------
console.log('3. each pattern resolves its own handbook');
{
  const records = listDraftHandbookRecords();
  const patternIds = new Set(listAllPatterns().map((pattern) => pattern.id));
  const named = new Map<string, string[]>();
  for (const record of records) {
    for (const patternId of record.guide.patternIds) {
      const key = `${record.contentType}:${patternId}`;
      const list = named.get(key) ?? [];
      list.push(record.guide.id);
      named.set(key, list);
      assert(`3.1 ${record.guide.id} names a known pattern`, patternIds.has(patternId), patternId);
    }
  }

  for (const record of records) {
    for (const patternId of record.guide.patternIds) {
      const lookup = record.contentType === 'brutal-guide'
        ? getDraftBrutalGuideForPattern(patternId)
        : getDraftRecoveryGuideForPattern(patternId);
      assert(`3.2 ${patternId} resolves a guide that names it`, lookup !== null && lookup.patternIds.includes(patternId), record.guide.id);
      const owners = named.get(`${record.contentType}:${patternId}`) ?? [];
      if (owners.length === 1) {
        assert(`3.3 ${patternId} resolves exactly its single named guide`, lookup?.id === owners[0], `${lookup?.id} vs ${owners[0]}`);
      }
    }
  }

  // Reverse direction: a pattern resolves only guides that name it.
  for (const pattern of listAllPatterns()) {
    for (const kind of ['brutal', 'recovery'] as const) {
      const lookup = kind === 'brutal' ? getDraftBrutalGuideForPattern(pattern.id) : getDraftRecoveryGuideForPattern(pattern.id);
      if (lookup) {
        assert(`3.4 ${pattern.id} ${kind} lookup names the pattern`, lookup.patternIds.includes(pattern.id), lookup.id);
        assert(`3.5 ${pattern.id} ${kind} lookup is unpublished`, lookup.published === false);
      }
    }
    const availability = handbookAvailabilityForPattern(pattern);
    assert(
      `3.6 ${pattern.id} availability matches the lookups`,
      availability.draft.brutal === (getDraftBrutalGuideForPattern(pattern.id) !== null)
        && availability.draft.recovery === (getDraftRecoveryGuideForPattern(pattern.id) !== null),
    );
  }

  // Every manuscript resolves through its own slug in both directions.
  for (const record of records) {
    const bySlug = record.contentType === 'brutal-guide'
      ? getDraftBrutalGuideBySlug(record.guide.slug)
      : getDraftRecoveryGuideBySlug(record.guide.slug);
    assert(`3.7 ${record.guide.slug} resolves by its own slug`, bySlug?.id === record.guide.id, bySlug?.id ?? 'null');
  }
  assert('3.8 a pattern named by no draft guide resolves nothing', getDraftBrutalGuideForPattern('this-pattern-does-not-exist') === null);
  assert('3.9 canonical pattern reads still resolve (spot check)', getPatternById('martyr')?.title.length ? true : false);
}

// ---------------------------------------------------------------------------
console.log('4. text and video resolve independently, with specific placeholders');
{
  // Video: verified clip present.
  const present = resolveChapterVideoAvailability('brutal-controller-my-way', 1);
  assert('4.1 a verified chapter resolves a player', present.state === 'present' && present.url?.startsWith(`${R2_MEDIA_BASE}/video/handbooks/controller/`) === true, present.state);
  assert('4.2 a present clip has no missing note', present.note === null);

  // Video: recorded program, chapter beyond the uploads.
  const missing = resolveChapterVideoAvailability('recovery-controller-not-a-permit', 9);
  assert('4.3 a chapter past the uploads is missing, not disconnected', missing.state === 'missing', missing.state);
  assert('4.4 a missing clip gets the exact placeholder', missing.note === CHAPTER_VIDEO_MISSING_NOTE, missing.note ?? 'null');
  assert('4.5 a missing clip has no URL to fake', missing.url === null);

  // Video: source recorded, but the origin is not connected.
  const offline = resolveChapterVideoAvailability('brutal-controller-my-way', 1, { online: false });
  assert('4.6 offline reads as disconnected', offline.state === 'disconnected', offline.state);
  assert('4.7 a disconnected source gets the exact placeholder', offline.note === CHAPTER_VIDEO_DISCONNECTED_NOTE);
  const foreign = resolveChapterVideoAvailability('brutal-controller-my-way', 1, { origin: 'https://other-media.example' });
  assert('4.8 a clip on a foreign origin is disconnected', foreign.state === 'disconnected');

  // Video: unnumbered matter never claims a numbered clip is missing.
  const unnumbered = resolveChapterVideoAvailability('brutal-controller-my-way', null);
  assert('4.9 unnumbered matter has no missing-clip copy', unnumbered.state === 'missing' && unnumbered.note === null);

  // Video: EVERY handbook carries the slot, chapter by chapter. Most
  // manuscripts have no clips recorded yet, and a numbered chapter says so in
  // one line instead of rendering nothing at all — a silent page left readers
  // unable to tell "no video yet" from "this book has no video".
  const unprogrammed = resolveChapterVideoAvailability('brutal-martyr-ledger', 1);
  assert(
    '4.10 a numbered chapter with no clip names the gap, in any handbook',
    unprogrammed.state === 'missing' && unprogrammed.note === CHAPTER_VIDEO_MISSING_NOTE && unprogrammed.programmed === true,
    unprogrammed.note ?? 'null',
  );
  const unprogrammedMatter = resolveChapterVideoAvailability('brutal-martyr-ledger', null);
  assert('4.10b unnumbered matter in that handbook still claims nothing', unprogrammedMatter.note === null);

  // Text: independent of the video program entirely.
  const textMissing = resolveChapterTextAvailability(false);
  assert('4.11 a chapter with no prose says so', textMissing.state === 'missing' && textMissing.note === CHAPTER_TEXT_MISSING_NOTE, textMissing.note ?? 'null');
  const textPresent = resolveChapterTextAvailability(true);
  assert('4.12 a chapter with prose is present with no note', textPresent.state === 'present' && textPresent.note === null);

  // Both halves at once: a clip can play while the text is honestly absent.
  const clipOnly = { video: present, text: textMissing };
  assert('4.13 a video-only chapter still names its missing text', clipOnly.video.state === 'present' && clipOnly.text.state === 'missing');
  const textOnly = { video: missing, text: textPresent };
  assert('4.14 a text-only chapter still names its missing clip', textOnly.text.state === 'present' && textOnly.video.state === 'missing');

  // Real corpus check: every clip in the table resolves present and its
  // chapter's guide is programmed.
  const clips = allHandbookChapterVideos();
  assert('4.15 every verified clip resolves present', clips.every((clip) => resolveChapterVideoAvailability(clip.guideId, clip.chapter).state === 'present'));

  // The player must CONSUME the resolver's decision. Re-deriving a sentence
  // from `state` alone told readers that unnumbered matter (a satire notice, an
  // appendix) "has no chapter video recorded" — a claim about a chapter that
  // does not exist. This pins the single source of that copy.
  const playerSource = readFileSync('src/components/media/ChapterVideo.tsx', 'utf8');
  assert(
    '4.16 the player reads the resolver note instead of re-deriving it',
    /const note = video\.programmed \? video\.note : null;/.test(playerSource)
      && !/CHAPTER_VIDEO_MISSING_NOTE/.test(playerSource)
      && !/CHAPTER_VIDEO_DISCONNECTED_NOTE/.test(playerSource),
  );
}

// ---------------------------------------------------------------------------
console.log('5. the normal interface reaches the drafts (search + library list)');
{
  const { searchBodySignal } = await loadUnifiedSearch();
  const records = listDraftHandbookRecords();
  const martyr = records.find((record) => record.contentType === 'brutal-guide' && record.guide.patternIds.includes('martyr'));
  assert('5.0 a known draft manuscript exists for the search probe', martyr !== undefined);
  const probe = (martyr?.guide.title ?? '').split(' ').slice(0, 2).join(' ');
  // First call kicks the lazy manuscript chunk (same as a first keystroke).
  searchBodySignal(probe);
  // Give the fire-and-forget parse a moment; the UI re-queries on the ready
  // event, so the second call is what a reader actually sees.
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise((settle) => setTimeout(settle, 25));
    if (searchBodySignal(probe).some((result) => result.id === `brutal-guide:${martyr?.guide.slug}`)) break;
  }
  const results = searchBodySignal(probe);
  const hit = results.find((result) => result.id === `brutal-guide:${martyr?.guide.slug}`);
  assert('5.1 search returns the readable draft manuscript', hit !== undefined, results.map((result) => result.id).join(', '));
  assert('5.2 the search result names its unpublished status and stage', /Draft|Needs review/.test(hit?.title ?? '') && (hit?.subtitle ?? '').toLowerCase().includes('unpublished'), hit?.title);
  assert('5.3 the result opens the guide route', hit?.destination.id === `guide:${martyr?.guide.slug}`);

  // A promoted manuscript is named by its LEDGER stage, not the import
  // default: the title is the one place a search reader learns what they are
  // about to open, so "Draft" must become "Needs review" when that is true.
  const promoted = searchBodySignal(probe).find((result) => result.id === `brutal-guide:${martyr?.guide.slug}`);
  assert('5.3a search names the ledger stage', promoted?.title.includes('Needs review') ?? false, promoted?.title);
  const promotedEntries = listHandbookEntries(
    { version: 1, description: 'test ledger', entries: [{ guideId: martyr!.guide.id, stage: 'needs-review' }] } as unknown as EditorialStatusLedger,
    records,
  );
  const promotedEntry = promotedEntries.find((entry) => entry.guideId === martyr!.guide.id);
  assert('5.3b the library shelf names the same stage', promotedEntry?.stageLabel === 'Needs review' && promotedEntry?.published === false, promotedEntry?.stageLabel);
  const entries = listHandbookEntries(null, records);
  assert('5.4 the library list shelves the drafts', entries.filter((entry) => !entry.published).length === records.length);
  assert('5.5 every unpromoted draft reads as Draft', entries.filter((entry) => !entry.published).every((entry) => entry.stageLabel === 'Draft'));
  assert('5.6 no shelved draft claims publication', entries.filter((entry) => !entry.published).every((entry) => entry.published === false));
}

// ---------------------------------------------------------------------------
console.log('6. protected material stays protected');
{
  const records = listDraftHandbookRecords();
  const serialized = JSON.stringify(records);
  for (const secret of ['SUPABASE_SERVICE_ROLE_KEY', 'STRIPE_SECRET_KEY', 'sk_live', 'Bearer ', 'service_role']) {
    assert(`6.1 no credential marker (${secret}) in draft records`, !serialized.includes(secret));
  }

  const allowed = new Set([
    'kind', 'id', 'slug', 'title', 'subtitle', 'contentStatus', 'stageLabel',
    'editorialReviewRequired', 'published', 'sourceFile', 'sectionCount',
  ]);
  for (const summary of listEditorialDrafts(emptyEditorialStatusLedger())) {
    for (const key of Object.keys(summary)) {
      assert(`6.2 summary exposes only public fields (${key})`, allowed.has(key), summary.id);
    }
  }

  // Journal/user data is a different domain: the draft surface never reads it.
  for (const file of [
    'src/lib/patterns/draftRegistry.ts',
    'src/lib/patterns/draftSources.ts',
    'src/lib/library/handbookCatalog.ts',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert(`6.3 ${file} never touches user journal storage`, !/(localStorage|sessionStorage|journalStorage|useJournal)/.test(source) && !/from '[^']*journal/i.test(source));
  }

  // The production ledger projection ships guide id + stage only.
  const vite = readFileSync('vite.config.ts', 'utf8');
  assert('6.4 the build strips the ledger to guide id plus stage', vite.includes('stripped build ledger: guide stages only') && vite.includes('guideId: entry.guideId, stage: entry.stage'));
  const ledgerSource = readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8');
  assert('6.5 the source ledger is not shipped wholesale (private fields stay in the file)', ledgerSource.includes('reviewedBy') && !serialized.includes('reviewedBy'));
}

if (failures === 0) {
  console.log(`\nall draft-visibility checks passed (${listDraftHandbookRecords().length} readable manuscripts).`);
} else {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
