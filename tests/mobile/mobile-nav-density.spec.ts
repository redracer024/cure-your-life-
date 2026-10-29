/**
 * Mobile navigation density (Part E §43–§45).
 *
 * The compact navigation below 2xl used to be ONE horizontal scroller holding all
 * twenty destinations (~1300px of content at a 390px viewport): five were visible
 * and fifteen were off-screen, with none of the grouping the desktop header
 * establishes. It is now five doors — Home plus the same four groups — whose
 * sheets list the destinations they own.
 *
 * These assertions are about the product contract, not pixels:
 *  - five doors fit without horizontal scrolling at 360 / 390 / 430
 *  - the doors are the groups themselves, not a census of destinations
 *  - opening a door reveals exactly that group's destinations, and nothing is lost
 *  - a destination navigates and closes the sheet; Escape closes it too
 *  - search remains reachable (it lives on Home and in the header)
 */
import { test, expect, type Page } from '@playwright/test';
import { ALL_DESTINATIONS, NAV_GROUPS } from '../../src/lib/nav/destinations';

const VIEWPORTS = [
  { name: '360', width: 360, height: 800 },
  { name: '390', width: 390, height: 844 },
  { name: '430', width: 430, height: 932 },
];

const DOOR_LABELS = ['Home', ...NAV_GROUPS.map((group) => group.mobileLabel)];

async function openApp(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

test('the compact strip is five doors, not a twenty-item scroller', async ({ page }) => {
  test.setTimeout(120_000);

  for (const viewport of VIEWPORTS) {
    await openApp(page, viewport.width, viewport.height);
    const section = page.getByRole('navigation', { name: 'Section navigation' });
    await expect(section, `${viewport.name}: compact navigation visible`).toBeVisible();

    // Exactly the five doors are present, all of them visible…
    const buttons = section.getByRole('button');
    await expect(buttons, `${viewport.name}: door count`).toHaveCount(DOOR_LABELS.length);
    for (const label of DOOR_LABELS) {
      await expect(
        section.getByRole('button', { name: label, exact: true }),
        `${viewport.name}: ${label} door visible`,
      ).toBeVisible();
    }

    // …no destination is listed as its own door (the census is gone)…
    for (const destination of ALL_DESTINATIONS) {
      if (DOOR_LABELS.includes(destination.label)) continue;
      await expect(
        section.getByRole('button', { name: destination.label, exact: true }),
        `${viewport.name}: ${destination.label} is behind its group, not loose in the strip`,
      ).toHaveCount(0);
    }

    // …and the strip itself does not need horizontal scrolling.
    const strip = await section.evaluate((element) => {
      const scroller = element.firstElementChild as HTMLElement | null;
      return { overflow: (scroller?.scrollWidth ?? 0) - (scroller?.clientWidth ?? 0) };
    });
    expect(strip.overflow, `${viewport.name}: strip horizontal overflow`).toBeLessThanOrEqual(1);

    const documentOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(documentOverflow, `${viewport.name}: document horizontal overflow`).toBeLessThanOrEqual(1);
  }
});

test('each door opens a labelled sheet with exactly its own destinations', async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page, 390, 844);
  const section = page.getByRole('navigation', { name: 'Section navigation' });

  for (const group of NAV_GROUPS) {
    const door = section.getByRole('button', { name: group.mobileLabel, exact: true });
    await door.click();
    await expect(door).toHaveAttribute('aria-expanded', 'true');
    await expect(door).toHaveAttribute('aria-controls', `nav-sheet-${group.id}`);

    const sheet = section.locator(`#nav-sheet-${group.id}`);
    await expect(sheet).toBeVisible();
    // The sheet is labelled with the group, so the grouping is legible.
    await expect(sheet).toHaveAttribute('aria-label', `${group.label} destinations`);

    for (const destination of group.destinations) {
      await expect(
        sheet.getByRole('button', { name: destination.label, exact: true }),
        `${group.label}: ${destination.label}`,
      ).toBeVisible();
    }
    // Exactly this group's destinations — no leakage from other groups.
    await expect(sheet.getByRole('button')).toHaveCount(group.destinations.length);

    await door.click();
    await expect(sheet).toHaveCount(0);
  }
});

test('no destination was lost: the doors cover the whole destination map', async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page, 360, 800);
  const section = page.getByRole('navigation', { name: 'Section navigation' });

  const reachable = new Set<string>();
  for (const group of NAV_GROUPS) {
    await section.getByRole('button', { name: group.mobileLabel, exact: true }).click();
    const labels = await section.locator(`#nav-sheet-${group.id}`).getByRole('button').allTextContents();
    labels.forEach((label) => reachable.add(label.trim()));
    await section.getByRole('button', { name: group.mobileLabel, exact: true }).click();
  }

  const expected = ALL_DESTINATIONS.map((destination) => destination.label);
  expect([...reachable].sort()).toEqual([...new Set(expected)].sort());
});

test('choosing a destination navigates, and Escape closes the sheet', async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page, 390, 844);
  const section = page.getByRole('navigation', { name: 'Section navigation' });

  // Escape closes an open sheet without navigating.
  await section.getByRole('button', { name: 'Tools', exact: true }).click();
  await expect(section.locator('#nav-sheet-tools')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(section.locator('#nav-sheet-tools')).toHaveCount(0);

  // One tap deeper reaches the destination, and the sheet closes behind it.
  await section.getByRole('button', { name: 'Tools', exact: true }).click();
  await section.locator('#nav-sheet-tools').getByRole('button', { name: 'Guided Practices', exact: true }).click();
  await expect(section.locator('#nav-sheet-tools')).toHaveCount(0);
  await expect(
    section.getByRole('button', { name: 'Tools', exact: true }),
    'the owning door stays marked as the active group',
  ).toHaveAttribute('aria-current', 'page');
});

test('search is still reachable on mobile, and reaching it changes nothing about the doors', async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page, 430, 932);

  // The header keeps its searchable entry points.
  await expect(page.getByRole('button', { name: 'ANALYZE SYMPTOM' })).toBeVisible();

  // Home carries the global search; the compact navigation stays five doors.
  const section = page.getByRole('navigation', { name: 'Section navigation' });
  await section.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What feels most important today?' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Search BodySignal' })).toBeVisible();
  await expect(section.getByRole('button')).toHaveCount(DOOR_LABELS.length);
});
