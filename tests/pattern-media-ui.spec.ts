/**
 * Focused pattern-page media spec (§40–§42 of the Home/personalization brief).
 *
 * Renders the REAL intended media component (`SubjectMedia`, mounted by the
 * pattern detail page in development) for both subjects — Cynic and The
 * Resentful One — at both delivered ratios, and measures it at 320 / 390 /
 * tablet / laptop / wide.
 *
 * What this proves in a browser (not from filenames):
 *  - the component delivers 16:9 below the 1024px breakpoint and 21:9 at/above it
 *  - the rendered frame really has the ratio it claims (measured geometry)
 *  - the video element uses object-contain and fills the frame box
 *  - nothing autoplays, and under prefers-reduced-motion the page says so
 *  - decorative micro-clips persist NO progress, however they are played
 *  - `?mediaRatio=` (DEV only) renders the other ratio at the same width, which
 *    is what makes crop/subject comparison possible instead of guesswork
 *
 * The measured table is printed so the report cites rendered numbers.
 */
import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

const VIEWPORTS = [
  { name: '320 mobile', width: 320, height: 568 },
  { name: '390 mobile', width: 390, height: 844 },
  { name: '768 tablet', width: 768, height: 1024 },
  { name: '1280 laptop', width: 1280, height: 800 },
  { name: '1920 wide', width: 1920, height: 1080 },
];

const RATIO_VALUES = { '21:9': 21 / 9, '16:9': 16 / 9 } as const;
const BREAKPOINT_PX = 1024;

const SUBJECTS = [
  { title: 'Cynic', contentId: 'cynic' },
  { title: 'The Resentful One', contentId: 'the-resentful-one' },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function bringAppUp(page: Page, query = '') {
  await page.goto(`/${query}`);
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

/** Opens the pattern detail page that mounts the media component. */
async function openPatternDetail(page: Page, title: string) {
  const nav = page.getByRole('navigation', { name: 'Section navigation' });
  await (await sectionDestination(page, 'Dynamics')).click();
  const libraryHeading = page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' });
  if (!(await libraryHeading.isVisible().catch(() => false))) {
    await nav.getByRole('button', { name: 'Home', exact: true }).click();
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

interface FrameGeometry {
  mediaId: string;
  aspectRatio: string;
  forcedRatio: string | null;
  frameWidth: number;
  frameHeight: number;
  measuredRatio: number;
  videoWidth: number;
  videoHeight: number;
  objectFit: string;
  paused: boolean;
  autoplay: boolean;
  viewportWidth: number;
  viewportHeight: number;
  heightShareOfViewport: number;
}

async function measure(page: Page): Promise<FrameGeometry> {
  const figure = page.locator('figure[data-media-id]').first();
  await expect(figure).toBeVisible();
  return figure.evaluate((el) => {
    const frame = el.querySelector(':scope > div') as HTMLElement;
    const video = el.querySelector('video') as HTMLVideoElement;
    const rect = frame.getBoundingClientRect();
    const videoRect = video.getBoundingClientRect();
    const round = (value: number) => Math.round(value);
    return {
      mediaId: el.getAttribute('data-media-id') ?? '',
      aspectRatio: el.getAttribute('data-aspect-ratio') ?? '',
      forcedRatio: el.getAttribute('data-forced-ratio'),
      frameWidth: round(rect.width),
      frameHeight: round(rect.height),
      measuredRatio: Number((rect.width / rect.height).toFixed(3)),
      videoWidth: round(videoRect.width),
      videoHeight: round(videoRect.height),
      objectFit: getComputedStyle(video).objectFit,
      paused: video.paused,
      autoplay: video.autoplay,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      heightShareOfViewport: Number((rect.height / window.innerHeight).toFixed(3)),
    };
  });
}

async function waitForRatio(page: Page, expected: '21:9' | '16:9') {
  await expect
    .poll(async () => page.locator('figure[data-media-id]').first().getAttribute('data-aspect-ratio'), {
      message: `media component should deliver ${expected} at this viewport`,
    })
    .toBe(expected);
}

test('viewport decides the delivered ratio, and the rendered frame really has it', async ({ page }) => {
  // Two subjects x five viewports of real layout measurement: slower than the
  // default budget by design.
  test.setTimeout(180_000);
  const measurements: FrameGeometry[] = [];

  for (const subject of SUBJECTS) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await bringAppUp(page);
    await openPatternDetail(page, subject.title);

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const expected = viewport.width >= BREAKPOINT_PX ? '21:9' : '16:9';
      await waitForRatio(page, expected);
      const geometry = await measure(page);
      measurements.push(geometry);

      expect(geometry.mediaId, `${subject.title} @ ${viewport.name}: canonical media id`).toBe(
        `${subject.contentId === 'cynic' ? 'cynic' : 'resentful-one'}-micro-${expected.replace(':', '-')}`,
      );
      // The frame's measured geometry matches the ratio it claims (not merely
      // the declared attribute).
      expect(
        Math.abs(geometry.measuredRatio - RATIO_VALUES[expected]),
        `${subject.title} @ ${viewport.name}: measured ratio ${geometry.measuredRatio} vs ${expected}`,
      ).toBeLessThan(0.05);
      // object-contain, and the video element occupies the frame box.
      expect(geometry.objectFit).toBe('contain');
      expect(Math.abs(geometry.videoWidth - geometry.frameWidth)).toBeLessThanOrEqual(2);
      // Never autoplays (reduced motion is separate; this is the default rule).
      expect(geometry.paused).toBe(true);
      expect(geometry.autoplay).toBe(false);
      // Density: the media frame never dominates the viewport.
      expect(
        geometry.heightShareOfViewport,
        `${subject.title} @ ${viewport.name}: frame height share ${geometry.heightShareOfViewport}`,
      ).toBeLessThan(0.5);
    }
  }

  // Rendered evidence for the report (real measurements, not filename guesses).
  console.log('\nMEASURED PATTERN MEDIA GEOMETRY\n' + JSON.stringify(measurements, null, 2));
});

test('decorative micro-clips persist no progress, however they are played', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await bringAppUp(page);
  await openPatternDetail(page, 'Cynic');
  await waitForRatio(page, '21:9');

  // The clip is playable, but it is decorative: prod it and confirm nothing is
  // written anywhere in owner-scoped progress storage.
  const play = page.getByRole('button', { name: /^Play$/ }).first();
  if (await play.isVisible().catch(() => false)) {
    await play.click();
    await page.waitForTimeout(1200);
    const pause = page.getByRole('button', { name: /^Pause$/ }).first();
    if (await pause.isVisible().catch(() => false)) await pause.click();
  }

  const progressKeys = await page.evaluate(() =>
    Object.keys(window.localStorage).filter((key) => key.includes('bodysignal-media-progress')),
  );
  expect(progressKeys, 'decorative media must never create a progress row').toEqual([]);
  // …and therefore no resume affordance is offered for it.
  await expect(page.getByRole('button', { name: /^Resume/ })).toHaveCount(0);
});

test('prefers-reduced-motion: nothing moves on its own and the page says so', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await bringAppUp(page);
  await openPatternDetail(page, 'The Resentful One');
  await waitForRatio(page, '21:9');

  const geometry = await measure(page);
  expect(geometry.paused).toBe(true);
  expect(geometry.autoplay).toBe(false);
  await expect(page.getByText(/Motion is paused to respect your reduced-motion setting/)).toBeVisible();
});

test('DEV forced-ratio comparison renders either asset at the same width', async ({ page }) => {
  test.setTimeout(150_000);
  const measurements: FrameGeometry[] = [];

  for (const forced of ['16:9', '21:9'] as const) {
    for (const viewport of [VIEWPORTS[0], VIEWPORTS[3]]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await bringAppUp(page, `?mediaRatio=${forced}`);
      await openPatternDetail(page, 'Cynic');
      await waitForRatio(page, forced);
      const geometry = await measure(page);
      expect(geometry.forcedRatio).toBe(forced);
      expect(Math.abs(geometry.measuredRatio - RATIO_VALUES[forced])).toBeLessThan(0.05);
      measurements.push(geometry);
    }
  }

  // Same width, both ratios — the only basis on which crop can be judged.
  const at320 = measurements.filter((entry) => entry.viewportWidth === 320);
  expect(at320).toHaveLength(2);
  expect(at320[0].aspectRatio).toBe('16:9');
  expect(at320[1].aspectRatio).toBe('21:9');
  expect(at320[1].frameHeight).toBeLessThan(at320[0].frameHeight);
  const atLaptop = measurements.filter((entry) => entry.viewportWidth === 1280);
  expect(atLaptop.map((entry) => entry.aspectRatio)).toEqual(['16:9', '21:9']);
  // At laptop width the 21:9 asset uses the column's width for less height.
  expect(atLaptop[1].frameHeight).toBeLessThan(atLaptop[0].frameHeight);

  console.log('\nFORCED-RATIO COMPARISON (same width, both assets)\n' + JSON.stringify(measurements, null, 2));
});
