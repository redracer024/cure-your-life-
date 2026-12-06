import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { sectionDestination } from './helpers/nav';
import { parseLongform, type PatternLongform } from '../src/lib/patterns/longform';
import { LONGFORM_MANIFEST, LONGFORM_SOURCE_DIRECTORY } from '../content-import/pattern-longforms/manifest';

/**
 * Long-form manuscripts in the real app.
 *
 * Runs against the production build. Every one of the twenty-seven patterns is
 * opened the way a reader opens it — Pattern Dynamics → Browse all → card — and
 * the page is checked for:
 *   - the manuscript's own opening sentence (parsed from the stored source in
 *     this process, so the expectation is the source text, not a re-typed
 *     string);
 *   - the topic navigation, the tone switcher, the relationship switcher, the
 *     roadmap steps, and a real journal save against the pattern's own id;
 *   - the absence of the manuscript's "Not App Copy" section;
 *   - no clipping: the last paragraph of the longest topic is visible, and the
 *     phone layout has no horizontal overflow.
 */

test.setTimeout(600_000);

const SHOT_DIR = 'docs/content-qa/longform-shots';

interface Fixture {
  patternId: string;
  patternTitle: string;
  fileName: string;
  model: PatternLongform;
}

const FIXTURES: Fixture[] = LONGFORM_MANIFEST.map((entry) => {
  const raw = readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8');
  return {
    patternId: entry.patternId,
    patternTitle: entry.patternTitle,
    fileName: entry.fileName,
    model: parseLongform(raw, { patternId: entry.patternId, sourceFile: entry.fileName }),
  };
});

const byId = (id: string): Fixture => {
  const fixture = FIXTURES.find((candidate) => candidate.patternId === id);
  if (!fixture) throw new Error(`No fixture for ${id}`);
  return fixture;
};

/**
 * A plain-text probe from a manuscript: no inline markdown (so it stays one
 * text node), long enough to be distinctive, trimmed at a word boundary.
 */
function probeFrom(text: string, length = 70): string {
  const cut = text.slice(0, length);
  const trimmed = cut.includes(' ') ? cut.slice(0, cut.lastIndexOf(' ')) : cut;
  return trimmed.trim();
}

function topicBlocks(model: PatternLongform, topicId: string) {
  return model.topics.find((topic) => topic.id === topicId)?.sections.flatMap((section) => section.blocks) ?? [];
}

function plainProbe(blocks: { kind: string; text: string }[], min = 90): string | null {
  for (const block of blocks) {
    if (block.kind !== 'paragraph') continue;
    if (block.text.length < min) continue;
    const probe = markdownFreeRun(block.text);
    if (probe) return probe;
  }
  return null;
}

/**
 * A run of the text with no inline markdown in it, so the expectation is one
 * text node on the page rather than a fragment split across <strong>/<em>.
 */
function markdownFreeRun(text: string, length = 70): string | null {
  const segments = text.split(/[*`]/);
  let best = '';
  for (const segment of segments) if (segment.trim().length > best.length) best = segment.trim();
  if (best.length < 45) return null;
  return probeFrom(best, length);
}

/** The value half of a `*Label:* value` block. */
function fieldProbe(block: { text: string }): string | null {
  return markdownFreeRun(block.text.replace(/^(\*{1,2})[^*\n]+:\1\s*/, ''));
}

/** A distinctive sentence from the manuscript's editorial section. */
function editorialProbe(model: PatternLongform): string | null {
  const blocks = model.editorial.flatMap((section) => section.blocks);
  for (const block of [...blocks].reverse()) {
    if (block.text.length < 90) continue;
    const probe = markdownFreeRun(block.text, 60);
    if (probe && !model.topics.some((topic) => topic.sections.some((section) => section.blocks.some((reader) => reader.text.includes(probe))))) {
      return probe;
    }
  }
  return null;
}

/** The topic with the most copy — the page still has to render all of it. */
const LONGEST = (() => {
  const ranked = FIXTURES.flatMap((fixture) =>
    fixture.model.topics.map((topic) => ({
      patternId: fixture.patternId,
      patternTitle: fixture.patternTitle,
      topic,
      blocks: topic.sections.reduce((total, section) => total + section.blocks.length, 0),
    })),
  ).sort((a, b) => b.blocks - a.blocks);
  return ranked[0];
})();

async function bringAppUp(page: Page) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  // The acknowledgement is stored per browser profile: the first load in a
  // test sees the gate, a later load in the same test does not. Both are the
  // app behaving correctly, so the helper accepts either.
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

/** Opens one pattern through the normal library → card path. */
async function openPattern(page: Page, title: string) {
  await (await sectionDestination(page, 'Dynamics')).click();
  const browse = page.getByRole('button', { name: /Browse all patterns/ }).first();
  if (!(await browse.isVisible().catch(() => false))) {
    await page.getByRole('button', { name: /All patterns|Browse all/ }).first().click();
  } else {
    await browse.click();
  }
  await page.getByPlaceholder(/title, alias, family/i).fill(title);
  await page.getByRole('button', { name: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first().click();
  await expect(page.getByRole('heading', { name: title }).first()).toBeVisible({ timeout: 30_000 });
  await expect(topicNav(page)).toBeVisible({ timeout: 30_000 });
}

const topicNav = (page: Page) => page.getByRole('navigation', { name: 'Topics in this manuscript' });

/**
 * The topic's own heading control. Topics are accordion sections: the heading
 * is a real button with aria-expanded, so a jump moves focus HERE (the row the
 * reader sees and can act on) rather than to the section container.
 */
const topicToggle = (page: Page, topicId: string) =>
  page.locator(`#longform-${topicId} [data-topic-toggle]`);

const expandedToggles = (page: Page) => page.locator('[data-topic-toggle][aria-expanded="true"]');

/**
 * Jumps to a topic through whichever control the viewport offers: the contents
 * list on a desktop, the labelled selector on a phone. Both land on the same
 * section and move focus there.
 */
async function jumpTo(page: Page, topicTitle: string) {
  const select = topicNav(page).getByLabel('Jump to a topic');
  if (await select.isVisible().catch(() => false)) {
    const value = await select.evaluate((node, title) => {
      const options = Array.from((node as HTMLSelectElement).options);
      return options.find((option) => (option.textContent ?? '').includes(title))?.value ?? '';
    }, topicTitle);
    expect(value, `a topic option matches “${topicTitle}”`).not.toBe('');
    await select.selectOption(value);
    return;
  }
  await topicNav(page).getByRole('button', { name: new RegExp(topicTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
}

/** The sticky tab bar, which names the topic currently in view. */
const stickyBar = (page: Page) => page.locator('div.sticky').filter({ has: page.getByRole('tablist', { name: 'Pattern sections' }) }).first();

const TONE_KEYS = ['serious', 'witty', 'brutal'] as const;

// ---------------------------------------------------------------------------
// 1. Every manuscript opens through the normal app
// ---------------------------------------------------------------------------

test.describe('all twenty-seven manuscripts reach their own pattern', () => {
  for (const fixture of FIXTURES) {
    test(`${fixture.fileName} renders on ${fixture.patternTitle}`, async ({ page }) => {
      await bringAppUp(page);
      await openPattern(page, fixture.patternTitle);

      // The manuscript's own first fully-prose sentence is on screen.
      const definition = fixture.model.topics.find((topic) => topic.id === 'definition');
      const probe = plainProbe(definition?.sections.flatMap((section) => section.blocks) ?? []);
      expect(probe, `${fixture.patternId} should have a prose probe`).toBeTruthy();
      await expect(page.getByText(probe as string, { exact: false }).first()).toBeVisible();

      // All thirteen topics are offered, in the manuscript's own order.
      const chips = topicNav(page).locator('li');
      await expect(chips).toHaveCount(fixture.model.topics.length);
      await expect(chips.first()).toContainText('Definition and recognition');
      await expect(chips.last()).toContainText('Journal prompts');

      // The manuscript's editorial section never reaches reader copy: neither
      // its heading nor a sentence from its body is rendered.
      await expect(page.getByRole('heading', { name: /Not App Copy/i })).toHaveCount(0);
      const editorial = editorialProbe(fixture.model);
      expect(editorial, `${fixture.patternId} editorial probe`).toBeTruthy();
      await expect(page.getByText(editorial as string, { exact: false })).toHaveCount(0);
    });
  }
});

// ---------------------------------------------------------------------------
// 2. Tone profiles stay three distinct voices
// ---------------------------------------------------------------------------

test('all three tone profiles render their own text', async ({ page }) => {
  const fixture = byId('cynic');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);
  await jumpTo(page, 'Tone profiles');

  for (const key of TONE_KEYS) {
    const profile = fixture.model.tones[key];
    expect(profile, `${key} profile exists`).not.toBeNull();
    const target = page.locator('#longform-tones');
    await target.getByRole('tab', { name: key }).click();

    const probe = plainProbe(profile?.blocks ?? []) ?? probeFrom(profile?.blocks.find((block) => block.text.length > 60)?.text ?? '');
    expect(probe, `${key} probe`).toBeTruthy();
    await expect(target.getByRole('tabpanel')).toContainText(probe, { timeout: 15_000 });
    await expect(target.getByRole('tab', { name: key })).toHaveAttribute('aria-selected', 'true');
  }

  // Switching back really switches: the serious illustration is back on screen.
  const seriousProbe = plainProbe(fixture.model.tones.serious?.blocks ?? []) as string;
  const panel = page.locator('#longform-tones');
  await panel.getByRole('tab', { name: 'serious' }).click();
  await expect(panel.getByRole('tabpanel')).toContainText(seriousProbe);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#longform-tones').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/03-tones-desktop.png` });
});

// ---------------------------------------------------------------------------
// 3. Relationship contexts stay separated
// ---------------------------------------------------------------------------

test('the four relationship contexts switch and stay separate', async ({ page }) => {
  const fixture = byId('cynic');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);
  await jumpTo(page, 'Relationships');

  const panel = page.locator('#longform-relationships');
  const seen: string[] = [];
  for (const key of ['partnership', 'friendships', 'family', 'work'] as const) {
    await panel.getByRole('tab', { name: new RegExp(key, 'i') }).click();
    const group = fixture.model.relationshipContexts.find((context) => context.key === key);
    const probe = plainProbe(group?.blocks ?? []);
    expect(probe, `${key} probe`).toBeTruthy();
    await expect(panel.getByRole('tabpanel')).toContainText(probe as string);
    seen.push(probe as string);
  }
  // Four different contexts, four different bodies of text.
  expect(new Set(seen).size).toBe(4);

  await panel.getByRole('tab', { name: /family/i }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await panel.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/04-relationships-family-desktop.png` });
});

// ---------------------------------------------------------------------------
// 4. Topic navigation and focus
// ---------------------------------------------------------------------------

test('a topic jump lands on the section, clears the sticky bar and takes focus', async ({ page }) => {
  const fixture = byId('approval-seeker');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  await jumpTo(page, 'Practical roadmap');
  const section = page.locator('#longform-roadmap');
  // The destination is expanded, and focus lands on its heading button.
  await expect(topicToggle(page, 'roadmap')).toHaveAttribute('aria-expanded', 'true');
  await expect(topicToggle(page, 'roadmap')).toBeFocused();

  const geometry = await page.evaluate(() => {
    const node = document.querySelector('#longform-roadmap');
    const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
    if (!node) return null;
    const nodeRect = node.getBoundingClientRect();
    const barRect = bar?.getBoundingClientRect();
    return { top: nodeRect.top, barBottom: barRect ? barRect.bottom : 0, height: nodeRect.height };
  });
  expect(geometry, 'geometry readable').not.toBeNull();
  // The section starts at or below the sticky tab bar — nothing hides under it.
  expect((geometry as { top: number }).top).toBeGreaterThanOrEqual((geometry as { barBottom: number }).barBottom - 2);

  // Roadmap steps are separate, headed blocks — not one undifferentiated article.
  const steps = await section.locator('article').count();
  expect(steps).toBeGreaterThanOrEqual(10);
  await expect(section.getByRole('heading', { name: /^Step 1\b/ }).first()).toBeVisible();
  await expect(section.getByText('Purpose', { exact: true }).first()).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await section.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/05-roadmap-desktop.png` });
});

// ---------------------------------------------------------------------------
// 4b. Accordion: independent sections, all/none, keyboard, collapse focus
// ---------------------------------------------------------------------------

test('topics expand independently, and Expand all / Collapse all cover every one', async ({ page }) => {
  const fixture = byId('cynic');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  // First entry: the introductory topic is open and nothing else is.
  await expect(topicToggle(page, 'definition')).toHaveAttribute('aria-expanded', 'true');
  await expect(expandedToggles(page)).toHaveCount(1);
  // The heading is a real control wired to its own labelled region.
  const panelId = await topicToggle(page, 'definition').getAttribute('aria-controls');
  expect(panelId).toBe('longform-definition-panel');
  await expect(page.locator(`#${panelId}`)).toHaveAttribute('role', 'region');
  await expect(page.locator(`#${panelId}`)).toHaveAttribute('aria-labelledby', 'longform-definition-heading');
  // A collapsed topic renders no content at all, so it holds no focusable
  // nodes and no truncated text: the promise is the whole section or nothing.
  await expect(page.locator('#longform-journal [data-prompt-id]')).toHaveCount(0);

  // Opening a second topic does not close the first.
  await jumpTo(page, 'When the lens fits');
  await expect(topicToggle(page, 'definition')).toHaveAttribute('aria-expanded', 'true');
  await expect(topicToggle(page, 'fit')).toHaveAttribute('aria-expanded', 'true');
  await expect(expandedToggles(page)).toHaveCount(2);

  // Closing one leaves the other untouched.
  await topicToggle(page, 'definition').click();
  await expect(topicToggle(page, 'definition')).toHaveAttribute('aria-expanded', 'false');
  await expect(topicToggle(page, 'fit')).toHaveAttribute('aria-expanded', 'true');
  await expect(expandedToggles(page)).toHaveCount(1);

  // Every topic, then none.
  await page.getByRole('button', { name: 'Expand all' }).click();
  await expect(expandedToggles(page)).toHaveCount(fixture.model.topics.length);
  // The manuscript's own copy really is all there — every topic's panel.
  for (const topic of fixture.model.topics) {
    await expect(page.locator(`#longform-${topic.id} [role="region"]`)).toBeVisible();
  }

  // Collapsing all removes every panel, including the ones above the reader,
  // so the document gets much shorter. The page may therefore clamp the
  // offset — but the app must never scroll the reader anywhere: no downward
  // jump, nothing past the new end of the page, and focus stays on a real
  // control so a keyboard reader is not dropped on <body>.
  await page.locator('#longform-forms [data-topic-toggle]').focus();
  const before = await page.evaluate(() => Math.round(document.querySelector('main')?.scrollTop ?? 0));
  // Invoked from the page rather than clicked so the harness cannot scroll the
  // nav into view and take the credit (or the blame) for the offset.
  await page.evaluate(() => {
    const collapse = [...document.querySelectorAll('button')].find((node) => (node.textContent ?? '').trim() === 'Collapse all');
    collapse?.click();
  });
  await expect(expandedToggles(page)).toHaveCount(0);
  const after = await page.evaluate(() => {
    const main = document.querySelector('main');
    if (!main) return null;
    return {
      top: Math.round(main.scrollTop),
      max: Math.round(main.scrollHeight - main.clientHeight),
      focus: document.activeElement?.tagName ?? null,
      focusedTopic: (document.activeElement as HTMLElement | null)?.dataset?.topicToggle ?? null,
    };
  });
  expect(after, 'the reading region still exists').not.toBeNull();
  expect(after!.top, 'collapsing never scrolls the reader further down').toBeLessThanOrEqual(before);
  expect(after!.top, 'the reader is never past the shortened page').toBeLessThanOrEqual(after!.max);
  expect(after!.focus, 'focus is never dropped on <body>').not.toBe('BODY');
  expect(after!.focusedTopic, 'focus is still on the topic the reader was in').toBe('forms');
  // The contents list is still the way back in, and one click reopens.
  await expect(topicNav(page)).toBeVisible();
  await page.getByRole('button', { name: 'Expand all' }).click();
  await expect(expandedToggles(page)).toHaveCount(fixture.model.topics.length);
});

test('keyboard opens a topic, and a collapse never leaves focus in hidden content', async ({ page }) => {
  const fixture = byId('cynic');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  // Enter on the heading control opens the section.
  const overview = topicToggle(page, 'overview');
  await overview.focus();
  await page.keyboard.press('Enter');
  await expect(overview).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#longform-overview [role="region"]')).toBeVisible();
  // Space collapses it again, and focus stays on the heading.
  await page.keyboard.press('Space');
  await expect(overview).toHaveAttribute('aria-expanded', 'false');
  await expect(overview).toBeFocused();

  // Collapse all while focus is inside a panel: focus moves to that panel's
  // own heading rather than being dropped on <body> with the unmounted node.
  await topicToggle(page, 'journal').click();
  const promptButton = page.locator('#longform-journal [data-prompt-id] button').first();
  await promptButton.focus();
  await page.evaluate(() => {
    const collapse = [...document.querySelectorAll('button')].find((node) => (node.textContent ?? '').trim() === 'Collapse all');
    collapse?.click();
  });
  await expect(expandedToggles(page)).toHaveCount(0);
  await expect(topicToggle(page, 'journal')).toBeFocused();
});

test('a reload restores the sections that were open', async ({ page }) => {
  const fixture = byId('cynic');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  await jumpTo(page, 'Tone profiles');
  await jumpTo(page, 'Common forms');
  await expect(topicToggle(page, 'tones')).toHaveAttribute('aria-expanded', 'true');
  await expect(topicToggle(page, 'forms')).toHaveAttribute('aria-expanded', 'true');
  // The save is debounced behind the smooth jump, so wait for the record itself
  // instead of guessing at a pause: what gets written is the open set as the
  // reader left it, and nothing else.
  const storedOpenTopics = () =>
    page.evaluate(() => {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith('bodysignal-longform-position')) continue;
        try {
          const entry = JSON.parse(localStorage.getItem(key) ?? '{}')?.entries?.cynic as
            | { openTopicIds?: string[]; topicId?: string }
            | undefined;
          if (entry) return { open: entry.openTopicIds ?? [], topicId: entry.topicId ?? null };
        } catch {
          /* a malformed record is not a reading position */
        }
      }
      return { open: [] as string[], topicId: null };
    });
  await expect
    .poll(async () => (await storedOpenTopics()).open, { timeout: 10_000 })
    .toEqual(expect.arrayContaining(['definition', 'tones', 'forms']));
  const recorded = await storedOpenTopics();
  expect(recorded.topicId, 'the recorded place is the topic the reader landed on').toBe('forms');
  expect(recorded.open, 'nothing else is recorded').not.toContain('journal');

  await page.reload();
  await expect(topicNav(page)).toBeVisible({ timeout: 30_000 });
  await expect(topicToggle(page, 'tones')).toHaveAttribute('aria-expanded', 'true');
  await expect(topicToggle(page, 'forms')).toHaveAttribute('aria-expanded', 'true');
  // The restored destination is on screen and named by the sticky bar.
  await expect(stickyBar(page)).toHaveAttribute('data-current-topic', 'Common forms');
});

// ---------------------------------------------------------------------------
// 5. The longest topic is fully readable
// ---------------------------------------------------------------------------

test('the longest topic renders to its last paragraph without clipping', async ({ page }) => {
  const fixture = byId(LONGEST.patternId);
  const blocks = topicBlocks(fixture.model, LONGEST.topic.id as string);
  const lastCopy = [...blocks].reverse().find((block) => ['paragraph', 'bullet', 'numbered', 'lead', 'field'].includes(block.kind) && block.text.length > 80);
  expect(lastCopy, 'the longest topic ends with copy').toBeTruthy();

  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);
  await jumpTo(page, LONGEST.topic.title);

  const section = page.locator(`#longform-${LONGEST.topic.id}`);
  await expect(section).toBeVisible();

  const tail = (lastCopy?.kind === 'field' ? fieldProbe(lastCopy) : markdownFreeRun(lastCopy?.text ?? '', 60)) as string;
  expect(tail, 'tail probe').toBeTruthy();
  const tailNode = section.getByText(tail, { exact: false }).first();
  await tailNode.scrollIntoViewIfNeeded();
  await expect(tailNode).toBeVisible();

  // No clamp, no hidden overflow, and the section really is the tall one.
  const style = await tailNode.evaluate((node) => {
    const computed = window.getComputedStyle(node);
    return {
      lineClamp: computed.getPropertyValue('-webkit-line-clamp'),
      overflow: computed.overflow,
      maxHeight: computed.maxHeight,
      fontSize: computed.fontSize,
      lineHeight: computed.lineHeight,
    };
  });
  expect(style.lineClamp === '' || style.lineClamp === 'none').toBe(true);
  expect(style.overflow === 'visible' || style.overflow === '').toBe(true);
  expect(style.maxHeight === 'none' || style.maxHeight === '').toBe(true);
  // Body prose is 15px; a labelled roadmap row's value is 14px. Neither is a
  // clamp-sized excerpt, and nothing here is smaller than the field rows.
  expect(parseFloat(style.fontSize)).toBeGreaterThanOrEqual(14);
  const sectionHeight = await section.evaluate((node) => node.getBoundingClientRect().height);
  expect(sectionHeight).toBeGreaterThan(2000);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: `${SHOT_DIR}/06-longest-topic-desktop.png` });
});

// ---------------------------------------------------------------------------
// 6. Journal prompt save, tied to the right pattern
// ---------------------------------------------------------------------------

test('a manuscript journal prompt saves under its own pattern', async ({ page }) => {
  const fixture = byId('negative-nelly');
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);
  await jumpTo(page, 'Journal prompts');

  // Prompt identity is derived from the prompt's own text. Capture it as it is
  // rendered so the reload below can prove it did not move.
  const promptIds = () =>
    page
      .locator('#longform-journal [data-prompt-id]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-prompt-id') ?? ''));
  const idsBefore = await promptIds();
  expect(idsBefore).toHaveLength(fixture.model.journalPrompts.length);
  expect(new Set(idsBefore).size).toBe(idsBefore.length);
  expect(idsBefore.every((id) => id.startsWith('pattern-prompt-'))).toBe(true);

  const section = page.locator('#longform-journal');
  const opener = section.getByRole('button', { name: /^Write about this:/ }).first();
  await opener.scrollIntoViewIfNeeded();
  const promptText = (await opener.getAttribute('aria-label'))?.replace('Write about this: ', '') ?? '';
  expect(promptText.length).toBeGreaterThan(30);

  // The prompt on the page is the manuscript's own prompt.
  expect(fixture.model.journalPrompts.some((prompt) => promptText.startsWith(probeFrom(prompt, 40)))).toBe(true);

  await opener.click();
  const editor = page.getByRole('dialog', { name: 'Journal entry' });
  await expect(editor).toBeVisible();
  await expect(editor).toContainText(promptText);

  const ANSWER = 'I said the plan was fine and spent the evening proving it was not.';
  await editor.getByRole('textbox').fill(ANSWER);
  await editor.getByRole('button', { name: 'Save to Journal' }).click();
  await expect(editor).toBeHidden();

  const entries = await page.evaluate(() => {
    const raw = localStorage.getItem('somatic_journal_logs:v2:anonymous');
    return raw ? (JSON.parse(raw) as Array<{ source?: { type?: string; id?: string }; questions?: Array<{ textSnapshot?: string; answer?: string }> }>) : [];
  });
  expect(entries).toHaveLength(1);
  expect(entries[0].source?.type).toBe('pattern');
  expect(entries[0].source?.id).toBe(fixture.patternId);
  expect(JSON.stringify(entries[0])).toContain(ANSWER);

  // And the same prompt in another pattern would be a different source id, so
  // saved entries can never merge across patterns.
  expect(fixture.patternId).not.toBe('approval-seeker');

  // A reload re-parses the manuscript and re-renders the section from scratch.
  // Every prompt keeps the id it had: the id is the sentence, not its position.
  await page.reload();
  await expect(topicNav(page)).toBeVisible({ timeout: 30_000 });
  await jumpTo(page, 'Journal prompts');
  expect(await promptIds()).toEqual(idsBefore);

  await page.setViewportSize({ width: 1440, height: 900 });
  await section.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/07-journal-prompts-desktop.png` });
});

// ---------------------------------------------------------------------------
// 7. Phone layout
// ---------------------------------------------------------------------------

async function pageOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function scrollReading(page: Page, top: number) {
  await page.evaluate((value) => {
    const main = document.querySelector('main');
    if (main instanceof HTMLElement) main.scrollTop = value;
  }, top);
}

test('the phone layout is readable, compact, and gives the reading the viewport', async ({ page }) => {
  const fixture = byId('the-boundary-less-one');
  await page.setViewportSize({ width: 390, height: 844 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

  // Topic navigation is one labelled selector on a phone — every topic still
  // listed, nothing reduced to a row of thirteen tiny pills.
  const nav = topicNav(page);
  await expect(nav).toBeVisible();
  const select = nav.getByLabel('Jump to a topic');
  await expect(select).toBeVisible();
  await expect(select.locator('option')).toHaveCount(fixture.model.topics.length);
  const navHeight = await nav.evaluate((node) => node.getBoundingClientRect().height);
  expect(navHeight).toBeLessThan(170);

  // The four reading tabs keep their labels, fit one row, and are not tiny.
  const tablist = page.getByRole('tablist', { name: 'Pattern sections' });
  const tabTops = await tablist.getByRole('tab').evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
  expect(new Set(tabTops).size).toBe(1);
  for (const label of ['Understand', 'Satire', 'Recovery', 'Media']) {
    await expect(tablist.getByRole('tab', { name: label })).toBeVisible();
  }
  const tabFont = await tablist.getByRole('tab', { name: 'Understand' }).evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(tabFont).toBeGreaterThanOrEqual(13);

  // Body prose: at least 16px, inside the viewport.
  const definition = page.locator('#longform-definition');
  await expect(definition).toBeVisible();
  const paragraph = definition.locator('p').filter({ hasText: /.{120,}/ }).first();
  const textStyle = await paragraph.evaluate((node) => {
    const computed = window.getComputedStyle(node);
    return { fontSize: computed.fontSize, lineHeight: computed.lineHeight, width: node.getBoundingClientRect().width };
  });
  expect(parseFloat(textStyle.fontSize)).toBeGreaterThanOrEqual(16);
  expect(parseFloat(textStyle.lineHeight) / parseFloat(textStyle.fontSize)).toBeGreaterThanOrEqual(1.6);
  expect(textStyle.width).toBeLessThanOrEqual(390);

  await page.screenshot({ path: `${SHOT_DIR}/08-phone-top.png` });

  // The shell bands are pinned above and below the scroll region: they step
  // out of the way once reading starts, and come back at the top of the page.
  const primaryNav = page.locator('nav[aria-label="Primary navigation"]');
  const footer = page.locator('footer');
  await scrollReading(page, 0);
  await expect(primaryNav).toBeVisible();
  await expect(footer).toBeVisible();
  await scrollReading(page, 700);
  await expect(primaryNav).toBeHidden();
  await expect(footer).toBeHidden();
  await expect(tablist).toBeVisible();

  await jumpTo(page, 'Practical roadmap');
  const roadmap = page.locator('#longform-roadmap');
  await expect(roadmap).toBeVisible();
  await expect(topicToggle(page, 'roadmap')).toBeFocused();
  await expect(stickyBar(page)).toHaveAttribute('data-current-topic', 'Practical roadmap');
  // The selector names the topic the reader is in — not the first topic it can
  // fall back to — and the caption says the same thing in words.
  await expect(select).toHaveValue('roadmap');
  await expect(nav.getByText(/now reading Practical roadmap/)).toBeVisible();
  const geometry = await page.evaluate(() => {
    const node = document.querySelector('#longform-roadmap');
    const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
    return node && bar ? { top: node.getBoundingClientRect().top, barBottom: bar.getBoundingClientRect().bottom } : null;
  });
  expect(geometry, 'jump geometry readable').not.toBeNull();
  expect((geometry as { top: number }).top).toBeGreaterThanOrEqual((geometry as { barBottom: number }).barBottom - 2);
  await page.screenshot({ path: `${SHOT_DIR}/09-phone-roadmap.png` });

  // Labels sit above their values once the field grid stacks.
  const stacked = await roadmap.locator('article').first().evaluate((article) => {
    const labels = Array.from(article.querySelectorAll('p'));
    const label = labels.find((node) => (node.textContent ?? '').trim() === 'Purpose');
    const value = labels.find((node) => (node.textContent ?? '').trim().length > 60);
    if (!label || !value) return null;
    const labelBox = label.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    return { labelBottom: labelBox.bottom, valueTop: valueBox.top, labelLeft: labelBox.left, valueLeft: valueBox.left };
  });
  expect(stacked, 'a labelled roadmap field').not.toBeNull();
  expect((stacked as { valueTop: number }).valueTop).toBeGreaterThanOrEqual((stacked as { labelBottom: number }).labelBottom - 1);
  expect(Math.abs((stacked as { valueLeft: number }).valueLeft - (stacked as { labelLeft: number }).labelLeft)).toBeLessThanOrEqual(2);

  await jumpTo(page, 'Relationships');
  const relationships = page.locator('#longform-relationships');
  await relationships.getByRole('tab', { name: /work/i }).click();
  await relationships.scrollIntoViewIfNeeded();
  await expect(relationships.getByRole('tab', { name: /work/i })).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: `${SHOT_DIR}/10-phone-relationships.png` });
});

test('a short phone keeps a full-height reading region and no sideways scroll', async ({ page }) => {
  const fixture = byId('cynic');
  await page.setViewportSize({ width: 375, height: 667 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  await scrollReading(page, 900);
  await expect(page.locator('nav[aria-label="Primary navigation"]')).toBeHidden();
  await expect(page.locator('footer')).toBeHidden();

  const region = await page.evaluate(() => {
    const main = document.querySelector('main');
    return { height: main instanceof HTMLElement ? main.clientHeight : 0, viewport: window.innerHeight };
  });
  expect(region.height).toBeGreaterThanOrEqual(region.viewport - 4);
  expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

  // A jump still clears the sticky stack at this height.
  await jumpTo(page, 'Tone profiles');
  const layout = await page.evaluate(() => {
    const node = document.querySelector('#longform-tones');
    const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
    return node && bar ? { top: node.getBoundingClientRect().top, barBottom: bar.getBoundingClientRect().bottom } : null;
  });
  expect(layout).not.toBeNull();
  expect((layout as { top: number }).top).toBeGreaterThanOrEqual((layout as { barBottom: number }).barBottom - 2);

  await page.screenshot({ path: `${SHOT_DIR}/12-short-phone-tones.png` });
});

// ---------------------------------------------------------------------------
// 7b. Desktop reading column
// ---------------------------------------------------------------------------

test('the desktop reading column is centered, readable, and free of integration copy', async ({ page }) => {
  const fixture = byId('chronic-binger');
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  const metrics = await page.evaluate(() => {
    const main = document.querySelector('main');
    const section = document.querySelector('#longform-definition');
    if (!(main instanceof HTMLElement) || !(section instanceof HTMLElement)) return null;
    const panel = section.getBoundingClientRect();
    const region = main.getBoundingClientRect();
    const paragraphs = Array.from(section.querySelectorAll('p')) as HTMLElement[];
    const prose = paragraphs.find((node) => (node.textContent ?? '').trim().length > 160);
    if (!prose) return null;
    const box = prose.getBoundingClientRect();
    const computed = getComputedStyle(prose);
    return {
      panelLeft: panel.left - region.left,
      panelRightGap: region.right - panel.right,
      proseLeft: box.left - panel.left,
      proseRightGap: panel.right - box.right,
      proseWidth: box.width,
      fontSize: parseFloat(computed.fontSize),
      lineHeight: parseFloat(computed.lineHeight) / parseFloat(computed.fontSize),
    };
  });
  expect(metrics, 'reading metrics readable').not.toBeNull();
  const m = metrics as {
    panelLeft: number;
    panelRightGap: number;
    proseLeft: number;
    proseRightGap: number;
    proseWidth: number;
    fontSize: number;
    lineHeight: number;
  };
  // Centered: the two margins around the topic panel are the same.
  expect(Math.abs(m.panelLeft - m.panelRightGap)).toBeLessThanOrEqual(8);
  // A comfortable measure, not a 68ch ribbon pinned to the left edge.
  expect(m.proseWidth).toBeGreaterThan(500);
  expect(m.proseWidth).toBeLessThan(780);
  expect(Math.abs(m.proseLeft - m.proseRightGap)).toBeLessThanOrEqual(80);
  // Desktop body copy is 17px or larger with generous leading.
  expect(m.fontSize).toBeGreaterThanOrEqual(17);
  expect(m.lineHeight).toBeGreaterThanOrEqual(1.6);

  // Integration/provenance copy stays out of the reading flow.
  await expect(page.getByText('complete as supplied')).toBeHidden();
  await expect(page.getByText(/reader sections/)).toBeHidden();
  await expect(page.getByText(/Source file:/)).toBeHidden();
  await page.getByText('About this manuscript').click();
  await expect(page.getByText(/reader sections/)).toBeVisible();
  await expect(page.getByText(/Source file:/)).toBeVisible();
  await page.getByText('About this manuscript').click();

  // The sticky bar names the current topic as the reader moves.
  await jumpTo(page, 'Tone profiles');
  await expect(stickyBar(page)).toHaveAttribute('data-current-topic', 'Tone profiles');

  await page.screenshot({ path: `${SHOT_DIR}/13-desktop-reading-column.png` });
});

// ---------------------------------------------------------------------------
// 8. Desktop hero, for the visual record
// ---------------------------------------------------------------------------

test('the integrated page keeps the split-title hero and its tagline', async ({ page }) => {
  const fixture = byId('chronic-binger');
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  // Split-reveal title plus the pattern's own hero line, unchanged by the
  // manuscript layer.
  await expect(page.locator('h1.split-title').first()).toBeVisible();
  await page.screenshot({ path: `${SHOT_DIR}/01-hero-desktop.png` });
  await jumpTo(page, 'Definition and recognition');
  await page.screenshot({ path: `${SHOT_DIR}/02-definition-desktop.png` });

  await jumpTo(page, 'Lookalikes and adjacent patterns');
  const lookalikes = page.locator('#longform-lookalikes');
  await lookalikes.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/11-lookalikes-desktop.png` });
});

// ---------------------------------------------------------------------------
// 9. Desktop reading focus
// ---------------------------------------------------------------------------

/** The article's position on screen, for "the reading did not move" checks. */
async function sectionTop(page: Page, selector: string) {
  return page.evaluate((target) => {
    const node = document.querySelector(target);
    return node ? Math.round(node.getBoundingClientRect().top) : null;
  }, selector);
}

test('desktop reading focus reclaims the shell and is always reversible', async ({ page }) => {
  const fixture = byId('chronic-binger');
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  const primaryNav = page.locator('nav[aria-label="Primary navigation"]');
  const footer = page.locator('footer');
  // Located by its own attribute: the label flips to "Leave reading focus…"
  // (and the accessible description changes) once it is pressed.
  const toggle = page.locator('[data-reading-focus-toggle]');
  await expect(toggle).toHaveAttribute(
    'aria-label',
    new RegExp(`Enter reading focus for ${fixture.patternTitle}`, 'i'),
  );

  await jumpTo(page, 'Tone profiles');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  // Let the jump's smooth scroll actually land before measuring: the focus
  // switch anchors the content where it is, so a measurement taken mid-flight
  // would compare two different places. (Stability alone is not enough — a
  // smooth scroll reads the same twice in the frame before it starts moving.)
  await expect.poll(() => sectionTop(page, '#longform-tones'), { timeout: 15_000 }).toBeLessThan(400);
  await expect.poll(async () => {
    const first = await page.evaluate(() => Math.round(document.querySelector('main')?.scrollTop ?? 0));
    await page.waitForTimeout(150);
    const second = await page.evaluate(() => Math.round(document.querySelector('main')?.scrollTop ?? 0));
    return first === second;
  }, { timeout: 10_000 }).toBe(true);

  const before = await page.evaluate(() => {
    const main = document.querySelector('main');
    return {
      regionHeight: main instanceof HTMLElement ? main.clientHeight : 0,
      regionTop: main ? Math.round(main.getBoundingClientRect().top) : 0,
    };
  });
  const tonesBefore = await sectionTop(page, '#longform-tones');

  await toggle.click();

  // The shell bands are gone and the reading region owns the space they had.
  await expect(primaryNav).toBeHidden();
  await expect(footer).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const after = await page.evaluate(() => {
    const main = document.querySelector('main');
    return {
      regionHeight: main instanceof HTMLElement ? main.clientHeight : 0,
      regionTop: main ? Math.round(main.getBoundingClientRect().top) : 0,
    };
  });
  expect(after.regionTop).toBeLessThanOrEqual(2);
  expect(after.regionHeight).toBeGreaterThan(before.regionHeight + 120);

  // Nothing jumps: the reader keeps the paragraph they were on. (A few pixels
  // of rounding from the reflow are fine; a lost place is not.)
  const tonesAfter = await sectionTop(page, '#longform-tones');
  expect(tonesAfter).not.toBeNull();
  expect(Math.abs((tonesAfter as number) - (tonesBefore as number))).toBeLessThanOrEqual(4);

  // Identity and navigation survive focus: the tabs, the current topic and the
  // way out are all still on screen.
  const tablist = page.getByRole('tablist', { name: 'Pattern sections' });
  await expect(tablist).toBeVisible();
  await expect(stickyBar(page)).toHaveAttribute('data-current-topic', 'Tone profiles');

  // A jump still lands below the sticky bar while the shell is collapsed.
  await jumpTo(page, 'Journal prompts');
  const landing = await page.evaluate(() => {
    const node = document.querySelector('#longform-journal');
    const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
    return node && bar ? { top: node.getBoundingClientRect().top, barBottom: bar.getBoundingClientRect().bottom } : null;
  });
  expect(landing).not.toBeNull();
  expect((landing as { top: number }).top).toBeGreaterThanOrEqual((landing as { barBottom: number }).barBottom - 2);

  // A dialog opened while the shell is collapsed is still usable, and Escape
  // belongs to it first: closing the editor must not quietly end reading focus
  // underneath, leaving the reader in a different mode than they chose.
  const journal = page.locator('#longform-journal');
  await journal.getByRole('button', { name: /Write about this/ }).first().click();
  const editor = page.getByRole('dialog');
  await expect(editor).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(editor).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(primaryNav).toBeHidden();

  // Escape leaves focus and hands keyboard focus back to the control.
  await page.keyboard.press('Escape');
  await expect(primaryNav).toBeVisible();
  await expect(footer).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toBeFocused();

  // Switching to another reading tab leaves focus too: the shell returns, and
  // the attribute is gone from <body> rather than lingering for other pages.
  await toggle.click();
  await expect(primaryNav).toBeHidden();
  await tablist.getByRole('tab', { name: 'Satire' }).click();
  await expect(primaryNav).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('body')).not.toHaveAttribute('data-reading-focus', 'true');

  // Back on Understand, the toggle is offered again and still works.
  await tablist.getByRole('tab', { name: 'Understand' }).click();
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(primaryNav).toBeHidden();
  await toggle.click();
  await expect(primaryNav).toBeVisible();
});

// ---------------------------------------------------------------------------
// 10. Topic links and browser navigation
// ---------------------------------------------------------------------------

async function openDirect(page: Page, query: string) {
  // Acknowledge the medical disclosure FIRST. The modal is the app's own first
  // gate; dismissing it after the manuscript lands correctly moves focus back
  // out of the page, which would make a focus assertion measure the modal
  // rather than the deep link. One acknowledgement covers the following load.
  await bringAppUp(page);
  await page.goto(`/?${query}#/patternDynamics`);
}

test('a topic link lands on its section after the manuscript loads, without growing history', async ({ page }) => {
  const fixture = byId('chronic-binger');
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDirect(page, `pattern=${fixture.patternId}&ptab=understand&topic=roadmap`);

  const roadmap = page.locator('#longform-roadmap');
  await expect(roadmap).toBeVisible({ timeout: 30_000 });
  // A direct link into a topic that is collapsed on entry expands it first.
  await expect(topicToggle(page, 'roadmap')).toHaveAttribute('aria-expanded', 'true');
  await expect(topicToggle(page, 'roadmap')).toBeFocused();
  const geometry = await page.evaluate(() => {
    const node = document.querySelector('#longform-roadmap');
    const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
    return node && bar ? { top: node.getBoundingClientRect().top, barBottom: bar.getBoundingClientRect().bottom } : null;
  });
  expect(geometry).not.toBeNull();
  expect((geometry as { top: number }).top).toBeGreaterThanOrEqual((geometry as { barBottom: number }).barBottom - 2);
  expect((geometry as { top: number }).top).toBeLessThan((geometry as { barBottom: number }).barBottom + 40);
  expect(new URL(page.url()).searchParams.get('topic')).toBe('roadmap');

  // The contents list marks the topic the reader landed in. A landing is a
  // deliberate navigation: an indicator that still claims topic one (or claims
  // nothing at all) makes the contents look broken from the first screen.
  const contents = topicNav(page);
  await expect(contents.locator('[aria-current="true"]')).toContainText('Practical roadmap');
  await expect(contents.getByText(/now reading Practical roadmap/)).toBeVisible();

  // A deliberate jump updates the parameter in place: thirteen topics are not
  // thirteen Back steps away from the catalog.
  const historyBefore = await page.evaluate(() => window.history.length);
  await jumpTo(page, 'Lookalikes and adjacent patterns');
  await expect(topicToggle(page, 'lookalikes')).toBeFocused();
  expect(new URL(page.url()).searchParams.get('topic')).toBe('lookalikes');
  expect(await page.evaluate(() => window.history.length)).toBe(historyBefore);

  // Pattern → topic → handbook → Back returns to the pattern on the tab it
  // left from, with the manuscript and its topics intact.
  await jumpTo(page, 'Tone profiles');
  const satireTab = page.getByRole('tablist', { name: 'Pattern sections' }).getByRole('tab', { name: 'Satire' });
  await satireTab.click();
  await page.getByRole('button', { name: /(Full|Demo) Satire Guide/i }).first().click();
  await expect.poll(() => new URL(page.url()).searchParams.get('guide'), { timeout: 30_000 }).not.toBeNull();
  await page.goBack();
  await expect.poll(() => new URL(page.url()).searchParams.get('ptab'), { timeout: 30_000 }).toBe('satire');
  // Forward walks the same entry again — the guide the reader stepped back out
  // of, then back to the pattern with its manuscript intact. (Back/Forward are
  // one popstate path, so both directions are checked, not just Back.)
  await page.goForward();
  await expect.poll(() => new URL(page.url()).searchParams.get('guide'), { timeout: 30_000 }).not.toBeNull();
  await page.goBack();
  await expect.poll(() => new URL(page.url()).searchParams.get('ptab'), { timeout: 30_000 }).toBe('satire');
  await expect(page.getByRole('tablist', { name: 'Pattern sections' }).getByRole('tab', { name: 'Satire' })).toHaveAttribute('aria-selected', 'true');
  // The topic parameter belonged to the Understand surface; leaving it cleared
  // the parameter instead of carrying a stale topic into the next view.
  expect(new URL(page.url()).searchParams.get('topic')).toBeNull();
  // And the manuscript is still whole behind the tab the reader came back to.
  await page.getByRole('tablist', { name: 'Pattern sections' }).getByRole('tab', { name: 'Understand' }).click();
  await expect(topicNav(page)).toBeVisible({ timeout: 30_000 });
});

test('an unknown topic link opens the manuscript instead of failing', async ({ page }) => {
  const fixture = byId('cynic');
  await openDirect(page, `pattern=${fixture.patternId}&ptab=understand&topic=no-such-topic`);

  // The manuscript is still there, from the top, and the bad id is dropped.
  await expect(page.locator('#longform-definition')).toBeVisible({ timeout: 30_000 });
  await expect(topicNav(page).locator('li')).toHaveCount(fixture.model.topics.length);
  await expect.poll(() => new URL(page.url()).searchParams.get('topic')).toBeNull();
  await expect(page.getByText(/The full manuscript could not be loaded/)).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// 11. Switching tone and context keeps the reader at the section
// ---------------------------------------------------------------------------

test('a tone or context switch never strands the reader below the content', async ({ page }) => {
  const fixture = byId('cynic');
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  await jumpTo(page, 'Tone profiles');
  const tones = page.locator('#longform-tones');
  const panelTop = async () =>
    page.evaluate(() => {
      const panel = document.querySelector('#longform-tones [role="tabpanel"]');
      const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
      if (!panel || !bar) return null;
      return { top: panel.getBoundingClientRect().top, barBottom: bar.getBoundingClientRect().bottom };
    });

  // Read a long profile, then switch to a different one: the panel stays at
  // the top of the reading area rather than being replaced above the viewport.
  for (const key of ['brutal', 'witty', 'serious'] as const) {
    await tones.getByRole('tab', { name: key }).click();
    await expect(tones.getByRole('tab', { name: key })).toHaveAttribute('aria-selected', 'true');
    await expect.poll(async () => {
      const geometry = await panelTop();
      // Visible below the sticky bar and inside the window: the selected
      // voice is on screen, not stranded above it or below the fold.
      if (!geometry) return false;
      return geometry.top >= geometry.barBottom - 3 && geometry.top < 640;
    }, { timeout: 5_000 }).toBe(true);
  }

  // Roving tab semantics: the unselected tabs are reachable with arrow keys,
  // and the selected state is announced.
  const seriousTab = tones.getByRole('tab', { name: 'serious' });
  await seriousTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(tones.getByRole('tab', { name: 'witty' })).toHaveAttribute('aria-selected', 'true');
  await expect(tones.getByRole('tab', { name: 'witty' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(seriousTab).toHaveAttribute('aria-selected', 'true');

  // Relationships: the four contexts are thousands of words apart in length.
  await jumpTo(page, 'Relationships');
  const relationships = page.locator('#longform-relationships');
  for (const key of ['work', 'partnership', 'family', 'friendships'] as const) {
    await relationships.getByRole('tab', { name: new RegExp(key, 'i') }).click();
    await expect.poll(async () => {
      const geometry = await page.evaluate(() => {
        const panel = document.querySelector('#longform-relationships [role="tabpanel"]');
        const bar = document.querySelector('[role="tablist"][aria-label="Pattern sections"]');
        if (!panel || !bar) return null;
        return { top: panel.getBoundingClientRect().top, barBottom: bar.getBoundingClientRect().bottom };
      });
      if (!geometry) return false;
      return geometry.top >= geometry.barBottom - 3 && geometry.top < 640;
    }, { timeout: 5_000 }).toBe(true);
    await expect(relationships.getByRole('tab', { name: new RegExp(key, 'i') })).toHaveAttribute('aria-selected', 'true');
  }
});

// ---------------------------------------------------------------------------
// 12. Reading continuity
// ---------------------------------------------------------------------------

test('a plain revisit restores the place; an explicit topic link outranks it', async ({ page }) => {
  const fixture = byId('chronic-binger');
  await page.setViewportSize({ width: 1440, height: 900 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  // Every section open, so the scroll offset below is a real position in the
  // full manuscript rather than the end of a short page.
  await page.getByRole('button', { name: 'Expand all' }).click();
  await expect(expandedToggles(page)).toHaveCount(fixture.model.topics.length);

  // Scroll into the manuscript without jumping: no topic parameter is written.
  await scrollReading(page, 5200);
  await expect.poll(async () => (await stickyBar(page).getAttribute('data-current-topic')) ?? '').not.toBe('');
  await page.waitForTimeout(700);
  const place = await page.evaluate(() => {
    const main = document.querySelector('main');
    return main instanceof HTMLElement ? main.scrollTop : 0;
  });
  const topicBefore = await stickyBar(page).getAttribute('data-current-topic');
  expect(place).toBeGreaterThan(1000);
  expect(new URL(page.url()).searchParams.get('topic')).toBeNull();

  // Reloading the same address (no topic parameter) is a plain revisit.
  await page.reload();
  await expect(topicNav(page)).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await stickyBar(page).getAttribute('data-current-topic')) ?? '', { timeout: 10_000 }).toBe(topicBefore ?? '');
  await expect.poll(
    () => page.evaluate(() => {
      const main = document.querySelector('main');
      return main instanceof HTMLElement ? Math.abs(main.scrollTop - 5200) : 9999;
    }),
    { timeout: 10_000 },
  ).toBeLessThan(1200);

  // A deliberate topic link is not overridden by the remembered place.
  const restoredPlace = await page.evaluate(() => {
    const main = document.querySelector('main');
    return main instanceof HTMLElement ? main.scrollTop : 0;
  });
  await openDirect(page, `pattern=${fixture.patternId}&ptab=understand&topic=definition`);
  await expect(topicToggle(page, 'definition')).toBeFocused({ timeout: 30_000 });
  const afterLink = await page.evaluate(() => {
    const main = document.querySelector('main');
    return main instanceof HTMLElement ? main.scrollTop : 0;
  });
  expect(afterLink).toBeLessThan(restoredPlace);
  expect(new URL(page.url()).searchParams.get('topic')).toBe('definition');
});
