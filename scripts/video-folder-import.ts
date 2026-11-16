#!/usr/bin/env tsx
/**
 * Apply a folder scan to the video catalog, from the terminal.
 *
 * The Studio's import screen is the normal path; this is the same plan and the
 * same apply, without a browser — for a large archive, or for a machine where
 * the UI is not open.
 *
 *   npx tsx scripts/video-folder-import.ts --path "$HOME/Downloads/MyBatch" --apply
 *
 * Without `--apply` it prints the plan and writes nothing, which is identical
 * to `video-scan-report.ts`. It never moves, renames or uploads a file: the
 * only write is to the catalog JSON (or, later, the Postgres adapter behind the
 * same `VideoStore` interface).
 */
import { resolve } from 'node:path';
import { buildFolderPlan, applyFolderPlan } from '../src/lib/video/catalog';
import { scanFolder } from '../src/lib/server/videoScan';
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
if (!args.path) {
  console.error('--path is required (an absolute folder inside an allowed scan root)');
  process.exit(2);
}
if (args.catalog) process.env.VIDEO_CATALOG_FILE = resolve(args.catalog);

const store = getVideoStore();
if (!store) {
  console.error('VIDEO_CATALOG_FILE is not set and no store is configured; nothing to import into.');
  process.exit(2);
}

const actorId = args.actor ?? 'cli:import';

async function main() {
  const scan = await scanFolder({
    path: args.path,
    depth: args.depth ? Number(args.depth) : undefined,
    maxFiles: args.files ? Number(args.files) : undefined,
  });
  const plan = buildFolderPlan(scan, await store!.read());
  console.log(
    `${plan.summary.files} file(s), ${plan.summary.filesHashed} hashed · ${plan.collections.length} collection(s) · ` +
      `${plan.summary.newSketches} new sketch(es) · ${plan.summary.newSubmissions} new submission(s)`,
  );
  console.log(
    `matches: ${plan.summary.filenameProposals} proposed · ${plan.summary.taskIdMatches} by task id · ` +
      `${plan.summary.manualMatches} by hand · ${plan.summary.ambiguousFiles} ambiguous · ${plan.summary.unmatchedFiles} unresolved`,
  );

  if (args.apply !== 'true') {
    console.log('Dry run. Re-run with --apply to write the plan to the catalog.');
    return;
  }

  const outcome = await store!.update((current) => {
    const applied = applyFolderPlan(current, buildFolderPlan(scan, current), actorId);
    return { state: applied.state, value: applied.result };
  });
  const created = Object.entries(outcome.created)
    .filter(([, count]) => Number(count) > 0)
    .map(([key, count]) => `${count} ${key}`)
    .join(', ');
  console.log(`Applied. ${created || 'no new records'}; ${outcome.newFiles} new file(s), ${outcome.seenFiles} already inventoried.`);
  console.log('Nothing was moved, renamed or uploaded. Collections are private drafts until confirmed and published.');
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
