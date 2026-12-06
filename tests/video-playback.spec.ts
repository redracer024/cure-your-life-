/**
 * Registration to playback, with real files on disk.
 *
 * Runs against a copy of the real catalog, so the three clips below are the
 * operator's actual downloads: the Studio plays them where they live, registers
 * the bytes it measured, and the public page then streams the same bytes.
 *
 * For each of three different collections this spec:
 *
 *   opens a sketch that the folder scan proposed -> the browser decodes the
 *   local file -> registers that scanned file (the server hashes the bytes it
 *   serves) -> selects and approves the take -> writes the explanation ->
 *   publishes the sketch, and the collection once.
 *
 * Then it proves the bytes are the same three ways: `/dev-media/<digest>` serves
 * a 206 range with the right Content-Range, a full GET hashes to the digest the
 * asset recorded, and that digest equals the one the folder scan computed for
 * the file on disk. Finally it plays each clip on the public page in Chrome and
 * asserts the clock advances and the duration is the real one.
 *
 * Nothing is copied, renamed or uploaded, and no working catalog is touched.
 */
import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';

const DEV = { Authorization: 'Bearer dev-owner' };

interface Registered {
  collection: string;
  slug: string;
  code: string;
  sketchId: string;
  assetUrl: string;
  assetSha: string;
  assetBytes: number;
  localSha: string;
  localPath: string;
  duration: number;
}

async function acknowledgeDisclosure(page: Page) {
  const button = page.getByRole('button', { name: 'I understand and acknowledge' });
  if (await button.isVisible().catch(() => false)) await button.click();
}

async function openStudio(page: Page) {
  await page.goto('/?studio=1');
  await acknowledgeDisclosure(page);
  // The dev session is created once; later loads restore it. Wait for whichever
  // arrives first instead of sampling the page while it is still booting.
  const tabs = page.getByTestId('studio-tab-collections');
  const devOwner = page.getByTestId('studio-dev-owner');
  await expect(tabs.or(devOwner)).toBeVisible();
  if (!(await tabs.isVisible())) await devOwner.click();
  await expect(tabs).toBeVisible();
}

async function registerOne(page: Page, slug: string): Promise<Registered> {
  // Each collection starts from a fresh page load, the way an operator returns
  // to the queue: no pane or scroll state is left over from the last one.
  await openStudio(page);
  await page.getByTestId('studio-tab-collections').click();
  const row = page.locator(`[data-testid="studio-review-row"][data-collection-slug="${slug}"]`);
  await expect(row).toBeVisible();
  const collection = (await row.getByTestId('studio-review-open').innerText()).trim();
  await row.getByTestId('studio-review-open').click();

  // Only sketches whose file the scan actually found.
  await page.getByTestId('studio-sketch-filter').selectOption('file');
  const firstSketch = page.getByTestId('studio-sketch-row').first();
  await expect(firstSketch).toBeVisible();
  await firstSketch.click();

  const pane = page.getByTestId('studio-sketch');
  await expect(pane).toBeVisible();
  const sketchId = await pane.getAttribute('data-sketch-id');
  expect(sketchId).toBeTruthy();
  // The pane really belongs to the collection that was opened.
  const expectedPrefix = slug.replace(/^handbook-/, '').toUpperCase();
  expect(await pane.innerText()).toContain(expectedPrefix);

  // The browser must decode the real file before its dimensions can be
  // registered; a poster or an error state would fail here.
  const video = page.getByTestId('studio-take-video').first();
  await expect(video).toBeVisible();
  await expect
    .poll(() => video.evaluate((element: HTMLVideoElement) => element.readyState))
    .toBeGreaterThanOrEqual(2);
  const measured = await video.evaluate((element: HTMLVideoElement) => ({
    width: element.videoWidth,
    height: element.videoHeight,
    duration: element.duration,
  }));
  expect(measured.width).toBeGreaterThan(0);
  expect(measured.height).toBeGreaterThan(0);

  // A chapter the archive rendered twice lists two takes; registering the
  // first is enough, and the second stays an alternative.
  await page.getByTestId('studio-register-scanned-file').first().click();
  await expect(page.getByTestId('studio-takes')).toContainText('measured on this server', { timeout: 20_000 });
  await page.getByTestId('studio-select-take').first().click();
  await expect(page.getByTestId('studio-takes')).toContainText('selected');
  await page.getByTestId('studio-approve-take').first().click();
  await expect(page.getByTestId('studio-takes')).toContainText('approved');

  await page.getByTestId('studio-explanation').fill(
    'Registered from the folder scan. Ten seconds, one continuous shot, and the file never moved.',
  );
  await page.getByTestId('studio-save-explanation').click();
  await expect(page.getByTestId('studio-publish-ready')).toBeVisible();
  await page.getByTestId('studio-publish').click();
  await expect(page.getByTestId('studio-publish')).toBeDisabled();

  // Read back what the server recorded, with the same bearer the Studio uses.
  const detail = await page.evaluate(
    async ({ id, token }) => {
      const response = await fetch(`/api/studio/sketches/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      return response.json();
    },
    { id: sketchId!, token: 'dev-owner' },
  );
  const take = detail.sketch.takes.find((entry: { asset: unknown }) => entry.asset) as {
    asset: { url: string; sha256: string; bytes: number };
    localFile: { sha256: string; relPath: string; mediaUrl: string };
  };
  expect(take, 'the registered take is returned with its asset').toBeTruthy();
  expect(take.asset.sha256).toHaveLength(64);

  return {
    collection,
    slug,
    code: detail.sketch.code,
    sketchId: sketchId!,
    assetUrl: take.asset.url,
    assetSha: take.asset.sha256,
    assetBytes: take.asset.bytes,
    localSha: take.localFile.sha256,
    localPath: take.localFile.relPath,
    duration: measured.duration,
  };
}

test.describe('real files', () => {
  test('register three scanned files and play the same bytes on the public page', async ({ page, request }) => {
    test.setTimeout(360_000);
    await openStudio(page);

    const registered: Registered[] = [];
    for (const slug of ['handbook-conflict-avoidant', 'handbook-angry-one', 'handbook-hypochondriac']) {
      registered.push(await registerOne(page, slug));
      // Leave the sketch pane and publish the collection it belongs to.
      await page.getByRole('button', { name: /Back to the collection/i }).first().click();
      await page.getByTestId('studio-publish-collection').click();
      await expect(page.getByTestId('studio-publish-collection')).toBeEnabled();
    }

    for (const entry of registered) {
      expect(entry.assetBytes, `${entry.code} byte count`).toBeGreaterThan(100_000);
      // The digest recorded at registration is the digest the scan computed
      // from the file on disk — the bytes were actually read.
      expect(entry.assetSha, `${entry.code} digest`).toBe(entry.localSha);

      // 1 — the served object answers a range request like a video server.
      const ranged = await request.get(entry.assetUrl, { headers: { Range: 'bytes=0-1023' } });
      expect(ranged.status(), `${entry.code} range status`).toBe(206);
      expect(ranged.headers()['content-type']).toContain('video/mp4');
      expect(ranged.headers()['content-range']).toMatch(new RegExp(`^bytes 0-1023/${entry.assetBytes}$`));
      expect((await ranged.body()).length).toBe(1024);

      // 2 — the whole object hashes to the registered digest.
      const full = await request.get(entry.assetUrl);
      expect(full.status()).toBe(200);
      const body = await full.body();
      expect(body.length).toBe(entry.assetBytes);
      expect(createHash('sha256').update(body).digest('hex')).toBe(entry.assetSha);
    }

    // 3 — each clip plays on the public page, from the same three collections.
    await page.goto('/#/events');
    await acknowledgeDisclosure(page);
    for (const entry of registered) {
      const card = page.getByTestId('event-card').filter({ hasText: entry.collection });
      await expect(card).toBeVisible();
      await card.click();

      const option = page.getByTestId('event-sketch-option').filter({ hasText: entry.code });
      await expect(option).toBeVisible();
      await option.click();

      const video = page.locator('[data-testid="event-stage"] video');
      await expect(video).toBeVisible();
      await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.readyState)).toBeGreaterThanOrEqual(2);
      const duration = await video.evaluate((element: HTMLVideoElement) => element.duration);
      expect(duration, `${entry.code} duration`).toBeGreaterThan(9);
      expect(duration, `${entry.code} duration`).toBeLessThan(12);
      expect(await video.evaluate((element: HTMLVideoElement) => element.videoWidth)).toBeGreaterThan(0);

      await video.evaluate(async (element: HTMLVideoElement) => {
        element.muted = true;
        await element.play();
      });
      await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.4);
      expect(await video.evaluate((element: HTMLVideoElement) => !element.paused)).toBe(true);

      await page.getByTestId('events-back').click();
      await expect(page.getByTestId('events-index')).toBeVisible();
    }

    await page.screenshot({ path: 'docs/video-system/shots/playback-public.png', fullPage: true });

    // Report the three digests so a later run can be compared.
    console.log(
      registered
        .map((entry) => `${entry.slug} ${entry.code} ${entry.assetSha.slice(0, 12)} ${entry.assetBytes}B ${entry.duration.toFixed(2)}s`)
        .join('\n'),
    );
  });
});
