import { test, expect } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

async function dismiss(page: any) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

async function goDynamics(page: any) {
  await (await sectionDestination(page, 'Dynamics')).click();
  await expect(page.getByText('Recognize a pattern, see what may drive it')).toBeVisible({ timeout: 20_000 });
}

async function openPatternFromBrowseAll(page: any, title: string) {
  await page.getByLabel('Explore by family').getByRole('button', { name: 'Browse all patterns' }).click();
  await expect(page.getByRole('heading', { name: 'All patterns' })).toBeVisible({ timeout: 20_000 });
  await page.getByPlaceholder(/title, alias, family/i).fill(title);
  await page.getByRole('button', { name: new RegExp(title) }).first().click();
  await expect(page.getByRole('heading', { name: new RegExp(title) }).first()).toBeVisible({ timeout: 20_000 });
}

test('pilot interrupter: full page verification', async ({ page }) => {
  test.setTimeout(120_000);
  await dismiss(page);
  await goDynamics(page);
  await openPatternFromBrowseAll(page, 'The Chronic Interrupter');
  // Shared page: Understand default, hero tagline, four primary tabs.
  // Witty/Brutal live inside Understand's tone switcher, not top-level.
  const tabs = page.getByRole('tablist', { name: 'Pattern sections' });
  await expect(tabs.getByRole('tab', { name: 'Understand' })).toHaveAttribute('aria-selected', 'true');
  for (const label of ['Understand', 'Satire', 'Recovery', 'Media']) {
    await expect(tabs.getByRole('tab', { name: label })).toBeVisible();
  }
  await expect(tabs.getByRole('tab', { name: 'Witty' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'Brutal' })).toHaveCount(0);
  const hero = page.getByRole('heading', { name: 'The Chronic Interrupter', level: 1 });
  await expect(hero).toBeVisible();
  await expect(hero).toContainText('FINISHING YOUR SENTENCE BEFORE YOU DO.');
  await expect(page.getByText('Chatter', { exact: false }).first()).toBeVisible();
  await page.screenshot({ path: '/tmp/pilot-ci-understand.png' });
  // Witty draft inside the tone switcher (DEV draft wiring)
  const tones = page.getByRole('tablist', { name: 'Explanation tone' });
  await expect(tones.getByRole('tab', { name: 'serious' })).toHaveAttribute('aria-selected', 'true');
  await tones.getByRole('tab', { name: 'witty' }).click();
  await expect(page.getByText('Their Tuesday never got to the verb')).toBeVisible();
  await expect(page.getByText(/Tone layer — recognition through emphasis/)).toBeVisible();
  await page.screenshot({ path: '/tmp/pilot-ci-witty.png' });
  // Brutal draft inside the tone switcher
  await tones.getByRole('tab', { name: 'brutal' }).click();
  await expect(page.getByText('too much damn work')).toBeVisible();
  await expect(page.getByText('Give the floor back and shut up')).toBeVisible();
  // Satire manuscript in-page, draft labeled
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByRole('button', { name: /Full Satire Guide · satire/ })).toBeVisible();
  await expect(page.getByText('I Know How Your Sentence Ends')).toBeVisible();
  await expect(page.getByRole('button', { name: /Full Satire Guide · satire/ }).getByText('Draft — editorial review pending')).toBeVisible();
  // Recovery manuscript in-page
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await expect(page.getByText('Give the Floor Back')).toBeVisible();
  // In-page satire manuscript: exact draft (not a shared fixture) with the
  // paged-book entry point. The full reader round trip (continuous + paged
  // chapters) is covered by the dynamics-ui pair suites; here we assert the
  // pattern keeps its context and the entry points exist.
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByRole('button', { name: /Read as a paged book/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Full Satire Guide · satire/ }).getByText('Draft — editorial review pending')).toBeVisible();
  // Back button returns to the library
  await page.getByRole('button', { name: /Back/i }).first().click();
  await expect(page.getByText('Recognize a pattern, see what may drive it')).toBeVisible({ timeout: 20_000 });
  // Reload is safe AND restores the open pattern and the tab it was read on:
  // the URL names both (?pattern=…&ptab=…), so the reader is not dumped back
  // on Home and does not lose their place in the page structure.
  await openPatternFromBrowseAll(page, 'The Chronic Interrupter');
  const tablist = page.getByRole('tablist', { name: 'Pattern sections' });
  const selectedTab = await tablist.getByRole('tab', { selected: true }).textContent();
  const errors: string[] = [];
  page.on('pageerror', (e: any) => errors.push(String(e)));
  // domcontentloaded: the dev HMR socket can hold the full load event open;
  // what matters is the app boots to a sane surface with no crash.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'The Chronic Interrupter', level: 1 })).toBeVisible({ timeout: 30_000 });
  const restoredTab = selectedTab?.trim() ?? '';
  await expect(tablist.getByRole('tab', { selected: true })).toHaveText(restoredTab);
  // The dev HMR socket closing on reload is server noise, not an app crash.
  await expect(errors.filter((e) => !/WebSocket closed without opened/.test(e))).toEqual([]);
});

test('shared page: chronic procrastinator pilot', async ({ page }) => {
  test.setTimeout(180_000);
  await dismiss(page);
  await goDynamics(page);
  await openPatternFromBrowseAll(page, 'Chronic Procrastinator');

  // Hero: split-reveal title carries the pattern's own line across the
  // split (hover reveals it); one definition, no generic intro.
  const hero = page.getByRole('heading', { name: 'Chronic Procrastinator', level: 1 });
  await expect(hero).toBeVisible();
  await expect(hero).toContainText('READY TO START. ANY DAY NOW.');
  await expect(page.getByText('A recurring pattern of repeatedly delaying')).toBeVisible();
  await expect(page.getByText('Exploring how Chronic Procrastinator connects')).toHaveCount(0);

  // Four primary tabs on the same page; Witty/Brutal are not top-level.
  const tabs = page.getByRole('tablist', { name: 'Pattern sections' });
  for (const label of ['Understand', 'Satire', 'Recovery', 'Media']) {
    await expect(tabs.getByRole('tab', { name: label })).toBeVisible();
  }
  await expect(tabs.getByRole('tab', { name: 'Witty' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'Brutal' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'Understand' })).toHaveAttribute('aria-selected', 'true');

  // Context note near the top.
  await expect(page.getByText('Not every delay is procrastination').first()).toBeVisible();

  // Overview: core belief + strengths + lookalikes moved here.
  const overview = page.locator('#overview');
  await expect(overview.getByText('Core belief', { exact: true })).toBeVisible();
  await expect(overview.getByText('Strengths underneath')).toBeVisible();
  await expect(overview.getByText('What this is not')).toBeVisible();
  await expect(overview.getByText('What a witness might notice')).toBeVisible();

  // Tone switcher stays inside Understand (Serious default).
  const tones = page.getByRole('tablist', { name: 'Explanation tone' });
  await expect(tones.getByRole('tab', { name: 'serious' })).toHaveAttribute('aria-selected', 'true');

  // Loop: numbered grid, never a horizontal scroller.
  const loop = page.locator('#loop');
  await expect(loop.getByRole('listitem')).toHaveCount(8);
  await expect(loop.getByText('Situation', { exact: true })).toBeVisible();
  const loopOverflow = await page.locator('#loop ol').evaluate((node) => {
    const style = getComputedStyle(node);
    return { overflowX: style.overflowX, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth };
  });
  expect(loopOverflow.overflowX === 'visible' || loopOverflow.overflowX === 'hidden').toBeTruthy();
  expect(loopOverflow.scrollWidth <= loopOverflow.clientWidth + 1).toBeTruthy();

  // Triggers and developmental origins are separate panels.
  await expect(page.getByText('Triggers — what sets it off')).toBeVisible();
  await expect(page.getByText('Developmental origins — where it may have started')).toBeVisible();

  // Common Forms (renamed), never Sub-Patterns.
  await expect(page.getByRole('heading', { name: 'Common Forms' })).toBeVisible();
  await expect(page.getByText('Sub-Patterns')).toHaveCount(0);
  await expect(page.getByText('The Researcher', { exact: true })).toBeVisible();

  // Relationships: each lens owns example / impact / repair.
  await expect(page.getByRole('heading', { name: 'Relationships' })).toBeVisible();
  await expect(page.getByText('Repair agreement').first()).toBeVisible();
  await expect(page.getByText('Example', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Impact', { exact: true }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Work' }).click();
  await expect(page.locator('#relationships').getByText('reliable at the last minute').first()).toBeVisible();

  // Verified-only cross links.
  await expect(page.getByRole('button', { name: /Open/ }).first()).toBeVisible();

  // Empty body panel + generic clinical panel are gone; educational note stays.
  await expect(page.getByText('Body & Nervous System')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Clinical overlap/ })).toHaveCount(0);
  await expect(page.getByText('This page describes a behavioral pattern, not a diagnosis.')).toBeVisible();

  // Read aloud: present only where the browser can speak.
  const speech = await page.evaluate(() => 'speechSynthesis' in window);
  const readButtons = page.getByRole('button', { name: /Read .* aloud/i });
  if (speech) await expect(readButtons.first()).toBeVisible();
  else await expect(readButtons).toHaveCount(0);

  // Width: the page uses the available width on desktop, while long prose keeps
  // a readable measure (never a full-bleed paragraph).
  const viewport = page.viewportSize();
  if (viewport && viewport.width >= 1024) {
    const mainWidth = await page.locator('main').first().evaluate((node) => node.getBoundingClientRect().width);
    expect(mainWidth).toBeGreaterThanOrEqual(Math.min(1100, viewport.width * 0.8));
    const definitionWidth = await page.getByText('A recurring pattern of repeatedly delaying').first().evaluate((node) => node.getBoundingClientRect().width);
    expect(definitionWidth).toBeLessThanOrEqual(760);
  }

  await page.screenshot({ path: '/tmp/pilot-cp-understand.png' });
});

test('shared page: Write about this saves to the existing Journal', async ({ page }) => {
  test.setTimeout(180_000);
  await dismiss(page);
  await goDynamics(page);
  await openPatternFromBrowseAll(page, 'Chronic Procrastinator');

  const promptButton = page.getByRole('button', { name: /Write about this/ }).first();
  await expect(promptButton).toBeVisible();
  await promptButton.focus();
  await promptButton.click();

  const dialog = page.getByRole('dialog', { name: 'Journal entry' });
  await expect(dialog).toBeVisible();
  // The prompt is visible inside the editor.
  await expect(dialog.getByText(/What task have I been delaying/).first()).toBeVisible();

  const entryText = 'Testing the shared page journal prefill — the folder arrived, the form did not.';
  await dialog.getByRole('textbox').fill(entryText);
  // The draft is mirrored to this device: closing without saving (Escape) and
  // reopening the same prompt restores the text, so a sign-in round trip or a
  // recoverable save failure cannot lose it.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await promptButton.click();
  await expect(page.getByRole('dialog', { name: 'Journal entry' }).getByRole('textbox')).toHaveValue(entryText);
  await page.screenshot({ path: '/tmp/pilot-cp-journal-dialog.png' });
  await page.getByRole('dialog', { name: 'Journal entry' }).getByRole('button', { name: 'Save to Journal' }).click();
  await expect(dialog).toBeHidden();

  // Focus returns to the button that opened the editor.
  await expect(promptButton).toBeFocused();

  // The entry is in the existing Journal.
  await (await sectionDestination(page, 'Journal')).click();
  await expect(page.getByText(entryText)).toBeVisible({ timeout: 20_000 });
});

test('controls: pollyanna hides voices, avoider shows both + fixtures', async ({ page }) => {
  await dismiss(page);
  await goDynamics(page);
  // Complete-structure visibility: every shared page renders all four tabs;
  // a pattern with no handbook states that in the tab instead of hiding it.
  await openPatternFromBrowseAll(page, 'The Pollyanna');
  const pollyannaTabs = page.getByRole('tablist', { name: 'Pattern sections' });
  for (const label of ['Understand', 'Satire', 'Recovery', 'Media']) {
    await expect(pollyannaTabs.getByRole('tab', { name: label })).toBeVisible();
  }
  await expect(pollyannaTabs.getByRole('tab', { name: 'Understand' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByText(/Satire handbook hasn.t been added yet|not added yet/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Back/i }).first().click();
  await expect(page.getByText('Recognize a pattern, see what may drive it')).toBeVisible({ timeout: 20_000 });
  await openPatternFromBrowseAll(page, 'The Avoider');
  // Witty and Brutal are tones inside Understand, not top-level tabs.
  const avoiderTones = page.getByRole('tablist', { name: 'Explanation tone' });
  await expect(avoiderTones.getByRole('tab', { name: 'witty' })).toBeVisible();
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByRole('button', { name: /The Noble Art of Never Being Reachable/ })).toBeVisible();
  await expect(page.getByText(/Shared demo — also published as/)).toBeVisible();
  await page.getByRole('button', { name: /Back/i }).first().click();
  await expect(page.getByText('Recognize a pattern, see what may drive it')).toBeVisible({ timeout: 20_000 });
  // Stonewaller in DEV: exact manuscript wins over the shared fixture
  await openPatternFromBrowseAll(page, 'Stonewaller');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByText('The House With No Door').first()).toBeVisible();
  await expect(page.getByText(/Shared demo — also published as/)).toHaveCount(0);
});
