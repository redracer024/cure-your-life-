/**
 * Genre 9 (DATING / COMMITMENT) handbook import tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'dating-commitment' — 6 intended members.
 *
 *   NEW DEFINITIVE PAIR (3): The Chronic Dater, The Serial Monogamist, and
 *     The Chaotic One — all three definitive editorial packages located in
 *     the approved source location (single candidate each — no
 *     numbered/companion variants), gate-verified, and imported verbatim
 *     (6 manuscripts, needs-review, unpublished). All three canonicals were
 *     PROMOTIONS from 'planned' (raw #29, raw #30, raw #39+#83) after
 *     exhaustive alias/catalog search found no equivalent; centers,
 *     distinctions, context limits, titles, and mascots derive from the
 *     packages.
 *   EXISTING DEFINITIVE CROSSOVER (3, audit-only): Commitment-Phobe and
 *     Avoidant/Anxious Pendulum (both Genre 1 pairs), Fearful-Avoidant
 *     (Genre 3 pair — Genre 9 keeps only the dating/commitment teaching
 *     lens) — ONE canonical and ONE pair each; no re-import, no
 *     re-registration, no lifecycle change, no duplicate guide pairs, and
 *     the crossover manuscripts are pinned byte-exact by sha256 so any
 *     accidental edit fails here.
 *   MISSING (0). BLOCKERS (0). Genre 9 closes at 6/6.
 *
 * Relationship-morality guardrails (§18–§20 of the Genre 9 direction) are
 * pinned here: frequency, relationship count, exclusivity, monogamy,
 * marriage, duration, casual dating, and consensual nonmonogamy are NEVER
 * the pattern — the recurring process is. Every package carries its
 * legitimate-arrangement rows and those rows are asserted in the canonical
 * records.
 *
 * Source-variant safety (§4/§6): each package resolves with exactly one
 * candidate ('exact'); the Serial Monogamist package's naming decision
 * (rapid merger and replacement; successive monogamy is not itself a
 * problem) is pinned verbatim from its own assessment section.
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
import { SEED_PATTERN_ANIMALS, SEED_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/catalog';
import { GENRE9_DRAFT_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/expansion';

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
const CHRONIC_DATER_PKG = `${DOWNLOADS_DIR}/BodySignal_Chronic_Dater_Editorial_Package.md`;
const SERIAL_MONOGAMIST_PKG = `${DOWNLOADS_DIR}/BodySignal_Serial_Monogamist_Editorial_Package.md`;
const CHAOTIC_ONE_PKG = `${DOWNLOADS_DIR}/BodySignal_Chaotic_One_Editorial_Package.md`;

type MemberState = 'NEW DEFINITIVE PAIR' | 'EXISTING DEFINITIVE PAIR';

interface GuideSpec {
  id: string;
  file: string;
  slug: string;
  title?: string;
  subtitle?: string;
  animalId: string;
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
    /** Byte-exact manuscript pins — crossover edits are never allowed. */
    satiricalSha256: string;
    recoverySha256: string;
    /** Source genre that owns the pair. */
    sourceGenre: string;
  };
}

const SPECS: MemberSpec[] = [
  // ---- NEW DEFINITIVE PAIRS (3) ----
  {
    name: 'The Chronic Dater',
    canonicalId: 'chronic-dater',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: CHRONIC_DATER_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-chronic-dater-someone-is-always-next',
      file: 'someone-is-always-next.md',
      slug: 'someone-is-always-next',
      title: 'Someone Is Always Next',
      subtitle: "The Chronic Dater's guide to keeping the calendar occupied while the actual compatibility question waits for a cancellation",
      animalId: 'buzz-bee',
      sha256: '36b8c579e77b85c57c14054f5ad4eb5b83c769e1cff38ca26cd7ba6e6fb451c0',
    },
    recovery: {
      id: 'recovery-chronic-dater-choose-the-person',
      file: 'choose-the-person-not-just-the-occupied-evening.md',
      slug: 'choose-the-person-not-just-the-occupied-evening',
      title: 'Choose the Person, Not Just the Occupied Evening',
      subtitle: 'Recovery for the Chronic Dater',
      animalId: 'buzz-bee',
      sha256: 'e22604b7e3fd4368538ee9a3cfc46bd21c18b3f323976320640211239bc1366b',
    },
    satiricalAnchors: [
      'There is an opening on Thursday.',
      'The recruitment bell becomes quieter.',
    ],
    recoveryAnchors: [
      'Dating frequently is not the problem by itself.',
      'Buzz is fictional. His calendar cannot determine your readiness or your worth.',
    ],
    centerPhrase: 'repeatedly prioritizing obtaining or maintaining a dating connection over evaluating fit',
    distinguishesFrom: ['Serial Monogamist', 'Anxious Clinger', 'Commitment-Phobe', 'Chronic Escapist', 'Self-Abandoner', 'Casual dating or consensual nonmonogamy'],
    graphPairs: [
      ['chronic-dater', 'serial-monogamist'],
      ['chronic-dater', 'anxious-clinger'],
      ['chronic-dater', 'commitment-phobe'],
      ['chronic-dater', 'the-chronic-escapist'],
      ['chronic-dater', 'self-abandoner'],
    ],
  },
  {
    name: 'The Serial Monogamist',
    canonicalId: 'serial-monogamist',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: SERIAL_MONOGAMIST_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-serial-monogamist-new-life-before-old-decision',
      file: 'a-new-life-before-the-old-decision-is-finished.md',
      slug: 'a-new-life-before-the-old-decision-is-finished',
      title: 'A New Life, Before the Old Decision Is Finished',
      subtitle: "The Serial Monogamist's guide to holding a magnificent opening ceremony for an agreement nobody has read",
      animalId: 'unnamed-hermit-crab',
      sha256: '9af35dd6d231ab4a6ca5089b7f0e5141848a3eda2c484aba03d8c43712db74a6',
    },
    recovery: {
      id: 'recovery-serial-monogamist-build-an-agreement',
      file: 'build-an-agreement-not-a-replacement-life.md',
      slug: 'build-an-agreement-not-a-replacement-life',
      title: 'Build an Agreement, Not a Replacement Life',
      subtitle: 'Recovery for Rapid Merger and Replacement',
      animalId: 'unnamed-hermit-crab',
      sha256: '0bf9cdc21f473bb30594216f6105f28e7b3c16e141ad6b18311e651075b063b6',
    },
    satiricalAnchors: [
      'You have met someone wonderful.',
      'You are not simply dating. You are launching a new civilization',
    ],
    recoveryAnchors: [
      'Having successive monogamous relationships is not a failure.',
      'Hermit Crab is fictional. People are not containers you outgrow.',
    ],
    centerPhrase: 'rapidly reorganizing life around a romantic relationship beyond what has been mutually examined',
    distinguishesFrom: ['Chronic Dater', 'Self-Abandoner', 'Avoider', 'White Knight', 'Chosen interdependence', 'Successive monogamous relationships'],
    graphPairs: [
      ['serial-monogamist', 'chronic-dater'],
      ['serial-monogamist', 'self-abandoner'],
      ['serial-monogamist', 'avoider'],
      ['serial-monogamist', 'the-chronic-escapist'],
      ['serial-monogamist', 'the-white-knight'],
    ],
  },
  {
    name: 'The Chaotic One',
    canonicalId: 'chaotic-one',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: CHAOTIC_ONE_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-chaotic-one-committee-arrived',
      file: 'nothing-was-wrong-until-the-committee-arrived.md',
      slug: 'nothing-was-wrong-until-the-committee-arrived',
      title: 'Nothing Was Wrong Until the Committee Arrived',
      subtitle: "The Chaotic One's guide to creating an urgent situation and demanding credit for responding urgently",
      animalId: 'bandit-raccoon',
      sha256: 'e1fe8b20a8b050dcfda3330f22cd97793cc46b3a7ec02cfca2288467f7d69051',
    },
    recovery: {
      id: 'recovery-chaotic-one-stop-adding-to-the-fire',
      file: 'stop-adding-to-the-fire.md',
      slug: 'stop-adding-to-the-fire',
      title: 'Stop Adding to the Fire',
      subtitle: 'Recovery for the Chaotic One',
      animalId: 'bandit-raccoon',
      sha256: '2716d55769df9939d5009531f1d80034eb0191cb3bbfcca9a1b3ec59ca76b3ff',
    },
    satiricalAnchors: [
      'The evening is ordinary.',
      'An evening can matter without becoming another fucking incident report.',
    ],
    recoveryAnchors: [
      'Start with conduct. What did you say, promise, change, or escalate?',
      'Bandit is fictional. His fridge can remind you that creative rearrangement still leaves a door to close.',
    ],
    centerPhrase: 'introducing or escalating avoidable disruption through provocative, impulsive, inconsistent, or destabilizing conduct',
    distinguishesFrom: ['Angry One', 'Emotional Flooder', 'Chronic Escapist', 'Overloaded One', 'Hypervigilant One', 'Energetic or unconventional living', 'Avoidant/Anxious Pendulum'],
    graphPairs: [
      ['chaotic-one', 'the-angry-one'],
      ['chaotic-one', 'emotional-flooder'],
      ['chaotic-one', 'the-chronic-escapist'],
      ['chaotic-one', 'overloaded-one'],
      ['chaotic-one', 'hypervigilant-one'],
    ],
  },
  // ---- EXISTING DEFINITIVE CROSSOVERS (3, audit-only) ----
  {
    name: 'The Commitment-Phobe',
    canonicalId: 'commitment-phobe',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-commitment-phobe-next-clearing', file: 'the-next-clearing.md', slug: 'the-next-clearing', animalId: '',
    },
    recovery: {
      id: 'recovery-commitment-phobe-choose-negotiate-or-end', file: 'choose-it-negotiate-it-or-end-it.md', slug: 'choose-it-negotiate-it-or-end-it', animalId: '',
    },
    preExisting: {
      status: 'draft', published: false, candidateBacklink: false,
      satiricalSha256: 'd83ca2bd4cdcfb9f09f2eaa7e35c05be546a8891bc9d00b66b8a2f17e14f07e2',
      recoverySha256: '25af9261496e98f86b970a240e1b1343544955db5313575ba50b9c09cabfbf29',
      sourceGenre: 'Genre 1 (distance-withdrawal)',
    },
  },
  {
    name: 'Fearful-Avoidant',
    canonicalId: 'fearful-avoidant',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-fearful-avoidant-door-no-answer', file: 'the-door-that-never-gives-an-answer.md', slug: 'the-door-that-never-gives-an-answer', animalId: '',
    },
    recovery: {
      id: 'recovery-fearful-avoidant-choice-both-survive', file: 'make-a-choice-both-signals-can-survive.md', slug: 'make-a-choice-both-signals-can-survive', animalId: '',
    },
    preExisting: {
      status: 'draft', published: true, candidateBacklink: false,
      satiricalSha256: 'ecf27902d272050d251a025b08e3fcc3ac4f0b9d9c2cbcee72549ad6df44cff2',
      recoverySha256: 'f1b50437584051112d8a791b7cc8c41e1e600eaa653a91a00ab02b1c795f6f01',
      sourceGenre: 'Genre 3 (pursuit-reassurance)',
    },
  },
  {
    name: 'The Avoidant/Anxious Pendulum',
    canonicalId: 'the-avoidant-anxious-pendulum',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-pendulum-forever-until-the-flicker', file: 'forever-until-the-flicker.md', slug: 'forever-until-the-flicker', animalId: '',
    },
    recovery: {
      id: 'recovery-pendulum-stop-promising-from-the-top', file: 'stop-promising-from-the-top-of-the-swing.md', slug: 'stop-promising-from-the-top-of-the-swing', animalId: '',
    },
    preExisting: {
      status: 'draft', published: false, candidateBacklink: false,
      satiricalSha256: 'c03fa3d67db7e0b5ee0a220a54291af5edee68def474cb3c51aa7c2e67f9f0c5',
      recoverySha256: 'd90a5d2e086b05fc2c029a682d9f4a2667818f8351ce26a105a5301bd980ce29',
      sourceGenre: 'Genre 1 (distance-withdrawal)',
    },
  },
];

const ROSTER_IDS = ['commitment-phobe', 'fearful-avoidant', 'chronic-dater', 'serial-monogamist', 'chaotic-one', 'the-avoidant-anxious-pendulum'];

// ---------------------------------------------------------------------------
// Authority: the production plan itself must carry the six-member roster.
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (6 members) ---\n');
const genre9 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'dating-commitment');
assert(genre9, 'Genre 9 (dating-commitment) exists in the production plan');
assert(genre9?.order === 9 && genre9?.genreTitle === 'Dating / Commitment', 'Genre 9 keeps order 9 and the display name Dating / Commitment');
const planRefs = (genre9?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 6, `Genre 9 carries exactly 6 intended editorial members (${planRefs.length})`);
assert(new Set(planRefs).size === 6, 'no duplicate genre-9 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all six member ids present in the plan (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
assert((genre9?.refs ?? []).every((ref) => ref.kind === 'canonical'), 'Genre 9 leaves no explicitly-planned refs (all three promotions resolved)');
assert(planUnresolvedInGenre9() === 0, 'zero planned refs remain in Genre 9');
function planUnresolvedInGenre9(): number {
  return (genre9?.refs ?? []).filter((ref) => ref.kind !== 'canonical' && ref.kind !== 'alias-of').length;
}
{
  const notes = genre9?.notes ?? '';
  assert(notes.includes('EDITORIALLY COMPLETE'), 'Genre 9 plan note records the editorial-complete state');
  assert(notes.includes('6 intended members'), 'Genre 9 plan note records the 6/6 accounting');
  assert(notes.toLowerCase().includes('publication remains separately gated'), 'Genre 9 plan note keeps publication separately gated');
  assert(notes.includes('Dating behavior stays separate from relationship morality'), 'Genre 9 plan note carries the relationship-morality guardrail');
  assert(notes.includes('0 missing, 0 blockers'), 'Genre 9 plan note records zero missing packages and zero blockers');
  for (const refName of ['Chronic Dater', 'Serial Monogamist', 'Chaotic One']) {
    const ref = (genre9?.refs ?? []).find((entry) => entry.ref === refName);
    assert((ref?.note ?? '').includes('Genre 9 batch') && (ref?.note ?? '').includes('imported verbatim'), `${refName} plan note records the verbatim Genre 9 import`);
    assert((ref?.note ?? '').includes('animal registry'), `${refName} plan note records the animal-registry mascot decision`);
  }
  for (const refName of ['Commitment-Phobe', 'Fearful-Avoidant', 'Avoidant/Anxious Pendulum']) {
    const ref = (genre9?.refs ?? []).find((entry) => entry.ref === refName);
    assert((ref?.note ?? '').includes('audit-only'), `${refName} plan note records audit-only crossover status`);
  }
}

// Six-member accounting: every member classifies and the counts add to 6.
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 6, 'six editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 3 && accounting['EXISTING DEFINITIVE PAIR'] === 3,
  `accounting totals: 3 new pairs + 3 existing crossovers = 6: ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the six-member roster`);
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
assert(loadedGuides.length === 12, `12 manuscripts loaded — 3 new pairs (6) + 3 crossover pairs (6) (${loadedGuides.length})`);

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
// Package gates — the three new members (§4 gate + §6 variant safety)
// ---------------------------------------------------------------------------

function packageBodyOf(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

console.log('\n--- Package gate (Chronic Dater) ---\n');
{
  const resolution = resolveEditorialPackage(CHRONIC_DATER_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Chronic Dater package resolves exactly, single candidate (§6) (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(CHRONIC_DATER_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment', '### Canonical center', '| Neighbor or legitimate arrangement | Distinction |', '### Context and limits', '### Animal and proposed metadata', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Chronic Dater'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: Someone Is Always Next'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Choose the Person, Not Just the Occupied Evening'), 'package metadata carries the recovery title');
  assert(raw.includes('animal_name: Buzz') && raw.includes('animal_character: fictional_bee'), 'package metadata carries the mascot decision');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes('Repeatedly prioritizing obtaining or maintaining a dating connection over evaluating fit, clarifying availability'), 'package carries the canonical center verbatim');
  assert(raw.includes('Frequency and short gaps alone do not establish this lens'), 'package carries the frequency-is-not-the-pattern guardrail');
  assert(raw.includes('Casual dating or consensual nonmonogamy'), 'package carries the legitimate-arrangement row (casual dating / consensual nonmonogamy)');
  assert(raw.includes('No required single period, date-count threshold, abstinence rule, or attachment diagnosis is supplied'), 'package carries the no-threshold guardrail');
  const satBody = packageBodyOf(CHRONIC_DATER_PKG, 'satirical');
  const recBody = packageBodyOf(CHRONIC_DATER_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

console.log('\n--- Package gate (Serial Monogamist — naming decision pinned) ---\n');
{
  const resolution = resolveEditorialPackage(SERIAL_MONOGAMIST_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Serial Monogamist package resolves exactly, single candidate (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(SERIAL_MONOGAMIST_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment and naming decision', '### Canonical center', '| Neighbor or legitimate arrangement | Distinction |', '### Context and limits', '### Animal and proposed metadata', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Serial Monogamist'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: A New Life, Before the Old Decision Is Finished'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Build an Agreement, Not a Replacement Life'), 'package metadata carries the recovery title');
  assert(raw.includes('precise_teaching_label: Rapid Merger and Replacement'), 'package carries the Rapid Merger and Replacement teaching label');
  assert(raw.includes('animal_name: Hermit Crab') && raw.includes('animal_character: unnamed_fictional_hermit_crab'), 'package metadata keeps the UNNAMED hermit crab (no silent rename)');
  assert(raw.includes('Do not silently rename her Hector or Abandon'), 'package forbids the Hector/Abandon rename');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes('Serial monogamy itself is a descriptive relationship history, not a dysfunction or diagnosis'), 'package pins the naming decision: successive monogamy is not a problem');
  assert(raw.includes('A recurring sequence of rapidly reorganizing life around a romantic relationship beyond what has been mutually examined'), 'package carries the canonical center verbatim');
  assert(raw.includes('Successive monogamous relationships'), 'package carries the legitimate-arrangement row (successive monogamy)');
  assert(raw.includes('Chosen interdependence'), 'package carries the legitimate-arrangement row (chosen interdependence)');
  const satBody = packageBodyOf(SERIAL_MONOGAMIST_PKG, 'satirical');
  const recBody = packageBodyOf(SERIAL_MONOGAMIST_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

console.log('\n--- Package gate (Chaotic One) ---\n');
{
  const resolution = resolveEditorialPackage(CHAOTIC_ONE_PKG);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Chaotic One package resolves exactly, single candidate (${resolution.status}, ${resolution.candidates.length})`);
  const raw = readFileSync(CHAOTIC_ONE_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) assert(raw.includes(marker), `package carries marker ${marker}`);
  for (const section of ['## Editorial assessment', '### Canonical center', '| Neighbor | Distinction |', '### Context and limits', '### Animal and proposed metadata', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Chaotic One'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: Nothing Was Wrong Until the Committee Arrived'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Stop Adding to the Fire'), 'package metadata carries the recovery title');
  assert(raw.includes('animal_name: Bandit') && raw.includes('animal_character: fictional_raccoon'), 'package metadata carries the mascot decision');
  assert(raw.includes('Band-Aid in Enabler is a separate character'), 'package keeps the mascot-distinctness guardrail (Band-Aid is a different character)');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes('Repeatedly introducing or escalating avoidable disruption through provocative, impulsive, inconsistent, or destabilizing conduct'), 'package carries the canonical center verbatim');
  assert(raw.includes('A chaotic environment is not proof that the reader caused it'), 'package carries the not-your-fault-for-existing-chaos guardrail');
  assert(raw.includes('Energetic or unconventional living'), 'package carries the legitimate-arrangement row (energetic/unconventional living)');
  assert(raw.includes('Intense feeling, spontaneity, activity, disability, emergency response, or a legitimate change is not the pattern by itself'), 'package carries the intensity-is-not-the-pattern guardrail');
  const satBody = packageBodyOf(CHAOTIC_ONE_PKG, 'satirical');
  const recBody = packageBodyOf(CHAOTIC_ONE_PKG, 'recovery');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

// ---------------------------------------------------------------------------
// Source-variant safety (§6): no numbered/companion variants exist for any of
// the three packages anywhere in the approved source location.
// ---------------------------------------------------------------------------

console.log('\n--- Source variant safety (§6) ---\n');
{
  const downloads = readdirSync(DOWNLOADS_DIR);
  for (const canonicalBase of ['Chronic_Dater', 'Serial_Monogamist', 'Chaotic_One']) {
    // Numbered-copy variants of the SAME package (resolver pattern).
    const numberedPattern = new RegExp(`^BodySignal_(?:The_)?${canonicalBase}_Editorial_Package(?:\\s*\\(\\d+\\)|[\\s-]\\d+)?\\.md$`);
    // Companion-format variants for the same pattern.
    const companionPattern = new RegExp(`^BodySignal_(?:The_)?${canonicalBase}_Companion(?:_Editorial_Package)?\\.md$`);
    const candidates = downloads.filter((name) => numberedPattern.test(name) || companionPattern.test(name));
    const exact = `BodySignal_${canonicalBase}_Editorial_Package.md`;
    assert(candidates.length === 1 && candidates[0] === exact, `${canonicalBase}: exactly one package candidate (the exact file) — no numbered or companion variants (found: ${candidates.join(', ') || 'none'})`);
    // The 'The_'-prefixed expected name from §4 must be absent.
    assert(!downloads.includes(`BodySignal_The_${canonicalBase}_Editorial_Package.md`), `${canonicalBase}: the 'The_'-prefixed filename variant does not exist`);
  }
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
  assert(pattern.status === 'draft' && pattern.published === false && pattern.editorialReviewRequired === true, `${spec.canonicalId}: promotion keeps draft/unpublished/review-required lifecycle`);
  assert(pattern.provenance === 'draft-import', `${spec.canonicalId}: provenance draft-import`);
  assert(pattern.sourceMaterialStatus === 'written', `${spec.canonicalId}: sourceMaterialStatus written now that the definitive package exists`);
  assert((pattern.brutalGuideId ?? '') === '' && (pattern.recoveryGuideId ?? '') === '', `${spec.canonicalId}: canonical record does not production-link the imported pair (pairing lives in the ledger until review completes)`);
  assert((pattern.animals ?? []).length === 0, `${spec.canonicalId}: pattern-definition animals array stays empty (mascot registered in the animal registry only)`);
}
// The three promotions live in the GENRE9 array with identical guarantees.
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  const record = GENRE9_DRAFT_PATTERN_DEFINITIONS.find((entry) => entry.id === spec.canonicalId);
  assert(!!record, `${spec.canonicalId}: registered in the GENRE9 draft array`);
  assert(!!record && record.status === 'draft' && record.published === false && record.editorialReviewRequired === true && record.clinicalOverlapIds.length === 0, `${spec.canonicalId}: GENRE9 array record carries the lifecycle guarantees (draft, unpublished, review-required, clinicalOverlapIds [])`);
  assert(!!record && (record.sourceNote ?? '').includes('Genre 9'), `${spec.canonicalId}: sourceNote records the Genre 9 batch`);
  assert(!!record && (record.sourceNote ?? '').includes('raw #'), `${spec.canonicalId}: raw provenance preserved`);
}
assert(GENRE9_DRAFT_PATTERN_DEFINITIONS.length === 3, 'GENRE9 draft array carries exactly the three authorized promotions');
// No duplicate canonicals under package-proposed alternative ids.
{
  const forbiddenAlternativeIds = [
    'the-chronic-dater', 'the-serial-monogamist', 'the-chaotic-one', 'chronicdater',
    'serialmonogamist', 'chaoticone', 'rapid-merger-and-replacement', 'chaotic', 'dater', 'monogamist',
  ];
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), 'no duplicate canonicals under package-proposed alternative ids');
}
// Clinical mappings: none anywhere in the roster.
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
}
// The editorial genre id is never a runtime family or canonical.
{
  const familyIds = new Set<string>();
  for (const pattern of PATTERN_DYNAMICS_CATALOG.patterns) for (const family of pattern.families) familyIds.add(family as string);
  assert(!familyIds.has('dating-commitment'), 'no pattern carries the editorial genre id as a family');
  assert(!getPatternById('dating-commitment'), 'the genre id is never a canonical pattern');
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
 * follows it with reader-meaningful prose. All six Genre 9 bodies open with
 * H1 + italic strapline paragraph, so all six reinsert.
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
  if (guideSpec.animalId) {
    assert(animalId === guideSpec.animalId, `${guideSpec.file}: guide mascot animalId ${guideSpec.animalId}`);
  }
  if (guideSpec.sha256) assert(guide.sha256 === guideSpec.sha256, `${guideSpec.file}: source sha256 matches registered hash (${guide.sha256})`);
  assert(guide.bodyHash.length === 64, `${guideSpec.file}: normalized body hash computed`);
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  if (guide.spec.state === 'NEW DEFINITIVE PAIR') {
    assert(sourceNote.includes('Genre 9'), `${guideSpec.file}: sourceNote records the Genre 9 batch`);
    assert(!/Editorial_Package|Downloads|BodySignal_/.test(sourceNote), `${guideSpec.file}: sourceNote carries no package filename or source path (leak-scan rule)`);
  }
  for (const anchor of (guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors) ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
  const frontmatter = guide.raw.split('---')[1] ?? '';
  assert(!/^score(med)?:/m.test(frontmatter), `${guideSpec.file}: no scoring key in frontmatter`);
}

// Crossover manuscripts pinned byte-exact (§7–§9: audit only, never edited).
for (const spec of SPECS.filter((entry) => entry.preExisting)) {
  const satRaw = readFileSync(`${HANDBOOK_DIR}/${spec.satirical!.file}`, 'utf8');
  const recRaw = readFileSync(`${HANDBOOK_DIR}/${spec.recovery!.file}`, 'utf8');
  const satHash = createHash('sha256').update(satRaw, 'utf8').digest('hex');
  const recHash = createHash('sha256').update(recRaw, 'utf8').digest('hex');
  assert(satHash === spec.preExisting!.satiricalSha256, `${spec.name}: satirical manuscript byte-identical to its ${spec.preExisting!.sourceGenre} import (${satHash})`);
  assert(recHash === spec.preExisting!.recoverySha256, `${spec.name}: recovery manuscript byte-identical to its ${spec.preExisting!.sourceGenre} import (${recHash})`);
}

// Live package fidelity for the three new pairs — no source-missing bypass:
// the comparison must EXECUTE for all six manuscripts.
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
assert(fidelityRuns.length === 6, `live package fidelity executed for all six new manuscripts (${fidelityRuns.length}/6)`);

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
  for (const id of ROSTER_IDS) {
    const entries = ledger.entries.filter((e) => e.canonicalBacklink?.patternId === id);
    assert(entries.length === 2, `exactly two ledger entries for ${id} (${entries.length})`);
  }
}

// Publication states: nothing flipped to published by this batch.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog (production exclusion)`);
}
// Canonical lifecycle preservation for the three pre-existing crossovers.
for (const spec of SPECS.filter((entry) => entry.preExisting)) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.published === spec.preExisting!.published, `${spec.name}: canonical published state preserved (${pattern.published})`);
  assert(pattern.status === spec.preExisting!.status, `${spec.name}: canonical status preserved (${pattern.status})`);
  assert(pattern.editorialReviewRequired === true, `${spec.name}: editorialReviewRequired stays on`);
}
// Crossover centers preserved exactly (§7–§9: no re-centering in this batch).
{
  const cp = getPatternById('commitment-phobe')!;
  assert(cp.description.startsWith('A recurring pattern of evading, abruptly abandoning, or indefinitely suspending sustained mutual agreements'), 'Commitment-Phobe center preserved verbatim (agreement evasion)');
  const fa = getPatternById('fearful-avoidant')!;
  assert(fa.description.startsWith('A recurring difficulty negotiating wanted closeness alongside reported apprehension'), 'Fearful-Avoidant center preserved verbatim (reported competing concerns)');
  assert(fa.published === true, 'Fearful-Avoidant seed canonical stays published while its Genre 3 pair stays needs-review/unpublished (established architecture)');
  const pen = getPatternById('the-avoidant-anxious-pendulum')!;
  assert(pen.description.startsWith('A recurring pattern of intensified pursuit of closeness followed by substantial distancing and renewed pursuit'), 'Pendulum center preserved verbatim (approach–distance–return reversal)');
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
const FORBIDDEN_ANIMAL_CLAIMS = /husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling advice|acquisition|care guide|bee psychology|crab biology|real crab|raccoon care|real raccoon|fawn response|unicorn biology|tarantula care|butterfly care|octopus care/;
for (const mascotId of ['buzz-bee', 'unnamed-hermit-crab', 'bandit-raccoon']) {
  const mascot = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === mascotId);
  assert(!!mascot, `${mascotId}: the package mascot is registered in the actual animal/mascot registry`);
  assert(!FORBIDDEN_ANIMAL_CLAIMS.test((mascot?.description ?? '').toLowerCase()), `${mascotId}: no animal-biology, care, or trauma-response claims`);
}
{
  const buzz = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'buzz-bee');
  assert(buzz?.displayName === 'Buzz the Bee' && buzz?.species === 'bee', 'buzz-bee: display name and species metadata');
  const crab = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'unnamed-hermit-crab');
  assert(crab?.displayName === 'Hermit Crab' && crab?.species === 'hermit-crab', 'unnamed-hermit-crab: stays unnamed in display, per the package');
  assert(!crab?.displayName.toLowerCase().includes('hector') && !crab?.displayName.toLowerCase().includes('abandon'), 'the Serial Monogamist hermit crab is NOT renamed Hector or Abandon (package guardrail)');
  const bandit = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'bandit-raccoon');
  assert(bandit?.displayName === 'Bandit the Raccoon' && bandit?.species === 'raccoon', 'bandit-raccoon: display name and species metadata');
  // §26: mascot identity uniqueness — each id appears exactly once.
  for (const id of ['buzz-bee', 'unnamed-hermit-crab', 'bandit-raccoon']) {
    assert(PATTERN_DYNAMICS_CATALOG.animals.filter((a) => a.id === id).length === 1, `${id}: unique mascot id`);
  }
  // Species reuse is allowed; mascot identity duplication is not. Houdini
  // (Deflector) and Mayhem (raw #81) are SOURCE_ANIMALS records — a separate
  // registry with separate ids; Bandit is the only raccoon in the mascot
  // registry. The hermit crab species IS reused across two distinct mascot
  // records (Abandon + the unnamed Hermit Crab), which §26 explicitly allows.
  assert(SEED_PATTERN_ANIMALS.filter((a) => a.species === 'raccoon').length === 1, 'Bandit is the only raccoon in the mascot registry (Houdini/Mayhem live in the SOURCE registry)');
  assert(SEED_PATTERN_ANIMALS.filter((a) => a.species === 'hermit crab' || a.species === 'hermit-crab').length === 2, 'hermit-crab species reused across two distinct mascot records (Abandon + the unnamed Hermit Crab)');
  assert(SEED_PATTERN_ANIMALS.filter((a) => a.id === 'abandon-hermit-crab').length === 1, 'Abandon the Hermit Crab record preserved unchanged');
  // Cross-registry lineage: the SOURCE_ANIMALS registry keeps its own raw
  // records; ids never collide and nothing rides into the mascot registry.
  assert(!PATTERN_DYNAMICS_CATALOG.animals.some((a) => a.id.startsWith('animal-') && ['buzz', 'bandit'].some((n) => a.id.includes(n))), 'source-animal records never ride into the guide mascot registry');
}

// ---------------------------------------------------------------------------
// Canonical metadata safety + relationship-structure guardrails (§18–§20)
// ---------------------------------------------------------------------------

console.log('\n--- Canonical metadata safety + relationship-structure guardrails ---\n');
const FAMILY_IDS = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related', 'other-emerging']);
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
  assert(!/narcissistic personality|borderline personality|attachment disorder|bipolar|sex addiction|love addiction|borderline|narcissis/.test(metaText), `${spec.name}: no diagnostic identity or addiction mapping in metadata`);
  assert(pattern.families.length > 0 && pattern.families.every((f) => FAMILY_IDS.has(f)), `${spec.name}: family memberships use existing runtime family ids (${pattern.families.join(',')})`);
}
// §18–§20: ordinary dating stays ordinary; no romantic moralizing.
{
  const allMeta = SPECS.map((spec) => {
    const p = getPatternById(spec.canonicalId)!;
    return [p.description, ...(p.notAutomatically ?? []), ...(p.contextNotes ?? [])].join(' ');
  }).join(' ').toLowerCase();
  for (const forbidden of ['settling down is healthy', 'should want marriage', 'should marry', 'must want marriage', 'should settle', 'commitment is healthy', 'single is unhealthy', 'proper relationship', 'normal relationship']) {
    assert(!allMeta.includes(forbidden), `no romantic-moralizing phrase in genre-9 metadata ("${forbidden}")`);
  }
  // Package-derived legitimacy rows survive in the canonical records.
  const chronic = getPatternById('chronic-dater')!;
  assert((chronic.notAutomatically ?? []).join(' ').includes('Casual dating or consensual nonmonogamy'), 'Chronic Dater record keeps the casual-dating/consensual-nonmonogamy legitimacy row');
  assert((chronic.notAutomatically ?? []).join(' ').includes('No required single period, date-count threshold'), 'Chronic Dater record keeps the no-threshold row');
  const serial = getPatternById('serial-monogamist')!;
  assert((serial.notAutomatically ?? []).join(' ').includes('Successive monogamous relationships'), 'Serial Monogamist record keeps the successive-monogamy-is-not-the-pattern row');
  assert((serial.notAutomatically ?? []).join(' ').includes('Chosen interdependence'), 'Serial Monogamist record keeps the chosen-interdependence row');
  const chaotic = getPatternById('chaotic-one')!;
  assert((chaotic.notAutomatically ?? []).join(' ').includes('Energetic or unconventional living'), 'Chaotic One record keeps the energetic/unconventional-living row');
  // Recovery voices carry the same guardrails (§20: clarity, honesty,
  // participation — not conformity to a preferred relationship structure).
  const chronicRec = loadedGuides.find((g) => g.kind === 'recovery' && g.spec.canonicalId === 'chronic-dater')!;
  assert(chronicRec.raw.includes('Dating frequently is not the problem by itself.'), 'Chronic Dater recovery states dating frequency is not the problem');
  assert(chronicRec.raw.includes('You do not owe endless discussion or unsafe access'), 'Chronic Dater recovery keeps the unsafe-access guardrail');
  const serialRec = loadedGuides.find((g) => g.kind === 'recovery' && g.spec.canonicalId === 'serial-monogamist')!;
  assert(serialRec.raw.includes('Having successive monogamous relationships is not a failure.'), 'Serial Monogamist recovery states successive monogamy is not a failure');
  const chaoticRec = loadedGuides.find((g) => g.kind === 'recovery' && g.spec.canonicalId === 'chaotic-one')!;
  assert(chaoticRec.raw.includes('You do not need to become dull.'), 'Chaotic One recovery refuses a dullness test');
  // §19: leaving can be healthy; commitment/staying are not automatic virtues.
  assert((getPatternById('chronic-dater')?.contextNotes ?? []).join(' ').includes('unsafe'), 'Chronic Dater contextNotes keep the unsafe-relationship guardrail');
  assert(serialRec.raw.includes('You do not have to stay with an unsuitable person to prove you changed'), 'Serial Monogamist recovery keeps the you-may-leave guardrail');
  assert(chaoticRec.raw.includes('If the other person is coercive or dangerous, protection takes priority'), 'Chaotic One recovery keeps the coercion-protection guardrail');
}

// Separation pins — the three new centers never collapse into each other or
// into the crossovers (§10–§17 of the Genre 9 direction).
console.log('\n--- Distinction separation pins ---\n');
{
  const chronic = getPatternById('chronic-dater')!;
  const serial = getPatternById('serial-monogamist')!;
  const chaotic = getPatternById('chaotic-one')!;
  // §13 Chronic Dater vs Serial Monogamist: stronger than volume vs volume.
  assert(chronic.description !== serial.description, 'Chronic Dater and Serial Monogamist keep distinct centers');
  assert(chronic.description.includes('recurring search') || chronic.description.includes('repeatedly prioritizing'), 'Chronic Dater centers the search/selection process');
  assert(serial.description.includes('rapidly reorganizing life') && serial.description.includes('replacing the relationship'), 'Serial Monogamist centers rapid merger followed by replacement');
  assert(chronic.description.includes('Frequency and short gaps alone do not establish this lens'), 'Chronic Dater description carries the frequency exclusion');
  assert(serial.description.includes('successive exclusive relationships alone establish no stage'), 'Serial Monogamist description carries the relationship-count exclusion');
  assert(!chronic.description.includes('reorganizing life'), 'Chronic Dater does not absorb the merger center');
  assert(!serial.description.includes('occupied evening'), 'Serial Monogamist does not absorb the calendar-occupation center');
  // The exclusivity dimension does NOT define the Chronic Dater (§13): the
  // package distinguishes consensual nonmonogamy explicitly.
  assert((chronic.notAutomatically ?? []).join(' ').toLowerCase().includes('consensual nonmonogamy'), 'exclusivity is not part of the Chronic Dater definition');
  // §14 Chaotic One vs Pendulum: NOT "Pendulum but messier".
  assert(chaotic.description !== getPatternById('the-avoidant-anxious-pendulum')!.description, 'Chaotic One and Pendulum keep distinct centers');
  assert(!/approach|distance|reversal|swing/i.test(chaotic.description), 'Chaotic One is not defined by the approach–distance sequence');
  assert((chaotic.notAutomatically ?? []).join(' ').includes('Avoidant/Anxious Pendulum'), 'Chaotic One record explicitly distinguishes the Pendulum');
  // §16 Commitment-Phobe vs Chronic Dater: commitment decision vs search cycle.
  const cp = getPatternById('commitment-phobe')!;
  assert(cp.description !== chronic.description, 'Commitment-Phobe and Chronic Dater keep distinct centers');
  assert(cp.description.includes('sustained mutual agreements'), 'Commitment-Phobe centers sustained-agreement participation');
  assert((chronic.notAutomatically ?? []).join(' ').includes('Commitment-Phobe'), 'Chronic Dater record distinguishes the Commitment-Phobe');
  // §17 Commitment-Phobe vs Serial Monogamist: repeated COMMITMENT is not
  // fear of commitment.
  assert(cp.description !== serial.description, 'Commitment-Phobe and Serial Monogamist keep distinct centers');
  assert(!/fear|phobia/i.test(serial.description), 'Serial Monogamist is never defined by fear of commitment');
  assert(serial.description.includes('reorganizing life around a romantic relationship'), 'Serial Monogamist repeatedly commits — the process, not fear, is the lens');
  // §15 Fearful-Avoidant vs Pendulum: prior architecture preserved.
  const fa = getPatternById('fearful-avoidant')!;
  assert(fa.description !== getPatternById('the-avoidant-anxious-pendulum')!.description, 'Fearful-Avoidant and Pendulum keep distinct centers');
  assert((fa.notAutomatically ?? []).join(' ').includes('Avoidant/Anxious Pendulum'), 'Fearful-Avoidant record still distinguishes the Pendulum');
  assert((getPatternById('the-avoidant-anxious-pendulum')!.notAutomatically ?? []).join(' ').length > 0, 'Pendulum distinctions preserved');
  // Attachment motive is never Pendulum's definition (§15).
  const pen = getPatternById('the-avoidant-anxious-pendulum')!;
  assert(!pen.description.includes('attachment style') && !pen.description.includes('attachment disorder'), 'Pendulum is never defined by an attachment style or disorder');
}

// -----------------------------------------------------------------------
// Reality/context guardrails from the packages survive in the records.
// -----------------------------------------------------------------------

{
  const chronicContext = (getPatternById('chronic-dater')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(chronicContext.includes('grief'), 'Chronic Dater contextNotes keep the grief guardrail');
  assert(chronicContext.includes('unsafe'), 'Chronic Dater contextNotes keep the unsafe-relationship guardrail');
  const serialContext = (getPatternById('serial-monogamist')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(serialContext.includes('housing') && serialContext.includes('disability'), 'Serial Monogamist contextNotes keep the capacity/practical-reasons guardrail');
  assert(serialContext.includes('nonmonogamy'), 'Serial Monogamist contextNotes keep the consensual-nonmonogamy guardrail');
  const chaoticContext = (getPatternById('chaotic-one')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(chaoticContext.includes('poverty') && chaoticContext.includes('emergencies'), 'Chaotic One contextNotes keep the real-instability guardrail');
  assert(chaoticContext.includes('act by act'), 'Chaotic One contextNotes keep the abuse-assessed-act-by-act guardrail');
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
for (const spec of SPECS) {
  const row = boardRow(spec.canonicalId);
  assert(!!row, `${spec.name}: production board carries a row`);
  assert(!!row && row.productionStatus === 'imported-needs-review', `${spec.name}: production board derives imported-needs-review (${row?.productionStatus})`);
  if (row?.productionStatus === 'imported-needs-review') importedRows += 1;
}
assert(importedRows === 6, `board shows 6 imported-needs-review members (${importedRows})`);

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
assert(newEdgesPresent === 15, `all 15 spec relation-pair assertions present — 14 unique package-established edges + the chronic-dater ↔ serial-monogamist pair asserted from both member specs (${newEdgesPresent})`);
{
  const genre9OnlyPairs = [...new Set(SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR').flatMap((spec) => (spec.graphPairs ?? []).map(([a, b]) => [a, b].sort().join('|'))))];
  assert(genre9OnlyPairs.length === 14, `14 unique package-established graph edges (${genre9OnlyPairs.length})`);
}
// §30: crossover-touching edges allowed ONLY where a Genre 9 package's own
// neighbor table establishes the relation (the Chronic Dater package lists
// Commitment-Phobe). Nothing else may touch the three crossover members.
{
  const crossoverIds = new Set(['commitment-phobe', 'fearful-avoidant', 'the-avoidant-anxious-pendulum']);
  const genre9EdgeIds = [
    'rel-chronic-dater-serial-monogamist', 'rel-chronic-dater-clinger', 'rel-chronic-dater-commitment-phobe',
    'rel-chronic-dater-escapist', 'rel-chronic-dater-self-abandoner', 'rel-serial-monogamist-self-abandoner',
    'rel-serial-monogamist-avoider', 'rel-serial-monogamist-escapist', 'rel-serial-monogamist-white-knight',
    'rel-chaotic-angry', 'rel-chaotic-flooder', 'rel-chaotic-escapist', 'rel-chaotic-overloaded', 'rel-chaotic-hypervigilant',
  ];
  const crossoverTouchingAllowlist = new Set(['rel-chronic-dater-commitment-phobe']);
  for (const link of graphLinks) {
    if (genre9EdgeIds.includes(link.id)) {
      const touchesCrossover = crossoverIds.has(link.fromPatternId) || crossoverIds.has(link.toPatternId);
      if (touchesCrossover) {
        assert(crossoverTouchingAllowlist.has(link.id), `${link.id}: crossover-touching edge must be established by a Genre 9 package neighbor table`);
      }
    }
  }
  assert(crossoverTouchingAllowlist.size === 1, 'exactly one crossover-touching edge is package-established (chronic-dater ↔ commitment-phobe)');
  // §14: the Chaotic-One-vs-Pendulum distinction is NOT manufactured as an
  // edge — the Chaotic One package never lists the Pendulum.
  assert(!edgePairs.has(['chaotic-one', 'the-avoidant-anxious-pendulum'].sort().join('|')), 'no chaotic-one ↔ pendulum edge (package does not establish one; the distinction lives in notAutomatically)');
  // §15/§16/§17: no manufactured edges the packages do not assert.
  assert(!edgePairs.has(['chaotic-one', 'fearful-avoidant'].sort().join('|')), 'no chaotic-one ↔ fearful-avoidant edge (not package-established)');
  assert(!edgePairs.has(['serial-monogamist', 'commitment-phobe'].sort().join('|')), 'no serial-monogamist ↔ commitment-phobe edge (not in either package neighbor table; distinction pinned in metadata)');
  assert(!edgePairs.has(['serial-monogamist', 'the-avoidant-anxious-pendulum'].sort().join('|')), 'no serial-monogamist ↔ pendulum edge (not package-established)');
  assert(!edgePairs.has(['chronic-dater', 'the-avoidant-anxious-pendulum'].sort().join('|')), 'no chronic-dater ↔ pendulum edge (not package-established)');
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}
assert(edgePairs.size < 475, `no full mesh (${edgePairs.size} undirected pairs remains curated)`);
{
  const known = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));
  for (const link of graphLinks) {
    assert(known.has(link.fromPatternId) && known.has(link.toPatternId), `graph: ${link.id} endpoints resolve (${link.fromPatternId} ↔ ${link.toPatternId})`);
  }
}

// ---------------------------------------------------------------------------
// Draft-source registration (structural — the module is Vite-only)
// ---------------------------------------------------------------------------

console.log('\n--- Draft source registration ---\n');
{
  const draftSources = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  const registered = [
    'someone-is-always-next.md',
    'choose-the-person-not-just-the-occupied-evening.md',
    'a-new-life-before-the-old-decision-is-finished.md',
    'build-an-agreement-not-a-replacement-life.md',
    'nothing-was-wrong-until-the-committee-arrived.md',
    'stop-adding-to-the-fire.md',
  ];
  for (const file of registered) {
    const occurrences = draftSources.split(file).length - 1;
    assert(occurrences === 2, `${file}: registered exactly once as an import and once as an array entry (${occurrences} occurrences)`);
  }
}

// ---------------------------------------------------------------------------
// Genre 8 must remain honest (§45): the previous genre stays 8/9 with the
// Pollyanna Await-source blocker — this batch never touched it.
// ---------------------------------------------------------------------------

console.log('\n--- Genre 8 remains honest (§45) ---\n');
{
  const genre8 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'meta-intellectualization');
  assert(!!genre8 && (genre8.refs ?? []).length === 9, 'Genre 8 still carries its 9-member roster');
  const polly = (genre8?.refs ?? []).find((ref) => ref.ref === 'Pollyanna');
  assert((polly?.note ?? '').includes('AWAIT SOURCE'), 'Genre 8 Pollyanna row still records AWAIT SOURCE');
  assert((genre8?.notes ?? '').includes('8/9 accounted'), 'Genre 8 plan note still records 8/9 accounted');
  const pollyPattern = getPatternById('the-pollyanna')!;
  assert(pollyPattern.sourceMaterialStatus === 'written-thin' && pollyPattern.published === false, 'Pollyanna canonical stays written-thin and unpublished');
  assert((pollyPattern.brutalGuideId ?? '') === '' && (pollyPattern.recoveryGuideId ?? '') === '', 'Pollyanna still has no guide pairing');
  const pollyLedger = ledger.entries.filter((e) => e.canonicalBacklink?.patternId === 'the-pollyanna' || /pollyanna/i.test(e.guideId));
  assert(pollyLedger.length === 0, `no ledger entry exists for the Pollyanna (${pollyLedger.length})`);
}

// ---------------------------------------------------------------------------
// Closeout accounting
// ---------------------------------------------------------------------------

console.log('\n--- Genre 9 CLOSEOUT: 6/6 accounted, 0 missing, 0 blockers ---\n');
for (const spec of SPECS) console.log(' ', `${spec.name}: ${spec.state}`);
assert(SPECS.length === 6, `accounted-for members = ${SPECS.length}/6`);
assert(accounting['NEW DEFINITIVE PAIR'] + accounting['EXISTING DEFINITIVE PAIR'] === 6, 'all six members are accounted for with definitive sources');
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  assert(!!spec.pkgPath && existsSync(spec.pkgPath), `${spec.name}: definitive package present at the approved location`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
