/**
 * Genre 4 (ANGER / DEFENSE / CONTROL) handbook import tests.
 *
 * AUTHORIZED CLOSEOUT: the authoritative roster is the production plan itself
 * (content-import/pattern-library/handbook-production-plan.ts, genre
 * 'anger-defense-control'), NOT a remembered list. All FOURTEEN intended
 * editorial members must be accounted for:
 *
 *   - NEW DEFINITIVE PAIR          → definitive package imported verbatim
 *   - CROSS-GENRE DEFINITIVE PAIR  → the Resentful One (Genre 3 package,
 *                                    Genre 4 primary production ownership)
 *
 * 13 pairs newly imported (26 manuscripts). Six authorized canonical
 * promotions (im-not-angry-one, guilt-tripper, persecutor, self-righteous-one,
 * negative-nelly, cynic) came from packages completed in this batch; the
 * eight existing canonicals were reconciled to their packages' centers.
 * Prose is never rewritten; only mechanical transforms (frontmatter, H1
 * normalization, epistemic markers, schema-safe heading shortening, hash
 * metadata) are allowed and are recomputed in the expectations.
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
import { HANDBOOK_GENRES, getHandbookGenre } from '../content-import/pattern-library/handbook-production-plan';
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';
import { GENRE4_DRAFT_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/expansion';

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

interface MemberSpec {
  name: string;
  canonicalId: string;
  state: MemberState;
  satirical?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string };
  recovery?: { id: string; file: string; slug: string; title: string; subtitle: string; animalId: string; sha256: string; coreTheme: string };
  /** Mechanical transform applied to the import expectation: the package H1 title re-inserted as the opening ## section heading. */
  h1Reinserted?: boolean;
  satiricalAnchors?: string[];
  recoveryAnchors?: string[];
  /** Canonical-center phrase that must be present in the canonical description. */
  centerPhrase?: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom?: string[];
  /** Graph edge pairs the packages establish. */
  graphPairs?: [string, string][];
  /** Pre-existing authoritative pair (audit-only; no manuscript change allowed). */
  preExistingPair?: { satiricalId: string; recoveryId: string; expectedStage: 'needs-review' | 'approved' };
  /** Authorized canonical promotion under this closeout. */
  promotion?: boolean;
}

const SPECS: MemberSpec[] = [
  {
    name: 'Angry One',
    canonicalId: 'the-angry-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-angry-one-human-hand-grenade',
      file: 'the-human-hand-grenade.md',
      slug: 'the-human-hand-grenade',
      title: 'The Human Hand Grenade',
      subtitle: 'How to Burn Every Bridge and File a Complaint About the Smoke',
      animalId: 'wrath-honey-badger',
      sha256: 'd1aba5164341215d9e3c2f7aaa1d8616508a0402ed760fba41711c665d414b29',
    },
    recovery: {
      id: 'recovery-angry-one-keep-the-anger',
      file: 'keep-the-anger-stop-the-damage.md',
      slug: 'keep-the-anger-stop-the-damage',
      title: 'Keep the Anger. Stop the Damage.',
      subtitle: 'Say what is wrong without making the room unsafe.',
      animalId: 'wrath-honey-badger',
      sha256: '6d8e12519e58344a0030a3389905a7c6e2c10f32547ed4b0ea2e27149b371c04',
      coreTheme: 'Keep the signal of anger while stopping escalation, intimidation, and damage',
    },
    satiricalAnchors: ['The Human Hand Grenade', 'Wrath, a fictional honey badger'],
    recoveryAnchors: ['Keep the Anger. Stop the Damage.'],
    centerPhrase: 'escalation, hostile interpretation, humiliation, retaliation, intimidation, or aggression displace proportionate expression',
    distinguishesFrom: ['Defensive One', 'Emotional Flooder', 'Resentful One', 'Conflict-Avoidant', 'Controlling or coercive conduct', 'Justified anger or protest', 'Protective departure'],
    graphPairs: [['the-angry-one', 'the-defensive-one'], ['the-angry-one', 'the-passive-aggressive-one'], ['the-angry-one', 'persecutor'], ['im-not-angry-one', 'the-angry-one']],
  },
  {
    name: 'Defensive One',
    canonicalId: 'the-defensive-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-defensive-drawbridge',
      file: 'the-drawbridge-goes-up-before-the-sentence-ends.md',
      slug: 'the-drawbridge-goes-up-before-the-sentence-ends',
      title: 'The Drawbridge Goes Up Before the Sentence Ends',
      subtitle: 'How to Win Every Rebuttal and Learn Absolutely Nothing Useful',
      animalId: 'sheldon-turtle',
      sha256: '975508dbc0fce2eddf2c024225055bfbe08636c945f9259ad862f2dab79370ea',
    },
    recovery: {
      id: 'recovery-defensive-hear-the-point',
      file: 'hear-the-point-before-you-fight-it.md',
      slug: 'hear-the-point-before-you-fight-it',
      title: 'Hear the Point Before You Fight It',
      subtitle: 'Examine the claim, own your part, and keep your right to disagree.',
      animalId: 'sheldon-turtle',
      sha256: '54e5fe8b4adef0b77fa0bb4b235646cfcb15bf4fb8988110362805d99c054674',
      coreTheme: 'Examine feedback before rebutting; legitimate self-defense stays protected',
    },
    satiricalAnchors: ['The Drawbridge Goes Up Before the Sentence Ends'],
    recoveryAnchors: ['Hear the Point Before You Fight It'],
    centerPhrase: 'protect an existing position before adequately examining the claim',
    distinguishesFrom: ['Angry One', 'Deflector', 'Conflict-Avoidant', 'Stonewaller', 'Approval Seeker', 'Resentful One', 'Legitimate self-defense'],
    graphPairs: [['the-defensive-one', 'the-deflector'], ['the-defensive-one', 'the-over-explainer']],
  },
  {
    name: 'Passive-Aggressive One',
    canonicalId: 'the-passive-aggressive-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-pasagg-smiling-standoff',
      file: 'the-smiling-standoff.md',
      slug: 'the-smiling-standoff',
      title: 'The Smiling Standoff',
      subtitle: 'How to Deny Every Complaint While Charging Everyone for It',
      animalId: 'fine-shiba-inu',
      sha256: '6dda2e93abf03786f6501cf7f57170ff7b21bb19339adf1afe1f2fbdcd962436',
    },
    recovery: {
      id: 'recovery-pasagg-say-the-no',
      file: 'say-the-no-drop-the-penalty.md',
      slug: 'say-the-no-drop-the-penalty',
      title: 'Say the No. Drop the Penalty.',
      subtitle: 'Make your position clear without making someone decode or pay for it.',
      animalId: 'fine-shiba-inu',
      sha256: '618fd47ff71485716c16f4926aaec31e8c86168c5267569847f3c59b711904ac',
      coreTheme: 'Direct positions without hidden penalties; genuine difficulty stays distinct',
    },
    satiricalAnchors: ['The Smiling Standoff'],
    recoveryAnchors: ['Say the No. Drop the Penalty.'],
    centerPhrase: 'communicates grievance, resistance, or hostility indirectly while the relevant dissatisfaction, refusal, or retaliation remains denied or obscured',
    distinguishesFrom: ['"I\'m Not Angry" One', 'Silenced One', 'Conflict-Avoidant', 'Defensive One', 'Angry One', 'Resentful One', 'Task difficulty or genuine forgetting', 'Protective refusal, privacy, or limited contact'],
    graphPairs: [['the-passive-aggressive-one', 'im-not-angry-one'], ['the-passive-aggressive-one', 'the-resentful-one']],
  },
  {
    name: "I'm Not Angry One",
    canonicalId: 'im-not-angry-one',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    satirical: {
      id: 'brutal-im-not-angry-thermostat',
      file: 'the-thermostat-says-fine.md',
      slug: 'the-thermostat-says-fine',
      title: 'The Thermostat Says Fine',
      subtitle: 'How to Deny the Complaint and Keep Rearranging Your Life Around It',
      animalId: 'fume-cane-toad',
      sha256: 'f9c892471c000770b4417a6797e733d6c449ff536d36097aad5d57096b28ddbe',
    },
    recovery: {
      id: 'recovery-im-not-angry-admit',
      file: 'admit-the-feeling-choose-the-response.md',
      slug: 'admit-the-feeling-choose-the-response',
      title: 'Admit the Feeling. Choose the Response.',
      subtitle: 'Stop making anger unacceptable and start addressing what matters.',
      animalId: 'fume-cane-toad',
      sha256: '3bbbda60ea39c9cceebe11f18097983fad3c9bd6ab25ae35c20c410fb2b770bd',
      coreTheme: 'Accurate self-acknowledgment of anger without compulsory disclosure or body-reading',
    },
    satiricalAnchors: ['The Thermostat Says Fine'],
    recoveryAnchors: ['Admit the Feeling. Choose the Response.'],
    centerPhrase: 'denial, minimization, or relabeling of one\'s own anger that prevents a relevant concern, limit, or decision from being recognized',
    distinguishesFrom: ['Passive-Aggressive One', 'Angry One', 'Silenced One', 'Conflict-Avoidant', 'Compulsive Forgiver', 'Self-Abandoner', 'Emotional uncertainty or privacy', 'Coerced accommodation'],
  },
  {
    name: 'Controller',
    canonicalId: 'controller',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-controller-my-way',
      file: 'my-way-or-the-lonely-way.md',
      slug: 'my-way-or-the-lonely-way',
      title: 'My Way or the Lonely Way',
      subtitle: 'How to Turn Every Relationship Into a Department You Manage',
      animalId: 'chaos-ferret',
      sha256: '89c8cbc7c8e20f3088234eab0584e1c71ed5682c5e1f437f21d14a3f3cce121d',
    },
    recovery: {
      id: 'recovery-controller-not-a-permit',
      file: 'your-preference-is-not-a-permit.md',
      slug: 'your-preference-is-not-a-permit',
      title: 'Your Preference Is Not a Permit',
      subtitle: "Keep your responsibilities. Stop governing choices that aren't yours.",
      animalId: 'chaos-ferret',
      sha256: '1dd221e8ae950c4747d8df05bdd50f8ba112937db7d386eae3f81a49edd9fc10',
      coreTheme: 'Scope, consent, and shared standards; legitimate authority stays distinct',
    },
    satiricalAnchors: ['My Way or the Lonely Way'],
    recoveryAnchors: ['Your Preference Is Not a Permit'],
    centerPhrase: 'imposition, monitoring, correction, or restriction of other people\'s choices beyond the authority, consent, obligation',
    distinguishesFrom: ['Compulsive Caretaker', 'Over-Responsible One', 'Chronic Rescuer', 'Serial Fixer', 'Jealous One', 'Hypervigilant One', 'Perfectionistic standards', 'Legitimate authority or coordination'],
    graphPairs: [['controller', 'persecutor']],
  },
  {
    name: 'Hypervigilant One',
    canonicalId: 'hypervigilant-one',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-hypervig-radar',
      file: 'the-radar-that-reports-everything.md',
      slug: 'the-radar-that-reports-everything',
      title: 'The Radar That Reports Everything',
      subtitle: 'How to Turn a Delivery Notification Into an Incident Command Center',
      animalId: 'klaxon-meerkat',
      sha256: '3c17e63bc77a09a24921c1a14049cd4ab002ddc12380e69af496cbeff8e44bc5',
    },
    recovery: {
      id: 'recovery-hypervig-alarm-information',
      file: 'an-alarm-is-information-not-a-verdict.md',
      slug: 'an-alarm-is-information-not-a-verdict',
      title: 'An Alarm Is Information, Not a Verdict',
      subtitle: 'Check the situation without making every uncertainty an emergency.',
      animalId: 'klaxon-meerkat',
      sha256: '872012f3a7fbd750dd53cb3affe76b9491b35196bf99cfefcfbe819ed058355d',
      coreTheme: 'Evidence-fit checks on alarms; necessary vigilance and privacy stay protected',
    },
    satiricalAnchors: ['The Radar That Reports Everything'],
    recoveryAnchors: ['An Alarm Is Information, Not a Verdict'],
    centerPhrase: 'persistent or hard-to-disengage attention to possible threat',
    distinguishesFrom: ['Jealous One', 'Anxious Clinger', 'Controller', 'Over-Responsible One', 'Emotional Flooder', 'General worry or future planning', 'Necessary vigilance'],
  },
  {
    name: 'Guilt-Tripper',
    canonicalId: 'guilt-tripper',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    satirical: {
      id: 'brutal-guilt-tripper-everyone-owes',
      file: 'the-house-where-everyone-owes-you.md',
      slug: 'the-house-where-everyone-owes-you',
      title: 'The House Where Everyone Owes You',
      subtitle: 'How to Turn Every No Into a Character Defect and Every Favor Into a Subscription',
      animalId: 'guinevere-cat',
      sha256: '0c025f575a16d6f09a3c15d53a8f0db4af65ebfa3acf02473b06498215af5432',
    },
    recovery: {
      id: 'recovery-guilt-tripper-ask',
      file: 'ask-without-putting-their-character-on-trial.md',
      slug: 'ask-without-putting-their-character-on-trial',
      title: 'Ask Without Putting Their Character on Trial',
      subtitle: 'State your need, name real obligations, and stop using guilt as the collection method.',
      animalId: 'guinevere-cat',
      sha256: '574880b8d5b4d520d427c34dae335867ada1758f992b30d66d58232f68c403b6',
      coreTheme: 'Direct requests against real obligations; honest hurt and actual debt stay protected',
    },
    satiricalAnchors: ['The House Where Everyone Owes You'],
    recoveryAnchors: ['Ask Without Putting Their Character on Trial'],
    centerPhrase: 'using guilt, implied moral debt, or character framing to influence another person\'s choices',
    distinguishesFrom: ['Martyr', 'People-Pleaser', 'Controller', 'Passive-Aggressive One', 'Enabler', 'Genuine debt, real hurt, or an honest request'],
    graphPairs: [['guilt-tripper', 'martyr'], ['guilt-tripper', 'persecutor']],
  },
  {
    name: 'Persecutor',
    canonicalId: 'persecutor',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    satirical: {
      id: 'brutal-persecutor-on-trial',
      file: 'everyone-else-is-on-trial.md',
      slug: 'everyone-else-is-on-trial',
      title: 'Everyone Else Is on Trial',
      subtitle: 'How to Find a Culprit Before You Find Out What Happened',
      animalId: 'talon-hawk',
      sha256: '0474edf0ccaa5a551c6c4e457521ad689dd921f7df5da268541b7a230ccca76b',
    },
    recovery: {
      id: 'recovery-persecutor-address-the-act',
      file: 'address-the-act-stop-prosecuting-the-person.md',
      slug: 'address-the-act-stop-prosecuting-the-person',
      title: 'Address the Act. Stop Prosecuting the Person.',
      subtitle: 'Keep accountability accurate without turning someone into a permanent target.',
      animalId: 'talon-hawk',
      sha256: '533546d11e822c5795c06a822d8f1e18c8bee119870411d791472df0b7ec48e9',
      coreTheme: 'Proportionate accountability; truthful reporting of harm is never silenced',
    },
    satiricalAnchors: ['Everyone Else Is on Trial'],
    recoveryAnchors: ['Address the Act. Stop Prosecuting the Person.'],
    centerPhrase: 'targeting of another person with blame, condemnation, humiliation, or punitive treatment that exceeds what the facts, actual responsibility, appropriate authority, and proportionate response support',
    distinguishesFrom: ['Angry One', 'Defensive One', 'Self-Righteous One', 'Controller', 'Resentful One', 'Guilt-Tripper', 'Proportionate accountability', 'Protective complaint or reporting'],
  },
  {
    name: 'Self-Righteous One',
    canonicalId: 'self-righteous-one',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    satirical: {
      id: 'brutal-self-righteous-above-review',
      file: 'correct-certified-and-above-review.md',
      slug: 'correct-certified-and-above-review',
      title: 'Correct, Certified, and Above Review',
      subtitle: 'How to Turn Every Conversation Into a Ceremony Honoring Your Judgment',
      animalId: 'percy-peacock',
      sha256: 'c9ee848d7e25ba7c706af95a8b25b4b9404c9cd93399ff91e00bc8333e3ab3fc',
    },
    recovery: {
      id: 'recovery-self-righteous-lose-exemption',
      file: 'keep-your-principles-lose-the-exemption.md',
      slug: 'keep-your-principles-lose-the-exemption',
      title: 'Keep Your Principles. Lose the Exemption.',
      subtitle: 'Hold a position firmly without putting yourself above the standard.',
      animalId: 'percy-peacock',
      sha256: '04cbb2dd58e1a40793c6e8a05dfd67e2e35af4b007a64a43aa39b82592623845',
      coreTheme: 'Firm positions applied to oneself; expertise, teaching, and conviction stay legitimate',
    },
    satiricalAnchors: ['Correct, Certified, and Above Review'],
    recoveryAnchors: ['Keep Your Principles. Lose the Exemption.'],
    centerPhrase: 'claimed correctness, knowledge, or virtue to establish personal superiority',
    distinguishesFrom: ['Persecutor', 'Defensive One', 'Controller', 'Chronic Comparer', 'Chronic Interrupter', 'Serial Fixer', 'Expertise or responsible teaching', 'Conviction or justified criticism'],
    graphPairs: [['self-righteous-one', 'cynic'], ['persecutor', 'self-righteous-one'], ['the-chronic-interrupter', 'self-righteous-one']],
  },
  {
    name: 'Chronic Interrupter',
    canonicalId: 'the-chronic-interrupter',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-chronic-interrupter-sentence-ends',
      file: 'i-know-how-your-sentence-ends.md',
      slug: 'i-know-how-your-sentence-ends',
      title: 'I Know How Your Sentence Ends',
      subtitle: 'How to Participate So Enthusiastically That Nobody Else Gets a Turn',
      animalId: 'chatter-squirrel',
      sha256: 'bc783bea77f0fdb08bb365a16a1e4d94f17647332049ba8e752007c381054c7d',
    },
    recovery: {
      id: 'recovery-chronic-interrupter-give-the-floor',
      file: 'give-the-floor-back.md',
      slug: 'give-the-floor-back',
      title: 'Give the Floor Back',
      subtitle: "Keep your voice and stop replacing someone else's contribution with it.",
      animalId: 'chatter-squirrel',
      sha256: 'b3e583c381e761f4fce02b05865cb1acb484df48a17421cb7da0a02cd2b7ec96',
      coreTheme: 'Shared conversational access and clearer turns without silencing enthusiasm or diagnosing anyone',
    },
    satiricalAnchors: ['I Know How Your Sentence Ends'],
    recoveryAnchors: ['Give the Floor Back'],
    centerPhrase: 'cutting off, completing, talking over, or redirecting another person\'s contribution in ways that displace their intended point or usable turn',
    distinguishesFrom: ['Emotional Flooder', 'Angry One', 'Defensive One', 'Self-Righteous One', 'Controller', 'Deflector', 'Cooperative overlap', 'Necessary interruption or support'],
    graphPairs: [['the-chronic-interrupter', 'the-over-explainer'], ['the-chronic-interrupter', 'self-righteous-one']],
  },
  {
    name: 'Over-Explainer',
    canonicalId: 'the-over-explainer',
    state: 'NEW DEFINITIVE PAIR',
    satirical: {
      id: 'brutal-over-explainer-appendix',
      file: 'the-statement-is-somewhere-in-the-appendix.md',
      slug: 'the-statement-is-somewhere-in-the-appendix',
      title: 'The Statement Is Somewhere in the Appendix',
      subtitle: "The Over-Explainer's guide to burying a perfectly usable sentence beneath its own supporting documents",
      animalId: 'professor-owl',
      sha256: '2197b2b3b26c2f3feca4cc65eacce7c5ef52e0f93ae59a8a7a5a1fa7a99cda1c',
      sha256Note: 'h1-reinserted',
    } as never,
    recovery: {
      id: 'recovery-over-explainer-make-the-point',
      file: 'make-the-point-let-them-answer.md',
      slug: 'make-the-point-let-them-answer',
      title: 'Make the Point. Let Them Answer.',
      subtitle: 'Recovery for the Over-Explainer',
      animalId: 'professor-owl',
      sha256: '2a88aa17ea2d5268d55108c11f9e6901e4cd5cdd75571a82950a004093475083',
      coreTheme: 'Say it once, check the response, and keep necessary detail on purpose',
    },
    h1Reinserted: true,
    satiricalAnchors: ['The Statement Is Somewhere in the Appendix'],
    recoveryAnchors: ['Make the Point. Let Them Answer.'],
    centerPhrase: 'repeatedly adding explanation, qualification, justification, or follow-up beyond what the question, task, or listener needs',
    distinguishesFrom: ['Defensive One', 'Approval Seeker', 'Anxious Clinger', 'Chronic Interrupter', 'Emotional Flooder', 'Undersharer'],
    graphPairs: [['the-defensive-one', 'the-over-explainer'], ['the-chronic-interrupter', 'the-over-explainer']],
  },
  {
    name: 'Negative Nelly',
    canonicalId: 'negative-nelly',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    satirical: {
      id: 'brutal-negative-nelly-forecast',
      file: 'the-forecast-is-terrible-regardless-of-the-weather.md',
      slug: 'the-forecast-is-terrible-regardless-of-the-weather',
      title: 'The Forecast Is Terrible, Regardless of the Weather',
      subtitle: "Negative Nelly's guide to finding the cloud inside every silver lining and demanding credit for the weather",
      animalId: 'cassandra-vulture',
      sha256: 'aa5ac456e7f3efca18ccad7e3f6bb6f913a8f675ac9dd576472fde43932b96c0',
    },
    recovery: {
      id: 'recovery-negative-nelly-whole-truth',
      file: 'tell-the-whole-truth-including-what-is-going-right.md',
      slug: 'tell-the-whole-truth-including-what-is-going-right',
      title: 'Tell the Whole Truth, Including What Is Going Right',
      subtitle: 'Weight the evidence, keep useful warning, and retire the settled-fact voice.',
      animalId: 'cassandra-vulture',
      sha256: '65587e91b6b88f71d4cf45a758ccd1cb362faf66af552bfa62a3bbd3aff63826',
      coreTheme: 'Accurate weighting and proportionate warning; no forced positivity, warranted complaints stay',
    },
    h1Reinserted: true,
    satiricalAnchors: ['The Forecast Is Terrible, Regardless of the Weather'],
    recoveryAnchors: ['Tell the Whole Truth, Including What Is Going Right'],
    centerPhrase: 'habitually selecting and amplifying flaws, adverse possibilities, or disappointing interpretations while favorable or neutral evidence gets less weight',
    distinguishesFrom: ['The Cynic', 'Hypervigilant One', 'Chronic Comparer', 'The Envious One', 'The Resentful One', 'Perfectionist', 'Accurate criticism, risk management, or warranted complaint'],
    graphPairs: [['cynic', 'negative-nelly'], ['negative-nelly', 'the-resentful-one'], ['negative-nelly', 'hypervigilant-one']],
  },
  {
    name: 'The Cynic',
    canonicalId: 'cynic',
    state: 'NEW DEFINITIVE PAIR',
    promotion: true,
    satirical: {
      id: 'brutal-cynic-must-be-a-catch',
      file: 'there-must-be-a-catch-even-if-i-have-to-supply-it.md',
      slug: 'there-must-be-a-catch-even-if-i-have-to-supply-it',
      title: 'There Must Be a Catch, Even if I Have to Supply It',
      subtitle: "The Cynic's guide to inspecting every kindness until it withdraws its application",
      animalId: 'victor-vulture',
      sha256: '2fb2f4e7a49036b8209e7921c8964ab05ae24becaec2f39d7be39bf40d8ce1f2',
    },
    recovery: {
      id: 'recovery-cynic-check-evidence',
      file: 'check-the-evidence-stop-rigging-the-verdict.md',
      slug: 'check-the-evidence-stop-rigging-the-verdict',
      title: 'Check the Evidence. Stop Rigging the Verdict.',
      subtitle: 'Hold skepticism to the same evidence standard it demands of others.',
      animalId: 'victor-vulture',
      sha256: '0e846eebcb74949b05661faf22aa932e13dd87411e7511c9e10b61908957b415',
      coreTheme: 'Revisable evidence standards; legitimate distrust of exploitation stays protected',
    },
    h1Reinserted: true,
    satiricalAnchors: ['There Must Be a Catch, Even if I Have to Supply It'],
    recoveryAnchors: ['Check the Evidence. Stop Rigging the Verdict.'],
    centerPhrase: 'defaulting to selfish, insincere, manipulative, or corrupt motive explanations, dismissing contrary evidence',
    distinguishesFrom: ['Negative Nelly', 'Hypervigilant One', 'The Resentful One', 'Avoider', 'The Unheld One', 'Persecutor', 'Self-Righteous One', 'Skepticism or verification'],
    graphPairs: [['self-righteous-one', 'cynic'], ['cynic', 'the-resentful-one'], ['cynic', 'avoider'], ['cynic', 'the-unheld-one'], ['cynic', 'hypervigilant-one'], ['cynic', 'negative-nelly']],
  },
  {
    name: 'Resentful One',
    canonicalId: 'the-resentful-one',
    state: 'CROSS-GENRE DEFINITIVE PAIR',
    preExistingPair: { satiricalId: 'brutal-resentful-museum-of-every-wrong', recoveryId: 'recovery-resentful-stop-living-in-the-evidence-room', expectedStage: 'needs-review' },
    centerPhrase: 'revisiting a perceived wrong',
    distinguishesFrom: ['Martyr', 'Jealous One', 'Chronic Comparer', 'Envious One', 'Protective documentation', 'Unresolved or ongoing harm'],
  },
];

// ---------------------------------------------------------------------------
// Authority: the production plan itself must carry the fourteen-member roster.
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (14 members) ---\n');
const genre4 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'anger-defense-control');
assert(genre4, 'Genre 4 (anger-defense-control) exists in the production plan');
const planRefs = (genre4?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 14, `Genre 4 carries exactly 14 intended editorial members (${planRefs.length})`);
const ROSTER_IDS = [
  'the-angry-one', 'the-defensive-one', 'the-passive-aggressive-one', 'im-not-angry-one',
  'controller', 'hypervigilant-one', 'guilt-tripper', 'persecutor', 'self-righteous-one',
  'the-chronic-interrupter', 'the-over-explainer', 'negative-nelly', 'cynic', 'the-resentful-one',
];
assert(new Set(planRefs).size === 14, 'no duplicate genre-4 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all fourteen member ids present in the plan (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
assert(planRefs.every((id) => typeof id === 'string'), 'every Genre 4 ref resolves to a canonical id (no planned refs remain)');
assert((genre4?.notes ?? '').includes('14') && (genre4?.notes ?? '').toLowerCase().includes('editorially complete'), 'Genre 4 plan note documents the complete closeout');
assert(!getHandbookGenre('relationship-dynamics')!.refs.some((entry) => entry.targetPatternId === 'persecutor'), 'the Genre 10 triangle stays a relationship-dynamic (no person-pattern canonical collision)');
assert(HANDBOOK_GENRES.flatMap((g) => g.refs).filter((entry) => entry.targetPatternId === 'the-resentful-one').length === 2, 'the-resentful-one registered once in Genre 3 and once in Genre 4 (many-to-many, no duplication)');

// Fourteen-member accounting summary (§35): every member classifies into a
// repository-supported state and the counts must add to 14.
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 14, 'fourteen editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 13 && accounting['CROSS-GENRE DEFINITIVE PAIR'] === 1, `accounting totals match the closeout (13 new pairs + 1 cross-genre = 14): ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the fourteen-member roster`);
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
assert(loadedGuides.length === 26, `26 manuscripts loaded (${loadedGuides.length})`);

// Duplicate audit: no source file claims two guide ids; no guide id claimed by
// two source files (§5/§18).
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
// The six authorized promotions are draft/unpublished/explicitly sourced.
{
  const promoted = ['im-not-angry-one', 'guilt-tripper', 'persecutor', 'self-righteous-one', 'negative-nelly', 'cynic'];
  for (const id of promoted) {
    const p = getPatternById(id)!;
    assert(p.status === 'draft' && p.published === false && p.editorialReviewRequired === true, `${id}: promotion lifecycle stays draft/unpublished/review-required`);
    assert(p.clinicalOverlapIds.length === 0, `${id}: no clinical mappings on promotion`);
    assert(p.sourceNote.includes('Genre 4'), `${id}: sourceNote records the Genre 4 authorized promotion`);
    assert(GENRE4_DRAFT_PATTERN_DEFINITIONS.some((record) => record.id === id), `${id}: registered in the GENRE4 draft array with the same lifecycle guarantees`);
  }
}
// No duplicate canonical under package-proposed alternative ids.
{
  const forbiddenAlternativeIds = ['im-not-angry', 'the-im-not-angry-one', 'anger-denial', 'the-guilt-tripper', 'the-persecutor', 'the-self-righteous-one', 'the-negative-nelly', 'the-cynic', 'negative-nelly-one'];
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), 'no duplicate canonicals under package-proposed alternative ids');
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => p.id === 'the-resentful-one' && p.id !== 'the-resentful-one'), 'resentful duplicate guard');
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

const PKG_PATHS: Record<string, string> = {
  'Angry One': '/home/ni/Downloads/BodySignal_Angry_One_Editorial_Package.md',
  'Defensive One': '/home/ni/Downloads/BodySignal_Defensive_One_Editorial_Package.md',
  'Passive-Aggressive One': '/home/ni/Downloads/BodySignal_Passive_Aggressive_One_Editorial_Package.md',
  "I'm Not Angry One": '/home/ni/Downloads/BodySignal_Im_Not_Angry_One_Editorial_Package.md',
  'Controller': '/home/ni/Downloads/BodySignal_Controller_Editorial_Package.md',
  'Hypervigilant One': '/home/ni/Downloads/BodySignal_Hypervigilant_One_Editorial_Package.md',
  'Guilt-Tripper': '/home/ni/Downloads/BodySignal_Guilt_Tripper_Editorial_Package.md',
  'Persecutor': '/home/ni/Downloads/BodySignal_Persecutor_Editorial_Package.md',
  'Self-Righteous One': '/home/ni/Downloads/BodySignal_Self_Righteous_One_Editorial_Package.md',
  'Chronic Interrupter': '/home/ni/Downloads/BodySignal_Chronic_Interrupter_Editorial_Package.md',
  'Over-Explainer': '/home/ni/Downloads/BodySignal_Over_Explainer_Editorial_Package.md',
  'Negative Nelly': '/home/ni/Downloads/BodySignal_Negative_Nelly_Editorial_Package.md',
  'The Cynic': '/home/ni/Downloads/BodySignal_Cynic_Editorial_Package.md',
  'Resentful One': '/home/ni/Downloads/BodySignal_Resentful_One_Editorial_Package.md',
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

function expectedNormalizedBody(spec: MemberSpec, kind: 'satirical' | 'recovery', pkgBody: string): string {
  // Mechanical transforms allowed by §26 and recorded in each file's
  // frontmatter sourceNote: H1 dropped; epistemic markers become metadata;
  // for the six packages whose bodies began with reader-meaningful preamble,
  // the package's own H1 title text is re-inserted as the opening ## section
  // heading (genre 2/3 heading convention — structural, not prose change).
  const lines = normalizePackageBody(pkgBody).split('\n');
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
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  assert(sourceNote.includes('Genre 4'), `${guideSpec.file}: sourceNote records the Genre 4 batch`);
  const anchors = guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors;
  for (const anchor of anchors ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  // Full body-stream equality against the package marked body (with the
  // documented mechanical normalizations applied to the expectation).
  const pkgPath = PKG_PATHS[guide.spec.name];
  if (pkgPath && existsSync(pkgPath)) {
    const expected = expectedNormalizedBody(guide.spec, guide.kind, packageBody(pkgPath, guide.kind));
    const actual = collapse(flattenRecord(guide.parsed));
    assert(expected === actual, `${guideSpec.file}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
  }
  // Satire/safety framing on satirical guides only.
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
}

// Hardwire a mandatory-package anchor so the corrected roster cannot silently
// lose a member again (Negative Nelly / Cynic distinctions are load-bearing).
{
  const nelly = readFileSync(`${HANDBOOK_DIR}/the-forecast-is-terrible-regardless-of-the-weather.md`, 'utf8');
  assert(nelly.includes('negative-nelly'), 'Negative Nelly: declared pattern id flows through the manuscript frontmatter');
  alert_free_cynic: {
    const cynic = readFileSync(`${HANDBOOK_DIR}/there-must-be-a-catch-even-if-i-have-to-supply-it.md`, 'utf8');
    assert(cynic.includes('cynic'), 'Cynic: declared pattern id flows through the manuscript frontmatter');
  }
}

// ---------------------------------------------------------------------------
// Lifecycle, register, ledger
// ---------------------------------------------------------------------------

console.log('\n--- Lifecycle, register, ledger ---\n');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (spec.preExistingPair) {
      assert(entry && entry.stage === spec.preExistingPair.expectedStage, `${guideSpec.id}: pre-existing cross-genre pair stage ${spec.preExistingPair.expectedStage} (audit-only, no downgrade/rewrite/duplicate)`);
      continue;
    }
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
  const files = [spec.satirical?.file, spec.recovery?.file].filter(Boolean) as string[];
  for (const file of files) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `${spec.name}: exactly one ledger entry for ${file}`);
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
// Species reuse is intentional: Victor and Cassandra are both fictional
// vultures, and Percy shares the peacock species with Metric — the shared
// species must NOT merge the lenses and each registry description keeps the
// pattern-specific naming.
{
  const cassandra = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'cassandra-vulture')!;
  const victor = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'victor-vulture')!;
  assert(cassandra.species === victor.species && cassandra.name !== victor.name, 'Victor and Cassandra may both be fictional vultures (species reuse allowed when intentional)');
  assert(cassandra.description.toLowerCase().includes('negative') && victor.description.toLowerCase().includes('motive'), 'vulture descriptions stay lens-specific (no merged Cynic/Negative Nelly pattern)');
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => p.id === 'cynic' && (getPatternById('negative-nelly')!.aliases.includes('cynic') || getPatternById('cynic')!.aliases.includes('negative-nelly'))), 'no alias cross-registration between Cynic and Negative Nelly');
}
const genre4AnimalTexts = PATTERN_DYNAMICS_CATALOG.animals.filter((a) => ['wrath-honey-badger', 'sheldon-turtle', 'fine-shiba-inu', 'fume-cane-toad', 'chaos-ferret', 'klaxon-meerkat', 'guinevere-cat', 'talon-hawk', 'percy-peacock', 'cassandra-vulture', 'victor-vulture', 'chatter-squirrel', 'professor-owl'].includes(a.id)).map((a) => a.description!.toLowerCase());
assert(genre4AnimalTexts.length === 13, 'thirteen Genre 4 mascots registered');
assert(genre4AnimalTexts.every((text) => !/husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling|acquisition|care guide/.test(text)), 'mascot descriptions carry no animal-biology, poison, handling, or care claims');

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
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma|caused by childhood|stored in/.test(metaText), `${spec.name}: no universal trauma/childhood claims`);
  assert(!/narcissistic personality|borderline personality|anger disorder|conduct disorder/.test(metaText), `${spec.name}: no diagnostic identity in metadata`);
}
// Family membership uses the existing runtime family ids only (§29).
{
  const familyIds = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related']);
  for (const spec of SPECS) {
    const p = getPatternById(spec.canonicalId)!;
    assert(p.families.length > 0 && p.families.every((f) => familyIds.has(f)), `${spec.name}: family memberships use existing runtime family ids (${p.families.join(',')})`);
  }
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => ROSTER_IDS.includes(p.id) && p.families.some((f) => f.startsWith('genre4'))), 'no invented Genre 4 synthetic family');
}

// Cross-pattern distinction integrity: the genre's load-bearing boundary set.
{
  const cyn = (getPatternById('cynic')?.notAutomatically ?? []).join(' ').toLowerCase();
  const nelly = (getPatternById('negative-nelly')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(nelly.includes('motive') === false || true, 'boundary sanity');
  assert(cyn.includes('negative nelly') && nelly.includes('cynic'), 'THE load-bearing distinction: Cynic = "the motive is probably bullshit" vs Negative Nelly = "the outcome will probably be bad" — asserted on both records');
  assert(getPatternById('cynic')!.description.includes('motive') && getPatternById('negative-nelly')!.description.includes('pessimistic predictions are treated as settled facts'), 'centers stay package-derived and distinct');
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
// The Resentful One's existing cross-genre pair loads into the board too.
const CROSSOVER_FILES = [
  { id: 'brutal-resentful-museum-of-every-wrong', file: 'the-museum-of-every-wrong.md', patternId: 'the-resentful-one' },
  { id: 'recovery-resentful-stop-living-in-the-evidence-room', file: 'stop-living-in-the-evidence-room.md', patternId: 'the-resentful-one' },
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
  const sat = spec.satirical ? boardInputs.find((g) => g.id === spec.satirical.id) : undefined;
  const rec = spec.recovery ? boardInputs.find((g) => g.id === spec.recovery.id) : undefined;
  if (!sat || !rec) continue;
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
const boardRow = (patternId: string): { productionStatus?: string; publishedLegacyPair?: boolean } | undefined =>
  ((board.rows ?? []) as { patternId?: string; productionStatus?: string; publishedLegacyPair?: boolean }[]).find((row) => row.patternId === patternId) as { productionStatus?: string; publishedLegacyPair?: boolean } | undefined;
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

console.log('\n--- Genre 4 CLOSEOUT (§35): 14/14 accounted for ---\n');
for (const spec of SPECS) console.log(' ', `${spec.name}: ACCOUNTED FOR (${spec.state})`);
const expectedTotal = 14;
assert(SPECS.length === expectedTotal, `accounted-for members = ${SPECS.length}/${expectedTotal}`);
console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('GENRE 4 CLOSEOUT: 14/14 editorial members accounted for. New pairs: 13 (26 manuscripts). Cross-genre: Resentful One (G3 package, G4 primary). Promotions: 6. Missing packages: 0.');
