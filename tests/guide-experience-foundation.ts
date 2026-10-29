/**
 * Guide Experience Foundation tests (Parts I–IV, IX).
 *
 * Covers:
 *   - GuideMode: default brutal, explicit switch, persistence, subscribers
 *   - deterministic section-id derivation (punctuation, repeats, fallbacks)
 *   - the imported Chronic Interrupter pair's real section ids
 *   - section-link registry: reviewed / suggested / unmapped semantics
 *   - toggle resolution: reviewed, one-to-many, reverse, fallback order,
 *     never-scroll-percentage, suggested-never-authoritative-in-production
 *   - previous/next navigation context + canonical fallback + edge behaviour
 *   - field-note storage (owner-scoped, explicit saves only)
 *   - entitlement rules for Quick free / Deep premium
 *
 * Node-side only (tsx). The localStorage stub must be imported first so the
 * guide-mode module can hydrate from it at load time.
 */
import { stubLocalStorage } from './helpers/localStorageStub';
import * as fs from 'node:fs';

import {
  DEFAULT_GUIDE_MODE,
  getGuideMode,
  getGuideModeState,
  isGuideModeExplicit,
  resetGuideModeForTests,
  setGuideMode,
  subscribeGuideMode,
} from '../src/lib/guideMode/guideMode';
import { deriveSectionId, disambiguateSectionIds, slugifyHeading } from '../src/lib/patterns/sectionIds';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternBySlug } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { getGuideLinkFile, getGuideLinkIssues, getGuidePivot, linksFromBrutal, linksToRecovery } from '../src/lib/guideLinks/registry';
import { parseGuideSectionLinkFile } from '../src/lib/guideLinks/format';
import {
  getLastBrutalOrigin,
  recordBrutalOrigin,
  resetToggleSessionForTests,
  resolveReverseToggleTarget,
  resolveToggleTarget,
} from '../src/lib/guideLinks/resolve';
import {
  canonicalPatternOrder,
  clearPatternNavContext,
  getPatternNavContext,
  rememberPatternNavContext,
  resetPatternNavContextForTests,
  resolveAdjacentPatterns,
} from '../src/lib/patterns/patternNavigation';
import { FIELD_NOTE_STORAGE_KEY, listFieldNotes, saveFieldNote } from '../src/lib/guideMode/fieldNotesStorage';
import { readGuideViewUrlState, writeGuideViewUrlState } from '../src/lib/guideMode/guideUrlState';
import { decideTierAccess, canAccessDeepAssessment, tierAccessFor } from '../src/lib/assessments/entitlement';
import { getAssessmentDefinition, ASSESSMENT_FAMILY_IDS } from '../src/lib/assessments/registry';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

function importContext(): HandbookImportContext {
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set(
      [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id),
    ),
    existingGuideSlugs: new Set(
      [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug),
    ),
  };
}

function sectionsOf(fileName: string): string[] {
  const raw = fs.readFileSync(`content-import/pattern-handbooks/${fileName}`, 'utf8');
  const parsed = parseHandbookFile(fileName, raw, importContext());
  if (parsed.status !== 'valid' || !parsed.record) throw new Error(`could not parse ${fileName}`);
  return parsed.record.guide.sections.map((section) => section.id);
}

const BRUTAL_SECTIONS = sectionsOf('i-know-how-your-sentence-ends.md');
const RECOVERY_SECTIONS = sectionsOf('give-the-floor-back.md');

console.log('1. guide mode state (Part I)');
resetGuideModeForTests();
assert(getGuideMode() === 'brutal', 'default mode is brutal');
assert(isGuideModeExplicit() === false, 'default mode is not an explicit preference');
let emitted: string[] = [];
const unsubscribe = subscribeGuideMode((state) => emitted.push(state.mode));
setGuideMode('recovery');
assert(getGuideMode() === 'recovery', 'explicit switch changes the mode');
assert(isGuideModeExplicit() === true, 'a switch becomes the explicit preference');
assert(stubLocalStorage.getItem('bodysignal.guide-mode.v1') === 'recovery', 'explicit mode is persisted');
assert(emitted.includes('recovery'), 'subscribers are notified');
setGuideMode('recovery');
assert(emitted.length === 1, 'no duplicate emit for an unchanged mode');
setGuideMode('brutal' as never);
assert(getGuideMode() === 'brutal', 'switching back works');
assert(isGuideModeExplicit() === true, 'the preference stays explicit once chosen (never reset to default)');
unsubscribe();
resetGuideModeForTests();
assert(getGuideMode() === 'brutal' && stubLocalStorage.getItem('bodysignal.guide-mode.v1') === null, 'test reset restores the default and clears persistence');
assert(DEFAULT_GUIDE_MODE === 'brutal', 'documented default is brutal');
assert(getGuideModeState().mode === 'brutal', 'state accessor agrees');

console.log('2. deterministic section ids (Part II §5–§6)');
assert(deriveSectionId('Chapter 1: Predict the Ending', 1) === 'chapter-1-predict-the-ending', 'colon heading derives a stable id');
assert(deriveSectionId('Chapter 1 — Predict the Ending', 1) === 'chapter-1-predict-the-ending', 'em dash collapses identically');
assert(deriveSectionId("Keep your voice and stop replacing someone else's contribution with it.", 1) === 'keep-your-voice-and-stop-replacing-someone-else-s-contribution-with-it', 'apostrophe is handled');
assert(deriveSectionId('*How to Participate So Enthusiastically That Nobody Else Gets a Turn*', 1) === 'how-to-participate-so-enthusiastically-that-nobody-else-gets-a-turn', 'italic markers are stripped');
assert(deriveSectionId('Repair the Lost Point', 1) === deriveSectionId('Repair the Lost Point', 1), 'derivation is deterministic');
assert(deriveSectionId('   ', 3) === 'section-3', 'empty slug falls back to the section index');
assert(slugifyHeading('Protect Shared Access, Not Unlimited Monologues') === 'protect-shared-access-not-unlimited-monologues', 'slugify collapses punctuation runs');
assert(JSON.stringify(disambiguateSectionIds(['a', 'a', 'b'])) === JSON.stringify(['a', 'a-2', 'b']), 'repeated headings are disambiguated in document order');

console.log('3. imported Chronic Interrupter pair carries those ids (§20)');
assert(BRUTAL_SECTIONS.includes('chapter-1-predict-the-ending'), 'brutal chapter 1 id present');
assert(BRUTAL_SECTIONS.includes('chapter-8-let-the-message-reach-the-end'), 'brutal chapter 8 id present');
assert(BRUTAL_SECTIONS.includes('chatter-speaks'), 'brutal coda id present');
assert(RECOVERY_SECTIONS.includes('chapter-5-hear-enough-to-check-your-prediction'), 'recovery chapter 5 id present');
assert(RECOVERY_SECTIONS.includes('chapter-12-practice-returning-a-turn'), 'recovery chapter 12 id present');
assert(BRUTAL_SECTIONS.length === 10, `brutal guide has 10 sections — got ${BRUTAL_SECTIONS.length}`);
assert(RECOVERY_SECTIONS.length === 13, `recovery guide has 13 sections — got ${RECOVERY_SECTIONS.length}`);

console.log('4. section-link registry + editorial format (§8–§10, §21)');
assert(getGuideLinkIssues().length === 0, `seed link file parses without issues (${getGuideLinkIssues().join('; ')})`);
const file = getGuideLinkFile('the-chronic-interrupter');
assert(file !== null, 'seed link file resolves for the-chronic-interrupter');
assert(file?.links.length === 8, `8 editorial links recorded — got ${file?.links.length}`);
assert(file?.links.filter((link) => link.status === 'reviewed').length === 7, '7 links are reviewed');
assert(file?.links.filter((link) => link.status === 'suggested').length === 1, '1 link stays suggested (outtalk-the-overlap)');
assert(getGuidePivot('the-chronic-interrupter') === null, 'no editorial pivot exists, so the neutral CTA stays');
const twoToOne = linksFromBrutal('the-chronic-interrupter', 'chapter-2-treat-a-pause-as-abandonment-of-the-floor')[0];
assert(twoToOne?.recoverySectionIds.length === 2, 'one-to-many mapping is represented');
assert(twoToOne?.primaryRecoverySectionId === 'chapter-3-check-whether-the-person-is-finished', 'primary target is declared');
assert(linksToRecovery('the-chronic-interrupter', 'chapter-3-check-whether-the-person-is-finished').length === 2, 'reverse lookup finds every origin (many→1)');
const rejected = parseGuideSectionLinkFile({ patternId: 'x', links: [{ brutal: 'a', recovery: ['b'], primary: 'zzz', status: 'reviewed' }] });
assert(rejected.issues.some((issue) => issue.includes('primary')), 'a primary outside the recovery list is rejected');
const duplicate = parseGuideSectionLinkFile({ patternId: 'x', links: [{ brutal: 'a', recovery: ['b'], status: 'reviewed' }, { brutal: 'a', recovery: ['c'], status: 'reviewed' }] });
assert(duplicate.issues.some((issue) => issue.includes('duplicate')), 'duplicate brutal origins are rejected');
const malformed = parseGuideSectionLinkFile({ patternId: 'x', links: [{ brutal: 'a', recovery: ['b'], status: 'confirmed' }] });
assert(malformed.issues.some((issue) => issue.includes('status')), 'unknown status values are rejected');

console.log('5. toggle resolution (§11–§13)');
const reviewed = resolveToggleTarget({
  patternId: 'the-chronic-interrupter',
  fromMode: 'brutal',
  activeSectionId: 'chapter-1-predict-the-ending',
  targetSectionIds: RECOVERY_SECTIONS,
  sourceSectionIds: BRUTAL_SECTIONS,
});
assert(reviewed.strategy === 'reviewed', 'chapter 1 uses its reviewed mapping');
assert(reviewed.targetSectionId === 'chapter-5-hear-enough-to-check-your-prediction', 'reviewed mapping lands on the primary recovery chapter');
const suggested = resolveToggleTarget({
  patternId: 'the-chronic-interrupter',
  fromMode: 'brutal',
  activeSectionId: 'chapter-5-outtalk-the-overlap',
  targetSectionIds: RECOVERY_SECTIONS,
  sourceSectionIds: BRUTAL_SECTIONS,
});
assert(suggested.strategy !== 'suggested', 'a suggested mapping is never authoritative outside development');
assert(suggested.strategy === 'top' && suggested.targetSectionId === RECOVERY_SECTIONS[0], 'unreviewed mapping falls back to the other guide top (books differ in length, so no structural guess)');
const unmapped = resolveToggleTarget({
  patternId: 'the-chronic-interrupter',
  fromMode: 'brutal',
  activeSectionId: 'chatter-speaks',
  targetSectionIds: RECOVERY_SECTIONS,
  sourceSectionIds: BRUTAL_SECTIONS,
});
assert(unmapped.strategy === 'top', 'unmapped sections fall back to the intro/top');
const noSection = resolveToggleTarget({
  patternId: 'the-chronic-interrupter',
  fromMode: 'brutal',
  activeSectionId: null,
  targetSectionIds: RECOVERY_SECTIONS,
  sourceSectionIds: BRUTAL_SECTIONS,
});
assert(noSection.strategy === 'top' && noSection.targetSectionId === RECOVERY_SECTIONS[0], 'no active section lands at the top');
const structural = resolveToggleTarget({
  patternId: 'pattern-with-no-links',
  fromMode: 'brutal',
  activeSectionId: 's2',
  targetSectionIds: ['t1', 't2', 't3'],
  sourceSectionIds: ['s1', 's2', 's3'],
});
assert(structural.strategy === 'structural' && structural.targetSectionId === 't2', 'parallel books use the structural equivalent');
const ragged = resolveToggleTarget({
  patternId: 'pattern-with-no-links',
  fromMode: 'brutal',
  activeSectionId: 's2',
  targetSectionIds: ['t1', 't2', 't3', 't4'],
  sourceSectionIds: ['s1', 's2', 's3'],
});
assert(ragged.strategy === 'top', 'non-parallel books never guess structurally');

resetToggleSessionForTests();
recordBrutalOrigin('the-chronic-interrupter', 'chapter-6-apologize-while-retaining-the-turn');
assert(getLastBrutalOrigin('the-chronic-interrupter') === 'chapter-6-apologize-while-retaining-the-turn', 'session remembers the brutal origin');
const reverseWithOrigin = resolveReverseToggleTarget({
  patternId: 'the-chronic-interrupter',
  activeSectionId: 'chapter-2-stop-when-you-catch-it',
  sourceSectionIds: RECOVERY_SECTIONS,
  targetSectionIds: BRUTAL_SECTIONS,
  lastBrutalOriginId: getLastBrutalOrigin('the-chronic-interrupter'),
});
assert(reverseWithOrigin.targetSectionId === 'chapter-6-apologize-while-retaining-the-turn', 'reverse prefers the last brutal origin of this session');
const reversePrimary = resolveReverseToggleTarget({
  patternId: 'the-chronic-interrupter',
  activeSectionId: 'chapter-5-hear-enough-to-check-your-prediction',
  sourceSectionIds: RECOVERY_SECTIONS,
  targetSectionIds: BRUTAL_SECTIONS,
});
assert(reversePrimary.targetSectionId === 'chapter-1-predict-the-ending', 'reverse uses the declared primary mapping');
const reverseFirstReviewed = resolveReverseToggleTarget({
  patternId: 'the-chronic-interrupter',
  activeSectionId: 'chapter-6-share-without-replacing',
  sourceSectionIds: RECOVERY_SECTIONS,
  targetSectionIds: BRUTAL_SECTIONS,
});
assert(reverseFirstReviewed.targetSectionId === 'chapter-3-share-a-similar-story-before-hearing-this-one', 'reverse falls back to the first reviewed origin');
const reverseTop = resolveReverseToggleTarget({
  patternId: 'the-chronic-interrupter',
  activeSectionId: RECOVERY_SECTIONS[0],
  sourceSectionIds: RECOVERY_SECTIONS,
  targetSectionIds: BRUTAL_SECTIONS,
});
assert(reverseTop.strategy === 'top', 'an unreferenced recovery section returns to the brutal top');
resetToggleSessionForTests();

console.log('6. previous / next navigation (Part IV)');
resetPatternNavContextForTests();
const canonical = canonicalPatternOrder();
assert(canonical.length === PATTERN_DYNAMICS_CATALOG.patterns.length, 'canonical order covers the catalog');
assert(JSON.stringify(canonical) === JSON.stringify(canonicalPatternOrder()), 'canonical order is stable');
assert(canonical.includes('the-chronic-interrupter'), 'canonical order includes the chronic interrupter');
const first = resolveAdjacentPatterns(canonical[0]);
assert(first.previous === null && first.next !== null, 'first item disables Previous (no wraparound)');
assert(first.usingCanonicalOrder === true && first.sourceType === 'canonical', 'no context falls back to canonical order');
const last = resolveAdjacentPatterns(canonical[canonical.length - 1]);
assert(last.next === null && last.previous !== null, 'last item disables Next (no wraparound)');
const middleIndex = canonical.indexOf('the-chronic-interrupter');
rememberPatternNavContext({
  sourceType: 'family',
  orderedPatternIds: [canonical[middleIndex + 1], canonical[middleIndex], canonical[middleIndex - 1]],
});
assert(getPatternNavContext()?.sourceType === 'family', 'context records its source');
const middle = resolveAdjacentPatterns('the-chronic-interrupter');
assert(middle.previous?.id === canonical[middleIndex + 1] && middle.next?.id === canonical[middleIndex - 1], 'context order drives prev/next');
assert(middle.usingCanonicalOrder === false, 'a remembered context is used');
const outside = resolveAdjacentPatterns('not-in-this-context');
assert(outside.usingCanonicalOrder === true, 'a pattern outside the context falls back to canonical');
clearPatternNavContext();
assert(getPatternNavContext() === null, 'context can be cleared');
assert(resolveAdjacentPatterns('the-chronic-interrupter').usingCanonicalOrder === true, 'cleared context returns to canonical order');
resetPatternNavContextForTests();

console.log('7. field notes are owner-scoped and explicit (§68–§69)');
const ownerA = { kind: 'user' as const, userId: 'guide-test-user-a' };
const ownerB = { kind: 'user' as const, userId: 'guide-test-user-b' };
const saved = saveFieldNote(ownerA, {
  patternId: 'the-chronic-interrupter',
  guideMode: 'recovery',
  sectionId: 'chapter-12-practice-returning-a-turn',
  note: 'Try this in the next conversation.',
  nowIso: '2026-10-15T10:00:00.000Z',
});
assert(saved.status === 'saved', `a field note saves (${saved.status})`);
assert(listFieldNotes(ownerA).notes.length === 1, 'the note is listed for its owner');
assert(listFieldNotes(ownerB).notes.length === 0, 'another owner never sees it');
assert(listFieldNotes(ownerA, { guideMode: 'brutal' }).notes.length === 0, 'mode filter works');
assert(listFieldNotes(ownerA, { patternId: 'the-chronic-interrupter' }).notes.length === 1, 'pattern filter works');
assert(listFieldNotes(ownerA).notes[0]?.sectionId === 'chapter-12-practice-returning-a-turn', 'the section id is stored with the note');
assert(saveFieldNote(ownerA, { patternId: 'the-chronic-interrupter', guideMode: 'recovery', note: '   ' }).status === 'invalid-note', 'blank notes are rejected');
// Part XXXVIII: Field Notes are Journal observations with source metadata, so
// they live in the shared owner-scoped journal store — not a parallel store.
assert(
  Object.keys(stubLocalStorage.snapshot()).some((key) => key.startsWith('somatic_journal_logs')),
  'field notes live in the shared owner-scoped journal store',
);
assert(
  !Object.keys(stubLocalStorage.snapshot()).some((key) => key.startsWith(FIELD_NOTE_STORAGE_KEY)),
  'no parallel field-note store is written any more',
);
assert(!('score' in (saved.note ?? {})) && !('streak' in (saved.note ?? {})), 'no scores or streaks — never gamification');

console.log('8. URL guide state is opt-in (§14)');
writeGuideViewUrlState({ guide: 'give-the-floor-back', mode: 'recovery', section: 'chapter-10-repair-the-lost-point' }, 'replace');
const urlState = readGuideViewUrlState();
assert(urlState.guide === null && urlState.mode === null, 'URL state is inert in the node runtime (no browser)');

console.log('9. Quick free / Deep premium entitlement (§41–§42, §80)');
const attachment = getAssessmentDefinition('attachment-dynamics');
assert(ASSESSMENT_FAMILY_IDS.length === 3, 'three assessment families are registered');
assert(tierAccessFor(attachment, 'quick') === 'free', 'quick is free');
assert(tierAccessFor(attachment, 'deep') === 'premium', 'deep is premium');
assert(decideTierAccess(attachment, 'quick', false).allowed === true, 'a free user can take Quick');
assert(decideTierAccess(attachment, 'deep', false).allowed === false, 'a free user cannot take Deep');
assert(decideTierAccess(attachment, 'deep', false).reason === 'premium-required', 'the denial routes to the existing paywall');
assert(decideTierAccess(attachment, 'deep', true).allowed === true, 'a premium user can take Deep');
assert(decideTierAccess(attachment, 'quick', true).allowed === true, 'a premium user can still take Quick');
assert(canAccessDeepAssessment(false) === false && canAccessDeepAssessment(true) === true, 'canAccessDeepAssessment follows entitlement');

console.log('10. pattern route targets are real catalog patterns (§48)');
for (const target of getAssessmentDefinition('pattern-profile').targets) {
  if (target.route?.kind !== 'pattern') continue;
  assert(getPatternBySlug(target.route.slug) !== null, `pattern-profile target "${target.id}" routes to an existing pattern (${target.route.slug})`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL GUIDE EXPERIENCE FOUNDATION TESTS PASSED');
process.exit(0);
