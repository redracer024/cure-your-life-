/**
 * Focused Chromium flow: Psychosomatic Dictionary hierarchy (Part B).
 *
 * The dictionary used to open with a full-viewport poster and a full-width "All"
 * card taller than every category, so the first useful category sat far below the
 * fold. This spec asserts the *intent* rather than exact pixels:
 *
 *  - the decoder search is usable without scrolling
 *  - the hero band is a fraction of the viewport, not the viewport
 *  - the brand word is not clipped at 320/390 (it used to overflow the viewport)
 *  - "All" is a compact control, ABOVE the categories, in the same family
 *  - a real category is reachable within the first screen
 *  - no horizontal overflow at 320 / 390 / 768 / 1280 / 1920
 *  - category interaction still works
 *
 * The ordering assertion is a regression guard: the "All" row was rendered by CSS
 * `order` rules that could not see it, so on mobile it sank below all nine cards.
 */
import { test, expect, type Page } from '@playwright/test';
import { openSectionDestination } from './helpers/nav';

/**
 * How much of the first screen the first real category may sit below.
 *
 * At 360px and up the dictionary must present a category inside the first 80% of
 * the viewport. At 320×700 the app's own chrome (primary navigation, the group
 * strip, the auth row and the safety banner) legitimately fills most of the
 * first screen before any content, so the requirement there is that the first
 * category is reachable inside the first screen — measured, not assumed.
 */
const VIEWPORTS = [
  { name: '320 small phone', width: 320, height: 700, firstCategoryShare: 1 },
  { name: '390 mobile', width: 390, height: 844, firstCategoryShare: 0.8 },
  { name: '768 tablet', width: 768, height: 1024, firstCategoryShare: 0.8 },
  { name: '1280 laptop', width: 1280, height: 800, firstCategoryShare: 0.8 },
  { name: '1920 wide', width: 1920, height: 1080, firstCategoryShare: 0.8 },
];

async function openDictionary(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
  await openSectionDestination(page, 'Dictionary');
  await expect(page.getByRole('heading', { name: 'BodySignal', exact: true })).toBeVisible();
}

interface LayoutFacts {
  viewportWidth: number;
  viewportHeight: number;
  searchBottom: number;
  heroHeight: number;
  brandRight: number;
  brandLeft: number;
  allCardTop: number;
  allCardHeight: number;
  categoryCardHeight: number;
  firstCategoryTop: number;
}

async function measure(page: Page): Promise<LayoutFacts> {
  return page.evaluate(() => {
    const rect = (selector: string) => {
      const element = document.querySelector(selector) as HTMLElement | null;
      return element?.getBoundingClientRect() ?? null;
    };
    const search = rect('input[placeholder="Describe a symptom to decode..."]');
    const allCard = rect('[data-card="all"]');
    const categoryCard = rect('[data-card="category"]');
    // The hero band wraps the brand heading.
    const heading = Array.from(document.querySelectorAll('h1')).find((node) => node.textContent?.includes('BodySignal'));
    const hero = heading?.parentElement?.getBoundingClientRect() ?? null;
    const brand = document.querySelector('.split-title')?.getBoundingClientRect() ?? null;
    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      searchBottom: search ? Math.round(search.bottom) : -1,
      heroHeight: hero ? Math.round(hero.height) : -1,
      brandLeft: brand ? Math.round(brand.left) : -1,
      brandRight: brand ? Math.round(brand.right) : -1,
      allCardTop: allCard ? Math.round(allCard.top) : -1,
      allCardHeight: allCard ? Math.round(allCard.height) : -1,
      categoryCardHeight: categoryCard ? Math.round(categoryCard.height) : -1,
      firstCategoryTop: categoryCard ? Math.round(categoryCard.top) : -1,
    };
  });
}

test('dictionary opens usable, with a compact All control above the categories', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDictionary(page);

  const facts: Record<string, LayoutFacts> = {};

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const measured = await measure(page);
    facts[viewport.name] = measured;

    // Search is usable without scrolling.
    expect(measured.searchBottom, `${viewport.name}: decoder search within the first viewport`).toBeGreaterThan(0);
    expect(measured.searchBottom, `${viewport.name}: decoder search within the first viewport`).toBeLessThanOrEqual(measured.viewportHeight);

    // The hero is a band, not a viewport. (It used to be exactly 100% of one.)
    expect(measured.heroHeight, `${viewport.name}: hero band height`).toBeGreaterThan(80);
    expect(measured.heroHeight / measured.viewportHeight, `${viewport.name}: hero share of viewport`).toBeLessThan(0.4);

    // The brand word is whole: it used to be clipped on both sides at 390.
    expect(measured.brandLeft, `${viewport.name}: brand word starts inside the viewport`).toBeGreaterThanOrEqual(0);
    expect(measured.brandRight, `${viewport.name}: brand word ends inside the viewport`).toBeLessThanOrEqual(measured.viewportWidth);

    // "All" belongs to the same family as the categories…
    expect(measured.allCardHeight, `${viewport.name}: All control height`).toBeGreaterThan(30);
    expect(measured.allCardHeight, `${viewport.name}: All control height`).toBeLessThan(80);
    expect(
      measured.allCardHeight / measured.categoryCardHeight,
      `${viewport.name}: All control vs category card height`,
    ).toBeLessThan(0.5);

    // …and it sits ABOVE the categories, not after all nine of them.
    expect(measured.allCardTop, `${viewport.name}: All control top`).toBeGreaterThan(0);
    expect(
      measured.allCardTop,
      `${viewport.name}: All control must precede the first category`,
    ).toBeLessThan(measured.firstCategoryTop);

    // A real category is reachable inside the first screen, not barely at the fold.
    expect(measured.firstCategoryTop, `${viewport.name}: first category top`).toBeGreaterThan(0);
    expect(
      measured.firstCategoryTop,
      `${viewport.name}: first category top (${measured.firstCategoryTop}px of ${measured.viewportHeight}px)`,
    ).toBeLessThan(measured.viewportHeight * viewport.firstCategoryShare);

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${viewport.name}: no horizontal overflow`).toBeLessThanOrEqual(1);
  }

  console.log('\nDICTIONARY LAYOUT MEASUREMENTS\n' + JSON.stringify(facts, null, 2));

  // The grid is ordered alphabetically in the component, not by positional CSS.
  const labels = await page.locator('[data-card="category"] h3').allTextContents();
  expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)));

  // Interaction still works: choosing a region swaps to its symptom list.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('[data-card="category"]').first().click();
  await expect(page.getByRole('button', { name: /Back to symptom groups/ })).toBeVisible();

  // …and the compact All control is still a working entry point.
  await page.getByRole('button', { name: /Back to symptom groups/ }).click();
  await page.locator('[data-card="all"]').click();
  await expect(page.getByRole('button', { name: /Back to symptom groups/ })).toBeVisible();
});
