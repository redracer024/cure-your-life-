#!/usr/bin/env tsx
/**
 * Report what a folder scan would do, without doing any of it.
 *
 * The Studio's import screen runs the same planner and then asks before
 * applying. This script is the terminal equivalent of the preview step: it
 * walks one folder, reads the batch evidence it finds, matches files to
 * prompts, and prints the summary by evidence set, by collection and by
 * outcome. It never writes to the catalog, never moves or renames a file, and
 * never uploads anything.
 *
 *   npx tsx scripts/video-scan-report.ts --path "$HOME/Downloads/MyBatch"
 *   npx tsx scripts/video-scan-report.ts --path "$HOME/Downloads/MyBatch" --depth 6 --files 40
 *
 * `--catalog` defaults to the same file the dev server reads, so "already
 * imported" counts reflect the catalog the Studio would actually see. Exits 2
 * when the folder cannot be scanned (bad path, outside the allowed roots).
 */
import { emptyCatalog, buildFolderPlan } from '../src/lib/video/catalog';
import { scanFolder, scanRoots } from '../src/lib/server/videoScan';
import { getVideoStore } from '../src/lib/server/videoStore';
import { resolve } from 'node:path';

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
const pad = (value: string | number, width: number) => String(value).padStart(width);

async function main() {
  console.log(`Scanning ${path}`);
  console.log(`Allowed roots: ${scanRoots().join(', ')}`);
  console.log(
    store
      ? `Comparing against catalog ${process.env.VIDEO_CATALOG_FILE}`
      : 'No catalog configured (VIDEO_CATALOG_FILE is unset): every record counts as new.',
  );

  const scan = await scanFolder({ path, depth, maxFiles });
  const current = store ? await store.read() : emptyCatalog();
  const plan = buildFolderPlan(scan, current);
  const { summary } = plan;

  console.log('');
  console.log(
    `Walked ${scan.dirsVisited} folders to depth ${scan.depth} — ${summary.files} MP4(s), ${summary.filesHashed} hashed.`,
  );
  if (summary.truncated) {
    console.log('NOTE: the walk stopped early. Folders not entered:');
    for (const dir of scan.skippedDirs.slice(0, 25)) console.log(`  ${dir}`);
    if (scan.skippedDirs.length > 25) console.log(`  … ${scan.skippedDirs.length - 25} more`);
  }

  console.log('');
  console.log('Evidence sets');
  console.log('  folder                                        state export prompts blocks  event hand  chap  unsupported');
  for (const { input, plan: inputPlan } of plan.inputs) {
    const where = input.dir.slice(scan.root.length + 1) || '.';
    console.log(
      `  ${where.slice(0, 44).padEnd(44)}${pad(inputPlan.summary.stateSlots, 6)}${pad(inputPlan.summary.exportBlocks, 7)}${pad(
        input.promptsFile ? 'yes' : '—',
        8,
      )}${pad(inputPlan.summary.exportBlocks, 7)}${pad(inputPlan.summary.eventBlocks, 7)}${pad(
        inputPlan.summary.handbookBlocks,
        5,
      )}${pad(inputPlan.summary.chapterBlocks, 6)}${pad(inputPlan.summary.skippedBlocks, 12)}`,
    );
    if (input.problems.length > 0) console.log(`    malformed input: ${input.problems.join(' · ')}`);
    if (input.stateFrom) console.log(`    state borrowed from ${input.stateFrom}`);
    if (input.exportFrom) console.log(`    export borrowed from ${input.exportFrom}`);
  }

  console.log('');
  console.log(
    `Prompts planned   ${summary.eventSubmissions + summary.handbookSubmissions} (event ${summary.eventSubmissions} · handbook ${summary.handbookSubmissions})`,
  );
  console.log(`New sketches      ${summary.newSketches}`);
  console.log(`New submissions   ${summary.newSubmissions}`);
  console.log(`Already imported  ${summary.alreadyImportedInputs} evidence set(s)`);
  console.log(`Blocks without a usable reference  ${summary.skippedBlocks} (kept as rows with their reason)`);

  console.log('');
  console.log('Collections discovered');
  console.log('  kind      confirmed  files  matched  unmatched  title');
  for (const collection of plan.collections) {
    console.log(
      `  ${collection.kind.padEnd(9)}${pad(collection.confirmed ? 'yes' : 'proposed', 10)}${pad(collection.files, 7)}${pad(
        collection.matchedFiles,
        9,
      )}${pad(collection.unmatchedFiles, 11)}  ${collection.title}`,
    );
  }

  console.log('');
  console.log('Files by outcome');
  console.log(`  confirmed by task id   ${summary.taskIdMatches}`);
  console.log(`  proposed, exact tag     ${summary.filenameProposals}`);
  console.log(`  attached by hand        ${summary.manualMatches}`);
  console.log(`  ambiguous (several batches share the code)  ${summary.ambiguousFiles}`);
  console.log(`  unresolved              ${summary.unmatchedFiles}`);
  console.log(`  duplicate bytes         ${summary.duplicateFiles}`);
  console.log(`  zero-byte / malformed   ${summary.malformedFiles}`);
  console.log(`  handbook-tagged         ${summary.handbookFiles}`);
  console.log(`  event-tagged            ${summary.eventFiles}`);

  const matches = plan.files.filter((file) => file.matchState === 'filename-proposed');
  if (matches.length > 0) {
    console.log('');
    console.log('Proposed matches (a filename is evidence, not an assignment — watch each one):');
    for (const file of matches.slice(0, 15)) {
      console.log(`  ${file.relPath} → ${file.sketchCodes.join(', ')}`);
      console.log(`      ${file.note}`);
    }
    if (matches.length > 15) console.log(`  … ${matches.length - 15} more`);
  }

  const unresolved = plan.files.filter((file) => file.matchState === 'unmatched' || file.matchState === 'ambiguous');
  if (unresolved.length > 0) {
    console.log('');
    console.log('Unresolved files (kept in the inventory; every reason kept):');
    for (const file of unresolved.slice(0, 20)) {
      console.log(`  ${human(file.bytes).padStart(9)}  ${file.relPath}`);
      console.log(`      ${file.note}`);
      if (file.candidates.length > 0) {
        console.log('      candidates:');
        for (const candidate of file.candidates.slice(0, 3)) {
          console.log(`        #${candidate.number} ${candidate.code} — ${candidate.promptExcerpt.slice(0, 90)}`);
          console.log(`            ${candidate.reason}`);
        }
      }
    }
    if (unresolved.length > 20) console.log(`  … ${unresolved.length - 20} more`);
  }

  console.log('');
  console.log('Nothing was written. Use the Studio to preview and apply the same plan.');
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(2);
});
