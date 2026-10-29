/**
 * Genre 6 (ESCAPE / REGULATION) handbook import tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'escape-regulation' — 11 intended members.
 *
 *   NEW DEFINITIVE PAIR (9): Workaholic, Chronic Procrastinator, Chronic
 *     Binger (authorized promotion, raw #32), Doom-Spiraler, Restrictor,
 *     Over-Exerciser, Saboteur, Self-Saboteur (authorized promotion, raw #93),
 *     Chronic Insomniac
 *   CROSS-GENRE DEFINITIVE PAIR (2, audit-only): Chronic Escapist (Genre 1
 *     pair), Emotional Flooder (Genre 3 primary; Genre 6 keeps the teaching
 *     crossover lens) — ONE canonical, ONE pair each, no duplication
 *
 * 18 manuscripts (9 pairs) were imported verbatim from the completed
 * editorial packages in /home/ni/Downloads/ and registered needs-review
 * through the validated promotion CLI. Prose is never rewritten; only
 * mechanical transforms (frontmatter, H1 title normalization to the opening
 * ## section heading, epistemic markers) are allowed and are recomputed in
 * the expectations. No heading in this batch exceeded the 120-char schema
 * cap, so no strapline shortening applies.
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
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';
import { GENRE6_DRAFT_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/expansion';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';

type MemberState = 'NEW DEFINITIVE PAIR' | 'CROSS-GENRE DEFINITIVE PAIR';

interface GuideSpec {
  id: string;
  file: string;
  slug: string;
  title: string;
  subtitle: string;
  animalId: string;
  sha256: string;
  coreTheme?: string;
}

interface MemberSpec {
  name: string;
  canonicalId: string;
  state: MemberState;
  satirical?: GuideSpec;
  recovery?: GuideSpec;
  /** Exact approved package path for live body-fidelity resolution. */
  pkgPath?: string;
  satiricalAnchors?: string[];
  recoveryAnchors?: string[];
  /** Canonical-center phrase that must be present in the canonical description. */
  centerPhrase?: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom?: string[];
  /** Graph edge pairs the packages establish. */
  graphPairs?: [string, string][];
  /** Pre-existing cross-genre pair (audit-only; no manuscript change allowed). */
  preExistingPair?: { satiricalId: string; recoveryId: string; expectedStage: 'needs-review' | 'approved' };
  /** Authorized canonical promotion under this closeout. */
  promotion?: boolean;
}

const SPECS: MemberSpec[] = [
  {
    name: 'Workaholic',
    canonicalId: 'the-workaholic',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Workaholic_Editorial_Package.md',
    satirical: {
      id: 'brutal-workaholic-one-more-thing',
      file: 'one-more-thing-until-there-is-nothing-else.md',
      slug: 'one-more-thing-until-there-is-nothing-else',
      title: 'One More Thing, Until There Is Nothing Else',
      subtitle: "The Workaholic's guide to constructing an excellent life and never becoming available to live in it",
      animalId: 'bucky-beaver',
      sha256: '068303f999c4bf0c90569d931d3338080201afe4cdb2fcc804c06d771b700153',
    },
    recovery: {
      id: 'recovery-workaholic-give-an-ending',
      file: 'give-work-an-ending.md',
      slug: 'give-work-an-ending',
      title: 'Give Work an Ending',
      subtitle: 'Recovery for the Workaholic',
      animalId: 'bucky-beaver',
      sha256: 'b1247f813c5a2fd48091055009dc0e82af1c472fa98a88b231cd313d9d1f2dde',
      coreTheme: 'Define the required work, set a feasible ending, and separate necessary duties from self-added extension',
    },
    satiricalAnchors: ['constructing an excellent life and never becoming available to live in it'],
    recoveryAnchors: ['Recovery for the Workaholic'],
    centerPhrase: 'difficulty honoring feasible stopping points',
    distinguishesFrom: ['Overloaded One', 'Perfectionist', 'Chronic Escapist', 'Necessary intensive work'],
    graphPairs: [['the-workaholic', 'the-over-exerciser']],
  },
  {
    name: 'Chronic Procrastinator',
    canonicalId: 'chronic-procrastinator',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Chronic_Procrastinator_Editorial_Package.md',
    satirical: {
      id: 'brutal-procrastinator-excellent-business-plan',
      file: 'tomorrow-has-an-excellent-business-plan.md',
      slug: 'tomorrow-has-an-excellent-business-plan',
      title: 'Tomorrow Has an Excellent Business Plan',
      subtitle: "The Chronic Procrastinator's guide to becoming thoroughly prepared for an action that remains scheduled in another century",
      animalId: 'sid-sloth',
      sha256: '5f35491db685354c78a550d5692f85766b0d17306e2555bc5e4d29cd96cb0cf4',
    },
    recovery: {
      id: 'recovery-procrastinator-next-action',
      file: 'name-the-next-action-do-that-part.md',
      slug: 'name-the-next-action-do-that-part',
      title: 'Name the Next Action. Do That Part.',
      subtitle: 'Recovery for the Chronic Procrastinator',
      animalId: 'sid-sloth',
      sha256: '8abd76e23867232357a6762884e4fa40a03df2b6ec0c50e813aac198f5d559e6',
      coreTheme: 'Name the actual barrier and replace the project with one feasible next action you can begin',
    },
    satiricalAnchors: ['becoming thoroughly prepared for an action that remains scheduled in another century'],
    recoveryAnchors: ['Recovery for the Chronic Procrastinator'],
    centerPhrase: 'repeatedly delaying an intended or necessary task despite anticipating meaningful costs',
    distinguishesFrom: ['Perfectionist', 'Withdrawn One', 'Chronic Escapist', 'Deliberate postponement'],
  },
  {
    name: 'Chronic Binger',
    canonicalId: 'chronic-binger',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    pkgPath: '/home/ni/Downloads/BodySignal_Chronic_Binger_Editorial_Package.md',
    satirical: {
      id: 'brutal-binger-one-more-tomorrow',
      file: 'one-more-with-tomorrow-paying.md',
      slug: 'one-more-with-tomorrow-paying',
      title: 'One More, With Tomorrow Paying',
      subtitle: "The Chronic Binger's guide to extending the session while the cost quietly applies for a forwarding address",
      animalId: 'session-locust',
      sha256: '2c08ea86e64f3cf5cbfde72a34c4d98483f4e2886e0d44b7ea6279c79bdab1b4',
    },
    recovery: {
      id: 'recovery-binger-name-the-behavior',
      file: 'name-the-behavior-use-the-right-help.md',
      slug: 'name-the-behavior-use-the-right-help',
      title: 'Name the Behavior. Use the Right Help.',
      subtitle: 'Recovery for the Chronic Binger',
      animalId: 'session-locust',
      sha256: 'add4778d9a74ead708493fa064d62243632481d65fec0386c322c96789fe31da',
      coreTheme: 'Name the specific behavior and its real consequences, then use help that matches the domain',
    },
    satiricalAnchors: ['extending the session while the cost quietly applies for a forwarding address'],
    recoveryAnchors: ['Recovery for the Chronic Binger'],
    centerPhrase: 'difficult to control or exceed intended bounds and produce meaningful consequences',
    distinguishesFrom: ['Screen Addict', 'Chronic Escapist', 'Chronic Comparer', 'Binge eating concern', 'Alcohol or other substance concern', 'Deliberate enjoyment'],
    graphPairs: [['chronic-binger', 'the-chronic-escapist']],
  },
  {
    name: 'Chronic Escapist',
    canonicalId: 'the-chronic-escapist',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    preExistingPair: { satiricalId: 'brutal-chronic-escapist-leave-every-room', recoveryId: 'recovery-chronic-escapist-finish-the-decision', expectedStage: 'needs-review' },
    centerPhrase: 'shifting attention or involvement into absorbing alternatives',
    distinguishesFrom: ['The Avoider', 'Procrastination', 'Protective exit', 'Clinical substitution'],
  },
  {
    name: 'Doom-Spiraler',
    canonicalId: 'the-doom-spiraler',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Doom_Spiraler_Editorial_Package.md',
    satirical: {
      id: 'brutal-doom-spiraler-sequel',
      file: 'the-sequel-has-not-happened.md',
      slug: 'the-sequel-has-not-happened',
      title: 'The Sequel Has Not Happened',
      subtitle: "The Doom-Spiraler's guide to screening an entire catastrophe from one piece of incomplete information",
      animalId: 'thistle-rabbit',
      sha256: '6ce2bb642808f7a18a2afad4aa00f293d34ef9becf59905d4f9276ff433c7931',
    },
    recovery: {
      id: 'recovery-doom-spiraler-answer-the-fact',
      file: 'answer-the-fact-not-the-whole-disaster-film.md',
      slug: 'answer-the-fact-not-the-whole-disaster-film',
      title: 'Answer the Fact, Not the Whole Disaster Film',
      subtitle: 'Recovery for the Doom-Spiraler',
      animalId: 'thistle-rabbit',
      sha256: '6e0b30a122f0240b4ce79c4a262bb7ce77fac8d1f0e35019e87c15ba1ac836d4',
      coreTheme: 'Anchor to the fact, mark where information ended, and choose the response the situation requires',
    },
    satiricalAnchors: ['screening an entire catastrophe from one piece of incomplete information'],
    recoveryAnchors: ['Recovery for the Doom-Spiraler'],
    centerPhrase: 'repeatedly elaborating a threat or uncertainty into an increasingly catastrophic chain',
    distinguishesFrom: ['Hypervigilant One', 'Negative Nelly', 'Anxious Clinger', 'Appropriate risk planning'],
    graphPairs: [['the-doom-spiraler', 'hypervigilant-one'], ['the-doom-spiraler', 'negative-nelly']],
  },
  {
    name: 'Restrictor',
    canonicalId: 'the-restrictor',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Restrictor_Editorial_Package.md',
    satirical: {
      id: 'brutal-restrictor-permission-denied',
      file: 'permission-has-been-denied-again.md',
      slug: 'permission-has-been-denied-again',
      title: 'Permission Has Been Denied Again',
      subtitle: "The Restrictor's guide to building a rule system so disciplined that nothing useful can get approved",
      animalId: 'rule-spider',
      sha256: '39a901a003ec0f466928741ac617317745db47440136bc41c9f17f77f706cf3a',
    },
    recovery: {
      id: 'recovery-restrictor-review-the-rule',
      file: 'review-the-rule-meet-the-need.md',
      slug: 'review-the-rule-meet-the-need',
      title: 'Review the Rule. Meet the Need.',
      subtitle: 'Recovery for the Restrictor',
      animalId: 'rule-spider',
      sha256: '86d5465f644a965fa9e3e28189cef00d0d07539b1760e70725f5ba9ed29e5188',
      coreTheme: 'Review what the rule withholds, give legitimate needs a real route, and keep rules revisable',
    },
    satiricalAnchors: ['building a rule system so disciplined that nothing useful can get approved'],
    recoveryAnchors: ['Recovery for the Restrictor'],
    centerPhrase: 'rigidly withholding legitimate needs or valued activities under self-imposed rules',
    distinguishesFrom: ['Perfectionist', 'Over-Exerciser', 'Chosen or required limits'],
    graphPairs: [['the-restrictor', 'the-over-exerciser']],
  },
  {
    name: 'Over-Exerciser',
    canonicalId: 'the-over-exerciser',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Over_Exerciser_Editorial_Package.md',
    satirical: {
      id: 'brutal-over-exerciser-rest-day',
      file: 'the-rest-day-has-been-rescheduled-again.md',
      slug: 'the-rest-day-has-been-rescheduled-again',
      title: 'The Rest Day Has Been Rescheduled Again',
      subtitle: "The Over-Exerciser's guide to making a training plan so dedicated that its own recovery requirements cannot get an appointment",
      animalId: 'hammers-hamster',
      sha256: '6d7cfa5a869b336384414a2391df29a1210014b8d1bf9b9029dc139ba6291557',
    },
    recovery: {
      id: 'recovery-over-exerciser-train-for-purpose',
      file: 'train-for-a-purpose-stop-paying-with-yourself.md',
      slug: 'train-for-a-purpose-stop-paying-with-yourself',
      title: 'Train for a Purpose. Stop Paying With Yourself.',
      subtitle: 'Recovery for the Over-Exerciser',
      animalId: 'hammers-hamster',
      sha256: '5caad4fe4f399d278d040c737d65141c92a3dd7a0f9435aa8832c3de391a8cba',
      coreTheme: 'Train for a stated purpose while health, recovery, and nourishment keep real authority',
    },
    satiricalAnchors: ['training plan so dedicated that its own recovery requirements cannot get an appointment'],
    recoveryAnchors: ['Recovery for the Over-Exerciser'],
    centerPhrase: 'persistently rigid, difficult to reduce or stop',
    distinguishesFrom: ['Restrictor', 'Perfectionist', 'Workaholic', 'Training, rehabilitation, or enjoyable movement'],
  },
  {
    name: 'Saboteur',
    canonicalId: 'the-saboteur',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Saboteur_Editorial_Package.md',
    satirical: {
      id: 'brutal-saboteur-fire-plan',
      file: 'the-fire-was-not-in-the-original-plan.md',
      slug: 'the-fire-was-not-in-the-original-plan',
      title: 'The Fire Was Not in the Original Plan',
      subtitle: "The Saboteur's guide to creating the evidence for a conclusion you announced before anything happened",
      animalId: 'bandit-ferret',
      sha256: '66fd433da25a2200ee469ae0b98acb4848f8e2d780db43f7a1aa317b477bce0f',
    },
    recovery: {
      id: 'recovery-saboteur-stop-the-damage',
      file: 'stop-the-damage-make-the-actual-decision.md',
      slug: 'stop-the-damage-make-the-actual-decision',
      title: 'Stop the Damage. Make the Actual Decision.',
      subtitle: 'Recovery for the Saboteur',
      animalId: 'bandit-ferret',
      sha256: '0d26ed6d6800304d6aecc10ccdd8995a158b966bad9f93bd847d6a59433b1e28',
      coreTheme: 'Stop the specific damage, name the actual decision, and accept consequences without a theory',
    },
    satiricalAnchors: ['creating the evidence for a conclusion you announced before anything happened'],
    recoveryAnchors: ['Recovery for the Saboteur'],
    centerPhrase: 'undermines an explicitly wanted relationship or opportunity',
    distinguishesFrom: ['Self-Saboteur', 'Avoider', 'Pendulum', 'Appropriate exit'],
  },
  {
    name: 'Self-Saboteur',
    canonicalId: 'self-saboteur',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    pkgPath: '/home/ni/Downloads/BodySignal_Self_Saboteur_Editorial_Package.md',
    satirical: {
      id: 'brutal-self-saboteur-good-explanation',
      file: 'the-obstacle-has-a-very-good-explanation.md',
      slug: 'the-obstacle-has-a-very-good-explanation',
      title: 'The Obstacle Has a Very Good Explanation',
      subtitle: "The Self-Saboteur's guide to protecting an excellent intention from contact with a completed action",
      animalId: 'audit-opossum',
      sha256: '4b1f701234b7858a0f9b16fd61d2071af181a3e1f842f7f176d5cf51bed8e0b8',
    },
    recovery: {
      id: 'recovery-self-saboteur-find-the-point',
      file: 'find-the-point-you-can-change.md',
      slug: 'find-the-point-you-can-change',
      title: 'Find the Point You Can Change',
      subtitle: 'Recovery for the Self-Saboteur',
      animalId: 'audit-opossum',
      sha256: 'c553a86b514a95ccac5120225928ca6029023111eff99de6885f23294f4cb763',
      coreTheme: 'Examine the conflict between the chosen goal and the action, then do the available part',
    },
    satiricalAnchors: ['protecting an excellent intention from contact with a completed action'],
    recoveryAnchors: ['Recovery for the Self-Saboteur'],
    centerPhrase: 'conflict with a personally chosen goal',
    distinguishesFrom: ['Chronic Procrastinator', 'Perfectionist', 'The Saboteur', 'Rational reprioritization'],
    graphPairs: [['self-saboteur', 'the-saboteur'], ['self-saboteur', 'chronic-procrastinator']],
  },
  {
    name: 'Emotional Flooder',
    canonicalId: 'emotional-flooder',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    preExistingPair: { satiricalId: 'brutal-emotional-flooder-house-with-no-drain', recoveryId: 'recovery-emotional-flooder-stop-adding-water', expectedStage: 'needs-review' },
    centerPhrase: 'emotional overwhelm substantially disrupts an exchange or decision',
    distinguishesFrom: ['The Anxious Clinger', 'Ordinary distress', 'Coercion or abuse'],
  },
  {
    name: 'Chronic Insomniac',
    canonicalId: 'the-chronic-insomniac',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: '/home/ni/Downloads/BodySignal_Chronic_Insomniac_Editorial_Package.md',
    satirical: {
      id: 'brutal-insomniac-bedside-review',
      file: 'the-bedside-performance-review.md',
      slug: 'the-bedside-performance-review',
      title: 'The Bedside Performance Review',
      subtitle: 'A satirical guide to appointing a management team for a process that does not obey management',
      animalId: 'ollie-owl',
      sha256: '98133969ea0233cc5f44b93ea3a9312a320e619aa6502c9800a254af824253d9',
    },
    recovery: {
      id: 'recovery-insomniac-stop-prosecuting',
      file: 'stop-prosecuting-your-sleep-get-the-right-help.md',
      slug: 'stop-prosecuting-your-sleep-get-the-right-help',
      title: 'Stop Prosecuting Your Sleep. Get the Right Help.',
      subtitle: 'Recovery companion for difficulty sleeping',
      animalId: 'ollie-owl',
      sha256: '9f63c0900d2f9a4d23759da94339cf63b911ceebe938c26cb9608c24c3aabf0e',
      coreTheme: 'Support sleep difficulty accurately without prosecution, verdicts, or invented causes',
    },
    satiricalAnchors: ['appointing a management team for a process that does not obey management'],
    recoveryAnchors: ['Recovery companion for difficulty sleeping'],
    centerPhrase: 'added sleep pressure, repeated monitoring, and unhelpful responses to difficulty sleeping',
    distinguishesFrom: ['Night Owl or bedtime postponement', 'Hypervigilant One', 'Workaholic', 'Appropriate adaptation'],
    graphPairs: [['the-chronic-insomniac', 'the-workaholic']],
  },
];

// ---------------------------------------------------------------------------
// Authority: the production plan itself must carry the eleven-member roster.
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (11 members) ---\n');
const genre6 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'escape-regulation');
assert(genre6, 'Genre 6 (escape-regulation) exists in the production plan');
const planRefs = (genre6?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 11, `Genre 6 carries exactly 11 intended editorial members (${planRefs.length})`);
const ROSTER_IDS = [
  'the-workaholic', 'chronic-procrastinator', 'chronic-binger', 'the-chronic-escapist',
  'the-doom-spiraler', 'the-restrictor', 'the-over-exerciser', 'the-saboteur',
  'self-saboteur', 'emotional-flooder', 'the-chronic-insomniac',
];
assert(new Set(planRefs).size === 11, 'no duplicate genre-6 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all eleven member ids present in the plan (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
assert(planRefs.every((id) => typeof id === 'string'), 'every Genre 6 ref resolves to a canonical id (no planned refs remain)');
assert((genre6?.refs ?? []).every((ref) => ref.kind === 'canonical'), 'Genre 6 leaves no explicitly-planned refs after the authorized closeout');
assert((genre6?.notes ?? '').includes('EDITORIALLY COMPLETE') && (genre6?.notes ?? '').includes('11'), 'Genre 6 plan note documents the complete closeout (11 members)');
// Promotions resolve exactly once across all genres (many-to-many membership elsewhere, never twice here).
assert(HANDBOOK_GENRES.flatMap((g) => g.refs).filter((entry) => entry.targetPatternId === 'chronic-binger').length === 1, 'chronic-binger resolves once in the plan');
assert(HANDBOOK_GENRES.flatMap((g) => g.refs).filter((entry) => entry.targetPatternId === 'self-saboteur').length === 1, 'self-saboteur resolves once in the plan');
// The open human merge review between self-saboteur and the-saboteur stays recorded — no merge happened.
{
  const selfRef = (genre6?.refs ?? []).find((entry) => entry.ref === 'Self-Saboteur');
  assert((selfRef?.note ?? '').includes('merge-candidate review stays open'), 'the recorded self-saboteur / the-saboteur merge-candidate review stays open for a human ruling');
  const escRef = (genre6?.refs ?? []).find((entry) => entry.ref === 'Chronic Escapist');
  assert((escRef?.note ?? '').includes('audit-only'), 'Chronic Escapist is documented as audit-only in this batch');
  const floodRef = (genre6?.refs ?? []).find((entry) => entry.ref === 'Emotional Flooder');
  assert((floodRef?.note ?? '').includes('Genre 3'), 'Emotional Flooder documents Genre 3 primary ownership (teaching crossover here)');
}

// Eleven-member accounting (§35): every member classifies into a
// repository-supported state and the counts must add to 11.
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 11, 'eleven editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 9 && accounting['CROSS-GENRE DEFINITIVE PAIR'] === 2, `accounting totals match the closeout (9 new pairs + 2 cross-genre = 11): ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the eleven-member roster`);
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
    const raw = readFileSync(path, 'utf8');
    const sha256 = createHash('sha256').update(raw, 'utf8').digest('hex');
    const kind = guideSpec === spec.satirical ? 'satirical' as const : 'recovery' as const;
    const result = parseHandbookFile(guideSpec.file, raw, importContext);
    assert(result.status === 'valid' && result.record, `${guideSpec.file}: parses valid (${result.status === 'valid' ? '' : result.errors.map((e) => e.code).join('; ')})`);
    if (result.status !== 'valid' || !result.record) continue;
    loadedGuides.push({ spec, kind, raw, sha256, bodyHash: normalizedBodyHash(raw), parsed: result.record });
  }
}
assert(loadedGuides.length === 18, `18 manuscripts loaded (${loadedGuides.length})`);

// Duplicate audit: no source file claims two guide ids; no guide id claimed by
// two source files; no collision with the runtime guide registry (§5/§18).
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
// Canonical resolution, promotions, duplicate audit (§18, §24)
// ---------------------------------------------------------------------------

console.log('\n--- Canonical resolution + promotions + duplicate audit ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
}
// The two authorized promotions are draft/unpublished/explicitly sourced.
{
  const promoted = ['chronic-binger', 'self-saboteur'];
  for (const id of promoted) {
    const p = getPatternById(id)!;
    assert(p.status === 'draft' && p.published === false && p.editorialReviewRequired === true, `${id}: promotion lifecycle stays draft/unpublished/review-required`);
    assert(p.clinicalOverlapIds.length === 0, `${id}: no clinical mappings on promotion`);
    assert(p.sourceNote.includes('Genre 6'), `${id}: sourceNote records the Genre 6 authorized promotion`);
    assert(GENRE6_DRAFT_PATTERN_DEFINITIONS.some((record) => record.id === id), `${id}: registered in the GENRE6 draft array with the same lifecycle guarantees`);
  }
  // The Chronic Binger stays a broad editorial lens, never a domain diagnosis.
  assert(getPatternById('chronic-binger')!.description.includes('Not a clinical definition of binge eating, binge drinking, addiction, or compulsive buying.'), 'chronic-binger center keeps the no-domain-diagnosis clause verbatim');
  // The Chronic Insomniac stays health-adjacent and explicitly not an identity.
  assert(getPatternById('the-chronic-insomniac')!.description.includes('Insomnia is a health problem, not a self-sabotage identity'), 'the-chronic-insomniac center keeps the health-problem-not-identity clause');
}
// No duplicate canonical under package-proposed alternative ids.
{
  const forbiddenAlternativeIds = ['workaholic', 'binger', 'the-binger', 'the-chronic-binger', 'the-self-saboteur', 'self-sabotage', 'insomniac', 'the-insomniac', 'doom-spiraler', 'the-doomer', 'over-exerciser', 'procrastinator', 'saboteur', 'restrictor', 'the-workaholic-one'];
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), 'no duplicate canonicals under package-proposed alternative ids');
}
// Clinical mappings: none anywhere in the roster (§30).
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
}

// ---------------------------------------------------------------------------
// Fidelity — titles, subtitles, hashes, anchors, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity (§26) ---\n');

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

/**
 * H1 title normalization, recomputed from the package body exactly the way
 * the documented import convention applies it: when the marked body opens
 * with the H1 title followed by reader-meaningful preamble (not another
 * heading), the H1 text is re-inserted as the opening ## section heading —
 * structural, never a prose change. Every Genre 6 body follows this rule.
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

const fidelityRuns: { name: string; kind: string; path: string; equal: boolean }[] = [];
let h1ConventionCount = 0;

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
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  assert(sourceNote.includes('Genre 6'), `${guideSpec.file}: sourceNote records the Genre 6 batch`);
  const anchors = guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors;
  for (const anchor of anchors ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  // Live source resolution — no source-missing bypass. The package must be
  // resolvable and the body comparison must EXECUTE for every manuscript.
  const pkgPath = guide.spec.pkgPath;
  assert(!!pkgPath, `${guideSpec.file}: spec declares an expected package path`);
  let resolvedPkg: string | undefined;
  if (pkgPath) {
    const resolution = resolveEditorialPackage(pkgPath);
    const resolved = resolution.status === 'exact' || resolution.status === 'variant';
    assert(resolved, `${guideSpec.file}: package source resolved — ${resolution.status}${resolution.path ? ` → ${basename(resolution.path)}` : resolution.detail ? ` (${resolution.detail})` : ''}`);
    resolvedPkg = resolved ? resolution.path : undefined;
  }
  if (resolvedPkg) {
    const pkgRaw = packageBody(resolvedPkg, guide.kind);
    if (h1Reinserted(pkgRaw)) h1ConventionCount += 1;
    const expected = expectedNormalizedBody(pkgRaw);
    const actual = collapse(flattenRecord(guide.parsed));
    assert(expected === actual, `${guideSpec.file}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
    fidelityRuns.push({ name: guide.spec.name, kind: guide.kind, path: resolvedPkg, equal: expected === actual });
  }
  // Satire/safety framing on satirical guides only.
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
}
assert(fidelityRuns.length === loadedGuides.length, `live package fidelity executed for every loaded manuscript (${fidelityRuns.length}/${loadedGuides.length})`);
assert(h1ConventionCount === 18, `H1-title-to-opening-section convention applied and recomputed for all 18 bodies (${h1ConventionCount}/18)`);

// ---------------------------------------------------------------------------
// Lifecycle, register, ledger
// ---------------------------------------------------------------------------

console.log('\n--- Lifecycle, register, ledger ---\n');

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
    assert(!entry.canonicalBacklink?.candidate, `${guideSpec.id}: no candidate backlink (no published slot is being replaced)`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
}
// The two audit-only cross-genre pairs: existing entries untouched, exactly
// one entry per source file, no duplicate registration from this batch.
for (const spec of SPECS) {
  if (!spec.preExistingPair) continue;
  const pair = spec.preExistingPair;
  for (const [gid, kind] of [[pair.satiricalId, 'brutal-guide'], [pair.recoveryId, 'recovery-guide']] as const) {
    const entry = ledger.entries.find((e) => e.guideId === gid);
    assert(!!entry, `${gid}: pre-existing ledger entry present (audit-only)`);
    assert(entry?.stage === pair.expectedStage, `${gid}: pre-existing stage stays ${pair.expectedStage}`);
    assert(entry?.contentType === kind, `${gid}: pre-existing contentType ${kind}`);
    assert(entry?.canonicalBacklink?.patternId === spec.canonicalId, `${gid}: canonical backlink → ${spec.canonicalId}`);
    assert(editorialStageOf(ledger, gid) === pair.expectedStage, `${gid}: editorialStageOf stays ${pair.expectedStage}`);
  }
}
// Exactly one ledger entry per source file — new and crossover alike.
{
  const allFiles = new Set<string>();
  for (const spec of SPECS) {
    for (const g of [spec.satirical, spec.recovery]) if (g) allFiles.add(g.file);
  }
  for (const cross of [
    { file: 'how-to-leave-every-room-youre-standing-in.md', patternId: 'the-chronic-escapist' },
    { file: 'finish-the-decision-before-you-change-the-scenery.md', patternId: 'the-chronic-escapist' },
    { file: 'the-house-with-no-drain.md', patternId: 'emotional-flooder' },
    { file: 'stop-adding-water.md', patternId: 'emotional-flooder' },
  ]) {
    allFiles.add(cross.file);
  }
  for (const file of allFiles) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `exactly one ledger entry for ${file} (${sameFile.length})`);
  }
}

// Publication states: nothing flipped to published by this batch.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog (production exclusion)`);
}
for (const spec of SPECS) {
  if (spec.preExistingPair) continue;
  const pattern = getPatternById(spec.canonicalId)!;
  const linked = [pattern.brutalGuideId, pattern.recoveryGuideId].filter(Boolean) as string[];
  const newIds = [spec.satirical?.id, spec.recovery?.id].filter(Boolean) as string[];
  assert(!linked.some((id) => newIds.includes(id)) && linked.length === 0, `${spec.name}: canonical record does not production-link the imported pair (pairing lives in the ledger until review completes)`);
}

console.log('\n--- Animal reconciliation (§28) ---\n');
const G6_MASCOTS = ['bucky-beaver', 'sid-sloth', 'session-locust', 'thistle-rabbit', 'rule-spider', 'hammers-hamster', 'bandit-ferret', 'audit-opossum', 'ollie-owl'];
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
  const genre6Animals = G6_MASCOTS.map((id) => PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === id)!).filter(Boolean);
  assert(genre6Animals.length === 9, 'nine Genre 6 mascots registered');
  const texts = genre6Animals.map((a) => (a.description ?? '').toLowerCase());
  assert(texts.every((text) => !/husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling|acquisition|care guide/.test(text)), 'mascot descriptions carry no animal-biology, poison, handling, or care claims');
}

console.log('\n--- Canonical metadata safety (§30–§32) ---\n');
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
  assert(!/narcissistic personality|borderline personality|anger disorder|conduct disorder/.test(metaText), `${spec.name}: no diagnostic identity in metadata`);
}
// Family membership uses the existing runtime family ids only (§29).
{
  const familyIds = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related']);
  for (const spec of SPECS) {
    const p = getPatternById(spec.canonicalId)!;
    assert(p.families.length > 0 && p.families.every((f) => familyIds.has(f)), `${spec.name}: family memberships use existing runtime family ids (${p.families.join(',')})`);
  }
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => ROSTER_IDS.includes(p.id) && p.families.some((f) => f.startsWith('genre6'))), 'no invented Genre 6 synthetic family');
}

// Cross-pattern distinction integrity: the load-bearing boundary set.
{
  const selfS = (getPatternById('self-saboteur')?.notAutomatically ?? []).join(' ').toLowerCase();
  const sab = (getPatternById('the-saboteur')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(selfS.includes('the saboteur') && sab.includes('self-saboteur'), 'THE load-bearing distinction: Self-Saboteur (goal vs own feasible action) vs The Saboteur (relational damage + exemption story) — asserted on both records');
  const bing = getPatternById('chronic-binger')!;
  const esc = getPatternById('the-chronic-escapist')!;
  assert((bing.notAutomatically ?? []).join(' ').toLowerCase().includes('chronic escapist'), 'Chronic Binger distinguishes the Chronic Escapist (function never presumed)');
  assert(bing.description !== esc.description && esc.description.includes('absorbing alternatives'), 'centers stay package-derived and distinct');
  const ins = (getPatternById('the-chronic-insomniac')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(ins.includes('workaholic'), 'Chronic Insomniac distinguishes the Workaholic (displaced sleep opportunity ≠ insomnia process)');
  assert(getPatternById('self-saboteur')!.aliases.length === 0 && getPatternById('the-saboteur')!.aliases.length > 0, 'promotion aliases stay scoped — no cross-registration between the two saboteur records');
}

console.log('\n--- Recovery practice/tool wiring ---\n');
for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  const file = guide.spec.recovery!.file;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${file}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${file}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${file}: relatedPracticeIds within schema cap`);
}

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
// The two audit-only cross-genre pairs load into the board too.
const CROSSOVER_FILES = [
  { patternId: 'the-chronic-escapist', file: 'how-to-leave-every-room-youre-standing-in.md' },
  { patternId: 'the-chronic-escapist', file: 'finish-the-decision-before-you-change-the-scenery.md' },
  { patternId: 'emotional-flooder', file: 'the-house-with-no-drain.md' },
  { patternId: 'emotional-flooder', file: 'stop-adding-water.md' },
];
for (const cross of CROSSOVER_FILES) {
  const raw = readFileSync(`${HANDBOOK_DIR}/${cross.file}`, 'utf8');
  const parsed = parseHandbookFile(cross.file, raw, importContext);
  assert(parsed.status === 'valid' && parsed.record, `${cross.file}: cross-genre source parses valid`);
  if (parsed.status === 'valid' && parsed.record) {
    boardInputs.push({
      contentType: parsed.record.contentType,
      origin: 'imported',
      id: parsed.record.guide.id,
      slug: parsed.record.guide.slug,
      title: parsed.record.guide.title,
      published: parsed.record.guide.published,
      patternIds: parsed.record.guide.patternIds,
      animalId: (parsed.record.guide as { animalId?: string }).animalId,
      sourceFile: parsed.record.sourceFile,
    });
    assert(parsed.record.guide.patternIds.includes(cross.patternId), `${cross.file}: cross-genre targets ${cross.patternId}`);
  }
}
for (const spec of SPECS) {
  if (spec.preExistingPair) continue;
  const pattern = getPatternById(spec.canonicalId)!;
  const sat = spec.satirical ? boardInputs.find((g) => g.id === spec.satirical!.id) : undefined;
  const rec = spec.recovery ? boardInputs.find((g) => g.id === spec.recovery!.id) : undefined;
  if (!sat || !rec) {
    assert(false, `${spec.name}: both board inputs present`);
    continue;
  }
  const stage = 'needs-review';
  const validation = validateHandbookPair({
    pattern,
    satirical: { ...sat, stage, kind: 'satirical', origin: 'imported', contentType: 'brutal-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.satirical!.id } } as never,
    recovery: { ...rec, stage, kind: 'recovery', origin: 'imported', contentType: 'recovery-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.recovery!.id } } as never,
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
for (const spec of SPECS) {
  const row = boardRow(spec.canonicalId);
  assert(!!row && row!.productionStatus !== 'not-started', `${spec.name}: production board derives a registered imported state (${row?.productionStatus})`);
}

console.log('\n--- Relationship graph (§33) ---\n');
const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
for (const spec of SPECS) {
  for (const [a, b] of spec.graphPairs ?? []) {
    assert(edgePairs.has([a, b].sort().join('|')), `graph: ${a} ↔ ${b} relation present`);
  }
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}
assert(edgePairs.size < 400, `no full mesh (${edgePairs.size} undirected pairs remains curated)`);

console.log('\n--- Genre 6 CLOSEOUT (§35): 11/11 accounted for ---\n');
for (const spec of SPECS) console.log(' ', `${spec.name}: ACCOUNTED FOR (${spec.state}${spec.promotion ? ', authorized promotion' : ''})`);
assert(SPECS.length === 11, `accounted-for members = ${SPECS.length}/11`);

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
