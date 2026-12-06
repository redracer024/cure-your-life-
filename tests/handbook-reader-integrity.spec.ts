import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openSectionDestination } from './helpers/nav';

/**
 * CORPUS READER SMOKE — one sample per manuscript format family, not 152 books.
 *
 * The corpus audit (`scripts/audit-handbook-reader-integrity.ts`) proves the
 * MODEL for every shelved handbook. This proves the RENDERER on the families
 * the corpus actually contains, so it can catch what a model cannot: a chapter
 * whose pages come out blank, an integrity/overflow diagnostic, a contents list
 * that disagrees with the model, or a reader that turns past the last page.
 *
 * Every sample is opened the way a reader opens it: Library shelf → search →
 * the book's own card. No fixture mounts the reader directly.
 */

interface AuditChapter {
  key: string;
  title: string;
  words: number;
}

interface AuditHandbook {
  guideId: string;
  title: string;
  families: string[];
  chapters: AuditChapter[];
}

const AUDIT = JSON.parse(readFileSync('docs/handbook-reader-integrity.json', 'utf8')) as {
  handbooks: AuditHandbook[];
};

/**
 * Chosen from the audit's own format families, mechanically: the chapter-arabic
 * book with appendix + closing matter, the 19-chapter book with field notes, a
 * recovery pair book, the Martyr's chapter-card grouping, the two manuscripts
 * that number their chapters in words and in `1.` headings, and a published
 * seed fixture. Between them they cover every parser shape in the corpus.
 *
 * Two more were added for the shapes that had only model coverage:
 *
 *  - `brutal-martyr-ledger` is the corpus's LONGEST book by words (4,367) and
 *    its only REVISED edition: two manuscripts claim the guide id, the app
 *    serves the approved second edition (18 chapters), and the superseded first
 *    edition has 16. Opening it proves the shelf serves one edition and that the
 *    reader shows all 18 chapters of the served one — not 16.
 *  - `brutal-chronic-liar-echo` is the other 19-chapter book, so the "longest"
 *    shape is not proven by a single manuscript.
 */
const SAMPLES: { guideId: string; search: string; card: RegExp; families: string }[] = [
  {
    guideId: 'brutal-stonewaller-house-with-no-door',
    search: 'stonewaller',
    card: /the house with no door/i,
    families: 'chapter-arabic, introduction, appendix, closing matter, subsections',
  },
  {
    guideId: 'brutal-people-pleaser-waffles',
    search: 'waffles',
    card: /sure, whatever you want/i,
    families: 'chapter-arabic, 19 chapters, field notes',
  },
  {
    guideId: 'recovery-stonewaller-door-a-pause-a-way-back',
    search: 'a door, a pause',
    card: /a door, a pause, a way back/i,
    families: 'chapter-arabic, closing matter, recovery pair',
  },
  {
    guideId: 'recovery-martyr-giving-without-a-receipt',
    search: 'ledger',
    card: /giving without a receipt/i,
    families: 'chapter cards (grouped subsections)',
  },
  {
    guideId: 'recovery-deflector-answer-decline',
    search: 'decline',
    card: /answer, decline, or name what you don/i,
    families: 'chapter-word-numeral, unnumbered level-2',
  },
  {
    guideId: 'recovery-invisible-one-claude',
    search: 'little space',
    card: /taking up a little space/i,
    families: 'numbered headings (1. …), closing matter',
  },
  {
    guideId: 'brutal-avoider',
    search: 'disappear politely',
    card: /how to disappear politely/i,
    families: 'seed fixture (published, no level-2 sections)',
  },
  {
    guideId: 'brutal-martyr-ledger',
    search: 'martyrdom',
    card: /the complete moron's handbook to behavioral martyrdom/i,
    families: 'revised edition (18 chapters served, first edition 16 withheld), longest by words',
  },
  {
    guideId: 'brutal-chronic-liar-echo',
    search: 'version you told',
    card: /the version you told last time/i,
    families: 'chapter-arabic, 19 chapters, closing matter, field notes',
  },
];

const viewSwitch = (page: Page) => page.getByRole('radiogroup', { name: 'Handbook view' });
const bookRadio = (page: Page) => viewSwitch(page).getByRole('radio', { name: /Book view/ });
const pagesNav = (page: Page) => page.getByRole('navigation', { name: 'Pages' });
const contents = (page: Page) => page.getByRole('navigation', { name: 'Chapters' });
const bookChapter = (page: Page) =>
  page.evaluate(() => (document.querySelector('[data-pages]')?.getAttribute('data-chapter') ?? null));

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function openFromShelf(page: Page, search: string, card: RegExp) {
  await openSectionDestination(page, 'Library');
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill(search);
  await page.getByRole('button', { name: card }).first().click();
  await expect(viewSwitch(page)).toBeVisible({ timeout: 20_000 });
  if ((await bookRadio(page).getAttribute('aria-checked')) !== 'true') await bookRadio(page).click();
  const gate = page.getByRole('button', { name: 'Got it — show the satire' });
  if (await gate.isVisible().catch(() => false)) await gate.click();
  await expect(page.locator('[data-pages]')).toBeVisible({ timeout: 20_000 });
}

/** Text the book actually prints on the open chapter, ignoring apparatus. */
async function printedText(page: Page): Promise<string> {
  return (await page.locator('[data-pages]').innerText()).replace(/\s+/g, ' ').trim();
}

async function expectNoDiagnostics(page: Page) {
  await expect(page.getByText(/Text integrity:/)).toHaveCount(0);
  await expect(page.getByText(/Pagination overflow:/)).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
});

test('every sampled format family reads through, first chapter to last', async ({ page }) => {
  for (const sample of SAMPLES) {
    const handbook = AUDIT.handbooks.find((candidate) => candidate.guideId === sample.guideId);
    expect(handbook, `${sample.guideId} is in the audited corpus`).toBeTruthy();
    if (!handbook) continue;
    const chapters = handbook.chapters;

    await test.step(`${sample.guideId} — ${sample.families}`, async () => {
      await openFromShelf(page, sample.search, sample.card);
      await expectNoDiagnostics(page);

      // The contents spine is the reader's own view of the model: same cards,
      // same order, same keys. A disagreement is the model/renderer split. The
      // spine carries two lists (the compact rail and the full contents), both
      // keyed the same way, so this reads the rail: `nav > ol`.
      await expect(contents(page)).toBeVisible();
      const items = page.locator('nav[aria-label="Chapters"] > ol > li > button[data-chapter-key]');
      await expect(items).toHaveCount(chapters.length);
      const domKeys = await items.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-chapter-key')));
      expect(domKeys, `${sample.guideId}: contents order matches the model`).toEqual(chapters.map((chapter) => chapter.key));

      // First, middle and last: the chapter that opens the book, one that has to
      // be navigated to, and the chapter the reader ends on.
      const targets = [0, Math.floor(chapters.length / 2), chapters.length - 1];
      for (const index of targets) {
        const chapter = chapters[index];
        await items.nth(index).click();
        await expect.poll(() => bookChapter(page), { timeout: 10_000 }).toBe(chapter.key);
        await expectNoDiagnostics(page);

        const text = await printedText(page);
        // The page must carry the chapter's own prose, not a heading and a blank
        // leaf. Threshold scaled from the audited word count.
        const required = Math.min(200, Math.max(30, chapter.words * 2));
        expect(text.length, `${sample.guideId}/${chapter.key}: the page prints the chapter's text`).toBeGreaterThan(required);
      }

      // Page turning works, and it never leaves the book: standing on the last
      // chapter, the turner runs out instead of opening a phantom chapter.
      const next = pagesNav(page).locator('button').last();
      const previous = pagesNav(page).locator('button').first();
      await items.last().click();
      await expect.poll(() => bookChapter(page), { timeout: 10_000 }).toBe(chapters[chapters.length - 1].key);
      for (let turns = 0; turns < 30; turns += 1) {
        if (await next.isDisabled()) break;
        await next.click();
      }
      await expect(next, `${sample.guideId}: the book ends at its last chapter`).toBeDisabled();
      await expect.poll(() => bookChapter(page)).toBe(chapters[chapters.length - 1].key);
      // Turning back is the mirror rule: the same chapter's previous page, or
      // the chapter immediately before it — never a third chapter.
      if (!(await previous.isDisabled())) {
        await previous.click();
        const allowed = [chapters[chapters.length - 1].key, chapters[chapters.length - 2]?.key].filter(Boolean);
        // The reader unmounts the pages for a beat while it repaginates the
        // chapter it lands on, so poll instead of reading once.
        await expect
          .poll(async () => allowed.includes((await bookChapter(page)) ?? ''), {
            timeout: 10_000,
            message: `${sample.guideId}: the previous turn lands on this chapter or the one before it`,
          })
          .toBe(true);
      }
      await expectNoDiagnostics(page);
    });

    // Back to the shelf: the crux is that one book never leaves the reader
    // stranded in another.
    await page.getByRole('button', { name: /Back to the Handbook Library/ }).click();
    await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible({ timeout: 20_000 });
  }
});
