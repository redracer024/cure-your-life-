import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

// The reader is reached through two levels of in-app navigation, which is slow
// in a cold browser; the scroll assertions themselves are immediate.
test.setTimeout(90_000);

/**
 * Reader memory across the Brutal ⇄ Recovery switch.
 *
 * The two guides are different manuscripts, so a heading-slug mapping between
 * their sections is often a guess — and a failed guess dumped the reader back
 * at the top. The reader now remembers the real place (section + offset) per
 * pattern and mode, and the switch restores it.
 */

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function openPublishedBrutalGuide(page: Page) {
  await (await sectionDestination(page, 'Dynamics')).click();
  await page
    .locator('section:has(#library-heading)')
    .getByRole('button', { name: /The Self-Abandoner/ })
    .first()
    .click();
  await page.getByRole('tab', { name: 'Brutal' }).click();
  await page.getByRole('button', { name: /Demo Brutal Guide/ }).click();
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByRole('radio', { name: 'Brutal' })).toHaveAttribute('aria-checked', 'true');
}

/** The reader scrolls its own <main>, not the window. */
async function scrollReader(page: Page, top: number): Promise<number> {
  const applied = await page.evaluate((value) => {
    const main = document.querySelector('main');
    if (!(main instanceof HTMLElement)) return 0;
    main.scrollTop = value;
    main.dispatchEvent(new Event('scroll'));
    return Math.round(main.scrollTop);
  }, top);
  // Storage writes are debounced; wait for the save to land.
  await page.waitForTimeout(700);
  return applied;
}

/**
 * Activate the mode switch by keyboard. The control is sticky inside the
 * reader's scroll container, so pointer clicks race Playwright's
 * scroll-into-view stability check; a focused Enter is the same user action.
 */
async function switchMode(page: Page, label: 'Brutal' | 'Recovery') {
  const radio = page.getByRole('radio', { name: label });
  await radio.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: label })).toHaveAttribute('aria-checked', 'true');
}

async function readerScrollTop(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector('main');
    return main instanceof HTMLElement ? Math.round(main.scrollTop) : -1;
  });
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

test('switching modes returns to the paragraph each mode was left at', async ({ page }) => {
  await openPublishedBrutalGuide(page);
  const brutalPosition = await scrollReader(page, 600);
  expect(brutalPosition).toBeGreaterThan(50);

  await switchMode(page, 'Recovery');

  // Leave the recovery side somewhere of its own, then come back.
  const recoveryPosition = await scrollReader(page, 300);
  expect(recoveryPosition).toBeGreaterThan(50);

  await switchMode(page, 'Brutal');
  await expect.poll(async () => (await readerScrollTop(page)) > 0, { timeout: 4_000 }).toBe(true);
  const restoredBrutal = await readerScrollTop(page);
  expect(Math.abs(restoredBrutal - brutalPosition), `brutal saved ${brutalPosition} restored ${restoredBrutal}`).toBeLessThan(40);

  await switchMode(page, 'Recovery');
  await expect.poll(async () => (await readerScrollTop(page)) > 0, { timeout: 4_000 }).toBe(true);
  const restoredRecovery = await readerScrollTop(page);
  expect(Math.abs(restoredRecovery - recoveryPosition), `recovery saved ${recoveryPosition} restored ${restoredRecovery}`).toBeLessThan(40);
});

test('the epistemic voice is one line per guide, never a caption under every section', async ({ page }) => {
  await openPublishedBrutalGuide(page);

  const reader = page.locator('main');
  await expect(reader.getByText('Satirical interpretation', { exact: true })).toHaveCount(1);
  // No section card ends with a voice caption.
  const trailingVoiceCaptions = await page.evaluate(() =>
    [...document.querySelectorAll('section[id^="guide-section-"]')]
      .filter((section) => {
        const last = section.lastElementChild;
        return last !== null && /^(satirical interpretation|recovery narrative|bodysignal reflection lens)$/i.test((last.textContent ?? '').trim());
      }).length,
  );
  expect(trailingVoiceCaptions).toBe(0);

  await switchMode(page, 'Recovery');
  await expect(reader.getByText('Recovery narrative', { exact: true })).toHaveCount(1);
  const recoveryCaptions = await page.evaluate(() =>
    [...document.querySelectorAll('section[id^="guide-section-"]')]
      .filter((section) => {
        const last = section.lastElementChild;
        return last !== null && /^(satirical interpretation|recovery narrative|bodysignal reflection lens)$/i.test((last.textContent ?? '').trim());
      }).length,
  );
  expect(recoveryCaptions).toBe(0);
});
