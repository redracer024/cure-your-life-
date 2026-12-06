/**
 * Shared video catalog — import domain.
 *
 * Runs against a byte-for-byte fixture taken from the real archive
 * (`tests/fixtures/video/salem-titanic-export.txt`, blocks 30–78, and the
 * matching `batch_state.json` slots). Nothing here is hand-authored evidence:
 * the labels, the merged #54 block, the task ids and the sizes are the
 * archive's own.
 *
 * Contracts asserted:
 *  1. the export parses to 49 submissions and 50 sketches — #54 carries two;
 *  2. #54's assignment stays unresolved for BOTH sketches, and neither can be
 *     selected, whatever the text order suggests;
 *  3. labels resolve exactly, including the `SELF-RIGHTEOUS` short-title case
 *     and the real `APPROVAL SEEKER` alias collision;
 *  4. a task is not a clip: no result URL means no take, and a take with no
 *     registered file is never playable;
 *  5. re-applying unchanged input writes nothing at all;
 *  6. selection is not publication, and the public projection carries none of
 *     the production diagnostics.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  applyImportPlan,
  applyMutation,
  buildImportPlan,
  emptyCatalog,
  publicCollection,
  sketchView,
  takesForSketch,
  type ImportPlan,
} from '../src/lib/video/catalog';
import { getPatternById } from '../src/lib/patterns/catalog';
import { parseCompletedExport } from '../src/lib/video/importSources';

let failed = 0;
const assert = (value: unknown, label: string) => {
  if (!value) {
    failed += 1;
    console.error(`FAIL ${label}`);
  } else console.log(`ok ${label}`);
};

const fixture = (name: string) => readFileSync(join(process.cwd(), 'tests/fixtures/video', name), 'utf8');
const exportText = fixture('salem-titanic-export.txt');
const stateRaw = JSON.parse(fixture('salem-titanic-state.json'));

const NOW = '2026-11-15T12:00:00.000Z';
const planInput = {
  label: 'salem-titanic',
  sourceName: "THE SINKING OF THE TITANIC\n- THE SALEM WITCH TRIALS\n- THE GARDEN OF EDEN\n- NOAH'S ARK",
  exportText,
  stateRaw,
  now: NOW,
};

const blank = emptyCatalog();
const plan = buildImportPlan(planInput, blank);

// 1 — shape of the evidence ---------------------------------------------------
assert(plan.summary.exportBlocks === 49, `fixture has 49 export blocks (got ${plan.summary.exportBlocks})`);
assert(plan.summary.stateSlots === 49, `fixture has 49 state slots (got ${plan.summary.stateSlots})`);
assert(plan.summary.modelledSubmissions === 49, `49 submissions belong to modelled series (got ${plan.summary.modelledSubmissions})`);
assert(plan.summary.sketches === 50, `50 sketch codes: 25 Salem + 25 Titanic (got ${plan.summary.sketches})`);
assert(plan.summary.submissionsToCreate === 49, '49 submissions are new on a blank catalog');

const salem = plan.sketches.filter((sketch) => sketch.code.startsWith('SALEM-'));
const titanic = plan.sketches.filter((sketch) => sketch.code.startsWith('TITANIC-'));
assert(salem.length === 25 && titanic.length === 25, `25 + 25 sketches (got ${salem.length} + ${titanic.length})`);
assert(
  salem.every((sketch) => sketch.collectionSlug === 'salem-witch-trials') &&
    titanic.every((sketch) => sketch.collectionSlug === 'sinking-of-the-titanic'),
  'each series lands in its own collection',
);

// 2 — #54: one prompt, two sketches, one result ------------------------------
const merged = plan.submissions.find((submission) => submission.number === 54)!;
assert(merged !== undefined, 'submission #54 exists');
assert(
  JSON.stringify(merged.sketches.map((link) => link.code).sort()) === JSON.stringify(['SALEM-25', 'TITANIC-01']),
  `#54 references SALEM-25 and TITANIC-01 (got ${merged.sketches.map((link) => link.code).join(', ')})`,
);
assert(merged.sketches.some((link) => link.relation === 'merged-into-prompt'), 'the embedded reference is recorded as merged, not primary');
assert(merged.conflict === true, '#54 is marked as a conflict at plan time');
const mergedConflict = plan.conflicts.filter((conflict) => conflict.kind === 'merged-prompt');
assert(mergedConflict.length === 1 && mergedConflict[0].submissionNumber === 54, 'exactly one merged-prompt conflict, at #54');

// 3 — label resolution -------------------------------------------------------
assert(plan.summary.labelParts === 54, `54 label parts across the 50 sketches (got ${plan.summary.labelParts})`);
assert(plan.summary.labelPartsConfirmed === 50, `50 parts resolve to a canonical record (got ${plan.summary.labelPartsConfirmed})`);

const selfRighteous = plan.sketches.find((sketch) => sketch.code === 'SALEM-09')!;
assert(
  selfRighteous.patterns[0]?.patternId === 'self-righteous-one',
  `SELF-RIGHTEOUS resolves to self-righteous-one via shortTitle (got ${selfRighteous.patterns[0]?.patternId})`,
);
assert(getPatternById('self-righteous-one') !== null, 'self-righteous-one exists in the canonical catalog (no duplicate was created)');
const titanicSelfRighteous = plan.sketches.find((sketch) => sketch.code === 'TITANIC-10')!;
assert(titanicSelfRighteous.patterns[0]?.patternId === 'self-righteous-one', 'SELF RIGHTEOUS (no hyphen) resolves to the same record');

const procrastinator = plan.sketches.find((sketch) => sketch.code === 'TITANIC-07')!;
assert(procrastinator.patterns[0]?.patternId === 'chronic-procrastinator', 'PROCRASTINATOR resolves through the short title too');

const ensemble = plan.sketches.find((sketch) => sketch.code === 'SALEM-15')!;
assert(
  ensemble.patterns[0]?.state === 'unresolved' && ensemble.patterns[0]?.patternId === null,
  'ENSEMBLE FINALE stays unresolved: no canonical record is invented for it',
);

const approval = plan.sketches.find((sketch) => sketch.code === 'SALEM-04')!;
assert(
  approval.patterns[0]?.state === 'ambiguous' &&
    approval.patterns[0]?.patternId === null &&
    approval.patterns[0]?.candidates.length === 2,
  `APPROVAL SEEKER is reported ambiguous with both candidates (got ${JSON.stringify(approval.patterns[0]?.candidates)})`,
);
assert(
  approval.patterns[0]?.candidates.includes('approval-seeker') && approval.patterns[0]?.candidates.includes('people-pleaser'),
  'the collision is the surviving people-pleaser alias vs the promoted approval-seeker record',
);
assert(
  plan.conflicts.filter((conflict) => conflict.kind === 'ambiguous-pattern-label').length === 2,
  'both APPROVAL SEEKER sketches (Salem + Titanic) are flagged, not silently coerced',
);

// 4 — apply, then re-apply ---------------------------------------------------
const first = applyImportPlan(blank, plan, 'owner-1');
assert(first.result.reused === false, 'first apply writes rows');
assert(first.result.created.sketches === 50, `50 sketches written (got ${first.result.created.sketches})`);
assert(first.result.created.submissions === 49, `49 submissions written (got ${first.result.created.submissions})`);
assert(first.result.created.takes === 49, `49 takes written: one per completed block (got ${first.result.created.takes})`);
assert(first.state.collections.length === 2, 'two private collections exist (Salem + Titanic), both draft');
assert(first.state.collections.every((collection) => collection.state === 'draft'), 'no imported collection is published');
assert(first.state.publications.length === 0, 'no publication row is created by an import');

const replay = buildImportPlan(planInput, first.state);
assert(replay.summary.alreadyImportedSource === true, 'the same source pair is recognised as already imported');
const second = applyImportPlan(first.state, replay, 'owner-1');
assert(second.result.reused === true, 're-applying unchanged input is a no-op');
assert(JSON.stringify(second.state) === JSON.stringify(first.state), 'the catalog is byte-identical after a re-import');

// 5 — #54 in the catalog ----------------------------------------------------
const salem25 = first.state.sketches.find((sketch) => sketch.code === 'SALEM-25')!;
const titanic01 = first.state.sketches.find((sketch) => sketch.code === 'TITANIC-01')!;
const salem25View = sketchView(first.state, salem25);
const titanic01View = sketchView(first.state, titanic01);
assert(salem25View.assignmentResolved === false && titanic01View.assignmentResolved === false, 'both #54 sketches stay assignment-unresolved');
assert(salem25View.canSelect === false && titanic01View.canSelect === false, 'neither #54 sketch can select a take');
assert(
  salem25View.submissionNumbers.includes(54) && titanic01View.submissionNumbers.includes(54),
  'both sketches point at submission #54 (which is not the same as "both own the render")',
);
assert(titanic01View.availability === 'not-selected' || titanic01View.availability === 'take-without-file', 'TITANIC-01 reports the take as unassigned rather than playable');

// Selecting on an unresolved assignment is rejected, not silently applied.
let rejected = false;
try {
  applyMutation(first.state, {
    kind: 'select',
    sketchId: salem25.id,
    takeId: takesForSketch(first.state, salem25)[0].id,
    reason: 'text order',
    actorId: 'owner-1',
    now: NOW,
  });
} catch (error) {
  rejected = (error as { status?: number }).status === 409;
}
assert(rejected, 'selecting a take for an unresolved sketch returns 409');

// 5b — the human assignment decision is explicit, noted, and append-only ----
const assign = (state: typeof first.state, depictsSketchId: string, note: string | null, now = NOW) =>
  applyMutation(state, {
    kind: 'assign',
    submissionId: 'sub-batch-salem-titanic-54',
    depictsSketchId,
    note,
    actorId: 'owner-1',
    now,
  });

let noteRejected = false;
try {
  assign(first.state, titanic01.id, '   ');
} catch (error) {
  noteRejected = (error as { status?: number }).status === 400;
}
assert(noteRejected, 'an assignment with no account of what was watched is refused');

let notLinkedRejected = false;
try {
  assign(first.state, first.state.sketches.find((sketch) => sketch.code === 'SALEM-01')!.id, 'wrong sketch');
} catch (error) {
  notLinkedRejected = (error as { status?: number }).status === 400;
}
assert(notLinkedRejected, 'a sketch that submission does not cover cannot claim the render');

const decided = assign(first.state, titanic01.id, 'white knight on deck, no courthouse, no badger');
const linkFor = (state: typeof first.state, sketchIdValue: string) =>
  state.submissionSketches.find((link) => link.sketchId === sketchIdValue && link.submissionId === 'sub-batch-salem-titanic-54')!;
assert(linkFor(decided, titanic01.id).assignmentState === 'confirmed', 'the watched sketch becomes confirmed');
assert(linkFor(decided, salem25.id).assignmentState === 'not-depicted', 'the sibling becomes not-depicted, not deleted');
assert(
  decided.assignmentDecisions.length === 1 && decided.assignmentDecisions[0].depictsSketchId === titanic01.id,
  'the decision is appended with the reviewer note',
);
assert(takesForSketch(decided, salem25).length === 0, 'SALEM-25 no longer lists a render it does not depict');
assert(takesForSketch(decided, titanic01).length === 1, 'TITANIC-01 keeps the take');
const decidedTitanic = sketchView(decided, decided.sketches.find((sketch) => sketch.code === 'TITANIC-01')!);
const decidedSalem = sketchView(decided, decided.sketches.find((sketch) => sketch.code === 'SALEM-25')!);
assert(decidedTitanic.canSelect === true, 'TITANIC-01 can select once its assignment is resolved');
assert(decidedSalem.availability === 'no-take', `SALEM-25 reports no take after the render is assigned away (got ${decidedSalem.availability})`);
assert(decidedSalem.needsReviewNote?.includes('depicts another sketch') === true, 'SALEM-25 keeps a note saying where the render went');
assert(
  decidedTitanic.publication === 'draft' &&
    publicCollection(decided, 'sinking-of-the-titanic', () => null) === null,
  'resolving the assignment publishes nothing',
);

const reselected = assign(decided, salem25.id, 'courthouse steps after the trial; badger with a pardon scroll', '2026-11-15T13:00:00.000Z');
assert(
  reselected.assignmentDecisions.length === 2 && linkFor(reselected, salem25.id).assignmentState === 'confirmed',
  'a correction appends a second decision and flips the links',
);
assert(linkFor(reselected, titanic01.id).assignmentState === 'not-depicted', 'the previous owner becomes not-depicted');
assert(
  reselected.assignmentDecisions[0].note.includes('white knight'),
  'the earlier note survives the correction',
);

// 6 — pending is not playable ------------------------------------------------
const withPending = JSON.parse(JSON.stringify(stateRaw));
withPending['79'] = {
  prompt: 'TITANIC-26 PENDING ONE | a synthetic slot for the pending-task contract',
  id: 'task_pending_only',
  status: 'in_progress',
};
const pendingPlan = buildImportPlan({ ...planInput, label: 'pending-probe', stateRaw: withPending }, blank);
const pendingState = applyImportPlan(blank, pendingPlan, 'owner-1').state;
const pendingSub = pendingState.submissions.find((submission) => submission.number === 79)!;
assert(pendingSub.state === 'in_progress', 'the in-progress slot is imported with its real state');
assert(pendingState.takes.every((take) => take.submissionId !== pendingSub.id), 'an in-progress task produces no take');
assert(
  pendingState.importRows.some((row) => row.state === 'unmatched' && row.submissionId === pendingSub.id),
  'the state-only slot is kept in the unresolved queue',
);

// 7 — the availability ladder -------------------------------------------------
const salem01 = first.state.sketches.find((sketch) => sketch.code === 'SALEM-01')!;
let view = sketchView(first.state, salem01);
assert(view.availability === 'take-without-file', `a take with no registered file is not playable (got ${view.availability})`);
assert(
  view.canPublish === false &&
    view.publishBlockers.some((blocker) => blocker.includes('no take has been selected')) &&
    view.publishBlockers.some((blocker) => blocker.includes('no public explanation')),
  `publishing is blocked before selection and explanation (got ${JSON.stringify(view.publishBlockers)})`,
);

const take = takesForSketch(first.state, salem01)[0];
let state = applyMutation(first.state, {
  kind: 'register-asset',
  takeId: take.id,
  actorId: 'owner-1',
  now: NOW,
  asset: {
    id: `asset-${take.id}`,
    takeId: take.id,
    kind: 'original',
    storage: 'local-fixture',
    key: '9f2c41b7d0a35e86',
    // Opaque token: the playable URL must never carry the generator task id.
    url: '/dev-media/9f2c41b7d0a35e86',
    sha256: 'a'.repeat(64),
    hashSource: 'measured',
    bytes: 3944328,
    mime: 'video/mp4',
    width: 1280,
    height: 720,
    durationSeconds: 10.144,
    verifiedAt: NOW,
  },
});
view = sketchView(state, state.sketches.find((sketch) => sketch.code === 'SALEM-01')!);
assert(view.availability === 'not-selected', 'a registered file still needs a selection');
assert(view.takes[0].asset?.verified === true, 'a digest the server measured is reported as verified');

// A digest the operator pasted after a HEAD check is stored as a claim. It must
// not merge two takes onto one object, even when the string matches a measured
// digest exactly.
const claimed = applyMutation(state, {
  kind: 'register-asset',
  takeId: take.id,
  actorId: 'owner-1',
  now: NOW,
  asset: {
    id: `asset-claimed-${take.id}`,
    takeId: take.id,
    kind: 'original',
    storage: 'r2',
    key: 'salem-takes/claimed.mp4',
    url: 'https://media.example/salem-takes/claimed.mp4',
    sha256: 'a'.repeat(64),
    hashSource: 'supplied',
    bytes: 3944328,
    mime: 'video/mp4',
    width: 1280,
    height: 720,
    durationSeconds: 10.144,
    verifiedAt: NOW,
  },
});
assert(claimed.assets.length === 2, 'a supplied digest is not evidence that two files are the same bytes');

// Registration has to leave the inventory row pointing at its object: the
// review screen and the reports count registration from `localFiles[].assetId`,
// so a null there reads as “never registered” even after a successful register.
const inventory: typeof first.state = JSON.parse(JSON.stringify(first.state));
const scannedFile = {
  id: 'lf-salem-01',
  scanId: 'scan-1',
  relPath: 'salem/salem-01.mp4',
  name: 'salem-01.mp4',
  bytes: 3944328,
  sha256: 'b'.repeat(64),
  modifiedAt: NOW,
  matchState: 'filename-proposed' as const,
  note: null,
  submissionId: take.submissionId,
  sketchCodes: ['SALEM-01'],
  tag: 'SALEM-01',
  kind: 'event' as const,
  candidates: [],
  duplicateOf: null,
  assetId: null,
  firstSeenAt: NOW,
  lastSeenAt: NOW,
};
inventory.localFiles = [scannedFile];
const linked = applyMutation(inventory, {
  kind: 'register-asset',
  takeId: take.id,
  actorId: 'owner-1',
  now: NOW,
  asset: {
    id: `asset-${take.id}`,
    takeId: take.id,
    kind: 'original',
    storage: 'local-fixture',
    key: 'scan:scan-1:salem/salem-01.mp4',
    url: '/dev-media/bbbbbbbbbbbbbbbb',
    sha256: 'b'.repeat(64),
    hashSource: 'measured',
    bytes: 3944328,
    mime: 'video/mp4',
    width: 1280,
    height: 720,
    durationSeconds: 10.144,
    verifiedAt: NOW,
  },
});
assert(
  linked.localFiles?.[0]?.assetId === `asset-${take.id}`,
  `registering a scanned file points that inventory row at the asset (got ${linked.localFiles?.[0]?.assetId})`,
);
const reRegistered = applyMutation(linked, {
  kind: 'register-asset',
  takeId: take.id,
  actorId: 'owner-1',
  now: NOW,
  asset: {
    id: `asset-copy-${take.id}`,
    takeId: take.id,
    kind: 'original',
    storage: 'local-fixture',
    key: 'scan:scan-1:salem/salem-01.mp4',
    url: '/dev-media/cccccccccccccccc',
    sha256: 'b'.repeat(64),
    hashSource: 'measured',
    bytes: 3944328,
    mime: 'video/mp4',
    width: 1280,
    height: 720,
    durationSeconds: 10.144,
    verifiedAt: NOW,
  },
});
assert(
  reRegistered.assets.length === linked.assets.length &&
    reRegistered.localFiles?.[0]?.assetId === `asset-${take.id}`,
  're-registering the same bytes reuses the first object instead of inventing a second',
);

state = applyMutation(state, { kind: 'select', sketchId: salem01.id, takeId: take.id, reason: 'cleanest take', actorId: 'owner-1', now: NOW });
view = sketchView(state, state.sketches.find((sketch) => sketch.code === 'SALEM-01')!);
assert(view.availability === 'unreviewed', 'a selected but unreviewed take is not playable');

state = applyMutation(state, { kind: 'correct', sketchId: salem01.id, explanation: 'A hero arrives, then reads the ring.', actorId: 'owner-1', now: NOW });
state = applyMutation(state, { kind: 'review', sketchId: salem01.id, takeId: take.id, decision: 'approved', note: null, actorId: 'owner-1', now: NOW });
view = sketchView(state, state.sketches.find((sketch) => sketch.code === 'SALEM-01')!);
assert(view.availability === 'playable', 'selected + approved + file + explanation = playable');
assert(view.canPublish === true, 'the publish checklist is empty');

// 8 — selection is not publication -------------------------------------------
assert(publicCollection(state, 'salem-witch-trials', () => null) === null, 'nothing is public while the collection is draft');
state = applyMutation(state, { kind: 'publish', subjectType: 'collection', subjectId: 'col-salem-witch-trials', state: 'published', actorId: 'owner-1', now: NOW });
assert(publicCollection(state, 'salem-witch-trials', () => null)?.sketches.length === 0, 'publishing the collection alone publishes no sketch');
state = applyMutation(state, { kind: 'publish', subjectType: 'sketch', subjectId: salem01.id, state: 'published', actorId: 'owner-1', now: NOW });
const patternLink = (patternId: string) =>
  patternId === 'the-white-knight' ? { href: '/?pattern=the-white-knight#/patternDynamics', status: 'draft' } : null;
assert(
  publicCollection(state, 'salem-witch-trials', patternLink)?.sketches.length === 0,
  'a local-only file is not advertised to a public reader outside development',
);
const publicSalem = publicCollection(state, 'salem-witch-trials', patternLink, { allowLocalAssets: true });
assert(publicSalem !== null && publicSalem.sketches.length === 1, 'one explicitly published sketch is public');
assert(
  publicSalem!.sketches[0].patterns[0]?.href !== null && publicSalem!.sketches[0].patterns[0]?.status === 'draft',
  'a readable draft pattern is linked, and its status travels with the link',
);
const publicSketch = publicSalem!.sketches[0];
assert(publicSketch.orientation === 'landscape' && publicSketch.width === 1280 && publicSketch.height === 720, 'the projection keeps the file’s own framing');
const payload = JSON.stringify(publicSalem);
for (const leak of ['task_', 'submission', 'Prompt', 'sha256', 'reviewed', 'unresolved', 'batch']) {
  assert(!payload.includes(leak), `public payload does not contain "${leak}"`);
}
for (const key of ['taskId', 'submissionNumbers', 'publishBlockers', 'needsReviewNote', 'assetKey']) {
  assert(!payload.includes(key), `public payload has no ${key} field`);
}

// Unpublishing removes it again without deleting anything.
state = applyMutation(state, { kind: 'publish', subjectType: 'sketch', subjectId: salem01.id, state: 'unpublished', actorId: 'owner-1', now: NOW });
assert(publicCollection(state, 'salem-witch-trials', () => null)?.sketches.length === 0, 'unpublishing removes the sketch from the public projection');
assert(state.takes.length === 49 && state.assets.length === 1, 'the take and the asset still exist after unpublishing');

// 9 — publishing an unresolved or incomplete sketch is refused ----------------
let refused = false;
try {
  applyMutation(first.state, { kind: 'publish', subjectType: 'sketch', subjectId: titanic01.id, state: 'published', actorId: 'owner-1', now: NOW });
} catch (error) {
  refused = (error as { status?: number }).status === 409;
}
assert(refused, 'publishing TITANIC-01 is refused while its assignment is unresolved');

// 10 — the plan is data, not a write ------------------------------------------
const untouched = emptyCatalog();
buildImportPlan(planInput, untouched);
assert(untouched.sketches.length === 0 && untouched.importBatches.length === 0, 'building a plan never writes to the catalog');
assert(parseCompletedExport(exportText).blocks.length === 49, 'the parser is re-runnable and stable');

console.log(failed === 0 ? '\nvideo import: all checks passed' : `\nvideo import: ${failed} check(s) failed`);
if (failed > 0) process.exit(1);
