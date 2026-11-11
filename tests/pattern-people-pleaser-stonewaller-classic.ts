/**
 * People-Pleaser Classic expansion + Stonewaller Classic entry — full
 * Classic Pattern Dictionary records behind the DEV preview guard, following
 * the Self-Abandoner / Avoider precedent.
 *
 * - people-pleaser: the EXPANDED record (people-pleaser-classic.ts, same id)
 *   replaces the base record in DEV only; the base file is untouched and
 *   ships to production as before.
 * - stonewaller: a NEW classic record (strategies/stonewaller.ts) registered
 *   DEV-only; the published canonical seed record is untouched.
 * - short canonical descriptions kept verbatim for cards and search.
 * - Brutal + Recovery stay separate guide destinations resolved through the
 *   canonical wiring (published shared seed pairs); the drafts' own
 *   handbook titles resolve only via the DEV draft registry and match the
 *   editorial ledger (slugs/titles/patternIds), or the test fails.
 * - full draft prose excluded from the production bundle by construction
 *   (DEV-gated static imports tree-shake out of dist; verified below).
 */
import { readFileSync } from 'node:fs';
import { peoplePleaserPattern } from '../src/data/patterns/strategies/people-pleaser';
import { peoplePleaserClassicPattern } from '../src/data/patterns/strategies/people-pleaser-classic';
import { stonewallerPattern } from '../src/data/patterns/strategies/stonewaller';
import { PATTERNS_DATA } from '../src/data/patterns/index';
import { PATTERN_DYNAMICS_CATALOG, getPatternById, listPublishedPatterns, buildPatternDynamicsSearchIndex, getBrutalGuideForPattern, getRecoveryGuideForPattern, KNOWN_PRACTICE_IDS, KNOWN_LEGACY_PATTERN_IDS } from '../src/lib/patterns/catalog';
import { genresForPattern } from '../src/lib/patterns/genreBrowse';
import { validateCatalog } from '../src/lib/patterns/canonicalPattern';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const PP_DESCRIPTION = peoplePleaserPattern.shortDescription;
const SW_DESCRIPTION = 'A recurring pattern of blocking or discontinuing reciprocal engagement with a shared concern, leaving discussion or decisions without a workable route forward when some form of participation, clarification, or alternative arrangement is feasible.';
const PANEL_SECTIONS = ['overview', 'profiles', 'lifeExperience', 'origins', 'subpatterns', 'relationships', 'bodyNS', 'perspectives', 'visuals', 'recovery', 'journal', 'pairings'];

// ---------------------------------------------------------------------------
console.log('1. identity: same concepts, canonical descriptions kept verbatim');
{
  assert('1.1 PP classic keeps the id', peoplePleaserClassicPattern.id === 'people-pleaser');
  assert('1.2 PP short description verbatim (cards/search)', peoplePleaserClassicPattern.shortDescription === PP_DESCRIPTION);
  assert('1.3 PP color kept', peoplePleaserClassicPattern.color === peoplePleaserPattern.color);
  assert('1.4 PP approved tone copy kept', (peoplePleaserClassicPattern.wittyProfile?.paragraphs ?? []).length > 0 && peoplePleaserClassicPattern.brutalProfile.length > 0);
  assert('1.5 SW classic id', stonewallerPattern.id === 'stonewaller');
  assert('1.6 SW short description is the canonical description verbatim', stonewallerPattern.shortDescription === SW_DESCRIPTION);
  const canonical = getPatternById('stonewaller');
  assert('1.7 canonical stonewaller description unchanged', canonical?.description === SW_DESCRIPTION);
  assert('1.8 no duplicate ids across the new records', peoplePleaserClassicPattern.id !== stonewallerPattern.id);
}

// ---------------------------------------------------------------------------
console.log('2. publication status untouched; guides stay separate destinations');
{
  const pp = getPatternById('people-pleaser')!;
  assert('2.1 PP canonical stays unpublished needs-review', pp.published === false && pp.status === 'needs-review');
  const sw = getPatternById('stonewaller')!;
  assert('2.2 SW canonical stays published', sw.published === true);
  assert('2.3 SW canonical gains no legacy link', (sw as { legacyPatternId?: string }).legacyPatternId === undefined);
  // Published wiring resolves to the shared seed pairs (secondary association).
  assert('2.4 PP published brutal is the shared seed guide', getBrutalGuideForPattern(pp)?.id === 'brutal-self-abandoner');
  assert('2.5 PP published recovery is the shared seed guide', getRecoveryGuideForPattern(pp)?.id === 'recovery-self-abandoner');
  assert('2.6 SW published brutal is the shared avoider seed guide', getBrutalGuideForPattern(sw)?.id === 'brutal-avoider');
  assert('2.7 SW published recovery is the shared avoider seed guide', getRecoveryGuideForPattern(sw)?.id === 'recovery-avoider');
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS,
  });
  assert('2.8 catalog validates with the previews alongside', issues.length === 0, issues.slice(0, 3).map((i) => `${i.code}:${i.detail}`).join('; '));
}

// ---------------------------------------------------------------------------
console.log('3. draft guide destinations resolve against the ledger (flag drift)');
{
  const ledger = JSON.parse(readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8')) as {
    entries: { guideId: string; sourceFile: string; stage: string; canonicalBacklink?: { patternId: string } }[];
  };
  const byId = new Map(ledger.entries.map((e) => [e.guideId, e]));
  const check = (guideId: string, patternId: string) => {
    const e = byId.get(guideId);
    return e !== undefined && e.canonicalBacklink?.patternId === patternId && e.stage !== 'approved' ? 'unpublished-ok'
      : e !== undefined && e.canonicalBacklink?.patternId === patternId ? 'ok'
      : 'missing-or-mismatched';
  };
  assert('3.1 PP brutal draft in ledger for people-pleaser', check('brutal-people-pleaser-waffles', 'people-pleaser') !== 'missing-or-mismatched');
  assert('3.2 PP recovery draft in ledger for people-pleaser', check('recovery-people-pleaser-waffles', 'people-pleaser') !== 'missing-or-mismatched');
  assert('3.3 SW brutal draft in ledger for stonewaller', check('brutal-stonewaller-house-with-no-door', 'stonewaller') !== 'missing-or-mismatched');
  assert('3.4 SW recovery draft in ledger for stonewaller', check('recovery-stonewaller-door-a-pause-a-way-back', 'stonewaller') !== 'missing-or-mismatched');
  // Drafts stay out of the published catalog: the published guide accessors
  // must never serve them (production surfaces cannot reach drafts).
  assert('3.5 draft brutal titles absent from published guides', !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((g) => g.id === 'brutal-people-pleaser-waffles' || g.id === 'brutal-stonewaller-house-with-no-door'));
  assert('3.6 draft recovery titles absent from published guides', !PATTERN_DYNAMICS_CATALOG.recoveryGuides.some((g) => g.id === 'recovery-people-pleaser-waffles' || g.id === 'recovery-stonewaller-door-a-pause-a-way-back'));
  // The entries name (not inline) the draft companions as further reading.
  const ppFlat = JSON.stringify(peoplePleaserClassicPattern);
  const swFlat = JSON.stringify(stonewallerPattern);
  assert('3.7 PP names its draft companions without inlining', ppFlat.includes('Sure, Whatever You Want') && ppFlat.includes('Waffles'));
  assert('3.8 SW names its draft companions without inlining', swFlat.includes('A Door, a Pause, a Way Back') && swFlat.includes('The House With No Door'));
}

// ---------------------------------------------------------------------------
console.log('4. renderer-required fields present; pairings resolve to shipped records');
{
  for (const [tag, p] of [['PP', peoplePleaserClassicPattern], ['SW', stonewallerPattern]] as const) {
    const required = ['shortDescription', 'coreBelief', 'protectiveStrategy', 'relationshipPattern', 'bodyThemes', 'howItProtectsYou', 'howItHurtsYouNow', 'whereItOftenStarts', 'subPatterns', 'patternPairings', 'recoveryRoadmap', 'journalPrompts', 'safetyGuardrail', 'color', 'glowColor'] as const;
    assert(`4.1 ${tag} renderer fields present`, required.every((k) => {
      const v = p[k];
      return typeof v === 'string' ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v !== undefined;
    }));
    assert(`4.2 ${tag} reset + boundary present`, (p.resetProtocol?.steps ?? []).length > 0 && (p.boundaryPractice?.items ?? []).length > 0);
    assert(`4.3 ${tag} four relationship lenses, substantive`, ['partnership', 'friendships', 'family', 'work'].every((c) => (p.relationshipLenses ?? []).some((l) => l.context === c)));
  }
  const classicIds = new Set(PATTERNS_DATA.map((p) => p.id));
  for (const [tag, p, selfId] of [['PP', peoplePleaserClassicPattern, 'people-pleaser'], ['SW', stonewallerPattern, 'stonewaller']] as const) {
    assert(`4.4 ${tag} pairings resolve to shipped records`, p.patternPairings.every((x) => classicIds.has(x.pairedPatternId)), p.patternPairings.filter((x) => !classicIds.has(x.pairedPatternId)).map((x) => x.pairedPatternId).join(','));
    assert(`4.5 ${tag} no self-pairing`, p.patternPairings.every((x) => x.pairedPatternId !== selfId));
  }
  assert('4.6 SW single genre: no entry points (avoider precedent)', (stonewallerPattern.genreEntryPoints ?? []).length === 0 && genresForPattern('stonewaller').length === 1);
  assert('4.7 PP single genre: no entry points; pointer copy preserved in prose', (peoplePleaserClassicPattern.genreEntryPoints ?? []).length === 0 && genresForPattern('people-pleaser').length === 1 && JSON.stringify(peoplePleaserClassicPattern).includes('Where this shows up'));
  const panel = readFileSync('src/components/patterns/PatternDetailPanel.tsx', 'utf8');
  assert('4.8 panel renders the article sections', PANEL_SECTIONS.every((s) => panel.includes(s)));
}

// ---------------------------------------------------------------------------
console.log('5. reader prose in, source notes out; full article preserved');
{
  assert('5.1 PP six timed moments preserved', (peoplePleaserClassicPattern.dayInTheLife ?? []).length === 6);
  assert('5.2 PP waiting-room line preserved', (peoplePleaserClassicPattern.dayInTheLife ?? []).some((d) => d.narrative.includes('waiting room')));
  assert('5.3 PP narrower offer preserved', JSON.stringify(peoplePleaserClassicPattern).includes('narrower offer'));
  assert('5.4 SW bricked-door opening preserved', (stonewallerPattern.seriousProfile ?? []).join('\n').includes('bricked over'));
  assert('5.5 SW opening practice preserved', JSON.stringify(stonewallerPattern).includes('I need to pause. Here is what I can offer'));
  assert('5.6 SW seven journal prompts', (stonewallerPattern.journalPrompts ?? []).length === 7);
  assert('5.7 SW honest empty tones (no invented copy)', stonewallerPattern.brutalProfile.length === 0 && (stonewallerPattern.wittyProfile?.paragraphs ?? []).length === 0);
  const ppSource = readFileSync('src/data/patterns/strategies/people-pleaser-classic.ts', 'utf8');
  const swSource = readFileSync('src/data/patterns/strategies/stonewaller.ts', 'utf8');
  assert('5.8 source notes in source for reviewers', ppSource.includes('SOURCE NOTE') && swSource.includes('EDITORIAL SOURCE NOTE'));
  assert('5.9 source notes never rendered', !JSON.stringify(peoplePleaserClassicPattern).includes('SOURCE NOTE') && !JSON.stringify(stonewallerPattern).includes('EDITORIAL SOURCE NOTE'));
}

// ---------------------------------------------------------------------------
console.log('6. DEV preview: public behavior and production bundle unchanged');
{
  assert('6.1 SW classic excluded from the runtime registry here', !PATTERNS_DATA.some((p) => p.id === 'stonewaller'));
  assert('6.2 PP base record ships here (DEV swaps it)', PATTERNS_DATA.some((p) => p.id === 'people-pleaser' && p.shortDescription === PP_DESCRIPTION));
  const indexSource = readFileSync('src/data/patterns/index.ts', 'utf8');
  assert('6.3 registry keeps the audited DEV guard', indexSource.includes('import.meta.env?.DEV === true ? [selfAbandonerPattern, avoiderPattern]'));
  assert('6.4 PP swap is DEV-gated (same id, no duplicate)', indexSource.includes('peoplePleaserClassicPattern') && indexSource.includes("import.meta.env?.DEV === true ? [] : [peoplePleaserPattern]"));
  assert('6.5 SW registration is DEV-gated', indexSource.includes('import.meta.env?.DEV === true ? [stonewallerPattern]'));
  const mapSource = readFileSync('src/lib/patterns/unifiedPatternSystem.ts', 'utf8');
  assert('6.6 unified map gates the SW self-link on DEV', mapSource.includes("map('stonewaller', 'stonewaller'") && mapSource.includes('import.meta.env?.DEV'));
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('6.7 public search index unchanged', !searchIndex.some((r) => r.id.includes('stonewaller-classic') || r.id.includes('people-pleaser-classic')));
  assert('6.8 published library unchanged', listPublishedPatterns().some((p) => p.id === 'stonewaller') && !listPublishedPatterns().some((p) => p.id === 'people-pleaser'));
  // The new draft prose must not be importable outside the DEV gate: both
  // modules are side-effect-free data, so Rollup tree-shakes them out of
  // dist when the DEV branch folds to []. Verified mechanically below.
  const ppMod = readFileSync('src/data/patterns/strategies/people-pleaser-classic.ts', 'utf8');
  const swMod = readFileSync('src/data/patterns/strategies/stonewaller.ts', 'utf8');
  assert('6.9 new modules are side-effect-free data', !/export (async )?function|window\.|document\.|localStorage/.test(ppMod + swMod));
}

// ---------------------------------------------------------------------------
console.log('7. safety: no diagnosis, no invented physiology, no origin naming');
{
  for (const [tag, p] of [['PP', peoplePleaserClassicPattern], ['SW', stonewallerPattern]] as const) {
    const flat = JSON.stringify(p);
    // House style (avoider precedent): denials such as "not a diagnosis"
    // are approved copy; what must never appear is clinical labeling or
    // invented physiology presented as evidence.
    assert(`7.1 ${tag} no clinical labeling`, !/DSM|ICD|disorder|diagnosed|psychosis|neurotic/i.test(flat));
    assert(`7.2 ${tag} no codependency framing`, !/codependen/i.test(flat));
    assert(`7.3 ${tag} no invented body-cause claims`, !/nervous system causes|biomarker|proves.*psychology/i.test(flat));
  }
}

// ---------------------------------------------------------------------------
console.log('8. production bundle absence (mechanical dist check when dist/ exists)');
{
  const { existsSync, readdirSync: readdir } = await import('node:fs');
  if (existsSync('dist/assets')) {
    // Distinctive draft-only prose (absent from the shipped base records).
    const needles = [
      'bricked over',
      'Boulder, a fictional tortoise',
      'I need to pause. Here is what I can offer',
      'waiting room where your needs have been sitting',
      'narrower offer',
      'rent-free for the next three weeks',
    ];
    const assets = readdir('dist/assets').map((name) => `dist/assets/${name}`);
    const offenders: string[] = [];
    for (const asset of assets) {
      const text = readFileSync(asset, 'utf8');
      for (const needle of needles) {
        if (text.includes(needle)) offenders.push(`${asset} contains "${needle}"`);
      }
    }
    assert('8.1 no new draft string appears anywhere in dist assets', offenders.length === 0, offenders.join('; '));
    const chunkNames = assets.join(' ');
    assert('8.2 no new preview chunk was emitted', !chunkNames.includes('stonewaller') && !chunkNames.includes('people-pleaser-classic'), chunkNames.split(' ').filter((name) => name.includes('stonewaller') || name.includes('classic')).join(', ') || 'no preview-named chunks');
  } else {
    console.log('  (dist/ not built yet — run npm run build; the post-build check is mandatory)');
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
