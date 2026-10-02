import { test, expect } from '@playwright/test';

const validAnalysis = {
  contractVersion: 'bodysignal-message-lab-v1', summary: 'A specific request with a clear impact statement.',
  observedCommunication: ['The writer names a feeling and asks to agree on a time.'], possibleInterpretations: ['The sender may want reliability around plans.'],
  clearOrConstructive: ['The request is specific.'], communicationChallenges: [],
  attachmentOrActivationCues: [{ id: 'attachment-activation', evidence: 'I felt unsettled', note: 'Names an experience, not its cause.' }],
  pressureOrConflictCues: [], ambiguityOrContradictions: [], safetyContext: { present: false, note: '' }, cannotDetermine: ['Intent and history cannot be known from one message.'],
  rewriteOptions: [{ mode: 'lower-pressure', text: 'I felt unsettled when plans changed. Could we confirm by noon next time?' }],
};

test('Message Lab requires explicit analyze and explicit save; preserves source and rewrites separately', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/message-lab', async (route) => { calls++; await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(validAnalysis) }); });
  await page.goto('/');
  const ack = page.getByRole('button', { name: /I understand and acknowledge/i });
  if (await ack.isVisible().catch(() => false)) await ack.click();
  await page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: 'Messages', exact: true }).click();
  const textbox = page.getByRole('textbox', { name: /What are you thinking of sending/i });
  await textbox.fill('I felt unsettled when plans changed. Can we agree on a time?');
  await expect(page.getByText(/until you select Analyze/i)).toBeVisible();
  expect(calls).toBe(0);
  await page.getByRole('button', { name: 'Analyze message' }).click();
  await expect(page.getByText('A specific request with a clear impact statement.')).toBeVisible();
  expect(calls).toBe(1);
  await page.getByRole('radio', { name: /Lower-pressure/ }).check();
  await page.getByRole('button', { name: 'Save analysis' }).click();
  await expect(page.getByText('Analysis saved on this device.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Outgoing ·/ })).toBeVisible();
  await expect(textbox).toHaveValue('I felt unsettled when plans changed. Can we agree on a time?');
});

test('Home and Message Lab remain usable without horizontal overflow across target widths', async ({ page }) => {
  await page.route('**/api/message-lab', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(validAnalysis) }));
  await page.goto('/');
  const ack = page.getByRole('button', { name: /I understand and acknowledge/i });
  if (await ack.isVisible().catch(() => false)) await ack.click();
  const viewports = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }];
  for (const { width, height } of viewports) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole('search')).toBeVisible();
    await expect(page.getByPlaceholder(/Search a symptom, condition/)).toBeVisible();
    for (const mode of ['Explore', 'Help Me Right Now', 'Relationship Lab', 'My BodySignal']) await expect(page.getByRole('button', { name: new RegExp(mode) }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check a message', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

    await page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: 'Messages', exact: true }).click();
    const textbox = page.getByRole('textbox', { name: /What are you thinking of sending/i });
    await expect(textbox).toBeVisible();
    await expect(page.getByRole('group', { name: /Relationship context/ })).toBeVisible();
    await textbox.fill('A clear request that needs to wrap safely at smaller widths. '.repeat(8));
    await page.getByRole('button', { name: 'Analyze message' }).click();
    await expect(page.getByText(validAnalysis.summary)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save analysis' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: 'Home', exact: true }).click();
  }
});

test('Message Lab fits mobile viewport and validates malformed AI output', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route('**/api/message-lab', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ contractVersion: 'bad' }) }));
  await page.goto('/');
  const ack = page.getByRole('button', { name: /I understand and acknowledge/i });
  if (await ack.isVisible().catch(() => false)) await ack.click();
  await page.getByRole('navigation', { name: 'Section navigation' }).getByRole('button', { name: 'Messages', exact: true }).click();
  const box = page.getByRole('textbox', { name: /What are you thinking of sending/i });
  await box.fill('I need clarity about tomorrow.');
  await page.getByRole('button', { name: 'Analyze message' }).click();
  await expect(page.getByText(/could not be validated/i)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: /Understand an incoming message/ }).click();
  await expect(page.getByRole('textbox', { name: /What did they write/i })).toBeVisible();
});
