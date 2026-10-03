/**
 * BodySignalAssessmentSnapshot tests — generic access layer + Attachment adapter.
 *
 * Proves:
 *  - Attachment snapshots remain the single source of truth (adapter, no copy)
 *  - latest snapshot, preserved history, versions and scope retained
 *  - reads never write, so nothing can ever be overwritten through this layer
 *  - summaries are factual and never fixed identity labels
 */
import {
  describeAttachmentSnapshot,
  describeLatestSnapshotForProfile,
  attachmentSnapshotToAssessmentSnapshot,
  listAssessmentSnapshots,
  latestAssessmentSnapshot,
  type BodySignalAssessmentSnapshot,
} from '../src/lib/profile/assessmentSnapshots';
import {
  saveAttachmentSnapshot,
  listAttachmentSnapshots,
  clearAttachmentSnapshots,
} from '../src/lib/storage/attachmentJourneyStorage';
import type { AttachmentResultSnapshot } from '../src/types/attachment';
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string): void { this.map.set(key, value); }
  removeItem(key: string): void { this.map.delete(key); }
  keys(): string[] { return Array.from(this.map.keys()); }
}

const ownerA: StorageOwner = { kind: 'user', userId: 'snap-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'snap-b' };

function makeSnapshot(overrides: Partial<AttachmentResultSnapshot> = {}): AttachmentResultSnapshot {
  return {
    snapshotId: `snap-${Math.random().toString(36).slice(2, 10)}`,
    createdAt: '2026-05-01T00:00:00.000Z',
    development: false,
    definitionId: 'bodysignal-attachment-assessment',
    definitionVersion: 'attachment-assessment-v3',
    assessmentVersion: 'attachment-assessment-v3',
    scoringVersion: 'bodysignal-scoring-v2',
    scope: 'general',
    relationshipTarget: 'general',
    general: { anxiety: 0.3, avoidance: 0.4 },
    currentRelationship: { anxiety: null, avoidance: null },
    state: { activation: 0.6 },
    interpretationReadiness: 'enough-context',
    ...overrides,
  } as AttachmentResultSnapshot;
}

// ---------------------------------------------------------------------------
console.log('1. Attachment adapter maps fields without copying storage');
{
  const storage = new MemoryStorage();
  const source = makeSnapshot();
  saveAttachmentSnapshot(source, ownerA, storage);
  const adapted = attachmentSnapshotToAssessmentSnapshot(source, ownerA);
  assert('1.1 id comes from the source snapshotId', adapted.id === source.snapshotId);
  assert('1.2 assessmentType is attachment', adapted.assessmentType === 'attachment');
  assert('1.3 assessmentVersion retained', adapted.assessmentVersion === 'attachment-assessment-v3');
  assert('1.4 scoringVersion retained', adapted.scoringVersion === 'bodysignal-scoring-v2');
  assert('1.5 completedAt from createdAt', adapted.completedAt === source.createdAt);
  assert('1.6 scope retained', adapted.scope === 'general');
  assert('1.7 targetId from relationshipTarget', adapted.targetId === 'general');
  const structured = adapted.structuredResults as AttachmentResultSnapshot['general'] extends never ? never : { general: { anxiety: number }; state: { activation: number | null } };
  assert('1.8 structured results pass through unchanged', structured.general.anxiety === source.general.anxiety && structured.state.activation === source.state.activation);
  assert('1.9 ownerId is the hashed namespace, not the raw id', adapted.ownerId !== 'snap-a');
  // The source of truth still lives in Attachment storage; the adapter added nothing.
  assert('1.10 no new storage keys created by the adapter', storage.keys().length === 1 && storage.keys()[0].startsWith('bodysignal_attachment_snapshots'));
  const direct = listAttachmentSnapshots(ownerA, {}, storage);
  assert('1.11 Attachment storage still the source of truth', direct.status === 'loaded' && direct.snapshots.length === 1 && direct.snapshots[0].snapshotId === source.snapshotId);
}

// ---------------------------------------------------------------------------
console.log('2. latest snapshot and preserved history');
{
  const storage = new MemoryStorage();
  const older = makeSnapshot({ snapshotId: 'older', createdAt: '2026-01-01T00:00:00.000Z' });
  const middle = makeSnapshot({ snapshotId: 'middle', createdAt: '2026-03-01T00:00:00.000Z', scope: 'current-relationship', relationshipTarget: 'current-romantic-partner' });
  const newest = makeSnapshot({ snapshotId: 'newest', createdAt: '2026-06-01T00:00:00.000Z', general: { anxiety: 0.7, avoidance: 0.2 } });
  // Save newest first on purpose: history order must not depend on write order.
  saveAttachmentSnapshot(newest, ownerA, storage);
  saveAttachmentSnapshot(older, ownerA, storage);
  saveAttachmentSnapshot(middle, ownerA, storage);

  const all = listAssessmentSnapshots(ownerA, {}, storage);
  assert('2.1 history preserved in full', all.status === 'loaded' && all.snapshots.length === 3);
  assert('2.2 newest first', all.snapshots[0]?.id === 'newest' && all.snapshots[2]?.id === 'older');
  assert('2.3 latest helper agrees', latestAssessmentSnapshot(ownerA, {}, storage)?.id === 'newest');
  assert('2.4 each snapshot keeps its own scope', all.snapshots.find((entry) => entry.id === 'middle')?.scope === 'current-relationship');
  const newestEntry = all.snapshots.find((entry) => entry.id === 'newest');
  assert('2.5 each snapshot keeps its own values', (newestEntry?.structuredResults as { general: { anxiety: number } } | undefined)?.general.anxiety === 0.7);

  // A new completion = a new snapshot: save must not overwrite existing ones.
  const replacement = makeSnapshot({ snapshotId: 'newest', createdAt: '2026-07-01T00:00:00.000Z', general: { anxiety: 0.1, avoidance: 0.1 } });
  const saveResult = saveAttachmentSnapshot(replacement, ownerA, storage);
  assert('2.6 re-saving an existing snapshot id is refused (immutability)', saveResult === 'invalid-data');
  assert('2.7 original snapshot untouched after refused write', latestAssessmentSnapshot(ownerA, {}, storage)?.completedAt === '2026-06-01T00:00:00.000Z');
  assert('2.8 history still has all three', listAssessmentSnapshots(ownerA, {}, storage).snapshots.length === 3);

  const filtered = listAssessmentSnapshots(ownerA, { assessmentType: 'attachment' }, storage);
  assert('2.9 attachment filter returns the snapshots', filtered.status === 'loaded' && filtered.snapshots.length === 3);
  const unknownType = listAssessmentSnapshots(ownerA, { assessmentType: 'not-integrated' }, storage);
  assert('2.10 unknown assessment types have no source yet', unknownType.status === 'missing' && unknownType.snapshots.length === 0);
}

// ---------------------------------------------------------------------------
console.log('3. owner isolation and empty states');
{
  const storage = new MemoryStorage();
  saveAttachmentSnapshot(makeSnapshot({ snapshotId: 'a-only' }), ownerA, storage);
  assert('3.1 owner A sees their snapshot', latestAssessmentSnapshot(ownerA, {}, storage)?.id === 'a-only');
  assert('3.2 owner B sees nothing', latestAssessmentSnapshot(ownerB, {}, storage) === null);
  assert('3.3 list for owner B is missing, not leaking', listAssessmentSnapshots(ownerB, {}, storage).status === 'missing');
  const anon = { kind: 'anonymous' } as StorageOwner;
  assert('3.4 anonymous owner isolated too', listAssessmentSnapshots(anon, {}, storage).status === 'missing');
  clearAttachmentSnapshots(ownerA, storage);
  assert('3.5 after clearing, no snapshots', listAssessmentSnapshots(ownerA, {}, storage).status === 'missing');
}

// ---------------------------------------------------------------------------
console.log('4. factual summaries — no identity labels');
{
  const storage = new MemoryStorage();
  const highAnxiety = makeSnapshot({ general: { anxiety: 0.95, avoidance: 0.9 }, interpretationReadiness: 'enough-context' });
  saveAttachmentSnapshot(highAnxiety, ownerA, storage);
  const snapshot = latestAssessmentSnapshot(ownerA, {}, storage) as BodySignalAssessmentSnapshot;
  const summary = snapshot.summary;
  assert('4.1 summary describes the measurement, not the person', summary.startsWith('Attachment self-report'));
  assert('4.2 summary includes scope', summary.includes('general scope'));
  assert('4.3 summary includes interpretation readiness', summary.includes('enough context'));
  // Identity-label vocabulary must never appear, regardless of scores.
  const banned = ['anxiously attached', 'avoidantly attached', 'disorganized', 'you are', 'securely attached'];
  assert('4.4 no fixed identity label in summary', banned.every((phrase) => !summary.toLowerCase().includes(phrase)));
  assert('4.5 describeAttachmentSnapshot agrees with adapter', describeAttachmentSnapshot(highAnxiety) === summary);
  const profileLine = describeLatestSnapshotForProfile(snapshot);
  assert('4.6 About Me line is source-labeled', profileLine?.startsWith('Your latest Attachment assessment') === true);
  assert('4.7 About Me line carries no identity label', banned.every((phrase) => !(profileLine ?? '').toLowerCase().includes(phrase)));
  assert('4.8 About Me line includes the saved date', (profileLine ?? '').includes(new Date(highAnxiety.createdAt).toLocaleDateString()));
  assert('4.9 null snapshot produces no line', describeLatestSnapshotForProfile(null) === null);

  const relationshipSnapshot = makeSnapshot({ scope: 'current-relationship', relationshipTarget: 'current-romantic-partner' });
  const relationshipSummary = describeAttachmentSnapshot(relationshipSnapshot);
  assert('4.10 relationship scope named factually', relationshipSummary.includes('current-relationship scope') && relationshipSummary.includes('current-romantic-partner'));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
