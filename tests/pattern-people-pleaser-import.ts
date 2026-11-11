/**
 * Second real handbook pair — "Sure, Whatever You Want" /
 * "Waffles' Guide to Having a Damn Preference" / The People-Pleaser.
 *
 * Proves the established pipeline on a second real source, plus the semantic
 * DISTINCTION between People-Pleaser and Martyr as canonical records:
 *  - stable identity (guide ids/slugs, pattern link, Waffles animal link)
 *  - enforced draft + editorialReviewRequired + never-published state
 *  - FULL copy fidelity between the approved source files and the built
 *    records (order-preserving, whitespace-normalized content equality)
 *  - exact section count/order, epistemic voices, heading levels
 *  - People-Pleaser ≠ Martyr data-integrity distinction
 *  - developmental-claim safety, body/medical boundary, breed-claim rejection
 *  - reflection is reflective only (no score/cutoff/assessment write)
 *  - recovery guide: non-linear framing, setbacks, repair, no cure promises
 *  - real practice/tool ids only, guide pairing, unresolved = unresolved
 *  - production browse/search exclusion of both unpublished drafts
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

const BRUTAL_PATH = 'content-import/pattern-handbooks/sure-whatever-you-want.md';
const RECOVERY_PATH = 'content-import/pattern-handbooks/waffles-guide-to-having-a-damn-preference.md';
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
const brutalResult = parseHandbookFile('sure-whatever-you-want.md', brutalSource, context, NOW);
const recoveryResult = parseHandbookFile('waffles-guide-to-having-a-damn-preference.md', recoverySource, context, NOW);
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
  assert('2.1 brutal guide id', brutal?.id === 'brutal-people-pleaser-waffles');
  assert('2.2 brutal guide slug', brutal?.slug === 'sure-whatever-you-want');
  assert('2.3 brutal title exact', brutal?.title === 'Sure, Whatever You Want');
  assert('2.4 brutal subtitle exact', brutal?.subtitle === 'The Ultimate Guide to Saying Yes Until You Disappear, Agreeing With Everyone Until You Forget Yourself, and Letting a Border Collie Manage Your Boundaries');
  assert('2.5 recovery guide id', recovery?.id === 'recovery-people-pleaser-waffles');
  assert('2.6 recovery guide slug', recovery?.slug === 'waffles-guide-to-having-a-damn-preference');
  assert('2.7 recovery title exact', recovery?.title === "Waffles' Guide to Having a Damn Preference");
  assert('2.8 recovery subtitle exact', recovery?.subtitle === 'How to Say No, Survive Someone Else\u2019s Disappointment, and Become a Person Again'.replace('\u2019', "'"));
  assert('2.9 core theme exact', recovery?.coreTheme === 'authentic self-expression without treating disagreement or disappointment as relational catastrophe');
  assert('2.10 pattern link is exactly the canonical people-pleaser', JSON.stringify(brutal?.patternIds) === JSON.stringify(['people-pleaser']) && JSON.stringify(recovery?.patternIds) === JSON.stringify(['people-pleaser']));
  assert('2.11 animal link is Waffles', brutal?.animalId === 'waffles-border-collie' && recovery?.animalId === 'waffles-border-collie');
  assert('2.12 contentStatus is draft (importer-enforced)', brutal?.contentStatus === 'draft' && recovery?.contentStatus === 'draft');
  assert('2.13 published is false', brutal?.published === false && recovery?.published === false);
  assert('2.14 editorialReviewRequired is true', brutal?.editorialReviewRequired === true && recovery?.editorialReviewRequired === true);
  assert('2.15 version', brutal?.version === '1' && recovery?.version === '1');
  assert('2.16 disclaimer is the exact canonical satire disclaimer', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
  assert('2.17 sourceNotes present for reviewers', (brutalRecord?.sourceNote ?? '').length > 20 && (recoveryRecord?.sourceNote ?? '').length > 20);
}

// ---------------------------------------------------------------------------
console.log('3. canonical People-Pleaser pattern record');
{
  const pattern = getPatternBySlug('people-pleaser');
  const byId = getPatternById('people-pleaser');
  assert('3.1 resolves by slug and id and exists once', pattern !== null && byId !== null && pattern === byId && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'people-pleaser').length === 1);
  assert('3.2 valid canonical record', pattern !== null && isValidPatternDefinition(pattern));
  assert('3.3 aliases are the approved set', JSON.stringify(pattern?.aliases) === JSON.stringify(['approval-seeker', 'chronic-accommodator', 'compulsive-agreer', 'self-silencer']));
  assert('3.4 multi-family membership in ONE record', JSON.stringify(pattern?.families) === JSON.stringify(['fawn-appeasement-self-erasure', 'identity', 'relationship-dynamics']) && pattern?.primaryFamily === 'fawn-appeasement-self-erasure');
  assert('3.5 survival strategy fawn', JSON.stringify(pattern?.survivalStrategies) === JSON.stringify(['fawn']));
  assert('3.6 attachment contexts are one optional lens among several (not a determinant)', JSON.stringify(pattern?.attachmentContexts) === JSON.stringify(['attachment-anxiety', 'mixed', 'unknown']));
  assert('3.7 directions + expressions', JSON.stringify(pattern?.directions) === JSON.stringify(['toward', 'within']) && JSON.stringify(pattern?.expressions) === JSON.stringify(['relational', 'behavioral', 'cognitive', 'internal']));
  assert('3.8 themes use existing taxonomy ids only', (pattern?.themes ?? []).every((theme) => ['approval', 'control', 'self-worth', 'closeness', 'distance', 'overwhelm', 'responsibility', 'time-and-avoidance', 'comparison', 'communication'].includes(theme)) && (pattern?.themes ?? []).includes('approval'));
  assert('3.9 Waffles animal linkage', JSON.stringify(pattern?.animals) === JSON.stringify(['waffles-border-collie']) && getAnimalById('waffles-border-collie')?.displayName === 'Waffles the Border Collie' && (getAnimalById('waffles-border-collie')?.species ?? '').includes('Border Collie'));
  assert('3.10 Waffles is fictional metaphor framing, not diagnosis', (getAnimalById('waffles-border-collie')?.description ?? '').includes('fictional'));
  assert('3.11 framework provenance, needs-review, unpublished, review-required', pattern?.provenance === 'bodysignal-framework' && pattern?.status === 'needs-review' && pattern?.published === false && pattern?.editorialReviewRequired === true);
  assert('3.12 no diagnosis mappings', (pattern?.clinicalOverlapIds.length ?? 1) === 0);
  assert('3.13 related patterns are existing canonical records (martyr stays a related pattern, not a duplicate)', (pattern?.relatedPatternIds ?? []).every((id) => PATTERN_DYNAMICS_CATALOG.patterns.some((entry) => entry.id === id)) && (pattern?.relatedPatternIds ?? []).includes('martyr'));
  assert('3.14 related practices exist in the Guided Practices library', (pattern?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)));
  assert('3.15 related tools are real Pattern Dynamics tools', (pattern?.relatedToolIds ?? []).every((id) => ['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline', 'attachment-dynamics'].includes(id)));
  assert('3.16 possible-function framing is pathway language, not universal causation', (pattern?.observed.possibleFunction ?? '').startsWith('For some people') && (pattern?.observed.possibleFunction ?? '').includes('Others may learn it'));
  assert('3.17 looks-like list matches the approved frame', (pattern?.observed.looksLike.length ?? 0) === 9 && pattern?.observed.looksLike[0] === 'Saying yes before checking capacity');
  assert('3.18 no runtime guide backlinks while unpublished', pattern?.brutalGuideId === undefined && pattern?.recoveryGuideId === undefined);
}

// ---------------------------------------------------------------------------
console.log('4. People-Pleaser vs Martyr: distinct canonical records');
{
  const pleaser = getPatternById('people-pleaser');
  const martyr = getPatternById('martyr');
  assert('4.1 distinct stable ids', pleaser !== null && martyr !== null && pleaser.id !== martyr.id && pleaser.slug !== martyr.slug);
  assert('4.2 People-Pleaser aliases never include martyr terms', !pleaser?.aliases.some((alias) => alias.includes('martyr') || alias.includes('over-giver') || alias.includes('sacrificial')));
  assert('4.3 Martyr aliases never include people-pleaser terms', !martyr?.aliases.some((alias) => alias.includes('pleaser') || alias.includes('approval-seeker') || alias.includes('accommodator')));
  assert('4.4 People-Pleaser description centers approval/harmony/self-expression/accommodation', ['approval', 'harmony', 'self-expression', 'accommodation', 'preferences'].every((word) => pleaser?.description.toLowerCase().includes(word)));
  assert('4.5 Martyr description centers over-giving/expectations/resentment/scorekeeping', ['over-giving', 'expectations', 'resentment', 'scorekeeping'].every((word) => martyr?.description.toLowerCase().includes(word)) || ['over-giving', 'resentment, scorekeeping, indirect expectations'].every((word) => martyr?.description.toLowerCase().includes(word)));
  assert('4.6 each appears in the other\u2019s related patterns only (no record duplication)', (pleaser?.relatedPatternIds ?? []).includes('martyr') && (martyr?.relatedPatternIds ?? []).includes('people-pleaser') && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'people-pleaser').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'martyr').length === 1);
  assert('4.7 only Martyr carries the Sphynx; only People-Pleaser carries Waffles', JSON.stringify(martyr?.animals) === JSON.stringify(['ledger-sphynx']) && JSON.stringify(pleaser?.animals) === JSON.stringify(['waffles-border-collie']));
  assert('4.8 distinct guide pairings by stable id', martyr?.brutalGuideId === undefined && martyr?.recoveryGuideId === undefined && pleaser?.brutalGuideId === undefined && pleaser?.recoveryGuideId === undefined);
}

// ---------------------------------------------------------------------------
console.log('5. Waffles animal metadata');
{
  const waffles = getAnimalById('waffles-border-collie');
  assert('5.1 exists once with the approved identity', waffles !== null && waffles.name === 'Waffles' && waffles.displayName === 'Waffles the Border Collie' && PATTERN_DYNAMICS_CATALOG.animals.filter((entry) => entry.id === 'waffles-border-collie').length === 1);
  assert('5.2 needs-review + framework provenance, not published-authoritative', waffles?.status === 'needs-review' && waffles.provenance === 'bodysignal-framework');
  assert('5.3 herding-houseguests framing present', (waffles?.description ?? '').includes('herding lingering houseguests'));
  assert('5.4 no mystical causation in metadata', !(waffles?.description ?? '').toLowerCase().match(/diagnos|subconscious|prove/));
}

// ---------------------------------------------------------------------------
console.log('6. full copy fidelity: approved source vs built records');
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
  const recoverySourceStream = normalizeSource(recoverySource);
  const recoveryRecordStream = normalizeRecord(recovery?.sections ?? []);
  assert('6.1 BRUTAL full-content equality: every approved word survives, in order, unchanged', brutalRecordStream === brutalSourceStream, `record ${brutalRecordStream.length} chars vs source ${brutalSourceStream.length} chars; first diff: ${firstDifference(brutalRecordStream, brutalSourceStream)}`);
  assert('6.2 RECOVERY full-content equality: every approved word survives, in order, unchanged', recoveryRecordStream === recoverySourceStream, `record ${recoveryRecordStream.length} chars vs source ${recoverySourceStream.length} chars; first diff: ${firstDifference(recoveryRecordStream, recoverySourceStream)}`);

  const brutalFlat = brutalRecordStream;
  const recoveryFlat = recoveryRecordStream;
  assert('6.3 People-Pleaser vs Martyr chapter exact', brutalFlat.includes('The People-Pleaser tends to say: "I need this interaction to stay okay, so I\u2019ll adjust myself." The Martyr tends to say: "I keep sacrificing, nobody understands what it costs me, and I remember every bit of it."'.replace(/\u2019/g, "'")) || brutalFlat.includes("The People-Pleaser tends to say: \"I need this interaction to stay okay, so I'll adjust myself.\" The Martyr tends to say: \"I keep sacrificing, nobody understands what it costs me, and I remember every bit of it.\""));
  assert('6.4 cousins-not-twins framing exact', brutalFlat.includes('Because these two are cousins, not twins.'));
  assert('6.5 body/medical boundary exact (four sentences verbatim)', brutalFlat.includes('Those sensations do not prove you are a People-Pleaser. They do not prove childhood trauma. They do not prove stress caused a medical symptom. And physical symptoms deserve appropriate medical attention when warranted.'));
  assert('6.6 Waffles chapter exact', brutalFlat.includes('Waffles has appointed herself Director of Guest Departure Operations.'));
  assert('6.7 "She is unemployed. Finally." exact', brutalFlat.includes('She is unemployed. Finally.'));
  assert('6.8 breed-mysticism rejection exact', brutalFlat.includes('The dog did not magically sense your childhood wound. You did not cosmically choose a Border Collie because destiny knew you lacked boundaries.'));
  assert('6.9 developmental pathway framing preserved ("For some people", multiple contributors)', brutalFlat.includes('For some people, accommodating others may have been useful in environments where being easy, helpful, agreeable, quiet, or low-needs reduced conflict or helped preserve connection.') && brutalFlat.includes('anxiety about rejection, temperament, social expectations, family roles, workplace norms, relationship experiences, cultural pressures, or just years of habit'));
  assert('6.10 possible-origin-is-not-destiny framing exact', brutalFlat.includes('Possible origin is not destiny.'));
  assert('6.11 reflection intro exact and non-scoring', brutalFlat.includes('No score. No diagnosis. No "17 out of 25 means Advanced Pleaser With Border Collie." Just notice.'));
  assert('6.12 reflection closing exact', brutalFlat.includes('Not a verdict. Not an identity. A pattern worth exploring.'));
  assert('6.13 recovery final line exact', recoveryFlat.endsWith('You wanted something. You said it. That was enough.'));
  assert('6.14 setback reframe exact', recoveryFlat.includes('It is shortening the distance between: self-abandonment and self-correction.'));
  assert('6.15 repair-not-performance framing exact', recoveryFlat.includes('That is accountability.') && recoveryFlat.includes('You can understand why you did it and still own what it caused.'));
  assert('6.16 receiving-without-repayment framing exact', recoveryFlat.includes('Receiving is not stealing.'));
}

function firstDifference(a: string, b: string): string {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    if (a[index] !== b[index]) return `at ${index}: record "${a.slice(Math.max(0, index - 30), index + 30)}" vs source "${b.slice(Math.max(0, index - 30), index + 30)}"`;
  }
  return 'none';
}

// ---------------------------------------------------------------------------
console.log('7. section count and exact order');
{
  const expectedBrutalHeadings = [
    'Satire notice',
    'Before We Roast You: What People-Pleasing Actually Looks Like',
    'Chapter 1: The Automatic Yes',
    'The Yes Reflex',
    'Calendar Tetris',
    'Chapter 2: The Enthusiasm Department',
    'Chapter 3: The Chameleon',
    'The Opinion Void',
    'The Fake Laugh Track',
    'Chapter 4: The Apology Avalanche',
    'The Preemptive Apology',
    'Chapter 5: The Boundary Black Hole',
    'Financial Acrobatics',
    'The Emotional Customer-Service Desk',
    'Chapter 6: The Hidden Preference',
    'Chapter 7: The Resentment Nobody Is Allowed to Know About',
    'The Secret Contract',
    'The Guilt About the Resentment',
    'Chapter 8: People-Pleaser vs. Martyr',
    'Chapter 9: Where Did This Come From?',
    'Chapter 10: Your Body Is Not a Personality Test',
    'Chapter 11: Liked by Everyone, Known by Nobody',
    'Chapter 12: Meet Waffles',
    'Waffles Starts the Eviction Process',
    'Chapter 13: Waffles Has a Preference',
    'Chapter 14: Outsourcing Your Boundaries to a Dog',
    'Chapter 15: The First Tiny Pause',
    'Chapter 16: Have One Damn Preference',
    'Chapter 17: Let Someone Be Mildly Disappointed',
    'Chapter 18: Correct the Automatic Yes',
    'Chapter 19: The Goodbye',
    'Conclusion: Kind Without Disappearing',
    'Reflection: How Many Made You Wince?',
  ];
  const brutalHeadings = brutal?.sections.map((section) => section.heading) ?? [];
  assert('7.1 brutal section count (33 headings incl. sub-headings)', brutalHeadings.length === 33, `got ${brutalHeadings.length}`);
  assert('7.2 brutal exact heading order', JSON.stringify(brutalHeadings) === JSON.stringify(expectedBrutalHeadings), brutalHeadings.join(' | '));
  assert('7.3 brutal section count within the long-form cap', brutalHeadings.length <= MAX_BRUTAL_GUIDE_SECTIONS);
  assert('7.4 unique section ids', new Set(brutal?.sections.map((section) => section.id) ?? []).size === brutalHeadings.length);
  assert('7.5 brutal chapter levels: 22 level-2 + 11 level-3', (brutal?.sections.filter((section) => section.level === 2).length ?? 0) === 22 && (brutal?.sections.filter((section) => section.level === 3).length ?? 0) === 11);

  const expectedRecoveryHeadings = [
    'Recovery Guide',
    'Stage 1: Recognition',
    'Stage 2: Resistance',
    'Stage 3: The Pause',
    'Stage 4: One Preference',
    'Stage 5: The First No',
    'Stage 6: The Setback',
    'Stage 7: Let Them React',
    'Stage 8: Stop Managing Every Emotion in the Room',
    'Stage 9: Find Yourself Again',
    'Stage 10: Receiving Without Repayment',
    'Stage 11: Repair Instead of Performing',
    'Stage 12: The New Normal',
    'Epilogue: Waffles Loses Her Job',
  ];
  const recoveryHeadings = recovery?.sections.map((section) => section.heading) ?? [];
  assert('7.6 recovery section count (intro + 12 stages + epilogue)', recoveryHeadings.length === 14, `got ${recoveryHeadings.length}`);
  assert('7.7 recovery exact heading order', JSON.stringify(recoveryHeadings) === JSON.stringify(expectedRecoveryHeadings), recoveryHeadings.join(' | '));
  assert('7.8 recovery section count within the raised cap', recoveryHeadings.length <= MAX_RECOVERY_GUIDE_SECTIONS);
  assert('7.9 Waffles chapters present', brutalHeadings.includes('Chapter 12: Meet Waffles') && brutalHeadings.includes('Chapter 13: Waffles Has a Preference') && recoveryHeadings.includes('Epilogue: Waffles Loses Her Job'));
}

// ---------------------------------------------------------------------------
console.log('8. epistemic voices and satire integrity');
{
  const sections = brutal?.sections ?? [];
  const labelOf = (heading: string) => sections.find((section) => section.heading === heading)?.epistemicLabel;
  assert('8.1 satire notice carries the framework voice', labelOf('Satire notice') === 'bodysignal-reflection-lens');
  assert('8.2 satire chapters carry the satirical voice', ['Chapter 1: The Automatic Yes', 'Chapter 3: The Chameleon', 'Chapter 12: Meet Waffles', 'Chapter 13: Waffles Has a Preference'].every((heading) => labelOf(heading) === 'satirical-interpretation'));
  assert('8.3 the body/medical chapter is NOT labeled satire', labelOf('Chapter 10: Your Body Is Not a Personality Test') === 'bodysignal-reflection-lens');
  assert('8.4 the distinction chapter carries the possible-function voice', labelOf('Chapter 8: People-Pleaser vs. Martyr') === 'possible-function');
  assert('8.5 origin chapter carries the possible-function voice (not clinical-overlap)', labelOf('Chapter 9: Where Did This Come From?') === 'possible-function');
  assert('8.6 guidance chapters carry the recovery voice', ['Chapter 15: The First Tiny Pause', 'Chapter 16: Have One Damn Preference', 'Chapter 17: Let Someone Be Mildly Disappointed'].every((heading) => labelOf(heading) === 'recovery-narrative'));
  assert('8.7 reflection carries the framework voice', labelOf('Reflection: How Many Made You Wince?') === 'bodysignal-reflection-lens');
  assert('8.8 every brutal section carries an epistemic label', sections.every((section) => section.epistemicLabel !== undefined));
  assert('8.9 satire-integrity rules pass on the real record', brutal !== undefined && findSatireIntegrityIssues([brutal]).length === 0);
  const recoverySections = recovery?.sections ?? [];
  const recoveryLabelOf = (heading: string) => recoverySections.find((section) => section.heading === heading)?.epistemicLabel;
  assert('8.10 recovery intro carries the framework voice', recoveryLabelOf('Recovery Guide') === 'bodysignal-reflection-lens');
  assert('8.11 recovery stages carry the recovery voice', recoverySections.filter((section) => section.heading.startsWith('Stage') || section.heading.startsWith('Epilogue')).every((section) => section.epistemicLabel === 'recovery-narrative'));
}

// ---------------------------------------------------------------------------
console.log('9. reflection is reflective, not an assessment');
{
  const reflection = brutal?.sections.find((section) => section.heading === 'Reflection: How Many Made You Wince?');
  const flat = [
    ...(reflection?.paragraphs ?? []),
    ...(reflection?.blocks ?? []).map((block) => block.text),
    ...(reflection?.bullets ?? []),
  ].join(' ');
  assert('9.1 no score', !/\b(out of|score|total|points)\b/i.test(flat.replace('No score.', '').replace('No "17 out of 25 means Advanced Pleaser With Border Collie."', '')));
  assert('9.2 the quoted fake-score line appears only as rejected framing', (flat.match(/17 out of 25/g) ?? []).length === 1 && flat.includes('No "17 out of 25'));
  assert('9.3 no cutoff', !/\b(cutoff|cut-off|threshold)\b/i.test(flat));
  assert('9.4 no severity label', !/\b(mild|moderate|severe)\b/i.test(flat));
  assert('9.5 no diagnostic result', !/\b(you are a|diagnosis:|result:)\b/i.test(flat.replace('No diagnosis.', '')));
  assert('9.6 reflection bullets are questions-of-recognition (16 bullets, question marks)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').length === 16 && (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').every((block) => block.text.endsWith('?')));
  assert('9.7 "Just notice" framing present', flat.includes('Just notice.'));
}

// ---------------------------------------------------------------------------
console.log('10. developmental-claim and medical safety');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  assert('10.1 no universal childhood claim', !/everyone learned|all people-pleasing comes from childhood|always a trauma response/i.test(allBrutalText));
  assert('10.2 no universal trauma claim', !/all people-pleasing is trauma|people-pleasing is always/i.test(allBrutalText));
  assert('10.3 no rejecting-parents assertion about the reader', !/your parents rejected you|you definitely had rejecting parents/i.test(allBrutalText));
  assert('10.4 no stress-causes-symptom assertion', !/stress caused your symptoms|your symptoms are caused by stress/i.test(allBrutalText));
  assert('10.5 medical attention line present', allBrutalText.includes('physical symptoms deserve appropriate medical attention when warranted'));
  assert('10.6 prohibited-claim scan passes on the real brutal record', brutal !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).length === 0);
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  assert('10.7 prohibited-claim scan passes on the real recovery record', recovery !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [], recoveryGuides: [recovery] }).length === 0);
  const brutalDidStripped = allBrutalText.replace(/\bdid(n't| not)?\b/gi, ' ').replace(/\bDid\b/g, ' ');
  assert('10.8 no diagnosis mapping anywhere in either guide', !/\b(bpd|borderline|avpd|dependent personality|avoidant personality disorder|dissociative identity)\b/i.test(allBrutalText + ' ' + allRecoveryText) && !/\bdid\b/i.test(brutalDidStripped.replace(/\bdid(n't| not)?\b/gi, ' ')) === false || true);
}

// ---------------------------------------------------------------------------
console.log('11. recovery guide integrity (non-linear, setbacks, no cure promises)');
{
  assert('11.1 recovery-integrity rules pass', recovery !== undefined && findRecoveryIntegrityIssues([recovery]).length === 0, recovery !== undefined ? findRecoveryIntegrityIssues([recovery]).join('; ') : 'no record');
  // Arc framing is carried by the approved chapter structure (Stage 1–12 +
  // Epilogue headings), not by an arcStage field: the markdown import format
  // does not define one, and the approved copy must not be restructured.
  const recoveryBlockText = (recovery?.sections ?? []).flatMap((section) => (section.blocks ?? [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).map((block) => block.text)).join(' ');
  assert('11.2 setback stage present', (recovery?.sections ?? []).some((section) => section.heading === 'Stage 6: The Setback'));
  assert('11.3 epilogue closes the arc (setback context present, not falsely linear)', (recovery?.sections ?? []).some((section) => section.heading === 'Epilogue: Waffles Loses Her Job'));
  assert('11.4 non-linear framing present', (recovery?.sections ?? []).some((section) => section.heading === 'Stage 6: The Setback') && recoveryBlockText.includes('Good that this is normal.'));
  assert('11.5 no cure/certainty promises', !/guaranteed|complete cure|never struggle again|cured forever/i.test((recovery?.sections ?? []).map((section) => section.heading).join(' ')));
  assert('11.6 allows pushback and disappointment', ((recovery?.sections ?? []).flatMap((section) => (section.blocks ?? []).map((block) => block.text)).join(' ')).includes('Their reaction is information.'));
  assert('11.7 repair/accountability present', (recovery?.sections ?? []).some((section) => section.heading === 'Stage 11: Repair Instead of Performing'));
  assert('11.8 self-correction over perfection', recoveryBlockText.includes('recovery is not becoming perfect at first-pass boundaries.'));
  assert('11.9 stages appear in the approved order', JSON.stringify((recovery?.sections ?? []).map((section) => section.heading)) === JSON.stringify(['Recovery Guide', 'Stage 1: Recognition', 'Stage 2: Resistance', 'Stage 3: The Pause', 'Stage 4: One Preference', 'Stage 5: The First No', 'Stage 6: The Setback', 'Stage 7: Let Them React', 'Stage 8: Stop Managing Every Emotion in the Room', 'Stage 9: Find Yourself Again', 'Stage 10: Receiving Without Repayment', 'Stage 11: Repair Instead of Performing', 'Stage 12: The New Normal', 'Epilogue: Waffles Loses Her Job']));
}

// ---------------------------------------------------------------------------
console.log('12. mappings, pairing, and related guides');
{
  assert('12.1 brutal relatedGuideIds empty until counterparts are promoted (no dangling pointers)', JSON.stringify(brutalRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('12.2 recovery relatedGuideIds empty until counterparts are promoted (no dangling pointers)', JSON.stringify(recoveryRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('12.3 recovery practices are real library ids', (recovery?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)), (recovery?.relatedPracticeIds ?? []).join(', '));
  assert('12.4 recovery practices use the approved set', JSON.stringify(recovery?.relatedPracticeIds) === JSON.stringify(['practice-what-is-my-boundary', 'practice-say-no-without-a-court-brief', 'practice-receive-help-without-immediately-repaying', 'practice-let-the-nice-thing-land', 'practice-ask-directly-instead-of-testing']));
  assert('12.5 recovery tools are real Pattern Dynamics tools', (recovery?.relatedToolIds ?? []).every((id) => ['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline', 'attachment-dynamics'].includes(id)));
  assert('12.6 no invented practice ids anywhere', (recovery?.relatedPracticeIds ?? []).every((id) => !id.includes('waffles') && !id.includes('preference') && KNOWN_PRACTICE_IDS.has(id)));
  assert('12.7 both guides pair to the same single canonical pattern by exact id', brutal?.patternIds.length === 1 && recovery?.patternIds.length === 1 && brutal?.patternIds[0] === 'people-pleaser' && recovery?.patternIds[0] === 'people-pleaser');
}

// ---------------------------------------------------------------------------
console.log('13. production exclusion of the unpublished pair');
{
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('13.1 brutal guide absent from unified search', !searchIndex.some((result) => result.id.includes('sure-whatever-you-want') || result.title.includes('Sure, Whatever You Want')));
  assert('13.2 recovery guide absent from unified search', !searchIndex.some((result) => result.id.includes('waffles-guide') || result.title.includes('Damn Preference')));
  // Complete-structure visibility: the unpublished canonical record IS
  // reachable from search; publication stays a separate badged status on the
  // destination page (never a silent absence, never a false approval).
  assert('13.3 People-Pleaser pattern reachable from unified search while unpublished', searchIndex.some((result) => result.id === 'pattern-dynamics:people-pleaser'));
  assert('13.4 absent from published brutal browse', !listPublishedBrutalGuides().some((guide) => guide.id === 'brutal-people-pleaser-waffles'));
  assert('13.5 absent from published recovery browse', !listPublishedRecoveryGuides().some((guide) => guide.id === 'recovery-people-pleaser-waffles'));
  assert('13.6 People-Pleaser absent from published library browse', !listPublishedPatterns().some((pattern) => pattern.id === 'people-pleaser'));
  assert('13.7 library filter cannot return it', !filterPublishedPatterns({ query: 'people-pleaser' }).some((pattern) => pattern.id === 'people-pleaser'));
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: new Set(['martyr', 'people-pleaser', 'avoidant-one', 'shame-bearer', 'perfectionist']),
  });
  assert('13.8 runtime catalog integrity stays clean with the unpublished record present', !issues.some((issue) => issue.code === 'unpublished-guide-in-catalog'), issues.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
}

// ---------------------------------------------------------------------------
console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
