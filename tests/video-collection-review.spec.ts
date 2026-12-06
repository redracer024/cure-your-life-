/**
 * The collection review workflow, through the browser an operator uses.
 *
 * It runs against a copy of the real catalog (64 collections), so the clicks are
 * the same ones a person would make at the real queue:
 *
 *   confirm a batch together -> undo -> rename one and see the archive's own
 *   words preserved -> reject -> reopen -> split a collection -> undo the split
 *   -> read the publish-ready queue.
 *
 * Nothing is published, and no source video or file metadata is touched. Every
 * write lands in `.local/video-catalog/review-e2e.json`.
 */
import { expect, test } from '@playwright/test';

async function acknowledgeDisclosure(page: import('@playwright/test').Page) {
  const button = page.getByRole('button', { name: 'I understand and acknowledge' });
  if (await button.isVisible().catch(() => false)) await button.click();
}

test.describe('collection review', () => {
  test('confirm, undo, rename, reject, split and the publish queue', async ({ page }) => {
    await page.goto('/?studio=1');
    await acknowledgeDisclosure(page);
    await page.getByTestId('studio-dev-owner').click();
    await page.getByTestId('studio-tab-collections').click();

    const rows = page.getByTestId('studio-review-row');
    await expect(rows).toHaveCount(64);

    // Slugs rather than titles: a row being renamed replaces its title with an
    // input, and the row must still be findable while that is open.
    const rowFor = (slug: string) => page.locator(`[data-testid="studio-review-row"][data-collection-slug="${slug}"]`);

    // 1 — the queue is honest about what it does not know ---------------------
    const weakRows = page.locator('[data-testid="studio-review-row"][data-confidence="weak"]');
    await expect(weakRows.first()).toBeVisible();
    // The token-titled proposals are the ones a person must look at first.
    for (const slug of ['fe', 'nk', 'nkg', 'lsb', 'new', 'handbook-app', 'handbook-avo', 'handbook-mar', 'handbook-perf', 'handbook-proc', 'handbook-self']) {
      await expect(rowFor(slug)).toHaveAttribute('data-confidence', 'weak');
    }
    await page.screenshot({ path: 'docs/video-system/shots/review-collections.png', fullPage: true });

    // 2 — confirming a batch together ----------------------------------------
    await rowFor('the-last-supper').getByTestId('studio-review-select').check();
    await rowFor('noah-s-ark').getByTestId('studio-review-select').check();
    await page.getByTestId('studio-review-bulk-confirm').click();

    await expect(rowFor('the-last-supper').getByTestId('studio-review-state')).toHaveText('confirmed');
    await expect(rowFor('noah-s-ark').getByTestId('studio-review-state')).toHaveText('confirmed');
    await expect(page.getByTestId('studio-review-history').getByTestId('studio-review-decision').first()).toBeVisible();

    // 3 — undo the batch, one row at a time ----------------------------------
    await rowFor('noah-s-ark').getByTestId('studio-review-undo').click();
    await expect(rowFor('noah-s-ark').getByTestId('studio-review-state')).toHaveText('proposed');
    await rowFor('the-last-supper').getByTestId('studio-review-undo').click();
    await expect(rowFor('the-last-supper').getByTestId('studio-review-state')).toHaveText('proposed');

    // 4 — rename keeps the archive's own words -------------------------------
    await rowFor('handbook-avo').getByTestId('studio-review-rename').click();
    await rowFor('handbook-avo').getByTestId('studio-review-rename-input').fill('The Avoider');
    await rowFor('handbook-avo').getByTestId('studio-review-save-rename').click();
    const renamed = rowFor('handbook-avo');
    await expect(renamed).toBeVisible();
    await expect(renamed.getByTestId('studio-review-proposed')).toContainText('archive said “Avo”');
    await renamed.screenshot({ path: 'docs/video-system/shots/review-renamed-row.png' });
    await renamed.getByTestId('studio-review-undo').click();
    await expect(rowFor('handbook-avo')).toBeVisible();

    // 5 — reject, then reopen ------------------------------------------------
    // Rejected rows leave the working queue; the toggle keeps them reviewable.
    await page.getByTestId('studio-review-show-inactive').click();
    await rowFor('handbook-mar').getByTestId('studio-review-reject').click();
    await expect(rowFor('handbook-mar').getByTestId('studio-review-state')).toHaveText('rejected');
    await rowFor('handbook-mar').getByTestId('studio-review-reopen').click();
    await expect(rowFor('handbook-mar').getByTestId('studio-review-state')).toHaveText('proposed');
    await rowFor('handbook-mar').getByTestId('studio-review-undo').click();

    // 6 — split a wrongly grouped collection ---------------------------------
    await rowFor('the-last-supper').getByTestId('studio-review-open').click();
    await expect(page.getByTestId('studio-collection-meta')).toContainText('strong evidence');
    const splitBoxes = page.getByTestId('studio-split-select');
    await splitBoxes.nth(0).check();
    await splitBoxes.nth(1).check();
    await page.getByTestId('studio-split-title').fill('Last Supper Extras');
    await page.getByTestId('studio-split-apply').click();
    await expect(page.getByTestId('studio-split-panel')).toHaveCount(0);

    await page.getByTestId('studio-back').click();
    const splitRow = page.locator('[data-testid="studio-review-row"]').filter({ hasText: 'Last Supper Extras' });
    await expect(splitRow).toBeVisible();
    await expect(splitRow.getByTestId('studio-review-counts')).toContainText('2 sketches');

    // The split is undoable from the collection it came from.
    await rowFor('the-last-supper').getByTestId('studio-review-undo').click();
    await expect(page.locator('[data-testid="studio-review-row"]').filter({ hasText: 'Last Supper Extras' })).toHaveCount(0);
    await expect(rowFor('the-last-supper').getByTestId('studio-review-counts')).toContainText('25 sketches');

    // 7 — the publish queue says exactly what is missing ---------------------
    await page.getByTestId('studio-tab-queue').click();
    const queue = page.getByTestId('studio-publish-queue');
    await expect(queue).toBeVisible();
    await expect(queue.getByTestId('studio-queue-empty')).toContainText('No sketch is publishable yet');
    await expect(queue.getByTestId('studio-queue-blocker').filter({ hasText: 'no take has been selected' })).toBeVisible();
    await page.screenshot({ path: 'docs/video-system/shots/publish-queue.png', fullPage: true });

    // Nothing on this path published anything.
    await page.getByTestId('studio-tab-collections').click();
    await expect(page.getByTestId('studio-counts')).toBeVisible();
  });
});
