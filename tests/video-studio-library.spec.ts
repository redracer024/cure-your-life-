/**
 * The smallest complete flow, through the browser a person actually uses:
 *
 *   import a partial batch -> see the conflicts -> review SALEM-01 -> select
 *   its take -> write the explanation -> publish the sketch and the collection
 *   -> watch it on the public event page -> leave the page and stop playback.
 *
 * The catalog starts empty. The only file it plays is the supplied Salem sample,
 * registered as a development fixture because this checkout has no bucket
 * credential; the production path (rclone + HEAD verification) is exercised by
 * the node suite without a browser.
 *
 * Real Chrome is required for H.264 playback — see the config's note.
 */
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { openDestination } from './helpers/nav';

const SAMPLE = join(homedir(), 'Downloads', 'task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4');
const FIXTURES = join(process.cwd(), 'tests/fixtures/video');

/** The app opens a medical disclosure on a first visit; it is not part of this flow. */
async function acknowledgeDisclosure(page: import('@playwright/test').Page) {
  const button = page.getByRole('button', { name: 'I understand and acknowledge' });
  if (await button.isVisible().catch(() => false)) await button.click();
}

test.describe('shared video catalog', () => {
  test.skip(!existsSync(SAMPLE), `the Salem sample is not at ${SAMPLE}`);

  test('import, review, publish and watch Salem', async ({ page }) => {
    // 1 — nothing is public before an explicit publication -------------------
    await page.goto('/#/events');
    await acknowledgeDisclosure(page);
    await expect(page.getByTestId('events-empty')).toBeVisible();
    await page.screenshot({ path: 'docs/video-system/shots/events-before-publish.png', fullPage: true });

    // 2 — the Studio refuses the request until it has a session --------------
    await page.goto('/?studio=1');
    await expect(page.getByTestId('studio-denied')).toBeVisible();
    await expect(page.getByText('missing bearer token')).toBeVisible();
    await page.getByTestId('studio-dev-token').fill('dev-owner');
    await page.getByRole('button', { name: 'Use this session' }).click();

    // 3 — import preview, then apply ----------------------------------------
    await expect(page.getByTestId('studio-import-export')).toBeVisible();
    await page.getByTestId('studio-import-export').setInputFiles(join(FIXTURES, 'salem-titanic-export.txt'));
    await page.getByTestId('studio-import-state').setInputFiles(join(FIXTURES, 'salem-titanic-state.json'));
    await page.getByTestId('studio-import-preview').click();

    const plan = page.getByTestId('studio-import-plan');
    await expect(plan).toBeVisible();
    await expect(plan).toContainText('50');
    await expect(plan).toContainText('49');
    // The merged #54 prompt is visible as a conflict, not smoothed away.
    await expect(page.getByTestId('studio-import-conflicts')).toContainText('SALEM-25 + TITANIC-01');
    await expect(page.getByTestId('studio-import-conflicts')).toContainText('APPROVAL SEEKER');

    await page.getByTestId('studio-import-apply').click();
    await expect(page.getByTestId('studio-import-applied')).toContainText('Applied');
    // 4 — re-applying changes nothing ---------------------------------------
    await page.getByTestId('studio-import-apply').click();
    await expect(page.getByTestId('studio-import-applied')).toContainText('0 new records');

    // 5 — the collection list shows honest availability ----------------------
    await page.getByTestId('studio-tab-collections').click();
    await expect(page.getByTestId('studio-counts')).toContainText('50 sketches');
    await expect(page.getByTestId('studio-counts')).toContainText('unresolved assignment');

    await page.getByTestId('studio-collection').filter({ hasText: 'Salem' }).click();
    const salemRow = page.getByTestId('studio-sketch-row').filter({ hasText: 'SALEM-01' });
    await expect(salemRow).toContainText('Take has no file');
    await salemRow.click();

    // 6 — register the uploaded file, select the take, approve it -----------
    await expect(page.getByTestId('studio-sketch')).toBeVisible();
    await page.getByTestId('studio-asset-key').fill('task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4');
    await page.getByLabel('Measured width').fill('1280');
    await page.getByLabel('Measured height').fill('720');
    await page.getByLabel('Measured duration').fill('10.144');
    await page.getByTestId('studio-register-asset').click();

    await expect(page.getByTestId('studio-take-video')).toBeVisible();
    await page.getByTestId('studio-select-take').click();
    await expect(page.getByTestId('studio-takes')).toContainText('selected');
    await page.getByTestId('studio-approve-take').first().click();
    await expect(page.getByTestId('studio-takes')).toContainText('approved');

    // 6b — #54 is still flagged, and the flag gates the take -----------------
    // Its prompt covered SALEM-25 and TITANIC-01 with one task id. The form
    // demands an account of what was watched, and no decision is made here:
    // the sample file is SALEM-01, so naming a depiction for #54 would be
    // inventing evidence. The node suite covers the decision itself.
    await page.getByRole('button', { name: /Back to the collection/i }).first().click();
    await page.getByTestId('studio-sketch-row').filter({ hasText: 'SALEM-25' }).click();
    const assignment = page.getByTestId('studio-assignment');
    await expect(assignment).toContainText('SALEM-25 and TITANIC-01');
    const assignSalem = page.getByTestId('studio-assign-SALEM-25');
    await expect(assignSalem).toBeDisabled();
    await expect(page.getByTestId('studio-select-take')).toBeDisabled();
    await page.getByTestId('studio-assignment-note').fill('not reviewed yet — #54 needs its own downloaded file');
    await expect(assignSalem).toBeEnabled();
    await page.screenshot({ path: 'docs/video-system/shots/studio-assignment-desktop.png', fullPage: true });
    await page.getByRole('button', { name: /Back to the collection/i }).first().click();
    await page.getByTestId('studio-sketch-row').filter({ hasText: 'SALEM-01' }).click();

    await page.getByTestId('studio-explanation').fill(
      'A heroic retriever offers his life to save a fox, then notices she is married and reconsiders — the rescue is real, the sacrifice is negotiable.',
    );
    await page.getByTestId('studio-save-explanation').click();

    // Publishing is blocked until every part of the checklist is true.
    await expect(page.getByTestId('studio-publish-ready')).toBeVisible();
    await page.screenshot({ path: 'docs/video-system/shots/studio-sketch-desktop.png', fullPage: true });
    await page.getByTestId('studio-publish').click();
    await expect(page.getByTestId('studio-publish')).toBeDisabled();

    // 7 — the collection page itself is a separate switch -------------------
    await page.getByRole('button', { name: /Back to the collection/i }).first().click();
    await page.getByTestId('studio-publish-collection').click();

    // 8 — the public page ----------------------------------------------------
    await page.goto('/#/events');
    await acknowledgeDisclosure(page);
    const card = page.getByTestId('event-card').filter({ hasText: 'The Salem Witch Trials' });
    await expect(card).toBeVisible();
    await card.click();

    const stage = page.getByTestId('event-stage');
    await expect(stage).toBeVisible();
    // The stage reserves the file's own 16:9 shape; nothing is cropped.
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs((box!.width / box!.height) - (1280 / 720))).toBeLessThan(0.05);

    // Pattern labels live outside the footage.
    await expect(page.getByTestId('event-pattern-labels')).toContainText('White Knight');

    const video = page.locator('[data-testid="event-stage"] video');
    await expect(video).toBeVisible();
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.readyState)).toBeGreaterThanOrEqual(2);
    const dimensions = await video.evaluate((element: HTMLVideoElement) => ({ width: element.videoWidth, height: element.videoHeight }));
    expect(dimensions).toEqual({ width: 1280, height: 720 });

    // Muted playback is allowed without a gesture; this proves bytes decode.
    await video.evaluate(async (element: HTMLVideoElement) => {
      element.muted = true;
      await element.play();
    });
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.4);
    expect(await video.evaluate((element: HTMLVideoElement) => !element.paused)).toBe(true);

    // The short explanation expands on request and is real copy.
    await page.getByTestId('event-explanation-toggle').click();
    await expect(page.getByTestId('event-explanation')).toContainText('negotiable');

    await page.screenshot({ path: 'docs/video-system/shots/events-desktop.png', fullPage: true });

    // 9 — leaving the room stops playback ------------------------------------
    await page.getByRole('button', { name: 'Home', exact: true }).first().click();
    // The event clip is unmounted, and nothing on the new page is playing.
    await expect(page.locator('[data-media-id^="event-"]')).toHaveCount(0);
    expect(
      await page.evaluate(() => Array.from(document.querySelectorAll('video')).filter((element) => !element.paused).length),
    ).toBe(0);

    // 10 — phone -------------------------------------------------------------
    // Reach the library the way a reader does, from the navigation, rather than
    // by editing the hash on a page that is already open.
    await openDestination(page, 'Events', 'Event Comedy');
    await page.getByTestId('event-card').first().click();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('event-stage')).toBeVisible();
    await page.screenshot({ path: 'docs/video-system/shots/events-phone.png', fullPage: true });

    await page.goto('/?studio=1');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('studio-tab-collections').click();
    await page.screenshot({ path: 'docs/video-system/shots/studio-collections-phone.png', fullPage: true });
  });
});
