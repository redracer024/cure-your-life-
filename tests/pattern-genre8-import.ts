/**
 * Genre 8 (META / INTELLECTUALIZATION) handbook import tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'meta-intellectualization' — 9 intended members.
 *
 *   NEW DEFINITIVE PAIR (4): The Intellectualizer, The Handbook Collector,
 *     The Handbook Writer, and The Spiritual Bypasser — all four definitive
 *     editorial packages located in the approved source location, gate-
 *     verified, and imported verbatim (8 manuscripts, needs-review,
 *     unpublished). All four canonicals were REUSED, never re-created; their
 *     centers/distinctions/context were reconciled from the packages. The
 *     Spiritual Bypasser package is an established nested-metadata format
 *     variant (body-derived chapter counts) — pinned explicitly here.
 *   EXISTING DEFINITIVE PAIR (4, audit-only): Over-Explainer (Genre 4 pair),
 *     Doom-Spiraler (Genre 6 pair), Naive One and Fantasy-Prone One (Genre 7
 *     pairs) — ONE canonical and ONE pair each; no re-import, no
 *     re-registration, no lifecycle change, no duplicate guide pairs.
 *   AWAIT SOURCE (1): The Pollyanna — no package or package text exists in
 *     the approved source location after exhaustive search (raw #70,
 *     written-thin). This suite asserts the honest blocker rather than
 *     pretending Genre 8 is complete: 8/9 accounted, 1 Await source, and the
 *     denominator NEVER drops from 9.
 *
 * Source-variant safety (§4/§7): each package resolves with exactly one
 * candidate. The Spiritual Bypasser's nested proposed-metadata yaml (no
 * canonical_name key, no chapter counts) is accepted as an established
 * compatible variant under the same rule that accepted the Genre 7
 * companion-format package: full source truth (identity, center, neighbor
 * distinctions, context limits, animal decision, scored:false, complete
 * marked bodies) with body-derived chapter counts pinned from the bodies.
 *
 * Prose is never rewritten; only mechanical transforms (frontmatter, H1
 * normalization per derived convention, epistemic markers) are allowed and
 * are recomputed in the expectations.
 *
 * Node-side only (tsx). No writes anywhere; no publication actions.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

import { resolveEditorialPackage } from '../content-import/pattern-library/editorialPackageResolver';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternById } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger, editorialStageOf, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { buildHandbookBoard, validateHandbookPair, type BoardGuideInput } from '../content-import/pattern-library/handbookProductionBoard';
import { HANDBOOK_GENRES } from '../content-import/pattern-library/handbook-production-plan';
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';
const DOWNLOADS_DIR = '/home/ni/Downloads';
const INTELLECTUALIZER_PKG = `${DOWNLOADS_DIR}/BodySignal_Intellectualizer_Editorial_Package.md`;
const COLLECTOR_PKG = `${DOWNLOADS_DIR}/BodySignal_Handbook_Collector_Editorial_Package.md`;
const WRITER_PKG = `${DOWNLOADS_DIR}/BodySignal_Handbook_Writer_Editorial_Package.md`;
const BYPASSER_PKG = `${DOWNLOADS_DIR}/BodySignal_Spiritual_Bypasser_Editorial_Package.md`;

type MemberState = 'NEW DEFINITIVE PAIR' | 'EXISTING DEFINITIVE PAIR' | 'AWAIT SOURCE';

interface GuideSpec {
  id: string;
  file: string;
  slug: string;
  title?: string;
  subtitle?: string;
  /** '' = the package sets no mascot and the manuscript must carry no animalId. */
  animalId: string;
  /** Explicit absence pin: the package sets animal_name: null. */
  noAnimal?: boolean;
  sha256?: string;
}

interface MemberSpec {
  name: string;
  canonicalId: string;
  state: MemberState;
  satirical?: GuideSpec;
  recovery?: GuideSpec;
  /** Exact approved package path for live body-fidelity resolution. */
  pkgPath?: string;
  /** Package opens with H1 + paragraph preamble → H1 reinserted as opening ##. */
  h1Convention?: boolean;
  satiricalAnchors?: string[];
  recoveryAnchors?: string[];
  /** Canonical-center phrase that must be present in the canonical description. */
  centerPhrase?: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom?: string[];
  /** Graph edge pairs the package establishes. */
  graphPairs?: [string, string][];
  /** Pre-existing pair imported by an earlier batch (audit-only). */
  preExisting?: {
    status: string;
    published: boolean;
    candidateBacklink: boolean;
  };
}

const SPECS: MemberSpec[] = [
  // ---- NEW DEFINITIVE PAIRS (4) ----
  {
    name: 'The Intellectualizer',
    canonicalId: 'intellectualizer',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: INTELLECTUALIZER_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-intellectualizer-feeling-referred-to-committee',
      file: 'the-feeling-has-been-referred-to-committee.md',
      slug: 'the-feeling-has-been-referred-to-committee',
      title: 'The Feeling Has Been Referred to Committee',
      subtitle: "The Intellectualizer's guide to supplying an impressive answer to a question nobody asked",
      animalId: 'ophelia-octopus',
      sha256: '2db468c154da979aa5183a628e15f517e50a73f00e037ec02e741995555b2078',
    },
    recovery: {
      id: 'recovery-intellectualizer-answer-the-question-your-theory-is-avoiding',
      file: 'answer-the-question-your-theory-is-avoiding.md',
      slug: 'answer-the-question-your-theory-is-avoiding',
      title: 'Answer the Question Your Theory Is Avoiding',
      subtitle: 'Recovery for the Intellectualizer',
      animalId: 'ophelia-octopus',
      sha256: 'a89e75025040b7759663f30294bf1c08a78d42ba82410ceeafc7770413e3ee22',
    },
    satiricalAnchors: [
      'Someone asks how you are doing.',
      '**You explained the lock beautifully. Now deal with the fucking door.**',
    ],
    recoveryAnchors: [
      'Thinking is not the enemy.',
      'Ophelia is fictional. Her jars cannot tell you what you feel',
    ],
    // Seed-era published canonical: the description predates the package but
    // already centers the same substitution (explanation for felt
    // experience); the package center is pinned verbatim in the package gate.
    centerPhrase: 'understanding everything about a feeling while noticing none of it in your body',
    distinguishesFrom: ['Over-Explainer', 'Undersharer', 'Deflector', 'Handbook Collector', 'Handbook Writer'],
    graphPairs: [
      ['intellectualizer', 'the-over-explainer'],
      ['intellectualizer', 'the-undersharer'],
      ['intellectualizer', 'the-mask'],
      ['intellectualizer', 'the-deflector'],
      ['intellectualizer', 'the-handbook-writer'],
      // rel-intellectualizer-handbook-collector pre-dates this batch.
      ['intellectualizer', 'the-handbook-collector'],
    ],
  },
  {
    name: 'The Handbook Collector',
    canonicalId: 'the-handbook-collector',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: COLLECTOR_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-handbook-collector-read-the-manual-never-build-the-shelf',
      file: 'read-the-manual-never-build-the-shelf.md',
      slug: 'read-the-manual-never-build-the-shelf',
      title: 'Read the Manual, Never Build the Shelf',
      subtitle: "The Handbook Collector's guide to owning the instructions for a life you keep postponing",
      animalId: 'appendix-tarantula',
      sha256: 'bcfd31e87f763e8a2290c2186e54781f572d87d02c4ce79def28c627c080cd91',
    },
    recovery: {
      id: 'recovery-handbook-collector-use-one-lesson-before-collecting-the-next',
      file: 'use-one-lesson-before-collecting-the-next.md',
      slug: 'use-one-lesson-before-collecting-the-next',
      title: 'Use One Lesson Before Collecting the Next',
      subtitle: 'Recovery for the Handbook Collector',
      animalId: 'appendix-tarantula',
      sha256: '306d7b4252fdaf599f7ff7c3941ecf092c4a0a030c561ccfd4d1fe27bff868d4',
    },
    satiricalAnchors: [
      'You wanted to build a shelf. You now own six books about shelves',
      'The shelf is still missing.',
    ],
    recoveryAnchors: [
      'Reading is an activity. Buying equipment is an activity.',
      'Appendix is fictional.',
    ],
    centerPhrase: 'counting the preparation as evidence that the separate action has occurred',
    distinguishesFrom: ['Chronic Procrastinator', 'Perfectionist', 'Intellectualizer'],
    graphPairs: [
      ['the-handbook-collector', 'chronic-procrastinator'],
      ['the-handbook-collector', 'perfectionist'],
      ['the-handbook-collector', 'self-saboteur'],
    ],
  },
  {
    name: 'The Handbook Writer',
    canonicalId: 'the-handbook-writer',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: WRITER_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-handbook-writer-everyone-else-is-in-the-book',
      file: 'everyone-else-is-in-the-book.md',
      slug: 'everyone-else-is-in-the-book',
      title: 'Everyone Else Is in the Book',
      subtitle: "The Handbook Writer's guide to giving every room a narrator who mysteriously owes nobody an answer",
      animalId: '',
      noAnimal: true,
      sha256: 'd600b0584a99264e540467508cee4e632a9b58e3970bc599437d4dbdeec7fe6c',
    },
    recovery: {
      id: 'recovery-handbook-writer-write-the-page-make-the-move',
      file: 'write-the-page-make-the-move.md',
      slug: 'write-the-page-make-the-move',
      title: 'Write the Page. Make the Move.',
      subtitle: 'Recovery companion for the Handbook Writer',
      animalId: '',
      noAnimal: true,
      sha256: '5d8f2640dd5176697959fce30e0ee57e4d73bd42780f110a36e2a337c90ec268',
    },
    satiricalAnchors: [
      'You have written an excellent chapter about accountability.',
      '**The sentence is finished. The job it describes is not.**',
    ],
    recoveryAnchors: [
      'Writing is real work.',
      'The keyboard cat is fictional and knows no secret type.',
    ],
    centerPhrase: "claim exemption from examining one's own relevant conduct or to defer a specific needed response",
    distinguishesFrom: ['Intellectualizer', 'Handbook Collector', 'Self-Righteous One'],
    graphPairs: [
      ['the-handbook-writer', 'intellectualizer'],
      ['the-handbook-writer', 'the-handbook-collector'],
      ['the-handbook-writer', 'self-righteous-one'],
      ['the-handbook-writer', 'the-performer'],
      ['the-handbook-writer', 'the-mask'],
    ],
  },
  {
    name: 'The Spiritual Bypasser',
    canonicalId: 'the-spiritual-bypasser',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: BYPASSER_PKG,
    h1Convention: false,
    satirical: {
      id: 'brutal-spiritual-bypasser-complaint-raised-to-a-higher-vibration',
      file: 'the-complaint-has-been-raised-to-a-higher-vibration.md',
      slug: 'the-complaint-has-been-raised-to-a-higher-vibration',
      title: 'The Complaint Has Been Raised to a Higher Vibration',
      subtitle: "How to Turn Every Difficult Conversation Into Somebody Else's Spiritual Homework",
      animalId: 'serenity-butterfly',
      sha256: '04e11c3c54c22699c9cf6586fd9f16153c91716c84ea9b7bad5bf26ac3973d2a',
    },
    recovery: {
      id: 'recovery-spiritual-bypasser-keep-the-practice-answer-the-problem',
      file: 'keep-the-practice-answer-the-problem.md',
      slug: 'keep-the-practice-answer-the-problem',
      title: 'Keep the Practice. Answer the Problem.',
      subtitle: 'Stop using a meaningful belief to avoid a necessary response.',
      animalId: 'serenity-butterfly',
      sha256: '2db2758322c4f84c6e47901eb50714e97b42cb955ae3d165007c0ebd9c44fe6c',
    },
    satiricalAnchors: [
      'Someone has raised a concern.',
      '**Your spiritual vocabulary is not a waiver.**',
    ],
    recoveryAnchors: [
      'You can believe that life has meaning and still admit that something was painful',
      "Stop using it to make reality someone else's problem.",
    ],
    centerPhrase: "sidestep relevant feelings, facts, responsibility, necessary action, or another person's stated experience",
    distinguishesFrom: ['Intellectualizer', 'Escapist', 'Not Angry', 'Self-Righteous One'],
    graphPairs: [
      ['the-spiritual-bypasser', 'intellectualizer'],
      ['the-spiritual-bypasser', 'the-chronic-escapist'],
      ['the-spiritual-bypasser', 'im-not-angry-one'],
      ['the-spiritual-bypasser', 'self-righteous-one'],
    ],
  },
  // ---- EXISTING DEFINITIVE CROSSOVERS (4, audit-only) ----
  {
    name: 'The Over-Explainer',
    canonicalId: 'the-over-explainer',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-over-explainer-appendix', file: 'the-statement-is-somewhere-in-the-appendix.md', slug: 'the-statement-is-somewhere-in-the-appendix', animalId: '' },
    recovery: { id: 'recovery-over-explainer-make-the-point', file: 'make-the-point-let-them-answer.md', slug: 'make-the-point-let-them-answer', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
  {
    name: 'The Doom-Spiraler',
    canonicalId: 'the-doom-spiraler',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-doom-spiraler-sequel', file: 'the-sequel-has-not-happened.md', slug: 'the-sequel-has-not-happened', animalId: '' },
    recovery: { id: 'recovery-doom-spiraler-answer-the-fact', file: 'answer-the-fact-not-the-whole-disaster-film.md', slug: 'answer-the-fact-not-the-whole-disaster-film', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
  {
    name: 'The Naive One',
    canonicalId: 'the-naive-one',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-naive-one-visitor-approved-access', file: 'the-visitor-has-approved-their-own-access.md', slug: 'the-visitor-has-approved-their-own-access', animalId: '' },
    recovery: { id: 'recovery-naive-one-keep-the-kindness', file: 'keep-the-kindness-check-the-terms.md', slug: 'keep-the-kindness-check-the-terms', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
  {
    name: 'The Fantasy-Prone One',
    canonicalId: 'the-fantasy-prone-one',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-fantasy-prone-nobody-else-received-the-script', file: 'nobody-else-received-the-script.md', slug: 'nobody-else-received-the-script', animalId: '' },
    recovery: { id: 'recovery-fantasy-prone-let-the-real-person-answer', file: 'let-the-real-person-answer.md', slug: 'let-the-real-person-answer', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
  // ---- AWAIT SOURCE (1) ----
  {
    name: 'The Pollyanna',
    canonicalId: 'the-pollyanna',
    state: 'AWAIT SOURCE',
  },
];

const ROSTER_IDS = [
  'intellectualizer', 'the-handbook-collector', 'the-handbook-writer', 'the-over-explainer',
  'the-doom-spiraler', 'the-pollyanna', 'the-spiritual-bypasser', 'the-naive-one', 'the-fantasy-prone-one',
];

// ---------------------------------------------------------------------------
// Authority: the production plan itself must carry the nine-member roster.
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (9 members) ---\n');
const genre8 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'meta-intellectualization');
assert(genre8, 'Genre 8 (meta-intellectualization) exists in the production plan');
const planRefs = (genre8?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 9, `Genre 8 carries exactly 9 intended editorial members (${planRefs.length})`);
assert(new Set(planRefs).size === 9, 'no duplicate genre-8 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all nine member ids present in the plan (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
assert(planRefs.every((id) => typeof id === 'string'), 'every Genre 8 ref resolves to a canonical id (no planned refs remain)');
assert((genre8?.refs ?? []).every((ref) => ref.kind === 'canonical'), 'Genre 8 leaves no explicitly-planned refs');
{
  const notes = genre8?.notes ?? '';
  assert(notes.includes('IN PROGRESS'), 'Genre 8 plan note records the in-progress state');
  assert(notes.includes('8/9 accounted'), 'Genre 8 plan note records the 8/9 accounting');
  assert(notes.includes('AWAIT SOURCE: The Pollyanna'), 'Genre 8 plan note records the Pollyanna Await-source blocker');
  assert(notes.toLowerCase().includes('publication remains separately gated'), 'Genre 8 plan note keeps publication separately gated');
  const importedRefs = ['Intellectualizer', 'Handbook Collector', 'Handbook Writer', 'Spiritual Bypasser'];
  for (const refName of importedRefs) {
    const ref = (genre8?.refs ?? []).find((entry) => entry.ref === refName);
    assert((ref?.note ?? '').includes('imported verbatim'), `${refName} plan note records the verbatim import`);
  }
  const pollyRef = (genre8?.refs ?? []).find((entry) => entry.ref === 'Pollyanna');
  assert((pollyRef?.note ?? '').includes('AWAIT SOURCE') && (pollyRef?.note ?? '').includes('no manuscript may be fabricated'), 'Pollyanna plan note keeps the honest blocker');
  for (const refName of ['Over-Explainer', 'Doom-Spiraler', 'Naive One', 'Fantasy-Prone One']) {
    const ref = (genre8?.refs ?? []).find((entry) => entry.ref === refName);
    assert((ref?.note ?? '').includes('audit-only'), `${refName} plan note records audit-only crossover status`);
  }
}

// Nine-member accounting: every member classifies and the counts add to 9.
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 9, 'nine editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 4 && accounting['EXISTING DEFINITIVE PAIR'] === 4 && accounting['AWAIT SOURCE'] === 1,
  `accounting totals: 4 new pairs + 4 existing crossovers + 1 await source = 9: ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the nine-member roster`);
}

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
    if (!existsSync(path)) continue;
    const raw = readFileSync(path, 'utf8');
    const sha256 = createHash('sha256').update(raw, 'utf8').digest('hex');
    const kind = guideSpec === spec.satirical ? 'satirical' as const : 'recovery' as const;
    const result = parseHandbookFile(guideSpec.file, raw, importContext);
    assert(result.status === 'valid' && result.record, `${guideSpec.file}: parses valid (${result.status === 'valid' ? '' : result.errors.map((e) => e.code).join('; ')})`);
    if (result.status !== 'valid' || !result.record) continue;
    loadedGuides.push({ spec, kind, raw, sha256, bodyHash: normalizedBodyHash(raw), parsed: result.record });
  }
}
assert(loadedGuides.length === 16, `16 manuscripts loaded — 4 new pairs (8) + 4 crossover pairs (8) (${loadedGuides.length})`);

// Duplicate audit: no source file claims two guide ids; no guide id claimed by
// two source files; no collision with the runtime guide registry.
{
  const seenFiles = new Set<string>();
  for (const guide of loadedGuides) {
    const file = guide.kind === 'satirical' ? guide.spec.satirical!.file : guide.spec.recovery!.file;
    assert(!seenFiles.has(file), `${file}: claimed exactly once in this batch`);
    seenFiles.add(file);
  }
  const runtimeIds = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id);
  for (const guide of loadedGuides) {
    assert(!runtimeIds.includes(guide.parsed.guide.id), `${guide.parsed.guide.id}: no collision with the runtime guide registry`);
  }
}

// ---------------------------------------------------------------------------
// Package gates — the four new members (§4 gate + §7 variant safety)
// ---------------------------------------------------------------------------

function packageBodyOf(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

console.log('\n--- Package gate (Intellectualizer) ---\n');
{
  const resolution = resolveEditorialPackage(INTELLECTUALIZER_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Intellectualizer package resolves exactly, single candidate (§5) (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(INTELLECTUALIZER_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment', '### Canonical center', '| Neighbor | Distinction |', '### Accuracy and animal', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Intellectualizer'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: The Feeling Has Been Referred to Committee'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Answer the Question Your Theory Is Avoiding'), 'package metadata carries the recovery title');
  assert(raw.includes('animal_name: Ophelia') && raw.includes('animal_character: fictional_octopus'), 'package metadata carries the mascot decision');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes('Repeatedly substituting abstract explanation for a relevant account of one\u2019s experience, a requested response, or a practical choice, particularly when the substitution leaves the original matter unaddressed.')
    || raw.includes("Repeatedly substituting abstract explanation for a relevant account of one's experience, a requested response, or a practical choice, particularly when the substitution leaves the original matter unaddressed."),
    'package carries the canonical center verbatim');
  assert(raw.includes('Ophelia is distinct from Veil in the Mask package'), 'package keeps the mascot-distinctness guardrail');
  const satBody = packageBodyOf(INTELLECTUALIZER_PKG, 'satirical');
  const recBody = packageBodyOf(INTELLECTUALIZER_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

console.log('\n--- Package gate (Handbook Collector) ---\n');
{
  const resolution = resolveEditorialPackage(COLLECTOR_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Collector package resolves exactly, single candidate (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(COLLECTOR_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment', '### Canonical center', '| Neighbor | Distinction |', '### Animal and accuracy', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Handbook Collector'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: Read the Manual, Never Build the Shelf'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Use One Lesson Before Collecting the Next'), 'package metadata carries the recovery title');
  assert(raw.includes('animal_name: Appendix') && raw.includes('animal_character: fictional_chilean_rose_hair_tarantula'), 'package metadata carries the mascot decision');
  assert(raw.includes('source_number: 28_unverified'), 'package keeps the unverified source-number guardrail');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes('Repeatedly accumulating instruction, equipment, frameworks, or recognition in place of a feasible step toward a personally chosen skill or behavioral change, while counting the preparation as evidence that the separate action has occurred.'),
    'package carries the canonical center verbatim');
  const satBody = packageBodyOf(COLLECTOR_PKG, 'satirical');
  const recBody = packageBodyOf(COLLECTOR_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

console.log('\n--- Package gate (Handbook Writer) ---\n');
{
  const resolution = resolveEditorialPackage(WRITER_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Writer package resolves exactly, single candidate (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(WRITER_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment', '### Canonical center and placement', '| Neighbor | Distinction |', '### Animal and source continuity', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Handbook Writer'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: Everyone Else Is in the Book'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Write the Page. Make the Move.'), 'package metadata carries the recovery title');
  assert(raw.includes('animal_name: null') && raw.includes('animal_character: unnamed_fictional_keyboard_cat'), 'package sets animal_name: null (unnamed keyboard cat retained)');
  assert(raw.includes('placement: meta_series_editorial_companion'), 'package records the meta-series companion placement');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes("Using commentary, classification, or creative production about other people's behavior to claim exemption from examining one's own relevant conduct or to defer a specific needed response."),
    'package carries the canonical center verbatim');
  const satBody = packageBodyOf(WRITER_PKG, 'satirical');
  const recBody = packageBodyOf(WRITER_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

console.log('\n--- Package gate (Spiritual Bypasser — established nested-metadata variant) ---\n');
{
  const resolution = resolveEditorialPackage(BYPASSER_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Bypasser package resolves exactly, single candidate (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(BYPASSER_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment', '## Canonical center', '## Key distinctions', '## Context and safety qualifications', '## Animal and title decision', '## Proposed metadata', '## Editorial change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  // Variant pin: nested proposed-metadata yaml instead of the flat package
  // standard — accepted under §7 with full source truth.
  assert(raw.includes('canonical_pattern:'), 'nested metadata block present');
  assert(raw.includes('proposed_id: spiritual_bypasser') && raw.includes('title: The Spiritual Bypasser'), 'nested metadata names the canonical');
  assert(raw.includes('animal_metaphor:') && raw.includes('name: Serenity') && raw.includes('animal: fictional butterfly'), 'nested metadata carries the mascot decision');
  assert(raw.includes('proposed_slug: spiritual-bypasser-brutal'), 'nested metadata carries the satirical slug');
  assert(raw.includes('scored: false'), 'package declares unscored reflection');
  assert(!raw.includes('canonical_name:'), 'variant carries no package-standard canonical_name field (recorded as the compatible variant)');
  assert(!raw.includes('satire_chapters:') && !raw.includes('recovery_chapters:'), 'variant carries no chapter-count keys — counts derive from the bodies');
  assert(raw.includes('The Spiritual Bypasser describes recurring use of spiritual language, practices, explanations, or claimed spiritual standing to sidestep relevant feelings, facts, responsibility, necessary action, or another person\u2019s stated experience.')
    || raw.includes("The Spiritual Bypasser describes recurring use of spiritual language, practices, explanations, or claimed spiritual standing to sidestep relevant feelings, facts, responsibility, necessary action, or another person's stated experience."),
    'package carries the canonical center verbatim');
  assert(raw.includes('not a diagnosis or a judgment about a religion'), 'package keeps the not-a-diagnosis/not-anti-religion framing');
  const satBody = packageBodyOf(BYPASSER_PKG, 'satirical');
  const recBody = packageBodyOf(BYPASSER_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `body-derived satirical chapter count is 8 (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `body-derived recovery chapter count is 12 (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(/^- What specific question, feeling, fact, task, or responsibility did my response address\?$/m.test(raw), 'package carries its own unscored reflection prompts');
}

// ---------------------------------------------------------------------------
// Pollyanna source gate — the honest Await-source blocker (§9/§10/§31)
// ---------------------------------------------------------------------------

console.log('\n--- Pollyanna source gate (Await source) ---\n');
{
  for (const expected of ['BodySignal_Pollyanna_Editorial_Package.md', 'BodySignal_The_Pollyanna_Editorial_Package.md']) {
    const resolution = resolveEditorialPackage(`${DOWNLOADS_DIR}/${expected}`);
    assert(resolution.status === 'missing', `${expected}: package resolution is missing (${resolution.status}${resolution.detail ? `: ${resolution.detail}` : ''})`);
    assert(resolution.path === undefined, `${expected}: missing resolution carries no path`);
  }
  const downloadsHits = readdirSync(DOWNLOADS_DIR).filter((f) => /pollyanna/i.test(f));
  assert(downloadsHits.length === 0, `no Pollyanna file variant anywhere in the approved source location (${downloadsHits.join(', ') || 'none'})`);
  const handbookHits = readdirSync(HANDBOOK_DIR).filter((f) => /pollyanna/i.test(f));
  assert(handbookHits.length === 0, `no Pollyanna manuscript exists in the handbooks directory (${handbookHits.join(', ') || 'none'})`);
  const draftSources = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  assert(!/pollyanna/i.test(draftSources), 'no draft source is registered for the Pollyanna');
  const pollyLedger = ledger.entries.filter((e) => e.canonicalBacklink?.patternId === 'the-pollyanna' || /pollyanna/i.test(e.guideId) || /pollyanna/i.test(e.sourceFile));
  assert(pollyLedger.length === 0, `no ledger entry exists for the Pollyanna (${pollyLedger.length})`);
}

// ---------------------------------------------------------------------------
// Canonical resolution, lifecycle, duplicate audit
// ---------------------------------------------------------------------------

console.log('\n--- Canonical resolution + lifecycle + duplicate audit ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
}
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.status === 'draft' && pattern.editorialReviewRequired === true, `${spec.canonicalId}: reused canonical keeps draft/review-required lifecycle`);
  assert(pattern.published === (spec.canonicalId === 'intellectualizer'), `${spec.canonicalId}: published state ${spec.canonicalId === 'intellectualizer' ? 'stays true (seed-era published canonical metadata coexists with the unpublished pair via the ledger backlink — §28 architecture)' : 'stays false'}`);
  assert(pattern.sourceMaterialStatus === (spec.canonicalId === 'intellectualizer' ? undefined : 'written'),
    spec.canonicalId === 'intellectualizer'
      ? 'intellectualizer: seed-era record predates the sourceMaterialStatus field (its package existence is pinned by the ledger + manuscripts + live fidelity)'
      : `${spec.canonicalId}: sourceMaterialStatus is written now that the definitive package exists`);
  assert((pattern.brutalGuideId ?? '') === '' && (pattern.recoveryGuideId ?? '') === '', `${spec.canonicalId}: canonical record does not production-link the imported pair (pairing lives in the ledger until review completes)`);
}
// Pollyanna lifecycle: canonical metadata exists, manuscript state honest.
{
  const polly = getPatternById('the-pollyanna')!;
  assert(polly.status === 'draft' && polly.published === false, 'Pollyanna canonical stays draft/unpublished');
  assert(polly.sourceMaterialStatus === 'written-thin', 'Pollyanna sourceMaterialStatus stays written-thin (raw #70, no definitive package)');
  assert((polly.brutalGuideId ?? '') === '' && (polly.recoveryGuideId ?? '') === '', 'Pollyanna has no guide pairing');
  assert((polly.animals ?? []).length === 0, 'Pollyanna pattern animals array stays empty (no mascot may be invented from memory)');
}
// No duplicate canonicals under package-proposed alternative ids.
{
  const forbiddenAlternativeIds = [
    'handbook-collector', 'handbook-writer', 'spiritual_bypasser', 'spiritual-bypasser', 'bypasser',
    'the-intellectualizer', 'collector', 'writer', 'pollyanna', 'intellectualiser',
  ];
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), 'no duplicate canonicals under package-proposed alternative ids');
}
// Clinical mappings: none anywhere in the roster.
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
}

// ---------------------------------------------------------------------------
// Fidelity — titles, subtitles, hashes, anchors, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity ---\n');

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

/**
 * H1 title normalization, recomputed exactly as the import convention applies
 * it: the H1 is re-inserted as the opening ## section only when the body
 * follows it with reader-meaningful prose. Both Spiritual Bypasser bodies
 * instead follow the H1 with a level-3 strapline heading, so the H1 stays
 * dropped and the strapline becomes the opening section — no re-insertion.
 */
function h1Reinserted(pkgBody: string): boolean {
  const nonEmpty = pkgBody.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const first = nonEmpty[0] ?? '';
  const second = nonEmpty[1] ?? '';
  return /^#\s+/.test(first) && !/^#{2,4}\s+/.test(second);
}

function expectedNormalizedBody(pkgBody: string): string {
  const lines = normalizePackageBody(pkgBody).split('\n');
  if (h1Reinserted(pkgBody)) {
    const pkgTitle = pkgBody.split('\n').find((line) => /^#\s+/.test(line.trim()))?.trim().replace(/^#\s+/, '') ?? '';
    lines.unshift(`## ${pkgTitle}`);
  }
  return collapse(lines.join('\n'));
}

const fidelityRuns: { name: string; kind: string; equal: boolean }[] = [];
const h1ConventionByMember = new Map<string, number>();

for (const guide of loadedGuides) {
  const g = guide.parsed.guide;
  const guideSpec = guide.kind === 'satirical' ? guide.spec.satirical! : guide.spec.recovery!;
  assert(g.id === guideSpec.id, `${guideSpec.file}: guide id ${g.id}`);
  assert(g.slug === guideSpec.slug, `${guideSpec.file}: slug ${g.slug}`);
  if (guideSpec.title) assert(g.title === guideSpec.title, `${guideSpec.file}: title '${g.title}'`);
  if (guideSpec.subtitle) assert(g.subtitle === guideSpec.subtitle, `${guideSpec.file}: subtitle '${g.subtitle}'`);
  assert(g.patternIds.length === 1 && g.patternIds[0] === guide.spec.canonicalId, `${guideSpec.file}: targets exactly ${guide.spec.canonicalId} (no cross-pairing)`);
  assert(g.published === false, `${guideSpec.file}: published:false`);
  assert(g.editorialReviewRequired === true, `${guideSpec.file}: editorialReviewRequired`);
  assert(g.contentStatus === 'draft', `${guideSpec.file}: source stays at import default 'draft' (ledger carries stage)`);
  const animalId = (g as { animalId?: string }).animalId;
  if (guideSpec.noAnimal) {
    assert(animalId === undefined, `${guideSpec.file}: no animalId in frontmatter (package sets no mascot)`);
  } else if (guideSpec.animalId) {
    assert(animalId === guideSpec.animalId, `${guideSpec.file}: guide mascot animalId ${guideSpec.animalId}`);
  }
  if (guideSpec.sha256) assert(guide.sha256 === guideSpec.sha256, `${guideSpec.file}: source sha256 matches registered hash (${guide.sha256})`);
  assert(guide.bodyHash.length === 64, `${guideSpec.file}: normalized body hash computed`);
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  if (guide.spec.state === 'NEW DEFINITIVE PAIR') {
    assert(sourceNote.includes('Genre 8'), `${guideSpec.file}: sourceNote records the Genre 8 batch`);
  }
  for (const anchor of (guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors) ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
  const frontmatter = guide.raw.split('---')[1] ?? '';
  assert(!/^score(med)?:/m.test(frontmatter), `${guideSpec.file}: no scoring key in frontmatter`);
}

// Live package fidelity for the four new pairs — no source-missing bypass:
// the comparison must EXECUTE for all eight manuscripts.
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  const resolution = resolveEditorialPackage(spec.pkgPath!);
  const resolved = resolution.status === 'exact' || resolution.status === 'variant';
  assert(resolved, `${spec.name}: live package resolution — ${resolution.status}${resolution.path ? ` → ${basename(resolution.path)}` : resolution.detail ? ` (${resolution.detail})` : ''}`);
  if (!resolved) continue;
  let conventionCount = 0;
  for (const guide of loadedGuides.filter((loaded) => loaded.spec.canonicalId === spec.canonicalId)) {
    const pkgRaw = packageBodyOf(resolution.path!, guide.kind);
    if (h1Reinserted(pkgRaw)) conventionCount += 1;
    const expected = expectedNormalizedBody(pkgRaw);
    const actual = collapse(flattenRecord(guide.parsed));
    assert(expected === actual, `${guide.parsed.sourceFile}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
    fidelityRuns.push({ name: spec.name, kind: guide.kind, equal: expected === actual });
  }
  h1ConventionByMember.set(spec.name, conventionCount);
  assert(conventionCount === (spec.h1Convention ? 2 : 0),
    `${spec.name}: H1 convention recomputed from the package bodies (${conventionCount}, expected ${spec.h1Convention ? 2 : 0})`);
}
assert(fidelityRuns.length === 8, `live package fidelity executed for all eight new manuscripts (${fidelityRuns.length}/8)`);

// ---------------------------------------------------------------------------
// Lifecycle, register, ledger
// ---------------------------------------------------------------------------

console.log('\n--- Lifecycle, register, ledger ---\n');

for (const spec of SPECS.filter((entry) => entry.state !== 'AWAIT SOURCE')) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (!entry) {
      assert(false, `${guideSpec.id}: ledger entry exists`);
      continue;
    }
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review (got ${entry.stage})`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    assert((entry.canonicalBacklink?.candidate ?? false) === (spec.preExisting?.candidateBacklink ?? false),
      `${guideSpec.id}: candidate backlink flag preserved (${entry.canonicalBacklink?.candidate ?? false})`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
}

// Exactly one ledger entry per source file across the full roster.
{
  const allFiles = new Set<string>();
  for (const spec of SPECS) {
    for (const g of [spec.satirical, spec.recovery]) if (g) allFiles.add(g.file);
  }
  for (const file of allFiles) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `exactly one ledger entry for ${file} (${sameFile.length})`);
  }
  for (const id of ['intellectualizer', 'the-handbook-collector', 'the-handbook-writer', 'the-spiritual-bypasser', 'the-naive-one', 'the-fantasy-prone-one', 'the-over-explainer', 'the-doom-spiraler']) {
    const entries = ledger.entries.filter((e) => e.canonicalBacklink?.patternId === id);
    assert(entries.length === 2, `exactly two ledger entries for ${id} (${entries.length})`);
  }
}

// Publication states: nothing flipped to published by this batch.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog (production exclusion)`);
}
// Canonical lifecycle preservation for the four pre-existing crossovers.
for (const spec of SPECS.filter((entry) => entry.preExisting)) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.published === spec.preExisting!.published, `${spec.name}: canonical published state preserved (${pattern.published})`);
  assert(pattern.status === spec.preExisting!.status, `${spec.name}: canonical status preserved (${pattern.status})`);
  assert(pattern.editorialReviewRequired === true, `${spec.name}: editorialReviewRequired stays on`);
}

// ---------------------------------------------------------------------------
// Animal reconciliation
// ---------------------------------------------------------------------------

console.log('\n--- Animal reconciliation ---\n');
for (const guide of loadedGuides) {
  const animalId = (guide.parsed.guide as { animalId?: string }).animalId;
  if (!animalId) continue;
  const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === animalId);
  assert(animal, `${animalId}: registered in the animal registry (guide ${guide.parsed.sourceFile})`);
  assert(animal?.status === 'needs-review', `${animalId}: guide-level needs-review status`);
  assert((animal?.description ?? '').toLowerCase().includes('fictional'), `${animalId}: fictional narrative metaphor framing`);
  assert(!!animal?.species && animal.species.length > 0, `${animalId}: species metadata present`);
}
const FORBIDDEN_ANIMAL_CLAIMS = /husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling|acquisition|care guide|fawn response|unicorn biology|tarantula care|butterfly care|octopus care/;
for (const mascotId of ['ophelia-octopus', 'appendix-tarantula', 'serenity-butterfly']) {
  const mascot = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === mascotId);
  assert(!!mascot, `${mascotId}: the package mascot is registered in the actual animal/mascot registry`);
  assert(!FORBIDDEN_ANIMAL_CLAIMS.test((mascot?.description ?? '').toLowerCase()), `${mascotId}: no animal-biology, care, or trauma-response claims`);
}
{
  const ophelia = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'ophelia-octopus');
  assert(ophelia?.displayName === 'Ophelia the Octopus' && ophelia?.species === 'octopus', 'ophelia-octopus: display name and species metadata');
  const appendix = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'appendix-tarantula');
  assert(appendix?.displayName === 'Appendix the Tarantula' && (appendix?.species ?? '').includes('tarantula'), 'appendix-tarantula: display name and species metadata');
  const serenity = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'serenity-butterfly');
  assert(serenity?.displayName === 'Serenity the Butterfly' && serenity?.species === 'butterfly', 'serenity-butterfly: display name and species metadata');
  // §19: mascot identity uniqueness — each id appears exactly once.
  for (const id of ['ophelia-octopus', 'appendix-tarantula', 'serenity-butterfly']) {
    assert(PATTERN_DYNAMICS_CATALOG.animals.filter((a) => a.id === id).length === 1, `${id}: unique mascot id`);
  }
  // §15: mascots live in the animal registry, never in the pattern array.
  for (const id of ['intellectualizer', 'the-handbook-collector', 'the-handbook-writer', 'the-spiritual-bypasser']) {
    assert((getPatternById(id)?.animals ?? []).length === 0, `${id}: pattern-definition animals array stays empty (mascot registered in the animal registry only)`);
  }
  // The Handbook Writer's package sets animal_name: null — the registry must
  // carry NO keyboard-cat mascot invention.
  assert(!SEED_PATTERN_ANIMALS.some((a) => a.id.includes('keyboard') || a.displayName.toLowerCase().includes('keyboard')), 'no keyboard-cat mascot is invented for the Handbook Writer (package sets animal_name: null)');
  // Cross-registry lineage pins: the SOURCE_ANIMALS registry keeps its own
  // records for the raw-inventory metaphors; ids never collide.
  assert(!PATTERN_DYNAMICS_CATALOG.animals.some((a) => a.id === 'animal-ophelia-octopus'), 'the source-animal registry record for the-observer never rides into the guide mascot registry');
}

// ---------------------------------------------------------------------------
// Canonical metadata safety
// ---------------------------------------------------------------------------

console.log('\n--- Canonical metadata safety ---\n');
const FAMILY_IDS = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related']);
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
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma|caused by childhood|stored in/.test(metaText), `${spec.name}: no universal trauma/childhood claims in metadata`);
  assert(!/narcissistic personality|borderline personality|anger disorder|conduct disorder|psychosis|delusional|mania|adhd|autism/.test(metaText), `${spec.name}: no diagnostic identity in metadata`);
  assert(pattern.families.length > 0 && pattern.families.every((f) => FAMILY_IDS.has(f)), `${spec.name}: family memberships use existing runtime family ids (${pattern.families.join(',')})`);
  assert(!pattern.families.includes('meta-intellectualization' as never), `${spec.name}: the editorial genre id is never used as a runtime family`);
}
assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => (p.families as string[]).includes('meta-intellectualization')), 'no pattern carries the editorial genre id as a family');

// Reality/context guardrails from the packages survive in the records.
{
  const intContext = (getPatternById('intellectualizer')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(intContext.includes('function in the specific interaction matters'), 'Intellectualizer contextNotes keep the function-over-vocabulary guardrail');
  assert(intContext.includes('some clinical conditions'), 'Intellectualizer contextNotes keep the clinical-overlap disclaimer');
  const collectorNa = (getPatternById('the-handbook-collector')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(collectorNa.includes('lack of access, health limitations'), 'Collector distinctions keep the capacity/access guardrail');
  assert(collectorNa.includes('rest and private reflection'), 'Collector distinctions keep the rest-is-not-failure guardrail');
  const collectorContext = (getPatternById('the-handbook-collector')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(collectorContext.includes('practical contradiction must be shown'), 'Collector contextNotes keep the show-the-contradiction guardrail');
  const writerNa = (getPatternById('the-handbook-writer')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(writerNa.includes('does not require autobiographical disclosure'), 'Writer distinctions keep the no-compulsory-memoir guardrail');
  assert(writerNa.includes('can be valuable'), 'Writer distinctions keep the writing-is-valuable guardrail');
  const writerContext = (getPatternById('the-handbook-writer')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(writerContext.includes('motives are not inferred from craft or privacy'), 'Writer contextNotes keep the no-motive-inference guardrail');
  const bypasserNa = (getPatternById('the-spiritual-bypasser')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(bypasserNa.includes('spirituality, religion, meditation'), 'Bypasser distinctions keep the spirituality-is-not-the-pattern guardrail');
  assert(bypasserNa.includes('freely chosen forgiveness'), 'Bypasser distinctions keep the freely-chosen-forgiveness guardrail');
  const bypasserContext = (getPatternById('the-spiritual-bypasser')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(bypasserContext.includes('responsibility for inflicted harm'), 'Bypasser contextNotes keep the harm-responsibility guardrail');
  assert(bypasserContext.includes('not replaced by spiritual practice'), 'Bypasser contextNotes keep the practical-needs guardrail');
}

// ---------------------------------------------------------------------------
// Separation pins — the meta cluster never collapses
// ---------------------------------------------------------------------------

console.log('\n--- Meta cluster separation ---\n');
{
  const int = getPatternById('intellectualizer')!;
  const collector = getPatternById('the-handbook-collector')!;
  const writer = getPatternById('the-handbook-writer')!;
  const bypasser = getPatternById('the-spiritual-bypasser')!;
  assert(int.description !== collector.description && int.description !== writer.description && int.description !== bypasser.description, 'all four canonicals keep distinct centers');
  assert(collector.description.includes('accumulating instruction'), 'Collector centers acquisition-as-implementation');
  assert(writer.description.includes('claim exemption'), 'Writer centers commentary-as-exemption');
  assert(bypasser.description.includes('spiritual'), 'Bypasser centers spiritual framing');
  assert(!int.description.includes('spiritual'), 'Intellectualizer does not absorb the Bypasser center');
  assert(!bypasser.description.includes('accumulating instruction'), 'Bypasser does not absorb the Collector center');
  assert(!/daydream|imagined script/i.test(writer.description), 'Writer is not reduced to fantasy rehearsal');
  assert(int.families.includes('meta-intellectualization-observer'), 'Intellectualizer keeps its meta family');
  assert(collector.families.includes('identity'), 'Collector keeps its identity family');
  assert(bypasser.families.includes('fawn-appeasement-self-erasure'), 'Bypasser keeps its fawn family lineage');
}

// ---------------------------------------------------------------------------
// Recovery practice/tool wiring
// ---------------------------------------------------------------------------

console.log('\n--- Recovery practice/tool wiring ---\n');
for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  const file = guide.spec.recovery!.file;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${file}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${file}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${file}: relatedPracticeIds within schema cap`);
}

// ---------------------------------------------------------------------------
// Pair validation + production board
// ---------------------------------------------------------------------------

console.log('\n--- Pair validation + production board ---\n');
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

for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  const pattern = getPatternById(spec.canonicalId)!;
  const sat = boardInputs.find((g) => g.id === spec.satirical!.id);
  const rec = boardInputs.find((g) => g.id === spec.recovery!.id);
  if (!sat || !rec) {
    assert(false, `${spec.name}: both board inputs present`);
    continue;
  }
  const validation = validateHandbookPair({
    pattern,
    satirical: { ...sat, stage: 'needs-review', kind: 'satirical', origin: 'imported', contentType: 'brutal-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.satirical!.id } } as never,
    recovery: { ...rec, stage: 'needs-review', kind: 'recovery', origin: 'imported', contentType: 'recovery-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.recovery!.id } } as never,
    knownAnimalIds: importContext.knownAnimalIds!,
    allImported: boardInputs,
  });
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
const boardRow = (patternId: string): { productionStatus?: string } | undefined =>
  ((board.rows ?? []) as { patternId?: string; productionStatus?: string }[]).find((row) => row.patternId === patternId);
let importedRows = 0;
for (const spec of SPECS.filter((entry) => entry.state !== 'AWAIT SOURCE')) {
  const row = boardRow(spec.canonicalId);
  assert(!!row, `${spec.name}: production board carries a row`);
  assert(!!row && row.productionStatus === 'imported-needs-review', `${spec.name}: production board derives imported-needs-review (${row?.productionStatus})`);
  if (row?.productionStatus === 'imported-needs-review') importedRows += 1;
}
assert(importedRows === 8, `board shows 8 imported-needs-review members (${importedRows})`);
{
  const pollyRow = boardRow('the-pollyanna');
  assert(!!pollyRow, 'Pollyanna: production board carries a row (never hidden to make the roster look complete)');
  assert(pollyRow?.productionStatus === 'not-started', `Pollyanna: production board stays not-started / Await source (${pollyRow?.productionStatus})`);
}

// ---------------------------------------------------------------------------
// Relationship graph
// ---------------------------------------------------------------------------

console.log('\n--- Relationship graph ---\n');
const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
let newEdgesPresent = 0;
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  for (const [a, b] of spec.graphPairs ?? []) {
    const present = edgePairs.has([a, b].sort().join('|'));
    assert(present, `graph: ${a} ↔ ${b} relation present`);
    if (present) newEdgesPresent += 1;
  }
}
assert(newEdgesPresent === 18, `all 18 spec relation pairs present — 16 new + the pre-existing intellectualizer ↔ collector + the intellectualizer ↔ writer pair asserted from both member specs (${newEdgesPresent})`);
// §25: this batch added edges touching a crossover member ONLY where a Genre
// 8 package's own neighbor table establishes the relation — the
// Intellectualizer package lists Over-Explainer, so rel-intellectualizer-
// over-explainer is package-established, not manufactured from shared genre
// membership. Nothing else may touch the four crossover members.
{
  const crossoverIds = new Set(['the-over-explainer', 'the-doom-spiraler', 'the-naive-one', 'the-fantasy-prone-one']);
  const genre8EdgeIds = [
    'rel-intellectualizer-over-explainer', 'rel-intellectualizer-undersharer', 'rel-intellectualizer-mask',
    'rel-intellectualizer-deflector', 'rel-intellectualizer-writer', 'rel-collector-procrastinator',
    'rel-collector-perfectionist', 'rel-collector-self-saboteur', 'rel-writer-collector',
    'rel-writer-self-righteous', 'rel-writer-performer', 'rel-writer-mask', 'rel-bypasser-intellectualizer',
    'rel-bypasser-escapist', 'rel-bypasser-im-not-angry', 'rel-bypasser-self-righteous',
  ];
  const crossoverTouchingAllowlist = new Set(['rel-intellectualizer-over-explainer']);
  for (const link of graphLinks) {
    if (genre8EdgeIds.includes(link.id)) {
      const touchesCrossover = crossoverIds.has(link.fromPatternId) || crossoverIds.has(link.toPatternId);
      if (touchesCrossover) {
        assert(crossoverTouchingAllowlist.has(link.id), `${link.id}: crossover-touching edge must be established by a Genre 8 package neighbor table`);
      }
    }
  }
  assert(crossoverTouchingAllowlist.size === 1, 'exactly one crossover-touching edge is package-established (intellectualizer ↔ over-explainer)');
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}
assert(edgePairs.size < 460, `no full mesh (${edgePairs.size} undirected pairs remains curated)`);
{
  const known = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));
  for (const link of graphLinks) {
    assert(known.has(link.fromPatternId) && known.has(link.toPatternId), `graph: ${link.id} endpoints resolve (${link.fromPatternId} ↔ ${link.toPatternId})`);
  }
  // Package-mentioned neighbors with no canonical record seed nothing (§12).
  assert(!getPatternById('the-hoarder') && !getPatternById('hoarder'), 'no hoarder canonical was invented for the Collector package neighbor row');
  assert(!edgePairs.has(['the-handbook-collector', 'the-hoarder'].sort().join('|')) && !edgePairs.has(['the-handbook-collector', 'hoarder'].sort().join('|')), 'no Collector edge for the Hoarder (no canonical record exists)');
  // The Pollyanna has no package and no package-established relations.
  const { relationCount } = { relationCount: graphLinks.filter((l) => l.fromPatternId === 'the-pollyanna' || l.toPatternId === 'the-pollyanna').length };
  assert(relationCount === 0, `no graph edge was invented for the packageless Pollyanna (${relationCount})`);
}

// ---------------------------------------------------------------------------
// Draft-source registration (structural — the module is Vite-only)
// ---------------------------------------------------------------------------

console.log('\n--- Draft source registration ---\n');
{
  const draftSources = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  const registered = [
    'the-feeling-has-been-referred-to-committee.md',
    'answer-the-question-your-theory-is-avoiding.md',
    'read-the-manual-never-build-the-shelf.md',
    'use-one-lesson-before-collecting-the-next.md',
    'everyone-else-is-in-the-book.md',
    'write-the-page-make-the-move.md',
    'the-complaint-has-been-raised-to-a-higher-vibration.md',
    'keep-the-practice-answer-the-problem.md',
  ];
  for (const file of registered) {
    const occurrences = draftSources.split(file).length - 1;
    assert(occurrences === 2, `${file}: registered exactly once as an import and once as an array entry (${occurrences} occurrences)`);
  }
}

// ---------------------------------------------------------------------------
// Closeout accounting
// ---------------------------------------------------------------------------

console.log('\n--- Genre 8 CLOSEOUT: 8/9 accounted, 1 Await source ---\n');
for (const spec of SPECS) console.log(' ', `${spec.name}: ${spec.state}`);
assert(SPECS.length === 9, `accounted-for members = ${SPECS.length}/9`);
assert(accounting['NEW DEFINITIVE PAIR'] + accounting['EXISTING DEFINITIVE PAIR'] === 8, 'eight members are accounted for with definitive sources');
assert(accounting['AWAIT SOURCE'] === 1, 'exactly one member remains Await source (the Pollyanna)');
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  assert(!!spec.pkgPath && existsSync(spec.pkgPath), `${spec.name}: definitive package present at the approved location`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
