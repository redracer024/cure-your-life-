/**
 * Legacy top-level `biologyPath` retirement test.
 *
 * The six legacy records (chest-tightness, chronic-fatigue, tension-headaches,
 * diabetes, eczema-skin, irritable-bowel) carried a dead top-level
 * `biologyPath` cascade that no component rendered. Five were superseded by
 * `structuredContent.biologyPathway`; chronic-fatigue got one authored neutrally
 * in the same batch.
 *
 * Guards:
 *  1. zero records contain a top-level legacy `biologyPath`
 *  2. the five superseded records still own a structured biologyPathway
 *  3. chronic-fatigue owns a structured biologyPathway and no legacy field
 *  4. the new pathway avoids deterministic psychosomatic doctrine
 *  5. the retired legacy prose is gone from live data
 *  6. no runtime source references the legacy field (and the dead types/plumbing
 *     are removed)
 *  7. identity integrity is unchanged
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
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

const ROOT = process.cwd();
const CORE_PATH = join(ROOT, 'src/data/ailments-core.json');
const DETAIL_DIR = join(ROOT, 'src/data/ailments');
const EXPECTED_CORE_COUNT = 133;
const EXPECTED_DETAIL_COUNT = 133;

const cores = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;
const coreIds = new Set(cores.map((c) => c.id));
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details = new Map<string, any>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) details.set(r.id, r);
}
const allDetailText = detailFiles.map((f) => readFileSync(join(DETAIL_DIR, f), 'utf8')).join('\n');
const coreText = readFileSync(CORE_PATH, 'utf8');

// The six records whose legacy cascade was retired. Five had a modern pathway
// already; chronic-fatigue got one authored in this batch.
const LEGACY_RETIRED = [
  'chest-tightness',
  'chronic-fatigue',
  'tension-headaches',
  'diabetes',
  'eczema-skin',
  'irritable-bowel',
];

// Every legacy node title, per retired record. Used for a record-scoped check
// (some terms legitimately reappear elsewhere in the corpus, e.g. scabies'
// symbolic "Skin Boundary Breach" layer or abdominal-cramps' "Smooth Muscle
// Spasm" stage, so only the distinctive ones are asserted corpus-wide).
const LEGACY_TITLES: Record<string, string[]> = {
  'chest-tightness': ['Grief Shield', 'Apical Breathing', 'Intercostal Strain', 'Oxygen Clamping', 'Somatic Suffocation'],
  'chronic-fatigue': ['Boundary Failure', 'Adrenal Sprint', 'HPA Blunting', 'Mitochondrial Drag', 'System Shutdown'],
  'tension-headaches': ['Mental Strain', 'Trigeminal Trigger', 'Temporalis Spasm', 'Vessel Constriction', 'The Vice-Like Band'],
  // "Insulin Resistance" is excluded: the modern pathology pathway legitimately
  // uses it as its first node title.
  diabetes: ['Stress Load', 'Cortisol Rise', 'Liver Glucose Output', 'Beta-Cell Overload'],
  // "Boundary Breach" is excluded here because scabies owns a symbolic layer
  // titled "Skin Boundary Breach" (unrelated to this cascade).
  'eczema-skin': ['CRH Release', 'Mast Degranulation', 'Barrier Collapse', 'Inflammatory Flare'],
  'irritable-bowel': ['Subconscious Alarm', 'Vagal Shutdown', 'CRF Release', 'Visceral Flare'],
};

// Distinctive legacy-only strings that must not come back anywhere in live data.
const FORBIDDEN_TERMS: Array<[string, RegExp]> = [
  ...Object.values(LEGACY_TITLES)
    .flat()
    .map((t) => [t, new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))] as [string, RegExp]),
  ['cortisol depletion', /cortisol depletion/i],
  ['adrenal fatigue', /adrenal fatigue/i],
  ['somatic intelligence', /somatic intelligence/i],
];

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walkSourceFiles(full, out);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry)) continue;
    if (/\.bak$/.test(entry)) continue;
    out.push(full);
  }
  return out;
}

console.log('--- Legacy biologyPath Retirement Tests ---\n');

// 1. No record carries a top-level legacy biologyPath.
const legacyCores = cores.filter((c) => c.biologyPath !== undefined).map((c) => c.id);
const legacyDetails = [...details.values()].filter((d) => d.biologyPath !== undefined).map((d) => d.id);
assert(legacyCores.length === 0, `no core record carries a top-level biologyPath (found: ${legacyCores.join(', ') || 'none'})`);
assert(legacyDetails.length === 0, `no detail record carries a top-level biologyPath (found: ${legacyDetails.join(', ') || 'none'})`);
assert(!/"biologyPath"\s*:/.test(coreText) && !/"biologyPath"\s*:/.test(allDetailText), 'the legacy field is absent from the raw source text too');

// 2. Superseded records keep their modern pathway.
const SUPERSEDED = LEGACY_RETIRED.filter((id) => id !== 'chronic-fatigue');
for (const id of SUPERSEDED) {
  const detail = details.get(id);
  const pathway = detail?.structuredContent?.biologyPathway;
  assert(Array.isArray(pathway) && pathway.length >= 3, `${id} keeps its modern structured biologyPathway (${pathway?.length ?? 0} nodes)`);
  assert(
    pathway.every((n: any) => typeof n?.title === 'string' && (typeof n?.short === 'string' || typeof n?.detail === 'string')),
    `${id} structured pathway nodes keep the title/short/detail shape`
  );
}

// 3. chronic-fatigue owns a pathway now.
{
  const detail = details.get('chronic-fatigue');
  const pathway = detail?.structuredContent?.biologyPathway;
  assert(Array.isArray(pathway), 'chronic-fatigue owns a structured biologyPathway');
  assert(pathway.length >= 4 && pathway.length <= 5, `chronic-fatigue pathway is 4-5 nodes (${pathway.length})`);
  assert(detail?.biologyPath === undefined, 'chronic-fatigue has no legacy top-level biologyPath');
  assert(!!detail?.tones?.clinical?.mechanism, 'chronic-fatigue keeps its Clinical tone block');
  assert(!!detail?.medical_safety?.disclaimer, 'chronic-fatigue keeps its medical_safety block');
  const titles = pathway.map((n: any) => n.title);
  assert(
    titles.includes('Persistent Fatigue Signal') &&
      titles.includes('Sleep & Recovery Screen') &&
      titles.includes('Medical Contributors') &&
      titles.includes('Exertion & Symptom Pattern') &&
      titles.includes('Ongoing Evaluation'),
    `chronic-fatigue pathway titles are the authored neutral set (${titles.join(' > ')})`
  );

  // 4. No deterministic doctrine in the new pathway, and it stays consistent
  // with the already-approved medical paragraph on the record.
  const pathwayText = JSON.stringify(pathway);
  for (const [label, rx] of FORBIDDEN_TERMS) {
    assert(!rx.test(pathwayText), `chronic-fatigue pathway avoids "${label}"`);
  }
  assert(!/(causes|leads to|results in)/i.test(pathwayText), 'chronic-fatigue pathway uses contributor language, not causal chains');
  for (const contributor of ['sleep apnea', 'anemia', 'thyroid', 'infection', 'medication effects', 'mood disorders', 'heart or lung', 'nutritional deficiencies', 'chronic pain', 'substance use']) {
    assert(pathwayText.toLowerCase().includes(contributor), `chronic-fatigue pathway keeps the approved contributor "${contributor}"`);
  }
  assert(/post-exertional/i.test(pathwayText), 'chronic-fatigue pathway flags post-exertional worsening for evaluation');
  assert(!/\bME\/CFS|myalgic|chronic fatigue syndrome\b/i.test(pathwayText + detail.tones.clinical.mechanism), 'chronic-fatigue does not claim an ME/CFS diagnosis');
}

// 5. The retired legacy prose is gone: record-scoped for every legacy title,
//    plus a corpus-wide check for the distinctive ones.
for (const [id, titles] of Object.entries(LEGACY_TITLES)) {
  const recordText = JSON.stringify(details.get(id));
  for (const title of titles) {
    assert(!recordText.includes(title), `${id} no longer contains the retired legacy node "${title}"`);
  }
}
for (const [label, rx] of FORBIDDEN_TERMS) {
  assert(!rx.test(coreText + allDetailText), `retired legacy prose "${label}" is absent from live data`);
}

// 6. No runtime source reads or declares the legacy field. The only allowed
//    exception is the content-safety rule engine, which must know the retired
//    key name in order to *detect* it (it never reads the field as data).
const LEGACY_KEY_CENSUS_EXEMPT = ['src/lib/ailments/contentSafety.ts'];
const sourceFiles = walkSourceFiles(join(ROOT, 'src'));
let legacyRefs = 0;
for (const file of sourceFiles) {
  const rel = file.replace(ROOT + '/', '');
  if (LEGACY_KEY_CENSUS_EXEMPT.includes(rel)) continue;
  const text = readFileSync(file, 'utf8');
  for (const line of text.split('\n')) {
    if (/biologyPath(?!way)/.test(line)) {
      legacyRefs++;
      console.error(`     • ${rel}: ${line.trim().slice(0, 110)}`);
    }
  }
}
assert(legacyRefs === 0, `no live source reads or declares the legacy biologyPath field (${legacyRefs} found)`);
// The exemption must stay bounded to the single detector module.
{
  const exemptSeen = sourceFiles
    .map((f) => f.replace(ROOT + '/', ''))
    .filter((rel) => LEGACY_KEY_CENSUS_EXEMPT.includes(rel));
  assert(
    exemptSeen.length === LEGACY_KEY_CENSUS_EXEMPT.length &&
      sourceFiles.some((f) => f.replace(ROOT + '/', '') === 'src/lib/ailments/contentSafety.ts'),
    'the legacy-key detector exemption is bounded to the content-safety module'
  );
}
assert(!/PathNode/.test(sourceFiles.map((f) => readFileSync(f, 'utf8')).join('\n')), 'the dead PathNode type is fully removed');
assert(
  !/biologyPath(?!way)/.test(readFileSync(join(ROOT, 'src/lib/ailments/enrichment.ts'), 'utf8')),
  'enrichment no longer passes the legacy field through'
);
assert(
  !/biologyPath(?!way)/.test(readFileSync(join(ROOT, 'src/data/index.ts'), 'utf8')),
  'mergeCoreAndDetail no longer carries the legacy field'
);
for (const typeFile of ['src/types.ts', 'src/types/dictionary.ts']) {
  assert(!/biologyPath\s*\??\s*:/.test(readFileSync(join(ROOT, typeFile), 'utf8')), `${typeFile} no longer declares the legacy property`);
}

// The enriched runtime object no longer exposes the dead property.
{
  const sample = cores.find((c) => c.id === 'irritable-bowel');
  const enriched = getEnrichedAilment({ ...sample } as any);
  assert(!('biologyPath' in enriched), 'enriched ailment object no longer exposes biologyPath');
  assert(!!enriched.tones?.clinical?.mechanism, 'enriched ailment still resolves its Clinical tone');
  const cfCore = cores.find((c) => c.id === 'chronic-fatigue');
  const cfDetail = details.get('chronic-fatigue');
  const pathwayBacked = getEnrichedAilment({
    ...cfCore,
    structuredContent: cfDetail.structuredContent,
    tones: cfDetail.tones,
    medical_safety: cfDetail.medical_safety,
  } as any);
  assert(!!pathwayBacked.structuredContent?.biologyPathway, 'enriched chronic-fatigue keeps structuredContent.biologyPathway');
  assert(
    !('biologyPath' in pathwayBacked) && pathwayBacked.tones.clinical.protocol.length > 0,
    'enrichment drops the legacy field without disturbing the resolved tones'
  );
}

// 7. Identity integrity.
assert(cores.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${cores.length})`);
assert(details.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${details.size})`);
assert(cores.length === coreIds.size, 'no duplicate core ids');
assert(details.size === [...details.keys()].length, 'no duplicate detail ids');
assert([...details.keys()].every((id) => coreIds.has(id)), 'no orphan details');
assert([...coreIds].every((id) => details.has(id)), 'no no-detail cores');
for (const id of LEGACY_RETIRED) {
  assert(coreIds.has(id) && details.has(id), `${id} still resolves as a core + owned detail`);
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
