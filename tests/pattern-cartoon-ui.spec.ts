/**
 * Pattern explainer cartoon — browser contract.
 *
 * Proves the clip registered for a pattern is what the page actually mounts, at
 * the TOP of the page (before the title it explains), in a frame that reserves
 * the measured aspect ratio, with no autoplay and no progress/resume surface.
 * A pattern with no registered clip renders nothing at all rather than an empty
 * frame.
 *
 * The clip's duration is NOT asserted from the network here — a page test must
 * not depend on the media host. `tests/pattern-cartoons.ts` enforces the
 * fifteen-second cap on the measured metadata; `scripts/verify-pattern-cartoons.ts`
 * checks that each registered object is reachable and seekable.
 */
import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';
import { PATTERN_CARTOONS, getCartoonForPattern } from '../src/data/patternCartoons';

const WITH_CLIP = 'The White Knight'; // registered clip
const WITHOUT_CLIP = 'The Self-Abandoner'; // no clip registered

function escapeRegExp(value: string): string { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

async function openPatternDetail(page: Page, title: string) {
  await (await sectionDestination(page, 'Dynamics')).click();
  const libraryHeading = page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' });
  if (!(await libraryHeading.isVisible().catch(() => false))) {
    await page
      .getByRole('navigation', { name: 'Section navigation' })
      .getByRole('button', { name: 'Home', exact: true })
      .click();
    await (await sectionDestination(page, 'Dynamics')).click();
  }
  await expect(libraryHeading).toBeVisible();
  await page
    .locator('section:has(#library-heading)')
    .getByRole('button', { name: new RegExp(escapeRegExp(title)) })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: title }).first()).toBeVisible();
}

test('the registered clip mounts at the very top of its pattern page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPatternDetail(page, WITH_CLIP);

  const figure = page.locator('figure[data-pattern-cartoon]');
  await expect(figure).toHaveCount(1);
  const patternId = await figure.getAttribute('data-pattern-cartoon');
  const registered = patternId ? getCartoonForPattern(patternId) : undefined;
  expect(registered, 'the rendered clip must be one the registry knows').toBeTruthy();

  // Identity: the element plays exactly the registered object, not a guessed path.
  const source = page.locator('figure[data-pattern-cartoon] video source');
  await expect(source).toHaveAttribute('src', registered!.url);

  // Placement: the clip precedes the title it explains, inside the page main.
  const placement = await figure.evaluate((el) => {
    const main = el.closest('main');
    const heading = main?.querySelector('h1');
    const mainChildren = main ? [...main.children] : [];
    return {
      insideMain: Boolean(main),
      precedesTitle: heading ? Boolean(el.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING) : false,
      indexInMain: mainChildren.indexOf(el),
      isFirstFigure: main?.querySelector('figure') === el,
    };
  });
  expect(placement.insideMain).toBe(true);
  expect(placement.precedesTitle, 'the clip sits above the pattern title').toBe(true);
  expect(placement.isFirstFigure).toBe(true);
  expect(placement.indexInMain, 'nothing but the single back control precedes it').toBeLessThanOrEqual(1);

  // Never autoplays, and the frame reserves the measured ratio (no layout jump).
  const media = await figure.evaluate((el) => {
    const frame = el.querySelector(':scope > div') as HTMLElement;
    const video = el.querySelector('video') as HTMLVideoElement;
    const rect = frame.getBoundingClientRect();
    return {
      paused: video.paused,
      autoplay: video.autoplay,
      muted: video.muted,
      preload: video.preload,
      hasControls: video.controls,
      measuredRatio: Number((rect.width / rect.height).toFixed(3)),
    };
  });
  expect(media.paused).toBe(true);
  expect(media.autoplay).toBe(false);
  expect(media.muted, 'a clip never starts with sound').toBe(true);
  expect(media.preload).toBe('metadata');
  expect(media.hasControls, 'native controls, so it can be replayed').toBe(true);
  const declaredRatio = registered!.width / registered!.height;
  expect(Math.abs(media.measuredRatio - declaredRatio)).toBeLessThan(0.02);

  // Decorative: nothing to resume, nothing written to progress storage.
  await expect(page.getByRole('button', { name: /^Resume/ })).toHaveCount(0);
  const progressKeys = await page.evaluate(() =>
    Object.keys(window.localStorage).filter((key) => key.includes('bodysignal-media-progress')),
  );
  expect(progressKeys).toEqual([]);

  // Every registered clip names itself above the frame.
  await expect(figure.getByText(registered!.title, { exact: false })).toBeVisible();
});

test('the clip stays usable at phone width and never dominates the viewport', async ({ page }) => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await bringAppUp(page);
    await openPatternDetail(page, WITH_CLIP);

    const figure = page.locator('figure[data-pattern-cartoon]').first();
    await expect(figure).toBeVisible();
    const box = await figure.evaluate((el) => {
      const frame = el.querySelector(':scope > div') as HTMLElement;
      const rect = frame.getBoundingClientRect();
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        overflows: rect.right > window.innerWidth + 1 || rect.left < -1,
        heightShare: Number((rect.height / window.innerHeight).toFixed(3)),
      };
    });
    expect(box.overflows, `clip frame must fit at ${viewport.width}px`).toBe(false);
    expect(box.width).toBeGreaterThan(240);
    expect(box.height).toBeGreaterThan(80);
    expect(box.heightShare, `clip must not dominate a ${viewport.width}px viewport`).toBeLessThan(0.5);
  }
});

test('a clip registered after the first batch mounts on its own page', async ({ page }) => {
  // Data-driven: this proves the registry→page path for a clip that is not the
  // original fixture, so adding a clip needs no new test code. The clip is the
  // longest registered one, so the caption also proves the floor (12.96 s must
  // read "12 seconds", never "13").
  const registered = getCartoonForPattern('the-chronic-apologizer');
  expect(registered, 'the longest clip is registered').toBeTruthy();
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPatternDetail(page, 'The Chronic Apologizer');

  const figure = page.locator('figure[data-pattern-cartoon]');
  await expect(figure).toHaveCount(1);
  await expect(figure).toHaveAttribute('data-pattern-cartoon', registered!.patternId);
  await expect(figure.locator('video source')).toHaveAttribute('src', registered!.url);
  await expect(figure.getByText(`${Math.floor(registered!.durationSeconds)} seconds`)).toBeVisible();
  await expect(figure.getByText(registered!.title, { exact: false })).toBeVisible();
});

test('a pattern with no registered clip renders no cartoon frame', async ({ page }) => {
  expect(PATTERN_CARTOONS.length).toBeGreaterThan(0);
  await bringAppUp(page);
  await openPatternDetail(page, WITHOUT_CLIP);
  await expect(page.getByRole('heading', { name: WITHOUT_CLIP }).first()).toBeVisible();
  await expect(page.locator('figure[data-pattern-cartoon]')).toHaveCount(0);
});
