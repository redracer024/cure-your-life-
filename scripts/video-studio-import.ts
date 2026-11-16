#!/usr/bin/env tsx
/**
 * Import an archive batch into the video catalog from the command line.
 *
 * This is the operator path the Studio's import screen mirrors: the same
 * planner, the same idempotency, the same "nothing is published" default. It
 * also registers an already-uploaded object (the rclone workflow) or a local
 * development fixture, measuring the file with ffprobe rather than accepting a
 * number typed by hand.
 *
 *   npx tsx scripts/video-studio-import.ts \
 *     --export "…/completed_videos.txt" \
 *     --state  "…/batch_state.json" \
 *     --label  salem-titanic \
 *     --local  "SALEM-01=…/task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4"
 *
 * `--local` requires VIDEO_STUDIO_MEDIA_DIR (the directory the dev server serves
 * fixtures from). `--r2-url` registers a hosted object instead:
 *
 *     --hosted "SALEM-01=https://<r2-public-origin>/originals/…/file.mp4"
 *
 * Nothing is deleted, renamed, uploaded or published by this script.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { applyImportPlan, applyMutation, buildImportPlan, sketchView } from '../src/lib/video/catalog';
import { getVideoStore } from '../src/lib/server/videoStore';
import type { VideoCatalogState } from '../src/lib/video/types';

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
const required = ['export', 'state', 'label'];
for (const key of required) {
  if (!args[key]) {
    console.error(`Missing --${key}. See the header of scripts/video-studio-import.ts.`);
    process.exit(2);
  }
}

const store = getVideoStore();
if (!store) {
  console.error('VIDEO_CATALOG_FILE is not set. Point it at the catalog file the server reads.');
  process.exit(2);
}

const exportText = readFileSync(resolve(args.export), 'utf8');
const stateRaw = JSON.parse(readFileSync(resolve(args.state), 'utf8'));
const sourceName = args.source ?? args.label;

function probe(file: string): { width: number; height: number; duration: number } {
  const result = spawnSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) throw new Error(`ffprobe failed for ${file}: ${result.stderr || result.error?.message}`);
  const parsed = JSON.parse(result.stdout) as { streams?: { width?: number; height?: number }[]; format?: { duration?: string } };
  const stream = parsed.streams?.[0];
  if (!stream?.width || !stream?.height) throw new Error(`ffprobe found no video stream in ${file}`);
  return { width: stream.width, height: stream.height, duration: Number(parsed.format?.duration ?? 0) };
}

function sha256File(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

async function main() {
  const plan = buildImportPlan({ label: args.label, sourceName, exportText, stateRaw }, await store!.read());
  const outcome = await store!.update((current) => {
    const applied = applyImportPlan(current, plan, 'cli-import');
    return { state: applied.state, value: applied.result };
  });

  console.log(`source: ${sourceName}`);
  console.log(`export blocks ${plan.summary.exportBlocks} · state slots ${plan.summary.stateSlots} · sketches ${plan.summary.sketches}`);
  console.log(`label parts resolved ${plan.summary.labelPartsConfirmed}/${plan.summary.labelParts}`);
  console.log(`conflicts kept for review: ${plan.conflicts.length}`);
  for (const conflict of plan.conflicts) {
    console.log(`  [${conflict.kind}] ${conflict.submissionNumber ? `#${conflict.submissionNumber} ` : ''}${conflict.message}`);
  }
  if (outcome.reused) console.log('already imported — nothing written');
  else console.log(`created ${JSON.stringify(outcome.created)}`);

  const registrations = [
    ...(args.local ? [{ flag: 'local', spec: args.local }] : []),
    ...(args.hosted ? [{ flag: 'hosted', spec: args.hosted }] : []),
  ];

  for (const { flag, spec } of registrations) {
    const [code, ...rest] = spec.split('=');
    const target = rest.join('=');
    if (!code || !target) throw new Error(`--${flag} expects SKETCH-CODE=path-or-url`);

    const state: VideoCatalogState = await store!.read();
    const sketch = state.sketches.find((entry) => entry.code === code);
    if (!sketch) throw new Error(`no sketch ${code} in the catalog`);
    const view = sketchView(state, sketch);
    if (!view.assignmentResolved) throw new Error(`${code} has an unresolved submission assignment; refusing to attach a file`);
    const take = view.takes[0];
    if (!take) throw new Error(`${code} has no take to register a file for`);

    if (flag === 'local') {
      const mediaDir = process.env.VIDEO_STUDIO_MEDIA_DIR;
      if (!mediaDir) throw new Error('VIDEO_STUDIO_MEDIA_DIR must be set to register a local fixture');
      const file = resolve(target);
      const info = statSync(file);
      const measured = probe(file);
      const sha = sha256File(file);
      const now = new Date().toISOString();
      await store!.update((current) => ({
        state: applyMutation(current, {
          kind: 'register-asset',
          takeId: take.id,
          actorId: 'cli-import',
          now,
          asset: {
            id: `asset-${take.id}`,
            takeId: take.id,
            kind: 'original',
            storage: 'local-fixture',
            key: basename(file),
            url: `/dev-media/${sha.slice(0, 16)}`,
            sha256: sha,
            hashSource: 'measured',
            bytes: info.size,
            mime: 'video/mp4',
            width: measured.width,
            height: measured.height,
            durationSeconds: measured.duration,
            verifiedAt: now,
          },
        }),
        value: null,
      }));
      console.log(`registered ${code}: ${basename(file)} · ${measured.width}×${measured.height} · ${measured.duration.toFixed(3)}s · ${info.size} bytes`);
    } else {
      const head = await fetch(target, { method: 'HEAD' }).catch(() => null);
      if (!head || !head.ok) throw new Error(`cannot verify ${target} (${head?.status ?? 'no response'})`);
      const mime = head.headers.get('content-type') ?? 'video/mp4';
      if (!mime.startsWith('video/')) throw new Error(`${target} is ${mime}, not a video`);
      const now = new Date().toISOString();
      await store!.update((current) => ({
        state: applyMutation(current, {
          kind: 'register-asset',
          takeId: take.id,
          actorId: 'cli-import',
          now,
          asset: {
            id: `asset-${take.id}`,
            takeId: take.id,
            kind: 'original',
            storage: 'r2',
            key: new URL(target).pathname.replace(/^\//, ''),
            url: target,
            sha256: args.sha256 ?? null,
            // --sha256 is the operator's claim; the HEAD check never reads bytes.
            hashSource: args.sha256 ? 'supplied' : null,
            bytes: Number(head.headers.get('content-length') ?? '0') || null,
            mime,
            width: args.width ? Number(args.width) : null,
            height: args.height ? Number(args.height) : null,
            durationSeconds: args.duration ? Number(args.duration) : null,
            verifiedAt: now,
          },
        }),
        value: null,
      }));
      console.log(`registered ${code}: ${target} · ${mime}`);
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
