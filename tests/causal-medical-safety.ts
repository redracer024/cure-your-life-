/**
 * Causal-medical safety test (emotion → disease / stress → disease sweep).
 *
 * Guards the global sweep that removed unsupported deterministic causal prose
 * from MEDICAL surfaces while preserving labeled symbolic / traditional /
 * reflective layers. It is a narrow source-data guard, not a snapshot:
 *
 *  1. identity integrity (133 cores ↔ 133 details, no dupes/orphans)
 *  2. known deterministic cascade fragments are absent from medical surfaces
 *  3. remediated cores reuse the record's own multifactorial clinical mechanism
 *  4. "Clinical Factors in …" layers carry the safe same-record mechanism
 *  5. symbolic "Loop" layers carry an explicit reflective proviso
 *  6. biologyPathway note blobs are stripped (no appended cascades)
 *  7. no deterministic "Clinical Cascade (… → …)" titles remain
 *  8. traditional / symbolic material is preserved (not erased)
 *  9. fabricated authority/statistics remain absent
 * 10. no journal-style source citations are presented
 * 11. the five formerly deferred records (pneumonia, shoulder-tension,
 *      finger-thumb, stomach-intestinal-problems, chronic-fatigue) now carry
 *      authored, medically grounded mechanism text on their medical surface,
 *      with the old emotion/stress→disease sentences gone and their
 *      reflective / symbolic layers intact
 *
 * There is no longer any human-review allowlist: every medical surface in the
 * corpus is scanned.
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

const cores = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;
const coreById = new Map<string, any>(cores.map((c) => [c.id, c]));

const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details = new Map<string, any>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) {
    details.set(r.id, r);
  }
}

// ── Scope ────────────────────────────────────────────────────────────────
// Cores whose deterministic stress/emotion cascade was replaced with the
// record's own multifactorial clinical mechanism.
const CORE_FIXED = [
  // skin-and-sleep
  'eczema-skin', 'acne', 'baldness', 'blisters', 'boils', 'cold-sores', 'gray-hair', 'hives',
  'insomnia', 'moles', 'ringworm',
  // stomach-and-gut
  'irritable-bowel', 'acid-reflux', 'abdominal-cramps', 'constipation', 'diarrhea', 'gas-pain',
  'heartburn', 'hemorrhoids', 'hernia', 'nausea', 'tapeworm', 'ulcers',
  // NOTE: chronic-fatigue is resolved the same way (core description === its
  // own Clinical mechanism) but owns a stub detail with no influence layers,
  // so it is asserted in the RESOLVED_DEFERRED_CAUSAL_RECORDS block below
  // rather than in this labelled-TCM/Jungian-layer family.
];

// Records whose "Clinical Factors in …" layer body was replaced with the
// record's own clinical mechanism (note: anus-itching has no core cascade).
const CLINICAL_FACTORS_FIXED = [
  'eczema-skin', 'acne', 'baldness', 'blisters', 'boils', 'cold-sores', 'gray-hair', 'hives',
  'ringworm',
  'irritable-bowel', 'acid-reflux', 'abdominal-cramps', 'anus-itching', 'constipation', 'diarrhea',
  'gas-pain', 'heartburn', 'hemorrhoids', 'hernia', 'nausea', 'tapeworm', 'ulcers',
];

// Records whose symbolic "… Loop" layer received an explicit reflective proviso.
const LOOP_QUALIFIED = [
  'eczema-skin', 'acne', 'baldness', 'blisters', 'boils', 'cold-sores', 'gray-hair', 'hives',
  'ringworm', 'moles',
  'irritable-bowel', 'acid-reflux', 'abdominal-cramps', 'anus-itching', 'constipation', 'diarrhea',
  'gas-pain', 'heartburn', 'hemorrhoids', 'hernia', 'nausea', 'tapeworm', 'ulcers',
];

// Formerly deferred to human content review. Each of these had a deterministic
// emotion/stress → disease sentence occupying the whole medical field, with no
// safe same-record or sibling text to reuse. They are now resolved with
// authored, medically grounded mechanism prose.
const RESOLVED_DEFERRED_CAUSAL_RECORDS = [
  'pneumonia',
  'shoulder-tension',
  'finger-thumb',
  'stomach-intestinal-problems',
  'chronic-fatigue',
];

// Per-record contract: the replacement must be present (anchor phrases), the
// old unsafe fragments must be gone, and the reflective layers must survive.
// Intentionally a few anchors, not a snapshot of the record.
const RESOLVED_MEDICAL_CONTRACT: Record<string, { anchors: string[]; removed: string[] }> = {
  pneumonia: {
    anchors: ['infection and inflammatory response in the air sacs', 'severity varies widely'],
    removed: ['suppress alveolar macrophage', 'depress the central respiratory drive', 'literally drowning'],
  },
  'shoulder-tension': {
    anchors: ['sustained muscle guarding and overuse', 'contributors rather than the origin of shoulder disease'],
    removed: ['Chronic stress elevates sympathetic tone', 'myofascial adhesions', 'literally solidifies'],
  },
  'finger-thumb': {
    anchors: ['mechanical or inflammatory rather than emotional', 'nerve compression such as carpal tunnel syndrome'],
    removed: ['microvascular constriction', 'tendon sheathing inflammation'],
  },
  'stomach-intestinal-problems': {
    anchors: ['can arise from many different problems', 'not the origin of gastrointestinal disease', 'prompt medical evaluation'],
    removed: ['shifts blood flow away from the gut', 'leaky gut', 'dysbiosis'],
  },
  'chronic-fatigue': {
    anchors: ['usually multifactorial', 'not established as the origin of the condition', 'worsens after minimal exertion'],
    removed: [
      'hypocortisolemia',
      'HPA axis dysregulation',
      'mitochondrial exhaustion',
      'tumor necrosis factor-alpha',
      'Frontiers in Endocrinology',
      'Mitochondrion Journal',
    ],
  },
};

// Journal-style / bibliographic citation shapes that must not appear as a
// presented medical source.
const JOURNAL_CITATION_RE = /\((19|20)\d{2}\)|\bJournal\b/i;

const L2_PROVISO = 'This is a reflective, symbolic lens, not a proven claim that an emotion is the direct origin of the condition.';

// Deterministic cascade openers / symbolic-as-literal claims that must not
// appear on a medical surface.
const CASCADE_OPENERS: RegExp[] = [
  /chronic emotional (suppression|holding|depletion)/i,
  /chronic psychological stress/i,
  /chronic boundary violations/i,
  /chronic physical and emotional strain/i,
  /chronic (stress|fear|sympathetic) (and|elevates|suppresses|sensitizes|blunts|dysregulates|depletes|creates)/i,
  /the physical (proof|manifestation) of/i,
  /the cycle made manifest/i,
  /the pattern, made visible/i,
  /latent HSV lives in your/i,
  /dysregulates? the enteric nervous system/i,
  /creates sustained (sympathetic|tension|Qi)/i,
  /stress hormones \(CRH, substance P, neurotensin\) directly bind/i,
];

function medicalSurfaceText(detail: any, core: any): Array<{ path: string; text: string }> {
  const out: Array<{ path: string; text: string }> = [];
  out.push({ path: 'physiologicalDescription', text: String(core?.physiologicalDescription ?? '') });
  const bp = detail?.structuredContent?.biologyPathway ?? [];
  bp.forEach((n: any, i: number) => out.push({ path: `biologyPathway[${i}].detail`, text: String(n?.detail ?? '') }));
  const layers = detail?.structuredContent?.influenceLayers ?? [];
  layers.forEach((l: any, i: number) => {
    if (/^Clinical Factors in /.test(l?.title ?? '')) {
      (l.paragraphs ?? []).forEach((p: string, j: number) =>
        out.push({ path: `influenceLayers[${i}].paragraphs[${j}]`, text: String(p) }));
    }
  });
  out.push({ path: 'tones.clinical.mechanism', text: String(detail?.tones?.clinical?.mechanism ?? '') });
  return out;
}

console.log('--- Causal Medical Safety Tests ---\n');

// 1. Identity integrity is unchanged.
const coreIds = new Set(cores.map((c) => c.id));
assert(cores.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${cores.length})`);
assert(details.size === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${details.size})`);
assert(cores.length === coreIds.size, 'no duplicate core ids');
assert(details.size === [...details.keys()].length, 'no duplicate detail ids');
assert([...details.keys()].every((id) => coreIds.has(id)), 'no orphan details');
assert([...coreIds].every((id) => details.has(id)), 'no no-detail cores');

// 2. No deterministic cascade fragment survives on any medical surface
//    (outside the intentional human-review allowlist).
let cascadeViolations = 0;
for (const core of cores) {
  const detail = details.get(core.id);
  for (const { path, text } of medicalSurfaceText(detail, core)) {
    for (const rx of CASCADE_OPENERS) {
      if (rx.test(text)) {
        cascadeViolations++;
        console.error(`     • ${core.id} ${path} matches ${rx}`);
      }
    }
  }
}
assert(cascadeViolations === 0, `no deterministic cascade fragment on medical surfaces (found ${cascadeViolations})`);

// 3. Every remediated core reuses its record's own multifactorial mechanism.
for (const id of CORE_FIXED) {
  const core = coreById.get(id);
  const mech: string = details.get(id)?.tones?.clinical?.mechanism ?? '';
  assert(
    !!core && !!mech && core.physiologicalDescription === mech,
    `${id} core physiologicalDescription is the record's own clinical mechanism`
  );
  assert(
    !/^\s*(Chronic (stress|emotional|psychological|fear|boundary|physical and emotional)|Prolonged high-stress|Severe emotional|Stress-induced)/i.test(
      core?.physiologicalDescription ?? ''
    ),
    `${id} core description no longer opens with a deterministic stress-cause frame`
  );
}

// 4. "Clinical Factors in …" layers carry the safe same-record mechanism.
for (const id of CLINICAL_FACTORS_FIXED) {
  const detail = details.get(id);
  const mech: string = detail?.tones?.clinical?.mechanism ?? '';
  const layer = (detail?.structuredContent?.influenceLayers ?? []).find((l: any) => /^Clinical Factors in /.test(l?.title ?? ''));
  assert(!!layer, `${id} keeps a "Clinical Factors in …" layer`);
  assert(
    layer && JSON.stringify(layer.paragraphs) === JSON.stringify([mech]),
    `${id} "Clinical Factors" layer body is the record's own clinical mechanism`
  );
}

// 5. Symbolic "… Loop" layers carry an explicit reflective proviso.
for (const id of LOOP_QUALIFIED) {
  const detail = details.get(id);
  const layer = (detail?.structuredContent?.influenceLayers ?? [])[2];
  const body = (layer?.paragraphs ?? []).join('\n\n');
  assert(
    !!body && body.includes(L2_PROVISO),
    `${id} symbolic loop layer carries the reflective proviso`
  );
}

// 6. biologyPathway note nodes carry no appended cascade blob.
let blobViolations = 0;
for (const detail of details.values()) {
  for (const node of detail?.structuredContent?.biologyPathway ?? []) {
    const t = String(node?.detail ?? '');
    if (CASCADE_OPENERS.some((rx) => rx.test(t))) {
      blobViolations++;
      console.error(`     • ${detail.id} biologyPathway node "${node?.title}" still carries a cascade blob`);
    }
  }
}
assert(blobViolations === 0, `no biologyPathway node carries an appended cascade blob (found ${blobViolations})`);

// 7. No deterministic "Clinical Cascade (… → …)" title remains.
const cascadeTitles = [...details.values()]
  .flatMap((d: any) => (d?.structuredContent?.influenceLayers ?? []).map((l: any) => String(l?.title ?? '')))
  .filter((t: string) => /^Clinical Cascade/.test(t));
assert(cascadeTitles.length === 0, `no "Clinical Cascade" titles remain (found ${cascadeTitles.length})`);

// 8. Traditional / symbolic material is preserved, not erased.
const allDetailText = detailFiles.map((f) => readFileSync(join(DETAIL_DIR, f), 'utf8')).join('\n');
const tcmCount = (allDetailText.match(/In Traditional Chinese Medicine/g) ?? []).length;
assert(tcmCount >= 27, `TCM framework text preserved (${tcmCount} occurrences)`);
assert((allDetailText.match(/Jungian/gi) ?? []).length >= 29, 'Jungian layers preserved');
let symbolicThemes = 0;
for (const d of details.values()) {
  for (const s of d?.structuredContent?.subsections?.sections ?? []) {
    symbolicThemes += (s.symbolicThemes ?? []).length;
  }
}
assert(symbolicThemes >= 240, `symbolic themes preserved (${symbolicThemes})`);
// The remediated records still expose a labeled TCM + Jungian layer.
for (const id of [...new Set([...CORE_FIXED, ...CLINICAL_FACTORS_FIXED])]) {
  const titles = (details.get(id)?.structuredContent?.influenceLayers ?? []).map((l: any) => l?.title);
  assert(titles.includes('TCM Framework'), `${id} still keeps its labeled "TCM Framework" layer`);
  assert(titles.includes('Jungian Shadow'), `${id} still keeps its labeled "Jungian Shadow" layer`);
}

// 9. Fabricated authority/statistics remain absent.
const AUTH_RE = /(?:Centers for Disease Control|CDC|American College of Gastroenterology|American Academy of Dermatology|American Gastroenterological Association|NIDDK|World Allergy Organization|National Sleep Foundation|Mayo Clinic)/i;
assert(!AUTH_RE.test(readFileSync(CORE_PATH, 'utf8') + allDetailText), 'no fabricated authority citation remains');
assert(!/40-60%|primary risk factor|#1 reported trigger/i.test(readFileSync(CORE_PATH, 'utf8') + allDetailText), 'no fabricated statistics remain');

// 10. No journal-style / fabricated source citation is presented anywhere.
const citationsBlob = [...details.values()]
  .flatMap((d: any) => (Array.isArray(d?.tones?.clinical?.citations) ? d.tones.clinical.citations : []))
  .filter((c: unknown): c is string => typeof c === 'string')
  .join('\n');
assert(!JOURNAL_CITATION_RE.test(citationsBlob), 'no journal-style source citation is presented');

// 11. The five formerly deferred records are resolved: replacement medical text
// is present, the old unsafe fragments are gone, no deterministic mechanism
// frame opens the medical field, and the reflective layers survive.
const DETERMINISTIC_MECHANISM_OPENER = /^\s*(Chronic|Prolonged|Severe|Stress-induced|Deep subconscious)\b/i;
for (const id of RESOLVED_DEFERRED_CAUSAL_RECORDS) {
  const core = coreById.get(id);
  const detail = details.get(id);
  const contract = RESOLVED_MEDICAL_CONTRACT[id];
  assert(!!core && !!detail, `${id} keeps a core and an owned detail (no orphan / no detail loss)`);

  const medicalText = medicalSurfaceText(detail, core).map((f) => f.text).join('\n');
  const recordText = JSON.stringify(core) + JSON.stringify(detail);

  assert(
    !!core && !DETERMINISTIC_MECHANISM_OPENER.test(core.physiologicalDescription ?? ''),
    `${id} medical field no longer opens with a deterministic stress/emotion cause frame`
  );
  for (const anchor of contract.anchors) {
    assert(medicalText.includes(anchor), `${id} medical field carries the grounded replacement text ("${anchor}")`);
  }
  for (const fragment of contract.removed) {
    assert(!recordText.includes(fragment), `${id} old unsafe fragment is gone ("${fragment}")`);
  }

  // Reflective / symbolic layers are preserved, not sanitized away.
  assert(!!core?.emotionalRoot?.trim(), `${id} keeps its emotionalRoot reflection layer`);
  assert(!!core?.metaphor?.trim(), `${id} keeps its metaphor reflection layer`);
  assert(Array.isArray(core?.mindfulnessPrompts) && core.mindfulnessPrompts.length > 0, `${id} keeps its mindfulness prompts`);
  assert(!!detail?.medical_safety?.disclaimer, `${id} keeps its medical_safety block`);
}

// 11a. The four stub details remain medical-safety-only (unchanged ownership).
for (const id of RESOLVED_DEFERRED_CAUSAL_RECORDS.filter((i) => i !== 'chronic-fatigue')) {
  const detail = details.get(id);
  assert(
    !!detail && !detail.structuredContent && !detail.tones && !!detail.medical_safety,
    `${id} detail is still a medical_safety-only stub (no tone block was invented)`
  );
}

// 11b. chronic-fatigue resolves its Clinical tone to the core medical text and
// now owns a neutral structured pathway instead of the retired legacy
// top-level biologyPath (see tests/legacy-biology-path-retirement.ts).
{
  const core = coreById.get('chronic-fatigue');
  const detail = details.get('chronic-fatigue');
  assert(
    detail?.tones?.clinical?.mechanism === core?.physiologicalDescription,
    'chronic-fatigue Clinical mechanism is the same grounded text as its core'
  );
  assert(
    Array.isArray(detail?.tones?.clinical?.citations) &&
      detail.tones.clinical.citations.length === 1 &&
      detail.tones.clinical.citations[0].startsWith('Educational reflection only'),
    'chronic-fatigue presents the corpus-standard disclaimer instead of journal citations'
  );
  assert(detail?.biologyPath === undefined, 'chronic-fatigue legacy biologyPath is retired');
  assert(
    Array.isArray(detail?.structuredContent?.biologyPathway) &&
      detail.structuredContent.biologyPathway.length > 0,
    'chronic-fatigue owns a structured biologyPathway'
  );
  const tags: string[] = core?.tags ?? [];
  assert(
    tags.length > 0 && !/(cortisol|HPA|mitochondri|boundary exhaustion)/i.test(tags.join(' ')),
    'chronic-fatigue card-preview tags carry no deterministic mechanism claim'
  );
}

// 12. Rendered residual cascades resolved in the follow-up batch. Each had a
// deterministic emotion/stress → disease sentence sitting on a rendered medical
// surface (card preview and/or Clinical mechanism).
const RESOLVED_RENDERED_CASCADES: Record<string, { anchors: string[]; removed: string[] }> = {
  'anus-itching': {
    anchors: ['perianal skin irritation, moisture, friction, over-wiping', 'not the origin of the itch itself'],
    removed: [
      'Chronic sympathetic activation tenses the anal sphincter',
      'Stress-induced pH changes in the stool',
      'It is the physical sensation of not being able to let go',
    ],
  },
  'appetite-loss': {
    anchors: ['reduced desire to eat', 'not the whole explanation', 'deserves medical evaluation'],
    removed: [
      'Acute stress triggers immediate sympathetic dominance',
      'directly suppressing gastric motility and hunger centers',
    ],
  },
  'back-upper': {
    anchors: ['trapezius, levator scapulae, or rhomboid strain or overuse', 'does not confirm an organ source'],
    removed: ['Persistent emotional strain and responsibility trigger chronic contraction'],
  },
  'lung-problems': {
    anchors: ['Common contributors include infection, asthma and other airway disease', 'not an established mechanism of lung disease'],
    removed: ['Sustained emotional sorrow and depressive states depress deep breathing'],
  },
  shingles: {
    anchors: ['reflects reactivation of the latent varicella-zoster virus', 'warrants prompt medical care'],
    removed: [
      'Stress-induced downregulation of cellular immunity allows the latent Varicella-Zoster virus',
      'to may contribute to painful',
    ],
  },
};

const EMOTION_AGENT_RE = /(chronic|persistent|prolonged|acute|sustained|severe|emotional|stress-induced)[\s-]+(?:emotional\s+)?(stress|sorrow|sympathetic|anger|grief|fear|resentment|suppression|downregulation)[^.]{0,90}?\b(causes?|creates?|triggers?|produces?|leads? to|allows?|triggers?|reactivat\w+|depress\w+|suppress\w+|dysregulat\w+)\b/i;
for (const [id, contract] of Object.entries(RESOLVED_RENDERED_CASCADES)) {
  const core = coreById.get(id);
  const detail = details.get(id);
  assert(!!core && !!detail, `${id} keeps a core and an owned detail (no orphan / no detail loss)`);

  const description = String(core?.physiologicalDescription ?? '');
  const recordText = JSON.stringify(core) + JSON.stringify(detail);
  for (const anchor of contract.anchors) {
    assert(description.includes(anchor), `${id} card/medical text carries the grounded replacement ("${anchor}")`);
  }
  for (const fragment of contract.removed) {
    assert(!recordText.includes(fragment), `${id} old unsafe fragment is gone ("${fragment}")`);
  }
  assert(!EMOTION_AGENT_RE.test(description), `${id} medical field has no emotion-as-agent causation`);
  assert(!!core?.emotionalRoot?.trim() && !!core?.metaphor?.trim(), `${id} keeps its reflective layers`);
}

// 12a. Records with a rich detail reused their own safe mechanism text as the
// medical-surface replacement (never invented doctrine).
assert(
  String(details.get('anus-itching')?.tones?.clinical?.mechanism ?? '').startsWith(
    'Anal itching can involve perianal skin irritation, moisture, friction, over-wiping'
  ),
  'anus-itching core replacement reuses the record\'s own clinical mechanism'
);
assert(
  String(details.get('back-upper')?.tones?.clinical?.mechanism ?? '').includes(
    'trapezius, levator scapulae, or rhomboid strain or overuse'
  ),
  'back-upper core replacement reuses the record\'s own clinical mechanism'
);
assert(
  coreById.get('back-upper')?.physiologicalDescription === details.get('back-upper')?.tones?.clinical?.mechanism,
  'back-upper card text and Clinical mechanism are the same in-record text'
);

// 13. Brutal-tone deterministic template family: the confrontational voice may
// be harsh but must not assert literal organ damage or "body as mutiny".
const brutalTexts: string[] = [...details.values()].flatMap((d: any) => {
  const out: string[] = [];
  const b = d?.tones?.brutal;
  if (b) out.push(JSON.stringify(b));
  const sb = d?.structuredContent?.tones?.brutal;
  if (sb) out.push(JSON.stringify(sb));
  const ib = d?.structuredContent?.interpretations?.brutal;
  if (ib) out.push(JSON.stringify(ib));
  return out;
});
const brutalBlob = brutalTexts.join('\n');
assert(brutalTexts.length >= 200, `brutal-tone corpus is present (${brutalTexts.length} blocks)`);
for (const fragment of [
  'murdering your adrenals',
  'staged a mutiny to save your life',
  'oceans of anger',
  'your body didn\'t break down',
]) {
  assert(!brutalBlob.includes(fragment), `brutal tones carry no literal organ-damage claim ("${fragment}")`);
}
const cfBrutal = details.get('chronic-fatigue')?.tones?.brutal;
assert(
  typeof cfBrutal?.realityCheck === 'string' && cfBrutal.realityCheck.startsWith('You may have'),
  'chronic-fatigue brutal realityCheck uses the safe medical-first template'
);
const cfBrutalSteps: string[] = Array.isArray(cfBrutal?.protocolSteps) ? cfBrutal.protocolSteps : [];
assert(
  typeof cfBrutalSteps[cfBrutalSteps.length - 1] === 'string' &&
    /medical workup/i.test(cfBrutalSteps[cfBrutalSteps.length - 1]),
  'chronic-fatigue brutal protocol points at medical evaluation, not organ blame'
);

// 14. Stored softenMedicalClaims artifacts (generated text saved back to source).
const corpusText = readFileSync(CORE_PATH, 'utf8') + allDetailText;
assert(
  !/\b(to|would|do not|does not|did not|never|without|no)\s+may contribute to\b/i.test(corpusText),
  'no broken softener artifact ("… to may contribute to") remains in source data'
);
assert(!/would\s+let may|or may contribute to persistent numbness/i.test(corpusText), 'no corrupted red-flag sentence remains');

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
