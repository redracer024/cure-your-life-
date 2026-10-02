/**
 * Render-time softener retirement regression.
 *
 * `softenMedicalClaims` used to rewrite source prose at render time with regexes
 * and destroyed nouns ("many possible causes" -> "many possible may contribute
 * to", "causes can include" -> "may contribute to can include") while weakening
 * true medical statements. The safety work now lives in the source corpus and is
 * guarded by `contentSafety.ts` + `tests/content-safety-contract.ts`, so content
 * renders directly.
 *
 * This test pins that architecture: no rewriter may come back, and the specific
 * phrases the rewriter corrupted must survive the render pipeline verbatim.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { formatParagraphText, joinParagraphs } from '../src/lib/ailments/formatting';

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
const RENDER_PANELS = [
  'src/components/ailments/panels/AilmentTonePanel.tsx',
  'src/components/ailments/panels/AilmentInfluencePanel.tsx',
  'src/components/ailments/panels/AilmentResetPanel.tsx',
];
const FORMATTING = 'src/lib/ailments/formatting.ts';

const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const detailText = detailFiles.map((f) => readFileSync(join(DETAIL_DIR, f), 'utf8')).join('\n');
const coreText = readFileSync(CORE_PATH, 'utf8');
const corpusText = `${coreText}\n${detailText}`;

console.log('--- Softener Retirement Regression ---\n');

// 1. The rewriter must not exist anywhere in live source.
assert(
  !/export\s+(const|function)\s+softenMedicalClaims/.test(corpusText.replace(corpusText, readFileSync(join(ROOT, FORMATTING), 'utf8'))),
  'formatting.ts no longer exports a softenMedicalClaims rewriter'
);
{
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.(ts|tsx)$/.test(entry.name)) continue;
      const text = readFileSync(full, 'utf8');
      if (!text.includes('softenMedicalClaims')) continue;
      // Only the retiral note in formatting.ts may mention the name.
      if (full.endsWith(FORMATTING.replace(/\//g, '\\')) || full.endsWith(FORMATTING)) continue;
      const callSites = text
        .split('\n')
        .filter((line) => line.includes('softenMedicalClaims') && !line.trim().startsWith('//') && !line.trim().startsWith('*'));
      if (callSites.length > 0) offenders.push(`${full}: ${callSites[0].trim()}`);
    }
  };
  walk(join(ROOT, 'src'));
  assert(offenders.length === 0, `no live module calls softenMedicalClaims (${offenders.length} offenders)`);
  if (offenders.length) offenders.slice(0, 6).forEach((o) => console.error('     •', o));
}

// 2. The render panels must not reference it.
for (const panel of RENDER_PANELS) {
  const text = readFileSync(join(ROOT, panel), 'utf8');
  const live = text
    .split('\n')
    .filter((line) => line.includes('softenMedicalClaims') && !line.trim().startsWith('//') && !line.trim().startsWith('*'));
  assert(live.length === 0, `${panel.split('/').pop()} renders source text directly (no softener call)`);
}

// 3. The formatting module must not rewrite claim language.
{
  // Strip comments first: the retiral note legitimately names the corrupted
  // phrases when explaining why the rewriter was removed.
  const raw = readFileSync(join(ROOT, FORMATTING), 'utf8');
  const text = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  assert(raw.length > text.length, 'formatting.ts comment stripper actually removed the retiral notes');
  for (const banned of ['may contribute to', 'is associated with', /causes?['"]?\s*,\s*['"]?may/i]) {
    const present = typeof banned === 'string' ? text.includes(banned) : banned.test(text);
    assert(!present, `formatting.ts contains no claim-softening rewrite for ${String(banned)}`);
  }
}

// 4. Previously corrupted noun uses survive the render pipeline intact.
{
  const samples = [
    'There are many possible causes, including heart attack/angina, pulmonary embolism, and pneumonia.',
    'Possible causes can include allergies, sinusitis, viral infections, and migraine.',
    'The differential is broad, and other medical causes should be excluded first.',
  ];
  for (const sample of samples) {
    const rendered = formatParagraphText(sample);
    assert(rendered.includes('causes'), `noun "causes" survives rendering: "${sample.slice(0, 46)}…"`);
    assert(!/may contribute to/.test(rendered), `rendering does not inject "may contribute to": "${sample.slice(0, 46)}…"`);
  }
  const joined = joinParagraphs(['Possible causes can include vertigo.', 'Other causes are possible.']);
  assert(joined.includes('causes') && !/may contribute to/.test(joined), 'joinParagraphs preserves medical nouns');
}

// 5. Corpus-wide: the specific artifacts the rewriter produced must be absent.
for (const artifact of [
  'may contribute to can include',
  'many possible may contribute to',
  'to may contribute to',
  'or may contribute to persistent',
  'would let may',
]) {
  assert(!corpusText.includes(artifact), `corpus free of softener artifact "${artifact}"`);
}

// 6. Running the whole corpus through the render pipeline must not create artifacts.
{
  const strings: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === 'string') {
      strings.push(value);
      return;
    }
    if (Array.isArray(value)) return value.forEach(walk);
    if (value && typeof value === 'object') Object.values(value as Record<string, unknown>).forEach(walk);
  };
  walk(JSON.parse(coreText));
  for (const f of detailFiles) walk(JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8')));

  const renderedCorpus = strings.map((s) => formatParagraphText(s)).join('\n');
  const introduced: string[] = [];
  for (const artifact of ['may contribute to can include', 'many possible may contribute to', 'to may contribute to']) {
    const before = strings.filter((s) => s.includes(artifact)).length;
    const after = renderedCorpus.includes(artifact) ? 1 : 0;
    if (after > before) introduced.push(artifact);
  }
  assert(introduced.length === 0, `render pipeline introduces no artifact across ${strings.length} corpus strings`);

  // Every source string containing the causal noun still contains it after render.
  const nounStrings = strings.filter((s) => /\bcauses?\b/i.test(s));
  const damaged = nounStrings.filter((s) => !/\bcauses?\b/i.test(formatParagraphText(s)));
  assert(nounStrings.length > 20, `causal-noun corpus is present (${nounStrings.length} strings)`);
  assert(damaged.length === 0, `no source string loses its causal noun during rendering (${damaged.length} damaged)`);
  if (damaged.length) damaged.slice(0, 5).forEach((d) => console.error('     •', d.slice(0, 90)));
}

// 7. Corrective statements must survive intact (they are safety-critical).
{
  const text = readFileSync(join(DETAIL_DIR, 'pelvic-urinary-and-reproductive-detail.json'), 'utf8');
  assert(text.includes('does not cause the person distress'), 'corrective "does not cause" clause is intact in source');
  const sample = 'A history of stress does not cause benign prostate enlargement.';
  const rendered = formatParagraphText(sample);
  assert(
    rendered.includes('does not cause benign prostate enlargement'),
    'corrective "does not cause" phrasing survives rendering unchanged'
  );
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
