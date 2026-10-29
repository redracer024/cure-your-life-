/**
 * Focused Relationship Dynamics UI flow (Genre 10 — brief §58).
 *
 * One test, Chromium only (playwright.relationship-dynamics.config.ts):
 *   home → Relationship Lab → Relationship Dynamics browse → open
 *   Demand-Withdraw → Understand / Loop Map / Repair / Safety modules render,
 *   the "Relationship Dynamic" content-class badge shows, the draft editorial
 *   badge shows, the pinned safety banner is present, and the unified search
 *   never surfaces the unpublished dynamic (draft route exists only in this
 *   dev/editorial context).
 */
import { test, expect, type Page } from '@playwright/test';

const BADGE = 'Relationship Dynamic — what happens between people, not a label for a person';

async function dismissDisclaimer(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

test('Relationship Lab → Dynamics → Demand-Withdraw: modules, badges, safety banner, search exclusion', async ({ page }) => {
  await dismissDisclaimer(page);

  // Home → Relationship Lab (primary mode card).
  const modes = page.locator('[aria-labelledby="home-modes-heading"]');
  await modes.getByRole('button', { name: /Relationship Lab/ }).click();
  await expect(page.getByRole('heading', { name: /Communication, context, and patterns/i })).toBeVisible();

  // Relationship Lab → Relationship Dynamics browse.
  await page.getByRole('button', { name: /Relationship Dynamics/ }).click();
  await expect(page.getByRole('heading', { name: 'Relationship Dynamics', exact: true })).toBeVisible();
  await expect(page.getByText(BADGE).first()).toBeVisible();

  // All three imported dynamics are listed with draft state; the two
  // non-imported roster entries are not.
  await expect(page.getByRole('button', { name: /The Demand-Withdraw Loop/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /The Drama Triangle/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /The Pursuer-Distancer Loop/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Trauma Bond/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Enabler\/Martyr/ })).toHaveCount(0);

  // Open Demand-Withdraw.
  await page.getByRole('button', { name: /The Demand-Withdraw Loop/ }).click();
  await expect(page.getByRole('heading', { name: /The Demand-Withdraw Loop/ })).toBeVisible();
  await expect(page.getByText(BADGE).first()).toBeVisible();
  // Honest draft state (editorial preview in dev; never published).
  await expect(page.getByText('Not published — editorial preview only')).toBeVisible();
  await expect(page.getByText('Editorial review required')).toBeVisible();

  // Persistent safety banner with the pinned override.
  await expect(page.getByText('Safety override', { exact: true })).toBeVisible();
  await expect(page.getByText(/If coercion, violence, sexual coercion, stalking, threats, intimidation/).first()).toBeVisible();

  const tabs = page.getByRole('navigation', { name: 'Dynamic sections' });

  // Understand (default): teaching center + module body.
  await expect(page.getByLabel('understand section').getByText('A recurring issue-engagement sequence in which pressing for discussion')).toBeVisible();
  await expect(page.getByText('When the Issue Gets Lost in the Chase')).toBeVisible();

  // Loop Map module.
  await tabs.getByRole('button', { name: /Loop Map/ }).click();
  await expect(page.getByText('Follow the Unfinished Issue')).toBeVisible();
  await expect(page.getByText('An issue remains unresolved.')).toBeVisible();

  // Repair module.
  await tabs.getByRole('button', { name: /^Repair/ }).click();
  await expect(page.getByText('Make a Response Possible', { exact: false })).toBeVisible();

  // Safety module (tab), including the pinned override inside the body.
  await tabs.getByRole('button', { name: /^Safety/ }).click();
  await expect(page.getByText('Safety Comes Before the Discussion')).toBeVisible();

  // Positions module: two position cards, not identity chips.
  await tabs.getByRole('button', { name: /^Positions/ }).click();
  await expect(page.getByText('Pressing position', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Withdrawing position', { exact: false }).first()).toBeVisible();

  // Related tab: person-pattern refs resolve by title.
  await tabs.getByRole('button', { name: /^Related/ }).click();
  await expect(page.getByText('Related person patterns')).toBeVisible();

  // Search exclusion: the unpublished dynamic never appears in unified search.
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  }
  await page.locator('#home-global-search').fill('demand-withdraw');
  await expect(page.getByRole('option', { name: /The Demand-Withdraw Loop/ })).toHaveCount(0);
  await page.locator('#home-global-search').fill('drama triangle');
  await expect(page.getByRole('option', { name: /The Drama Triangle/ })).toHaveCount(0);
});
