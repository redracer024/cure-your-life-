import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

// Focused §49 check for the Distance/Withdrawal batch import:
// DEV editorial drafts section → one newly imported pair (The Self-Silencer)
// → Satirical Guide reader (ledger stage: Needs review, Not published)
// → back → Recovery Guide reader → back → no crash → no accidental save.
// (One pair only, per the task: "Do not browser-test all six pairs individually".)

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

// `Dynamics` lives in the Explore group on the compact strip, so locating it
// opens that group's sheet first.
const dynamicsButton = (page: Page) => sectionDestination(page, 'Dynamics');

async function goDynamics(page: Page) {
  await (await dynamicsButton(page)).click();
  const libraryHeading = page.getByRole('heading', {
    name: 'Patterns, guides, and what to do instead',
  });
  if (!(await libraryHeading.isVisible().catch(() => false))) {
    await page
      .getByRole('navigation', { name: 'Section navigation' })
      .getByRole('button', { name: 'Home', exact: true })
      .click();
    await expect(page.getByRole('heading', { name: 'What feels most important today?' })).toBeVisible();
    await (await dynamicsButton(page)).click();
  }
  await expect(libraryHeading).toBeVisible();
}

test('silenced one pair previews in DEV as Needs review and Not published', async ({ page }) => {
  // The DEV preview list now renders the whole imported library (214 records),
  // so the initial mount of that list takes longer to settle before a card can
  // be clicked. Assertions are unchanged.
  test.slow();
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  // Production-like unified search: the unpublished pair never returns results (§51).
  await bringAppUp(page);
  const search = page.getByLabel('Search BodySignal');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await search.fill('art of the void');
  await expect(listbox).not.toContainText('The Art of the Void');
  await search.fill('a voice with choices');
  await expect(listbox).not.toContainText('A Voice With Choices');
  await search.fill('');

  // DEV editorial drafts section lists both guides at the ledger-derived stage.
  await goDynamics(page);
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await expect(draftsSection.getByText('Development preview')).toBeVisible();
  // The DEV preview list now loads the entire imported library (148
  // manuscripts parsed on demand), so the entries need a longer allowance than
  // the default 5s. Nothing about what is asserted changes.
  await expect(draftsSection.getByRole('button', { name: 'The Art of the Void' })).toBeVisible({ timeout: 20_000 });
  await expect(draftsSection.getByRole('button', { name: 'A Voice With Choices' })).toBeVisible();
  await expect(draftsSection.getByText('Needs review', { exact: true }).first()).toBeVisible();
  await expect(draftsSection.getByText('Not published', { exact: true }).first()).toBeVisible();

  // Satirical reader: needs-review + not published, no save action anywhere.
  await draftsSection.getByRole('button', { name: 'The Art of the Void' }).click();
  await expect(page.getByRole('heading', { name: 'The Art of the Void' })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save to My BodySignal' })).toHaveCount(0);

  // Recovery handoff from inside the reader (the established DEV path).
  const flip = page.locator('main section:has(#flip-heading)');
  await flip.getByRole('button', { name: /Open the recovery guide: A Voice With Choices/ }).click();
  await expect(page.getByRole('heading', { name: 'A Voice With Choices' })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 2: Check Safety, Power, and Access' })).toBeVisible();

  // Back exits the reader reliably.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();

  // No crash.
  expect(pageErrors).toEqual([]);
});
