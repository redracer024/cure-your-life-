/**
 * Regional weight-family safety test.
 *
 * Guards the causal-medical remediation of the regional weight cores:
 *  - the four regional cores still exist exactly once with unchanged ids
 *  - their `physiologicalDescription` is the medically grounded "reflect ...
 *    contributors" framing (no stress/emotion -> fat causation, no fabricated
 *    CDC / 40-60% certainty, no simplistic cortisol mechanism)
 *  - symbolic fields (emotionalRoot / metaphor / sarcasticAdvice / prompts)
 *    were preserved untouched
 *  - their rich details still resolve via the exact runtime lookup path
 *  - the `overweight` umbrella (and its transferred locationSections) is intact
 *  - no identity/linkage regression (counts, no orphans, no duplicate ids)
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
const REGIONAL = ['weight-belly', 'weight-hips', 'weight-thighs', 'weight-arms'] as const;
const REGION_WORD: Record<string, string> = {
  'weight-belly': 'belly',
  'weight-hips': 'hips',
  'weight-thighs': 'thighs',
  'weight-arms': 'arms',
};
const REGIONAL_FILE = 'general-and-energy-detail.json';

// The approved, medically grounded distribution framing. `weight-belly` now
// reuses this exact family pattern (identical to hips/thighs/arms), so no
// unsupported causal claim remains in the core medical field.
const approvedFraming = (region: string) =>
  `Weight distribution around the ${region} can reflect genetics, sex hormones, age, muscle mass, total body fat, visceral/subcutaneous fat, insulin resistance, medications, sleep, stress, menopause/pregnancy history, activity, pain, disability, and medical conditions. Spot reduction is not how fat loss works, because biology enjoys disappointing marketing departments.`;

// Unsafe causal / overstated-certainty patterns that must NOT appear in the
// regional cores' medical description (checked field-scoped, not whole-record,
// so clearly symbolic fields may still reference the body metaphorically).
const BANNED_MEDICAL = [
  /emotional suppression/i,
  /cortisol/i,
  /\bCDC\b/,
  /40-60%/,
  /primary risk factor/i,
  /promotes visceral fat accumulation/i,
  /(stress|emotion|suppression|trauma|shame)\b[^.]{0,60}\bcauses?\b/i,
  /\bcauses?\b[^.]{0,40}\b(belly fat|fat|obesity|weight gain)\b/i,
];

// Symbolic fields that must survive the medical-only edit, byte-for-byte.
const SYMBOLIC_PRESERVED: Record<string, { emotionalRoot: string; metaphor: string; sarcasticAdvice: string; mindfulnessPrompts: string[] }> = {
  'weight-belly': {
    emotionalRoot: 'Accumulation, protection, responsibility, unmet needs, shame, and central protection and metabolic risk.',
    metaphor:
      'Your belly is a central storage room where visceral fat, insulin resistance, cortisol, inflammation, hormones, sleep debt, food pattern, and protection can all pile boxes.',
    sarcasticAdvice:
      'Do not shame one body area like it personally betrayed civilization. Also do not pretend labs, sleep, medications, hormones, and food structure are imaginary.',
    mindfulnessPrompts: [
      'What am I carrying in my belly?',
      'What medical factor needs checking?',
      'Where do I need support instead of shame?',
      'What one box can leave the house today?',
    ],
  },
};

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

const coreIds = new Map<string, number>();
for (const c of CORE) coreIds.set(c.id, (coreIds.get(c.id) || 0) + 1);

function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

console.log('--- Regional Weight Safety Tests ---\n');

// Identity is unchanged.
assert(CORE.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${CORE.length})`);
assert(detailIds.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${detailIds.size})`);
const dupCores = [...coreIds.entries()].filter(([, n]) => n > 1).map(([id]) => id);
const dupDetails = [...detailIds.entries()].filter(([, n]) => n > 1).map(([id]) => id);
assert(dupCores.length === 0, `no duplicate core ids (${dupCores.join(', ') || '0'})`);
assert(dupDetails.length === 0, `no duplicate detail ids (${dupDetails.join(', ') || '0'})`);
const orphans = [...detailIds.keys()].filter((id) => !coreIds.has(id));
const noDetail = [...coreIds.keys()].filter((id) => !detailIds.has(id));
assert(orphans.length === 0, `no orphan details (${orphans.join(', ') || 'none'})`);
assert(noDetail.length === 0, `no no-detail cores (${noDetail.join(', ') || 'none'})`);

for (const id of REGIONAL) {
  // Exists exactly once, selectable, routed to the right file.
  assert(coreIds.get(id) === 1, `regional core ${id} exists exactly once`);
  const core = CORE.find((c) => c.id === id);
  assert(core?.category === 'General & Energy', `regional core ${id} stays user-selectable in General & Energy`);
  assert(`${categorySlug(core?.category ?? '')}-detail.json` === REGIONAL_FILE, `${id} category routes to ${REGIONAL_FILE}`);
  assert(detailOwner.get(id) === REGIONAL_FILE, `${id} rich detail lives in ${REGIONAL_FILE}`);

  // Medicinal field is the approved, non-causal framing.
  const physio: string = core?.physiologicalDescription ?? '';
  assert(physio === approvedFraming(REGION_WORD[id]), `${id} physiologicalDescription matches the approved distribution framing`);
  assert(/can reflect/.test(physio), `${id} frames contributors as associations ("can reflect")`);
  assert(/Spot reduction is not how fat loss works/.test(physio), `${id} keeps the shared spot-reduction clarification`);

  // No unsafe causal / certainty wording in the medical field.
  for (const pattern of BANNED_MEDICAL) {
    assert(!pattern.test(physio), `${id} medical field is free of ${pattern}`);
  }

  // Rich detail still resolves.
  const d = detail.get(id);
  assert(!!d?.structuredContent && !!d?.tones && !!d?.medical_safety, `${id} rich detail still resolves (tones + safety)`);
}

// Symbolic content of the edited record is provably untouched.
for (const [id, expected] of Object.entries(SYMBOLIC_PRESERVED)) {
  const core = CORE.find((c) => c.id === id)!;
  assert(core.emotionalRoot === expected.emotionalRoot, `${id} emotionalRoot preserved verbatim`);
  assert(core.metaphor === expected.metaphor, `${id} metaphor preserved verbatim`);
  assert(core.sarcasticAdvice === expected.sarcasticAdvice, `${id} sarcasticAdvice preserved verbatim`);
  assert(
    JSON.stringify(core.mindfulnessPrompts) === JSON.stringify(expected.mindfulnessPrompts),
    `${id} mindfulnessPrompts preserved verbatim`
  );
  assert(Array.isArray(core.tags) && core.tags.length === 5 && core.riskLevel === 'Medical monitoring recommended', `${id} tags + riskLevel unchanged`);
}

// The overweight umbrella (and the transferred locationSections) is intact.
const owCore = CORE.find((c) => c.id === 'overweight');
assert(!!owCore && owCore.category === 'Metabolic & Endocrine', 'overweight umbrella core unchanged');
const owDetail = detail.get('overweight');
const loc = owDetail?.structuredContent?.locationSections;
assert(!!loc, 'overweight still carries its locationSections block');
const regionKeys = (loc?.sections ?? []).map((s: any) => s.key);
assert(
  JSON.stringify(regionKeys) === JSON.stringify(['belly', 'hips', 'thighs', 'arms']),
  `overweight locationSections regions intact (${regionKeys.join(', ')})`
);
const medical = (loc?.sections ?? []).reduce((n: number, s: any) => n + (s.medicalConsiderations?.length || 0), 0);
const symbolic = (loc?.sections ?? []).reduce((n: number, s: any) => n + (s.symbolicThemes?.length || 0), 0);
const prompts = (loc?.sections ?? []).reduce((n: number, s: any) => n + (s.reflectionPrompts?.length || 0), 0);
assert(medical === 20 && symbolic === 12 && prompts === 12, `overweight locationSections counts intact (${medical}/${symbolic}/${prompts})`);

// --- Rich weight-belly detail: causal-prose remediation ---------------------
// The rich detail (not just the core) must stop presenting reflection
// frameworks as established biomedical causation.
const wb = detail.get('weight-belly');
const wbSc = wb?.structuredContent ?? {};
const wbText = JSON.stringify(wb ?? {});

// Fabricated/unsupported authority, statistics, and deterministic causal chains.
const BANNED_DETAIL = [
  /emotional suppression/i,
  /\bCDC\b/,
  /40-60%/,
  /primary risk factor/i,
  /promotes visceral fat accumulation/i,
  /cortisol-mediated/i,
  /Clinical Cascade/,
  /the more you suppress/i,
  /Cortisol\s*→\s*Insulin Resistance/,
];
for (const pattern of BANNED_DETAIL) {
  assert(!pattern.test(wbText), `weight-belly rich detail free of ${pattern}`);
}

// The approved safe clinical mechanism must remain present.
assert(
  wb?.tones?.clinical?.mechanism === approvedFraming('belly'),
  'weight-belly tones.clinical.mechanism stays the approved distribution framing'
);

// biologyPathway[3] "Medical Review" is now multifactorial, not a cascade.
const bio3 = wbSc.biologyPathway?.[3];
assert(bio3?.title === 'Medical Review', 'weight-belly biologyPathway[3] stays the Medical Review step');
assert(
  /Fluid retention, heart\/kidney\/liver disease/.test(bio3?.detail ?? ''),
  'weight-belly biologyPathway[3] keeps the fluid/medical-review opener'
);
assert(
  /abdominal fat distribution is multifactorial/.test(bio3?.detail ?? ''),
  'weight-belly biologyPathway[3] frames distribution as multifactorial'
);
assert(
  /should not be treated as a single-cause explanation for belly fat/.test(bio3?.detail ?? ''),
  'weight-belly biologyPathway[3] rejects single-cause cortisol framing'
);

// Influence layers survive, with the four authored identities preserved.
const wbLayers: any[] = wbSc.influenceLayers ?? [];
assert(wbLayers.length === 4, `weight-belly keeps all 4 influence layers (got ${wbLayers.length})`);
assert(
  JSON.stringify(wbLayers.map((l) => l.title)) ===
    JSON.stringify([
      'TCM Framework',
      'Jungian Shadow',
      'The Metabolism-Emotion Loop',
      'Clinical Factors in Abdominal Fat Distribution',
    ]),
  'weight-belly influence-layer titles preserved (Clinical Cascade retitled)'
);
assert(
  JSON.stringify(wbLayers.map((l) => l.tag)) ===
    JSON.stringify(['Mind & Symbolism', 'Mind & Symbolism', 'Somatic Mechanics', 'Somatic Mechanics']),
  'weight-belly influence-layer tags preserved'
);
const wbLayerText = (i: number): string => (wbLayers[i]?.paragraphs ?? []).join('\n\n');

// Metabolism-Emotion Loop: reflection kept, causation removed.
assert(wbLayers[2]?.title === 'The Metabolism-Emotion Loop', 'weight-belly Metabolism-Emotion layer title preserved');
assert(
  /do not mean that a particular emotion directly creates abdominal fat/.test(wbLayerText(2)),
  'weight-belly Metabolism-Emotion layer rejects emotion → fat causation'
);
assert(
  /not to assign a psychological cause to body shape/.test(wbLayerText(2)),
  'weight-belly Metabolism-Emotion layer keeps the reflective intent'
);

// Clinical layer: multifactorial, no arrow-chain title.
assert(
  wbLayers[3]?.title === 'Clinical Factors in Abdominal Fat Distribution',
  'weight-belly clinical layer retitled away from the deterministic cascade'
);
assert(!/→/.test(wbLayers[3]?.title ?? ''), 'weight-belly clinical layer title has no causal arrow-chain');
assert(
  /not a stand-alone explanation for visceral fat accumulation/.test(wbLayerText(3)),
  'weight-belly clinical layer keeps stress as a non-stand-alone factor'
);

// Jungian layer: symbolic content remains, explicitly framed as symbolic.
assert(wbLayers[1]?.title === 'Jungian Shadow', 'weight-belly Jungian layer preserved');
assert(
  /The weight is not laziness\. It is protection\./.test(wbLayerText(1)),
  'weight-belly Jungian protective/mythic language preserved'
);
assert(
  /without treating body fat as proof of a psychological cause/.test(wbLayerText(1)),
  'weight-belly Jungian layer carries the symbolic clarification'
);

// The distinction survives: symbolic prose still exists (not flattened into medical copy).
assert(/boxes|fortress|armor/i.test(wbText), 'weight-belly retains symbolic/metaphor content');
assert(detailOwner.get('weight-belly') === REGIONAL_FILE, `weight-belly rich detail still owned by ${REGIONAL_FILE}`);

// medical_safety untouched by this remediation.
const ms: any = wb?.medical_safety ?? {};
assert(ms.critical_alerts?.length === 6, `weight-belly medical_safety critical_alerts intact (${ms.critical_alerts?.length})`);
assert(ms.seek_immediate_care_if?.length === 3, `weight-belly medical_safety seek_immediate_care_if intact (${ms.seek_immediate_care_if?.length})`);
assert(ms.schedule_care_if?.length === 3, `weight-belly medical_safety schedule_care_if intact (${ms.schedule_care_if?.length})`);
assert(
  ms.disclaimer === 'This app is for education and self-reflection only. It does not diagnose, treat, prevent, or cure disease.',
  'weight-belly medical_safety disclaimer unchanged'
);
assert(
  ms.critical_alerts?.[0] === 'Sudden rapid weight gain, swelling in legs/abdomen, shortness of breath, or chest pain',
  'weight-belly medical_safety first alert unchanged'
);

// reset untouched by this remediation.
const rst: any = wbSc.reset ?? {};
assert(rst.title === 'One Box Out & Body Area Release Reset', 'weight-belly reset title unchanged');
assert(rst.modality === 'Autonomic Downregulation', 'weight-belly reset modality unchanged');
assert(
  JSON.stringify(rst.steps) ===
    JSON.stringify([
      'Place one hand on the belly and one hand on the heart.',
      'Inhale through the nose for 4 seconds.',
      'Exhale through the mouth for 8 seconds.',
      'Whisper: I release what I no longer need to carry. I support my body without punishment.',
      'Choose one action: walk, hydrate, plan protein/fiber, sleep earlier, review meds, or schedule labs.',
    ]),
  'weight-belly reset steps unchanged'
);

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
