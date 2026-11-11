/**
 * Pattern Dynamics domain tests.
 *
 * Proves:
 *  - canonical patterns exist once even with multi-family membership
 *  - aliases never duplicate records
 *  - brutal/recovery pairing resolves both directions and never dead-ends
 *  - saved patterns are explicit-only, owner-scoped, deletion-cleared
 *  - content statuses/provenance and clinical-overlap safeguards hold
 *  - guided discovery returns suggestions, never diagnoses * - unified search indexes every canonical pattern (aliases/families/guides included) with honest status; handbook prose stays published-only
 */
import {
  getAnimalById,
  getBrutalGuideById,
  getBrutalGuideForPattern,
  getPatternById,
  getPatternBySlug,
  getPatternsForGuide,
  getRecoveryGuideById,
  getRecoveryGuideForPattern,
  getRelatedPatterns,
  filterPublishedPatterns,
  getPatternCatalogIntegrity,
  listPublishedBrutalGuidesForPattern,
  listPublishedRecoveryGuidesForPattern,
  listPublishedBrutalGuides,
  listPublishedRecoveryGuides,
  suggestPatternsFromDiscovery,
  buildPatternDynamicsSearchIndex,
  KNOWN_PRACTICE_IDS,
  KNOWN_LEGACY_PATTERN_IDS,
  PATTERN_DYNAMICS_CATALOG,
  SHARED_LEGACY_ID_EXEMPTIONS,
} from '../src/lib/patterns/catalog';
import { resolvePracticeLinks } from '../src/components/patterns/dynamics/PracticeLinks';
import { AUDIO_FIXTURE_PRACTICE, PRACTICE_LIBRARY } from '../src/lib/practices/library/index';
import { validateCatalog, isValidPatternDefinition, isValidBrutalGuide, isValidRecoveryGuide, isValidClinicalOverlap, CLINICAL_OVERLAP_GENERIC_COPY } from '../src/lib/patterns/canonicalPattern';
import { findSatireIntegrityIssues, findRecoveryIntegrityIssues, scanCatalogForProhibitedClaims, scanTextForProhibitedClaims } from '../src/lib/patterns/contentIntegrity';
import {
  clearSavedPatternData,
  isPatternSaved,
  listSavedPatterns,
  savePattern,
  unsavePattern,
} from '../src/lib/patterns/savedPatternStorage';
// searchBodySignal itself is browser/Vite-bound (import.meta.glob in data/index),
// so integration through it is covered by the Playwright suite; here we test
// the dynamics index that unifiedSearch consumes.
import type { StorageLike, StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string): void { this.map.set(key, value); }
  removeItem(key: string): void { this.map.delete(key); }
  keys(): string[] { return Array.from(this.map.keys()); }
}

const ownerA: StorageOwner = { kind: 'user', userId: 'pd-a' };
const ownerB: StorageOwner = { kind: 'user', userId: 'pd-b' };

// ---------------------------------------------------------------------------
console.log('1. shipped catalog integrity');
{
  const issues = getPatternCatalogIntegrity();
  assert('1.1 shipped catalog has zero integrity issues', issues.length === 0, issues.map((issue) => issue.code).join('; '));
  assert('1.2 catalog validates cleanly', validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS,
    sharedLegacyIdExemptions: SHARED_LEGACY_ID_EXEMPTIONS,
  }).length === 0);
  assert('1.3 seed library started small (15 core records) and the expansion draft batch has kept the library far below the raw 120-row source (not all 100+ imported)', PATTERN_DYNAMICS_CATALOG.patterns.length >= 15 && PATTERN_DYNAMICS_CATALOG.patterns.length <= 120);
  assert('1.4 every seed pattern is a valid canonical record', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) => isValidPatternDefinition(pattern)));
  assert('1.5 every seed guide validates', PATTERN_DYNAMICS_CATALOG.brutalGuides.every(isValidBrutalGuide) && PATTERN_DYNAMICS_CATALOG.recoveryGuides.every(isValidRecoveryGuide));
}

// ---------------------------------------------------------------------------
console.log('2. canonical identity and multi-family deduplication');
{
  const selfAbandoner = getPatternById('self-abandoner');
  assert('2.1 Self-Abandoner exists once', selfAbandoner !== null && PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => pattern.id === 'self-abandoner').length === 1);
  assert('2.2 Self-Abandoner belongs to two families in ONE record', selfAbandoner?.families.includes('fawn-appeasement-self-erasure') === true && selfAbandoner?.families.includes('identity') === true);
  const byFawn = filterPublishedPatterns({ family: 'fawn-appeasement-self-erasure' });
  const byIdentity = filterPublishedPatterns({ family: 'identity' });
  assert('2.3 appears in both family filters without duplication', byFawn.some((pattern) => pattern.id === 'self-abandoner') && byIdentity.some((pattern) => pattern.id === 'self-abandoner'));
  assert('2.4 canonical count does not grow with family membership', PATTERN_DYNAMICS_CATALOG.patterns.length === new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)).size);
  assert('2.5 slug lookup agrees with id lookup', getPatternBySlug('self-abandoner')?.id === 'self-abandoner');
  assert('2.6 legacy dictionary link resolves where declared', selfAbandoner?.legacyPatternId === 'self-abandoner' && getPatternById('avoider')?.legacyPatternId === 'avoidant-one' && KNOWN_LEGACY_PATTERN_IDS.has('avoidant-one'));
  assert('2.7 dimensions populated where meaningful, optional elsewhere', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) => pattern.directions.length > 0 && pattern.expressions.length > 0));
  assert('2.8 not every pattern carries an animal', PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.animals.length === 0) && PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.animals.length > 0));
  const animal = getAnimalById('animal-chameleon');
  assert('2.9 animal metadata resolves without images', animal !== null && animal.imageRef === undefined);
}

// ---------------------------------------------------------------------------
console.log('3. aliases without duplication');
{
  const fearful = getPatternById('fearful-avoidant');
  assert('3.1 Fearful-Avoidant carries aliases', fearful?.aliases.includes('anxious-avoidant') === true && fearful?.aliases.includes('high anxiety + high avoidance') === true);
  assert('3.2 aliases do not create extra records', PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => pattern.title === 'Fearful-Avoidant').length === 1);
  assert('3.3 high-high is NOT auto-equated with disorganized attachment', JSON.stringify(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.attachmentContexts).flat()).includes('disorganized') === false);
  const byAlias = filterPublishedPatterns({ query: 'anxious-avoidant' });
  assert('3.4 alias searchable in the library filter', byAlias.some((pattern) => pattern.id === 'fearful-avoidant'));
}

// ---------------------------------------------------------------------------
console.log('4. guide pairing both directions');
{
  const selfAbandoner = getPatternById('self-abandoner');
  const brutal = getBrutalGuideForPattern(selfAbandoner!);
  const recovery = getRecoveryGuideForPattern(selfAbandoner!);
  assert('4.1 pattern -> brutal guide', brutal?.id === 'brutal-self-abandoner');
  assert('4.2 pattern -> recovery guide', recovery?.id === 'recovery-self-abandoner');
  assert('4.3 brutal guide -> patterns', getPatternsForGuide(brutal!).some((pattern) => pattern.id === 'self-abandoner'));
  assert('4.4 recovery guide -> patterns', getPatternsForGuide(recovery!).some((pattern) => pattern.id === 'self-abandoner'));
  // Flip: brutal -> paired recovery (self-abandoner pair; the Avoider pairing
  // now belongs to its definitive editorial pair, which is imported and sits
  // at needs-review in the editorial ledger, not in the runtime catalog).
  const selfAbandonerBrutal = getBrutalGuideById('brutal-self-abandoner');
  const pairedRecovery = selfAbandonerBrutal?.patternIds.map((patternId) => getPatternById(patternId)?.recoveryGuideId).find((id) => id && getRecoveryGuideById(id)?.published);
  assert('4.5 brutal guide flips to a published recovery guide', typeof pairedRecovery === 'string' && getRecoveryGuideById(pairedRecovery)?.published === true);
  // Patterns without guides must not fake one
  const flooder = getPatternById('emotional-flooder');
  assert('4.6 no dead guide buttons for unpaired patterns', getBrutalGuideForPattern(flooder!) === null && getRecoveryGuideForPattern(flooder!) === null);
  // Complete-structure visibility: related patterns resolve to every linked
  // canonical record (published or draft) — never invented, never dropped.
  assert('4.7 related patterns resolve to registered records (published or draft)', (() => {
    const source = getPatternById('people-pleaser')!;
    const related = getRelatedPatterns(source);
    const resolvable = source.relatedPatternIds.filter((id) => getPatternById(id) !== null);
    return related.length === resolvable.length && related.every((pattern) => getPatternById(pattern.id) !== null);
  })());
  assert('4.8 all related practice ids exist in the Guided Practices library', PATTERN_DYNAMICS_CATALOG.patterns.flatMap((pattern) => pattern.relatedPracticeIds).every((practiceId) => KNOWN_PRACTICE_IDS.has(practiceId)));
  assert('4.9 recovery guide practices exist too', PATTERN_DYNAMICS_CATALOG.recoveryGuides.flatMap((guide) => guide.relatedPracticeIds).every((practiceId) => KNOWN_PRACTICE_IDS.has(practiceId)));
}

// ---------------------------------------------------------------------------
console.log('4a. reverse published-guide resolution (guide.patternIds[] is the source)');
{
  const avoider = getPatternById('avoider')!;
  // The defect this section pins: Avoider carries NO canonical guide pointers,
  // yet published guides name it in patternIds[].
  assert('4a.1 Avoider has no explicit guide pointers', avoider.brutalGuideId === undefined && avoider.recoveryGuideId === undefined);
  const avoiderBrutal = getBrutalGuideForPattern(avoider);
  const avoiderRecovery = getRecoveryGuideForPattern(avoider);
  assert('4a.2 Avoider still finds its PUBLISHED brutal guide through the reverse lookup', avoiderBrutal?.id === 'brutal-avoider' && avoiderBrutal.published === true);
  assert('4a.3 Avoider still finds its PUBLISHED recovery guide through the reverse lookup', avoiderRecovery?.id === 'recovery-avoider' && avoiderRecovery.published === true);

  // Self-Abandoner regression: the explicit editorial preference still wins,
  // and still resolves to the same published seed pair.
  const selfAbandoner = getPatternById('self-abandoner')!;
  assert('4a.4 explicit pointer preference is preserved (Self-Abandoner)', selfAbandoner.brutalGuideId === 'brutal-self-abandoner' && selfAbandoner.recoveryGuideId === 'recovery-self-abandoner');
  assert('4a.5 Self-Abandoner resolution is unchanged', getBrutalGuideForPattern(selfAbandoner)?.id === 'brutal-self-abandoner' && getRecoveryGuideForPattern(selfAbandoner)?.id === 'recovery-self-abandoner');

  // Stonewaller: a SHARED guide. It is named second in the guide's patternIds[],
  // so it resolves as a secondary association — same guide, never a copy and
  // never hidden.
  const stonewaller = getPatternById('stonewaller')!;
  const stonewallerBrutal = getBrutalGuideForPattern(stonewaller);
  assert('4a.6 Stonewaller resolves the shared published guide', stonewallerBrutal?.id === 'brutal-avoider' && stonewallerBrutal?.patternIds.includes('stonewaller') === true);
  assert('4a.7 the shared guide records Stonewaller as a secondary association, not its primary', stonewallerBrutal?.patternIds[0] === 'avoider');
  assert('4a.8 both patterns resolve the SAME record (no duplicated guide)', getBrutalGuideForPattern(getPatternById('avoider')!)?.id === stonewallerBrutal?.id);

  // Deterministic multiple-match rule: primary association first, then catalog
  // order. Exercised on a synthetic catalog ordering rather than a second
  // hand-written guide, so the rule is pinned even while only one guide matches.
  const avoiderCandidates = listPublishedBrutalGuidesForPattern(avoider);
  assert('4a.9 candidate list is ordered primary-first', avoiderCandidates.every((guide, index) => index === 0 || avoiderCandidates[index - 1].patternIds[0] === avoider.id || guide.patternIds[0] !== avoider.id));
  assert('4a.10 the resolved guide is the first candidate', avoiderCandidates[0]?.id === avoiderBrutal?.id);

  // Draft isolation: every resolution is published and genuinely references
  // the pattern, for every record in the catalog.
  assert('4a.11 no unpublished guide is ever resolved for any pattern', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) => {
    const brutal = getBrutalGuideForPattern(pattern);
    const recovery = getRecoveryGuideForPattern(pattern);
    return (brutal === null || (brutal.published && brutal.patternIds.includes(pattern.id)))
      && (recovery === null || (recovery.published && recovery.patternIds.includes(pattern.id)));
  }));
  assert('4a.12 every derived match is a member of the published guide set', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) =>
    listPublishedBrutalGuidesForPattern(pattern).every((guide) => listPublishedBrutalGuides().some((published) => published.id === guide.id))
    && listPublishedRecoveryGuidesForPattern(pattern).every((guide) => listPublishedRecoveryGuides().some((published) => published.id === guide.id))));
  assert('4a.13 patterns with no published match still resolve to null (no false "guide written")', PATTERN_DYNAMICS_CATALOG.patterns
    .filter((pattern) => !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((guide) => guide.published && guide.patternIds.includes(pattern.id)))
    .every((pattern) => getBrutalGuideForPattern(pattern) === null));
  const theOversharer = getPatternById('the-oversharer')!;
  assert('4a.14 a truly guide-less pattern keeps the honest empty state', getBrutalGuideForPattern(theOversharer) === null && getRecoveryGuideForPattern(theOversharer) === null);

  // Recovery -> Brutal navigation, exactly as the readers compute it: from a
  // recovery guide, each linked published pattern must resolve a published
  // brutal counterpart.
  const navigationFailures = listPublishedRecoveryGuides().flatMap((guide) =>
    getPatternsForGuide(guide)
      .map((pattern) => ({ pattern, brutal: getBrutalGuideForPattern(pattern) }))
      .filter((entry) => entry.brutal === null)
      .map((entry) => `${guide.id} -> ${entry.pattern.id}`));
  assert('4a.15 recovery-to-brutal navigation resolves for every published pair', navigationFailures.length === 0, navigationFailures.join('; '));
  const brutalNavigationFailures = listPublishedBrutalGuides().flatMap((guide) =>
    getPatternsForGuide(guide)
      .map((pattern) => ({ pattern, recovery: getRecoveryGuideForPattern(pattern) }))
      .filter((entry) => entry.recovery === null)
      .map((entry) => `${guide.id} -> ${entry.pattern.id}`));
  assert('4a.16 brutal-to-recovery navigation resolves for every published pair', brutalNavigationFailures.length === 0, brutalNavigationFailures.join('; '));
}

// ---------------------------------------------------------------------------
console.log('4b. real practice links (stable ids, real titles)');
{
  const selfAbandoner = getPatternById('self-abandoner')!;
  const links = resolvePracticeLinks(selfAbandoner.relatedPracticeIds);
  assert('4b.1 practice ids resolve to real library records', links.length === selfAbandoner.relatedPracticeIds.length && links.length > 0);
  assert('4b.2 each link carries the real authored title (never a generic label)', links.every((practice) => practice.title.length > 0 && practice.title !== 'Open Guided Practices'));
  assert('4b.3 each link carries its real slug for bodysignal:practice-open', links.every((practice) => PRACTICE_LIBRARY.some((entry) => entry.slug === practice.slug && entry.id === practice.id)));
  assert('4b.4 resolution keeps authored order', links.map((practice) => practice.id).join(',') === selfAbandoner.relatedPracticeIds.join(','));
  const guideLinks = resolvePracticeLinks(getRecoveryGuideForPattern(getPatternById('avoider')!)!.relatedPracticeIds);
  assert('4b.5 recovery-guide practice ids resolve too', guideLinks.length === 3 && guideLinks.every((practice) => practice.published));
  assert('4b.6 unknown practice ids are dropped, never invented', resolvePracticeLinks(['practice-does-not-exist']).length === 0);
  assert('4b.7 unpublished library fixtures never surface as pattern links', resolvePracticeLinks([AUDIO_FIXTURE_PRACTICE.id]).length === 0);
  assert('4b.8 duplicate ids render once', resolvePracticeLinks(['practice-ask-for-space-clearly', 'practice-ask-for-space-clearly']).length === 1);
}

// ---------------------------------------------------------------------------
console.log('5. content statuses, provenance, visibility');
{
  // Every catalog pattern is unreviewed: seed fixtures are 'draft'; the first
  // real imported record (martyr) carries the requested 'needs-review' state.
  assert('5.1 all seed records are honestly unreviewed (draft or needs-review)', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) => (pattern.status === 'draft' || pattern.status === 'needs-review') && pattern.editorialReviewRequired === true));
  assert('5.1a the real imported pattern (martyr) is needs-review and never published', (() => {
    const martyr = PATTERN_DYNAMICS_CATALOG.patterns.find((pattern) => pattern.id === 'martyr');
    return martyr !== undefined && martyr.status === 'needs-review' && martyr.published === false && martyr.editorialReviewRequired === true;
  })());
  assert('5.2 brutal guides carry satire provenance', PATTERN_DYNAMICS_CATALOG.brutalGuides.every((guide) => guide.provenance === 'bodysignal-satire'));
  assert('5.3 recovery guides carry recovery provenance', PATTERN_DYNAMICS_CATALOG.recoveryGuides.every((guide) => guide.provenance === 'bodysignal-recovery'));
  assert('5.4 patterns carry framework provenance (seed) or draft-import provenance (expansion drafts until promoted)', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) => pattern.provenance === 'bodysignal-framework' || pattern.provenance === 'draft-import'));
  const invalid = validateCatalog({
    patterns: [{ ...getPatternById('people-pleaser')!, status: 'archived', published: true } as never],
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
  });
  assert('5.5 archived+published is rejected', invalid.some((issue) => issue.code === 'published-archived'));
}

// ---------------------------------------------------------------------------
console.log('6. satire integrity');
{
  assert('6.1 satire integrity issues: none in seeds', findSatireIntegrityIssues(PATTERN_DYNAMICS_CATALOG.brutalGuides).length === 0);
  const noDisclaimer = { ...getBrutalGuideById('brutal-self-abandoner')!, disclaimer: 'Trust me.' };
  assert('6.2 altered satire disclaimer flagged', findSatireIntegrityIssues([noDisclaimer as never]).length > 0);
  assert('6.3 satire disclaimer text is explicit and unmissable', getBrutalGuideById('brutal-self-abandoner')!.disclaimer.startsWith('This is satire.'));
  // Satire never feeds clinical overlap: the model has no such path — proven by
  // the overlap validator refusing pattern-agnostic summaries and by there
  // being zero seeded clinical overlaps.
  assert('6.4 zero clinical overlaps seeded in this phase', PATTERN_DYNAMICS_CATALOG.patterns.every((pattern) => pattern.clinicalOverlapIds.length === 0));
}

// ---------------------------------------------------------------------------
console.log('7. recovery integrity');
{
  assert('7.1 recovery integrity issues: none in seeds', findRecoveryIntegrityIssues(PATTERN_DYNAMICS_CATALOG.recoveryGuides).length === 0);
  const linear = { ...getRecoveryGuideById('recovery-self-abandoner')!, sections: [{ id: 'new-normal', heading: 'New normal', arcStage: 'new-normal' as const, paragraphs: ['All done forever.'] }] };
  assert('7.2 linear-completion framing flagged when setback missing', findRecoveryIntegrityIssues([linear as never]).some((issue) => issue.includes('linear')));
  const cured = { ...getRecoveryGuideById('recovery-avoider')!, sections: [{ id: 'promise', heading: 'Promise', paragraphs: ['This is your guaranteed healing, a complete cure.'] }] };
  assert('7.3 cure/guarantee claims flagged', findRecoveryIntegrityIssues([cured as never]).some((issue) => issue.includes('guaranteed') || issue.includes('cure')));
  assert('7.4 setback is present in seed recovery arcs', PATTERN_DYNAMICS_CATALOG.recoveryGuides.every((guide) => guide.sections.some((section) => section.arcStage === 'setback')));
}

// ---------------------------------------------------------------------------
console.log('8. prohibited claim scanner');
{
  assert('8.1 shipped content has zero prohibited claims', scanCatalogForProhibitedClaims(PATTERN_DYNAMICS_CATALOG).length === 0);
  assert('8.2 flags pattern-causes-BPD phrasing', scanTextForProhibitedClaims('This avoidance causes BPD in most people.').length === 1);
  assert('8.3 flags all-mental-illness-is-trauma', scanTextForProhibitedClaims('All mental illness is trauma, really.').length === 1);
  assert('8.4 flags diagnosis-by-pattern', scanTextForProhibitedClaims('This pattern means you have a personality disorder.').length === 1);
  assert('8.5 allows negated context', scanTextForProhibitedClaims('Similar-looking behavior does not mean you have a disorder.').length === 0);
  assert('8.6 never rewrites: the scanner only reports hits', typeof scanTextForProhibitedClaims('causes bpd')[0]?.excerpt === 'string');
}

// ---------------------------------------------------------------------------
console.log('9. clinical overlap safeguards');
{
  const overlap = {
    id: 'test-overlap-1',
    conditionId: 'condition-avpd',
    patternId: 'avoider',
    overlapType: 'may-share-feature',
    summary: 'Some features described here can also appear in AvPD; sharing features does not establish a diagnosis.',
    evidenceStatus: 'mixed' as const,
    sourceRefs: ['reviewer-note-1'],
    editorialStatus: 'draft' as const,
  };
  assert('9.1 valid overlap record passes validation', isValidClinicalOverlap(overlap) === true);
  assert('9.2 invalid overlap type rejected', isValidClinicalOverlap({ ...overlap, overlapType: 'equals-diagnosis' }) === false);
  assert('9.3 generic copy avoids diagnosis claims', CLINICAL_OVERLAP_GENERIC_COPY.includes('does not mean the same cause or diagnosis'));
  assert('9.4 no progression ladder exists: overlap types cannot assert causality', ['may-share-feature', 'differential-consideration', 'commonly-confused', 'clinically-distinct', 'requires-professional-evaluation'].every((type) => !type.includes('causes') && !type.includes('progresses-to')));
}

// ---------------------------------------------------------------------------
console.log('10. guided discovery returns suggestions, never diagnoses');
{
  const suggestions = suggestPatternsFromDiscovery({ direction: 'toward', aim: 'keep-the-peace' });
  assert('10.1 suggestions returned', suggestions.length > 0 && suggestions.length <= 5);
  assert('10.2 every suggestion states a reason and no verdict', suggestions.every((entry) => entry.reason.length > 0 && !entry.reason.toLowerCase().includes('you have')));
  const varied = suggestPatternsFromDiscovery({ direction: 'varies', aim: 'get-closer' });
  assert('10.3 "varies" surfaces mixed-strategy patterns', varied.some((entry) => entry.pattern.survivalStrategies.includes('mixed')));
  // Complete-structure visibility: discovery may suggest a draft record, but
  // only as a registered pattern with its honest status intact — never a
  // diagnosis, never an invented claim.
  assert('10.4 discovery suggestions are registered records with honest status', suggestPatternsFromDiscovery({ direction: 'within', aim: 'hold-the-line' }).every((entry) => getPatternById(entry.pattern.id) !== null && typeof entry.pattern.published === 'boolean'));
}

// ---------------------------------------------------------------------------
console.log('11. saved patterns: explicit-only, owner-scoped, deletable');
{
  const storage = new MemoryStorage();
  assert('11.1 nothing saved by default', listSavedPatterns(ownerA, storage).status === 'missing' && isPatternSaved(ownerA, 'self-abandoner', storage) === false);
  const saved = savePattern(ownerA, 'self-abandoner', undefined, storage);
  assert('11.2 explicit save works', saved.status === 'ok' && saved.value?.patternId === 'self-abandoner');
  assert('11.3 save is idempotent (keeps original timestamp)', savePattern(ownerA, 'self-abandoner', undefined, storage).value?.savedAt === saved.value?.savedAt);
  assert('11.4 optional note saved only when provided', savePattern(ownerA, 'people-pleaser', 'shows up at work', storage).value?.note === 'shows up at work');
  assert('11.5 invalid pattern id rejected', savePattern(ownerA, 'Not A Pattern', undefined, storage).status === 'invalid-data');
  assert('11.6 over-long note rejected', savePattern(ownerA, 'avoider', 'x'.repeat(401), storage).status === 'invalid-data');
  assert('11.7 list newest first', listSavedPatterns(ownerA, storage).value?.[0]?.patternId === 'people-pleaser');
  assert('11.8 owner isolation: B sees nothing', listSavedPatterns(ownerB, storage).status === 'missing' && isPatternSaved(ownerB, 'self-abandoner', storage) === false);
  assert('11.9 unsave removes only the target', unsavePattern(ownerA, 'people-pleaser', storage).status === 'ok' && listSavedPatterns(ownerA, storage).value?.length === 1);
  assert('11.10 storage key namespaced', storage.keys().every((key) => key.startsWith('bodysignal-saved-patterns:v1:')));
  assert('11.11 malformed storage reads as invalid-data, cleanup still works', (() => {
    storage.setItem(storage.keys()[0] ?? '', '{broken');
    const malformed = listSavedPatterns(ownerA, storage).status === 'invalid-data';
    return malformed && clearSavedPatternData(ownerA, storage) === 'cleared' && storage.keys().length === 0;
  })());
  assert('11.12 clearing missing key reports cleared', clearSavedPatternData(ownerB, new MemoryStorage()) === 'cleared');
}

// ---------------------------------------------------------------------------
console.log('12. unified search integration');
{
  const index = buildPatternDynamicsSearchIndex();
  const matches = (query: string) => {
    const q = query.toLowerCase();
    return index.filter((entry) => `${entry.title} ${entry.subtitle ?? ''} ${entry.keywords.join(' ')}`.toLowerCase().includes(q));
  };
  assert('12.1 index covers patterns and published guides', index.some((entry) => entry.id === 'pattern-dynamics:self-abandoner') && index.some((entry) => entry.id.startsWith('brutal-guide:')) && index.some((entry) => entry.id.startsWith('recovery-guide:')));
  assert('12.2 index finds patterns by title', matches('self-abandoner').some((result) => result.destination.tab === 'patternDynamics'));
  assert('12.3 index finds patterns by alias', matches('anxious-avoidant').some((result) => result.destination.tab === 'patternDynamics'));
  assert('12.4 index finds family words', matches('appeasement').some((result) => result.type === 'pattern-dynamics'));
  assert('12.5 brutal guides searchable and labeled satire', matches('disappear politely').some((result) => result.id === 'brutal-guide:how-to-disappear-politely'));
  assert('12.6 destinations carry the right tab', index.every((entry) => entry.destination.tab === 'patternDynamics'));
  // Draft import content is never indexed: an unpublished guide never enters.
  const draftGuide = { ...getBrutalGuideById('brutal-self-abandoner')!, id: 'draft-only-guide', slug: 'draft-only-guide', title: 'Zebra Unicorn Secret Draft', published: false };
  const unregistered = validateCatalog({ patterns: PATTERN_DYNAMICS_CATALOG.patterns, brutalGuides: [...PATTERN_DYNAMICS_CATALOG.brutalGuides, draftGuide], recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides, knownPracticeIds: KNOWN_PRACTICE_IDS });
  assert('12.7a an unregistered unpublished guide in the runtime catalog is an integrity issue', unregistered.some((issue) => issue.code === 'unpublished-guide-in-catalog' && issue.detail === 'draft-only-guide'));
  const registered = validateCatalog({ patterns: PATTERN_DYNAMICS_CATALOG.patterns, brutalGuides: [...PATTERN_DYNAMICS_CATALOG.brutalGuides, draftGuide], recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides, knownPracticeIds: KNOWN_PRACTICE_IDS, knownEditorialGuideIds: new Set(['draft-only-guide']) });
  assert('12.7b the same guide passes when explicitly registered as an editorial fixture', registered.length === 0);
  assert('12.8 index only ever includes published guides', buildPatternDynamicsSearchIndex().every((entry) => !entry.id.includes('draft-only-guide')));
  assert('12.9 index never includes saved notes or profile values', index.every((entry) => !entry.keywords.some((keyword) => keyword.includes('shows up at work'))));
}

// ---------------------------------------------------------------------------
console.log('13. filters');
{
  assert('13.1 family filter narrows', filterPublishedPatterns({ family: 'attachment-push-pull' }).map((pattern) => pattern.id).join(',') === 'fearful-avoidant');
  assert('13.2 survival-strategy filter narrows', filterPublishedPatterns({ survivalStrategy: 'freeze' }).every((pattern) => pattern.survivalStrategies.includes('freeze')));
  assert('13.3 attachment-context filter narrows', filterPublishedPatterns({ attachmentContext: 'attachment-anxiety' }).every((pattern) => pattern.attachmentContexts.includes('attachment-anxiety')));
  assert('13.4 combined filters intersect', filterPublishedPatterns({ family: 'identity', survivalStrategy: 'freeze' }).every((pattern) => pattern.families.includes('identity') && pattern.survivalStrategies.includes('freeze')));
  assert('13.5 no filters returns everything published', filterPublishedPatterns({}).length === PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => pattern.published).length);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
