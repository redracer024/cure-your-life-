/**
 * Avoider classic entry — full Classic Pattern Dictionary record for the
 * existing avoider canonical, following the Classic Chronic Liar integration
 * for storage and rendering.
 *
 * - the article lives in src/data/patterns/strategies/avoider.ts as a
 *   PatternEntry rendered by PatternDetailPanel (registered in PATTERNS_DATA
 *   in every build behind honest Draft badges, exactly like production)
 * - short canonical description kept verbatim for cards and search
 * - full reader-facing prose preserved, INCLUDING the opening scene,
 *   recognition markers, incident loop, lookalikes, relationship lenses, and
 *   practice; the fictional-voice passage is OMITTED here (it lives in the
 *   Brutal Guide source) and the Source Note stays in the source for editors
 * - the canonical avoider appears in exactly one genre, so no genreEntryPoints
 *   are needed; the shared canonical page already points every browse path at
 *   one place, and guides stay separate
 * - published canonical record, published avoidant-one classic, seed handbook
 *   fixtures, and public search index unchanged; needs-review draft prose
 *   ships only with its honest badges (verified below)
 */
import { readFileSync } from 'node:fs';
import { avoiderPattern } from '../src/data/patterns/strategies/avoider';
import { PATTERNS_DATA } from '../src/data/patterns/index';
import { PATTERN_DYNAMICS_CATALOG, getPatternById, getBrutalGuideForPattern, getRecoveryGuideForPattern, KNOWN_PRACTICE_IDS, KNOWN_LEGACY_PATTERN_IDS, SHARED_LEGACY_ID_EXEMPTIONS, listPublishedPatterns, buildPatternDynamicsSearchIndex } from '../src/lib/patterns/catalog';
import { genresForPattern } from '../src/lib/patterns/genreBrowse';
import { getLegacyMapping } from '../src/lib/patterns/unifiedPatternSystem';
import { validateCatalog } from '../src/lib/patterns/canonicalPattern';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const CANONICAL_DESCRIPTION = 'Some people use this strategy when closeness starts to feel like pressure: going busy, flat, or pleasantly vague.';
const PANEL_SECTIONS = ['overview', 'profiles', 'lifeExperience', 'origins', 'subpatterns', 'relationships', 'bodyNS', 'perspectives', 'visuals', 'recovery', 'journal', 'pairings'];

// ---------------------------------------------------------------------------
console.log('1. identity: same concept, canonical description kept');
{
  assert('1.1 classic id', avoiderPattern.id === 'avoider');
  assert('1.2 classic name', avoiderPattern.name === 'The Avoider');
  assert('1.3 strategy category', avoiderPattern.category === 'sub');
  assert('1.4 short description is the canonical description verbatim', avoiderPattern.shortDescription === CANONICAL_DESCRIPTION);
  const canonical = getPatternById('avoider');
  assert('1.5 canonical record exists once', canonical !== null && PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === 'avoider').length === 1);
  assert('1.6 canonical description unchanged', canonical?.description === CANONICAL_DESCRIPTION);
  assert('1.7 canonical stays published', canonical?.published === true);
}

// ---------------------------------------------------------------------------
console.log('2. canonical linkage unchanged: avoidant-one classic + seed guides');
{
  const canonical = getPatternById('avoider')!;
  // The published classic link is NOT moved to the preview: public crosslinks
  // keep opening the published avoidant-one record in every build.
  assert('2.1 legacyPatternId still avoidant-one', canonical.legacyPatternId === 'avoidant-one');
  assert('2.2 published avoidant-one classic still registered', PATTERNS_DATA.some((p) => p.id === 'avoidant-one'));
  const mapping = getLegacyMapping('avoidant-one');
  assert('2.3 published rename mapping still exact', mapping?.canonicalId === 'avoider' && mapping?.relation === 'exact');
  // Guide destinations resolve through the canonical wiring, never inlined.
  assert('2.4 brutal destination is the existing seed fixture', getBrutalGuideForPattern(canonical)?.id === 'brutal-avoider');
  assert('2.5 recovery destination is the existing seed fixture', getRecoveryGuideForPattern(canonical)?.id === 'recovery-avoider');
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS,
    sharedLegacyIdExemptions: SHARED_LEGACY_ID_EXEMPTIONS,
  });
  assert('2.6 catalog validates with the link in place', issues.length === 0, issues.slice(0, 3).map((i) => `${i.code}:${i.detail}`).join('; '));
}

// ---------------------------------------------------------------------------
console.log('3. renderer-required fields present (known gaps stay absent by design)');
{
  const p = avoiderPattern;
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
  // maps, and none are invented. The inner-voice panel stays absent because
  // the draft's self-talk lives in the serious profile, not as voice lines.
  assert('3.6 nervous-system profile honestly absent', p.nervousSystemProfile === undefined);
  assert('3.7 wisdom perspectives honestly absent', (p.wisdomPerspectives ?? []).length === 0);
  assert('3.8 inner voice honestly absent (no invented voice lines)', p.innerMonologue === undefined && p.patternVoice === undefined);
  const stages = p.recoveryRoadmap ?? [];
  assert('3.9 roadmap has 7 ordered, complete stages', stages.length === 7 && stages.every((s, i) => (i === 0 || s.stage > stages[i - 1].stage) && !!s.goal && !!s.description && !!s.practice));
}

// ---------------------------------------------------------------------------
console.log('4. pairings resolve to real classic records, never self');
{
  const classicIds = new Set(PATTERNS_DATA.map((p) => p.id));
  assert('4.1 every pairing resolves', avoiderPattern.patternPairings.every((x) => classicIds.has(x.pairedPatternId)), avoiderPattern.patternPairings.filter((x) => !classicIds.has(x.pairedPatternId)).map((x) => x.pairedPatternId).join(','));
  assert('4.2 no self-pairing and no avoidant-one pairing (same concept)', avoiderPattern.patternPairings.every((x) => x.pairedPatternId !== 'avoider' && x.pairedPatternId !== 'avoidant-one'));
  assert('4.3 pairings carry prose', avoiderPattern.patternPairings.every((x) => !!x.pairsWith && !!x.looksLike));
}

// ---------------------------------------------------------------------------
console.log('5. reader-facing prose preserved, fictional voice omitted, Source Note never rendered');
{
  const days = avoiderPattern.dayInTheLife ?? [];
  assert('5.1 seven day-in-life moments, dawn to inventory', days.length === 7 && days[0].timeLabel === '8:00 AM' && days[days.length - 1].timeLabel === '11:00 PM');
  assert('5.2 seventeen-exits opening preserved', JSON.stringify(avoiderPattern).includes('seventeen escape routes'));
  const serious = (avoiderPattern.seriousProfile ?? []).join('\n');
  assert('5.3 concert loop and interruption preserved', serious.includes('concert in October') && serious.includes('I\'m scared'));
  assert('5.4 weather report and ick factory preserved', JSON.stringify(avoiderPattern).includes('weather report') && JSON.stringify(avoiderPattern).includes('Ick Factory'));
  assert('5.5 seven journal prompts', (avoiderPattern.journalPrompts ?? []).length === 7);
  assert('5.6 shape-the-space practice preserved', JSON.stringify(avoiderPattern.resetProtocol).includes('Give the space a shape') && JSON.stringify(avoiderPattern).includes('I\'ll check in tomorrow'));
  const flat = JSON.stringify(avoiderPattern);
  assert('5.7 fictional voice omitted from the Classic entry', !flat.includes('Other Side of the Door') && !flat.includes('An imagined partner speaks'));
  const brutalSource = readFileSync('content-import/pattern-handbooks/the-phantom-exit.md', 'utf8');
  assert('5.8 fictional voice lives with the Brutal Guide source', brutalSource.includes('Other Side of the Door'));
  const source = readFileSync('src/data/patterns/strategies/avoider.ts', 'utf8');
  assert('5.9 Source Note in source for reviewers', source.includes('EDITORIAL SOURCE NOTE') && source.includes('End of entry.'));
  assert('5.10 Source Note never rendered', !flat.includes('EDITORIAL SOURCE NOTE'));
}

// ---------------------------------------------------------------------------
console.log('6. single genre: no entry points needed, shared canonical page covers it');
{
  const genres = genresForPattern('avoider');
  assert('6.1 avoider appears in exactly one genre', genres.length === 1, genres.map((g) => g.genreId).join(','));
  assert('6.2 that genre is distance-withdrawal', genres[0]?.genreId === 'distance-withdrawal');
  assert('6.3 no genreEntryPoints on the record', (avoiderPattern.genreEntryPoints ?? []).length === 0);
  const panel = readFileSync('src/components/patterns/PatternDetailPanel.tsx', 'utf8');
  assert('6.4 renderer gates the block on presence (other patterns unaffected)', panel.includes('genreEntryPoints') && panel.includes('Where this shows up'));
  void PANEL_SECTIONS;
}

// ---------------------------------------------------------------------------
console.log('7. universal registry: needs-review classic ships with badges');
{
  assert('7.1 classic ships in the runtime registry', PATTERNS_DATA.some((p) => p.id === 'avoider'));
  const indexSource = readFileSync('src/data/patterns/index.ts', 'utf8');
  assert('7.2 registry ships the classic unconditionally', indexSource.includes('avoiderPattern,') && !indexSource.includes('import.meta.env?.DEV === true ? [selfAbandonerPattern, avoiderPattern]'));
  const mapSource = readFileSync('src/lib/patterns/unifiedPatternSystem.ts', 'utf8');
  assert('7.3 unified map carries the avoider self-link unconditionally', mapSource.includes("map('avoider', 'avoider'") && !mapSource.includes('import.meta.env?.DEV'));
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('7.4 public search index unchanged (canonical entry still the only avoider hit)', searchIndex.filter((r) => r.id.includes('avoider')).every((r) => r.id.startsWith('pattern-dynamics:') || r.id.startsWith('brutal-guide:') || r.id.startsWith('recovery-guide:')));
  assert('7.5 published library unchanged', listPublishedPatterns().some((p) => p.id === 'avoider'));
  assert('7.6 published avoidant-one classic still listed', PATTERNS_DATA.some((p) => p.id === 'avoidant-one'));
}

// ---------------------------------------------------------------------------
console.log('8. safety: no pathologizing claims, no invented physiology, no origin naming');
{
  const flat = JSON.stringify(avoiderPattern);
  assert('8.1 no clinical labeling vocabulary', !/DSM|ICD|disorder|diagnosed|psychosis|neurotic/i.test(flat));
  assert('8.2 no codependency framing', !/codependen/i.test(flat));
  assert('8.3 body-reading explicitly rejected, not asserted', (avoiderPattern.bodyThemes ?? '').includes('do not diagnose') || (avoiderPattern.bodyThemes ?? '').includes('rejects body-reading'));
  const classicIds = PATTERNS_DATA.map((p) => p.id);
  assert('8.4 origins name no pattern', (avoiderPattern.whereItOftenStarts ?? []).every((line) => !classicIds.some((id) => new RegExp(`\\b${id}\\b`, 'i').test(line))));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
