/**
 * Chronic Interrupter + Chronic Procrastinator Classic entries — full Classic
 * Pattern Dictionary records shipped in every build behind honest Draft
 * badges (complete-structure visibility), following the People-Pleaser /
 * Stonewaller precedent (tests/pattern-people-pleaser-
 * stonewaller-classic.ts).
 *
 * - chronic-interrupter: a NEW classic record (strategies/chronic-
 *   interrupter.ts, id 'the-chronic-interrupter' matching the canonical id)
 *   registered universally; the canonical seed record is untouched.
 * - chronic-procrastinator: a NEW classic record (strategies/chronic-
 *   procrastinator.ts, id 'chronic-procrastinator' matching the canonical
 *   id) registered universally; the canonical seed record is untouched.
 * - short canonical descriptions kept verbatim for cards and search.
 * - Brutal + Recovery stay separate guide destinations resolved through the
 *   canonical wiring (published seed pairs); the drafts' own handbook titles
 *   resolve only via the DEV draft registry and match the editorial ledger
 *   (slugs/titles/patternIds), or the test fails.
 * - the standalone short roadmap is deliberately OMITTED from both Classic
 *   pages so the Recovery guide carries the longer sequence (recoveryRoadmap
 *   must be absent; the panel's Recovery tab falls back to Reset Protocol).
 * - needs-review draft prose ships only with its honest badges, never marked
 *   approved (the badge pairing is verified against dist below).
 */
import { readFileSync } from 'node:fs';
import { chronicInterrupterPattern } from '../src/data/patterns/strategies/chronic-interrupter';
import { chronicProcrastinatorPattern } from '../src/data/patterns/strategies/chronic-procrastinator';
import { PATTERNS_DATA } from '../src/data/patterns/index';
import { PATTERN_DYNAMICS_CATALOG, getPatternById, listPublishedPatterns, buildPatternDynamicsSearchIndex, getBrutalGuideForPattern, getRecoveryGuideForPattern } from '../src/lib/patterns/catalog';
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

const CI_DESCRIPTION = 'A pattern of recurring cutting off, completing, talking over, or redirecting another person\'s contribution in ways that displace their intended point or usable turn — particularly when the floor is not given back.';
const CP_DESCRIPTION = 'A recurring pattern of repeatedly delaying an intended or necessary task despite anticipating meaningful costs when some feasible action is available, often replacing task progress with preparation, diversion, or repeated promises to begin later.';
const PANEL_SECTIONS = ['overview', 'profiles', 'lifeExperience', 'origins', 'subpatterns', 'relationships', 'bodyNS', 'perspectives', 'visuals', 'recovery', 'journal', 'pairings'];

// ---------------------------------------------------------------------------
console.log('1. identity: canonical ids, canonical descriptions kept verbatim');
{
  assert('1.1 CI classic id matches the canonical record', chronicInterrupterPattern.id === 'the-chronic-interrupter');
  assert('1.2 CI short description is the canonical description verbatim', chronicInterrupterPattern.shortDescription === CI_DESCRIPTION);
  assert('1.3 CP classic id matches the canonical record', chronicProcrastinatorPattern.id === 'chronic-procrastinator');
  assert('1.4 CP short description is the canonical description verbatim', chronicProcrastinatorPattern.shortDescription === CP_DESCRIPTION);
  const ciCanonical = getPatternById('the-chronic-interrupter');
  const cpCanonical = getPatternById('chronic-procrastinator');
  assert('1.5 canonical CI description unchanged', ciCanonical?.description === CI_DESCRIPTION);
  assert('1.6 canonical CP description unchanged', cpCanonical?.description === CP_DESCRIPTION);
  assert('1.7 no duplicate ids across the new records', chronicInterrupterPattern.id !== chronicProcrastinatorPattern.id);
  // The canonical records carry explicit self-links so the pattern page can
  // render the full Classic article inline in Understand in every build.
  assert('1.8 CI canonical self-links the preview classic', (ciCanonical as { legacyPatternId?: string })?.legacyPatternId === 'the-chronic-interrupter');
  assert('1.9 CP canonical self-links the preview classic', (cpCanonical as { legacyPatternId?: string })?.legacyPatternId === 'chronic-procrastinator');
}

// ---------------------------------------------------------------------------
console.log('2. publication status untouched; guides stay separate destinations');
{
  const ci = getPatternById('the-chronic-interrupter')!;
  assert('2.1 CI canonical stays draft + unpublished', ci.published === false && ci.status === 'draft');
  const cp = getPatternById('chronic-procrastinator')!;
  assert('2.2 CP canonical publication status unchanged (published seed)', cp.published === true);
  // Published guide accessors must never serve drafts.
  const ciBrutal = getBrutalGuideForPattern(ci);
  const ciRecovery = getRecoveryGuideForPattern(ci);
  assert('2.3 CI published brutal is not a draft handbook', ciBrutal === null || (ciBrutal.id !== 'brutal-chronic-interrupter-sentence-ends' && ciBrutal.id !== 'brutal-people-pleaser-waffles'));
  assert('2.4 CI published recovery is not a draft handbook', ciRecovery === null || (ciRecovery.id !== 'recovery-chronic-interrupter-give-the-floor' && ciRecovery.id !== 'recovery-people-pleaser-waffles'));
  const cpBrutal = getBrutalGuideForPattern(cp);
  const cpRecovery = getRecoveryGuideForPattern(cp);
  assert('2.5 CP published brutal is not a draft handbook', cpBrutal === null || (cpBrutal.id !== 'brutal-procrastinator-excellent-business-plan'));
  assert('2.6 CP published recovery is not a draft handbook', cpRecovery === null || (cpRecovery.id !== 'recovery-procrastinator-next-action'));
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
  });
  assert('2.7 catalog validates with the previews alongside', issues.length === 0, issues.slice(0, 3).map((i) => `${i.code}:${i.detail}`).join('; '));
}

// ---------------------------------------------------------------------------
console.log('3. draft guide destinations resolve against the ledger (flag drift)');
{
  const ledger = JSON.parse(readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8')) as {
    entries: { guideId: string; sourceFile: string; stage: string; canonicalBacklink?: { patternId: string } }[];
  };
  const byId = new Map(ledger.entries.map((e) => [e.guideId, e]));
  const check = (guideId: string, patternId: string, sourceFile: string) => {
    const e = byId.get(guideId);
    if (!e) return 'missing';
    if (e.canonicalBacklink?.patternId !== patternId) return `backlink-mismatch:${e.canonicalBacklink?.patternId}`;
    if (e.sourceFile !== sourceFile) return `source-mismatch:${e.sourceFile}`;
    return 'ok';
  };
  assert('3.1 CI brutal draft in ledger for the-chronic-interrupter', check('brutal-chronic-interrupter-sentence-ends', 'the-chronic-interrupter', 'i-know-how-your-sentence-ends.md') === 'ok', check('brutal-chronic-interrupter-sentence-ends', 'the-chronic-interrupter', 'i-know-how-your-sentence-ends.md'));
  assert('3.2 CI recovery draft in ledger for the-chronic-interrupter', check('recovery-chronic-interrupter-give-the-floor', 'the-chronic-interrupter', 'give-the-floor-back.md') === 'ok', check('recovery-chronic-interrupter-give-the-floor', 'the-chronic-interrupter', 'give-the-floor-back.md'));
  assert('3.3 CP brutal draft in ledger for chronic-procrastinator', check('brutal-procrastinator-excellent-business-plan', 'chronic-procrastinator', 'tomorrow-has-an-excellent-business-plan.md') === 'ok', check('brutal-procrastinator-excellent-business-plan', 'chronic-procrastinator', 'tomorrow-has-an-excellent-business-plan.md'));
  assert('3.4 CP recovery draft in ledger for chronic-procrastinator', check('recovery-procrastinator-next-action', 'chronic-procrastinator', 'name-the-next-action-do-that-part.md') === 'ok', check('recovery-procrastinator-next-action', 'chronic-procrastinator', 'name-the-next-action-do-that-part.md'));
  // Draft manuscripts exist on disk (the actual read destinations in DEV).
  assert('3.5 CI brutal manuscript exists', (() => { try { readFileSync('content-import/pattern-handbooks/i-know-how-your-sentence-ends.md', 'utf8'); return true; } catch { return false; } })());
  assert('3.6 CI recovery manuscript exists', (() => { try { readFileSync('content-import/pattern-handbooks/give-the-floor-back.md', 'utf8'); return true; } catch { return false; } })());
  assert('3.7 CP brutal manuscript exists', (() => { try { readFileSync('content-import/pattern-handbooks/tomorrow-has-an-excellent-business-plan.md', 'utf8'); return true; } catch { return false; } })());
  assert('3.8 CP recovery manuscript exists', (() => { try { readFileSync('content-import/pattern-handbooks/name-the-next-action-do-that-part.md', 'utf8'); return true; } catch { return false; } })());
  // Drafts stay out of the published catalog.
  assert('3.9 draft brutal titles absent from published guides', !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((g) => g.id === 'brutal-chronic-interrupter-sentence-ends' || g.id === 'brutal-procrastinator-excellent-business-plan'));
  assert('3.10 draft recovery titles absent from published guides', !PATTERN_DYNAMICS_CATALOG.recoveryGuides.some((g) => g.id === 'recovery-chronic-interrupter-give-the-floor' || g.id === 'recovery-procrastinator-next-action'));
  // The entries name (not inline) the draft companions as further reading.
  const ciFlat = JSON.stringify(chronicInterrupterPattern);
  const cpFlat = JSON.stringify(chronicProcrastinatorPattern);
  assert('3.11 CI names its draft companions without inlining', ciFlat.includes('Give the Floor Back') && ciFlat.includes('I Know How Your Sentence Ends'));
  assert('3.12 CP names its draft companions without inlining', cpFlat.includes('Name the Next Action. Do That Part.') && cpFlat.includes('Tomorrow Has an Excellent Business Plan'));
}

// ---------------------------------------------------------------------------
console.log('4. renderer-required fields present; pairings resolve to shipped records');
{
  for (const [tag, p] of [['CI', chronicInterrupterPattern], ['CP', chronicProcrastinatorPattern]] as const) {
    const required = ['shortDescription', 'coreBelief', 'protectiveStrategy', 'relationshipPattern', 'bodyThemes', 'howItProtectsYou', 'howItHurtsYouNow', 'whereItOftenStarts', 'subPatterns', 'patternPairings', 'journalPrompts', 'safetyGuardrail', 'color', 'glowColor'] as const;
    assert(`4.1 ${tag} renderer fields present`, required.every((k) => {
      const v = p[k];
      return typeof v === 'string' ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v !== undefined;
    }));
    assert(`4.2 ${tag} reset + boundary present (one practical exercise)`, (p.resetProtocol?.steps ?? []).length > 0 && (p.boundaryPractice?.items ?? []).length > 0);
    assert(`4.3 ${tag} four relationship lenses, substantive`, ['partnership', 'friendships', 'family', 'work'].every((c) => (p.relationshipLenses ?? []).some((l) => l.context === c)));
    assert(`4.4 ${tag} standalone roadmap omitted (Recovery guide carries it)`, (p as { recoveryRoadmap?: unknown }).recoveryRoadmap === undefined);
    assert(`4.5 ${tag} pattern loop preserved`, (p.patternLoop ?? []).length === 8);
  }
  const classicIds = new Set(PATTERNS_DATA.map((p) => p.id));
  for (const [tag, p, selfId] of [['CI', chronicInterrupterPattern, 'the-chronic-interrupter'], ['CP', chronicProcrastinatorPattern, 'chronic-procrastinator']] as const) {
    assert(`4.6 ${tag} pairings resolve to shipped records`, p.patternPairings.every((x) => classicIds.has(x.pairedPatternId)), p.patternPairings.filter((x) => !classicIds.has(x.pairedPatternId)).map((x) => x.pairedPatternId).join(','));
    assert(`4.7 ${tag} no self-pairing`, p.patternPairings.every((x) => x.pairedPatternId !== selfId));
  }
  assert('4.8 CI single genre: no entry points', (chronicInterrupterPattern.genreEntryPoints ?? []).length === 0 && genresForPattern('the-chronic-interrupter').length === 1);
  assert('4.9 CP single genre: no entry points', (chronicProcrastinatorPattern.genreEntryPoints ?? []).length === 0 && genresForPattern('chronic-procrastinator').length === 1);
  const panel = readFileSync('src/components/patterns/PatternDetailPanel.tsx', 'utf8');
  assert('4.10 panel renders the article sections', PANEL_SECTIONS.every((s) => panel.includes(s)));
  assert('4.11 panel defaults to Serious when Witty is empty (article easy to find)', panel.includes('hasWitty') && panel.includes("'witty' : 'serious'"));
  assert('4.12 panel Recovery falls back past a missing roadmap', panel.includes('hasRoadmap ? \'roadmap\''));
}

// ---------------------------------------------------------------------------
console.log('5. reader prose in, source notes out; full article preserved');
{
  const ciText = chronicInterrupterPattern.seriousProfile.join('\n');
  const cpText = chronicProcrastinatorPattern.seriousProfile.join('\n');
  assert('5.1 CI opening scene preserved (kitchen + car worry)', ciText.includes('The thing I was worried about was'));
  assert('5.2 CI Chatter preserved wherever the draft uses him', ciText.includes('Chatter, a fictional squirrel') && ciText.includes('WHAT I WAS TRYING TO SAY'));
  assert('5.3 CI incident loop preserved (manager meeting guess)', ciText.includes('the meeting with your manager'));
  assert('5.4 CI When Interruption Is Appropriate kept', ciText.includes('When interruption is appropriate'));
  assert('5.5 CI practice returns the floor and names the cut-off point', JSON.stringify(chronicInterrupterPattern).includes('You were still speaking. Go ahead.') && JSON.stringify(chronicInterrupterPattern).includes('What were you going to say?'));
  assert('5.6 CI seven journal prompts', chronicInterrupterPattern.journalPrompts.length === 7);
  assert('5.7 CP opening scene preserved (to-do list + Taxes)', cpText.includes('The to-do list is a work of literature'));
  assert('5.8 CP Sid preserved wherever the draft uses him', cpText.includes('Sid, a fictional sloth') && cpText.includes('Form to Request the Form'));
  assert('5.9 CP incident loop preserved (February taxes + folder)', cpText.includes('It is February') && cpText.includes('order the folder'));
  assert('5.10 CP When Delay Is Legitimate kept', cpText.includes('When delay is legitimate'));
  assert('5.11 CP practice is one action moving the task forward', JSON.stringify(chronicProcrastinatorPattern).includes('The next action is [one concrete step]'));
  assert('5.12 CP seven journal prompts', chronicProcrastinatorPattern.journalPrompts.length === 7);
  assert('5.13 both honest empty tones (no invented copy)', chronicInterrupterPattern.brutalProfile.length === 0 && (chronicInterrupterPattern.wittyProfile?.paragraphs ?? []).length === 0 && chronicProcrastinatorPattern.brutalProfile.length === 0 && (chronicProcrastinatorPattern.wittyProfile?.paragraphs ?? []).length === 0);
  const ciSource = readFileSync('src/data/patterns/strategies/chronic-interrupter.ts', 'utf8');
  const cpSource = readFileSync('src/data/patterns/strategies/chronic-procrastinator.ts', 'utf8');
  assert('5.14 source notes in source for reviewers', ciSource.includes('EDITORIAL SOURCE NOTE') && cpSource.includes('EDITORIAL SOURCE NOTE'));
  assert('5.15 source notes never rendered', !JSON.stringify(chronicInterrupterPattern).includes('EDITORIAL SOURCE NOTE') && !JSON.stringify(chronicProcrastinatorPattern).includes('EDITORIAL SOURCE NOTE'));
}

// ---------------------------------------------------------------------------
console.log('6. universal registry: needs-review classics ship with badges');
{
  assert('6.1 new classics ship in the runtime registry', PATTERNS_DATA.some((p) => p.id === 'the-chronic-interrupter') && PATTERNS_DATA.some((p) => p.id === 'chronic-procrastinator'));
  const indexSource = readFileSync('src/data/patterns/index.ts', 'utf8');
  assert('6.2 CI/CP registration is unconditional', indexSource.includes('chronicInterrupterPattern,') && !indexSource.includes('import.meta.env?.DEV === true ? [chronicInterrupterPattern, chronicProcrastinatorPattern]'));
  const mapSource = readFileSync('src/lib/patterns/unifiedPatternSystem.ts', 'utf8');
  assert('6.3 unified map carries both self-links unconditionally', mapSource.includes("map('the-chronic-interrupter', 'the-chronic-interrupter'") && mapSource.includes("map('chronic-procrastinator', 'chronic-procrastinator'") && !mapSource.includes('import.meta.env?.DEV'));
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('6.4 public search index unchanged (no classic-suffixed ids)', !searchIndex.some((r) => r.id.includes('classic')));
  const published = listPublishedPatterns().map((p) => p.id);
  assert('6.5 published library unchanged (CP still published; CI still unpublished)', published.includes('chronic-procrastinator') && !published.includes('the-chronic-interrupter'));
  const ciMod = readFileSync('src/data/patterns/strategies/chronic-interrupter.ts', 'utf8');
  const cpMod = readFileSync('src/data/patterns/strategies/chronic-procrastinator.ts', 'utf8');
  // DOM-API form only: prose words such as "windowsill" or sentences ending
  // in "document." must not trip the check — only real browser API calls count.
  assert('6.6 new modules are side-effect-free data', !/export (async )?function|window\.(localStorage|addEventListener|location|open)|document\.(querySelector|getElement|createElement|addEventListener)|localStorage\.|sessionStorage/.test(ciMod + cpMod));
}

// ---------------------------------------------------------------------------
console.log('7. safety: no diagnosis, no invented physiology, no origin naming');
{
  for (const [tag, p] of [['CI', chronicInterrupterPattern], ['CP', chronicProcrastinatorPattern]] as const) {
    const flat = JSON.stringify(p);
    assert(`7.1 ${tag} no clinical labeling`, !/DSM|ICD|disorder|diagnosed|psychosis|neurotic/i.test(flat));
    assert(`7.2 ${tag} no codependency framing`, !/codependen/i.test(flat));
    assert(`7.3 ${tag} no invented body-cause claims`, !/nervous system causes|biomarker|proves.*psychology/i.test(flat));
  }
}

// ---------------------------------------------------------------------------
console.log('8. draft prose ships only alongside its honest badges (mechanical dist check when dist/ exists)');
{
  const { existsSync, readdirSync: readdir } = await import('node:fs');
  if (existsSync('dist/assets')) {
    // Distinctive needs-review prose. Complete-structure visibility ships it;
    // the badge contract requires the honest status vocabulary in the same
    // asset — a draft string with no badge anywhere nearby is the leak.
    const needles = [
      'WHAT I WAS TRYING TO SAY',
      'Form to Request the Form',
      'The to-do list is a work of literature',
      'You were still speaking. Go ahead.',
      'The next action is [one concrete step]',
      'Tomorrow is, in fact, an excellent business plan',
    ];
    const badgeNeedles = ['editorial review', 'Not published', 'Draft'];
    const assets = readdir('dist/assets').map((name) => `dist/assets/${name}`);
    const offenders: string[] = [];
    for (const asset of assets) {
      if (!asset.endsWith('.js')) continue;
      const text = readFileSync(asset, 'utf8');
      for (const needle of needles) {
        if (text.includes(needle) && !badgeNeedles.some((badge) => text.includes(badge))) {
          offenders.push(`${asset} ships draft prose without badge vocabulary near "${needle}"`);
        }
      }
    }
    assert('8.1 every shipped draft string shares its asset with badge vocabulary', offenders.length === 0, offenders.join('; '));
  } else {
    console.log('  (dist/ not built yet — run npm run build; the post-build check is mandatory)');
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
