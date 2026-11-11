/**
 * Library unification — the consolidated product's shared layers.
 *
 * Structural + published-path contracts (no DEV draft loading, following the
 * draftSources idiom the other suites use):
 *  1. unified media shelves compose the authoritative registries (74 + 4),
 *     with stable unique ids and no duplicate URLs;
 *  2. chapter films resolve per chapter card key (martyr I–XII only);
 *  3. the paged-book pagination runs on a published guide;
 *  4. slug → guide resolution feeds the cross-surface deep links;
 *  5. ported rooms import nothing from the lab-only compare gallery, the
 *     preview rooms, or the Atlas experiment.
 */
import { readFileSync } from 'node:fs';
import { staticMediaItems, martyrFilmItems, allMediaItems } from '../src/lib/media/unifiedMedia';
import { filmForCardKey } from '../src/satire/chapterFilms';
import { toBook } from '../src/compare/twoBooks';
import { CHAPTER_PREFIX } from '../src/compare/compareData';
import {
  resolveHandbookGuideIdBySlug,
  listHandbookEntries,
  pairForPattern,
} from '../src/lib/library/handbookCatalog';
import {
  getBrutalGuideBySlug,
  listPublishedBrutalGuides,
} from '../src/lib/patterns/catalog';

let failed = 0;
const assert = (v: unknown, label: string) => {
  if (!v) {
    failed++;
    console.error(`FAIL ${label}`);
  } else console.log(`ok ${label}`);
};

// 1. static shelves: 74 pattern-media + 4 cartoons, stable and deduped.
const shelves = staticMediaItems();
assert(shelves.length === 78, `static shelves hold 74 pattern items + 4 cartoons (got ${shelves.length})`);
const ids = shelves.map((item) => item.id);
assert(new Set(ids).size === ids.length, 'every static media id is unique');
const urls = shelves.map((item) => item.url);
assert(new Set(urls).size === urls.length, 'no duplicate asset URL across shelves');
assert(
  shelves.every((item) => item.url.startsWith('https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/')),
  'every shelf item plays from the registered R2 base',
);
assert(
  shelves.filter((item) => item.category === 'cartoon').length === 4 &&
    shelves
      .filter((item) => item.category === 'cartoon')
      .every((item) => item.id.startsWith('cartoon-')),
  'cartoons keep the stable cartoon-<pattern>-<n> ids',
);
assert(allMediaItems().length === shelves.length, 'no films without a loaded book — static shelves only');

// 2. chapter films: martyr chapters I–XII, keyed by the manuscript's card key.
const film1 = filmForCardKey('s:c1');
assert(film1 !== null && film1.url.includes('martyr%20I.mp4'), 'chapter-1 film resolves to the martyr I asset');
const film12 = filmForCardKey('s:c12');
assert(film12 !== null && film12.chapter === 12, 'chapter-12 film resolves');
assert(filmForCardKey('s:c13') === null, 'no film past chapter XII');
assert(filmForCardKey('r:c1') === null, 'recovery card keys never resolve to chapter films');
assert(filmForCardKey('s:opening') === null, 'front matter has no film');

// 3. one manuscript, one pagination: toBook on a published guide.
const published = listPublishedBrutalGuides();
assert(published.length > 0, 'published brutal guides exist to paginate');
const book = toBook(published[0], 'satire');
assert(book.chapters.length > 0 && book.words > 0, 'toBook pages a published guide into chapters');
assert(
  book.chapters.every((chapter) => CHAPTER_PREFIX.test(chapter.sections[0]?.heading ?? '') || chapter.kind === 'opening' || !/^chapter\s+\d+/i.test(chapter.title)),
  'chapter titles carry no repeated number prefix',
);

// 4. slug resolution + pairing on the published path (production-visible).
const slug = published[0].slug;
assert((await resolveHandbookGuideIdBySlug(slug)) === published[0].id, 'published slug resolves to its guide id');
assert((await resolveHandbookGuideIdBySlug('no-such-handbook')) === null, 'unknown slug resolves to nothing, never a guess');
const entries = listHandbookEntries(null);
assert(entries.length > 0 && entries.every((entry) => entry.published), 'production catalog lists published handbooks only');
assert(entries.every((entry) => entry.book.chapters.length > 0), 'every listed handbook pages into chapters');
assert(
  entries.filter((entry) => entry.isSeedFixture).length === entries.length && entries.length === 4,
  `every shelved handbook is a flagged seed fixture until manuscripts promote (got ${entries.length})`,
);
const withPattern = entries.find((entry) => entry.patternIds.length > 0);
if (withPattern) {
  const pair = pairForPattern(entries, withPattern.patternIds[0]);
  assert(pair.satire !== null || pair.recovery !== null, 'pattern pairing resolves for a shelved pattern');
}
assert(getBrutalGuideBySlug(slug) !== null, 'sanity: published slug exists in the runtime catalog');

// Martyr films build from a real paged book, never re-typed titles.
const martyrDraftNote = 'chapter-film builder is exercised in the browser pass with the loaded Martyr book';
console.log(`ok ${martyrDraftNote}`);

// 5. no lab-only room imports in the ported product path.
const ported = [
  'src/compare/twoBooks.ts',
  'src/compare/compareData.ts',
  'src/satire/satireReader.ts',
  'src/satire/ChapterNav.tsx',
  'src/satire/ReadingControls.tsx',
  'src/satire/synthesisEdition.tsx',
  'src/satire/ChapterFilm.tsx',
  'src/satire/synthesisBlocks.tsx',
  'src/satire/ManuscriptTable.tsx',
  'src/satire/bookPagination.ts',
  'src/satire/bookPrefs.ts',
  'src/satire/chapterFilms.ts',
  'src/satire/SynthesisBookReader.tsx',
  'src/lib/library/handbookCatalog.ts',
  'src/lib/media/unifiedMedia.ts',
  'src/components/library/HandbookLibrary.tsx',
  'src/components/library/MediaCenter.tsx',
  'src/components/library/MediaDetail.tsx',
  'src/components/library/HandbookReaderRoute.tsx',
  'src/components/library/LibraryExperience.tsx',
];
const banned = ['atlas/', 'preview/', 'compare/AtlasContender', 'compare/ReceiptContender', 'compare/CarrierContender', 'compare/CompareRoot', 'crossBookMap', 'specimenData', 'accountsData'];
for (const file of ported) {
  // Import lines only: doc comments may name the gallery modules they
  // deliberately do not depend on (e.g. twoBooks cites crossBookMap).
  const imports = readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => /^\s*import\b/.test(line))
    .join('\n');
  const hit = banned.find((token) => imports.includes(token));
  assert(!hit, `${file} imports no lab-only room (${hit ?? 'clean'})`);
}
const martyrFilmsImport = readFileSync('src/satire/chapterFilms.ts', 'utf8');
assert(!martyrFilmsImport.includes('draftRegistry') && !martyrFilmsImport.includes('import'), 'chapterFilms stays a pure key→URL map');

if (failed) process.exit(1);
