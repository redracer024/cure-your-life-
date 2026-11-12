/**
 * Focused Pattern Dynamics UI suite (Chromium, single worker).
 *
 * Covers: library + filters + framework note, pattern detail (observed sections,
 * clinical generic copy only, accountability line), Brutal Guide (satire notice,
 * ack gate, flip to Recovery), Recovery Guide (arc badges, practice handoff,
 * satirical counterpart), save pattern + My BodySignal link-through, discovery
 * suggestions, dark-humor preference, unified search, and responsive overflow QA
 * at 320 / 390 / 768 / 1440 — one section navigated per viewport.
 *
 * First real handbook import coverage: the development-only Editorial drafts
 * section previews the unpublished "Look What I Did For You" / The Martyr
 * handbook (honest ledger stage badges, satire gate, key content strings, no
 * fake recovery, no scoring, save isolation), while production-like browse and
 * unified search stay free of the unpublished draft.
 *
 * Locator conventions calibrated against the real DOM:
 *  - pattern library cards embed family chips + description in their accessible
 *    name, so card locators use substring name matching + .first()
 *  - page/hero headings are uppercase CSS-transformed; role-name string
 *    matching is case-insensitive, so plain string names are used (never
 *    case-sensitive anchored regexes on headings)
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { sectionDestination } from './helpers/nav';

/** RegExp-escape a plain-title locator into a name regex. */
function escapeRegExp(value: string): string { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

const SAVED_PATTERNS_KEY = 'bodysignal-saved-patterns:v1:anonymous';

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
}

// `Dynamics` and `My Space` live inside the compact strip's groups, so the
// helper opens the owning group's sheet before returning the locator.
const dynamicsButton = (page: Page) => sectionDestination(page, 'Dynamics');
const mySpaceButton = (page: Page) => sectionDestination(page, 'My Space');

async function goDynamics(page: Page) {
  await (await dynamicsButton(page)).click();
  const libraryHeading = page.getByRole('heading', {
    name: 'Patterns, guides, and what to do instead',
  });
  if (!(await libraryHeading.isVisible().catch(() => false))) {
    // Pattern Dynamics is already mounted in a deep guide/pattern view (internal
    // view state survives same-tab navigation). Remount it fresh.
    await page
      .getByRole('navigation', { name: 'Section navigation' })
      .getByRole('button', { name: 'Home', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Human behavior is complicated' }),
    ).toBeVisible();
    await (await dynamicsButton(page)).click();
  }
  await expect(libraryHeading).toBeVisible();
}

async function openPatternDetail(page: Page, title: string) {
  await goDynamics(page);
  // Library section: family tiles also embed sample pattern titles in their
  // accessible names, so a bare page-wide name match can hit a tile instead of
  // the actual pattern card.
  await page.locator('section:has(#library-heading)').getByRole('button', { name: new RegExp(escapeRegExp(title)) }).first().click();
  await expect(
    page.getByRole('heading', { name: title }).first(),
  ).toBeVisible();
}

/**
 * Handbooks default to Book view on desktop: one chapter set into pages, its
 * running head naming the chapter, no guide title as a heading. Assertions about
 * the manuscript itself (title, section headings, chapter cards, Field Notes, a
 * note's own section) belong to Continuous view — the same book, un-paginated —
 * so tests switch explicitly instead of depending on the viewport default.
 */
async function switchToContinuous(page: Page) {
  const continuous = page.getByRole('radio', { name: 'Continuous view' });
  await expect(continuous).toBeVisible();
  await continuous.check();
  await expect(continuous).toBeChecked();
}

/**
 * Unified-search contract for an unpublished manuscript: readable, and never
 * presented as published. Every result that is a manuscript names its kind and
 * ledger stage and says outright that it is unpublished; internal ids and
 * editorial notes stay out of result text. (A production bundle without the
 * draft chunk returns no option at all — that route is covered by the
 * node-side search-index gates, not by this DEV browser spec.)
 */
async function expectDraftSearchResult(page: Page, query: string, title: string, kind: 'Satirical Guide' | 'Recovery Guide') {
  const search = page.getByLabel('Search BodySignal');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await search.fill(query);
  const option = listbox.getByRole('option').filter({ hasText: title }).first();
  await expect(option).toBeVisible();
  await expect(option).toContainText(new RegExp(`${kind} · (Approved|Needs review|Draft)`));
  await expect(option).toContainText('Unpublished manuscript');
}

test.beforeEach(async ({ page }) => {
  await bringAppUp(page);
});

test('library badges published seed fixtures as demos, never as complete handbooks', async ({ page }) => {
  await goDynamics(page);
  const library = page.locator('section:has(#library-heading)');
  // Two SHORT seed pairs are published and browsable in the library section —
  // cards carry family chips in their accessible name, and DEV additionally
  // lists unpublished drafts with the SAME card pattern below (honest badges).
  // A visible 'Draft' badge in the library section UNIQUELY identifies a draft
  // card; published seed fixtures are never identified as drafts — they carry
  // their own Demo fixture badge instead, because `published` alone must not
  // present a fixture as a complete handbook.
  await expect(library.getByRole('button', { name: /The Self-Abandoner/ })).toBeVisible();
  await expect(library.getByRole('button', { name: /^The Avoider.*Draft/ })).toHaveCount(0);
  // ...and the classic dictionary handoff is present.
  await expect(page.getByRole('heading', { name: 'Classic Pattern Dictionary' })).toBeVisible();
  // No imported draft fixture prose is surfaced anywhere in the product UI.
  await expect(page.getByText('Test Brutal Guide (Fixture)')).toHaveCount(0);
  await expect(page.getByText('Test Recovery Guide (Fixture)')).toHaveCount(0);
  // Published seed fixtures render NO review-pending badge (publication state
  // outranks stale seed import metadata — central display-status rule) but DO
  // render the Demo fixture badge (a fixture is not a complete handbook).
  // DEV note: the draft expansion records in the library DO show the draft
  // badge in development (honest draft state); production scope only shows
  // published records, which carry none — that exclusion is asserted at
  // domain level.
  await expect(
    library.getByRole('button', { name: /The Avoider(?!.*editorial review pending)/ }),
  ).toBeVisible();
  await expect(
    library.getByRole('button', { name: /The Self-Abandoner(?!.*editorial review pending)/ }),
  ).toBeVisible();
  // The fixture identification lives where the fixture is offered: the
  // pattern page's guide cards name the Demo fixture instead of a full guide.
  await library.getByRole('button', { name: /The Self-Abandoner/ }).click();
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByRole('button', { name: /Demo Satire Guide · satire/ })).toBeVisible();
  await expect(page.getByText(/Demo fixture — the full handbook is in editorial review/)).toBeVisible();
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await expect(page.getByRole('button', { name: /Demo recovery guide/ })).toBeVisible();
});

test('filters refine the library with labeled selects and the framework note', async ({ page }) => {
  await goDynamics(page);
  await expect(
    page.getByText('The fight/flight/freeze/fawn/flock words are a BodySignal reflection lens'),
  ).toBeVisible();

  const library = page.locator('section:has(#library-heading)');
  await page
    .getByRole('combobox', { name: 'Filter patterns by family' })
    .selectOption({ label: 'Fawn / appeasement-self-erasure' });
  // People-Pleaser is now the unpublished second real editorial record; the
  // published fawn-family seed is The Self-Abandoner (named in the library
  // section without the dev-only Draft badge).
  await expect(library.getByRole('button', { name: /^The Self-Abandoner(?!.*Draft)/ })).toBeVisible();
  await expect(library.getByRole('button', { name: /The Avoider/ })).toHaveCount(0);

  await page
    .getByRole('combobox', { name: 'Filter patterns by survival strategy lens' })
    .selectOption({ label: 'Flight' });
  await expect(library.getByRole('button', { name: /The Avoider/ })).toHaveCount(0);

  await page
    .getByRole('combobox', { name: 'Filter patterns by attachment context' })
    .selectOption({ label: 'Not attachment-related' });
  await expect(
    page.getByText('No patterns match those filters. Try removing one.'),
  ).toBeVisible();

  await page
    .getByRole('combobox', { name: 'Filter patterns by attachment context' })
    .selectOption({ label: 'All contexts' });
  await page
    .getByRole('combobox', { name: 'Filter patterns by survival strategy lens' })
    .selectOption({ label: 'All strategies' });
  await expect(page.locator('section:has(#library-heading)').getByRole('button', { name: /^The Self-Abandoner(?!.*Draft)/ })).toBeVisible();
});

test('discovery returns suggestions labeled as suggestions, not results', async ({ page }) => {
  await goDynamics(page);
  await page.getByRole('button', { name: 'Help me find what fits' }).click();
  await expect(
    page.getByText('This returns suggestions to explore — never results, never a diagnosis.'),
  ).toBeVisible();
  await page.getByRole('radio', { name: 'Away from it' }).check();
  await page.getByRole('radio', { name: 'Stay out of reach' }).check();
  const suggestion = page.getByRole('button', { name: /The Avoider You chose staying out of reach/ });
  await expect(suggestion.first()).toBeVisible();
  await suggestion.first().click();
  await expect(page.getByRole('heading', { name: 'The Avoider' }).first()).toBeVisible();
});

test('default library view carries no dark-humor push', async ({ page }) => {
  await goDynamics(page);
  await expect(page.locator('section:has(#brutal-shortcut-heading)')).toHaveCount(0);
});

test('dark-humor preference surfaces the Brutal guides section on the library page', async ({ page }) => {
  // Journey across My Space → onboarding → profile → library, now ending on a
  // library page that also renders the full imported preview list (148
  // manuscripts). More DOM, same assertions — measured 33s.
  test.slow();
  await (await mySpaceButton(page)).click();
  await page.getByRole('button', { name: 'Personalize BodySignal' }).click();
  // Two-screen setup: what matters most, then where to start.
  await expect(page.getByRole('heading', { name: 'What feels most important to you?' })).toBeVisible();
  await page.getByLabel('Preferred name').fill('Nick');
  await page.getByRole('checkbox', { name: 'Relationships' }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Where should BodySignal start for you?' })).toBeVisible();
  await page.getByRole('radio', { name: 'Journal' }).check();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Somatic Journal' })).toBeVisible();

  await (await mySpaceButton(page)).click();
  const editProfile = page.getByRole('button', { name: 'Edit profile' });
  await editProfile.click();
  const toneSelect = page.getByRole('combobox', { name: 'Guide tone' });
  // The profile card can re-render while the owner re-resolves; retry one edit
  // click if the form was not open yet.
  try {
    await toneSelect.waitFor({ state: 'visible', timeout: 3_000 });
  } catch {
    await editProfile.click();
  }
  await toneSelect.selectOption({ label: 'Dark humor (satire more visible)' });
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile updated.')).toBeVisible();

  await goDynamics(page);
  const brutalSection = page.locator('section:has(#brutal-shortcut-heading)');
  await expect(brutalSection).toBeVisible();
  await expect(
    brutalSection.getByText('Shown more prominently because you picked dark humor in your profile'),
  ).toBeVisible();
  await brutalSection.getByRole('button', { name: 'How to Disappear Politely' }).first().click();
  await switchToContinuous(page);
  await expect(
    page.getByRole('heading', { name: 'How to Disappear Politely' }),
  ).toBeVisible();
  await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();
  // Published runtime guide renders NO contradictory draft/review language.
  await expect(page.getByText('Draft — editorial review pending')).toHaveCount(0);
  await expect(page.getByText('Editorial review required')).toHaveCount(0);
  await expect(page.getByText('Not published')).toHaveCount(0);
});

test('detail: observed sections, clinical generic copy, accountability, guide cards', async ({ page }) => {
  await openPatternDetail(page, 'The Self-Abandoner');
  const main = page.locator('main');
  await expect(main).not.toContainText('Draft — editorial review pending');
  // Phase-3 detail architecture: Understand is the default tab and carries
  // the observed/function/contexts sections with the epistemic framing.
  await expect(page.getByRole('tab', { name: 'Understand' })).toHaveAttribute('aria-selected', 'true');
  // The Understand tab is sectioned (one region per question a reader arrives
  // with), with an index for jumping between the sections.
  const onThisPage = page.getByRole('navigation', { name: 'On this page' });
  await expect(onThisPage).toBeVisible();
  for (const section of ['Overview', 'The loop', 'Origins & triggers', 'Common Forms', 'Relationships', 'Journal prompts', 'Pairings']) {
    await expect(onThisPage.getByRole('button', { name: section, exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: section, exact: true })).toBeVisible();
  }
  // The epistemic framing travels with the observations.
  await expect(page.getByRole('region', { name: 'Overview' })).toContainText('Behavioral observations, not identity claims.');
  await expect(page.getByRole('region', { name: 'Overview' })).toContainText('What the pattern is, what it protects, and what it is not.');
  await expect(page.getByRole('heading', { name: 'Related tools' })).toBeVisible();
  // Switch to Satire/Recovery tabs: paired guide cards render there.
  await page.getByRole('tab', { name: 'Satire' }).click();
  await expect(page.getByRole('button', { name: /Demo Satire Guide · satire/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await expect(page.getByRole('button', { name: /Demo recovery guide/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Understand' }).click();

  // Clinical layer: generic copy only, no mapping. The shared page shows no
  // clinical section at all (it is hidden rather than filled with generic
  // condition talk), so the guard here is its absence plus the accountability
  // line that remains.
  await expect(page.getByRole('heading', { name: 'Clinical overlap' })).toBeHidden();
  await expect(
    page.getByText(
      'Understanding where a behavior came from does not remove responsibility for its impact.',
    ),
  ).toBeVisible();
});

test('clinical layer never implies a condition mapping for any seed pattern', async ({ page }) => {
  await openPatternDetail(page, 'The Avoider');
  const main = page.locator('main');
  await expect(main).toContainText('Clinical overlap');
  // The clinical layer itself must never name a condition. A pattern's own
  // "What this is not" list may name the disorders it is *not* — that is the
  // disavowal the safeguards want, so the condition terms are checked inside
  // the clinical section only, while causal-mapping phrases are still checked
  // across the whole page.
  const clinical = page.locator('section:has(#clinical-heading)');
  // The section may be collapsed for this pattern (honest minimal pages hide
  // the body/clinical layers), but its copy is still in the document and is
  // still held to the no-mapping rule.
  await expect(clinical).toHaveCount(1);
  // The page must disavow diagnosis explicitly — silence is not a safeguard.
  await expect(main).toContainText(/is not .*diagnos|not a diagnosis/i);
  for (const prohibited of [
    'avoidant personality',
    'AvPD',
    'borderline personality',
    'BPD',
    'dissociative identity',
    'DID',
  ]) {
    // Short acronym terms get word-boundary matching: getByText(string) is a
    // case-insensitive substring match, so a bare 'DID' would false-positive
    // on the ordinary English word "did" inside reflection prompts (verified
    // against the live page). The condition acronym is always uppercase, so a
    // case-sensitive word boundary still catches any real mapping while the
    // phrase terms keep their original substring semantics.
    const matcher = prohibited.includes(' ')
      ? prohibited
      : new RegExp(`\\b${prohibited}\\b`);
    await expect(clinical.getByText(matcher)).toHaveCount(0);
  }
  for (const prohibited of ['progresses into', 'is caused by', 'caused by the same']) {
    await expect(main.getByText(prohibited)).toHaveCount(0);
  }
});

test('patterns with and without wired guides never show a dead guide button', async ({ page }) => {
  // Reconciled 2026-10-19: this guard used Anxious Clinger to prove "no wired
  // guide", but its two imported manuscripts (Do You Hate Me Now? / Let the
  // Answer Count) are now registered for preview, so its tabs offer real,
  // honestly-labelled handbooks. The empty-state half now runs on a pattern
  // that genuinely has no manuscript (The Pollyanna), and the Anxious Clinger
  // half asserts the handbooks open instead.
  await goDynamics(page);
  // Open the card from the LIBRARY section: family tiles also embed sample
  // pattern titles in their accessible names.
  const library = page.locator('section:has(#library-heading)');
  await library.getByRole('button', { name: /Anxious Clinger/ }).first().click();
  await expect(
    page.getByRole('heading', { name: 'Anxious Clinger' }).first(),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Satire' }).click();
  const satireGuideCard = page.getByRole('button', { name: /Full Satire Guide · satire/ });
  await expect(satireGuideCard).toBeVisible();
  await expect(satireGuideCard).toContainText(/Draft — editorial review pending/);
  // No blunt-profile Brutal tab: this pattern has no authored Brutal copy.
  await expect(page.getByRole('tab', { name: 'Brutal' })).toHaveCount(0);
  // No recovery guide is wired in the runtime catalog, but this seed pattern
  // still has two real practices in its record, so the honest Recovery tab
  // shows the practices handoff alongside the imported recovery manuscript.
  // (Batch 1 replaced the counted generic handoff button with the real practice
  // links; the section still lists this pattern's two authored practices.)
  await page.getByRole('tab', { name: 'Recovery' }).click();
  const recoveryPracticeLinks = page.locator('[aria-labelledby="recovery-practice-links-heading"]');
  await expect(
    recoveryPracticeLinks.getByRole('heading', { name: 'Practices that pair with this' }),
  ).toBeVisible();
  await expect(recoveryPracticeLinks.getByRole('button', { name: /^One Reassurance Is Allowed to Count/ })).toBeVisible();
  await expect(recoveryPracticeLinks.getByRole('button', { name: /^Stop Checking for the Next Signal/ })).toBeVisible();

  // A pattern with no manuscript at all offers no voice/handbook tabs — the
  // guard the original test existed for. Unavailable voices hide their tabs
  // instead of rendering empty placeholders; the reader stays on Understand.
  await goDynamics(page);
  await page.locator('section:has(#library-heading)').getByRole('button', { name: /The Pollyanna/ }).first().click();
  await expect(page.getByRole('heading', { name: 'The Pollyanna' }).first()).toBeVisible();
  // The shared page always offers its four sections; a pattern with nothing
  // written yet states that in the panel instead of hiding the tab and leaving
  // the reader unsure whether anything exists.
  await expect(page.getByRole('tab', { name: 'Understand' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Satire' }).click();
  const satirePanel = page.getByRole('tabpanel', { name: 'Satire section' });
  await expect(satirePanel).toContainText("Satire handbook hasn't been added yet.");
  // No other pattern's book is substituted, and no guide button pretends to open one.
  await expect(satirePanel.getByRole('button')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Recovery section' })).toContainText(
    'Recovery content has not been written yet for this pattern.',
  );
  await expect(page.getByText('Okay. What do I do instead?')).toHaveCount(0);
});

test('satire: notice announces, ack gates the satire, pattern handed back honestly', async ({ page }) => {
  await openPatternDetail(page, 'The Self-Abandoner');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /Demo Satire Guide · satire/ }).first().click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'How to Disappear Politely' })).toBeVisible();
  await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();
  // Satire sections are gated behind explicit acknowledgment.
  await expect(page.getByText('Rule one: your preferences are rude.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByText('Rule one: your preferences are rude.')).toBeVisible();

  // Honest route back to the factual, non-satirical description. Scoped to the
  // guide's own pattern list: the Back button's label also names the pattern.
  await page
    .getByRole('region', { name: 'The pattern behind the satire' })
    .getByRole('button', { name: 'The Self-Abandoner', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'The Self-Abandoner' }).first(),
  ).toBeVisible();
  // The satire reader hands off honestly: the factual description lives on the
  // pattern page (header + Understand overview), which this route now shows.
  // (Assertion reconciled 2026-10-16: the earlier quoted copy never existed in
  // any source revision — the header renders pattern.description, asserted here.)
  await expect(
    page.locator('header').getByText("discounting or overriding one's own relevant needs"),
  ).toBeVisible();
});

test('satire: flip to the paired recovery guide with direct copy', async ({ page }) => {
  await openPatternDetail(page, 'The Self-Abandoner');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.getByRole('button', { name: /Demo Satire Guide · satire/ }).first().click();
  await switchToContinuous(page);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  const flip = page.getByRole('region', { name: 'Okay. What do I do instead?' });
  await expect(flip.getByRole('heading', { name: 'Okay. What do I do instead?' })).toBeVisible();
  await flip
    .getByRole('button', { name: 'Open the recovery guide: Coming Back to Yourself' })
    .click();
  await expect(page.getByRole('heading', { name: 'Coming Back to Yourself' })).toBeVisible();
});

test('recovery: arc stages, non-linear framing, practices handoff', async ({ page }) => {
  // Reconciled 2026-10-16: The Avoider intentionally has NO runtime guide
  // backlink while its definitive pair stays needs-review/unpublished
  // (tests/pattern-avoider-import.ts 3.15 + 16.12 pin this), and its editorial
  // recovery guide is covered by the avoider-pair preview test below. The
  // arc-stage/non-linear/practices coverage therefore runs against the one
  // pattern whose recovery guide is published: The Self-Abandoner.
  await openPatternDetail(page, 'The Self-Abandoner');
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await page.getByRole('button', { name: /Demo recovery guide/ }).first().click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'Coming Back to Yourself' })).toBeVisible();
  await expect(
    page.getByText('Recovery here is not a straight line and not a finish line.'),
  ).toBeVisible();
  await expect(page.getByText('recognition', { exact: true })).toBeVisible();
  await expect(page.getByText('small step', { exact: true })).toBeVisible();
  await expect(page.getByText('setback', { exact: true })).toBeVisible();
  await expect(page.getByText('new normal', { exact: true })).toBeVisible();
  // Batch 1: every practice row opens its own practice, so the reader keeps one
  // browse-all route into the library instead of a repeated generic button.
  await page.getByRole('button', { name: 'Browse all Guided Practices' }).click();
  await expect(
    page.getByRole('heading', { name: 'What could help right now?' }),
  ).toBeVisible();
});

test('recovery: satirical counterpart links back into the Brutal reader', async ({ page }) => {
  await openPatternDetail(page, 'The Self-Abandoner');
  await page.getByRole('tab', { name: 'Recovery' }).click();
  await page.getByRole('button', { name: /Demo recovery guide/ }).first().click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'Coming Back to Yourself' })).toBeVisible();
  const counterpart = page.getByRole('region', { name: 'The satirical counterpart' });
  await counterpart.getByRole('button', { name: 'Open “How to Disappear Politely”' }).click();
  await expect(
    page.getByRole('heading', { name: 'How to Disappear Politely' }),
  ).toBeVisible();
});

test('editorial preview: draft handbook opens in development, not in production browse or search', async ({ page }) => {
  // Production-like unified search (from Home): the unpublished draft guide and
  // its id never return results. (The listbox may show a fallback suggestion
  // when nothing matches, so exclusions are asserted on content, not count.
  // Note: plain "martyr" legitimately matches the pre-existing classic Pattern
  // Dictionary entry — that is published legacy content, not the draft.)
  // Readable drafts are searchable — the rule is that a draft never arrives
  // looking published. Every result that is a manuscript must carry its own
  // kind and stage label, and the internal ids stay out of the result text.
  const search = page.getByLabel('Search BodySignal');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await search.fill('complete moron');
  const draftResult = listbox.getByRole('option').filter({ hasText: 'The Complete Moron' }).first();
  await expect(draftResult).toBeVisible();
  await expect(draftResult).toContainText(/Satirical Guide · (Approved|Needs review|Draft)/);
  await expect(draftResult).toContainText('Unpublished manuscript');
  // Searching the manuscript's own guide id finds the same honestly-labelled
  // result — the id is a search alias, and the result text never repeats it.
  await search.fill('brutal-martyr-ledger');
  const byGuideId = listbox.getByRole('option').filter({ hasText: 'The Complete Moron' }).first();
  await expect(byGuideId).toContainText('Unpublished manuscript');
  await expect(listbox).not.toContainText('brutal-martyr-ledger');
  // The subtitle body and the draft slug stay out of result text.
  await expect(listbox).not.toContainText('Suffer Loudly');
  await expect(listbox).not.toContainText('the-complete-morons-handbook');
  await search.fill('');

  // Production-like browse: the pattern library shows only published records —
  // the unpublished Martyr pattern is absent even on a development server.
  // (Scoped to the library section: the dev-only drafts section below may name
  // the draft, and that is exactly the sanctioned preview path.)
  await goDynamics(page);
  // NOTE(dev-visibility Phase 3): in DEV the library section now lists draft
  // canonicals with honest badges. Draft titles appearing here WITH a badge is
  // correct; the production-browse exclusion is asserted by the domain suite
  // (production build search/browse filters).
  // The drafts section is development-only and labeled as such; production
  // exclusion of the whole section is asserted at source level in the domain
  // suite (import.meta.env.DEV gate) and via the search index in the domain tests.
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await expect(draftsSection.getByText('Review preview')).toBeVisible();

  // Development editorial preview: explicit, clearly labeled, draft-badged.
  await expect(draftsSection.getByText('Unpublished editorial imports — each badge shows its editorial-ledger stage.')).toBeVisible();
  await draftsSection.getByRole('button', { name: 'The Complete Moron' }).click();
  await switchToContinuous(page);

  await expect(page.getByRole('heading', { name: "The Complete Moron's Handbook to Behavioral Martyrdom" })).toBeVisible();
  await expect(page.getByText('Or: How to Suffer Loudly, Give Generously, and Ensure Everyone Owes You Forever')).toBeVisible();
  // The served edition is named, and it is the edition the editorial ledger
  // records for this guide id (the approved second edition) — not whichever
  // manuscript happened to be registered first.
  await expect(page.locator('[data-handbook-edition]')).toHaveAttribute('data-handbook-edition', 'Second edition');
  // The honest stage badge: approved through the editorial ledger, still
  // unpublished (approval and publication remain separate transitions), with
  // no contradictory review-pending semantics.
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.getByText('Editorial review required', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();

  // Satire acknowledgment gate still applies to the real draft.
  await expect(page.getByText('The first rule of martyrdom is simple: Your needs do not matter.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByText('The first rule of martyrdom is simple: Your needs do not matter.')).toBeVisible();

  // Key approved strings survive into the UI.
  await expect(page.getByText('The bastard.')).toBeVisible();
  await expect(page.getByText('This pattern does not prove every symptom comes from stress, sacrifice, or psychology.')).toBeVisible();
  await expect(page.getByText('Bodies are complicated and medical problems deserve medical evaluation.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 14: Ledger the Sphynx' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 17: Put Down the Ledger' })).toBeVisible();
  await expect(page.getByRole('heading', { name: "Appendix A: The Martyr's Mirror (Checklist & Reflection)" })).toBeVisible();
  await expect(page.getByText('Do you feel safer being needed than simply being wanted?')).toBeVisible();

  // No score/cutoff UI anywhere in the reader.
  await expect(page.getByText('You scored')).toHaveCount(0);
  await expect(page.getByText('Your score')).toHaveCount(0);
  await expect(page.locator('input[type="number"]')).toHaveCount(0);

  // The flip offers the REAL recovery counterpart — the Martyr pair was
  // completed by a later editorial import (draft recovery "Ledger's Guide to
  // Giving Without a Receipt", needs-review/unpublished), so the
  // no-recovery placeholder is gone. Nothing here publishes: production
  // browse/search exclusions are asserted above.
  const flip = page.locator('main section:has(#flip-heading)');
  await expect(flip.getByRole('heading', { name: 'Okay. What do I do instead?' })).toBeVisible();
  await expect(flip.getByRole('button', { name: /Open the recovery guide: Ledger/ })).toBeVisible();
  await expect(flip.getByRole('button')).toHaveCount(1);
  await expect(flip.getByText('A recovery counterpart for this guide is still being written.')).toHaveCount(0);

  // Chapter navigation exists for the long guide and performs a real jump: the
  // reader's own scroller moves, so the address bar and the menu's value are the
  // signals that survive an inner scroll container (window viewport ratio is 0
  // while the chapter is scrolled inside the reader).
  const toc = page.locator('nav[aria-label="Chapters"]');
  await expect(toc).toBeVisible();
  const jump = toc.getByLabel('Jump to chapter');
  await jump.selectOption({ label: 'Chapter 14: Ledger the Sphynx' });
  await expect(jump).toHaveValue(/chapter-14/);
  await expect
    .poll(() => new URL(page.url()).searchParams.get('section') ?? '')
    .toContain('chapter-14');
  await expect(page.getByRole('heading', { name: 'Chapter 14: Ledger the Sphynx' })).toBeAttached();

  // Opening the draft guide must not save the pattern.
  await expect(page.getByRole('button', { name: 'Save to My BodySignal' })).toHaveCount(0);
  const stored = await page.evaluate((key) => window.localStorage.getItem(key), SAVED_PATTERNS_KEY);
  expect(stored === null || !stored.includes('martyr')).toBeTruthy();

  // Back exits the reader reliably.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
});

test('people-pleaser pair: editorial preview shows Approved, guides render, handoff works, nothing publishes or auto-saves', async ({ page }) => {
  // Unified search: both manuscripts of the unpublished pair are readable and
  // honestly labelled, and neither internal id leaks into a result.
  await expectDraftSearchResult(page, 'sure whatever you want', 'Sure, Whatever You Want', 'Satirical Guide');
  await expectDraftSearchResult(page, 'waffles guide', "Waffles' Guide to Having a Damn Preference", 'Recovery Guide');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await expect(listbox).not.toContainText('brutal-people-pleaser-waffles');
  await expect(listbox).not.toContainText('waffles-guide-to-having-a-damn-preference');
  await expect(listbox).not.toContainText('She is unemployed. Finally.');
  await page.getByLabel('Search BodySignal').fill('');

  // DEV-visibility: the draft People-Pleaser card appears in the library
  // section only WITH its Draft badge, and the reader shows the DEV banner.
  await goDynamics(page);
  await page.locator('section:has(#library-heading)').getByRole('button', { name: /The People-Pleaser.*Draft/ }).first().click();
  await expect(page.getByRole('heading', { name: 'The People-Pleaser' }).first()).toBeVisible();
  await expect(page.getByText(/Draft pattern · editorial review required/)).toBeVisible();
  // The reader replaced the library view; re-enter to reach the drafts section.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await expect(draftsSection.getByText('Review preview')).toBeVisible();

  // The DEV editorial drafts section lists the pattern and BOTH guides at the
  // ledger-derived stage: Approved (human editorial approval completed), with
  // Not published.
  await draftsSection.getByRole('button', { name: 'Sure, Whatever You Want' }).click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'Sure, Whatever You Want' })).toBeVisible();
  await expect(page.getByText('The Ultimate Guide to Saying Yes Until You Disappear, Agreeing With Everyone Until You Forget Yourself, and Letting a Border Collie Manage Your Boundaries')).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toHaveCount(0);

  // Satire acknowledgment gates the satire.
  await expect(page.getByText('Much cleaner to say yes immediately and solve the physics afterward.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByText('Much cleaner to say yes immediately and solve the physics afterward.')).toBeVisible();

  // Approved strings survive into the UI (spot checks; full fidelity is
  // asserted by the domain suite).
  await expect(page.getByRole('heading', { name: 'Chapter 8: People-Pleaser vs. Martyr' })).toBeVisible();
  await expect(page.getByText('Because these two are cousins, not twins.')).toBeVisible();
  await expect(page.getByText('Those sensations do not prove you are a People-Pleaser.')).toBeVisible();
  await expect(page.getByText('And physical symptoms deserve appropriate medical attention when warranted.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 12: Meet Waffles' })).toBeVisible();
  await expect(page.getByText('She is unemployed.')).toBeVisible();
  await expect(page.getByText('Finally.').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reflection: How Many Made You Wince?' })).toBeVisible();

  // No score/cutoff UI anywhere in the reader.
  await expect(page.getByText('You scored')).toHaveCount(0);
  await expect(page.locator('input[type="number"]')).toHaveCount(0);

  // The recovery handoff opens the actual draft Recovery Guide in preview.
  const flip = page.locator('main section:has(#flip-heading)');
  await flip.getByRole('button', { name: /Open the recovery guide: Waffles' Guide to Having a Damn Preference/ }).click();
  await expect(page.getByRole('heading', { name: "Waffles' Guide to Having a Damn Preference" })).toBeVisible();
  await expect(page.getByText('authentic self-expression without treating disagreement or disappointment as relational catastrophe')).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Stage 6: The Setback' })).toBeVisible();
  await expect(page.getByText('Good that this is normal.')).toBeVisible();
  await expect(page.getByText('That was enough.')).toBeVisible();

  // The satirical counterpart hands back into the brutal reader (preview
  // preserved because the brutal guide is still unpublished).
  await page.getByRole('button', { name: /Open “Sure, Whatever You Want”/ }).click();
  await expect(page.getByRole('heading', { name: 'Sure, Whatever You Want' })).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toHaveCount(0);

  // Reading neither guide saves the pattern.
  await expect(page.getByRole('button', { name: 'Save to My BodySignal' })).toHaveCount(0);
  const stored = await page.evaluate((key) => window.localStorage.getItem(key), SAVED_PATTERNS_KEY);
  expect(stored === null || !stored.includes('people-pleaser')).toBeTruthy();

  // Back exits the reader reliably.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
});

test('invisible-one pair: editorial preview shows Needs review, guides render, handoff works, nothing publishes or auto-saves', async ({ page }) => {
  // Unified search: both manuscripts of the fourth unpublished pair are
  // readable and honestly labelled; slugs and body lines stay unindexed.
  await expectDraftSearchResult(page, 'sorry did you say something', 'Sorry, Did You Say Something?', 'Satirical Guide');
  await expectDraftSearchResult(page, 'taking up a little space', "Claude's Guide to Taking Up a Little Space", 'Recovery Guide');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await expect(listbox).not.toContainText('brutal-invisible-one-claude');
  await expect(listbox).not.toContainText('claudes-guide-to-taking-up-a-little-space');
  await expect(listbox).not.toContainText('Personality Rental Service');
  await expect(listbox).not.toContainText('secret tests');
  await page.getByLabel('Search BodySignal').fill('');

  // Production-like browse: the Invisible One pattern card is gone from the
  // published library (it is the fourth real unpublished editorial record).
  // (Phase 3 NOTE: DEV lists drafts with honest badges; production-exclusion
  // stays asserted at domain level.)
  await goDynamics(page);
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await expect(draftsSection.getByText('Review preview')).toBeVisible();

  // The DEV editorial drafts section lists the brutal guide at the
  // ledger-derived stage: Needs review (import milestone complete), with
  // Not published.
  await draftsSection.getByRole('button', { name: 'Sorry, Did You Say Something?' }).click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'Sorry, Did You Say Something?' })).toBeVisible();
  await expect(page.getByText('The Ultimate Guide to Becoming So Easy to Accommodate That Eventually Nobody Knows What You Want, Including You')).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();

  // Satire acknowledgment gates the satire.
  await expect(page.getByText('Claude rejects your vibe.')).toHaveCount(0);
  await expect(page.getByText('You have managed to attend your own life')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByText('You have managed to attend your own life')).toBeVisible();

  // Approved strings survive into the UI (spot checks; full fidelity is
  // asserted by the domain suite).
  await expect(page.getByRole('heading', { name: 'Chapter 6: What This Pattern Is Not' })).toBeVisible();
  await expect(page.getByText('Choosing not to speak because someone is aggressive, coercive, unsafe, unpredictable, or retaliatory is not automatically self-erasure.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 4: Physical Camouflage, Without the Fake Neuroscience' })).toBeVisible();
  await expect(page.getByText('Bodies are not personality scanners.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 3: Personality Rental Service' })).toBeVisible();
  await expect(page.getByText('remove enough personal signal that there is very little to disagree with.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reflection: Are You Becoming Hard to Find?' })).toBeVisible();
  await expect(page.getByText('Claude refuses to issue a certificate.')).toBeVisible();

  // No score/cutoff UI anywhere in the reader.
  await expect(page.getByText('You scored')).toHaveCount(0);
  await expect(page.locator('input[type="number"]')).toHaveCount(0);

  // The recovery handoff opens the actual draft Recovery Guide in preview.
  const flip = page.locator('main section:has(#flip-heading)');
  await flip.getByRole('button', { name: /Open the recovery guide: Claude's Guide to Taking Up a Little Space/ }).click();
  await expect(page.getByRole('heading', { name: "Claude's Guide to Taking Up a Little Space" })).toBeVisible();
  await expect(page.getByText('participating authentically without confusing visibility with danger, obligation, performance, or domination').first()).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '6. Identify Where Smallness Is Actually Protective' })).toBeVisible();
  await expect(page.getByText('There are no guaranteed outcomes.')).toBeVisible();
  await expect(page.getByText('Keep your shape.')).toBeVisible();

  // The satirical counterpart hands back into the brutal reader (preview
  // preserved because the brutal guide is still unpublished).
  await page.locator('main').getByRole('button', { name: 'Open “Sorry, Did You Say Something?”' }).click();
  await expect(page.getByRole('heading', { name: 'Sorry, Did You Say Something?' })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();

  // Reading neither guide saves the pattern.
  await expect(page.getByRole('button', { name: 'Save to My BodySignal' })).toHaveCount(0);
  const storedInvisible = await page.evaluate((key) => window.localStorage.getItem(key), SAVED_PATTERNS_KEY);
  expect(storedInvisible === null || !storedInvisible.includes('invisible-one')).toBeTruthy();

  // Responsive spot-check at 320px: the long handbook titles wrap instead of
  // overflowing (full responsive QA lives in the dedicated viewport test).
  await page.setViewportSize({ width: 320, height: 568 });
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(horizontalOverflow).toBeFalsy();
  await page.setViewportSize({ width: 1280, height: 720 });

  // Back exits the reader reliably.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
});

test('chronic-liar pair: editorial preview shows Approved, guides render, handoff works, nothing publishes or auto-saves', async ({ page }) => {
  // Unified search: both manuscripts of the third unpublished pair are
  // readable and honestly labelled; slugs and body lines stay unindexed.
  await expectDraftSearchResult(page, 'the version you told last time', 'The Version You Told Last Time', 'Satirical Guide');
  await expectDraftSearchResult(page, 'echos guide', "Echo's Guide to Having Only One Version", 'Recovery Guide');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await expect(listbox).not.toContainText('brutal-chronic-liar-echo');
  await expect(listbox).not.toContainText('echos-guide-to-having-only-one-version');
  await expect(listbox).not.toContainText('Truth is not a coupon');
  await expect(listbox).not.toContainText('randomized playback');
  await page.getByLabel('Search BodySignal').fill('');

  // Production-like browse: the Chronic Liar pattern card is gone from the
  // published library (it is the third real unpublished editorial record).
  // (Phase 3 NOTE: DEV lists drafts with honest badges; production-exclusion
  // stays asserted at domain level.)
  await goDynamics(page);
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await expect(draftsSection.getByText('Review preview')).toBeVisible();

  // The DEV editorial drafts section lists the brutal guide at the
  // ledger-derived stage: Approved (human editorial approval completed), with
  // Not published.
  await draftsSection.getByRole('button', { name: 'The Version You Told Last Time' }).click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'The Version You Told Last Time' })).toBeVisible();
  await expect(page.getByText('The Ultimate Guide to Managing So Many Stories That Even the Parrot Has Receipts')).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toHaveCount(0);

  // Satire acknowledgment gates the satire.
  await expect(page.getByText('Your soul disconnects from Wi-Fi.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByText('Your soul disconnects from Wi-Fi.')).toBeVisible();

  // Approved strings survive into the UI (spot checks; full fidelity is
  // asserted by the domain suite).
  await expect(page.getByRole('heading', { name: 'Chapter 7: Not Every Lie Is Gaslighting' })).toBeVisible();
  await expect(page.getByText('“I want you to distrust your ability to know what happened.”')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 10: Memory Is Not a Courtroom Exhibit' })).toBeVisible();
  await expect(page.getByText('Not remembering clearly does not prove deception.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 11: Your Body Is Not a Lie Detector' })).toBeVisible();
  await expect(page.getByText('None of it diagnoses anything.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 12: Meet Echo' })).toBeVisible();
  await expect(page.getByText('He merely provides randomized playback.')).toBeVisible();
  await expect(page.getByText('Truth is not a coupon.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reflection: How Many Made You Wince?' })).toBeVisible();

  // No score/cutoff UI anywhere in the reader.
  await expect(page.getByText('You scored')).toHaveCount(0);
  await expect(page.locator('input[type="number"]')).toHaveCount(0);

  // The recovery handoff opens the actual draft Recovery Guide in preview.
  const flip = page.locator('main section:has(#flip-heading)');
  await flip.getByRole('button', { name: /Open the recovery guide: Echo's Guide to Having Only One Version/ }).click();
  await expect(page.getByRole('heading', { name: "Echo's Guide to Having Only One Version" })).toBeVisible();
  await expect(page.getByText('truthfulness without using deception to control outcomes')).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Stage 13: When Disclosure Could Be Unsafe' })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Honesty does not guarantee a good outcome.')).toBeVisible();
  await expect(page.getByText('Correct it sooner.')).toBeVisible();
  await expect(page.getByText('This may be the greatest accomplishment of your life.')).toBeVisible();

  // The satirical counterpart hands back into the brutal reader (preview
  // preserved because the brutal guide is still unpublished).
  await page.getByRole('button', { name: /Open “The Version You Told Last Time”/ }).click();
  await expect(page.getByRole('heading', { name: 'The Version You Told Last Time' })).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();

  // Reading neither guide saves the pattern.
  await expect(page.getByRole('button', { name: 'Save to My BodySignal' })).toHaveCount(0);
  const storedLiar = await page.evaluate((key) => window.localStorage.getItem(key), SAVED_PATTERNS_KEY);
  expect(storedLiar === null || !storedLiar.includes('chronic-liar')).toBeTruthy();

  // Responsive spot-check at 320px: the long handbook titles wrap instead of
  // overflowing (full responsive QA lives in the dedicated viewport test).
  await page.setViewportSize({ width: 320, height: 568 });
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(horizontalOverflow).toBeFalsy();
  await page.setViewportSize({ width: 1280, height: 720 });

  // Back exits the reader reliably.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
});

test('save: aria-pressed toggle, optional private note, My BodySignal link-through, storage persisted', async ({ page }) => {
  await goDynamics(page);
  await page.getByRole('button', { name: 'The Self-Abandoner' }).first().click();
  await expect(page.getByRole('heading', { name: 'The Self-Abandoner' }).first()).toBeVisible();
  const saveButton = page.getByRole('button', { name: 'Save to My BodySignal' });
  await expect(saveButton).toHaveAttribute('aria-pressed', 'false');
  await page
    .getByRole('button', { name: 'Add a private note (optional, saved only with the pattern)' })
    .click();
  await page.getByLabel('Private note (optional)').fill('Recognized this on Sunday night.');
  await saveButton.click();
  await expect(
    page.getByText('Saved with your note. Only you can see it, on this device.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Saved — remove from My BodySignal' }),
  ).toHaveAttribute('aria-pressed', 'true');

  await (await mySpaceButton(page)).click();
  const section = page.locator('section:has(#saved-patterns-heading)');
  await expect(
    section.getByRole('heading', { name: "Patterns I’m exploring" }),
  ).toBeVisible();
  await section.getByRole('button', { name: 'The Self-Abandoner' }).first().click();
  await expect(
    page.getByRole('heading', { name: 'The Self-Abandoner' }).first(),
  ).toBeVisible();

  const stored = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    SAVED_PATTERNS_KEY,
  );
  expect(stored).toContain('self-abandoner');
  expect(stored).toContain('Recognized this on Sunday night.');
});

test('search: unified search indexes pattern aliases and deep links into the detail view', async ({ page }) => {
  const search = page.getByLabel('Search BodySignal');
  await search.fill('self-erasing');
  const options = page.getByRole('option');
  await expect(options.first()).toContainText('The Self-Abandoner');
  await expect(options.first()).toContainText('Pattern Dynamics');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'The Self-Abandoner' }).first(),
  ).toBeVisible();
});

test('responsive QA at 320 / 390 / 768 / 1440 (overflow-checked, one section each)', async ({ page }) => {
  // Four viewports, each re-entering Pattern Dynamics (and the grouped compact
  // navigation costs one extra tap per entry). The work is unchanged; the run
  // genuinely needs more than the 30s default.
  test.setTimeout(150_000);
  for (const { width, height } of viewports) {
    await page.setViewportSize({ width, height });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `no horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);

    if (width === 320) {
      // Save flow at the smallest supported viewport (published seed record).
      await goDynamics(page);
      await page.getByRole('button', { name: 'The Self-Abandoner' }).first().click();
      const saveButton = page.getByRole('button', { name: 'Save to My BodySignal' });
      await saveButton.click();
      await expect(
        page.locator('main').getByText('Saved to My BodySignal'),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Saved — remove from My BodySignal' }),
      ).toHaveAttribute('aria-pressed', 'true');
      // The REAL long handbook must stay usable at the smallest viewport.
      await goDynamics(page);
      await page.locator('section:has(#editorial-drafts-heading)').getByRole('button', { name: 'The Complete Moron' }).click();
      await switchToContinuous(page);
      await expect(page.getByRole('heading', { name: "The Complete Moron's Handbook to Behavioral Martyrdom" })).toBeVisible();
      await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();
      await page.getByRole('button', { name: 'Got it — show the satire' }).click();
      await expect(page.getByText('The bastard.')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Chapter 18: Give Without a Receipt' })).toBeVisible();
    } else if (width === 390) {
      await openPatternDetail(page, 'The Self-Abandoner');
      await page.getByRole('tab', { name: 'Satire' }).click();
      await page.getByRole('button', { name: /Demo Satire Guide · satire/ }).first().click();
      await expect(page.getByRole('note', { name: 'Satire notice' })).toBeVisible();
    } else if (width === 768) {
      // Reconciled 2026-10-16: The Avoider's runtime guide slots are
      // intentionally empty until its editorial pair is reviewed (see the
      // avoider-pair preview test); the published recovery reader opens from
      // The Self-Abandoner.
      await openPatternDetail(page, 'The Self-Abandoner');
      await page.getByRole('tab', { name: 'Recovery' }).click();
      await page.getByRole('button', { name: /Demo recovery guide/ }).first().click();
      await switchToContinuous(page);
      await expect(page.getByRole('heading', { name: 'Coming Back to Yourself' })).toBeVisible();
      // Leave the Pattern Dynamics tab so the next viewport's goDynamics re-enters
      // it fresh and the deep-guide view state does not survive the nav click.
      await page
        .getByRole('navigation', { name: 'Section navigation' })
        .getByRole('button', { name: 'Home', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { name: 'Human behavior is complicated' }),
      ).toBeVisible();
    } else {
      await openPatternDetail(page, 'Perfectionist');
      // Guide mode persists across pattern navigation by design (the earlier
      // viewport steps opened a recovery reader), so select the Understand
      // tab explicitly before asserting its sections.
      await page.getByRole('tab', { name: 'Understand' }).click();
      await expect(page.getByRole('region', { name: 'Origins & triggers' })).toBeVisible();
      await expect(
        page.getByRole('navigation', { name: 'On this page' }).getByRole('button', { name: 'Common Forms', exact: true }),
      ).toBeVisible();
      // Desktop long-form read of the real handbook, then a clean exit.
      await goDynamics(page);
      await page.locator('section:has(#editorial-drafts-heading)').getByRole('button', { name: 'The Complete Moron' }).click();
      await switchToContinuous(page);
      await expect(page.getByRole('heading', { name: "The Complete Moron's Handbook to Behavioral Martyrdom" })).toBeVisible();
      await page.getByRole('button', { name: 'Back to previous view' }).click();
      await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
    }
  }
});

test('avoider pair: editorial preview shows Needs review, guides render, handoff works, nothing publishes or auto-saves', async ({ page }) => {
  // The DEV Editorial drafts surface now lists the whole imported library (148
  // manuscripts instead of 98), which pushes this end-to-end read past the
  // default budget without changing a single assertion (measured 33s).
  test.slow();
  // Unified search: both manuscripts of the fifth unpublished pair are
  // readable and honestly labelled; slugs and body lines stay unindexed.
  await expectDraftSearchResult(page, 'the phantom exit', 'The Phantom Exit', 'Satirical Guide');
  await expectDraftSearchResult(page, 'the door you can choose', 'The Door You Can Choose', 'Recovery Guide');
  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await expect(listbox).not.toContainText('brutal-avoider-phantom-exit');
  await expect(listbox).not.toContainText('recovery-avoider-door-you-can-choose');
  await expect(listbox).not.toContainText('Ick Factory');
  await page.getByLabel('Search BodySignal').fill('');
  await goDynamics(page);

  // The DEV editorial drafts section lists the brutal guide at the
  // ledger-derived stage: Needs review, with Not published.
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await draftsSection.getByRole('button', { name: 'The Phantom Exit' }).click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'The Phantom Exit' })).toBeVisible();
  await expect(page.getByText('How to Keep Every Escape Route Open and Leave the Relationship Before You Explain Yourself')).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();

  // Satire acknowledgment gates the satire.
  await expect(page.getByText('seventeen escape routes')).toHaveCount(0);
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await expect(page.getByText('seventeen escape routes')).toBeVisible();

  // Anchor beats survive into the UI (spot checks; full fidelity is asserted
  // by the domain suite).
  await expect(page.getByRole('heading', { name: 'Introduction: The House With the Door That Always Works' })).toBeVisible();
  await expect(page.getByText('We are not going to fabricate your childhood because you took three hours to answer a text.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 3: The Ick Factory — Manufacturing a Case for Departure' })).toBeVisible();
  await expect(page.getByText('The body is not a confession booth that opens whenever somebody says “attachment.”')).toBeVisible();
  await expect(page.getByText('Due to unforeseen intimacy, the resident has passed away.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Appendix A: An Unscored Inspection of the Escape Routes' })).toBeVisible();
  await expect(page.getByText('No score. No severity band.')).toBeVisible();

  // No score/cutoff UI anywhere in the reader.
  await expect(page.getByText('You scored')).toHaveCount(0);
  await expect(page.locator('input[type="number"]')).toHaveCount(0);

  // The recovery handoff opens the actual draft Recovery Guide in preview.
  const flip = page.locator('main section:has(#flip-heading)');
  await flip.getByRole('button', { name: /Open the recovery guide: The Door You Can Choose/ }).click();
  await expect(page.getByRole('heading', { name: 'The Door You Can Choose' })).toBeVisible();
  await expect(page.getByText('Choosing connection and distance with awareness, boundaries, communication, and accountability').first()).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chapter 4: Give Space a Shape' })).toBeVisible();
  await expect(page.getByText('The lens becomes harmful if every wish to leave is reinterpreted as proof that you secretly need to stay.')).toBeVisible();
  await expect(page.getByText('Leaving can be the responsible decision.')).toBeVisible();
  await expect(page.getByText('Keep the door. Let the decision be yours.')).toBeVisible();

  // The recovery guide hands back into the brutal reader (preview preserved
  // because the brutal guide is still unpublished).
  await page.locator('main').getByRole('button', { name: 'Open “The Phantom Exit”' }).click();
  await expect(page.getByRole('heading', { name: 'The Phantom Exit' })).toBeVisible();
  await expect(page.getByText('Needs review', { exact: true })).toBeVisible();

  // Reading neither guide saves the pattern.
  await expect(page.getByRole('button', { name: 'Save to My BodySignal' })).toHaveCount(0);
  const storedAvoider = await page.evaluate((key) => window.localStorage.getItem(key), SAVED_PATTERNS_KEY);
  expect(storedAvoider === null || !storedAvoider.includes('avoider')).toBeTruthy();

  // Back exits the reader reliably.
  await page.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(page.getByRole('heading', { name: 'Patterns, guides, and what to do instead' })).toBeVisible();
});

/**
 * Martyr Recovery pilot — chapter-card presentation (Batch 2A).
 *
 * The 48 parsed sections of the real Recovery manuscript must present as 12
 * chapter cards (plus one unnumbered opening card for the introduction), with
 * every `###` subsection inside its parent chapter, in manuscript order, and
 * without the empty title-echo heading becoming a blank card.
 *
 * Expectations are derived from the real manuscript, never from a copied list,
 * so a re-import that reorders or renames a section fails here instead of
 * silently changing the reading experience.
 */
test('recovery chapter cards: 12 chapters, subsections nested, nothing dropped', async ({ page }) => {
  const manuscript = readFileSync('content-import/pattern-handbooks/ledgers-guide-to-giving-without-a-receipt.md', 'utf8');
  const stripLabel = (value: string) => value.replace(/\s*\[epistemic:[^\]]+\]\s*$/, '').trim();
  const expectedChapters = [...manuscript.matchAll(/^##\s+(.+)$/gm)].map((match) => stripLabel(match[1])).filter((heading) => /^Chapter\s+\d+/i.test(heading));
  const expectedSubsections = [...manuscript.matchAll(/^###\s+(.+)$/gm)].map((match) => stripLabel(match[1]));
  expect(expectedChapters).toHaveLength(12);
  expect(expectedSubsections).toHaveLength(35);

  await goDynamics(page);

  // Reach the real draft pair through the sanctioned development preview.
  const draftsSection = page.locator('section:has(#editorial-drafts-heading)');
  await draftsSection.getByRole('button', { name: 'The Complete Moron' }).click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: "The Complete Moron's Handbook to Behavioral Martyrdom" })).toBeVisible();
  await page.getByRole('button', { name: 'Got it — show the satire' }).click();
  await page.getByRole('button', { name: /Open the recovery guide: Ledger/ }).click();

  // The Recovery reader, still unpublished and still badged as such.
  await expect(page.getByRole('heading', { name: "Ledger's Guide to Giving Without a Receipt" })).toBeVisible();
  await expect(page.getByText('Not published', { exact: true })).toBeVisible();

  // A. exactly 12 primary chapter cards (data attribute, not a text guess).
  const chapterCards = page.locator('[data-guide-chapter]');
  await expect(chapterCards).toHaveCount(12);
  await expect(page.locator('[data-guide-opening]')).toHaveCount(1);

  // B. chapter headings are the manuscript's, in order, with no subsection
  // promoted to a chapter card.
  const renderedChapters = (await chapterCards.locator('h2').allTextContents()).map((text) => text.trim());
  expect(renderedChapters).toEqual(expectedChapters);

  // Subsections live inside their parent chapter (section[data-subsection-of]).
  const subsections = page.locator('main [data-subsection-of]');
  await expect(subsections).toHaveCount(expectedSubsections.length - 1);
  const renderedSubsections = (await subsections.locator('h3').allTextContents()).map((text) => text.trim());
  expect(renderedSubsections).toEqual(expectedSubsections.slice(1));
  const firstChapter = page.locator('[data-guide-chapter="1"]');
  await expect(firstChapter.getByRole('heading', { name: 'The cost is not the whole contract' })).toBeVisible();

  // C. the duplicated subtitle heading is not a card and not a heading, but the
  // subtitle still reaches the page header.
  const subtitle = 'State the terms, stop retroactive billing, and change what is actually unfair';
  await expect(page.getByRole('heading', { name: subtitle, exact: true })).toHaveCount(0);
  await expect(page.getByText(subtitle, { exact: true }).first()).toBeVisible();
  await expect(page.locator('[data-guide-opening]')).toContainText('Then you worried about it.');
  await expect(page.locator('[data-guide-opening]').getByRole('heading', { name: expectedSubsections[0] })).toBeVisible();

  // D. Field Notes stay bound to their own section: one affordance per section
  // (47 for the cards' own headings) plus the guide-heading affordance that
  // keeps the title-echo section's notes reachable, and starting a note on a
  // subsection names that subsection.
  await expect(page.getByRole('button', { name: 'Add Field Note', exact: true })).toHaveCount(47);
  await expect(page.getByRole('button', { name: 'Add a note on the guide heading', exact: true })).toHaveCount(1);
  // All 48 original section identities are present in the DOM exactly once.
  await expect(page.locator('main [data-section-id]')).toHaveCount(48);
  await subsections.first().getByRole('button', { name: 'Add Field Note', exact: true }).click();
  await expect(page.getByLabel('Field note for The cost is not the whole contract')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();

  // G. the Satire/Recovery switch and its counterpart link still work.
  await expect(page.getByRole('heading', { name: 'The satirical counterpart' })).toBeVisible();
  await page.locator('main').getByRole('button', { name: 'Open “The Complete Moron' }).click();
  await expect(page.getByRole('heading', { name: "The Complete Moron's Handbook to Behavioral Martyrdom" })).toBeVisible();
  await expect(page.locator('[data-guide-chapter]')).toHaveCount(0);

  // Reading either guide saves nothing.
  const stored = await page.evaluate((key) => window.localStorage.getItem(key), SAVED_PATTERNS_KEY);
  expect(stored === null || !stored.includes('martyr')).toBeTruthy();
});

test('published recovery guides keep their flat section cards (no chapter grouping outside the pilot)', async ({ page }) => {
  await goDynamics(page);
  await page
    .locator('section:has(#library-heading)')
    .getByRole('button', { name: /The Avoider/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'The Avoider' }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Recovery' }).click();
  // The shared-fixture card names itself a demo and says whose book it really is.
  const avoiderRecoveryCard = page.locator('main').getByRole('button', { name: /Demo recovery guide Staying Within Reach/ });
  await expect(avoiderRecoveryCard).toContainText("Shared demo — also published as Stonewaller's book. It is not this pattern's full book.");
  await avoiderRecoveryCard.click();
  await switchToContinuous(page);
  await expect(page.getByRole('heading', { name: 'Staying Within Reach' })).toBeVisible();

  // The flat per-section cards are intact: no chapter cards, no nested
  // subsections, and the section-level note affordances still exist.
  await expect(page.locator('[data-guide-chapter]')).toHaveCount(0);
  await expect(page.locator('[data-guide-opening]')).toHaveCount(0);
  // The chapter navigator belongs to the chapter-card presentation only.
  await expect(page.locator('[data-chapter-nav]')).toHaveCount(0);
  await expect(page.locator('main [data-subsection-of]')).toHaveCount(0);
  await expect(page.locator('main section[data-section-id]').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Field Note', exact: true }).first()).toBeVisible();
  // The read-back lists belong to the chapter-card pilot; the published flat
  // reader renders the same affordances and no note lists at all.
  await expect(page.locator('main [data-field-notes-for]')).toHaveCount(0);
});

/**
 * The Batch 2A regression this test restores: before chapter cards, the empty
 * title-echo heading had its own card and its own Field Note affordance. A note
 * written there must still be reachable from the opening card, under the exact
 * same section id and store, with its text intact.
 */
test('field note on the guide heading reopens from the opening card and keeps one identity', async ({ page }) => {
  // Three full app boots (save, reload, reload) — past the default per-test budget.
  test.setTimeout(180_000);
  const ECHO_ID = 'state-the-terms-stop-retroactive-billing-and-change-what-is-actually-unfair';
  const ECHO_HEADING = 'State the terms, stop retroactive billing, and change what is actually unfair';

  // Second and later visits start from a RELOADED document, so anything shown
  // about a stored note comes from storage, not from in-memory state.
  let firstVisit = true;
  const openMartyrRecovery = async () => {
    if (firstVisit) await page.goto('/');
    else await page.reload();
    firstVisit = false;
    await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
    await goDynamics(page);
    await page.locator('section:has(#editorial-drafts-heading)').getByRole('button', { name: 'The Complete Moron' }).click();
    await switchToContinuous(page);
    await page.getByRole('button', { name: 'Got it — show the satire' }).click();
    await page.getByRole('button', { name: /Open the recovery guide: Ledger/ }).click();
    await expect(page.getByRole('heading', { name: "Ledger's Guide to Giving Without a Receipt" })).toBeVisible();
  };
  const journalKeys = () =>
    page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith('somatic_journal_logs')).sort());

  await openMartyrRecovery();

  // The affordance is bound to the original title-echo section, whose heading is
  // the guide subtitle — not to a new section, and not to a thirteenth card.
  const headingNoteButton = page.getByRole('button', { name: 'Add a note on the guide heading', exact: true });
  await expect(headingNoteButton).toHaveCount(1);
  await headingNoteButton.click();
  const editor = page.getByLabel(`Field note for ${ECHO_HEADING}`);
  await expect(editor).toBeVisible();
  await editor.fill('Written before the chapter cards existed.');
  await page.getByRole('button', { name: 'Save field note' }).click();
  await expect(page.getByText('Field note saved on this device. Only you can see it.')).toBeVisible();
  const keysAfterFirstSave = await journalKeys();
  expect(keysAfterFirstSave).toHaveLength(1);

  // Reopen after a reload: the note is listed back through the opening card.
  await openMartyrRecovery();
  const storedList = page.locator(`[data-field-notes-for="${ECHO_ID}"]`);
  await expect(storedList).toBeVisible();
  await expect(storedList.locator('li')).toHaveCount(1);
  await expect(storedList).toContainText('Written before the chapter cards existed.');
  await expect(page.getByRole('button', { name: 'Add another note on the guide heading', exact: true })).toHaveCount(1);

  // A second save on the same heading keeps one store, one section identity, and
  // leaves the earlier note untouched.
  await page.getByRole('button', { name: 'Add another note on the guide heading', exact: true }).click();
  await page.getByLabel(`Field note for ${ECHO_HEADING}`).fill('Second pass on the same heading.');
  await page.getByRole('button', { name: 'Save field note' }).click();
  await openMartyrRecovery();
  expect(await journalKeys()).toEqual(keysAfterFirstSave);
  await expect(page.locator(`[data-field-notes-for="${ECHO_ID}"] li`)).toHaveCount(2);
  await expect(page.locator(`[data-field-notes-for="${ECHO_ID}"]`)).toContainText('Written before the chapter cards existed.');
  await expect(page.locator(`[data-field-notes-for="${ECHO_ID}"]`)).toContainText('Second pass on the same heading.');

  // Structure is unchanged by the affordance: 12 chapters, one opening card, no
  // empty card, and all 48 section ids in the DOM exactly once.
  await expect(page.locator('[data-guide-chapter]')).toHaveCount(12);
  await expect(page.locator('[data-guide-opening]')).toHaveCount(1);
  await expect(page.locator('main [data-section-id]')).toHaveCount(48);
  const emptyCards = await page.evaluate(() =>
    [...document.querySelectorAll('[data-guide-chapter],[data-guide-opening]')]
      .filter((card) => (card.textContent ?? '').trim().length < 40).length,
  );
  expect(emptyCards).toBe(0);
});

/**
 * Batch 2C — Field Notes read-back for every chapter and subsection.
 *
 * A note written against a chapter lead, a subsection, and twice against the
 * same subsection survives leaving and re-opening the guide: each note is
 * listed under its own section id with its text intact and its timestamp, no
 * note ever surfaces under a different section, and section identities plus the
 * storage layout stay untouched.
 */
test('field notes read back under their own chapter and subsection after leaving the guide', async ({ page }) => {
  // Two full app boots (saves, then a reload) — past the default per-test budget.
  test.setTimeout(240_000);

  const openMartyrRecovery = async (fresh: boolean) => {
    if (fresh) {
      await page.goto('/');
    } else {
      await page.reload();
      // After a reload the app mounts Home again; nothing below trusts in-memory state.
    }
    await expect(page.getByRole('heading', { name: 'Human behavior is complicated' })).toBeVisible();
    await goDynamics(page);
    await page.locator('section:has(#editorial-drafts-heading)').getByRole('button', { name: 'The Complete Moron' }).click();
    await switchToContinuous(page);
    await page.getByRole('button', { name: 'Got it — show the satire' }).click();
    await page.getByRole('button', { name: /Open the recovery guide: Ledger/ }).click();
    await expect(page.getByRole('heading', { name: "Ledger's Guide to Giving Without a Receipt" })).toBeVisible();
  };

  // After a session save the affordance earns a "· saved" suffix in its
  // accessible name, so both label states match by regex, not exact string.
  const saveNoteIn = async (scope: ReturnType<typeof page.locator>, heading: string, text: string, another: boolean) => {
    await scope
      .getByRole('button', { name: new RegExp(`^${another ? 'Add another field note' : 'Add Field Note'}( \\· saved)?$`) })
      .first()
      .click();
    await page.getByLabel(`Field note for ${heading}`).fill(text);
    await page.getByRole('button', { name: 'Save field note' }).click();
    await expect(page.getByText('Field note saved on this device. Only you can see it.')).toBeVisible();
  };

  await openMartyrRecovery(true);

  // Section identities come from the DOM, never from a copied list: the chapter
  // card carries its lead id, each subsection its own id plus the parent pointer.
  const chapterCard = page.locator('[data-guide-chapter="2"]');
  const chapterHeading = ((await chapterCard.locator('h2').first().textContent()) ?? '').trim();
  const chapterId = (await chapterCard.getAttribute('data-section-id')) ?? '';
  const chapter3Subsections = page.locator('[data-guide-chapter="3"] [data-subsection-of]');
  const subAId = (await chapter3Subsections.nth(0).getAttribute('data-section-id')) ?? '';
  const subBId = (await chapter3Subsections.nth(1).getAttribute('data-section-id')) ?? '';
  const subAHeading = ((await chapter3Subsections.nth(0).locator('h3').first().textContent()) ?? '').trim();
  const subBHeading = ((await chapter3Subsections.nth(1).locator('h3').first().textContent()) ?? '').trim();
  expect(chapterId).toBeTruthy();
  expect(subAId).toBeTruthy();
  expect(subBId).toBeTruthy();

  const chapterNote = 'Chapter 2 read-back probe — saved against the chapter heading.';
  const subA1 = 'Subsection probe one, on a nested section of chapter 3.';
  const subA2 = 'Subsection probe two, same section as probe one, saved right after.';
  const subBNote = 'Wrong-place probe: this must never appear under any other section.';
  const chapterScope = page.locator('[data-guide-chapter="2"]');
  const subAScope = page.locator(`[data-section-id="${subAId}"]`);
  const subBScope = page.locator(`[data-section-id="${subBId}"]`);

  // A. chapter note · B. subsection note · C. two notes on one subsection stay
  // separate · E-part 0. a different subsection gets its own note.
  await saveNoteIn(chapterScope, chapterHeading, chapterNote, false);
  await saveNoteIn(subAScope, subAHeading, subA1, false);
  await saveNoteIn(subAScope, subAHeading, subA2, true);
  await saveNoteIn(subBScope, subBHeading, subBNote, false);

  // Leave the guide entirely and come back; everything below is read from storage.
  await openMartyrRecovery(false);

  // A. the chapter's note is listed back under the chapter's own id.
  const chapterList = page.locator(`[data-field-notes-for="${chapterId}"]`);
  await expect(chapterList).toBeVisible();
  await expect(chapterList.locator('li')).toHaveCount(1);

  // B + C. both notes on the subsection survive, latest first (the shared
  // journal store's own order), neither merged nor overwritten.
  const subAList = page.locator(`[data-field-notes-for="${subAId}"]`);
  await expect(subAList.locator('li')).toHaveCount(2);

  // F. the stored text is byte-for-byte what was typed — exact node text, and
  // each probe appears exactly once in the whole reader (never replicated).
  expect(((await chapterList.locator('li p').first().textContent()) ?? '').trim()).toBe(chapterNote);
  expect((await subAList.locator('li p').allTextContents()).map((text) => text.trim())).toEqual([subA2, subA1]);
  const readerText = (await page.locator('main').innerText()) ?? '';
  for (const probe of [chapterNote, subA1, subA2, subBNote]) {
    expect(readerText.split(probe).length - 1).toBe(1);
  }

  // E. the other subsection holds only its own note; nothing leaked across ids.
  const subBList = page.locator(`[data-field-notes-for="${subBId}"]`);
  await expect(subBList.locator('li')).toHaveCount(1);
  expect(((await subBList.locator('li p').first().textContent()) ?? '').trim()).toBe(subBNote);
  for (const probe of [chapterNote, subA1, subA2]) {
    expect((await subBList.innerText()).includes(probe)).toBe(false);
  }

  // Timestamps: every stored note carries its saved-at time, and the value parses.
  const stamps = await subAList.locator('li time').evaluateAll((nodes) =>
    nodes.map((node) => ({ dateTime: node.getAttribute('datetime') ?? '', text: (node.textContent ?? '').trim() })),
  );
  expect(stamps).toHaveLength(2);
  for (const stamp of stamps) {
    expect(Number.isNaN(Date.parse(stamp.dateTime))).toBe(false);
    expect(stamp.text.length).toBeGreaterThan(0);
  }

  // G. the visit still carries 48 section identities, all distinct, and one
  // owner-scoped journal store.
  const sectionIds = await page.locator('main [data-section-id]').evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('data-section-id') ?? ''),
  );
  expect(sectionIds).toHaveLength(48);
  expect(new Set(sectionIds).size).toBe(48);
  const journalKeys = () =>
    page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith('somatic_journal_logs')).sort());
  expect(await journalKeys()).toHaveLength(1);

  // I (light). the navigator is untouched by read-back.
  await expect(page.locator('[data-chapter-nav-entry]')).toHaveCount(12);
  await expect(page.locator('[data-guide-chapter]')).toHaveCount(12);

  // Spanning the reload: another note on the same subsection appends — it does
  // not overwrite or move the earlier two, and stays in the correct section.
  const subA3 = 'Subsection probe three, written after the reload.';
  await saveNoteIn(subAScope, subAHeading, subA3, false);
  await expect(subAList.locator('li')).toHaveCount(3);
  expect((await subAList.locator('li p').allTextContents()).map((text) => text.trim())).toEqual([subA3, subA2, subA1]);
  await expect(chapterList.locator('li')).toHaveCount(1);
  expect(await journalKeys()).toHaveLength(1);
});

/**
 * Batch 2B — chapter navigation for the Martyr Recovery chapter cards.
 *
 * Derived from the parsed chapters (never a copied list), one "Jump to
 * chapter" menu instead of a horizontal strip so nothing can cover the prose,
 * the selected option for the chapter being read, real jumps with focus moved
 * to the target card, reduced-motion respect, and a compact mobile layout.
 */
test('chapter navigator: 12 entries, real jumps, active state, keyboard and mobile', async ({ page }) => {
  const openMartyrRecovery = async () => {
    await page.goto('/');
    await goDynamics(page);
    await page.locator('section:has(#editorial-drafts-heading)').getByRole('button', { name: 'The Complete Moron' }).click();
    await switchToContinuous(page);
    await page.getByRole('button', { name: 'Got it — show the satire' }).click();
    await page.getByRole('button', { name: /Open the recovery guide: Ledger/ }).click();
    await expect(page.getByRole('heading', { name: "Ledger's Guide to Giving Without a Receipt" })).toBeVisible();
  };

  await openMartyrRecovery();

  const nav = page.locator('[data-chapter-nav]');
  await expect(nav).toBeVisible();
  const entries = page.locator('[data-chapter-nav-entry]');
  await expect(entries).toHaveCount(12);
  await expect(page.locator('[data-chapter-nav-intro]')).toHaveCount(1);

  // Every entry points at a unique section id that actually exists.
  const values = await entries.evaluateAll((nodes) => nodes.map((node) => (node as HTMLOptionElement).value ?? ''));
  expect(values).toHaveLength(12);
  expect(new Set(values).size).toBe(12);
  const resolved = await page.evaluate(
    (list) => list.map((id) => Boolean(document.getElementById(`guide-section-${id}`))),
    values,
  );
  expect(resolved).toEqual(Array(12).fill(true));

  // The introduction stays reachable without being called Chapter 1.
  const intro = page.locator('[data-chapter-nav-intro]');
  await expect(intro).toHaveAttribute('aria-label', 'Introduction: Read the Receipt Before You Hand Over the Gift');
  expect(await intro.textContent()).toContain('Introduction');
  expect(await intro.getAttribute('data-chapter-nav-entry')).toBeNull();

  // Exactly one chapter is current at any moment: the selected option.
  const jump = page.getByLabel('Jump to chapter');
  await expect(jump).toBeVisible();
  await expect(page.locator('[data-chapter-nav] option:checked')).toHaveCount(1);

  // Choosing a chapter performs a real jump to that card.
  await jump.selectOption({ index: 5 });
  await expect(page.locator('[data-guide-chapter="5"]')).toBeInViewport();
  await expect(page.locator('[data-chapter-nav] option:checked')).toHaveCount(1);
  expect(await jump.inputValue()).not.toBe('');
  // The address bar names the chapter the navigator shows, not the section the
  // shared observer was still reporting when the jump started.
  await expect
    .poll(() => new URL(page.url()).searchParams.get('section'))
    .toBe('chapter-5-ask-for-recognition-and-reciprocity-without-buying-compliance');

  // Scrolling updates the selected chapter.
  const beforeScroll = await jump.inputValue();
  await page.locator('[data-guide-chapter="9"]').evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await expect.poll(async () => jump.inputValue(), { timeout: 5_000 }).not.toBe(beforeScroll);

  // Keyboard: the native menu is focusable, and the reading position follows
  // the selection with focus moved to the card rather than only the scroll.
  await jump.focus();
  await expect(jump).toBeFocused();
  await jump.selectOption({ index: 3 });
  await expect(page.locator('[data-guide-chapter="3"]')).toBeFocused();
  await expect(page.locator('[data-guide-chapter="3"]')).toBeInViewport();
  await expect(page.locator('[data-chapter-nav] option:checked')).toHaveCount(1);

  // Reduced motion: the jump still lands (instantly instead of smoothly).
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await jump.selectOption({ index: 2 });
  await expect(page.locator('[data-guide-chapter="2"]')).toBeInViewport();
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // Field Notes and card structure are untouched by the navigator.
  await expect(page.locator('[data-guide-chapter]')).toHaveCount(12);
  await expect(page.locator('main [data-section-id]')).toHaveCount(48);
  await expect(page.getByRole('button', { name: 'Add a note on the guide heading', exact: true })).toHaveCount(1);

  // Mobile: compact menu, no horizontal strip, no page-level overflow.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(nav).toBeVisible();
  await expect(jump).toBeVisible();
  const mobile = await page.evaluate(() => {
    const navEl = document.querySelector('[data-chapter-nav]');
    return {
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      hasStrip: Boolean(navEl?.querySelector('ul')),
    };
  });
  expect(mobile.documentWidth).toBeLessThanOrEqual(mobile.viewportWidth + 1);
  expect(mobile.hasStrip).toBe(false);
  await expect(page.locator('[data-guide-chapter="12"]')).toBeAttached();
  await jump.selectOption({ index: 12 });
  await expect(page.locator('[data-guide-chapter="12"]')).toBeInViewport();
});
