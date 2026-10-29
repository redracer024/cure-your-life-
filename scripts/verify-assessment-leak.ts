// VERIFY-ASSESSMENT-LEAK — production bundle gate (§89, §58).
//
// Scans the FRESH production dist for anything that must never ship:
//   1. DEV fixture question banks (Pattern Profile / Relationship & Conflict)
//      — prompts, item ids, and bank versions
//   2. draft metadata of the mapped guide pair: unpublished guide ids, guide
//      titles, and manuscript prose from the Chronic Interrupter books
//
// It also runs a positive control: the Assessment Hub and the section-link
// metadata MUST be present, proving the scan looked at a real, current build
// instead of an empty or stale dist.
//
// Run AFTER `npm run build`. Exit 1 on any hit.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

let failures = 0;
let checks = 0;
function check(condition: unknown, message: string) {
  checks += 1;
  if (condition) {
    console.log(`  ok  - ${message}`);
    return;
  }
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const assetDir = join(process.cwd(), 'dist', 'assets');
if (!existsSync(assetDir)) {
  console.error('dist/assets not found — run `npm run build` before this scan.');
  process.exit(1);
}
const bundleFiles = readdirSync(assetDir).filter((name) => name.endsWith('.js') || name.endsWith('.css'));
const bundleText = bundleFiles.map((name) => readFileSync(join(assetDir, name), 'utf8')).join('\n');

console.log(`--- Assessment / guide leak scan over ${bundleFiles.length} dist assets ---\n`);

check(bundleFiles.length > 0, 'the production bundle exists to scan');
check(bundleText.length > 100_000, 'the scanned bundle has real content (not an empty build)');

console.log('\npositive controls — intended product surface IS bundled');
check(bundleText.includes('Find what fits'), 'the Assessment Hub surface is bundled');
check(bundleText.includes('Relationship & Conflict'), 'the Relationship & Conflict family card metadata is bundled (title only)');
check(/guide-section-links|chapter-5-hear-enough-to-check-your-prediction/.test(bundleText) || bundleText.includes('chapter-1-predict-the-ending'), 'section-link metadata (ids only) is bundled so the toggle can work');

console.log('\n1. DEV fixture question banks must never ship');
check(!bundleText.includes('DEV FIXTURE'), 'no fixture prompt marker in dist');
for (const id of ['fp-pp-01', 'fp-pp-04', 'fp-ctrl-02', 'fp-assert-02', 'rc-appease-01', 'rc-safety-01', 'rc-safety-02', 'rc-pursuit-02']) {
  check(!bundleText.includes(id), `fixture item id "${id}" absent`);
}
for (const version of ['pattern-profile-fixture-v0', 'relationship-conflict-fixture-v0']) {
  check(!bundleText.includes(version), `fixture bank version "${version}" absent`);
}
for (const fragment of [
  'raise my own bar before I let myself start',
  'I stay quiet because of how the reaction might land',
  'Rework it myself',
  'Development fixture — not editorial content.',
]) {
  check(!bundleText.includes(fragment), `fixture prompt text absent: "${fragment.slice(0, 40)}…"`);
}

console.log('\n2. the mapped draft pair ships as ids only — never titles or prose');
for (const id of ['brutal-chronic-interrupter-sentence-ends', 'recovery-chronic-interrupter-give-the-floor']) {
  check(!bundleText.includes(id), `draft guide id "${id}" absent`);
}
for (const title of ['I Know How Your Sentence Ends', 'Give the Floor Back']) {
  check(!bundleText.includes(title), `draft guide title "${title}" absent`);
}
for (const anchor of [
  'WHAT I WAS TRYING TO SAY',
  'stop borrowing mine',
  'He was discussing a chair',
  'I need help moving the box',
  'You have supplied the middle',
]) {
  check(!bundleText.includes(anchor), `manuscript prose absent: "${anchor}"`);
}

console.log('\n3. production surface rules hold in source');
const hub = readFileSync(join(process.cwd(), 'src', 'components', 'assessments', 'AssessmentHub.tsx'), 'utf8');
check(hub.includes('import.meta.env.DEV'), 'the fixture runner is reachable only behind a positive DEV guard');
check(hub.includes('Coming soon') && hub.includes('in development'), 'development families show a coming-soon state in production');
const registry = readFileSync(join(process.cwd(), 'src', 'lib', 'assessments', 'registry.ts'), 'utf8');
check(registry.includes('if (import.meta.env.DEV)') && !registry.includes('loadDevBank'), 'fixture loaders sit inside a positive import.meta.env.DEV branch with no loader lambda on definitions');
const runner = readFileSync(join(process.cwd(), 'src', 'components', 'assessments', 'AssessmentRunner.tsx'), 'utf8');
check(runner.includes('filterProductionQuestions(bank)'), 'production bank loading filters to published questions');
check(!runner.includes('DEV FIXTURE'), 'the runner itself contains no fixture copy');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) {
  console.error('PRODUCTION LEAK DETECTED — fix before shipping.');
  process.exit(1);
}
console.log('NO PRODUCTION LEAKS DETECTED');
process.exit(0);
