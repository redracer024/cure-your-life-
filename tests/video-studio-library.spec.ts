/**
 * The smallest complete flow, through the browser a person actually uses:
 *
 *   open the Studio as a development owner -> scan a folder of downloads -> see
 *   the summary and conflicts -> import -> rescan without duplicating -> open
 *   SALEM-01 -> register the file that was found on disk -> select and approve
 *   its take -> write the explanation -> publish the sketch and the collection
 *   -> watch it on the public event page, at desktop and phone heights, and
 *   stop playback on leaving.
 *
 * The catalog starts empty. The only file it plays is the supplied Salem sample,
 * laid out in a scan folder as the generation tool would have written it:
 * `batch_state.json`, the results export, and the task-named MP4 plus one
 * byte-identical copy. That copy is the duplicate-detection evidence; nothing
 * about the sample is assumed to prove which sketch it depicts.
 *
 * Real Chrome is required for H.264 playback — see the config's note.
 */
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { openDestination } from './helpers/nav';

const SAMPLE = join(homedir(), 'Downloads', 'task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4');
const FIXTURES = join(process.cwd(), 'tests/fixtures/video');
// Must match VIDEO_SCAN_ROOTS in playwright.video-catalog.config.ts.
const SCAN_ROOT = join(process.cwd(), '.local', 'video-scan-root');

/** The archive a batch tool leaves behind, rebuilt for every run. */
function buildScanFolder() {
  rmSync(SCAN_ROOT, { recursive: true, force: true });
  mkdirSync(SCAN_ROOT, { recursive: true });
  copyFileSync(join(FIXTURES, 'salem-titanic-state.json'), join(SCAN_ROOT, 'batch_state.json'));
  copyFileSync(join(FIXTURES, 'salem-titanic-export.txt'), join(SCAN_ROOT, 'completed_videos.txt'));
  copyFileSync(SAMPLE, join(SCAN_ROOT, 'task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4'));
  copyFileSync(SAMPLE, join(SCAN_ROOT, 'salem-01-again.mp4'));
}

/** The app opens a medical disclosure on a first visit; it is not part of this flow. */
async function acknowledgeDisclosure(page: import('@playwright/test').Page) {
  const button = page.getByRole('button', { name: 'I understand and acknowledge' });
  if (await button.isVisible().catch(() => false)) await button.click();
}

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

/**
 * Scrolls the room to its top and reports where the stage, the video inside it
 * and the shell footer actually are. Bounding boxes, not CSS, because the bug
 * this guards against was a player painting under the footer.
 */
async function stageGeometry(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => {
      const element = document.querySelector(selector) as HTMLElement | null;
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: box.width, height: box.height };
    };
    const scroller = document.querySelector('[data-testid="events-scroll"]') as HTMLElement | null;
    if (scroller) scroller.scrollTop = 0;
    return {
      stage: rect('[data-testid="event-stage"]'),
      video: rect('[data-testid="event-stage"] video'),
      footer: rect('.shell-footer'),
      scrollRegion: rect('[data-testid="events-scroll"]'),
      scrolls: scroller ? scroller.scrollHeight > scroller.clientHeight : false,
    };
  });
}

function expectClearOfFooter(geometry: Awaited<ReturnType<typeof stageGeometry>>, label: string) {
  const { stage, video, footer } = geometry;
  expect(stage, `${label}: the stage exists`).not.toBeNull();
  expect(footer, `${label}: the shell footer exists`).not.toBeNull();
  expect(stage!.bottom, `${label}: the stage ends above the footer`).toBeLessThanOrEqual(footer!.top + 0.5);
  expect(stage!.top, `${label}: the stage starts inside the viewport`).toBeGreaterThanOrEqual(0);
  if (video) {
    expect(video.bottom, `${label}: the video does not overflow its stage`).toBeLessThanOrEqual(stage!.bottom + 1);
    expect(video.right, `${label}: the video does not overflow its stage`).toBeLessThanOrEqual(stage!.right + 1);
  }
}

test.describe('shared video catalog', () => {
  test.skip(!existsSync(SAMPLE), `the Salem sample is not at ${SAMPLE}`);

  test.beforeAll(buildScanFolder);

  test('scan a folder, review, publish and watch Salem', async ({ page }) => {
    // 1 — nothing is public before an explicit publication -------------------
    await page.goto('/#/events');
    await acknowledgeDisclosure(page);
    await expect(page.getByTestId('events-empty')).toBeVisible();
    await page.screenshot({ path: 'docs/video-system/shots/events-before-publish.png', fullPage: true });

    // 2 — the Studio refuses the request until it has a session --------------
    await page.goto('/?studio=1');
    await expect(page.getByTestId('studio-denied')).toBeVisible();
    await expect(page.getByText('missing bearer token')).toBeVisible();
    // The development entry is part of this build, and the page says so.
    await expect(page.getByTestId('studio-dev-owner')).toBeVisible();

    // 3 — scan the folder; nothing is applied on the strength of one scan ----
    await page.getByTestId('studio-dev-owner').click();
    await expect(page.getByTestId('studio-folder-path')).toBeVisible();
    await page.getByTestId('studio-folder-path').fill(SCAN_ROOT);
    await page.getByTestId('studio-folder-scan').click();

    const summary = page.getByTestId('studio-folder-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toContainText('New sketches');
    const summaryText = await summary.innerText();
    // The whole archive is read: 50 sketches from 49 prompts (one prompt
    // covered two sketches), one task-id match, one duplicate copy.
    expect(summaryText).toMatch(/new sketches\s*50/i);
    expect(summaryText).toMatch(/new submissions\s*49/i);
    expect(summaryText).toMatch(/task-id matches\s*1/i);
    expect(summaryText).toMatch(/duplicate files\s*1/i);
    await expect(page.getByTestId('studio-folder-files')).toContainText('task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4');

    // The duplicate is visible as a duplicate, not silently dropped.
    await page.getByTestId('studio-folder-file-filter').selectOption('duplicates');
    await expect(page.getByTestId('studio-folder-files')).toContainText('salem-01-again.mp4');
    await page.getByTestId('studio-folder-file-filter').selectOption('all');
    await page.screenshot({ path: 'docs/video-system/shots/studio-folder-scan-desktop.png', fullPage: true });

    await page.getByTestId('studio-folder-apply').click();
    await expect(page.getByTestId('studio-folder-applied')).toContainText('Imported.');
    // Both paths are inventoried; the copy is stored as a duplicate pointer, not
    // as a second playable file for the take.
    await expect(page.getByTestId('studio-folder-applied')).toContainText('2 new file(s)');

    // 4 — a rescan of unchanged downloads adds no records --------------------
    await page.getByTestId('studio-folder-scan').click();
    await page.getByTestId('studio-folder-apply').click();
    await expect(page.getByTestId('studio-folder-applied')).toContainText('0 new records');
    await expect(page.getByTestId('studio-folder-applied')).toContainText('0 new file(s)');

    // 5 — the collection list shows honest availability ----------------------
    await page.getByTestId('studio-tab-collections').click();
    await expect(page.getByTestId('studio-counts')).toContainText('50 sketches');
    await expect(page.getByTestId('studio-counts')).toContainText('unresolved assignment');

    // The collection list is the review queue now: every row opens the same
    // sketch pane, and the row carries the evidence the confirmation rests on.
    const salemCollection = page.getByTestId('studio-review-row').filter({ hasText: 'Salem' });
    await expect(salemCollection).toBeVisible();
    await expect(salemCollection).toHaveAttribute('data-confidence', 'confirmed');
    await salemCollection.getByTestId('studio-review-open').click();
    const salemRow = page.getByTestId('studio-sketch-row').filter({ hasText: 'SALEM-01' });

    // The review filters the operator needs, against real counts.
    await page.getByTestId('studio-sketch-filter').selectOption('file');
    await expect(page.getByTestId('studio-sketch-filter-count')).toHaveText('1 of 25');
    await page.getByTestId('studio-sketch-filter').selectOption('no-file');
    await expect(page.getByTestId('studio-sketch-filter-count')).toHaveText('24 of 25');
    await page.getByTestId('studio-sketch-filter').selectOption('unresolved');
    await expect(page.getByTestId('studio-sketch-list')).toContainText('unresolved');
    await page.getByTestId('studio-sketch-filter').selectOption('unreviewed');
    await expect(page.getByTestId('studio-sketch-filter-count')).toHaveText('25 of 25');
    await page.getByTestId('studio-sketch-filter').selectOption('all');
    await salemRow.click();

    // 6 — the file found by the scan plays from disk, then is registered -----
    await expect(page.getByTestId('studio-sketch')).toBeVisible();
    await expect(page.getByTestId('studio-takes')).toContainText('local file · not registered');
    await expect(page.getByTestId('studio-take-video')).toBeVisible();
    await expect
      .poll(() => page.getByTestId('studio-take-video').evaluate((element: HTMLVideoElement) => element.readyState))
      .toBeGreaterThanOrEqual(2);
    await page.getByTestId('studio-register-scanned-file').click();

    await expect(page.getByTestId('studio-takes')).toContainText('local only');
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

    // Title and depicted patterns live outside the footage.
    await expect(page.getByTestId('event-pattern-labels')).toContainText('White Knight');
    await expect(page.locator('.event-caption__title')).toBeVisible();

    // Desktop: the player, its controls and the title clear the fixed footer.
    expectClearOfFooter(await stageGeometry(page), 'desktop');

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
    const explanationToggle = page.getByTestId('event-explanation-toggle');
    await explanationToggle.scrollIntoViewIfNeeded();
    await expect(explanationToggle).toHaveText('Show more — why this is funny');
    const toggleBox = await explanationToggle.boundingBox();
    const footerTop = (await page.locator('.shell-footer').boundingBox())!.y;
    expect(toggleBox!.y + toggleBox!.height, 'the description control clears the footer').toBeLessThanOrEqual(footerTop + 0.5);
    await explanationToggle.click();
    await expect(page.getByTestId('event-explanation')).toContainText('negotiable');
    await expect(explanationToggle).toHaveText('Show less');

    await page.getByTestId('events-scroll').evaluate((element) => (element.scrollTop = 0));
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
    expectClearOfFooter(await stageGeometry(page), 'phone');
    await page.screenshot({ path: 'docs/video-system/shots/events-phone.png', fullPage: true });

    // 390×640 is shorter than the phone the room was designed on, and it is
    // where dvh-based sizing used to put the controls under the footer.
    await page.setViewportSize({ width: 390, height: 640 });
    await expect(page.getByTestId('event-stage')).toBeVisible();
    expectClearOfFooter(await stageGeometry(page), 'short phone');
    await expect(page.getByTestId('event-pattern-labels')).toContainText('White Knight');
    const shortToggle = page.getByTestId('event-explanation-toggle');
    await shortToggle.scrollIntoViewIfNeeded();
    await expect(shortToggle).toBeVisible();
    const shortToggleBox = await shortToggle.boundingBox();
    const shortFooterTop = (await page.locator('.shell-footer').boundingBox())!.y;
    expect(shortToggleBox!.y + shortToggleBox!.height, 'short phone: description control clears the footer').toBeLessThanOrEqual(shortFooterTop + 0.5);
    await page.getByTestId('events-scroll').evaluate((element) => (element.scrollTop = 0));
    await page.screenshot({ path: 'docs/video-system/shots/events-phone-short.png', fullPage: true });

    await page.goto('/?studio=1');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('studio-tab-collections').click();
    await page.screenshot({ path: 'docs/video-system/shots/studio-collections-phone.png', fullPage: true });
  });
});
