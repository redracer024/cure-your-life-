// CONTENT QA INVENTORY (2026-11-06 audit).
//
// Reconciles the four places editorial content actually lives:
//   1. the canonical pattern catalog (seed + expansion drafts)
//   2. the shipped seed guides in src/lib/patterns/seed/guides.ts
//   3. the imported handbooks in content-import/pattern-handbooks/*.md
//   4. the editorial ledger, which is the only record of review state
//
// Writes docs/content-qa/inventory-2026-11-06.{md,csv}. Read-only: it never
// promotes, rewrites or publishes anything.
//
// Run: npx tsx scripts/content-qa-inventory.ts

import * as fs from 'node:fs';
import * as path from 'node:path';

import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { SEED_BRUTAL_GUIDES, SEED_RECOVERY_GUIDES } from '../src/lib/patterns/seed/guides';
import { parseEditorialStatusLedger, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import { HANDBOOK_IMPORT_DIR } from '../content-import/pattern-library/handbookSourceDiscovery';

const OUT_DIR = 'docs/content-qa';
const TODAY = '2026-11-06';

// ---------------------------------------------------------------------------
// Verdicts — exactly one per record, so a filter in the CSV is honest:
//   already published      live in the product today
//   ready to publish       content is publication-grade; only release remains
//   needs fixes            a named, specific defect in the record or its pair
//   needs editorial review no substantive editorial pass has happened yet
// ---------------------------------------------------------------------------

/** Approved in the ledger, copy needs no edit before release. */
const READY: ReadonlySet<string> = new Set([
  'brutal-martyr-ledger',
  'brutal-chronic-liar-echo',
  'recovery-chronic-liar-echo',
]);

/** Approved in the ledger but with a defect that must be fixed first. */
const HANDBOOK_FIXES = new Map<string, string>([
  [
    'brutal-people-pleaser-waffles',
    'approval provenance: the approved stage was restored by the Genre 2 closeout script after a batch rollback, not by a recorded review pass',
  ],
  [
    'recovery-people-pleaser-waffles',
    "no coercion distinction: coercion, consent, abuse and unsafe contexts are never named ('crisis' appears only in the joke at line 332), so compliance is only ever framed as a self-management problem",
  ],
]);

/** Canonical pattern records with a record-level defect. */
const PATTERN_FIXES = new Map<string, string>([
  [
    'chronic-procrastinator',
    "dangling cross-reference: distinctions name 'Screen Addict', which is not a canonical pattern",
  ],
  [
    'avoider',
    "record contradicts itself: published: true sits two lines under sourceNote '…pending editorial review'",
  ],
  [
    'martyr',
    'companion incomplete: brutal guide approved, recovery counterpart still needs review',
  ],
  [
    'chronic-liar',
    'release wiring: both guides approved, but the pattern record is still unpromoted',
  ],
  [
    'people-pleaser',
    'release wiring: both guides approved, but the pattern record is still unpromoted',
  ],
]);

// ---------------------------------------------------------------------------

const read = (file: string): string => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

function parseFrontmatter(text: string): Record<string, string> {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  const meta: Record<string, string> = {};
  if (!match) return meta;
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    meta[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return meta;
}

const SAFETY =
  /\b(safety|unsafe|abuse|abusive|coerc\w*|violence|violent|stalking|retaliation|crisis|emergency|helpline|safeguard\w*|consent)\b/i;
const CLINICAL_BOUNDARY = /not medical guidance|not a diagnosis|not a description of you/i;

interface HandbookRow {
  file: string;
  id: string;
  slug: string;
  title: string;
  contentType: string;
  published: boolean;
  contentStatus: string;
  patternIds: string[];
  lines: number;
  sections: number;
  hasSafetyLanguage: boolean;
  hasClinicalBoundary: boolean;
}

const ledgerResult = parseEditorialStatusLedger(read(EDITORIAL_STATUS_FILE));
if (ledgerResult.status !== 'ok') {
  throw new Error(`${EDITORIAL_STATUS_FILE} is invalid: ${ledgerResult.errors.join('; ')}`);
}
const ledger = new Map(ledgerResult.ledger.entries.map((entry) => [entry.guideId, entry]));

const handbooks: HandbookRow[] = fs
  .readdirSync(path.join(process.cwd(), HANDBOOK_IMPORT_DIR))
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const filePath = path.join(HANDBOOK_IMPORT_DIR, file);
    const text = read(filePath);
    const meta = parseFrontmatter(text);
    const body = text.replace(/^---\n[\s\S]*?\n---/, '');
    return {
      file: filePath,
      id: meta.id ?? '',
      slug: meta.slug ?? '',
      title: meta.title ?? '',
      contentType: meta.contentType ?? '',
      published: meta.published === 'true',
      contentStatus: meta.contentStatus ?? '',
      patternIds: (meta.patternIds ?? '').split(',').map((value) => value.trim()).filter(Boolean),
      lines: text.split('\n').length,
      sections: (body.match(/^##+ /gm) ?? []).length,
      hasSafetyLanguage: SAFETY.test(body),
      hasClinicalBoundary: CLINICAL_BOUNDARY.test(body),
    };
  })
  .filter((row) => row.id.length > 0);

const handbooksByPattern = new Map<string, HandbookRow[]>();
for (const row of handbooks) {
  for (const patternId of row.patternIds) {
    handbooksByPattern.set(patternId, [...(handbooksByPattern.get(patternId) ?? []), row]);
  }
}

const approvedIds = new Set(
  [...ledger.values()].filter((entry) => entry.stage === 'approved').map((entry) => entry.guideId),
);
const clearedIds = new Set([...READY, ...approvedIds]);

// --- verdicts -------------------------------------------------------------

interface Row {
  id: string;
  kind: string;
  title: string;
  slug: string;
  source: string;
  ledgerStage: string;
  size: string;
  verdict: string;
  finding: string;
}

function handbookVerdict(row: HandbookRow): [string, string] {
  const fix = HANDBOOK_FIXES.get(row.id);
  if (fix) return ['needs fixes', fix];
  if (READY.has(row.id)) {
    const patternId = row.patternIds[0] ?? 'unknown';
    return [
      'ready to publish',
      `copy cleared; release blocked only by the unpublished '${patternId}' pattern record and the missing published-guide wiring`,
    ];
  }
  const findings: string[] = [];
  if (row.contentType === 'recovery-guide' && !row.hasSafetyLanguage) {
    findings.push('no safety/escalation language anywhere in the recovery arc');
  }
  // Brutal guides have their satire disclaimer enforced at import time; the
  // recovery register has no equivalent required boundary sentence.
  if (row.contentType === 'recovery-guide' && !row.hasClinicalBoundary) {
    findings.push('no clinical-boundary sentence (only 4 of 74 recovery guides carry one)');
  }
  findings.push('no substantive human pass — the ledger note reads "imported as needs-review"');
  return ['needs editorial review', findings.join('; ')];
}

function patternVerdict(pattern: (typeof PATTERN_DYNAMICS_CATALOG.patterns)[number]): [string, string] {
  const guides = handbooksByPattern.get(pattern.id) ?? [];
  if (pattern.published) {
    const findings = [
      `live record still carries status '${pattern.status}'` +
        (pattern.editorialReviewRequired ? ' + editorialReviewRequired: true' : ''),
    ];
    const own = PATTERN_FIXES.get(pattern.id);
    if (own) findings.push(own);
    if (!guides.some((guide) => clearedIds.has(guide.id))) findings.push('no editorial-cleared handbook');
    return ['already published', findings.join('; ')];
  }
  const fix = PATTERN_FIXES.get(pattern.id);
  if (fix) return ['needs fixes', fix];
  if (guides.length === 0) return ['needs fixes', 'no handbook exists for this pattern'];
  return [
    'needs editorial review',
    `record is '${pattern.status}' and all ${guides.length} handbook(s) are unreviewed`,
  ];
}

const rows: Row[] = [];

for (const pattern of PATTERN_DYNAMICS_CATALOG.patterns) {
  const [verdict, finding] = patternVerdict(pattern);
  rows.push({
    id: pattern.id,
    kind: 'pattern',
    title: pattern.title,
    slug: pattern.slug,
    source: 'src/lib/patterns/seed/{catalog,expansion}.ts',
    ledgerStage: pattern.published ? 'published' : pattern.status,
    size: `${pattern.families.length} families`,
    verdict,
    finding,
  });
}

const seedGuides = [
  ...SEED_BRUTAL_GUIDES.map((guide) => ({ guide, contentType: 'brutal guide' })),
  ...SEED_RECOVERY_GUIDES.map((guide) => ({ guide, contentType: 'recovery guide' })),
];

for (const { guide, contentType } of seedGuides) {
  const entry = ledger.get(guide.id);
  rows.push({
    id: guide.id,
    kind: `seed ${contentType}`,
    title: guide.title,
    slug: guide.slug,
    source: 'src/lib/patterns/seed/guides.ts',
    ledgerStage: entry ? entry.stage : 'no ledger record',
    size: `${guide.sections.length} sections`,
    verdict: 'already published',
    finding:
      'architecture fixture (“These two pairs prove the pairing architecture”): shipped with status ' +
      `'${guide.contentStatus ?? 'unset'}', editorialReviewRequired: ${guide.editorialReviewRequired === true}, ` +
      'and no editorial ledger record at all',
  });
}

for (const handbook of handbooks) {
  const [verdict, finding] = handbookVerdict(handbook);
  const entry = ledger.get(handbook.id);
  rows.push({
    id: handbook.id,
    kind: handbook.contentType === 'brutal-guide' ? 'brutal guide' : 'recovery guide',
    title: handbook.title,
    slug: handbook.slug,
    source: handbook.file,
    ledgerStage: entry ? entry.stage : 'no ledger record',
    size: `${handbook.lines} lines · ${handbook.sections} sections`,
    verdict,
    finding,
  });
}

// --- output ---------------------------------------------------------------

const VERDICT_ORDER = ['already published', 'ready to publish', 'needs fixes', 'needs editorial review'];
const sorted = [...rows].sort(
  (a, b) =>
    VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) ||
    a.kind.localeCompare(b.kind) ||
    a.id.localeCompare(b.id),
);
const tally = (list: Row[]): Record<string, number> =>
  list.reduce<Record<string, number>>((acc, row) => ({ ...acc, [row.verdict]: (acc[row.verdict] ?? 0) + 1 }), {});

const escapeCell = (value: string): string => value.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const byKind = [...new Set(rows.map((row) => row.kind))];

const md: string[] = [
  '# Content inventory — every pattern and handbook record',
  '',
  `Generated by \`scripts/content-qa-inventory.ts\` on ${TODAY}. Do not hand-edit: change the source data or the script's override maps and re-run.`,
  '',
  `${rows.length} records — ${VERDICT_ORDER.map((verdict) => `${tally(rows)[verdict] ?? 0} ${verdict}`).join(' · ')}.`,
  '',
  '| kind | records | verdict split |',
  '| --- | --: | --- |',
  ...byKind.map((kind) => {
    const list = rows.filter((row) => row.kind === kind);
    const split = tally(list);
    return `| ${kind} | ${list.length} | ${Object.entries(split)
      .map(([verdict, count]) => `${count} ${verdict}`)
      .join(', ')} |`;
  }),
  '',
  '| # | id | kind | ledger stage | size | verdict | finding |',
  '| --: | --- | --- | --- | --- | --- | --- |',
  ...sorted.map(
    (row, index) =>
      `| ${index + 1} | \`${row.id}\` | ${row.kind} | ${row.ledgerStage} | ${row.size} | **${row.verdict}** | ${escapeCell(row.finding)} |`,
  ),
];

fs.mkdirSync(path.join(process.cwd(), OUT_DIR), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), OUT_DIR, `inventory-${TODAY}.md`), md.join('\n') + '\n');

const csv = [
  ['id', 'kind', 'title', 'slug', 'source', 'ledger_stage', 'size', 'verdict', 'finding'].join(','),
  ...sorted.map((row) =>
    [row.id, row.kind, row.title, row.slug, row.source, row.ledgerStage, row.size, row.verdict, row.finding]
      .map((cell) => `"${cell.replace(/"/g, '""')}"`)
      .join(','),
  ),
];
fs.writeFileSync(path.join(process.cwd(), OUT_DIR, `inventory-${TODAY}.csv`), csv.join('\n') + '\n');

console.log(`${rows.length} records`);
console.log('by verdict', tally(rows));
for (const verdict of VERDICT_ORDER) {
  console.log(`\n${verdict}:`);
  for (const row of sorted.filter((entry) => entry.verdict === verdict)) console.log(`  ${row.id} — ${row.kind}`);
}
