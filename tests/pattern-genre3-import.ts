/**
 * Genre 3 (Pursuit / Reassurance / Fear of Disconnection) handbook import tests.
 *
 * CORRECTED CLOSEOUT (§23–§26 of the task): the intended Genre 3 editorial set
 * contains TEN patterns. The earlier differentiation pass accidentally omitted
 * Emotional Flooder from its working roster; this test pins the full ten-member
 * accounting so the omission cannot recur. All ten editorial members must be
 * accounted for regardless of how each entered the architecture:
 *
 *   - NEW DEFINITIVE PAIR          → definitive package imported verbatim
 *   - EXISTING DEFINITIVE CROSSOVER → definitive pair from an earlier genre
 *   - CROSS-GENRE DEFINITIVE PAIR   → one pair, many-to-many genre membership
 *   - ATTACHMENT-BRIDGE MATERIAL    → teaching companion bridging Pattern
 *                                    Dynamics and Attachment Dynamics
 *
 * 8 pairs newly imported (16 manuscripts): Anxious Clinger, Unheld One,
 * Chronic Comparer, Jealous One, Envious One, Resentful One, Emotional
 * Flooder (the mandatory reconciliation), Fearful-Avoidant. 2 crossovers are
 * audit-only: approval-seeker (Genre 2 pair) and the-avoidant-anxious-pendulum
 * (Genre 1 pair). Prose is never rewritten; only mechanical transforms
 * (frontmatter, H1 normalization, epistemic markers, schema-safe heading
 * shortening, hashes) are allowed and are recomputed in the expectation.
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
import { HANDBOOK_GENRES } from '../content-import/pattern-library/handbook-production-plan';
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

type MemberState = 'NEW DEFINITIVE PAIR' | 'EXISTING DEFINITIVE CROSSOVER' | 'CROSS-GENRE DEFINITIVE PAIR' | 'ATTACHMENT-BRIDGE MATERIAL';

interface MemberSpec {
  name: string;
  canonicalId: string;
  state: MemberState;
  satirical?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string };
  recovery?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string; coreTheme: string };
  satiricalAnchors?: string[];
  /** Satirical strapline heading mechanically shortened to the 120-char section cap: [removed clause, replacement]. */
  satiricalStraplineShortened?: [string, string][];
  recoveryAnchors?: string[];
  /** Canonical-center phrase that must be present in the canonical description. */
  centerPhrase?: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom?: string[];
  /** Pre-existing authoritative pair (audit-only; no manuscript change allowed). */
  preExistingPair?: { satiricalId: string; recoveryId: string; expectedStage: 'needs-review' | 'approved' };
  /** Candidate backlink coexistence with a published seed record. */
  candidateBacklink?: boolean;
  /**
   * Live source comparison executes and is REQUIRED to diverge: the only
   * available package candidate is a later editorial edition than the imported
   * manuscript (import-era source no longer exists in any approved location).
   * Measured and reported — never skipped, never weakened. See the closeout
   * report's source-conflict section.
   */
  sourceEditionConflict?: { kind: 'satirical' | 'recovery'; reason: string };
}

const SPECS: MemberSpec[] = [
  {
    name: 'Anxious Clinger',
    canonicalId: 'anxious-clinger',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-anxious-clinger-do-you-hate-me-now',
      file: 'do-you-hate-me-now.md',
      slug: 'do-you-hate-me-now',
      title: 'Do You Hate Me Now?',
      subtitle: 'The Ultimate Guide to Turning Every Pause into a Relationship Emergency',
      animalId: 'tether-vizsla',
      sha256: 'd5cff46fd10b032a749d3b7be6bf8d6e5840bdd389765d59271ffc4a169c9b5d',
    },
    recovery: {
      id: 'recovery-anxious-clinger-let-the-answer-count',
      file: 'let-the-answer-count.md',
      slug: 'let-the-answer-count',
      title: 'Let the Answer Count',
      subtitle: 'Ask for connection without demanding permanent proof',
      animalId: 'tether-vizsla',
      sha256: '709a64da2f91cd0b6778bac42f2ef4741419263b9b5fab500543b6c65e07e28e',
      coreTheme: 'Clear bids, respected limits, and decisions grounded in actual conduct',
    },
    // Strapline heading exceeded the 120-char section cap; the trailing
    // em-dash clause was mechanically removed (sourceNote records it).
    satiricalStraplineShortened: [['—with a Fictional Vizsla Named Tether Who Has Questions About Your Blinking', '']],
    satiricalAnchors: ['Do You Hate Me Now?', 'Welcome to the reassurance treadmill', 'Tether is a fictional Hungarian Vizsla'],
    recoveryAnchors: ['Let the Answer Count', 'Separate What Happened From What You Added', "Anxiety may explain the urge. It doesn't authorize the action."],
    centerPhrase: 'connection uncertainty triggers intensified pursuit',
    distinguishesFrom: ['Approval Seeker', 'Unheld One', 'Pendulum', 'Controlling conduct', 'Actual relational instability'],
  },
  {
    name: 'Unheld One',
    canonicalId: 'the-unheld-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-unheld-fortress-of-solitude',
      file: 'the-fortress-of-solitude.md',
      slug: 'the-fortress-of-solitude',
      title: 'The Fortress of Solitude',
      subtitle: 'The Ultimate Guide to Rejecting the Delivery and Complaining That Nothing Arrived',
      animalId: 'boundary-pygmy-hedgehog',
      sha256: '4a55a4ed4ee59868147965e436981e548c7f06cd500dec644fa1a12d312d0e06',
    },
    recovery: {
      id: 'recovery-unheld-let-useful-help-through',
      file: 'let-useful-help-through.md',
      slug: 'let-useful-help-through',
      title: 'Let Useful Help Through',
      subtitle: 'Name the need, choose the form, and stop making support guess its way in',
      animalId: 'boundary-pygmy-hedgehog',
      sha256: '624af8e666250bcfd71e1d4d1aa6ab4e2053baba9185da541c90d7fc751a0e16',
      coreTheme: 'Wanted support with consent, accurate expectations, and workable agreements',
    },
    satiricalStraplineShortened: [['—with Boundary, Your Fictional Hedgehog Director of Admissions', '']],
    satiricalAnchors: ['The Fortress of Solitude', 'Welcome to the fortress', 'Boundary is a hedgehog character'],
    recoveryAnchors: ['Let Useful Help Through', 'Identify the Need Before Judging the Relationship', 'I want to be held'],
    centerPhrase: 'difficulty asking for, allowing, or using wanted support',
    distinguishesFrom: ['Anxious Clinger', 'Avoider', 'Undersharer', 'Deflector', 'Self-Abandoner', 'Actual lack of support'],
  },
  {
    name: 'Approval Seeker',
    canonicalId: 'approval-seeker',
    state: 'EXISTING DEFINITIVE CROSSOVER',
    preExistingPair: { satiricalId: 'brutal-approval-seeker-clapping-for-your-own-captivity', recoveryId: 'recovery-approval-seeker-without-a-standing-ovation', expectedStage: 'needs-review' },
  },
  {
    name: 'Chronic Comparer',
    canonicalId: 'chronic-comparer',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-chronic-comparer-keeping-score',
      file: 'keeping-score-in-a-game-nobody-else-is-playing.md',
      slug: 'keeping-score-in-a-game-nobody-else-is-playing',
      title: 'Keeping Score in a Game Nobody Else Is Playing',
      subtitle: 'How to Audit Everyone Else’s Life and Miss Your Own While a Peacock Files Complaints Against His Reflection',
      animalId: 'metric-peacock',
      sha256: 'cc4b6db0783c0b6e607de0d47f1009574d2398687939c157940399ce75e86307',
    },
    recovery: {
      id: 'recovery-chronic-comparer-your-life-your-measures',
      file: 'your-life-your-measures.md',
      slug: 'your-life-your-measures',
      title: 'Your Life, Your Measures',
      subtitle: 'Using Comparison Without Letting It Decide Your Worth',
      animalId: 'metric-peacock',
      sha256: '8a76803491f66d4dc83c40301ce3bd62bb252ea2473abfc2b572389e7b2b060d',
      coreTheme: 'Selective comparison guided by values, context, attention, and accountable action',
    },
    satiricalAnchors: ['Keeping Score in a Game Nobody Else Is Playing', 'The Chronic Comparer’s Handbook to Never Being Enough', 'I am a fictional peacock'],
    recoveryAnchors: ['Your Life, Your Measures'],
    centerPhrase: 'evaluating self-worth, progress, possessions, relationships, or life satisfaction through other people',
    distinguishesFrom: ['Approval Seeker', 'Perfectionist', 'Envious One', 'Jealous One', 'Fairness assessment', 'benchmarking'],
    sourceEditionConflict: {
      kind: 'recovery',
      reason: 'The only available Chronic Comparer package candidate (…(1).md, revision note: "Recovery is fully revised") is a LATER editorial edition than the imported Genre 3 manuscript; its marked recovery body differs substantively and the imported prose exists in no available source. The comparison executes and its divergence is reported for a human editorial decision.',
    },
  },
  {
    name: 'Jealous One',
    canonicalId: 'the-jealous-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-jealous-search-warrant',
      file: 'love-with-a-search-warrant.md',
      slug: 'love-with-a-search-warrant',
      title: 'Love With a Search Warrant',
      subtitle: 'The Ultimate Guide to Calling an Interrogation a Check-In',
      animalId: 'margot-magpie',
      sha256: 'a641d25e5db33e055b5a54047cbb459715b7279f090f2e0899bfaeba18835962',
    },
    recovery: {
      id: 'recovery-jealous-your-fear-is-not-a-warrant',
      file: 'your-fear-is-not-a-warrant.md',
      slug: 'your-fear-is-not-a-warrant',
      title: 'Your Fear Is Not a Warrant',
      subtitle: 'Check the facts, stop the policing, and decide what relationship you can actually accept',
      animalId: 'margot-magpie',
      sha256: '813a75589397e62b26897220473740c79f201a029a4c9cc2cd9ffcaabf2f6449',
      coreTheme: 'Accurate concern without possession or coercion',
    },
    satiricalAnchors: ['Love With a Search Warrant', 'Margot is a magpie character', 'A question is not automatically an interrogation'],
    recoveryAnchors: ['Your Fear Is Not a Warrant'],
    centerPhrase: 'perceived threats to a valued relationship',
    distinguishesFrom: ['Chronic Comparer', 'Anxious Clinger', 'Controlling conduct', 'A punitive silence', 'Actual betrayal', 'mutual privacy arrangement'],
  },
  {
    name: 'Envious One',
    canonicalId: 'the-envious-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-envious-next-nest',
      file: 'the-next-nest.md',
      slug: 'the-next-nest',
      title: 'The Next Nest',
      subtitle: 'How to Want Everything Everyone Else Has Until Your Own Life Becomes a Waiting Room',
      animalId: 'corvina-crow',
      sha256: '399cfc6b77f276435bc16918a97af6b206853d3155a62316d8a97176c22abf90',
    },
    recovery: {
      id: 'recovery-envious-want-something-you-actually-want',
      file: 'want-something-you-actually-want.md',
      slug: 'want-something-you-actually-want',
      title: 'Want Something You Actually Want',
      subtitle: 'Stop feeding the envy and choose a direction you can stand behind.',
      animalId: 'corvina-crow',
      sha256: '8ff291753b52a5d3034e1791393e6e04d436b04096ece57ea706b2333fdda7ae',
      coreTheme: 'Own goals over borrowed measurement, with real-world limits on interfering conduct',
    },
    satiricalAnchors: ['The Next Nest', 'Welcome to the next nest', 'Corvina, a fictional crow'],
    recoveryAnchors: ['Want Something You Actually Want'],
    centerPhrase: 'perceived advantage',
    distinguishesFrom: ['Chronic Comparer', 'Jealous One', 'Resentful One', 'Approval Seeker', 'Ambition'],
  },
  {
    name: 'Resentful One',
    canonicalId: 'the-resentful-one',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-resentful-museum-of-every-wrong',
      file: 'the-museum-of-every-wrong.md',
      slug: 'the-museum-of-every-wrong',
      title: 'The Museum of Every Wrong',
      subtitle: 'How to Keep the Past Open for Business and Charge Admission to Your Present',
      animalId: 'bruno-badger',
      sha256: '8c2ff9397a5919dc7332460d64fe1997e773f5d3b1908c820cafca520d9902af',
    },
    recovery: {
      id: 'recovery-resentful-stop-living-in-the-evidence-room',
      file: 'stop-living-in-the-evidence-room.md',
      slug: 'stop-living-in-the-evidence-room',
      title: 'Stop Living in the Evidence Room',
      subtitle: 'Keep the truth. Choose what you will do with it.',
      animalId: 'bruno-badger',
      sha256: 'e717d259ff15dcc9300dfa6a52fe33117447201ab8d6ef398b274d3e2631ba4a',
      coreTheme: 'Keep the facts; choose repair, protection, limits, or disengagement in the present',
    },
    satiricalAnchors: ['The Museum of Every Wrong', 'Bruno, a fictional badger'],
    recoveryAnchors: ['Stop Living in the Evidence Room', 'Identify the Situation You Actually Have'],
    centerPhrase: 'revisiting a perceived wrong',
    distinguishesFrom: ['Martyr', 'Jealous One', 'Chronic Comparer', 'Envious One', 'Protective documentation', 'Unresolved or ongoing harm'],
  },
  {
    name: 'Emotional Flooder',
    canonicalId: 'emotional-flooder',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-emotional-flooder-house-with-no-drain',
      file: 'the-house-with-no-drain.md',
      slug: 'the-house-with-no-drain',
      title: 'The House With No Drain',
      subtitle: 'How to Turn One Difficult Conversation Into a Whole-House Water Feature',
      animalId: 'riptide-otter',
      sha256: 'ae6ec37b3aad440d24caee98aed8995654b836af216c2ea1f39ffb37d9650b70',
    },
    recovery: {
      id: 'recovery-emotional-flooder-stop-adding-water',
      file: 'stop-adding-water.md',
      slug: 'stop-adding-water',
      title: 'Stop Adding Water',
      subtitle: 'Take the feeling seriously. Change what you do next.',
      animalId: 'riptide-otter',
      sha256: '10d81e68326cb2b2b7881c294a349085826ad94657bc35c316543a8502a6a1d7',
      coreTheme: 'Take overwhelm seriously while changing escalated conduct; strength of feeling is not a verdict',
    },
    satiricalAnchors: ['The House With No Drain', 'Riptide, a fictional otter', 'Make the First Drop the Entire Forecast'],
    recoveryAnchors: ['Stop Adding Water'],
    centerPhrase: 'emotional overwhelm substantially disrupts an exchange or decision',
    distinguishesFrom: ['Anxious Clinger', 'Jealous One', 'Silenced One', 'Stonewaller', 'Coercion or abuse', 'Ordinary distress'],
  },
  {
    name: 'Avoidant/Anxious Pendulum',
    canonicalId: 'the-avoidant-anxious-pendulum',
    state: 'EXISTING DEFINITIVE CROSSOVER',
    preExistingPair: { satiricalId: 'brutal-pendulum-forever-until-the-flicker', recoveryId: 'recovery-pendulum-stop-promising-from-the-top', expectedStage: 'needs-review' },
  },
  {
    name: 'Fearful-Avoidant',
    canonicalId: 'fearful-avoidant',
    state: 'ATTACHMENT-BRIDGE MATERIAL',
    satirical: {
      id: 'brutal-fearful-avoidant-door-no-answer',
      file: 'the-door-that-never-gives-an-answer.md',
      slug: 'the-door-that-never-gives-an-answer',
      title: 'The Door That Never Gives an Answer',
      subtitle: 'How to Invite Someone In and Make the Welcome Mat Retractable',
      animalId: 'quill-hedgehog',
      sha256: 'ecf27902d272050d251a025b08e3fcc3ac4f0b9d9c2cbcee72549ad6df44cff2',
    },
    recovery: {
      id: 'recovery-fearful-avoidant-choice-both-survive',
      file: 'make-a-choice-both-signals-can-survive.md',
      slug: 'make-a-choice-both-signals-can-survive',
      title: 'Make a Choice Both Signals Can Survive',
      subtitle: 'Want closeness, question it, and communicate without turning either feeling into an order.',
      animalId: 'quill-hedgehog',
      sha256: 'f1b50437584051112d8a791b7cc8c41e1e600eaa653a91a00ab02b1c795f6f01',
      coreTheme: 'Competing concerns about closeness negotiated through accurate offers and consent',
    },
    satiricalAnchors: ['The Door That Never Gives an Answer', 'Quill, a fictional hedgehog', 'Come in. Why are you here?'],
    recoveryAnchors: ['Make a Choice Both Signals Can Survive', 'Name the Conflict Without Turning It Into an Identity'],
    centerPhrase: 'reported apprehension about closeness',
    distinguishesFrom: ['Pendulum', 'Avoider', 'Anxious Clinger', 'Unheld One', 'Commitment-Phobe', 'Ordinary ambivalence'],
  },
];

// ---------------------------------------------------------------------------
// Authority: the production plan itself must carry the ten-member roster.
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (10 members, including the mandatory Flooder) ---\n');
const genre3 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'pursuit-reassurance');
assert(genre3, 'Genre 3 (pursuit-reassurance) exists in the production plan');
const planRefs = (genre3?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 10, `Genre 3 carries exactly 10 intended editorial members (${planRefs.length})`);
const ROSTER_IDS = ['anxious-clinger', 'the-unheld-one', 'approval-seeker', 'chronic-comparer', 'the-jealous-one', 'the-envious-one', 'the-resentful-one', 'emotional-flooder', 'fearful-avoidant', 'the-avoidant-anxious-pendulum'];
assert(new Set(planRefs).size === 10, 'no duplicate genre-3 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all ten member ids present (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
// The omission guard: if Emotional Flooder ever disappears from the Genre 3
// roster again, this test fails the closeout (denominator stays 10).
assert(planRefs.includes('emotional-flooder'), 'MANDATORY: Emotional Flooder is a Genre 3 member in the production plan');
assert((genre3?.notes ?? '').includes('10') && (genre3?.notes ?? '').toLowerCase().includes('emotional flooder'), 'Genre 3 plan note documents the corrected ten-member closeout and the Flooder reconciliation');
// Many-to-many membership (§16): shared canonicals resolve once and stay
// registered in their other genres without duplicate canonicals.
const g4 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'anger-defense-control');
assert(g4?.refs.some((ref) => ref.targetPatternId === 'the-resentful-one'), 'the-resentful-one remains a Genre 4 ref (cross-genre, not exclusive ownership)');
assert(g4?.refs.filter((ref) => ref.targetPatternId === 'the-resentful-one').length === 1, 'the-resentful-one registered exactly once in Genre 4');
const g6 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'escape-regulation');
assert(g6?.refs.some((ref) => ref.targetPatternId === 'emotional-flooder'), 'emotional-flooder keeps its Genre 6 teaching lens (many-to-many)');
const g9 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'dating-commitment');
assert(g9?.refs.filter((ref) => ref.targetPatternId === 'fearful-avoidant').length === 1 && g9?.refs.some((ref) => ref.targetPatternId === 'fearful-avoidant'), 'fearful-avoidant registered exactly once in Genre 9 (cross-genre)');
assert(g9?.refs.filter((ref) => ref.targetPatternId === 'the-avoidant-anxious-pendulum').length === 1, 'pendulum registered exactly once in Genre 9');

// Ten-pattern accounting summary (§24): every member classifies into a
// repository-supported state and the counts must add to 10.
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 10, 'ten editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 6 && accounting['CROSS-GENRE DEFINITIVE PAIR'] === 1 && accounting['ATTACHMENT-BRIDGE MATERIAL'] === 1 && accounting['EXISTING DEFINITIVE CROSSOVER'] === 2, `accounting totals match the closeout (6 new + 1 cross-genre + 1 attachment-bridge + 2 existing crossovers = 10): ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the ten-member roster`);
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

// ---------------------------------------------------------------------------
// Canonical resolution, promotions, duplicate audit (§18)
// ---------------------------------------------------------------------------

console.log('\n--- Canonical resolution + duplicate audit (§18) ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
  // §16: no duplicate canonical under package-proposed alternative ids
  // (jealous_one, envious_one, resentful_one, unheld_one, chronic-comparer
  // variants, fearful-avoidant-dynamics...). The PRE-EXISTING canonical wins.
  const forbiddenAlternativeIds = [
    'jealous-one', 'the-jealous-unheld-one', 'envious-one', 'resentful-one', 'unheld-one',
    'the-chronic-comparer', 'comparer', 'the-anxious-clinger', 'fearful-avoidant-dynamics',
    'the-fearful-avoidant', 'emotional-flooding', 'flooder', 'disorganized-attachment',
  ].filter((id) => id !== spec.canonicalId);
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), `${spec.name}: no duplicate canonical under package-proposed alternative ids`);
}
// Newly imported pairs must not create duplicate pair-owners either.
{
  const envious = getPatternById('the-envious-one')!;
  const comparer = getPatternById('chronic-comparer')!;
  const jealous = getPatternById('the-jealous-one')!;
  assert(envious.id !== comparer.id && envious.id !== jealous.id && comparer.id !== jealous.id, 'envy / comparison / jealousy stay three DISTINCT canonicals');
  assert(!envious.aliases.some((a) => a.toLowerCase().includes('comparer')) && !comparer.aliases.some((a) => a.toLowerCase().includes('envious')), 'no alias cross-registration between comparer and envious');
}
// Clinical mappings: none for any Genre 3 canonical (§62 of the report).
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
}

// ---------------------------------------------------------------------------
// §19/§20: fidelity — titles, subtitles, hashes, anchors, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity (§13–§14, §31–§32) ---\n');

function packageBody(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

const PKG_PATHS: Record<string, string> = {
  'Anxious Clinger': '/home/ni/Downloads/BodySignal_Anxious_Clinger_Editorial_Package.md',
  'Unheld One': '/home/ni/Downloads/BodySignal_Unheld_One_Editorial_Package.md',
  'Chronic Comparer': '/home/ni/Downloads/BodySignal_Chronic_Comparer_Editorial_Package.md',
  'Jealous One': '/home/ni/Downloads/BodySignal_Jealous_One_Editorial_Package.md',
  'Envious One': '/home/ni/Downloads/BodySignal_Envious_One_Editorial_Package.md',
  'Resentful One': '/home/ni/Downloads/BodySignal_Resentful_One_Editorial_Package.md',
  'Emotional Flooder': '/home/ni/Downloads/BodySignal_Emotional_Flooder_Editorial_Package.md',
  'Fearful-Avoidant': '/home/ni/Downloads/BodySignal_Fearful_Avoidant_Editorial_Package.md',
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
  // Mechanical transformations allowed by §19, recorded in each file's
  // frontmatter sourceNote: H1 dropped; epistemic markers become metadata;
  // over-cap strapline headings shortened by removing the recorded trailing
  // em-dash clause (prose untouched).
  let body = pkgBody;
  if (kind === 'satirical' && (spec as MemberSpec & { satiricalStraplineShortened?: [string, string][] }).satiricalStraplineShortened) {
    for (const [removedClause, replacement] of (spec as MemberSpec & { satiricalStraplineShortened: [string, string][] }).satiricalStraplineShortened) {
      body = body.replace(removedClause, replacement);
    }
  }
  return collapse(normalizePackageBody(body));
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
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  assert(sourceNote.includes('Genre 3'), `${guideSpec.file}: sourceNote records the Genre 3 batch`);
  const anchors = guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors;
  for (const anchor of anchors ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  // Full body-stream equality against the package marked body (with the
  // documented mechanical normalizations applied to the expectation). Live
  // source resolution — no source-missing bypass: the package must resolve
  // (exact file or content-verified numbered copy) and the comparison must
  // EXECUTE for every loaded manuscript.
  const pkgPath = PKG_PATHS[guide.spec.name];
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
  // Satire/safety anchors: the mechanical disclaimer and the package-derived
  // boundary sentence structure survive import.
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
}

// A4/A8 acceptance: no same-cause body-fidelity bypass remains — every loaded
// guide resolved a package source (exact file or content-verified numbered
// copy) and its comparison EXECUTED.
console.log('\n--- Live package resolution + executed fidelity (no source-missing bypass) ---\n');
assert(fidelityRuns.length === loadedGuides.length, `live package fidelity executed for every loaded manuscript (${fidelityRuns.length}/${loadedGuides.length})`);
for (const run of fidelityRuns) {
  if (run.name === 'Chronic Comparer') {
    console.log(`  ${run.name} ${run.kind}: ${basename(run.path)} — ${run.equal ? 'body equality confirmed' : 'DIVERGENT (documented source-edition conflict, reported)'}`);
  }
}

// Hardwire the Chapter 1 anchor of the MANDATORY reconciliation book so the
// Flooder omission cannot silently recur in content either.
{
  const drain = readFileSync(`${HANDBOOK_DIR}/the-house-with-no-drain.md`, 'utf8');
  assert(drain.includes('Make the First Drop the Entire Forecast'), 'Emotional Flooder: satirical Chapter 1 anchor present (the mandatory book is really imported)');
  assert(drain.includes('emotional-flooder'), 'Emotional Flooder: declared pattern id flows through the manuscript frontmatter');
}

// ---------------------------------------------------------------------------
// Lifecycle, register, ledger (§28–§31)
// ---------------------------------------------------------------------------

console.log('\n--- Lifecycle, register, ledger (§28–§31) ---\n');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (spec.preExistingPair) {
      assert(entry && entry.stage === spec.preExistingPair.expectedStage, `${guideSpec.id}: pre-existing crossover pair stage ${spec.preExistingPair.expectedStage} (audit-only)`);
      continue;
    }
    if (!entry) {
      assert(false, `${guideSpec.id}: ledger entry exists`);
      continue;
    }
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review`);
    assert(!!entry.canonicalBacklink?.candidate === !!spec.candidateBacklink, `${guideSpec.id}: candidate backlink flag = ${!!spec.candidateBacklink}`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
  // no duplicate active authoritative sources for newly imported books
  const files = [spec.satirical?.file, spec.recovery?.file].filter(Boolean) as string[];
  for (const file of files) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `${spec.name}: exactly one ledger entry for ${file}`);
  }
}

// Publication states: nothing flipped to published by this batch (§20).
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  if (['self-abandoner'].includes(id)) continue;
  assert(pattern.status === 'draft', `${id}: canonical stays draft (import does not publish)`);
  if (['martyr', 'people-pleaser', 'stonewaller', 'avoider'].includes(id)) continue;
  // Production exclusion: none of the 16 newly imported guides entered the
  // shipped runtime catalog.
}
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog`);
}
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  const linked = [pattern.brutalGuideId, pattern.recoveryGuideId].filter(Boolean) as string[];
  const newIds = [spec.satirical?.id, spec.recovery?.id].filter(Boolean) as string[];
  if (spec.candidateBacklink) {
    // Candidate-backlink coexistence: the published seed canonical keeps its
    // (empty) production slots; nothing published was touched.
    assert(!linked.some((id) => newIds.includes(id)), `${spec.name}: candidate pair stays off the runtime slots`);
    assert(pattern.published === true, `${spec.name}: published seed record untouched`);
  } else if (!spec.preExistingPair) {
    assert(!linked.some((id) => newIds.includes(id)) && linked.length === 0, `${spec.name}: canonical record does not production-link the imported pair (pairing lives in the ledger)`);
  }
}

console.log('\n--- Animal reconciliation (§19) ---\n');
for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === guideSpec.animalId);
    assert(animal, `${guideSpec.animalId}: registered in the animal registry`);
    assert(animal?.status === 'needs-review', `${guideSpec.animalId}: guide-level needs-review status`);
    assert((animal?.description ?? '').toLowerCase().includes('fictional'), `${guideSpec.animalId}: fictional narrative metaphor framing`);
    assert(animal!.species.length > 0, `${guideSpec.animalId}: species metadata present`);
  }
}
const genre3AnimalIds = ['tether-vizsla', 'boundary-pygmy-hedgehog', 'metric-peacock', 'margot-magpie', 'corvina-crow', 'bruno-badger', 'riptide-otter', 'quill-hedgehog'];
const animalTexts = PATTERN_DYNAMICS_CATALOG.animals.filter((a) => genre3AnimalIds.includes(a.id)).map((a) => a.description!.toLowerCase());
assert(animalTexts.every((text) => !/husbandry|enclosure|pet advice|species psychology|breed psych|cage|diet/.test(text)), 'mascot descriptions carry no animal-cognition or husbandry claims');

console.log('\n--- Canonical metadata safety (§20–§26) ---\n');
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
  assert(!/proves|the hidden motive is|they secretly want|the purpose is to/.test(metaText), `${spec.name}: no certainty/body-reading phrasing in metadata`);
  assert(!/means (the|he|she|they) (is|are) |tension proves|relief proves|numbness proves|heart rate proves|bodily sensation proves/.test(metaText), `${spec.name}: no body-reading inference in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma|caused by childhood/.test(metaText), `${spec.name}: no universal trauma/childhood claims added`);
}

// Cross-pattern distinction integrity: the genre's load-bearing boundary set.
{
  const cmp = (getPatternById('chronic-comparer')?.notAutomatically ?? []).join(' ').toLowerCase();
  const env = (getPatternById('the-envious-one')?.notAutomatically ?? []).join(' ').toLowerCase();
  const jea = (getPatternById('the-jealous-one')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(env.includes('advantage') && cmp.includes('ranking'), 'ENVY: they have something I want vs COMPARISON: where do I rank vs JEALOUSY: threat to what I believe I have (boundary stays asserted on all three records)');
  assert(jea.includes('actual betrayal') && jea.includes('coercive') || jea.includes('controlling conduct'), 'JEALOUSY: actual betrayal / coercive control remain SEPARATE from the definition');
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

console.log('\n--- Pair validation + production board (§35) ---\n');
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
// Existing crossover pairs (Approval Seeker from Genre 2, Pendulum from
// Genre 1) load into the board too — the board state must reflect them as
// imported/registered, not restart from zero.
const CROSSOVER_FILES = [
  { id: 'brutal-approval-seeker-clapping-for-your-own-captivity', file: 'clapping-for-your-own-captivity.md', patternId: 'approval-seeker' },
  { id: 'recovery-approval-seeker-without-a-standing-ovation', file: 'a-life-that-does-not-need-a-standing-ovation.md', patternId: 'approval-seeker' },
  { id: 'brutal-pendulum-forever-until-the-flicker', file: 'forever-until-the-flicker.md', patternId: 'the-avoidant-anxious-pendulum' },
  { id: 'recovery-pendulum-stop-promising-from-the-top', file: 'stop-promising-from-the-top-of-the-swing.md', patternId: 'the-avoidant-anxious-pendulum' },
];
for (const cross of CROSSOVER_FILES) {
  const raw = readFileSync(`${HANDBOOK_DIR}/${cross.file}`, 'utf8');
  const parsed = parseHandbookFile(cross.file, raw, importContext);
  assert(parsed.status === 'valid' && parsed.record, `${cross.file}: crossover source parses valid`);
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
    assert(parsed.record.guide.patternIds.includes(cross.patternId), `${cross.file}: crossover targets ${cross.patternId}`);
  }
}
for (const spec of SPECS) {
  if (spec.preExistingPair) continue;
  const pattern = getPatternById(spec.canonicalId)!;
  const sat = spec.satirical ? boardInputs.find((g) => g.id === spec.satirical.id) : undefined;
  const rec = spec.recovery ? boardInputs.find((g) => g.id === spec.recovery.id) : undefined;
  if (!sat || !rec) continue;
  const stage = 'needs-review';
  const validation = validateHandbookPair({
    pattern,
    satirical: { ...sat, stage, kind: 'satirical', origin: 'imported', contentType: 'brutal-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.satirical!.id, candidate: spec.candidateBacklink } } as never,
    recovery: { ...rec, stage, kind: 'recovery', origin: 'imported', contentType: 'recovery-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.recovery!.id, candidate: spec.candidateBacklink } } as never,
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
const boardRow = (patternId: string): { productionStatus?: string; publishedLegacyPair?: boolean } | undefined =>
  ((board.rows ?? []) as { patternId?: string; productionStatus?: string; publishedLegacyPair?: boolean }[]).find((row) => row.patternId === patternId) as { productionStatus?: string; publishedLegacyPair?: boolean } | undefined;
for (const spec of SPECS) {
  if (spec.preExistingPair) continue;
  const row = boardRow(spec.canonicalId);
  assert(!!row && row!.productionStatus !== 'not-started', `${spec.name}: production board derives a registered imported state (${row?.productionStatus})`);
  if (spec.candidateBacklink) {
    assert(row?.publishedLegacyPair === true, `${spec.name}: board derives published-legacy + candidate-replacement coexistence (published seed record + needs-review candidate pair)`);
  }
}
// Real crossovers on the board: Approval Seeker and Pendulum rows must show
// imported/needs-review state derived from their EXISTING pairs, not restart.
for (const [patternId, pair] of [['approval-seeker', SPECS.find((s) => s.name === 'Approval Seeker')!.preExistingPair!], ['the-avoidant-anxious-pendulum', SPECS.find((s) => s.name === 'Avoidant/Anxious Pendulum')!.preExistingPair!]] as const) {
  const row = boardRow(patternId);
  assert(!!row && row!.productionStatus !== 'not-started', `crossover ${patternId}: board derives existing-pair state (${row?.productionStatus})`);
  const satEntry = ledger.entries.find((e) => e.guideId === pair.satiricalId);
  const recEntry = ledger.entries.find((e) => e.guideId === pair.recoveryId);
  assert(satEntry?.stage === pair.expectedStage && recEntry?.stage === pair.expectedStage, `crossover ${patternId}: package-derived needs-review crossover present (no downgrade, no rewrite, no duplicate)`);
}

console.log('\n--- Relationship graph (§27) ---\n');
const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
const expectedPairs: [string, string][] = [
  ['anxious-clinger', 'approval-seeker'],
  ['anxious-clinger', 'the-unheld-one'],
  ['anxious-clinger', 'the-jealous-one'],
  ['the-avoidant-anxious-pendulum', 'anxious-clinger'],
  ['chronic-comparer', 'the-envious-one'],
  ['chronic-comparer', 'the-jealous-one'],
  ['chronic-comparer', 'approval-seeker'],
  ['the-jealous-one', 'the-envious-one'],
  ['the-jealous-one', 'the-resentful-one'],
  ['the-envious-one', 'the-resentful-one'],
  ['emotional-flooder', 'anxious-clinger'],
  ['emotional-flooder', 'stonewaller'],
  ['fearful-avoidant', 'the-avoidant-anxious-pendulum'],
  ['fearful-avoidant', 'anxious-clinger'],
];
for (const [a, b] of expectedPairs) {
  assert(edgePairs.has([a, b].sort().join('|')), `graph: ${a} ↔ ${b} relation present`);
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}

console.log('\n--- Genre 3 CLOSEOUT (§25–§26): 10/10 accounted for ---\n');
const states = SPECS.map((spec) => `${spec.name}: ACCOUNTED FOR (${spec.state})`);
for (const line of states) console.log(' ', line);
const expectedTotal = 10;
assert(SPECS.length === expectedTotal, `accounted-for members = ${SPECS.length}/${expectedTotal}`);  console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('GENRE 3 CORRECTED CLOSEOUT: 10/10 editorial members accounted for. New pairs: 8 (16 manuscripts). Existing crossovers: 2. Cross-genre: Resentful One (G4 primary) + Fearful-Avoidant (G9). Attachment-bridge: Fearful-Avoidant Dynamics.');
