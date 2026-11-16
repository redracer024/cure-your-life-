/**
 * Evidence-driven import — the shapes the real archive actually contains.
 *
 * The first importer only understood `SALEM-01 LABEL |` and a hand-written
 * two-entry series table, so a real 1,045-file archive imported as "1,045
 * files, zero matches". These checks pin the corrections:
 *
 *  1. a mixed-event folder imports every event series it names, and a series
 *     nobody has seen before becomes an unconfirmed private collection, not a
 *     skipped block;
 *  2. handbook tags import as handbook chapters, apart from event comedy;
 *  3. `Pattern / Guide chapter NN` batches import without any code at all, and
 *     a `pattern-b01` file maps by guide + chapter rather than by file order;
 *  4. evidence split across a folder and its child is paired, not reported as
 *     two half-batches;
 *  5. a half-written `.part` file is not inventoried, a malformed state file is
 *     reported, and a second import writes nothing new;
 *  6. a human's attach survives a rescan.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  applyFolderPlan,
  applyImportPlan,
  buildFolderPlan,
  buildImportPlan,
  emptyCatalog,
} from '../src/lib/video/catalog';
import type { VideoCatalogState } from '../src/lib/video/types';
import { scanFolder } from '../src/lib/server/videoScan';

let failed = 0;
const assert = (value: unknown, label: string) => {
  if (!value) {
    failed += 1;
    console.error(`FAIL ${label}`);
  } else console.log(`ok ${label}`);
};

const NOW = '2026-11-16T09:00:00.000Z';
const fixture = (blocks: string[]) => `${blocks.join('\n\n')}\n`;
const block = (number: number, first: string, task: string, body = '') =>
  `Prompt ${number}: ${first}${body ? ` ${body}` : ''}\nTask ID: ${task}\nURL: https://example.invalid/${task}.mp4`;

// ---------------------------------------------------------------------------
// 1 — mixed events, and an event nobody modelled before
// ---------------------------------------------------------------------------
const mixedExport = fixture([
  block(1, 'SUPPER-01 MARTYR |', 'task_supper01', 'A candlelit table.'),
  block(2, 'SUPPER-02 WHITE KNIGHT |', 'task_supper02', 'A guest arrives late.'),
  block(3, 'HOA_03_PERFECTIONIST_UNAPPROVED_BEIGE_PAINT_10s', 'task_hoa03', 'A beige swatch.'),
  block(4, 'NK-01 SELF-RIGHTEOUS |', 'task_nk01', 'A broadcast tower.'),
]);
const mixedState = {
  1: { prompt: 'SUPPER-01 MARTYR | A candlelit table.', status: 'completed', id: 'task_supper01' },
  2: { prompt: 'SUPPER-02 WHITE KNIGHT | A guest arrives late.', status: 'completed', id: 'task_supper02' },
  3: { prompt: '[HOA_03_PERFECTIONIST_UNAPPROVED_BEIGE_PAINT_10s] A beige swatch.', status: 'completed', id: 'task_hoa03' },
  4: { prompt: 'NK-01 SELF-RIGHTEOUS | A broadcast tower.', status: 'completed', id: 'task_nk01' },
};

const mixed = buildImportPlan(
  {
    label: 'mixed-events',
    sourceName: '- THE LAST SUPPER\n- NORTH KOREA',
    exportText: mixedExport,
    stateRaw: mixedState,
    now: NOW,
  },
  emptyCatalog(),
);

assert(mixed.summary.skippedBlocks === 0, `no block is skipped when it carries a reference (got ${mixed.summary.skippedBlocks})`);
assert(mixed.summary.eventSubmissions === 4, `four event submissions (got ${mixed.summary.eventSubmissions})`);
assert(
  JSON.stringify(mixed.sketches.map((sketch) => sketch.code).sort()) ===
    JSON.stringify(['HOA-03', 'NK-01', 'SUPPER-01', 'SUPPER-02']),
  `codes preserved verbatim (got ${mixed.sketches.map((sketch) => sketch.code).join(', ')})`,
);
const supper = mixed.collections.find((collection) => collection.key === 'SUPPER');
assert(supper?.kind === 'event' && supper?.seeded === false, 'a discovered event is an unconfirmed event collection');
assert(supper?.title === 'The Last Supper', `the title comes from the archive's own folder line (got ${supper?.title})`);
assert(
  mixed.collections.some((collection) => collection.key === 'HOA' && collection.title.toLowerCase().includes('hoa')),
  'a bracket-labelled series keeps the folder wording for its proposal',
);
const mixedApplied = applyImportPlan(emptyCatalog(), mixed, 'user-test').state;
assert(
  mixedApplied.series.some((series) => series.id === 'series-handbook') &&
    mixedApplied.series.some((series) => series.id === 'series-events'),
  'both series catalogues exist after an event import',
);
assert(
  mixedApplied.collections.every((collection) => collection.confirmedAt === null || collection.confirmedBy === 'import:seed'),
  'a discovered collection is stored unconfirmed',
);

// ---------------------------------------------------------------------------
// 2 — handbook tags, chapters and parts
// ---------------------------------------------------------------------------
const handbookExport = fixture([
  block(1, '[hypervigilant-one-b01-v01]', 'task_hv01', 'Handbook: BodySignal — The Hypervigilant One; Chapter 1: Audit the Room.'),
  block(2, '[hypervigilant-one-bs01-v02]', 'task_hvbs01', 'Handbook: BodySignal — The Hypervigilant One; Chapter 1: Audit the Room.'),
  block(3, '[mystery-pattern-b02-v01]', 'task_my02', 'A scene with no pattern line at all.'),
]);
const handbook = buildImportPlan(
  { label: 'handbook-batch', sourceName: 'downloaded_videos', exportText: handbookExport, stateRaw: {}, now: NOW },
  emptyCatalog(),
);

assert(handbook.summary.handbookBlocks === 3, `three handbook blocks (got ${handbook.summary.handbookBlocks})`);
assert(handbook.summary.eventSubmissions === 0, 'handbook prompts are not event submissions');
const hyper = handbook.collections.find((collection) => collection.slug === 'handbook-hypervigilant-one');
assert(hyper?.kind === 'handbook' && hyper?.title === 'The Hypervigilant One', `handbook collection uses the prompt's pattern name (got ${hyper?.title})`);
assert(
  handbook.sketches.some((sketch) => sketch.code === 'HYPERVIGILANT-ONE-B01') &&
    handbook.sketches.some((sketch) => sketch.code === 'HYPERVIGILANT-ONE-BS01'),
  'a bonus-scene chapter does not collapse into the base chapter',
);
const hvPatterns = handbook.sketches.find((sketch) => sketch.code === 'HYPERVIGILANT-ONE-B01')!.patterns;
assert(
  hvPatterns.length === 1 && hvPatterns[0].state === 'confirmed' && hvPatterns[0].patternId === 'hypervigilant-one',
  `a label with a canonical record is linked (got ${JSON.stringify(hvPatterns)})`,
);
const mystery = handbook.sketches.find((sketch) => sketch.code === 'MYSTERY-PATTERN-B02')!;
assert(mystery.patterns.length === 0, 'a prompt with no pattern line invents no pattern link');

// ---------------------------------------------------------------------------
// 3 — chapter batches without any code
// ---------------------------------------------------------------------------
const chapterExport = fixture([
  block(1, 'Controller / Satire chapter 01 —', 'task_cs01', 'A meeting room.'),
  block(2, 'Controller / Satire chapter 02 —', 'task_cs02', 'A calendar.'),
  block(3, 'Controller / Recovery chapter 01 —', 'task_cr01', 'A quieter room.'),
]);
const chapterPlan = buildImportPlan(
  { label: 'chapter-batch', sourceName: 'New Folder 1', exportText: chapterExport, stateRaw: {}, now: NOW },
  emptyCatalog(),
);
assert(chapterPlan.summary.chapterBlocks === 3, `three chapter blocks (got ${chapterPlan.summary.chapterBlocks})`);
assert(
  JSON.stringify(chapterPlan.sketches.map((sketch) => sketch.code).sort()) ===
    JSON.stringify(['CONTROLLER-R01', 'CONTROLLER-S01', 'CONTROLLER-S02']),
  `satire and recovery chapters get different codes (got ${chapterPlan.sketches.map((sketch) => sketch.code).join(', ')})`,
);
const chapterCollection = chapterPlan.collections.find((collection) => collection.slug === 'handbook-controller');
assert(chapterCollection?.kind === 'handbook', 'chapter material is kept apart from event comedy');

// ---------------------------------------------------------------------------
// 3b — a chapter prompted twice is one sketch with one original
// ---------------------------------------------------------------------------
// The real archive regenerated many chapters, so two prompts in one batch name
// the same code. Both used to be written as `primary`, which made the sketch's
// evidence panel show two originals. The first prompt owns primary; the second
// is a repeat render of the same chapter.
const repeatExport = fixture([
  block(1, '[controller-b01-v01]', 'task_rep01', 'Handbook: BodySignal — Controller; Chapter 1: The First Meeting.'),
  block(2, '[controller-b01-v02]', 'task_rep02', 'Handbook: BodySignal — Controller; Chapter 1: The First Meeting.'),
  block(3, '[controller-b02-v01]', 'task_rep03', 'Handbook: BodySignal — Controller; Chapter 2: A Second Room.'),
]);
const repeatPlan = buildImportPlan(
  { label: 'repeat-batch', sourceName: 'downloaded_videos', exportText: repeatExport, stateRaw: {}, now: NOW },
  emptyCatalog(),
);
const relationOf = (number: number) => repeatPlan.submissions.find((entry) => entry.number === number)!.sketches[0].relation;
assert(relationOf(1) === 'primary', `the first prompt for a chapter is primary (got ${relationOf(1)})`);
assert(relationOf(2) === 'repeat', `a second prompt for the same chapter is a repeat (got ${relationOf(2)})`);
assert(relationOf(3) === 'primary', `a different chapter is still someone's primary (got ${relationOf(3)})`);

const repeatState = applyImportPlan(emptyCatalog(), repeatPlan, 'user-test').state;
const repeatLinks = repeatState.submissionSketches.filter((link) => link.sketchId.endsWith('controller-b01'));
assert(repeatLinks.length === 2, `both renders stay linked to the chapter (got ${repeatLinks.length})`);
assert(
  repeatLinks.filter((link) => link.relation === 'primary').length === 1,
  `one primary link, not two (got ${repeatLinks.map((link) => link.relation).join(', ')})`,
);
assert(
  repeatState.submissions.every((submission) => submission.promptRevisionId !== null),
  'a repeat render still records the prompt it was made from',
);

// The claim spans batches too: the same chapter prompted in a second folder is
// another render of that sketch, not a fresh original.
const otherBatch = buildImportPlan(
  {
    label: 'repeat-batch-two',
    sourceName: 'another folder',
    exportText: fixture([block(1, '[controller-b01-v03]', 'task_rep04', 'Handbook: BodySignal — Controller; Chapter 1: The First Meeting.')]),
    stateRaw: {},
    now: NOW,
  },
  repeatState,
);
assert(
  otherBatch.submissions[0].sketches[0].relation === 'repeat',
  `a chapter already prompted elsewhere is a repeat, not a second primary (got ${otherBatch.submissions[0].sketches[0].relation})`,
);
const acrossBatches = applyImportPlan(repeatState, otherBatch, 'user-test').state;
assert(
  acrossBatches.submissionSketches.filter((link) => link.sketchId.endsWith('controller-b01') && link.relation === 'primary').length === 1,
  'one primary survives across two batches',
);

// Two folders in one scan are planned from the same snapshot, so both plans can
// believe they own the original. The write resolves it: applied second, seen as
// a repeat.
const sameSnapshot = buildImportPlan(
  {
    label: 'repeat-batch-four',
    sourceName: 'a third folder',
    exportText: fixture([block(1, '[controller-b01-v04]', 'task_rep05', 'Handbook: BodySignal — Controller; Chapter 1: The First Meeting.')]),
    stateRaw: {},
    now: NOW,
  },
  emptyCatalog(),
);
assert(
  sameSnapshot.submissions[0].sketches[0].relation === 'primary',
  `from an empty snapshot the plan thinks it owns the original (got ${sameSnapshot.submissions[0].sketches[0].relation})`,
);
const writtenTogether = applyImportPlan(repeatState, sameSnapshot, 'user-test').state;
assert(
  writtenTogether.submissionSketches.filter((link) => link.sketchId.endsWith('controller-b01') && link.relation === 'primary').length === 1,
  'applying a second original writes a repeat, not a second primary',
);

// ---------------------------------------------------------------------------
// 4–6 — the filesystem: split evidence, chapter mapping, .part, rescan
// ---------------------------------------------------------------------------
const root = mkdtempSync(join(tmpdir(), 'video-evidence-'));
const batch = join(root, 'batch');
const downloaded = join(batch, 'downloaded_videos');
mkdirSync(join(downloaded, 'controller'), { recursive: true });
mkdirSync(join(downloaded, 'hypervigilant-one'), { recursive: true });

writeFileSync(join(batch, 'batch_state.json'), JSON.stringify({
  1: { prompt: 'Controller / Satire chapter 01 — A meeting room.', status: 'completed', id: 'task_cs01' },
  2: { prompt: 'Controller / Satire chapter 02 — A calendar.', status: 'completed', id: 'task_cs02' },
  3: { prompt: 'Controller / Recovery chapter 01 — A quieter room.', status: 'completed', id: 'task_cr01' },
  4: { prompt: '[hypervigilant-one-b01-v01] Handbook: BodySignal — The Hypervigilant One; Chapter 1: Audit the Room.', status: 'completed', id: 'task_hv01' },
}));
writeFileSync(join(downloaded, 'completed_videos.txt'), fixture([
  block(1, 'Controller / Satire chapter 01 —', 'task_cs01', 'A meeting room.'),
  block(2, 'Controller / Satire chapter 02 —', 'task_cs02', 'A calendar.'),
  block(3, 'Controller / Recovery chapter 01 —', 'task_cr01', 'A quieter room.'),
  block(4, '[hypervigilant-one-b01-v01]', 'task_hv01', 'Handbook: BodySignal — The Hypervigilant One; Chapter 1: Audit the Room.'),
]));

const clip = (label: string) => Buffer.from(`fake-mp4:${label}`.repeat(32));
writeFileSync(join(downloaded, 'controller', 'controller-b01.mp4'), clip('cs01'));
writeFileSync(join(downloaded, 'controller', 'controller-b02.mp4'), clip('cs02'));
writeFileSync(join(downloaded, 'controller', 'controller-r01.mp4'), clip('cr01'));
writeFileSync(join(downloaded, 'hypervigilant-one', 'batch1__prompt-004__hypervigilant-one-b01-v01.mp4'), clip('hv01'));
writeFileSync(join(downloaded, 'hypervigilant-one', 'batch1__prompt-005__hypervigilant-one-b09-v01.mp4.part'), clip('partial'));

process.env.VIDEO_SCAN_ROOTS = root;
const scan = await scanFolder({ path: batch, depth: 4 });
assert(scan.inputs.length === 1, `the state and export are paired into one evidence set (got ${scan.inputs.length})`);
assert(scan.files.length === 4, `four MP4s inventoried; the .part file is not (got ${scan.files.length})`);
assert(
  scan.inputs[0].stateFrom !== null || scan.inputs[0].exportFrom !== null,
  'the paired input records where the borrowed half came from',
);

const first = buildFolderPlan(scan, emptyCatalog());
assert(first.summary.filenameProposals === 4, `all four chapter/tag files are proposed matches (got ${first.summary.filenameProposals})`);
assert(first.summary.unmatchedFiles === 0, `nothing is left unresolved (got ${first.summary.unmatchedFiles})`);
const controllerB01 = first.files.find((file) => file.name === 'controller-b01.mp4')!;
assert(controllerB01.sketchCodes.join(',') === 'CONTROLLER-S01', `chapter 1 maps to satire chapter 1 (got ${controllerB01.sketchCodes.join(',')})`);
const controllerR01 = first.files.find((file) => file.name === 'controller-r01.mp4')!;
assert(controllerR01.sketchCodes.join(',') === 'CONTROLLER-R01', `recovery chapter 1 maps to the recovery sketch (got ${controllerR01.sketchCodes.join(',')})`);
const hvFile = first.files.find((file) => file.name.includes('hypervigilant-one-b01'))!;
assert(hvFile.sketchCodes.join(',') === 'HYPERVIGILANT-ONE-B01', 'an exact handbook tag maps to its chapter');

const applied = applyFolderPlan(emptyCatalog(), first, 'user-test');
let state: VideoCatalogState = applied.state;
assert(applied.result.newFiles === 4, `four files recorded (got ${applied.result.newFiles})`);
assert(
  state.collections.some((collection) => collection.slug === 'handbook-controller' && collection.kind === 'handbook'),
  'the controller chapters are a handbook collection',
);

const rescan = await scanFolder({ path: batch, depth: 4 });
const second = buildFolderPlan(rescan, state);
const again = applyFolderPlan(state, second, 'user-test');
assert(again.result.newFiles === 0, `a rescan adds no files (got ${again.result.newFiles})`);
assert(again.result.created.sketches === 0 && again.result.created.submissions === 0, 'a rescan creates no sketches or submissions');

// A human's attach is a decision the next scan must not overwrite.
const random = join(downloaded, 'controller', 'unnamed-download.mp4');
writeFileSync(random, clip('manual'));
const withRandom = buildFolderPlan(await scanFolder({ path: batch, depth: 4 }), again.state);
const target = withRandom.files.find((file) => file.name === 'unnamed-download.mp4')!;
assert(target.matchState === 'unmatched', 'a file with no evidence starts unresolved');
assert(target.candidates.length > 0, 'an unresolved file still offers candidate prompts');
const inventoried = applyFolderPlan(again.state, withRandom, 'user-test').state;
const attachedState = JSON.parse(JSON.stringify(inventoried)) as VideoCatalogState;
const attachedFile = attachedState.localFiles!.find((file) => file.id === target.id)!;
attachedFile.matchState = 'manual';
attachedFile.submissionId = attachedState.submissions.find((submission) => submission.number === 1)!.id;
attachedFile.sketchCodes = ['CONTROLLER-S01'];
const afterAttach = buildFolderPlan(await scanFolder({ path: batch, depth: 4 }), attachedState);
const stillAttached = afterAttach.files.find((file) => file.name === 'unnamed-download.mp4')!;
assert(
  stillAttached.matchState === 'manual' && stillAttached.submissionId === attachedFile.submissionId,
  'a rescan keeps the human attach',
);

// A malformed state file is reported, not treated as empty.
const broken = join(root, 'broken');
mkdirSync(broken, { recursive: true });
writeFileSync(join(broken, 'batch_state.json'), '{ not json');
const brokenScan = await scanFolder({ path: broken, depth: 2 });
assert(brokenScan.inputs.length === 1, 'a malformed state file still produces an input set');
assert(brokenScan.inputs[0].problems.length === 1, 'the parse failure is recorded on the input');

console.log('');
if (failed > 0) {
  console.error(`video evidence import: ${failed} check(s) failed`);
  process.exit(1);
}
console.log('video evidence import: all checks passed');
