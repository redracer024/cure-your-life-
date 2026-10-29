import { test, expect } from '@playwright/test';
import { openSectionDestination } from './helpers/nav';

test.describe('SplitRevealHeading visual effect', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const acknowledge = page.getByRole('button', { name: /I understand and acknowledge/i });
    if (await acknowledge.isVisible().catch(() => false)) await acknowledge.click();
    // The compact Section navigation is the visible model below the 2xl
    // breakpoint (1280 viewport here); full labels only show at >=1536px.
    await openSectionDestination(page, 'Dictionary');
  });

  const heading = (page: import('@playwright/test').Page) =>
    page.getByRole('heading', { name: 'BodySignal', exact: true });
  const copies = (page: import('@playwright/test').Page) =>
    heading(page).locator('span[aria-hidden="true"]');

  test('rest state exposes one accessible brand heading without overflow', async ({ page }) => {
    const brandHeading = heading(page);
    await expect(brandHeading).toBeVisible();
    await expect(page.getByRole('heading', { name: 'BodySignal', exact: true })).toHaveCount(1);
    await expect(copies(page)).toHaveCount(3);
    await expect(copies(page).nth(0)).toHaveText('BodySignal');
    await expect(copies(page).nth(1)).toHaveText('BodySignal');
    await expect(copies(page).nth(2)).toContainText('EXPLORE THE WHOLE PATTERN');

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test('pointer hover reveals the decorative tagline without changing heading semantics', async ({ page }) => {
    const brandHeading = heading(page);
    const reveal = copies(page).nth(2);
    const before = await reveal.evaluate((element: HTMLElement) => getComputedStyle(element).transform);

    await brandHeading.hover();
    await expect.poll(() => reveal.evaluate((element: HTMLElement) => getComputedStyle(element).transform)).not.toBe(before);
    await expect(page.getByRole('heading', { name: 'BodySignal', exact: true })).toHaveCount(1);

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test('decorative heading copies do not duplicate accessible text', async ({ page }) => {
    await expect(heading(page)).toBeVisible();
    await expect(heading(page)).toHaveCount(1);
    await expect(heading(page)).toContainText('EXPLORE THE WHOLE PATTERN');
  });
});
