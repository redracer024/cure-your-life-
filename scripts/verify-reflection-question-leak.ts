// VERIFY-REFLECTION-QUESTION-LEAK — question-bank production gate (Part XLVII).
//
// Draft questions must never reach the runtime. Two mechanisms enforce that,
// and this gate pins both against a FRESH dist:
//
//   1. STRUCTURAL — the only production accessor
//      (src/lib/questions/registry.ts) statically holds published/approved
//      questions and nothing else; the writer-decision wording lives in
//      content-import/reflection-questions/editorial-review-manifest.json.
//   2. BUNDLE — that content-import artifact is never bundled, and the
//      published question surface IS bundled (positive control, proving the
//      scan looked at a real build).
//
// A word-for-word scan of manifest sentences against the bundle is deliberately
// NOT used: imported editorial wording legitimately becomes the shipped
// canonical copy, so such a scan reports the import working as a "leak". The
// narrow, true invariant is the one below.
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
const manifestPath = join(process.cwd(), 'content-import', 'reflection-questions', 'editorial-review-manifest.json');
const registryPath = join(process.cwd(), 'src', 'lib', 'questions', 'registry.ts');

if (!existsSync(assetDir)) {
  console.error('dist/assets not found — run `npm run build` before this scan.');
  process.exit(1);
}
if (!existsSync(manifestPath)) {
  console.error('editorial-review-manifest.json not found — regenerate it with `npx tsx tmp-question-inventory.ts`.');
  process.exit(1);
}

const bundleFiles = readdirSync(assetDir).filter((name) => name.endsWith('.js') || name.endsWith('.css'));
const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();
const bundleText = normalize(bundleFiles.map((name) => readFileSync(join(assetDir, name), 'utf8')).join('\n'));

console.log(`--- Reflection question leak scan over ${bundleFiles.length} dist assets ---\n`);

check(bundleFiles.length > 0, 'the production bundle exists to scan');
check(bundleText.length > 100_000, 'the scanned bundle has real content (not an empty build)');

console.log('\npositive control — the PUBLISHED question surface IS bundled');
check(
  bundleText.includes(normalize("When somebody asks what you want, do you sometimes say 'whatever'")),
  'a published registry question ships (the scan sees the real registry)',
);
check(bundleText.includes('jaw / face'), 'the published QuickBodyCheck chip set ships');

console.log('\n1. the writer handoff never ships');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { entries?: unknown[] };
const entryCount = Array.isArray(manifest.entries) ? manifest.entries.length : 0;
check(entryCount > 0, `the manifest carries writer-decision entries (${entryCount})`);
check(!existsSync(join(process.cwd(), 'dist', 'reflection-questions')), 'the manifest directory is absent from dist');
check(!bundleText.includes('editorial-review-manifest'), 'no bundle asset references the manifest');
check(!bundleText.includes('content-import/reflection-questions'), 'no bundle asset references the manifest path');
check(!/draft\/published=false|needs-review\/published=false/.test(bundleText), 'no manifest status breadcrumbs ship');

console.log('\n2. the runtime accessor holds only published/approved questions');
const registry = readFileSync(registryPath, 'utf8');
check(!/status:\s*'draft'/.test(registry), 'the registry declares no draft question');
check(!/status:\s*'needs-review'/.test(registry), 'the registry declares no needs-review question');
check(!/status:\s*'archived'/.test(registry), 'the registry declares no archived question');
check(
  (registry.match(/status:\s*'published'/g) ?? []).length >= 1,
  'the registry declares published questions',
);
check(
  !/from\s+['"][^'"]*editorial-review-manifest/.test(registry),
  'the registry never imports the manifest',
);
check(
  !bundleText.includes('includeUnpublished: true'),
  'no bundle call site includes unpublished questions',
);

console.log(`\n${checks} checks, ${failures} failures`);
console.log(failures === 0 ? 'NO REFLECTION QUESTION LEAKS DETECTED' : 'LEAK GATE FAILED');
process.exit(failures === 0 ? 0 : 1);
