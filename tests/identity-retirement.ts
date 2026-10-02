/**
 * Batched identity-cleanup retirement test.
 *
 * Guards the duplicate/stub retirement pass:
 *  - retired duplicate/stub cores stay gone
 *  - canonical cores + rich details still resolve
 *  - unique safe tags/riskLevel were preserved onto the canonical cores
 *    (back stubs, plus the wisdom-tooth / balance duplicate families)
 *  - canonical medical prose no longer carries stress-causation framing
 *  - unique safe mindfulness prompts were preserved onto the canonical core
 *  - no family remains deferred (the final `chronic-insomnia` case is resolved)
 *  - generic `headache` is NOT retired
 *  - no duplicate core or detail identities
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

const CORE = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;

const RETIRED = [
  'migraine-headache',
  'lower-back-pain',
  'lower-back-pain-left-side',
  'lower-back-pain-right-side',
  'middle-back-pain-left-side',
  'middle-back-pain-right-side',
  'upper-back-pain-left-side',
  'upper-back-pain-right-side',
  // Wisdom-tooth + balance duplicates resolved in the follow-up pass.
  'impacted-wisdom-tooth',
  'loss-of-balance',
  // Final no-detail core resolved: canonical rich `insomnia` supersedes the
  // unique-safe-prose-audited `chronic-insomnia` duplicate.
  'chronic-insomnia',
  // Final orphan detail resolved: its `locationSections` block was copied
  // verbatim onto canonical `overweight` and the duplicate detail was retired.
  'weight-body-fat-distribution',
];

// No families remain deferred: every prior deferral has been resolved.
const DEFERRED_STILL_PRESENT: string[] = [];

// Canonical cores that must survive, with the tags preserved from their retired duplicates/stubs.
const CANONICAL_WITH_PRESERVED_TAGS: Record<string, string[]> = {
  'back-lower': ['lower back', 'back pain', 'stress tension', 'body map'],
  'back-middle': ['middle back', 'back pain', 'stress tension', 'body map'],
  'back-upper': ['upper back', 'back pain', 'stress tension', 'body map'],
  'wisdom-tooth-impacted': ['impacted wisdom tooth', 'wisdom teeth', 'third molar', 'pericoronitis', 'oral surgery'],
  'balance-loss': ['loss of balance', 'dizziness', 'vertigo', 'unsteady', 'vestibular'],
};

const CANONICAL_RICH = [
  'back-lower',
  'back-middle',
  'back-upper',
  'migraines',
  'wisdom-tooth-impacted',
  'balance-loss',
  'insomnia',
];

// Unique safe mindfulness prompts preserved from the retired `chronic-insomnia`
// duplicate: exact strings appended onto the canonical core, no prose merged.
const CANONICAL_WITH_PRESERVED_PROMPTS: Record<string, string[]> = {
  insomnia: [
    'What am I afraid will happen if I completely surrender control for 8 hours?',
    'What unresolved safety or trust issue did I fail to address during the light of day?',
  ],
};

// Canonical medical fallback prose must be the safety-remediated text, never the
// retired duplicate's stress-causation framing (which was consciously withheld).
const CANONICAL_SAFE_PROSE: Array<{ id: string; mustInclude: string; mustNotMatch: RegExp }> = [
  {
    id: 'wisdom-tooth-impacted',
    mustInclude: 'third molar that fails to fully erupt',
    mustNotMatch: /masseter hypertonicity|high-stress autonomic arousal/i,
  },
  {
    id: 'balance-loss',
    mustInclude: 'is a symptom, not a diagnosis',
    mustNotMatch: /stress-induced autonomic dysregulation/i,
  },
];

const detailIds = new Map<string, number>();
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const detail = new Map<string, any>();
const detailOwner = new Map<string, string>();
for (const f of detailFiles) {
  for (const r of JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8'))) {
    detailIds.set(r.id, (detailIds.get(r.id) || 0) + 1);
    detail.set(r.id, r);
    if (!detailOwner.has(r.id)) detailOwner.set(r.id, f);
  }
}

// Mirrors src/data/index.ts getCategorySlug(): the loader only requests
// `<categorySlug>-detail.json`, so the detail must live in exactly that file.
function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EXPECTED_DETAIL_OWNER: Record<string, string> = {
  'wisdom-tooth-impacted': 'head-and-neck-detail.json',
  'balance-loss': 'general-and-energy-detail.json',
  insomnia: 'skin-and-sleep-detail.json',
};

const coreIds = new Map<string, number>();
for (const c of CORE) coreIds.set(c.id, (coreIds.get(c.id) || 0) + 1);

console.log('--- Identity Retirement Tests ---\n');

// Retired entries are gone.
for (const id of RETIRED) {
  assert(!coreIds.has(id), `retired core ${id} no longer exists`);
  assert(!detailIds.has(id), `retired id ${id} has no lingering detail`);
}

// Deferred families are intentionally still present (so a future pass notices them).
for (const id of DEFERRED_STILL_PRESENT) {
  assert(coreIds.has(id), `deferred core ${id} intentionally still present (needs human decision)`);
}

// Generic headache must NOT be retired accidentally.
assert(coreIds.has('headache'), 'generic headache remains independent');

// No duplicate core identities.
const dupCores = [...coreIds.entries()].filter(([, n]) => n > 1);
assert(dupCores.length === 0, `no duplicate core ids (${dupCores.map(([id]) => id).join(', ') || '0'})`);

// No duplicate detail identities.
const dupDetails = [...detailIds.entries()].filter(([, n]) => n > 1);
assert(dupDetails.length === 0, `no duplicate detail ids (${dupDetails.map(([id]) => id).join(', ') || '0'})`);

// Exact-lookup reachability: detail sits in the file the runtime loader requests for the
// canonical category, so getDetailForAilment(canonicalId, categorySlug) resolves rich.
for (const [id, expectedFile] of Object.entries(EXPECTED_DETAIL_OWNER)) {
  const core = CORE.find((c) => c.id === id);
  const slug = categorySlug(core?.category ?? '');
  assert(`${slug}-detail.json` === expectedFile, `${id} category slugifies to the expected detail file (${slug})`);
  assert(detailOwner.get(id) === expectedFile, `${id} rich detail lives in ${expectedFile}`);
}

// Canonical medical fallback prose carries red-flag medicine, not stress causation.
for (const { id, mustInclude, mustNotMatch } of CANONICAL_SAFE_PROSE) {
  const core = CORE.find((c) => c.id === id);
  const physio: string = core?.physiologicalDescription ?? '';
  assert(physio.includes(mustInclude), `${id} canonical physiologicalDescription carries red-flag medical text`);
  assert(!mustNotMatch.test(physio), `${id} canonical prose no longer frames the condition as stress-caused`);
  const d = detail.get(id);
  assert(
    JSON.stringify(d ?? {}).includes(mustInclude),
    `${id} canonical rich detail already serves the same safety-remediated text`
  );
}

// Canonical cores survive with their rich detail.
for (const id of CANONICAL_RICH) {
  assert(coreIds.has(id), `canonical core ${id} exists exactly once`);
  const d = detail.get(id);
  assert(!!d?.structuredContent && !!d?.tones && !!d?.medical_safety, `canonical ${id} still owns a rich detail`);
}

// Unique safe prompts preserved onto the canonical insomnia core.
for (const [id, expectedPrompts] of Object.entries(CANONICAL_WITH_PRESERVED_PROMPTS)) {
  const core = CORE.find((c) => c.id === id);
  const prompts: string[] = core?.mindfulnessPrompts ?? [];
  for (const prompt of expectedPrompts) {
    assert(prompts.includes(prompt), `${id} preserved mindfulness prompt "${prompt}" from retired duplicate`);
  }
}

// Unique safe tags + riskLevel preserved onto canonical back cores.
for (const [id, expectedTags] of Object.entries(CANONICAL_WITH_PRESERVED_TAGS)) {
  const core = CORE.find((c) => c.id === id);
  const tags: string[] = core?.tags ?? [];
  for (const tag of expectedTags) {
    assert(tags.includes(tag), `${id} preserved tag "${tag}" from retired stub`);
  }
  assert(typeof core?.riskLevel === 'string' && core.riskLevel.length > 0, `${id} preserved riskLevel`);
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
