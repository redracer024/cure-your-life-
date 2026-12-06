import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSectionDestination, sectionDestination } from './helpers/nav';

/**
 * One handbook, one reader — from the Handbook Library and from a pattern tab.
 *
 * Both entry paths offer the same Book view · Continuous view switch, open on
 * the same default (Book on desktop, Continuous on phones), remember an
 * explicit choice, carry the chapter across a switch, and return to the real
 * entry point (the shelf with its search intact, or the originating Satire
 * tab). A verified R2 chapter clip plays in both presentations, and a chapter
 * past the uploads names its missing clip while keeping its text.
 *
 * LAST but not least: the manuscript's own prose survives both presentations.
 * The final test reads the imported Markdown straight off disk and proves every
 * word of every paragraph is on screen in Book view and in Continuous view, so
 * a pagination or prose-splitting change can never quietly drop a chapter.
 */

test.setTimeout(240_000);

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function openShelf(page: Page) {
  await openSectionDestination(page, 'Library');
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible({ timeout: 20_000 });
}

/**
 * A satire book is gated in BOTH presentations: the paged book asks before it
 * shows the manuscript, exactly like the continuous reader. The library is not
 * a shorter path past the notice, so every helper that lands in Book view
 * acknowledges it the way a reader would.
 */
async function acknowledgeSatireInBookView(page: Page) {
  if ((await bookRadio(page).getAttribute('aria-checked')) !== 'true') return;
  const gate = page.getByRole('button', { name: 'Got it — show the satire' });
  if (await gate.isVisible().catch(() => false)) await gate.click();
}

async function openFromShelf(page: Page, search: string, card: RegExp) {
  await openShelf(page);
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill(search);
  await page.getByRole('button', { name: card }).first().click();
  await expect(viewSwitch(page)).toBeVisible({ timeout: 20_000 });
  await acknowledgeSatireInBookView(page);
}

async function openStonewallerFromPattern(page: Page) {
  await (await sectionDestination(page, 'Dynamics')).click();
  await page.getByRole('button', { name: /Browse all patterns/ }).first().click();
  await page.getByPlaceholder(/title, alias, family/i).fill('Stonewaller');
  await page.getByRole('button', { name: /Stonewaller/ }).first().click();
  await expect(page.getByRole('heading', { name: /Stonewaller/ }).first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /The House With No Door/ }).first().click();
  await expect(viewSwitch(page)).toBeVisible({ timeout: 20_000 });
  await acknowledgeSatireInBookView(page);
}

const viewSwitch = (page: Page) => page.getByRole('radiogroup', { name: 'Handbook view' });
const bookRadio = (page: Page) => viewSwitch(page).getByRole('radio', { name: /Book view/ });
const continuousRadio = (page: Page) => viewSwitch(page).getByRole('radio', { name: /Continuous view/ });
const landing = (page: Page) => page.locator('[data-handbook-landing]');
/** The paged reader's open chapter key (its lead section id). */
const bookChapterKey = (page: Page) =>
  page.evaluate(() => document.querySelector('[data-pages]')?.getAttribute('data-chapter') ?? null);

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

test('library entry: desktop opens Book view, turns a page, and keeps the chapter across a switch', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFromShelf(page, 'stonewaller', /the house with no door/i);

  await expect(bookRadio(page)).toHaveAttribute('aria-checked', 'true');
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'false');
  const opening = await bookChapterKey(page);
  expect(opening).toBeTruthy();

  // Move into Chapter 1 in the book itself.
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
  await expect.poll(() => bookChapterKey(page)).not.toBe(opening);
  const chapter = await bookChapterKey(page);
  expect(chapter).toBeTruthy();

  // Turn one page inside that chapter.
  await page.getByRole('navigation', { name: 'Pages' }).getByRole('button', { name: /Next page/i }).click();
  await expect.poll(() => bookChapterKey(page)).toBe(chapter);

  // Continuous view opens on that chapter, not at the top of the book.
  await continuousRadio(page).click();
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'true');
  await expect(landing(page)).toContainText(/Continuous view/);
  // The carried chapter's own section is at the top of the reading column, not
  // the front of the book. (The reader scrolls a nested container, so measure
  // the section's viewport position.)
  // The landing scroll is smooth, so poll rather than measuring mid-flight.
  await expect
    .poll(
      async () =>
        page.evaluate((lead) => {
          const element = document.getElementById(`guide-section-${lead}`);
          return element ? Math.round(element.getBoundingClientRect().top) : Number.POSITIVE_INFINITY;
        }, chapter),
      { timeout: 8_000, message: 'continuous view lands on the chapter carried from the book' },
    )
    .toBeLessThan(400);

  // Back to the book: same chapter, same page-of-record.
  await bookRadio(page).click();
  await expect(bookRadio(page)).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => bookChapterKey(page)).toBe(chapter);
});

test('an explicit view choice is remembered on the next open and after reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFromShelf(page, 'stonewaller', /the house with no door/i);
  await continuousRadio(page).click();
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  await expect(viewSwitch(page)).toBeVisible({ timeout: 20_000 });
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'true');

  // Leaving and opening another book keeps the choice.
  await page.getByRole('button', { name: /Back to the Handbook Library/ }).click();
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill('disappear');
  await page.getByRole('button', { name: /how to disappear politely/i }).first().click();
  await expect(viewSwitch(page)).toBeVisible({ timeout: 20_000 });
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'true');
});

test('library entry: Back returns to the shelf with the search that opened the book', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFromShelf(page, 'stonewaller', /the house with no door/i);
  await page.getByRole('button', { name: /Back to the Handbook Library/ }).click();
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search handbooks' })).toHaveValue('stonewaller');
  await expect(page.getByRole('heading', { name: 'stonewaller' })).toBeVisible();
});

test('phone entry: no saved preference opens Continuous view, and Book view stays available', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openFromShelf(page, 'stonewaller', /the house with no door/i);
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'true');
  await expect(bookRadio(page)).toHaveAttribute('aria-checked', 'false');
  await bookRadio(page).click();
  await expect(bookRadio(page)).toHaveAttribute('aria-checked', 'true');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'the switch does not push the phone layout sideways').toBeLessThanOrEqual(1);
});

test('phone: nothing fixed covers the chapter text or the legal footer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openFromShelf(page, 'stonewaller', /the house with no door/i);
  await expect(continuousRadio(page)).toHaveAttribute('aria-checked', 'true');
  // The satire's first-exposure gate is part of the reader, not a modal over it.
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();

  // The closing text of the last chapter and the legal footer must both be
  // reachable and hit-testable on a phone — no fixed bar over them.
  const hitTest = (handle) =>
    handle.evaluate((element) => {
      element.scrollIntoView({ block: 'center', behavior: 'auto' });
      const rect = element.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return 'offscreen';
      const x = Math.max(1, Math.min(window.innerWidth - 1, rect.left + rect.width / 2));
      const y = Math.max(1, Math.min(window.innerHeight - 1, rect.top + Math.min(rect.height / 2, 24)));
      const hit = document.elementFromPoint(x, y);
      if (!hit) return 'nothing at point';
      return hit === element || element.contains(hit) ? null : `${hit.tagName}.${hit.className?.toString?.().slice(0, 60)}`;
    });

  const lastSection = page.locator('section[id^="guide-section-"]').last();
  const closingText = lastSection.locator('p, li, td').last();
  await closingText.scrollIntoViewIfNeeded();
  expect(await hitTest(closingText), 'the last chapter text is not covered').toBeNull();

  const legal = page.getByText('Educational reflection only. Not medical advice.').first();
  await legal.scrollIntoViewIfNeeded();
  expect(await hitTest(legal), 'the legal footer is not covered').toBeNull();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('pattern entry: same switch, chapter survives it, Back returns to the Satire tab', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStonewallerFromPattern(page);

  await expect(bookRadio(page)).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
  const chapter = await bookChapterKey(page);
  expect(chapter).toBeTruthy();

  await continuousRadio(page).click();
  await expect(landing(page)).toContainText(/Continuous view/);
  await bookRadio(page).click();
  await expect.poll(() => bookChapterKey(page)).toBe(chapter);

  await page.getByRole('button', { name: /Back to/ }).first().click();
  await expect(page.getByRole('tab', { name: 'Satire' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: /The House With No Door/ }).first()).toBeVisible();
});

test('a verified chapter clip plays in Book view and Continuous view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFromShelf(page, 'stonewaller', /the house with no door/i);

  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
  const bookVideo = page.locator('video[src*="stonewaller/stonewaller-b01.mp4"]').first();
  await expect(bookVideo).toHaveCount(1, { timeout: 20_000 });
  await expect(bookVideo).toHaveAttribute('preload', 'none');
  await bookVideo.evaluate((video: HTMLVideoElement) => video.play());
  await expect
    .poll(() => bookVideo.evaluate((video: HTMLVideoElement) => video.currentTime), { timeout: 25_000 })
    .toBeGreaterThan(0.5);
  expect(await bookVideo.evaluate((video: HTMLVideoElement) => video.duration)).toBeGreaterThan(1);

  // Switching views stops the book's soundtrack, and the same clip is offered.
  await continuousRadio(page).click();
  await expect.poll(() => bookVideo.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
  await page.locator('select[data-brutal-chapter-jump]').selectOption({ index: 1 });
  await expect(page.locator('video[src*="stonewaller/stonewaller-b01.mp4"]').first()).toHaveCount(1, { timeout: 20_000 });
});

test('a chapter past the uploads names its missing clip and keeps its text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Controller recovery has 12 manuscript chapters and clips for 1–6 only.
  await openFromShelf(page, 'permit', /your preference is not a permit/i);
  await continuousRadio(page).click();
  await expect(page.locator('h1')).toContainText(/Your Preference Is Not a Permit/i);

  // This manuscript renders as flat section cards, so the reader reaches
  // Chapter 7 by its own section heading.
  const chapterHeading = page.getByRole('heading', { name: /^Chapter 7\b/ }).first();
  await expect(chapterHeading).toHaveCount(1);
  await chapterHeading.scrollIntoViewIfNeeded();
  const chapterSeven = chapterHeading.locator('xpath=ancestor::section[1]');
  await expect(chapterSeven.getByText(/No chapter video has been recorded for this chapter yet\./)).toBeVisible();
  // The written chapter is still readable beside the missing-clip note.
  await expect(chapterSeven.getByText(/The written text for this chapter has not been added yet\./)).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// Content integrity: the manuscript on disk is the manuscript on screen
// ---------------------------------------------------------------------------
// A paginated reader re-flowed into leaves is exactly where prose goes missing:
// a split at the wrong seam, a chapter whose leaves never mount, a block the
// pager decides is "apparatus" and skips. Counting words against the imported
// Markdown catches all three without pinning the layout, so the check survives
// future typographic work. Every paragraph word of the source must appear at
// least as often in the rendered text — extra words (running heads, folios,
// margin notes) are furniture and cannot hide a loss.

const HANDBOOK_DIR = join(process.cwd(), 'content-import/pattern-handbooks');

function bodyOf(file: string): string {
  const raw = readFileSync(join(HANDBOOK_DIR, file), 'utf8');
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

function wordCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const word of text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

/** The manuscript's prose as authored: headings are navigation, the epistemic
 *  voice markers are format metadata and are never printed. */
function manuscriptProse(file: string): Map<string, number> {
  return wordCounts(bodyOf(file).replace(/^#{1,6} .*$/gm, '').replace(/\[epistemic:[^\]]*\]/g, ' '));
}

function chapterHeadings(file: string): number {
  return (bodyOf(file).match(/^## /gm) ?? []).length;
}

/** Words the source uses more often than the reader draws them. */
function missingWords(source: Map<string, number>, drawn: Map<string, number>): string[] {
  const missing: string[] = [];
  for (const [word, needed] of source) {
    const shown = drawn.get(word) ?? 0;
    if (shown < needed) missing.push(`${word} ${shown}/${needed}`);
  }
  return missing;
}

/** Prose elements' own text, one per element and newline-separated.
 *
 *  Reading a whole leaf's textContent would glue the page furniture to the
 *  manuscript — a running head reading "Draft" followed by "Pull the pin."
 *  becomes the word "DraftPull" — and each glue point would look like a lost
 *  word. Setting each prose element apart keeps the comparison honest without
 *  pinning any class inside the text. */
async function proseWords(page: Page, root: string): Promise<Map<string, number>> {
  const pieces = await page.locator(root).evaluateAll((roots) =>
    roots.flatMap((node) =>
      Array.from(node.querySelectorAll('p, li, td, th, h1, h2, h3, h4, blockquote, figcaption')).map((element) =>
        element.textContent ?? '',
      ),
    ),
  );
  return wordCounts(pieces.join('\n'));
}

/** The spine's chapters, in order and once each. The rail and the contents
 *  panel both list a chapter, so the raw nodes are deduped by key. */
async function chapterKeys(page: Page): Promise<string[]> {
  return page
    .getByRole('navigation', { name: 'Chapters' })
    .locator('[data-chapter-key]')
    .evaluateAll((nodes) =>
      Array.from(new Set(nodes.map((node) => node.getAttribute('data-chapter-key') ?? ''))).filter(Boolean),
    );
}

/** Every leaf of every chapter — the paged reader mounts one chapter at a time,
 *  so the whole book is collected chapter by chapter from the spine. */
async function drawnInBook(page: Page, keys: string[]): Promise<Map<string, number>> {
  const spine = page.getByRole('navigation', { name: 'Chapters' });
  const drawn = new Map<string, number>();
  for (const key of keys) {
    await spine.locator(`[data-chapter-key="${key}"]`).first().click();
    await expect.poll(() => page.locator('[data-pages]').getAttribute('data-chapter')).toBe(key);
    for (const [word, count] of await proseWords(page, '.sat-book__page')) {
      drawn.set(word, (drawn.get(word) ?? 0) + count);
    }
  }
  return drawn;
}

const manuscripts = [
  { file: 'the-house-with-no-door.md', search: 'stonewaller', card: /the house with no door/i },
  { file: 'the-human-hand-grenade.md', search: 'grenade', card: /the human hand grenade/i },
];

for (const manuscript of manuscripts) {
  test(`every word of ${manuscript.file} is on screen in Book view and Continuous view`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openFromShelf(page, manuscript.search, manuscript.card);

    const source = manuscriptProse(manuscript.file);
    const chapters = chapterHeadings(manuscript.file);
    expect(source.size, 'the manuscript on disk has prose to check').toBeGreaterThan(50);

    // Book view: every chapter, every leaf.
    await expect(bookRadio(page)).toHaveAttribute('aria-checked', 'true');
    const keys = await chapterKeys(page);
    // Every `## ` chapter is a chapter of the book (the spine also carries the
    // front matter, whose prose has to be printed just the same).
    expect(keys.length, 'every manuscript chapter is in the spine').toBeGreaterThanOrEqual(chapters);
    expect(missingWords(source, await drawnInBook(page, keys)), 'Book view prints every word of every paragraph').toEqual([]);

    // Continuous view: the same manuscript, one column.
    await continuousRadio(page).click();
    await expect(page.locator('[data-handbook-landing]')).toContainText(/Continuous view/);
    // Every manuscript chapter is a section of the column (the edition's own
    // apparatus adds sections of its own, so this is a floor, not a count).
    expect(
      await page.locator('section[id^="guide-section-"]').count(),
      'every manuscript chapter is a section of the continuous column',
    ).toBeGreaterThanOrEqual(chapters);
    const continuous = await proseWords(page, '.lib-room');
    expect(missingWords(source, continuous), 'Continuous view prints every word of every paragraph').toEqual([]);
  });
}
