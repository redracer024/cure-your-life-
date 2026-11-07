// Attachment Dynamics UX flow coverage (committed).
//
// Covers the redesign contract end to end: topics entry without the old
// suggested-path strip, reading layout with sidebar/drawer, browser Back,
// reflection save → journal → find → edit → reload persistence, the
// three-prompt event start with expandable worksheet, and the unknown
// pairing gate. Runs in the chromium and Mobile Chrome projects.
import { test, expect, type Page } from '@playwright/test';
import { openSectionDestination } from './helpers/nav';

const ANSWER_V1 = 'Closeness feels uncertain on Sunday calls.';
const ANSWER_V2 = 'Closeness feels uncertain on Sunday calls — edited.';

async function dismissModals(page: Page) {
  const ack = page.getByRole('button', { name: /I understand and acknowledge/i });
  if (await ack.isVisible().catch(() => false)) {
    await ack.click();
  }
}

async function openAttachment(page: Page) {
  await page.goto('/');
  await dismissModals(page);
  await openSectionDestination(page, 'Attachment');
  await expect(page.getByRole('heading', { name: 'Attachment Dynamics' })).toBeVisible();
}

function topicButton(page: Page, name: RegExp) {
  return page.getByRole('list', { name: 'Attachment Dynamics topics' }).getByRole('button', { name });
}

test('entry screen, reading layout, browser Back', async ({ page }) => {
  test.setTimeout(90000);
  await openAttachment(page);
  await expect(page.getByText(/Suggested path/i)).toHaveCount(0);
  await page.screenshot({ path: '/tmp/attach-entry.png' });

  await topicButton(page, /^Relationships/).click();
  await expect(page).toHaveURL(/#attachment\/relationships/);
  const heading = page.getByRole('heading', { name: 'Relationships', exact: true });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();

  const readingTopics = page.getByRole('main').getByRole('button', { name: 'Topics', exact: true });
  if (await readingTopics.isVisible().catch(() => false)) {
    await expect(page.getByRole('navigation', { name: 'Attachment topics' })).toHaveCount(0);
  } else {
    await expect(page.getByRole('navigation', { name: 'Attachment topics' }).first()).toBeVisible();
  }
  await expect(page.getByRole('navigation', { name: 'Previous and next topics' })).toBeVisible();
  await page.screenshot({ path: '/tmp/attach-reading.png' });

  await page.goBack();
  await expect(page).toHaveURL(/^(?!.*#attachment).*/);
  await expect(page.getByRole('heading', { name: 'Attachment Dynamics' })).toBeVisible();
});

test('reflection answer round-trips through the journal', async ({ page }) => {
  test.setTimeout(120000);
  await openAttachment(page);
  await topicButton(page, /^Overview/).click();
  await expect(page).toHaveURL(/#attachment\/overview/);

  // 1. Save an answer from the topic.
  await page.getByRole('button', { name: /Write a reflection/ }).first().click();
  await page.getByLabel('Your reflection').fill(ANSWER_V1);
  await page.getByRole('button', { name: /Save to journal/ }).click();
  await expect(page.getByText(/Find it anytime under Saved reflections in your journal/)).toBeVisible();

  // 2. Navigate away and find it through the journal's normal navigation.
  await openSectionDestination(page, 'Journal');
  await expect(page.getByText(/Saved reflections/)).toBeVisible();
  const recordToggle = page.getByRole('button', { name: /^Overview —/ });
  await recordToggle.click();
  await expect(page.getByText(ANSWER_V1)).toBeVisible();
  await page.screenshot({ path: '/tmp/attach-journal.png' });

  // 3. Edit in topic returns to the source topic with the saved answer.
  await page.getByRole('button', { name: 'Edit in topic' }).click();
  await expect(page).toHaveURL(/#attachment\/overview/);
  await page.getByRole('button', { name: /Reopen my answer/ }).first().click();
  await expect(page.getByLabel('Your reflection')).toHaveValue(ANSWER_V1);
  await page.getByLabel('Your reflection').fill(ANSWER_V2);
  await page.getByRole('button', { name: /Save to journal/ }).click();
  await expect(page.getByText(ANSWER_V2)).toBeVisible();

  // 4. Reload: the edited answer persists in both places.
  await page.reload();
  await dismissModals(page);
  await openSectionDestination(page, 'Attachment');
  await expect(page).toHaveURL(/#attachment\/overview/);
  await page.getByRole('button', { name: /Reopen my answer/ }).first().click();
  await expect(page.getByLabel('Your reflection')).toHaveValue(ANSWER_V2);

  await openSectionDestination(page, 'Journal');
  await page.getByRole('button', { name: /^Overview —/ }).click();
  await expect(page.getByText(ANSWER_V2)).toBeVisible();
});

test('event reflection flow and unknown pairing gate', async ({ page }) => {
  test.setTimeout(90000);
  await openAttachment(page);
  await topicButton(page, /^Event Reflection/).click();
  await expect(page.getByLabel('1 · What happened?')).toBeVisible();
  await expect(page.getByLabel('2 · What did you do next?')).toBeVisible();
  await expect(page.getByLabel('3 · What would you like help understanding?')).toBeVisible();
  await expect(page.getByLabel(/What happened in your body/)).toHaveCount(0);
  await page.getByRole('button', { name: /Expand reflection/ }).click();
  await expect(page.getByLabel(/What happened in your body/)).toBeVisible();
  await page.getByLabel('1 · What happened?').fill('A short reply after a warm weekend.');
  await page.getByRole('button', { name: /Review my draft/ }).click();
  await expect(page.getByText(/What happened: A short reply/)).toBeVisible();
  await page.screenshot({ path: '/tmp/attach-event.png' });

  await page.getByRole('button', { name: /Back to topics/ }).first().click();
  await topicButton(page, /^Pairings/).click();
  await page.locator('input[name="pairing-source-B"][value="unknown"]').check();
  await expect(page.getByText(/A participant is unknown/)).toBeVisible();
  await page.screenshot({ path: '/tmp/attach-pairings.png' });
});

test('mobile topics drawer', async ({ page }) => {
  test.setTimeout(90000);
  await openAttachment(page);
  await topicButton(page, /^Relationships/).click();
  const topicsBtn = page.getByRole('main').getByRole('button', { name: 'Topics', exact: true });
  if (await topicsBtn.isVisible().catch(() => false)) {
    await topicsBtn.click();
    await expect(page.getByRole('dialog', { name: 'Attachment topics' })).toBeVisible();
    await page.screenshot({ path: '/tmp/attach-drawer.png' });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Attachment topics' })).toHaveCount(0);
  }
  await page.screenshot({ path: '/tmp/attach-reading-mobile.png' });
});
