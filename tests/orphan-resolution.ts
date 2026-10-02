/**
 * Final orphan-detail resolution test (RESOLVED).
 *
 * The last core/detail linkage mismatch was the unreferenced rich detail
 * `weight-body-fat-distribution` (metabolic-and-endocrine-detail.json, never a
 * core owner in any commit). Resolution: its existing, supported
 * `structuredContent.locationSections` block was copied VERBATIM onto the
 * canonical `overweight` detail (so the general Overweight page now renders the
 * regional Belly/Hips/Thighs/Arms distribution panel), and the duplicate orphan
 * detail object was retired. No prose was authored, merged, or rewritten, and no
 * new core owner was created — the four regional weight cores stay the
 * deep-dive pages.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { groupAilmentReflectionPrompts } from '../src/lib/ailments/reflectionPrompts';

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

const RETIRED_ORPHAN = 'weight-body-fat-distribution';
const OWNER = 'overweight';
const OWNER_FILE = 'metabolic-and-endocrine-detail.json';
const EXPECTED_CORE_COUNT = 133;
const EXPECTED_DETAIL_COUNT = 133;

// The distribution regions the retired orphan's locationSections covered.
const EXPECTED_REGIONS = ['belly', 'hips', 'thighs', 'arms'];
// Exact counts of the transferred block (proves a verbatim copy, not a rewrite).
const EXPECTED_MEDICAL = 20;
const EXPECTED_SYMBOLIC = 12;
const EXPECTED_PROMPTS = 12;

// The four regional cores must remain independent, selectable deep-dive pages.
const REGIONAL_CORES = ['weight-belly', 'weight-hips', 'weight-thighs', 'weight-arms'];

const CORE = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;

const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const detailIds = new Map<string, number>();
const detailOwner = new Map<string, string>();
const detail = new Map<string, any>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) {
    detailIds.set(r.id, (detailIds.get(r.id) || 0) + 1);
    detail.set(r.id, r);
    if (!detailOwner.has(r.id)) detailOwner.set(r.id, f);
  }
}

const coreIds = new Set(CORE.map((c) => c.id));

console.log('--- Orphan Resolution (resolved) Tests ---\n');

// Library shape.
assert(CORE.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${CORE.length})`);
assert(detailIds.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${detailIds.size})`);

// The orphan identity is fully retired and never became a core.
assert(!detailIds.has(RETIRED_ORPHAN), `retired orphan detail ${RETIRED_ORPHAN} no longer exists`);
assert(!coreIds.has(RETIRED_ORPHAN), `no new core owner was created for ${RETIRED_ORPHAN}`);
assert(!JSON.stringify(CORE).includes(RETIRED_ORPHAN), `no core entry references ${RETIRED_ORPHAN}`);

// Exact ownership / reachability for the canonical owner.
assert(detailIds.get(OWNER) === 1, `${OWNER} detail exists exactly once`);
assert(detailOwner.get(OWNER) === OWNER_FILE, `${OWNER} detail lives in ${OWNER_FILE}`);
const ownerCore = CORE.find((c) => c.id === OWNER);
assert(!!ownerCore, `${OWNER} core still exists`);

// The transferred locationSections block is present and structurally intact.
const ownerDetail = detail.get(OWNER);
const loc = ownerDetail?.structuredContent?.locationSections;
assert(!!loc, `${OWNER} now carries a locationSections block`);
assert(typeof loc?.overview === 'string' && loc.overview.length > 0, 'locationSections carries its shared overview');
const keys = (loc?.sections ?? []).map((s: any) => s.key);
assert(
  keys.length === EXPECTED_REGIONS.length && EXPECTED_REGIONS.every((k) => keys.includes(k)),
  `locationSections regions preserved in order (${keys.join(', ')})`
);
const medical = (loc?.sections ?? []).reduce((n: number, s: any) => n + (s.medicalConsiderations?.length || 0), 0);
const symbolic = (loc?.sections ?? []).reduce((n: number, s: any) => n + (s.symbolicThemes?.length || 0), 0);
const prompts = (loc?.sections ?? []).reduce((n: number, s: any) => n + (s.reflectionPrompts?.length || 0), 0);
assert(medical === EXPECTED_MEDICAL, `locationSections medicalConsiderations count intact (${medical}/${EXPECTED_MEDICAL})`);
assert(symbolic === EXPECTED_SYMBOLIC, `locationSections symbolicThemes count intact (${symbolic}/${EXPECTED_SYMBOLIC})`);
assert(prompts === EXPECTED_PROMPTS, `locationSections reflectionPrompts count intact (${prompts}/${EXPECTED_PROMPTS})`);
for (const s of loc.sections) {
  assert(
    typeof s.label === 'string' && s.label.length > 0 &&
      Array.isArray(s.medicalConsiderations) && Array.isArray(s.symbolicThemes) && Array.isArray(s.reflectionPrompts),
    `region ${s.key} keeps its label + medical/symbolic/reflection arrays`
  );
}

// The location reflection prompts are now reachable through live gathering exactly once.
const gathered = groupAilmentReflectionPrompts({ ...ownerCore, structuredContent: ownerDetail.structuredContent } as any);
const locationGroups = gathered.filter((g) => g.sectionKey.startsWith('location:'));
assert(locationGroups.length === EXPECTED_REGIONS.length, `live reflection gathering exposes ${EXPECTED_REGIONS.length} location groups`);
const gatheredPrompts = locationGroups.flatMap((g) => g.prompts);
assert(gatheredPrompts.length === EXPECTED_PROMPTS, `live gathering exposes all ${EXPECTED_PROMPTS} location prompts`);
assert(
  locationGroups.every((g, i) => g.sectionKey === `location:${EXPECTED_REGIONS[i]}`),
  `location group keys map to the transferred regions (${locationGroups.map((g) => g.sectionKey).join(', ')})`
);

// No orphans remain anywhere.
const coreIdArr = CORE.map((c) => c.id);
const orphans = [...detailIds.keys()].filter((id) => !coreIds.has(id));
assert(orphans.length === 0, `no orphan details remain (${orphans.join(', ') || 'none'})`);

// No duplicate identities.
const dupCores = coreIdArr.filter((id, i, all) => all.indexOf(id) !== i);
const dupDetails = [...detailIds.entries()].filter(([, n]) => n > 1).map(([id]) => id);
assert(dupCores.length === 0, `no duplicate core ids (${dupCores.join(', ') || '0'})`);
assert(dupDetails.length === 0, `no duplicate detail ids (${dupDetails.join(', ') || '0'})`);

// The general Overweight page stayed authoritative and the regional pages remain.
assert(!!ownerDetail?.tones && !!ownerDetail?.medical_safety, `${OWNER} keeps its own tones + safety (unchanged)`);
for (const id of REGIONAL_CORES) {
  assert(coreIds.has(id), `regional core ${id} still exists`);
  const d = detail.get(id);
  assert(!!d?.structuredContent && !!d?.tones && !!d?.medical_safety, `regional page ${id} stays rich and selectable`);
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
