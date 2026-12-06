/**
 * Production-build visibility — the requested behavior, proven in `dist/`.
 *
 * SUPERSEDES the old "draft prose is development-only" regression test. In a
 * production build a reader must be able to:
 *
 *   1. shelve and open an unpublished handbook from the normal Handbook
 *      Library, with its real editorial stage (Needs review / Draft) and its
 *      "not published" status stated separately;
 *   2. open an UNPUBLISHED pattern from the normal Pattern Dynamics library and
 *      reach that pattern's own draft Satire and Recovery manuscripts;
 *   3. play an actually uploaded chapter clip in Book view and in Continuous
 *      view, with the chapter preserved across the switch;
 *   4. see a sparse page state its limits honestly;
 *   5. read a partial-content chapter (text present, clip genuinely absent)
 *      without the text being withheld.
 *
 * Private editorial material (reviewer identity, review notes, history) must
 * still never ship; the bundle half of that check lives in
 * tests/pattern-library-reconciliation.ts, which the build gate runs.
 */
import { test, expect, type Page } from '@playwright/test';
import { openDestination } from './helpers/nav';

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function goLibrary(page: Page) {
  await openDestination(page, 'Library', 'Handbook Library');
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible();
}

async function goDynamics(page: Page) {
  await openDestination(page, 'Dynamics', 'Pattern Dynamics');
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
}

/** Browse All → filter by title → open the card. */
async function openPatternFromBrowse(page: Page, title: string) {
  await goDynamics(page);
  await page.getByRole('button', { name: 'Browse all patterns' }).first().click();
  await expect(page.getByRole('heading', { name: 'All patterns' })).toBeVisible();
  await page.getByPlaceholder(/title, alias, family/).fill(title);
  const card = page.getByRole('button', { name: new RegExp(title) }).first();
  await expect(card).toBeVisible();
  await card.click();
  await expect(page.getByRole('heading', { name: title }).first()).toBeVisible();
}

const handbookSwitch = (page: Page) => page.getByRole('radiogroup', { name: 'Handbook view' });

/**
 * A satire book is gated in both presentations, including the Handbook
 * Library's paged book. Acknowledging it is part of opening the book, exactly
 * as on the pattern page.
 */
async function acknowledgeSatireIfGated(page: Page) {
  const gate = page.getByRole('button', { name: 'Got it — show the satire' });
  // The library reader resolves its catalog asynchronously: for a moment after
  // the click it is neither gated nor book, so a bare visibility check reads
  // "no gate" and leaves the manuscript behind the disclaimer.
  await expect(gate.or(handbookSwitch(page)).first()).toBeVisible({ timeout: 20_000 });
  if (await gate.isVisible().catch(() => false)) {
    await gate.click();
    await expect(gate).toBeHidden();
  }
}

/**
 * Opens a pattern's Satire manuscript for reading. The first-exposure satire
 * notice is a reading gate, not a visibility gate: acknowledging it reveals the
 * sections, and a draft is never hidden behind it.
 */
async function openSatireReader(page: Page, pattern: string, guideTitle: RegExp) {
  await openPatternFromBrowse(page, pattern);
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: guideTitle }).first().click();
  await expect(handbookSwitch(page)).toBeVisible();
  const notice = page.getByRole('button', { name: 'Got it — show the satire' });
  if (await notice.isVisible().catch(() => false)) await notice.click();
}

/** Opens a pattern's Recovery manuscript, which has no satire notice. */
async function openRecoveryReader(page: Page, pattern: string, guideTitle: RegExp) {
  await openPatternFromBrowse(page, pattern);
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await page.getByRole('button', { name: guideTitle }).first().click();
  await expect(handbookSwitch(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

// ---------------------------------------------------------------------------
// 1. The Handbook Library shelves every manuscript in production
// ---------------------------------------------------------------------------
test('the Handbook Library shelves unpublished manuscripts with honest stage labels in production', async ({ page }) => {
  await goLibrary(page);

  // The shelf states its own coverage: every imported manuscript is readable,
  // and badges — not gates — carry the editorial stage.
  await expect(page.getByText(/148 unpublished manuscripts shelved and readable/i)).toBeVisible();

  await page.getByPlaceholder(/Search titles, patterns/).fill('Controller');
  const satireCard = page.locator('.lib-card').filter({ hasText: 'My Way or the Lonely Way' });
  const recoveryCard = page.locator('.lib-card').filter({ hasText: 'Your Preference Is Not a Permit' });
  await expect(satireCard).toContainText('Needs review');
  await expect(recoveryCard).toContainText('Needs review');

  // Opening the book keeps the status on the masthead: approval is separate
  // from readability, and the reader is told both.
  await satireCard.click();
  await acknowledgeSatireIfGated(page);
  // The masthead keeps BOTH facts: the editorial stage and the publication
  // status, stated separately from "this is readable right now".
  await expect(page.getByText(/Needs review · editorial review required · not published/i).first()).toBeVisible({ timeout: 20_000 });

  // …and the prose itself is there to read: the manuscript's own Chapter 1,
  // not a placeholder or a coverage notice.
  await page.getByRole('button', { name: /Chapter 1: Convert Preference Into Policy/ }).click();
  // The chapter opens on its own leaf — heading, its motion plate, register —
  // and the manuscript's first text leaf is the next sheet. The clip is ON the
  // opening the reader lands on, not one turn ahead of it.
  const sheetNow = page.locator('[data-sheet][data-active="true"]');
  await expect(sheetNow).toContainText('Convert Preference Into Policy');
  await expect(sheetNow.locator('[data-chapter-media-slot]')).toHaveCount(1);
  await page.locator('button.sat-book__turn-btn').last().click();
  // The next spread carries the chapter's own prose to its end — not a
  // placeholder page and not a coverage notice.
  await expect(sheetNow).toContainText(/End of Chapter 1\./);
});

// ---------------------------------------------------------------------------
// 1b. Every handbook carries the chapter-video slot, clipped or not
// ---------------------------------------------------------------------------
test('every numbered chapter prints its motion plate, with the player where a clip is recorded and the gap named where it is not', async ({ page }) => {
  await goLibrary(page);
  await page.getByPlaceholder(/Search titles, patterns/).fill('Keeping Score');
  const book = page.locator('.lib-card').filter({ hasText: 'Keeping Score' }).first();
  await book.click();
  await acknowledgeSatireIfGated(page);

  // Chapter after chapter, not only the one it opened on: the plate is printed
  // on the opening leaf of every NUMBERED chapter. The Agnes batch uploaded
  // chapters 1–7 of this manuscript, so both halves of the contract are visible
  // in one book — a real player where a clip is recorded, and the honest
  // sentence where one is not yet, never an empty frame.
  // The chapter rail labels numbered chapters "Chapter N: …"; front matter
  // carries its own label instead. Every numbered chapter must print a plate.
  const numbered = page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /^Chapter \d+/ });
  const cards = await numbered.count();
  expect(cards).toBeGreaterThan(1);

  let withClip = 0;
  let namedGap = 0;
  for (let index = 0; index < cards; index += 1) {
    // The accessible name is the chapter label ("Chapter 4: …"); the button's
    // inner text is the numeral alone. The status line counts CARDS (front
    // matter is one), so the title — not the number — is what proves the reader
    // landed on the chapter that was clicked.
    const label = (await numbered.nth(index).getAttribute('aria-label')) ?? '';
    const title = /^Chapter \d+:\s*(.+)$/.exec(label)?.[1] ?? '';
    await numbered.nth(index).click();
    // Wait for the reader to actually stand on that chapter before reading its
    // plate; a bare click plus a locator count races the re-render.
    await expect.poll(() => page.getByRole('status').innerText()).toContain(title.slice(0, 24));
    const slotState = () =>
      page.locator('[data-chapter-media-slot]').first().evaluate((slot) => {
        if (slot.querySelector('video[src$=".mp4"]')) return 'clip';
        return /No chapter video has been recorded for this chapter yet\./.test(slot.textContent ?? '') ? 'gap' : 'none';
      });
    await expect.poll(slotState, { timeout: 15_000 }).not.toBe('none');
    if ((await slotState()) === 'clip') withClip += 1;
    else namedGap += 1;
  }
  // Chapters 1–7 of this manuscript were uploaded; chapter 8 has no clip yet.
  expect(withClip).toBeGreaterThan(0);
  expect(namedGap).toBeGreaterThan(0);

  // The continuous column prints the same plate for the same chapters.
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  await expect(page.locator('[data-handbook-landing]')).toContainText(/Continuous view/);
  await expect(page.locator('[data-chapter-media="present"] video').first()).toHaveAttribute('src', /\.mp4$/, { timeout: 20_000 });
  await expect(page.getByText(/No chapter video has been recorded for this chapter yet\./).first()).toBeVisible({ timeout: 20_000 });
});

// ---------------------------------------------------------------------------
// 2. An unpublished pattern opens from the normal library, with both manuscripts
// ---------------------------------------------------------------------------
test('an unpublished pattern opens from the normal library and reaches its own draft Satire and Recovery manuscripts', async ({ page }) => {
  await openPatternFromBrowse(page, 'The Martyr');

  // Pattern status is stated, and never conflated with readability.
  await expect(page.getByText(/Draft pattern · editorial review required/)).toBeVisible();

  // Satire: the pattern's OWN imported satire manuscript.
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByText("The Complete Moron's Handbook to Behavioral Martyrdom").first()).toBeVisible();
  await expect(page.getByText(/Draft — editorial review pending/).first()).toBeVisible();

  // Recovery: the pattern's OWN recovery manuscript — not the satire's title.
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await expect(page.getByText(/Giving Without a Receipt/).first()).toBeVisible();

  // And the recovery manuscript itself opens and reads.
  await page.getByRole('button', { name: /Recovery guide[^]*Giving Without a Receipt/ }).first().click();
  await expect(handbookSwitch(page)).toBeVisible();
  await expect(page.getByRole('radio', { name: /Continuous view/ })).toBeVisible();
  // Its OWN chapters — the recovery manuscript, not the satire's.
  await expect(page.getByText('Read the Receipt Before You Hand Over the Gift').first()).toBeVisible();
  await expect(page.getByText(/Needs review · editorial review required · not published/i).first()).toBeVisible();
});

// ---------------------------------------------------------------------------
// 3. A real uploaded clip plays in Book view AND Continuous view
// ---------------------------------------------------------------------------
test('a real chapter clip plays in Book view and Continuous view, and the chapter survives the switch', async ({ page }) => {
  await openSatireReader(page, 'The Controller', /Full Satire Guide · satire[^]*My Way or the Lonely Way/);

  const viewSwitch = handbookSwitch(page);
  await expect(viewSwitch).toBeVisible();
  // Desktop default: the paged book.
  await expect(page.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');

  // Book view: turn to Chapter 1 and play its verified clip.
  const chapterOne = page.getByRole('button', { name: /^Chapter 1/ }).first();
  await chapterOne.click();
  const bookVideo = page.locator('video').first();
  await expect(bookVideo).toHaveAttribute('src', /video\/handbooks\/controller\/controller-b01\.mp4/, { timeout: 20_000 });
  // The player pauses itself when scrolled out of the viewport, so bring the
  // clip into view before measuring playback.
  await bookVideo.scrollIntoViewIfNeeded();
  await bookVideo.evaluate((element) => void (element as HTMLVideoElement).play().catch(() => undefined));
  await expect
    .poll(() => bookVideo.evaluate((element) => (element as HTMLVideoElement).currentTime), { timeout: 30_000 })
    .toBeGreaterThan(0);

  // Continuous view: the SAME chapter is still the one on screen, and its clip
  // is still chapter 1's.
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  await expect(page.getByRole('radio', { name: /Continuous view/ })).toHaveAttribute('aria-checked', 'true');
  // The reader's own status line still names the chapter that was open.
  await expect(page.getByRole('status').filter({ hasText: 'Continuous view · Chapter 1' })).toBeVisible();
  const continuousClip = page.locator('[data-handbook-video]').first();
  await expect(continuousClip).toBeVisible();
  const continuousVideo = continuousClip.locator('video');
  await expect(continuousVideo).toHaveAttribute('src', /controller-b01\.mp4/);
  await continuousVideo.scrollIntoViewIfNeeded();
  await continuousVideo.evaluate((element) => void (element as HTMLVideoElement).play().catch(() => undefined));
  await expect
    .poll(() => continuousVideo.evaluate((element) => (element as HTMLVideoElement).currentTime), { timeout: 30_000 })
    .toBeGreaterThan(0);

  // Switching back keeps the chapter too.
  await page.getByRole('radio', { name: /Book view/ }).click();
  await expect(page.locator('video').first()).toHaveAttribute('src', /controller-b01\.mp4/);
  await expect(page.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');
});

// ---------------------------------------------------------------------------
// 4. A partial-content chapter: text stays readable, the missing clip is named
// ---------------------------------------------------------------------------
test('a chapter with text but no clip stays readable and says its video is missing', async ({ page }) => {
  await openRecoveryReader(page, 'The Controller', /Recovery guide[^]*Your Preference Is Not a Permit/);

  // Recovery chapters 7–12 were never uploaded: this is a REAL partial chapter.
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  const partial = page.locator('[data-chapter-media="missing"][data-chapter-text="present"]').first();
  await expect(partial).toContainText('No chapter video has been recorded for this chapter yet.');
  await expect(partial.locator('video')).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// 5. A clip that exists but cannot be fetched is a DIFFERENT state from a clip
//    that was never recorded: "could not be loaded", not "not recorded yet".
// ---------------------------------------------------------------------------
test('a clip that fails to load says so, without pretending the chapter has no video', async ({ page }) => {
  await page.route('**/controller-b01.mp4', (route) => route.abort());
  await openSatireReader(page, 'The Controller', /Full Satire Guide · satire[^]*My Way or the Lonely Way/);

  // The clip is `preload="none"` (no autoplay, no eager fetch), so the load
  // only happens when the reader presses play — that is when the failure shows.
  await page.getByRole('button', { name: /^Chapter 1/ }).first().click();
  await page.locator('video').first().evaluate((element) => void (element as HTMLVideoElement).play().catch(() => undefined));
  const failed = page.locator('[data-chapter-video-state="failed"]').first();
  await expect(failed).toContainText('The chapter video could not be loaded. The written chapter stands on its own.');
  await expect(failed).not.toContainText('No chapter video has been recorded');
  // The text half is untouched by the video failure.
  await expect(page.locator('[data-chapter-text="present"]').first()).toBeAttached();
});

// ---------------------------------------------------------------------------
// 6. A clip that is not reachable because the device is offline is a THIRD
//    state: the source is disconnected, not missing and not broken.
// ---------------------------------------------------------------------------
test('an offline device reports the media source as disconnected, not missing', async ({ page, context }) => {
  await openSatireReader(page, 'The Controller', /Full Satire Guide · satire[^]*My Way or the Lonely Way/);
  // A numbered chapter is where a clip lives; the notice page carries none.
  await page.getByRole('button', { name: /^Chapter 1/ }).first().click();
  await expect(page.locator('[data-chapter-media="present"]').first()).toBeAttached();

  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  const disconnected = page.locator('[data-chapter-media="disconnected"]').first();
  await expect(disconnected).toContainText('not connected right now');
  await expect(disconnected).not.toContainText('has been recorded for this chapter yet');
  await expect(disconnected).not.toContainText('could not be loaded');
  await context.setOffline(false);
});

// ---------------------------------------------------------------------------
// 7. A sparse page states its limits honestly
// ---------------------------------------------------------------------------
test('a sparse pattern page states what it does not have instead of inventing it', async ({ page }) => {
  await openPatternFromBrowse(page, 'The Oversharer');
  const body = page.locator('main');
  await expect(body).toContainText(/Metadata only|Partial record|still being developed|in development/i);
  await expect(page.getByText(/Draft pattern|Not published/).first()).toBeVisible();
});

// ---------------------------------------------------------------------------
// 8. A library book is the same reading surface as a pattern-page handbook:
//    same Book/Continuous controls, same chapter carried across the switch,
//    and Back returns to the shelf with its search intact.
// ---------------------------------------------------------------------------
test('a library book switches Book/Continuous views, keeps its chapter, and returns to the shelf', async ({ page }) => {
  await goLibrary(page);
  const search = page.getByPlaceholder(/Search titles, patterns/);
  await search.fill('Controller');
  await page.locator('.lib-card').filter({ hasText: 'My Way or the Lonely Way' }).click();
  await acknowledgeSatireIfGated(page);

  const viewSwitch = handbookSwitch(page);
  await expect(viewSwitch).toBeVisible();
  // No saved choice on a desktop: Book view.
  await expect(page.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');

  // Chapter 1, then its real uploaded clip.
  await page.getByRole('button', { name: /^Chapter 1/ }).first().click();
  const bookVideo = page.locator('video').first();
  await expect(bookVideo).toHaveAttribute('src', /controller-b01\.mp4/, { timeout: 20_000 });
  await bookVideo.scrollIntoViewIfNeeded();
  await bookVideo.evaluate((element) => void (element as HTMLVideoElement).play().catch(() => undefined));
  await expect
    .poll(() => bookVideo.evaluate((element) => (element as HTMLVideoElement).currentTime), { timeout: 30_000 })
    .toBeGreaterThan(0);

  // Switch mid-chapter: the same chapter and the same clip, in the other view.
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  await expect(page.getByRole('radio', { name: /Continuous view/ })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'Continuous view · Convert Preference Into Policy' })).toBeVisible();
  const continuousVideo = page.locator('[data-handbook-video]').first().locator('video');
  await expect(continuousVideo).toHaveAttribute('src', /controller-b01\.mp4/);
  await continuousVideo.scrollIntoViewIfNeeded();
  await continuousVideo.evaluate((element) => void (element as HTMLVideoElement).play().catch(() => undefined));
  await expect
    .poll(() => continuousVideo.evaluate((element) => (element as HTMLVideoElement).currentTime), { timeout: 30_000 })
    .toBeGreaterThan(0);
  // Reading inside the library never deep-links the pattern tab.
  expect(new URL(page.url()).searchParams.get('guide')).toBeNull();

  // And back to Book view is still chapter 1.
  await page.getByRole('radio', { name: /Book view/ }).click();
  await expect(page.locator('video').first()).toHaveAttribute('src', /controller-b01\.mp4/);

  // Back returns to the shelf the book was opened from, search intact.
  await page.getByRole('button', { name: 'Back to the Handbook Library' }).first().click();
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible();
  await expect(search).toHaveValue('Controller');
});

test('a library book restores its chapter after a reload', async ({ page }) => {
  await goLibrary(page);
  await page.getByPlaceholder(/Search titles, patterns/).fill('Controller');
  await page.locator('.lib-card').filter({ hasText: 'My Way or the Lonely Way' }).click();
  await acknowledgeSatireIfGated(page);
  await page.getByRole('button', { name: /^Chapter 1/ }).first().click();
  await expect(page.locator('video').first()).toHaveAttribute('src', /controller-b01\.mp4/, { timeout: 20_000 });

  await page.reload();
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  }
  // The reload reopens the SAME book (the URL names it) and the stored place
  // restores the chapter — no re-navigation needed.
  await expect(handbookSwitch(page)).toBeVisible({ timeout: 20_000 });
  await acknowledgeSatireIfGated(page);
  await expect(page.locator('video').first()).toHaveAttribute('src', /controller-b01\.mp4/, { timeout: 20_000 });
});

// ---------------------------------------------------------------------------
// 11. A pattern URL names the pattern and its selected tab, and survives a
//     reload. An unknown pattern URL opens a usable destination.
// ---------------------------------------------------------------------------
test('a pattern URL keeps the pattern and its selected tab across a reload', async ({ page }) => {
  await openPatternFromBrowse(page, 'The Controller');
  await expect(page).toHaveURL(/pattern=controller/);
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page).toHaveURL(/ptab=satire/);

  await page.reload();
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  }
  await expect(page.getByRole('heading', { name: 'The Controller' }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('tab', { name: 'Satire' })).toHaveAttribute('aria-selected', 'true');
});

test('an unknown pattern URL opens the library instead of a blank page', async ({ page }) => {
  await page.goto('/?pattern=no-such-pattern-record');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible({
    timeout: 20_000,
  });
});

// ---------------------------------------------------------------------------
// 9. Phones default to Continuous; an explicit choice then survives resizing
//    and reloads, and the reader's place is not thrown away by either.
// ---------------------------------------------------------------------------
test('a phone opens Continuous view by default and an explicit Book choice survives resize and reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await goLibrary(page);
  await page.getByPlaceholder(/Search titles, patterns/).fill('Controller');
  await page.locator('.lib-card').filter({ hasText: 'Your Preference Is Not a Permit' }).click();
  await expect(page.getByRole('radio', { name: /Continuous view/ })).toHaveAttribute('aria-checked', 'true');

  // Explicit choice: Book view, on the same chapter.
  await page.getByRole('radio', { name: /Book view/ }).click();
  await expect(page.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  }
  // The reload reopens the same book, on the view the reader chose.
  await expect(handbookSwitch(page)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');
});

// ---------------------------------------------------------------------------
// 10. Back from a pattern-page handbook returns to the pattern tab it left.
// ---------------------------------------------------------------------------
test('a pattern-page handbook returns to its originating pattern tab', async ({ page }) => {
  await openSatireReader(page, 'The Controller', /Full Satire Guide · satire[^]*My Way or the Lonely Way/);
  await page.getByRole('button', { name: /Back to The Controller \(satire\)/ }).first().click();
  await expect(page.getByRole('heading', { name: 'The Controller' }).first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Satire' })).toHaveAttribute('aria-selected', 'true');
});
