/**
 * Third real handbook pair — "The Version You Told Last Time" /
 * "Echo's Guide to Having Only One Version" / The Chronic Liar.
 *
 * Proves the established pipeline on a third real source, plus the semantic
 * DISTINCTIONS between Chronic Liar and the existing canonical records:
 *  - stable identity (guide ids/slugs, pattern link, Echo animal link)
 *  - enforced draft + editorialReviewRequired + never-published state
 *  - FULL copy fidelity between the approved source files and the built
 *    records (order-preserving, whitespace-normalized content equality)
 *  - exact section count/order, epistemic voices, heading levels
 *  - memory ≠ lying, privacy ≠ deception, lying ≠ gaslighting distinctions
 *  - body-is-not-a-lie-detector boundary; no deterministic origin story
 *  - People-Pleaser ≠ Chronic Liar, Martyr ≠ Chronic Liar, Avoider ≠ Chronic Liar
 *  - clinical-safety negatives (no diagnosis mapping, no "pathological liar")
 *  - no deception instructions; reflection is reflective only (non-scored)
 *  - recovery guide: no guaranteed forgiveness, disclosure safety,
 *    motive-understanding does not erase accountability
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

const BRUTAL_PATH = 'content-import/pattern-handbooks/the-version-you-told-last-time.md';
const RECOVERY_PATH = 'content-import/pattern-handbooks/echos-guide-to-having-only-one-version.md';
const NOW = '2026-10-04T00:00:00.000Z';
const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const brutalSource = readFileSync(BRUTAL_PATH, 'utf8');
const recoverySource = readFileSync(RECOVERY_PATH, 'utf8');
const brutalResult = parseHandbookFile('the-version-you-told-last-time.md', brutalSource, context, NOW);
const recoveryResult = parseHandbookFile('echos-guide-to-having-only-one-version.md', recoverySource, context, NOW);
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
  assert('2.1 brutal guide id', brutal?.id === 'brutal-chronic-liar-echo');
  assert('2.2 brutal guide slug', brutal?.slug === 'the-version-you-told-last-time');
  assert('2.3 brutal title exact', brutal?.title === 'The Version You Told Last Time');
  assert('2.4 brutal subtitle exact', brutal?.subtitle === 'The Ultimate Guide to Managing So Many Stories That Even the Parrot Has Receipts');
  assert('2.5 recovery guide id', recovery?.id === 'recovery-chronic-liar-echo');
  assert('2.6 recovery guide slug', recovery?.slug === 'echos-guide-to-having-only-one-version');
  assert('2.7 recovery title exact', recovery?.title === "Echo's Guide to Having Only One Version");
  assert('2.8 recovery subtitle exact', recovery?.subtitle === "How to Tell the Truth Sooner, Correct the Lie, Tolerate the Consequences, and Stop Managing Everyone's Reality");
  assert('2.9 core theme exact', recovery?.coreTheme === 'truthfulness without using deception to control outcomes');
  assert('2.10 pattern link is exactly the canonical chronic-liar', JSON.stringify(brutal?.patternIds) === JSON.stringify(['chronic-liar']) && JSON.stringify(recovery?.patternIds) === JSON.stringify(['chronic-liar']));
  assert('2.11 animal link is Echo', brutal?.animalId === 'echo-parrot' && recovery?.animalId === 'echo-parrot');
  assert('2.12 contentStatus is draft (importer-enforced)', brutal?.contentStatus === 'draft' && recovery?.contentStatus === 'draft');
  assert('2.13 published is false', brutal?.published === false && recovery?.published === false);
  assert('2.14 editorialReviewRequired is true', brutal?.editorialReviewRequired === true && recovery?.editorialReviewRequired === true);
  assert('2.15 version', brutal?.version === '1' && recovery?.version === '1');
  assert('2.16 disclaimer is the exact canonical satire disclaimer', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
  assert('2.17 sourceNotes present for reviewers', (brutalRecord?.sourceNote ?? '').length > 20 && (recoveryRecord?.sourceNote ?? '').length > 20);
  assert('2.18 sourceNote documents the emphasis-marker adaptation, not a rewrite', (brutalRecord?.sourceNote ?? '').includes('verbatim'));
}

// ---------------------------------------------------------------------------
console.log('3. canonical Chronic Liar pattern record');
{
  const pattern = getPatternBySlug('chronic-liar');
  const byId = getPatternById('chronic-liar');
  assert('3.1 resolves by slug and id and exists once', pattern !== null && byId !== null && pattern === byId && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'chronic-liar').length === 1);
  assert('3.2 valid canonical record', pattern !== null && isValidPatternDefinition(pattern));
  assert('3.3 aliases are the approved set (common-language only, no diagnosis terms)', JSON.stringify(pattern?.aliases) === JSON.stringify(['habitual-liar', 'compulsive-liar', 'chronic-dishonesty', 'story-manager', 'serial-fabricator']));
  assert('3.4 "pathological liar" was NOT adopted as an alias', !(pattern?.aliases ?? []).some((alias) => alias.includes('pathological')));
  assert('3.5 multi-family membership in ONE record', JSON.stringify(pattern?.families) === JSON.stringify(['relationship-dynamics', 'identity']) && pattern?.primaryFamily === 'relationship-dynamics');
  assert('3.6 survival strategy is deliberately sparse (mixed/unknown, no universal story)', JSON.stringify(pattern?.survivalStrategies) === JSON.stringify(['mixed', 'unknown']));
  assert('3.7 attachment contexts are neutral (mixed/unknown, not causal)', JSON.stringify(pattern?.attachmentContexts) === JSON.stringify(['mixed', 'unknown']));
  assert('3.8 directions + expressions', JSON.stringify(pattern?.directions) === JSON.stringify(['mixed']) && JSON.stringify(pattern?.expressions) === JSON.stringify(['behavioral', 'relational', 'cognitive']));
  assert('3.9 themes use existing taxonomy ids only', (pattern?.themes ?? []).every((theme) => ['control', 'communication', 'self-worth', 'approval', 'closeness', 'distance', 'overwhelm', 'responsibility', 'time-and-avoidance', 'comparison'].includes(theme)) && JSON.stringify(pattern?.themes) === JSON.stringify(['control', 'communication', 'self-worth']));
  assert('3.10 Echo animal linkage', JSON.stringify(pattern?.animals) === JSON.stringify(['echo-parrot']) && getAnimalById('echo-parrot')?.displayName === 'Echo the Parrot');
  assert('3.11 framework provenance, needs-review, unpublished, review-required', pattern?.provenance === 'bodysignal-framework' && pattern?.status === 'needs-review' && pattern?.published === false && pattern?.editorialReviewRequired === true);
  assert('3.12 no diagnosis mappings', (pattern?.clinicalOverlapIds.length ?? 1) === 0);
  assert('3.13 related patterns are existing canonical records (pp/martyr/avoider stay related, not duplicates)', JSON.stringify(pattern?.relatedPatternIds) === JSON.stringify(['people-pleaser', 'martyr', 'avoider']) && (pattern?.relatedPatternIds ?? []).every((id) => PATTERN_DYNAMICS_CATALOG.patterns.some((entry) => entry.id === id)));
  assert('3.14 related practices exist in the Guided Practices library', (pattern?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)));
  assert('3.15 related tools are real Pattern Dynamics tools', JSON.stringify(pattern?.relatedToolIds) === JSON.stringify(['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline']));
  assert('3.16 possible-function framing is per-lie language, not universal causation', (pattern?.observed.possibleFunction ?? '').startsWith('For some people') && (pattern?.observed.possibleFunction ?? '').includes('Similar-looking lies do not necessarily have the same motive.'));
  assert('3.17 looks-like list matches the approved frame (9 items)', (pattern?.observed.looksLike.length ?? 0) === 9 && pattern?.observed.looksLike[0] === 'Changing details depending on the audience' && pattern?.observed.looksLike[8] === 'Becoming preoccupied with keeping stories consistent');
  assert('3.18 description centers dishonesty/story-management, not one origin', ['dishonesty', 'concealment', 'fabrication', 'story-management'].every((word) => pattern?.description.toLowerCase().includes(word)));
  assert('3.19 no runtime guide backlinks while unpublished', pattern?.brutalGuideId === undefined && pattern?.recoveryGuideId === undefined);
  assert('3.20 no clinical terms in canonical metadata', !(`${pattern?.description ?? ''} ${(pattern?.observed.possibleFunction ?? '')} ${(pattern?.aliases ?? []).join(' ')}`).match(/\bbpd\b|\bborderline\b|\baspd\b|\bantisocial\b|\bnarcissis(t|tic)\b|\bfactitious\b|\bmalingering\b|\bpathological\b|\bdsm\b/i));
}

// ---------------------------------------------------------------------------
console.log('4. Echo animal metadata');
{
  const echo = getAnimalById('echo-parrot');
  assert('4.1 exists once with the approved identity', echo !== null && echo.name === 'Echo' && echo.displayName === 'Echo the Parrot' && echo.species === 'parrot' && PATTERN_DYNAMICS_CATALOG.animals.filter((entry) => entry.id === 'echo-parrot').length === 1);
  assert('4.2 needs-review + framework provenance, not published-authoritative', echo?.status === 'needs-review' && echo.provenance === 'bodysignal-framework');
  assert('4.3 fictional-metaphor framing present', (echo?.description ?? '').includes('fictional') && (echo?.description ?? '').includes('Recurring metaphor'));
  assert('4.4 no mystical/diagnostic causation in metadata', !(echo?.description ?? '').match(/diagnos|subconscious|lie detector|truth detector|therapy/i));
  assert('4.5 animals are exclusive per pattern (Echo belongs only to Chronic Liar)', JSON.stringify(getPatternById('martyr')?.animals) === JSON.stringify(['ledger-sphynx']) && JSON.stringify(getPatternById('people-pleaser')?.animals) === JSON.stringify(['waffles-border-collie']) && JSON.stringify(getPatternById('chronic-liar')?.animals) === JSON.stringify(['echo-parrot']));
}

// ---------------------------------------------------------------------------
console.log('5. Chronic Liar vs People-Pleaser: distinct canonical records');
{
  const liar = getPatternById('chronic-liar');
  const pleaser = getPatternById('people-pleaser');
  assert('5.1 distinct stable ids', liar !== null && pleaser !== null && liar.id !== pleaser.id && liar.slug !== pleaser.slug);
  assert('5.2 Chronic Liar aliases never include people-pleaser terms', !liar?.aliases.some((alias) => alias.includes('pleaser') || alias.includes('approval') || alias.includes('accommodator') || alias.includes('self-silencer')));
  assert('5.3 People-Pleaser aliases never include liar terms', !pleaser?.aliases.some((alias) => alias.includes('liar') || alias.includes('dishonest') || alias.includes('fabricator') || alias.includes('story-manager')));
  assert('5.4 Chronic Liar description centers misrepresentation/story-management', ['dishonesty', 'concealment', 'fabrication', 'story-management'].every((word) => liar?.description.toLowerCase().includes(word)));
  assert('5.5 People-Pleaser description centers approval/harmony/accommodation', ['approval', 'harmony', 'accommodation'].every((word) => pleaser?.description.toLowerCase().includes(word)));
  assert('5.6 each record exists exactly once (no record duplication)', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'chronic-liar').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'people-pleaser').length === 1);
  assert('5.7 related-pattern link only (a People-Pleaser may lie; not the same pattern)', (liar?.relatedPatternIds ?? []).includes('people-pleaser') && !liar?.aliases.includes('approval-seeker') && !pleaser?.aliases.includes('story-manager'));
  assert('5.8 distinct animals', JSON.stringify(liar?.animals) === JSON.stringify(['echo-parrot']) && JSON.stringify(pleaser?.animals) === JSON.stringify(['waffles-border-collie']));
}

// ---------------------------------------------------------------------------
console.log('6. Chronic Liar vs Martyr: distinct canonical records');
{
  const liar = getPatternById('chronic-liar');
  const martyr = getPatternById('martyr');
  assert('6.1 distinct stable ids', liar !== null && martyr !== null && liar.id !== martyr.id && liar.slug !== martyr.slug);
  assert('6.2 Chronic Liar aliases never include martyr terms', !liar?.aliases.some((alias) => alias.includes('martyr') || alias.includes('over-giver') || alias.includes('sacrificial') || alias.includes('scorekeep')));
  assert('6.3 Martyr aliases never include liar terms', !martyr?.aliases.some((alias) => alias.includes('liar') || alias.includes('dishonest') || alias.includes('fabricator') || alias.includes('story-manager')));
  assert('6.4 Martyr description centers over-giving/resentment, not deception', (martyr?.description.toLowerCase().includes('over-giving') ?? false) && !(martyr?.description.toLowerCase().includes('fabrication') ?? true));
  assert('6.5 Chronic Liar description centers deception, not sacrifice/scorekeeping', (liar?.description.toLowerCase().includes('dishonesty') ?? false) && !(liar?.description.toLowerCase().includes('scorekeeping') ?? true));
  assert('6.6 each record exists exactly once', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'chronic-liar').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'martyr').length === 1);
  assert('6.7 related-pattern link only', (liar?.relatedPatternIds ?? []).includes('martyr') && !martyr?.aliases.includes('story-manager') && !liar?.aliases.includes('self-sacrificer'));
  assert('6.8 distinct animals', JSON.stringify(liar?.animals) === JSON.stringify(['echo-parrot']) && JSON.stringify(martyr?.animals) === JSON.stringify(['ledger-sphynx']));
}

// ---------------------------------------------------------------------------
console.log('7. Chronic Liar vs Avoider: distinct canonical records');
{
  const liar = getPatternById('chronic-liar');
  const avoider = getPatternById('avoider');
  assert('7.1 Avoider exists as its own record', avoider !== null);
  assert('7.2 distinct stable ids', liar !== null && avoider !== null && liar.id !== avoider.id && liar.slug !== avoider.slug);
  assert('7.3 Avoider centers distance/withdrawal, not misrepresentation', ['pressure', 'busy'].every((word) => avoider?.description.toLowerCase().includes(word)));
  assert('7.4 Avoider aliases never include liar terms', !avoider?.aliases.some((alias) => alias.includes('liar') || alias.includes('dishonest') || alias.includes('fabricator')));
  assert('7.5 Chronic Liar aliases never include avoidance terms', !liar?.aliases.some((alias) => alias.includes('avoid') || alias.includes('distanc') || alias.includes('withdraw')));
  assert('7.6 related-pattern link only (avoidance can involve dishonesty; not synonymous)', (liar?.relatedPatternIds ?? []).includes('avoider') && !avoider?.aliases.includes('story-manager') && !liar?.aliases.includes('distancer'));
  assert('7.7 each record exists exactly once', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'chronic-liar').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'avoider').length === 1);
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
  assert('8.2 satire-notice negation exact (the anti-label paragraph survives verbatim)', flat.includes('It does not mean every lie comes from trauma, insecurity, narcissism, attachment, childhood, a personality disorder, or whatever psychological label the internet has placed on the behavior this week.'));
  assert('8.3 not-every-incorrect-statement distinction exact', flat.includes('If someone remembers something differently from you, that does not automatically mean they lied.'));
  assert('8.4 safety-based concealment is out of scope for the roast', flat.includes('If someone withholds information because disclosure would put them in danger, that is a safety problem, not material for a comedy routine about honesty.'));
  assert('8.5 multi-motive anti-certainty exact', flat.includes('Human behavior refuses to organize itself into one satisfying origin story.'));
  assert('8.6 reality-management vs embarrassment distinction exact', flat.includes('Understanding the reason for deception does not erase responsibility for what the deception did.'));
  assert('8.7 gaslighting distinction exact (false statement ≠ gaslighting; perception-targeting is different)', flat.includes('The problem is no longer only: “I want you to believe my version.” It has become: “I want you to distrust your ability to know what happened.”'));
  assert('8.8 no-universal-answer framing exact', flat.includes('Unfortunately, there is no universal answer.') && flat.includes('For others, that explanation would be completely wrong.'));
  assert('8.9 per-lie function question exact (no wound-hunting)', flat.includes('“What did this particular lie help me avoid, gain, protect, or control?”'));
  assert('8.10 memory distinction exact (uncertainty ≠ deception)', flat.includes('Not remembering clearly does not prove deception.') && flat.includes('A changing memory does not automatically prove lying.'));
  assert('8.11 body distinction exact (sensations are not evidence)', flat.includes('None of this proves you are lying.') && flat.includes('None of it diagnoses anything.') && flat.includes('Bodies are terrible courtroom witnesses.'));
  assert('8.12 Echo is an explicit fiction, not a device with powers', flat.includes('Echo is a comedy device.') && flat.includes('Please do not subpoena a bird.') && flat.includes('This is not because all parrots maintain forensic archives of household speech.'));
  assert('8.13 randomized-playback mechanism exact', flat.includes('He merely provides randomized playback.'));
  assert('8.14 privacy distinction exact', flat.includes('Honesty does not mean everyone is entitled to every fact about you.') && flat.includes('They merely establish a boundary.'));
  assert('8.15 no guaranteed forgiveness exact (truth is not a coupon)', flat.includes('You do not get to cash honesty in for guaranteed forgiveness.') && flat.includes('Truth is not a coupon.'));
  assert('8.16 outcome non-control exact', flat.includes('“I stop requiring deception to control what happens next.”'));
  assert('8.17 accountability closing exact', flat.includes('You are still responsible for what deception does to other people.'));
  assert('8.18 brutal final line exact', flat.endsWith('A pattern worth looking at.'));
}

function firstDifference(a: string, b: string): string {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    if (a[index] !== b[index]) return `at ${index}: record "${a.slice(Math.max(0, index - 30), index + 30)}" vs source "${b.slice(Math.max(0, index - 30), index + 30)}"`;
  }
  return 'none';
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
  assert('9.2 honesty-does-not-guarantee-outcome opens the guide', flat.includes('Honesty does not guarantee a good outcome.') && flat.includes('Some may never trust you the same way again.'));
  assert('9.3 giving-up-control framing exact', flat.includes('then honesty requires giving up some of that control.'));
  assert('9.4 third option (privacy as honest answer) exact', flat.includes('“I don’t want to answer.”') && flat.includes('Privacy can be honest.'));
  assert('9.5 correction-not-perfection framing exact', flat.includes('You will still lie sometimes.') && flat.includes('Correct it sooner.'));
  assert('9.6 confession is not a performance exact', flat.includes('Echo does not need a director’s cut.'));
  assert('9.7 consequence stage exact', flat.includes('It means no longer requiring another lie to postpone them.'));
  assert('9.8 no demanded trust exact', flat.includes('trust is not automatically restored by the first honest statement after repeated dishonesty.') && flat.includes('“I understand why you’re unsure.”'));
  assert('9.9 repair-without-control exact (no “you made me lie”, no demanded forgiveness)', flat.includes('“You made me lie.”') && flat.includes('repair is not another method of controlling somebody’s reaction.'));
  assert('9.10 privacy-without-fabrication exact', flat.includes('A lie can create distance while pretending closeness.') && flat.includes('A boundary creates distance honestly.'));
  assert('9.11 uncertainty answers exact (Stage 10)', flat.includes('“I don’t know.” “I don’t remember.” “I’m not sure.”'));
  assert('9.12 accountability exact (motive understanding ≠ acquittal)', flat.includes('Understanding the origin of a behavior does not erase responsibility for its impact.'));
  assert('9.13 boring consistency exact', flat.includes('It is also how credibility works.'));
  assert('9.14 disclosure-safety distinction exact', flat.includes('Honesty does not require reckless disclosure.') && flat.includes('violence, coercion, stalking, retaliation, or another immediate safety risk, safety matters.'));
  assert('9.15 privacy vs fabrication separation exact', flat.includes('privacy from fabrication.'));
  assert('9.16 relapse-normalizing old impulse exact (Stage 14)', flat.includes('There is the old impulse.') && flat.includes('“Yes. That happened.”'));
  assert('9.17 recovery final line exact', flat.endsWith('This may be the greatest accomplishment of your life.'));
}

// ---------------------------------------------------------------------------
console.log('10. section count and exact order');
{
  const expectedBrutalHeadings = [
    'Satire notice',
    'Before We Roast You: A Lie Is Not Every Incorrect Statement',
    'Chapter 1: The Unnecessary Lie',
    'The Tiny Upgrade',
    'Chapter 2: The Resume of a Man Who Has Apparently Done Everything',
    'Chapter 3: The Escalation Ladder',
    'Protect the Original Story',
    'Chapter 4: Audience Segmentation',
    'The Internal Database',
    'Chapter 5: The Panic Edit',
    'Chapter 6: When a Lie Becomes Reality Management',
    'Chapter 7: Not Every Lie Is Gaslighting',
    'Chapter 8: Why Lie?',
    'Chapter 9: The Story About the Story',
    'Chapter 10: Memory Is Not a Courtroom Exhibit',
    'Chapter 11: Your Body Is Not a Lie Detector',
    'Chapter 12: Meet Echo',
    'Echo Has No Loyalty to Continuity',
    'Chapter 13: Echo Says the Wrong Thing',
    'Chapter 14: Privacy Is Allowed',
    'Chapter 15: Correct the Lie Earlier',
    'Chapter 16: Stop Requiring the Truth to Make You Look Good',
    'Chapter 17: Being Honest Does Not Control the Outcome',
    'Chapter 18: Trust Has a Terrible Memory',
    'Chapter 19: Echo Gets Bored',
    'Conclusion: One Version Is Plenty',
    'Reflection: How Many Made You Wince?',
  ];
  const brutalHeadings = brutal?.sections.map((section) => section.heading) ?? [];
  assert('10.1 brutal section count (27 headings incl. sub-headings)', brutalHeadings.length === 27, `got ${brutalHeadings.length}`);
  assert('10.2 brutal exact heading order', JSON.stringify(brutalHeadings) === JSON.stringify(expectedBrutalHeadings), brutalHeadings.join(' | '));
  assert('10.3 brutal section count within the long-form cap', brutalHeadings.length <= MAX_BRUTAL_GUIDE_SECTIONS);
  assert('10.4 unique section ids', new Set(brutal?.sections.map((section) => section.id) ?? []).size === brutalHeadings.length);
  assert('10.5 brutal heading levels: 22 level-2 + 5 level-3', (brutal?.sections.filter((section) => section.level === 2).length ?? 0) === 22 && (brutal?.sections.filter((section) => section.level === 3).length ?? 0) === 5);

  const expectedRecoveryHeadings = [
    'Recovery Guide',
    'Stage 1: Recognition',
    'Catch the Moment Before the Story Changes',
    'Stage 2: Use the Third Option',
    'Stage 3: Tell the Smaller Truth',
    'Stage 4: Correct It Quickly',
    'Stage 5: Do Not Improve the Confession',
    'Stage 6: Let the Consequence Exist',
    'Stage 7: Stop Demanding Immediate Trust',
    'Stage 8: Repair Without Controlling the Repair',
    'Stage 9: Keep Privacy Without Fabrication',
    'Stage 10: Learn to Say “I Don’t Know”',
    'Stage 11: Stop Turning Explanations Into Acquittals',
    'Stage 12: Rebuild With Boring Consistency',
    'Stage 13: When Disclosure Could Be Unsafe',
    'Stage 14: The New Normal',
    'Epilogue: Echo Has Nothing Interesting to Say',
  ];
  const recoveryHeadings = recovery?.sections.map((section) => section.heading) ?? [];
  assert('10.6 recovery section count (intro + 14 stages + sub + epilogue)', recoveryHeadings.length === 17, `got ${recoveryHeadings.length}`);
  assert('10.7 recovery exact heading order', JSON.stringify(recoveryHeadings) === JSON.stringify(expectedRecoveryHeadings), recoveryHeadings.join(' | '));
  assert('10.8 recovery section count within the raised cap', recoveryHeadings.length <= MAX_RECOVERY_GUIDE_SECTIONS);
  assert('10.9 Echo chapters/stages present', brutalHeadings.includes('Chapter 12: Meet Echo') && brutalHeadings.includes('Chapter 13: Echo Says the Wrong Thing') && recoveryHeadings.includes('Epilogue: Echo Has Nothing Interesting to Say'));
}

// ---------------------------------------------------------------------------
console.log('11. epistemic voices and satire integrity');
{
  const sections = brutal?.sections ?? [];
  const labelOf = (heading: string) => sections.find((section) => section.heading === heading)?.epistemicLabel;
  assert('11.1 satire notice carries the framework voice', labelOf('Satire notice') === 'bodysignal-reflection-lens');
  assert('11.2 satire chapters carry the satirical voice', ['Chapter 1: The Unnecessary Lie', 'Chapter 4: Audience Segmentation', 'Chapter 12: Meet Echo', 'Chapter 13: Echo Says the Wrong Thing', 'Chapter 19: Echo Gets Bored'].every((heading) => labelOf(heading) === 'satirical-interpretation'));
  assert('11.3 the body chapter is NOT labeled satire', labelOf('Chapter 11: Your Body Is Not a Lie Detector') === 'bodysignal-reflection-lens');
  assert('11.4 distinction chapters carry the observed-behavior voice', ['Chapter 6: When a Lie Becomes Reality Management', 'Chapter 7: Not Every Lie Is Gaslighting', 'Chapter 10: Memory Is Not a Courtroom Exhibit'].every((heading) => labelOf(heading) === 'observed-behavior'));
  assert('11.5 motive chapter carries the possible-function voice (not clinical-overlap)', labelOf('Chapter 8: Why Lie?') === 'possible-function');
  assert('11.6 guidance chapters carry the framework voice', ['Chapter 14: Privacy Is Allowed', 'Chapter 15: Correct the Lie Earlier', 'Chapter 17: Being Honest Does Not Control the Outcome'].every((heading) => labelOf(heading) === 'bodysignal-reflection-lens'));
  assert('11.7 reflection carries the framework voice', labelOf('Reflection: How Many Made You Wince?') === 'bodysignal-reflection-lens');
  assert('11.8 every brutal section carries an epistemic label', sections.every((section) => section.epistemicLabel !== undefined));
  assert('11.9 satire-integrity rules pass on the real record', brutal !== undefined && findSatireIntegrityIssues([brutal]).length === 0);
  const recoverySections = recovery?.sections ?? [];
  const recoveryLabelOf = (heading: string) => recoverySections.find((section) => section.heading === heading)?.epistemicLabel;
  assert('11.10 recovery intro carries the framework voice', recoveryLabelOf('Recovery Guide') === 'bodysignal-reflection-lens');
  assert('11.11 recovery stages carry the recovery voice', recoverySections.filter((section) => section.heading.startsWith('Stage') || section.heading.startsWith('Epilogue') || section.heading === 'Catch the Moment Before the Story Changes').every((section) => section.epistemicLabel === 'recovery-narrative'));
  assert('11.12 every recovery section carries an epistemic label', recoverySections.every((section) => section.epistemicLabel !== undefined));
}

// ---------------------------------------------------------------------------
console.log('12. reflection is reflective, not an assessment');
{
  const reflection = brutal?.sections.find((section) => section.heading === 'Reflection: How Many Made You Wince?');
  const flat = [
    ...(reflection?.paragraphs ?? []),
    ...(reflection?.blocks ?? []).map((block) => block.text),
    ...(reflection?.bullets ?? []),
  ].join(' ');
  const stripped = flat.replace('No score.', '').replace('No “twelve lies means Advanced Fiction Architect.”', '');
  assert('12.1 no score', !/\b(out of|score|total|points)\b/i.test(stripped));
  assert('12.2 the quoted fake-score line appears only as rejected framing', (flat.match(/Advanced Fiction Architect/g) ?? []).length === 1 && flat.includes('No “twelve lies means'));
  assert('12.3 no cutoff', !/\b(cutoff|cut-off|threshold)\b/i.test(flat));
  assert('12.4 no severity label', !/\b(mild|moderate|severe)\b/i.test(flat));
  assert('12.5 no diagnostic result', !/\b(you are a chronic liar|diagnosis:|result:)\b/i.test(flat.replace('No diagnosis.', '')));
  assert('12.6 reflection bullets are recognition prompts (17 bullets, statement style)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').length === 17 && (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').every((block) => !block.text.endsWith('?')));
  assert('12.7 reflection bullets cover the approved behaviors (first and last verbatim)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet')[0]?.text === 'change stories depending on the audience' && (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet')[16]?.text === 'feel exhausted keeping stories straight');
  assert('12.8 closing is information-not-identity framing', flat.includes('Not a diagnosis.') && flat.includes('Not proof of why you do it.') && flat.includes('A pattern worth looking at.'));
}

// ---------------------------------------------------------------------------
console.log('13. clinical-safety and deception-instruction negatives');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const headings = [...(brutal?.sections ?? []), ...(recovery?.sections ?? [])].map((section) => section.heading).join(' ');
  const outsideSatireNotice = (brutal?.sections ?? []).filter((section) => section.heading !== 'Satire notice').flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  assert('13.1 the satire notice keeps its anti-label negation verbatim', allBrutalText.includes('It is not a diagnosis.') && allBrutalText.includes('a personality disorder, or whatever psychological label the internet has placed on the behavior this week.'));
  assert('13.2 no clinical disorder mapping outside the negation notice', !outsideSatireNotice.match(/\bbpd\b|\bborderline\b|\baspd\b|\bantisocial\b|\bnarcissis(t|tic)\b|\bfactitious\b|\bmalingering\b|\bpathological\b|\bdsm\b|\bpersonality disorder\b/i));
  assert('13.3 no universal trauma/childhood origin assertion', !outsideSatireNotice.match(/every lie comes from|all lying (is|comes from)|your lying (began|started) because/i));
  assert('13.4 the origin framing stays conditional and falsifiable', allBrutalText.includes('it may have developed in environments where honesty sometimes felt dangerous.') && allBrutalText.includes('For others, that explanation would be completely wrong.'));
  assert('13.5 "pathological liar" appears nowhere', !`${allBrutalText} ${allRecoveryText} ${headings}`.match(/pathological/i));
  assert('13.6 no deception instructions (no falsification/alibi/forensic-evasion/impersonation content)', !`${allBrutalText} ${allRecoveryText}`.match(/\bfalsif(y|ied|ying|ies)\b|\bconvincing alib(is|y)\b|\bdefeat(ing)? forensic\b|\bevad(e|es|ing) law enforcement\b|\bimpersonat(e|es|ing|ion)\b|\bbypass(ing)? verification\b|\bforg(e|ing) documents\b/i));
  assert('13.7 no lie-detection/scoring feature language', !`${allBrutalText} ${allRecoveryText}`.match(/lie detector test|truth score|deception score|how many lies you told/i));
  assert('13.8 prohibited-claim scan passes on the real brutal record', brutal !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).length === 0, brutal !== undefined ? scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).map((hit) => `${hit.phrase} @${hit.sectionIndex}`).join(', ') : 'no record');
  assert('13.9 prohibited-claim scan passes on the real recovery record', recovery !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [], recoveryGuides: [recovery] }).length === 0);
}

// ---------------------------------------------------------------------------
console.log('14. memory, privacy, and body-safety negatives');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  const all = `${allBrutalText} ${allRecoveryText}`;
  assert('14.1 no deterministic origin story ("truth was not safe" certainty rejected)', !all.match(/truth was not safe|lying began because|became a survival strategy/i));
  assert('14.2 no memory/identity blur claims (repeated lying does not rewrite memory or erase identity)', !all.match(/memory (replacement|gets replaced)|\bblur(s|red)? (your |their )?(memory|memories|identity)|\blos(e|es|ing) (your |their )?identity|\bforget(s|ting) who (you|they) (really )?(are|is)\b/i));
  assert('14.3 no body-as-lie-detector or nervous-system-stores-lies claim', !all.match(/body keeps the (lies|lie)|nervous system (stores|holds|remembers)|your body knows (when you|the truth)|lying causes chronic (illness|disease)|bodily symptoms track/i));
  assert('14.4 the preserved body boundary lines exist', allBrutalText.includes('The useful observation is simpler:') && allBrutalText.includes('The pulse rate is not.'));
  assert('14.5 privacy sentences are available answers, not failures', allBrutalText.includes('“I don’t want to answer that.”') && allBrutalText.includes('“That’s private.”') && allRecoveryText.includes('“I don’t remember.”'));
  assert('14.6 memory distinction present in BOTH guides', allBrutalText.includes('Do not turn uncertainty into certainty just because certainty would make the story cleaner.') && allRecoveryText.includes('These answers can feel weak when you are used to having a polished version.'));
}

// ---------------------------------------------------------------------------
console.log('15. recovery guide integrity (accountability, no promises, disclosure safety)');
{
  const recoverySections = recovery?.sections ?? [];
  const recoveryBlockText = recoverySections.flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  assert('15.1 recovery-integrity rules pass', recovery !== undefined && findRecoveryIntegrityIssues([recovery]).length === 0, recovery !== undefined ? findRecoveryIntegrityIssues([recovery]).join('; ') : 'no record');
  // Arc framing is carried by the approved Stage 1–14 + Epilogue structure, not
  // by an arcStage field: the markdown import format does not define one, and
  // the approved copy must not be restructured.
  assert('15.2 consequence stage present (outcomes are not optional)', recoverySections.some((section) => section.heading === 'Stage 6: Let the Consequence Exist'));
  assert('15.3 accountability stage present', recoverySections.some((section) => section.heading === 'Stage 11: Stop Turning Explanations Into Acquittals') && recoveryBlockText.includes('Both can be true.'));
  assert('15.4 relapse is normalized, not hidden', recoveryBlockText.includes('You will still lie sometimes.') && recoveryBlockText.includes('There is the old impulse.'));
  assert('15.5 no cure/certainty promises in stage headings', !recoverySections.some((section) => section.heading.match(/guaranteed|cured|forever|never lie again/i)));
  assert('15.6 no guaranteed-forgiveness promises', !recoveryBlockText.match(/forgiveness is guaranteed|will be forgiven|trust will (be )?restored|everything will be okay/i));
  assert('15.7 the allowed outcomes (anger, skepticism, space, leaving) are preserved verbatim', recoveryBlockText.includes('People might get mad.') && recoveryBlockText.includes('They might leave.') && recoveryBlockText.includes('The other person remains skeptical.'));
  assert('15.8 trust is rebuilt only through consistency, not demanded back', recoveryBlockText.includes('You cannot command trust back into existence.') && recoveryBlockText.includes('It is also how credibility works.'));
  assert('15.9 disclosure-safety stage exists and does not become legal advice', recoverySections.some((section) => section.heading === 'Stage 13: When Disclosure Could Be Unsafe') && recoveryBlockText.includes('This guide is not telling you to confess everything to everyone.'));
  assert('15.10 repair exists but never controls the other person', recoveryBlockText.includes('“I already apologized.”') && recoveryBlockText.includes('That is because repair is not another method of controlling somebody’s reaction.'));
  assert('15.11 stages appear in the approved order (spot check)', recoverySections.findIndex((section) => section.heading === 'Stage 4: Correct It Quickly') < recoverySections.findIndex((section) => section.heading === 'Stage 11: Stop Turning Explanations Into Acquittals') && recoverySections[recoverySections.length - 1]?.heading === 'Epilogue: Echo Has Nothing Interesting to Say');
}

// ---------------------------------------------------------------------------
console.log('16. mappings, pairing, and editorial ledger backlinks');
{
  assert('16.1 brutal relatedGuideIds empty until counterparts resolve (no dangling pointers)', JSON.stringify(brutalRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('16.2 recovery relatedGuideIds empty until counterparts resolve (no dangling pointers)', JSON.stringify(recoveryRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('16.3 recovery practices are real library ids', (recovery?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)), (recovery?.relatedPracticeIds ?? []).join(', '));
  assert('16.4 recovery practices use the approved set', JSON.stringify(recovery?.relatedPracticeIds) === JSON.stringify(['practice-stop-before-replying', 'practice-what-is-my-boundary', 'practice-repair-without-self-erasure', 'practice-what-actually-needs-an-apology', 'practice-own-my-part-without-owning-everything']));
  assert('16.5 recovery tools are real Pattern Dynamics tools', JSON.stringify(recovery?.relatedToolIds) === JSON.stringify(['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline']));
  assert('16.6 no invented practice ids anywhere', (recovery?.relatedPracticeIds ?? []).every((id) => !id.includes('liar') && !id.includes('echo') && KNOWN_PRACTICE_IDS.has(id)));
  assert('16.7 both guides pair to the same single canonical pattern by exact id', brutal?.patternIds.length === 1 && recovery?.patternIds.length === 1 && brutal?.patternIds[0] === 'chronic-liar' && recovery?.patternIds[0] === 'chronic-liar');

  const ledger: { version: number; entries: { guideId: string; stage: string; history: { stage: string }[]; review: { reviewedBy?: string }; canonicalBacklink?: { patternId: string; guideId: string } }[] } = JSON.parse(readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8'));
  const brutalEntry = ledger.entries.find((entry) => entry.guideId === 'brutal-chronic-liar-echo');
  const recoveryEntry = ledger.entries.find((entry) => entry.guideId === 'recovery-chronic-liar-echo');
  const stageOk = (stage: string) => stage === 'approved';
  assert('16.8 both ledger entries sit at approved (promoted through the real CLI, never draft/published)', brutalEntry !== undefined && recoveryEntry !== undefined && stageOk(brutalEntry.stage) && stageOk(recoveryEntry.stage), `brutal=${brutalEntry?.stage} recovery=${recoveryEntry?.stage}`);
  assert('16.9 audit trail is the full approved lifecycle (needs-review -> approved)', brutalEntry?.history.length === 2 && brutalEntry?.history[0]?.stage === 'needs-review' && brutalEntry?.history[1]?.stage === 'approved' && recoveryEntry?.history.length === 2 && recoveryEntry?.history[0]?.stage === 'needs-review' && recoveryEntry?.history[1]?.stage === 'approved');
  assert('16.10 reviewer recorded for both', brutalEntry?.review.reviewedBy === 'BodySignal editorial review' && recoveryEntry?.review.reviewedBy === 'BodySignal editorial review');
  assert('16.11 canonical backlinks established to chronic-liar for both', brutalEntry?.canonicalBacklink?.patternId === 'chronic-liar' && brutalEntry?.canonicalBacklink?.guideId === 'brutal-chronic-liar-echo' && recoveryEntry?.canonicalBacklink?.patternId === 'chronic-liar' && recoveryEntry?.canonicalBacklink?.guideId === 'recovery-chronic-liar-echo');
  assert('16.12 no ledger entry anywhere claims publication', ledger.entries.every((entry) => entry.stage !== 'published'));
  // Prior-task regression: martyr + people-pleaser entries must be untouched.
  const priorApproved = ledger.entries.filter((entry) => ['brutal-martyr-ledger', 'brutal-people-pleaser-waffles', 'recovery-people-pleaser-waffles'].includes(entry.guideId));
  // The People-Pleaser brutal entry carries a documented rollback → restore
  // pair on top of its original needs-review → approved transit (recorded by
  // the Genre 2 closeout after an accidental batch rollback), so the invariant
  // asserted is the audit shape — starts at needs-review, ends approved, and
  // the entry itself is still approved — not a frozen history length.
  assert('16.13 martyr + people-pleaser ledger entries still approved and intact', priorApproved.length === 3 && priorApproved.every((entry) => entry.stage === 'approved' && entry.history[0]?.stage === 'needs-review' && entry.history[entry.history.length - 1]?.stage === 'approved' && entry.history.every((step) => step.stage === 'needs-review' || step.stage === 'approved')));
  // Absolute entry count is intentionally not pinned: the authorized Genre 2–5
  // and distance/withdrawal import batches registered further needs-review
  // entries after this pair was approved. What must never drift: nothing is
  // ever published through the ledger, and exactly the five approved pairs
  // stay approved.
  assert('16.14 no ledger entry anywhere claims publication (approval ≠ publication)', ledger.entries.every((entry) => entry.stage !== 'published') && ledger.entries.filter((entry) => entry.stage === 'approved').length === 5, `entries=${ledger.entries.length}`);
  assert('16.15 canonical record keeps its own pattern-level status (needs-review) while guides are approved', getPatternById('chronic-liar')?.status === 'needs-review');
}

// ---------------------------------------------------------------------------
console.log('17. production exclusion of the unpublished pair');
{
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('17.1 brutal guide absent from unified search', !searchIndex.some((result) => result.id.includes('the-version-you-told-last-time') || result.title.includes('The Version You Told Last Time')));
  assert('17.2 recovery guide absent from unified search', !searchIndex.some((result) => result.id.includes('echos-guide-to-having-only-one-version') || result.title.includes("Echo's Guide to Having Only One Version")));
  // Complete-structure visibility: the unpublished canonical record IS
  // reachable from search; publication stays a separate badged status on the
  // destination page (never a silent absence, never a false approval).
  assert('17.3 Chronic Liar pattern reachable from unified search while unpublished', searchIndex.some((result) => result.id === 'pattern-dynamics:chronic-liar'));
  assert('17.4 search by liar terms surfaces it with honest status', searchIndex.some((result) => result.title.toLowerCase().includes('liar')) && getPatternById('chronic-liar')?.published === false);
  assert('17.5 absent from published brutal browse', !listPublishedBrutalGuides().some((guide) => guide.id === 'brutal-chronic-liar-echo'));
  assert('17.6 absent from published recovery browse', !listPublishedRecoveryGuides().some((guide) => guide.id === 'recovery-chronic-liar-echo'));
  assert('17.7 Chronic Liar absent from published library browse', !listPublishedPatterns().some((pattern) => pattern.id === 'chronic-liar'));
  assert('17.8 library filter cannot return it', !filterPublishedPatterns({ query: 'chronic-liar' }).some((pattern) => pattern.id === 'chronic-liar') && !filterPublishedPatterns({ query: 'liar' }).some((pattern) => pattern.id === 'chronic-liar'));
  assert('17.9 draft guides are not part of the runtime guide catalog at all', !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((guide) => guide.id === 'brutal-chronic-liar-echo') && !PATTERN_DYNAMICS_CATALOG.recoveryGuides.some((guide) => guide.id === 'recovery-chronic-liar-echo'));
  assert('17.10 canonical record does ship as unpublished metadata (established architecture)', PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === 'chronic-liar' && pattern.published === false));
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
  assert('18.1 draftSources registers both new handbooks', sourcesModuleSource.includes("content-import/pattern-handbooks/the-version-you-told-last-time.md?raw") && sourcesModuleSource.includes('content-import/pattern-handbooks/echos-guide-to-having-only-one-version.md?raw'));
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
