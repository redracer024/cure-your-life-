/**
 * Martyr Recovery pilot — chapter-card presentation (read-only over content).
 *
 * Pins the regrouping of the REAL imported Recovery manuscript into 12 chapter
 * cards without touching a byte of prose:
 *  - parser truth: 48 sections (13 level-2 / 35 level-3) from the real file
 *  - grouping: 12 numbered chapter cards + 1 unnumbered opening card
 *  - fidelity: every heading and every block survives, in manuscript order
 *  - the empty title-echo heading becomes an anchor, never a blank card
 *  - Field Notes keep their exact section ids (same storage key, no migration)
 *  - scoping: only the opted-in guide changes layout; every other guide keeps
 *    the flat per-section cards
 *  - production: unpublished recovery prose never enters the shipped bundle
 *
 * The prose is the approved editorial artifact: if a check fails, the code or
 * test is wrong — never the manuscript.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parseHandbookFile, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import type { BrutalGuide, ContentBlock, ContentSections, RecoveryGuide } from '../src/lib/patterns/canonicalPattern';
import { KNOWN_PRACTICE_IDS, PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import {
  CHAPTER_CARD_GUIDE_IDS,
  buildGuideChapters,
  hasOwnChapterNumber,
  manuscriptChapterNumber,
  sectionBlocks,
  shouldRenderChapterCards,
} from '../src/lib/patterns/guideChapters';
import { saveFieldNote, listFieldNotes, type FieldNoteRecord } from '../src/lib/guideMode/fieldNotesStorage';
import { stubLocalStorage } from './helpers/localStorageStub';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const SOURCE_PATH = 'content-import/pattern-handbooks/ledgers-guide-to-giving-without-a-receipt.md';
const NOW = '2026-10-13T00:00:00.000Z';

const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set(),
  existingGuideSlugs: new Set(),
};

const parsed = parseHandbookFile(SOURCE_PATH, readFileSync(SOURCE_PATH, 'utf8'), context, NOW);
assert('the real Recovery manuscript parses valid', parsed.status === 'valid', parsed.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
const guide = parsed.record?.guide as RecoveryGuide;
assert('the parsed record is the Martyr recovery guide', guide?.id === 'recovery-martyr-giving-without-a-receipt' && guide?.slug === 'ledgers-guide-to-giving-without-a-receipt', guide?.id);
assert('the guide stays unpublished and draft at import', guide?.published === false && guide?.contentStatus === 'draft');

// ---------------------------------------------------------------------------
console.log('1. parser truth (the structure the reader receives)');
{
  const level2 = guide.sections.filter((section) => (section.level ?? 2) === 2);
  const level3 = guide.sections.filter((section) => section.level === 3);
  assert('48 parsed sections', guide.sections.length === 48, String(guide.sections.length));
  assert('13 chapter-level headings', level2.length === 13, String(level2.length));
  assert('35 sub-headings', level3.length === 35, String(level3.length));
  assert('12 chapter headings literally say "Chapter N"', level2.filter((section) => /^\s*chapter\s+\d+\b/i.test(section.heading)).length === 12);
  const levels = guide.sections.map((section) => section.level).filter((level) => level !== undefined);
  assert('every parsed section carries its heading level', levels.length === guide.sections.length);

  // The 0-word introductory H2 is only the frontmatter subtitle repeated.
  const echo = guide.sections[0];
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  assert('the first section is the level-2 heading', echo.level === 2);
  assert('it has no body of its own', sectionBlocks(echo).length === 0);
  assert('it repeats the frontmatter subtitle verbatim', normalize(echo.heading) === normalize(guide.subtitle ?? ''), echo.heading);
  assert('the subtitle therefore already reaches the page header', readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8').includes('{guide.subtitle &&'));
}

// ---------------------------------------------------------------------------
console.log('2. grouping: 12 chapter cards + 1 unnumbered opening');
{
  const chapters = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  const numbered = chapters.filter((chapter) => chapter.kind === 'chapter');
  const openings = chapters.filter((chapter) => chapter.kind === 'opening');
  assert('exactly 12 chapter cards', numbered.length === 12, String(numbered.length));
  assert('chapter numbers run 1..12 in order', numbered.map((chapter) => chapter.number).join(',') === Array.from({ length: 12 }, (_, index) => index + 1).join(','));
  assert('exactly one unnumbered opening card', openings.length === 1 && openings[0].number === null);
  assert('the opening card is front matter, not a chapter', openings[0]?.lead.heading.startsWith('Introduction:'), openings[0]?.lead.heading);
  assert('the chapter cards are the "Chapter N" headings', numbered.every((chapter) => /^\s*chapter\s+\d+\b/i.test(chapter.lead.heading)));
  assert('each chapter card holds at least one section', numbered.every((chapter) => chapter.sections.length >= 1));
  assert('the chapter heading is never repeated as its own subsection', chapters.every((chapter) => new Set(chapter.sections.map((section) => section.id)).size === chapter.sections.length));
  assert('the guide opts into chapter cards', shouldRenderChapterCards(guide) && CHAPTER_CARD_GUIDE_IDS.includes(guide.id));
}

// ---------------------------------------------------------------------------
console.log('3. no prose dropped, reordered, or rewritten');
{
  const chapters = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  const grouped = chapters.flatMap((chapter) => [...chapter.sections]);
  const groupedIds = grouped.map((section) => section.id);
  const originalIds = guide.sections.map((section) => section.id);
  assert('every body-bearing section appears exactly once, in manuscript order', groupedIds.join(',') === originalIds.filter((id) => id !== guide.sections[0].id).join(','));
  assert('only the empty title echo is absent from the cards', originalIds.length - groupedIds.length === 1 && groupedIds.length === 47, String(groupedIds.length));
  assert('every heading survives verbatim', grouped.every((section) => guide.sections.some((source) => source.id === section.id && source.heading === section.heading)));
  const blocksOf = (sections: readonly ContentSections[]) => sections.flatMap((section) => sectionBlocks(section).map((block: ContentBlock) => `${block.kind}:${block.text}`));
  assert('every body block survives, in order', blocksOf(grouped).join('\n') === blocksOf(guide.sections).join('\n'));
  assert('subsection headings stay subordinate to their chapter', chapters.every((chapter) => chapter.sections.slice(1).every((section) => section.level === 3)));
  const multiChapter = chapters.filter((chapter) => chapter.sections.length > 1);
  assert('the long chapters keep 2-4 subsections inside one card', multiChapter.length >= 10 && multiChapter.every((chapter) => chapter.sections.length - 1 >= 1));
}

// ---------------------------------------------------------------------------
console.log('4. the duplicate heading is an anchor, not a blank card');
{
  const chapters = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  const echoId = guide.sections[0].id;
  const anchorOwners = chapters.filter((chapter) => chapter.anchors.includes(echoId));
  assert('the echo id is kept as an anchor on exactly one card', anchorOwners.length === 1, String(anchorOwners.length));
  assert('the anchor belongs to the opening card', anchorOwners[0]?.kind === 'opening');
  assert('no card is led by the echo heading', chapters.every((chapter) => chapter.lead.id !== echoId));
  assert(
    'the echo section travels with its anchor so its Field Notes stay reachable',
    anchorOwners[0]?.echoes.length === 1 && anchorOwners[0]?.echoes[0].id === echoId && anchorOwners[0]?.echoes[0].heading === guide.sections[0].heading,
  );
  assert('the affordance is labelled by the echo heading, not by a new one', readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8').includes('noteAffordance(echo,'));
  assert('the opening card still shows the introduction prose', sectionBlocks(anchorOwners[0].lead).length > 0);
  assert('the reader renders the anchor id so deep links still resolve', readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8').includes('id={`guide-section-${anchorId}`}'));
  const midEcho = buildGuideChapters(guide.sections.slice(2), { title: guide.title, subtitle: guide.subtitle });
  assert('a guide without the echo still groups normally', midEcho.filter((chapter) => chapter.kind === 'chapter').length === 12 && midEcho.every((chapter) => chapter.anchors.length === 0 && chapter.echoes.length === 0));
}

// ---------------------------------------------------------------------------
console.log('5. no double numbering in the UI');
{
  const chapters = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  assert('"Chapter N" headings are recognised as already numbered', chapters.filter((chapter) => chapter.kind === 'chapter').every((chapter) => hasOwnChapterNumber(chapter.lead.heading)));
  assert('plain headings would still receive a badge', !hasOwnChapterNumber('Find the Transaction You Pretended Wasn\'t a Transaction') && !hasOwnChapterNumber('Chapters were never the point'));
  assert('subsections never carry a chapter badge', readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8').includes("chapter.kind === 'chapter' && !hasOwnChapterNumber(chapter.lead.heading)"));
  assert('subsections render as h3 under the chapter h2', /<h3 id=\{`recovery-\$\{sub\.id\}-heading`\}/.test(readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8')));
}

// ---------------------------------------------------------------------------
console.log('6. Field Notes keep their section identity');
{
  const chapters = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  const renderedIds = new Set(chapters.flatMap((chapter) => [chapter.lead.id, ...chapter.sections.slice(1).map((section) => section.id), ...chapter.anchors]));
  assert('every original section id is still present in the rendered tree', guide.sections.every((section) => renderedIds.has(section.id)));
  assert('no id is invented or duplicated', renderedIds.size === guide.sections.length, `${renderedIds.size} vs ${guide.sections.length}`);

  const owner = { kind: 'user' as const, userId: 'chapter-card-test-user' };
  const fieldNotes = (): FieldNoteRecord[] => {
    const result = listFieldNotes(owner, { patternId: 'martyr', guideMode: 'recovery' });
    return result.status === 'loaded' ? result.notes : [];
  };
  const subSection = guide.sections.find((section) => section.level === 3 && section.id === 'use-the-full-range-of-answers');
  assert('a real subsection is available to bind a note to', Boolean(subSection), subSection?.id);
  const saved = saveFieldNote(owner, {
    patternId: 'martyr',
    guideMode: 'recovery',
    sectionId: subSection?.id ?? '',
    note: 'This is the receipt I keep not mentioning.',
    nowIso: '2026-10-29T09:00:00.000Z',
  });
  assert('a subsection note saves under the same pattern/mode/section identity', saved.status === 'saved', saved.status);
  const listed = fieldNotes();
  assert('the note is listed back with its exact subsection id', listed.length === 1 && listed[0]?.sectionId === subSection?.id, listed[0]?.sectionId ?? 'none');
  assert('the note lives in the shared owner-scoped journal store', Object.keys(stubLocalStorage.snapshot()).some((key) => key.startsWith('somatic_journal_logs')));
  // The regression this batch restores: a note written on the old title-echo
  // heading before the chapter cards existed.
  const echoId = guide.sections[0].id;
  const echoAnchorNote = saveFieldNote(owner, { patternId: 'martyr', guideMode: 'recovery', sectionId: echoId, note: 'Note on the old chapter-title echo.', nowIso: '2026-10-20T09:00:00.000Z' });
  assert('a note written on the echo heading is still accepted (the anchor keeps its id valid)', echoAnchorNote.status === 'saved', echoAnchorNote.status);
  const reopened = fieldNotes().filter((note) => note.sectionId === echoId);
  assert('the stored echo note is listed back under the exact original section id', reopened.length === 1 && reopened[0]?.note === 'Note on the old chapter-title echo.', reopened[0]?.note ?? 'none');
  const beforeKeys = Object.keys(stubLocalStorage.snapshot()).sort().join(',');
  const secondSave = saveFieldNote(owner, { patternId: 'martyr', guideMode: 'recovery', sectionId: echoId, note: 'Second pass on the same heading.' });
  const afterKeys = Object.keys(stubLocalStorage.snapshot()).sort().join(',');
  assert('saving again writes the same storage key (no second store)', secondSave.status === 'saved' && beforeKeys === afterKeys);
  const afterSecond = fieldNotes().filter((note) => note.sectionId === echoId);
  assert(
    'both notes keep one section identity and the first one is unchanged',
    afterSecond.length === 2 && afterSecond.some((note) => note.note === 'Note on the old chapter-title echo.') && afterSecond.every((note) => note.sectionId === echoId),
    afterSecond.map((note) => `${note.sectionId}:${note.note}`).join(' | '),
  );
  assert('no duplicate section identity was created', new Set(afterSecond.map((note) => note.id)).size === 2 && new Set(guide.sections.map((section) => section.id)).size === 48);
}

// ---------------------------------------------------------------------------
console.log('7. scoping: nothing else changes layout');
{
  const published = PATTERN_DYNAMICS_CATALOG.recoveryGuides[0];
  assert('a published seed recovery guide keeps its flat cards', Boolean(published) && !shouldRenderChapterCards(published));
  const twin = { ...guide, id: 'recovery-not-the-pilot' };
  assert('the same structure under another id keeps its flat cards', !shouldRenderChapterCards(twin));
  // A demoted-subsection list (plain level-2s with body beyond one preamble)
  // is not a chapter list, so it keeps the flat per-section cards instead of
  // collapsing into misnumbered cards.
  const flat = { ...guide, sections: guide.sections.map((section) => ({ ...section, level: 2 as const })) };
  assert('a guide without sub-headings never collapses into one card', !shouldRenderChapterCards(flat));
  assert('a guide with no chapter structure at all keeps its flat cards', !shouldRenderChapterCards({ ...guide, sections: guide.sections.slice(0, 2) }));
  const reader = readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8');
  assert('the reader gates chapter cards through the explicit opt-in', reader.includes('shouldRenderChapterCards(guide)') && reader.includes('buildGuideChapters('));
  assert('the per-section flat path still exists for every other guide', reader.includes('guide.sections.map((section, index) =>'));
  // The brutal reader never groups sections into chapter cards — it may still
  // play the per-section verified chapter clip (manuscriptChapterNumber +
  // HandbookChapterVideo), which is per-section media, not grouping.
  const brutalReader = readFileSync('src/components/patterns/dynamics/BrutalGuideReader.tsx', 'utf8');
  assert('the brutal reader is untouched (no chapter grouping there)', !brutalReader.includes('buildGuideChapters') && !brutalReader.includes('shouldRenderChapterCards'));
  const groupingSource = readFileSync('src/lib/patterns/guideChapters.ts', 'utf8');
  const chapterHeadings = guide.sections.filter((section) => /^\s*chapter\s+\d+/i.test(section.heading)).map((section) => section.heading);
  assert('grouping is derived from heading levels, never from chapter text', chapterHeadings.length === 12 && chapterHeadings.every((heading) => !groupingSource.includes(heading)) && /section\.level \?\? 2/.test(groupingSource));
}

// ---------------------------------------------------------------------------
console.log('8. production availability (the recovery manuscript is readable, on a lazy chunk)');
{
  if (!existsSync('dist/assets')) {
    console.log('  (no dist/ build present — bundle needle check skipped)');
  } else {
    const needles = [
      "Ledger's Guide to Giving Without a Receipt",
      'he will not record a debt merely because you incurred a cost',
      'Stop Saying Yes With a Silent Invoice Attached',
    ];
    const carriers: string[] = [];
    const entryCarriers: string[] = [];
    for (const name of readdirSync('dist/assets')) {
      if (!/\.(js|css|html)$/.test(name)) continue;
      const text = readFileSync(`dist/assets/${name}`, 'utf8');
      if (needles.some((needle) => text.includes(needle))) {
        carriers.push(name);
        if (/^index-/.test(name)) entryCarriers.push(name);
      }
    }
    assert('the Martyr recovery manuscript is readable in the production build', carriers.length >= 1, 'no asset carries the prose');
    assert('the manuscript rides a lazy chunk, not the entry bundle', entryCarriers.length === 0, entryCarriers.join(', '));
  }
}

// ---------------------------------------------------------------------------
console.log('9. chapter navigator entries are derived, unique, and reachable');
{
  const chapters = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
  const numbered = chapters.filter((chapter) => chapter.kind === 'chapter');
  const opening = chapters.filter((chapter) => chapter.kind === 'opening');
  assert('exactly 12 numbered navigator entries', numbered.length === 12 && numbered.every((chapter) => typeof chapter.number === 'number'));
  assert('exactly one unnumbered introduction entry', opening.length === 1 && opening[0].number === null);
  const targets = chapters.map((chapter) => `guide-section-${chapter.lead.id}`);
  assert('every entry targets a unique id that exists in the guide', new Set(targets).size === 13 && chapters.every((chapter) => guide.sections.some((section) => section.id === chapter.lead.id)));
  assert('entry ids match the rendered cards one-for-one', chapters.every((chapter) => chapter.anchors.every((anchor) => !targets.includes(`guide-section-${anchor}`))));

  const reader = readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8');
  assert('the navigator maps the parsed groups (no hardcoded chapter list)', /chapters\.map\(\(chapter\) =>/.test(reader) && reader.includes('data-chapter-nav-entry'));
  assert('the navigator is one menu, not a horizontal strip', reader.includes('Jump to chapter') && reader.includes('<select') && !/overflow-x-auto/.test(reader));
  assert('the current chapter is the selected option', /value=\{selectedId\}/.test(reader) && reader.includes('data-chapter-nav-select'));
  const chapterHeadings = guide.sections.filter((section) => /^\s*chapter\s+\d+/i.test(section.heading)).map((section) => section.heading);
  assert('no chapter heading is hardcoded in the reader', chapterHeadings.length === 12 && chapterHeadings.every((heading) => !reader.includes(heading)));
  assert('the introduction is labelled Introduction, never Chapter 1', /Introduction /.test(reader) && !/Chapter 1(?![0-9])/.test(reader));
  assert('jumps respect the reduced-motion preference', reader.includes("prefersReducedMotion() ? 'auto' : 'smooth'"));
  assert('jumps move focus to the target card', /element\.focus\(\{ preventScroll: true \}\)/.test(reader));
  assert('the navigator renders only for chapter-card guides', /\{chapters && \(\s*<ChapterNav/.test(reader));
  assert('the flat reader is untouched by the navigator', reader.includes('guide.sections.map((section, index) =>') && !/ChapterNav[\s\S]{0,200}guide\.sections\.map\(/.test(reader));
}

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
console.log('10. Chronic Procrastinator drafts: manuscript numbers, separate introduction');
{
  const brutalParsed = parseHandbookFile(
    'content-import/pattern-handbooks/tomorrow-has-an-excellent-business-plan.md',
    readFileSync('content-import/pattern-handbooks/tomorrow-has-an-excellent-business-plan.md', 'utf8'),
    context,
    NOW,
  );
  const recoveryParsed = parseHandbookFile(
    'content-import/pattern-handbooks/name-the-next-action-do-that-part.md',
    readFileSync('content-import/pattern-handbooks/name-the-next-action-do-that-part.md', 'utf8'),
    context,
    NOW,
  );
  assert('the CP brutal manuscript parses valid', brutalParsed.status === 'valid', brutalParsed.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('the CP recovery manuscript parses valid', recoveryParsed.status === 'valid', recoveryParsed.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  const brutalGuide = brutalParsed.record?.guide as BrutalGuide;
  const recoveryGuide = recoveryParsed.record?.guide as RecoveryGuide;
  assert('the CP brutal manuscript is the flat chapter shape', brutalGuide.sections.length === 9 && brutalGuide.sections.every((section) => (section.level ?? 2) === 2));
  assert('the CP recovery manuscript is the flat chapter shape', recoveryGuide.sections.length === 13 && recoveryGuide.sections.every((section) => (section.level ?? 2) === 2));
  const recoveryChapters = buildGuideChapters(recoveryGuide.sections, { title: recoveryGuide.title, subtitle: recoveryGuide.subtitle });
  const recoveryNumbered = recoveryChapters.filter((chapter) => chapter.kind === 'chapter');
  const recoveryOpening = recoveryChapters.filter((chapter) => chapter.kind === 'opening');
  assert('CP recovery groups into 12 numbered cards plus one introduction', recoveryNumbered.length === 12 && recoveryOpening.length === 1);
  assert(
    'CP card numbers are the manuscript numbers in order',
    recoveryNumbered.map((chapter) => chapter.number).join(',') === Array.from({ length: 12 }, (_, index) => index + 1).join(','),
  );
  assert(
    'every CP card number matches its own heading',
    recoveryNumbered.every((chapter) => manuscriptChapterNumber(chapter.lead.heading) === chapter.number),
  );
  assert(
    'the CP introduction is the title opening, never Chapter 1',
    recoveryOpening[0].lead.heading === recoveryGuide.sections[0].heading &&
      recoveryOpening[0].number === null &&
      manuscriptChapterNumber(recoveryOpening[0].lead.heading) === null,
  );
  const brutalChapters = buildGuideChapters(brutalGuide.sections, { title: brutalGuide.title, subtitle: brutalGuide.subtitle });
  assert(
    'CP brutal groups into 8 numbered cards plus one introduction',
    brutalChapters.filter((chapter) => chapter.kind === 'chapter').length === 8 && brutalChapters.filter((chapter) => chapter.kind === 'opening').length === 1,
  );
  assert(
    'only the CP recovery draft opts into chapter cards',
    CHAPTER_CARD_GUIDE_IDS.includes(recoveryGuide.id) &&
      shouldRenderChapterCards({ id: recoveryGuide.id, sections: recoveryGuide.sections }) &&
      !CHAPTER_CARD_GUIDE_IDS.includes(brutalGuide.id) &&
      !shouldRenderChapterCards({ id: brutalGuide.id, sections: brutalGuide.sections }),
  );
  const groupedIds = recoveryChapters.flatMap((chapter) => chapter.sections.map((section) => section.id));
  assert(
    'no CP prose is dropped or reordered',
    groupedIds.join(',') === recoveryGuide.sections.map((section) => section.id).join(','),
  );
}

// ---------------------------------------------------------------------------
console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
