// Connected Exploration UI flows — symptom page grammar (Part LIII), pattern
// page + origin-aware navigation (Part LIV) and the journal save path
// (Part LV, without any live AI dependency).
//
// Run: npx playwright test --config=playwright.connected-exploration.config.ts
//
// These flows assert DEV-only surfaces (editorial preview patterns) and the
// anonymous-scope journal store, so they run against the development server.

import { test, expect, type Page } from '@playwright/test';
import { openDestination } from './helpers/nav';

const ANONYMOUS_JOURNAL_KEY = 'somatic_journal_logs:v2:anonymous';

async function dismissDisclosure(page: Page) {
  const acknowledge = page.getByRole('button', { name: /I understand and acknowledge/i });
  if (await acknowledge.isVisible().catch(() => false)) await acknowledge.click();
}

const openTab = openDestination;

async function noHorizontalOverflow(page: Page) {
  return page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
}

async function readJournal(page: Page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Array<Record<string, unknown>>) : [];
  }, ANONYMOUS_JOURNAL_KEY);
}

/** Open one symptom page and wait for its grammar to render. */
async function openSymptom(page: Page, category: RegExp, ailment: RegExp) {
  await dismissDisclosure(page);
  await openTab(page, 'Dictionary', 'Psychosomatic Dictionary');
  await page.getByRole('button', { name: category }).first().click();
  await page.getByRole('button', { name: ailment }).first().click();
  await expect(page.getByRole('button', { name: /Red flags first/ })).toBeVisible({ timeout: 20_000 });
}

test.describe('symptom page grammar', () => {
  test('clinical reality leads, one active lens, sticky selector, no fabrication', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await openSymptom(page, /CHEST & BREATHING/i, /^Chest Tightness/i);

    // Part XXI: red flags are visible without opening a tab.
    await expect(page.getByText(/Seek care promptly if you notice/i)).toBeVisible();

    // Part XIX: the section grammar, and only sections this record can fill.
    await expect(page.getByRole('button', { name: /Red flags first/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /One lens at a time/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Practice & support/ })).toBeVisible();

    // Part XXII: the lens section carries a sticky header.
    await page.getByRole('button', { name: /One lens at a time/ }).click();
    await expect(page.getByText(/READ THROUGH A LENS/i)).toBeVisible();
    await expect(page.locator('.sticky').first()).toBeVisible();

    // Part XX / LVII: a real tablist with exactly one selected lens…
    const tablist = page.getByRole('tablist', { name: /lenses/i });
    await expect(tablist).toBeVisible();
    const tabs = tablist.getByRole('tab');
    expect(await tabs.count()).toBeGreaterThan(1);
    await expect(tablist.locator('[aria-selected="true"]')).toHaveCount(1);
    // …and exactly ONE lens body rendered (lenses never stack).
    await expect(page.getByRole('tabpanel')).toHaveCount(1);

    const initialLabels = await tabs.allTextContents();
    const alternate = initialLabels.map((label) => label.trim()).find((label) => !/^Clinical$/i.test(label)) as string;
    expect(alternate).toBeTruthy();

    // Switching a lens REPLACES the body: still exactly one panel, still one
    // selected tab, and the previous lens's copy is gone.
    await tablist.getByRole('tab', { name: alternate }).click();
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await expect(tablist.locator('[aria-selected="true"]')).toHaveCount(1);
    await expect(page.getByRole('tab', { name: /^Clinical$/i })).toHaveAttribute('aria-selected', 'false');

    // Part LVII: keyboard movement preserves the single-lens invariant.
    await tablist.getByRole('tab', { name: alternate }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tablist.locator('[aria-selected="true"]')).toHaveCount(1);
    await expect(page.getByRole('tabpanel')).toHaveCount(1);

    // Part XXVIII / L: no typed symptom→pattern data exists, so the connection
    // row is ABSENT rather than filled with invented psychology.
    await expect(page.getByText(/Explore alongside this/i)).toHaveCount(0);

    // Part VI: the optional body check is present and offered, never required.
    await expect(page.getByText(/OPTIONAL — NOTICE SOMETHING\?/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'jaw / face', exact: true })).toBeVisible();

    // Part LVI: no horizontal overflow at desktop width.
    const desktop = await noHorizontalOverflow(page);
    expect(desktop.scrollWidth).toBeLessThanOrEqual(desktop.width + 1);
  });

  test('mobile lens chips stay compact and never overflow the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await openSymptom(page, /CHEST & BREATHING/i, /^Chest Tightness/i);
    await page.getByRole('button', { name: /One lens at a time/ }).click();

    const tablist = page.getByRole('tablist', { name: /lenses/i });
    await expect(tablist).toBeVisible();
    // Horizontally scrollable chip row (Part XXIII), not a wrapped two-line bar.
    await expect(tablist).toHaveCSS('overflow-x', 'auto');

    const compact = await noHorizontalOverflow(page);
    expect(compact.scrollWidth).toBeLessThanOrEqual(compact.width + 1);
  });
});

test.describe('pattern page + origin-aware navigation', () => {
  test('a body/symptom door returns to the pattern in one hop, guide mode preserved', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await dismissDisclosure(page);
    await openTab(page, 'Dynamics', 'Pattern Dynamics');

    await page.getByRole('button', { name: /The Controller/i }).first().click();
    await expect(page.getByRole('heading', { name: /The Controller/i })).toBeVisible({ timeout: 20_000 });

    // Part XXV: the Brutal / Recovery reading surface is preserved. The
    // two-position mode switch belongs to the handbook readers, so the pattern
    // page exposes the way in (the Brutal and Recovery tabs) and the readers
    // own the switch — asserted here so the duplicate control cannot creep
    // back onto the pattern page.
    const detailTabs = page.getByRole('tablist', { name: /Pattern detail sections/i });
    await expect(detailTabs.getByRole('tab', { name: /Brutal/i })).toBeVisible();
    await expect(detailTabs.getByRole('tab', { name: /Recovery/i })).toBeVisible();
    await expect(page.getByRole('radiogroup', { name: /Guide mode/i })).toHaveCount(0);

    // Part XXVIII: the pattern's own authored symptom label resolved to a real
    // page — phrased as a pointer, never as a causal claim.
    await expect(page.getByText(/BODY & SYMPTOM PAGES/i)).toBeVisible();
    await page.getByRole('button', { name: /Tension Headaches/i }).first().click();

    // Part XXXI: an obvious return affordance naming the door we came through.
    const back = page.getByRole('button', { name: /Back to The Controller/i });
    await expect(back).toBeVisible({ timeout: 20_000 });

    // Part XXXII: one hop back to the original door.
    await back.click();
    await expect(page.getByRole('heading', { name: /The Controller/i })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/BODY & SYMPTOM PAGES/i)).toBeVisible();
  });

  test('a pattern with imported handbooks opens them from its guide tabs', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await dismissDisclosure(page);
    await openTab(page, 'Dynamics', 'Pattern Dynamics');

    // The Angry One has an imported satirical + recovery pair that the runtime
    // catalog still holds unpublished: the pattern page must offer the real
    // manuscript (honestly labeled) rather than "still being written".
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('bodysignal:dynamics-open', { detail: 'the-angry-one' }));
    });
    await expect(page.getByRole('heading', { name: /The Angry One/i })).toBeVisible({ timeout: 20_000 });

    await page.getByRole('tab', { name: 'Brutal' }).click();
    const brutalCard = page.getByRole('button', { name: /Full Brutal Guide · satire/i });
    await expect(brutalCard).toBeVisible();
    await expect(brutalCard).toContainText(/Draft — editorial review pending/i);
    await expect(page.getByText(/Brutal profile is still being written/i)).toHaveCount(0);

    await brutalCard.click();
    // The reader owns the [ Brutal | Recovery ] switch, and its counterpart is
    // reachable in one hop.
    const guideMode = page.getByRole('radiogroup', { name: /Guide mode/i });
    await expect(guideMode.getByRole('radio', { name: /Brutal/i })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();

    await guideMode.getByRole('radio', { name: /Recovery/i }).click();
    await expect(page.getByText(/Core theme:/i)).toBeVisible({ timeout: 20_000 });
  });

  test('a pattern reflection question answers straight into the Journal', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await dismissDisclosure(page);
    await openTab(page, 'Dynamics', 'Pattern Dynamics');

    // Open one specific pattern through the app's own cross-page navigation
    // event — the same plumbing a connection chip uses — so the assertion does
    // not depend on the library's search/filter state.
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('bodysignal:dynamics-open', { detail: 'people-pleaser' }));
    });
    await expect(page.getByRole('heading', { name: /People-Pleaser/i })).toBeVisible({ timeout: 20_000 });

    // Part XXVI: questions are placed in context (after-intro), not dumped at
    // the bottom of the page.
    // The prompt renders in the registry-driven, placement-aware slot. (The
    // same wording also appears in the pattern's own Understand reflection
    // list, so the slot is scoped explicitly rather than matched globally.)
    const slot = page.locator('section[aria-label="A quick reflection"]');
    await expect(slot.getByText(/say 'whatever' even when you actually have a preference/i)).toBeVisible();

    // Parts VIII / XXXIII: answering IS saving, and the body check then rides
    // along in the same observation.
    const group = slot.getByRole('group', { name: /say 'whatever'/i });
    await group.getByText('Often', { exact: true }).click();
    await expect(slot.getByText(/Saved to Journal/i)).toBeVisible();

    const entries = await readJournal(page);
    expect(entries.length).toBeGreaterThanOrEqual(1);
    const entry = entries[0] as Record<string, any>;
    expect(entry.entryType).toBe('guided-question');
    expect(entry.source.type).toBe('pattern');
    expect(entry.questions?.[0]?.id).toBe('pp-hidden-preference');
    expect(entry.questions?.[0]?.answer).toBe('Often');
    expect(entry.clusterId).toBeTruthy();
  });
});

test.describe('journal observation save path', () => {
  test('body chips save one clustered observation that survives a reload', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await openSymptom(page, /CHEST & BREATHING/i, /^Chest Tightness/i);

    // Part VIII: one action — the tap itself saves.
    await page.getByRole('button', { name: 'jaw / face', exact: true }).click();
    await expect(page.getByText(/Saved to Journal/i).first()).toBeVisible({ timeout: 10_000 });

    // Part XXXIV: a second notice in the same moment joins the SAME observation.
    await page.getByRole('button', { name: 'chest', exact: true }).click();
    await page.waitForTimeout(600);

    const entries = await readJournal(page);
    expect(entries.length).toBe(1);
    const entry = entries[0] as Record<string, any>;
    expect(entry.clusterId).toBeTruthy();
    expect(entry.source.type).toBe('symptom');
    expect(entry.bodySignals?.length).toBe(2);
    // Part V: an observation, never a causal claim.
    expect(entry.bodySignals?.[0]).not.toHaveProperty('causedBy');
    expect(entry.bodySignals?.[0]).not.toHaveProperty('derivedFromPattern');

    // Part LII: the entry survives a reload.
    await page.reload();
    await page.waitForLoadState('networkidle');
    const afterReload = await readJournal(page);
    expect(afterReload.length).toBe(1);
    expect((afterReload[0] as Record<string, any>).bodySignals?.length).toBe(2);
  });
});
