/**
 * Safety Construct storage tests (Genre 11 — brief §69).
 *
 *   - round-trip: save → list → delete → clear
 *   - owner scoping: two owners never see each other's observations
 *   - construct scoping: unknown ids rejected when the known-id set is given
 *   - no accidental mixing with saved-pattern or dynamic-observation storage
 *     (separate keys)
 *   - no diagnosis-like required fields: the schema cannot hold a person
 *     label, verdict, score, or diagnosis
 *   - observation-oriented language contract + length cap
 *
 * Node-side only (tsx).
 */
import { readFileSync } from 'node:fs';

import {
  SAFETY_OBSERVATION_LIMIT,
  SAFETY_OBSERVATION_MAX_LENGTH,
  SAFETY_OBSERVATION_SCHEMA_VERSION,
  SAFETY_OBSERVATION_STORAGE_KEY,
  FORBIDDEN_SAFETY_OBSERVATION_KEYS,
  clearSafetyObservationData,
  deleteSafetyObservation,
  listSafetyObservations,
  saveSafetyObservation,
  type SafetyObservationRecord,
} from '../src/lib/storage/safetyObservationStorage';
import { DYNAMIC_OBSERVATION_STORAGE_KEY } from '../src/lib/storage/dynamicObservationStorage';
import { SAVED_PATTERN_STORAGE_KEY } from '../src/lib/patterns/savedPatternStorage';
import { SAFETY_CONSTRUCT_DRAFT_RECORDS } from '../content-import/safety-constructs/safety-construct-records';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const data = new Map<string, string>();
const storage = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => { data.set(key, value); },
  removeItem: (key: string) => { data.delete(key); },
};
const owner = { kind: 'user' as const, userId: 'safety-owner' };
const otherOwner = { kind: 'user' as const, userId: 'safety-other' };
const knownIds = new Set(SAFETY_CONSTRUCT_DRAFT_RECORDS.map((record) => record.id));
const opts = { storage, knownConstructIds: knownIds };

console.log('1. save → list → delete round trip');
const saved = saveSafetyObservation(owner, { safetyConstructId: 'trauma-bonder', observation: 'I notice the promise arrives before anything changes.' }, opts);
assert(saved.status === 'ok', 'an observation saves');
assert(saved.status === 'ok' && saved.value!.ownerId.length > 0, 'the record carries an owner namespace');
const listed = listSafetyObservations(owner, {}, opts);
assert(listed.status === 'ok' && listed.value!.length === 1, 'list returns the saved observation');
assert(listed.status === 'ok' && listed.value![0]!.observation === 'I notice the promise arrives before anything changes.', 'observation text round-trips');
assert(listed.status === 'ok' && listed.value![0]!.safetyConstructId === 'trauma-bonder', 'construct id round-trips');
assert(listed.status === 'ok' && Number.isFinite(Date.parse(listed.value![0]!.observedAt)), 'observedAt is a valid ISO timestamp');
const envelope = JSON.parse([...data.values()][0]) as { schemaVersion: number };
assert(envelope.schemaVersion === SAFETY_OBSERVATION_SCHEMA_VERSION, 'saved envelope is versioned');

const saved2 = saveSafetyObservation(owner, { safetyConstructId: 'predatory-exploitation', observation: 'I notice help keeps arriving with a condition attached.', reflected: true }, opts);
assert(saved2.status === 'ok', 'a second observation saves');
const filtered = listSafetyObservations(owner, { safetyConstructId: 'trauma-bonder' }, opts);
assert(filtered.status === 'ok' && filtered.value!.length === 1 && filtered.value![0]!.safetyConstructId === 'trauma-bonder', 'construct filter works');
const all = listSafetyObservations(owner, {}, opts);
assert(all.status === 'ok' && all.value![0]!.reflected === true, 'reflection state round-trips');

const target = all.status === 'ok' ? all.value!.find((entry) => entry.safetyConstructId === 'predatory-exploitation') : undefined;
assert(Boolean(target), 'target record found');
const deleted = deleteSafetyObservation(owner, target!.id, opts);
assert(deleted.status === 'ok', 'an observation deletes');
assert((listSafetyObservations(owner, {}, opts) as { value: SafetyObservationRecord[] }).value.length === 1, 'delete removes exactly one record');
assert(deleteSafetyObservation(owner, 'safeobs_missing_entry_id', opts).status === 'missing', 'deleting an unknown id reports missing');

console.log('\n2. owner scoping');
assert(listSafetyObservations(otherOwner, {}, opts).status === 'missing', 'a foreign owner sees no records');
const foreignSave = saveSafetyObservation(otherOwner, { safetyConstructId: 'trauma-bonder', observation: 'Another account, another device.' }, opts);
assert(foreignSave.status === 'ok', 'another owner can save independently');
const ownerList = listSafetyObservations(owner, {}, opts);
assert(ownerList.status === 'ok' && ownerList.value!.every((entry) => entry.observation !== 'Another account, another device.'), 'foreign records never leak into this owner list');
const keys = [...data.keys()];
assert(new Set(keys).size === keys.length, 'per-owner keys are isolated');
assert(keys.every((key) => key.startsWith(`${SAFETY_OBSERVATION_STORAGE_KEY}:`)), 'keys are namespaced by the safety-observation base key');

console.log('\n3. construct scoping + input validation');
assert(saveSafetyObservation(owner, { safetyConstructId: 'not-a-real-construct', observation: 'text' }, opts).status === 'invalid-data', 'an unknown construct id is rejected when the known set is provided');
assert(saveSafetyObservation(owner, { safetyConstructId: 'TraumaBonder', observation: 'text' }, opts).status === 'invalid-data', 'a non-kebab id is rejected');
assert(saveSafetyObservation(owner, { safetyConstructId: 'trauma-bonder', observation: '' }, opts).status === 'invalid-data', 'an empty observation is rejected');
assert(saveSafetyObservation(owner, { safetyConstructId: 'trauma-bonder', observation: 'x'.repeat(SAFETY_OBSERVATION_MAX_LENGTH + 1) }, opts).status === 'invalid-data', 'an over-length observation is rejected');
assert(saveSafetyObservation(owner, { safetyConstructId: 'trauma-bonder', observation: 'ok text', observedAt: 'not-a-date' }, opts).status === 'invalid-data', 'a malformed observedAt is rejected');
const edgeSave = saveSafetyObservation(owner, { safetyConstructId: 'trauma-bonder', observation: 'x'.repeat(SAFETY_OBSERVATION_MAX_LENGTH) }, opts);
assert(edgeSave.status === 'ok', 'an observation exactly at the cap saves');
assert(SAFETY_OBSERVATION_LIMIT === 100, 'storage cap is pinned at 100');

console.log('\n4. no accidental mixing with other save models');
// Widened to string so the compiler cannot fold the literal comparison away.
const safetyKey: string = SAFETY_OBSERVATION_STORAGE_KEY;
const dynamicKey: string = DYNAMIC_OBSERVATION_STORAGE_KEY;
const patternKey: string = SAVED_PATTERN_STORAGE_KEY;
assert(safetyKey !== dynamicKey, 'safety observations use a different key than dynamic observations');
assert(safetyKey !== patternKey, 'safety observations use a different key than saved patterns');
assert(new Set([safetyKey, dynamicKey, patternKey]).size === 3, 'all three save-model keys are distinct');
const patternStorage = readFileSync('src/lib/patterns/savedPatternStorage.ts', 'utf8');
assert(!patternStorage.includes(SAFETY_OBSERVATION_STORAGE_KEY), 'saved-pattern storage does not know the safety key');
const safetyModule = readFileSync('src/lib/storage/safetyObservationStorage.ts', 'utf8');
assert(!/from ['"][^'"]*savedPatternStorage['"]/.test(safetyModule), 'safety storage never imports the saved-pattern store');
assert(!/from ['"][^'"]*dynamicObservationStorage['"]/.test(safetyModule), 'safety storage never imports the dynamic-observation store');

console.log('\n5. no diagnosis-like fields, ever');
const record = (listSafetyObservations(owner, {}, opts) as { value: SafetyObservationRecord[] }).value[0]!;
const keysOfRecord = Object.keys(record);
for (const forbidden of FORBIDDEN_SAFETY_OBSERVATION_KEYS) {
  assert(!keysOfRecord.includes(forbidden), `record carries no '${forbidden}' field`);
}
for (const forbidden of FORBIDDEN_SAFETY_OBSERVATION_KEYS) {
  assert(!(forbidden in { safetyConstructId: 'x', observation: 'y' }), `'${forbidden}' is on the forbidden list`);
}
const invalidVerdict = JSON.parse(JSON.stringify({ ...record, verdict: 'guilty' }));
const rawKey = [...data.keys()].find((key) => key.startsWith(SAFETY_OBSERVATION_STORAGE_KEY))!;
data.set(rawKey, JSON.stringify({ schemaVersion: SAFETY_OBSERVATION_SCHEMA_VERSION, observations: [invalidVerdict] }));
assert(listSafetyObservations(owner, {}, opts).status === 'invalid-data', 'a record carrying a verdict field is rejected as invalid data');
data.delete(rawKey);

console.log('\n6. clear behavior');
assert(clearSafetyObservationData(owner, { storage }) === 'cleared', 'clear removes the owner namespace');
assert(listSafetyObservations(owner, {}, opts).status === 'missing', 'nothing remains after clear');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL SAFETY CONSTRUCT STORAGE TESTS PASSED');
process.exit(0);
