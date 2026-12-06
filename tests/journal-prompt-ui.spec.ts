import { test, expect, type Page } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

/**
 * Journal prompt popup, end to end.
 *
 * The editor is opened from a pattern's own prompt. A draft must survive
 * closing/reopening and a reload, an unavailable save must say so without
 * discarding the writing, repeated clicks must not duplicate an entry, and
 * focus must return to the prompt that opened it.
 *
 * The save path is owner-scoped with two first-class namespaces: a signed-in
 * account and this browser's anonymous one. Without a signed-in account the
 * entry lands in the anonymous namespace, exactly like every other journal
 * surface, so the assertions here run against that namespace's real key. The
 * two-account isolation needs a configured test account and is reported as
 * blocked in the handoff.
 */

test.setTimeout(180_000);

const PATTERN = 'The Chronic Interrupter';
const DRAFT = 'I finished their sentence before they found the word.';

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function openPattern(page: Page) {
  await (await sectionDestination(page, 'Dynamics')).click();
  await page.getByRole('button', { name: /Browse all patterns/ }).first().click();
  await page.getByPlaceholder(/title, alias, family/i).fill('Chronic Interrupter');
  await page.getByRole('button', { name: /Chronic Interrupter/ }).first().click();
  await expect(page.getByRole('heading', { name: PATTERN }).first()).toBeVisible({ timeout: 20_000 });
}

/**
 * The manuscript reader is an accordion, and the prompts live in its Journal
 * topic. Opening that topic is the reader's own action, so the test takes it
 * too — nothing is expanded on the test's behalf.
 */
async function openJournalTopic(page: Page) {
  const toggle = page.locator('#longform-journal [data-topic-toggle]');
  if (!(await toggle.isVisible().catch(() => false))) return;
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

const firstPrompt = (page: Page) => page.getByRole('button', { name: /^Write about this:/ }).first();
const editor = (page: Page) => page.getByRole('dialog', { name: 'Journal entry' });

const ANONYMOUS_JOURNAL_KEY = 'somatic_journal_logs:v2:anonymous';
const DRAFT_KEY_PREFIX = 'pattern-prompt-draft:v1';

/** Journal entries stored under one owner namespace key, parsed. */
async function storedEntries(page: Page, key: string) {
  return page.evaluate((storageKey) => {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as Array<{ questions?: Array<{ answer?: string }> }>) : [];
  }, key);
}

async function storageKeys(page: Page) {
  return page.evaluate(() => Object.keys(localStorage));
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
  await openPattern(page);
  await openJournalTopic(page);
});

test('a prompt opens the editor with its own text, and the draft survives close and reopen', async ({ page }) => {
  const opener = firstPrompt(page);
  const promptText = (await opener.getAttribute('aria-label'))?.replace('Write about this: ', '') ?? '';
  await opener.click();
  await expect(editor(page)).toBeVisible();
  await expect(editor(page)).toContainText(promptText);

  await editor(page).getByRole('textbox').fill(DRAFT);
  await editor(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(editor(page)).toBeHidden();
  // Focus returns to the prompt that opened the editor.
  await expect(opener).toBeFocused();

  await opener.click();
  await expect(editor(page).getByRole('textbox')).toHaveValue(DRAFT);

  // A reload keeps the draft too (it is mirrored to storage per keystroke).
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('heading', { name: PATTERN }).first()).toBeVisible({ timeout: 20_000 });
  await openJournalTopic(page);
  await firstPrompt(page).click();
  await expect(editor(page).getByRole('textbox')).toHaveValue(DRAFT);
});

test('a save without an account lands in the anonymous namespace and clears the draft', async ({ page }) => {
  await firstPrompt(page).click();
  await editor(page).getByRole('textbox').fill(DRAFT);
  await editor(page).getByRole('button', { name: 'Save to Journal' }).click();

  // The save is real: the editor closes and one observation is stored under
  // this browser's anonymous namespace — never under a signed-in user key.
  await expect(editor(page)).toBeHidden();
  const entries = await storedEntries(page, ANONYMOUS_JOURNAL_KEY);
  expect(entries).toHaveLength(1);
  expect(JSON.stringify(entries[0])).toContain(DRAFT);
  expect((await storageKeys(page)).filter((key) => /^somatic_journal_logs:/.test(key))).toEqual([
    ANONYMOUS_JOURNAL_KEY,
  ]);

  // The per-keystroke draft is cleared only after the confirmed save, so the
  // next visit to this prompt starts empty instead of re-offering saved text.
  expect((await storageKeys(page)).filter((key) => key.startsWith(DRAFT_KEY_PREFIX))).toEqual([]);
  await firstPrompt(page).click();
  await expect(editor(page).getByRole('textbox')).toHaveValue('');
});

/**
 * Make journal writes fail the way a full or blocked browser store fails:
 * only the journal namespace refuses, so everything else on the page keeps
 * working and this test is about the save path rather than a broken tab.
 */
async function blockJournalWrites(page: Page) {
  await page.evaluate(() => {
    const proto = Storage.prototype;
    const original = proto.setItem;
    Object.defineProperty(window, '__restoreStorageWrites', {
      configurable: true,
      value: () => {
        proto.setItem = original;
      },
    });
    proto.setItem = function (this: Storage, key: string, value: string) {
      if (key.startsWith('somatic_journal_logs:')) throw new DOMException('Quota exceeded', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
}

async function restoreJournalWrites(page: Page) {
  await page.evaluate(() => (window as unknown as { __restoreStorageWrites: () => void }).__restoreStorageWrites());
}

test('a failed save says so, keeps the editor and the answer, and saves on retry', async ({ page }) => {
  await firstPrompt(page).click();
  await editor(page).getByRole('textbox').fill(DRAFT);

  // The write is refused: the editor must stay open with the writing intact,
  // no success notice may appear, and the per-keystroke draft must survive so
  // a remount cannot lose it either.
  await blockJournalWrites(page);
  await editor(page).getByRole('button', { name: 'Save to Journal' }).click();
  await expect(editor(page)).toBeVisible();
  await expect(editor(page).getByRole('textbox')).toHaveValue(DRAFT);
  await expect(editor(page).getByRole('status')).toContainText(/Could not save to Journal right now/);
  await expect(page.getByText('Saved to Journal')).toHaveCount(0);
  await expect(editor(page)).toHaveCount(1);
  await expect(page.getByRole('dialog', { name: 'Journal entry' })).toBeVisible();
  expect((await storageKeys(page)).filter((key) => key.startsWith(DRAFT_KEY_PREFIX))).toHaveLength(1);
  expect(await storedEntries(page, ANONYMOUS_JOURNAL_KEY)).toHaveLength(0);

  // The problem clears; retrying from the same open editor saves the answer.
  await restoreJournalWrites(page);
  await editor(page).getByRole('button', { name: 'Save to Journal' }).click();
  await expect(editor(page)).toBeHidden();
  const entries = await storedEntries(page, ANONYMOUS_JOURNAL_KEY);
  expect(entries).toHaveLength(1);
  expect(JSON.stringify(entries[0])).toContain(DRAFT);
  expect((await storageKeys(page)).filter((key) => key.startsWith(DRAFT_KEY_PREFIX))).toEqual([]);
});

test('saving the same prompt twice never duplicates the entry', async ({ page }) => {
  await firstPrompt(page).click();
  await editor(page).getByRole('textbox').fill(DRAFT);
  await editor(page).getByRole('button', { name: 'Save to Journal' }).click();
  await expect(editor(page)).toBeHidden();

  // Answering the same prompt again in the same moment joins the existing
  // observation instead of stacking a second card with identical text.
  await firstPrompt(page).click();
  await editor(page).getByRole('textbox').fill(`${DRAFT} Again.`);
  await editor(page).getByRole('button', { name: 'Save to Journal' }).click();
  await expect(editor(page)).toBeHidden();

  await expect(page.getByRole('dialog', { name: 'Journal entry' })).toHaveCount(0);
  const entries = await storedEntries(page, ANONYMOUS_JOURNAL_KEY);
  expect(entries).toHaveLength(1);
  expect(JSON.stringify(entries[0])).toContain('Again.');
});
