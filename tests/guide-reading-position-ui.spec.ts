import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

// The reader is reached through two levels of in-app navigation, which is slow
// in a cold browser; the scroll assertions themselves are immediate.
test.setTimeout(90_000);

/**
 * Reader memory across the Satire ⇄ Recovery switch.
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
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /Demo Satire Guide/ }).click();
  // Desktop opens the paged book; these flows read the continuous column.
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByRole('radio', { name: 'Satire' })).toHaveAttribute('aria-checked', 'true');
}

/**
 * Scroll the reader's real scroll container, resolved the same way the reading
 * position hook resolves it: nearest scrollable ancestor of the first guide
 * section, else the document. Book view scrolls <main>; the continuous column
 * scrolls nested / the window depending on viewport height, so hard-coding
 * <main> asserted the wrong element.
 */
async function scrollReader(page: Page, top: number): Promise<number> {
  const applied = await page.evaluate((value) => {
    const first = document.querySelector('section[id^="guide-section-"]');
    const doc = document.scrollingElement ?? document.documentElement;
    let node = first ? first.parentElement : null;
    let container: HTMLElement | Element = doc;
    while (node && node !== document.body && node !== document.documentElement) {
      const overflowY = window.getComputedStyle(node).overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 4) {
        container = node;
        break;
      }
      node = node.parentElement;
    }
    if (container === doc) {
      window.scrollTo({ top: value, behavior: 'auto' });
      return Math.round(window.scrollY);
    }
    (container as HTMLElement).scrollTop = value;
    container.dispatchEvent(new Event('scroll'));
    return Math.round((container as HTMLElement).scrollTop);
  }, top);
  // Storage writes are debounced; wait for the save to land.
  await page.waitForTimeout(700);
  return applied;
}

/**
 * Activate the mode switch by keyboard. The control sits in the reader
 * header, so pointer clicks race Playwright's scroll-into-view stability
 * check; a focused Enter is the same user action.
 */
async function switchMode(page: Page, label: 'Satire' | 'Recovery') {
  const radio = page.getByRole('radio', { name: label });
  await radio.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: label })).toHaveAttribute('aria-checked', 'true');
}

async function readerScrollTop(page: Page) {
  return page.evaluate(() => {
    const first = document.querySelector('section[id^="guide-section-"]');
    const doc = document.scrollingElement ?? document.documentElement;
    let node = first ? first.parentElement : null;
    while (node && node !== document.body && node !== document.documentElement) {
      const overflowY = window.getComputedStyle(node).overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 4) {
        return Math.round((node as HTMLElement).scrollTop);
      }
      node = node.parentElement;
    }
    return Math.round(window.scrollY);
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

  await switchMode(page, 'Satire');
  await expect.poll(async () => (await readerScrollTop(page)) > 0, { timeout: 4_000 }).toBe(true);
  const restoredBrutal = await readerScrollTop(page);
  expect(Math.abs(restoredBrutal - brutalPosition), `brutal saved ${brutalPosition} restored ${restoredBrutal}`).toBeLessThan(40);

  await switchMode(page, 'Recovery');
  await expect.poll(async () => (await readerScrollTop(page)) > 0, { timeout: 4_000 }).toBe(true);
  const restoredRecovery = await readerScrollTop(page);
  expect(Math.abs(restoredRecovery - recoveryPosition), `recovery saved ${recoveryPosition} restored ${restoredRecovery}`).toBeLessThan(40);
});

test('the epistemic voice is captioned per section in the brutal guide', async ({ page }) => {
  await openPublishedBrutalGuide(page);

  const reader = page.locator('main');
  // Reviewed mixed voices: every section wears exactly one of the four
  // allowed voices at the point of reading (grounding never scans as
  // explanation), while the header keeps the aggregate voice line.
  const voiceReport = await page.evaluate(() => {
    const allowed = new Set([
      'satirical-interpretation',
      'bodysignal-reflection-lens',
      'observed-behavior',
      'possible-function',
    ]);
    const sections = [...document.querySelectorAll('section[id^="guide-section-"]')];
    const perSection = sections.map(
      (section) => section.querySelectorAll(':scope [data-voice]').length,
    );
    const voices = [...document.querySelectorAll('[data-voice]')].map((el) =>
      el.getAttribute('data-voice'),
    );
    return {
      sectionCount: sections.length,
      perSection,
      voices,
      allAllowed: voices.every((voice) => voice !== null && allowed.has(voice)),
    };
  });
  expect(voiceReport.sectionCount).toBeGreaterThan(1);
  expect(
    voiceReport.perSection,
    'every section carries exactly one voice caption',
  ).toEqual(new Array(voiceReport.sectionCount).fill(1));
  expect(voiceReport.allAllowed).toBe(true);
  expect(
    voiceReport.voices,
    'the satirical voice is still present among the captions',
  ).toContain('satirical-interpretation');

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
