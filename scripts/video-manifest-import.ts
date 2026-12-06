// VIDEO MANIFEST IMPORT — local, dry-run-first.
//
//   npx tsx scripts/video-manifest-import.ts --manifest path/to/normalized.json
//   npx tsx scripts/video-manifest-import.ts --manifest … --apply
//   npx tsx scripts/video-manifest-import.ts --manifest … --apply \
//       --overwrite-manual brutal-stonewaller-house-with-no-door#4
//
// It imports either shape:
//
//   • the studio's own export (`bodysignal.video-manifest` v1), adapted by
//     `src/lib/media/studioManifestAdapter.ts`, which verifies the studio
//     checksum against the exact payload the studio signed;
//   • the website-side NORMALIZED manifest, which is what the adapter produces
//     and what the engine consumes.
//
// Anything else is refused with a reason. Nothing here guesses a field name.
//
// Writes only `content-import/media/handbook-video-overrides.json` (the file the
// sync already treats as the source of curated decisions) and the append-only
// import history beside it. It never touches R2, never uploads, never renames.
// Re-running the sync afterwards is what changes what readers see.
//
// Run: npx tsx scripts/video-manifest-import.ts --help

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { writeAllOrNothing } from '../src/lib/media/safeFileWrite';
import {
  applyVideoManifestPlan,
  manifestContractStatus,
  parseStudioManifest,
  planVideoManifestImport,
  renderManifestPlan,
  type ManifestHandbookRef,
  type ManifestImportHistory,
  type NormalizedManifest,
} from '../src/lib/media/videoManifestImport';
import type { HandbookVideoOverrides } from '../src/lib/media/handbookVideoSync';
import { loadHandbookGuideRegistry, manifestHandbookRefs } from '../content-import/pattern-library/handbookGuideRegistry';

const OVERRIDES_PATH = 'content-import/media/handbook-video-overrides.json';
const HISTORY_PATH = 'content-import/media/video-manifest-history.json';
const CONTRACT_PATH = 'docs/manifest.md';

/** The studio side of the hand-off, as it stands in this checkout. */
function contractStatus() {
  return manifestContractStatus((path) => existsSync(path));
}

/**
 * The handbooks as this website will actually serve them.
 *
 * Identity comes from the authoritative registry, so a guide with two editions
 * resolves to the declared primary — never to whichever manuscript sorts
 * first. The withheld editions travel with the ref, so a studio record that
 * names one (or a chapter only that edition has) is reported as a superseded
 * edition instead of being mapped onto prose this site does not serve.
 */
function readHandbooks(): ManifestHandbookRef[] {
  const resolution = loadHandbookGuideRegistry();
  if (resolution.problems.length > 0) {
    console.error('The manuscripts do not resolve, so no assignment can be checked against them:');
    for (const problem of resolution.problems) console.error(` - ${problem.code} ${problem.guideId ?? ''}: ${problem.detail}`);
    process.exit(1);
  }
  return manifestHandbookRefs(resolution);
}


function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function sha256Hex(algorithm: string, payload: string): string {
  return createHash(algorithm).update(payload).digest('hex');
}

function argumentValue(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
}

const HELP = `Handbook video manifest import (dry run by default)

  --manifest <path>        the NORMALIZED manifest to import (required)
  --apply                  write the validated changes to the overrides file
  --overwrite-manual <id>  authorise replacing a human pin, e.g. guide#4 (repeatable)
  --json                   print the plan as JSON instead of text
  --overrides <path>       write decisions here instead of ${OVERRIDES_PATH}
  --history <path>         write the import history here instead
  --check-contract         report the adapter state and stop
  --help                   this text

A raw studio export is adapted by src/lib/media/studioManifestAdapter.ts, which
verifies the studio's checksum before any record is read. The studio's contract
is documented at ${CONTRACT_PATH}.
`;

function main(): void {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.length === 0) {
    console.log(HELP);
    return;
  }

  if (argv.includes('--check-contract')) {
    const status = contractStatus();
    console.log(`studio contract: ${status.contractPath} — ${status.contractPresent ? 'present' : 'MISSING'}`);
    console.log(`sample export:   ${status.samplePath} — ${status.samplePresent ? 'present' : 'MISSING'}`);
    console.log(`adapter:         ${status.adapterImplemented ? 'implemented' : 'NOT implemented'}`);
    console.log(`\n${status.detail}`);
    return;
  }

  const manifestIndex = argv.indexOf('--manifest');
  const manifestPath = manifestIndex >= 0 ? argv[manifestIndex + 1] : undefined;
  if (!manifestPath) {
    console.error('--manifest <path> is required.\n');
    console.log(HELP);
    process.exitCode = 2;
    return;
  }

  const overwriteManual: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--overwrite-manual' && argv[index + 1]) overwriteManual.push(argv[index + 1]!);
  }
  const apply = argv.includes('--apply');
  const asJson = argv.includes('--json');
  const overridesPath = argumentValue(argv, '--overrides') ?? OVERRIDES_PATH;
  const historyPath = argumentValue(argv, '--history') ?? HISTORY_PATH;

  const text = readFileSync(manifestPath, 'utf8');
  const raw = JSON.parse(text) as unknown;

  // Is this the normalized shape, or the studio's own export?
  const looksNormalized =
    typeof raw === 'object' &&
    raw !== null &&
    'schema' in raw &&
    'version' in raw &&
    'assignments' in raw &&
    'removals' in raw;

  let manifest: NormalizedManifest;
  if (looksNormalized) {
    manifest = raw as NormalizedManifest;
  } else {
    const adapted = parseStudioManifest(text, sha256Hex);
    if (!adapted.ok || !adapted.manifest) {
      console.error(`Cannot import ${manifestPath} (${adapted.reason ?? 'unknown'}): ${adapted.detail ?? ''}`);
      process.exitCode = 2;
      return;
    }
    manifest = adapted.manifest;
    console.log(
      `adapted studio export ${manifest.exportId ?? ''}: ${manifest.assignments.length} assignment(s), ` +
        `${manifest.removals.length} removal(s), ${manifest.skipped.length} skipped by the studio`,
    );
    for (const warning of adapted.warnings ?? []) console.log(`  adapter warning: ${warning}`);
  }

  const overrides = readJson<HandbookVideoOverrides>(overridesPath, {});
  const history = readJson<ManifestImportHistory>(historyPath, { imports: [] });

  const plan = planVideoManifestImport({
    manifest,
    handbooks: readHandbooks(),
    overrides,
    overwriteManual,
    hash: sha256Hex,
  });

  if (asJson) console.log(JSON.stringify(plan, null, 2));
  else console.log(renderManifestPlan(plan));

  if (!apply) {
    console.log(`\nDry run. Nothing was written. Re-run with --apply to write ${overridesPath}.`);
    return;
  }
  if (!plan.applicable) {
    console.error('\nRefusing to apply: the plan has blocking issues.');
    process.exitCode = 1;
    return;
  }

  const applied = applyVideoManifestPlan({
    plan,
    overrides,
    history,
    appliedAt: new Date().toISOString(),
  });
  writeAllOrNothing([
    { path: overridesPath, content: `${JSON.stringify(applied.overrides, null, 2)}\n` },
    { path: historyPath, content: `${JSON.stringify(applied.history, null, 2)}\n` },
  ]);
  console.log(
    `\nApplied: ${applied.entry?.new ?? 0} new, ${applied.entry?.updated ?? 0} updated, ${
      applied.entry?.removals ?? 0
    } removed. Assigned chapters ${plan.totals.assignedBefore} → ${plan.totals.assignedAfter}. Wrote ${overridesPath} and ${historyPath}.`,
  );
  console.log('Next: npx tsx scripts/sync-handbook-videos.ts --dry-run, then the sync itself.');
}

main();
