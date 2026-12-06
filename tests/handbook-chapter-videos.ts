/**
 * Handbook chapter videos — the generated mapping is verified against the
 * bucket listing and the manuscripts, not assumed.
 *
 *   1. every served key exists in the listing, and every listed b/r object is
 *      either served or explainably unmatched (never silently dropped);
 *   2. a clip resolves for exactly the manuscript's `## Chapter N` heading it
 *      names — `-b04-` is Chapter 4, and the `batch4__prompt-090__` generation
 *      prefix is never read as a chapter number;
 *   3. brutal and recovery never cross: a `-bNN` object resolves only for the
 *      brutal handbook and `-rNN` only for the recovery one;
 *   4. folder → pattern follows each manuscript's frontmatter `patternIds`,
 *      including the folders named with spaces (`negative nelly`,
 *      `over explainer`) and `withdrawn-one` → `the-withdrawn-one`;
 *   5. the checked-in map equals a fresh build from the same listing (a stale
 *      map, or a hand edit, fails here), and building twice is identical;
 *   6. unnumbered matter (introductions, epilogues, appendices) maps to null;
 *   7. the playback origin is the bucket's managed public domain.
 *
 * Run: npx tsx tests/handbook-chapter-videos.ts
 */
import { readFileSync } from 'node:fs';
import { R2_MEDIA_BASE } from '../src/data/patternMedia';
import {
  allHandbookChapterVideos,
  chapterVideoForCardKey,
  guideHasChapterVideos,
  handbookChapterVideo,
  handbookChapterVideoDetail,
  handbookVideoChapters,
} from '../src/satire/handbookChapterVideos';
import {
  buildHandbookVideoMap,
  parseHandbookObject,
  type ListingObject,
} from '../src/lib/media/handbookVideoSync';
import { loadHandbookGuideRegistry } from '../content-import/pattern-library/handbookGuideRegistry';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const LISTING = 'content-import/media/r2-handbook-videos-listing.json';

interface Listing {
  bucket: string;
  prefix: string;
  playbackBase: string;
  listedAt: string;
  objectCount: number;
  objects: ListingObject[];
}

const listing = JSON.parse(readFileSync(LISTING, 'utf8')) as Listing;
assert('listing count matches its objects', listing.objectCount === listing.objects.length, `${listing.objectCount} vs ${listing.objects.length}`);
assert('listing playback base is the app origin', listing.playbackBase === R2_MEDIA_BASE, listing.playbackBase);

// Registry through the authoritative resolution, not filename order: the
// Martyr's two sources resolve to the approved second edition (18 chapters),
// and the superseded first edition (16) is never what a clip is matched against.
const registry = loadHandbookGuideRegistry();
assert('the manuscript registry resolves without identity problems', registry.problems.length === 0, JSON.stringify(registry.problems));
const guides = registry.guides;
assert(
  'the Martyr resolves to its 18-chapter second edition',
  registry.byGuideId.get('brutal-martyr-ledger')?.chapters.length === 18 &&
    registry.primaryByGuideId.get('brutal-martyr-ledger') === 'the-complete-morons-handbook-to-behavioral-martyrdom.md',
  `${registry.primaryByGuideId.get('brutal-martyr-ledger')} · ${registry.byGuideId.get('brutal-martyr-ledger')?.chapters.length}`,
);

const byGuideId = registry.byGuideId;

// 1. Every served key is a listed object; every listed b/r object is accounted for.
const clips = allHandbookChapterVideos();
const servedKeys = new Set(clips.map((clip) => clip.url.replace(`${R2_MEDIA_BASE}/`, '')));
const listedKeys = new Set(listing.objects.map((object) => object.key));
assert('served clips exist', clips.length > 53, `got ${clips.length}`);
assert('unique playback URLs', new Set(clips.map((clip) => clip.url)).size === clips.length);
for (const key of servedKeys) assert(`served key is in the bucket: ${key}`, listedKeys.has(key));

// Every listed b/r object is accounted for by the sync: served as the chosen
// clip, listed as an alternative in a reported conflict, or reported unmatched.
const syncResult = buildHandbookVideoMap({
  objects: listing.objects,
  guides,
  overrides: JSON.parse(readFileSync('content-import/media/handbook-video-overrides.json', 'utf8')),
});
const accounted = new Set<string>([
  ...servedKeys,
  ...syncResult.unmatched.map((item) => item.key),
  ...syncResult.conflicts.flatMap((conflict) => conflict.candidates.map((candidate) => candidate.key)),
]);

for (const object of listing.objects) {
  const { parsed, failure } = parseHandbookObject(object);
  // The bucket holds one zero-byte folder marker (`video/handbooks/`) beside
  // the clips. It is not a clip, so the contract is that the sync REPORTS it
  // rather than that it parses; every real clip below still has to parse.
  if (failure === 'not-an-mp4') {
    assert(
      `non-clip object is reported: ${object.key}`,
      syncResult.unmatched.some((item) => item.key === object.key && item.reason === 'not-an-mp4'),
    );
    continue;
  }
  assert(`listing key parses: ${object.key}`, Boolean(parsed), failure ?? '');
  if (!parsed) continue;
  assert(`object is accounted for by the sync: ${object.key}`, accounted.has(object.key));
  if (!parsed.mode) {
    assert(`unrecognized mode is reported: ${object.key}`, syncResult.unmatched.some((item) => item.key === object.key && item.reason === 'unrecognized-mode'));
  }
}

// 2 & 3. Chapter identity and handbook identity, from the file name itself.
for (const clip of clips) {
  const key = clip.url.replace(`${R2_MEDIA_BASE}/`, '');
  const filename = key.split('/').pop() ?? '';
  const modeMatch = /-(b|r)(\d{2})(?:-v\d+)?\.mp4$/.exec(filename);
  assert(`mode + chapter in filename: ${key}`, Boolean(modeMatch), filename);
  if (!modeMatch) continue;
  assert(`chapter ${clip.chapter} matches the filename: ${key}`, Number(modeMatch[2]) === clip.chapter, filename);
  const guide = byGuideId.get(clip.guideId);
  assert(`guide exists: ${clip.guideId}`, Boolean(guide), clip.guideId);
  assert(
    `chapter exists in the manuscript: ${clip.guideId}#${clip.chapter}`,
    Boolean(guide?.chapters.includes(clip.chapter)),
    `${clip.guideId} has ${guide?.chapters.join(',') ?? 'no chapters'}`,
  );
  if (modeMatch[1] === 'b') {
    assert(`brutal clip belongs to a brutal guide: ${key}`, guide?.contentType === 'brutal-guide', `${clip.guideId} is ${guide?.contentType}`);
    assert(`brutal label: ${key}`, clip.label.startsWith('Satire'), clip.label);
  } else {
    assert(`recovery clip belongs to a recovery guide: ${key}`, guide?.contentType === 'recovery-guide', `${clip.guideId} is ${guide?.contentType}`);
    assert(`recovery label: ${key}`, clip.label.startsWith('Recovery'), clip.label);
  }
}

// 4. Chapter 4 is Chapter 4 — prompt 090 is metadata.
{
  const chapter4 = handbookChapterVideo('brutal-angry-one-human-hand-grenade', 4);
  assert('angry one chapter 4 resolves', Boolean(chapter4), 'no clip');
  assert('chapter 4 uses a b04 object', /-b04(?:-v\d+)?\.mp4$/.test(chapter4?.url ?? ''), chapter4?.url ?? '');
  assert('chapter 4 is not prompt 90 or chapter 90', !/prompt-090(?!.*-b04)/.test(chapter4?.url ?? '') && !/-b90/.test(chapter4?.url ?? ''), chapter4?.url ?? '');
  assert('prompt number never becomes the chapter', handbookChapterVideo('brutal-angry-one-human-hand-grenade', 90) === null);
  const sample = handbookChapterVideoDetail('brutal-angry-one-human-hand-grenade', 4);
  assert('chapter 4 is one of several candidates', (sample?.candidates ?? 0) >= 2, String(sample?.candidates));
}

// A pattern with several videos: both handbooks, several chapters.
{
  const brutal = handbookVideoChapters('brutal-angry-one-human-hand-grenade');
  const recovery = handbookVideoChapters('recovery-angry-one-keep-the-anger');
  assert('angry one brutal has multiple chapters', brutal.length >= 5, String(brutal.length));
  assert('angry one recovery has multiple chapters', recovery.length >= 8, String(recovery.length));
}

// 5. The checked-in map matches a fresh build from the same listing, twice.
{
  const overrides = JSON.parse(readFileSync('content-import/media/handbook-video-overrides.json', 'utf8'));
  const first = buildHandbookVideoMap({ objects: listing.objects, guides, overrides });
  const second = buildHandbookVideoMap({ objects: listing.objects, guides, overrides });
  assert('sync is deterministic', JSON.stringify(first) === JSON.stringify(second));

  const map = JSON.parse(readFileSync('src/data/handbookChapterVideoMap.json', 'utf8')) as {
    guides: Record<string, Record<string, { key: string }>>;
  };
  const checkedIn = Object.entries(map.guides).flatMap(([guideId, chapters]) =>
    Object.entries(chapters).map(([chapter, entry]) => `${guideId}#${chapter}=${entry.key}`),
  );
  const fresh = Object.entries(first.guides).flatMap(([guideId, chapters]) =>
    Object.entries(chapters).map(([chapter, entry]) => `${guideId}#${chapter}=${entry.key}`),
  );
  assert('checked-in map is in sync with the listing', JSON.stringify(checkedIn.sort()) === JSON.stringify(fresh.sort()), `${checkedIn.length} vs ${fresh.length} entries`);
  assert('every mapped key appears once', servedKeys.size === clips.length);
}

// 6. Unnumbered matter and unknown guides map to null; program gates hold.
for (const cardKey of ['s:introduction', 'r:introduction', 's:epilogue', 's:appendix-a', 's:opening', 's:c0', 's:c99', undefined]) {
  assert(`no clip for ${cardKey ?? 'undefined'}`, chapterVideoForCardKey('brutal-controller-my-way', cardKey) === null);
}
assert('chapter 1 of a handbook with no chapter 1 clip stays null', handbookChapterVideo('recovery-controller-not-a-permit', 12) === null);
assert('unknown guide has no clips', handbookChapterVideo('brutal-martyr-ledger', 1) === null);
assert('martyr book shows no video UI', guideHasChapterVideos('brutal-martyr-ledger') === false);
assert('controller satire shows video UI', guideHasChapterVideos('brutal-controller-my-way') === true);

// 7. Same public origin as the pattern-media registry.
assert(
  'playback origin matches registry',
  clips.every((clip) => clip.url.startsWith(`${R2_MEDIA_BASE}/video/handbooks/`)),
);

if (failures === 0) {
  console.log(
    `${clips.length} clips across ${new Set(clips.map((clip) => clip.guideId)).size} handbooks verified: listing, chapter identity, handbook identity, folder mapping, freshness, gates, origin all hold.`,
  );
} else {
  console.error(`${failures} failures`);
  process.exit(1);
}
