// HANDBOOK CHAPTER VIDEO INVENTORY — verified against the bucket, not assumed.
//
// The app resolves a chapter clip from a table of verified objects
// (src/satire/handbookChapterVideos.ts). That table must equal the actual
// contents of `bodysignal-media/video/handbooks/`, key for key. This script
// compares the two and reports:
//
//   - objects in the bucket that the app does not serve (new uploads, typos);
//   - clips the app would serve that are not in the bucket (stale entries);
//   - filenames that do not follow `{folder}/{folder}-{b|r}{NN}.mp4`;
//   - per-manuscript chapter coverage, so a chapter past the uploads is
//     visible as a gap instead of a guess.
//
// Refresh the listing from the Cloudflare API (credentials stay with the
// integration) into content-import/media/r2-handbook-videos-listing.json, then
// run:  npx tsx scripts/verify-handbook-video-inventory.ts
//
// Exit code 1 on any mismatch.

import { readFileSync } from 'node:fs';
import { allHandbookChapterVideos, handbookVideoChapters } from '../src/satire/handbookChapterVideos';
import { R2_MEDIA_BASE } from '../src/data/patternMedia';

const LISTING = 'content-import/media/r2-handbook-videos-listing.json';

const MANUSCRIPTS: Record<string, string> = {
  'brutal-controller-my-way': 'content-import/pattern-handbooks/my-way-or-the-lonely-way.md',
  'recovery-controller-not-a-permit': 'content-import/pattern-handbooks/your-preference-is-not-a-permit.md',
  'brutal-stonewaller-house-with-no-door': 'content-import/pattern-handbooks/the-house-with-no-door.md',
  'recovery-stonewaller-door-a-pause-a-way-back': 'content-import/pattern-handbooks/a-door-a-pause-a-way-back.md',
  'brutal-withdrawn-one-human-ghost': 'content-import/pattern-handbooks/the-human-ghost.md',
  'recovery-withdrawn-one-way-back-that-fits': 'content-import/pattern-handbooks/a-way-back-that-fits.md',
};

interface Listing {
  bucket: string;
  prefix: string;
  playbackBase: string;
  listedAt: string;
  objectCount: number;
  objects: { key: string; size: number; modified: string }[];
}

const listing = JSON.parse(readFileSync(LISTING, 'utf8')) as Listing;
const problems: string[] = [];

if (listing.objectCount !== listing.objects.length) {
  problems.push(`listing says ${listing.objectCount} objects but holds ${listing.objects.length}`);
}

const keyPattern = /^video\/handbooks\/([a-z0-9-]+)\/\1-([br])(\d{2})\.mp4$/;
const bucketKeys = new Set<string>();
for (const object of listing.objects) {
  bucketKeys.add(object.key);
  if (!keyPattern.test(object.key)) problems.push(`ambiguous filename (not {folder}/{folder}-{b|r}{NN}.mp4): ${object.key}`);
}

const served = allHandbookChapterVideos();
const servedKeys = new Set(served.map((clip) => clip.url.replace(`${R2_MEDIA_BASE}/`, '')));
for (const key of bucketKeys) if (!servedKeys.has(key)) problems.push(`in the bucket, not served by the app: ${key}`);
for (const key of servedKeys) if (!bucketKeys.has(key)) problems.push(`served by the app, missing from the bucket: ${key}`);

function manuscriptChapters(path: string): number[] {
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => /^##\s*chapter\s+(\d+)\b/i.exec(line)?.[1])
    .filter((n): n is string => n !== undefined)
    .map(Number);
}

console.log(`Bucket ${listing.bucket}/${listing.prefix} listed ${listing.listedAt}: ${listing.objects.length} objects.`);
console.log(`App table: ${served.length} clips across ${new Set(served.map((clip) => clip.guideId)).size} handbooks.\n`);

for (const [guideId, path] of Object.entries(MANUSCRIPTS)) {
  const chapters = manuscriptChapters(path);
  const covered = new Set(handbookVideoChapters(guideId));
  const missing = chapters.filter((chapter) => !covered.has(chapter));
  const unknown = [...covered].filter((chapter) => !chapters.includes(chapter));
  if (unknown.length > 0) problems.push(`${guideId}: clips for chapters the manuscript does not have (${unknown.join(', ')})`);
  const coverage = `${covered.size}/${chapters.length}`;
  console.log(
    `${guideId.padEnd(45)} ${coverage.padStart(6)} numbered chapters${missing.length > 0 ? ` · no clip: ${missing.join(', ')}` : ''}`,
  );
}

if (problems.length > 0) {
  console.error('\nMISMATCHES');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}
console.log('\nInventory matches the verified listing: every served clip exists, every object is served.');
