/**
 * Self-Abandoner classic entry — full Classic Pattern Dictionary record for
 * the existing self-abandoner canonical, following the Classic Chronic Liar
 * integration for storage and rendering.
 *
 * - the article lives in src/data/patterns/strategies/self-abandoner.ts as a
 *   PatternEntry rendered by PatternDetailPanel (registered in PATTERNS_DATA
 *   in every build behind honest Draft badges, exactly like production)
 * - short canonical description kept verbatim for cards and search
 * - full reader-facing prose preserved; Editorial Source Note in source only
 * - one shared article across caretaking-approval / shame-performance /
 *   identity-visibility via genreEntryPoints; guides stay separate
 * - published canonical record, seed handbook pair, and public search index
 *   unchanged; needs-review draft prose ships only with its honest badges
 *   (verified below)
 */
import { readFileSync } from 'node:fs';
import { selfAbandonerPattern } from '../src/data/patterns/strategies/self-abandoner';
import { PATTERNS_DATA } from '../src/data/patterns/index';
import { PATTERN_DYNAMICS_CATALOG, getPatternById, KNOWN_PRACTICE_IDS, KNOWN_LEGACY_PATTERN_IDS, SHARED_LEGACY_ID_EXEMPTIONS, listPublishedPatterns, buildPatternDynamicsSearchIndex } from '../src/lib/patterns/catalog';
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

const CANONICAL_DESCRIPTION = 'A recurring pattern of discounting or overriding one\'s own relevant needs, preferences, values, or judgment in decisions and relationships, often representing unwanted arrangements as acceptable and neglecting feasible self-directed action.';
const PANEL_SECTIONS = ['overview', 'profiles', 'lifeExperience', 'origins', 'subpatterns', 'relationships', 'bodyNS', 'perspectives', 'visuals', 'recovery', 'journal', 'pairings'];

// ---------------------------------------------------------------------------
console.log('1. identity: same concept, same id, canonical description kept');
{
  assert('1.1 classic id', selfAbandonerPattern.id === 'self-abandoner');
  assert('1.2 classic name', selfAbandonerPattern.name === 'The Self-Abandoner');
  assert('1.3 strategy category', selfAbandonerPattern.category === 'sub');
  assert('1.4 short description is the canonical description verbatim', selfAbandonerPattern.shortDescription === CANONICAL_DESCRIPTION);
  const canonical = getPatternById('self-abandoner');
  assert('1.5 canonical record exists once', canonical !== null && PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === 'self-abandoner').length === 1);
  assert('1.6 canonical description unchanged', canonical?.description === CANONICAL_DESCRIPTION);
  assert('1.7 canonical stays published on the seed pair', canonical?.published === true && canonical?.status === 'draft');
}

// ---------------------------------------------------------------------------
console.log('2. canonical linkage: legacy self-link, guides untouched');
{
  const canonical = getPatternById('self-abandoner')!;
  assert('2.1 legacyPatternId self-link', canonical.legacyPatternId === 'self-abandoner');
  assert('2.2 brutal slot still the published seed guide', canonical.brutalGuideId === 'brutal-self-abandoner');
  assert('2.3 recovery slot still the published seed guide', canonical.recoveryGuideId === 'recovery-self-abandoner');
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS,
    sharedLegacyIdExemptions: SHARED_LEGACY_ID_EXEMPTIONS,
  });
  assert('2.4 catalog validates with the link in place', issues.length === 0, issues.slice(0, 3).map((i) => `${i.code}:${i.detail}`).join('; '));
}

// ---------------------------------------------------------------------------
console.log('3. renderer-required fields present (known gaps stay absent by design)');
{
  const p = selfAbandonerPattern;
  const required = ['shortDescription', 'coreBelief', 'protectiveStrategy', 'relationshipPattern', 'bodyThemes', 'howItProtectsYou', 'howItHurtsYouNow', 'whereItOftenStarts', 'subPatterns', 'patternPairings', 'recoveryRoadmap', 'journalPrompts', 'safetyGuardrail', 'color', 'glowColor'] as const;
  assert('3.1 all renderer-required fields present', required.every((k) => {
    const v = p[k];
    return typeof v === 'string' ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v !== undefined;
  }), required.filter((k) => !p[k] || (Array.isArray(p[k]) && (p[k] as unknown[]).length === 0)).join(','));
  assert('3.2 reset protocol steps present', (p.resetProtocol?.steps ?? []).length > 0);
  assert('3.3 boundary practice items present', (p.boundaryPractice?.items ?? []).length > 0);
  assert('3.4 relationship lenses cover the draft contexts', ['partnership', 'friendships', 'family', 'work'].every((c) => (p.relationshipLenses ?? []).some((l) => l.context === c)));
  const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 4).length;
  assert('3.5 every lens is substantive (3+ sentences)', (p.relationshipLenses ?? []).every((l) => sentences(l.description) >= 3));
  // Deliberate omissions, same precedent as the Chronic Liar classic: the
  // source gives no nervous-system mappings, wisdom perspectives, or body
  // maps, and none are invented.
  assert('3.6 nervous-system profile honestly absent', p.nervousSystemProfile === undefined);
  assert('3.7 wisdom perspectives honestly absent', (p.wisdomPerspectives ?? []).length === 0);
  const stages = p.recoveryRoadmap ?? [];
  assert('3.8 roadmap has 7 ordered, complete stages', stages.length === 7 && stages.every((s, i) => (i === 0 || s.stage > stages[i - 1].stage) && !!s.goal && !!s.description && !!s.practice));
}

// ---------------------------------------------------------------------------
console.log('4. pairings resolve to real classic records, never self');
{
  const classicIds = new Set(PATTERNS_DATA.map((p) => p.id));
  assert('4.1 every pairing resolves', selfAbandonerPattern.patternPairings.every((x) => classicIds.has(x.pairedPatternId)), selfAbandonerPattern.patternPairings.filter((x) => !classicIds.has(x.pairedPatternId)).map((x) => x.pairedPatternId).join(','));
  assert('4.2 no self-pairing', selfAbandonerPattern.patternPairings.every((x) => x.pairedPatternId !== 'self-abandoner'));
  assert('4.3 pairings carry prose', selfAbandonerPattern.patternPairings.every((x) => !!x.pairsWith && !!x.looksLike));
}

// ---------------------------------------------------------------------------
console.log('5. reader-facing prose preserved, Source Note never rendered');
{
  const days = selfAbandonerPattern.dayInTheLife ?? [];
  assert('5.1 six day-in-life moments, dawn to inventory', days.length === 6 && days[0].timeLabel === '8:00 AM' && days[days.length - 1].timeLabel === '11:00 PM');
  assert('5.2 waiting-room line preserved', days.some((d) => d.narrative.includes('waiting room where appointments are never issued')));
  const serious = (selfAbandonerPattern.seriousProfile ?? []).join('\n');
  assert('5.3 definition and reflex preserved', JSON.stringify(selfAbandonerPattern).includes('Whatever you want') && serious.includes('sounds great'));
  assert('5.4 loop and interruption preserved', serious.includes('not feeling great') && serious.includes('correcting the yes'));
  assert('5.5 seven journal prompts', (selfAbandonerPattern.journalPrompts ?? []).length === 7);
  assert('5.6 correction quote preserved', (selfAbandonerPattern.originalQuotes ?? []).includes('I gave you the wrong impression. Here\'s what I actually want.'));
  const source = readFileSync('src/data/patterns/strategies/self-abandoner.ts', 'utf8');
  assert('5.7 Source Note in source for reviewers', source.includes('EDITORIAL SOURCE NOTE') && source.includes('End of entry.'));
  assert('5.8 Source Note never rendered', !JSON.stringify(selfAbandonerPattern).includes('EDITORIAL SOURCE NOTE'));
}

// ---------------------------------------------------------------------------
console.log('6. one shared article across the three genres');
{
  const points = selfAbandonerPattern.genreEntryPoints ?? [];
  assert('6.1 three genre entry points', points.length === 3);
  const genreIds = genresForPattern('self-abandoner').map((g) => g.genreId);
  assert('6.2 every card names a real member genre', points.every((pt) => genreIds.includes(pt.genreId)), points.map((pt) => pt.genreId).join(','));
  assert('6.3 caretaking, shame, identity covered', ['caretaking-approval', 'shame-performance', 'identity-visibility'].every((id) => points.some((pt) => pt.genreId === id)));
  assert('6.4 every card targets a real panel section', points.every((pt) => PANEL_SECTIONS.includes(pt.targetSection)), points.filter((pt) => !PANEL_SECTIONS.includes(pt.targetSection)).map((pt) => pt.genreId).join(','));
  assert('6.5 cards carry pointer copy', points.every((pt) => !!pt.heading && !!pt.body && pt.body.length > 20));
  const panel = readFileSync('src/components/patterns/PatternDetailPanel.tsx', 'utf8');
  assert('6.6 renderer gates the block on presence', panel.includes('genreEntryPoints') && panel.includes('Where this shows up'));
  assert('6.7 cards open-and-scroll sections', panel.includes('onOpenSection'));
}

// ---------------------------------------------------------------------------
console.log('7. universal registry: needs-review classic ships with badges');
{
  assert('7.1 classic ships in the runtime registry', PATTERNS_DATA.some((p) => p.id === 'self-abandoner'));
  const indexSource = readFileSync('src/data/patterns/index.ts', 'utf8');
  assert('7.2 registry ships the classic unconditionally', indexSource.includes('selfAbandonerPattern,') && !indexSource.includes('import.meta.env?.DEV === true ? [selfAbandonerPattern, avoiderPattern]'));
  const mapSource = readFileSync('src/lib/patterns/unifiedPatternSystem.ts', 'utf8');
  assert('7.3 unified map carries the 13th self-link unconditionally', mapSource.includes("map('self-abandoner', 'self-abandoner'") && !mapSource.includes('import.meta.env?.DEV'));
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('7.4 public search index unchanged', !searchIndex.some((r) => r.id.includes('self-abandoner') && r.id.startsWith('pattern:')));
  assert('7.5 published library unchanged', listPublishedPatterns().some((p) => p.id === 'self-abandoner'));
}

// ---------------------------------------------------------------------------
console.log('8. safety: no diagnosis, no invented physiology, no origin naming');
{
  const flat = JSON.stringify(selfAbandonerPattern);
  assert('8.1 no diagnosis claims', !/diagnos/i.test(flat));
  assert('8.2 no codependency framing', !/codependen/i.test(flat));
  const classicIds = PATTERNS_DATA.map((p) => p.id);
  assert('8.3 origins name no pattern', (selfAbandonerPattern.whereItOftenStarts ?? []).every((line) => !classicIds.some((id) => new RegExp(`\\b${id}\\b`, 'i').test(line))));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
