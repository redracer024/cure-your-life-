import { test, expect } from '@playwright/test';
import { sectionDestination } from './helpers/nav';

test('debug tabs', async ({ page }) => {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
  await (await sectionDestination(page, 'Dynamics')).click();
  await expect(page.getByText('Recognize a pattern, see what may drive it')).toBeVisible({ timeout: 20_000 });
  await page.getByLabel('Explore by family').getByRole('button', { name: 'Browse all patterns' }).click();
  await expect(page.getByRole('heading', { name: 'All patterns' })).toBeVisible({ timeout: 20_000 });
  await page.getByPlaceholder(/title, alias, family/i).fill('The Chronic Interrupter');
  await page.getByRole('button', { name: /The Chronic Interrupter/ }).first().click();
  await expect(page.getByRole('heading', { name: /The Chronic Interrupter/ }).first()).toBeVisible({ timeout: 20_000 });
  const tabs = page.getByRole('tablist', { name: 'Pattern detail sections' }).getByRole('tab');
  console.log('TABCOUNT>>>' + await tabs.count());
  for (let i = 0; i < await tabs.count(); i++) {
    console.log('TAB>>>' + await tabs.nth(i).innerText() + ' selected=' + await tabs.nth(i).getAttribute('aria-selected'));
  }
  const badge = page.getByText('Draft — editorial review pending');
  console.log('DRAFTBADGE>>>' + await badge.count());
});
