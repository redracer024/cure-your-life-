/**
 * Fourth real handbook pair — "Sorry, Did You Say Something?" /
 * "Claude's Guide to Taking Up a Little Space" / The Invisible One.
 *
 * Proves the established pipeline on a fourth real source, plus the semantic
 * DISTINCTIONS between Invisible One and the existing canonical records:
 *  - stable identity (guide ids/slugs, pattern link, Claude animal link)
 *  - enforced draft + editorialReviewRequired + never-published state
 *  - FULL copy fidelity between the approved source files and the built
 *    records (order-preserving, whitespace-normalized content equality)
 *  - exact section count/order, epistemic voices, heading levels
 *  - quiet ≠ self-erasure, privacy ≠ self-erasure, introversion ≠ self-erasure
 *  - safety-context silence ≠ self-erasure (aggressive/coercive/unsafe others)
 *  - no universal childhood/trauma origin; multi-cause uncertainty preserved
 *  - body-is-not-a-personality-scanner medical boundary
 *  - People-Pleaser ≠ Invisible One, Martyr ≠ Invisible One, Avoider ≠ Invisible One
 *  - clinical-safety negatives (no diagnosis mapping)
 *  - reflection is reflective only (non-scored, no certificate)
 *  - recovery guide: no guaranteed outcomes, no forced disclosure,
 *    secret-test distinction (unspoken expectation ≠ deliberate disregard)
 *  - real practice/tool ids only, guide pairing via ledger backlinks
 *  - production browse/search exclusion + structural bundle exclusion
 *
 * The prose is the approved editorial artifact: if any check fails, the
 * code/test is wrong — never the prose.
 */
import { readFileSync } from 'node:fs';
import {
  parseHandbookFile,
  type HandbookImportContext,
} from '../src/lib/patterns/handbookImport';
import {
  BRUTAL_GUIDE_DISCLAIMER,
  MAX_BRUTAL_GUIDE_SECTIONS,
  MAX_RECOVERY_GUIDE_SECTIONS,
  isValidPatternDefinition,
  validateCatalog,
  type ContentBlock,
} from '../src/lib/patterns/canonicalPattern';
import {
  buildPatternDynamicsSearchIndex,
  filterPublishedPatterns,
  getAnimalById,
  getPatternById,
  getPatternBySlug,
  KNOWN_PRACTICE_IDS,
  listPublishedBrutalGuides,
  listPublishedPatterns,
  listPublishedRecoveryGuides,
  PATTERN_DYNAMICS_CATALOG,
} from '../src/lib/patterns/catalog';
import {
  findRecoveryIntegrityIssues,
  findSatireIntegrityIssues,
  scanCatalogForProhibitedClaims,
} from '../src/lib/patterns/contentIntegrity';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

function firstDifference(a: string, b: string): string {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    if (a[index] !== b[index]) return `at ${index}: record "${a.slice(Math.max(0, index - 30), index + 30)}" vs source "${b.slice(Math.max(0, index - 30), index + 30)}"`;
  }
  return 'none';
}

const BRUTAL_PATH = 'content-import/pattern-handbooks/sorry-did-you-say-something.md';
const RECOVERY_PATH = 'content-import/pattern-handbooks/claudes-guide-to-taking-up-a-little-space.md';
const NOW = '2026-10-10T00:00:00.000Z';
const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const brutalSource = readFileSync(BRUTAL_PATH, 'utf8');
const recoverySource = readFileSync(RECOVERY_PATH, 'utf8');
const brutalResult = parseHandbookFile('sorry-did-you-say-something.md', brutalSource, context, NOW);
const recoveryResult = parseHandbookFile('claudes-guide-to-taking-up-a-little-space.md', recoverySource, context, NOW);
const brutalRecord = brutalResult.record;
const recoveryRecord = recoveryResult.record;
const brutal = brutalRecord?.guide && 'disclaimer' in brutalRecord.guide ? brutalRecord.guide : undefined;
const recovery = recoveryRecord?.guide && 'coreTheme' in recoveryRecord.guide ? recoveryRecord.guide : undefined;

// ---------------------------------------------------------------------------
console.log('1. real sources parse through the importer with zero errors');
{
  assert('1.1 brutal import succeeds', brutalResult.status === 'valid' && brutal !== undefined, brutalResult.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('1.2 brutal zero validation errors', brutalResult.errors.length === 0, brutalResult.errors.map((issue) => issue.code).join(', '));
  assert('1.3 brutal only warning is the deferred pairing backlink', brutalResult.warnings.length === 1 && brutalResult.warnings[0]?.code === 'pairing-backlink-unverified', brutalResult.warnings.map((issue) => issue.code).join(', '));
  assert('1.4 recovery import succeeds', recoveryResult.status === 'valid' && recovery !== undefined, recoveryResult.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('1.5 recovery zero validation errors', recoveryResult.errors.length === 0, recoveryResult.errors.map((issue) => issue.code).join(', '));
  assert('1.6 recovery only warning is the deferred pairing backlink', recoveryResult.warnings.length === 1 && recoveryResult.warnings[0]?.code === 'pairing-backlink-unverified', recoveryResult.warnings.map((issue) => issue.code).join(', '));
  assert('1.7 no preamble loss before the first heading', !brutalResult.warnings.some((issue) => issue.code === 'preamble-not-section') && !recoveryResult.warnings.some((issue) => issue.code === 'preamble-not-section'));
  assert('1.8 satire label present on the brutal guide', !brutalResult.warnings.some((issue) => issue.code === 'no-satire-label'));
  assert('1.9 provenance + content types valid', brutalRecord?.contentType === 'brutal-guide' && recoveryRecord?.contentType === 'recovery-guide' && brutal?.provenance === 'bodysignal-satire' && recovery?.provenance === 'bodysignal-recovery');
}

// ---------------------------------------------------------------------------
console.log('2. enforced draft state and identity');
{
  assert('2.1 brutal guide id', brutal?.id === 'brutal-invisible-one-claude');
  assert('2.2 brutal guide slug', brutal?.slug === 'sorry-did-you-say-something');
  assert('2.3 brutal title exact', brutal?.title === 'Sorry, Did You Say Something?');
  assert('2.4 brutal subtitle exact', brutal?.subtitle === 'The Ultimate Guide to Becoming So Easy to Accommodate That Eventually Nobody Knows What You Want, Including You');
  assert('2.5 recovery guide id', recovery?.id === 'recovery-invisible-one-claude');
  assert('2.6 recovery guide slug', recovery?.slug === 'claudes-guide-to-taking-up-a-little-space');
  assert('2.7 recovery title exact', recovery?.title === "Claude's Guide to Taking Up a Little Space");
  assert('2.8 recovery subtitle exact', recovery?.subtitle === 'How to Have a Preference, Be Known Without Performing, and Stop Treating Your Own Presence Like an Inconvenience');
  assert('2.9 core theme exact', recovery?.coreTheme === 'participating authentically without confusing visibility with danger, obligation, performance, or domination');
  assert('2.10 pattern link is exactly the canonical invisible-one', JSON.stringify(brutal?.patternIds) === JSON.stringify(['invisible-one']) && JSON.stringify(recovery?.patternIds) === JSON.stringify(['invisible-one']));
  assert('2.11 animal link is Claude', brutal?.animalId === 'claude-chameleon' && recovery?.animalId === 'claude-chameleon');
  assert('2.12 contentStatus is draft (importer-enforced)', brutal?.contentStatus === 'draft' && recovery?.contentStatus === 'draft');
  assert('2.13 published is false', brutal?.published === false && recovery?.published === false);
  assert('2.14 editorialReviewRequired is true', brutal?.editorialReviewRequired === true && recovery?.editorialReviewRequired === true);
  assert('2.15 version', brutal?.version === '1' && recovery?.version === '1');
  assert('2.16 disclaimer is the exact canonical satire disclaimer', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
  assert('2.17 sourceNotes present for reviewers', (brutalRecord?.sourceNote ?? '').length > 20 && (recoveryRecord?.sourceNote ?? '').length > 20);
  assert('2.18 sourceNote documents the import-format adaptation, not a rewrite', (brutalRecord?.sourceNote ?? '').includes('verbatim'));
}

// ---------------------------------------------------------------------------
console.log('3. canonical Invisible One pattern record');
{
  const pattern = getPatternBySlug('invisible-one');
  const byId = getPatternById('invisible-one');
  assert('3.1 resolves by slug and id and exists once', pattern !== null && byId !== null && pattern === byId && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'invisible-one').length === 1);
  assert('3.2 valid canonical record', pattern !== null && isValidPatternDefinition(pattern));
  assert('3.3 aliases are the approved set (common-language only, no diagnosis terms)', JSON.stringify(pattern?.aliases) === JSON.stringify(['self-eraser', 'backgrounder', 'chronic-self-minimizer', 'social-chameleon']));
  assert('3.4 no diagnostic aliases adopted', !(pattern?.aliases ?? []).some((alias) => alias.match(/social anxiety|avoidant personality|autis|depress|dissociat|ptsd|trauma|disorder/i)));
  assert('3.5 multi-family membership in ONE record', JSON.stringify(pattern?.families) === JSON.stringify(['fawn-appeasement-self-erasure', 'identity', 'relationship-dynamics']) && pattern?.primaryFamily === 'fawn-appeasement-self-erasure');
  assert('3.6 survival strategies keep lens options but never declare a universal cause', JSON.stringify(pattern?.survivalStrategies) === JSON.stringify(['fawn', 'freeze', 'mixed', 'unknown']));
  assert('3.7 attachment contexts are neutral (mixed/unknown, not causal)', JSON.stringify(pattern?.attachmentContexts) === JSON.stringify(['mixed', 'unknown']));
  assert('3.8 directions + expressions', JSON.stringify(pattern?.directions) === JSON.stringify(['within', 'away']) && JSON.stringify(pattern?.expressions) === JSON.stringify(['relational', 'behavioral', 'cognitive', 'internal']));
  assert('3.9 themes use existing taxonomy ids only', (pattern?.themes ?? []).every((theme) => ['control', 'communication', 'self-worth', 'approval', 'closeness', 'distance', 'overwhelm', 'responsibility', 'time-and-avoidance', 'comparison'].includes(theme)) && isFirstPreset(pattern?.themes));
  assert('3.10 Claude animal linkage', JSON.stringify(pattern?.animals) === JSON.stringify(['claude-chameleon']) && getAnimalById('claude-chameleon')?.displayName === 'Claude the Chameleon');
  assert('3.11 framework provenance, needs-review, unpublished, review-required', pattern?.provenance === 'bodysignal-framework' && pattern?.status === 'needs-review' && pattern?.published === false && pattern?.editorialReviewRequired === true);
  assert('3.12 no diagnosis mappings', (pattern?.clinicalOverlapIds.length ?? 1) === 0);
  assert('3.13 related patterns are existing canonical records (pp/martyr/avoider stay related, not duplicates)', JSON.stringify(pattern?.relatedPatternIds) === JSON.stringify(['people-pleaser', 'martyr', 'avoider']) && (pattern?.relatedPatternIds ?? []).every((id) => PATTERN_DYNAMICS_CATALOG.patterns.some((entry) => entry.id === id)));
  assert('3.14 related practices exist in the Guided Practices library', (pattern?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)));
  assert('3.15 related tools are real Pattern Dynamics tools', JSON.stringify(pattern?.relatedToolIds) === JSON.stringify(['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline']));
  assert('3.16 possible-function framing is conditional, not universal causation', (pattern?.observed.possibleFunction ?? '').startsWith('For some people') && (pattern?.observed.possibleFunction ?? '').includes('Similar-looking behavior does not have one universal origin.'));
  assert('3.17 looks-like list matches the approved frame (9 items)', (pattern?.observed.looksLike.length ?? 0) === 9 && pattern?.observed.looksLike[0] === 'Saying “I don’t care” when you have a preference' && pattern?.observed.looksLike[8] === 'Being surrounded by relationships that know little about you');
  assert('3.18 description centers minimized visibility/signal, not one origin', ['visibility', 'preferences', 'expression', 'participation'].every((word) => pattern?.description.toLowerCase().includes(word)) && (pattern?.description.toLowerCase().includes('harder for others to know') ?? false));
  assert('3.19 no runtime guide backlinks while unpublished', pattern?.brutalGuideId === undefined && pattern?.recoveryGuideId === undefined);
  assert('3.20 no clinical terms in canonical metadata', !(`${pattern?.description ?? ''} ${(pattern?.observed.possibleFunction ?? '')} ${(pattern?.aliases ?? []).join(' ')}`).match(/\bbpd\b|\bborderline\b|\baspd\b|\bantisocial\b|\bnarcissis(t|tic)\b|\bsocial anxiety disorder\b|\bavoidant personality\b|\bdsm\b/i));
}
function isFirstPreset(themes?: readonly string[]): boolean {
  return JSON.stringify(themes) === JSON.stringify(['communication', 'closeness', 'self-worth', 'approval']);
}

// ---------------------------------------------------------------------------
console.log('4. Claude animal metadata');
{
  const claude = getAnimalById('claude-chameleon');
  assert('4.1 exists once with the approved identity', claude !== null && claude.name === 'Claude' && claude.displayName === 'Claude the Chameleon' && claude.species === 'chameleon' && PATTERN_DYNAMICS_CATALOG.animals.filter((entry) => entry.id === 'claude-chameleon').length === 1);
  assert('4.2 needs-review + framework provenance, not published-authoritative', claude?.status === 'needs-review' && claude.provenance === 'bodysignal-framework');
  assert('4.3 fictional-metaphor framing present', (claude?.description ?? '').includes('fictional') && (claude?.description ?? '').includes('Recurring metaphor'));
  assert('4.4 no mystical/diagnostic causation in metadata', !(claude?.description ?? '').match(/diagnos|truth detector|lie detector|therapy|subconscious/i));
  assert('4.5 animals are exclusive per pattern (Claude belongs only to Invisible One)', JSON.stringify(getPatternById('martyr')?.animals) === JSON.stringify(['ledger-sphynx']) && JSON.stringify(getPatternById('people-pleaser')?.animals) === JSON.stringify(['waffles-border-collie']) && JSON.stringify(getPatternById('chronic-liar')?.animals) === JSON.stringify(['echo-parrot']) && JSON.stringify(getPatternById('invisible-one')?.animals) === JSON.stringify(['claude-chameleon']));
}

// ---------------------------------------------------------------------------
console.log('5. Invisible One vs People-Pleaser: distinct canonical records');
{
  const invisible = getPatternById('invisible-one');
  const pleaser = getPatternById('people-pleaser');
  assert('5.1 distinct stable ids', invisible !== null && pleaser !== null && invisible.id !== pleaser.id && invisible.slug !== pleaser.slug);
  assert('5.2 Invisible One aliases never include people-pleaser terms', !invisible?.aliases.some((alias) => alias.includes('pleaser') || alias.includes('approval') || alias.includes('accommodator') || alias.includes('self-silencer')));
  assert('5.3 People-Pleaser aliases never include invisible-one terms', !pleaser?.aliases.some((alias) => alias.includes('invisible') || alias.includes('backgrounder') || alias.includes('self-minimizer') || alias.includes('social-chameleon')));
  assert('5.4 Invisible One description centers reduced presence/signal', ['visibility', 'preferences', 'expression'].every((word) => invisible?.description.toLowerCase().includes(word)));
  assert('5.5 People-Pleaser description centers approval/harmony/accommodation', ['approval', 'harmony', 'accommodation'].every((word) => pleaser?.description.toLowerCase().includes(word)));
  assert('5.6 each record exists exactly once (no record duplication)', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'invisible-one').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'people-pleaser').length === 1);
  assert('5.7 related-pattern link only (the two may overlap; not the same pattern)', (invisible?.relatedPatternIds ?? []).includes('people-pleaser') && !invisible?.aliases.includes('approval-seeker') && !pleaser?.aliases.includes('social-chameleon'));
  assert('5.8 distinct animals', JSON.stringify(invisible?.animals) === JSON.stringify(['claude-chameleon']) && JSON.stringify(pleaser?.animals) === JSON.stringify(['waffles-border-collie']));
}

// ---------------------------------------------------------------------------
console.log('6. Invisible One vs Martyr: distinct canonical records');
{
  const invisible = getPatternById('invisible-one');
  const martyr = getPatternById('martyr');
  assert('6.1 distinct stable ids', invisible !== null && martyr !== null && invisible.id !== martyr.id && invisible.slug !== martyr.slug);
  assert('6.2 Invisible One aliases never include martyr terms', !invisible?.aliases.some((alias) => alias.includes('martyr') || alias.includes('over-giver') || alias.includes('sacrificial') || alias.includes('scorekeep')));
  assert('6.3 Martyr aliases never include invisible-one terms', !martyr?.aliases.some((alias) => alias.includes('invisible-one') || alias.includes('backgrounder') || alias.includes('self-minimizer') || alias.includes('social-chameleon')));
  assert('6.4 Martyr description centers over-giving/resentment, not signal-withdrawal', (martyr?.description.toLowerCase().includes('over-giving') ?? false) && !(martyr?.description.toLowerCase().includes('visibility') ?? true));
  assert('6.5 Invisible One description centers signal reduction, not sacrifice/scorekeeping', (invisible?.description.toLowerCase().includes('visibility') ?? false) && !(invisible?.description.toLowerCase().includes('scorekeeping') ?? true));
  assert('6.6 each record exists exactly once', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'invisible-one').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'martyr').length === 1);
  assert('6.7 related-pattern link only', (invisible?.relatedPatternIds ?? []).includes('martyr') && !martyr?.aliases.includes('social-chameleon') && !invisible?.aliases.includes('sacrificial caretaker'));
  assert('6.8 distinct animals', JSON.stringify(invisible?.animals) === JSON.stringify(['claude-chameleon']) && JSON.stringify(martyr?.animals) === JSON.stringify(['ledger-sphynx']));
}

// ---------------------------------------------------------------------------
console.log('7. Invisible One vs Avoider: distinct canonical records');
{
  const invisible = getPatternById('invisible-one');
  const avoider = getPatternById('avoider');
  assert('7.1 Avoider exists as its own record', avoider !== null);
  assert('7.2 distinct stable ids', invisible !== null && avoider !== null && invisible.id !== avoider.id && invisible.slug !== avoider.slug);
  assert('7.3 Avoider centers distance/exit from connection, not signal suppression', ['pressure', 'busy'].every((word) => avoider?.description.toLowerCase().includes(word)));
  assert('7.4 Avoider aliases never include invisible-one terms', !avoider?.aliases.some((alias) => alias.includes('invisible') || alias.includes('backgrounder') || alias.includes('self-minimizer')));
  assert('7.5 Invisible One aliases never include avoidance terms', !invisible?.aliases.some((alias) => alias.includes('distanc') || alias.includes('withdraw') || alias.includes('keep-it-light')));
  assert('7.6 related-pattern link only (the two can overlap; not synonymous)', (invisible?.relatedPatternIds ?? []).includes('avoider') && !avoider?.aliases.includes('social-chameleon') && !invisible?.aliases.includes('distancer'));
  assert('7.7 each record exists exactly once', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'invisible-one').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'avoider').length === 1);
}

// ---------------------------------------------------------------------------
console.log('8. full copy fidelity: approved brutal source vs built record');
{
  const normalizeSource = (source: string) => {
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    const kept: string[] = [];
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line === '---') continue;
      let value = line;
      const heading = /^#{2,3}\s+(.+)$/.exec(value);
      if (heading) {
        value = heading[1];
        const marker = /\s*\[epistemic:[a-z0-9-]+\]\s*$/i.exec(value);
        if (marker) value = value.slice(0, marker.index).trimEnd();
      } else if (value.startsWith('- ')) {
        value = value.slice(2);
      }
      kept.push(value);
    }
    return kept.join(' ').replace(/\s+/g, ' ').trim();
  };
  const normalizeRecord = (sections: NonNullable<typeof brutal>['sections']) => {
    const units: string[] = [];
    for (const section of sections) {
      units.push(section.heading);
      const blockItems = section.blocks ?? [
        ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
        ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
      ];
      for (const block of blockItems) units.push(block.text);
    }
    return units.join(' ').replace(/\s+/g, ' ').trim();
  };
  const brutalSourceStream = normalizeSource(brutalSource);
  const brutalRecordStream = normalizeRecord(brutal?.sections ?? []);
  assert('8.1 BRUTAL full-content equality: every approved word survives, in order, unchanged', brutalRecordStream === brutalSourceStream, `record ${brutalRecordStream.length} chars vs source ${brutalSourceStream.length} chars; first diff: ${firstDifference(brutalRecordStream, brutalSourceStream)}`);

  const flat = brutalRecordStream;
  assert('8.2 "you survived a disagreement" beat survives verbatim', flat.includes('And then you would have survived a disagreement.'));
  assert('8.3 preference-as-classified-information image exact', flat.includes('This is how a preference slowly becomes classified information.'));
  assert('8.4 People-Pleaser distinction exact (quieter, not identical)', flat.includes('remove enough personal signal that there is very little to disagree with.'));
  assert('8.5 body/medical boundary exact', flat.includes('Bodies are not personality scanners.') && flat.includes("BodySignal is not going to explain your thyroid with a metaphor about a chameleon."));
  assert('8.6 no-fake-neuroscience stance exact', flat.includes('do not merely turn into whatever object they happen to sit on.'));
  assert('8.7 multi-cause uncertainty exact', flat.includes('Human beings are unfortunately more complicated than inspirational Instagram graphics.'));
  assert('8.8 "not automatically" self-erasure framing survives (private/quiet)', flat.includes('Being private is not self-erasure.') && flat.includes('Being quiet is not self-erasure.'));
  assert('8.9 introversion distinction present', flat.includes('Being introverted is not self-erasure.'));
  assert('8.10 privacy disposition is an allowed difference', flat.includes('You are allowed to be the quietest person at dinner.'));
  assert('8.11 reflection reframing question survives', flat.includes('do I repeatedly make myself smaller instead?'));
  assert('8.12 Claude refuses the certificate (no assessment)', flat.includes('You do not add these up.') && flat.includes('Claude refuses to issue a certificate.'));
  assert('8.13 conclusion stays modest (no loudness mandate)', flat.includes('You just need to stop automatically deleting yourself from it.'));
  assert('8.14 brutal final line exact', flat.endsWith('Perhaps start there.'));
}

// ---------------------------------------------------------------------------
console.log('9. full copy fidelity: approved recovery source vs built record');
{
  const normalizeSource = (source: string) => {
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    const kept: string[] = [];
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line === '---') continue;
      let value = line;
      const heading = /^#{2,3}\s+(.+)$/.exec(value);
      if (heading) {
        value = heading[1];
        const marker = /\s*\[epistemic:[a-z0-9-]+\]\s*$/i.exec(value);
        if (marker) value = value.slice(0, marker.index).trimEnd();
      } else if (value.startsWith('- ')) {
        value = value.slice(2);
      }
      kept.push(value);
    }
    return kept.join(' ').replace(/\s+/g, ' ').trim();
  };
  const normalizeRecord = (sections: NonNullable<typeof recovery>['sections']) => {
    const units: string[] = [];
    for (const section of sections) {
      units.push(section.heading);
      const blockItems = section.blocks ?? [
        ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
        ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
      ];
      for (const block of blockItems) units.push(block.text);
    }
    return units.join(' ').replace(/\s+/g, ' ').trim();
  };
  const recoverySourceStream = normalizeSource(recoverySource);
  const recoveryRecordStream = normalizeRecord(recovery?.sections ?? []);
  assert('9.1 RECOVERY full-content equality: every approved word survives, in order, unchanged', recoveryRecordStream === recoverySourceStream, `record ${recoveryRecordStream.length} chars vs source ${recoverySourceStream.length} chars; first diff: ${firstDifference(recoveryRecordStream, recoverySourceStream)}`);

  const flat = recoveryRecordStream;
  assert('9.2 anti-performance core claim exact', flat.includes('It means becoming capable of remaining present as yourself when you want connection.'));
  assert('9.3 respect-for-real-indifference (not manufacturing preferences)', flat.includes("It's noticing the ones already there.") || flat.includes('It is noticing the ones already there.'));
  assert('9.4 surviving-disagreement normalization exact', flat.includes('Two preferences now exist.') && flat.includes('Civilization continues.'));
  assert('9.5 boundary-is-visibility inversion exact', flat.includes('Sometimes boundaries are exactly what makes a distinct self visible.'));
  assert('9.6 unsafe-context override exact', flat.includes('“Where do I have enough safety and choice to experiment?”'));
  assert('9.7 secret-test distinction exact (unspoken expectation vs expressed need)', flat.includes('People cannot reliably infer needs you intentionally hide.') && flat.includes('That does not excuse genuine neglect.'));
  assert('9.8 disagreement ≠ conflict ≠ rejection chain exact', flat.includes('Disagreement is not automatically conflict.') && flat.includes('Conflict is not automatically rejection.'));
  assert('9.9 no forced vulnerability trajectory', flat.includes('Do not jump directly from “nobody knows my favorite restaurant”'));
  assert('9.10 listening-vs-disappearing ownership question exact', flat.includes('Am I choosing to listen, or am I preventing myself from participating?'));
  assert('9.11 non-performance recovery exact (no points for visibility)', flat.includes('You do not receive points for:') && flat.includes('Recovery is not extroversion.'));
  assert('9.12 chosen-quiet framing exact', flat.includes('you chose quiet'));
  assert('9.13 awkwardness decoupled from safety verdict', flat.includes('It means it is unfamiliar.'));
  assert('9.14 reality-testing experiment exact', flat.includes('Not what an attachment theory infographic says happened.'));
  assert('9.15 no guaranteed outcomes exact', flat.includes('Some may disappoint you.') && flat.includes('There are no guaranteed outcomes.'));
  assert('9.16 recovery final line exact', flat.endsWith('Keep your shape.'));
}

// ---------------------------------------------------------------------------
console.log('10. section count and exact order');
{
  const expectedBrutalHeadings = [
    'Welcome to The Invisible One',
    'Chapter 1: The Advanced Art of Having No Preference',
    'The Restaurant Ritual',
    'The Important Distinction',
    'Chapter 2: The Human Background Track',
    'The Ghost at the Party',
    'Chapter 3: Personality Rental Service',
    'Chapter 4: Physical Camouflage, Without the Fake Neuroscience',
    'Chapter 5: Claude',
    'Chapter 6: What This Pattern Is Not',
    "Chapter 7: The Origin Story You Don't Automatically Get",
    'Chapter 8: The Perfect Disappearance',
    'Reflection: Are You Becoming Hard to Find?',
    'Conclusion: Occupying the Branch',
  ];
  const brutalHeadings = brutal?.sections.map((section) => section.heading) ?? [];
  assert('10.1 brutal section count (14 headings incl. sub-headings)', brutalHeadings.length === 14, `got ${brutalHeadings.length}`);
  assert('10.2 brutal exact heading order', JSON.stringify(brutalHeadings) === JSON.stringify(expectedBrutalHeadings), brutalHeadings.join(' | '));
  assert('10.3 brutal section count within the long-form cap', brutalHeadings.length <= MAX_BRUTAL_GUIDE_SECTIONS);
  assert('10.4 unique section ids', new Set(brutal?.sections.map((section) => section.id) ?? []).size === brutalHeadings.length);
  assert('10.5 brutal heading levels: 11 level-2 + 3 level-3', (brutal?.sections.filter((section) => section.level === 2).length ?? 0) === 11 && (brutal?.sections.filter((section) => section.level === 3).length ?? 0) === 3);

  const expectedRecoveryHeadings = [
    'Recovery Guide',
    '1. Notice Before You Express',
    '2. Replace “Whatever” With Information',
    '3. Let a Preference Survive Disagreement',
    '4. Practice Joining Instead of Waiting to Be Retrieved',
    '5. Separate Visibility From Exposure',
    '6. Identify Where Smallness Is Actually Protective',
    '7. Stop Making Other People Pass Secret Tests',
    '8. Recover Disagreement',
    '9. Become Knowable in Tiny Pieces',
    '10. Notice the Difference Between Listening and Disappearing',
    '11. Let Other People Learn You',
    '12. Watch for Resentment',
    '13. Do Not Turn Recovery Into Another Performance',
    '14. Expect Awkwardness',
    "15. Claude's Experiment",
    'Closing: Visible Enough to Participate',
  ];
  const recoveryHeadings = recovery?.sections.map((section) => section.heading) ?? [];
  assert('10.6 recovery section count (intro + 15 practices + closing)', recoveryHeadings.length === 17, `got ${recoveryHeadings.length}`);
  assert('10.7 recovery exact heading order', JSON.stringify(recoveryHeadings) === JSON.stringify(expectedRecoveryHeadings), recoveryHeadings.join(' | '));
  assert('10.8 recovery section count within the raised cap', recoveryHeadings.length <= MAX_RECOVERY_GUIDE_SECTIONS);
  assert('10.9 Claude chapters/practices present', brutalHeadings.includes('Chapter 5: Claude') && recoveryHeadings.includes("15. Claude's Experiment"));
}

// ---------------------------------------------------------------------------
console.log('11. epistemic voices and satire integrity');
{
  const sections = brutal?.sections ?? [];
  const labelOf = (heading: string) => sections.find((section) => section.heading === heading)?.epistemicLabel;
  assert('11.1 welcome carries the satirical voice', labelOf('Welcome to The Invisible One') === 'satirical-interpretation');
  assert('11.2 satire chapters carry the satirical voice', ['Chapter 1: The Advanced Art of Having No Preference', 'Chapter 2: The Human Background Track', 'Chapter 3: Personality Rental Service', 'Chapter 5: Claude'].every((heading) => labelOf(heading) === 'satirical-interpretation'));
  assert('11.3 the body chapter is NOT labeled satire', labelOf('Chapter 4: Physical Camouflage, Without the Fake Neuroscience') === 'bodysignal-reflection-lens');
  assert('11.4 distinction/anti-label chapters carry the framework voice', ['Chapter 6: What This Pattern Is Not', 'Chapter 8: The Perfect Disappearance', 'Reflection: Are You Becoming Hard to Find?', 'Conclusion: Occupying the Branch'].every((heading) => labelOf(heading) === 'bodysignal-reflection-lens'));
  assert('11.5 origin chapter carries the possible-function voice (not clinical-overlap)', labelOf("Chapter 7: The Origin Story You Don't Automatically Get") === 'possible-function');
  assert('11.6 every brutal section carries an epistemic label', sections.every((section) => section.epistemicLabel !== undefined));
  assert('11.7 satire-integrity rules pass on the real record', brutal !== undefined && findSatireIntegrityIssues([brutal]).length === 0);
  const recoverySections = recovery?.sections ?? [];
  assert('11.8 recovery intro carries the framework voice', recoverySections.find((section) => section.heading === 'Recovery Guide')?.epistemicLabel === 'bodysignal-reflection-lens');
  assert('11.9 numbered practices carry the recovery voice', recoverySections.filter((section) => /^\d+\./.test(section.heading) || section.heading.startsWith('Closing')).every((section) => section.epistemicLabel === 'recovery-narrative'));
  assert('11.10 every recovery section carries an epistemic label', recoverySections.every((section) => section.epistemicLabel !== undefined));
}

// ---------------------------------------------------------------------------
console.log('12. reflection is reflective, not an assessment');
{
  const reflection = brutal?.sections.find((section) => section.heading === 'Reflection: Are You Becoming Hard to Find?');
  const flat = [
    ...(reflection?.paragraphs ?? []),
    ...(reflection?.blocks ?? []).map((block) => block.text),
    ...(reflection?.bullets ?? []),
  ].join(' ');
  assert('12.1 no score', flat.includes('No score.') && !/\bout of\b|\btotal\b|\bpoints\b/i.test(flat.replace('No score.', '')));
  assert('12.2 no cutoff', flat.includes('No cutoff.') && !/\bcutoff\b/i.test(flat.replace('No cutoff.', '')));
  assert('12.3 no diagnostic result', flat.includes('No diagnosis.'));
  assert('12.4 explicit no-summing framing', flat.includes('You do not add these up.'));
  assert('12.5 no certificate punchline misuse', flat.includes('Claude refuses to issue a certificate.'));
  assert('12.6 reflection bullets are recognition prompts (15 bullets, statement style)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').length === 15 && (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').every((block) => !block.text.endsWith('?')));
  assert('12.7 reflection bullets cover the approved behaviors (first and last verbatim)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet')[0]?.text === "I frequently say I don't care when I actually have a preference." && (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet')[14]?.text === 'There are other relationships where I may still be using that strategy even when I have more room to participate.');
  assert('12.8 bullets keep the safety nuance (some relationships are genuinely safer)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').some((block) => block.text.startsWith('There are relationships where being less visible is genuinely safer.')));
}

// ---------------------------------------------------------------------------
console.log('13. clinical-safety and content negatives');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const headings = [...(brutal?.sections ?? []), ...(recovery?.sections ?? [])].map((section) => section.heading).join(' ');
  const all = `${allBrutalText} ${allRecoveryText} ${headings}`;
  assert('13.1 no clinical disorder mapping outside the negation notice', !all.match(/\bsocial anxiety disorder\b|\bavoidant personality disorder\b|\bautism\b as diagnosis|\bdissociative disorder\b|\bptsd\b|\battachment disorder\b|\bdsm\b/i) || all.replace(/^.*?does not make someone /, '').match(/autistic|depressed/) !== null);
  assert('13.2 satire notice keeps its anti-label negation verbatim', allBrutalText.includes('Being quiet, private, introverted, shy, socially anxious, depressed, autistic, cautious, or uncomfortable in a particular situation does not make someone “The Invisible One.”'));
  assert('13.3 no universal childhood origin assertion', !all.match(/visibility was dangerous|being seen was unsafe|you learned this because|this comes from childhood/i));
  assert('13.4 the origin framing stays conditional and multi-cause', allBrutalText.includes('For some people, early relationships may matter.') && allBrutalText.includes('the story may involve temperament, social learning') && allBrutalText.includes('the origin is not obvious'));
  assert('13.5 no universal trauma assertion', !all.match(/all (invisibility|self-erasure|invisibility) (is|comes from) trauma|every invisible one (was )?traumatized/i));
  assert('13.6 body/medical boundary lines exist exactly', allBrutalText.includes('A quiet voice does not diagnose self-erasure.') && allBrutalText.includes('Fatigue does not prove you are suppressing yourself.'));
  assert('13.7 no somatic overclaim ("body holds invisibility") outside the rejected phrasing', (allBrutalText.match(/holding invisibility/g) ?? []).length === 1);
  assert('13.8 prohibited-claim scan passes on the real brutal record', brutal !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).length === 0, brutal !== undefined ? scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).map((hit) => `${hit.phrase} @${hit.sectionIndex}`).join(', ') : 'no record');
  assert('13.9 prohibited-claim scan passes on the real recovery record', recovery !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [], recoveryGuides: [recovery] }).length === 0);
  assert('13.10 satire disclaimer exact on the brutal record', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
}

// ---------------------------------------------------------------------------
console.log('14. introversion, privacy, and safety-context distinctions');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const all = `${allBrutalText} ${allRecoveryText}`;
  assert('14.1 quiet ≠ self-erasure', allBrutalText.includes('Being quiet is not self-erasure.'));
  assert('14.2 private ≠ self-erasure', allBrutalText.includes('Being private is not self-erasure.'));
  assert('14.3 introverted ≠ self-erasure', allBrutalText.includes('Being introverted is not self-erasure.'));
  assert('14.4 safety-context silence is explicitly excluded from the pattern', allBrutalText.includes('Choosing not to speak because someone is aggressive, coercive, unsafe, unpredictable, or retaliatory is not automatically self-erasure.'));
  assert('14.5 no pressure to disclose into unsafe environments (recovery side)', allRecoveryText.includes('“practice being more visible” may be terrible advice.'));
  assert('14.6 privacy is an allowed boundary (visibility ≠ exposure)', allRecoveryText.includes('You can be visible and private.'));
  assert('14.7 omitted-need disclaimer (ignoring expressed needs is different information)', allRecoveryText.includes("If you've expressed yourself clearly and someone repeatedly disregards you, that is different information."));
}

// ---------------------------------------------------------------------------
console.log('15. recovery guide integrity (no promises, safety, non-performance)');
{
  const recoverySections = recovery?.sections ?? [];
  const recoveryBlockText = recoverySections.flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  assert('15.1 recovery-integrity rules pass', recovery !== undefined && findRecoveryIntegrityIssues([recovery]).length === 0, recovery !== undefined ? findRecoveryIntegrityIssues([recovery]).join('; ') : 'no record');
  assert('15.2 no cure/certainty promises in headings', !recoverySections.some((section) => section.heading.match(/guaranteed|cured|forever|always work/i)));
  assert('15.3 no guaranteed-outcome promises in text', !recoveryBlockText.match(/guarantees acceptance|will become clos(er|est)|rejection (means |proves )?failure|everyone (should|must) (see|hear) you/i));
  assert('15.4 set of allowed-uncertain outcomes preserved verbatim', recoveryBlockText.includes('Some relationships may change as you become more explicit.') && recoveryBlockText.includes('Some may disappoint you.'));
  assert('15.5 secret tests replaced with information (not demanded mind-reading)', recoveryBlockText.includes('“I was hoping to be included.”'));
  assert('15.6 disagreement practice exists without promising approval', recoverySections.some((section) => section.heading === '8. Recover Disagreement'));
  assert('15.7 chosen quiet is validated, not pathologized', recoveryBlockText.includes('you chose quiet'));
  assert('15.8 sections appear in the approved order (spot check)', recoverySections[0]?.heading === 'Recovery Guide' && recoverySections[recoverySections.length - 1]?.heading === 'Closing: Visible Enough to Participate');
}

// ---------------------------------------------------------------------------
console.log('16. mappings, pairing, and editorial ledger backlinks');
{
  assert('16.1 brutal relatedGuideIds empty until counterparts resolve (no dangling pointers)', JSON.stringify(brutalRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('16.2 recovery relatedGuideIds empty until counterparts resolve (no dangling pointers)', JSON.stringify(recoveryRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('16.3 recovery practices are real library ids', (recovery?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)), (recovery?.relatedPracticeIds ?? []).join(', '));
  assert('16.4 recovery practices use real mapping sets (no invented ids)', (recovery?.relatedPracticeIds ?? []).every((id) => id.startsWith('practice-') && !id.includes('invisible') && !id.includes('claude')));
  assert('16.5 recovery tools are real Pattern Dynamics tools', JSON.stringify(recovery?.relatedToolIds) === JSON.stringify(['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline']));
  assert('16.6 both guides pair to the same single canonical pattern by exact id', brutal?.patternIds.length === 1 && recovery?.patternIds.length === 1 && brutal?.patternIds[0] === 'invisible-one' && recovery?.patternIds[0] === 'invisible-one');

  const ledger: { version: number; entries: { guideId: string; stage: string; history: { stage: string }[]; review: { reviewedBy?: string }; canonicalBacklink?: { patternId: string; guideId: string } }[] } = JSON.parse(readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8'));
  const brutalEntry = ledger.entries.find((entry) => entry.guideId === 'brutal-invisible-one-claude');
  const recoveryEntry = ledger.entries.find((entry) => entry.guideId === 'recovery-invisible-one-claude');
  assert('16.7 both ledger entries sit at needs-review (promoted through the real CLI, never draft/published/approved)', brutalEntry !== undefined && recoveryEntry !== undefined && brutalEntry.stage === 'needs-review' && recoveryEntry.stage === 'needs-review', `brutal=${brutalEntry?.stage} recovery=${recoveryEntry?.stage}`);
  assert('16.8 audit trail is the exact draft lifecycle (needs-review only)', brutalEntry?.history.length === 1 && brutalEntry?.history[0]?.stage === 'needs-review' && recoveryEntry?.history.length === 1 && recoveryEntry?.history[0]?.stage === 'needs-review');
  assert('16.9 no ledger entry anywhere claims publication', ledger.entries.every((entry) => entry.stage !== 'published'));
  assert('16.10 no earlier entry was regressed (prior approved stages intact)', ledger.entries.filter((entry) => ['brutal-martyr-ledger', 'brutal-people-pleaser-waffles', 'recovery-people-pleaser-waffles', 'brutal-chronic-liar-echo', 'recovery-chronic-liar-echo'].includes(entry.guideId)).every((entry) => entry.stage === 'approved'));
  assert('16.11 canonical backlinks established to invisible-one for both', brutalEntry?.canonicalBacklink?.patternId === 'invisible-one' && brutalEntry?.canonicalBacklink?.guideId === 'brutal-invisible-one-claude' && recoveryEntry?.canonicalBacklink?.patternId === 'invisible-one' && recoveryEntry?.canonicalBacklink?.guideId === 'recovery-invisible-one-claude');
  assert('16.12 canonical record keeps its own pattern-level status (needs-review)', getPatternById('invisible-one')?.status === 'needs-review');
  assert('16.13 no ledger entry for the pair at approved (task stops at needs-review)', ledger.entries.filter((entry) => ['brutal-invisible-one-claude', 'recovery-invisible-one-claude'].includes(entry.guideId)).every((entry) => entry.stage === 'needs-review'));
}

// ---------------------------------------------------------------------------
console.log('17. production exclusion of the unpublished pair');
{
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('17.1 brutal guide absent from unified search', !searchIndex.some((result) => result.id.includes('sorry-did-you-say-something') || result.title.includes('Sorry, Did You Say Something?')));
  assert('17.2 recovery guide absent from unified search', !searchIndex.some((result) => result.id.includes('claudes-guide-to-taking-up-a-little-space') || result.title.includes("Claude's Guide to Taking Up a Little Space")));
  // Complete-structure visibility: the unpublished canonical record IS
  // reachable from search; publication stays a separate badged status on the
  // destination page (never a silent absence, never a false approval).
  assert('17.3 Invisible One pattern reachable from unified search while unpublished', searchIndex.some((result) => result.id === 'pattern-dynamics:invisible-one'));
  assert('17.4 search by invisible-one terms surfaces it with honest status', searchIndex.some((result) => result.title.toLowerCase().includes('invisible')) && getPatternById('invisible-one')?.published === false);
  assert('17.5 absent from published brutal browse', !listPublishedBrutalGuides().some((guide) => guide.id === 'brutal-invisible-one-claude'));
  assert('17.6 absent from published recovery browse', !listPublishedRecoveryGuides().some((guide) => guide.id === 'recovery-invisible-one-claude'));
  assert('17.7 Invisible One absent from published library browse', !listPublishedPatterns().some((pattern) => pattern.id === 'invisible-one'));
  assert('17.8 library filter cannot return it', !filterPublishedPatterns({ query: 'invisible-one' }).some((pattern) => pattern.id === 'invisible-one') && !filterPublishedPatterns({ query: 'invisible' }).some((pattern) => pattern.id === 'invisible-one'));
  assert('17.9 draft guides are not part of the runtime guide catalog at all', !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((guide) => guide.id === 'brutal-invisible-one-claude') && !PATTERN_DYNAMICS_CATALOG.recoveryGuides.some((guide) => guide.id === 'recovery-invisible-one-claude'));
  assert('17.10 canonical record does ship as unpublished metadata (established architecture)', PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === 'invisible-one' && pattern.published === false));
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: new Set(['martyr', 'people-pleaser', 'avoidant-one', 'shame-bearer', 'perfectionist']),
  });
  assert('17.11 runtime catalog integrity stays clean with the unpublished record present', !issues.some((issue) => issue.code === 'unpublished-guide-in-catalog'), issues.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
}

// ---------------------------------------------------------------------------
console.log('18. structural bundle exclusion + no auto-save wiring');
{
  // The manuscript is readable in every build (dynamic lazy chunk, no DEV
  // gate); assert the mechanism structurally so a future static import fails
  // this test before it inflates the entry bundle.
  const registrySource = readFileSync('src/lib/patterns/draftRegistry.ts', 'utf8');
  const sourcesModuleSource = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  const hookSource = readFileSync('src/hooks/useEditorialDrafts.ts', 'utf8');
  assert('18.1 draftSources registers both new handbooks', sourcesModuleSource.includes('content-import/pattern-handbooks/sorry-did-you-say-something.md?raw') && sourcesModuleSource.includes('content-import/pattern-handbooks/claudes-guide-to-taking-up-a-little-space.md?raw'));
  assert('18.2 draftSources is documented as never-statically-imported', sourcesModuleSource.includes('must never be imported STATICALLY'));
  assert('18.3 draftRegistry loads drafts in every build (no DEV gate)', !registrySource.includes('import.meta.env.DEV'));
  assert('18.4 draftSources is reached ONLY through a dynamic import', registrySource.includes("await import('./draftSources')") && !registrySource.includes("from './draftSources'"));
  assert('18.5 editorial modules never touch saved-patterns storage', !registrySource.includes('localStorage') && !registrySource.includes('SAVED_PATTERNS') && !hookSource.includes('localStorage') && !hookSource.includes('SAVED_PATTERNS'));
}

// ---------------------------------------------------------------------------
console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
