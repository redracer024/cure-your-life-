/**
 * Narrow allergy-family linkage test.
 *
 * Guards the canonicalization repair: the allergy family must resolve to a
 * single canonical core identity (`allergies-hay-fever`, Head & Neck) whose
 * rich detail lives in head-and-neck-detail.json, with no duplicate core
 * identity, no duplicate detail identity, and no short-core fallback when the
 * current record is resolved through the real runtime lookup + selectors.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { getEnrichedAilment } from '../src/lib/ailments/enrichment';
import {
  resolveAilmentTones,
  getStructuredClinicalText,
  getStructuredWittyText,
  getStructuredBrutalText,
  getStructuredInfluenceText,
  getStructuredResetText,
} from '../src/lib/ailments/contentSelectors';
import type { Ailment } from '../src/types';

let failures = 0;

function assert(condition: unknown, message: string) {
  if (condition) {
    console.log('  ok  -', message);
  } else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const CANONICAL_ID = 'allergies-hay-fever';
const LEGACY_ID = 'allergy-hayfever';
const CANONICAL_CATEGORY = 'Head & Neck';
const CANONICAL_SLUG = 'head-and-neck';
const DETAIL_DIR = join(process.cwd(), 'src/data/ailments');

function readJson<T = any>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

// Mirrors src/data/index.ts getCategorySlug() to prove the runtime loader key.
function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

console.log('--- Allergy Family Linkage Tests ---\n');

// ---------------------------------------------------------------- Part A: source identity
const core = readJson<any[]>(join(process.cwd(), 'src/data/ailments-core.json'));
const canonicalCores = core.filter((r) => r.id === CANONICAL_ID);
assert(canonicalCores.length === 1, `canonical core ${CANONICAL_ID} exists exactly once (got ${canonicalCores.length})`);
assert(canonicalCores[0]?.category === CANONICAL_CATEGORY, `canonical core category is "${CANONICAL_CATEGORY}"`);
assert(core.every((r) => r.id !== LEGACY_ID), `legacy core ${LEGACY_ID} no longer exists`);

const allergyFamilyCores = core.filter((r) => /allerg/i.test(r.id) || /allerg|hay-?fever/i.test(r.name));
assert(
  allergyFamilyCores.length === 1 && allergyFamilyCores[0].id === CANONICAL_ID,
  'exactly one allergy-family core identity remains'
);

const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const detailOwners = detailFiles.filter((f) =>
  readJson<any[]>(join(DETAIL_DIR, f)).some((r) => r.id === CANONICAL_ID)
);
assert(detailOwners.length === 1, `canonical detail ${CANONICAL_ID} exists in exactly one detail file (got ${detailOwners.join(', ') || 'none'})`);
assert(detailOwners[0] === 'head-and-neck-detail.json', 'canonical detail lives in head-and-neck-detail.json');

const detailIdCounts = new Map<string, number>();
for (const f of detailFiles) {
  for (const r of readJson<any[]>(join(DETAIL_DIR, f))) {
    detailIdCounts.set(r.id, (detailIdCounts.get(r.id) || 0) + 1);
  }
}
assert(!detailIdCounts.has(LEGACY_ID), `no detail record uses legacy id ${LEGACY_ID}`);
assert(detailIdCounts.get(CANONICAL_ID) === 1, `canonical detail id appears exactly once across all files (got ${detailIdCounts.get(CANONICAL_ID)})`);
const dupDetailIds = [...detailIdCounts.entries()].filter(([, n]) => n > 1);
assert(dupDetailIds.length === 0, `no duplicate detail ids across detail files (${dupDetailIds.map(([id]) => id).join(', ') || '0'})`);

// The broken path's category must NOT own an allergy detail.
const chestRecords = readJson<any[]>(join(DETAIL_DIR, 'chest-and-breathing-detail.json'));
assert(
  chestRecords.every((r) => r.id !== CANONICAL_ID && r.id !== LEGACY_ID),
  'chest-and-breathing detail contains no allergy identity'
);

assert(categorySlug(CANONICAL_CATEGORY) === CANONICAL_SLUG, `category slugifies to "${CANONICAL_SLUG}"`);

// ---------------------------------------------------------------- Part B: real runtime lookup
const headRecords = readJson<any[]>(join(DETAIL_DIR, 'head-and-neck-detail.json'));
const banner =
  `const __detail = ${JSON.stringify(headRecords)};\n` +
  `const __testGlob = () => ({ './ailments/${CANONICAL_SLUG}-detail.json': async () => ({ default: __detail }) });`;

const bundled = await build({
  entryPoints: ['src/data/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'silent',
  loader: { '.json': 'json' },
  define: { 'import.meta.glob': '__testGlob' },
  banner: { js: banner },
});
const code = bundled.outputFiles[0]?.text;
assert(typeof code === 'string' && code.length > 0, 'bundled src/data/index.ts for runtime lookup proof');

const dataModule = (await import(
  `data:text/javascript;base64,${Buffer.from(code!).toString('base64')}`
)) as any;

const detail = await dataModule.getDetailForAilment(CANONICAL_ID, CANONICAL_SLUG);
assert(detail !== null && typeof detail === 'object', `getDetailForAilment('${CANONICAL_ID}','${CANONICAL_SLUG}') returns a detail object`);
assert(detail?.structuredContent?.interpretations?.clinical?.sections?.length === 4, 'runtime detail carries rich structured Clinical (4 sections)');
assert(detail?.structuredContent?.influenceLayers?.length === 5, 'runtime detail carries 5 influence layers');

const coreRecord = dataModule.getAilmentCoreById(CANONICAL_ID);
assert(coreRecord?.category === CANONICAL_CATEGORY, 'runtime core record resolves with category Head & Neck');

const merged = dataModule.mergeCoreAndDetail(coreRecord, detail) as Ailment;
assert(merged?.structuredContent !== undefined && merged?.tones !== undefined, 'mergeCoreAndDetail attaches structuredContent + tones');

// ---------------------------------------------------------------- Part C: selector richness (no fallback)
const enriched = getEnrichedAilment(merged);

const clinicalTone = resolveAilmentTones(enriched);
assert(
  clinicalTone.clinical.mechanism.includes('Mast Cell') || clinicalTone.clinical.mechanism.includes('mast cell') || clinicalTone.clinical.mechanism.includes('Sensitized'),
  'Clinical tone resolves detail-authored mechanism (not short core fallback)'
);
assert(
  getStructuredClinicalText(enriched) !== enriched.physiologicalDescription,
  'Clinical structured text is not the short core physiologicalDescription fallback'
);

const wittyText = getStructuredWittyText(enriched);
assert(
  /mall cop/i.test(wittyText) && wittyText.length > (enriched.metaphor?.length ?? 0),
  'Witty resolves the long rich detail (mall cop) rather than the short core metaphor'
);
assert(
  clinicalTone.witty.metaphorText.length > (enriched.metaphor?.length ?? 0),
  'Witty tone metaphorText is the rich detail, not the short core metaphor'
);

const brutalText = getStructuredBrutalText(enriched);
assert(
  /hypervigilance-and-boundary/i.test(brutalText),
  'Brutal resolves rich detail text rather than the short core sarcasticAdvice'
);

const layer1 = getStructuredInfluenceText(enriched, 1, '');
assert(layer1.length > 0 && /Wei Qi/i.test(layer1), 'Influence layer 1 resolves rich detail text');

const resetText = getStructuredResetText(enriched);
assert(/Allergy Safety & Trigger Check Reset/i.test(resetText), 'Reset resolves the rich structured reset');

const alerts = (enriched.medical_safety?.critical_alerts ?? []) as string[];
assert(alerts.length === 6, `Safety resolves rich medical_safety (${alerts.length} critical alerts)`);

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
