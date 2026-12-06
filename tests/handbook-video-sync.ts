/**
 * The handbook video SYNC's contract, on fixtures — the rules the bucket's
 * filenames are trusted to follow, and what happens when they don't.
 *
 *   1. the generation prefix (`batch4__prompt-090__`) is metadata: chapter 4
 *      comes from `-b04`, never from the prompt number, and a `prompt-090`
 *      object still resolves to Chapter 4;
 *   2. an unrecognized mode (`bs`, `rs`) is reported, never guessed into b/r;
 *   3. a folder maps to its pattern through the manuscripts' `patternIds`, so
 *      a folder with spaces (`negative nelly`) still matches `negative-nelly`;
 *   4. brutal and recovery never cross, even when both exist for one chapter;
 *   5. a chapter the manuscript does not have is unmatched, with the reason and
 *      the manuscript's real range;
 *   6. several versions: the newest is chosen, every candidate is reported, and
 *      a curated pin survives a newer upload (never silently replaced);
 *   7. a curated "no video" decision is respected; a stale pin is reported;
 *   8. matching is deterministic and never yields two clips for one chapter.
 *
 * Run: npx tsx tests/handbook-video-sync.ts
 */
import {
  buildHandbookVideoMap,
  parseHandbookObject,
  stripGenerationPrefix,
  type HandbookGuideRecord,
} from '../src/lib/media/handbookVideoSync';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const GUIDES: HandbookGuideRecord[] = [
  { guideId: 'brutal-angry-one-human-hand-grenade', contentType: 'brutal-guide', patternId: 'the-angry-one', chapters: [1, 2, 3, 4, 5, 6], sourcePath: 'x' },
  { guideId: 'recovery-angry-one-keep-the-anger', contentType: 'recovery-guide', patternId: 'the-angry-one', chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], sourcePath: 'x' },
  { guideId: 'brutal-negative-nelly-forecast', contentType: 'brutal-guide', patternId: 'negative-nelly', chapters: [1, 2], sourcePath: 'x' },
  { guideId: 'recovery-negative-nelly-whole-truth', contentType: 'recovery-guide', patternId: 'negative-nelly', chapters: [1, 2], sourcePath: 'x' },
  { guideId: 'brutal-two-books-one-pattern-a', contentType: 'brutal-guide', patternId: 'doubled', chapters: [1], sourcePath: 'x' },
  { guideId: 'brutal-two-books-one-pattern-b', contentType: 'brutal-guide', patternId: 'doubled', chapters: [1], sourcePath: 'x' },
  { guideId: 'recovery-two-books-one-pattern', contentType: 'recovery-guide', patternId: 'doubled', chapters: [1], sourcePath: 'x' },
];

const key = (folder: string, file: string) => `video/handbooks/${folder}/${file}`;

// 1. The prefix is metadata; the chapter comes from -b04.
{
  assert('prefix stripped', stripGenerationPrefix('batch4__prompt-090__angry-one-b04-v01') === 'angry-one-b04-v01');
  const { parsed } = parseHandbookObject({ key: key('angry-one', 'batch4__prompt-090__angry-one-b04-v01.mp4') });
  assert('prompt 090 parses as chapter 4', parsed?.chapter === 4, String(parsed?.chapter));
  assert('version parsed', parsed?.version === 1, String(parsed?.version));
  assert('mode parsed', parsed?.mode === 'b', String(parsed?.mode));

  const map = buildHandbookVideoMap({ objects: [{ key: key('angry-one', 'batch4__prompt-090__angry-one-b04-v01.mp4') }], guides: GUIDES });
  assert('chapter 4 resolves', Boolean(map.guides['brutal-angry-one-human-hand-grenade']?.['4']));
  assert('no chapter 90', map.guides['brutal-angry-one-human-hand-grenade']?.['90'] === undefined);
  assert('no recovery entry', map.guides['recovery-angry-one-keep-the-anger'] === undefined);
}

// 2. Unrecognized modes are reported, not guessed.
{
  const map = buildHandbookVideoMap({ objects: [{ key: key('angry-one', 'batch4__prompt-018__angry-one-bs01-v02.mp4') }], guides: GUIDES });
  assert('bs is unmatched', map.unmatched.length === 1 && map.unmatched[0]?.reason === 'unrecognized-mode', JSON.stringify(map.unmatched));
  assert('bs produced no clip', Object.keys(map.guides).length === 0);
}

// 3. Folder with a space maps through patternIds.
{
  const map = buildHandbookVideoMap({ objects: [{ key: key('negative nelly', 'prompt-001__negative-nelly-b01-v01.mp4') }], guides: GUIDES });
  assert('spaced folder maps to its pattern', Boolean(map.guides['brutal-negative-nelly-forecast']?.['1']), JSON.stringify(Object.keys(map.guides)));
  assert('folder recorded', map.folderPatterns['negative nelly'] === 'negative-nelly', JSON.stringify(map.folderPatterns));
}

// 4. Brutal and recovery never cross.
{
  const map = buildHandbookVideoMap({
    objects: [
      { key: key('angry-one', 'batch4__prompt-090__angry-one-b04-v01.mp4') },
      { key: key('angry-one', 'batch4__prompt-097__angry-one-r04-v01.mp4') },
    ],
    guides: GUIDES,
  });
  assert('brutal chapter 4 is the b object', map.guides['brutal-angry-one-human-hand-grenade']?.['4']?.key.endsWith('-b04-v01.mp4'));
  assert('recovery chapter 4 is the r object', map.guides['recovery-angry-one-keep-the-anger']?.['4']?.key.endsWith('-r04-v01.mp4'));
}

// 5. A chapter the manuscript does not have is unmatched, naming the range.
{
  const map = buildHandbookVideoMap({ objects: [{ key: key('angry-one', 'batch4__prompt-093__angry-one-b07-v01.mp4') }], guides: GUIDES });
  assert('b07 unmatched on a six-chapter book', map.unmatched[0]?.reason === 'chapter-not-in-manuscript', JSON.stringify(map.unmatched[0]));
  assert('reason names the real chapters', /chapters 1, 2, 3, 4, 5, 6/.test(map.unmatched[0]?.detail ?? ''), map.unmatched[0]?.detail);
}

// 6. Versions: newest chosen, all candidates reported, pin never replaced.
{
  const objects = [
    { key: key('angry-one', 'batch4__prompt-087__angry-one-b01-v01.mp4') },
    { key: key('angry-one', 'batch4__prompt-172__angry-one-b01-v03.mp4') },
  ];
  const newest = buildHandbookVideoMap({ objects, guides: GUIDES });
  const entry = newest.guides['brutal-angry-one-human-hand-grenade']?.['1'];
  assert('newest version chosen', entry?.key.endsWith('-v03.mp4'), entry?.key);
  assert('newest is attributed to the policy', entry?.resolvedBy === 'version-policy', entry?.resolvedBy);
  assert('conflict reported', newest.conflicts.length === 1 && newest.conflicts[0]?.candidates.length === 2, JSON.stringify(newest.conflicts));
  assert('alternatives listed', entry?.alternatives.length === 1 && entry?.alternatives[0]?.key.endsWith('-v01.mp4'));

  const pinned = buildHandbookVideoMap({
    objects,
    guides: GUIDES,
    overrides: { 'brutal-angry-one-human-hand-grenade': { '1': key('angry-one', 'batch4__prompt-087__angry-one-b01-v01.mp4') } },
  });
  const pinnedEntry = pinned.guides['brutal-angry-one-human-hand-grenade']?.['1'];
  assert('pin beats the newest upload', pinnedEntry?.key.endsWith('-v01.mp4'), pinnedEntry?.key);
  assert('pin is attributed to curation', pinnedEntry?.resolvedBy === 'curated', pinnedEntry?.resolvedBy);
  assert('pin still reports the newer candidate', pinned.conflicts.length === 1, JSON.stringify(pinned.conflicts.length));

  const stale = buildHandbookVideoMap({
    objects,
    guides: GUIDES,
    overrides: { 'brutal-angry-one-human-hand-grenade': { '1': key('angry-one', 'gone-b01.mp4') } },
  });
  assert('stale pin leaves the chapter unassigned', stale.guides['brutal-angry-one-human-hand-grenade']?.['1'] === undefined);
  assert('stale pin is reported', stale.unmatched.some((item) => /curated choice/.test(item.detail)), JSON.stringify(stale.unmatched));
}

// 7. A curated "no video" decision is respected; a poster-only override is not
// a removal and keeps the sync's own choice.
{
  const object = { key: key('angry-one', 'batch4__prompt-090__angry-one-b04-v01.mp4') };
  const cleared = buildHandbookVideoMap({
    objects: [object],
    guides: GUIDES,
    overrides: { 'brutal-angry-one-human-hand-grenade': { '4': null } },
  });
  assert('cleared chapter has no clip', cleared.guides['brutal-angry-one-human-hand-grenade'] === undefined, JSON.stringify(cleared.guides));

  const posterOnly = buildHandbookVideoMap({
    objects: [object],
    guides: GUIDES,
    overrides: { 'brutal-angry-one-human-hand-grenade': { '4': { poster: 'video/handbooks/angry-one/b04.jpg' } } },
  });
  assert(
    'poster-only override keeps the clip',
    posterOnly.guides['brutal-angry-one-human-hand-grenade']?.['4']?.key.endsWith('-b04-v01.mp4'),
    JSON.stringify(posterOnly.guides),
  );

  const explicitNullKey = buildHandbookVideoMap({
    objects: [object],
    guides: GUIDES,
    overrides: { 'brutal-angry-one-human-hand-grenade': { '4': { key: null } } },
  });
  assert('{ key: null } removes the clip', explicitNullKey.guides['brutal-angry-one-human-hand-grenade'] === undefined);
}

// 8. Determinism and one-clip-per-chapter.
{
  const objects = [
    { key: key('angry-one', 'batch4__prompt-172__angry-one-b01-v03.mp4') },
    { key: key('angry-one', 'batch4__prompt-087__angry-one-b01-v01.mp4') },
    { key: key('angry-one', 'batch4__prompt-090__angry-one-b04-v01.mp4') },
  ];
  const a = buildHandbookVideoMap({ objects, guides: GUIDES });
  const b = buildHandbookVideoMap({ objects: [...objects].reverse(), guides: GUIDES });
  assert('same listing, same mapping', JSON.stringify(a) === JSON.stringify(b));
  const chapters = Object.keys(a.guides['brutal-angry-one-human-hand-grenade'] ?? {});
  assert('one clip per chapter', chapters.length === new Set(chapters).size && chapters.length === 2, JSON.stringify(chapters));
}

// 9. A pattern claimed by two brutal books is ambiguous, not guessed.
{
  const map = buildHandbookVideoMap({ objects: [{ key: key('doubled', 'x-b01.mp4') }], guides: GUIDES });
  assert('ambiguity reported', map.unmatched[0]?.reason === 'pattern-has-no-unique-handbook-pair', JSON.stringify(map.unmatched[0]));
}

// 10. Shapes that are not handbook clips.
for (const [name, objectKey] of [
  ['nested deeper', 'video/handbooks/angry-one/extra/angry-one-b01.mp4'],
  ['outside the prefix', 'video/martyr I.mp4'],
  ['no chapter digits', 'video/handbooks/angry-one/angry-one-b.mp4'],
  ['not an mp4', 'video/handbooks/angry-one/poster.jpg'],
] as const) {
  const { parsed } = parseHandbookObject({ key: objectKey });
  assert(`rejects ${name}`, parsed === null, objectKey);
}

if (failures === 0) console.log('Handbook video sync contract holds: parsing, matching, versions, pins, ambiguity, determinism.');
else {
  console.error(`${failures} failures`);
  process.exit(1);
}
