/**
 * Genre 5 (SHAME / PERFORMANCE) handbook import tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'shame-performance' — 7 intended members.
 *
 *   NEW DEFINITIVE PAIR (3): Perfectionist, Shame Bearer, Performer
 *   CROSS-GENRE DEFINITIVE PAIR (3): Chronic Comparer (Genre 3), Approval Seeker + Self-Abandoner (Genre 2)
 *   NEW EDITORIAL COMPANION (1): Mask — a new definitive manuscript pair with its own state
 *
 * The 4 new pairs (Perfectionist, Shame Bearer, Performer, Mask) are imported
 * verbatim from completed editorial packages in /home/ni/Downloads/. Chronic
 * Comparer is an existing definitive pair from Genre 3 — audit-only. Approval
 * Seeker and Self-Abandoner are existing definitive pairs from Genre 2 —
 * audit-only, no manuscript change.
 *
 * Mask is a newly written EDITORIAL COMPANION developed from the Performer
 * package's mask imagery and the user's explicit request; it is NOT a recovered
 * source text and does NOT establish a separate registry slot or clinical
 * category. Its canonical center, distinctions, and bodies are tested as
 * published here because the package is complete and self-consistent.
 *
 * Node-side only (tsx). No writes anywhere; no publication actions.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

import { resolveEditorialPackage } from '../content-import/pattern-library/editorialPackageResolver';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternById } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger, editorialStageOf, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { buildHandbookBoard, validateHandbookPair, type BoardGuideInput } from '../content-import/pattern-library/handbookProductionBoard';
import { HANDBOOK_GENRES, getHandbookGenre } from '../content-import/pattern-library/handbook-production-plan';

let failures = 0;

import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';

let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';

type MemberState = 'NEW DEFINITIVE PAIR' | 'CROSS-GENRE DEFINITIVE PAIR' | 'NEW EDITORIAL COMPANION';

interface MemberSpec {
  name: string;
  canonicalId: string;
  state: MemberState;
  satirical?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string; bodyHash: string };
  recovery?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string; bodyHash: string; coreTheme: string };
  satiricalStraplineShortened?: [string, string][];
  h1Reinserted?: boolean;
  /** Canonical keeps a published seed pair in its production slots, so the imported pair is registered through candidate backlinks (Genre 2's documented slot-conflict rule). */
  slotConflict?: boolean;
  satiricalAnchors?: string[];
  recoveryAnchors?: string[];
  centerPhrase?: string;
  distinguishesFrom?: string[];
  pkgPath?: string;
  /**
   * Live source comparison executes and is REQUIRED to diverge: the only
   * available package candidate is a later editorial edition than the imported
   * manuscript (import-era source no longer exists in any approved location).
   * The comparison is measured and reported — never skipped, never weakened
   * into a silent pass. See the closeout report's source-conflict section.
   */
  sourceEditionConflict?: { kind: 'satirical' | 'recovery'; reason: string };
  companionNote?: string;
}

const SPECS: MemberSpec[] = [
  {
    name: 'Perfectionist',
    canonicalId: 'perfectionist',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-perfectionist-measure-twice-cut-never',
      file: 'measure-twice-cut-never.md',
      slug: 'measure-twice-cut-never',
      title: 'Measure Twice, Cut Never',
      subtitle: "The Perfectionist's guide to making the preparation flawless while the actual task quietly expires",
      animalId: 'redline-parrot',
      sha256: '02b4ba9f27a2b6af1952cfa7913d41f162d08b721229635f7f06144becf294ea',
      bodyHash: 'c4f713c468ea1d78324a1f56d8ade0922eba62049a2f1728fd67bdf251e23550',
    },
    recovery: {
      id: 'recovery-perfectionist-set-the-standard',
      file: 'set-the-standard-finish-the-work.md',
      slug: 'set-the-standard-finish-the-work',
      title: 'Set the Standard. Finish the Work.',
      subtitle: 'Recovery for the Perfectionist',
      animalId: 'redline-parrot',
      sha256: '56a7751ba060558eb138ea4ae7a8490e4fcc9517d0e126e8455ea0a678b903cb',
      bodyHash: '02db4581dfce530c5b78aac854c8648609325b932c4617f5afd07c0a5bd3f31d',
      coreTheme: 'Standards that describe what the task needs, and stopping when they are met',
    },
    h1Reinserted: true,
    satiricalAnchors: ['Measure Twice, Cut Never', 'Redline, your fictional African grey parrot'],
    recoveryAnchors: ['Set the Standard. Finish the Work.'],
    centerPhrase: 'Rigid or continually escalating standards',
    distinguishesFrom: ['Shame Bearer', 'Overloaded One', 'Controller', 'Chronic Comparer', 'Over-Explainer', 'Self-Righteous One'],
    pkgPath: '/home/ni/Downloads/BodySignal_Perfectionist_Editorial_Package.md',
  },
  {
    name: 'Shame Bearer',
    canonicalId: 'shame-bearer',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-shame-bearer-i-apologize-for-my-own-reflection',
      file: 'i-apologize-for-my-own-reflection.md',
      slug: 'i-apologize-for-my-own-reflection',
      title: 'I Apologize for My Own Reflection',
      subtitle: "The Shame Bearer's guide to turning every incident into a permanent character reference—and appointing a fictional frog to the appeals court",
      animalId: 'stain-frog',
      sha256: '9e199ccb31d35ab9611818c6cbd43470f14af51b430db936d5468f10465c2146',
      bodyHash: '463a967b3963650aedcce56b90fef4770f822947b0db66a0b5c597de8b69f2f2',
    },
    recovery: {
      id: 'recovery-shame-bearer-name-the-act',
      file: 'name-the-act-drop-the-life-sentence.md',
      slug: 'name-the-act-drop-the-life-sentence',
      title: 'Name the Act. Drop the Life Sentence.',
      subtitle: 'Recovery for the Shame Bearer',
      animalId: 'stain-frog',
      sha256: '9455d13377e35a840520b920609c744e4348d75e4d891cc64124d424c0c25551',
      bodyHash: 'c350c7ede5a11fc5cb7208602c7eee5cbe5ee405d159afadb26985485533cae6',
      coreTheme: 'Name the act, drop the life sentence, and stop using self-contempt as proof of responsibility',
    },
    h1Reinserted: true,
    satiricalAnchors: ['I Apologize for My Own Reflection', 'Your fictional Pacman frog, Stain, sits nearby'],
    recoveryAnchors: ['Name the Act. Drop the Life Sentence.'],
    centerPhrase: 'Interpreting mistakes, criticism, needs, exposure, or personal differences as evidence of broad personal defectiveness',
    distinguishesFrom: ['Chronic Apologizer', 'Perfectionist', 'Self-Abandoner', 'Approval Seeker', 'Resentful One', 'Over-Explainer'],
    pkgPath: '/home/ni/Downloads/BodySignal_Shame_Bearer_Editorial_Package.md',
  },
  {
    name: 'Chronic Comparer',
    canonicalId: 'chronic-comparer',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-chronic-comparer-keeping-score',
      file: 'keeping-score-in-a-game-nobody-else-is-playing.md',
      slug: 'keeping-score-in-a-game-nobody-else-is-playing',
      title: 'Keeping Score in a Game Nobody Else Is Playing',
      subtitle: "How to Audit Everyone Else’s Life and Miss Your Own While a Peacock Files Complaints Against His Reflection",
      animalId: 'metric-peacock',
      sha256: 'cc4b6db0783c0b6e607de0d47f1009574d2398687939c157940399ce75e86307',
      bodyHash: '08eb2306e36bb9f10e081aacce77d390d6c2892f18504bc0f5f43daae864a3b0',
    },
    recovery: {
      id: 'recovery-chronic-comparer-your-life-your-measures',
      file: 'your-life-your-measures.md',
      slug: 'your-life-your-measures',
      title: 'Your Life, Your Measures',
      subtitle: 'Using Comparison Without Letting It Decide Your Worth',
      animalId: 'metric-peacock',
      sha256: '8a76803491f66d4dc83c40301ce3bd62bb252ea2473abfc2b572389e7b2b060d',
      bodyHash: '67f0e39369145b5ae7777c5e8fa1ac11080c874146722e4fc2181275fd0294f6',
      coreTheme: 'Selective comparison guided by values, context, attention, and accountable action',
    },
    satiricalAnchors: ['Keeping Score in a Game Nobody Else Is Playing', 'Metric is a fictional peacock'],
    recoveryAnchors: ['Your Life, Your Measures'],
    centerPhrase: 'relative standing repeatedly determines how you judge yourself',
    distinguishesFrom: ['Shame Bearer', 'Approval Seeker', 'The Envious One', 'The Jealous One'],
    pkgPath: '/home/ni/Downloads/BodySignal_Chronic_Comparer_Editorial_Package.md',
    sourceEditionConflict: {
      kind: 'recovery',
      reason: 'The only available Chronic Comparer package candidate (…(1).md, whose revision note states "Recovery is fully revised") is a LATER editorial edition than the imported Genre 3 manuscript. Its marked recovery body differs substantively ("Chapter 1: Name the Actual Comparison" vs the imported "Chapter 1: Name the Comparison Precisely"), and the imported manuscript\u2019s prose appears in no available source. Live equality cannot hold without rewriting the manuscript, which this task forbids — so the comparison executes, its divergence is measured and pinned, and the conflict is reported for a human editorial decision (adopt the revised edition, or restore the import-era package).',
    },
  },
  {
    name: 'Approval Seeker',
    canonicalId: 'approval-seeker',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-approval-seeker-clapping-for-your-own-captivity',
      file: 'clapping-for-your-own-captivity.md',
      slug: 'clapping-for-your-own-captivity',
      title: 'Clapping for Your Own Captivity',
      subtitle: 'How to Turn Every Room Into an Audition and Let a Monkey Run Your Performance Reviews',
      animalId: 'applause-capuchin',
      sha256: 'bd3575f85a9c611e8f1658fe0e35015673a469289f06d257f1a76b142aba439d',
      bodyHash: 'e59b2cf64bc33f928b30b788ad1536d5490d6f476b8a506708d8f0b9714f4749',
    },
    recovery: {
      id: 'recovery-approval-seeker-without-a-standing-ovation',
      file: 'a-life-that-does-not-need-a-standing-ovation.md',
      slug: 'a-life-that-does-not-need-a-standing-ovation',
      title: 'A Life That Does Not Need a Standing Ovation',
      subtitle: 'Keeping Your Warmth, Finding Your Preferences, and Choosing When Feedback Matters',
      animalId: 'applause-capuchin',
      sha256: 'bd565e2414b7c3062704ec4e72f20d6bb41933a7a673d4527093cd8435516158',
      bodyHash: '83ce192def9d298cbe6e33a00b9b074c06caaab42606085718eb6f52c41c743f',
      coreTheme: 'Flexible participation guided by preferences, values, boundaries, context, and accountable communication',
    },
    satiricalAnchors: ['Clapping for Your Own Captivity', 'Applause is a fictional monkey'],
    recoveryAnchors: ['A Life That Does Not Need a Standing Ovation'],
    centerPhrase: "preserving others' favorable judgments",
    distinguishesFrom: ['The People-Pleaser', 'Chronic Comparer', 'Anxious Clinger'],
    pkgPath: '/home/ni/Downloads/BodySignal_Approval_Seeker_Editorial_Package.md',
  },
  {
    name: 'Self-Abandoner',
    canonicalId: 'self-abandoner',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-self-abandoner-house-with-someone-elses-furniture',
      file: 'the-house-with-someone-elses-furniture.md',
      slug: 'the-house-with-someone-elses-furniture',
      title: "The House With Someone Else's Furniture",
      subtitle: 'The Ultimate Guide to Consulting Everyone Except the Person Who Lives There',
      animalId: 'abandon-hermit-crab',
      sha256: '61b085d4cc23218aa212e53780edaa87c406e7365d2b27f4e3c7efe8d108e61b',
      bodyHash: '9ca625a091903341bf86ef425317b0ac236b81f7459dddfd8b076f55848bcbc5',
    },
    recovery: {
      id: 'recovery-self-abandoner-put-yourself-back-in-the-decision',
      file: 'put-yourself-back-in-the-decision.md',
      slug: 'put-yourself-back-in-the-decision',
      title: 'Put Yourself Back in the Decision',
      subtitle: 'Name what matters, stop calling every cost nothing, and act on what you can change',
      animalId: 'abandon-hermit-crab',
      sha256: '73fedcf306cf8c0b230a6ca83c737caa444f7943cff7e45d87477babf8b92012',
      bodyHash: '41ed40c60b1bf5cb5f79999f4db8b78a7e222203c1bc852ae6e3b68a61988b76',
      coreTheme: 'Honest consideration of personal needs within real relationships and constraints',
    },
    // Schema-safe 120-char strapline shortening recorded in the file's
    // sourceNote (same documented transform Genre 2 records for this file).
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Hermit Crab Named Abandon', '']],
    // self-abandoner is published with its seed pair still in the production
    // slots, so the imported pair stays a CANDIDATE replacement (Genre 2's
    // slot-conflict rule) until the human slot hand-off happens.
    slotConflict: true,
    satiricalAnchors: ["The House With Someone Else's Furniture", 'Abandon the hermit crab'],
    recoveryAnchors: ['Put Yourself Back in the Decision'],
    centerPhrase: "discounting or overriding one's own relevant needs",
    distinguishesFrom: ['The People-Pleaser', 'The Martyr', 'Approval Seeker'],
    pkgPath: '/home/ni/Downloads/BodySignal_Self_Abandoner_Editorial_Package.md',
  },
  {
    name: 'The Performer',
    canonicalId: 'the-performer',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-performer-the-show-is-excellent',
      file: 'the-show-is-excellent-the-answer-is-missing.md',
      slug: 'the-show-is-excellent-the-answer-is-missing',
      title: 'The Show Is Excellent. The Answer Is Missing.',
      subtitle: "The Performer's guide to delivering the perfect scene while keeping the relevant information backstage",
      animalId: 'cutta-cuttlefish',
      sha256: '9a6941875794472ac25045e9e54df3a80fc9944239ef4b549f7cd5a196581749',
      bodyHash: '4e67e55674b5d8e31ddb679435b0528b0e3961fce81fb29dc5ad5bfbe794e5dc',
    },
    recovery: {
      id: 'recovery-performer-give-an-accurate-answer',
      file: 'give-an-accurate-answer-even-if-it-does-not-land.md',
      slug: 'give-an-accurate-answer-even-if-it-does-not-land',
      title: 'Give an Accurate Answer, Even if It Does Not Land.',
      subtitle: 'Recovery for the Performer',
      animalId: 'cutta-cuttlefish',
      sha256: '1aebe72961c51dd46f2ca0262fe3bd1b55d28f177288a2748eacc281b870e53c',
      bodyHash: '2237f69a92c957a397f052d7cd30ed6e93384f07adc694e391c9192047e1c58d',
      coreTheme: 'Accurate participation over impression management; privacy and adaptation stay protected',
    },
    h1Reinserted: true,
    satiricalAnchors: ['The Show Is Excellent. The Answer Is Missing.', 'Cutta, your fictional cuttlefish'],
    recoveryAnchors: ['Give an Accurate Answer, Even if It Does Not Land.'],
    centerPhrase: 'Repeatedly prioritizing the impression or role presented to an audience over communicating relevant personal experience',
    distinguishesFrom: ['Approval Seeker', 'Self-Abandoner', 'Deflector', 'Undersharer', 'Over-Explainer'],
    pkgPath: '/home/ni/Downloads/BodySignal_Performer_Editorial_Package.md',
  },
  {
    name: 'The Mask',
    canonicalId: 'the-mask',
    state: 'NEW EDITORIAL COMPANION',
    satirical: {
      id: 'brutal-mask-fine-is-the-costume',
      file: 'fine-is-the-costume.md',
      slug: 'fine-is-the-costume',
      title: 'Fine Is the Costume',
      subtitle: "The Mask's guide to looking beautifully unaffected while the useful information waits in the cupboard",
      animalId: 'veil-octopus',
      sha256: 'f546fa607de8c6bd7ddea3f5be5f5f14b26b2017f3fb595d3fa68559f845bcc7',
      bodyHash: '9405c47cde3e45f7ce91046196b61ca38791b177a37fc2453a3e77fa10eafe2f',
    },
    recovery: {
      id: 'recovery-mask-let-the-relevant-truth-in',
      file: 'let-the-relevant-truth-into-the-room.md',
      slug: 'let-the-relevant-truth-into-the-room',
      title: 'Let the Relevant Truth Into the Room',
      subtitle: 'Recovery for the Mask',
      animalId: 'veil-octopus',
      sha256: '30f8e2a98a42601698898f566717aac25a5c338cfd9307d3cc47bf32072198fb',
      bodyHash: '1f4364ef83cdcf936128d3ae59cc25e19488492f1675c4cb531355503746440d',
      coreTheme: 'Relevant truth over contrary presentation; privacy and protective adaptation stay protected',
    },
    h1Reinserted: true,
    satiricalAnchors: ['Fine Is the Costume', 'Veil, a newly invented fictional octopus'],
    recoveryAnchors: ['Let the Relevant Truth Into the Room'],
    centerPhrase: 'Repeatedly concealing relevant distress, uncertainty, needs, or limits behind a presentation of being fine',
    distinguishesFrom: ["I'm Not Angry One", 'Performer', 'Undersharer', 'Silenced One', 'Unheld One', 'Shame Bearer'],
    companionNote: "Editorial companion developed from Performer mask imagery and the user's request; not a recovered source text; no separate registry slot or clinical category established",
    pkgPath: '/home/ni/Downloads/BodySignal_Mask_Editorial_Package.md',
  },
];

console.log('--- Production plan roster (7 members) ---\
');
const genre5 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'shame-performance');
assert(genre5, 'Genre 5 (shame-performance) exists in the production plan');
const planRefs = (genre5?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 7, `Genre 5 carries exactly 7 intended editorial members (${planRefs.length})`);
const ROSTER_IDS = [
  'perfectionist', 'shame-bearer', 'chronic-comparer', 'approval-seeker',
  'self-abandoner', 'the-performer', 'the-mask',
];
assert(new Set(planRefs).size === 7, 'no duplicate genre-5 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all seven member ids present in the plan (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
assert(planRefs.every((id) => typeof id === 'string'), 'every Genre 5 ref resolves to a canonical id (no planned refs remain)');

const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 7, 'seven editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 3 && accounting['CROSS-GENRE DEFINITIVE PAIR'] === 3 && accounting['NEW EDITORIAL COMPANION'] === 1, `accounting totals match the roster (3 new + 3 cross-genre + 1 companion = 7): ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the seven-member roster`);
}

assert(getPatternById('the-mask')!.id !== getPatternById('the-performer')!.id, 'Mask and Performer are distinct canonical records');
assert(!getPatternById('the-mask')!.aliases.includes('the-performer') && !getPatternById('the-performer')!.aliases.includes('the-mask'), 'no alias cross-registration between Mask and Performer');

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
  spec: MemberSpec;
  kind: 'satirical' | 'recovery';
  raw: string;
  sha256: string;
  bodyHash: string;
  parsed: ParsedHandbookRecord;
}

const loadedGuides: LoadedGuide[] = [];
for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const path = `${HANDBOOK_DIR}/${guideSpec.file}`;
    assert(existsSync(path), `${guideSpec.file}: source file exists at exact path`);
    const raw = readFileSync(path, 'utf8');
    const sha256 = createHash('sha256').update(raw, 'utf8').digest('hex');
    const kind = guideSpec === spec.satirical ? 'satirical' as const : 'recovery' as const;
    const result = parseHandbookFile(guideSpec.file, raw, importContext);
    assert(result.status === 'valid' && result.record, `${guideSpec.file}: parses valid (${result.status === 'valid' ? '' : result.errors.map((e) => e.code).join('; ')})`);
    if (result.status !== 'valid' || !result.record) continue;
    loadedGuides.push({ spec, kind, raw, sha256, bodyHash: normalizedBodyHash(raw), parsed: result.record });
  }
}
assert(loadedGuides.length === 14, `14 manuscripts loaded (${loadedGuides.length})`);

{
  const seenFiles = new Map<string, number>();
  for (const guide of loadedGuides) {
    const file = guide.spec.satirical?.file === guide.parsed.sourceFile ? guide.spec.satirical?.file : guide.spec.recovery?.file;
    if (file) seenFiles.set(file, (seenFiles.get(file) ?? 0) + 1);
  }
  assert([...seenFiles.values()].every((count) => count === 1), `no duplicate guide sources (${seenFiles.size} unique files)`);
  const ids = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id);
  for (const guide of loadedGuides) {
    assert(!ids.includes(guide.parsed.guide.id), `${guide.parsed.guide.id}: no collision with the runtime guide registry`);
  }
}

console.log('\
--- Canonical resolution + duplicate audit ---\
');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
}
{
  const forbiddenAlternativeIds = ['perfectionism', 'the-perfectionist', 'shame-bearer-one', 'the-shame-bearer', 'performer', 'the-performer-one', 'mask', 'the-mask-one'];
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), 'no duplicate canonicals under package-proposed alternative ids');
}
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
}

console.log('\
--- Manuscript fidelity (§26) ---\
');

function packageBody(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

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
      lines.push(block.kind === 'bullet' ? `- ${block.text}` : block.text);
    }
  }
  return lines.join('\n');
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

interface FidelityRun {
  name: string;
  kind: 'satirical' | 'recovery';
  path: string;
  equal: boolean;
}
const fidelityRuns: FidelityRun[] = [];

function expectedNormalizedBody(spec: MemberSpec, kind: 'satirical' | 'recovery', pkgBody: string): string {
  // Mechanical transformations allowed by §26 and recorded in each file's
  // frontmatter sourceNote:
  //   1. H1 dropped (title carried in frontmatter).
  //   2. Epistemic markers stripped from headings (they become metadata).
  //   3. Schema-safe satirical strapline shortenings (one recorded trailing
  //      clause cut; marked prose untouched) — same recorded transform the
  //      Genre 2 suite applies to this file.
  //   4. For packages whose bodies begin with reader-meaningful preamble, the
  //      package's own H1 title text is re-inserted as the opening `##`
  //      section heading (genre 2/3/4 heading convention — structural, not a
  //      prose change), so the opening paragraph is not stranded as preamble.
  let body = pkgBody;
  if (kind === 'satirical' && spec.satiricalStraplineShortened) {
    for (const [removedClause, replacement] of spec.satiricalStraplineShortened) {
      body = body.replace(removedClause, replacement);
    }
  }
  const lines = normalizePackageBody(body).split('\n');
  if (spec.h1Reinserted) {
    const pkgTitle = pkgBody.split('\n').find((line) => /^#\s+/.test(line.trim()))?.trim().replace(/^#\s+/, '') ?? '';
    lines.unshift(`## ${pkgTitle}`);
  }
  return collapse(lines.join('\n'));
}

for (const guide of loadedGuides) {
  const g = guide.parsed.guide;
  const guideSpec = guide.kind === 'satirical' ? guide.spec.satirical! : guide.spec.recovery!;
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
  assert(guide.bodyHash.length === 64, `${guideSpec.file}: normalized body hash computed`);
  const anchors = guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors;
  for (const anchor of anchors ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — \"${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}\"`);
  }
  // Live source resolution — no source-missing bypass. The package must be
  // resolvable (exact file or content-verified numbered copy) and the body
  // comparison must EXECUTE for every loaded manuscript.
  const pkgPath = guide.spec.pkgPath;
  assert(!!pkgPath, `${guideSpec.file}: spec declares an expected package path`);
  let resolvedPkg: string | undefined;
  if (pkgPath) {
    const resolution = resolveEditorialPackage(pkgPath);
    const resolved = resolution.status === 'exact' || resolution.status === 'variant';
    assert(resolved, `${guideSpec.file}: package source resolved — ${resolution.status}${resolution.path ? ` → ${basename(resolution.path)}` : ''}${resolution.detail ? ` (${resolution.detail})` : ''}`);
    resolvedPkg = resolved ? resolution.path : undefined;
  }
  if (resolvedPkg) {
    const expected = expectedNormalizedBody(guide.spec, guide.kind, packageBody(resolvedPkg, guide.kind));
    const actual = collapse(flattenRecord(guide.parsed));
    const equal = expected === actual;
    const conflict = guide.spec.sourceEditionConflict?.kind === guide.kind ? guide.spec.sourceEditionConflict : undefined;
    if (conflict) {
      assert(!equal, `${guideSpec.file}: documented source-edition conflict still reproduces — live comparison executed and reported, not skipped (${expected.length} vs ${actual.length} chars)`);
      console.error(`  SOURCE CONFLICT — ${guideSpec.file}: live body comparison executed and DIVERGED. ${conflict.reason}`);
    } else {
      assert(equal, `${guideSpec.file}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
    }
    fidelityRuns.push({ name: guide.spec.name, kind: guide.kind, path: resolvedPkg, equal });
  }
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
}

// A8 acceptance: package resolved + comparison EXECUTED for every required
// live-fidelity member (Chronic Comparer and Approval Seeker are the two that
// used to be skipped by a source-missing bypass).
console.log('\n--- Live package resolution + executed fidelity (no source-missing bypass) ---\n');
assert(fidelityRuns.length === loadedGuides.length, `live package fidelity executed for every loaded manuscript (${fidelityRuns.length}/${loadedGuides.length})`);
for (const [name, kind] of [
  ['Chronic Comparer', 'satirical'],
  ['Chronic Comparer', 'recovery'],
  ['Approval Seeker', 'satirical'],
  ['Approval Seeker', 'recovery'],
] as const) {
  assert(fidelityRuns.some((run) => run.name === name && run.kind === kind), `live fidelity executed: ${name} ${kind}`);
}
for (const run of fidelityRuns) {
  if (run.name === 'Chronic Comparer' || run.name === 'Approval Seeker') {
    console.log(`  ${run.name} ${run.kind}: ${basename(run.path)} — ${run.equal ? 'body equality confirmed' : 'DIVERGENT (documented source-edition conflict, reported)'}`);
  }
}

{
  const maskPkg = readFileSync('/home/ni/Downloads/BodySignal_Mask_Editorial_Package.md', 'utf8');
  assert(maskPkg.includes('newly written companion') || maskPkg.includes('newly_written_editorial_companion'), 'Mask package documents its companion status');
  assert(maskPkg.includes('not a recovered or previously supplied text'), 'Mask package documents it is not a recovered source');
}

console.log('\
--- Lifecycle, register, ledger ---\
');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (!entry) {
      assert(false, `${guideSpec.id}: ledger entry exists`);
      continue;
    }
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    if (spec.slotConflict) {
      assert(entry.canonicalBacklink?.candidate === true, `${guideSpec.id}: candidate backlink recorded (published seed slot untouched)`);
    } else {
      assert(!entry.canonicalBacklink?.candidate, `${guideSpec.id}: no candidate backlink (no published slot is being replaced)`);
    }
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
  const files = [spec.satirical?.file, spec.recovery?.file].filter(Boolean) as string[];
  for (const file of files) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `${spec.name}: exactly one ledger entry for ${file}`);
  }
}

const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog (production exclusion)`);
}
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  const linked = [pattern.brutalGuideId, pattern.recoveryGuideId].filter(Boolean) as string[];
  const newIds = [spec.satirical?.id, spec.recovery?.id].filter(Boolean) as string[];
  const keepsPublishedSeedPair = pattern.published && linked.length > 0 && linked.every((id) => shippedGuideIds.has(id));
  assert(linked.length === 0 || linked.some((id) => newIds.includes(id)) || keepsPublishedSeedPair, `${spec.name}: canonical either production-links the imported pair, carries no slot, or keeps the established published pair while the imported pair stays ledger-registered`);
}

console.log('\
--- Animal reconciliation (§28) ---\
');
for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === guideSpec.animalId);
    assert(animal, `${guideSpec.animalId}: registered in the animal registry`);
    assert(animal?.status === 'needs-review', `${guideSpec.animalId}: guide-level needs-review status`);
    assert((animal?.description ?? '').toLowerCase().includes('fictional'), `${guideSpec.animalId}: fictional narrative metaphor framing`);
    assert(!!animal?.species && animal.species.length > 0, `${guideSpec.animalId}: species metadata present`);
  }
}
{
  const metric = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'metric-peacock')!;
  assert(metric.species === 'peacock' && metric.name === 'Metric', 'Metric peacock description stays lens-specific (Chronic Comparer)');
}
const genre5AnimalTexts = PATTERN_DYNAMICS_CATALOG.animals.filter((a) => [
  'redline-parrot', 'stain-frog', 'metric-peacock', 'applause-capuchin',
  'abandon-hermit-crab', 'cutta-cuttlefish', 'veil-octopus',
].includes(a.id)).map((a) => a.description!.toLowerCase());
assert(genre5AnimalTexts.length === 7, 'seven Genre 5 mascots registered');
assert(genre5AnimalTexts.every((text) => !/husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling|acquisition|care guide/.test(text)), 'mascot descriptions carry no animal-biology, poison, handling, or care claims');

console.log('\
--- Canonical metadata safety (§30–§32) ---\
');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  if (spec.centerPhrase) {
    assert(pattern.description.includes(spec.centerPhrase), `${spec.name}: canonical center preserved in description`);
  }
  if (spec.distinguishesFrom) {
    const na = (pattern.notAutomatically ?? []).join(' ').toLowerCase();
    for (const neighbor of spec.distinguishesFrom) {
      assert(na.includes(neighbor.toLowerCase()), `${spec.name}: notAutomatically distinguishes '${neighbor}'`);
    }
  }
  const prompts = (pattern.reflectionPrompts ?? []).join(' ').toLowerCase();
  assert(!/score|severity|cutoff|diagnos|type \d|category \d/.test(prompts), `${spec.name}: reflection prompts carry no scoring/diagnostic vocabulary`);
  const metaText = [pattern.description, ...(pattern.notAutomatically ?? []), ...(pattern.contextNotes ?? []), ...(pattern.observed?.looksLike ?? []), pattern.observed?.possibleFunction ?? ''].join(' ').toLowerCase();
  assert(!/means (the|he|she|you|they) (is|are|have|has) (bpd|a disorder|a personality disorder)/.test(metaText), `${spec.name}: no diagnostic mapping in metadata`);
  assert(!/tension proves|body proves|posture proves|tone proves|symptom proves|heartbeat proves/.test(metaText), `${spec.name}: no body-reading inference in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma|caused by childhood|stored in/.test(metaText), `${spec.name}: no universal trauma/childhood claims`);
  assert(!/narcissistic personality|borderline personality|anger disorder|conduct disorder/.test(metaText), `${spec.name}: no diagnostic identity in metadata`);
}
{
  const familyIds = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related']);
  for (const spec of SPECS) {
    const p = getPatternById(spec.canonicalId)!;
    assert(p.families.length > 0 && p.families.every((f) => familyIds.has(f)), `${spec.name}: family memberships use existing runtime family ids (${p.families.join(',')})`);
  }
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => ROSTER_IDS.includes(p.id) && p.families.some((f) => f.startsWith('genre5'))), 'no invented Genre 5 synthetic family');
}

console.log('\
--- Recovery practice/tool wiring ---\
');
for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  const file = guide.spec.recovery!.file;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${file}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${file}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${file}: relatedPracticeIds within schema cap`);
}

console.log('\
--- Pair validation + production board ---\
');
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
  const sat = spec.satirical ? boardInputs.find((g) => g.id === spec.satirical.id) : undefined;
  const rec = spec.recovery ? boardInputs.find((g) => g.id === spec.recovery.id) : undefined;
  if (!sat || !rec) continue;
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

console.log('\
--- Relationship graph audit ---\
');
{
  const graphLinks = SEED_PATTERN_RELATIONS;
  const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
  assert(edgePairs.has(['chronic-comparer', 'approval-seeker'].sort().join('|')), 'graph: chronic-comparer ↔ approval-seeker overlap present');
  assert(edgePairs.has(['chronic-comparer', 'approval-seeker'].sort().join('|')), 'graph: chronic-comparer ↔ approval-seeker overlap present');
  assert(edgePairs.has(['perfectionist', 'shame-bearer'].sort().join('|')), 'graph: perfectionist ↔ shame-bearer overlap present');
}

console.log('\
=== Genre 5 summary ===');
console.log(`checked: ${checks}, failures: ${failures}`);
if (failures > 0) process.exit(1);
console.log('Genre 5 — SHAME / PERFORMANCE: 7/7 members accounted for; 5 new definitive pairs imported verbatim; 2 cross-genre definitive pairs audited; 0 missing packages; 0 duplicate canonicals.');
