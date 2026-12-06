// HANDBOOK CHAPTER VIDEO INVENTORY — verified against the bucket, not assumed.
//
// The app serves what `src/data/handbookChapterVideoMap.json` holds, and that
// file is generated from the listing by scripts/sync-handbook-videos.ts. This
// script is the independent read-out: it compares the two, and the manuscripts,
// and prints what is served, what is not, and why.
//
//   npx tsx scripts/verify-handbook-video-inventory.ts
//
// Refresh the listing first (same command with --audit-able output):
//   npx tsx scripts/sync-handbook-videos.ts            (lists the bucket)
//   npx tsx scripts/sync-handbook-videos.ts --listing content-import/media/r2-handbook-videos-listing.json
//
// Exit code 1 on any inconsistency that would serve the wrong thing: a clip the
// bucket does not hold, a chapter the manuscript does not have, or a brutal clip
// on a recovery handbook.

import { readFileSync } from 'node:fs';
import { allHandbookChapterVideos, handbookVideoChapters } from '../src/satire/handbookChapterVideos';
import { parseHandbookObject, type ListingObject } from '../src/lib/media/handbookVideoSync';
import { R2_MEDIA_BASE } from '../src/data/patternMedia';
import { describeResolution, loadHandbookGuideRegistry } from '../content-import/pattern-library/handbookGuideRegistry';

const LISTING = 'content-import/media/r2-handbook-videos-listing.json';

interface Listing {
  bucket: string;
  prefix: string;
  playbackBase: string;
  listedAt: string;
  objectCount: number;
  objects: ListingObject[];
}

// The served edition per guide id, resolved by the authoritative registry — the
// same resolution the sync used to write the map. Filename order must not be
// able to change which manuscript a clip is checked against.
const registry = loadHandbookGuideRegistry();
const byGuideId = registry.byGuideId;
const listing = JSON.parse(readFileSync(LISTING, 'utf8')) as Listing;
const problems: string[] = registry.problems.map(
  (problem) => `${problem.code} ${problem.guideId ?? ''}: ${problem.detail}`,
);
console.log(`Manuscripts: ${describeResolution(registry)}.`);
for (const edition of registry.superseded) {
  console.log(`  withheld: ${edition.fileName} — ${edition.label} of ${edition.guideId}, not served`);
}

if (listing.objectCount !== listing.objects.length) {
  problems.push(`listing says ${listing.objectCount} objects but holds ${listing.objects.length}`);
}
if (listing.playbackBase !== R2_MEDIA_BASE) {
  problems.push(`listing playback base ${listing.playbackBase} is not the app's ${R2_MEDIA_BASE}`);
}

const bucketKeys = new Set(listing.objects.map((object) => object.key));
const clips = allHandbookChapterVideos();
const servedKeys = new Set(clips.map((clip) => clip.url.replace(`${R2_MEDIA_BASE}/`, '')));

for (const key of servedKeys) if (!bucketKeys.has(key)) problems.push(`served by the app, missing from the bucket: ${key}`);

for (const clip of clips) {
  const guide = byGuideId.get(clip.guideId);
  if (!guide) {
    problems.push(`${clip.guideId}: no manuscript claims this guide id`);
    continue;
  }
  if (!guide.chapters.includes(clip.chapter)) {
    problems.push(`${clip.guideId}: clip for chapter ${clip.chapter}, manuscript has ${guide.chapters.join(', ') || 'none'}`);
  }
  const isBrutalKey = /-b\d{2}(?:-v\d+)?\.mp4$/.test(clip.url);
  if (guide.contentType === 'brutal-guide' && !isBrutalKey) problems.push(`${clip.guideId}: brutal handbook served a non-brutal clip ${clip.url}`);
  if (guide.contentType === 'recovery-guide' && isBrutalKey) problems.push(`${clip.guideId}: recovery handbook served a brutal clip ${clip.url}`);
}

console.log(`Bucket ${listing.bucket}/${listing.prefix} listed ${listing.listedAt}: ${listing.objects.length} objects.`);
console.log(`App mapping: ${clips.length} clips across ${new Set(clips.map((clip) => clip.guideId)).size} handbooks.\n`);

const folders = new Map<string, number>();
for (const object of listing.objects) {
  const folder = object.key.split('/')[2] ?? '';
  folders.set(folder, (folders.get(folder) ?? 0) + 1);
}
console.log(`Folders (${folders.size}): ${[...folders.entries()].map(([folder, count]) => `${folder} (${count})`).join(', ')}\n`);

for (const guideId of [...new Set(clips.map((clip) => clip.guideId))].sort()) {
  const guide = byGuideId.get(guideId)!;
  const covered = new Set(handbookVideoChapters(guideId));
  const missing = guide.chapters.filter((chapter) => !covered.has(chapter));
  console.log(
    `${guideId.padEnd(48)} ${`${covered.size}/${guide.chapters.length}`.padStart(7)} numbered chapters${missing.length > 0 ? ` · no clip: ${missing.join(', ')}` : ''}`,
  );
}

const unplaced = listing.objects.filter((object) => {
  const { parsed } = parseHandbookObject(object);
  return !parsed || !servedKeys.has(object.key);
});
console.log(`\nNot served (alternatives and unplaced objects): ${unplaced.length}`);
for (const object of unplaced) {
  const { parsed, failure } = parseHandbookObject(object);
  if (!parsed) console.log(`  ${failure}: ${object.key}`);
}

if (problems.length > 0) {
  console.error('\nMISMATCHES');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}
console.log('\nInventory is consistent: every served clip exists in the bucket, matches its manuscript, and stays on its own handbook.');
