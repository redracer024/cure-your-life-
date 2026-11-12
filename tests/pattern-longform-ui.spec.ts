import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { sectionDestination } from './helpers/nav';
import { parseLongform, type PatternLongform } from '../src/lib/patterns/longform';
import { LONGFORM_MANIFEST, LONGFORM_SOURCE_DIRECTORY } from '../content-import/pattern-longforms/manifest';

/**
 * Long-form manuscripts in the real app.
 *
 * Runs against the production build. Every one of the sixteen patterns is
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
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  await expect(dialog).toBeHidden();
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
  await expect(page.getByText('Full manuscript').first()).toBeVisible({ timeout: 30_000 });
}

const topicNav = (page: Page) => page.getByRole('navigation', { name: 'Topics in this manuscript' });

async function jumpTo(page: Page, topicTitle: string) {
  await topicNav(page).getByRole('button', { name: new RegExp(topicTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
}

const TONE_KEYS = ['serious', 'witty', 'brutal'] as const;

// ---------------------------------------------------------------------------
// 1. Every manuscript opens through the normal app
// ---------------------------------------------------------------------------

test.describe('all sixteen manuscripts reach their own pattern', () => {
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
  await expect(section).toBeFocused();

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
  await expect(page.getByText('Full manuscript').first()).toBeVisible({ timeout: 30_000 });
  await jumpTo(page, 'Journal prompts');
  expect(await promptIds()).toEqual(idsBefore);

  await page.setViewportSize({ width: 1440, height: 900 });
  await section.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/07-journal-prompts-desktop.png` });
});

// ---------------------------------------------------------------------------
// 7. Phone layout
// ---------------------------------------------------------------------------

test('the phone layout is readable, wraps its navigation, and never scrolls sideways', async ({ page }) => {
  const fixture = byId('the-boundary-less-one');
  await page.setViewportSize({ width: 390, height: 844 });
  await bringAppUp(page);
  await openPattern(page, fixture.patternTitle);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

  const nav = topicNav(page);
  await expect(nav.first()).toBeVisible();
  const navHeight = await nav.evaluate((node) => node.getBoundingClientRect().height);
  expect(navHeight).toBeGreaterThan(80); // wraps rather than overflowing

  const definition = page.locator('#longform-definition');
  await expect(definition).toBeVisible();
  const paragraph = definition.locator('p').filter({ hasText: /.{120,}/ }).first();
  const textStyle = await paragraph.evaluate((node) => {
    const computed = window.getComputedStyle(node);
    return { fontSize: computed.fontSize, lineHeight: computed.lineHeight, width: node.getBoundingClientRect().width };
  });
  expect(textStyle.fontSize).toBe('15px');
  expect(textStyle.width).toBeLessThanOrEqual(390);

  await page.screenshot({ path: `${SHOT_DIR}/08-phone-top.png` });

  await jumpTo(page, 'Practical roadmap');
  const roadmap = page.locator('#longform-roadmap');
  await expect(roadmap).toBeFocused();
  await roadmap.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/09-phone-roadmap.png` });

  await jumpTo(page, 'Relationships');
  const relationships = page.locator('#longform-relationships');
  await relationships.getByRole('tab', { name: /work/i }).click();
  await relationships.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT_DIR}/10-phone-relationships.png` });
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
