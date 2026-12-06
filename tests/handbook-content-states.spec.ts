import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

/**
 * Content states, told apart on purpose.
 *
 * The app has to distinguish "not written yet" from "not loaded yet" from
 * "could not load" from "you are offline", and it has to do that at the place
 * the missing thing would have appeared. These tests exercise the real reader
 * and the real pattern page:
 *
 *   - a sparse pattern (no manuscripts at all) states each absence per tab and
 *     never substitutes another pattern's handbook;
 *   - a chapter clip that fails to load reports a load failure, not a missing
 *     upload;
 *   - going offline reports the connection state, not a missing upload;
 *   - satire is acknowledged in BOTH presentations, including the Handbook
 *     Library's paged book.
 */

test.setTimeout(240_000);

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function openPattern(page: Page, title: string) {
  await (await sectionDestination(page, 'Dynamics')).click();
  await page.getByRole('button', { name: /Browse all patterns/ }).first().click();
  await page.getByPlaceholder(/title, alias, family/i).fill(title);
  await page.getByRole('button', { name: new RegExp(title) }).first().click();
  await expect(page.getByRole('heading', { name: title }).first()).toBeVisible({ timeout: 20_000 });
}

async function openShelf(page: Page) {
  await (await sectionDestination(page, 'Library')).click();
  await expect(page.getByRole('heading', { name: 'Unusual field guides' })).toBeVisible({ timeout: 20_000 });
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

test('a sparse pattern states each missing category in place and substitutes nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The Observer is a canonical record with no satire and no recovery
  // manuscript (see the structure audit's missing-category report).
  await openPattern(page, 'The Observer');

  await page.getByRole('tab', { name: 'Satire' }).click();
  const satirePanel = page.getByRole('tabpanel', { name: 'Satire section' });
  await expect(satirePanel.getByText(/Satire handbook hasn.t been added yet/)).toBeVisible();
  // No "open a guide" affordance that would serve some other pattern's book.
  await expect(satirePanel.getByRole('button', { name: /Open the satire guide/ })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Recovery' }).click();
  const recoveryPanel = page.getByRole('tabpanel', { name: 'Recovery section' });
  await expect(recoveryPanel.getByText(/Recovery content has not been written yet for this pattern/)).toBeVisible();
  await expect(recoveryPanel.getByRole('button', { name: /Open the recovery guide/ })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Media' }).click();
  const mediaPanel = page.getByRole('tabpanel', { name: 'Media section' });
  await expect(mediaPanel.getByText(/No handbooks for this pattern yet/)).toBeVisible();
  await expect(mediaPanel.getByText(/No videos are linked to this pattern yet/)).toBeVisible();
  await expect(mediaPanel.getByText(/No audio is linked to this pattern yet/)).toBeVisible();
});

test('a clip that fails to load reports a load error, never a missing upload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Intercept the verified Stonewaller Chapter 1 clip and make it fail.
  await page.route('**/video/handbooks/stonewaller/stonewaller-b01.mp4', (route) => route.abort());

  await openPattern(page, 'Stonewaller');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /The House With No Door/ }).first().click();
  const viewSwitch = page.getByRole('radiogroup', { name: 'Handbook view' });
  await expect(viewSwitch).toBeVisible({ timeout: 20_000 });
  const gate = page.getByRole('button', { name: 'Got it — show the satire' });
  if (await gate.isVisible().catch(() => false)) await gate.click();

  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
  const chapter = page.locator('[data-handbook-video]').first();
  // `preload="none"`: the player only contacts the source when the reader asks
  // it to play, which is exactly the moment a load failure becomes knowable.
  const player = chapter.locator('video').first();
  await expect(player).toHaveCount(1, { timeout: 20_000 });
  await player.evaluate((element) => {
    const video = element as HTMLVideoElement;
    void video.play().catch(() => {});
  });
  await expect(chapter.getByText(/could not be loaded/)).toBeVisible({ timeout: 20_000 });
  await expect(chapter).toHaveAttribute('data-chapter-video-state', 'failed');
  // The failed clip is not reported as an upload that never happened, and the
  // written chapter is still there: the plate sits ON the chapter opening, so
  // the title and the failed player share the leaf the reader already has.
  await expect(page.getByText(/No chapter video has been recorded for this chapter yet/)).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: /The Foundation — Composure With No Forwarding Address/ }).first(),
  ).toBeVisible();
  await page.getByRole('navigation', { name: 'Pages' }).getByRole('button', { name: /Next page/i }).click();
  await expect(page.locator('[data-sheet][data-active="true"]')).not.toContainText(/No chapter video has been recorded/);
});

test('going offline reports the connection state, not a missing upload', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPattern(page, 'Stonewaller');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /The House With No Door/ }).first().click();
  await expect(page.getByRole('radiogroup', { name: 'Handbook view' })).toBeVisible({ timeout: 20_000 });
  const gate = page.getByRole('button', { name: 'Got it — show the satire' });
  if (await gate.isVisible().catch(() => false)) await gate.click();
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
  await expect(page.locator('[data-chapter-media="present"]')).toHaveCount(1, { timeout: 20_000 });

  // Losing the connection turns the recorded clip into a stated connection
  // problem; it does not turn it into a clip that was never uploaded.
  await context.setOffline(true);
  await expect(page.locator('[data-chapter-media="disconnected"]')).toHaveCount(1, { timeout: 10_000 });
  await expect(page.getByText(/its media source is not connected right now/).first()).toBeVisible();
  await expect(page.getByText(/No chapter video has been recorded for this chapter yet/)).toHaveCount(0);

  // Reconnecting restores the player without a reload.
  await context.setOffline(false);
  await expect(page.locator('[data-chapter-media="present"]')).toHaveCount(1, { timeout: 15_000 });
});

test('a library book asks for satire acknowledgment once, before the manuscript, and the answer covers both views', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openShelf(page);
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill('complete moron');
  await page.getByRole('button', { name: /The Complete Moron/i }).first().click();
  const viewSwitch = page.getByRole('radiogroup', { name: 'Handbook view' });
  await expect(viewSwitch).toBeVisible({ timeout: 20_000 });

  // Book view is the desktop default, and it is gated: the notice plus the
  // confirmation, and none of the exaggerated prose yet.
  await expect(viewSwitch.getByRole('radio', { name: /Book view/ })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();
  await expect(page.getByText(/The first rule of martyrdom is simple/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.locator('[data-pages]')).toBeVisible({ timeout: 20_000 });
  // The served edition is named on the book (the editorial ledger's source).
  await expect(page.getByText(/second edition/i).first()).toBeVisible();

  // The acknowledgment belongs to the MANUSCRIPT, not to one presentation: the
  // continuous view of the same book reads on without asking a second time.
  await viewSwitch.getByRole('radio', { name: /Continuous view/ }).click();
  await expect(page.locator('[data-handbook-landing]')).toContainText(/Continuous view/);
  await expect(page.getByRole('button', { name: 'Got it — show the satire' })).toHaveCount(0);
  await expect(page.getByText(/The first rule of martyrdom is simple/)).toBeVisible();
});
