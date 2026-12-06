import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

/**
 * The coverage dashboard, in the running app.
 *
 * The node suite (`tests/handbook-video-coverage.ts`) proves the numbers are
 * derived correctly. This spec proves the editorial room actually renders those
 * numbers, and that the four statuses stay visibly separate to a person using
 * it:
 *
 *   - a shelf card states its chapter coverage and opens the room on that book;
 *   - a covered chapter prints the exact R2 key being served;
 *   - competing objects are a COUNT on the chapter, never extra coverage;
 *   - a chapter past the uploads says "no clip" while the book keeps its text;
 *   - a HEAD that succeeds and a browser that decodes are different columns,
 *     and a blocked object reports a playback failure rather than a missing one.
 *
 * Runs in the dev build (ui-audit config): the room is a development/editorial
 * surface and is absent from public builds by design.
 */

test.setTimeout(240_000);

const ROW = '[data-coverage-chapter]';

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function openShelf(page: Page) {
  await (await sectionDestination(page, 'Library')).click();
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible({ timeout: 20_000 });
}

async function openCoverageFromBar(page: Page) {
  await openShelf(page);
  await page.getByRole('navigation', { name: 'Library' }).getByRole('button', { name: 'Video coverage' }).click();
  await expect(page.locator('[data-coverage-room]')).toBeVisible({ timeout: 20_000 });
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

test('a shelf card states chapter coverage from the map and opens the room on that book', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openShelf(page);
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill('house with no door');
  const card = page.getByRole('button', { name: /The House With No Door/i }).first();
  await expect(card).toBeVisible({ timeout: 20_000 });

  // Seven chapters, seven clips — chapters, not files.
  const line = card.locator('[data-card-coverage]');
  await expect(line).toHaveText('Videos: 7/7');

  // Exact: "…No Door" also prefixes "…No Doors", a different handbook.
  await page.getByRole('button', { name: 'Video coverage for The House With No Door', exact: true }).click();
  await expect(page.locator('[data-coverage-room="handbook"]')).toBeVisible({ timeout: 20_000 });
  const book = page.locator('[data-coverage-handbook="brutal-stonewaller-house-with-no-door"]');
  await expect(book).toHaveAttribute('data-coverage', '7/7');
  await expect(book.locator('[data-coverage-score]')).toHaveText('Videos: 7/7');

  // Ten cards are NOT ten chapters: the epilogue and two appendices are
  // unnumbered matter, printed as such, never as missing videos.
  await expect(book.locator(ROW)).toHaveCount(7);
  await expect(book.getByText(/Unnumbered matter/)).toBeVisible();

  const first = book.locator(ROW).first();
  await expect(first).toHaveAttribute('data-coverage-status', 'assigned');
  await expect(first).toHaveAttribute('data-coverage-approval', 'unrecorded');
  await expect(first.locator('.lib-cov-key')).toHaveText('video/handbooks/stonewaller/stonewaller-b01.mp4');
  await expect(first.getByText('Single-candidate', { exact: false }).or(first.getByText('only candidate'))).toBeVisible();
  await expect(first.getByText(/Editorial approval/)).toBeVisible();

  // The room opens scoped, and can widen to the whole shelf.
  await page.getByRole('button', { name: 'Show every handbook' }).click();
  await expect(page.locator('[data-coverage-room="all"]')).toBeVisible();
});

test('competing objects are a count on a chapter, and a missing chapter says so', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCoverageFromBar(page);

  const metrics = page.locator('[data-coverage-metric]');
  await expect(metrics.filter({ hasText: 'Chapters with a clip' })).toContainText('424');
  await expect(metrics.filter({ hasText: 'Unmatched objects' })).toContainText('116');

  // The Angry One has three objects for each chapter, and one is served.
  const angry = page.locator('[data-coverage-handbook="brutal-angry-one-human-hand-grenade"]');
  await angry.scrollIntoViewIfNeeded();
  const angryChapter = angry.locator(ROW).first();
  await expect(angryChapter).toHaveAttribute('data-coverage-candidates', '3');
  await angryChapter.getByText(/objects compete for this chapter/).click();
  await expect(angryChapter.locator('[data-candidate-chosen="true"]')).toHaveCount(1);
  await expect(angryChapter.locator('[data-candidate-chosen="false"]')).toHaveCount(2);
  // Three objects, still ONE covered chapter.
  await expect(angry).toHaveAttribute('data-coverage', /^(\d+)\/(\d+)$/);
  const [, covered, total] = (await angry.getAttribute('data-coverage'))!.match(/^(\d+)\/(\d+)$/)!;
  expect(Number(covered)).toBe(Number(total));

  // Filtering to missing assignments keeps only chapters with no object.
  await page.getByRole('button', { name: 'Missing videos' }).click();
  const visible = page.locator(`${ROW}:visible`);
  expect(await visible.count()).toBeGreaterThan(0);
  for (const row of await visible.all()) {
    expect(await row.getAttribute('data-coverage-status')).toBe('missing');
  }

  // The controller's recovery book: six chapters of twelve have clips.
  await page.getByRole('button', { name: 'Everything' }).click();
  await page.getByRole('searchbox', { name: 'Search' }).fill('not a permit');
  const controller = page.locator('[data-coverage-handbook="recovery-controller-not-a-permit"]');
  await expect(controller).toBeVisible({ timeout: 20_000 });
  await expect(controller).toHaveAttribute('data-coverage', '6/12');
  const late = controller.locator('[data-coverage-chapter="12"]');
  await expect(late).toHaveAttribute('data-coverage-status', 'missing');
  await expect(late).toContainText('No object in the bucket maps to this chapter');
});

test('a reachable object and a browser that cannot load it are different facts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCoverageFromBar(page);
  await page.getByRole('searchbox', { name: 'Search' }).fill('house with no door');

  const row = page.locator('[data-coverage-handbook="brutal-stonewaller-house-with-no-door"] [data-coverage-chapter="1"]');
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toHaveAttribute('data-coverage-remote', 'unchecked');
  await expect(row).toHaveAttribute('data-coverage-playback', 'unverified');

  // A real HEAD against the exact key. The media origin serves the clip with no
  // CORS headers, so the browser cannot read the status: the dashboard must say
  // that rather than call a playable clip "unreachable".
  await row.getByRole('button', { name: 'Check remote' }).click();
  await expect(row).toHaveAttribute('data-coverage-remote', 'unobservable', { timeout: 20_000 });
  await expect(row).toContainText('Not observable here');
  // An unobservable HEAD is not playback either.
  await expect(row).toHaveAttribute('data-coverage-playback', 'unverified');

  // Now make the object unreachable for the element itself: the same row must
  // report a playback failure, and must not claim the clip was never uploaded.
  await page.route('**/video/handbooks/stonewaller/stonewaller-b01.mp4', (route) => route.abort());
  await row.getByRole('button', { name: 'Verify playback' }).click();
  await expect(page.locator('[data-cov-stage-video]')).toBeVisible();
  await expect(row).toHaveAttribute('data-coverage-playback', 'failed', { timeout: 30_000 });
  await expect(row).toContainText('Failed');
  await expect(row).toContainText('Assigned');

  await page.getByRole('button', { name: 'Close the inspection' }).click();
  await expect(page.locator('[data-cov-stage-video]')).toHaveCount(0);
});
