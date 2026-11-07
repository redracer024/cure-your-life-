/**
 * Promotion CLI regression: a manuscript whose guide is ALREADY wired into
 * the runtime catalog must still resolve.
 *
 * Exercises the REAL CLI (`scripts/promote-pattern-handbook.ts`) against
 * throwaway `--sources-root` / `--ledger-path` sandboxes while reading the
 * real runtime catalog, which already wires the seed guide
 * `brutal-self-abandoner` as published. Before the ledger-anchored fix, every
 * post-wiring transition failed with `No handbook source with guide id ...`
 * because the wired guide's own id/slug parsed as a duplicate.
 *
 * Run: `npx tsx tests/pattern-promotion-wired-source.ts` from the repo root.
 * Writes only inside a fresh os.tmpdir() sandbox; the real content-import
 * folder and ledger are never touched.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let failures = 0;
function assert(condition: unknown, message: string, detail = '') {
  if (condition) console.log('  ok  -', message);
  else {
    failures += 1;
    console.log('  FAIL -', message, detail ? `\n    ${detail.slice(0, 500)}` : '');
  }
}

const DISCLAIMER =
  'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.';
const GUIDE_ID = 'brutal-self-abandoner';
const GUIDE_SLUG = 'how-to-disappear-politely';
const SOURCE_FILE = 'probe.md';
const NOW = '2026-11-07T00:00:00.000Z';

function manuscript(): string {
  return `---\ncontentType: brutal-guide\nid: ${GUIDE_ID}\nslug: ${GUIDE_SLUG}\ntitle: Wired Source Regression Probe\npatternIds: self-abandoner, people-pleaser\nversion: seed-1\npublished: false\ncontentStatus: draft\nprovenance: draft-import\ndisclaimer: ${DISCLAIMER}\nsourceNote: Synthetic probe for the wired-source CLI regression test.\n---\n\n## The doctrine [epistemic:satirical-interpretation]\n\nRule one: your preferences are rude. Rule two: see rule one.\n\n## The cost, glorified [epistemic:satirical-interpretation]\n\nCongratulations: you are invisible and it shows.\n\n## A grounded note [epistemic:observed-behavior]\n\nWithdrawing shows up as cancelled plans and unanswered messages.\n`;
}

/** A needs-review ledger entry as registration would have recorded it BEFORE wiring (the real Echo situation). */
function needsReviewLedger(): string {
  return JSON.stringify(
    {
      version: 1,
      entries: [
        {
          guideId: GUIDE_ID,
          contentType: 'brutal-guide',
          sourceFile: SOURCE_FILE,
          stage: 'needs-review',
          promotedAt: NOW,
          history: [{ stage: 'needs-review', at: NOW, note: 'TEST-ONLY registration' }],
          review: { editorialPass: false, reviewKind: 'registration', reviewedBy: 'TEST-ONLY', reviewedAt: NOW },
          canonicalBacklink: { patternId: 'self-abandoner', guideId: GUIDE_ID, establishedAt: NOW },
        },
      ],
    },
    null,
    2,
  );
}

function cli(sourcesRoot: string, ledgerPath: string, args: string[]): { exit: number; output: string } {
  try {
    const output = execFileSync(
      process.execPath,
      ['node_modules/tsx/dist/cli.mjs', 'scripts/promote-pattern-handbook.ts', ...args, '--sources-root', sourcesRoot, '--ledger-path', ledgerPath],
      { cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return { exit: 0, output: String(output) };
  } catch (error) {
    const err = error as { status?: number; stdout?: unknown; stderr?: unknown };
    return { exit: err.status ?? 1, output: `${err.stdout ?? ''}${err.stderr ?? ''}` };
  }
}

console.log('1. wired guide resolves end to end through the real CLI');
{
  const sandbox = mkdtempSync(join(tmpdir(), 'wired-source-'));
  const ledgerPath = join(sandbox, 'editorial-status.json');
  try {
    writeFileSync(join(sandbox, SOURCE_FILE), manuscript());
    writeFileSync(ledgerPath, needsReviewLedger());
    const r2 = cli(sandbox, ledgerPath, [GUIDE_ID, '--to', 'approved', '--reviewer', 'TEST-ONLY', '--note', 'rehearsal']);
    assert(r2.exit === 0, 'needs-review -> approved records evidence with the guide already wired', r2.output);
    const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { entries: { guideId: string; sourceFile: string; review?: { contentFingerprint?: string } }[] };
    const entry = ledger.entries.find((e) => e.guideId === GUIDE_ID);
    assert(entry?.sourceFile === SOURCE_FILE, 'ledger anchors the resolved sourceFile', JSON.stringify(entry));
    assert(typeof entry?.review?.contentFingerprint === 'string', 'approval carries a content fingerprint', JSON.stringify(entry?.review));
    // The seed catalog wires this guide as published-but-draft-status, so a
    // real publication must refuse at the catalog-agreement stage — proving
    // resolution reached validation instead of losing the manuscript.
    const r3 = cli(sandbox, ledgerPath, [GUIDE_ID, '--to', 'published']);
    assert(r3.exit !== 0 && r3.output.includes('runtime catalog does not contain'), 'approved -> published refuses at catalog agreement (seed wiring is draft-status)', r3.output);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log('2. first registration colliding with a wired id is still refused');
{
  const sandbox = mkdtempSync(join(tmpdir(), 'wired-source-collision-'));
  const ledgerPath = join(sandbox, 'editorial-status.json');
  try {
    writeFileSync(join(sandbox, SOURCE_FILE), manuscript());
    const r = cli(sandbox, ledgerPath, [GUIDE_ID, '--to', 'needs-review', '--reviewer', 'TEST-ONLY']);
    assert(r.exit !== 0 && r.output.includes('duplicate-guide-id-in-catalog'), 'new manuscript colliding with a wired id is refused', r.output);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log('3. genuinely conflicting records are still rejected');
{
  const sandbox = mkdtempSync(join(tmpdir(), 'wired-source-conflict-'));
  const ledgerPath = join(sandbox, 'editorial-status.json');
  try {
    writeFileSync(join(sandbox, 'a-probe.md'), manuscript());
    writeFileSync(join(sandbox, 'b-probe.md'), manuscript());
    writeFileSync(ledgerPath, needsReviewLedger());
    const r = cli(sandbox, ledgerPath, [GUIDE_ID, '--to', 'approved', '--reviewer', 'TEST-ONLY']);
    assert(r.exit !== 0 && r.output.includes('Multiple source files claim'), 'two files claiming one id are refused', r.output);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log('4. publication keeps the approval stage in the ledger');
{
  const { nextLedgerStage } = await import('../src/lib/patterns/editorialPromotion.js');
  assert(nextLedgerStage('approved', 'published') === 'approved', 'approved -> published records approved (approval != publication)');
  assert(nextLedgerStage('draft', 'needs-review') === 'needs-review', 'draft -> needs-review advances');
  assert(nextLedgerStage('approved', 'needs-review') === 'needs-review', 'approved -> needs-review rollback advances');
  assert(nextLedgerStage('approved', 'archived') === 'archived', 'archived transition is unchanged');
}

if (failures > 0) {
  console.log(`\n${failures} FAILURE(S)`);
  process.exit(1);
}
console.log('\nwired-source CLI regression: all green');
