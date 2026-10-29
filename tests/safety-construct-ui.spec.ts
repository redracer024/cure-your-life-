/**
 * Focused Safety Construct UI flow (Genre 11 — brief §73).
 *
 * One test, Chromium only (playwright.safety-construct.config.ts):
 *   home → Relationship Lab → Safety & Harm → browse (content-class badge,
 *   draft state, narrators) → open Trauma Bonder (badge, title, Moth,
 *   responsibility/safety, Satirical Guide body, Recovery body, unscored
 *   Reflection, Related) → back → open Predator (title, Angler, both books)
 *   → public home search returns zero hits for both unpublished constructs
 *   (publication exclusion §30/§72) with a positive control query.
 */
import { test, expect, type Page } from '@playwright/test';

const BADGE = 'Safety Construct — recognition, not a diagnosis or a label for a person';

async function dismissDisclaimer(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

test('Lab → Safety & Harm → Trauma Bonder + Predator detail, guides, badges, search exclusion', async ({ page }) => {
  await dismissDisclaimer(page);

  // Home → Relationship Lab (primary mode card).
  const modes = page.locator('[aria-labelledby="home-modes-heading"]');
  await modes.getByRole('button', { name: /Relationship Lab/ }).click();
  await expect(page.getByRole('heading', { name: /Communication, context, and patterns/i })).toBeVisible();

  // Relationship Lab → Safety & Harm.
  await page.getByRole('button', { name: /Safety & Harm/ }).click();
  await expect(page.getByRole('heading', { name: 'Safety Constructs', exact: true })).toBeVisible();
  await expect(page.getByText(BADGE).first()).toBeVisible();

  // Browse: both cards with visible titles, content-class badge, narrators,
  // and honest draft state. NOT labeled Pattern or Relationship Dynamic.
  await expect(page.getByRole('button', { name: /Trauma Bonder/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Predator/ })).toBeVisible();
  await expect(page.getByText('Narrator: Moth').first()).toBeVisible();
  await expect(page.getByText('Narrator: Angler').first()).toBeVisible();
  await expect(page.getByText('Needs review · not published').first()).toBeVisible();
  await expect(page.getByText('Relationship Dynamic —')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Pattern Dictionary/ })).toHaveCount(0);

  // Open Trauma Bonder.
  await page.getByRole('button', { name: /Trauma Bonder/ }).click();
  await expect(page.getByRole('heading', { name: 'Trauma Bonder', exact: true })).toBeVisible();
  await expect(page.getByText(BADGE).first()).toBeVisible();
  await expect(page.getByText('Human safety review required')).toBeVisible();
  await expect(page.getByText('Not published — editorial preview only')).toBeVisible();
  // Persistent responsibility framing + safety context in Overview.
  await expect(page.getByRole('heading', { name: 'Responsibility and safety' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Context and safety' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Distinctions' })).toBeVisible();
  // Aliases surface as aliases — the visible title stays Trauma Bonder.
  await expect(page.getByText(/Also called/)).toBeVisible();

  // Overview narrator: Moth, framed as fictional metaphor.
  await expect(page.getByRole('heading', { name: 'Narrator: Moth' })).toBeVisible();
  await expect(page.getByText(/fictional character and narrative metaphor/)).toBeVisible();

  // Satirical Guide — full manuscript body renders.
  await page.getByRole('button', { name: 'Satirical Guide' }).click();
  await expect(page.getByRole('heading', { name: 'The Promise Has Been Filed as Completed Repair' })).toBeVisible();
  await expect(page.getByText('Welcome to the Promise Review Office.').first()).toBeVisible();
  await expect(page.getByText('Chapter 1: A Warm Message Arrives')).toBeVisible();

  // Recovery Guide — full manuscript body renders.
  await page.getByRole('button', { name: 'Recovery Guide' }).click();
  await expect(page.getByRole('heading', { name: 'You Can Love Them and Still Review the Harm' })).toBeVisible();
  await expect(page.getByText('Chapter 1: Describe What Happened Plainly')).toBeVisible();

  // Reflection — unscored, explicitly no diagnosis / no score.
  await page.getByRole('button', { name: 'Reflection', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Unscored reflection' })).toBeVisible();
  await expect(page.getByText(/No scores, no percentages, no severity, no diagnosis/)).toBeVisible();

  // Related — typed links with the "not a person pattern" framing.
  await page.getByRole('button', { name: 'Related', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Related person patterns' })).toBeVisible();
  await expect(page.getByText(/a Safety Construct is not a person pattern/)).toBeVisible();

  // Never labeled as the other content classes.
  await expect(page.getByText('Relationship Dynamic —')).toHaveCount(0);

  // Back to browse → open Predator.
  await page.getByRole('button', { name: 'Back to Safety Constructs' }).click();
  await expect(page.getByRole('heading', { name: 'Safety Constructs', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Predator/ }).click();
  await expect(page.getByRole('heading', { name: 'Predator', exact: true })).toBeVisible();
  await expect(page.getByText(BADGE).first()).toBeVisible();
  await expect(page.getByText('Human safety review required')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Narrator: Angler' })).toBeVisible();
  await page.getByRole('button', { name: 'Satirical Guide' }).click();
  await expect(page.getByRole('heading', { name: 'The Welcome Light Has Terms and Conditions' })).toBeVisible();
  await expect(page.getByText("Chapter 1: Advertise a Person You Won't Actually Be")).toBeVisible();
  await page.getByRole('button', { name: 'Recovery Guide' }).click();
  await expect(page.getByRole('heading', { name: 'Stop the Leverage. Restore the Choice.' })).toBeVisible();

  // §72: public home search never surfaces the unpublished constructs.
  await dismissDisclaimer(page);
  const search = page.locator('#home-global-search');
  // Positive control: the search itself works.
  await search.fill('message lab');
  await expect(page.locator('#home-search-results [role="option"]').first()).toBeVisible();
  // Unpublished safety content: zero hits of any type.
  for (const query of ['trauma bonder', 'predator', 'predatory exploitation', 'trauma bond']) {
    await search.fill(query);
    await expect(page.locator('#home-search-results [role="option"]')).toHaveCount(0);
  }
});
