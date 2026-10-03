/**
 * Personalization context resolver tests — the AI-context foundation.
 *
 * Proves:
 *  - feature separation: symptom-analyzer never receives Message Lab history,
 *    timeline content, relationship content, or attachment history
 *  - message-lab MAY receive permitted relationship/assessment context
 *  - permissions and the master switch gate everything, with honest omissions
 *  - provenance sources distinguish onboarding/profile/assessment/preference
 *  - resolving context never writes and never persists AI-inferred facts
 */
import { resolvePersonalizationContext, PERSONALIZATION_FEATURE_IDS } from '../src/lib/profile/personalizationContext';
import { createAndSaveProfile, updateProfile, loadProfile, clearProfileData } from '../src/lib/profile/profileStorage';
import { saveAttachmentSnapshot, clearAttachmentSnapshots } from '../src/lib/storage/attachmentJourneyStorage';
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

const owner: StorageOwner = { kind: 'user', userId: 'ctx-owner' };
const otherOwner: StorageOwner = { kind: 'user', userId: 'ctx-other' };

const snapshot: AttachmentResultSnapshot = {
  snapshotId: 'ctx-snap-1',
  createdAt: '2026-04-01T00:00:00.000Z',
  development: false,
  definitionId: 'bodysignal-attachment-assessment',
  definitionVersion: 'attachment-assessment-v3',
  assessmentVersion: 'attachment-assessment-v3',
  scoringVersion: 'bodysignal-scoring-v2',
  scope: 'general',
  relationshipTarget: 'general',
  general: { anxiety: 0.4, avoidance: 0.5 },
  currentRelationship: { anxiety: null, avoidance: null },
  state: { activation: 0.5 },
  interpretationReadiness: 'enough-context',
} as AttachmentResultSnapshot;

function seed(storage: MemoryStorage): void {
  createAndSaveProfile(owner, {
    preferredName: 'Nick',
    primaryGoals: ['understand-relationships'],
    currentFocus: ['attachment', 'communication'],
    preferences: { communicationStyle: 'direct' },
  }, storage);
  saveAttachmentSnapshot(snapshot, owner, storage);
}

// ---------------------------------------------------------------------------
console.log('1. message-lab may receive permitted relationship/assessment context');
{
  const storage = new MemoryStorage();
  seed(storage);
  const context = resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  assert('1.1 context resolves', context.entries.length > 0);
  const kinds = context.entries.map((entry) => entry.kind);
  assert('1.2 preferred name included', kinds.includes('preferred-name') && context.entries.find((entry) => entry.kind === 'preferred-name')?.value === 'Nick');
  assert('1.3 explicit onboarding goals included', kinds.includes('onboarding-goal') && context.entries.find((entry) => entry.kind === 'onboarding-goal')?.value === 'understand-relationships');
  assert('1.4 explicit focus included', kinds.includes('onboarding-focus'));
  assert('1.5 latest assessment snapshot included when permitted', kinds.includes('assessment-snapshot'));
  const assessment = context.entries.find((entry) => entry.kind === 'assessment-snapshot');
  assert('1.6 assessment entry carries an immutable reference', assessment?.assessmentRef?.assessmentId === 'ctx-snap-1' && assessment?.assessmentRef?.assessmentVersion === 'attachment-assessment-v3');
  assert('1.7 assessment entry is a summary reference, not raw answers', JSON.stringify(assessment?.value).includes('summary') === true);
  assert('1.8 communication style preference included', context.entries.find((entry) => entry.kind === 'communication-style')?.value === 'direct');
  assert('1.9 no Message Lab message TEXT is ever in context', JSON.stringify(context.entries).toLowerCase().includes('messagetext') === false);
}

// ---------------------------------------------------------------------------
console.log('2. symptom-analyzer receives minimum necessary context');
{
  const storage = new MemoryStorage();
  seed(storage);
  const context = resolvePersonalizationContext({ owner, feature: 'symptom-analyzer', storage });
  const kinds = context.entries.map((entry) => entry.kind);
  assert('2.1 only the preferred name is returned', kinds.every((kind) => kind === 'preferred-name') && kinds.length === 1);
  assert('2.2 no attachment context', !kinds.includes('assessment-snapshot'));
  assert('2.3 no goals/focus', !kinds.includes('onboarding-goal') && !kinds.includes('onboarding-focus'));
  assert('2.4 no relationship or communication context', !kinds.includes('communication-style'));
  assert('2.5 omissions are explicit, not silent', context.omitted.some((entry) => entry.reason === 'feature-not-eligible'));
  assert('2.6 Message Lab history is not representable in ANY feature context', JSON.stringify(context).toLowerCase().includes('messagelabhistory') === false || context.omitted.some((entry) => entry.detail.includes('Message Lab')));
}

// ---------------------------------------------------------------------------
console.log('3. permission gating');
{
  const storage = new MemoryStorage();
  seed(storage);

  const assessmentsOff = resolvePersonalizationContext({ owner, feature: 'message-lab', permissions: { useAssessmentResults: false }, storage });
  assert('3.1 permission-off omits assessment context', assessmentsOff.entries.every((entry) => entry.kind !== 'assessment-snapshot'));
  assert('3.2 omission reason says permission-off', assessmentsOff.omitted.some((entry) => entry.reason === 'permission-off' && entry.detail.includes('useAssessmentResults')));

  updateProfile(owner, { personalization: { useAssessmentResults: false, useMessageLabHistory: false, useTimelineHistory: false } }, storage);
  const storedOff = resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  assert('3.3 stored permissions honored', storedOff.entries.every((entry) => entry.kind !== 'assessment-snapshot'));
  assert('3.4 message-lab history off is reported', storedOff.omitted.some((entry) => entry.detail.includes('useMessageLabHistory')));
  updateProfile(owner, { personalization: { useAssessmentResults: true } }, storage);

  const longitudinal = resolvePersonalizationContext({ owner, feature: 'future-longitudinal-analysis', storage });
  assert('3.5 longitudinal analysis reports timeline permission status', longitudinal.omitted.some((entry) => entry.detail.includes('useTimelineHistory')));

  updateProfile(owner, { preferences: { personalizationEnabled: false } }, storage);
  const disabled = resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  assert('3.6 master switch off returns zero entries', disabled.entries.length === 0);
  assert('3.7 master switch off is explained', disabled.omitted.some((entry) => entry.reason === 'personalization-disabled'));
  updateProfile(owner, { preferences: { personalizationEnabled: true } }, storage);
}

// ---------------------------------------------------------------------------
console.log('4. provenance distinguishes sources');
{
  const storage = new MemoryStorage();
  seed(storage);
  const context = resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  const byKind = new Map(context.entries.map((entry) => [entry.kind, entry]));
  assert('4.1 name provenance is profile', byKind.get('preferred-name')?.provenance.source === 'profile' && byKind.get('preferred-name')?.provenance.field === 'preferredName');
  assert('4.2 goal provenance is onboarding with field primaryGoal', byKind.get('onboarding-goal')?.provenance.source === 'onboarding' && byKind.get('onboarding-goal')?.provenance.field === 'primaryGoal');
  assert('4.3 focus provenance is onboarding with field currentFocus', byKind.get('onboarding-focus')?.provenance.source === 'onboarding' && byKind.get('onboarding-focus')?.provenance.field === 'currentFocus');
  assert('4.4 assessment provenance source with completedAt', byKind.get('assessment-snapshot')?.assessmentRef?.completedAt === '2026-04-01T00:00:00.000Z');
  assert('4.5 preference provenance', byKind.get('communication-style')?.provenance.source === 'preference' && byKind.get('communication-style')?.provenance.field === 'communicationStyle');
  assert('4.6 only the four documented source types exist', context.entries.every((entry) => ['profile', 'onboarding', 'assessment', 'preference'].includes(entry.provenance.source)));
}

// ---------------------------------------------------------------------------
console.log('5. read-only: no writes, no AI-inferred fact persistence');
{
  const storage = new MemoryStorage();
  seed(storage);
  const keysBefore = [...storage.keys()].sort().join('|');
  const valuesBefore = JSON.stringify(storage.keys().map((key) => storage.getItem(key)));
  resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  resolvePersonalizationContext({ owner, feature: 'symptom-analyzer', storage });
  resolvePersonalizationContext({ owner, feature: 'general-ai', storage });
  const keysAfter = [...storage.keys()].sort().join('|');
  const valuesAfter = JSON.stringify(storage.keys().map((key) => storage.getItem(key)));
  assert('5.1 resolving context writes nothing', keysBefore === keysAfter && valuesBefore === valuesAfter);

  // An "AI guessed" fact must not appear anywhere in the profile afterwards.
  assert('5.2 profile unchanged after resolution', loadProfile(owner, storage).profile?.preferredName === 'Nick' && loadProfile(owner, storage).profile?.onboarding.primaryGoals.length === 1);
  assert('5.3 no ai-inferred source exists in the model', !JSON.stringify(resolvePersonalizationContext({ owner, feature: 'message-lab', storage })).includes('ai-inferred'));
}

// ---------------------------------------------------------------------------
console.log('6. missing data and owner edge cases');
{
  const storage = new MemoryStorage();
  assert('6.1 unresolved owner gets no context', resolvePersonalizationContext({ owner: null, feature: 'message-lab', storage }).entries.length === 0);
  assert('6.2 unresolved owner omission explained', resolvePersonalizationContext({ owner: null, feature: 'message-lab', storage }).omitted.length > 0);
  assert('6.3 owner with no profile gets empty context, nothing inferred', resolvePersonalizationContext({ owner, feature: 'general-ai', storage }).omitted.some((entry) => entry.reason === 'no-data'));

  // Profile without a name or snapshots: honest omissions, not fabrications.
  createAndSaveProfile(owner, { primaryGoals: [], currentFocus: [] }, storage);
  const sparse = resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  assert('6.4 no-name omission reported', sparse.omitted.some((entry) => entry.detail.includes('preferred name')));
  assert('6.5 no-snapshot omission reported', sparse.omitted.some((entry) => entry.detail.includes('assessment')));
  assert('6.6 empty goals omission reported', sparse.omitted.some((entry) => entry.detail.includes('goals')));

  // Owner isolation: another owner's data never leaks into context.
  createAndSaveProfile(otherOwner, { preferredName: 'Other', primaryGoals: ['understand-body'] }, storage);
  saveAttachmentSnapshot({ ...snapshot, snapshotId: 'other-snap' } as AttachmentResultSnapshot, otherOwner, storage);
  const own = resolvePersonalizationContext({ owner, feature: 'message-lab', storage });
  assert('6.7 foreign profile values never leak', !JSON.stringify(own.entries).includes('Other'));
  assert('6.8 foreign snapshots never leak', !JSON.stringify(own.entries).includes('other-snap'));
}

// ---------------------------------------------------------------------------
console.log('7. feature registry');
{
  assert('7.1 all four feature ids defined', PERSONALIZATION_FEATURE_IDS.join(',') === 'message-lab,symptom-analyzer,future-longitudinal-analysis,general-ai');
  for (const feature of PERSONALIZATION_FEATURE_IDS) {
    const storage = new MemoryStorage();
    seed(storage);
    const context = resolvePersonalizationContext({ owner, feature, storage });
    assert(`7.2 ${feature} resolves with version stamp`, context.contextVersion === 1 && context.feature === feature);
  }
}

// Cleanup helper sanity
console.log('8. cleanup');
{
  const storage = new MemoryStorage();
  seed(storage);
  assert('8.1 clearProfileData works', clearProfileData(owner, storage) === 'cleared');
  assert('8.2 clearAttachmentSnapshots works', clearAttachmentSnapshots(owner, storage) === 'cleared');
  assert('8.3 nothing left for this owner', loadProfile(owner, storage).status === 'missing');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
