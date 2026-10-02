/**
 * Attachment Dynamics — authored copy integrity.
 *
 * Approved production copy must never be silently paraphrased, reordered, or
 * "tidied" by a future coding agent. This suite fingerprints every authored
 * module and compares the live registry against a stored snapshot, reporting the
 * KIND of change it found (wording vs arrangement vs structure).
 *
 * ---------------------------------------------------------------------------
 * HOW TO ADD A NEW AUTHORED MODULE (normal case)
 * ---------------------------------------------------------------------------
 * 1. Paste the approved copy into `src/data/attachment/contentModules.ts` and
 *    add the module to the registry exactly like the existing ones.
 * 2. Run this suite. It will fail with
 *    "module(s) present in the registry but absent from the snapshot: <id>".
 * 3. Snapshot the new module ONLY after the copy is approved. Regeneration is a
 *    deliberate two-step action: set the environment variable below to the exact
 *    confirmation string. There is no shortcut and no default:
 *
 *      ATTACHMENT_COPY_INTEGRITY_UPDATE=reviewed-copy-approved \
 *        npx tsx tests/attachment-copy-integrity.ts
 *
 *    The same command (and only that command) re-approves an EXISTING snapshot
 *    after approved copy edits — e.g. moving an approved subsection between
 *    modules. It prints what it changed (`+ added`, `- removed`, `~ <id>: wording
 *    changed / copy moved or reordered / structure changed`) so the approval is
 *    reviewable rather than blind.
 *
 * 4. Commit/review the snapshot diff alongside the copy change. Never regenerate
 *    to "make the test pass" after rewording copy: that silently rewrites the
 *    contract. If copy changed, the change must be approved first.
 *
 * Nobody can skip this in normal validation: `npm run build` runs
 * `npm run verify:attachment-copy` through a `prebuild` script, and that script
 * never sets the confirmation token, so the build fails on drift but can never
 * rewrite the snapshot.
 * ---------------------------------------------------------------------------
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ATTACHMENT_AUTHORED_MODULES } from '../src/data/attachment';
import type { AttachmentContentModule } from '../src/types/attachment';
import {
  ATTACHMENT_COPY_INTEGRITY_ALGORITHM,
  ATTACHMENT_COPY_INTEGRITY_VERSION,
  checkAttachmentCopyIntegrity,
  computeAttachmentCopyIntegrity,
  normalizeAuthoredCopy,
  serializeAttachmentCopyIntegrity,
  type AttachmentCopyIntegrityEntry,
  type AttachmentCopyIntegritySnapshot,
} from '../src/lib/attachment/authoredCopyIntegrity';

const SNAPSHOT_PATH = 'tests/fixtures/attachment-authored-copy.integrity.json';
const UPDATE_ENV = 'ATTACHMENT_COPY_INTEGRITY_UPDATE';
const UPDATE_CONFIRMATION = 'reviewed-copy-approved';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** Human-readable list of what an approved regeneration is about to change. */
function describeSnapshotDelta(
  previous: AttachmentCopyIntegritySnapshot,
  next: AttachmentCopyIntegritySnapshot,
): string[] {
  const before = new Map(previous.modules.map((entry) => [entry.id, entry]));
  const after = new Map(next.modules.map((entry) => [entry.id, entry]));
  const lines: string[] = [];
  for (const id of after.keys()) if (!before.has(id)) lines.push(`+ added module: ${id}`);
  for (const id of before.keys()) if (!after.has(id)) lines.push(`- removed module: ${id}`);
  for (const [id, entry] of after) {
    const old = before.get(id);
    if (!old) continue;
    if (old.copySetHash !== entry.copySetHash) lines.push(`~ ${id}: wording changed`);
    else if (old.wordingHash !== entry.wordingHash) lines.push(`~ ${id}: copy moved or reordered`);
    else if (old.structureHash !== entry.structureHash) lines.push(`~ ${id}: structure changed (titles/framing/counts)`);
  }
  if (previous.registryHash !== next.registryHash) lines.push('~ registry order/ids changed');
  return lines.length > 0 ? lines : ['(no fingerprint changed)'];
}

/** Deep, mutable clone of the registry so tests never touch live data. */
const cloneModules = (): AttachmentContentModule[] =>
  JSON.parse(JSON.stringify(ATTACHMENT_AUTHORED_MODULES)) as AttachmentContentModule[];

const byId = (modules: AttachmentContentModule[], id: string): AttachmentContentModule => {
  const found = modules.find((module) => module.id === id);
  if (!found) throw new Error(`fixture module '${id}' not found`);
  return found;
};

const live = computeAttachmentCopyIntegrity(ATTACHMENT_AUTHORED_MODULES);

console.log('--- Attachment Dynamics Copy Integrity ---\n');

// Deterministic output (guards against unstable key ordering / hashing)
{
  const again = computeAttachmentCopyIntegrity(ATTACHMENT_AUTHORED_MODULES);
  assert(
    serializeAttachmentCopyIntegrity(live) === serializeAttachmentCopyIntegrity(again),
    'the integrity snapshot is deterministic across runs',
  );
  assert(ATTACHMENT_COPY_INTEGRITY_VERSION > 0 && ATTACHMENT_COPY_INTEGRITY_ALGORITHM.trim().length > 0, 'the integrity contract is versioned and names its algorithm');
  assert(live.moduleCount === ATTACHMENT_AUTHORED_MODULES.length, `every authored module participates (${live.moduleCount})`);
  assert(live.moduleCount === 26, 'the two final educational modules bring production authored copy to twenty-six');
  assert(live.modules.some((module) => module.id === 'results-comparison') && live.modules.some((module) => module.id === 'journey-across-time'), 'Results & Comparison and Journey Across Time are protected by copy integrity');
  assert(
    ATTACHMENT_AUTHORED_MODULES.every((module) => live.modules.some((entry) => entry.id === module.id)),
    'no authored module is skipped by the fingerprint',
  );
}

// Normalisation is typographic only
{
  assert(normalizeAuthoredCopy('  Hello   world\u00a0\n') === 'Hello world', 'whitespace and non-breaking spaces normalise away');
  assert(normalizeAuthoredCopy('a\u2019b \u2014 c\u2026') === "a'b - c...", 'smart quotes, dashes and ellipsis normalise to ASCII');
  assert(normalizeAuthoredCopy("a'b") === normalizeAuthoredCopy('a\u2019b'), 'straight and curly apostrophes hash identically');
  assert(normalizeAuthoredCopy('One two') !== normalizeAuthoredCopy('One three'), 'normalisation still distinguishes real wording');
}

// Regeneration is an explicit, two-step, never-automatic action
const snapshotExists = existsSync(join(process.cwd(), SNAPSHOT_PATH));
const updating = process.env[UPDATE_ENV] === UPDATE_CONFIRMATION;

if (updating) {
  const previous = snapshotExists ? (JSON.parse(read(SNAPSHOT_PATH)) as AttachmentCopyIntegritySnapshot) : undefined;
  mkdirSync(dirname(join(process.cwd(), SNAPSHOT_PATH)), { recursive: true });
  writeFileSync(join(process.cwd(), SNAPSHOT_PATH), serializeAttachmentCopyIntegrity(live), 'utf8');
  const before = previous ? describeSnapshotDelta(previous, live) : ['(no previous snapshot — first generation)'];
  console.log(`  ok  - rewrote the integrity snapshot for ${live.moduleCount} modules in ${SNAPSHOT_PATH}`);
  for (const line of before) console.log(`        ${line}`);
  console.log('\nWROTE SNAPSHOT — review the diff before committing it.');
  process.exit(0);
}

assert(snapshotExists, `the integrity snapshot exists at ${SNAPSHOT_PATH} — generate it with ${UPDATE_ENV}=${UPDATE_CONFIRMATION}`);
if (!snapshotExists) {
  console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
  process.exit(1);
}

const snapshot = JSON.parse(read(SNAPSHOT_PATH)) as AttachmentCopyIntegritySnapshot;

// The live registry matches the stored snapshot
{
  const result = checkAttachmentCopyIntegrity(ATTACHMENT_AUTHORED_MODULES, snapshot);
  assert(result.ok, `every authored module matches its stored fingerprint${result.ok ? '' : `: ${result.issues.join('; ')}`}`);
  assert(snapshot.moduleCount === ATTACHMENT_AUTHORED_MODULES.length, `the snapshot covers all ${ATTACHMENT_AUTHORED_MODULES.length} authored modules`);
  const snapshotIds = snapshot.modules.map((entry) => entry.id).sort();
  const liveIds = ATTACHMENT_AUTHORED_MODULES.map((module) => module.id).sort();
  assert(JSON.stringify(snapshotIds) === JSON.stringify(liveIds), 'the snapshot covers exactly the authored module ids');
}

// Substantive copy mutation FAILS
{
  const mutated = cloneModules();
  const target = byId(mutated, 'overview');
  target.body = [...(target.body ?? [])];
  target.body[0] = target.body[0].replace('not simply a personality type', 'not really a personality type');
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(!result.ok, 'rewording a body paragraph fails integrity');
  assert(result.issues.some((issue) => issue.startsWith('overview:') && /wording changed/.test(issue)), 'the failure names the module and reports a wording change');
}

// Subsection title + framing edits FAIL
{
  const mutated = cloneModules();
  const target = byId(mutated, 'relationships');
  target.subsections![0].title = target.subsections![0].title.replace('Patterns can amplify each other', 'Patterns amplify each other');
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(!result.ok, 'editing a subsection title fails integrity');
  assert(result.issues.some((issue) => /structure changed|wording changed/.test(issue)), 'the failure reports the structural/wording change');
}

// Reflection-prompt edits FAIL
{
  const mutated = cloneModules();
  const target = byId(mutated, 'repair-and-reconnection');
  target.reflectionPrompts = [...(target.reflectionPrompts ?? [])];
  target.reflectionPrompts[0] = `${target.reflectionPrompts[0]} Please elaborate.`;
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(!result.ok, 'editing a reflection prompt fails integrity');
}

// Moving copy WITHOUT rewording is reported separately from a wording change
{
  const mutated = cloneModules();
  const target = byId(mutated, 'space-and-independence');
  target.body = [...(target.body ?? [])];
  const [first, second] = [target.body[2], target.body[3]];
  target.body[2] = second;
  target.body[3] = first;
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(!result.ok, 'reordering paragraphs fails integrity');
  assert(
    result.issues.some((issue) => /moved or reordered without a wording change/.test(issue)),
    'reordering is reported as a movement, not as a wording change',
  );
}

// Removing a module FAILS
{
  const mutated = cloneModules().filter((module) => module.id !== 'conflict');
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(!result.ok && result.issues.some((issue) => /no longer authored/.test(issue)), 'removing an authored module fails integrity');
}

// Adding an unauthored-to-snapshot module FAILS
{
  const mutated = cloneModules();
  const extra = JSON.parse(JSON.stringify(byId(mutated, 'overview'))) as AttachmentContentModule;
  (extra as { id: string }).id = 'totally-new-module';
  mutated.push(extra);
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(!result.ok && result.issues.some((issue) => /absent from the snapshot/.test(issue)), 'a new authored module must be snapshotted deliberately');
}

// Typographic + whitespace-only changes PASS (no false positives)
{
  const mutated = cloneModules();
  for (const module of mutated) {
    module.body = (module.body ?? []).map((paragraph) => `  ${paragraph.replace(/\u2019/g, "'")}  `);
    for (const subsection of module.subsections ?? []) {
      subsection.paragraphs = subsection.paragraphs.map((paragraph) => paragraph.replace(/\u201c|\u201d/g, '"'));
    }
  }
  const result = checkAttachmentCopyIntegrity(mutated, snapshot);
  assert(result.ok, 're-escaping punctuation and whitespace does not trip integrity');
}

// New production-module fingerprints are present and all prior modules remain unchanged
{
  const after = new Map(snapshot.modules.map((entry) => [entry.id, entry]));
  const savedBaseline = JSON.parse(read('tests/fixtures/attachment-authored-copy.pre-final.json')) as AttachmentCopyIntegritySnapshot;
  const preserved = savedBaseline.modules;
  const sameCopy = (before: AttachmentCopyIntegritySnapshot['modules'][number], current: AttachmentCopyIntegrityEntry | undefined) =>
    Boolean(current && before.id === current.id && before.wordingHash === current.wordingHash && before.copySetHash === current.copySetHash && before.bodyCount === current.bodyCount && before.subsectionCount === current.subsectionCount && before.promptCount === current.promptCount);
  assert(preserved.length === 24 && preserved.every((entry) => sameCopy(entry, after.get(entry.id))), 'all twenty-four pre-existing authored module wording fingerprints remain unchanged');
}

// The update path requires an explicit confirmation token (no casual regeneration)
{
  const source = read('tests/attachment-copy-integrity.ts');
  assert(
    /process\.env\[UPDATE_ENV\]\s*===\s*UPDATE_CONFIRMATION/.test(source),
    'snapshot regeneration requires the explicit confirmation token',
  );
  assert(/reviewed-copy-approved/.test(source), 'the confirmation token is a deliberate, non-default value');
  const guardAt = source.indexOf('if (updating) {');
  const writeAt = source.indexOf('writeFileSync(join(process.cwd(), SNAPSHOT_PATH)');
  assert(guardAt >= 0 && writeAt > guardAt, 'the only snapshot write sits behind the confirmation-token guard');
  const afterWrite = source.slice(writeAt);
  assert(
    afterWrite.indexOf('process.exit(0)') < afterWrite.indexOf('const snapshot = JSON.parse'),
    'the write path reports and exits before the comparison path, so it can never be used implicitly',
  );
}

// Build-time wiring: normal validation cannot skip this suite
{
  const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
  const verify = pkg.scripts['verify:attachment-copy'] ?? '';
  assert(verify.includes('attachment-copy-integrity.ts'), 'package.json exposes a dedicated copy-integrity script');
  assert(/\btsx\b/.test(verify), 'the copy-integrity script runs through the project test runner');
  assert(
    (pkg.scripts.prebuild ?? '').includes('verify:attachment-copy'),
    'npm run build runs the copy-integrity check first, so authored-copy drift fails the build',
  );
  assert(!/ATTACHMENT_COPY_INTEGRITY_UPDATE/.test(pkg.scripts.prebuild ?? ''), 'the build never sets the approved-copy token, so it can never regenerate the snapshot');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
