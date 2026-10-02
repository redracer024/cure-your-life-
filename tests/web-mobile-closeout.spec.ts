import { test, expect, type Locator, type Page } from '@playwright/test';

const closeoutViewports = [
  { name: '360x800', width: 360, height: 800 },
  { name: '430x932', width: 430, height: 932 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1920x1080', width: 1920, height: 1080 },
];

async function dismissDisclosure(page: Page) {
  const acknowledge = page.getByRole('button', { name: /I understand and acknowledge/i });
  if (await acknowledge.isVisible().catch(() => false)) await acknowledge.click();
}

async function openTab(page: Page, shortName: string, longName: string) {
  const compact = page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: shortName, exact: true });
  if (await compact.isVisible().catch(() => false)) await compact.click();
  else await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: longName, exact: true }).click();
}

async function noHorizontalOverflow(page: Page) {
  return page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
}

for (const viewport of closeoutViewports) {
  test(`responsive closeout smoke ${viewport.name}: Home, navigation, dictionary, Attachment, assessment, journal and auth`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await dismissDisclosure(page);

    const nav = page.getByRole('navigation', { name: 'Section navigation' });
    const primary = page.getByRole('navigation', { name: 'Primary navigation' });
    await expect((viewport.width < 1280 ? nav : primary)).toBeVisible();
    await expect(page.getByRole('heading', { name: /Notice the signal/i })).toBeVisible();
    expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

    await openTab(page, 'Dictionary', 'Psychosomatic Dictionary');
    await expect(page.getByRole('heading', { name: 'BodySignal', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Pelvic, Urinary & Reproductive/ }).first().click();
    await expect(page.getByRole('heading', { level: 2, name: 'Pelvic, Urinary & Reproductive' })).toBeVisible();
    await page.getByRole('button', { name: /Bedwetting \/ Nocturnal Enuresis/ }).first().click();
    await page.getByRole('button', { name: /Reflection Worksheet/i }).click();
    await expect(page.getByText('Reflection Session')).toBeVisible();
    await expect(page.getByRole('textbox', { name: /What helps this child feel calm and supported before sleep/i })).toBeVisible();
    expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

    await openTab(page, 'Attachment', 'Attachment Dynamics');
    await expect(page.getByRole('tabpanel', { name: 'OVERVIEW' })).toBeVisible();
    await page.getByRole('tablist', { name: 'Tools sections' }).getByRole('tab', { name: 'Assessment' }).click();
    await expect(page.getByRole('heading', { name: /Explore relationship patterns as dimensions/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Quick reflection/ })).toBeVisible();
    expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

    await openTab(page, 'Journal', 'Somatic Journal');
    await expect(page.getByRole('heading', { name: 'Somatic Journal' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
    await expect(page.locator('#compact-auth-form input[type="email"]')).toBeVisible();
    expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);
  });
}

async function chooseMode(page: Page, mode: 'Quick' | 'Deep') {
  await page.getByRole('button', { name: new RegExp(`${mode} reflection`) }).click();
  if (mode === 'Deep') {
    await page.getByRole('checkbox', { name: /Include optional current-relationship questions/ }).check();
    await page.getByRole('textbox', { name: 'Optional local relationship label' }).fill('Partner A');
  }
  await page.getByRole('button', { name: 'Begin' }).click();
}

async function answerStep(page: Page, allowSkipOptional = false) {
  const section = page.getByRole('heading', { name: /Optional · One recent interaction/ }).locator('..');
  const visibleSection = (await section.isVisible().catch(() => false)) ? section : page.locator('[role="tabpanel"]');
  const scope = visibleSection;
  const fieldsets = scope.getByRole('group');
  const count = await fieldsets.count();
  for (let i = 0; i < count; i++) {
    const fieldset = fieldsets.nth(i);
    const score = fieldset.getByRole('button', { name: /^3:/ });
    if (await score.count()) {
      await score.click({ force: true });
      continue;
    }
    const preferNot = fieldset.getByRole('button', { name: 'Prefer not to answer', exact: true });
    if (await preferNot.count()) {
      await preferNot.click();
      continue;
    }
    const noneCheckbox = fieldset.getByRole('checkbox', { name: 'None of these' });
    if (await noneCheckbox.count()) {
      await noneCheckbox.check();
      continue;
    }
    const firstChoice = fieldset.getByRole('button').first();
    if (await firstChoice.count()) await firstChoice.click();
  }
  if (allowSkipOptional) return;
}

async function goToAssessment(page: Page) {
  await page.goto('/');
  await dismissDisclosure(page);
  await openTab(page, 'Attachment', 'Attachment Dynamics');
  await page.getByRole('tablist', { name: 'Tools sections' }).getByRole('tab', { name: 'Assessment' }).click();
}

async function completeRequiredSections(page: Page) {
  for (let step = 0; step < 12; step++) {
    const recentHeading = page.getByRole('heading', { name: /Optional · One recent interaction/ });
    if (await recentHeading.isVisible().catch(() => false)) break;
    const continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    const addEvent = page.getByRole('button', { name: /Add optional event reflection/ });
    const reviewButton = page.getByRole('button', { name: /Review results|Skip and review/ });
    await answerStep(page);
    if (await continueButton.isVisible().catch(() => false)) {
      await expect(continueButton).toBeEnabled();
      await continueButton.click();
    } else if (await addEvent.isVisible().catch(() => false)) {
      await addEvent.click();
      return;
    } else if (await reviewButton.isVisible().catch(() => false)) {
      await reviewButton.click();
      return;
    } else {
      throw new Error(`No forward control found at assessment step ${step + 1}`);
    }
  }
}

test('Quick assessment completes, explicitly saves one Journey snapshot, and preserves it on new reflection', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 });
  await goToAssessment(page);
  await chooseMode(page, 'Quick');

  for (let step = 0; step < 10; step++) {
    const continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    const reviewButton = page.getByRole('button', { name: /Review results/ });
    await answerStep(page);
    if (await continueButton.isVisible().catch(() => false)) {
      if (await page.getByText('Context and state check', { exact: true }).isVisible().catch(() => false)) {
        expect(await continueButton.isDisabled()).toBe(false);
      }
      await continueButton.click();
    } else {
      await expect(reviewButton).toBeEnabled();
      await reviewButton.click();
      break;
    }
  }

  await expect(page.getByText('1 · Your dimensions')).toBeVisible();
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);
  await page.getByRole('button', { name: /Save result and snapshot/ }).click();
  await expect(page.getByText(/Saved result and a separate, versioned snapshot to Journey/)).toBeVisible();    await page.getByRole('button', { name: /Journey \(1\)/ }).click();
  await expect(page.getByRole('heading', { name: 'Your Attachment Journey' })).toBeVisible();
  await expect(page.getByText('Assessment snapshots')).toBeVisible();
  await expect(page.getByText('No assessment snapshots yet')).toHaveCount(0);

  await page.getByRole('tablist', { name: 'Tools sections' }).getByRole('tab', { name: 'Assessment' }).click();
  await page.getByRole('button', { name: /Start a new reflection/ }).click();
  await expect(page.getByRole('button', { name: /Quick reflection/ })).toBeVisible();
  await page.getByRole('button', { name: /Quick reflection/ }).click();
  await expect(page.getByText('1 · Your dimensions')).toHaveCount(0);
  await page.getByRole('tablist', { name: 'Reflection sections' }).getByRole('tab', { name: 'Journey Across Time' }).click();
  await expect(page.getByRole('heading', { name: 'Your Attachment Journey' })).toBeVisible();
  await expect(page.getByText('No matching snapshots are saved yet')).toHaveCount(0);
});

test('Deep optional relationship branch, context gating, recent Back, results, and Journey remain available', async ({ page }) => {
  test.setTimeout(120_000);
  await goToAssessment(page);
  await chooseMode(page, 'Deep');
  await expect(page.getByText('General tendency · Anxiety')).toBeVisible();
  await completeRequiredSections(page);

  const recentHeading = page.getByRole('heading', { name: /Optional · One recent interaction/ });
  await expect(recentHeading).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  // Back returns to the required context/state section. Complete both context
  // controls explicitly to verify an incomplete context cannot dead-end.
  await expect(page.getByText('Context and state check', { exact: true })).toBeVisible();
  const preferOptions = page.getByRole('button', { name: 'Prefer not to answer', exact: true });
  await page.getByRole('checkbox', { name: 'None of these' }).check();
  await expect(preferOptions).toHaveCount(1);
  await preferOptions.click();
  const reviewAgain = page.getByRole('button', { name: /Skip and review/ });
  await expect(reviewAgain).toBeEnabled();
  const addOptionalAgain = page.getByRole('button', { name: /Add optional event reflection/ });
  await expect(addOptionalAgain).toBeVisible();
  await addOptionalAgain.click();
  await expect(recentHeading).toBeVisible();
  await answerStep(page, true);
  const reviewRecent = page.getByRole('button', { name: /Review results/ });
  await expect(reviewRecent).toBeEnabled();
  await reviewRecent.click();

  await expect(page.getByText('1 · Your dimensions')).toBeVisible();
  await page.setViewportSize({ width: 640, height: 720 });
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);
  await expect(page.getByText(/current relationship · anxiety/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /Save result and snapshot/ })).toBeVisible();
  await page.getByRole('tablist', { name: 'Reflection sections' }).getByRole('tab', { name: 'Journey Across Time' }).click();
  await expect(page.getByRole('heading', { name: 'Your Attachment Journey' })).toBeVisible();
});

// A 640 CSS-pixel viewport is a practical 200% reflow proxy for a 1280px layout.
test('200% reflow smoke: Home, Auth, Dictionary, Ailment Reflection, Attachment, and Journal', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 });
  await page.goto('/');
  await dismissDisclosure(page);
  await expect(page.getByRole('heading', { name: /Notice the signal/i })).toBeVisible();
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

  const signIn = page.getByRole('button', { name: 'Sign in', exact: true }).first();
  await signIn.click();
  await expect(page.locator('#compact-auth-form input[type="email"]')).toBeVisible();
  await expect(page.locator('#compact-auth-form input[type="password"]')).toBeVisible();
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

  await openTab(page, 'Dictionary', 'Psychosomatic Dictionary');
  await page.getByRole('button', { name: /Pelvic, Urinary & Reproductive/ }).first().click();
  await page.getByRole('button', { name: /Bedwetting \/ Nocturnal Enuresis/ }).first().click();
  await page.getByRole('button', { name: /Reflection Worksheet/i }).click();
  await page.getByRole('button', { name: /CHILDHOOD.*answered/i }).click();
  await expect(page.getByRole('textbox', { name: /What helps this child feel calm and supported before sleep/i })).toBeVisible();
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

  await openTab(page, 'Attachment', 'Attachment Dynamics');
  await page.getByRole('tablist', { name: 'Tools sections' }).getByRole('tab', { name: 'Assessment' }).click();
  await expect(page.getByRole('button', { name: /Quick reflection/ })).toBeVisible();
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);

  await openTab(page, 'Journal', 'Somatic Journal');
  await expect(page.getByRole('heading', { name: 'Somatic Journal' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true }).first()).toBeVisible();
  expect((await noHorizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual((await noHorizontalOverflow(page)).width + 1);
});

test('keyboard-only navigation and media controls; legal dialog closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await dismissDisclosure(page);

  const nav = page.getByRole('navigation', { name: 'Section navigation' });
  const home = nav.getByRole('button', { name: 'Home', exact: true });
  await home.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /Notice the signal/i })).toBeVisible();

  const dictionary = nav.getByRole('button', { name: 'Dictionary', exact: true });
  await dictionary.focus();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: /Pelvic, Urinary & Reproductive/ }).first().focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /Bedwetting \/ Nocturnal Enuresis/ }).first().focus();
  await page.keyboard.press('Enter');
  const worksheet = page.getByRole('button', { name: /Reflection Worksheet/i });
  await worksheet.focus();
  await page.keyboard.press('Enter');
  const childhood = page.getByRole('button', { name: /CHILDHOOD.*answered/i });
  await childhood.focus();
  await page.keyboard.press('Enter');
  const answer = page.getByRole('textbox', { name: /What helps this child feel calm and supported before sleep/i });
  await answer.focus();
  await page.keyboard.type('Keyboard draft response.');
  await expect(answer).toHaveValue('Keyboard draft response.');

  const attachment = nav.getByRole('button', { name: 'Attachment', exact: true });
  await attachment.focus();
  await page.keyboard.press('Enter');
  const assessmentTab = page.getByRole('tablist', { name: 'Tools sections' }).getByRole('tab', { name: 'Assessment' });
  await assessmentTab.focus();
  await page.keyboard.press('Enter');
  const quick = page.getByRole('button', { name: /Quick reflection/ });
  await quick.focus();
  await page.keyboard.press('Space');
  const begin = page.getByRole('button', { name: 'Begin' });
  await begin.focus();
  await page.keyboard.press('Enter');
  const score = page.getByRole('button', { name: /^3:/ }).first();
  await score.focus();
  await page.keyboard.press('Enter');
  await expect(score).toHaveAttribute('aria-pressed', 'true');

  const journal = nav.getByRole('button', { name: 'Journal', exact: true });
  await journal.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Somatic Journal' })).toBeVisible();

  const legal = page.locator('footer button').first();
  await legal.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  const patterns = nav.getByRole('button', { name: 'Patterns', exact: true });
  await patterns.focus();
  await page.keyboard.press('Enter');
  const invisiblePattern = page.getByRole('button', { name: /The Invisible One/ }).first();
  await expect(invisiblePattern).toBeVisible();
  await invisiblePattern.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'The Invisible One', exact: true })).toBeVisible();
  await expect(page.getByText('No audio overview is currently available for this pattern.')).toBeVisible();
});
