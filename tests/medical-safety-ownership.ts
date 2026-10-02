/**
 * Medical-safety block ownership audit.
 *
 * The Safety panel is the most safety-critical rendered surface, so shared or
 * inherited safety wording matters. This test pins:
 *  1. structural validity of every medical_safety block
 *  2. ownership coverage (every record owns a condition-appropriate block)
 *  3. the surviving multi-record (shared) safety clusters, so duplicate
 *     ownership drift is detected rather than silently spreading
 *  4. condition-specific guards on the records whose shared/inherited blocks
 *     were repaired (pneumonia, lung-problems, stroke, headache, appetite-loss,
 *     gout, psoriatic-arthritis, septic-arthritis, shoulder-tension)
 *  5. no machine-corruption artifact anywhere in safety text
 *  6. identity integrity
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  clusterSafetyBlocks,
  getRecordsUsingGenericSafety,
  findCorruptedSafetyText,
} from '../src/lib/ailments/contentSafety';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) {
    console.log('  ok  -', message);
  } else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const CORE_PATH = join(process.cwd(), 'src/data/ailments-core.json');
const DETAIL_DIR = join(process.cwd(), 'src/data/ailments');
const EXPECTED_CORE_COUNT = 133;
const EXPECTED_DETAIL_COUNT = 133;
const STANDARD_DISCLAIMER_FRAGMENT = 'This app is for education and self-reflection only.';

const cores = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;
const coreById = new Map<string, any>(cores.map((c) => [c.id, c]));
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details = new Map<string, any>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) details.set(r.id, r);
}

// Every record now owns a condition-appropriate block: the generic enrichment
// fallback exists only as a last-resort safety net, not as a routable block.
const KNOWN_NO_BLOCK: string[] = [];

// Shared-block clusters. Pinned so a new record quietly joining a cluster (or a
// cluster silently absorbing unrelated conditions) fails the test. Only
// same-family reuse remains; every previously-suspicious cluster was repaired.
const KNOWN_SHARED_CLUSTERS: Array<{ members: string[]; verdict: string }> = [
  { members: ['weight-arms', 'weight-belly', 'weight-hips', 'weight-thighs'], verdict: 'same-family, appropriate' },
  { members: ['eye-farsighted', 'eye-nearsighted'], verdict: 'same-family, appropriate' },
];

// Records whose shared/inherited block was repaired in this pass.
const RESOLVED_SAFETY_RECORDS = [
  'pneumonia',
  'lung-problems',
  'heart-palpitations',
  'stroke',
  'headache',
  'appetite-loss',
  'stomach-intestinal-problems',
  'gout',
  'psoriatic-arthritis',
  'septic-arthritis',
  'shoulder-tension',
];

const records = [...details.values()];
const blobOf = (id: string) => JSON.stringify(details.get(id)?.medical_safety ?? {});

console.log('--- Medical Safety Ownership Tests ---\n');

// 1. Identity integrity.
assert(cores.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${cores.length})`);
assert(details.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${details.size})`);
assert([...details.keys()].every((id) => coreById.has(id)), 'no orphan details');
assert([...coreById.keys()].every((id) => details.has(id)), 'no no-detail cores');

// 2. Structural validity of every block.
let withBlock = 0;
let invalid = 0;
for (const detail of details.values()) {
  const m = detail?.medical_safety;
  if (!m) continue;
  withBlock++;
  const arraysOk = ['critical_alerts', 'seek_immediate_care_if', 'schedule_care_if'].every(
    (k) => Array.isArray(m[k]) && m[k].length > 0 && m[k].every((s: unknown) => typeof s === 'string' && s.trim().length > 0)
  );
  const stringsOk =
    typeof m.self_care_allowed_if === 'string' &&
    m.self_care_allowed_if.trim().length > 0 &&
    typeof m.do_not_ignore === 'string' &&
    m.do_not_ignore.trim().length > 0 &&
    typeof m.disclaimer === 'string' &&
    m.disclaimer.includes(STANDARD_DISCLAIMER_FRAGMENT);
  if (!arraysOk || !stringsOk) {
    invalid++;
    console.error(`     • ${detail.id} has a structurally invalid medical_safety block`);
  }
}
assert(invalid === 0, `every medical_safety block is structurally valid (${withBlock} blocks checked, ${invalid} invalid)`);
assert(
  withBlock === EXPECTED_DETAIL_COUNT - KNOWN_NO_BLOCK.length,
  `every record owns an authored safety block (${withBlock}/${EXPECTED_DETAIL_COUNT})`
);

const noBlock = records.filter((d) => !d?.medical_safety).map((d) => d.id);
assert(
  JSON.stringify(noBlock.slice().sort()) === JSON.stringify(KNOWN_NO_BLOCK.slice().sort()),
  `records without an owned block are exactly the known list (${noBlock.join(', ') || 'none'})`
);

// 3. Shared clusters are exactly the pinned set (via the shared safety module).
const multi = clusterSafetyBlocks(records)
  .filter((cluster) => cluster.count > 1)
  .map((cluster) => cluster.members.map((m) => m.id));
assert(multi.length === KNOWN_SHARED_CLUSTERS.length, `shared safety clusters == pinned count (${multi.length})`);
for (const known of KNOWN_SHARED_CLUSTERS) {
  const found = multi.find((ids) => JSON.stringify(ids.slice().sort()) === JSON.stringify(known.members.slice().sort()));
  assert(!!found, `shared cluster ${known.members.join(' + ')} unchanged (${known.verdict})`);
}
assert(
  multi.every((ids) => ids.every((id) => coreById.has(id))),
  'every shared-cluster member is a live core record'
);

// 4. Condition-specific repairs.
{
  // Pneumonia must not carry cardiac/palpitations lines or offer self-care for
  // a stress-symptom it does not own.
  const p = blobOf('pneumonia');
  assert(!/skipping beats|palpitations/i.test(p), 'pneumonia no longer contains palpitation-specific text');
  assert(!/stress-induced chest tightness/i.test(p), 'pneumonia no longer offers "stress-induced chest tightness" self-care');
  assert(!/radiating to the arm|jaw, or back/i.test(p), 'pneumonia no longer carries cardiac radiation red flags');
  assert(/trouble breathing|breathing difficulty/i.test(p), 'pneumonia keeps breathing-difficulty red flags');
  assert(/confusion|drowsy/i.test(p), 'pneumonia keeps confusion/drowsiness red flags');
  assert(/cannot keep fluids down|dehydration/i.test(p), 'pneumonia keeps hydration red flags');
}
{
  const l = blobOf('lung-problems');
  assert(!/skipping beats|palpitations/i.test(l), 'lung-problems no longer inherits palpitation-specific self-care');
  assert(/coughing up blood/i.test(l), 'lung-problems keeps coughing-up-blood red flag');
  assert(/blue|bluish|gray/i.test(l), 'lung-problems keeps cyanosis red flag');
  assert(/sudden/i.test(l), 'lung-problems keeps sudden-onset breathing red flags');
}
{
  const h = blobOf('heart-palpitations');
  assert(/chest pain/i.test(h), 'heart-palpitations retains chest-pain red flag');
  assert(/faint|lightheaded/i.test(h), 'heart-palpitations retains fainting/lightheaded red flag');
  assert(/fluttering|irregular/i.test(h), 'heart-palpitations retains rhythm warning');
}
{
  const s = blobOf('stroke');
  assert(!/mild, familiar headaches/i.test(s), 'stroke no longer offers mild-headache self-care');
  assert(!/jaw pain or clicking|TMJ/i.test(s), 'stroke no longer carries a jaw/TMJ schedule line');
  assert(/facial droop|FAST|face droop/i.test(s), 'stroke keeps FAST indicators');
  assert(/emergency|immediately/i.test(s), 'stroke keeps emergency framing');
  assert(/do not attempt self-care/i.test(s), 'stroke self-care field is an urgent-triage statement, not a self-care gate');
}
{
  const h = blobOf('headache');
  assert(/familiar mild headaches/i.test(h), 'headache retains mild-headache self-care guidance');
  assert(/fever and a stiff neck/i.test(h), 'headache adds fever + stiff-neck red flag');
  assert(/head injury/i.test(h), 'headache adds head-injury red flag');
  assert(/thunderclap/i.test(h), 'headache keeps thunderclap red flag');
  assert(!/jaw pain or clicking/i.test(h), 'headache no longer carries the jaw/TMJ schedule line');
}
{
  const a = blobOf('appetite-loss');
  assert(!/vomiting blood or material that looks like coffee grounds/i.test(a), 'appetite-loss no longer inherits the GI-bleed lead alert verbatim');
  assert(/cannot eat or drink|losing weight without trying/i.test(a), 'appetite-loss leads with appetite/weight red flags');
  assert(/dehydration/i.test(a), 'appetite-loss keeps dehydration red flag');
}
{
  const s = blobOf('stomach-intestinal-problems');
  assert(/vomiting blood|tarry/i.test(s), 'stomach-intestinal-problems keeps GI-bleed red flags (broad GI umbrella)');
  assert(/obstruction|abdominal pain/i.test(s), 'stomach-intestinal-problems keeps obstruction/pain framing');
}
for (const id of ['gout', 'psoriatic-arthritis', 'septic-arthritis', 'finger-thumb', 'finger-index']) {
  assert(!!details.get(id)?.medical_safety, `${id} now owns an authored safety block`);
}
{
  // The finger pair must no longer inherit unrelated musculoskeletal boilerplate.
  for (const id of ['finger-thumb', 'finger-index']) {
    const blob = blobOf(id);
    assert(!/bowel or bladder control|saddle/i.test(blob), `${id} safety drops unrelated cauda-equina boilerplate`);
    assert(!/mild, transient muscular strains/i.test(blob), `${id} safety drops the legacy generic pain default`);
    assert(/finger|thumb/i.test(blob), `${id} safety is written for the finger/thumb`);
  }
  assert(
    /thumb/i.test(blobOf('finger-thumb')) && /\bfinger\b/i.test(blobOf('finger-index')),
    'finger-thumb and finger-index each own condition-specific wording'
  );
}
{
  const g = blobOf('gout');
  assert(/infection|septic/i.test(g), 'gout safety raises the look-alike infection concern');
  assert(/first-ever|first attack/i.test(g), 'gout safety flags a first-ever attack for evaluation');
}
{
  const p = blobOf('psoriatic-arthritis');
  assert(/eye|vision/i.test(p), 'psoriatic-arthritis safety covers eye/vision symptoms');
  assert(/immunosuppress/i.test(p), 'psoriatic-arthritis safety covers immunosuppression/infection');
}
{
  const s = blobOf('septic-arthritis');
  assert(/emergency|urgent/i.test(s), 'septic-arthritis safety is emergency-framed');
  assert(!/gentle movement/i.test(s), 'septic-arthritis has no generic gentle-movement fallback');
  assert(!/thermal therapy|ice\/heat|heat and movement/i.test(s), 'septic-arthritis has no generic heat/ice fallback');
  assert(/do not rely on self-care/i.test(s), 'septic-arthritis self-care field withholds home management');
}
{
  const sh = blobOf('shoulder-tension');
  assert(!/bowel or bladder control|saddle/i.test(sh), 'shoulder-tension no longer carries cauda-equina red flags');
  assert(!/cauda equina/i.test(sh), 'shoulder-tension no longer mentions cauda equina');
  assert(/shoulder/i.test(sh), 'shoulder-tension safety is written for the shoulder');
}

// 5. No record carries the legacy generic pain default any more: every record
//    owns condition-appropriate self-care.
const genericFallback = getRecordsUsingGenericSafety(records);
assert(
  genericFallback.length === 0,
  `no record carries the legacy generic pain default (${genericFallback.join(', ') || 'none'})`
);
for (const id of RESOLVED_SAFETY_RECORDS) {
  assert(!genericFallback.includes(id), `${id} owns condition-specific self-care (not the generic default)`);
}

// 6. No corruption/softener artifact remains in any safety text (shared module).
const corrupted = findCorruptedSafetyText(records);
assert(corrupted.length === 0, `no corrupted "may contribute to" / paste artifact remains in safety text (${corrupted.length})`);
if (corrupted.length) corrupted.slice(0, 8).forEach((c) => console.error(`     • ${c.id}: ${c.rules.join(', ')}`));

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
