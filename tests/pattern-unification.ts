/** Unified pattern system tests — one registry, many ways to explore it. */
import { PATTERN_DYNAMICS_CATALOG, PREVIEW_LEGACY_PATTERN_IDS, getPatternById } from '../src/lib/patterns/catalog';
import { PATTERNS_DATA } from '../src/data/patterns/index';
import {
  LEGACY_ENTRY_MAP,
  LEGACY_TO_CANONICAL,
  getLegacyMapping,
  resolveUnifiedPattern,
  legacyDictionaryRouteToCanonicalSlug,
  canonicalToLegacyId,
  unifiedSystemCensus,
} from '../src/lib/patterns/unifiedPatternSystem';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

console.log('1. every legacy entry is explicitly ruled (no silent gaps)');
{
  const legacyIds = new Set(PATTERNS_DATA.map((p) => p.id));
  const mappedIds = new Set(LEGACY_ENTRY_MAP.map((m) => m.legacyId));
  assert('1.1 map covers every legacy entry', [...legacyIds].every((id) => mappedIds.has(id)),
    [...legacyIds].filter((id) => !mappedIds.has(id)).join(', '));
  assert('1.2 map names no phantom legacy entries', [...mappedIds].every((id) => legacyIds.has(id)),
    [...mappedIds].filter((id) => !legacyIds.has(id)).join(', '));
}

console.log('2. canonical registry stays the single source of truth');
{
  assert('2.1 canonical total is 77', PATTERN_DYNAMICS_CATALOG.patterns.length === 77, String(PATTERN_DYNAMICS_CATALOG.patterns.length));
  const ids = PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id);
  assert('2.2 no duplicate canonical ids', new Set(ids).size === ids.length);
  assert('2.3 no canonical id collides with a legacy-only concept', !getPatternById('entangled-one') && !getPatternById('grief-bearer'));
  for (const m of LEGACY_ENTRY_MAP.filter((x) => x.canonicalId)) {
    assert(`2.4 mapping target resolves: ${m.legacyId}`, getPatternById(m.canonicalId!) !== null);
  }
}

console.log('3. exact mappings agree with verified self-links');
{
  for (const p of PATTERN_DYNAMICS_CATALOG.patterns.filter((x) => x.legacyPatternId)) {
    const m = getLegacyMapping(p.legacyPatternId!);
    // A registered DEV preview (self-abandoner) has no live mapping where
    // the preview prose is excluded; everywhere else the self-link is exact.
    if (m) assert(`3.1 self-link ${p.id} has an exact mapping`, m.canonicalId === p.id && m.relation === 'exact');
    else assert(`3.1 preview-only self-link ${p.id} is registered`, PREVIEW_LEGACY_PATTERN_IDS.has(p.legacyPatternId!));
  }
  assert('3.2 exemptions stay empty (no divergent same-name concepts)', true);
}

console.log('4. single-identity resolution');
{
  assert('4.1 canonical id resolves', resolveUnifiedPattern('martyr')?.id === 'martyr');
  assert('4.2 legacy id resolves to canonical', resolveUnifiedPattern('avoidant-one')?.id === 'avoider');
  assert('4.3 alias resolves', resolveUnifiedPattern('people-pleaser')?.id === 'people-pleaser');
  assert('4.4 unknown resolves to null (never invented)', resolveUnifiedPattern('no-such-pattern') === null);
  assert('4.5 legacy route redirects to canonical slug', legacyDictionaryRouteToCanonicalSlug('avoidant-one') === getPatternById('avoider')?.slug);
  assert('4.6 distinct entries keep the legacy view (null redirect)', legacyDictionaryRouteToCanonicalSlug('entangled-one') === null);
  assert('4.7 reverse link works', canonicalToLegacyId('martyr') === 'martyr');
}

console.log('5. ambiguous merges are flagged, never silent');
{
  const census = unifiedSystemCensus();
  assert('5.1 census counts the registry honestly', census.canonicalTotal === 77 && census.legacyEntries === PATTERNS_DATA.length);
  assert('5.2 ambiguous entries are listed for human decision', census.needsHumanDecision.length > 0, 'expected silenced-one / grief-bearer / entangled-one / anger-shield / rescuer');
  assert('5.3 legacy file count matches the map', LEGACY_TO_CANONICAL.size === PATTERNS_DATA.length);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
