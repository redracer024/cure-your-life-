/**
 * Phase 3 §42 + §45 — pattern detail architecture tests.
 *
 * Data-model part: optional Phase-3 fields validate, notAutomatically/
 * contextNotes/reflectionPrompts typed correctly, sourceMaterialStatus enum,
 * multi-family consistency, all new draft records unpublished, no clinical
 * mappings. UI-structure part: tabbed detail exists, Understand default,
 * honest empty states, relation groups render only with data, family chips,
 * classic cross-link only for approved matches, DEV banner, dashboard
 * DEV-gated, search excludes drafts, no auto-save.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PATTERN_DYNAMICS_CATALOG, SHARED_LEGACY_ID_EXEMPTIONS, PREVIEW_LEGACY_PATTERN_IDS, getPatternCatalogIntegrity } from '../src/lib/patterns/catalog';
import { isValidPatternDefinition, isValidSourceMaterialStatus, PATTERN_SOURCE_MATERIAL_STATUSES, validateCatalog, type SourceMaterialStatus } from '../src/lib/patterns/canonicalPattern';
import { EXPANDED_DRAFT_PATTERN_DEFINITIONS, EXPANDED_DRAFT_IDS } from '../src/lib/patterns/seed/expansion';
import { resolveSourceAnimalForPattern, ALL_SOURCE_ANIMALS, SOURCE_ANIMAL_ASSIGNMENTS } from '../src/lib/patterns/seed/sourceAnimals';
import { PATTERNS_DATA } from '../src/data/patterns';

let passed = 0;
let failed = 0;
function assert(condition: unknown, message: string) {
  if (condition) { passed++; console.log('  ok  -', message); }
  else { failed++; console.error('  FAIL -', message); }
}
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

console.log('--- Pattern detail architecture: data model ---\n');
{
  assert(PATTERN_DYNAMICS_CATALOG.patterns.every((p) => isValidPatternDefinition(p)), 'every canonical record (incl. new optional fields) validates');
  assert(getPatternCatalogIntegrity().length === 0, 'catalog integrity stays clean');

  // Optional fields are safe when absent and typed when present.
  for (const field of ['notAutomatically', 'contextNotes', 'reflectionPrompts', 'sourceMaterialStatus'] as const) {
    const carriers = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p[field] !== undefined);
    assert(carriers.every((p) => isValidPatternDefinition(p)), `optional field ${field} type-checked when present (${carriers.length} carriers)`);
  }
  const nt = { ...PATTERN_DYNAMICS_CATALOG.patterns[0] };
  assert(isValidPatternDefinition({ ...nt, notAutomatically: [] }) === false, 'empty notAutomatically list rejected (must be null or non-empty)');
  assert(isValidPatternDefinition({ ...nt, sourceMaterialStatus: 'written' }) && isValidSourceMaterialStatus('written'), 'sourceMaterialStatus accepts enum values');
  assert(!isValidSourceMaterialStatus('made-up-status'), 'sourceMaterialStatus rejects non-enum values');
  assert(isValidPatternDefinition({ ...nt, notAutomatically: ['x'.repeat(130)] }) === false, 'over-long distinction entries rejected');

  // §6: distinctions seeded ONLY where editorially established. The
  // Distance/Withdrawal editorial batch (definitive packages for Silenced
  // One, Withdrawn One, Conflict-Avoidant, Stonewaller, Chronic Withholder,
  // Undersharer) is now editorially established, added to the allowlist —
  // same documented precedent as the Avoider batch extension. The Genre 2
  // closeout added its batch (promoted canonicals carry package-derived
  // distinctions, needs-review) to the same allowlist. The corrected Genre 3
  // closeout adds its batch (existing seed/expansion canonicals reconciled
  // to the definitive editorial packages, needs-review) the same way.
  const distinctionIds = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.notAutomatically).map((p) => p.id);
  const allowed = [
    // Prior editorially established batches.
    'people-pleaser', 'martyr', 'invisible-one', 'avoider', 'stonewaller',
    'the-self-silencer', 'the-withdrawn-one', 'the-conflict-avoidant',
    'the-chronic-withholder', 'the-undersharer', 'the-deflector',
    'commitment-phobe', 'the-chronic-escapist', 'the-avoidant-anxious-pendulum',
    // Genre 2 closeout batch (package-derived distinctions, needs-review).
    'self-abandoner', 'the-boundary-less-one', 'the-compulsive-caretaker',
    'the-enabler', 'the-white-knight', 'the-chronic-apologizer',
    'the-chronic-rescuer-of-strays', 'over-responsible-one', 'overloaded-one',
    'approval-seeker', 'serial-fixer',
    // Genre 2 FINAL closeout (generic Chronic Rescuer).
    'chronic-rescuer',
    // Genre 3 corrected closeout (package-derived distinctions, needs-review).
    'anxious-clinger', 'the-unheld-one', 'chronic-comparer', 'the-jealous-one',
    'the-envious-one', 'the-resentful-one', 'emotional-flooder', 'fearful-avoidant',
    // Genre 4 closeout (package-derived distinctions, needs-review): the six
    // authorized canonical promotions plus the eight existing canonicals whose
    // centers were reconciled to the definitive Genre 4 packages.
    'im-not-angry-one', 'guilt-tripper', 'persecutor', 'self-righteous-one',
    'negative-nelly', 'cynic', 'the-angry-one', 'the-defensive-one',
    'the-passive-aggressive-one', 'controller', 'hypervigilant-one',
    'the-chronic-interrupter', 'the-over-explainer',
    // Genre 5 closeout (package-derived centers + distinctions, needs-review):
    // the Shame Bearer and Perfectionist canonicals reconciled to their
    // definitive shame/performance packages, plus the two newly promoted
    // shame/performance canonicals (Performer, and the Mask editorial
    // companion). All four stay unpublished and editorial-review-required.
    'perfectionist', 'shame-bearer', 'the-performer', 'the-mask',
    // Genre 6 closeout (package-derived centers + distinctions,
    // needs-review): seven existing canonicals reconciled to their definitive
    // escape/regulation packages (Workaholic, Chronic Procrastinator,
    // Doom-Spiraler, Restrictor, Over-Exerciser, Saboteur, Chronic
    // Insomniac) plus the two authorized promotions (Chronic Binger,
    // Self-Saboteur). The promotions stay draft/unpublished/
    // editorial-review-required; the recorded rename/merge-review flags are
    // not resolved by the promotion.
    'the-workaholic', 'chronic-procrastinator', 'the-doom-spiraler',
    'the-restrictor', 'the-over-exerciser', 'the-saboteur',
    'the-chronic-insomniac', 'chronic-binger', 'self-saboteur',
    // Genre 7 closeout (package-derived distinctions, needs-review): The
    // Naive One and The Fantasy-Prone One canonicals reconciled to their
    // definitive editorial packages — centers, neighbor tables, and context
    // limits all come from those packages (the latter companion format).
    'the-naive-one', 'the-fantasy-prone-one',
    // Genre 8 closeout (package-derived distinctions, needs-review): the four
    // Meta / Intellectualization canonicals reconciled to their definitive
    // editorial packages — Intellectualizer, Handbook Collector, Handbook
    // Writer, and Spiritual Bypasser (the latter from its nested-metadata
    // variant package). All four stay unpublished / editorial-review-
    // required; the Intellectualizer keeps its seed-era published canonical
    // metadata while the imported pair stays unpublished in the ledger.
    'intellectualizer', 'the-handbook-collector', 'the-handbook-writer', 'the-spiritual-bypasser',
    // Genre 9 closeout (package-derived distinctions, needs-review): the three
    // authorized Dating / Commitment promotions (Chronic Dater, Serial
    // Monogamist, Chaotic One) carry neighbor tables, context limits, and
    // reflection prompts derived from their definitive editorial packages.
    // All three stay draft / unpublished / editorial-review-required.
    'chronic-dater', 'serial-monogamist', 'chaotic-one',
    // Genre 11 retained-title batch (package-derived distinctions,
    // needs-review): the four authorized sensitive-title promotions
    // (Hypochondriac, The Emotional Manipulator, Energy Vampire, The User)
    // carry neighbor tables, context limits, and reflection prompts derived
    // from their definitive editorial packages — recognizable titles retained
    // per the corrected taxonomy (Part XVI). All four stay draft /
    // unpublished / editorial-review-required.
    'hypochondriac', 'emotional-manipulator', 'energy-vampire', 'the-user',
  ];
  assert(distinctionIds.every((id) => allowed.includes(id)), `notAutomatically seeded only for established records (${distinctionIds.join(',')})`);

  // §42: source status typed correctly.
  const drafts = EXPANDED_DRAFT_PATTERN_DEFINITIONS;
  assert(drafts.every((p) => typeof p.sourceMaterialStatus === 'string' && isValidSourceMaterialStatus(p.sourceMaterialStatus)), 'all draft records carry a typed sourceMaterialStatus');
  assert(drafts.every((p) => p.sourceNote?.includes(`raw #`) || p.sourceNote?.includes('Phase 3 second safe expansion')), 'raw provenance preserved alongside typed status');
  assert(drafts.every((p) => p.published === false && p.status === 'draft' && p.editorialReviewRequired === true && p.provenance === 'draft-import'), 'new draft records all unpublished with correct provenance');
  assert(drafts.every((p) => p.clinicalOverlapIds.length === 0), 'no clinical mapping additions on new records');
  assert(EXPANDED_DRAFT_IDS.every((id) => (PATTERN_SOURCE_MATERIAL_STATUSES as readonly string[]).includes('written')), 'source status enum intact');

  // Multi-family consistency.
  assert(PATTERN_DYNAMICS_CATALOG.patterns.every((p) => p.families.length >= 1), 'every record has at least one family');
  assert(PATTERN_DYNAMICS_CATALOG.patterns.every((p) => new Set(p.families).size === p.families.length), 'no duplicate family memberships');
  assert(PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.families.length > 1).length > 20, 'multi-family membership preserved');

  // Animal provenance: assignments point at real registry entries; no
  // assignment for records whose source rows conflict.
  assert(SOURCE_ANIMAL_ASSIGNMENTS.every((a) => ALL_SOURCE_ANIMALS.some((x) => x.id === a.animalId)), 'all animal assignments resolve in the source-animal registry');
  const assigned = new Set(SOURCE_ANIMAL_ASSIGNMENTS.map((a) => a.patternId));
  assert(!assigned.has('the-enabler'), 'conflicting-animal rows (enabler: Barnaby vs boundary-less Barnaby shared) NOT assigned where ambiguous');
  assert(resolveSourceAnimalForPattern('the-angry-one') !== null, 'unambiguous source animal resolves (the-angry-one → Gunther)');
  assert(resolveSourceAnimalForPattern('people-pleaser') === null, 'handbook-character animals stay in the seed animal registry (no duplicate assignment)');

  // Legacy registry links: a canonical record whose id ALSO exists in the
  // classic dictionary must say which classic entry it means. The four records
  // the audit found were the same concept in both registries with no link.
  const sharedIdRecords = ['people-pleaser', 'over-responsible-one', 'overloaded-one', 'invisible-one'];
  for (const id of sharedIdRecords) {
    const record = PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.id === id);
    assert(record?.legacyPatternId === id, `${id} carries an explicit legacy link to the classic entry (self-link: same concept)`);
    assert(PATTERNS_DATA.some((entry) => entry.id === record?.legacyPatternId), `${id} legacy link resolves to a real classic dictionary entry`);
  }
  assert(PATTERNS_DATA.filter((entry) => entry.id === 'people-pleaser').length === 1, 'the classic people-pleaser entry is NOT duplicated by the canonical record');
  const sharedIdsWithoutLink = PATTERN_DYNAMICS_CATALOG.patterns
    .filter((p) => PATTERNS_DATA.some((entry) => entry.id === p.id))
    .filter((p) => !p.legacyPatternId || (p.legacyPatternId !== p.id && !SHARED_LEGACY_ID_EXEMPTIONS.has(p.id)))
    .map((p) => p.id);
  assert(sharedIdsWithoutLink.length === 0, `no shared canonical/legacy id lacks an explicit link (${sharedIdsWithoutLink.join(',')})`);
  assert(SHARED_LEGACY_ID_EXEMPTIONS.size === 0, 'no conceptual-divergence exemptions are currently needed');
  // The rule itself: a missing link and a link to a DIFFERENT legacy record are
  // both reported; an explicit exemption is the only escape hatch.
  const sharedIdProbe = { ...PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.id === 'people-pleaser')! };
  delete (sharedIdProbe as { legacyPatternId?: string }).legacyPatternId;
  const probeIssues = validateCatalog({
    patterns: [sharedIdProbe],
    brutalGuides: [],
    recoveryGuides: [],
    knownLegacyPatternIds: new Set(PATTERNS_DATA.map((entry) => entry.id)),
  });
  assert(probeIssues.some((issue) => issue.code === 'shared-legacy-id-without-link' && issue.detail === 'people-pleaser'), 'a shared id with no link is an integrity issue');
  const repointedIssues = validateCatalog({
    patterns: [{ ...sharedIdProbe, legacyPatternId: 'martyr' }],
    brutalGuides: [],
    recoveryGuides: [],
    knownLegacyPatternIds: new Set(PATTERNS_DATA.map((entry) => entry.id)),
  });
  assert(repointedIssues.some((issue) => issue.code === 'shared-legacy-id-linked-elsewhere'), 'a shared id pointed at a different legacy record is an integrity issue');
  const exemptIssues = validateCatalog({
    patterns: [sharedIdProbe],
    brutalGuides: [],
    recoveryGuides: [],
    knownLegacyPatternIds: new Set(PATTERNS_DATA.map((entry) => entry.id)),
    sharedLegacyIdExemptions: new Set(['people-pleaser']),
  });
  assert(exemptIssues.every((issue) => !issue.code.startsWith('shared-legacy-id')), 'an explicitly exempted id (intentionally distinct concept) passes the shared-id rule');
}

console.log('\n--- Pattern detail architecture: UI structure ---\n');
{
  const detail = read('src/components/patterns/dynamics/PatternDynamicsDetail.tsx');
  const tabs = read('src/components/patterns/dynamics/PatternDetailTabs.tsx');
  const dashboard = read('src/components/patterns/dynamics/PatternContentDashboard.tsx');
  const dynamics = read('src/components/patterns/dynamics/PatternDynamics.tsx');

  assert(/'understand' \| 'witty' \| 'brutal' \| 'satire' \| 'recovery' \| 'practice' \| 'related'/.test(read('src/components/patterns/dynamics/PatternDetailTabs.tsx')), 'detail tabs exist (Understand/Witty/Brutal/Satire/Recovery/Practice/Related)');
  const tabBar = tabs.match(/role="tablist"/);
  assert(tabBar !== null, 'tab bar uses tablist semantics');
  assert(tabs.includes('flex flex-wrap gap-2') && !/overflow-x-auto/.test(tabs), 'tabs wrap responsively (no sideways-scroll requirement)');
  // Brief §2/§24: Understand stays the first-time default; an EXPLICITLY
  // chosen guide mode decides the entry tab on later pattern pages.
  assert(detail.includes('useState<PatternDetailTab>(() =>') && detail.includes("'understand'"), 'Understand tab is the default');
  assert(detail.includes('isGuideModeExplicit()'), 'an explicitly chosen guide mode (once chosen) opens the matching guide tab');
  assert(detail.includes("getGuideMode() === 'recovery' ? 'recovery' : 'satire'"), 'the entry tab follows the persistent guide mode (explicit brutal lands on the Satire handbook, the old brutal destination)');
  assert(!tabs.includes('Witty profile is still being written.'), 'no empty witty placeholder (the Witty tab renders only with copy)');
  // The Witty tab renders the pattern's OWN authored tone layer: the copy was
  // already written, so a hand-off to the classic entry was a detour rather
  // than a feature. The classic link survives as a secondary route.
  assert(/witty: PatternProfile \| null/.test(tabs) && tabs.includes('More on this pattern in the classic entry'), 'the Witty tab renders the authored profile inline');
  // The witty copy comes from the pattern's own classic record first; the
  // DEV-only pilot drafts layer in only when the registered classic profile
  // is empty (never invented prose, never in production).
  assert(/classicWitty = legacyEntry\?\.wittyProfile/.test(detail) && /hasClassicWitty \? classicWitty : \(devVoice\?\.witty/.test(detail), 'the witty copy comes from the pattern\'s own classic record (never invented)');
  assert(!tabs.includes('The Witty profile for this pattern lives in its classic Pattern Dictionary entry.'), 'the Witty tab no longer routes the reader away instead of showing the copy');
  // Imported handbook pairs are reachable from a pattern page even while the
  // runtime catalog still has them unpublished; the registry is DEV-only, so
  // production resolution is unchanged.
  assert(/getDraftBrutalGuideForPattern\(pattern\.id\)/.test(detail) && /getDraftRecoveryGuideForPattern\(pattern\.id\)/.test(detail), 'the imported handbook pair resolves on the pattern page');
  assert(!/const draftBrutal = preview \?/.test(detail), 'the handbook pair is no longer hidden behind the explicit preview flag');
  assert(tabs.includes('Draft — editorial review pending'), 'an unpublished handbook is opened with an honest draft label');
  assert(!tabs.includes('Brutal profile is still being written.'), 'no empty brutal placeholder (the Brutal tab renders only with profile copy)');
  assert(tabs.includes('Full Satire Guide') && tabs.includes('Demo Satire Guide'), 'the satire handbook card is labeled Satire, not Brutal');
  assert(detail.includes('hasWittyCopy') && detail.includes('hasBrutalCopy'), 'voice tabs are gated on substantive authored copy');
  assert(detail.includes("availableTabs.includes(tab) ? tab : 'understand'"), 'an unavailable tab request falls back to Understand');
  assert(tabs.includes('Recovery content has not been written yet'), 'empty recovery state');
  assert(tabs.includes('Practices for this pattern are still being connected.'), 'empty practice state');
  assert(tabs.includes('Detailed explanation is still being developed'), 'sparse-draft understand placeholder');
  assert(tabs.includes('Typed relationships have not been seeded'), 'empty related state is honest');
  assert(/relation\.summary/.test(tabs), 'relation summaries render inside grouped rows');
  assert(tabs.includes('View all related patterns'), 'Related tab supports view-all beyond 6');
  assert(tabs.includes('Pattern map'), 'Pattern Map section exists in Related tab');
  assert(tabs.includes('no canvas library'), 'Pattern Map uses cards, no canvas graph library');
  assert(detail.includes('fictional metaphor'), 'animal metadata labeled fictional metaphor');
  assert(detail.includes("role=\"tabpanel\""), 'detail sections use tabpanel semantics');
  assert(detail.includes('Open classic pattern entry') || tabs.includes('Open classic pattern entry'), 'classic cross-link label present');
  // Classic cross-link must render only when an approved legacy link exists —
  // or a registered DEV preview whose rendering is guarded by classic-entry
  // presence (self-abandoner: needs-review classic, bundle-gated, so the
  // crosslink can never be a dead end in production).
  const withLegacy = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.legacyPatternId);
  assert(withLegacy.every((p) => PATTERNS_DATA.some((entry) => entry.id === p.legacyPatternId) || PREVIEW_LEGACY_PATTERN_IDS.has(p.legacyPatternId!)), 'classic cross-link data only for approved or registered-preview matches');
  assert(detail.includes('hasLegacyEntry'), 'cross-link rendering is guarded by classic-entry presence');
  assert(detail.includes('PatternDraftStatusBanner') && tabs.includes('Draft pattern · editorial review required'), 'DEV status banner exists for drafts');
  assert(!dashboard.includes('saveProfile') && !dashboard.includes('saveAttachment'), 'dashboard is read-only editorial tooling');
  assert(dynamics.includes('import.meta.env.DEV && (') && dynamics.includes("setView({ kind: 'dashboard' })"), 'dashboard entry is DEV-gated in the parent');
  assert(dashboard.includes('Editorial completeness'), 'dashboard shows editorial completeness column');
  assert(dashboard.includes('Least complete'), 'dashboard supports completeness sorting');

  // No auto-save: browsing must never mutate profile/attachments/timeline.
  assert(!detail.includes('saveProfile') && !detail.includes('saveAttachment'), 'pattern detail performs no profile/attachment mutation');
  assert(detail.match(/isPatternSaved|savePattern|unsavePattern/g) !== null, 'explicit save exists (and only on button)');
  assert(/onClick=\{toggleSave\}/.test(detail), 'save runs only through the explicit button');

  // Family chips: a pattern detail click opens the canonical record; family
  // chips are present in the header.
  assert(detail.includes('pattern.families.map'), 'family chips render from record families');

  // Guide resolution + practice links: the surfaces resolve through the shared
  // central lookups, never through pointer-only reads or generic buttons.
  const practiceLinks = read('src/components/patterns/dynamics/PracticeLinks.tsx');
  const recoveryReader = read('src/components/patterns/dynamics/RecoveryGuideReader.tsx');
  const brutalReader = read('src/components/patterns/dynamics/BrutalGuideReader.tsx');
  assert(practiceLinks.includes('getLibraryPracticeById') && practiceLinks.includes("openDoor({ type: 'practice', id: practice.slug"), 'practice links resolve by stable id and open the real slug through the existing door mechanism');
  assert(!practiceLinks.includes("CustomEvent('bodysignal:practice-open'"), 'practice links reuse the door router rather than dispatching the event themselves');
  assert(practiceLinks.includes('!practice.published') && practiceLinks.includes('resolved.push'), 'practice links drop unknown/unpublished ids instead of inventing a target');
  assert(tabs.includes('PracticeLinkList') && tabs.includes('resolvePracticeLinks'), 'Practice + Recovery tabs render real practice links');
  assert(recoveryReader.includes('PracticeLinkList') && /practiceIds=\{guide\.relatedPracticeIds\}/.test(recoveryReader), 'the recovery reader lists its real practices');
  assert(!/Open Guided Practices <ArrowRight/.test(recoveryReader), 'the repeated generic practice button is gone from the recovery reader');
  assert(/getBrutalGuideForPattern\(pattern\)/.test(recoveryReader), 'recovery → brutal uses the central derived lookup');
  assert(/getRecoveryGuideForPattern\(pattern\)/.test(brutalReader), 'brutal → recovery uses the central derived lookup');
  // Precedence inside an editorial preview: a draft guide flips to its OWN draft
  // counterpart (the pair under review) before any published guide that merely
  // shares a pattern; published guides always use the published lookup.
  assert(/guide\.published \? publishedRecovery : draftRecovery \?\? publishedRecovery/.test(brutalReader), 'the brutal reader prefers a draft counterpart only for an unpublished guide');
  assert(/guide\.published \? publishedBrutal : draftBrutal \?\? publishedBrutal/.test(recoveryReader), 'the recovery reader prefers a draft counterpart only for an unpublished guide');
}

console.log('\n--- Pattern detail architecture: production search safety ---\n');
{
  const search = read('src/lib/patterns/catalog.ts');
  assert(search.includes('listPublishedPatterns()') && search.includes('relationTargetTitles'), 'search indexes relation target titles atop published filter');
  assert(search.includes('getRelatedPatterns(pattern)'), 'relation titles come from the published-filtered accessor');
}

console.log(failed === 0 ? `\nALL PASSED (${passed})` : `\n${failed} FAILURE(S)`);
process.exit(failed === 0 ? 0 : 1);
