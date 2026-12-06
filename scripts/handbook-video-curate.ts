// CURATE the handbook chapter video mapping — the safe way to change a
// chapter's clip without touching the bucket.
//
//   npx tsx scripts/handbook-video-curate.ts --list
//   npx tsx scripts/handbook-video-curate.ts --pin <guideId>:<chapter>=<objectKey>
//   npx tsx scripts/handbook-video-curate.ts --clear <guideId>:<chapter>
//   npx tsx scripts/handbook-video-curate.ts --allow <guideId>:<chapter>   (undo --clear)
//
// Decisions live in content-import/media/handbook-video-overrides.json. The
// sync never overwrites them: `--pin` wins over the newest-version policy,
// `--clear` removes the association from the chapter while the R2 object stays
// exactly where it is, and `--allow` hands the chapter back to the sync.
//
// After curating, re-run: npx tsx scripts/sync-handbook-videos.ts

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { HandbookVideoOverrides } from '../src/lib/media/handbookVideoSync';

const OVERRIDES_PATH = 'content-import/media/handbook-video-overrides.json';
const LISTING_PATH = 'content-import/media/r2-handbook-videos-listing.json';

function readOverrides(): HandbookVideoOverrides {
  if (!existsSync(OVERRIDES_PATH)) return {};
  try {
    return JSON.parse(readFileSync(OVERRIDES_PATH, 'utf8')) as HandbookVideoOverrides;
  } catch (error) {
    throw new Error(`${OVERRIDES_PATH} is not valid JSON: ${(error as Error).message}`);
  }
}

function writeOverrides(overrides: HandbookVideoOverrides): void {
  const sorted: HandbookVideoOverrides = {};
  for (const guideId of Object.keys(overrides).sort()) {
    const chapters = overrides[guideId] ?? {};
    const ordered: Record<string, (typeof chapters)[string]> = {};
    for (const chapter of Object.keys(chapters).sort((a, b) => Number(a) - Number(b))) {
      ordered[chapter] = chapters[chapter]!;
    }
    if (Object.keys(ordered).length > 0) sorted[guideId] = ordered;
  }
  writeFileSync(OVERRIDES_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
}

function bucketHas(key: string): boolean {
  if (!existsSync(LISTING_PATH)) return true; // no listing to check against yet
  const listing = JSON.parse(readFileSync(LISTING_PATH, 'utf8')) as { objects?: { key: string }[] };
  return (listing.objects ?? []).some((object) => object.key === key);
}

function parseTarget(raw: string | undefined, flag: string): { guideId: string; chapter: string; key?: string } {
  if (!raw) throw new Error(`${flag} needs <guideId>:<chapter>${flag === '--pin' ? '=<objectKey>' : ''}`);
  const [target, key] = raw.split('=');
  const [guideId, chapter] = (target ?? '').split(':');
  if (!guideId || !chapter || !/^\d+$/.test(chapter)) {
    throw new Error(`${flag} target must look like <guideId>:<chapter>, got "${raw}"`);
  }
  return { guideId, chapter, key };
}

const [, , flag, value] = process.argv;
const overrides = readOverrides();

try {
  if (flag === '--list' || !flag) {
    const entries = Object.entries(overrides);
    if (entries.length === 0) {
      console.log('No curated overrides. Every chapter follows the sync (newest upload wins).');
    } else {
      for (const [guideId, chapters] of entries) {
        for (const [chapter, decision] of Object.entries(chapters)) {
          const label = decision === null ? 'no video (removed)' : typeof decision === 'string' ? decision : decision.key ? decision.key : 'follow the sync';
          console.log(`${guideId} chapter ${chapter}: ${label}`);
        }
      }
    }
  } else if (flag === '--pin') {
    const { guideId, chapter, key } = parseTarget(value, flag);
    if (!key) throw new Error('--pin needs <guideId>:<chapter>=<objectKey>');
    if (!bucketHas(key)) {
      console.error(`warning: ${key} is not in the current listing — it is pinned anyway and the sync will report it as unmatched.`);
    }
    overrides[guideId] = { ...(overrides[guideId] ?? {}), [chapter]: key };
    writeOverrides(overrides);
    console.log(`Pinned ${guideId} chapter ${chapter} → ${key}. Re-run the sync to apply.`);
  } else if (flag === '--clear') {
    const { guideId, chapter } = parseTarget(value, flag);
    overrides[guideId] = { ...(overrides[guideId] ?? {}), [chapter]: null };
    writeOverrides(overrides);
    console.log(`Removed the video from ${guideId} chapter ${chapter} (the R2 object is untouched). Re-run the sync to apply.`);
  } else if (flag === '--allow') {
    const { guideId, chapter } = parseTarget(value, flag);
    if (overrides[guideId]) {
      delete overrides[guideId][chapter];
      if (Object.keys(overrides[guideId]).length === 0) delete overrides[guideId];
      writeOverrides(overrides);
    }
    console.log(`${guideId} chapter ${chapter} follows the sync again. Re-run the sync to apply.`);
  } else if (flag === '--poster') {
    const { guideId, chapter, key } = parseTarget(value, flag);
    if (!key) throw new Error('--poster needs <guideId>:<chapter>=<objectKey>');
    const existing = overrides[guideId]?.[chapter];
    const base = existing && typeof existing === 'object' && existing !== null ? existing : {};
    overrides[guideId] = { ...(overrides[guideId] ?? {}), [chapter]: { ...base, poster: key } };
    writeOverrides(overrides);
    console.log(`Poster for ${guideId} chapter ${chapter} → ${key}. Re-run the sync to apply.`);
  } else {
    console.error('Usage: --list | --pin <guideId>:<chapter>=<objectKey> | --clear <guideId>:<chapter> | --allow <guideId>:<chapter> | --poster <guideId>:<chapter>=<objectKey>');
    process.exit(1);
  }
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
