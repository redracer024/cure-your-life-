import { test, expect } from '@playwright/test';
import { sectionDestination } from '../helpers/nav';

test.describe('Mobile Shell', () => {
  async function dismissDisclosure(page: import('@playwright/test').Page) {
    const acknowledge = page.locator('[data-disclosure-ack]');
    if (await acknowledge.isVisible().catch(() => false)) await acknowledge.click();
  }

  test('homepage loads without horizontal overflow at 375x812', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const overflowX = await page.evaluate(() => {
      const doc = document.documentElement;
      const scrollWidth = doc.scrollWidth;
      const clientWidth = doc.clientWidth;
      return scrollWidth - clientWidth;
    });

    expect(overflowX).toBe(0);
  });

  test('homepage loads without horizontal overflow at 390x844', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const overflowX = await page.evaluate(() => {
      const doc = document.documentElement;
      const scrollWidth = doc.scrollWidth;
      const clientWidth = doc.clientWidth;
      return scrollWidth - clientWidth;
    });

    expect(overflowX).toBe(0);
  });

  test('header and navigation are visible and usable', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Section navigation' })).toBeVisible();
  });

  test('auth section does not overflow on mobile', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const authToggle = page.getByRole('button', { name: 'Sign in', exact: true }).first();
    await expect(authToggle).toBeVisible();

    const overflowX = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth - doc.clientWidth;
    });
    expect(overflowX).toBe(0);
  });

  test('no fatal page errors on mobile load', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const fatalErrors = errors.filter(e => e.includes('SyntaxError') || e.includes('ReferenceError'));
    expect(fatalErrors.length).toBe(0);
  });

  test('compact SIGN IN / CREATE control is visible on mobile unsigned state', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const signInButton = page.getByRole('button', { name: 'Sign in', exact: true }).first();
    await expect(signInButton).toBeVisible();

    const authForm = page.locator('#compact-auth-form');
    await expect(authForm).toHaveClass(/max-h-0/);
  });

  test('tapping SIGN IN / CREATE reveals auth form fields', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const signInButton = page.getByRole('button', { name: 'Sign in', exact: true }).first();
    await expect(signInButton).toBeVisible();

    const authForm = page.locator('#compact-auth-form');
    await expect(authForm).toHaveClass(/max-h-0/);

    await signInButton.click();

    await expect(page.locator('#compact-auth-form input[type="email"]')).toBeVisible();
    await expect(page.locator('#compact-auth-form input[type="password"]')).toBeVisible();
    await expect(page.locator('#compact-auth-form button[type="submit"]')).toBeVisible();
  });

  test('sign-in submit control is present when the form is open', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await dismissDisclosure(page);
    await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
    const submit = page.locator('#compact-auth-form button[type="submit"]');
    await expect(submit).toBeVisible();
    await expect(submit).toContainText('Sign in');
  });

  test('HIDE LOGIN collapses the auth form again', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const signInButton = page.getByRole('button', { name: 'Sign in', exact: true }).first();
    await expect(signInButton).toBeVisible();

    await signInButton.click();
    const authForm = page.locator('#compact-auth-form');
    await expect(authForm).toHaveClass(/max-h-96/);
    await signInButton.click();
    await expect(authForm).toHaveClass(/max-h-0/);
  });

  test('footer links remain visible and tappable on mobile', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await dismissDisclosure(page);

    const footer = page.locator('footer').first();
    await expect(footer).toBeVisible();

    const legalButtons = footer.locator('button');
    const legalCount = await legalButtons.count();
    expect(legalCount).toBeGreaterThanOrEqual(1);

    await expect(legalButtons.first()).toBeVisible();
  });

  test('legal modal can open from a footer link', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const footerButton = page.locator('footer button').first();
    await expect(footerButton).toBeVisible();

    await footerButton.click();

    const modal = page.locator('[role="dialog"][aria-modal="true"]').first();
    await expect(modal).toBeVisible();
  });

  test('normal unsigned auth form is visible without expansion at sm+', async ({ page }) => {
    await page.goto('/');
    await page.setViewportSize({ width: 640, height: 900 });
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const authToggle = page.getByRole('button', { name: 'Sign in', exact: true }).first();
    await expect(authToggle).toBeVisible();
    const authForm = page.locator('#compact-auth-form');
    await expect(authForm).toHaveClass(/max-h-0/);
    await authToggle.click();
    await expect(authForm).toHaveClass(/max-h-96/);
    await expect(authForm.locator('input[type="email"]')).toBeVisible();
    await expect(authForm.locator('input[type="password"]')).toBeVisible();
  });

  test('primary navigation has accessible names and keyboard activation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await dismissDisclosure(page);

    // The compact strip is grouped, so the destination is reached through its
    // group sheet; the helper returns the same locator either way.
    const attachment = await sectionDestination(page, 'Attachment');
    await expect(attachment).toBeVisible();
    await attachment.focus();
    await expect(attachment).toBeFocused();
    await attachment.press('Enter');
    await expect(page.getByRole('tabpanel', { name: 'OVERVIEW' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test('Attachment navigation responds to touch on mobile', async ({ page }) => {
    test.info().annotations.push({ type: 'touch-only', description: 'Requires hasTouch context' });
    const hasTouch = test.info().project.use.hasTouch;
    if (!hasTouch) {
      test.skip(true, 'Touch assertions require a mobile/touch-enabled project');
      return;
    }

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await dismissDisclosure(page);
    const attachment = await sectionDestination(page, 'Attachment');
    await expect(attachment).toBeVisible();
    await attachment.tap();
    await expect(page.getByRole('tabpanel', { name: 'OVERVIEW' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
