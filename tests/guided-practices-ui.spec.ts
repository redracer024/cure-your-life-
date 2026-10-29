import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

const ackMedicalNotice = async (page: Page) => {
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
};

const navigate = async (page: Page, label: string) => {
  // The compact strip is grouped; the helper opens the owning group's sheet.
  const button = await sectionDestination(page, label);
  await expect(button).toBeVisible();
  await button.focus();
  await button.press('Enter');
};

const overflow = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

test('Home “Calm my body” routes to Guided Practices', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: 'What feels most important today?' })).toBeVisible();
  await page.getByRole('button', { name: 'Calm my body' }).click();
  await expect(page.getByRole('heading', { name: /What could help right now\?/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Help me pick' })).toBeVisible();
  await overflow(page);
});

test('chooser returns deterministic recommendations and always offers Browse everything', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await expect(page.getByRole('heading', { name: /What could help right now\?/ })).toBeVisible();

  // Nothing is suggested before a choice.
  await expect(page.getByText(/Nothing is suggested until you choose/)).toBeVisible();

  // Question 1: what is strongest right now.
  await expect(page.getByRole('heading', { name: /What’s strongest right now\?/ })).toBeVisible();
  await page.getByRole('button', { name: /I’m emotionally flooded/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Suggestions' })).toBeVisible();
  const suggestionCount = await page.getByRole('button', { name: 'Read it' }).count();
  expect(suggestionCount).toBeGreaterThan(0);
  expect(suggestionCount).toBeLessThanOrEqual(4);

  // Question 2: what do you need most.
  await expect(page.getByRole('heading', { name: /What do you need most\?/ })).toBeVisible();
  // Question 3: how much time.
  await expect(page.getByRole('heading', { name: /How much time do you have\?/ })).toBeVisible();
  await page.getByRole('button', { name: 'Under 2 minutes' }).click();
  await expect(page.getByRole('button', { name: 'Under 2 minutes' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Browse everything' }).click();
  await expect(page.getByRole('heading', { name: /Browse all practices/ })).toBeVisible();
});

test('browse view filters by category and search, and never shows the development fixture', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await page.getByRole('tab', { name: 'Browse all' }).click();

  await page.getByLabel('Filter practices by category').selectOption('grounding');
  await expect(page.getByText('60-Second Orientation')).toBeVisible();

  await page.getByLabel('Filter practices by category').selectOption('all');
  const search = page.getByLabel('Search practices');

  // Useful search terms resolve to published practices.
  for (const term of ['grounding', 'space', 'boundary', 'repair', 'orientation']) {
    await search.fill(term);
    await expect(page.getByRole('button', { name: 'Read it' }).first()).toBeVisible();
  }

  await search.fill('zzzzzznotapractice');
  await expect(page.getByText(/No practices match that filter/)).toBeVisible();

  // The unpublished development audio fixture must never be browsable.
  await search.fill('');
  await expect(page.getByText(/development fixture/i)).toHaveCount(0);
});

test('practice detail shows metadata and Read Mode renders every structured step', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await page.getByRole('tab', { name: 'Browse all' }).click();
  const search = page.getByLabel('Search practices');
  await search.fill('60-Second Orientation');
  await page.getByRole('button', { name: 'Read it' }).first().click();

  const player = page.getByRole('dialog', { name: /practice player/ });
  await expect(player).toBeVisible();
  await expect(player.getByRole('heading', { name: '60-Second Orientation' })).toBeVisible();
  // Step structure preserved, not flattened.
  await expect(player.getByText('Step 1', { exact: false }).first()).toBeVisible();
  await expect(player.getByText('Step 5', { exact: false }).first()).toBeVisible();
  // Text-only practice: no fake audio affordances.
  await expect(player.getByText('Recorded version')).toHaveCount(0);
  await expect(player.getByRole('button', { name: /Play recording|Pause recording/ })).toHaveCount(0);
  await overflow(page);

  await player.getByRole('button', { name: 'Close practice player' }).click();
  await expect(player).toBeHidden();
});

test('Guided Mode steps one at a time with Back/Next/Exit, allows early advance, and completes', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await page.getByRole('tab', { name: 'Browse all' }).click();
  await page.getByLabel('Search practices').fill('60-Second Orientation');
  await page.getByRole('button', { name: 'Guide me' }).first().click();

  const player = page.getByRole('dialog', { name: /practice player/ });
  await expect(player.getByText(/Step 1 of 5/)).toBeVisible();
  // Back is unavailable on the first step.
  await expect(player.getByRole('button', { name: /Back/ })).toBeDisabled();
  // Exit is always reachable.
  await expect(player.getByRole('button', { name: 'Close practice player' })).toBeEnabled();

  // Early advance: next step before the timer would finish.
  await player.getByRole('button', { name: /Next/ }).click();
  await expect(player.getByText(/Step 2 of 5/)).toBeVisible();
  await expect(player.getByRole('button', { name: /Back/ })).toBeEnabled();

  // Back works.
  await player.getByRole('button', { name: /Back/ }).click();
  await expect(player.getByText(/Step 1 of 5/)).toBeVisible();

  // Advance to the final step and finish.
  for (let index = 0; index < 4; index++) {
    await player.getByRole('button', { name: /Next/ }).click();
  }
  await expect(player.getByText(/Step 5 of 5/)).toBeVisible();
  await expect(player.getByRole('button', { name: 'Finish' })).toBeVisible();
  await player.getByRole('button', { name: 'Finish' }).click();
  await expect(player.getByRole('status').filter({ hasText: /Practice ended/ })).toBeVisible();
});

test('optional post-practice check saves only on an explicit action', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await page.getByRole('tab', { name: 'Browse all' }).click();
  await page.getByLabel('Search practices').fill('60-Second Orientation');
  await page.getByRole('button', { name: 'Read it' }).first().click();

  const player = page.getByRole('dialog', { name: /practice player/ });
  const checkin = player.getByRole('region', { name: 'After this practice' });
  await expect(checkin.getByText('Optional check-in')).toBeVisible();
  await expect(checkin.getByText(/not a measurement/)).toBeVisible();

  // Selecting a response reveals the note + explicit save; nothing auto-saves.
  await checkin.getByRole('button', { name: 'A little calmer' }).click();
  await expect(checkin.getByRole('button', { name: 'Save this reflection' })).toBeVisible();
  await checkin.getByLabel(/Add a note/).fill('settled a little');
  await checkin.getByRole('button', { name: 'Save this reflection' }).click();
  await expect(checkin.getByRole('status')).toContainText('Saved privately');
});

test('favorites and recent practices persist through owner-scoped storage', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await page.getByRole('tab', { name: 'Browse all' }).click();
  await page.getByLabel('Search practices').fill('60-Second Orientation');

  const save = page.getByRole('button', { name: 'Save 60-Second Orientation' });
  await save.click();
  await expect(page.getByRole('heading', { name: 'Saved practices' })).toBeVisible();

  // Open then close to create recent history.
  await page.getByRole('button', { name: 'Read it' }).first().click();
  const player = page.getByRole('dialog', { name: /practice player/ });
  await player.getByRole('button', { name: 'Close practice player' }).click();
  await expect(page.getByRole('heading', { name: 'Recently opened' })).toBeVisible();

  // Unfavorite from the card.
  await page.getByRole('button', { name: 'Remove 60-Second Orientation from saved practices' }).click();
  await expect(page.getByRole('heading', { name: 'Saved practices' })).toHaveCount(0);
});

test('My BodySignal exposes a compact practices section', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'Practices');
  await page.getByRole('tab', { name: 'Browse all' }).click();
  await page.getByLabel('Search practices').fill('60-Second Orientation');
  await page.getByRole('button', { name: 'Save 60-Second Orientation' }).click();

  await navigate(page, 'My Space');
  await expect(page.getByRole('heading', { name: 'Guided practices' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open practices' })).toBeVisible();
  await expect(page.getByText('60-Second Orientation')).toBeVisible();
  await overflow(page);
});

test('contextual handoffs from Message Lab, Pause, and Void open deterministic practices', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);

  // Message Lab: outgoing direction shows "Pause before replying".
  await navigate(page, 'Messages');
  await expect(page.getByRole('heading', { name: 'Message Lab' })).toBeVisible();
  const mlHandoff = page.getByRole('region', { name: 'Pause before replying' });
  await expect(mlHandoff).toBeVisible();
  await expect(mlHandoff.getByText(/draft stays in this form/)).toBeVisible();
  await mlHandoff.getByRole('button', { name: 'Open Guided Practices' }).click();
  await expect(page.getByRole('heading', { name: /What could help right now\?/ })).toBeVisible();

  // Speak to the Void: "Reset before deciding what to do".
  await navigate(page, 'Unsent');
  await expect(page.getByRole('heading', { name: 'Speak to the Void' })).toBeVisible();
  const voidHandoff = page.getByRole('region', { name: 'Reset before deciding what to do' });
  await expect(voidHandoff).toBeVisible();
  await expect(voidHandoff.getByText(/Nothing here sends or analyzes/)).toBeVisible();

  // Pause: active pause offers "What can I do instead of watching the clock?".
  await navigate(page, 'Pause');
  await expect(page.getByRole('heading', { name: 'Pause / No Contact' })).toBeVisible();
  await page.getByRole('button', { name: 'Start this pause' }).click();
  await expect(page.getByText('Pause saved on this device.')).toBeVisible();
  const pauseHandoff = page.getByRole('region', { name: 'What can I do instead of watching the clock?' });
  await expect(pauseHandoff).toBeVisible();
  await expect(pauseHandoff.getByText(/do not have to regulate for your boundary to hold/)).toBeVisible();
});

test('unified search indexes published practices and deep-links into the player', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  const search = page.getByRole('combobox', { name: 'Search BodySignal' });
  await search.fill('60-Second Orientation');
  const results = page.getByRole('listbox', { name: 'Search results' });
  await expect(results).toBeVisible();
  await expect(results.getByText('Practice')).toBeVisible();
  await results.getByRole('option').first().click();
  await expect(page.getByRole('dialog', { name: /practice player/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: '60-Second Orientation' })).toBeVisible();
});

test('guided practices avoid overflow and keep controls usable at target viewports', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await navigate(page, 'Practices');
    // The destination keeps its own state across viewport changes, so reset to the chooser each pass.
    await page.getByRole('tab', { name: 'Help me pick' }).click();
    await expect(page.getByRole('heading', { name: /What could help right now\?/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /I’m emotionally flooded/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Browse everything' })).toBeVisible();
    await overflow(page);

    // Browse + player at this width.
    await page.getByRole('tab', { name: 'Browse all' }).click();
    await page.getByLabel('Search practices').fill('60-Second Orientation');
    await page.getByRole('button', { name: 'Guide me' }).first().click();
    const player = page.getByRole('dialog', { name: /practice player/ });
    await expect(player.getByText(/Step 1 of 5/)).toBeVisible();
    await expect(player.getByRole('button', { name: /Next/ })).toBeVisible();
    await expect(player.getByRole('button', { name: 'Close practice player' })).toBeVisible();
    await overflow(page);
    await player.getByRole('button', { name: 'Close practice player' }).click();
  }
});
