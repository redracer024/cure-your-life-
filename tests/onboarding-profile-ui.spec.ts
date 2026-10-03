import { test, expect, type Page } from '@playwright/test';

const ackMedicalNotice = async (page: Page) => {
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
};

const navigate = async (page: Page, label: string) => {
  const button = page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: label, exact: true });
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

async function startSetup(page: Page) {
  await page.goto('/');
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: /Why did you open BodySignal right now\?/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Set up BodySignal/ })).toBeVisible();
  await page.getByRole('button', { name: 'Start setup' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to BodySignal' })).toBeVisible();
}

async function completeOnboarding(page: Page, name = 'Nick') {
  await startSetup(page);
  await page.getByRole('button', { name: 'Get started' }).click();
  await expect(page.getByRole('heading', { name: 'What should BodySignal call you?' })).toBeVisible();
  await page.getByLabel('Preferred name').fill(name);
  await page.getByRole('button', { name: /Continue/ }).first().click();
  await expect(page.getByRole('heading', { name: 'What brought you here?' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Understand myself in relationships' }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What feels most important right now?' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Attachment' }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Where would you like to start?' })).toBeVisible();
  await page.getByRole('radio', { name: /Check a message/ }).check();
  await page.getByRole('button', { name: 'Finish' }).click();
  // The chosen destination is honored: Message Lab opens directly.
  await expect(page.getByRole('heading', { name: /Message Lab|Check an outgoing message/ }).first()).toBeVisible();
  await navigate(page, 'Home');
  await expect(page.getByRole('heading', { name: /Why did you open BodySignal right now\?/ })).toBeVisible();
}

test('first-run onboarding: banner, five steps, completion, greeting, personalized Home order', async ({ page }) => {
  await completeOnboarding(page, 'Nick');

  // Greeting appears (time-based, name-based, restrained above the hero heading).
  await expect(page.getByText(/Good (morning|afternoon|evening), Nick\./)).toBeVisible();

  // Personalized ordering: relationship focus promotes "Check a message" first.
  const quickTools = page.locator('section:has(#quick-tools-heading)').getByRole('button');
  await expect(quickTools.first()).toHaveText('Check a message');
  await expect(page.getByText(/Ordered from your saved relationship focus\./)).toBeVisible();

  // Personalization is labeled; the offer banner is gone after completion.
  await expect(page.getByRole('heading', { name: /Set up BodySignal/ })).toBeHidden();
  await expect(page.getByText(/Ordered from your saved/)).toBeVisible();
});

test('completed onboarding is not re-offered and profile shows in My BodySignal', async ({ page }) => {
  await completeOnboarding(page, 'Nick');
  await navigate(page, 'My Space');
  await expect(page.getByRole('heading', { name: 'About you' })).toBeVisible();
  await expect(page.getByText('Nick')).toBeVisible();
  await expect(page.getByText(/Focus: Attachment/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit profile' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Help BodySignal understand you' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Attachment Dynamics — take the assessment/ })).toBeVisible();
  await expect(page.getByRole('main').getByRole('button', { name: 'Feedback & Ideas' })).toBeVisible();
});

test('skip onboarding: app fully usable, no nagging after reload', async ({ page }) => {
  await startSetup(page);
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.getByRole('heading', { name: /Why did you open BodySignal right now\?/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Set up BodySignal/ })).toBeHidden();
  // Not nagged on the next session.
  await page.reload();
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: /Why did you open BodySignal right now\?/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Set up BodySignal/ })).toBeHidden();
  // Default Home order preserved for skipped users.
  const quickTools = page.locator('section:has(#quick-tools-heading)').getByRole('button');
  await expect(quickTools.first()).toHaveText('Check a message');
});

test('resume a partial draft and start over', async ({ page }) => {
  await startSetup(page);
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('Preferred name').fill('Jordan');
  await page.getByRole('button', { name: /Continue/ }).first().click();
  await page.getByRole('checkbox', { name: 'Journal and track what I notice' }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // Leave mid-flow.
  await navigate(page, 'My Space');
  await expect(page.getByRole('heading', { name: 'My BodySignal' })).toBeVisible();
  // Return via the My BodySignal personalization entry.
  await page.getByRole('button', { name: 'Personalize BodySignal' }).click();
  await expect(page.getByRole('heading', { name: 'What feels most important right now?' })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What brought you here?' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Journal and track what I notice' })).toBeChecked();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByLabel('Preferred name')).toHaveValue('Jordan');
  // Back to the welcome step where the resume notice and Start over live.
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to BodySignal' })).toBeVisible();
  await expect(page.getByText(/You have an unfinished setup saved on this device\./)).toBeVisible();
  // Start over clears the draft.
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to BodySignal' })).toBeVisible();
  await page.getByRole('button', { name: 'Get started' }).click();
  await expect(page.getByLabel('Preferred name')).toHaveValue('');
});

test('existing user offer wording is non-destructive (personalize, not reset)', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  // Simulate an existing user with saved work but no profile: a saved journal
  // entry in the owner-scoped journal store (legacy/base key, v2 namespace).
  await page.evaluate(() => {
    window.localStorage.setItem('somatic_journal_logs:v2:anonymous', JSON.stringify([{ id: 'seed-entry-1' }]));
  });
  await page.reload();
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: 'Personalize BodySignal' })).toBeVisible();
  await expect(page.getByText(/Your existing data is never touched\./)).toBeVisible();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByRole('heading', { name: 'Personalize BodySignal' })).toBeHidden();
  await page.reload();
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { name: 'Personalize BodySignal' })).toBeHidden();
});

test('edit profile: name, greeting preference, goals, reset personalization', async ({ page }) => {
  await completeOnboarding(page, 'Nick');
  await expect(page.getByText(/Good (morning|afternoon|evening), Nick\./)).toBeVisible();
  await navigate(page, 'My Space');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await expect(page.getByRole('heading', { name: 'What BodySignal knows about me' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await expect(page.getByRole('heading', { name: 'Edit profile' })).toBeVisible();
  await page.getByLabel('Preferred name').fill('Nicholas');
  await page.getByLabel('Greeting preference').selectOption('off');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile updated.')).toBeVisible();
  await navigate(page, 'Home');
  await expect(page.getByText(/Nicholas/)).toBeHidden();
  // Re-enable greeting and confirm it uses the new name.
  await navigate(page, 'My Space');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await expect(page.getByRole('heading', { name: 'What BodySignal knows about me' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Greeting preference').selectOption('on');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await navigate(page, 'Home');
  await expect(page.getByText(/Good (morning|afternoon|evening), Nicholas\./)).toBeVisible();

  // Permissions live in About me.
  await navigate(page, 'My Space');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await expect(page.getByRole('heading', { name: 'What BodySignal knows about me' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Personalization permissions' })).toBeVisible();
  const mlToggle = page.getByRole('checkbox', { name: /Use my Message Lab history to personalize AI tools/ });
  await expect(mlToggle).not.toBeChecked();
  await mlToggle.check();
  await expect(page.getByText('Personalization settings saved.')).toBeVisible();

  // Reset personalization keeps records.
  await page.getByRole('button', { name: 'Reset personalization' }).click();
  await expect(page.getByText(/Reset goals, focus, preferences, and permissions to defaults\?/)).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByText(/Personalization reset\. Your saved records were not touched\./)).toBeVisible();
});

test('assessment snapshot language is source-labeled in About me', async ({ page }) => {
  await completeOnboarding(page, 'Nick');
  // Seed a saved Attachment snapshot exactly where the Journey stores it
  // (anonymous owner namespace of the snapshot store).
  await page.evaluate(() => {
    const snapshot = {
      snapshotId: 'ui-snap-1',
      createdAt: '2026-05-01T00:00:00.000Z',
      development: false,
      definitionId: 'bodysignal-attachment-assessment',
      definitionVersion: 'attachment-assessment-v3',
      assessmentVersion: 'attachment-assessment-v3',
      scoringVersion: 'bodysignal-scoring-v2',
      scope: 'general',
      relationshipTarget: 'general',
      general: { anxiety: 0.4, avoidance: 0.5 },
      currentRelationship: { anxiety: null, avoidance: null },
      state: { activation: 0.5 },
      interpretationReadiness: 'enough-context',
    };
    window.localStorage.setItem('bodysignal_attachment_snapshots:v1:anonymous', JSON.stringify({ schemaVersion: 1, snapshots: [snapshot] }));
  });
  await navigate(page, 'My Space');
  await page.reload();
  await ackMedicalNotice(page);
  // Reload resets to Home; return to the profile view.
  await navigate(page, 'My Space');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  // About me shows the source-labeled line, not an identity label.
  await expect(page.getByText(/Your latest Attachment assessment showed a Attachment self-report/)).toBeVisible();
  await expect(page.getByText(/1 saved snapshot in total\./)).toBeVisible();
  await expect(page.getByText(/anxiously attached/)).toBeHidden();
  await expect(page.getByText(/1 saved snapshot in total\./)).toBeVisible();
});

test('Feedback & Ideas: categories, idea extras, truthful status, privacy copy', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  await navigate(page, 'My Space');
  await page.getByRole('button', { name: 'Feedback & Ideas' }).click();
  await expect(page.getByRole('heading', { name: /Tell BodySignal what to fix, add, or clarify/ })).toBeVisible();

  // Feature-idea extras appear only for idea/feature categories.
  await page.getByRole('radio', { name: 'Something isn’t working' }).check();
  await expect(page.getByText('What would you like BodySignal to do?')).toBeHidden();
  await page.getByRole('radio', { name: 'I have an idea' }).check();
  await expect(page.getByText('What would you like BodySignal to do?')).toBeVisible();

  await page.getByLabel('What would you like BodySignal to do?').fill('A calmer color scheme for late nights.');
  await page.getByLabel('Title (optional)').fill('Dark mode polish');
  await page.getByLabel('Message').fill('The current colors feel too bright after sunset.');
  await page.getByRole('radio', { name: 'Important' }).check();
  await page.getByRole('button', { name: 'Save feedback' }).click();

  // Truthful status: saved locally, never "sent".
  await expect(page.getByText(/Saved on this device\. Feedback submission to the BodySignal team is not available in this build yet/)).toBeVisible();
  await expect(page.getByText('Feedback sent')).toBeHidden();
  await expect(page.getByText('Saved locally — not submitted')).toBeVisible();

  // Privacy copy: exactly what is attached, and what never is.
  await expect(page.getByText(/Only low-risk technical context/)).toBeVisible();
  await expect(page.getByText(/Never attached: journal entries, Message Lab text, timeline records, assessment answers/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Saved on this device' })).toBeVisible();

  // Reachable from unified search and the footer.
  await navigate(page, 'Home');
  await page.getByLabel('Search BodySignal').fill('feedback');
  await expect(page.getByRole('option', { name: /Feedback & Ideas/ })).toBeVisible();
  await page.getByRole('button', { name: 'Feedback & Ideas' }).last().click();
  await expect(page.getByRole('heading', { name: /Tell BodySignal what to fix, add, or clarify/ })).toBeVisible();
});

test('About me and Feedback are discoverable in unified search without indexing private values', async ({ page }) => {
  // A name that cannot collide with any indexed content.
  await completeOnboarding(page, 'Zyxwvperson');
  await page.getByLabel('Search BodySignal').fill('about me');
  await expect(page.getByRole('option', { name: /About me — what BodySignal knows/ })).toBeVisible();
  await page.getByRole('option', { name: /About me — what BodySignal knows/ }).click();
  await expect(page.getByRole('heading', { name: 'What BodySignal knows about me' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Personalization permissions' })).toBeVisible();
  await expect(page.getByText(/What stays where/)).toBeVisible();

  await navigate(page, 'Home');
  await page.getByLabel('Search BodySignal').fill('personalize');
  await expect(page.getByRole('option', { name: /Personalize BodySignal/ })).toBeVisible();
  // Private profile values are not indexed into search.
  await page.getByLabel('Search BodySignal').fill('Zyxwvperson');
  await expect(page.getByText('No local results found. Try another word or phrase.')).toBeVisible();
});

test('responsive QA: onboarding, About me, and Feedback usable at all four sizes', async ({ page }) => {
  await page.goto('/');
  await ackMedicalNotice(page);
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    // Onboarding page.
    await page.getByRole('button', { name: 'Start setup' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome to BodySignal' })).toBeVisible();
    await expect(page.getByText('Step 1 of 5')).toBeVisible();
    await overflow(page);
    await page.getByRole('button', { name: 'Get started' }).click();
    await expect(page.getByRole('heading', { name: 'What should BodySignal call you?' })).toBeVisible();
    await overflow(page);
    // Profile edit usable.
    await navigate(page, 'My Space');
    await expect(page.getByRole('heading', { name: 'My BodySignal' })).toBeVisible();
    await overflow(page);
    // Feedback form usable (button inside main, not the footer one).
    await navigate(page, 'Home');
    await page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: 'My Space' }).press('Enter');
    await page.getByRole('main').getByRole('button', { name: 'Feedback & Ideas' }).click();
    await expect(page.getByRole('heading', { name: /Tell BodySignal what to fix, add, or clarify/ })).toBeVisible();
    await overflow(page);
    // Personalized Home does not break layout.
    await navigate(page, 'Home');
    await overflow(page);
  }
});
