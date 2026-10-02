/**
 * Tag fallback safety test.
 *
 * The hero card renders `tags.slice(0, 3)` and the search index tokenizes tags,
 * so a default tag set is user-facing medical framing. Records with no authored
 * tags used to inherit the generic psychosomatic trio
 * ("somatic tension" / "posture check" / "unspoken stress"), which mislabels
 * conditions like pneumonia, stroke, or septic arthritis.
 *
 * Guards:
 *  1. identity integrity (133 cores / 133 details)
 *  2. no core inherits or carries the generic psychosomatic tag trio
 *  3. the enrichment fallback is an empty array, not invented metadata
 *  4. authored tags are preserved verbatim through enrichment
 *  5. the previously mislabelled sparse records render with no tags
 *  6. the misleading fallback literal is gone from the implementation
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { getEnrichedAilment } from '../src/lib/ailments/enrichment';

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
const detailIds = new Set<string>();
for (const f of readdirSync(DETAIL_DIR).filter((x) => x.endsWith('-detail.json'))) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) detailIds.add(r.id);
}

// The removed generic fallback: none of these may appear as an authored tag.
const PSYCHOSOMATIC_TAG_TRIO = ['somatic tension', 'posture check', 'unspoken stress'];

// Records that previously displayed the generic trio because they had no tags.
const SPARSE_RECORDS = [
  'pneumonia',
  'shoulder-tension',
  'finger-thumb',
  'finger-index',
  'stomach-intestinal-problems',
  'appetite-loss',
  'heart-palpitations',
  'lung-problems',
  'stroke',
  'headache',
  'gout',
  'heartburn',
  'psoriatic-arthritis',
  'septic-arthritis',
  'post-traumatic-arthritis',
  'shingles',
];

console.log('--- Tag Fallback Safety Tests ---\n');

// 1. Identity integrity.
assert(cores.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${cores.length})`);
assert(detailIds.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${detailIds.size})`);
assert(cores.length === new Set(cores.map((c) => c.id)).size, 'no duplicate core ids');
assert([...detailIds].every((id) => coreById.has(id)), 'no orphan details');

// 2. No authored tag may be the generic psychosomatic trio.
const offenders = cores
  .filter((c) => Array.isArray(c.tags) && c.tags.some((t: string) => PSYCHOSOMATIC_TAG_TRIO.includes(String(t).toLowerCase())))
  .map((c) => c.id);
assert(offenders.length === 0, `no core carries a generic psychosomatic tag (found: ${offenders.join(', ') || 'none'})`);

const authored = cores.filter((c) => Array.isArray(c.tags) && c.tags.length > 0);
assert(authored.length > 100, `authored tag sets are preserved on most cores (${authored.length})`);
let malformed = 0;
for (const c of authored) {
  if (!c.tags.every((t: unknown) => typeof t === 'string' && t.trim().length > 0 && t === t.trim())) malformed++;
}
assert(malformed === 0, `authored tag arrays contain only clean non-empty strings (${malformed} malformed)`);

// 3. Enrichment fallback is empty — no invented semantic metadata.
const tagless = cores.filter((c) => !Array.isArray(c.tags) || c.tags.length === 0);
const synthetic = getEnrichedAilment({
  id: 'synthetic-tagless',
  name: 'Synthetic Tagless',
  category: 'Chest & Breathing',
  physiologicalDescription: 'Test description.',
} as any);
assert(Array.isArray(synthetic.tags), 'enrichment always returns a tag array');
assert(synthetic.tags.length === 0, `enrichment fallback for a tagless record is empty (got ${JSON.stringify(synthetic.tags)})`);

// 4. Authored tags survive enrichment verbatim.
{
  const sample = coreById.get('moles');
  const enriched = getEnrichedAilment({ ...sample } as any);
  assert(
    JSON.stringify(enriched.tags) === JSON.stringify(sample.tags),
    'authored tags pass through enrichment unchanged'
  );
}

// 5. Every tagless record renders with no tags (never the psychosomatic trio).
const mislabelled = tagless
  .map((c) => [c.id, getEnrichedAilment({ ...c } as any).tags] as const)
  .filter(([, tags]) => !Array.isArray(tags) || tags.length !== 0)
  .map(([id]) => id);
assert(mislabelled.length === 0, `no tagless record receives fallback tags (found: ${mislabelled.join(', ') || 'none'})`);
assert(tagless.length <= 20, `tagless record count is known and bounded (${tagless.length})`);
for (const id of SPARSE_RECORDS) {
  const core = coreById.get(id);
  assert(!!core, `sparse record ${id} still exists`);
  const tags = getEnrichedAilment({ ...core } as any).tags;
  assert(Array.isArray(tags) && tags.length === 0, `${id} renders with no misleading stress/posture tags`);
}

// 6. The misleading fallback literal is gone from the implementation.
const enrichmentSource = readFileSync(join(process.cwd(), 'src/lib/ailments/enrichment.ts'), 'utf8');
assert(
  !/\[\s*['"]somatic tension['"]/.test(enrichmentSource),
  'enrichment.ts no longer contains the generic psychosomatic tag fallback array'
);
assert(
  !/tags:\s*ailment\.tags\s*\|\|/.test(enrichmentSource),
  'enrichment.ts no longer ORs in a non-empty tag default'
);
assert(
  /tags:\s*ailment\.tags\s*\?\?\s*\[\]/.test(enrichmentSource),
  'enrichment.ts falls back to an empty tag array'
);

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
