// Shared navigation helper for the Playwright specs.
//
// Navigation is GROUPED at every width: the desktop header (>2xl) shows five
// top-level menus, and the compact strip below 2xl shows the same five doors
// (Home plus four groups) whose sheets list the destinations. A destination's
// own button therefore only exists once its group is open, so specs resolve
// membership from the app's own destination map instead of duplicating the
// structure here.
//
// `sectionDestination` returns the locator a spec would have found in the old
// flat strip (so focus/keyboard assertions keep working) after opening whatever
// group it takes to reveal it.

import type { Locator, Page } from '@playwright/test';
import {
  destinationLabelForShort,
  groupLabelForDestination,
  mobileDoorLabelForDestination,
} from '../../src/lib/nav/destinations';

function destinationLongLabel(shortName: string): string | null {
  return destinationLabelForShort(shortName);
}

/**
 * Resolves a destination inside the compact strip, opening its group's sheet
 * when needed, and returns its locator. Falls back to the short label itself so
 * a broken map surfaces as a normal "not visible" failure rather than silently
 * matching the wrong control.
 */
export async function sectionDestination(page: Page, shortName: string): Promise<Locator> {
  const section = page.getByRole('navigation', { name: 'Section navigation' });
  const long = destinationLongLabel(shortName);
  if (!long) return section.getByRole('button', { name: shortName, exact: true });

  const doorLabel = mobileDoorLabelForDestination(long);
  if (!doorLabel) return section.getByRole('button', { name: shortName, exact: true });

  const door = section.getByRole('button', { name: doorLabel, exact: true });
  if (!(await door.isVisible().catch(() => false))) {
    return section.getByRole('button', { name: shortName, exact: true });
  }
  await door.click();
  return section.getByRole('button', { name: long, exact: true });
}

/**
 * Opens a destination by its compact short label (the label the old flat strip
 * used), opening the owning group first where one is needed.
 */
export async function openSectionDestination(page: Page, shortName: string): Promise<void> {
  await (await sectionDestination(page, shortName)).click();
}

/**
 * Opens a destination at any width: the compact strip below 2xl, the grouped
 * primary menus above it.
 */
export async function openDestination(page: Page, shortName: string, longName: string): Promise<void> {
  const section = page.getByRole('navigation', { name: 'Section navigation' });
  if (await section.isVisible().catch(() => false)) {
    const doorLabel = mobileDoorLabelForDestination(longName);
    const door = doorLabel ? section.getByRole('button', { name: doorLabel, exact: true }) : null;
    if (door && (await door.isVisible().catch(() => false))) {
      await door.click();
      await section.getByRole('button', { name: longName, exact: true }).click();
      return;
    }
  }

  const primary = page.getByRole('navigation', { name: 'Primary navigation' });
  const group = groupLabelForDestination(longName);
  if (group) {
    const toggle = primary.getByRole('button', { name: group, exact: true });
    if (await toggle.isVisible().catch(() => false)) await toggle.click();
  }
  await primary.getByRole('button', { name: longName, exact: true }).click();
}
