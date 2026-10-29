/**
 * Genre 1 FINAL batch handbook import tests (closeout §6–§44 of the task).
 *
 * Covers the last FOUR pairs / EIGHT guides that complete Genre 1
 * (Distance / Withdrawal) editorially:
 *   Deflector        → the-deflector                (Every Question Except the One Asked / Answer, Decline, or Name What You Don’t Know)
 *   Commitment-Phobe → commitment-phobe             (The Next Clearing / Choose It, Negotiate It, or End It)
 *   Chronic Escapist → the-chronic-escapist         (How to Leave Every Room You’re Standing In / Finish the Decision Before You Change the Scenery)
 *   Pendulum         → the-avoidant-anxious-pendulum(Forever Until the Flicker / Stop Promising From the Top of the Swing)
 *
 * Commitment-Phobe special authorization (task §6): the planned raw #28
 * concept was promoted to a real canonical using the editorial package as
 * the approved source; families reconciled to repository taxonomy. This
 * test pins that promotion (canonical count, publication state, family
 * mapping, no invented second record).
 *
 * Plus Genre 1 closeout (task §34): all TWELVE intended patterns must have a
 * resolved canonical and a complete ledger pair (satirical + recovery).
 *
 * Node-side only (tsx). No writes anywhere; no publication actions.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternById } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger, editorialStageOf, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { buildHandbookBoard, validateHandbookPair, type BoardGuideInput } from '../content-import/pattern-library/handbookProductionBoard';
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';

interface PairSpec {
  name: string;
  canonicalId: string;
  satirical: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string };
  recovery: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string; coreTheme: string };
  satiricalAnchors: string[];
  recoveryAnchors: string[];
  /** The canonical-center phrase that must be present verbatim in the description. */
  centerPhrase: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom: string[];
}

const SPECS: PairSpec[] = [
  {
    name: 'Deflector',
    canonicalId: 'the-deflector',
    satirical: {
      id: 'brutal-deflector-every-question',
      file: 'every-question-except-the-one-asked.md',
      slug: 'every-question-except-the-one-asked',
      title: 'Every Question Except the One Asked',
      subtitle: 'How to Turn a One-Sentence Question Into a Weather Event',
      animalId: 'cutt-cuttlefish',
      sha256: 'f967a16d993a1742a760736b5dd42a04df3a931cf85ec5dc306efce73f98c9a7',
    },
    recovery: {
      id: 'recovery-deflector-answer-decline',
      file: 'answer-decline-or-name-what-you-dont-know.md',
      slug: 'answer-decline-or-name-what-you-dont-know',
      title: 'Answer, Decline, or Name What You Don’t Know',
      subtitle: 'Stop Making the Conversation Work Around the Missing Response',
      animalId: 'cutt-cuttlefish',
      sha256: '65f02efa8579f5f7b03abd1e64401027db0d5564fdbc6c892f0b9b7478b560c9',
      coreTheme: 'Relevant responses, honest limits, clear uncertainty, and accountable repair',
    },
    satiricalAnchors: [
      'Every Question Except the One Asked',
      'You have created weather inside it.',
      'A beautifully accurate tangent is still a tangent.',
      'The answer has left by a side door.',
      'Time can supply information. It cannot make a commitment on your behalf.',
      'changing the weather has not paid the bill.',
    ],
    recoveryAnchors: [
      'Answer, Decline, or Name What You Don’t Know',
      'More Words Are Not Necessarily More Accountability',
      'Put Context Beside the Answer',
      'Stop Hiding Agency in the Grammar',
      'Return With an Answer, Not Just a Bright Entrance',
      'Clear the Water Enough for This Decision',
    ],
    centerPhrase: 'recurring pattern of redirecting a relevant question, concern, or accountability discussion',
    distinguishesFrom: ['Stonewaller', 'Conflict-Avoidant', 'Undersharer', 'Chronic Withholder', 'Commitment-Phobe', 'Honest uncertainty'],
  },
  {
    name: 'Commitment-Phobe',
    canonicalId: 'commitment-phobe',
    satirical: {
      id: 'brutal-commitment-phobe-next-clearing',
      file: 'the-next-clearing.md',
      slug: 'the-next-clearing',
      title: 'The Next Clearing',
      subtitle: 'How to Promise a Future and Keep Relocating Before It Arrives',
      animalId: 'gazelle-gazelle',
      sha256: 'd83ca2bd4cdcfb9f09f2eaa7e35c05be546a8891bc9d00b66b8a2f17e14f07e2',
    },
    recovery: {
      id: 'recovery-commitment-phobe-choose-negotiate-or-end',
      file: 'choose-it-negotiate-it-or-end-it.md',
      slug: 'choose-it-negotiate-it-or-end-it',
      title: 'Choose It, Negotiate It, or End It',
      subtitle: 'Stop Selling a Future You Have Not Agreed to Live',
      animalId: 'gazelle-gazelle',
      sha256: '25af9261496e98f86b970a240e1b1343544955db5313575ba50b9c09cabfbf29',
      coreTheme: 'Deliberate commitments, accurate uncertainty, realistic follow-through, and accountable endings',
    },
    satiricalAnchors: [
      'The Next Clearing',
      'the future develops a calendar',
      'The clearing acquires terms and conditions.',
      'You have turned leaving into an escape room for the person left behind.',
      'A warning is not advance permission for misleading conduct.',
      'The next clearing is not a decision.',
    ],
    recoveryAnchors: [
      'Choose It, Negotiate It, or End It',
      'Stop Selling a Future You Have Not Agreed to Live',
      'Separate uncertainty from evasion',
      'Your warning label is not an exemption',
      'Drop the noble-performance bullshit',
      'The Choice Is the Work',
    ],
    centerPhrase: 'recurring pattern of evading, abruptly abandoning, or indefinitely suspending sustained mutual agreements',
    distinguishesFrom: ['Avoider', 'Conflict-Avoidant', 'Deflector', 'Undersharer', 'Perfectionist', 'Protective exit'],
  },
  {
    name: 'Chronic Escapist',
    canonicalId: 'the-chronic-escapist',
    satirical: {
      id: 'brutal-chronic-escapist-leave-every-room',
      file: 'how-to-leave-every-room-youre-standing-in.md',
      slug: 'how-to-leave-every-room-youre-standing-in',
      title: 'How to Leave Every Room You’re Standing In',
      subtitle: 'A Masterclass in Starting Fresh Before Dealing With What You Left',
      animalId: 'scuttle-crab',
      sha256: 'cf788a63056ece2c0da703c3c16b060ef6770bc8240e51596492db95f9ae9407',
    },
    recovery: {
      id: 'recovery-chronic-escapist-finish-the-decision',
      file: 'finish-the-decision-before-you-change-the-scenery.md',
      slug: 'finish-the-decision-before-you-change-the-scenery',
      title: 'Finish the Decision Before You Change the Scenery',
      subtitle: 'Stop Calling Every Sideways Exit Growth',
      animalId: 'scuttle-crab',
      sha256: 'a583c935c4e978567f8289d0c565821e3f3fd54e80ba18b6a360fb5cdb798b9f',
      coreTheme: 'Deliberate change, bounded alternatives, realistic obligations, and accountable transitions',
    },
    satiricalAnchors: [
      'How to Leave Every Room You’re Standing In',
      'You Are Already in Another Tab',
      'The old matter waits in the background while you glow in the foreground.',
      'Intent is not a forwarding address.',
      'The pattern does not need a visa.',
      'treadmill on a boat',
    ],
    recoveryAnchors: [
      'Finish the Decision Before You Change the Scenery',
      'Stop Calling Every Sideways Exit Growth',
      'The New Thing Does Not Settle the Old Thing',
      'Stop Dressing an Avoided Decision in a Growth Speech',
      'The opposite of chronic escapism is not grimly finishing everything you ever started.',
      'Movement Can Follow the Decision',
    ],
    centerPhrase: 'recurring pattern of shifting attention or involvement into absorbing alternatives',
    distinguishesFrom: ['Withdrawn One', 'Avoider', 'Commitment-Phobe', 'Deflector', 'Procrastination', 'Protective exit'],
  },
  {
    name: 'Pendulum',
    canonicalId: 'the-avoidant-anxious-pendulum',
    satirical: {
      id: 'brutal-pendulum-forever-until-the-flicker',
      file: 'forever-until-the-flicker.md',
      slug: 'forever-until-the-flicker',
      title: 'Forever Until the Flicker',
      subtitle: 'How to Make Both Ends of the Swing Sound Like Your Final Decision',
      animalId: 'hummer-hummingbird',
      sha256: 'c03fa3d67db7e0b5ee0a220a54291af5edee68def474cb3c51aa7c2e67f9f0c5',
    },
    recovery: {
      id: 'recovery-pendulum-stop-promising-from-the-top',
      file: 'stop-promising-from-the-top-of-the-swing.md',
      slug: 'stop-promising-from-the-top-of-the-swing',
      title: 'Stop Promising From the Top of the Swing',
      subtitle: 'Make Your Choices More Reliable Than the Mood That Announced Them',
      animalId: 'hummer-hummingbird',
      sha256: 'd90a5d2e086b05fc2c029a682d9f4a2667818f8351ce26a105a5301bd980ce29',
      coreTheme: 'Deliberate pacing, clear changes, consent to reconnection, and accountable participation',
    },
    satiricalAnchors: [
      'Forever Until the Flicker',
      'The Feeling Has a Microphone',
      'Monday’s certainty has no idea what Thursday’s certainty has booked.',
      'The feeling deserves attention. It does not arrive with a notarized explanation.',
      'The middle is not the absence of love.',
      'The next choice does not need to be forever.',
    ],
    recoveryAnchors: [
      'Stop Promising From the Top of the Swing',
      'Sincerity Does Not Make Every Promise Sustainable',
      'Stop using forever as emphasis',
      'Give the limit its actual size',
      'That is bullshit with a romantic soundtrack.',
      'Find Out What the Middle Actually Requires',
    ],
    centerPhrase: 'recurring pattern of intensified pursuit of closeness followed by substantial distancing and renewed pursuit',
    distinguishesFrom: ['Avoider', 'Anxious Clinger', 'Commitment-Phobe', 'Deflector', 'Chronic Escapist', 'attachment'],
  },
];

// ---------------------------------------------------------------------------
// Load truth
// ---------------------------------------------------------------------------

const importContext: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const ledgerResult = parseEditorialStatusLedger(readFileSync(EDITORIAL_STATUS_FILE, 'utf8'));
if (ledgerResult.status !== 'ok') {
  console.error('FATAL: editorial ledger failed to parse:', ledgerResult.errors);
  process.exit(1);
}
const ledger = ledgerResult.ledger;

interface LoadedGuide {
  spec: PairSpec;
  kind: 'satirical' | 'recovery';
  raw: string;
  sha256: string;
  bodyHash: string;
  parsed: ParsedHandbookRecord;
}

const loadedGuides: LoadedGuide[] = [];
for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    const path = `${HANDBOOK_DIR}/${guideSpec.file}`;
    assert(existsSync(path), `${guideSpec.file}: source file exists at exact path`);
    const raw = readFileSync(path, 'utf8');
    const sha256 = createHash('sha256').update(raw, 'utf8').digest('hex');
    const kind = guideSpec === spec.satirical ? 'satirical' : 'recovery';
    const result = parseHandbookFile(guideSpec.file, raw, importContext);
    assert(result.status === 'valid' && result.record, `${guideSpec.file}: parses valid (${result.status === 'valid' ? '' : result.errors.map((e) => e.code).join('; ')})`);
    if (result.status !== 'valid' || !result.record) continue;
    loadedGuides.push({ spec, kind, raw, sha256, bodyHash: normalizedBodyHash(raw), parsed: result.record });
  }
}

// ---------------------------------------------------------------------------
// §5–§7: canonical resolution, no duplicates; §6/§12 Commitment-Phobe promotion
// ---------------------------------------------------------------------------

console.log('--- Canonical resolution (§5–§12) ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
  // §12: no duplicate canonical for package-proposed alternative ids
  const proposedIds = ['deflector', 'commitment-phobe-x', 'the-commitment-phobe', 'chronic-escapist', 'pendulum'].filter((id) => id !== spec.canonicalId);
  assert(proposedIds.every((id) => !getPatternById(id)), `${spec.name}: no duplicate canonical created for package-proposed ids`);
}

{
  // Commitment-Phobe canonical promotion specifics (§6, §12–§17)
  const pattern = getPatternById('commitment-phobe')!;
  assert(pattern.published === false, 'commitment-phobe: promoted canonical remains unpublished');
  assert(pattern.status === 'draft', 'commitment-phobe: draft canonical status');
  assert(pattern.sourceMaterialStatus === 'written-redo', 'commitment-phobe: raw #28 source material status carried');
  assert(pattern.families.includes('flight-escape-avoidance') && pattern.families.includes('relationship-dynamics'), 'commitment-phobe: family ids reconciled to repository taxonomy (Flight source + relational strategies)');
  assert(pattern.animals.length === 0, 'commitment-phobe: no canonical animal registered (raw #28 source animal not force-added; Gazelle lives at guide level)');
  assert(pattern.clinicalOverlapIds.length === 0, 'commitment-phobe: clinicalOverlapIds still [] (title is editorial language, not a phobia diagnosis)');
  assert(!pattern.description.toLowerCase().includes('phobia'), 'commitment-phobe: center definition does not define a phobia');
  assert(pattern.notAutomatically!.some((line) => line.includes('phobia')), 'commitment-phobe: explicit notAutomatically line separates the editorial title from clinical phobia');
  // raw #28 remains in the inventory as a documented planned/legacy row (no registry mutation)
  const inventory = readFileSync('content-import/pattern-library/raw-pattern-inventory.ts', 'utf8');
  assert(inventory.includes("sourceOrdinal: 28, rawName: 'The Commitment-Phobe'"), 'raw #28 inventory row unchanged (source provenance preserved)');
}

// ---------------------------------------------------------------------------
// §14/§37: fidelity — titles, subtitles, anchors, hashes, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity (§19, §37–§41) ---\n');

function packageBody(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

const PKG_PATHS: Record<string, string> = {
  Deflector: '/home/ni/Downloads/BodySignal_Deflector_Editorial_Package.md',
  'Commitment-Phobe': '/home/ni/Downloads/BodySignal_Commitment_Phobe_Editorial_Package.md',
  'Chronic Escapist': '/home/ni/Downloads/BodySignal_Chronic_Escapist_Editorial_Package.md',
  Pendulum: '/home/ni/Downloads/BodySignal_Pendulum_Editorial_Package.md',
};

function normalizePackageBody(body: string): string {
  return body
    .split('\n')
    .filter((line) => !/^#\s+/.test(line.trim()))
    .map((line) => line.replace(/\s*\[epistemic:[a-z0-9-]+\]\s*$/i, ''))
    .join('\n');
}

function flattenRecord(record: ParsedHandbookRecord): string {
  const lines: string[] = [];
  for (const section of record.guide.sections) {
    lines.push(`${'#'.repeat(section.level)} ${section.heading}`);
    for (const block of section.blocks) {
      if (block.kind === 'bullet') lines.push(`- ${block.text}`);
      else lines.push(block.text);
    }
  }
  return lines.join('\n');
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

for (const guide of loadedGuides) {
  const g = guide.parsed.guide;
  const guideSpec = guide.kind === 'satirical' ? guide.spec.satirical : guide.spec.recovery;
  assert(g.id === guideSpec.id, `${guideSpec.file}: guide id ${g.id}`);
  assert(g.slug === guideSpec.slug, `${guideSpec.file}: slug ${g.slug}`);
  assert(g.title === guideSpec.title, `${guideSpec.file}: title '${g.title}'`);
  assert(g.subtitle === guideSpec.subtitle, `${guideSpec.file}: subtitle`);
  assert(g.patternIds.length === 1 && g.patternIds[0] === guide.spec.canonicalId, `${guideSpec.file}: targets exactly ${guide.spec.canonicalId} (no cross-pairing)`);
  assert(g.published === false, `${guideSpec.file}: published:false`);
  assert(g.editorialReviewRequired === true, `${guideSpec.file}: editorialReviewRequired`);
  assert(g.contentStatus === 'draft', `${guideSpec.file}: source stays at import default 'draft' (ledger carries stage)`);
  assert((g as { animalId?: string }).animalId === guideSpec.animalId, `${guideSpec.file}: guide mascot animalId ${guideSpec.animalId}`);
  assert(guide.sha256 === guideSpec.sha256, `${guideSpec.file}: source sha256 matches registered hash`);
  const anchors = guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors;
  for (const anchor of anchors) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  // Full body-stream equality: package body (normalized) == parsed record (normalized).
  if (existsSync(PKG_PATHS[guide.spec.name])) {
    const expected = collapse(normalizePackageBody(packageBody(PKG_PATHS[guide.spec.name], guide.kind)));
    const actual = collapse(flattenRecord(guide.parsed));
    assert(expected === actual, `${guideSpec.file}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
  }
  // No substantive modification markers: expected profanity/regime words survive.
}

// §70/§71: profanity preserving — blunt recovery voice anchors retained.
for (const [file, word] of [
  ['choose-it-negotiate-it-or-end-it.md', 'noble-performance bullshit'],
  ['stop-promising-from-the-top-of-the-swing.md', 'bullshit with a romantic soundtrack'],
  ['answer-decline-or-name-what-you-dont-know.md', 'fucking weather system'],
] as const) {
  assert(readFileSync(`${HANDBOOK_DIR}/${file}`, 'utf8').includes(word), `${file}: blunt recovery voice preserved ("${word}")`);
}

console.log('\n--- Lifecycle, registry, ledger (§31–§32) ---\n');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    assert(entry, `${guideSpec.id}: ledger entry exists`);
    if (!entry) continue;
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
  // no duplicate active authoritative sources
  const sameFile = ledger.entries.filter((e) => e.sourceFile === spec.satirical.file);
  assert(sameFile.length === 1, `${spec.name}: exactly one ledger entry for ${spec.satirical.file}`);
}

// §47: canonical publication states unchanged by this batch except the
// authorized promotion (commitment-phobe), which itself stays unpublished.
const publicationBefore: Record<string, boolean> = {
  'the-deflector': false,
  'the-chronic-escapist': false,
  'the-avoidant-anxious-pendulum': false,
  'commitment-phobe': false,
  'the-self-silencer': false,
  'the-withdrawn-one': false,
  'the-conflict-avoidant': false,
  'the-chronic-withholder': false,
  'the-undersharer': false,
  stonewaller: true,
  avoider: true,
  'invisible-one': false,
  martyr: false,
  'people-pleaser': false,
};
for (const [id, expected] of Object.entries(publicationBefore)) {
  const pattern = getPatternById(id);
  assert(pattern?.published === expected, `${id}: canonical publication state unchanged (published=${expected})`);
}

// Production exclusion: none of the 8 guides entered the shipped catalog.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const spec of SPECS) {
  assert(!shippedGuideIds.has(spec.satirical.id) && !shippedGuideIds.has(spec.recovery.id), `${spec.name}: guides absent from the shipped runtime catalog`);
  const pattern = getPatternById(spec.canonicalId)!;
  const linked = [pattern.brutalGuideId, pattern.recoveryGuideId].filter(Boolean) as unknown as string[];
  assert(!linked.includes(spec.satirical.id) && !linked.includes(spec.recovery.id), `${spec.name}: canonical record does not production-link the imported pair (pairing lives in the ledger)`);
}

console.log('\n--- Animal reconciliation (§24) ---\n');

for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.animals.length === 0, `${spec.name}: canonical animals unchanged ([] — no canonical overwrite)`);
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === guideSpec.animalId);
    assert(animal, `${guideSpec.animalId}: registered in the animal registry`);
    assert(animal?.status === 'needs-review', `${guideSpec.animalId}: guide-level needs-review status`);
    assert((animal?.description ?? '').includes('fictional'), `${guideSpec.animalId}: fictional narrative metaphor framing`);
    assert(animal!.species.length > 0, `${guideSpec.animalId}: species metadata present`);
  }
}
const animalTexts = PATTERN_DYNAMICS_CATALOG.animals.filter((a) => ['cutt-cuttlefish', 'gazelle-gazelle', 'scuttle-crab', 'hummer-hummingbird'].includes(a.id)).map((a) => a.description!.toLowerCase());
assert(animalTexts.every((text) => !/husbandry|enclosure|pet advice|species psychology|real (crabs|cuttlefish|gazelles|hummingbirds)/.test(text)), 'mascot descriptions carry no animal-cognition or husbandry claims');

console.log('\n--- Canonical metadata safety (§25–§28) ---\n');

for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.description.includes(spec.centerPhrase), `${spec.name}: canonical center preserved verbatim in description`);
  assert(pattern.clinicalOverlapIds.length === 0, `${spec.name}: clinicalOverlapIds still []`);
  // §30: distinction regressions — the canonical explicitly distinguishes its neighbors.
  const na = (pattern.notAutomatically ?? []).join(' ').toLowerCase();
  for (const neighbor of spec.distinguishesFrom) {
    assert(na.includes(neighbor.toLowerCase()), `${spec.name}: notAutomatically distinguishes '${neighbor}'`);
  }
  // §27: reflection prompts are unscored, no diagnostic vocabulary.
  const prompts = (pattern.reflectionPrompts ?? []).join(' ').toLowerCase();
  assert(!/score|severity|cutoff|diagnos|type \d|category \d/.test(prompts), `${spec.name}: reflection prompts carry no scoring/diagnostic vocabulary`);
  // §28: no body-reading, no universal trauma claims, no certainty phrasing.
  const metaText = [pattern.description, ...(pattern.notAutomatically ?? []), ...(pattern.contextNotes ?? []), ...(pattern.observed?.looksLike ?? []), pattern.observed?.possibleFunction ?? ''].join(' ').toLowerCase();
  assert(!/proves|the hidden motive is|they secretly want|the purpose is to/.test(metaText), `${spec.name}: no certainty/body-reading phrasing in metadata`);
  assert(!/means (the|he|she|they) (is|are) |tension proves|relief proves|numbness proves|heart rate proves/.test(metaText), `${spec.name}: no body-reading inference in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma/.test(metaText), `${spec.name}: no universal trauma/childhood claims added`);
  assert(pattern.sourceMaterialStatus !== undefined, `${spec.name}: sourceMaterialStatus retained`);
  assert(!pattern.animals.includes(spec.satirical.animalId), `${spec.name}: guide mascot not force-added to canonical animals`);
}

console.log('\n--- Recovery practice/tool wiring ---\n');

for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  const file = guide.spec.recovery.file;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${file}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${file}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${file}: relatedPracticeIds within schema cap`);
}

console.log('\n--- Pair validation + production board (§33) ---\n');

const boardInputs: BoardGuideInput[] = loadedGuides.map((guide) => ({
  contentType: guide.parsed.contentType,
  origin: 'imported',
  id: guide.parsed.guide.id,
  slug: guide.parsed.guide.slug,
  title: guide.parsed.guide.title,
  published: guide.parsed.guide.published,
  patternIds: guide.parsed.guide.patternIds,
  animalId: (guide.parsed.guide as { animalId?: string }).animalId,
  sourceFile: guide.parsed.sourceFile,
}));
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  const sat = boardInputs.find((g) => g.id === spec.satirical.id)!;
  const rec = boardInputs.find((g) => g.id === spec.recovery.id)!;
  const validation = validateHandbookPair({ pattern, satirical: { ...sat, stage: 'needs-review', kind: 'satirical', origin: 'imported', contentType: 'brutal-guide' } as never, recovery: { ...rec, stage: 'needs-review', kind: 'recovery', origin: 'imported', contentType: 'recovery-guide' } as never, knownAnimalIds: importContext.knownAnimalIds!, allImported: boardInputs });
  assert(validation.issues.length === 0, `${spec.name}: pair validation clean (${validation.issues.join('; ') || 'no issues'})`);
  assert(validation.complete, `${spec.name}: pair complete`);
}

const board = buildHandbookBoard({
  patterns: PATTERN_DYNAMICS_CATALOG.patterns,
  seedGuides: [
    ...PATTERN_DYNAMICS_CATALOG.brutalGuides.map((g) => ({ contentType: 'brutal-guide' as const, origin: 'seed' as const, id: g.id, slug: g.slug, title: g.title, published: g.published, patternIds: g.patternIds, animalId: g.animalId, seedContentStatus: g.contentStatus })),
    ...PATTERN_DYNAMICS_CATALOG.recoveryGuides.map((g) => ({ contentType: 'recovery-guide' as const, origin: 'seed' as const, id: g.id, slug: g.slug, title: g.title, published: g.published, patternIds: g.patternIds, animalId: g.animalId, seedContentStatus: g.contentStatus })),
  ],
  importedGuides: boardInputs,
  ledger,
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((a) => a.id)),
});
const reviewIds = board.queue.needsEditorialReview.map((row) => row.patternId);
for (const spec of SPECS) {
  assert(reviewIds.includes(spec.canonicalId), `${spec.name}: production board derives IMPORTED — NEEDS REVIEW (derived, not hard-coded)`);
}

console.log('\n--- Relationship graph (§29) ---\n');

const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
const expectedPairs = [
  ['the-deflector', 'stonewaller'],
  ['the-deflector', 'the-conflict-avoidant'],
  ['the-deflector', 'the-undersharer'],
  ['the-deflector', 'the-chronic-withholder'],
  ['the-deflector', 'commitment-phobe'],
  ['the-deflector', 'the-chronic-escapist'],
  ['commitment-phobe', 'avoider'],
  ['commitment-phobe', 'the-conflict-avoidant'],
  ['commitment-phobe', 'the-avoidant-anxious-pendulum'],
  ['commitment-phobe', 'the-chronic-escapist'],
  ['the-chronic-escapist', 'the-withdrawn-one'],
  ['the-chronic-escapist', 'avoider'],
  ['the-chronic-escapist', 'the-avoidant-anxious-pendulum'],
  ['the-avoidant-anxious-pendulum', 'avoider'],
  ['the-avoidant-anxious-pendulum', 'anxious-clinger'],
];
for (const [a, b] of expectedPairs) {
  assert(edgePairs.has([a, b].sort().join('|')), `graph: ${a} ↔ ${b} relation present`);
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}

console.log('\n--- Genre 1 CLOSEOUT (§34): 12 patterns × complete editorial pairs ---\n');

const GENRE1_PATTERNS: { canonicalId: string; satirical: string; recovery: string }[] = [
  { canonicalId: 'avoider', satirical: 'brutal-avoider-phantom-exit', recovery: 'recovery-avoider-door-you-can-choose' },
  { canonicalId: 'invisible-one', satirical: 'brutal-invisible-one-claude', recovery: 'recovery-invisible-one-claude' },
  { canonicalId: 'the-self-silencer', satirical: 'brutal-self-silencer-art-of-the-void', recovery: 'recovery-self-silencer-voice-with-choices' },
  { canonicalId: 'the-withdrawn-one', satirical: 'brutal-withdrawn-one-human-ghost', recovery: 'recovery-withdrawn-one-way-back-that-fits' },
  { canonicalId: 'the-conflict-avoidant', satirical: 'brutal-conflict-avoidant-hard-conversation', recovery: 'recovery-conflict-avoidant-peace-with-room' },
  { canonicalId: 'stonewaller', satirical: 'brutal-stonewaller-house-with-no-door', recovery: 'recovery-stonewaller-door-a-pause-a-way-back' },
  { canonicalId: 'the-chronic-withholder', satirical: 'brutal-chronic-withholder-door-that-never-opens', recovery: 'recovery-chronic-withholder-make-your-participation-real' },
  { canonicalId: 'the-undersharer', satirical: 'brutal-undersharer-vault-with-no-visitor-policy', recovery: 'recovery-undersharer-choose-what-they-need-to-know' },
  { canonicalId: 'the-deflector', satirical: 'brutal-deflector-every-question', recovery: 'recovery-deflector-answer-decline' },
  { canonicalId: 'commitment-phobe', satirical: 'brutal-commitment-phobe-next-clearing', recovery: 'recovery-commitment-phobe-choose-negotiate-or-end' },
  { canonicalId: 'the-chronic-escapist', satirical: 'brutal-chronic-escapist-leave-every-room', recovery: 'recovery-chronic-escapist-finish-the-decision' },
  { canonicalId: 'the-avoidant-anxious-pendulum', satirical: 'brutal-pendulum-forever-until-the-flicker', recovery: 'recovery-pendulum-stop-promising-from-the-top' },
];

for (const item of GENRE1_PATTERNS) {
  const pattern = getPatternById(item.canonicalId);
  assert(pattern, `Genre 1: '${item.canonicalId}' canonical resolved`);
  const sat = ledger.entries.find((e) => e.guideId === item.satirical);
  const rec = ledger.entries.find((e) => e.guideId === item.recovery);
  assert(Boolean(sat), `Genre 1: ${item.canonicalId} satirical guide registered (${item.satirical})`);
  assert(Boolean(rec), `Genre 1: ${item.canonicalId} recovery guide registered (${item.recovery})`);
  if (!sat || !rec) continue;
  assert(sat.canonicalBacklink?.patternId === item.canonicalId && rec.canonicalBacklink?.patternId === item.canonicalId, `Genre 1: ${item.canonicalId} backlinks both guides`);
  assert(sat.stage !== 'draft' && rec.stage !== 'draft', `Genre 1: ${item.canonicalId} pair lifecycle represented (sat=${sat.stage}/rec=${rec.stage})`);
  const source1 = existsSync(`${HANDBOOK_DIR}/${sat.sourceFile}`);
  const source2 = existsSync(`${HANDBOOK_DIR}/${rec.sourceFile}`);
  assert(source1 && source2, `Genre 1: ${item.canonicalId} complete source files present on disk`);
}

console.log(`\n${checks} checks, ${failures} failures`);
console.log(failures === 0 ? 'ALL GENRE 1 FINAL BATCH IMPORT TESTS PASSED' : 'FAILURES PRESENT');
process.exit(failures === 0 ? 0 : 1);
