#!/usr/bin/env tsx
/**
 * Report what a folder scan would do, without doing any of it.
 *
 * The Studio's import screen runs the same planner and then asks before
 * applying. This script is the terminal equivalent of the preview step: it
 * walks one folder, reads the batch evidence it finds, matches files to
 * submissions, and prints the summary. It never writes to the catalog, never
 * moves or renames a file, and never uploads anything.
 *
 *   npx tsx scripts/video-scan-report.ts --path "$HOME/Downloads"
 *   npx tsx scripts/video-scan-report.ts --path "$HOME/Downloads" --depth 1 --files 40
 *
 * `--catalog` defaults to the same file the dev server reads, so "already
 * imported" counts reflect the catalog the Studio would actually see. Exits 2
 * when the folder cannot be scanned (bad path, outside the allowed roots).
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildFolderPlan } from '../src/lib/video/catalog';
import { scanFolder, scanRoots } from '../src/lib/server/videoScan';
import { getVideoStore } from '../src/lib/server/videoStore';

type Args = Record<string, string>;

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const [key, inline] = token.slice(2).split('=');
    if (inline !== undefined) args[key] = inline;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
      args[key] = argv[i + 1];
      i += 1;
    } else args[key] = 'true';
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const path = args.path ?? `${process.env.HOME}/Downloads`;
const depth = args.depth ? Number(args.depth) : undefined;
const maxFiles = args.files ? Number(args.files) : undefined;

if (args.catalog) process.env.VIDEO_CATALOG_FILE = resolve(args.catalog);
const store = getVideoStore();

const human = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

async function main() {
  console.log(`Scanning ${path}`);
  console.log(`Allowed roots: ${scanRoots().join(', ')}`);
  console.log(
    store
      ? `Comparing against catalog ${process.env.VIDEO_CATALOG_FILE}`
      : 'No catalog configured (VIDEO_CATALOG_FILE is unset): every record counts as new.',
  );

  const scan = await scanFolder({ path, depth, maxFiles });
  const current = store ? await store.read() : (await import('../src/lib/video/catalog')).emptyCatalog();
  const plan = buildFolderPlan(scan, current);
  const { summary } = plan;

  console.log('');
  console.log(`Inputs read        ${summary.inputs} (${summary.modelledInputs} modelled)`);
  console.log(`  already imported ${summary.alreadyImportedInputs}`);
  for (const { input, plan: inputPlan } of plan.inputs) {
    const where = input.dir === scan.root ? '.' : input.dir.slice(scan.root.length + 1);
    const state = inputPlan.submissions.length > 0
      ? `${inputPlan.submissions.length} submission(s)`
      : 'no modelled submissions — prompts from a series this catalog does not carry';
    console.log(`    ${where || '.'}: ${state}`);
  }
  console.log(`New sketches       ${summary.newSketches}`);
  console.log(`New submissions    ${summary.newSubmissions}`);
  console.log(`Conflicts          ${summary.conflicts}`);
  console.log(`Skipped blocks     ${summary.skippedBlocks}`);
  console.log('');
  console.log(`Files found        ${summary.files} (${summary.filesHashed} hashed)`);
  console.log(`  task-id matches  ${summary.taskIdMatches}`);
  console.log(`  filename guesses ${summary.filenameProposals}`);
  console.log(`  unmodelled       ${summary.unmodelledFiles}`);
  console.log(`  unmatched        ${summary.unmatchedFiles}`);
  console.log(`  duplicate bytes  ${summary.duplicateFiles}`);
  if (summary.truncated) {
    console.log('NOTE: the walk stopped early — folders remained at the depth limit, or the file cap was hit.');
    console.log('      Raise --depth and/or --files to see the rest.');
  }

  const unmatched = plan.files.filter((file) => file.matchState === 'unmatched');
  if (unmatched.length > 0) {
    console.log('');
    console.log('Unmatched files (kept in the inventory, attached to nothing):');
    for (const file of unmatched.slice(0, 25)) {
      console.log(`  ${human(file.bytes).padStart(9)}  ${file.relPath}${file.duplicateOf ? '  [duplicate]' : ''}`);
    }
    if (unmatched.length > 25) console.log(`  … ${unmatched.length - 25} more`);
  }

  const matched = plan.files.filter((file) => file.matchState !== 'unmatched' && file.matchState !== 'unmodelled');
  if (matched.length > 0) {
    console.log('');
    console.log('Matched files:');
    for (const file of matched) {
      console.log(`  ${file.matchState.padEnd(18)} ${file.relPath} → ${file.sketchCodes.join(', ') || 'no sketch'}`);
      if (file.note) console.log(`  ${' '.repeat(19)}${file.note}`);
    }
  }

  console.log('');
  console.log('Nothing was written. Use the Studio to preview and apply the same plan.');
  if (existsSync(resolve(path))) return;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(2);
});
