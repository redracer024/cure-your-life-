/**
 * Fabricated-claims safety test.
 *
 * Guards the global sweep that removed unsupported authority/statistic claims
 * ("The CDC confirms ...", "40-60% of cases", "primary risk factor", the fake
 * AAD/ACG/AGA/NIDDK/WAO/NSF/Mayo citations, etc.) and the paste-artifact
 * corruption entangled with them.
 *
 * It is a narrow source-data guard, not a snapshot of any record.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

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

const AUTH_SRC =
  '(?:Centers for Disease Control(?: and Prevention)?|CDC|' +
  'American College of Gastroenterology|American Academy of Dermatology|' +
  'American Gastroenterological Association|' +
  'National Institute of Diabetes and Digestive and Kidney Diseases|NIDDK|' +
  'World Allergy Organization|National Sleep Foundation|' +
  'National Institutes of Health|Journal of Investigative Dermatology|Mayo Clinic)';
const AUTH_RE = new RegExp(AUTH_SRC, 'i');

// Known bad sentence fragments / fabricated statistics that must never return.
const BANNED_FRAGMENTS = [
  /CDC confirms/i,
  /CDC notes that/i,
  /\bCenters for Disease Control/i,
  /40-60%/,
  /40–60%/,
  /primary risk factor/i,
  /#1 reported trigger/i,
  /60-80% of patients/i,
  /30-40%\./,
  /stress-induced cortisol also disrupts gut-skin axis/i,
];
// Paste artifacts from the copy/paste that created the defect.
const CORRUPTION = [/Gmail - \(no subject\)/, /7\/21\/26, 14:38/, /\f/];

const cores = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details = new Map<string, any>();
const detailOwner = new Map<string, string>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) {
    details.set(r.id, r);
    if (!detailOwner.has(r.id)) detailOwner.set(r.id, f);
  }
}

const coreText = readFileSync(CORE_PATH, 'utf8');
const detailTexts = Object.fromEntries(
  detailFiles.map((f) => [f, readFileSync(join(DETAIL_DIR, f), 'utf8')])
);
const allDataText = coreText + Object.values(detailTexts).join('\n');

console.log('--- Fabricated Claims Safety Tests ---\n');

// 1. No fabricated authority name survives anywhere in the ailment data.
assert(!AUTH_RE.test(allDataText), 'no fabricated authority citation remains in ailment core/detail data');

// 2. No known fabricated statistic / fragment survives.
for (const rx of BANNED_FRAGMENTS) {
  assert(!rx.test(allDataText), `ailment data free of ${rx}`);
}

// 3. No paste-artifact corruption markers.
for (const rx of CORRUPTION) {
  assert(!rx.test(allDataText), `ailment data free of ${rx}`);
}

// 4. Identity integrity is unchanged.
const coreIds = new Set(cores.map((c) => c.id));
assert(cores.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${cores.length})`);
assert(details.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${details.size})`);
assert(cores.length === coreIds.size, 'no duplicate core ids');
assert(details.size === [...details.keys()].length, 'no duplicate detail ids');
assert([...details.keys()].every((id) => coreIds.has(id)), 'no orphan details');
assert([...coreIds].every((id) => details.has(id)), 'no no-detail cores');

// 5. Every previously affected ailment still exists, resolves, and keeps safety.
const AFFECTED = [
  'irritable-bowel',
  'eczema-skin',
  'acid-reflux',
  'acne',
  'anus-itching',
  'baldness',
  'blisters',
  'boils',
  'cold-sores',
  'constipation',
  'diarrhea',
  'gas-pain',
  'gray-hair',
  'heartburn',
  'hemorrhoids',
  'hernia',
  'hives',
  'insomnia',
  'nausea',
  'ringworm',
  'tapeworm',
  'ulcers',
  'abdominal-cramps',
];
for (const id of AFFECTED) {
  assert(coreIds.has(id), `affected core ${id} still exists`);
  const d = details.get(id);
  assert(!!d?.structuredContent, `affected ${id} rich detail still resolves`);
  assert(!!d?.medical_safety?.critical_alerts?.length, `affected ${id} still carries medical_safety`);
}

// 6. The fabricated claim is gone from the fallback core fields.
for (const id of AFFECTED) {
  const core = cores.find((c) => c.id === id);
  const physio: string = core?.physiologicalDescription ?? '';
  assert(!/CDC|American (College|Academy|Gastroenterological)|NIDDK|National (Institute|Institutes|Sleep)|World Allergy|Mayo Clinic|Journal of Investigative/i.test(physio), `${id} core physiologicalDescription free of fabricated authority`);
}

// 7. The valid surrounding concept survives (no over-deletion).
//    SUPERSEDED by the emotion→disease sweep: these three core descriptions
//    were later replaced with the record's own multifactorial clinical
//    mechanism (see tests/causal-medical-safety.ts), so the safe medical
//    concept now lives in that text.
assert(
  /gut-brain interaction/.test(cores.find((c) => c.id === 'irritable-bowel')?.physiologicalDescription ?? ''),
  'irritable-bowel keeps a brain-gut concept (gut-brain interaction)'
);
assert(
  /produce less pigment/.test(cores.find((c) => c.id === 'gray-hair')?.physiologicalDescription ?? ''),
  'gray-hair keeps a melanin/pigment concept'
);
assert(
  /contagious fungal skin infection/.test(cores.find((c) => c.id === 'ringworm')?.physiologicalDescription ?? ''),
  'ringworm core keeps the coherent non-fabricated description'
);

// 8. Claim-bearing "Clinical Cascade" titles were replaced with neutral ones.
const RETITLED: Record<string, string> = {
  'eczema-skin': 'Clinical Factors in Eczema & Skin Flares',
  acne: 'Clinical Factors in Acne',
  baldness: 'Clinical Factors in Hair Loss',
  blisters: 'Clinical Factors in Blisters & Viral Reactivation',
  boils: 'Clinical Factors in Boils',
  'cold-sores': 'Clinical Factors in Cold Sores & Viral Reactivation',
  'gray-hair': 'Clinical Factors in Gray Hair',
  hives: 'Clinical Factors in Hives (Urticaria)',
  ringworm: 'Clinical Factors in Ringworm (Tinea)',
  'irritable-bowel': 'Clinical Factors in IBS',
  'acid-reflux': 'Clinical Factors in Acid Reflux & GERD',
  'abdominal-cramps': 'Clinical Factors in Abdominal Cramps',
  'anus-itching': 'Clinical Factors in Anal Itching',
  constipation: 'Clinical Factors in Constipation',
  diarrhea: 'Clinical Factors in Diarrhea',
  'gas-pain': 'Clinical Factors in Gas & Bloating',
  heartburn: 'Clinical Factors in Heartburn',
  hemorrhoids: 'Clinical Factors in Hemorrhoids',
  hernia: 'Clinical Factors in Hernia',
  nausea: 'Clinical Factors in Nausea',
  tapeworm: 'Clinical Factors in Tapeworm',
  ulcers: 'Clinical Factors in Ulcers',
};
for (const [id, title] of Object.entries(RETITLED)) {
  const d = details.get(id);
  if (!d) continue;
  const titles = (d.structuredContent?.influenceLayers ?? []).map((l: any) => l.title);
  if (titles.some((t: string) => /^Clinical Cascade/.test(t))) {
    assert(false, `${id} influence layer still titled "Clinical Cascade"`);
  } else {
    assert(titles.includes(title), `${id} influence layer retitled to "${title}"`);
  }
}

// 8b. The last deferred "Clinical Cascade" (moles) was resolved by the
// emotion→disease sweep: no "Clinical Cascade" title remains anywhere.
const remainingCascades = [...details.values()]
  .flatMap((d: any) => (d.structuredContent?.influenceLayers ?? []).map((l: any) => l.title as string))
  .filter((t: string) => /^Clinical Cascade/.test(t));
assert(
  remainingCascades.length === 0,
  `no "Clinical Cascade" title remains (found ${remainingCascades.length})`
);
assert(
  (details.get('moles')?.structuredContent?.influenceLayers ?? []).some(
    (l: any) => l.title === 'Clinical Factors in Moles (Nevi)'
  ),
  'moles influence layer retitled to "Clinical Factors in Moles (Nevi)"'
);

// 9. Corruption specific to ringworm/nausea paragraphs is cleaned.
const ringworm = details.get('ringworm');
const ringwormParas: string[] = ringworm?.structuredContent?.influenceLayers?.flatMap((l: any) => l.paragraphs ?? []) ?? [];
assert(ringwormParas.length >= 1 && !ringwormParas.some((p) => /Gmail|7\/21\/26|INFLUENCE —/.test(p)), 'ringworm influence paragraphs free of paste corruption');
const nausea = details.get('nausea');
const nauseaParas: string[] = nausea?.structuredContent?.influenceLayers?.flatMap((l: any) => l.paragraphs ?? []) ?? [];
assert(!nauseaParas.some((p) => /Gmail|no subject/.test(p)), 'nausea influence paragraphs free of paste corruption');

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
