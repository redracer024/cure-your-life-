import { test, expect } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

const ackMedicalNotice = async (page: import('@playwright/test').Page, expectedToAppear = true) => {
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (expectedToAppear) {
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  }
  await expect(dialog).toBeHidden();
};
const navigate = async (page: import('@playwright/test').Page, label: string) => {
  // The compact strip is grouped; the helper opens the owning group's sheet.
  const button = await sectionDestination(page, label);
  await expect(button).toBeVisible();
  await button.focus();
  await button.press('Enter');
};
const overflow = async (page: import('@playwright/test').Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);


const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

test('unified Home search routes by keyboard across existing local content domains', async ({ page }) => {
  // Six full search-and-route round-trips plus empty-query checks: the steps
  // are the assertion, the budget just covers a cold dev server (same reason
  // the overflow test below carries its own timeout).
  test.setTimeout(120_000);
  await page.goto('/');
  await ackMedicalNotice(page);
  const cases = [
    { query: 'migraine', destination: 'dictionary', expected: /Migraine/i },
    { query: 'controller', destination: 'patterns', expected: /Controller/i },
    { query: 'reassurance', destination: 'attachment', expected: /Attachment Dynamics/i },
    { query: 'message lab', destination: 'messageLab', expected: /Message Lab/i },
    { query: 'calm my body', destination: 'regulation', expected: /What would help right now\?/i },
    { query: 'somatic journal', destination: 'journal', expected: /Somatic/i },
  ];
  for (const item of cases) {
    await navigate(page, 'Home');
    const search = page.getByRole('combobox', { name: 'Search BodySignal' });
    await search.fill(item.query);
    await expect(page.getByRole('listbox', { name: 'Search results' })).toBeVisible();
    await search.press('Enter');
    await expect(page.getByRole('heading', { name: item.expected }).first()).toBeVisible();
    await overflow(page);
  }
  await navigate(page, 'Home');
  const search = page.getByRole('combobox', { name: 'Search BodySignal' });
  await search.fill('   ');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await search.fill('unmatchable-zzq');
  await expect(page.getByText(/No local results found/i)).toBeVisible();
  await search.press('Escape');
  await expect(search).toHaveValue('');
});

test('scripts operate locally and hand off the edited text without analyzing automatically', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/message-lab', async (route) => { requests++; await route.abort(); });
  await page.goto('/');
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Search BodySignal' })).toBeVisible();
  await navigate(page, 'Scripts');
  await expect(page.getByRole('heading', { name: 'Safe Scripts' })).toBeVisible();
  await expect(page.getByLabel('What do you need to say?').locator('option')).toHaveCount(19);
  const edit = page.getByRole('textbox', { name: 'Edit your script' });
  await edit.fill('Edited locally: I need a little more time, then I will follow up tomorrow.');
  await page.getByRole('button', { name: 'Check this message' }).click();
  const message = page.getByRole('textbox', { name: /What are you thinking of sending/i });
  await expect(message).toHaveValue('Edited locally: I need a little more time, then I will follow up tomorrow.');
  expect(requests).toBe(0);
});

test('Speak to the Void release clears unsent draft; journal and Message Lab actions are explicit', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/message-lab', async (route) => { requests++; await route.abort(); });
  await page.goto('/');
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
  await navigate(page, 'Unsent');
  await expect(page.getByRole('heading', { name: 'Speak to the Void' })).toBeVisible();
  const draft = page.getByRole('textbox', { name: 'Write what you wish you could say.' });
  await draft.fill('A private unsent text that should not persist anywhere.');
  await page.getByRole('button', { name: 'Release it' }).click();
  await expect(draft).toHaveValue('');
  await expect(page.getByRole('status').filter({ hasText: /cleared and was not saved or sent/i })).toBeVisible();
  await expect(page.getByText('A private unsent text that should not persist anywhere.')).toHaveCount(0);
  expect(requests).toBe(0);

  await draft.fill('Explicit journal save content.');
  await page.getByRole('button', { name: 'Save as private reflection' }).click();
  await expect(page.getByRole('heading', { name: 'Somatic' }).first()).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
  await navigate(page, 'Unsent');
  await draft.fill('Original that must be preserved on handoff.');
  await page.getByRole('button', { name: 'Turn this into a calmer message' }).click();
  await expect(page.getByRole('textbox', { name: /What are you thinking of sending/i })).toHaveValue('Original that must be preserved on handoff.');
  expect(requests).toBe(0);
});

test('pause review timer persists and reaches regulation, history links, and empty states stay truthful', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Pause');
  await expect(page.getByRole('heading', { name: 'Pause / No Contact' })).toBeVisible();
  await page.getByRole('button', { name: 'Start this pause' }).click();
  await expect(page.getByText('Pause saved on this device.')).toBeVisible();
  await expect(page.getByRole('timer')).toContainText(/until check-in|Check-in point|No check-in/);
  await page.reload();
  await ackMedicalNotice(page, false);
  await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
  await navigate(page, 'Pause');
  await expect(page.getByRole('heading', { name: /Active pauses/ })).toBeVisible();
  await page.getByRole('button', { name: 'Trigger Reset' }).click();
  await expect(page.getByRole('heading', { name: 'What would help right now?' })).toBeVisible();

  await navigate(page, 'My Space');
  await expect(page.getByRole('heading', { name: 'Recent message checks' })).toBeVisible();
  await expect(page.getByText('No saved message checks yet.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'People & relationships' })).toBeVisible();
});

test('toolkit destinations and key controls avoid horizontal overflow at target viewport sizes', async ({ page }) => {
  // This loop visits ten destinations at four viewports. The grouped compact
  // navigation costs one extra tap per destination, so the run legitimately
  // needs more than the 30s default — the behaviour is unchanged, the budget is.
  test.setTimeout(150_000);
  await page.goto('/');
  await ackMedicalNotice(page);
  for (const viewport of viewports) {
    await navigate(page, 'Home');
    await page.setViewportSize(viewport);
    await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Search BodySignal' })).toBeVisible();
    // Case-insensitive: the Home entry cards use sentence case ("Help me right
    // now"), while section labels keep their own casing.
    for (const mode of ['Explore', 'Help Me Right Now', 'Relationship Lab', 'My BodySignal']) {
      await expect(page.getByRole('button', { name: new RegExp(mode, 'i') }).first()).toBeVisible();
    }
    await overflow(page);

    await navigate(page, 'Reset');
    await expect(page.getByRole('heading', { name: /What would help right now\?/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /about to send something/ })).toBeVisible();
    await overflow(page);

    await navigate(page, 'My Space');
    await expect(page.getByRole('heading', { name: 'Recent message checks' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'People & relationships' })).toBeVisible();
    await overflow(page);

    await navigate(page, 'Messages');
    const message = page.getByRole('textbox', { name: /What are you thinking of sending/i });
    await expect(message).toBeVisible();
    await expect(page.getByRole('group', { name: /Relationship context/ })).toBeVisible();
    await message.fill('A long but safe message that should wrap within the layout. '.repeat(8));
    await overflow(page);

    await navigate(page, 'Scripts');
    await expect(page.getByRole('group', { name: /Relationship context/ })).toBeVisible();
    const script = page.getByRole('textbox', { name: 'Edit your script' });
    await expect(script).toBeVisible();
    await script.fill('A long but readable edited script that wraps on small screens. '.repeat(8));
    await overflow(page);

    await navigate(page, 'Pause');
    await expect(page.getByRole('group', { name: /Relationship context/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A pause is not automatically silent treatment' })).toBeVisible();
    await overflow(page);

    await navigate(page, 'Unsent');
    await expect(page.getByRole('group', { name: /Relationship context/ })).toBeVisible();
    // The prompt has a live usage suffix in its accessible name; match the prompt.
    const voidDraft = page.getByRole('textbox', { name: /Write what you wish you could say\./ });
    await expect(voidDraft).toBeVisible();
    await voidDraft.fill('A long unsent draft that remains editable and wraps safely. '.repeat(8));
    await expect(page.getByRole('button', { name: 'Release it' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Turn this into a calmer message' })).toBeVisible();
    await overflow(page);
  }
});
