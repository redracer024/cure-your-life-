/**
 * Folder scan — reconciliation, matching, and idempotent import.
 *
 * The scan is the part that touches real files, so the test uses a temporary
 * folder that looks like an archive: the real Salem/Titanic state and export,
 * plus five files that exercise every match state. Nothing outside the temp
 * folder is read or written.
 *
 * Contracts:
 *  1. the state and export are read as evidence, never modified;
 *  2. a file carrying a task id matches that submission exactly;
 *  3. a filename prompt number matches only when the prompt text corroborates
 *     the slug, and even then it stays a proposal;
 *  4. identical bytes are one object with duplicate paths, not two files;
 *  5. rescanning after generation continues adds only what is new;
 *  6. a folder outside the configured roots is refused.
 */
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyFolderPlan, buildFolderPlan, emptyCatalog } from '../src/lib/video/catalog';
import { scanFolder, scanRoots, ScanError, parseVideoFilename } from '../src/lib/server/videoScan';

let failed = 0;
const assert = (value: unknown, label: string) => {
  if (!value) {
    failed += 1;
    console.error(`FAIL ${label}`);
  } else console.log(`ok ${label}`);
};

const status = async (run: () => Promise<unknown>, expected: number, label: string) => {
  try {
    await run();
    assert(false, `${label} (no error)`);
  } catch (error) {
    const got = (error as { status?: number }).status;
    assert(got === expected, `${label} (got ${got ?? 'no status'})`);
  }
};

const root = mkdtempSync(join(tmpdir(), 'video-scan-'));
const archive = join(root, 'archive one');
mkdirSync(archive, { recursive: true });
const fixtures = join(process.cwd(), 'tests/fixtures/video');
copyFileSync(join(fixtures, 'salem-titanic-export.txt'), join(archive, 'completed_videos.txt'));
copyFileSync(join(fixtures, 'salem-titanic-state.json'), join(archive, 'batch_state.json'));

const TASK_54 = 'task_9C4c81pSNcX1kfhndxhtjYEy274Ioy9q';
const bytes = (label: string) => Buffer.from(`fake-mp4-bytes:${label}`.repeat(64));
writeFileSync(join(archive, `${TASK_54}.mp4`), bytes('task-54'));
writeFileSync(join(archive, 'copy-of-54.mp4'), bytes('task-54'));
writeFileSync(join(archive, 'batch1__prompt-54__SALEM-25-b01-v01.mp4'), bytes('filename-54'));
writeFileSync(join(archive, 'batch1__prompt-54__UNRELATED-SLUG-b02-v01.mp4'), bytes('wrong-slug'));
writeFileSync(join(archive, 'random-download.mp4'), bytes('ad-hoc'));

const stateBefore = readFileSync(join(archive, 'batch_state.json'));
const exportBefore = readFileSync(join(archive, 'completed_videos.txt'));
const servicingMtime = statSync(join(archive, 'batch_state.json')).mtimeMs;

process.env.VIDEO_SCAN_ROOTS = root;

try {
  // 0 — filename parsing is a hint parser, nothing more.
  const parsed = parseVideoFilename('batch4__prompt-125__hypervigilant-one-b05-v03.mp4');
  assert(
    parsed.promptNumber === 125 && parsed.batchNumber === 4 && parsed.slugToken === 'hypervigilant-one',
    `structured filenames yield batch, prompt and slug (got ${JSON.stringify(parsed)})`,
  );
  assert(parseVideoFilename('random.mp4').promptNumber === null, 'an ad-hoc name yields no prompt number');

  // 1 — the walk itself.
  const scan = await scanFolder({ path: archive, depth: 2 });
  assert(scan.inputs.length === 1, `one input set found (got ${scan.inputs.length})`);
  assert(scan.files.length === 5, `five files inventoried (got ${scan.files.length})`);
  assert(scan.files.every((file) => file.sha256 !== null), 'every file was hashed');
  assert(scanRoots().includes(root), 'the configured root is accepted');

  const plan = buildFolderPlan(scan, emptyCatalog());
  assert(plan.summary.newSketches === 50 && plan.summary.newSubmissions === 49, 'the plan carries the whole archive');
  assert(plan.summary.taskIdMatches === 1, `one task-id match (got ${plan.summary.taskIdMatches})`);
  assert(plan.summary.filenameProposals === 1, `one corroborated filename proposal (got ${plan.summary.filenameProposals})`);
  assert(plan.summary.unmatchedFiles === 3, `three unmatched files: the duplicate copy, the wrong slug, the ad-hoc name (got ${plan.summary.unmatchedFiles})`);
  assert(plan.summary.duplicateFiles === 1, `one duplicate copy (got ${plan.summary.duplicateFiles})`);

  const byName = (name: string) => plan.files.find((file) => file.name === name)!;
  const taskMatch = byName(`${TASK_54}.mp4`);
  assert(
    taskMatch.matchState === 'task-id' && taskMatch.submissionId?.endsWith('-54') === true,
    `task id maps to #54 (got ${taskMatch.submissionId})`,
  );
  assert(taskMatch.sketchCodes.sort().join(',') === 'SALEM-25,TITANIC-01', 'the task match carries both prompted sketches');
  const proposed = byName('batch1__prompt-54__SALEM-25-b01-v01.mp4');
  assert(proposed.matchState === 'filename-proposed', 'corroborated filename stays a proposal');
  assert(proposed.note?.includes('confirm by watching it') === true, 'the proposal says it must be watched');
  const wrongSlug = byName('batch1__prompt-54__UNRELATED-SLUG-b02-v01.mp4');
  assert(wrongSlug.matchState === 'unmatched', 'a filename whose slug is absent from the prompt does not match');
  const random = byName('random-download.mp4');
  assert(random.matchState === 'unmatched' && random.submissionId === null, 'an ad-hoc file is unmatched, not guessed');
  const duplicate = byName('copy-of-54.mp4');
  assert(
    duplicate.duplicateOf === taskMatch.id,
    'identical bytes point at the task-named copy, not at the arbitrary first path',
  );
  assert(taskMatch.duplicateOf === null, 'the task-named file is the representative of the pair');

  // 2 — apply, and prove the evidence files were only read.
  const first = applyFolderPlan(emptyCatalog(), plan, 'owner-1');
  assert(first.result.created.sketches === 50 && first.result.created.submissions === 49, 'the archive is imported');
  assert(first.result.newFiles === 5, `five files recorded (got ${first.result.newFiles})`);
  assert(first.state.localFiles.length === 5, 'the inventory is persisted');
  assert(first.state.scans.length === 1, 'the scan is recorded');
  assert(readFileSync(join(archive, 'batch_state.json')).equals(stateBefore), 'batch_state.json is byte-identical');
  assert(readFileSync(join(archive, 'completed_videos.txt')).equals(exportBefore), 'the export is byte-identical');
  assert(statSync(join(archive, 'batch_state.json')).mtimeMs === servicingMtime, 'the state file was not rewritten');

  // 3 — a rescan after generation continues adds only the new file.
  writeFileSync(join(archive, 'task_newrender000000000000000000000000.mp4'), bytes('new'));
  const rescan = await scanFolder({ path: archive, depth: 2 });
  const replan = buildFolderPlan(rescan, first.state);
  assert(replan.summary.alreadyImportedInputs === 1, 'the second scan sees the source as already imported');
  const second = applyFolderPlan(first.state, replan, 'owner-1');
  assert(Object.values(second.result.created).every((count) => count === 0), 'a rescan creates no duplicate records');
  assert(second.result.newFiles === 1 && second.result.seenFiles === 5, 'only the new file is new');
  assert(second.state.importBatches.length === first.state.importBatches.length, 'no second import batch is written');

  // 4 — roots are enforced.
  await status(() => scanFolder({ path: '/etc' }), 400, 'a folder outside the roots is refused');
  await status(() => scanFolder({ path: 'archive one' }), 400, 'a relative path is refused');
  await status(() => scanFolder({ path: join(root, 'nope') }), 400, 'a missing folder is refused');
  assert(new ScanError('x').status === 400, 'scan errors carry a 400 status');
} finally {
  delete process.env.VIDEO_SCAN_ROOTS;
  rmSync(root, { recursive: true, force: true });
}

console.log(failed === 0 ? '\nvideo folder scan: all checks passed' : `\nvideo folder scan: ${failed} check(s) failed`);
if (failed > 0) process.exit(1);
