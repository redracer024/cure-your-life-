/**
 * Handbook chapter videos — the R2 `video/handbooks/` mapping is verified,
 * not guessed.
 *
 *   1. the table holds exactly the 53 objects from the live bucket listing
 *      (controller 16, stonewaller 18, withdrawn-one 19), with unique URLs;
 *   2. every clip resolves against its manuscript's `## Chapter N` headings
 *      (parsed from the source .md): clips never exceed the manuscript, and
 *      the only gap is controller recovery chapters 7–12;
 *   3. folder → pattern follows each manuscript's frontmatter `patternIds`
 *      (the `withdrawn-one` folder belongs to `the-withdrawn-one`);
 *   4. unnumbered matter (introductions, epilogues, appendices) maps to null;
 *   5. the playback origin matches the pattern-media registry's R2 base.
 */
import { readFileSync } from 'node:fs';
import { R2_MEDIA_BASE } from '../src/data/patternMedia';
import {
  allHandbookChapterVideos,
  chapterVideoForCardKey,
  guideHasChapterVideos,
  handbookChapterVideo,
} from '../src/satire/handbookChapterVideos';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const MANUSCRIPTS: Record<string, string> = {
  'brutal-controller-my-way': 'content-import/pattern-handbooks/my-way-or-the-lonely-way.md',
  'recovery-controller-not-a-permit': 'content-import/pattern-handbooks/your-preference-is-not-a-permit.md',
  'brutal-stonewaller-house-with-no-door': 'content-import/pattern-handbooks/the-house-with-no-door.md',
  'recovery-stonewaller-door-a-pause-a-way-back': 'content-import/pattern-handbooks/a-door-a-pause-a-way-back.md',
  'brutal-withdrawn-one-human-ghost': 'content-import/pattern-handbooks/the-human-ghost.md',
  'recovery-withdrawn-one-way-back-that-fits': 'content-import/pattern-handbooks/a-way-back-that-fits.md',
};

function manuscriptChapters(path: string): number[] {
  const text = readFileSync(path, 'utf8');
  return text
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => /^##\s*chapter\s+(\d+)\b/i.exec(line)?.[1])
    .filter((n): n is string => n !== undefined)
    .map(Number);
}

function frontmatterPatternIds(path: string): string {
  const text = readFileSync(path, 'utf8');
  const end = text.indexOf('---', 3);
  const head = text.slice(0, end);
  return /patternIds:\s*(\S+)/.exec(head)?.[1] ?? '';
}

// 1. Inventory: 53 clips, unique URLs, known folders.
const clips = allHandbookChapterVideos();
assert('53 verified clips', clips.length === 53, `got ${clips.length}`);
assert('unique playback URLs', new Set(clips.map((c) => c.url)).size === clips.length);
for (const clip of clips) {
  const parts = clip.url.replace(`${R2_MEDIA_BASE}/`, '').split('/');
  assert(
    `key shape ${clip.guideId}#${clip.chapter}`,
    parts.length === 4 && parts[0] === 'video' && parts[1] === 'handbooks' && /^[a-z0-9-]+\.mp4$/.test(parts[3] ?? ''),
    clip.url,
  );
}
const byFolder = new Map<string, number>();
for (const clip of clips) {
  const folder = clip.url.split('/handbooks/')[1]?.split('/')[0] ?? '';
  byFolder.set(folder, (byFolder.get(folder) ?? 0) + 1);
}
assert('controller has 16 clips', byFolder.get('controller') === 16, `${byFolder.get('controller')}`);
assert('stonewaller has 18 clips', byFolder.get('stonewaller') === 18, `${byFolder.get('stonewaller')}`);
assert('withdrawn-one has 19 clips', byFolder.get('withdrawn-one') === 19, `${byFolder.get('withdrawn-one')}`);

// 2. Manuscript ranges: clips ⊆ manuscript chapters; only gap is controller r07–r12.
for (const [guideId, path] of Object.entries(MANUSCRIPTS)) {
  const manuscript = manuscriptChapters(path);
  assert(`${guideId} manuscript parsed`, manuscript.length > 0, path);
  const max = Math.max(...manuscript);
  const missing = manuscript.filter((n) => !handbookChapterVideo(guideId, n));
  if (guideId === 'recovery-controller-not-a-permit') {
    assert('controller recovery gap is chapters 7-12', JSON.stringify(missing) === JSON.stringify([7, 8, 9, 10, 11, 12]), JSON.stringify(missing));
  } else {
    assert(`${guideId} complete`, missing.length === 0, `missing ${missing.join(',')}`);
  }
  assert(`${guideId} clips within manuscript`, clips.filter((c) => c.guideId === guideId).every((c) => manuscript.includes(c.chapter)));
}

// 3. Folder → canonical pattern follows frontmatter, not folder names.
const FOLDER_PATTERN: Record<string, string> = {
  controller: 'controller',
  stonewaller: 'stonewaller',
  'withdrawn-one': 'the-withdrawn-one',
};
for (const [guideId, path] of Object.entries(MANUSCRIPTS)) {
  const folder = clips.find((c) => c.guideId === guideId)?.url.split('/handbooks/')[1]?.split('/')[0] ?? '';
  assert(`${guideId} folder maps to frontmatter pattern`, FOLDER_PATTERN[folder] === frontmatterPatternIds(path), `${folder} vs ${frontmatterPatternIds(path)}`);
}

// 4. Unnumbered matter and unknown guides map to null; program gates hold.
for (const cardKey of ['s:introduction', 'r:introduction', 's:epilogue', 's:appendix-a', 's:opening', 's:c0', 's:c99', undefined]) {
  assert(`no clip for ${cardKey ?? 'undefined'}`, chapterVideoForCardKey('brutal-controller-my-way', cardKey) === null);
}
assert('unknown guide has no clips', handbookChapterVideo('brutal-martyr-ledger', 1) === null);
assert('martyr book shows no video UI', guideHasChapterVideos('brutal-martyr-ledger') === false);
assert('controller satire shows video UI', guideHasChapterVideos('brutal-controller-my-way') === true);

// 5. The table equals the recorded bucket listing, key for key. The listing is
// refreshed from the Cloudflare R2 API (see
// scripts/verify-handbook-video-inventory.ts); a new upload that the app does
// not serve, or a stale entry the bucket does not hold, fails here.
const listing = JSON.parse(readFileSync('content-import/media/r2-handbook-videos-listing.json', 'utf8')) as {
  objectCount: number;
  objects: { key: string }[];
};
assert('listing object count matches its objects', listing.objectCount === listing.objects.length, `${listing.objectCount} vs ${listing.objects.length}`);
const bucketKeys = new Set(listing.objects.map((object) => object.key));
const servedKeys = new Set(clips.map((clip) => clip.url.replace(`${R2_MEDIA_BASE}/`, '')));
for (const key of bucketKeys) assert(`bucket object is served: ${key}`, servedKeys.has(key));
for (const key of servedKeys) assert(`served clip exists in the bucket: ${key}`, bucketKeys.has(key));

// 6. Same public origin as the pattern-media registry.
assert(
  'playback origin matches registry',
  clips.every((c) => c.url.startsWith('https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/video/handbooks/')),
);

if (failures === 0) console.log(`${clips.length} clips verified: inventory, manuscript ranges, folder mapping, gates, origin all hold.`);
else {
  console.error(`${failures} failures`);
  process.exit(1);
}
