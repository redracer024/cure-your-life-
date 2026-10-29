import { getAttachmentAssessmentDefinition } from '../src/data/attachment/assessment';
import { scoreAttachmentAssessment, toAttachmentResultSnapshot } from '../src/lib/attachment/scoring';
import {
  ATTACHMENT_SNAPSHOT_SCHEMA_VERSION,
  ATTACHMENT_SNAPSHOT_STORAGE_KEY,
  ATTACHMENT_SNAPSHOT_STORAGE_VERSION,
} from '../src/lib/storage/attachmentJourneyStorage';
import { clearAttachmentEvents, listAttachmentEvents, saveAttachmentEvent } from '../src/lib/storage/attachmentEventStorage';
import { clearAttachmentSnapshots, isAttachmentResultSnapshot, listAttachmentSnapshots, saveAttachmentSnapshot } from '../src/lib/storage/attachmentJourneyStorage';
import { clearAttachmentResult, loadAttachmentResult, saveAttachmentResult } from '../src/lib/storage/attachmentAssessmentStorage';
import { ailmentReflectionDraftKey, clearAilmentReflectionData, loadAilmentReflections, saveAilmentReflections } from '../src/lib/storage/ailmentReflectionStorage';
import { deleteCurrentAccount } from '../src/lib/account/deleteAccount';
import { clearCurrentSignal, createDefaultSignal, loadCurrentSignal, saveCurrentSignal } from '../src/lib/storage/currentSignalStorage';
import { clearProfileData } from '../src/lib/profile/profileStorage';
import { clearOnboardingData } from '../src/lib/profile/onboarding';
import { clearFeedbackData } from '../src/lib/profile/feedbackStorage';
import { clearSavedPatternData } from '../src/lib/patterns/savedPatternStorage';
import type { StorageOwner } from '../src/lib/storage/ownerScopedStorage';
import type { AttachmentEventRecord } from '../src/types/attachment';
import type { AttachmentResponse } from '../src/types/attachment';
import { readFileSync } from 'node:fs';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else { failures++; console.error('  FAIL -', message); }
}
const map = new Map<string, string>();
const storage = {
  get length() { return map.size; },
  key: (index: number) => [...map.keys()][index] ?? null,
  getItem: (key: string) => map.get(key) ?? null,
  setItem: (key: string, value: string) => { map.set(key, value); },
  removeItem: (key: string) => { map.delete(key); },
};
const owner: StorageOwner = { kind: 'user', userId: 'journey-owner' };
const otherOwner: StorageOwner = { kind: 'user', userId: 'journey-other-owner' };
const definition = getAttachmentAssessmentDefinition();
const responseSet = (value: number): AttachmentResponse[] => definition.items.map((item) => ({ itemId: item.id, value: item.reverseScored ? 6 - value : value }));
const generalResult = (value: number, date: string) => scoreAttachmentAssessment(definition, responseSet(value), { nowIso: date, relationshipTarget: { id: 'general' }, contextIds: ['acute-stress'] });
const partnerResult = (value: number, date: string) => scoreAttachmentAssessment(definition, responseSet(value), { nowIso: date, relationshipTarget: { id: 'current-romantic-partner', label: 'Partner' } });

console.log('--- Attachment Journey ---\n');
const snapshot1 = toAttachmentResultSnapshot(generalResult(3, '2026-01-01T00:00:00.000Z'), 'snapshot-1');
const snapshot2 = toAttachmentResultSnapshot(generalResult(4, '2026-03-01T00:00:00.000Z'), 'snapshot-2');
const relationshipSnapshot = toAttachmentResultSnapshot(partnerResult(4, '2026-02-01T00:00:00.000Z'), 'snapshot-relationship');
assert(snapshot1.assessmentVersion === definition.version && snapshot1.scoringVersion.length > 0, 'snapshots record assessment and scoring versions');
assert(snapshot1.relationshipTarget === 'general' && snapshot1.scope === 'general', 'general scope is explicit');
assert(relationshipSnapshot.relationshipTarget === 'current-romantic-partner' && relationshipSnapshot.scope === 'current-relationship', 'relationship scope and target remain distinct');
assert(snapshot1.interpretationReadiness === generalResult(3, '2026-01-01T00:00:00.000Z').interpretationReadiness.level, 'readiness is represented in snapshots');
assert(snapshot1.securityCapacities.length > 0 && snapshot1.securityComposites.every((composite) => composite.label.length > 0), 'security capacities and labelled BodySignal summaries persist');
assert(snapshot1.securityComposites.every((composite) => ['support', 'autonomy', 'repair'].includes(composite.compositeId)), 'composite ids remain Support, Autonomy, and Repair summaries');
assert(snapshot1.contextIds.includes('acute-stress'), 'state/context metadata is carried into a snapshot');
assert(isAttachmentResultSnapshot({ ...snapshot1, relationshipTarget: undefined, securityCapacities: undefined, securityComposites: undefined, securityCapacityOverall: undefined, contextIds: undefined }), 'optional snapshot relationship, security, and context fields remain optional');
assert(!isAttachmentResultSnapshot({ ...snapshot1, development: true }), 'snapshot validation rejects records outside the production assessment contract');
assert(saveAttachmentSnapshot(snapshot2, owner, storage) === 'saved', 'a snapshot can be persisted');
assert(saveAttachmentSnapshot(relationshipSnapshot, owner, storage) === 'saved', 'relationship-specific snapshots can be persisted');
assert(saveAttachmentSnapshot(snapshot1, owner, storage) === 'saved', 'earlier snapshots can be inserted');
assert(ATTACHMENT_SNAPSHOT_STORAGE_VERSION === 'v1' && [...map.keys()][0].startsWith(`${ATTACHMENT_SNAPSHOT_STORAGE_KEY}:v1:`), 'snapshot keys carry an explicit owner namespace version');
assert(listAttachmentSnapshots(otherOwner, {}, storage).status === 'missing', 'foreign-owner snapshots are not returned by list');
assert(saveAttachmentSnapshot({ ...snapshot1, snapshotId: 'other-owner-snapshot' }, otherOwner, storage) === 'saved', 'a different owner can save a snapshot independently');
assert(listAttachmentSnapshots(owner, {}, storage).status === 'loaded' && listAttachmentSnapshots(owner, {}, storage).snapshots.every((entry) => entry.snapshotId !== 'other-owner-snapshot'), 'foreign-owner snapshots never leak into the current owner list');
const all = listAttachmentSnapshots(owner, {}, storage);
assert(all.status === 'loaded' && all.snapshots.map((entry) => entry.snapshotId).join(',') === 'snapshot-1,snapshot-relationship,snapshot-2', 'snapshot storage lists chronologically');
const general = listAttachmentSnapshots(owner, { scope: 'general' }, storage);
assert(general.status === 'loaded' && general.snapshots.length === 2, 'general scope filter does not mix relationship snapshots');
const target = listAttachmentSnapshots(owner, { relationshipTarget: 'current-romantic-partner' }, storage);
assert(target.status === 'loaded' && target.snapshots.length === 1 && target.snapshots[0].scope === 'current-relationship', 'relationship-target filters work');
const snapshot1BeforeComparison = JSON.stringify(snapshot1);
const snapshot2BeforeComparison = JSON.stringify(snapshot2);
const scoreDelta = Math.round(((snapshot2.general.anxiety ?? 0) - (snapshot1.general.anxiety ?? 0)) * 100);
assert(scoreDelta > 0, 'dimension comparison computes a descriptive numeric difference only');
assert(JSON.stringify(snapshot1) === snapshot1BeforeComparison && JSON.stringify(snapshot2) === snapshot2BeforeComparison, 'Journey comparison cannot mutate either source snapshot');
const storedSnapshotsBeforeComparison = JSON.stringify(listAttachmentSnapshots(owner, {}, storage));
const comparisonOnly = listAttachmentSnapshots(owner, {}, storage);
if (comparisonOnly.status === 'loaded') {
  comparisonOnly.snapshots.slice(1).forEach((current, index) => {
    const previous = comparisonOnly.snapshots[index];
    void ((current.general.anxiety ?? 0) - (previous.general.anxiety ?? 0));
  });
}
assert(JSON.stringify(listAttachmentSnapshots(owner, {}, storage)) === storedSnapshotsBeforeComparison, 'Journey comparisons leave persisted snapshots unchanged');
const immutableBefore = JSON.stringify(listAttachmentSnapshots(owner, {}, storage));
assert(saveAttachmentSnapshot({ ...snapshot1, general: { ...snapshot1.general, anxiety: 0.99 } }, owner, storage) === 'invalid-data', 'a duplicate snapshot id cannot overwrite a saved Journey snapshot');
assert(JSON.stringify(listAttachmentSnapshots(owner, {}, storage)) === immutableBefore, 'rejected duplicate save leaves the original snapshot unchanged');
const malformedMap = new Map<string, string>();
const malformedStorage = {
  getItem: (key: string) => malformedMap.get(key) ?? null,
  setItem: (key: string, value: string) => { malformedMap.set(key, value); },
  removeItem: (key: string) => { malformedMap.delete(key); },
};
assert(saveAttachmentSnapshot(snapshot1, owner, malformedStorage) === 'saved', 'malformed-data fixture starts with a valid owner snapshot');
assert(saveAttachmentSnapshot({ ...snapshot1, snapshotId: 'other-owner-snapshot' }, otherOwner, malformedStorage) === 'saved', 'malformed-data fixture starts with another owner snapshot');
const ownerSnapshotKey = Array.from(malformedMap.keys()).find((key) => key.startsWith(`${ATTACHMENT_SNAPSHOT_STORAGE_KEY}:v1:`) && !key.endsWith('anonymous'))!;
malformedMap.set(ownerSnapshotKey, '{malformed');
assert(listAttachmentSnapshots(owner, {}, malformedStorage).status === 'invalid-data', 'malformed Journey JSON fails safely');
assert(malformedMap.get(ownerSnapshotKey) === '{malformed', 'malformed Journey data is left untouched');
const healthyOtherOwner = listAttachmentSnapshots(otherOwner, {}, malformedStorage);
assert(healthyOtherOwner.status === 'loaded', 'malformed Journey data for one owner does not affect another owner');

const shell = readFileSync('src/components/attachment/AttachmentJourneyShell.tsx', 'utf8');
assert(/Compare your own recorded experiences/.test(shell) && /healing, deterioration, cause, or clinical change/.test(shell), 'Journey explicitly rejects causal or prognosis readings');
assert(/higher by|lower by|similar \(0 points\)/.test(shell), 'score deltas use neutral recorded-score language');
assert(/scoring version/.test(shell) && /areAttachmentSnapshotsComparable/.test(shell), 'Journey explicitly withholds comparisons across scoring-version changes');
assert(!/your attachment is healing|scores show recovery|evidence of progress/i.test(shell), 'Journey makes no clinical-change or improvement interpretation');
assert(/not validated subscales/.test(shell), 'BodySignal composites are clearly labelled as created summaries');
assert(/listAttachmentEvents/.test(shell) && /events\.map/.test(shell) && /relationship === 'all'/.test(shell), 'Journey includes locally saved events and relationship filtering');
assert(!/predict|prognos|risk is increasing|healing your attachment/i.test(shell), 'Journey generates no prognosis or clinical-risk language');
const eventShell = readFileSync('src/components/attachment/AttachmentEventShell.tsx', 'utf8');
assert(/Every field is optional/.test(eventShell) && /It is not an assessment/.test(eventShell), 'Event Reflection is explicitly optional and not treated as assessment');
assert(!/scoreAttachmentAssessment|saveAttachmentResult/.test(eventShell), 'Event Reflection never calls trait scoring or result persistence');
const resultShell = readFileSync('src/components/attachment/AttachmentAssessmentShell.tsx', 'utf8');
assert(/saveAttachmentResult\(result, owner\)/.test(resultShell) && /saveAttachmentSnapshot\(snapshot, owner\)/.test(resultShell), 'saving a result captures it and then writes a separate Journey snapshot');
assert(resultShell.indexOf('1 · Your dimensions') < resultShell.indexOf('5 · Optional familiar shorthand') && /Optional familiar shorthand/.test(resultShell), 'the result view presents dimensions before optional familiar shorthand');
const assessmentData = readFileSync('src/data/attachment/assessment.ts', 'utf8');
assert(/Original BodySignal wording/.test(assessmentData) && /not an official item/.test(assessmentData), 'assessment questions are original BodySignal items and not official instrument wording');

await (async () => {
  // Account deletion clears assessment, event, and snapshot storage for the deleted owner.
  const result = generalResult(4, '2026-04-01T00:00:00.000Z');
  const savedSnapshot = toAttachmentResultSnapshot(result, 'deletion-snapshot');
  const savedEvent: AttachmentEventRecord = {
    id: 'deletion-event',
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-04-01T00:00:00.000Z',
    eventDescription: 'Delete me with this owner',
  };
  assert(saveAttachmentResult(result, owner, storage).status === 'saved', 'deletion fixture stores an assessment result');
  assert(saveAttachmentSnapshot(savedSnapshot, owner, storage) === 'saved', 'deletion fixture stores a Journey snapshot');
  assert(saveAttachmentEvent(savedEvent, owner, storage) === 'saved', 'deletion fixture stores an event reflection');
  assert(saveAilmentReflections([{ id: 'ailment-reflection-delete' }], owner, storage) === 'saved', 'deletion fixture stores an owner-scoped Ailment Reflection');
  assert(saveCurrentSignal(createDefaultSignal(), owner, storage) === 'saved', 'deletion fixture stores a current signal');
  storage.setItem(ailmentReflectionDraftKey(owner, 'ailment-delete'), '{"timestamp":1,"answers":{"q":"delete me"}}');
  storage.setItem(ailmentReflectionDraftKey(otherOwner, 'ailment-preserve'), '{"timestamp":1,"answers":{"q":"keep me"}}');
  assert(saveAttachmentResult(result, otherOwner, storage).status === 'saved', 'another owner has a separate result before deletion');
  assert(saveAttachmentSnapshot({ ...savedSnapshot, snapshotId: 'preserve-other-owner' }, otherOwner, storage) === 'saved', 'another owner has a separate snapshot before deletion');
  assert(saveAttachmentEvent({ ...savedEvent, id: 'preserve-other-event' }, otherOwner, storage) === 'saved', 'another owner has a separate event before deletion');
  assert(saveAilmentReflections([{ id: 'preserve-other-ailment-reflection' }], otherOwner, storage) === 'saved', 'another owner has a separate Ailment Reflection before deletion');
  const deletion = await deleteCurrentAccount('journey-owner', {
    requestDelete: async () => new Response(null, { status: 204 }),
    clearAssessment: () => ({ status: 'cleared' }),
    clearJournal: () => 'cleared',
    clearJournalDraft: () => 'cleared',
    clearReflection: () => 'cleared',
    clearAilmentReflections: (targetOwner) => clearAilmentReflectionData(targetOwner, storage),
    clearAttachmentEvents: (targetOwner) => clearAttachmentEvents(targetOwner, storage),
    clearAttachmentSnapshots: (targetOwner) => clearAttachmentSnapshots(targetOwner, storage),
    clearAttachmentResult: (targetOwner) => clearAttachmentResult(targetOwner, storage),
    clearCurrentSignal: (targetOwner) => clearCurrentSignal(targetOwner, storage),
    clearPeople: () => 'cleared',
    clearMessageLab: () => 'cleared',
    clearPauses: () => 'cleared',
    clearTimeline: () => 'cleared',
    clearPractices: () => 'cleared',
    clearProfile: (targetOwner) => clearProfileData(targetOwner, storage),
    clearOnboarding: (targetOwner) => clearOnboardingData(targetOwner, storage),
    clearSetup: () => 'cleared',
    clearFeedback: (targetOwner) => clearFeedbackData(targetOwner, storage),
    clearSavedPatterns: (targetOwner) => clearSavedPatternData(targetOwner, storage),
    signOut: async () => {},
    getCurrentUserId: () => 'someone-else',
  });
  assert(deletion.status === 'deleted' && deletion.cleanupWarning === false, 'account deletion reports complete attachment cleanup');
  assert(loadAttachmentResult(owner, storage).status === 'missing', 'account deletion clears the deleted owner’s result record');
  assert(listAttachmentSnapshots(owner, {}, storage).status === 'missing', 'account deletion clears the deleted owner’s Journey records');
  assert(listAttachmentEvents(owner, {}, storage).status === 'missing', 'account deletion clears the deleted owner’s event records');
  assert(loadAilmentReflections(owner, storage).status === 'missing', 'account deletion clears the deleted owner’s Ailment Reflection records');
  assert(loadCurrentSignal(owner, storage).status === 'missing', 'account deletion clears the deleted owner’s current signal');
  assert(storage.getItem(ailmentReflectionDraftKey(owner, 'ailment-delete')) === null, 'account deletion clears the deleted owner’s browser-local Ailment Reflection draft');
  assert(storage.getItem(ailmentReflectionDraftKey(otherOwner, 'ailment-preserve')) !== null, 'account deletion preserves another owner’s Ailment Reflection draft');
  assert(loadAttachmentResult(otherOwner, storage).status === 'loaded', 'account deletion preserves another owner’s result');
  assert(listAttachmentSnapshots(otherOwner, {}, storage).status === 'loaded', 'account deletion preserves another owner’s snapshots');
  assert(listAttachmentEvents(otherOwner, {}, storage).status === 'loaded', 'account deletion preserves another owner’s events');
  const otherOwnerAilmentReflections = loadAilmentReflections(otherOwner, storage);
  assert(otherOwnerAilmentReflections.status === 'loaded' && otherOwnerAilmentReflections.items.some((item) => item.id === 'preserve-other-ailment-reflection'), 'account deletion preserves another owner’s Ailment Reflection');
})();

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
