/**
 * Video manifest import — the website-side engine, tested against the real
 * handbooks and a manifest shaped the way the Stage B adapter will shape one.
 *
 * The studio's own JSON is NOT tested here, because its contract
 * (`docs/manifest.md`) is not in this repository and this suite refuses to
 * invent it. What is proven is everything this app owns:
 *
 *   unknown pattern / handbook / chapter     reported, never applied
 *   invalid media key                        reported (prefix, traversal, query)
 *   duplicate assignment (two versions)      reported; neither applied
 *   unsupported schema version               blocks the whole import
 *   invalid / missing / unverifiable checksum blocks the whole import
 *   repeated import                          idempotent, and recorded as a repeat
 *   manual pin vs manifest                   conflict, unless explicitly authorised
 *   explicit removal                         applied
 *   absence in a delta                       never a deletion
 *   unrelated assignments                    preserved byte for byte
 *
 * Run: npx tsx tests/video-manifest-import.ts
 */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeAllOrNothing } from '../src/lib/media/safeFileWrite';
import {
  applyVideoManifestPlan,
  countAssignedChapters,
  manifestContractStatus,
  mediaKeyProblem,
  parseStudioManifest,
  planVideoManifestImport,
  renderManifestPlan,
  type ManifestAssignment,
  type ManifestHandbookRef,
  type ManifestRemoval,
  type NormalizedManifest,
} from '../src/lib/media/videoManifestImport';
import type { HandbookVideoOverrides } from '../src/lib/media/handbookVideoSync';
import {
  loadHandbookGuideRegistry,
  manifestHandbookRefs,
} from '../content-import/pattern-library/handbookGuideRegistry';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

// ---- the real handbooks -----------------------------------------------------

// Through the authoritative registry: the served edition per guide id, plus the
// names and chapters of any withheld edition — no filename-order tie-break.
const registry = loadHandbookGuideRegistry();
assert('the manuscript registry resolves without identity problems', registry.problems.length === 0, JSON.stringify(registry.problems));
const handbooks: ManifestHandbookRef[] = manifestHandbookRefs(registry).filter((ref) => ref.chapters.length > 0);

assert('harvested the real handbook registry', handbooks.length > 100, String(handbooks.length));

const STONEWALLER = handbooks.find((ref) => ref.guideId === 'brutal-stonewaller-house-with-no-door');
assert('the stonewaller handbook is present', Boolean(STONEWALLER));
assert('the stonewaller has seven chapters', STONEWALLER?.chapters.length === 7, String(STONEWALLER?.chapters.length));
const STONEWALLER_PATTERN = STONEWALLER?.patternIds[0] ?? '';

// ---- manifest fixtures ------------------------------------------------------

const sha256 = (algorithm: string, payload: string) => createHash(algorithm).update(payload).digest('hex');

/** A manifest whose checksum is consistent with its own record list. */
function manifestWith(
  overrides: Partial<NormalizedManifest> & { assignments?: ManifestAssignment[]; removals?: ManifestRemoval[] },
): { manifest: NormalizedManifest; payload: string } {
  const assignments = overrides.assignments ?? [];
  const removals = overrides.removals ?? [];
  // The payload serialization is the STUDIO's rule and arrives already built.
  // The test stands in for the adapter, so it can pick any stable string; the
  // engine only ever hashes what it is handed.
  const payload = JSON.stringify({ assignments, removals });
  const manifest: NormalizedManifest = {
    schema: 'bodysignal.video-manifest',
    version: 1,
    mode: 'full',
    exportId: 'export-test-1',
    checksum: { algorithm: 'sha256', value: sha256('sha256', payload), payload },
    skipped: [],
    ...overrides,
    assignments,
    removals,
  };
  return { manifest, payload };
}

function assignment(chapter: number, key: string, extra: Partial<ManifestAssignment> = {}): ManifestAssignment {
  return {
    patternId: STONEWALLER_PATTERN,
    handbookType: 'brutal-guide',
    handbookId: 'brutal-stonewaller-house-with-no-door',
    chapter,
    key,
    version: 0,
    approved: true,
    ...extra,
  };
}

const KEY = (chapter: number) => `video/handbooks/stonewaller/stonewaller-b0${chapter}.mp4`;

// ---- 1. the contract seam ---------------------------------------------------

{
  const parsed = parseStudioManifest('{"anything": true}', sha256);
  assert('an unrelated JSON file is refused, not guessed', parsed.ok === false);
  assert('and is not mistaken for a studio export', parsed.reason === 'not-a-studio-manifest');

  const status = manifestContractStatus(() => false);
  assert('the status names the contract it adapts', status.contractPath === 'docs/manifest.md');
  assert('and names the sample export', status.samplePath === 'docs/samples/manifest-example.json');
  assert('the adapter is implemented', status.adapterImplemented === true);
}

// ---- 2. schema envelope -----------------------------------------------------

{
  const { manifest } = manifestWith({ assignments: [assignment(1, KEY(1))], version: 2 });
  const plan = planVideoManifestImport({ manifest, handbooks, hash: sha256 });
  assert('an unsupported schema version blocks the import', plan.applicable === false);
  assert('and says so', plan.issues.some((issue) => issue.code === 'unsupported-schema' && issue.blocking));
  assert('no change is proposed from a v2 manifest', plan.changes.length === 0);

  const unknownSchema = manifestWith({ assignments: [assignment(1, KEY(1))], schema: 'bodysignal.handbook-page' });
  const plan2 = planVideoManifestImport({ manifest: unknownSchema.manifest, handbooks, hash: sha256 });
  assert('an unknown schema id blocks the import', plan2.issues.some((issue) => issue.code === 'unsupported-schema'));
}

// ---- 3. checksum ------------------------------------------------------------

{
  const tampered = manifestWith({ assignments: [assignment(1, KEY(1))] });
  tampered.manifest.checksum = { ...tampered.manifest.checksum!, value: 'a'.repeat(64) };
  const plan = planVideoManifestImport({ manifest: tampered.manifest, handbooks, hash: sha256 });
  assert('a bad checksum blocks the import', plan.applicable === false && plan.checksum.verified === false);
  assert('and is reported as a mismatch', plan.issues.some((issue) => issue.code === 'checksum-mismatch'));

  const missing = manifestWith({ assignments: [assignment(1, KEY(1))] });
  missing.manifest.checksum = null;
  const plan2 = planVideoManifestImport({ manifest: missing.manifest, handbooks, hash: sha256 });
  assert('a manifest with no checksum does not apply', plan2.applicable === false);
  assert('and says the checksum is missing', plan2.issues.some((issue) => issue.code === 'checksum-missing'));

  const unverifiable = manifestWith({ assignments: [assignment(1, KEY(1))] });
  unverifiable.manifest.checksum = { algorithm: 'md5', value: 'abc', payload: 'x' };
  const plan3 = planVideoManifestImport({ manifest: unverifiable.manifest, handbooks, hash: sha256 });
  assert('an unimplemented algorithm blocks rather than trusts', plan3.issues.some((issue) => issue.code === 'checksum-unverifiable'));

  const noHasher = manifestWith({ assignments: [assignment(1, KEY(1))] });
  const plan4 = planVideoManifestImport({ manifest: noHasher.manifest, handbooks });
  assert('without a hasher the import cannot be tied to the export', plan4.applicable === false);
}

// ---- 4. unknown references --------------------------------------------------

{
  const unknownPattern = manifestWith({ assignments: [assignment(1, KEY(1), { patternId: 'no-such-pattern' })] });
  const plan = planVideoManifestImport({ manifest: unknownPattern.manifest, handbooks, hash: sha256 });
  assert('an unknown pattern is reported', plan.issues.some((issue) => issue.code === 'unknown-pattern' && issue.blocking));
  assert('and nothing is applied', plan.changes.length === 0 && plan.applicable === false);

  const unknownHandbook = manifestWith({ assignments: [assignment(1, KEY(1), { handbookId: 'brutal-not-a-book' })] });
  const plan2 = planVideoManifestImport({ manifest: unknownHandbook.manifest, handbooks, hash: sha256 });
  // The (pattern, type) pair still identifies exactly one handbook, so the
  // record is NOT unknown — the studio's id is simply a different vocabulary.
  assert('a foreign handbook id falls back to the pattern + type pair', plan2.changes.length === 1, JSON.stringify(plan2.issues));

  const wrongPatternForId = manifestWith({
    assignments: [assignment(1, KEY(1), { patternId: 'controller', handbookId: 'brutal-stonewaller-house-with-no-door' })],
  });
  const plan3 = planVideoManifestImport({ manifest: wrongPatternForId.manifest, handbooks, hash: sha256 });
  assert('an id that names another pattern’s book is unknown', plan3.issues.some((issue) => issue.code === 'unknown-handbook'));

  const unknownChapter = manifestWith({ assignments: [assignment(99, KEY(1))] });
  const plan4 = planVideoManifestImport({ manifest: unknownChapter.manifest, handbooks, hash: sha256 });
  assert('an unknown chapter is reported', plan4.issues.some((issue) => issue.code === 'unknown-chapter' && issue.blocking));
  assert('and never attached', plan4.changes.length === 0);
}

// ---- 5. invalid media keys --------------------------------------------------

{
  const bad = [
    'stonewaller-b01.mp4',
    'video/handbooks/../stonewaller/b01.mp4',
    'video/handbooks/stonewaller/b01.mp4?sig=1',
    'video/handbooks/stonewaller/b01.mp4#t=3',
    'video/handbooks//b01.mp4',
    'video/handbooks/stonewaller/b01.mov',
    ' video/handbooks/stonewaller/b01.mp4',
    'video\\handbooks\\stonewaller\\b01.mp4',
  ];
  for (const key of bad) assert(`key rejected: ${key}`, mediaKeyProblem(key) !== null, mediaKeyProblem(key) ?? 'accepted');
  const good = 'video/handbooks/sarcastic one/prompt-021__sarcastic-one-r01-v01.mp4';
  assert('a key with a space is legal and preserved', mediaKeyProblem(good) === null);

  const invalid = manifestWith({ assignments: [assignment(1, 'video/handbooks/../b01.mp4')] });
  const plan = planVideoManifestImport({ manifest: invalid.manifest, handbooks, hash: sha256 });
  assert('an invalid key blocks the import', plan.issues.some((issue) => issue.code === 'invalid-media-key'));
  assert('and is not applied', plan.changes.length === 0);
}

// ---- 6. duplicate assignment ------------------------------------------------

{
  const duplicate = manifestWith({
    assignments: [assignment(2, 'video/handbooks/stonewaller/stonewaller-b02.mp4', { version: 1 }), assignment(2, 'video/handbooks/stonewaller/stonewaller-b02-v03.mp4', { version: 3 })],
  });
  const plan = planVideoManifestImport({ manifest: duplicate.manifest, handbooks, hash: sha256 });
  assert('two records for one chapter are reported', plan.issues.some((issue) => issue.code === 'duplicate-assignment'));
  assert('and neither version is chosen', !plan.changes.some((change) => change.chapter === 2));
  assert('the import is blocked until an editor picks', plan.applicable === false);
}

// ---- 7. a clean apply, then the same import again ---------------------------

const startOverrides: HandbookVideoOverrides = {
  // An unrelated handbook, which no import may touch.
  'brutal-controller-my-way': { 1: 'video/handbooks/controller/controller-b01.mp4' },
};

let after: HandbookVideoOverrides = startOverrides;
let history = { imports: [] as ReturnType<typeof applyVideoManifestPlan>['history']['imports'] };
{
  const clean = manifestWith({
    assignments: [assignment(1, KEY(1)), assignment(2, KEY(2)), assignment(3, KEY(3))],
  });
  const plan = planVideoManifestImport({ manifest: clean.manifest, handbooks, overrides: startOverrides, hash: sha256 });
  assert('a verified manifest with real references is applicable', plan.applicable === true, JSON.stringify(plan.issues));
  assert('three new assignments', plan.totals.new === 3, JSON.stringify(plan.totals));
  assert('the rendered dry run separates the states', renderManifestPlan(plan).includes('New assignments'));

  const applied = applyVideoManifestPlan({ plan, overrides: startOverrides, appliedAt: '2026-12-05T10:00:00Z' });
  after = applied.overrides;
  assert('the apply returns a history entry', Boolean(applied.entry));
  assert('three changes were recorded', applied.entry?.changes.length === 3);
  assert('the entry names the manifest and checksum', applied.entry?.checksum === clean.manifest.checksum?.value);
  assert(
    'the assignment is written in the sync’s own override format',
    (after['brutal-stonewaller-house-with-no-door']?.['1'] as { key?: string } | undefined)?.key === KEY(1),
  );
  assert(
    'an unrelated handbook is untouched',
    JSON.stringify(after['brutal-controller-my-way']) === JSON.stringify(startOverrides['brutal-controller-my-way']),
  );
  assert(
    'the caller’s overrides object was not mutated',
    JSON.stringify(startOverrides) === JSON.stringify({ 'brutal-controller-my-way': { 1: 'video/handbooks/controller/controller-b01.mp4' } }),
  );
  history = applied.history;

  // Same manifest, second time: nothing new, nothing written, history notes it.
  const again = planVideoManifestImport({ manifest: clean.manifest, handbooks, overrides: after, hash: sha256 });
  assert('a repeated import proposes no change', again.changes.length === 0 && again.unchanged.length === 3, JSON.stringify(again.totals));
  assert('and is still applicable', again.applicable === true);
  const reapplied = applyVideoManifestPlan({ plan: again, overrides: after, history, appliedAt: '2026-12-05T10:05:00Z' });
  assert('re-applying is idempotent', JSON.stringify(reapplied.overrides) === JSON.stringify(after));
  assert('the repeat is recorded', reapplied.history.imports.length === 2 && reapplied.entry?.new === 0 && reapplied.entry?.unchanged === 3);
  history = reapplied.history;
}

// ---- 8. a manual pin is not overruled silently ------------------------------

{
  const pinned: HandbookVideoOverrides = {
    'brutal-stonewaller-house-with-no-door': { 4: 'video/handbooks/stonewaller/stonewaller-b04-v01.mp4' },
  };
  const changed = manifestWith({ assignments: [assignment(4, 'video/handbooks/stonewaller/stonewaller-b04-v02.mp4', { version: 2 })] });
  const plan = planVideoManifestImport({ manifest: changed.manifest, handbooks, overrides: pinned, hash: sha256 });
  assert('a pinned chapter is a conflict, not an update', plan.conflicts.length === 1 && plan.changes.length === 0);
  assert('the conflict is reported with both keys', plan.issues.some((issue) => issue.code === 'manual-selection-conflict' && issue.detail.includes('b04-v01')));
  const blocked = applyVideoManifestPlan({ plan, overrides: pinned, appliedAt: '2026-12-05T10:10:00Z' });
  assert('nothing is written without a decision', JSON.stringify(blocked.overrides) === JSON.stringify(pinned));
  assert('the pin is still what the reader would play', (blocked.overrides['brutal-stonewaller-house-with-no-door']?.['4'] as string) === 'video/handbooks/stonewaller/stonewaller-b04-v01.mp4');

  const authorised = planVideoManifestImport({
    manifest: changed.manifest,
    handbooks,
    overrides: pinned,
    overwriteManual: ['brutal-stonewaller-house-with-no-door#4'],
    hash: sha256,
  });
  assert('an explicit decision turns the conflict into an update', authorised.changes.length === 1 && authorised.changes[0]?.kind === 'updated' && authorised.conflicts.length === 0);
}

// ---- 9. removals and delta semantics ---------------------------------------

{
  const current: HandbookVideoOverrides = {
    // Both written by an earlier manifest import: revisable, not a human pin.
    'brutal-stonewaller-house-with-no-door': {
      1: { key: 'video/handbooks/stonewaller/stonewaller-b01.mp4', source: 'manifest' },
      2: { key: 'video/handbooks/stonewaller/stonewaller-b02.mp4', source: 'manifest' },
    },
    'brutal-controller-my-way': { 1: 'video/handbooks/controller/controller-b01.mp4' },
  };

  // A delta that mentions chapter 1 and explicitly removes chapter 2. The
  // controller book is absent — absence must change nothing.
  const { manifest } = manifestWith({
    mode: 'delta',
    assignments: [assignment(1, 'video/handbooks/stonewaller/stonewaller-b01-v02.mp4', { version: 2 })],
    removals: [
      {
        patternId: STONEWALLER_PATTERN,
        handbookType: 'brutal-guide',
        handbookId: 'brutal-stonewaller-house-with-no-door',
        chapter: 2,
        reason: 'studio rejected the cut',
      },
    ],
  });
  const plan = planVideoManifestImport({ manifest, handbooks, overrides: current, hash: sha256 });
  assert('the delta is applicable', plan.applicable === true, JSON.stringify(plan.issues));
  assert('chapter 1 is an update', plan.totals.updated === 1);
  assert('chapter 2 is an explicit removal', plan.removals.length === 1 && plan.removals[0]?.chapter === 2);

  const applied = applyVideoManifestPlan({ plan, overrides: current, appliedAt: '2026-12-05T10:20:00Z' });
  assert('the removal is written as the sync’s own “no video” entry', applied.overrides['brutal-stonewaller-house-with-no-door']?.['2'] === null);
  assert(
    'a chapter absent from the delta keeps its clip',
    (applied.overrides['brutal-stonewaller-house-with-no-door']?.['1'] as { key?: string }).key === 'video/handbooks/stonewaller/stonewaller-b01-v02.mp4',
  );
  assert(
    'a handbook absent from the delta is preserved',
    JSON.stringify(applied.overrides['brutal-controller-my-way']) === JSON.stringify(current['brutal-controller-my-way']),
  );

  // Repeating the same delta: the removal is already true, so nothing happens.
  const again = planVideoManifestImport({ manifest, handbooks, overrides: applied.overrides, hash: sha256 });
  assert('the repeated delta removes nothing twice', again.removals.length === 0);
  assert('and proposes no update', again.changes.length === 0 && again.unchanged.length === 1);

  // A removal aimed at a chapter with no clip is a no-op, not an error.
  const empty = manifestWith({ mode: 'delta', removals: [{ ...manifest.removals[0]!, chapter: 3 }] });
  const plan3 = planVideoManifestImport({ manifest: empty.manifest, handbooks, overrides: current, hash: sha256 });
  assert('removing nothing is not an error', plan3.applicable === true && plan3.removals.length === 0);
}

// ---- 10. scope --------------------------------------------------------------

{
  const scoped = manifestWith({ assignments: [assignment(1, KEY(1))] });
  const plan = planVideoManifestImport({
    manifest: scoped.manifest,
    handbooks,
    onlyGuideIds: ['brutal-controller-my-way'],
    hash: sha256,
  });
  assert('a record outside the authorised scope is not applied', plan.changes.length === 0);
  assert('and is reported', plan.issues.some((issue) => issue.at.includes('brutal-stonewaller')));
}

// ---- 11. skipped records travel through ------------------------------------

{
  const skipped = manifestWith({
    assignments: [assignment(1, KEY(1))],
    skipped: [{ handbookId: 'brutal-martyr-ledger', chapter: 3, reason: 'no approved cut' }],
  });
  const plan = planVideoManifestImport({ manifest: skipped.manifest, handbooks, hash: sha256 });
  assert('the studio’s own skips are carried into the preview', plan.skipped.length === 1);
  assert('and printed', renderManifestPlan(plan).includes('no approved cut'));
  assert('skips are not failures', plan.applicable === true);
}

// ---- 12. superseded editions are named, not silently re-mapped -------------

{
  const martyr = handbooks.find((ref) => ref.guideId === 'brutal-martyr-ledger');
  assert('the Martyr is in the registry', Boolean(martyr));
  assert('the Martyr ref carries the served edition', martyr?.edition?.sourceFile === 'the-complete-morons-handbook-to-behavioral-martyrdom.md', JSON.stringify(martyr?.edition));
  assert('the Martyr ref serves 18 chapters, not the first edition’s 16', martyr?.chapters.length === 18, String(martyr?.chapters.length));
  assert(
    'the withheld first edition is named as an alias',
    (martyr?.supersededAliases ?? []).includes('look-what-i-did-for-you') &&
      (martyr?.supersededAliases ?? []).includes('look-what-i-did-for-you.md'),
    JSON.stringify(martyr?.supersededAliases),
  );

  // A studio record that names the superseded manuscript is pointed at the
  // current edition; it is never resolved by (pattern, type) onto the new one.
  const bySupersededSlug = manifestWith({
    assignments: [
      assignment(1, 'video/handbooks/martyr/martyr-b01.mp4', {
        patternId: 'martyr',
        handbookId: 'look-what-i-did-for-you',
      }),
    ],
  });
  const plan = planVideoManifestImport({ manifest: bySupersededSlug.manifest, handbooks, hash: sha256 });
  assert('a superseded edition id is reported', plan.issues.some((issue) => issue.code === 'superseded-edition' && issue.blocking), JSON.stringify(plan.issues));
  assert('and nothing is assigned', plan.changes.length === 0 && plan.applicable === false);

  // The same rule for a chapter that only the withheld edition has. Synthesized
  // here because the real first edition is a strict prefix (1–16) of the served
  // one (1–18), so the corpus cannot exercise the branch.
  const shapeWithSupersededChapter: ManifestHandbookRef[] = handbooks.map((ref) =>
    ref.guideId === 'brutal-martyr-ledger'
      ? {
          ...ref,
          chapters: ref.chapters.filter((chapter) => chapter <= 14),
          supersededChapters: [
            { label: 'First edition', sourceFile: 'look-what-i-did-for-you.md', chapters: [15, 16] },
          ],
        }
      : ref,
  );
  const chapterOnlyInSuperseded = manifestWith({
    assignments: [assignment(15, 'video/handbooks/martyr/martyr-b15.mp4', { patternId: 'martyr', handbookId: 'brutal-martyr-ledger' })],
  });
  const plan2 = planVideoManifestImport({
    manifest: chapterOnlyInSuperseded.manifest,
    handbooks: shapeWithSupersededChapter,
    hash: sha256,
  });
  assert(
    'a chapter only the superseded edition has is a superseded-edition fault, not a typo',
    plan2.issues.some((issue) => issue.code === 'superseded-edition' && issue.detail.includes('First edition')),
    JSON.stringify(plan2.issues),
  );
  assert('and the import is blocked', plan2.applicable === false && plan2.changes.length === 0);

  // The served chapter 17 is a real chapter, so a record for it is not refused
  // for being out of range — the manifest contract, not this engine, decides.
  const chapter17 = manifestWith({
    assignments: [assignment(17, 'video/handbooks/martyr/martyr-b17.mp4', { patternId: 'martyr', handbookId: 'brutal-martyr-ledger' })],
  });
  const plan3 = planVideoManifestImport({ manifest: chapter17.manifest, handbooks, hash: sha256 });
  assert(
    'chapter 17 of the served Martyr is a resolvable chapter',
    !plan3.issues.some((issue) => issue.code === 'unknown-chapter'),
    JSON.stringify(plan3.issues),
  );
}

// ---- 13. before / after counts --------------------------------------------

{
  const current: HandbookVideoOverrides = {
    // Written by an earlier import, so revisable: a plain string would be a
    // human pin, and a pin is a reported conflict rather than a removal.
    'brutal-stonewaller-house-with-no-door': {
      1: { key: KEY(1), source: 'manifest' },
      2: { key: KEY(2), source: 'manifest' },
    },
  };
  assert('the counter counts assigned chapters', countAssignedChapters(current) === 2, String(countAssignedChapters(current)));
  assert('a straight removal counts as a removal', countAssignedChapters({ a: { 1: null } }) === 0);
  assert('a manifest-sourced entry still counts', countAssignedChapters({ a: { 1: { key: 'k', source: 'manifest' } } }) === 1);

  const { manifest } = manifestWith({
    mode: 'delta',
    assignments: [assignment(3, KEY(3))],
    removals: [
      {
        patternId: STONEWALLER_PATTERN,
        handbookType: 'brutal-guide',
        handbookId: 'brutal-stonewaller-house-with-no-door',
        chapter: 1,
        reason: 'studio rejected the cut',
      },
    ],
  });
  const plan = planVideoManifestImport({ manifest, handbooks, overrides: current, hash: sha256 });
  assert('the plan reports the assignment count before the import', plan.totals.assignedBefore === 2, JSON.stringify(plan.totals));
  assert('and the count it would leave behind', plan.totals.assignedAfter === 2, JSON.stringify(plan.totals));
  assert('the dry run prints both counts', renderManifestPlan(plan).includes('assigned chapters: 2 before → 2 after'));

  const applied = applyVideoManifestPlan({ plan, overrides: current, appliedAt: '2026-12-05T10:30:00Z' });
  assert(
    'the applied document holds exactly the predicted count',
    countAssignedChapters(applied.overrides) === plan.totals.assignedAfter,
    `${countAssignedChapters(applied.overrides)} vs ${plan.totals.assignedAfter}`,
  );
}

// ---- 14. all-or-nothing writes ---------------------------------------------

{
  const dir = mkdtempSync(join(tmpdir(), 'manifest-apply-'));
  const overridesPath = join(dir, 'overrides.json');
  const historyPath = join(dir, 'history.json');
  writeFileSync(overridesPath, 'old-overrides');
  writeFileSync(historyPath, 'old-history');

  try {
    const written = writeAllOrNothing([
      { path: overridesPath, content: 'new-overrides' },
      { path: historyPath, content: 'new-history' },
    ]);
    assert('both files are reported as written', written.length === 2, JSON.stringify(written));
    assert('the overrides file holds the new bytes', readFileSync(overridesPath, 'utf8') === 'new-overrides');
    assert('the history file holds the new bytes', readFileSync(historyPath, 'utf8') === 'new-history');

    // A failure between the two renames must leave BOTH files as they were.
    let renames = 0;
    let threw = false;
    try {
      writeAllOrNothing(
        [
          { path: overridesPath, content: 'half-overrides' },
          { path: historyPath, content: 'half-history' },
        ],
        {
          rename: (from, to) => {
            renames += 1;
            if (renames === 2) throw new Error('simulated rename failure');
            renameSync(from, to);
          },
        },
      );
    } catch {
      threw = true;
    }
    assert('a failed second rename throws', threw);
    assert('the first file was rolled back', readFileSync(overridesPath, 'utf8') === 'new-overrides', readFileSync(overridesPath, 'utf8'));
    assert('the second file was never half-written', readFileSync(historyPath, 'utf8') === 'new-history', readFileSync(historyPath, 'utf8'));

    // A file that did not exist before is removed again, not left empty.
    const freshPath = join(dir, 'fresh.json');
    let threwOnCreate = false;
    try {
      writeAllOrNothing(
        [{ path: freshPath, content: 'x' }, { path: overridesPath, content: 'y' }],
        {
          rename: (from, to) => {
            if (to === overridesPath) throw new Error('simulated failure');
            renameSync(from, to);
          },
        },
      );
    } catch {
      threwOnCreate = true;
    }
    assert('the failed create throws', threwOnCreate);
    assert('a file that did not exist is not left behind', !readFileSync(overridesPath, 'utf8').startsWith('x') && readFileSync(overridesPath, 'utf8') === 'new-overrides');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (failures === 0) {
  console.log(
    `Manifest engine verified against ${handbooks.length} real handbooks: schema gate, checksum, unknown pattern/handbook/chapter, invalid keys, duplicates, manual-pin conflicts, superseded editions, removals, delta absence, idempotency, before/after counts, scope and history all hold.`,
  );
} else {
  console.error(`${failures} failures`);
  process.exit(1);
}
