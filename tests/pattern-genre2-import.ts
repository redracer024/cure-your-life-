/**
 * Genre 2 (Caretaking / Approval / Losing Yourself) handbook import tests.
 *
 * Covers the Genre 2 closeout batch: 12 definitive editorial packages →
 * 25 newly imported manuscripts (12 full pairs + the Martyr Recovery
 * half-pair completion), 5 authorized canonical promotions in total, and the
 * FINAL 13th package (generic Chronic Rescuer) imported as the closeout itself:
 * 14 of 14 intended patterns now resolve to complete definitive editorial
 * pairs, with the Chronic Rescuer canonical promoted from raw #111 under
 * the authorized final closeout. Distinct from
 * the-chronic-rescuer-of-strays (raw #72), whose canonical is unchanged.
 *
 * People-Pleaser and the Martyr satirical guide predate this batch and are
 * asserted as audit-only (existing-complete, untouched).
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
  /** Files that newly arrived in this batch. */
  satirical?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string };
  recovery?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string; coreTheme: string };
  /** Satirical-guide strapline heading was mechanically shortened to the 120-char schema cap (allowed transformation; prose untouched). Exact [from → to] clause replacements applied to the package body when computing the expectation. */
  satiricalStraplineShortened?: [string, string][];
  satiricalAnchors: string[];
  recoveryAnchors: string[];
  /** The canonical-center phrase that must be present in the description. */
  centerPhrase?: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom?: string[];
  /** Authorized planned→canonical promotion in this batch. */
  promoted?: boolean;
  /** True when the canonical already pointed guide slots at a pre-existing seed-era record (§30 report-only case). */
  legacySlotConflict?: boolean;
}

const SPECS: PairSpec[] = [
  {
    name: 'Over-Responsible One',
    canonicalId: 'over-responsible-one',
    promoted: true,
    satirical: {
      id: 'brutal-over-responsible-human-safety-net',
      file: 'the-human-safety-net.md',
      slug: 'the-human-safety-net',
      title: 'The Human Safety Net',
      subtitle: 'The Ultimate Guide to Making Every Loose End Your Personal Emergency',
      animalId: 'liability-beaver',
      sha256: '2c8cd9b0c2b51191053a3adbe39e3f058ea2f37f9972ff81b19f59c8783c5306',
    },
    recovery: {
      id: 'recovery-over-responsible-carry-your-part',
      file: 'carry-your-part.md',
      slug: 'carry-your-part',
      title: 'Carry Your Part',
      subtitle: "Name the owner, set the limit, and stop signing for everyone else's outcomes",
      animalId: 'liability-beaver',
      sha256: '529485313928864af85d13c13920d4297c4350111cbf19d2ec45e3c0652a5a72',
      coreTheme: 'Accurate responsibility and sustainable shared work',
    },
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Beaver Damming Your Plumbing', '']],
    satiricalAnchors: [
      'The Human Safety Net',
      'The ordinary consequence interception',
      'Conclusion: The Collapsed Dam',
    ],
    recoveryAnchors: [
      'Carry Your Part',
      'Name the owner',
      'Conclusion: The Ringing Phone Is a Question',
    ],
    centerPhrase: 'assume more ownership, blame, work, or responsibility',
    distinguishesFrom: ['Compulsive Caretaker', 'Approval Seeker', 'Imposed overload or unfair labor', 'Agreed caregiving'],
  },
  {
    name: 'Compulsive Caretaker',
    canonicalId: 'the-compulsive-caretaker',
    satirical: {
      id: 'brutal-compulsive-caretaker-i-swear-im-not-your-mother',
      file: 'i-swear-im-not-your-mother.md',
      slug: 'i-swear-im-not-your-mother',
      title: "I Swear I'm Not Your Mother",
      subtitle: 'The Ultimate Guide to Turning Care into an Unrequested Management Service',
      animalId: 'patient-zero-guinea-pig',
      sha256: 'c22abe049952ec7ddc46641ea08cb8ff5ab8a05b243fd68305cc88ef66af1627',
    },
    recovery: {
      id: 'recovery-compulsive-caretaker-help-without-taking-over',
      file: 'help-without-taking-over.md',
      slug: 'help-without-taking-over',
      title: 'Help Without Taking Over',
      subtitle: 'Ask, agree, and stop treating refusal as a personal injury',
      animalId: 'patient-zero-guinea-pig',
      sha256: '27fd722e2b157329cdc3f8ce8829b5ff9353411370f6a7f64c00cb26d02ca592',
      coreTheme: 'Care that preserves choice and respects limits',
    },
    satiricalStraplineShortened: [['—and Ending Up Alone with a Fictional Guinea Pig Named Patient Zero', '']],
    satiricalAnchors: [
      "I Swear I'm Not Your Mother",
      'The Smallening Department',
    ],
    recoveryAnchors: [
      'Help Without Taking Over',
      'Put Down the Clipboard',
    ],
    centerPhrase: 'attuning to and absorbing others',
    distinguishesFrom: ['Over-Responsible One', 'Controlling behavior', 'Agreed caregiving'],
  },
  {
    name: 'Enabler',
    canonicalId: 'the-enabler',
    satirical: {
      id: 'brutal-enabler-co-pilot-of-the-crash',
      file: 'the-co-pilot-of-the-crash.md',
      slug: 'the-co-pilot-of-the-crash',
      title: 'The Co-Pilot of the Crash',
      subtitle: 'The Ultimate Guide to Turning Every Warning into Another Excuse',
      animalId: 'band-aid-sugar-glider',
      sha256: '501ff631384e7a1bc2969a089f0924947c333ee54c18e018f1b908a172884c28',
    },
    recovery: {
      id: 'recovery-enabler-stop-covering-for-the-damage',
      file: 'stop-covering-for-the-damage.md',
      slug: 'stop-covering-for-the-damage',
      title: 'Stop Covering for the Damage',
      subtitle: 'Keep compassion. End the lies, blank checks, and borrowed blame.',
      animalId: 'band-aid-sugar-glider',
      sha256: '8122c04f6bdee30b6e42fa2dd7c57cce2ebb918882c9c3c095045241c0dae8c4',
      coreTheme: 'Support with truth, limits, and accurate responsibility',
    },
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Sugar Glider Named Band-Aid', '']],
    satiricalAnchors: [
      'The Co-Pilot of the Crash',
      'The Martyrdom Department',
    ],
    recoveryAnchors: [
      'Stop Covering for the Damage',
      'Offer Help You Can Stand Behind',
    ],
    centerPhrase: "absorbing another person's choices",
    distinguishesFrom: ['The White Knight', 'Over-Responsible One', 'Compulsive Caretaker'],
  },
  {
    name: 'White Knight',
    canonicalId: 'the-white-knight',
    satirical: {
      id: 'brutal-white-knight-i-can-fix-them',
      file: 'i-can-fix-them.md',
      slug: 'i-can-fix-them',
      title: 'I Can Fix Them',
      subtitle: 'The Ultimate Guide to Turning a Relationship into Your Personal Rescue Operation',
      animalId: 'savior-rescue-pig',
      sha256: 'a18d2e64984c7ff8dece3b18387bf3f75ccd64736d21f0da8fc9d81f63bd4618',
    },
    recovery: {
      id: 'recovery-white-knight-put-down-the-cape',
      file: 'put-down-the-cape.md',
      slug: 'put-down-the-cape',
      title: 'Put Down the Cape',
      subtitle: 'Know the person, agree on the help, and stop making their life your proof',
      animalId: 'savior-rescue-pig',
      sha256: 'b515e87f7afe7c0d35b8cfaabd8d672061c74f983e87b25431af6edb44ab95f2',
      coreTheme: 'Mutual relationships beyond the rescue role',
    },
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Pig Named Savior', '']],
    satiricalAnchors: [
      'I Can Fix Them',
      'The Rehabilitation Department',
      'A Cape With No Job',
    ],
    recoveryAnchors: [
      'Put Down the Cape',
      'Cancel the Fantasy Contract',
    ],
    centerPhrase: 'protective role',
    distinguishesFrom: ['The Enabler', 'Compulsive Caretaker', 'Over-Responsible One'],
  },
  {
    name: 'Boundary-Less One',
    canonicalId: 'the-boundary-less-one',
    satirical: {
      id: 'brutal-boundary-less-house-with-no-doors',
      file: 'the-house-with-no-doors.md',
      slug: 'the-house-with-no-doors',
      title: 'The House With No Doors',
      subtitle: 'The Ultimate Guide to Turning Every Request into Permission',
      animalId: 'barnaby-golden-retriever',
      sha256: '13d3313c269fe6055175c0313ae8c7272d33a2a961329b9af9badcb9a031ca4f',
    },
    recovery: {
      id: 'recovery-boundary-less-put-a-door-on-it',
      file: 'put-a-door-on-it.md',
      slug: 'put-a-door-on-it',
      title: 'Put a Door on It',
      subtitle: 'Know your limit, say it clearly, and make your action match',
      animalId: 'barnaby-golden-retriever',
      sha256: 'dd039dc32f5538bc38ba9d2028b0fd0afe168dbe8547c2f4adcebcc69b51fbc9',
      coreTheme: 'Deliberate access and honest agreement',
    },
    satiricalStraplineShortened: [['—and Living with a Fictional Golden Retriever Named Barnaby Who Treats the Guest List as a Suggestion', '']],
    satiricalAnchors: [
      'The House With No Doors',
      'The secret preference',
    ],
    recoveryAnchors: [
      'Put a Door on It',
      'Consult the Occupant',
    ],
    centerPhrase: 'limits around access, time, resources',
    distinguishesFrom: ['Overloaded One', 'Over-Responsible One', 'The Enabler'],
  },
  {
    name: 'Overloaded One',
    canonicalId: 'overloaded-one',
    promoted: true,
    satirical: {
      id: 'brutal-overloaded-atlas-accepted-another-meeting',
      file: 'atlas-accepted-another-meeting.md',
      slug: 'atlas-accepted-another-meeting',
      title: 'Atlas Accepted Another Meeting',
      subtitle: 'The Ultimate Guide to Scheduling More Life Than You Can Actually Live',
      animalId: 'deadline-fancy-rat',
      sha256: 'e7537c0a075aeaee813a3f68e47d79d1abdbc294bfa35c8e3e61aef688b15145',
    },
    recovery: {
      id: 'recovery-overloaded-make-the-load-fit',
      file: 'make-the-load-fit.md',
      slug: 'make-the-load-fit',
      title: 'Make the Load Fit',
      subtitle: 'Remove work, change the promise, or get resources. Stop pretending capacity is infinite.',
      animalId: 'deadline-fancy-rat',
      sha256: '95470f7b9b1f0082f97e3c2c5512c4f13976140b8972768b5b17b53c797183b1',
      coreTheme: 'Sustainable commitments and visible capacity',
    },
    // Mechanical note: the Atlas strapline was shortened but RETAINED its
    // mascot clause up to the cap (only ' Running Across Your Keyboard' and
    // the 'and' were cut), so the expectation keeps the retained clause.
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Rat Named Deadline Running Across Your Keyboard', '—Ending Up with a Fictional Rat Named Deadline']],
    satiricalAnchors: [
      'Atlas Accepted Another Meeting',
      'The Yes Reflex',
      'The Delegation Delusion',
    ],
    recoveryAnchors: [
      'Make the Load Fit',
      'Make One Promise Accurate',
    ],
    centerPhrase: 'commitments that exceed available time, attention, energy',
    distinguishesFrom: ['Over-Responsible One', 'Boundary-Less One', 'Structural or imposed overload'],
  },
  {
    name: 'Self-Abandoner',
    canonicalId: 'self-abandoner',
    // §30 FINAL RESOLUTION (task §8): the canonical's production slots still
    // point at the published seed pair (brutal-self-abandoner /
    // recovery-self-abandoner), so the definitive pair is registered through
    // the narrow CANDIDATE-BACKLINK mechanism: needs-review recorded in the
    // ledger without touching the published slots, the published prose, or
    // the seed guides. Approval is architecturally blocked until a human
    // completes the slot hand-off (validateCanonicalBacklink).
    legacySlotConflict: true,
    satirical: {
      id: 'brutal-self-abandoner-house-with-someone-elses-furniture',
      file: 'the-house-with-someone-elses-furniture.md',
      slug: 'the-house-with-someone-elses-furniture',
      title: "The House With Someone Else's Furniture",
      subtitle: 'The Ultimate Guide to Consulting Everyone Except the Person Who Lives There',
      animalId: 'abandon-hermit-crab',
      sha256: '61b085d4cc23218aa212e53780edaa87c406e7365d2b27f4e3c7efe8d108e61b',
    },
    recovery: {
      id: 'recovery-self-abandoner-put-yourself-back-in-the-decision',
      file: 'put-yourself-back-in-the-decision.md',
      slug: 'put-yourself-back-in-the-decision',
      title: 'Put Yourself Back in the Decision',
      subtitle: 'Name what matters, stop calling every cost nothing, and act on what you can change',
      animalId: 'abandon-hermit-crab',
      sha256: '73fedcf306cf8c0b230a6ca83c737caa444f7943cff7e45d87477babf8b92012',
      coreTheme: 'Honest consideration of personal needs within real relationships and constraints',
    },
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Hermit Crab Named Abandon', '']],
    satiricalAnchors: [
      "The House With Someone Else's Furniture",
      "The Day You Didn't Mention",
    ],
    recoveryAnchors: [
      'Put Yourself Back in the Decision',
      'Your Life Needs Your Input',
    ],
    centerPhrase: "discounting or overriding one's own relevant needs",
    distinguishesFrom: ['The People-Pleaser', 'The Martyr', 'Approval Seeker'],
  },
  {
    name: 'Approval Seeker',
    canonicalId: 'approval-seeker',
    promoted: true,
    satirical: {
      id: 'brutal-approval-seeker-clapping-for-your-own-captivity',
      file: 'clapping-for-your-own-captivity.md',
      slug: 'clapping-for-your-own-captivity',
      title: 'Clapping for Your Own Captivity',
      subtitle: 'How to Turn Every Room Into an Audition and Let a Monkey Run Your Performance Reviews',
      animalId: 'applause-capuchin',
      sha256: 'bd3575f85a9c611e8f1658fe0e35015673a469289f06d257f1a76b142aba439d',
    },
    recovery: {
      id: 'recovery-approval-seeker-without-a-standing-ovation',
      file: 'a-life-that-does-not-need-a-standing-ovation.md',
      slug: 'a-life-that-does-not-need-a-standing-ovation',
      title: 'A Life That Does Not Need a Standing Ovation',
      subtitle: 'Keeping Your Warmth, Finding Your Preferences, and Choosing When Feedback Matters',
      animalId: 'applause-capuchin',
      sha256: 'bd565e2414b7c3062704ec4e72f20d6bb41933a7a673d4527093cd8435516158',
      coreTheme: 'Flexible participation guided by preferences, values, boundaries, context, and accountable communication',
    },
    // No strapline shortening: this file passed the schema cap as authored.
    satiricalAnchors: [
      'Clapping for Your Own Captivity',
      'Applauding your own review',
      'Questions That Leave Room for a Person',
    ],
    recoveryAnchors: [
      'A Life That Does Not Need a Standing Ovation',
      'The Clipboard Is Optional',
    ],
    centerPhrase: "preserving others' favorable judgments",
    distinguishesFrom: ['The People-Pleaser', 'Chronic Comparer', 'Anxious Clinger'],
  },
  {
    name: 'Chronic Apologizer',
    canonicalId: 'the-chronic-apologizer',
    satirical: {
      id: 'brutal-chronic-apologizer-sorry-about-the-apology',
      file: 'sorry-about-the-apology.md',
      slug: 'sorry-about-the-apology',
      title: 'Sorry About the Apology',
      subtitle: 'The Ultimate Guide to Taking the Blame Before Anyone Has Identified the Problem',
      animalId: 'pip-mouse',
      sha256: 'f75fef7250bbdf60c37951ee1ad3f223abe9fc3810475dde0b93f4bb8e66d4a3',
    },
    recovery: {
      id: 'recovery-chronic-apologizer-apologize-for-the-actual-thing',
      file: 'apologize-for-the-actual-thing.md',
      slug: 'apologize-for-the-actual-thing',
      title: 'Apologize for the Actual Thing',
      subtitle: 'Own your part, repair it, and stop asking forgiveness for ordinary participation',
      animalId: 'pip-mouse',
      sha256: 'c87d907ef5956ad212a72464f658d9e60c17679c6860bf846612854ccf18c40e',
      coreTheme: 'Accurate responsibility and apologies that lead to action',
    },
    satiricalStraplineShortened: [['—and Living with a Fictional Mouse Named Pip Who Keeps Filing Duplicate Apologies', '']],
    satiricalAnchors: [
      'Sorry About the Apology',
      'The identity collapse',
      'Faults, Not Footprints',
    ],
    recoveryAnchors: [
      'Apologize for the Actual Thing',
      'Specific Fault, Specific Repair',
    ],
    centerPhrase: 'apology arrives before its object',
    distinguishesFrom: ['Approval Seeker', 'Self-Abandoner', 'Ordinary courtesy'],
  },
  {
    name: 'Serial Fixer',
    canonicalId: 'serial-fixer',
    promoted: true,
    satirical: {
      id: 'brutal-serial-fixer-in-love-with-the-blueprint',
      file: 'in-love-with-the-blueprint.md',
      slug: 'in-love-with-the-blueprint',
      title: 'In Love With the Blueprint',
      subtitle: 'The Ultimate Guide to Dating the Renovation and Complaining When the Owner Changes the Plan',
      animalId: 'manny-mantis-shrimp',
      sha256: '91b11a60093fbdfddbd67b2c53b65969811e4f47a99277d016b1ccff0c08b3f1',
    },
    recovery: {
      id: 'recovery-serial-fixer-their-life-is-not-your-draft',
      file: 'their-life-is-not-your-draft.md',
      slug: 'their-life-is-not-your-draft',
      title: 'Their Life Is Not Your Draft',
      subtitle: 'Check the agreement, stop directing the person, and decide honestly about the relationship',
      animalId: 'manny-mantis-shrimp',
      sha256: '138ed30f3338073f6c8e09688a143f6d5608475acee40a3c83d951e0e3ee6eb1',
      coreTheme: 'Mutual connection without ownership of another person’s development',
    },
    satiricalStraplineShortened: [['—with Manny, Your Fictional Mantis Shrimp Contractor', '']],
    satiricalAnchors: [
      'In Love With the Blueprint',
      'The gratitude conversion',
      'Stop Dating the Completion Date',
    ],
    recoveryAnchors: [
      'Their Life Is Not Your Draft',
      'Meet the Person Outside the Improvement Plan',
    ],
    centerPhrase: 'privately preferred future version of them',
    distinguishesFrom: ['White Knight', 'Compulsive Caretaker', 'The Martyr', 'The Enabler'],
  },
  {
    name: 'Chronic Rescuer of Strays',
    canonicalId: 'the-chronic-rescuer-of-strays',
    satirical: {
      id: 'brutal-chronic-rescuer-of-strays-no-one-left-behind-except-the-care-plan',
      file: 'no-one-left-behind-except-the-care-plan.md',
      slug: 'no-one-left-behind-except-the-care-plan',
      title: 'No One Left Behind Except the Care Plan',
      subtitle: 'The Ultimate Guide to Letting Just One More Replace an Actual Capacity Decision',
      animalId: 'triage-barn-cat',
      sha256: 'b7e11247511e3a4b0bc9b840d3a2a34e9b164c5a6d4e0aabf197e422f6c05f3a',
    },
    recovery: {
      id: 'recovery-chronic-rescuer-of-strays-make-the-rescue-real',
      file: 'make-the-rescue-real.md',
      slug: 'make-the-rescue-real',
      title: 'Make the Rescue Real',
      subtitle: 'Stop adding, assess the care, and act on what the animals actually need',
      animalId: 'triage-barn-cat',
      sha256: 'b1441043accf21cb543f68627ec9aa92b3268ad062064da45bdcaab3c6f2b5c5',
      coreTheme: 'Demonstrated care capacity over rescue identity',
    },
    satiricalStraplineShortened: [['—and Ending Up with a Fictional Barn Cat Named Triage Reviewing Your Sanctuary Brochure', '']],
    satiricalAnchors: [
      'No One Left Behind Except the Care Plan',
      'I Saved Them All Is Not the Last Question',
    ],
    recoveryAnchors: [
      'Make the Rescue Real',
      'The Animals Need Care, Not Your Certificate',
    ],
    centerPhrase: 'continuing rescue commitments',
    distinguishesFrom: ['A clinical hoarding diagnosis', 'The White Knight', 'Multiple-animal ownership'],
  },
  {
    name: 'Chronic Rescuer',
    canonicalId: 'chronic-rescuer',
    promoted: true,
    satirical: {
      id: 'brutal-chronic-rescuer-dispatch-is-on-his-way',
      file: 'dispatch-is-on-his-way.md',
      slug: 'dispatch-is-on-his-way',
      title: 'Dispatch Is on His Way',
      subtitle: "How to Become the Entire Emergency Response Team for Buildings That Aren't on Fire",
      animalId: 'dispatch-puffin',
      sha256: 'df4bd313157f391b97f9fa969d81429738f07685b2e99fc8ee37fc588268af30',
    },
    recovery: {
      id: 'recovery-chronic-rescuer-check-the-scene',
      file: 'check-the-scene-before-you-launch.md',
      slug: 'check-the-scene-before-you-launch',
      title: 'Check the Scene Before You Launch',
      subtitle: 'Help people through the hard part without automatically carrying them out of it.',
      animalId: 'dispatch-puffin',
      sha256: '3d5620bd3518985fa9c99a64c61bf5e82bd4c2b7dd2ad214def1cf288007a8b1',
      coreTheme: 'Assess need, consent, capacity, urgency, and responsibility before taking over.',
    },
    // No strapline shortening: both package subtitles pass the 120-char
    // section schema cap as authored.
    satiricalAnchors: [
      'Dispatch Is on His Way',
      'Establish the Dispatch Center',
      'Remove the Consequence Before Anyone Can Learn From It',
      'Stand down long enough to find out whether they wanted you here',
    ],
    recoveryAnchors: [
      'Check the Scene Before You Launch',
      'Catch the Moment Before Intervention',
      'Before you save them, find out whether they need saving',
    ],
    centerPhrase: 'interventions that take over, shield, or extract another person',
    distinguishesFrom: ['White Knight', 'Serial Fixer', 'Compulsive Caretaker', 'The Enabler', 'Over-Responsible One', 'The Martyr', 'Chronic Rescuer of Strays'],
  },
  {
    name: 'Martyr',
    canonicalId: 'martyr',
    // Satirical guide (Look What I Did For You) predates this batch and stays
    // approved/authoritative; this batch imported the Recovery half only.
    recovery: {
      id: 'recovery-martyr-giving-without-a-receipt',
      file: 'ledgers-guide-to-giving-without-a-receipt.md',
      slug: 'ledgers-guide-to-giving-without-a-receipt',
      title: "Ledger's Guide to Giving Without a Receipt",
      subtitle: 'State the terms, stop retroactive billing, and change what is actually unfair',
      animalId: 'ledger-sphynx',
      sha256: 'd0aa66e19361ae6d6cbe568cb273b172b774c6cc96fbb144bd2af419ea038870',
      coreTheme: 'Honest giving and explicit agreements without moral debt collection',
    },
    satiricalAnchors: [],
    recoveryAnchors: [
      "Ledger's Guide to Giving Without a Receipt",
      'No More Invisible Invoices',
    ],
    centerPhrase: 'over-giving or over-functioning',
    distinguishesFrom: ['People-Pleaser', 'Over-Responsible One'],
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
// §5–§12: canonical resolution, promotions, no duplicates
// ---------------------------------------------------------------------------

console.log('--- Canonical resolution + authorized promotions (§5–§12) ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
  // §10–§12: no duplicate canonical under package-proposed alternative ids.
  const proposedIds = ['the-over-responsible-one', 'over-responsible', 'the-overloaded-one', 'the-approval-seeker', 'the-serial-fixer', 'the-chronic-rescuer'].filter((id) => id !== spec.canonicalId);
  assert(proposedIds.every((id) => !getPatternById(id)), `${spec.name}: no duplicate canonical under package-proposed alternative ids`);
}

{
  // Five authorized planned→canonical promotions in the Genre 2 story
  // (the final closeout promoted the generic Chronic Rescuer from raw #111).
  for (const id of ['over-responsible-one', 'overloaded-one', 'approval-seeker', 'serial-fixer', 'chronic-rescuer']) {
    const pattern = getPatternById(id)!;
    assert(pattern.published === false, `${id}: promoted canonical remains unpublished`);
    assert(pattern.status === 'draft', `${id}: draft canonical status`);
    assert(pattern.sourceNote?.includes('Genre 2') || pattern.sourceNote?.includes('Genre 2 closeout'), `${id}: sourceNote records the Genre 2 promotion`);
    assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
    assert(pattern.notAutomatically !== undefined && pattern.notAutomatically.length > 0, `${id}: package-derived distinctions seeded`);
  }
  // Raw provenance preserved: the raw inventory rows are untouched.
  const inventory = readFileSync('content-import/pattern-library/raw-pattern-inventory.ts', 'utf8');
  assert(inventory.includes("sourceOrdinal: 67, rawName: 'The Approval Seeker'"), 'raw #67 inventory row unchanged (Approval Seeker provenance preserved)');
  assert(inventory.includes("sourceOrdinal: 111, rawName: 'The Chronic Rescuer'"), 'raw #111 inventory row unchanged (Chronic Rescuer provenance preserved)');
  assert(/sourceOrdinal: 72[^"]*rescuing animals[^"]*distinguish from row 111/.test(inventory), 'raw #72/#111 stay DISTINGUISHED (strays vs generic rescuer)');
  // Approval Seeker is NOT a people-pleaser duplicate: distinct center + overlap edge only.
  const as = getPatternById('approval-seeker')!;
  const pp = getPatternById('people-pleaser')!;
  assert(as.id !== pp.id && !as.aliases.some((a) => a.includes('people-pleaser')), 'approval-seeker: distinct canonical from people-pleaser');
  assert(SEED_PATTERN_RELATIONS.some((l) => [l.fromPatternId, l.toPatternId].sort().join('|') === ['approval-seeker', 'people-pleaser'].sort().join('|')), 'approval-seeker ↔ people-pleaser overlap edge present in the graph');
}

// ---------------------------------------------------------------------------
// §14/§32: fidelity — titles, subtitles, hashes, anchors, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity (§13–§14, §31–§32) ---\n');

function packageBody(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

const PKG_PATHS: Record<string, string> = {
  'Over-Responsible One': '/home/ni/Downloads/BodySignal_Over_Responsible_One_Editorial_Package.md',
  'Compulsive Caretaker': '/home/ni/Downloads/BodySignal_Compulsive_Caretaker_Editorial_Package.md',
  Enabler: '/home/ni/Downloads/BodySignal_Enabler_Editorial_Package.md',
  'White Knight': '/home/ni/Downloads/BodySignal_White_Knight_Editorial_Package.md',
  'Boundary-Less One': '/home/ni/Downloads/BodySignal_Boundary_Less_One_Editorial_Package.md',
  'Overloaded One': '/home/ni/Downloads/BodySignal_Overloaded_One_Editorial_Package.md',
  'Self-Abandoner': '/home/ni/Downloads/BodySignal_Self_Abandoner_Editorial_Package.md',
  'Approval Seeker': '/home/ni/Downloads/BodySignal_Approval_Seeker_Editorial_Package.md',
  'Chronic Apologizer': '/home/ni/Downloads/BodySignal_Chronic_Apologizer_Editorial_Package.md',
  'Serial Fixer': '/home/ni/Downloads/BodySignal_Serial_Fixer_Editorial_Package.md',
  'Chronic Rescuer': '/home/ni/Downloads/BodySignal_Chronic_Rescuer_Editorial_Package.md',
  'Chronic Rescuer of Strays': '/home/ni/Downloads/BodySignal_Chronic_Rescuer_of_Strays_Editorial_Package.md',
  Martyr: '/home/ni/Downloads/BodySignal_Martyr_Recovery_Editorial_Package.md',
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

function expectedNormalizedBody(spec: PairSpec, kind: 'satirical' | 'recovery', pkgBody: string): string {
  // Mechanical transformations allowed by §14, already recorded in each
  // file's frontmatter mechanical note:
  //   1. H1 dropped (title carried in frontmatter).
  //   2. Epistemic markers stripped from headings (they become metadata).
  //   3. Satirical strapline headings shortened to the 120-char section
  //      schema cap (one clause cut; marked prose untouched).
  let body = pkgBody;
  if (kind === 'satirical' && spec.satiricalStraplineShortened) {
    for (const [removedClause, replacement] of spec.satiricalStraplineShortened) {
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
  const anchors = guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors;
  for (const anchor of anchors) {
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
    assert(equal, `${guideSpec.file}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
    fidelityRuns.push({ name: guide.spec.name, kind: guide.kind, path: resolvedPkg, equal });
  }
}

// A4-style acceptance (same-cause fix): every loaded manuscript resolved a
// package source and executed its live comparison — notably Approval Seeker,
// whose numbered package copies previously caused a silent skip here.
console.log('\n--- Live package resolution + executed fidelity (no source-missing bypass) ---\n');
assert(fidelityRuns.length === loadedGuides.length, `live package fidelity executed for every loaded manuscript (${fidelityRuns.length}/${loadedGuides.length})`);
for (const run of fidelityRuns) {
  if (run.name === 'Approval Seeker') {
    console.log(`  Approval Seeker ${run.kind}: ${basename(run.path)} — ${run.equal ? 'body equality confirmed' : 'DIVERGENT'}`);
  }
}

// Recovery voice: each book keeps its own confrontation; profanity preserved.
for (const [file, word] of [
  ['ledgers-guide-to-giving-without-a-receipt.md', 'IF THE GIFT HAS TERMS'],
  ['apologize-for-the-actual-thing.md', 'stop asking forgiveness for ordinary participation'],
  ['put-down-the-cape.md', 'Stop making their life your proof'],
] as const) {
  assert(readFileSync(`${HANDBOOK_DIR}/${file}`, 'utf8').toLowerCase().includes(word.toLowerCase()), `${file}: recovery voice anchor preserved ("${word}")`);
}

console.log('\n--- Lifecycle, registry, ledger (§28–§31) ---\n');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (!entry) {
      assert(false, `${guideSpec.id}: ledger entry exists`);
      continue;
    }
    if (spec.legacySlotConflict) {
      // Candidate-replacement registration (§30 resolved §8): the definitive
      // pair is registered needs-review through CANDIDATE backlinks because
      // the canonical's production slots still point at the published seed
      // pair. Nothing published was touched.
      assert(entry.stage === 'needs-review', `${guideSpec.id}: candidate pair registered needs-review`);
      assert(entry.canonicalBacklink?.candidate === true, `${guideSpec.id}: backlink is a safe candidate backlink (slot untouched)`);
      continue;
    }
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review`);
    assert(!entry.canonicalBacklink?.candidate, `${guideSpec.id}: backlink is a real (non-candidate) backlink`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
  // no duplicate active authoritative sources
  const files = [spec.satirical?.file, spec.recovery?.file].filter(Boolean) as string[];
  for (const file of files) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `${spec.name}: exactly one ledger entry for ${file}`);
  }
}

// Martyr satirical guide: pre-existing approved authoritative source untouched.
const martyrSat = ledger.entries.find((e) => e.guideId === 'brutal-martyr-ledger');
assert(martyrSat?.stage === 'approved', 'Martyr: existing satirical guide remains approved/authoritative (audit-only, untouched)');
// The ledger's source of record is the approved SECOND edition of the Martyr
// satire; this batch did not change it. (The reader's registration was the
// part that had drifted, and now resolves to this same file.)
assert(martyrSat?.sourceFile === 'the-complete-morons-handbook-to-behavioral-martyrdom.md', 'Martyr: ledger source of record remains the approved second edition');

// §30 audit: the People-Pleaser definitive pair pre-exists and is untouched.
const ppSat = ledger.entries.find((e) => e.guideId === 'brutal-people-pleaser-waffles');
const ppRec = ledger.entries.find((e) => e.guideId === 'recovery-people-pleaser-waffles');
assert(ppSat?.stage === 'approved' && ppRec?.stage === 'approved', 'People-Pleaser: existing definitive pair remains approved (audit-only, untouched)');

// §29/§34: Self-Abandoner seed guides were NOT replaced or deleted.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
assert(shippedGuideIds.has('brutal-self-abandoner') && shippedGuideIds.has('recovery-self-abandoner'), 'Self-Abandoner: published seed guides remain in the shipped catalog (nothing silently replaced)');
const saPattern = getPatternById('self-abandoner')!;
assert(saPattern.brutalGuideId === 'brutal-self-abandoner' && saPattern.recoveryGuideId === 'recovery-self-abandoner', 'Self-Abandoner: canonical slots still point at the seed pair (hand-over is a human-review item)');
assert(saPattern.published === true, 'Self-Abandoner: published seed state unchanged');

// Publication states: nothing flipped to published by this batch.
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.published === false || spec.canonicalId === 'self-abandoner', `${spec.name}: canonical not published by this batch`);
}

// Production exclusion: none of the 23 newly imported guides entered the
// shipped runtime catalog.
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog`);
}
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  if (spec.legacySlotConflict) continue;
  const linked = [pattern.brutalGuideId, pattern.recoveryGuideId].filter(Boolean) as string[];
  assert(!linked.includes(spec.satirical?.id ?? '') && !linked.includes(spec.recovery?.id ?? ''), `${spec.name}: canonical record does not production-link the imported pair (pairing lives in the ledger)`);
}

console.log('\n--- Animal reconciliation (§19) ---\n');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === guideSpec.animalId);
    assert(animal, `${guideSpec.animalId}: registered in the animal registry`);
    assert(animal?.status === 'needs-review', `${guideSpec.animalId}: guide-level needs-review status`);
    assert((animal?.description ?? '').toLowerCase().includes('fictional') || guideSpec.animalId === 'ledger-sphynx', `${guideSpec.animalId}: fictional narrative metaphor framing`);
    assert(animal!.species.length > 0, `${guideSpec.animalId}: species metadata present`);
    if (guideSpec.animalId === 'ledger-sphynx') {
      assert((animal?.description ?? '').toLowerCase().includes('metaphor'), 'ledger-sphynx: narrative-metaphor framing (established seed mascot)');
    }
  }
}
const genre2AnimalIds = ['liability-beaver', 'patient-zero-guinea-pig', 'band-aid-sugar-glider', 'savior-rescue-pig', 'barnaby-golden-retriever', 'deadline-fancy-rat', 'abandon-hermit-crab', 'applause-capuchin', 'pip-mouse', 'manny-mantis-shrimp', 'triage-barn-cat', 'dispatch-puffin'];
const animalTexts = PATTERN_DYNAMICS_CATALOG.animals.filter((a) => genre2AnimalIds.includes(a.id)).map((a) => a.description!.toLowerCase());
assert(animalTexts.every((text) => !/husbandry|enclosure|pet advice|species psychology|real (beavers|cats|dogs|mice|rats|crabs|monkeys|shrimp)/.test(text)), 'mascot descriptions carry no animal-cognition or husbandry claims');
// Canonical animals: established canonical animals preserved, package mascots
// stay guide-level (people-pleaser/martyr precedent).
assert(getPatternById('martyr')!.animals.join(',') === 'ledger-sphynx', 'Martyr: canonical animal preserved');
assert(!getPatternById('over-responsible-one')!.animals.includes('liability-beaver'), 'ORO: guide mascot not force-added to canonical animals');

console.log('\n--- Canonical metadata safety (§20–§26) ---\n');

for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  if (spec.centerPhrase) {
    assert(pattern.description.includes(spec.centerPhrase), `${spec.name}: canonical center preserved in description`);
  }
  assert(pattern.clinicalOverlapIds.length === 0, `${spec.name}: clinicalOverlapIds still []`);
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
  assert(!/means (the|he|she|they) (is|are) |tension proves|relief proves|numbness proves|heart rate proves/.test(metaText), `${spec.name}: no body-reading inference in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma|parentification is|abandonment wound caused/.test(metaText), `${spec.name}: no universal trauma/childhood claims added`);
  // §25 regression: the tri-distinction stays asserted on all three records.
  if (['people-pleaser', 'martyr', 'over-responsible-one'].includes(spec.canonicalId)) {
    const na = (pattern.notAutomatically ?? []).join(' ').toLowerCase();
    if (spec.canonicalId === 'people-pleaser') {
      assert(na.includes('martyr') && na.includes('over-responsible'), 'PP: notAutomatically distinguishes Martyr and ORO');
    } else if (spec.canonicalId === 'martyr') {
      assert(na.includes('people-pleaser') && na.includes('over-responsible'), 'Martyr: notAutomatically distinguishes PP and ORO');
    } else {
      // The ORO package's adjacent-rows table distinguishes Compulsive
      // Caretaker and Approval Seeker; the PP≠Martyr≠ORO tri-distinction is
      // asserted from the Martyr and PP records above.
      assert(na.includes('caretaker') && na.includes('approval seeker'), 'ORO: notAutomatically carries its package adjacency rows (Caretaker, Approval Seeker)');
    }
  }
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
  if (spec.canonicalId === 'martyr') {
    // The pre-existing approved satirical half means the martyr board row is
    // derived, not hard-coded; assert only that it reflects the import (not a
    // not-started state).
    const row = (board.rows ?? []).find((r) => r.patternId === 'martyr') ?? (board.queue.needsEditorialReview.find((r) => r.patternId === 'martyr') as unknown as { productionStatus?: string; patternId?: string } | undefined);
    const status = (row as unknown as { productionStatus?: string } | undefined)?.productionStatus;
    assert(Boolean(row) && status !== 'not-started', `Martyr: board row derived with imported state (${status ?? String(Boolean(row))})`);
    continue;
  }
  assert(reviewIds.includes(spec.canonicalId), `${spec.name}: production board derives IMPORTED — NEEDS REVIEW (derived, not hard-coded)`);
}

// Candidate-replacement coexistence (published legacy pair + definitive
// replacement needs-review) derives accurately for the Self-Abandoner.
{
  const saRow = board.rows.find((row) => row.patternId === 'self-abandoner') as { productionStatus?: string; publishedLegacyPair?: boolean; queue?: string } | undefined;
  assert(saRow?.productionStatus === 'imported-needs-review', `Self-Abandoner: board derives a registered imported state (${saRow?.productionStatus})`);
  assert(saRow?.publishedLegacyPair === true, 'Self-Abandoner: board derives published-legacy + definitive-replacement coexistence');
  assert(!board.queue.readyToImport.some(({ targetPatternId }) => targetPatternId === 'self-abandoner'), 'Self-Abandoner: no longer bucketed as merely Ready to import once registered');
}

console.log('\n--- Relationship graph (§27) ---\n');

const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
const expectedPairs: [string, string][] = [
  ['people-pleaser', 'martyr'],
  ['people-pleaser', 'approval-seeker'],
  ['people-pleaser', 'self-abandoner'],
  ['people-pleaser', 'the-chronic-apologizer'],
  ['martyr', 'over-responsible-one'],
  ['martyr', 'the-compulsive-caretaker'],
  ['martyr', 'the-enabler'],
  ['over-responsible-one', 'overloaded-one'],
  ['over-responsible-one', 'the-compulsive-caretaker'],
  ['the-compulsive-caretaker', 'the-white-knight'],
  ['the-compulsive-caretaker', 'serial-fixer'],
  ['the-white-knight', 'the-enabler'],
  ['the-white-knight', 'serial-fixer'],
  ['chronic-rescuer', 'the-white-knight'],
  ['chronic-rescuer', 'the-compulsive-caretaker'],
  ['chronic-rescuer', 'the-enabler'],
  ['chronic-rescuer', 'over-responsible-one'],
  ['chronic-rescuer', 'martyr'],
  ['chronic-rescuer', 'serial-fixer'],
  ['chronic-rescuer', 'the-chronic-rescuer-of-strays'],
  ['the-boundary-less-one', 'self-abandoner'],
  ['approval-seeker', 'the-chronic-apologizer'],
];
for (const [a, b] of expectedPairs) {
  assert(edgePairs.has([a, b].sort().join('|')), `graph: ${a} ↔ ${b} relation present`);
}
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}

console.log('\n--- Genre 2 CLOSEOUT (§36): 14 of 14 resolved (FINAL: Chronic Rescuer imported) ---\n');

// 14 patterns with complete pairs (People-Pleaser pre-existing).
const GENRE2_PATTERNS: { canonicalId: string; satirical: string; recovery: string; preExisting?: boolean; slotConflict?: boolean }[] = [
  { canonicalId: 'people-pleaser', satirical: 'brutal-people-pleaser-waffles', recovery: 'recovery-people-pleaser-waffles', preExisting: true },
  { canonicalId: 'martyr', satirical: 'brutal-martyr-ledger', recovery: 'recovery-martyr-giving-without-a-receipt' },
  { canonicalId: 'over-responsible-one', satirical: 'brutal-over-responsible-human-safety-net', recovery: 'recovery-over-responsible-carry-your-part' },
  { canonicalId: 'the-compulsive-caretaker', satirical: 'brutal-compulsive-caretaker-i-swear-im-not-your-mother', recovery: 'recovery-compulsive-caretaker-help-without-taking-over' },
  { canonicalId: 'the-enabler', satirical: 'brutal-enabler-co-pilot-of-the-crash', recovery: 'recovery-enabler-stop-covering-for-the-damage' },
  { canonicalId: 'the-white-knight', satirical: 'brutal-white-knight-i-can-fix-them', recovery: 'recovery-white-knight-put-down-the-cape' },
  { canonicalId: 'the-boundary-less-one', satirical: 'brutal-boundary-less-house-with-no-doors', recovery: 'recovery-boundary-less-put-a-door-on-it' },
  { canonicalId: 'overloaded-one', satirical: 'brutal-overloaded-atlas-accepted-another-meeting', recovery: 'recovery-overloaded-make-the-load-fit' },
  { canonicalId: 'self-abandoner', satirical: 'brutal-self-abandoner-house-with-someone-elses-furniture', recovery: 'recovery-self-abandoner-put-yourself-back-in-the-decision', slotConflict: true },
  { canonicalId: 'approval-seeker', satirical: 'brutal-approval-seeker-clapping-for-your-own-captivity', recovery: 'recovery-approval-seeker-without-a-standing-ovation' },
  { canonicalId: 'the-chronic-apologizer', satirical: 'brutal-chronic-apologizer-sorry-about-the-apology', recovery: 'recovery-chronic-apologizer-apologize-for-the-actual-thing' },
  { canonicalId: 'chronic-rescuer', satirical: 'brutal-chronic-rescuer-dispatch-is-on-his-way', recovery: 'recovery-chronic-rescuer-check-the-scene' },
  { canonicalId: 'serial-fixer', satirical: 'brutal-serial-fixer-in-love-with-the-blueprint', recovery: 'recovery-serial-fixer-their-life-is-not-your-draft' },
  { canonicalId: 'the-chronic-rescuer-of-strays', satirical: 'brutal-chronic-rescuer-of-strays-no-one-left-behind-except-the-care-plan', recovery: 'recovery-chronic-rescuer-of-strays-make-the-rescue-real' },
];

for (const item of GENRE2_PATTERNS) {
  const pattern = getPatternById(item.canonicalId);
  assert(pattern, `Genre 2: '${item.canonicalId}' canonical resolved`);
  const sat = ledger.entries.find((e) => e.guideId === item.satirical);
  const rec = ledger.entries.find((e) => e.guideId === item.recovery);
  const satFile = ledger.entries.find((e) => e.sourceFile === item.satirical.replace(/^brutal-/, '').replace(/-[^-]+$/, '') + '.md');
  void satFile;
  if ((item as { slotConflict?: boolean }).slotConflict) {
    // Self-Abandoner: definitive pair registered needs-review via CANDIDATE
    // backlinks; the published seed pair stays the production truth.
    assert(Boolean(sat) && Boolean(rec), `Genre 2: ${item.canonicalId} definitive pair registered as candidate replacement`);
    assert(sat?.canonicalBacklink?.candidate === true && rec?.canonicalBacklink?.candidate === true, `Genre 2: ${item.canonicalId} candidate backlinks recorded (slot untouched)`);
    continue;
  }
  assert(Boolean(sat), `Genre 2: ${item.canonicalId} satirical guide registered (${item.satirical})`);
  assert(Boolean(rec), `Genre 2: ${item.canonicalId} recovery guide registered (${item.recovery})`);
  if (!sat || !rec) continue;
  assert(sat.canonicalBacklink?.patternId === item.canonicalId && rec.canonicalBacklink?.patternId === item.canonicalId, `Genre 2: ${item.canonicalId} backlinks both guides`);
  assert(sat.stage !== 'draft' && rec.stage !== 'draft', `Genre 2: ${item.canonicalId} pair lifecycle represented (sat=${sat.stage}/rec=${rec.stage})`);
  assert(existsSync(`${HANDBOOK_DIR}/${sat.sourceFile}`) && existsSync(`${HANDBOOK_DIR}/${rec.sourceFile}`), `Genre 2: ${item.canonicalId} complete source files present on disk`);
} {
  // FINAL closeout: the generic Chronic Rescuer now resolves.
  const cr = getPatternById('chronic-rescuer');
  assert(Boolean(cr), 'Chronic Rescuer (generic): promoted canonical resolves');
  assert(cr?.published === false && cr?.status === 'draft', 'Chronic Rescuer (generic): canonical stays draft and unpublished');
  assert(cr?.clinicalOverlapIds.length === 0, 'Chronic Rescuer (generic): clinicalOverlapIds []');
  assert(
    JSON.stringify(cr?.families) === JSON.stringify(['fawn-appeasement-self-erasure', 'relationship-dynamics']),
    'Chronic Rescuer (generic): family mapping uses EXISTING repository family ids only',
  );
  const plan = readFileSync('content-import/pattern-library/handbook-production-plan.ts', 'utf8');
  assert(/Chronic Rescuer', kind: 'canonical', targetPatternId: 'chronic-rescuer'/.test(plan), "production plan resolves 'Chronic Rescuer' to its promoted canonical");
  assert(!/Chronic Rescuer', kind: 'planned'/.test(plan), "plan no longer keeps 'Chronic Rescuer' typed as planned");
  const pkg = readFileSync('/home/ni/Downloads/BodySignal_Chronic_Rescuer_Editorial_Package.md', 'utf8');
  assert(pkg.includes('<!-- BEGIN BRUTAL GUIDE BODY -->') && pkg.includes('<!-- BEGIN RECOVERY GUIDE BODY -->'), 'Chronic Rescuer: definitive package located in the approved source location (full package, both complete bodies)');
  console.log('  Genre 2 FINAL CLOSEOUT: 14 of 14 intended patterns resolve to definitive editorial pairs. EDITORIAL COMPLETE.');
}

console.log(`\n${checks} checks, ${failures} failures`);
console.log(failures === 0 ? 'ALL GENRE 2 IMPORT TESTS PASSED' : 'FAILURES PRESENT');
process.exit(failures === 0 ? 0 : 1);
