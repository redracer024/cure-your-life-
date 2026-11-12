// Production-build screenshots for the reader / visibility audit.
//
// Drives the running production server (default http://localhost:3077) with
// real Chrome (H.264-capable) and writes one PNG per audited surface. The app
// is exercised through its normal interface — the same doors a reader uses —
// so a shot proves the path, not just the component.
//
//   node scripts/capture-ux-audit-shots.mjs [baseUrl] [outDir]
//
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:3077';
const outDir = process.argv[3] ?? 'docs/content-qa/audit-shots-2026-11-11';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });

async function freshPage(width = 1440, height = 900) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${base}/`);
  await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
  return page;
}

async function openDynamics(page) {
  const nav = page.getByRole('navigation', { name: 'Section navigation' });
  await nav.getByRole('button', { name: 'Explore' }).click();
  await nav.getByRole('button', { name: 'Pattern Dynamics' }).click();
}

async function openPattern(page, query, name) {
  await openDynamics(page);
  await page.getByRole('button', { name: /Browse all patterns/ }).first().click();
  await page.getByPlaceholder(/title, alias, family/i).fill(query);
  await page.getByRole('button', { name }).first().click();
  await page.getByRole('heading', { name }).first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(700);
}

async function openShelfBook(page, query, card) {
  const nav = page.getByRole('navigation', { name: 'Section navigation' });
  await nav.getByRole('button', { name: 'Explore' }).click();
  await nav.getByRole('button', { name: 'Handbook Library' }).click();
  await page.getByRole('heading', { name: 'Unusual field guides' }).waitFor({ timeout: 20_000 });
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill(query);
  await page.getByRole('button', { name: card }).first().click();
  await page.getByRole('radiogroup', { name: 'Handbook view' }).waitFor({ timeout: 20_000 });
  await page.waitForTimeout(800);
}

const shots = [];
async function shot(page, name, note) {
  const path = `${outDir}/${name}.png`;
  await page.screenshot({ path, fullPage: false });
  shots.push(`${name}.png — ${note}`);
  console.log(`wrote ${path}`);
}

// 1. A complete pattern page, in production, opened from Browse all.
{
  const page = await freshPage();
  await openPattern(page, 'Chronic Interrupter', /Chronic Interrupter/);
  await shot(page, '01-pattern-complete', 'Chronic Interrupter · Understand (Origins, Relationships, Pairings) in the production build');
  await page.getByRole('tab', { name: 'Satire' }).click();
  await page.waitForTimeout(500);
  await shot(page, '02-pattern-satire-tab', 'Chronic Interrupter · Satire tab with its guide card and status');
  await page.close();
}

// 2. A genuinely sparse page.
{
  const page = await freshPage();
  await openPattern(page, 'Oversharer', /Oversharer/);
  await shot(page, '03-pattern-sparse', 'The Oversharer — no Classic source, no guides, no prompts: the page states the gaps');
  await page.close();
}

// 3/4. Both handbook presentations, from the library shelf.
{
  const page = await freshPage();
  await openShelfBook(page, 'stonewaller', /the house with no door/i);
  await shot(page, '04-reader-book-desktop', 'Stonewaller satire · Book view (desktop default)');
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
  await page.waitForTimeout(600);
  await shot(page, '05-reader-book-chapter1-video', 'Book view · Chapter 1 with its verified R2 clip');
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  await page.waitForTimeout(1200);
  await shot(page, '06-reader-continuous', 'The same handbook · Continuous view, landed on the chapter carried from the book');
  await page.close();
}

// 5. Partial media: controller recovery, Chapter 7 (no clip uploaded).
{
  const page = await freshPage();
  await openShelfBook(page, 'permit', /your preference is not a permit/i);
  await page.getByRole('radio', { name: /Continuous view/ }).click();
  await page.waitForTimeout(900);
  const heading = page.getByRole('heading', { name: /^Chapter 7\b/ }).first();
  await heading.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await shot(page, '07-partial-media', 'Controller recovery · Chapter 7: text present, clip not uploaded — named specifically');
  await page.close();
}

// 6. Journal prompt popup.
{
  const page = await freshPage();
  await openPattern(page, 'Chronic Interrupter', /Chronic Interrupter/);
  await page.getByRole('button', { name: /^Write about this:/ }).first().click();
  await page.getByRole('dialog', { name: 'Journal entry' }).getByRole('textbox').fill('I finished their sentence before they found the word.');
  await page.waitForTimeout(300);
  await shot(page, '08-journal-popup', 'Journal prompt editor with a draft that survives close/reload');
  await page.close();
}

// 7. Phone: library reader continuous + footer.
{
  const page = await freshPage(390, 844);
  await openShelfBook(page, 'stonewaller', /the house with no door/i);
  await page.waitForTimeout(700);
  await shot(page, '09-phone-reader', 'Phone · Continuous view by default (no saved choice)');
  await page.evaluate(() => {
    const containers = [...document.querySelectorAll('*')].filter((n) => {
      const style = getComputedStyle(n);
      return (style.overflowY === 'auto' || style.overflowY === 'scroll') && n.scrollHeight > n.clientHeight + 40;
    });
    containers.sort((a, b) => b.scrollHeight - a.scrollHeight);
    if (containers[0]) containers[0].scrollTop = containers[0].scrollHeight;
  });
  await page.waitForTimeout(500);
  await shot(page, '10-phone-reader-footer', 'Phone · bottom of the reader: text and legal footer are not covered by fixed controls');
  await page.close();
}

await browser.close();
console.log(`\n${shots.length} screenshots in ${outDir}`);
for (const entry of shots) console.log(` - ${entry}`);
