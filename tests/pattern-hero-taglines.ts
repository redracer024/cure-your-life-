/**
 * Hero taglines — canonical coverage + shared-page resolution.
 *
 * Proves:
 *   1. the tagline map covers every current catalog id exactly once
 *      (no new/unmatched ids, no dupes, no empty lines);
 *   2. tagline copy is verbatim from the supplied TSV;
 *   3. the shared model resolves heroLine from the map when pageConfig has
 *      no explicit entry, and pageConfig still wins where it exists;
 *   4. rollout gating is untouched (shared page still engages only for
 *      configured ids with a Classic record).
 */
import { readFileSync } from 'node:fs';
import { PATTERN_DYNAMICS_CATALOG, getPatternById } from '../src/lib/patterns/catalog';
import { getPatternPageConfig, isSharedPageAvailable, isSharedPageConfigured } from '../src/data/patterns/pageConfig';
import { HERO_TAGLINES, getHeroTagline, listHeroTaglineIds } from '../src/data/patterns/heroTaglines';
import { buildSharedPageModel } from '../src/lib/patterns/sharedPage';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

// ── 1. catalog coverage ──────────────────────────────────────────────────
const catalogIds = PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id);
const taglineIds = listHeroTaglineIds();
assert('1.1 map holds 77 taglines', taglineIds.length === 77, String(taglineIds.length));
assert('1.2 catalog holds 77 patterns', catalogIds.length === 77, String(catalogIds.length));
assert('1.3 no duplicate catalog ids', new Set(catalogIds).size === catalogIds.length);
assert('1.4 no duplicate tagline ids', new Set(taglineIds).size === taglineIds.length);
const inCatalogNotTagged = catalogIds.filter((id) => !HERO_TAGLINES[id]);
const inTagNotCatalog = taglineIds.filter((id) => !getPatternById(id));
assert('1.5 every catalog id has a tagline (none unmatched)', inCatalogNotTagged.length === 0, JSON.stringify(inCatalogNotTagged));
assert('1.6 every tagline id matches a catalog id exactly once (none new)', inTagNotCatalog.length === 0, JSON.stringify(inTagNotCatalog));
assert(
  '1.7 no empty taglines',
  taglineIds.every((id) => typeof HERO_TAGLINES[id] === 'string' && HERO_TAGLINES[id].trim().length > 0),
);
assert('1.8 unknown id yields null', getHeroTagline('no-such-pattern') === null);

// ── 2. TSV verbatim ──────────────────────────────────────────────────────
{
  const tsv = readFileSync('/home/ni/Downloads/pattern-hero-taglines.tsv', 'utf8').trim().split('\n');
  tsv.shift();
  let mismatches = 0;
  for (const line of tsv) {
    const [id, ...rest] = line.split('\t');
    if (HERO_TAGLINES[id] !== rest.join('\t')) mismatches++;
  }
  assert('2.1 all 77 taglines verbatim from the TSV', mismatches === 0, `${mismatches} mismatched`);
}

// ── 3. model resolution ──────────────────────────────────────────────────
{
  // Unconfigured pattern with no Classic: tagline resolves via the map.
  const sparse = getPatternById('stonewaller')!;
  const sparseModel = buildSharedPageModel({ pattern: sparse, classic: null, satire: null, recovery: null });
  assert('3.1 unconfigured pattern resolves heroLine from the tagline map', sparseModel.heroLine === getHeroTagline('stonewaller'), String(sparseModel.heroLine));

  // Config-explicit entries still win verbatim (and agree with the TSV).
  for (const id of ['chronic-procrastinator', 'the-chronic-interrupter', 'people-pleaser']) {
    const pattern = getPatternById(id)!;
    const model = buildSharedPageModel({ pattern, classic: null, satire: null, recovery: null });
    assert(`3.2 config wins for ${id}`, model.heroLine === getPatternPageConfig(id).heroLine, String(model.heroLine));
    assert(`3.3 config agrees with TSV for ${id}`, getPatternPageConfig(id).heroLine === getHeroTagline(id), `${getPatternPageConfig(id).heroLine} vs ${getHeroTagline(id)}`);
  }
}

// ── 4. rollout: pages for all 77, explicit config still just the pilot ────
// (Changed for the "pages for every listed pattern" request: previously
// this section asserted taglines alone do NOT enable the shared page. Now
// tagline presence IS the availability signal, while the explicit config
// registry — and the published/preview visibility gate in Detail — stay
// exactly as they were.)
{
  assert('4.1 explicit config still holds only the three pilot ids', isSharedPageConfigured('chronic-procrastinator') && isSharedPageConfigured('the-chronic-interrupter') && isSharedPageConfigured('people-pleaser') && !isSharedPageConfigured('stonewaller') && !isSharedPageConfigured('martyr'));
  const unavailable = taglineIds.filter((id) => !isSharedPageAvailable(id));
  assert('4.2 all 77 taglined patterns have a shared page available', unavailable.length === 0, JSON.stringify(unavailable));
  assert('4.3 unknown id still has no page', !isSharedPageAvailable('no-such-pattern'));
  // No-Classic patterns resolve the honest minimal page, never invented copy.
  const sparse = getPatternById('stonewaller')!;
  const sparseModel = buildSharedPageModel({ pattern: sparse, classic: null, satire: null, recovery: null });
  assert('4.4 no-Classic page carries hero + definition with no invented sections', sparseModel.heroLine === getHeroTagline('stonewaller') && sparseModel.sections.length === 0, sparseModel.sections.map((s) => s.id).join(','));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  errors.forEach((error) => console.error('  -', error));
  process.exit(1);
}
process.exit(0);
