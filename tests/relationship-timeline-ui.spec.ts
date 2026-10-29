import { test, expect } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

const ackMedicalNotice = async (page: import('@playwright/test').Page) => {
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
};

const navigate = async (page: import('@playwright/test').Page, label: string) => {
  // The compact strip is grouped; the helper opens the owning group's sheet.
  const button = await sectionDestination(page, label);
  await expect(button).toBeVisible();
  await button.focus();
  await button.press('Enter');
};

const overflow = async (page: import('@playwright/test').Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

test('timeline is reachable from Relationship Lab, My BodySignal, and unified search', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);

  // Relationship Lab link
  await navigate(page, 'Relationships');
  await expect(page.getByRole('heading', { name: /Communication, context, and patterns/i })).toBeVisible();
  await page.getByRole('button', { name: /Relationship Timeline/ }).click();
  await expect(page.getByRole('heading', { name: 'Relationship Timeline' })).toBeVisible();
  await expect(page.getByText('No relationship events recorded yet.')).toBeVisible();
  await overflow(page);

  // My BodySignal link
  await navigate(page, 'My Space');
  await expect(page.getByRole('heading', { name: /Your relationships over time/ })).toBeVisible();
  await page.getByRole('button', { name: 'Open timeline' }).click();
  await expect(page.getByRole('heading', { name: 'Relationship Timeline' })).toBeVisible();

  // Unified search
  await navigate(page, 'Home');
  const search = page.getByRole('combobox', { name: 'Search BodySignal' });
  await search.fill('relationship timeline');
  await expect(page.getByRole('listbox', { name: 'Search results' })).toBeVisible();
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Relationship Timeline' })).toBeVisible();
});

test('manual events, filters, chronology, and detail expansion work', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Timeline');
  await expect(page.getByRole('heading', { name: 'Relationship Timeline' })).toBeVisible();
  const filters = page.getByRole('region', { name: 'Timeline filters' });

  // Add a manual event.
  await filters.getByRole('button', { name: 'Add an event' }).click();
  const form = page.getByRole('form', { name: 'Add a timeline event' });
  await expect(form).toBeVisible();
  await form.getByLabel('Short description').fill('We argued about the weekend plan');
  await form.getByLabel('Event type').selectOption('conflict');
  await form.getByLabel(/How did this leave you feeling afterward/).selectOption('worse');
  await form.getByLabel(/How activated did your body feel/).selectOption('flooded');
  await form.getByRole('button', { name: 'Add to timeline' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Event added to your timeline/ })).toBeVisible();

  const timeline = page.getByRole('list', { name: 'Timeline events' });
  await expect(timeline.getByText('We argued about the weekend plan')).toBeVisible();
  await expect(timeline.getByText('Afterward: Worse')).toBeVisible();
  await expect(timeline.getByText('Body: Flooded')).toBeVisible();

  // Expand details.
  await timeline.getByRole('button', { name: 'Show details' }).first().click();
  await expect(timeline.getByText('Observed', { exact: true })).toBeVisible();
  await expect(timeline.getByRole('button', { name: 'Edit event' })).toBeVisible();
  await expect(timeline.getByRole('button', { name: 'Delete event' })).toBeVisible();
  await overflow(page);

  // Add a second, older event then toggle chronology.
  await filters.getByRole('button', { name: 'Add an event' }).click();
  const form2 = page.getByRole('form', { name: 'Add a timeline event' });
  await form2.getByLabel('Short description').fill('Apologized for the argument');
  await form2.getByLabel('Event type').selectOption('repair');
  await form2.getByLabel(/Date and time/).fill('2020-01-01T09:00');
  await form2.getByRole('button', { name: 'Add to timeline' }).click();
  await expect(timeline.getByText('Apologized for the argument')).toBeVisible();

  const firstTitleNewest = await timeline.locator('li').first().innerText();
  expect(firstTitleNewest).toContain('We argued');
  await page.getByRole('button', { name: 'Oldest first' }).click();
  const firstTitleOldest = await timeline.locator('li').first().innerText();
  expect(firstTitleOldest).toContain('Apologized');

  // Filter by event type.
  await filters.getByLabel('Event type').selectOption('repair');
  await expect(timeline.getByText('Apologized for the argument')).toBeVisible();
  await expect(timeline.getByText('We argued about the weekend plan')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(timeline.getByText('We argued about the weekend plan').first()).toBeVisible();

  // Descriptive pattern summary, and it must not diagnose or score.
  const summary = page.getByRole('region', { name: 'What keeps showing up' });
  await expect(summary).toBeVisible();
  await expect(summary).not.toContainText(/toxic|narciss|health score|compatibility/i);

  // Delete the manual event.
  await timeline.getByRole('button', { name: 'Show details' }).first().click();
  await timeline.getByRole('button', { name: 'Delete event' }).first().click();
  await expect(page.getByRole('status').filter({ hasText: /Manual event deleted/ })).toBeVisible();
});

test('saved Message Lab and Pause records appear as derived timeline events', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);

  // Create a person, then a pause linked to them (pause requires no AI).
  await navigate(page, 'Pause');
  await expect(page.getByRole('heading', { name: 'Pause / No Contact' })).toBeVisible();
  const personGroup = page.getByRole('group', { name: /Relationship context/ });
  await personGroup.getByRole('button', { name: 'Add a saved person' }).click();
  await personGroup.getByLabel('Name or private label').fill('Timeline Person');
  await personGroup.getByRole('button', { name: 'Save person' }).click();
  await expect(personGroup.getByRole('status')).toContainText('Person context saved');
  await page.getByRole('button', { name: 'Start this pause' }).click();
  await expect(page.getByText('Pause saved on this device.')).toBeVisible();

  await navigate(page, 'Timeline');
  const timeline = page.getByRole('list', { name: 'Timeline events' });
  await expect(timeline.getByText('Pause / No Contact').first()).toBeVisible();
  await expect(timeline.getByText(/Took space/).first()).toBeVisible();
  await timeline.getByRole('button', { name: 'Show details' }).first().click();
  await expect(timeline.getByText('Pause state:')).toBeVisible();

  // Source filter: pauses only.
  await page.getByLabel('Source').selectOption('pauses');
  await expect(timeline.getByText('Pause / No Contact').first()).toBeVisible();
  await page.getByLabel('Source').selectOption('messages');
  await expect(page.getByText('No events match these filters.')).toBeVisible();
});

test('timeline avoids horizontal overflow and keeps controls usable at target viewports', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await navigate(page, 'Timeline');
    await expect(page.getByRole('heading', { name: 'Relationship Timeline' })).toBeVisible();
    const filters = page.getByRole('region', { name: 'Timeline filters' });
    await expect(filters.getByLabel('Person')).toBeVisible();
    await expect(filters.getByLabel('Event type')).toBeVisible();
    await expect(filters.getByLabel('Source')).toBeVisible();
    await expect(filters.getByRole('button', { name: 'Newest first' })).toBeVisible();
    await expect(filters.getByRole('button', { name: 'Oldest first' })).toBeVisible();
    await expect(filters.getByRole('button', { name: 'Add an event' })).toBeVisible();
    await overflow(page);

    await filters.getByRole('button', { name: 'Add an event' }).click();
    const form = page.getByRole('form', { name: 'Add a timeline event' });
    await expect(form).toBeVisible();
    await form.getByLabel('Short description').fill('A long but readable description that should wrap safely at small widths without causing overflow. '.repeat(4));
    await overflow(page);
    await page.getByRole('button', { name: 'Cancel' }).click();
  }
});
