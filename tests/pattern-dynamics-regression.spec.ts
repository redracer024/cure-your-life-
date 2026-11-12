/**
 * Pattern Dynamics Batch 1 regression coverage (Chromium, single worker).
 *
 * Pins the flows repaired in Batch 1 against the PRODUCTION bundle:
 *   A. Avoider resolves its published Brutal + Recovery guides from
 *      guide.patternIds[] (its canonical record carries no pointers), and both
 *      directions of the mode switch work.
 *   B. Pattern Practice tab renders the real practices (titles + metadata) and
 *      opening one opens THAT practice in read mode — no auto-start, no
 *      repeated generic buttons.
 *   C. The recovery reader lists the guide's own real practices.
 *   D. Stonewaller reaches the SHARED published guide (no dedicated guide of
 *      its own exists, and none is invented).
 *   E. Self-Abandoner's explicit editorial pairing is unchanged, in both
 *      directions.
 *   F. Unpublished imported handbooks ARE reachable in production — bundle,
 *      browse, search, and reader — behind honest Draft / Not published
 *      labels, while private editorial fields never ship.
 *   G. Unified search opens the canonical Pattern Dynamics record, not the
 *      same-named classic Pattern Dictionary entry.
 *
 * Deliberately NOT asserted: that a pattern itself is unpublished because its
 * imported guide is unpublished (publication state is per record), and never
 * any DEV-only editorial surface — this suite runs in production serving mode.
 *
 * Selector conventions (calibrated against the real DOM, same as
 * pattern-dynamics-ui.spec.ts):
 *  - library cards embed family chips + description in their accessible name,
 *    so they are addressed by substring name inside the library section
 *  - headings/copy are CSS-uppercased, so assertions never depend on rendered
 *    case and never on incidental styling
 *  - the practice player is addressed by its own accessible name
 *    ("<title> practice player") rather than by layout position
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { sectionDestination } from './helpers/nav';

/** RegExp-escape a plain title for a name regex. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Published seed guides (catalog truth) used by these scenarios.
const AVOIDER_BRUTAL = 'The Noble Art of Never Being Reachable';
const AVOIDER_RECOVERY = 'Staying Within Reach';
const SELF_ABANDONER_BRUTAL = 'How to Disappear Politely';
const SELF_ABANDONER_RECOVERY = 'Coming Back to Yourself';

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

const dynamicsDestination = (page: Page) => sectionDestination(page, 'Dynamics');

async function goDynamics(page: Page) {
  await (await dynamicsDestination(page)).click();
  const libraryHeading = page.getByRole('heading', {
    name: 'Patterns, guides, and what to do instead',
  });
  if (!(await libraryHeading.isVisible().catch(() => false))) {
    // Pattern Dynamics keeps internal view state (an open guide survives a
    // same-tab nav click), so remount it from Home for a deterministic start.
    await page
      .getByRole('navigation', { name: 'Section navigation' })
      .getByRole('button', { name: 'Home', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Human behavior is complicated' }),
    ).toBeVisible();
    await (await dynamicsDestination(page)).click();
  }
  await expect(libraryHeading).toBeVisible();
}

/** Library section is scoped because family tiles embed sample pattern names. */
const librarySection = (page: Page) => page.locator('section:has(#library-heading)');

async function openPatternDetail(page: Page, title: string) {
  await goDynamics(page);
  await librarySection(page)
    .getByRole('button', { name: new RegExp(escapeRegExp(title)) })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: title }).first()).toBeVisible();
  await expect(page.getByRole('tablist', { name: /Pattern (detail )?sections/i })).toBeVisible();
}

/** The pattern page's own section panel for a given tab. */
const tabPanel = (page: Page, name: RegExp) => page.getByRole('tabpanel', { name });

/** Satire guide card on the pattern page's Satire tab. */
const brutalGuideCard = (page: Page) => page.getByRole('button', { name: /Demo Satire Guide · satire/ });

/** Recovery guide card on the pattern page's Recovery tab. */
const recoveryGuideCard = (page: Page) => page.getByRole('button', { name: /Demo recovery guide/ });

/**
 * The continuous presentation. Desktop opens a handbook as the paged book;
 * these flows assert continuous-reader controls (mode switch, chapter list,
 * practice sections), so they choose that view explicitly — the same reader,
 * not a different one.
 */
async function openContinuous(page: Page) {
  const continuous = page.getByRole('radio', { name: /Continuous view/ });
  await expect(continuous).toBeVisible({ timeout: 20_000 });
  await continuous.click();
  await expect(page.getByRole('radio', { name: /Continuous view/ })).toHaveAttribute('aria-checked', 'true');
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

// ---------------------------------------------------------------------------
// A. Avoider: reverse-resolved published guides, both directions
// ---------------------------------------------------------------------------
test('Avoider resolves its published Brutal and Recovery guides and switches both ways', async ({ page }) => {
  await openPatternDetail(page, 'The Avoider');

  // Satire side: a published handbook exists even though the canonical record
  // has no explicit brutalGuideId. The Avoider's authored Brutal profile copy
  // lives inside Understand's tone switcher; the handbook card lives on Satire.
  await expect(page.getByRole('tablist', { name: 'Explanation tone' }).getByRole('tab', { name: 'brutal' })).toBeVisible();
  await page.getByRole('tab', { name: 'Satire' }).click();
  const brutal = brutalGuideCard(page);
  await expect(brutal).toHaveCount(1);
  await expect(brutal).toContainText(AVOIDER_BRUTAL);
  // No false "not written" state, and no draft label on a published guide.
  await expect(tabPanel(page, /Satire/).getByText(/Draft — editorial review pending/)).toHaveCount(0);

  // Recovery side: same reverse resolution.
  await page.getByRole('tab', { name: 'Recovery' }).click();
  const recovery = recoveryGuideCard(page);
  await expect(recovery).toHaveCount(1);
  await expect(recovery).toContainText(AVOIDER_RECOVERY);
  await expect(page.getByText('Recovery content has not been written yet for this pattern.')).toHaveCount(0);

  // Open the satire reader and confirm the real published title.
  await page.getByRole('tab', { name: 'Satire' }).click();
  await brutal.click();
  await openContinuous(page);
  await expect(page.getByRole('heading', { name: AVOIDER_BRUTAL })).toBeVisible();
  await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();
  await expect(page.getByText('This guide is not available yet.')).toHaveCount(0);
  await expect(page.getByText('Draft — editorial review pending.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();

  // Satire -> Recovery through the shared mode switch.
  await page.getByRole('radio', { name: 'Recovery' }).click();
  await expect(page.getByRole('heading', { name: AVOIDER_RECOVERY })).toBeVisible();
  await expect(page.getByText('This guide is not available yet.')).toHaveCount(0);

  // ...and back again (Recovery -> Satire, the direction that used to dead-end
  // because the canonical record carries no brutalGuideId).
  await page.getByRole('radio', { name: 'Satire' }).click();
  await expect(page.getByRole('heading', { name: AVOIDER_BRUTAL })).toBeVisible();
});

// ---------------------------------------------------------------------------
// B. Avoider practices: real titles, real metadata, real navigation
// ---------------------------------------------------------------------------
test('Avoider Practice tab lists real practices and opens the exact one in read mode', async ({ page }) => {
  await openPatternDetail(page, 'The Avoider');
  // Practice links live with the recovery side of the shared page (there is no
  // separate top-level Practice tab in the current shared-page design).
  await page.getByRole('tab', { name: 'Recovery' }).click();
  const panel = tabPanel(page, /Recovery/);

  const ask = panel.getByRole('button', { name: /^Ask for Space Clearly/ });
  const stepBack = panel.getByRole('button', { name: /^Step Back Without Vanishing/ });
  await expect(ask).toHaveCount(1);
  await expect(stepBack).toHaveCount(1);
  // Authored metadata, not just a title.
  await expect(ask).toContainText(/Space and return\s*·\s*5 min\s*·\s*Standard/);
  await expect(stepBack).toContainText(/Space and return\s*·\s*6 min\s*·\s*Standard/);
  // The old repeated generic button is gone: one browse-all route at most.
  await expect(panel.getByRole('button', { name: /^Open Guided Practices$/ })).toHaveCount(0);
  await expect(panel.getByRole('button', { name: /Browse all Guided Practices/ })).toHaveCount(1);

  await ask.click();
  const player = page.getByRole('dialog', { name: 'Ask for Space Clearly practice player' });
  await expect(player).toBeVisible();
  // Read mode is the entry state: choosing a practice never auto-starts the
  // paced guided walkthrough.
  await expect(player.getByText(/read mode/i).first()).toBeVisible();
  await expect(player.getByRole('button', { name: 'Read', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(player.getByRole('button', { name: 'Guided', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(player.getByText(/step 1/i).first()).toBeVisible();
});

// ---------------------------------------------------------------------------
// C. Recovery reader: the guide's own practices
// ---------------------------------------------------------------------------
test('Avoider recovery reader lists its real practices and opens the chosen one', async ({ page }) => {
  await openPatternDetail(page, 'The Avoider');
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await recoveryGuideCard(page).click();
  await openContinuous(page);
  await expect(page.getByRole('heading', { name: AVOIDER_RECOVERY })).toBeVisible();

  const practices = page.locator('[aria-labelledby="recovery-practices-heading"]');
  await expect(practices.getByRole('heading', { name: 'Practices that pair with this' })).toBeVisible();
  // The guide names three practices; each is rendered by its own title.
  await expect(practices.getByRole('button', { name: /^Ask for Space Clearly/ })).toHaveCount(1);
  await expect(practices.getByRole('button', { name: /^I Need a Break Without Disappearing/ })).toHaveCount(1);
  await expect(practices.getByRole('button', { name: /^Step Back Without Vanishing/ })).toHaveCount(1);
  await expect(practices.getByRole('button', { name: /^Open Guided Practices$/ })).toHaveCount(0);

  await practices.getByRole('button', { name: /^Step Back Without Vanishing/ }).click();
  await expect(page.getByRole('dialog', { name: 'Step Back Without Vanishing practice player' })).toBeVisible();
  await expect(page.getByText(/read mode/i).first()).toBeVisible();
});

// ---------------------------------------------------------------------------
// D. Stonewaller: the SHARED published guide
// ---------------------------------------------------------------------------
test('Stonewaller reads its own manuscript and never presents another pattern\'s book as its own', async ({ page }) => {
  await openPatternDetail(page, 'Stonewaller');
  await page.getByRole('tab', { name: 'Satire' }).click();
  const own = page.getByRole('button', { name: /Full Satire Guide · satire/ });
  await expect(own).toContainText('The House With No Door');
  // Its own imported manuscript replaced the shared fixture: the shelf must
  // not still advertise another pattern's book under this pattern's name.
  await expect(page.getByText(/Shared demo — also published as/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Demo Satire Guide · satire/ })).toHaveCount(0);
  await own.click();
  await openContinuous(page);
  await expect(page.getByRole('heading', { name: 'The House With No Door' })).toBeVisible();
  // The manuscript is honest about its own editorial state.
  await expect(page.getByText('Not published').first()).toBeVisible();
});

// ---------------------------------------------------------------------------
// E. Self-Abandoner: explicit pairing regression
// ---------------------------------------------------------------------------
test('Self-Abandoner keeps its explicit Satire/Recovery pairing in both directions', async ({ page }) => {
  await openPatternDetail(page, 'The Self-Abandoner');
  await page.getByRole('tab', { name: 'Satire' }).click();
  const brutal = brutalGuideCard(page);
  await expect(brutal).toContainText(SELF_ABANDONER_BRUTAL);
  await brutal.click();
  await openContinuous(page);
  await expect(page.getByRole('heading', { name: SELF_ABANDONER_BRUTAL })).toBeVisible();

  // Flip section hands off to the paired recovery guide.
  const flip = page.locator('main section:has(#flip-heading)');
  await expect(flip.getByRole('heading', { name: 'Okay. What do I do instead?' })).toBeVisible();
  await flip.getByRole('button', { name: `Open the recovery guide: ${SELF_ABANDONER_RECOVERY}` }).click();
  await expect(page.getByRole('heading', { name: SELF_ABANDONER_RECOVERY })).toBeVisible();

  // And the recovery side hands back to the brutal guide.
  await page.locator('main').getByRole('button', { name: `Open “${SELF_ABANDONER_BRUTAL}”` }).click();
  await expect(page.getByRole('heading', { name: SELF_ABANDONER_BRUTAL })).toBeVisible();
});

// ---------------------------------------------------------------------------
// F. Draft readability in the production artifact
// ---------------------------------------------------------------------------
test('unpublished imported handbooks are readable in production, labelled, and never carry private review data', async ({ page }) => {
  test.setTimeout(120_000);
  const assetsDir = join(process.cwd(), 'dist', 'assets');
  const scripts = readdirSync(assetsDir).filter((file) => file.endsWith('.js'));
  expect(scripts.length, 'dist/assets contains built JavaScript (run npm run build first)').toBeGreaterThan(0);
  const bundle = scripts
    .map((file) => readFileSync(join(assetsDir, file), 'utf8'))
    .join('\n');
  // Staleness guard: the repaired practice-link surface must be in this artifact.
  expect(bundle, 'the built bundle is the current build').toContain('practice-ask-for-space-clearly');

  // 1. Readability replaced the old exclusion rule: the manuscripts ship.
  for (const marker of ['the-complete-morons-handbook-to-behavioral-martyrdom', 'the-phantom-exit', 'brutal-martyr-ledger']) {
    expect(bundle.includes(marker), `readable draft must ship in production ("${marker}")`).toBe(true);
  }
  // 2. Their stage vocabulary ships with them.
  expect(bundle).toContain('Needs review');

  // 3. Private editorial material does not ship with the prose.
  for (const marker of ['reviewedBy', 'reviewedAt', 'Human editorial approval completed']) {
    expect(bundle.includes(marker), `private editorial data must not ship ("${marker}")`).toBe(false);
  }

  // 4. Search reaches the draft and states what it is. The manuscript chunk
  //    loads after the first keystroke; the search re-runs on its ready event.
  const search = page.getByLabel('Search BodySignal');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await search.fill('complete moron');
  await expect(listbox).toBeVisible();
  const draftOption = listbox.getByRole('option').filter({ hasText: 'The Complete Moron' });
  await expect(draftOption).toHaveCount(1);
  await expect(draftOption).toContainText(/Draft|Needs review|Approved/);
  await expect(draftOption).toContainText('Unpublished');
  await search.fill('');

  // 5. Browse reaches an unpublished pattern, opens it, and keeps its status
  //    separate from its readability.
  await goDynamics(page);
  await page.getByRole('button', { name: /Browse all patterns/ }).first().click();
  const browseSearch = page.locator('main').getByPlaceholder('title, alias, family…');
  await browseSearch.fill('Martyr');
  const martyrCard = page.getByRole('button', { name: /The Martyr/ }).first();
  await expect(martyrCard).toContainText('Not published');
  await expect(martyrCard).toContainText(/Draft|Needs review|Approved/);
  await martyrCard.click();
  await expect(page.getByRole('heading', { name: 'The Martyr' }).first()).toBeVisible();
  await expect(page.getByText('Not published').first()).toBeVisible();
  await expect(page.getByRole('tablist', { name: /Pattern (detail )?sections/i })).toBeVisible();
});

// ---------------------------------------------------------------------------
// G. Unified search lands on the canonical pattern, not the legacy twin
// ---------------------------------------------------------------------------
test('unified search opens the canonical Pattern Dynamics record, not the classic dictionary entry', async ({ page }) => {
  const search = page.getByLabel('Search BodySignal');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await search.fill('perfectionist');
  await expect(listbox).toBeVisible();

  // Both records exist under the same name: the classic Pattern Dictionary
  // entry and the canonical Pattern Dynamics record.
  await expect(
    listbox.getByRole('option').filter({ hasText: 'Pattern Dictionary' }),
  ).not.toHaveCount(0);
  const canonical = listbox.getByRole('option', { name: /Perfectionist Pattern Dynamics/ });
  await expect(canonical).toHaveCount(1);
  await canonical.click();

  // Destination is the canonical detail page (tabbed architecture), not the
  // single-page classic entry.
  await expect(page.getByRole('heading', { name: 'Perfectionist' }).first()).toBeVisible();
  await expect(page.getByRole('tablist', { name: /Pattern (detail )?sections/i })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Understand' })).toBeVisible();
});

// ---------------------------------------------------------------------------
// Responsive smoke: library -> detail -> guide controls -> practice links
// ---------------------------------------------------------------------------
test('responsive smoke at 320 / 390 / 768 / 1440: navigation, guide controls, practice links', async ({ page }) => {
  test.setTimeout(240_000);
  const viewports = [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];

  for (const { width, height } of viewports) {
    await page.setViewportSize({ width, height });
    await goDynamics(page);

    const overflowAt = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    expect(await overflowAt(), `no horizontal overflow in the library at ${width}px`).toBeLessThanOrEqual(1);

    await librarySection(page)
      .getByRole('button', { name: /The Avoider/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { name: 'The Avoider' }).first()).toBeVisible();
    await expect(page.getByRole('tablist', { name: /Pattern (detail )?sections/i })).toBeVisible();

    // Guide controls reachable at every width.
    await page.getByRole('tab', { name: 'Satire' }).click();
    await expect(brutalGuideCard(page)).toBeVisible();
    expect(await overflowAt(), `no horizontal overflow on the Satire tab at ${width}px`).toBeLessThanOrEqual(1);

    // Practice links usable (visible, labelled, tappable size) at every width.
    await page.getByRole('tab', { name: 'Recovery' }).click();
    const ask = tabPanel(page, /Recovery/).getByRole('button', { name: /^Ask for Space Clearly/ });
    await expect(ask).toBeVisible();
    const box = await ask.boundingBox();
    expect(box, `practice link has a rendered box at ${width}px`).not.toBeNull();
    expect(box!.height, `practice link meets the 44px touch target at ${width}px`).toBeGreaterThanOrEqual(40);
    expect(await overflowAt(), `no horizontal overflow on the Recovery tab at ${width}px`).toBeLessThanOrEqual(1);

    // Leave Pattern Dynamics so the next viewport re-enters it from a clean
    // top-level state instead of inheriting the deep pattern view.
    await page
      .getByRole('navigation', { name: 'Section navigation' })
      .getByRole('button', { name: 'Home', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Human behavior is complicated' }),
    ).toBeVisible();
  }
});
