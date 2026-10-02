/**
 * Biology pathway UI/data contract.
 *
 * `structuredContent.biologyPathway` is the single supported pathway source and
 * is surfaced in the Clinical card of the Interpretations tab. This pins:
 *  1. selector order/shape fidelity (no invented or reordered nodes)
 *  2. the six records touched by the legacy retirement own a structured pathway
 *  3. zero retired top-level `biologyPath` keys anywhere
 *  4. no generic/placeholder pathway is fabricated when none is stored
 *  5. the renderer is wired to the structured source
 *  6. identity integrity
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { getStructuredBiologyPath } from '../src/lib/ailments/contentSelectors';
import { findRetiredSchemaKeys } from '../src/lib/ailments/contentSafety';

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

const cores = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;
const coreById = new Map<string, any>(cores.map((c) => [c.id, c]));
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details = new Map<string, any>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) details.set(r.id, r);
}

console.log('--- Biology Pathway UI Tests ---\n');

// 1. Identity integrity.
assert(cores.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${cores.length})`);
assert(details.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${details.size})`);
assert([...details.keys()].every((id) => coreById.has(id)), 'no orphan details');
assert([...coreById.keys()].every((id) => details.has(id)), 'no no-detail cores');

// 2. Zero retired top-level biologyPath keys.
const retired: string[] = [];
for (const record of details.values()) retired.push(...findRetiredSchemaKeys(record));
assert(retired.length === 0, `zero retired top-level biologyPath keys (found ${retired.length})`);

// 3. Order/shape fidelity: the selector must mirror stored order exactly.
let withPathway = 0;
let withoutPathway = 0;
let mismatch = 0;
for (const record of details.values()) {
  const stored = record?.structuredContent?.biologyPathway;
  const selected = getStructuredBiologyPath(record);
  if (!Array.isArray(stored) || stored.length === 0) {
    withoutPathway++;
    if (selected !== null) mismatch++;
    continue;
  }
  withPathway++;
  if (!Array.isArray(selected) || selected.length !== stored.length) {
    mismatch++;
    continue;
  }
  for (let i = 0; i < stored.length; i++) {
    if (selected[i].title !== (stored[i].title || 'Pathway Stage')) mismatch++;
  }
}
assert(mismatch === 0, `selector mirrors stored pathway order/length for every record (${mismatch} mismatches)`);
assert(withPathway + withoutPathway === EXPECTED_DETAIL_COUNT, `pathway accounting covers all ${EXPECTED_DETAIL_COUNT} records`);
assert(withPathway > 0, `at least one record carries a structured pathway (${withPathway})`);

// 4. No generic/placeholder pathway is fabricated.
for (const id of ['asthma', 'gout', 'acne']) {
  const record = details.get(id);
  const hasStored = Array.isArray(record?.structuredContent?.biologyPathway) && record.structuredContent.biologyPathway.length > 0;
  const selected = getStructuredBiologyPath(record);
  assert(selected === null || hasStored, `${id}: pathway is never generated without stored nodes`);
}
{
  const empty = getStructuredBiologyPath({ id: 'x', structuredContent: { biologyPathway: [] } });
  assert(empty === null, 'empty stored pathway returns null (nothing rendered)');
  const missing = getStructuredBiologyPath({ id: 'y' });
  assert(missing === null, 'missing pathway returns null (nothing rendered)');
}

// 5. The six retirement-task records own a structured pathway.
{
  const expected: Record<string, number> = {
    'chest-tightness': 4,
    'chronic-fatigue': 5,
    diabetes: 4,
    'eczema-skin': 4,
    'irritable-bowel': 4,
    'tension-headaches': 4,
  };
  for (const [id, count] of Object.entries(expected)) {
    const nodes = getStructuredBiologyPath(details.get(id));
    assert(Array.isArray(nodes) && nodes.length === count, `${id} has ${count} structured pathway nodes (found ${nodes ? nodes.length : 0})`);
  }
  const cf = getStructuredBiologyPath(details.get('chronic-fatigue'))!;
  assert(cf[0].title === 'Persistent Fatigue Signal', 'chronic-fatigue pathway starts with Persistent Fatigue Signal');
  assert(cf[4].title === 'Ongoing Evaluation', 'chronic-fatigue pathway ends with Ongoing Evaluation');
  const cfBlob = JSON.stringify(cf).toLowerCase();
  for (const forbidden of ['adrenal fatigue', 'cortisol depletion', 'hpa blunt', 'boundary failure', 'system shutdown', 'mitochondrial drag']) {
    assert(!cfBlob.includes(forbidden), `chronic-fatigue pathway free of "${forbidden}"`);
  }
}

// 6. Renderer wiring: the Clinical card consumes the structured source.
{
  const panel = readFileSync(join(process.cwd(), 'src/components/ailments/panels/AilmentTonePanel.tsx'), 'utf8');
  assert(/getStructuredBiologyPath/.test(panel), 'AilmentTonePanel imports/uses getStructuredBiologyPath');
  assert(/BiologyPathway/.test(panel), 'AilmentTonePanel renders the BiologyPathway component');
  assert(/biologyPathway/.test(panel), 'AilmentTonePanel derives the pathway from the enriched record');
  const component = readFileSync(join(process.cwd(), 'src/components/ailments/BiologyPathway.tsx'), 'utf8');
  assert(/nodes\.map/.test(component) || /\.map\(/.test(component), 'BiologyPathway renders one element per stored node');
  assert(!/contentSelectors|getStructuredBiologyPath|\.structuredContent/.test(component), 'BiologyPathway renders only its props (no hidden data lookup)');
  assert(/<ol/.test(component) && /<li/.test(component), 'BiologyPathway uses semantic ordered-list markup');
  assert(/aria-label/.test(component), 'BiologyPathway is labelled for assistive tech');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
