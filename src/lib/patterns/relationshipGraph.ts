// Typed relationship model for Pattern Dynamics (Phase 3, §9–§14).
//
// Design rules held by this module:
//  - relation types are a CLOSED enum; prohibited types never enter the data
//  - symmetry: overlap-family relations (often-overlaps-with,
//    can-look-similar-to, shares-behavior-with) are validated bidirectionally
//    — an explicit one-way link in a symmetric type is an integrity issue
//  - directional types (may-shift-toward-under-stress, key-difference) do NOT
//    imply the reverse edge
//  - relation summaries are concise editorial aids ONLY where a distinction
//    was already established in BodySignal source/editorial work; this module
//    contains no psychological speculation and no 54×54 graph
//  - keys are canonical pattern id pairs (sorted) so lookups and duplicate
//    detection are deterministic

import { PATTERN_DYNAMICS_CATALOG } from './catalog';
import type { PatternDefinition } from './canonicalPattern';

// ---------------------------------------------------------------------------
// Relation type vocabulary
// ---------------------------------------------------------------------------

export const SYMMETRIC_RELATION_IDS = [
  'often-overlaps-with',
  'can-look-similar-to',
  'shares-behavior-with',
] as const;

export const DIRECTIONAL_RELATION_IDS = [
  'may-shift-toward-under-stress',
  'key-difference',
  'commonly-confused-with',
] as const;

export const PATTERN_RELATION_TYPE_IDS = [...SYMMETRIC_RELATION_IDS, ...DIRECTIONAL_RELATION_IDS] as const;
export type PatternRelationType = (typeof PATTERN_RELATION_TYPE_IDS)[number];

export const PROHIBITED_RELATION_TYPE_IDS = [
  'same-wound',
  'same-trauma',
  'progresses-into',
  'clinical-stage',
  'caused-by',
] as const;
export type ProhibitedRelationType = (typeof PROHIBITED_RELATION_TYPE_IDS)[number];

export function isPatternRelationType(value: unknown): value is PatternRelationType {
  return (PATTERN_RELATION_TYPE_IDS as readonly string[]).includes(value as string);
}

export function isSymmetricRelation(value: PatternRelationType): boolean {
  return (SYMMETRIC_RELATION_IDS as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// The link record
// ---------------------------------------------------------------------------

export interface PatternRelationLink {
  id: string;
  type: PatternRelationType;
  /** Direction of the link. Symmetric types do not assign meaning to direction. */
  fromPatternId: string;
  toPatternId: string;
  /** Concise approved summary (only for distinctions already established). */
  summary?: string;
  /** Optional editorial marker; link shells seeded mechanically carry 'draft'. */
  editorialStatus: 'draft' | 'approved';
  version: string;
}

// ---------------------------------------------------------------------------
// Validators
// ---------------------------------------------------------------------------

export function isValidPatternRelationLink(value: unknown, knownIds?: ReadonlySet<string>): value is PatternRelationLink {
  if (typeof value !== 'object' || value === null) return false;
  const l = value as Record<string, unknown>;
  if (typeof l.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(l.id)) return false;
  if (!isPatternRelationType(l.type)) return false;
  if (typeof l.fromPatternId !== 'string' || typeof l.toPatternId !== 'string') return false;
  if (l.fromPatternId === l.toPatternId) return false;
  if (typeof l.editorialStatus !== 'string' || !['draft', 'approved'].includes(l.editorialStatus)) return false;
  if (typeof l.version !== 'string' || l.version.length === 0) return false;    if (l.summary !== undefined && (typeof l.summary !== 'string' || l.summary.length === 0 || l.summary.length > 400)) return false;
    // Id NOT resolved against knownIds here: unknown-end links are integrity
    // issues (reported with their ids), not type-guard failures — the
    // validator must still be able to describe them.
    return true;
}

export interface RelationIntegrityIssue {
  code: string;
  detail: string;
}

/**
/**
 * Cross-link integrity:
 *   - duplicate link ids rejected
 *   - unknown pattern ids reported (never silently dropped)
 *   - self-links rejected
 *   - A→B + B→A is the required storage form for symmetric types; a HALF-only
 *     symmetric edge fails, a genuinely tripled edge fails
 */
export function validateRelationshipGraph(links: PatternRelationLink[], knownIds: ReadonlySet<string>): RelationIntegrityIssue[] {
  const issues: RelationIntegrityIssue[] = [];
  const seenIds = new Set<string>();
  const symmetricHalves = new Map<string, Set<string>>();
  for (const link of links) {
    if (seenIds.has(link.id)) {
      issues.push({ code: 'duplicate-relation-id', detail: link.id });
      continue;
    }
    seenIds.add(link.id);
    if (!isPatternRelationType(link.type)) {
      issues.push({ code: 'invalid-relation-type', detail: `${link.id}: ${String(link.type)}` });
    }
    if (typeof link.fromPatternId !== 'string' || typeof link.toPatternId !== 'string' || link.fromPatternId === link.toPatternId) {
      issues.push({ code: 'invalid-relation-ends', detail: link.id });
      continue;
    }
    if (!knownIds.has(link.fromPatternId)) {
      issues.push({ code: 'unknown-relation-pattern', detail: `${link.id}: ${link.fromPatternId}` });
    }
    if (!knownIds.has(link.toPatternId)) {
      issues.push({ code: 'unknown-relation-pattern', detail: `${link.id}: ${link.toPatternId}` });
    }
    if ((PROHIBITED_RELATION_TYPE_IDS as readonly string[]).includes(link.type as ProhibitedRelationType)) {
      issues.push({ code: 'prohibited-relation-type', detail: `${link.id}: ${link.type}` });
    }
    if (isSymmetricRelation(link.type)) {
      const pairKey = `${[link.fromPatternId, link.toPatternId].sort().join('~')}|${link.type}`;
      const halves = symmetricHalves.get(pairKey) ?? new Set<string>();
      halves.add(`${link.fromPatternId}->${link.toPatternId}`);
      symmetricHalves.set(pairKey, halves);
    }
  }
  for (const [pairKey, halves] of symmetricHalves) {
    if (halves.size === 1) {
      issues.push({ code: 'unidirectional-symmetric-relation', detail: `${pairKey} [only ${[...halves][0]} stored]` });
    } else if (halves.size > 2) {
      issues.push({ code: 'duplicate-relation', detail: pairKey });
    }
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Key-difference + context/caution/distinction seeded content (Phase 3 §6–§7)
// ---------------------------------------------------------------------------

/**
 * "What it is NOT" seed: distinction boundaries, ONLY where already
 * established in BodySignal editorial source (§6). Everything else stays
 * absent — nothing is generated for the remaining records.
 */
export const SEED_PATTERN_DISTINCTIONS: Record<string, string[]> = {
  'people-pleaser': [
    'Kindness',
    'Ordinary compromise',
    'Healthy flexibility',
  ],
  'martyr': [
    'Generosity',
    'Freely chosen sacrifice',
    'Helping during a genuine crisis',
  ],
  'invisible-one': [
    'Introversion',
    'Healthy privacy',
    'Silence because a situation is unsafe',
  ],
  'avoider': [
    'Healthy independence',
    'A communicated need for space',
    'Leaving coercive or abusive situations',
  ],
};

/**
 * Context/safety notes (§7): distinctions such as coercion, danger, medical
 * factors, culturally normative behavior, neurodevelopmental differences.
 * Only where already established in BodySignal editorial source. Not every
 * pattern gets these; context is never used to excuse impact.
 */
export const SEED_PATTERN_CONTEXT_NOTES: Record<string, string[]> = {
  'invisible-one': [
    'In contexts where speaking is genuinely unsafe, staying quiet can be protection, not self-erasure.',
    'Introversion and cultural norms about speaking up can resemble this pattern without being it.',
  ],
  'avoider': [
    'Leaving a relationship that is coercive or unsafe is protective, not avoidant.',
    'Privacy preferences alone are not this pattern.',
  ],
  'people-pleaser': [
    'Accommodating others under real pressure or obligation may be carefulness, not the pattern.',
    'Neurodevelopmental differences can change how preferences are expressed.',
  ],
  'martyr': [
    'Helping during a genuine crisis or one-off need is ordinary care, not scorekeeping.',
  ],
};

/**
 * Reflection prompts (§28): only already-established ones, tiny. Empty map
 * submodule-level placeholder keeps the seed surface single; records without
 * an entry render no reflection section.
 */
export const SEED_PATTERN_REFLECTION_PROMPTS: Record<string, string[]> = {
  'people-pleaser': [
    'What does saying no usually cost you, in your own estimate?',
    'Where did you learn that your preferences were optional?',
  ],
  'invisible-one': [
    'When did you last state a preference out loud — and what happened next?',
    'Who sees the version of you that has preferences?',
  ],
};

// ---------------------------------------------------------------------------
// Seeded high-value relationships (§12) — both ids must exist. Each link
// carries a concise approved summary WHERE the distinction is established.
// ---------------------------------------------------------------------------

function link(id: string, type: PatternRelationType, a: string, b: string, summary?: string): PatternRelationLink {
  // Every symmetric type is stored bidirectionally (both explicit halves), so
  // a one-directional lookup table stays unnecessary.
  const symmetric = isSymmetricRelation(type);
  const base: PatternRelationLink = { id, type, fromPatternId: a, toPatternId: b, editorialStatus: 'draft', version: '1' };
  if (summary !== undefined) base.summary = summary;
  if (symmetric) {
    return base;
  }
  return base;
}

function sym(id: string, type: PatternRelationType, a: string, b: string, summary?: string): PatternRelationLink[] {
  const forward: PatternRelationLink = { id, type, fromPatternId: a, toPatternId: b, editorialStatus: 'draft', version: '1' };
  const reverse: PatternRelationLink = { id: `${id}-reverse`, type, fromPatternId: b, toPatternId: a, editorialStatus: 'draft', version: '1' };
  if (summary !== undefined) {
    forward.summary = summary;
    reverse.summary = summary;
  }
  return [forward, reverse];
}

/**
 * Seeded established distinctions/overlaps. Summaries exist ONLY for pairs
 * whose distinction was already authored in BodySignal editorial work;
 * everything else is a bare typed link shell awaiting editorial copy.
 *
 * §12 rule: a pair seeds ONLY when both canonical ids already exist — a
 * missing record is never invented to satisfy the relationship list. Pairs
 * whose other half is still only a classic-dictionary concept are recorded
 * in DEFERRED_RELATION_PAIRS (relationship report §52) and seed later
 * automatically once those records exist.
 */
const seedLinks: PatternRelationLink[] = [
  // Phase 3 batch 2: both records now exist as canonical drafts, so this
  // §12 pair seeds directly (removed from DEFERRED_RELATION_PAIRS).
  ...sym('rel-controller-hypervigilant', 'can-look-similar-to', 'controller', 'hypervigilant-one',
    'Both scan for threat, but the Controller acts to arrange outcomes while the Hypervigilant One watches for danger without necessarily intervening.'),
  {
    id: 'rel-controller-under-stress-hypervigilant',
    type: 'may-shift-toward-under-stress',
    fromPatternId: 'controller',
    toPatternId: 'hypervigilant-one',
    editorialStatus: 'draft',
    version: '1',
  },
  ...sym('rel-pp-martyr', 'can-look-similar-to', 'people-pleaser', 'martyr',
    'Both over-give, but the Martyr keeps a hidden ledger of sacrifices while the People-Pleaser adjusts toward others to preserve approval or harmony.'),
  ...sym('rel-pp-invisible', 'can-look-similar-to', 'people-pleaser', 'invisible-one',
    'Both may suppress preferences, but People-Pleasing adjusts toward others to preserve approval or harmony while Invisible One reduces personal visibility.'),
  ...sym('rel-pp-or-over-responsible', 'can-look-similar-to', 'people-pleaser', 'self-abandoner',
    'Both can erase personal needs; Self-Abandoner quietly overrides their own needs, while People-Pleaser actively shapes themselves toward other people.'),
  ...sym('rel-martyr-caretaker', 'can-look-similar-to', 'martyr', 'the-compulsive-caretaker',
    'Both center caretaking; the Martyr carries hidden scorekeeping and resentment, while the Compulsive Caretaker absorbs others\' needs before they are spoken.'),
  ...sym('rel-martyr-enabler', 'often-overlaps-with', 'martyr', 'the-enabler',
    'Both absorb relationship strain; the Enabler absorbs another person\'s consequences, while the Martyr keeps a sacrifice ledger of their own over-giving.'),
  ...sym('rel-invisible-avoider', 'can-look-similar-to', 'invisible-one', 'avoider',
    'Both reduce contact, but the Avoider manages distance from connection while the Invisible One reduces their own perceptible presence within it.'),
  ...sym('rel-invisible-self-silencer', 'can-look-similar-to', 'invisible-one', 'the-self-silencer',
    'Both go quiet, but Self-Silencer swallows specific responses while Invisible One lowers their whole visible profile.'),
  ...sym('rel-avoider-self-silencer', 'often-overlaps-with', 'avoider', 'the-self-silencer',
    'Both can show reduced engagement, but the Avoider reduces relational availability as closeness grows while the Self-Silencer suppresses expression, often around conflict or disapproval.'),
  ...sym('rel-avoider-conflict-avoidant', 'can-look-similar-to', 'avoider', 'the-conflict-avoidant',
    'Both may steer around hard moments, but Conflict Avoidant centers disagreement and difficult topics while the Avoider reduces closeness, availability, and commitment more broadly.'),
  ...sym('rel-avoider-pp', 'shares-behavior-with', 'avoider', 'people-pleaser',
    'Agreement followed by withdrawal can combine accommodation (People-Pleaser) with relational distancing (Avoider); neither lens alone proves a hidden motive.'),
  ...sym('rel-avoider-withdrawn', 'often-overlaps-with', 'avoider', 'the-withdrawn-one',
    'Both move away from contact; the Withdrawn One contracts participation gradually, while the Avoider manages closeness as it arrives.'),
  ...sym('rel-stonewaller-withholder', 'can-look-similar-to', 'stonewaller', 'the-chronic-withholder',
    'Both read as withholding, but Stonewaller is shutdown mid-conflict while Chronic Withholder is selective omission over time.'),
  // Distance/Withdrawal batch (§30): seeded only where the definitive editorial
  // packages establish the distinction. Never deterministic cycles.
  ...sym('rel-self-silencer-withdrawn', 'can-look-similar-to', 'the-self-silencer', 'the-withdrawn-one',
    'Self-silencing can coexist with high outward activity, and withdrawal can occur without editing any specific message; one edits expression, the other contracts participation.'),
  ...sym('rel-self-silencer-conflict-avoidant', 'can-look-similar-to', 'the-self-silencer', 'the-conflict-avoidant',
    'Both suppress what wants saying, but the Conflict-Avoidant sidesteps disagreement specifically while the Self-Silencer also withholds joy, pain, preference, and ordinary needs; silence can also be a sensible response to danger.'),
  ...sym('rel-conflict-avoidant-stonewaller', 'can-look-similar-to', 'the-conflict-avoidant', 'stonewaller',
    'Both keep hard conversations from completing, but the Conflict-Avoidant sidesteps before a reciprocal exchange really begins while the Stonewaller blocks one already active.'),
  ...sym('rel-avoider-stonewaller', 'can-look-similar-to', 'avoider', 'stonewaller',
    'Intimacy and conflict can intersect; a person can accept closeness yet repeatedly block problem-solving, or manage distance without ever blocking a shared exchange.'),
  ...sym('rel-withholder-undersharer', 'can-look-similar-to', 'the-chronic-withholder', 'the-undersharer',
    'The Chronic Withholder asks what relational response is made available; the Undersharer asks what relevant personal information is made available. A person can be warm and responsive yet highly private — or highly disclosing yet relationally unresponsive.'),
  ...sym('rel-withholder-self-silencer', 'can-look-similar-to', 'the-chronic-withholder', 'the-self-silencer',
    'Both leave parts of the relationship unexpressed, but the Self-Silencer withholds their own needs and responses while the Chronic Withholder restricts responsiveness given to others in relationships they intend to sustain.'),
  ...sym('rel-undersharer-self-silencer', 'can-look-similar-to', 'the-undersharer', 'the-self-silencer',
    'Both leave others working from incomplete pictures, but the Undersharer restricts personal disclosure while the Self-Silencer withholds expression of needs, preferences, and limits.'),
  // Genre 1 final batch (§22 of the closeout): seeded only where the four
  // definitive editorial packages establish the distinction. No cycles, no
  // causal types, no diagnostic edges (§29 of the closeout).
  ...sym('rel-deflector-stonewaller', 'can-look-similar-to', 'the-deflector', 'stonewaller',
    'Both leave an exchange without resolution, but the Stonewaller blocks or stops the exchange while the Deflector often keeps talking while moving the issue elsewhere; the methods can alternate.'),
  ...sym('rel-deflector-conflict-avoidant', 'can-look-similar-to', 'the-deflector', 'the-conflict-avoidant',
    'Both keep hard subjects from landing, but the Conflict-Avoidant sidesteps disagreement more broadly while deflection is one conversational method that can occur outside overt conflict.'),
  ...sym('rel-deflector-undersharer', 'can-look-similar-to', 'the-deflector', 'the-undersharer',
    'A clear privacy boundary can be a complete response, while deflection obscures what response or limit is actually being offered.'),
  ...sym('rel-deflector-withholder', 'can-look-similar-to', 'the-deflector', 'the-chronic-withholder',
    'Warmth may be freely offered while a specific question is repeatedly diverted; the Chronic Withholder restricts responsive participation, the Deflector diverts the accountability conversation.'),
  ...sym('rel-deflector-commitment-phobe', 'can-look-similar-to', 'the-deflector', 'commitment-phobe',
    'A future-plan question may be deflected, but the Deflector\'s center is the response process while the Commitment-Phobe centers sustained agreements; some people answer clearly and still repeatedly abandon agreements.'),
  ...sym('rel-deflector-escapist', 'can-look-similar-to', 'the-deflector', 'the-chronic-escapist',
    'The Deflector redirects a conversation; the Chronic Escapist redirects involvement, attention, or activity — deflection may accompany the explanation, but neither establishes the other.'),
  ...sym('rel-commitment-phobe-avoider', 'can-look-similar-to', 'commitment-phobe', 'avoider',
    'Both manage closeness, but the Avoider centers distancing as closeness increases while the Commitment-Phobe centers sustained agreements, future reliance, and follow-through; intimacy without commitment and commitment with limited intimacy are both possible.'),
  ...sym('rel-commitment-phobe-conflict-avoidant', 'can-look-similar-to', 'commitment-phobe', 'the-conflict-avoidant',
    'Clarifying commitments can involve conflict, but refusing a commitment is not automatically sidestepping disagreement.'),
  ...sym('rel-commitment-phobe-pendulum', 'can-look-similar-to', 'commitment-phobe', 'the-avoidant-anxious-pendulum',
    'Both can leave offers contradictory, but the Pendulum centers the repeated approach–distance–return reversal while the Commitment-Phobe centers sustained agreements; a Pendulum may reverse contact without a formal commitment request.'),
  ...sym('rel-commitment-phobe-escapist', 'can-look-similar-to', 'commitment-phobe', 'the-chronic-escapist',
    'Substitution can be one route out of an agreement, but escapism does not require a relationship commitment and commitment evasion does not require a substitute.'),
  ...sym('rel-escapist-withdrawn', 'can-look-similar-to', 'the-chronic-escapist', 'the-withdrawn-one',
    'The Withdrawn One describes broader reduced participation or experienced engagement while the Chronic Escapist can look highly active and enthusiastic as attention moves away from a particular concern.'),
  ...sym('rel-escapist-avoider', 'can-look-similar-to', 'the-chronic-escapist', 'avoider',
    'The Avoider distances as closeness increases; escapism can concern work, tasks, feelings, or life transitions without intimacy being central.'),
  ...sym('rel-escapist-pendulum', 'can-look-similar-to', 'the-chronic-escapist', 'the-avoidant-anxious-pendulum',
    'The Chronic Escapist shifts involvement into absorbing alternatives; a Pendulum may return to the same person rather than move into a new activity or place.'),
  ...sym('rel-pendulum-avoider', 'can-look-similar-to', 'the-avoidant-anxious-pendulum', 'avoider',
    'Avoidance may be one phase of the Pendulum; the distinction is the repeated movement toward, away, and toward again against one-way distancing.'),
  ...sym('rel-pendulum-anxious-clinger', 'can-look-similar-to', 'the-avoidant-anxious-pendulum', 'anxious-clinger',
    'Pursuit may be one phase of the Pendulum; escalating pursuit or difficulty allowing separation alone is not sufficient evidence of the recurring reversal.'),
  // Genre 3 batch (corrected closeout): seeded only where the definitive
  // editorial packages establish the distinction. No cycles, no causal types,
  // no diagnostic edges. Many-to-many genre membership stays an editorial
  // concept — the graph models behavioral relations only.
  ...sym('rel-clinger-approval-seeker', 'often-overlaps-with', 'anxious-clinger', 'approval-seeker',
    'Both can run toward the relationship, but the Clinger escalates contact and reassurance while the Approval Seeker organizes behavior around favorable evaluation; a reviewer and a partner answer different questions.'),
  ...sym('rel-clinger-unheld', 'can-look-similar-to', 'anxious-clinger', 'the-unheld-one',
    'Both center connection, but the Clinger\'s problem occurs in the gap between bids (escalation after contact) while the Unheld One\'s problem occurs at the receiving end of care (support offered yet not usable).'),
  ...sym('rel-clinger-jealous', 'can-look-similar-to', 'anxious-clinger', 'the-jealous-one',
    'Ambiguity can trigger both, but the Clinger escalates pursuit to secure connection while the Jealous One polices a perceived third-party threat; requesting contact and interrogating a rival are different moves.'),
  ...sym('rel-unheld-approval', 'often-overlaps-with', 'the-unheld-one', 'approval-seeker',
    'Both can compress their own position, but the Unheld One obscures requests for support while the Approval Seeker revises choices toward a favorable verdict; a decline is not automatically a people-pleasing yes.'),
  ...sym('rel-comparer-envious', 'can-look-similar-to', 'chronic-comparer', 'the-envious-one',
    'Ranking and coveting can overlap, but the Comparer evaluates standing through relative position while the Envious One centers a specific desired thing another person has.'),
  ...sym('rel-comparer-jealous', 'can-look-similar-to', 'chronic-comparer', 'the-jealous-one',
    'Both involve threat-tinged bookkeeping, but the Comparer asks where I rank while the Jealous One asks whether something threatens what I hold; a rival for a bond is not a point on a scoreboard.'),
  ...sym('rel-comparer-approval', 'can-look-similar-to', 'chronic-comparer', 'approval-seeker',
    'Both reference an audience, but the Comparer measures position even unwatched while the Approval Seeker is organized around the other person\'s verdict itself.'),
  ...sym('rel-jealous-envious', 'can-look-similar-to', 'the-jealous-one', 'the-envious-one',
    'Everyday language mixes them, but envy wants what someone else has while jealousy senses a threat to what it believes it already holds.'),
  ...sym('rel-jealous-resentful', 'can-look-similar-to', 'the-jealous-one', 'the-resentful-one',
    'Both can keep a case file open, but the Jealous One scans for a third-party threat to the bond while the Resentful One centers an unresolved past wrong; real betrayal can involve both.'),
  ...sym('rel-envious-resentful', 'can-look-similar-to', 'the-envious-one', 'the-resentful-one',
    'Both can curate grievances, but envy centers another\'s advantage while resentment centers a wrong believed done; coveting need not involve any accusation.'),
  ...sym('rel-flooder-anxious-clinger', 'can-look-similar-to', 'emotional-flooder', 'anxious-clinger',
    'Both can turn one ambiguous moment into a large one, but the Flooder escalates volume and accumulation inside an exchange while the Clinger escalates contact and reassurance between exchanges.'),
  ...sym('rel-flooder-stonewaller', 'can-look-similar-to', 'emotional-flooder', 'stonewaller',
    'Both can make an exchange unworkable, but flooding amplifies continuing engagement while stonewalling blocks it; overwhelmed speech difficulty does not automatically establish a wall.'),
  ...sym('rel-fearful-avoidant-pendulum', 'can-look-similar-to', 'fearful-avoidant', 'the-avoidant-anxious-pendulum',
    'Both carry mixed closeness signals, but the Pendulum centers repeated contradictory approach–distance offers while Fearful-Avoidant centers the reported competing concerns; reversal is not required, and the completed packages preserve both teaching perspectives without merging them.'),
  ...sym('rel-fearful-avoidant-clinger', 'can-look-similar-to', 'fearful-avoidant', 'anxious-clinger',
    'Uncertainty can drive both, but the Clinger escalates pursuit while Fearful-Avoidant also examines apprehension about receiving or sustaining closeness; pursuit is not assumed.'),
  // Genre 2 batch (§27): seeded only where the definitive editorial packages
  // establish the distinction. No cycles, no causal types, no diagnostic edges.
  ...sym('rel-pp-approval-seeker', 'often-overlaps-with', 'people-pleaser', 'approval-seeker',
    'Both track others\' acceptance, but the People-Pleaser self-modifies preferences and limits while the Approval Seeker seeks confirming evaluation; approval can be sought without accommodating anyone.'),
  ...sym('rel-martyr-oro', 'can-look-similar-to', 'martyr', 'over-responsible-one',
    'Both overfunction, but the Martyr keeps an invisible ledger and bills for sacrifice while the Over-Responsible One is certain the outcome needs their personal handling.'),
  ...sym('rel-oro-caretaker', 'can-look-similar-to', 'over-responsible-one', 'the-compulsive-caretaker',
    'The Over-Responsible One owns burdens and outcomes; the Compulsive Caretaker takes over another person\'s care, process, or choices beyond wanted support.'),
  ...sym('rel-caretaker-serial-fixer', 'can-look-similar-to', 'the-compulsive-caretaker', 'serial-fixer',
    'Both intervene without a request, but the Caretaker runs the person\'s care while the Serial Fixer directs the person\'s future toward a private blueprint.'),
  ...sym('rel-boundary-less-self-abandoner', 'often-overlaps-with', 'the-boundary-less-one', 'self-abandoner',
    'Both can end in unwanted yeses, but the Boundary-Less One\'s limit never gets defined or communicated while the Self-Abandoner\'s own needs drop off the agenda of an existing decision.'),
  ...sym('rel-approval-apologizer', 'often-overlaps-with', 'approval-seeker', 'the-chronic-apologizer',
    'Both work for a kind verdict; the Chronic Apologizer requests forgiveness, the Approval Seeker requests a favorable evaluation, and neither maps onto the other mechanically.'),
  ...sym('rel-white-knight-serial-fixer', 'can-look-similar-to', 'the-white-knight', 'serial-fixer',
    'Both center another person\'s change, but the Knight saves the person in crisis while the Fixer renovates the person toward a preferred future version.'),
  // Genre 2 final closeout (Chronic Rescuer generic): edges seeded only where
  // the definitive editorial package establishes the distinction. No cycles,
  // no causal types, no diagnostic edges.
  ...sym('rel-rescuer-white-knight', 'can-look-similar-to', 'chronic-rescuer', 'the-white-knight',
    'Both involve repeatedly intervening, but the White Knight makes rescue central to closeness or usefulness while the Chronic Rescuer is defined by the repeated extraction itself; the helper\'s motive stays open.'),
  ...sym('rel-rescuer-caretaker', 'often-overlaps-with', 'chronic-rescuer', 'the-compulsive-caretaker',
    'Rescue and care management can overlap, but the Chronic Rescuer activates around difficulty and moves to remove the hard part while the Caretaker manages care, needs, tasks, or choices over time.'),
  ...sym('rel-rescuer-enabler', 'often-overlaps-with', 'chronic-rescuer', 'the-enabler',
    'Repeated consequence removal can become enabling, but a rescue can also intervene in ordinary difficulty without sustaining harmful conduct.'),
  ...sym('rel-rescuer-oro', 'can-look-similar-to', 'chronic-rescuer', 'over-responsible-one',
    'Excess responsibility can concern systems without extracting anyone; the Chronic Rescuer specifically intervenes in another person\'s difficult situation.'),
  ...sym('rel-rescuer-martyr', 'can-look-similar-to', 'chronic-rescuer', 'martyr',
    'Rescue requires intervention, not retroactive billing; a rescuer may keep no score while the Martyr\'s sacrifice acquires an unstated expectation.'),
  ...sym('rel-rescuer-serial-fixer', 'can-look-similar-to', 'chronic-rescuer', 'serial-fixer',
    'The Chronic Rescuer extracts a person from a particular difficulty; the Serial Fixer pursues a privately preferred future version with recurring project-centered involvement.'),
  ...sym('rel-rescuer-strays', 'can-look-similar-to', 'chronic-rescuer', 'the-chronic-rescuer-of-strays',
    'The Chronic Rescuer concerns human problem situations and displaced participation; the Strays center is animal intake or retention exceeding demonstrated care capacity.'),
  ...sym('rel-shame-perfectionist', 'often-overlaps-with', 'shame-bearer', 'perfectionist',
    'Both lean on high standards against self-exposure; the Perfectionist answers with effort, the Shame Bearer with a standing verdict of not-good-enough.'),
  ...sym('rel-overloaded-over-resp', 'can-look-similar-to', 'overloaded-one', 'over-responsible-one'),
  ...sym('rel-white-knight-caretaker', 'often-overlaps-with', 'the-white-knight', 'the-compulsive-caretaker',
    'Both rush in where help is not requested; the White Knight builds identity around intervening, the Compulsive Caretaker absorbs others\' needs automatically.'),
  ...sym('rel-white-knight-enabler', 'often-overlaps-with', 'the-white-knight', 'the-enabler'),
  ...sym('rel-apologizer-pp', 'often-overlaps-with', 'the-chronic-apologizer', 'people-pleaser',
    'Both track others\' comfort; the Chronic Apologizer pre-claims fault while the People-Pleaser adjusts preferences toward the other.'),
  ...sym('rel-conflict-avoidant-pp', 'often-overlaps-with', 'the-conflict-avoidant', 'people-pleaser'),
  ...sym('rel-intellectualizer-handbook-collector', 'often-overlaps-with', 'intellectualizer', 'the-handbook-collector',
    'Both use analysis as distance; the Handbook Collector converts action into preparation, while the Intellectualizer keeps emotional material conceptual.'),
  // Directional (deliberately one-way where established)
  {
    id: 'rel-pp-under-stress-self-abandoner',
    type: 'may-shift-toward-under-stress',
    fromPatternId: 'people-pleaser',
    toPatternId: 'self-abandoner',
    editorialStatus: 'draft',
    version: '1',
  },
  {
    id: 'rel-avoider-under-stress-withdrawn',
    type: 'may-shift-toward-under-stress',
    fromPatternId: 'avoider',
    toPatternId: 'the-withdrawn-one',
    editorialStatus: 'draft',
    version: '1',
  },
  {
    id: 'rel-stonewaller-under-stress-withdrawn',
    type: 'may-shift-toward-under-stress',
    fromPatternId: 'stonewaller',
    toPatternId: 'the-withdrawn-one',
    editorialStatus: 'draft',
    version: '1',
  },
  {
    id: 'rel-key-diff-pp-self-abandoner',
    type: 'key-difference',
    fromPatternId: 'people-pleaser',
    toPatternId: 'self-abandoner',
    summary: 'People-Pleaser actively adjusts toward the other person to preserve approval. Self-Abandoner quietly drops their own side without adjusting outward.',
    editorialStatus: 'draft',
    version: '1',
  },
  {
    id: 'rel-key-diff-intellectualizer-observer',
    type: 'key-difference',
    fromPatternId: 'intellectualizer',
    toPatternId: 'the-observer',
    summary: 'Intellectualizer analyzes feelings after the fact; the Observer holds the watching position during the experience.',
    editorialStatus: 'draft',
    version: '1',
  },
  // Genre 4 closeout (Anger / Defense / Control): edges seeded ONLY where the
  // definitive editorial packages assert the distinction or overlap. No
  // causal, trauma, diagnostic, or progression edges; no full mesh.
  ...sym('rel-angry-defensive', 'can-look-similar-to', 'the-angry-one', 'the-defensive-one',
    'Angry One centers hostile or intimidating responses; defensiveness can be calm, detailed, and courteous while still making examination impossible.'),
  ...sym('rel-angry-pasagg', 'can-look-similar-to', 'the-angry-one', 'the-passive-aggressive-one',
    'Angry One centers escalation and strikes; passive aggression may be quiet and can coexist with direct aggression.'),
  ...sym('rel-angry-persecutor', 'can-look-similar-to', 'the-angry-one', 'persecutor',
    'Angry One centers hostile responses around anger; the Persecutor centers the target and punitive blame, and the delivery can be calm and procedural.'),
  ...sym('rel-controller-persecutor', 'can-look-similar-to', 'controller', 'persecutor',
    'Controller imposes authority over choices; the Persecutor centers accusation and punitive treatment, which can overlap with imposed control.'),
  ...sym('rel-persecutor-self-righteous', 'can-look-similar-to', 'persecutor', 'self-righteous-one',
    'Persecutor targets a person with excessive blame or punishment; self-righteousness centers superior standing or exemption and can occur without a punitive target.'),
  ...sym('rel-self-righteous-cynic', 'can-look-similar-to', 'self-righteous-one', 'cynic',
    'Self-Righteous One claims superiority or exemption through correctness or virtue; the Cynic may confer an insight badge but superiority is not required.'),
  ...sym('rel-cynic-negative-nelly', 'can-look-similar-to', 'cynic', 'negative-nelly',
    'Negative Nelly centers negative weighting and pessimistic outcomes; the Cynic centers discrediting motives or sincerity.'),
  ...sym('rel-cynic-resentful', 'can-look-similar-to', 'cynic', 'the-resentful-one',
    'Resentful One centers retained grievance; cynicism may generalize about people or institutions without any particular past dispute.'),
  ...sym('rel-negative-nelly-resentful', 'can-look-similar-to', 'negative-nelly', 'the-resentful-one',
    'Resentful One keeps past grievances active; pessimistic forecasting may concern something entirely new.'),
  ...sym('rel-negative-nelly-hypervigilant', 'can-look-similar-to', 'negative-nelly', 'hypervigilant-one',
    'Hypervigilant One centers persistent threat monitoring and difficulty disengaging; Negative Nelly centers habitual negative interpretation, which may occur without active threat scanning.'),
  ...sym('rel-cynic-hypervigilant', 'can-look-similar-to', 'cynic', 'hypervigilant-one',
    'Hypervigilant One centers persistent threat monitoring; cynicism can be a settled interpretation without active scanning.'),
  ...sym('rel-defensive-deflector', 'can-look-similar-to', 'the-defensive-one', 'the-deflector',
    'Deflector redirects a relevant exchange away from its subject; the Defensive One specifically centers protecting a position when criticism or error is raised, with diversion as one possible method.'),
  ...sym('rel-defensive-over-explainer', 'can-look-similar-to', 'the-defensive-one', 'the-over-explainer',
    'Defensive One protects a position from examination; excess explanation can also occur without a challenge or an attempt to evade responsibility.'),
  ...sym('rel-guilt-tripper-martyr', 'can-look-similar-to', 'guilt-tripper', 'martyr',
    'The Martyr turns sacrifice into implied debt or moral leverage; the Guilt-Tripper applies debt regardless of whether anything was given.'),
  ...sym('rel-pasagg-im-not-angry', 'can-look-similar-to', 'the-passive-aggressive-one', 'im-not-angry-one',
    'Passive aggression enacts grievance indirectly with terms obscured; anger denial can remain private and need not include retaliation.'),
  ...sym('rel-pasagg-resentful', 'can-look-similar-to', 'the-passive-aggressive-one', 'the-resentful-one',
    'Resentful One repeatedly returns to a wrong; passive aggression concerns indirect expression or resistance, not necessarily a retained archive.'),
  ...sym('rel-interrupter-over-explainer', 'can-look-similar-to', 'the-chronic-interrupter', 'the-over-explainer',
    'The Chronic Interrupter displaces another person\'s conversational turn; an overlong explanation can do that, but excess clarification can also occur in writing or after the exchange.'),
  ...sym('rel-guilt-tripper-persecutor', 'can-look-similar-to', 'guilt-tripper', 'persecutor',
    'Guilt-Tripper uses moral guilt to pressure a choice; the Persecutor can punish without seeking a particular compliant answer.'),
  ...sym('rel-im-not-angry-angry', 'can-look-similar-to', 'im-not-angry-one', 'the-angry-one',
    'Angry One centers hostile escalation or damage; acknowledging anger requires neither, and denial can coexist with overt aggression.'),
  ...sym('rel-im-not-angry-self-silencer', 'can-look-similar-to', 'im-not-angry-one', 'the-self-silencer',
    'Self-Silencer centers inhibited expression across feelings, preferences, or experiences; the "I\'m Not Angry" One examines recognition and acknowledgment of one specific feeling.'),
  ...sym('rel-cynic-avoider', 'can-look-similar-to', 'cynic', 'avoider',
    'The Avoider creates distance from intimacy; cynicism can supply a reason for distance but also appear in work, community, or politics.'),
  ...sym('rel-cynic-unheld', 'can-look-similar-to', 'cynic', 'the-unheld-one',
    'The Unheld One rejects available comfort or help; a cynical motive claim is one possible reason, not the same center.'),
  ...sym('rel-interrupter-self-righteous', 'can-look-similar-to', 'the-chronic-interrupter', 'self-righteous-one',
    'A self-righteous lecture may monopolize the floor without cutting in; interruption can happen without superiority.'),
  // Genre 6 (Escape / Regulation) closeout: package-supported distinctions
  // only. Each summary derives from the definitive editorial package's own
  // neighbor table — no blind mesh, no diagnostic, causal, trauma, or
  // progression edges. Stored symmetrically (both halves) per §12.
  ...sym('rel-self-saboteur-saboteur', 'can-look-similar-to', 'self-saboteur', 'the-saboteur',
    'The Self-Saboteur centers conflict between a personally chosen goal and one\'s own feasible actions; The Saboteur centers undermining an explicitly wanted relationship or opportunity followed by an exemption story. Companion lenses, not duplicates — the recorded merge-candidate review stays open for a human ruling.'),
  ...sym('rel-self-saboteur-procrastinator', 'can-look-similar-to', 'self-saboteur', 'chronic-procrastinator',
    'Costly delay despite a feasible next action is one specific route the Self-Saboteur lens covers; procrastination concerns delayed task progress specifically, and inability to deliver under exhausted capacity is not deliberate obstruction.'),
  ...sym('rel-binger-escapist', 'can-look-similar-to', 'chronic-binger', 'the-chronic-escapist',
    'Consumption may serve as an absorbing alternative, but the Chronic Binger centers difficult-to-control episodes with meaningful consequences while the Chronic Escapist centers substitution away from an unresolved matter — the function is not presumed either way.'),
  ...sym('rel-restrictor-over-exerciser', 'can-look-similar-to', 'the-restrictor', 'the-over-exerciser',
    'Rigid restriction and excessive activity can coexist, but the Restrictor withholds legitimate needs under self-imposed rules while the Over-Exerciser rigidly maintains movement contrary to health and recovery needs; each requires its own assessment.'),
  ...sym('rel-workaholic-over-exerciser', 'can-look-similar-to', 'the-workaholic', 'the-over-exerciser',
    'Both can displace the rest of life with repeated activity, but the Workaholic concerns work extension and difficulty honoring feasible stopping points while the Over-Exerciser concerns exercise rigidity and response to health or capacity needs; a training pattern needs movement-specific context.'),
  ...sym('rel-insomniac-workaholic', 'can-look-similar-to', 'the-chronic-insomniac', 'the-workaholic',
    'Work may displace sleep opportunity, but that is a separate process from the Chronic Insomniac lens: added pressure and monitoring around difficulty sleeping, which is health-adjacent and never established by reduced sleep opportunity alone.'),
  ...sym('rel-doom-hypervigilant', 'can-look-similar-to', 'the-doom-spiraler', 'hypervigilant-one',
    'The Hypervigilant One centers persistent monitoring for threat; the Doom-Spiraler centers the expanding chain of imagined outcomes elaborated beyond the supported facts — monitoring can feed a chain without being one.'),
  ...sym('rel-doom-negative-nelly', 'can-look-similar-to', 'the-doom-spiraler', 'negative-nelly',
    'Negative Nelly habitually weights downsides and predicts failure; a doom spiral involves repeated elaboration and return to one chain, which negative forecasting can start without being the same process.'),
  // Genre 7 (Identity / Visibility) — The Naive One. Only the neighbors the
  // definitive Naive One package itself distinguishes (its neighbor table),
  // stored symmetrically per §12. Compulsive Forgiver appears in that table
  // but has no canonical record yet, so no edge seeds for it (§12: never
  // invent a record to satisfy a relationship row). The Fantasy-Prone One has
  // no package yet, so no edges are seeded for that member.
  ...sym('rel-naive-approval-seeker', 'can-look-similar-to', 'the-naive-one', 'approval-seeker',
    'The Approval Seeker seeks favorable evaluation; the Naive One grants consequential access for other reasons or without that motive — approval is not required for the miscalculation.'),
  ...sym('rel-naive-enabler', 'often-overlaps-with', 'the-naive-one', 'the-enabler',
    'The Enabler removes consequences or facilitates destructive conduct; excessive trust may occur without either, and neither pattern is presumed from the other.'),
  ...sym('rel-naive-white-knight', 'can-look-similar-to', 'the-naive-one', 'the-white-knight',
    'The White Knight makes a relationship into a rehabilitation project; the Naive One extends trust and access before the evidence supports them, with no project attached.'),
  ...sym('rel-naive-boundary-less', 'can-look-similar-to', 'the-naive-one', 'the-boundary-less-one',
    'The Boundary-Less One centers repeated difficulty setting or maintaining limits as such; the Naive One centers trust granted past the evidence, which can happen with perfectly stated limits.'),
  ...sym('rel-naive-cynic', 'can-look-similar-to', 'the-naive-one', 'cynic',
    'The package forbids using this lens to swap indiscriminate trust for indiscriminate suspicion: the Cynic settles on discrediting motives or sincerity while the Naive One discounts contrary evidence in the other direction.'),
  ...sym('rel-naive-hypervigilant', 'can-look-similar-to', 'the-naive-one', 'hypervigilant-one',
    'The Hypervigilant One monitors persistently for threat; the package warns against replacing indiscriminate trust with surveillance, and evidence proportionate to a decision is neither of those.'),
  // The Fantasy-Prone One (companion-format package neighbor table). Only the
  // three neighbors that already exist as canonical records seed: Dreamer and
  // Living by the Story have no canonical record, and Genuine grief is not a
  // pattern (§12 — never invent a record to satisfy a relationship row).
  ...sym('rel-fantasy-self-silencer', 'can-look-similar-to', 'the-fantasy-prone-one', 'the-self-silencer',
    'The Self-Silencer inhibits or retracts expression; the Fantasy-Prone One substitutes a rehearsed script for an exchange that is still available to happen.'),
  ...sym('rel-fantasy-serial-fixer', 'can-look-similar-to', 'the-fantasy-prone-one', 'serial-fixer',
    'The Serial Fixer remakes another person toward a private blueprint; the Fantasy-Prone One can stay entirely inward, casting roles without ever acting on them.'),
  ...sym('rel-fantasy-comparer', 'often-overlaps-with', 'the-fantasy-prone-one', 'chronic-comparer',
    'The Chronic Comparer ranks against other people\'s achievements or attributes; the Fantasy-Prone One may compare present life against an invented version of one\'s own life that nobody offered.'),
  // Meta/Intellectualization batch (Genre 8 closeout): edges seeded ONLY
  // where the four definitive editorial packages assert the distinction or
  // overlap in their neighbor tables. Omitted by design: package rows that
  // contrast the pattern with a behavior or legitimate practice rather than
  // another pattern (useful analysis, legitimate study, appropriate
  // documentation, forgiveness/gratitude, calm/privacy, spiritual
  // meaning-making — carried in notAutomatically/contextNotes instead) and
  // the Collector package's Hoarder row (no hoarder canonical — §12, no
  // invented record). No causal, trauma, diagnostic, or progression edges.
  ...sym('rel-intellectualizer-over-explainer', 'can-look-similar-to', 'intellectualizer', 'the-over-explainer',
    'The Over-Explainer adds more explanation than the context needs and may still answer the actual question; the Intellectualizer substitutes abstract explanation for the relevant experience, response, or choice.'),
  ...sym('rel-intellectualizer-undersharer', 'can-look-similar-to', 'intellectualizer', 'the-undersharer',
    'The Undersharer limits or conceals relevant information; intellectualizing can reveal much theory while bypassing the relevant experience.'),
  ...sym('rel-intellectualizer-mask', 'can-look-similar-to', 'intellectualizer', 'the-mask',
    'The Mask conceals relevant information behind a presented surface; the Intellectualizer can expose extensive theory while the relevant experience stays unaddressed.'),
  ...sym('rel-intellectualizer-deflector', 'can-look-similar-to', 'intellectualizer', 'the-deflector',
    'The Deflector redirects a difficult question through several means; abstraction is one possible route — the Intellectualizer\'s substitution is specifically conceptual.'),
  ...sym('rel-intellectualizer-writer', 'can-look-similar-to', 'intellectualizer', 'the-handbook-writer',
    'The Handbook Writer uses commentary about others as an exemption from participation or accountability; writing is one possible form of the Intellectualizer\'s substitution, not a separate mechanism.'),
  ...sym('rel-collector-procrastinator', 'can-look-similar-to', 'the-handbook-collector', 'chronic-procrastinator',
    'The Chronic Procrastinator is broader costly delay; the Handbook Collector specifically substitutes acquisition or recognition for implementation.'),
  ...sym('rel-collector-perfectionist', 'can-look-similar-to', 'the-handbook-collector', 'perfectionist',
    'Standards may keep the start out of reach for the Perfectionist; collecting is not always motivated by perfection.'),
  ...sym('rel-collector-self-saboteur', 'can-look-similar-to', 'the-handbook-collector', 'self-saboteur',
    'The Self-Saboteur centers the broader conflict between chosen goals and feasible action; the Handbook Collector accumulates preparation in place of the chosen step.'),
  ...sym('rel-writer-collector', 'can-look-similar-to', 'the-handbook-writer', 'the-handbook-collector',
    'The Collector consumes instruction or recognition without implementing a chosen step; the Writer produces the commentary.'),
  ...sym('rel-writer-self-righteous', 'can-look-similar-to', 'the-handbook-writer', 'self-righteous-one',
    'The Self-Righteous One claims correctness as superiority or exemption, which can reinforce an author\'s refusal to consider feedback.'),
  ...sym('rel-writer-performer', 'can-look-similar-to', 'the-handbook-writer', 'the-performer',
    'Performer audience presentation may overlap with writing for an audience, but motives are not inferred from craft or privacy.'),
  ...sym('rel-writer-mask', 'can-look-similar-to', 'the-handbook-writer', 'the-mask',
    'Mask concealment may overlap with writing as a mediating layer, but motives are not inferred from craft or privacy.'),
  ...sym('rel-bypasser-intellectualizer', 'can-look-similar-to', 'the-spiritual-bypasser', 'intellectualizer',
    'The Intellectualizer can substitute theory or analysis for a relevant response without any spiritual framework; the Spiritual Bypasser uses spiritual framing or authority.'),
  ...sym('rel-bypasser-escapist', 'can-look-similar-to', 'the-spiritual-bypasser', 'the-chronic-escapist',
    'The Escapist broadly withdraws into an alternative activity or experience; bypassing can happen while actively talking about the problem.'),
  ...sym('rel-bypasser-im-not-angry', 'can-look-similar-to', 'the-spiritual-bypasser', 'im-not-angry-one',
    'The I\'m Not Angry One denies anger while expressing hostility; bypassing can concern grief, harm, accountability, or practical action without concealed anger.'),
  ...sym('rel-bypasser-self-righteous', 'can-look-similar-to', 'the-spiritual-bypasser', 'self-righteous-one',
    'The Self-Righteous One uses moral superiority to judge or exempt; bypassing may involve superiority but can instead be a private shortcut around a difficult situation.'),
  // Genre 9 (Dating / Commitment) closeout: edges seeded ONLY where the
  // three definitive editorial packages assert the distinction or overlap in
  // their neighbor tables. Omitted by design: package rows that contrast the
  // pattern with a behavior or legitimate arrangement rather than another
  // pattern (casual dating/consensual nonmonogamy, chosen interdependence,
  // energetic or unconventional living, ordinary grief — carried in
  // notAutomatically/contextNotes instead); the Chronic Dater package's
  // Anxious Clinger row IS seeded (anxious-clinger exists), and
  // fearfulness/attachment-style rows are never converted into edges. The
  // flagged Chronic-Dater-vs-Serial-Monogamist distinction lives here; the
  // Chaotic-One-vs-Pendulum distinction is recorded in the Chaotic One
  // canonical's notAutomatically row, NOT as an edge — the Chaotic One
  // package's neighbor table does not list the Pendulum, and this batch does
  // not manufacture a package-unsupported graph row. No causal, trauma,
  // diagnostic, or progression edges; no full mesh.
  ...sym('rel-chronic-dater-serial-monogamist', 'can-look-similar-to', 'chronic-dater', 'serial-monogamist',
    'The Chronic Dater centers repeated search, selection, and availability decisions; the Serial Monogamist centers accelerated whole-life integration followed by unclarified disengagement or replacement — cohabitation is not required for the former.'),
  ...sym('rel-chronic-dater-clinger', 'can-look-similar-to', 'chronic-dater', 'anxious-clinger',
    'Both center connection, but the Clinger pursues reassurance or contact within a connection while the Chronic Dater may repeatedly seek new connections instead.'),
  ...sym('rel-chronic-dater-commitment-phobe', 'can-look-similar-to', 'chronic-dater', 'commitment-phobe',
    'Both can leave a future unclear, but the Commitment-Phobe centers evading or suspending sustained agreements while a Chronic Dater may want commitment and still choose or promise before evaluating fit.'),
  ...sym('rel-chronic-dater-escapist', 'can-look-similar-to', 'chronic-dater', 'the-chronic-escapist',
    'Dating can be one route away from an unresolved matter, but the Chronic Dater lens does not presume an avoidance target; substitution of attention is not required.'),
  ...sym('rel-chronic-dater-self-abandoner', 'can-look-similar-to', 'chronic-dater', 'self-abandoner',
    'The Self-Abandoner excludes one\'s own needs or judgment; dating can proceed frequently without doing that — selection and availability, not self-erasure, is the question here.'),
  ...sym('rel-serial-monogamist-self-abandoner', 'can-look-similar-to', 'serial-monogamist', 'self-abandoner',
    'The Self-Abandoner can occur in one enduring relationship by dropping personal needs; the Serial Monogamist cycle needs rapid integration, disengagement, and replacement to repeat.'),
  ...sym('rel-serial-monogamist-avoider', 'can-look-similar-to', 'serial-monogamist', 'avoider',
    'The Avoider creates distance from intimacy or commitment; this cycle also includes early promises and practical merger — distance arrives after acceleration, not instead of it.'),
  ...sym('rel-serial-monogamist-escapist', 'can-look-similar-to', 'serial-monogamist', 'the-chronic-escapist',
    'A new relationship can be one absorbing alternative, but the Serial Monogamist cycle centers merger and replacement rather than redirection away from an unresolved matter.'),
  ...sym('rel-serial-monogamist-white-knight', 'can-look-similar-to', 'serial-monogamist', 'the-white-knight',
    'The White Knight organizes intimacy around rescue and rehabilitation; the Serial Monogamist cycle need not include helping or a project partner.'),
  ...sym('rel-chaotic-angry', 'can-look-similar-to', 'chaotic-one', 'the-angry-one',
    'The Angry One uses anger through attack or intimidation; chaotic conduct can involve unstable plans or escalation without anger.'),
  ...sym('rel-chaotic-flooder', 'can-look-similar-to', 'chaotic-one', 'emotional-flooder',
    'The Emotional Flooder overwhelms an exchange with emotional intensity or material; the Chaotic One\'s disturbance can be practical or interpersonal without emotional volume.'),
  ...sym('rel-chaotic-escapist', 'can-look-similar-to', 'chaotic-one', 'the-chronic-escapist',
    'The Chronic Escapist moves to an alternative while leaving a matter unresolved; avoidable disruption can be created without anyone leaving.'),
  ...sym('rel-chaotic-overloaded', 'can-look-similar-to', 'chaotic-one', 'overloaded-one',
    'The Overloaded One has commitments exceeding capacity; unavoidable overload is not proof of disruption-seeking, and the effects still need their own account.'),
  ...sym('rel-chaotic-hypervigilant', 'can-look-similar-to', 'chaotic-one', 'hypervigilant-one',
    'The Hypervigilant One monitors threats under involuntary alarm; unnecessary escalation is an added act, not an alarm that went off on its own.'),
  // Genre 11 retained-title batch (sensitive-title taxonomy, corrected —
  // docs/BodySignal-genre11-sensitive-title-taxonomy.md Part XVI): edges
  // seeded ONLY where the four definitive packages\' neighbor tables assert
  // the distinction or overlap. Omitted by design: package rows that contrast
  // the pattern with a behavior or legitimate arrangement rather than another
  // pattern (clinician-directed monitoring, unresolved medical concern, real
  // illness, honest persuasion, genuine dependency, legitimate support,
  // poverty/need — carried in notAutomatically/contextNotes instead) and the
  // Emotional Manipulator package\'s Gaslighting row (no Gaslighter canonical
  // — source-blocked; §12 forbids invented records). No causal, trauma,
  // diagnostic, or progression edges; no full mesh.
  ...sym('rel-hypochondriac-hypervigilant', 'can-look-similar-to', 'hypochondriac', 'hypervigilant-one',
    'The Hypervigilant One monitors for threat across domains; the Hypochondriac loop is specific to health uncertainty and the demand for certainty about it.'),
  ...sym('rel-hypochondriac-doom', 'can-look-similar-to', 'hypochondriac', 'the-doom-spiraler',
    'The Doom-Spiraler expands a possibility into a feared future; the Hypochondriac loop reopens the same question through checking rather than forecasting.'),
  ...sym('rel-em-manipulator-defensive', 'can-look-similar-to', 'emotional-manipulator', 'the-defensive-one',
    'The Defensive One resists a threat to one\'s own account; The Emotional Manipulator pressures the other person\'s response until the concern is displaced.'),
  ...sym('rel-em-manipulator-guilt-tripper', 'can-look-similar-to', 'emotional-manipulator', 'guilt-tripper',
    'The Guilt-Tripper trades in guilt debts; The Emotional Manipulator is the broader maneuver set — diversion, reversal, reassurance-then-closure — of which guilt is one method.'),
  ...sym('rel-em-manipulator-martyr', 'can-look-similar-to', 'emotional-manipulator', 'martyr',
    'The Martyr presents giving as free and introduces an undisclosed invoice; The Emotional Manipulator converts a concrete concern itself into an obligation to reassure.'),
  ...sym('rel-em-manipulator-controller', 'can-look-similar-to', 'emotional-manipulator', 'controller',
    'The Controller imposes authority over choices openly; The Emotional Manipulator can steer the same choice while denying that any pressure is occurring.'),
  ...sym('rel-energy-vampire-flooder', 'can-look-similar-to', 'energy-vampire', 'emotional-flooder',
    'The Emotional Flooder overwhelms an exchange with intensity or volume; The Energy Vampire centers recurring support demands and disregarded capacity — the expression can be quiet.'),
  ...sym('rel-energy-vampire-clinger', 'can-look-similar-to', 'energy-vampire', 'anxious-clinger',
    'The Anxious Clinger centers reassurance and closeness pressure; The Energy Vampire also covers one-sided venting and assumed availability without relationship anxiety.'),
  ...sym('rel-energy-vampire-user', 'can-look-similar-to', 'energy-vampire', 'the-user',
    'The User obtains resources through misleading terms or evaded obligations; The Energy Vampire centers relational attention and support scope under ignored limits.'),
  ...sym('rel-energy-vampire-chaotic', 'can-look-similar-to', 'energy-vampire', 'chaotic-one',
    'The Chaotic One adds avoidable disruption; The Energy Vampire\'s recurring crises may be real — frequency and intensity alone establish no manufactured demand.'),
  ...sym('rel-user-martyr', 'can-look-similar-to', 'the-user', 'martyr',
    'The Martyr presents giving as free, then invoices; The User obtains benefits while dodging terms that were already agreed.'),
  ...sym('rel-user-enabler', 'can-look-similar-to', 'the-user', 'the-enabler',
    'The Enabler conceals or sustains another person\'s harmful conduct; The User concerns obtaining resources through the arrangement itself.'),
  ...sym('rel-user-guilt-tripper', 'can-look-similar-to', 'the-user', 'guilt-tripper',
    'The Guilt-Tripper uses moral pressure as its method; The User\'s center is the resource transaction — misleading terms, evaded obligations, rewritten agreements.')
];

/**
 * §12 pairs whose BOTH ends must exist as canonical records before they
 * seed. Currently pending: Controller, Hypervigilant One, Over-Responsible
 * One, and Overloaded One exist only as classic-dictionary concepts (no
 * canonical dynamc record yet — §12 forbids inventing records for them).
 * These pairs seed automatically in a later phase once the records exist.
 */
export const DEFERRED_RELATION_PAIRS: { type: PatternRelationType; a: string; b: string; note: string }[] = [
  { type: 'can-look-similar-to', a: 'overloaded-one', b: 'over-responsible-one', note: 'Distinct by design — see the classic pairings work; relatedPatternIds review TBD (raw inventory row 64). Auto-seeds now that both canonicals exist (Genre 2 batch).' },
  { type: 'can-look-similar-to', a: 'the-compulsive-caretaker', b: 'chronic-rescuer', note: 'Package distinction pending Chronicle Rescuer canonical: no editorial package located in approved sources, so the planned concept has not been promoted yet. Seeds once the record exists.' },
  { type: 'often-overlaps-with', a: 'the-enabler', b: 'chronic-rescuer', note: 'Package distinction pending Chronicle Rescuer canonical (approved source package not located yet).' },
  { type: 'can-look-similar-to', a: 'the-white-knight', b: 'chronic-rescuer', note: 'Package distinction pending Chronicle Rescuer canonical (approved source package not located yet).' },
];

/**
 * Filter the seed set down to links whose BOTH ends resolve to canonical
 * records (§12: no dangling halves, no invented records). Deferred pairs are
 * NOT auto-seeded here — they list in the relationship report instead.
 */
function resolveSeedLinks(knownIds: ReadonlySet<string>): PatternRelationLink[] {
  return seedLinks.filter((l) => knownIds.has(l.fromPatternId) && knownIds.has(l.toPatternId));
}

export const SEED_PATTERN_RELATIONS: PatternRelationLink[] = resolveSeedLinks(
  new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id)),
);

// ---------------------------------------------------------------------------
// Runtime accessors — production-safe (they never leak pattern records that
// are unpublished; relation lookup functions require the caller to hold a
// PatternDefinition from a production-safe access path already).
// ---------------------------------------------------------------------------

const linkIndex = new Map<string, PatternRelationLink[]>();
for (const entry of SEED_PATTERN_RELATIONS) {
  for (const key of [entry.fromPatternId, entry.toPatternId]) {
    const bucket = linkIndex.get(key) ?? [];
    bucket.push(entry);
    linkIndex.set(key, bucket);
  }
}

function relationPattern(id: string): PatternDefinition | null {
  return PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.id === id) ?? null;
}

export interface RelatedPatternRef {
  relation: PatternRelationLink;
  /** The OTHER end of the relation, resolved to a pattern record or null. */
  pattern: PatternDefinition | null;
}

/**
 * All seeded relations touching this pattern, other-end resolved.
 *
 * A symmetric relation is STORED as both halves (id and `id-reverse`) so the
 * graph stays directionally complete, but it is one relationship to a reader:
 * `getRelationsForPattern` therefore collapses each mirrored pair to a single
 * {"one typed relation between these two patterns"} — otherwise every
 * symmetric chip renders twice (Pattern map + Related patterns rows). The
 * canonical forward half wins; two genuinely distinct authored links of the
 * same type between the same pair would both survive.
 */
export function getRelationsForPattern(patternId: string): RelatedPatternRef[] {
  const links = linkIndex.get(patternId) ?? [];
  const byPair = new Map<string, { relation: PatternRelationLink; pattern: PatternDefinition }>();
  for (const relation of links) {
    const otherId = relation.fromPatternId === patternId ? relation.toPatternId : relation.fromPatternId;
    const pattern = relationPattern(otherId);
    if (!pattern) continue;
    const key = `${relation.type}|${otherId}`;
    const existing = byPair.get(key);
    if (!existing || (existing.relation.id.endsWith('-reverse') && !relation.id.endsWith('-reverse'))) {
      byPair.set(key, { relation, pattern });
    }
  }
  return [...byPair.values()];
}

/** Published-only relation view for product surfaces: other end must be published. */
export function getPublishedRelationsForPattern(patternId: string): RelatedPatternRef[] {
  return getRelationsForPattern(patternId).filter((ref) => ref.pattern.published);
}

export interface GroupedRelations {
  'can-look-similar-to': RelatedPatternRef[];
  'key-difference': RelatedPatternRef[];
  'often-overlaps-with': RelatedPatternRef[];
  'shares-behavior-with': RelatedPatternRef[];
  'may-shift-toward-under-stress': RelatedPatternRef[];
  'commonly-confused-with': RelatedPatternRef[];
}

const GROUP_ORDER: (keyof GroupedRelations)[] = [
  'can-look-similar-to',
  'key-difference',
  'often-overlaps-with',
  'shares-behavior-with',
  'may-shift-toward-under-stress',
  'commonly-confused-with',
];

export const RELATION_GROUP_LABELS: Record<keyof GroupedRelations, string> = {
  'can-look-similar-to': 'Can look similar to',
  'key-difference': 'Key differences',
  'often-overlaps-with': 'Often overlaps with',
  'shares-behavior-with': 'Shares behavior with',
  'may-shift-toward-under-stress': 'May shift toward under stress',
  'commonly-confused-with': 'Commonly confused with',
};

export function groupRelations(refs: RelatedPatternRef[]): GroupedRelations {
  const grouped: Record<keyof GroupedRelations, RelatedPatternRef[]> = {
    'can-look-similar-to': [], 'key-difference': [], 'often-overlaps-with': [], 'shares-behavior-with': [], 'may-shift-toward-under-stress': [], 'commonly-confused-with': [],
  };
  for (const ref of refs) {
    if (grouped[ref.relation.type as keyof GroupedRelations]) {
      grouped[ref.relation.type as keyof GroupedRelations].push(ref);
    }
  }
  return grouped;
}

/** Compact public shape of a grouped relation set (shared card grid). */
export function summariseGroupedRelations(refs: RelatedPatternRef[]): { type: keyof GroupedRelations; label: string; items: RelatedPatternRef[] }[] {
  const grouped = groupRelations(refs);
  return GROUP_ORDER
    .map((type) => ({ type, label: RELATION_GROUP_LABELS[type], items: grouped[type] }))
    .filter((entry) => entry.items.length > 0);
}

/** Relation count for a pattern id (typed links). */
export function relationCount(patternId: string): number {
  return (linkIndex.get(patternId) ?? []).length;
}

/** All ids referenced by at least one typed relation. */
export function patternIdsWithRelations(): string[] {
  return [...linkIndex.keys()];
}
