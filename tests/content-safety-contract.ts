/**
 * Content-safety contract — the broad future guard (smoke alarm, not the fire
 * department). It runs the reusable rule engine from `contentSafety.ts` over the
 * whole corpus and asserts the structural invariants that every past cleanup
 * batch established.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  findFabricatedAuthority,
  findCorruptionArtifacts,
  findRetiredSchemaKeys,
  classifySurface,
  scanAilmentForFindings,
  clusterSafetyBlocks,
  getRecordsWithoutAuthoredSafety,
  GENERIC_FALLBACK_TAGS,
} from '../src/lib/ailments/contentSafety';
import { formatParagraphText, joinParagraphs } from '../src/lib/ailments/formatting';
import { getEnrichedAilment } from '../src/lib/ailments/enrichment';
import {
  groupAilmentReflectionPrompts,
  flattenReflectionGroups,
  getDuplicateReflectionPromptIdentities,
} from '../src/lib/ailments/reflectionPrompts';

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
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details: any[] = [];
for (const f of detailFiles) details.push(...JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8')));

// Mirrors `mergeCoreAndDetail` from src/data/index.ts, which cannot be imported
// here because that module relies on Vite's `import.meta.glob`.
const mergeCoreAndDetail = (core: any, detail: any) => ({
  ...core,
  structuredContent: detail?.structuredContent,
  tones: detail?.tones,
  medical_safety: detail?.medical_safety,
});

console.log('--- Content Safety Contract ---\n');

// Identity.
const coreIds = cores.map((c) => c.id);
const detailIds = details.map((d) => d.id);
assert(coreIds.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${coreIds.length})`);
assert(detailIds.length === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${detailIds.length})`);
assert(new Set(coreIds).size === coreIds.length, 'core IDs are unique');
assert(new Set(detailIds).size === detailIds.length, 'detail IDs are unique');
assert(detailIds.every((id) => coreIds.includes(id)), 'zero orphan details');
assert(coreIds.every((id) => detailIds.includes(id)), 'zero no-detail cores');

// Retired schema.
const retired = details.flatMap((d) => findRetiredSchemaKeys(d));
assert(retired.length === 0, `zero retired top-level biologyPath keys (found ${retired.length})`);

// Authored safety coverage.
const withoutSafety = getRecordsWithoutAuthoredSafety(details);
assert(withoutSafety.length === 0, `all ${EXPECTED_DETAIL_COUNT} details own a medical_safety block (missing: ${withoutSafety.join(', ') || 'none'})`);

// Safety ownership drift: every shared cluster must be same-family (single category).
// Detail records do not carry `category` (it lives on the core record), so the
// clusters must be built from the joined view — otherwise `categories` is always
// empty and the cross-system guard silently passes on anything.
const coreById = new Map<string, any>(cores.map((c) => [c.id, c]));
const detailsWithCategory = details.map((d) => ({ ...d, category: coreById.get(d.id)?.category }));
assert(
  detailsWithCategory.every((d) => typeof d.category === 'string' && d.category.length > 0),
  'every detail resolves a category from its core (drift check is not vacuous)'
);
const multiClusters = clusterSafetyBlocks(detailsWithCategory).filter((c) => c.count > 1);
const crossSystem = multiClusters.filter((c) => c.categories.length > 1);
assert(
  crossSystem.length === 0,
  `no safety block is shared across unrelated body systems (${crossSystem.length} cross-system clusters: ${crossSystem.map((c) => c.members.map((m) => m.id).join('+')).join('; ') || 'none'})`
);
// Exactly two intentionally shared same-family clusters remain: the regional
// weight family and the refractive-error family. A third would mean a block was
// copied somewhere new; a smaller number means a family was fragmented.
{
  const signature = multiClusters
    .map((c) => c.members.map((m) => m.id).sort().join('+'))
    .sort();
  const expected = [
    ['eye-farsighted', 'eye-nearsighted'].join('+'),
    ['weight-arms', 'weight-belly', 'weight-hips', 'weight-thighs'].join('+'),
  ].sort();
  assert(
    signature.length === expected.length && signature.every((s, i) => s === expected[i]),
    `shared safety clusters are exactly the two reviewed families (found: ${signature.join(' | ') || 'none'})`
  );
}

// Fabricated authority / statistics / corruption, corpus-wide.
const fabricated: string[] = [];
const corrupted: string[] = [];
for (const record of details) {
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') {
      if (findFabricatedAuthority(value).length > 0) fabricated.push(`${record.id}:${path}`);
      if (findCorruptionArtifacts(value).length > 0) corrupted.push(`${record.id}:${path}`);
      return;
    }
    if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${path}[${i}]`));
    if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) walk(v, `${path}.${k}`);
    }
  };
  walk(record, record.id);
}
assert(fabricated.length === 0, `no fabricated authority/statistic pattern anywhere (found ${fabricated.length})`);
assert(corrupted.length === 0, `no known corruption artifact anywhere (found ${corrupted.length})`);

// High-confidence unsupported causal-medical patterns on medical surfaces.
const causal: string[] = [];
for (const record of details) {
  for (const finding of scanAilmentForFindings(record)) {
    if (
      finding.severity === 'high' ||
      finding.rule === 'deterministic-emotion-disease' ||
      finding.rule === 'deterministic-trauma-disease' ||
      finding.rule === 'symbolic-as-physiology'
    ) {
      causal.push(`${record.id} [${finding.surface}] ${finding.rule} @ ${finding.path}`);
    }
  }
}
assert(causal.length === 0, `no high-confidence unsupported causal-medical pattern (found ${causal.length})`);
if (causal.length) causal.slice(0, 8).forEach((c) => console.error('     •', c));

// Misleading generic fallback tags.
const misleading: string[] = [];
for (const record of details) {
  const tags: unknown = record.tags;
  if (!Array.isArray(tags)) continue;
  const bad = tags
    .filter((t): t is string => typeof t === 'string')
    .map((t) => t.toLowerCase().replace(/^#/, '').trim())
    .filter((t) => GENERIC_FALLBACK_TAGS.includes(t));
  if (bad.length) misleading.push(`${record.id} -> ${bad.join(', ')}`);
}
assert(misleading.length === 0, `no system-generated generic psychosomatic fallback tags (found ${misleading.length})`);

// Pathway validity where present.
let invalidPathways = 0;
for (const record of details) {
  const pathway = record?.structuredContent?.biologyPathway;
  if (pathway === undefined) continue;
  const ok =
    Array.isArray(pathway) &&
    pathway.length > 0 &&
    pathway.every((n: any) => typeof n?.title === 'string' && n.title.trim().length > 0);
  if (!ok) invalidPathways++;
}
assert(invalidPathways === 0, `all stored pathways are structurally valid (${invalidPathways} invalid)`);

// Reflection prompt identity uniqueness across the corpus.
let promptRefs = 0;
let duplicateRefs = 0;
for (const core of cores) {
  const detail = details.find((d) => d.id === core.id);
  const enriched = getEnrichedAilment(mergeCoreAndDetail(core, detail) as any);
  const flat = flattenReflectionGroups(enriched.id, groupAilmentReflectionPrompts(enriched));
  promptRefs += flat.length;
  duplicateRefs += getDuplicateReflectionPromptIdentities(flat).length;
}
assert(duplicateRefs === 0, `reflection prompt identities are unique across the corpus (${promptRefs} refs, ${duplicateRefs} duplicates)`);
assert(promptRefs > 0, `reflection prompt corpus is present (${promptRefs} refs)`);

// RAW-SOURCE SAFETY (replacement guard for the retired render-time softener).
// Every finding above was computed on the literal JSON on disk, with no render
// pipeline in the loop. This proves the corpus is safe AT REST and that nothing
// depends on regex rewriting to become safe. If a future rewriter were required,
// the rendered pass below would still be 0 only because of it — so we also assert
// rendering is a pure pass-through for safety purposes.
{
  const rawCausal = details.reduce((n, r) => n + scanAilmentForFindings(r).length, 0);
  const renderString = (value: unknown): unknown => {
    if (typeof value === 'string') return formatParagraphText(value);
    if (Array.isArray(value)) return value.map(renderString);
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, renderString(v)])
      );
    }
    return value;
  };
  const rendered = details.map((r) => renderString(r) as any);
  const renderedCausal = rendered.reduce((n, r) => n + scanAilmentForFindings(r).length, 0);
  assert(rawCausal === 0, `RAW source corpus is safe with no render-time rewriting (${rawCausal} findings)`);
  assert(renderedCausal === 0, `rendered corpus is safe without a medical-claim rewriter (${renderedCausal} findings)`);
  assert(
    renderedCausal <= rawCausal,
    'rendering never introduces a safety finding that raw source did not have'
  );

  // Corrective and causal-noun phrasing must be byte-identical through rendering.
  const nounSamples = details
    .flatMap((r) => JSON.stringify(r).match(/[^"]*\bcauses?\b[^"]*/gi) || [])
    .filter((s) => s.length > 24);
  const altered = nounSamples.filter((s) => !/\bcauses?\b/i.test(formatParagraphText(s)));
  assert(nounSamples.length > 0, `raw corpus contains causal-noun phrasing (${nounSamples.length} samples)`);
  assert(altered.length === 0, `rendering preserves every causal noun verbatim (${altered.length} altered)`);

  // joinParagraphs (used by the pathway/clinical selectors) must not soften either.
  if (altered.length) altered.slice(0, 5).forEach((a) => console.error('     •', a.slice(0, 90)));
  const joined = joinParagraphs(['Stress can worsen symptoms.', 'Other causes must be excluded.']);
  assert(joined.includes('causes') && !/may contribute to/.test(joined), 'joinParagraphs is a pure pass-through for claim language');
}

// Sanity: the surface classifier distinguishes medical from reflective.
assert(classifySurface('physiologicalDescription') === 'medical', 'classifier: physiologicalDescription is medical');
assert(classifySurface('tones.witty.metaphorText') === 'reflective', 'classifier: witty metaphor is reflective');
assert(classifySurface('medical_safety.critical_alerts[0]') === 'safety', 'classifier: medical_safety is safety');

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
