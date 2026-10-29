/**
 * Focused Chromium flow: narrated pattern audio remembers where you were (§3–§9).
 *
 * The REAL surface is under test — the pattern page's `PatternAudioPlayer`, its
 * policy resolution from `lib/media/progressPolicy`, and the shared
 * account-synced progress path (`useMediaProgress` → `lib/media/playerProgress`).
 * Nothing here reaches the network: the narration ships in `public/audio/patterns`
 * and the starting state is seeded straight into the owner-scoped store, exactly
 * as the domain suite writes it.
 *
 * The DEV-only entitlement fixture (`lib/assessments/devEntitlementFixture`, inert
 * in production) is seeded before the app loads. It matters because the player
 * deliberately refuses to accumulate resume state for listeners who can only hear
 * the 30-second preview — a resume row that always leads back into the paywall is
 * worse than none.
 *
 * The player builds its media element with `new Audio(...)`, so it is not in the
 * DOM to be queried. Assertions therefore use the player's own report of what it
 * applied (`data-resume-from`), its policy (`data-progress-policy`), the visible
 * resume row, and the stored row.
 */
import { test, expect, type Page } from '@playwright/test';
import { openSectionDestination } from './helpers/nav';

const PROGRESS_KEY = 'bodysignal-media-progress:v1:anonymous';
const ENTITLEMENT_KEY = 'bodysignal.dev.assessment-entitlement';
const PATTERN_ID = 'hypervigilant-one';
const MEDIA_ID = `pattern-audio-${PATTERN_ID}-1`;
const DURATION = 349; // measured from the shipped mp3
const SEEDED_POSITION = 200; // 3:20 into a 5:49 talk

function progressRow(positionSeconds: number, completed = false) {
  return {
    id: 'mp_audiofixture01',
    mediaId: MEDIA_ID,
    mediaType: 'audio',
    contentRef: { type: 'pattern', id: PATTERN_ID },
    positionSeconds,
    durationSeconds: DURATION,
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

/** Opens the app as a listener who can hear the whole talk, with a seeded place. */
async function openWithProgress(page: Page, positionSeconds: number | null) {
  await page.addInitScript((key) => window.localStorage.setItem(key, 'premium'), ENTITLEMENT_KEY);
  await page.goto('/');
  await ack(page);
  await page.evaluate(([key, row]) => {
    if (row) window.localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, records: [row] }));
    else window.localStorage.removeItem(key);
  }, [PROGRESS_KEY, positionSeconds === null ? null : progressRow(positionSeconds)] as const);
  await page.reload();
  await ack(page);
}

async function storedRow(page: Page) {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { records?: unknown[] };
    return (parsed.records?.[0] ?? null) as null | {
      positionSeconds: number; completed: boolean; durationSeconds?: number;
      mediaId: string; mediaType: string; contentRef?: { type: string; id: string };
    };
  }, PROGRESS_KEY);
}

/** Patterns → the pattern page that mounts the narrated overview player. */
async function openNarratedPattern(page: Page) {
  await openSectionDestination(page, 'Patterns');
  await expect(page.getByPlaceholder('Search patterns by name, description, or core belief...')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('main').getByRole('button', { name: /The Hypervigilant One/ }).first().click();
  const trigger = page.locator(`[data-media-id="${MEDIA_ID}"]`).first();
  await expect(trigger).toBeVisible({ timeout: 20_000 });
  return trigger;
}

/** Drives the player's own range input the way a listener would drag it. */
async function scrubTo(page: Page, seconds: number) {
  const slider = page.locator('input[type="range"]').first();
  await expect(slider).toBeVisible({ timeout: 20_000 });
  await slider.evaluate((element, to) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(to));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, seconds);
}

// ---------------------------------------------------------------------------
test('an unfinished narrated talk offers its place back and resumes there', async ({ page }) => {
  test.setTimeout(120_000);
  await openWithProgress(page, SEEDED_POSITION);
  const trigger = await openNarratedPattern(page);

  // Before playback: the affordance names the saved place, not a percentage.
  await expect(trigger).toHaveAttribute('aria-label', /Resume audio overview for The Hypervigilant One at 3:20/);

  // Open the player: it applies the saved position when a timeline exists.
  await trigger.click();
  const panel = page.locator(`[data-media-id="${MEDIA_ID}"]`).first();
  await expect(panel).toHaveAttribute('data-progress-policy', 'resume', { timeout: 20_000 });
  await expect(panel).toHaveAttribute('data-resume-from', String(SEEDED_POSITION), { timeout: 20_000 });
  await expect(page.getByText(/Resumed at 3:20/)).toBeVisible();
  await expect(page.getByText(/2:29 remaining/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Start over/i })).toBeVisible();

  // Merely opening it must not rewrite or move the saved row.
  const row = await storedRow(page);
  expect(row?.positionSeconds).toBe(SEEDED_POSITION);
  expect(row?.completed).toBe(false);
  expect(row?.mediaId).toBe(MEDIA_ID);
  expect(row?.mediaType).toBe('audio');
  expect(row?.contentRef).toEqual({ type: 'pattern', id: PATTERN_ID });
});

test('a narrated talk with no prior progress writes nothing until it is played', async ({ page }) => {
  test.setTimeout(120_000);
  await openWithProgress(page, null);
  const trigger = await openNarratedPattern(page);
  await trigger.click();

  const panel = page.locator(`[data-media-id="${MEDIA_ID}"]`).first();
  await expect(panel).toHaveAttribute('data-progress-policy', 'resume');
  await expect(panel).not.toHaveAttribute('data-resume-from', /[0-9]/);
  await expect(page.getByText(/Resumed at|Continue listening/)).toHaveCount(0);
  await page.waitForTimeout(2500);
  expect(await storedRow(page)).toBeNull();
});

test('playing, pausing and reloading keeps the place', async ({ page }) => {
  test.setTimeout(150_000);
  await openWithProgress(page, SEEDED_POSITION);
  const trigger = await openNarratedPattern(page);
  await trigger.click();
  const panel = page.locator(`[data-media-id="${MEDIA_ID}"]`).first();
  await expect(panel).toHaveAttribute('data-resume-from', String(SEEDED_POSITION), { timeout: 20_000 });

  // Real playback, then a real pause: the footer of the write path.
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Pause' }).click();

  await expect.poll(async () => (await storedRow(page))?.positionSeconds ?? 0, {
    message: 'pausing should persist the listened position',
    timeout: 15_000,
  }).toBeGreaterThan(SEEDED_POSITION);
  expect((await storedRow(page))?.completed).toBe(false);

  // Reload: the same listener is offered their place back, and it is applied.
  await page.reload();
  await ack(page);
  const again = await openNarratedPattern(page);
  await expect(again).toHaveAttribute('aria-label', /Resume audio overview for The Hypervigilant One at \d+:\d{2}/);
  await again.click();
  const applied = Number(await page.locator(`[data-media-id="${MEDIA_ID}"]`).first().getAttribute('data-resume-from'));
  expect(applied).toBeGreaterThan(SEEDED_POSITION);
});

test('a significant scrub is persisted immediately', async ({ page }) => {
  test.setTimeout(150_000);
  await openWithProgress(page, SEEDED_POSITION);
  const trigger = await openNarratedPattern(page);
  await trigger.click();
  const panel = page.locator(`[data-media-id="${MEDIA_ID}"]`).first();
  await expect(panel).toHaveAttribute('data-resume-from', String(SEEDED_POSITION), { timeout: 20_000 });

  // A long drag well past the significant-seek threshold, still far from the end.
  const target = 300;
  await scrubTo(page, target);
  await expect.poll(async () => (await storedRow(page))?.positionSeconds ?? 0, {
    message: 'a scrub past the significant-seek threshold should be persisted',
    timeout: 15_000,
  }).toBeGreaterThanOrEqual(target - 5);
  const row = await storedRow(page);
  expect(row?.positionSeconds).toBeGreaterThanOrEqual(target - 5);
  expect(row?.positionSeconds).toBeLessThanOrEqual(target + 5);
  expect(row?.completed).toBe(false);
});

test('Start over resets the saved place without duplicating the row', async ({ page }) => {
  test.setTimeout(150_000);
  await openWithProgress(page, SEEDED_POSITION);
  const trigger = await openNarratedPattern(page);
  await trigger.click();
  await expect(page.locator(`[data-media-id="${MEDIA_ID}"]`).first()).toHaveAttribute('data-resume-from', String(SEEDED_POSITION), { timeout: 20_000 });

  await page.getByRole('button', { name: /Start over/i }).click();

  await expect.poll(async () => (await storedRow(page))?.positionSeconds, {
    message: 'Start over should write a fresh position at the top',
    timeout: 15_000,
  }).toBe(0);
  // The row is reset, not removed and not duplicated…
  const records = await page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as { records: unknown[] }).records : [];
  }, PROGRESS_KEY);
  expect(records).toHaveLength(1);
  // …the resume affordance is gone, and the talk is not marked finished.
  await expect(page.locator(`[data-media-id="${MEDIA_ID}"]`).first()).not.toHaveAttribute('data-resume-from', /[0-9]/);
  await expect(page.getByText(/Resumed at|Continue listening/)).toHaveCount(0);
  expect((await storedRow(page))?.completed).toBe(false);
});

test('a finished narrated talk is no longer offered as unfinished', async ({ page }) => {
  test.setTimeout(150_000);
  await openWithProgress(page, SEEDED_POSITION);
  const trigger = await openNarratedPattern(page);
  await trigger.click();
  await expect(page.locator(`[data-media-id="${MEDIA_ID}"]`).first()).toHaveAttribute('data-resume-from', String(SEEDED_POSITION), { timeout: 20_000 });

  // Scrub into the completion tail of the real asset.
  await scrubTo(page, DURATION - 5);
  await expect.poll(async () => (await storedRow(page))?.completed, {
    message: 'reaching the end should mark the narration complete',
    timeout: 15_000,
  }).toBe(true);

  // Reopening it: no resume affordance at all.
  await page.reload();
  await ack(page);
  const reopened = await openNarratedPattern(page);
  await expect(reopened).not.toHaveAttribute('aria-label', /Resume audio overview/);
  await reopened.click();
  await expect(page.getByText(/Resumed at|Continue listening/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Start over/i })).toHaveCount(0);
});

test('a free listener accumulates no resume state from the preview', async ({ page }) => {
  test.setTimeout(120_000);
  // No entitlement fixture: this is the preview path.
  await page.addInitScript((key) => window.localStorage.removeItem(key), ENTITLEMENT_KEY);
  await page.goto('/');
  await ack(page);
  await page.evaluate((key) => window.localStorage.removeItem(key), PROGRESS_KEY);
  await page.reload();
  await ack(page);

  const trigger = await openNarratedPattern(page);
  await trigger.click();
  const panel = page.locator(`[data-media-id="${MEDIA_ID}"]`).first();
  await expect(panel).toHaveAttribute('data-progress-policy', 'resume');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.waitForTimeout(1000);
  expect(await storedRow(page)).toBeNull();
});
