// Collection review: confirm, rename, reclassify, merge, split, reject, undo —
// plus the confidence rules and the publish-ready queue they feed.
//
// The fixture is small and explicit so each assertion is about the decision,
// not about the real archive. The last section then checks the invariants the
// real catalog must satisfy after the upgrade.

import { existsSync, readFileSync } from 'node:fs';
import {
  applyMutation,
  emptyCatalog,
  upgradeCatalog,
  type CatalogMutation,
} from '../src/lib/video/catalog';
import { collectionConfidence, collectionEvidence, editorialQueue } from '../src/lib/video/collectionReview';
import type { VideoCatalogState, VideoCollection, VideoSketch } from '../src/lib/video/types';

let failures = 0;
function check(name: string, condition: boolean, detail?: string) {
  if (condition) console.log(`  ok   ${name}`);
  else {
    failures += 1;
    console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function rejects(fn: () => unknown): string | null {
  try {
    fn();
    return null;
  } catch (error) {
    return (error as Error).message;
  }
}

const NOW = '2026-11-16T10:00:00.000Z';
const LATER = '2026-11-16T10:05:00.000Z';

function collection(overrides: Partial<VideoCollection> & Pick<VideoCollection, 'id' | 'slug' | 'title'>): VideoCollection {
  return {
    seriesId: 'series-handbook',
    subtitle: null,
    description: null,
    eventYear: null,
    kind: 'handbook',
    proposedTitle: overrides.title,
    proposedKind: 'handbook',
    reviewState: 'proposed',
    mergedIntoId: null,
    rejectedAt: null,
    rejectedBy: null,
    confirmedAt: null,
    confirmedBy: null,
    sourceLabel: 'New Folder 15',
    state: 'draft',
    publishedAt: null,
    publishedBy: null,
    ...overrides,
  } as VideoCollection;
}

function sketch(collectionId: string, code: string, order = 1): VideoSketch {
  return {
    id: `sk-${collectionId}-${code.toLowerCase()}`,
    collectionId,
    code,
    title: code,
    premise: null,
    explanation: null,
    orderIndex: order,
    status: 'needs-review',
    needsReviewNote: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function fixture(): VideoCatalogState {
  const state = emptyCatalog();
  state.series.push(
    { id: 'series-events', slug: 'events', kind: 'event', title: 'Event comedy', description: null },
    { id: 'series-handbook', slug: 'handbook', kind: 'handbook', title: 'Handbook chapters', description: null },
  );
  state.collections.push(
    collection({ id: 'col-alpha', slug: 'alpha', title: 'Alpha' }),
    collection({ id: 'col-beta', slug: 'beta', title: 'Beta' }),
    collection({ id: 'col-gamma', slug: 'gamma', title: 'Gamma' }),
  );
  state.sketches.push(sketch('col-alpha', 'ALPHA-01', 1), sketch('col-alpha', 'ALPHA-02', 2), sketch('col-beta', 'BETA-01', 1));
  return state;
}

function decide(
  state: VideoCatalogState,
  input: Omit<Extract<CatalogMutation, { kind: 'collection-decision' }>, 'kind' | 'actorId' | 'now'>,
  now = NOW,
): VideoCatalogState {
  return applyMutation(state, { kind: 'collection-decision', actorId: 'user:editor', now, ...input });
}

function find(state: VideoCatalogState, id: string): VideoCollection {
  return state.collections.find((entry) => entry.id === id)!;
}

console.log('confirm / rename / reclassify');
{
  let state = fixture();
  state = decide(state, { collectionId: 'col-alpha', action: 'confirm' });
  const alpha = find(state, 'col-alpha');
  check('confirm sets the reviewer and time', alpha.confirmedBy === 'user:editor' && alpha.confirmedAt === NOW);
  check('confirm sets review state', alpha.reviewState === 'confirmed');
  check('confirm keeps the archive proposal', alpha.proposedTitle === 'Alpha');
  check('confirm appends one decision', state.collectionDecisions.length === 1);

  state = decide(state, { collectionId: 'col-alpha', action: 'rename', title: 'The Alpha One' }, LATER);
  check('rename changes the editorial title', find(state, 'col-alpha').title === 'The Alpha One');
  check('rename does not rewrite proposedTitle', find(state, 'col-alpha').proposedTitle === 'Alpha');

  state = decide(state, { collectionId: 'col-alpha', action: 'reclassify', collectionKind: 'event' }, LATER);
  check('reclassify changes kind and series', find(state, 'col-alpha').kind === 'event' && find(state, 'col-alpha').seriesId === 'series-events');

  const empty = rejects(() => decide(state, { collectionId: 'col-alpha', action: 'rename', title: '   ' }));
  check('a blank rename is refused', empty !== null, empty ?? 'accepted');

  const undoLatest = applyMutation(state, {
    kind: 'undo-collection-decision',
    decisionId: state.collectionDecisions[state.collectionDecisions.length - 1].id,
    actorId: 'user:editor',
    now: LATER,
  });
  check('undo restores the previous kind', find(undoLatest, 'col-alpha').kind === 'handbook');
  const undoRename = applyMutation(undoLatest, {
    kind: 'undo-collection-decision',
    decisionId: undoLatest.collectionDecisions[undoLatest.collectionDecisions.length - 2].id,
    actorId: 'user:editor',
    now: LATER,
  });
  check('undo restores the previous title', find(undoRename, 'col-alpha').title === 'Alpha');
}

console.log('undo is a stack');
{
  const state = fixture();
  const confirmed = decide(state, { collectionId: 'col-alpha', action: 'confirm' });
  const renamed = decide(confirmed, { collectionId: 'col-alpha', action: 'rename', title: 'Renamed' }, LATER);
  const message = rejects(() =>
    applyMutation(renamed, {
      kind: 'undo-collection-decision',
      decisionId: renamed.collectionDecisions[0].id,
      actorId: 'user:editor',
      now: LATER,
    }),
  );
  check('an older decision cannot be undone over a newer one', message !== null && message.includes('undo'), message ?? 'accepted');
}

console.log('reject / reopen');
{
  let state = fixture();
  state = decide(state, { collectionId: 'col-beta', action: 'reject', note: 'not a real pattern' });
  const beta = find(state, 'col-beta');
  check('reject records who and when', beta.reviewState === 'rejected' && beta.rejectedBy === 'user:editor' && beta.rejectedAt === NOW);
  check('reject keeps the sketches', state.sketches.filter((entry) => entry.collectionId === 'col-beta').length === 1);
  state = decide(state, { collectionId: 'col-beta', action: 'reopen' }, LATER);
  check('reopen clears the rejection', find(state, 'col-beta').reviewState === 'proposed' && find(state, 'col-beta').rejectedAt === null);
}

console.log('merge');
{
  let state = fixture();
  const merged = decide(state, { collectionId: 'col-alpha', action: 'merge', targetCollectionId: 'col-beta' });
  check('merge moves every sketch into the target', merged.sketches.filter((entry) => entry.collectionId === 'col-beta').length === 3);
  check('merge tomb-stones the source', find(merged, 'col-alpha').reviewState === 'merged' && find(merged, 'col-alpha').mergedIntoId === 'col-beta');
  check('merge records the moved sketches', merged.collectionDecisions[0].movedSketchIds.length === 2);

  const self = rejects(() => decide(state, { collectionId: 'col-alpha', action: 'merge', targetCollectionId: 'col-alpha' }));
  check('a collection cannot merge into itself', self !== null, self ?? 'accepted');

  // A code that already exists in the target refuses the merge rather than
  // creating a duplicate (collection_id, code).
  const collision = fixture();
  collision.sketches.push(sketch('col-beta', 'ALPHA-01', 2));
  const collisionMessage = rejects(() => decide(collision, { collectionId: 'col-alpha', action: 'merge', targetCollectionId: 'col-beta' }));
  check('a code collision refuses the merge', collisionMessage !== null && collisionMessage.includes('ALPHA-01'), collisionMessage ?? 'accepted');

  const undo = applyMutation(merged, {
    kind: 'undo-collection-decision',
    decisionId: merged.collectionDecisions[0].id,
    actorId: 'user:editor',
    now: LATER,
  });
  check('undo puts the sketches back', undo.sketches.filter((entry) => entry.collectionId === 'col-alpha').length === 2);
  check('undo restores the source proposal', find(undo, 'col-alpha').reviewState === 'proposed' && find(undo, 'col-alpha').mergedIntoId === null);

  // Rejecting a published collection is refused: publication is a separate
  // grant and must be withdrawn deliberately.
  const published = fixture();
  find(published, 'col-alpha').state = 'published';
  const message = rejects(() => decide(published, { collectionId: 'col-alpha', action: 'reject' }));
  check('a published collection cannot be rejected in place', message !== null && message.includes('unpublish'), message ?? 'accepted');
}

console.log('split');
{
  const state = fixture();
  const split = decide(state, { collectionId: 'col-alpha', action: 'split', sketchIds: ['sk-col-alpha-alpha-02'], newTitle: 'Alpha Two' });
  const created = split.collections.find((entry) => entry.title === 'Alpha Two');
  check('split creates a collection', created !== undefined);
  check('split moves only the selected sketch', split.sketches.find((entry) => entry.code === 'ALPHA-02')?.collectionId === created?.id);
  check('split leaves the rest behind', split.sketches.find((entry) => entry.code === 'ALPHA-01')?.collectionId === 'col-alpha');
  check('the split collection starts confirmed and draft', created?.reviewState === 'confirmed' && created?.state === 'draft');
  check('the split records its source in words', created?.sourceLabel === 'split from Alpha');

  const undo = applyMutation(split, {
    kind: 'undo-collection-decision',
    decisionId: split.collectionDecisions[0].id,
    actorId: 'user:editor',
    now: LATER,
  });
  check('undo removes the split collection', undo.collections.every((entry) => entry.title !== 'Alpha Two'));
  check('undo returns the sketch', undo.sketches.find((entry) => entry.code === 'ALPHA-02')?.collectionId === 'col-alpha');

  const foreign = rejects(() =>
    decide(state, { collectionId: 'col-alpha', action: 'split', sketchIds: ['sk-col-beta-beta-01'], newTitle: 'Nope' }),
  );
  check('split refuses a sketch from another collection', foreign !== null, foreign ?? 'accepted');

  const noTitle = rejects(() => decide(state, { collectionId: 'col-alpha', action: 'split', sketchIds: ['sk-col-alpha-alpha-01'], newTitle: '' }));
  check('split needs a title', noTitle !== null, noTitle ?? 'accepted');
}

console.log('confidence and the queue');
{
  const state = fixture();
  const alpha = find(state, 'col-alpha');
  const evidence = collectionEvidence(state, alpha);
  check('a token title with no prompt evidence is weak', collectionConfidence(alpha, evidence).tier === 'weak');

  const named = collection({ id: 'col-named', slug: 'named', title: 'The Avoider', sourceLabel: '- THE AVOIDER' });
  const namedState = { ...state, collections: [...state.collections, named] };
  check('a named collection is not token-weak', collectionConfidence(named, collectionEvidence(namedState, named)).tier !== 'weak');

  // A publishable sketch: selected take, registered file, approving review,
  // explanation. This is what the queue must count, and nothing else.
  const ready = fixture();
  const first = ready.sketches[0];
  first.explanation = 'A public sentence.';
  ready.submissions.push({ id: 'sub-1', batchId: 'b-1', number: 1, taskId: 'task_1', state: 'completed', sourceUrl: null, promptRevisionId: null });
  ready.submissionSketches.push({ submissionId: 'sub-1', sketchId: first.id, relation: 'primary', assignmentState: 'confirmed', note: null });
  ready.takes.push({
    id: 'take-1',
    submissionId: 'sub-1',
    taskId: 'task_1',
    provider: null,
    model: null,
    width: 1280,
    height: 720,
    durationSeconds: 10,
    orientation: 'landscape',
    state: 'verified',
    sourceUrl: null,
    createdAt: NOW,
  });
  ready.assets.push({
    id: 'asset-1',
    takeId: 'take-1',
    kind: 'original',
    storage: 'local-fixture',
    key: 'x',
    url: '/x.mp4',
    sha256: 'f'.repeat(64),
    hashSource: 'measured',
    bytes: 100,
    mime: 'video/mp4',
    width: 1280,
    height: 720,
    durationSeconds: 10,
    verifiedAt: NOW,
    registeredBy: 'user:editor',
    registeredAt: NOW,
  });
  ready.reviews.push({ id: 'rev-1', sketchId: first.id, takeId: 'take-1', decision: 'approved', note: null, reviewerId: 'user:editor', createdAt: NOW });
  ready.selections.push({ id: 'sel-1', sketchId: first.id, takeId: 'take-1', current: true, selectedBy: 'user:editor', selectedAt: NOW, reason: null });
  const queue = editorialQueue(ready);
  const readyRow = queue.collections.find((entry) => entry.id === 'col-alpha')!;
  check('the queue counts the fully prepared sketch as ready', readyRow.readyCount === 1, JSON.stringify(readyRow.sketches));
  check('it counts the unprepared sketch as blocked', readyRow.blockedCount === 1);
  check('the queue reports the real blocker', queue.byBlocker.some((entry) => entry.blocker.includes('no take has been selected')));
  check('the queue publishes nothing', ready.publications.length === 0);
}

// The operator's catalog holds a real archive's 1,045 scanned files and is
// gitignored by design (`.local/`), so this section proves one machine's data,
// not the code. It runs wherever that catalog exists and says so where it does
// not, rather than failing a checkout that was never supposed to have it.
const REAL_CATALOG = '.local/video-catalog/studio.json';

console.log('the real catalog after upgrade');
if (!existsSync(REAL_CATALOG)) {
  console.log(`  skipped — no operator catalog at ${REAL_CATALOG}. Run the Studio once to create it; CI has none by design.`);
} else {
  const real = upgradeCatalog(JSON.parse(readFileSync(REAL_CATALOG, 'utf8')) as VideoCatalogState);
  check('every collection carries a proposed title', real.collections.every((entry) => typeof entry.proposedTitle === 'string' && entry.proposedTitle.length > 0));
  check('every collection carries a review state', real.collections.every((entry) => ['proposed', 'confirmed', 'rejected', 'merged'].includes(entry.reviewState)));
  check('the decision log starts empty', real.collectionDecisions.length === 0);
  check('no collection is published', real.publications.length === 0);
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log('\nall collection-review checks passed');
