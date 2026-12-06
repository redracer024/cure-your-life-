/**
 * HANDBOOK READER INTEGRITY — the corpus suite, over the REAL catalog.
 *
 * It does not mock the manuscripts: it runs the same audit the report artifact
 * is generated from (`scripts/audit-handbook-reader-integrity.ts`), which walks
 * the registered sources with the registry's parser, builds the shelf with the
 * library's catalog, and pages each book with the reader's own `toBook`.
 *
 * What it refuses to let regress:
 *
 *   1. the corpus itself — every registered manuscript and published guide is
 *      shelved, once, and none fails to parse;
 *   2. chapters — every numbered chapter in the source is a numbered chapter in
 *      the reader, in order, with no gap and no duplicate identity;
 *   3. prose — every source chunk survives into the text the reader prints, and
 *      no chapter loses its body or its blocks;
 *   4. navigation — every chapter and section resolves to the card a reader
 *      opens, so prev/next and a stored place can always land;
 *   5. the 424 chapter clips — each resolves to exactly one reader chapter, and
 *      the reader looks up the same object the coverage panel reports.
 *
 * Run: npx tsx tests/handbook-reader-integrity.ts
 */
import { auditHandbookCorpus, type AuditResult } from '../scripts/audit-handbook-reader-integrity';

let failures = 0;
function assert(name: string, condition: boolean, extra = '') {
  if (!condition) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

/**
 * A corpus snapshot, not a business rule: adding a manuscript or a chapter is
 * expected to change it, and changing it is how a dropped chapter gets noticed.
 */
const EXPECTED = {
  handbooks: 152,
  manuscripts: 148,
  seedFixtures: 4,
  numberedChapters: 1242,
  mappedChapters: 424,
  mappedGuides: 49,
};

const result: AuditResult = auditHandbookCorpus();
const failIssues = result.issues.filter((issue) => issue.severity === 'FAIL');

// 1. The corpus is the real one, and nothing in it is unreadable.
{
  assert('every shelved handbook was audited', result.totals.handbooks === result.handbooks.length, String(result.totals.handbooks));
  assert('the shelf holds the current corpus', result.totals.handbooks === EXPECTED.handbooks, `${result.totals.handbooks} vs ${EXPECTED.handbooks}`);
  assert('the registered manuscripts are all shelved', result.totals.drafts === EXPECTED.manuscripts, String(result.totals.drafts));
  assert('the published seed fixtures are shelved', result.totals.seedFixtures === EXPECTED.seedFixtures, String(result.totals.seedFixtures));
  assert('no handbook fails to parse or resolve', !failIssues.some((issue) => issue.code === 'source-parse-failed'), failIssues.filter((issue) => issue.code === 'source-parse-failed').map((issue) => issue.detail).join('; '));
  assert('no manuscript is left unregistered', !failIssues.some((issue) => issue.code === 'unregistered-source'));
  assert('no guide id is claimed twice', !failIssues.some((issue) => issue.code === 'duplicate-guide-id'));
  assert('no shelf entry is duplicated', !failIssues.some((issue) => issue.code === 'duplicate-catalog-entry'));
  assert('every guide id is unique across the shelf', new Set(result.handbooks.map((handbook) => handbook.guideId)).size === result.handbooks.length);
}

// 2. Chapters: all present, ordered, uniquely identified.
{
  assert('every numbered chapter is rendered', result.totals.numberedChapters === EXPECTED.numberedChapters, `${result.totals.numberedChapters} vs ${EXPECTED.numberedChapters}`);
  assert('the audit inspected every handbook with chapters', result.handbooks.every((handbook) => handbook.book.chapters > 0));

  for (const handbook of result.handbooks) {
    const keys = handbook.chapters.map((chapter) => chapter.key);
    assert(`${handbook.guideId}: chapter keys are unique`, new Set(keys).size === keys.length);
    const numbers = handbook.chapters.map((chapter) => chapter.number).filter((value): value is number => value !== null);
    assert(`${handbook.guideId}: chapter numbers are unique`, new Set(numbers).size === numbers.length, numbers.join(','));
    assert(`${handbook.guideId}: rendered chapter count matches the book`, handbook.book.numbered === handbook.chapters.filter((chapter) => chapter.number !== null).length);
    if (!handbook.sourceFile) continue;
    assert(`${handbook.guideId}: source chapters reach the reader`, handbook.source !== null);
    if (!handbook.source) continue;
    assert(
      `${handbook.guideId}: source and rendered chapter numbers agree`,
      handbook.source.numberedChapters.join(',') === handbook.book.chapterNumbers.join(','),
      `${handbook.source.numberedChapters.join(',')} vs ${handbook.book.chapterNumbers.join(',')}`,
    );
    assert(
      `${handbook.guideId}: source chapters are one sequence`,
      handbook.source.numberedChapters.every((value, index) => value === index + 1),
      handbook.source.numberedChapters.join(','),
    );
    assert(
      `${handbook.guideId}: rendered chapters are one ascending sequence`,
      handbook.book.chapterNumbers.every((value, index) => value === index + 1),
      handbook.book.chapterNumbers.join(','),
    );
  }
}

// 3. Identity: a chapter is addressed the same way everywhere.
{
  for (const handbook of result.handbooks) {
    for (const chapter of handbook.chapters) {
      assert(
        `${handbook.guideId}/${chapter.key}: the clip map and the reader agree on the chapter number`,
        chapter.readerNumber === chapter.number,
        `${chapter.number} vs ${chapter.readerNumber}`,
      );
      assert(
        `${handbook.guideId}/${chapter.key}: the heading and the address agree`,
        chapter.number === null || chapter.manuscriptNumber === chapter.number,
        `${chapter.number} vs ${chapter.manuscriptNumber}`,
      );
      assert(`${handbook.guideId}/${chapter.key}: the card has text`, chapter.words > 0 || chapter.kind === 'opening');
      assert(`${handbook.guideId}/${chapter.key}: the card has printable blocks`, chapter.units > 0);
    }
  }
  assert('no chapter identity drift', !failIssues.some((issue) => issue.code === 'chapter-identity-drift'));
  assert('no duplicate chapter numbers', !failIssues.some((issue) => issue.code === 'duplicate-chapter-number'));
  assert('no duplicate chapter keys', !failIssues.some((issue) => issue.code === 'duplicate-chapter-key'));
  assert('no duplicate section ids', !failIssues.some((issue) => issue.code === 'duplicate-section-id'));
}

// 4. Prose: no source paragraph is silently dropped, no chapter goes blank.
{
  const checked = result.handbooks.reduce((sum, handbook) => sum + handbook.paragraph.checked, 0);
  assert('paragraph preservation actually compared source text', checked > 15_000, String(checked));
  assert('every numbered chapter was compared word-for-word', result.totals.chapterWordChecks > 1_200, String(result.totals.chapterWordChecks));
  assert('no chapter carries more or fewer words than its manuscript', !failIssues.some((issue) => issue.code === 'chapter-word-count-drift'), failIssues.filter((issue) => issue.code === 'chapter-word-count-drift').map((issue) => issue.detail).join('; '));
  assert('no source chunk is missing from the reader', !failIssues.some((issue) => issue.code === 'source-text-not-rendered'), failIssues.filter((issue) => issue.code === 'source-text-not-rendered').map((issue) => issue.detail).join('; '));
  assert('no parsed text is invisible', !failIssues.some((issue) => issue.code === 'parsed-text-not-rendered'));
  assert('no chapter is blank', !failIssues.some((issue) => issue.code === 'chapter-without-blocks' || issue.code === 'chapter-without-text'));
  assert('the block model carries every block', !failIssues.some((issue) => issue.code === 'block-model-drops-text'));
  assert('no heading is repeated as prose', !failIssues.some((issue) => issue.code === 'heading-repeated-in-prose'));
}

// 5. Navigation: every card and section resolves to something a reader can open.
{
  assert('no chapter key is unresolvable', !failIssues.some((issue) => issue.code === 'chapter-key-unresolvable'));
  assert('no section fails to resolve to its chapter', !failIssues.some((issue) => issue.code === 'section-key-unresolvable'));
  assert('the first card of every book opens', !failIssues.some((issue) => issue.code === 'first-chapter-unopenable'));
  assert('the last card of every book opens', !failIssues.some((issue) => issue.code === 'last-chapter-unopenable'));
  assert('front matter never follows a chapter', !failIssues.some((issue) => issue.code === 'opening-after-chapter'));
  assert('no book is missing its chapters', !failIssues.some((issue) => issue.code === 'book-without-chapters'));
}

// 6. The clip map still points at real chapters, and the reader agrees.
{
  assert('the clip map covers the synced handbooks', result.video.mappedGuides === EXPECTED.mappedGuides, String(result.video.mappedGuides));
  assert('the clip map entry count is unchanged', result.video.mappedChapters === EXPECTED.mappedChapters, String(result.video.mappedChapters));
  assert('every mapped chapter resolves', result.video.unresolved.length === 0, result.video.unresolved.join(', '));
  assert('no mapped chapter is ambiguous', result.video.ambiguous.length === 0, result.video.ambiguous.join(', '));
  assert('every mapped chapter resolves exactly once', result.video.resolved === result.video.mappedChapters);
  assert('the reader looks up the same object the panel reports', !failIssues.some((issue) => issue.code === 'video-reader-lookup-mismatch'));
  assert('the map holds no unshelved handbook', !failIssues.some((issue) => issue.code === 'video-map-guide-missing'));
}

// 7. Anything the audit classed as FAIL is a corpus failure here too.
for (const issue of failIssues) {
  console.error(`FAIL [${issue.code}] ${issue.guideId ?? 'corpus'}: ${issue.detail}`);
}
assert('the corpus has no integrity failures', failIssues.length === 0, `${failIssues.length} FAIL issue(s)`);

const warnings = result.issues.filter((issue) => issue.severity === 'WARNING');
console.log(
  `Handbook reader integrity: ${result.totals.handbooks} handbooks, ${result.totals.numberedChapters} numbered chapters, ` +
    `${result.handbooks.reduce((sum, handbook) => sum + handbook.paragraph.checked, 0)} source chunks, ` +
    `${result.video.resolved}/${result.video.mappedChapters} mapped clips — ${failures === 0 ? 'PASS' : `FAIL (${failures})`}` +
    `${warnings.length > 0 ? `, ${warnings.length} non-blocking warning(s)` : ''}`,
);
process.exit(failures === 0 ? 0 : 1);
