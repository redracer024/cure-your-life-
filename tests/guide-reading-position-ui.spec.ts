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

/**
 * A full-length manuscript, not a short seed demo: the position assertions
 * need a column taller than the viewport, otherwise a scroll to 600px is
 * clamped to the top of a page that already fits. The Stonewaller's imported
 * satire is 25 sections long and carries reviewed per-section voices.
 */
async function openPublishedBrutalGuide(page: Page) {
  await (await sectionDestination(page, 'Dynamics')).click();
  await page.getByRole('button', { name: /Browse all patterns/ }).first().click();
  await page.getByPlaceholder(/title, alias, family/i).fill('Stonewaller');
  await page.getByRole('button', { name: /Stonewaller/ }).first().click();
  await expect(page.getByRole('heading', { name: /Stonewaller/ }).first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /The House With No Door/ }).first().click();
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
/**
 * The guide's real reading scroller: the scrollable element that actually
 * carries the sections (the tallest one). The app's content region clips its
 * children, so the page itself does not scroll; picking by "nearest ancestor"
 * could land on an inner box that never moves.
 */
const SCROLLER = `(() => {
  const sections = [...document.querySelectorAll('section[id^="guide-section-"]')];
  const candidates = [...document.querySelectorAll('*')].filter((node) => {
    const style = window.getComputedStyle(node);
    if (style.overflowY !== 'auto' && style.overflowY !== 'scroll') return false;
    if (node.scrollHeight <= node.clientHeight + 4) return false;
    return sections.some((section) => node.contains(section));
  });
  candidates.sort((a, b) => b.scrollHeight - a.scrollHeight);
  return candidates[0] ?? (document.scrollingElement ?? document.documentElement);
})()`;

async function scrollReader(page: Page, top: number): Promise<number> {
  const applied = await page.evaluate(
    ({ expression, value }) => {
      const container = eval(expression) as HTMLElement | Element;
      const doc = document.scrollingElement ?? document.documentElement;
      if (container === doc) {
        window.scrollTo({ top: value, behavior: 'auto' });
        return Math.round(window.scrollY);
      }
      container.scrollTop = value;
      container.dispatchEvent(new Event('scroll'));
      return Math.round((container as HTMLElement).scrollTop);
    },
    { expression: SCROLLER, value: top },
  );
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
  return page.evaluate((expression) => {
    const container = eval(expression) as HTMLElement | Element;
    const doc = document.scrollingElement ?? document.documentElement;
    return container === doc ? Math.round(window.scrollY) : Math.round((container as HTMLElement).scrollTop);
  }, SCROLLER);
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
