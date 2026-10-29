/**
 * Distance / Withdrawal handbook import batch tests (§37–§44, §31).
 *
 * Covers all SIX pairs / TWELVE guides:
 *   Silenced One      → the-self-silencer      (The Art of the Void / A Voice With Choices)
 *   Withdrawn One     → the-withdrawn-one      (The Human Ghost / A Way Back That Fits)
 *   Conflict-Avoidant → the-conflict-avoidant  (The Hard Conversation That Never Happens / Peace With Room for Disagreement)
 *   Stonewaller       → stonewaller            (The House With No Door / A Door, a Pause, a Way Back)
 *   Chronic Withholder→ the-chronic-withholder (The Door That Never Opens / Make Your Participation Real)
 *   Undersharer       → the-undersharer        (The Vault With No Visitor Policy / Choose What They Need to Know)
 *
 * Node-side only (tsx). No writes anywhere; no publication actions.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { getPatternById } from '../src/lib/patterns/catalog';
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
    name: 'Silenced One',
    canonicalId: 'the-self-silencer',
    satirical: {
      id: 'brutal-self-silencer-art-of-the-void',
      file: 'the-art-of-the-void.md',
      slug: 'the-art-of-the-void',
      title: 'The Art of the Void',
      subtitle: 'How to Edit Yourself Out of Every Conversation and Give a Snake the Only Uncensored Version',
      animalId: 'cipher-ball-python',
      sha256: '92225d9fe84fcfef33decad7035662f774df7a54d266686146861580eba704b8',
    },
    recovery: {
      id: 'recovery-self-silencer-voice-with-choices',
      file: 'a-voice-with-choices.md',
      slug: 'a-voice-with-choices',
      title: 'A Voice With Choices',
      subtitle: 'Expressing What Matters Without Owing Everyone Access',
      animalId: 'cipher-ball-python',
      sha256: 'e8ffbe0786ae13813b92475e181b97b9d510099b58572f338b5a6dbc895cb6bf',
      coreTheme: 'Usable expression, deliberate silence, boundaries, accessible communication, and context-sensitive choice',
    },
    satiricalAnchors: [
      'The Art of the Void',
      'The sentence needs a route, not a personality transplant.',
      'You have handed them a letter and then eaten the letter.',
      'Do not treat the body as a detective who has solved the case without interviewing the person.',
      'The goal is representation, not a performance of effortless talking.',
    ],
    recoveryAnchors: [
      'A Voice With Choices',
      'Expression Is Larger Than Speaking Louder',
      'Give a Pause a Clear Purpose',
      'Repair Your Part Without Taking Everybody Else’s',
      'Practice Representation, Not Loudness',
    ],
    centerPhrase: 'withholding, minimizing, or retracting personal needs, preferences, feelings, or limits',
    distinguishesFrom: ['Conflict-Avoidant', 'Avoider', 'Withdrawn One', 'punitive silence'],
  },
  {
    name: 'Withdrawn One',
    canonicalId: 'the-withdrawn-one',
    satirical: {
      id: 'brutal-withdrawn-one-human-ghost',
      file: 'the-human-ghost.md',
      slug: 'the-human-ghost',
      title: 'The Human Ghost',
      subtitle: 'How to Put Your Life on Hold Until the Hold Music Becomes the Entire Soundtrack',
      animalId: 'buffering-sloth',
      sha256: '30cd0a63fc9d12f41c2b764c72953c98245f5bae28c636987dabdccb20043685',
    },
    recovery: {
      id: 'recovery-withdrawn-one-way-back-that-fits',
      file: 'a-way-back-that-fits.md',
      slug: 'a-way-back-that-fits',
      title: 'A Way Back That Fits',
      subtitle: 'Rest, Support, and Manageable Participation Without Forcing Yourself Into Overload',
      animalId: 'buffering-sloth',
      sha256: '1b52bbe85f7d982caec9ada93c01d40788b8e4acc29dba1d30158690d3b4f6dd',
      coreTheme: 'Capacity-aware choice, practical support, realistic agreements, and gradual re-entry',
    },
    satiricalAnchors: [
      'The Human Ghost',
      'Later is an ambitious employee.',
      'The Doom Pile',
      'The Chair of Despair',
      'one-plate economy',
      'The phone does not need to run your life.',
      'Buffering',
    ],
    recoveryAnchors: [
      'A Way Back That Fits',
      'Investigate Capacity and Context',
      'Make the Next Action Smaller and More Specific',
      'Rebuild Contact Without Making Every Reply a Full Conversation',
      'Ask for Help With a Defined Job',
      'A Door, Not a Deadline',
    ],
    centerPhrase: 'reduced contact, participation, or experienced engagement with everyday life',
    distinguishesFrom: ['Intimacy avoidance or self-silencing', 'Laziness', 'Necessary rest'],
  },
  {
    name: 'Conflict-Avoidant',
    canonicalId: 'the-conflict-avoidant',
    satirical: {
      id: 'brutal-conflict-avoidant-hard-conversation',
      file: 'the-hard-conversation-that-never-happens.md',
      slug: 'the-hard-conversation-that-never-happens',
      title: 'The Hard Conversation That Never Happens',
      subtitle: 'How to Keep Everything Pleasant While a Dove Declares Every Difficult Sentence a Threat to World Peace',
      animalId: 'peace-dove',
      sha256: '15611764559bf5ae2a26ac9221ee8de777f8705e67163631e72aec02adc676e2',
    },
    recovery: {
      id: 'recovery-conflict-avoidant-peace-with-room',
      file: 'peace-with-room-for-disagreement.md',
      slug: 'peace-with-room-for-disagreement',
      title: 'Peace With Room for Disagreement',
      subtitle: 'Choosing the Conversations That Matter Without Turning Your Life Into an Argument',
      animalId: 'peace-dove',
      sha256: '4bd44477aa51e6a30f6150e106c5c3974a2c744d43d7df7b5f9f92ad3829f737',
      coreTheme: 'Selective engagement, truthful agreement, safe boundaries, and practical follow-through',
    },
    satiricalAnchors: [
      'The Hard Conversation That Never Happens',
      'Minister of Fine',
      'receipt for a purchase you never made',
      'apology coupon',
      'The concern remains. The containers have received an unexpected audience.',
      'Peace',
    ],
    recoveryAnchors: [
      'Peace With Room for Disagreement',
      'Choose Which Concern Needs a Route',
      'Replace False Agreement With Accurate Participation',
      'Turn Agreement Into a Workable Plan',
      'Accept Disagreement or an Ending as Information',
      'Practice One Honest Difference',
    ],
    centerPhrase: 'sidestepping, neutralizing, or postponing disagreement and difficult subjects',
    distinguishesFrom: ['Stonewaller', 'Silenced One', 'People-Pleaser'],
  },
  {
    name: 'Stonewaller',
    canonicalId: 'stonewaller',
    satirical: {
      id: 'brutal-stonewaller-house-with-no-door',
      file: 'the-house-with-no-door.md',
      slug: 'the-house-with-no-door',
      title: 'The House With No Door',
      subtitle: 'How to End Every Discussion Without Resolving Anything While a Tortoise Handles Your Public Relations',
      animalId: 'boulder-tortoise',
      sha256: '61277b4163c25561b2c1adbbe8d7eaf132787e31f10ceff1d92c0f0814326f60',
    },
    recovery: {
      id: 'recovery-stonewaller-door-a-pause-a-way-back',
      file: 'a-door-a-pause-a-way-back.md',
      slug: 'a-door-a-pause-a-way-back',
      title: 'A Door, a Pause, a Way Back',
      subtitle: 'Making Difficult Exchanges Work Without Surrendering Your Limits',
      animalId: 'boulder-tortoise',
      sha256: 'b5a915754f27890ad2aac429141b58670a3617eb481bdbb5b60c3f38150189d2',
      coreTheme: 'Feasible reciprocal engagement, clear pauses, accessible communication, boundaries, and accountable repair',
    },
    satiricalAnchors: [
      'The House With No Door',
      'you magnificent architect',
      'The coffee did not contain a settlement agreement.',
      'the wall has an admission price',
      'No Lie Detector in the Jaw',
      'Boulder',
    ],
    recoveryAnchors: [
      'A Door, a Pause, a Way Back',
      'Make a Pause Usable',
      'Give One Actual Answer',
      'Separate Repair From the Return of Ordinary Life',
      'Decline or End Clearly',
      'Practice One Opening',
    ],
    centerPhrase: 'blocking or discontinuing reciprocal engagement with a shared concern',
    distinguishesFrom: ['Conflict-Avoidant', 'Silenced One', 'Withdrawn One', 'punitive withholding'],
  },
  {
    name: 'Chronic Withholder',
    canonicalId: 'the-chronic-withholder',
    satirical: {
      id: 'brutal-chronic-withholder-door-that-never-opens',
      file: 'the-door-that-never-opens.md',
      slug: 'the-door-that-never-opens',
      title: 'The Door That Never Opens',
      subtitle: 'How to Keep Every Warm Response in Storage While a Clam Reviews the Release Forms',
      animalId: 'sheldon-clam',
      sha256: '031d5d9c0103f0c882b78ea496f2006f24df6cf99c530afe58d67647ae4855c4',
    },
    recovery: {
      id: 'recovery-chronic-withholder-make-your-participation-real',
      file: 'make-your-participation-real.md',
      slug: 'make-your-participation-real',
      title: 'Make Your Participation Real',
      subtitle: 'Stop Making People Guess What You Are Actually Willing to Give',
      animalId: 'sheldon-clam',
      sha256: '710980854cd2d6d88877574ed81619ad1d62d6e0d6e101bef6f21901f5f9b39f',
      coreTheme: 'Honest limits, responsive participation, and accountability for available choices',
    },
    satiricalAnchors: [
      'The Door That Never Opens',
      'They do not have access to the filing cabinet.',
      'The celebration auditor',
      'The Empty Room',
      'compliance in, acknowledgment out',
      'Sheldon',
    ],
    recoveryAnchors: [
      'Make Your Participation Real',
      'Stop Using a Good Concept to Hide a Bad Arrangement',
      'Stop expecting “but I care” to do every job.',
      'Stop Making Warmth a Prize for Compliance',
      'Calling it “space” does not change the condition you imposed.',
      'Have the Reciprocity Conversation You Keep Replacing With a Scorecard',
      'Do the part that is actually yours.',
    ],
    centerPhrase: 'restricting responsive acknowledgment, appreciation, offered care, or relational participation',
    distinguishesFrom: ['Undersharer', 'Silenced One', 'Punitive withholding'],
  },
  {
    name: 'Undersharer',
    canonicalId: 'the-undersharer',
    satirical: {
      id: 'brutal-undersharer-vault-with-no-visitor-policy',
      file: 'the-vault-with-no-visitor-policy.md',
      slug: 'the-vault-with-no-visitor-policy',
      title: 'The Vault With No Visitor Policy',
      subtitle: 'How to Expect Understanding From a Redacted Biography While an Oyster Guards the Files',
      animalId: 'pearl-oyster',
      sha256: '71a77c1b7d044158883d7a87a87d3d126827994a31d2a98923da678208788990',
    },
    recovery: {
      id: 'recovery-undersharer-choose-what-they-need-to-know',
      file: 'choose-what-they-need-to-know.md',
      slug: 'choose-what-they-need-to-know',
      title: 'Choose What They Need to Know',
      subtitle: 'Keep Your Privacy and Stop Making Missing Information Do the Talking',
      animalId: 'pearl-oyster',
      sha256: 'bf62df975830f1730682e570a58ed6404c71075e9ca258b9e4e855d4db0c39fb',
      coreTheme: 'Purposeful, limited disclosure and honest boundaries without compulsory vulnerability',
    },
    satiricalAnchors: [
      'The Vault With No Visitor Policy',
      'You have supplied an abstract.',
      'Biography by loading screen',
      'THINGS HAVE OCCURRED',
      'CURIOSITY IS NOT A WARRANT',
      'Pearl',
    ],
    recoveryAnchors: [
      'Choose What They Need to Know',
      'Privacy Is Yours. Perfect Guesswork Is Not Owed to You.',
      'Sort the Files Before You Open Any',
      'Give the Minimum Useful Truth',
      'Stop Confusing Privacy With a Misleading Account',
      '“I didn’t technically lie” is not the end of the discussion',
      'Put a Policy on the Vault',
    ],
    centerPhrase: 'restricting personal disclosure beyond what fits one’s desired understanding, support, or practical coordination',
    distinguishesFrom: ['Chronic Withholder', 'Silenced One', 'Privacy or confidentiality'],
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
    const kind = 'title' in guideSpec && guideSpec === spec.satirical ? 'satirical' : 'recovery';
    const result = parseHandbookFile(guideSpec.file, raw, importContext);
    assert(result.status === 'valid' && result.record, `${guideSpec.file}: parses valid (${result.status === 'valid' ? '' : result.errors.map((e) => e.code).join('; ')})`);
    if (result.status !== 'valid' || !result.record) continue;
    loadedGuides.push({ spec, kind: kind as 'satirical' | 'recovery', raw, sha256, bodyHash: normalizedBodyHash(raw), parsed: result.record });
  }
}

// ---------------------------------------------------------------------------
// §5–§7: canonical resolution, no duplicates
// ---------------------------------------------------------------------------

console.log('--- Canonical resolution (§5–§7) ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  const bySlug = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.slug === spec.canonicalId.replace(/^the-/, '') || p.slug === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
  assert(bySlug.length <= 1, `${spec.name}: no duplicate slug canonicals`);
  const proposedIds = ['silenced-one', 'withdrawn-one', 'conflict-avoidant', 'chronic-withholder', 'undersharer'].filter((id) => id !== spec.canonicalId);
  assert(proposedIds.every((id) => !getPatternById(id)), `${spec.name}: no duplicate canonical created for package-proposed ids`);
}

// ---------------------------------------------------------------------------
// §14/§37: fidelity — titles, subtitles, anchors, hashes, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity (§14, §37–§44) ---\n');

/** Re-extract the marked package body for a guide kind from the source package. */
function packageBody(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

const PKG_PATHS: Record<string, string> = {
  'Silenced One': '/home/ni/Downloads/BodySignal_Silenced_One_Editorial_Package.md',
  'Withdrawn One': '/home/ni/Downloads/BodySignal_Withdrawn_One_Editorial_Package.md',
  'Conflict-Avoidant': '/home/ni/Downloads/BodySignal_Conflict_Avoidant_Editorial_Package.md',
  Stonewaller: '/home/ni/Downloads/BodySignal_Stonewaller_Editorial_Package.md',
  'Chronic Withholder': '/home/ni/Downloads/BodySignal_Chronic_Withholder_Editorial_Package.md',
  Undersharer: '/home/ni/Downloads/BodySignal_Undersharer_Editorial_Package.md',
};

/** Normalize a package body the same way the import format normalizes: drop h1, strip epistemic markers. */
function normalizePackageBody(body: string): string {
  return body
    .split('\n')
    .filter((line) => !/^#\s+/.test(line.trim()))
    .map((line) => line.replace(/\s*\[epistemic:[a-z0-9-]+\]\s*$/i, ''))
    .join('\n');
}

/** Flatten a parsed record into normalized text (headings + blocks in order). */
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
}

console.log('\n--- Lifecycle, registry, ledger (§32–§34) ---\n');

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

// Publication state unchanged: the five expansion drafts stay published:false;
// stonewaller stays published:true seed-architecture; no canonical switched.
const preTaskPublication: Record<string, boolean> = {
  'the-self-silencer': false,
  'the-withdrawn-one': false,
  'the-conflict-avoidant': false,
  'the-chronic-withholder': false,
  'the-undersharer': false,
  stonewaller: true,
};
for (const [id, expected] of Object.entries(preTaskPublication)) {
  const pattern = getPatternById(id);
  assert(pattern?.published === expected, `${id}: canonical publication state unchanged (published=${expected})`);
}

// Production exclusion: none of the 12 guides entered the shipped catalog or
// published accessors.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const spec of SPECS) {
  assert(!shippedGuideIds.has(spec.satirical.id) && !shippedGuideIds.has(spec.recovery.id), `${spec.name}: guides absent from the shipped runtime catalog`);
  const pattern = getPatternById(spec.canonicalId)!;
  const linked = [pattern.brutalGuideId, pattern.recoveryGuideId].filter(Boolean) as string[];
  assert(!linked.includes(spec.satirical.id) && !linked.includes(spec.recovery.id), `${spec.name}: canonical record does not production-link the imported pair (pairing lives in the ledger)`);
}

console.log('\n--- Animal reconciliation (§19) ---\n');

for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.animals.length === 0, `${spec.name}: canonical animals unchanged ([] — no canonical overwrite)`);
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === guideSpec.animalId);
    assert(animal, `${guideSpec.animalId}: registered in the animal registry`);
    assert(animal?.status === 'needs-review', `${guideSpec.animalId}: guide-level needs-review status`);
    assert((animal?.description ?? '').includes('fictional'), `${guideSpec.animalId}: fictional narrative metaphor framing`);
  }
}

console.log('\n--- Canonical metadata safety (§20–§27) ---\n');

for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.description.includes(spec.centerPhrase), `${spec.name}: canonical center preserved verbatim in description`);
  assert(pattern.clinicalOverlapIds.length === 0, `${spec.name}: clinicalOverlapIds still []`);
  // §31: distinction regressions — the canonical explicitly distinguishes its neighbors.
  const na = (pattern.notAutomatically ?? []).join(' ').toLowerCase();
  for (const neighbor of spec.distinguishesFrom) {
    assert(na.includes(neighbor.toLowerCase()), `${spec.name}: notAutomatically distinguishes '${neighbor}'`);
  }
  // §22: reflection prompts are unscored, no diagnostic vocabulary.
  const prompts = (pattern.reflectionPrompts ?? []).join(' ').toLowerCase();
  assert(!/score|severity|cutoff|diagnos|type \d|category \d/.test(prompts), `${spec.name}: reflection prompts carry no scoring/diagnostic vocabulary`);
  // §23–§25: no clinical mapping, no body-reading, no universal trauma claims.
  const metaText = [pattern.description, ...(pattern.notAutomatically ?? []), ...(pattern.contextNotes ?? []), ...(pattern.observed?.looksLike ?? []), pattern.observed?.possibleFunction ?? ''].join(' ').toLowerCase();
  assert(!/proves|the hidden motive is|they secretly want|the purpose is to/.test(metaText), `${spec.name}: no certainty/body-reading phrasing in metadata`);
  assert(!/means (the|he|she|they) (is|are) |tight throat means|blank face means|numbness proves|tension proves/.test(metaText), `${spec.name}: no body-reading inference in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|every(case|one) (was|has) trauma/.test(metaText), `${spec.name}: no universal trauma/childhood claims added`);
  // §20: only additive metadata — published state, families, aliases untouched except enrichment.
  assert(pattern.sourceMaterialStatus !== undefined, `${spec.name}: sourceMaterialStatus retained`);
  // Guide mascots parse into valid registry animals and remain distinct from canonical animals.
  assert(!pattern.animals.includes(spec.satirical.animalId), `${spec.name}: guide mascot not force-added to canonical animals`);
}

console.log('\n--- Recovery practice/tool wiring ---\n');

for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${guideSpec_file(guide)}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${guideSpec_file(guide)}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${guideSpec_file(guide)}: relatedPracticeIds within schema cap`);
}
function guideSpec_file(guide: LoadedGuide): string {
  return guide.kind === 'satirical' ? guide.spec.satirical.file : guide.spec.recovery.file;
}

console.log('\n--- Pair validation + production board (§36, §45 of board task) ---\n');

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

console.log('\n--- Relationship graph (§30–§31) ---\n');

const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
const expectedPairs = [
  ['the-self-silencer', 'the-withdrawn-one'],
  ['the-self-silencer', 'the-conflict-avoidant'],
  ['the-conflict-avoidant', 'stonewaller'],
  ['avoider', 'stonewaller'],
  ['the-chronic-withholder', 'the-undersharer'],
  ['the-chronic-withholder', 'the-self-silencer'],
  ['the-undersharer', 'the-self-silencer'],
  ['avoider', 'the-self-silencer'],
  ['avoider', 'the-withdrawn-one'],
  ['avoider', 'the-conflict-avoidant'],
  ['stonewaller', 'the-chronic-withholder'],
];
for (const [a, b] of expectedPairs) {
  assert(edgePairs.has([a, b].sort().join('|')), `graph: ${a} ↔ ${b} relation present`);
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"type":"${forbidden}"`), `graph: no '${forbidden}' edges`);
}
// No deterministic cycles introduced: stonewaller must not link to conflict-avoidant via a cycle type.

console.log(`\n${checks} checks, ${failures} failures`);
console.log(failures === 0 ? 'ALL DISTANCE/WITHDRAWAL BATCH IMPORT TESTS PASSED' : 'FAILURES PRESENT');
process.exit(failures === 0 ? 0 : 1);
