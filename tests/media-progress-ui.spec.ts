/**
 * Focused Chromium flow: long-form media progress (§25, §29, §45–§46, §49).
 *
 * The real player is under test — `MediaResourceViewer` → `MediaResourceCard` →
 * `AudioPlayer`/`VideoPlayer` → `useMediaProgress` → the headless controller.
 * Two deliberate choices keep this deterministic:
 *
 *  1. **Fixture state, not a fixture account.** Progress is seeded straight into
 *     the owner-scoped store, exactly as the domain suite writes it.
 *  2. **A local asset, not the deployed one.** `?mediaFixture=local` (DEV only)
 *     serves a repo-local *long-form* narrated file instead of the R2 URL, so CI
 *     never depends on a third-party host. It is deliberately minutes long: the
 *     completion rule has a 15-second tail, so any position inside a ten-second
 *     clip counts as finished and cannot model unfinished media.
 *
 * Every write is observed through the stored row, and the applied resume point
 * through the player's own `data-resume-from`, so no assertion depends on
 * decoding a video track.
 */
import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

const PROGRESS_KEY = 'bodysignal-media-progress:v1:anonymous';
const MEDIA_ID = 'pain-reflects-emotions';
const LOCAL_FIXTURE = '?mediaFixture=local';
const MEDIA = `[data-media-id="${MEDIA_ID}"]`;

interface FixtureInput {
  positionSeconds: number;
  durationSeconds: number;
  completed?: boolean;
}

function progressRow({ positionSeconds, durationSeconds, completed = false }: FixtureInput) {
  return {
    id: 'mp_fixture0001',
    mediaId: MEDIA_ID,
    mediaType: 'audio',
    positionSeconds,
    durationSeconds,
    completed,
    updatedAt: '2026-10-16T12:00:00.000Z',
    ownerId: PROGRESS_KEY,
  };
}

async function ack(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

async function seedProgress(page: Page, input: FixtureInput | null) {
  await page.goto(`/${LOCAL_FIXTURE}`);
  await ack(page);
  await page.evaluate(([key, row]) => {
    if (row) window.localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, records: [row] }));
    else window.localStorage.removeItem(key);
  }, [PROGRESS_KEY, input ? progressRow(input) : null] as const);
  await page.reload();
  await ack(page);
}

async function storedRow(page: Page) {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { records?: unknown[] };
    return (parsed.records?.[0] ?? null) as null | { positionSeconds: number; completed: boolean; durationSeconds?: number; mediaId: string };
  }, PROGRESS_KEY);
}

/** Opens the pattern page that mounts the long-form player. */
async function openLongFormMedia(page: Page) {
  await (await sectionDestination(page, 'Patterns')).click();
  await expect(page.getByPlaceholder('Search patterns by name, description, or core belief...')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('main').getByRole('button', { name: /The Martyr/ }).first().click();
  await expect(page.locator(MEDIA).first()).toBeVisible({ timeout: 20_000 });
  return page.locator(MEDIA).first();
}

/** The element duration as the browser sees it (0 while metadata is missing). */
async function mediaDuration(page: Page) {
  return page.locator(MEDIA).first().evaluate((el) => (el as HTMLMediaElement).duration).catch(() => NaN);
}

/**
 * A real scrub: set the position and wait for the element's own `seeked` event
 * (the event the player listens to), bounded so a slow decode cannot hang.
 */
async function scrubTo(page: Page, seconds: number) {
  await page.locator(MEDIA).first().evaluate(
    (el, to) => new Promise<void>((resolve) => {
      const media = el as HTMLMediaElement;
      media.addEventListener('seeked', () => resolve(), { once: true });
      media.currentTime = to;
      window.setTimeout(resolve, 10_000);
    }),
    seconds,
  );
}

// ---------------------------------------------------------------------------
test('saved progress is loaded, the player resumes there, and opening writes nothing', async ({ page }) => {
  test.setTimeout(120_000);
  await seedProgress(page, { positionSeconds: 300, durationSeconds: 600 });
  const media = await openLongFormMedia(page);

  // The player reports the position it applied (no track decoding involved).
  await expect(media).toHaveAttribute('data-resume-from', '300', { timeout: 20_000 });
  // …and the reader is told plainly where they are.
  await expect(page.getByText(/Resumed at 5:00/)).toBeVisible();
  await expect(page.getByText(/5:00 remaining/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start over' })).toBeVisible();

  // Merely opening the page must not move or rewrite the saved position.
  const row = await storedRow(page);
  expect(row?.positionSeconds).toBe(300);
  expect(row?.completed).toBe(false);
});

test('media with no prior progress writes nothing until it is played', async ({ page }) => {
  test.setTimeout(120_000);
  await seedProgress(page, null);
  await openLongFormMedia(page);

  await expect(page.getByText(/Resumed at/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
  await page.waitForTimeout(2500);
  expect(await storedRow(page)).toBeNull();
});

test('playing and pausing persists progress, and a reload resumes from it', async ({ page }) => {
  test.setTimeout(150_000);
  await seedProgress(page, null);
  const media = await openLongFormMedia(page);
  expect(await mediaDuration(page)).toBeGreaterThan(60);

  // Real playback, then a real pause: the footer of the write path.
  await media.evaluate(async (el) => {
    const element = el as HTMLMediaElement;
    element.muted = true;
    await element.play();
    await new Promise((resolve) => window.setTimeout(resolve, 6000));
    element.pause();
  });
  await expect.poll(async () => (await storedRow(page))?.positionSeconds ?? 0, {
    message: 'pausing should persist the listened position',
    timeout: 15_000,
  }).toBeGreaterThanOrEqual(5);
  const written = await storedRow(page);
  expect(written?.completed).toBe(false);
  expect(written?.mediaId).toBe(MEDIA_ID);

  // Reload: the same listener is offered their place back, and the player applies it.
  await page.reload();
  await ack(page);
  const reloaded = await openLongFormMedia(page);
  await expect(reloaded).toHaveAttribute('data-resume-from', /[0-9]/, { timeout: 20_000 });
  const applied = Number(await reloaded.getAttribute('data-resume-from'));
  expect(applied).toBeGreaterThanOrEqual(5);
  await expect(page.getByText(/Resumed at \d+:\d{2}/)).toBeVisible();
});

test('a significant seek is persisted immediately', async ({ page }) => {
  test.setTimeout(150_000);
  await seedProgress(page, { positionSeconds: 300, durationSeconds: 600 });
  const media = await openLongFormMedia(page);
  await expect(media).toHaveAttribute('data-resume-from', '300', { timeout: 20_000 });

  // A long scrub while paused into the middle of the real asset: the seek rule
  // is what makes this land in storage immediately (the fixture is minutes long,
  // so this is far past the significant-seek threshold and nowhere near the end).
  const duration = await mediaDuration(page);
  expect(duration).toBeGreaterThan(60);
  const target = Math.floor(duration * 0.6);
  await scrubTo(page, target);
  await expect.poll(async () => (await storedRow(page))?.positionSeconds ?? 0, {
    message: 'a scrub of more than the significant-seek threshold should be persisted',
    timeout: 15_000,
  }).toBeGreaterThanOrEqual(target - 5);
  const row = await storedRow(page);
  expect(row?.positionSeconds).toBeGreaterThanOrEqual(target - 5);
  expect(row?.positionSeconds).toBeLessThanOrEqual(target + 5);
  expect(row?.completed).toBe(false);
});

test('completed media is not offered as unfinished; a new pass makes it unfinished again', async ({ page }) => {
  test.setTimeout(150_000);
  await seedProgress(page, { positionSeconds: 300, durationSeconds: 600 });
  const media = await openLongFormMedia(page);
  await expect(media).toHaveAttribute('data-resume-from', '300', { timeout: 20_000 });

  // Reaching the end marks the media complete.
  const duration = await mediaDuration(page);
  await scrubTo(page, Math.max(1, duration - 2));
  await expect.poll(async () => (await storedRow(page))?.completed, {
    message: 'reaching the end should mark the media complete',
    timeout: 15_000,
  }).toBe(true);

  // Reopening it: no resume affordance, and playback starts from the beginning.
  await page.reload();
  await ack(page);
  const reopened = await openLongFormMedia(page);
  await expect(page.getByText(/Resumed at|Continue at/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
  expect(await reopened.evaluate((el) => (el as HTMLMediaElement).currentTime)).toBe(0);

  // A new pass is the "replay": the row stops being complete.
  await reopened.evaluate(async (el) => {
    const element = el as HTMLMediaElement;
    element.muted = true;
    await element.play();
    await new Promise((resolve) => window.setTimeout(resolve, 2000));
    element.pause();
  });
  await expect.poll(async () => (await storedRow(page))?.completed, {
    message: 'a new pass should clear the completed flag',
    timeout: 15_000,
  }).toBe(false);
});

test('a decorative micro-clip never shares the meaningful progress store', async ({ page }) => {
  test.setTimeout(120_000);
  await seedProgress(page, { positionSeconds: 300, durationSeconds: 600 });

  // The pattern-dynamics page mounts the decorative micro-clip component.
  const nav = page.getByRole('navigation', { name: 'Section navigation' });
  await (await sectionDestination(page, 'Dynamics')).click();
  const libraryHeading = page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' });
  if (!(await libraryHeading.isVisible().catch(() => false))) {
    await nav.getByRole('button', { name: 'Home', exact: true }).click();
    await (await sectionDestination(page, 'Dynamics')).click();
  }
  await expect(libraryHeading).toBeVisible();
  await page.locator('section:has(#library-heading)').getByRole('button', { name: /Cynic/ }).first().click();
  await expect(page.locator('figure[data-media-id]').first()).toBeVisible({ timeout: 20_000 });

  const rows = await page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as { records?: { mediaId: string; positionSeconds: number }[] }) : null;
    return parsed?.records ?? [];
  }, PROGRESS_KEY);
  expect(rows).toHaveLength(1);
  expect(rows[0].mediaId).toBe(MEDIA_ID);
  expect(rows[0].positionSeconds).toBe(300);
});
