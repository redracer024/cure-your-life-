import type { PatternEntry } from '../../../types/patterns';

// ---------------------------------------------------------------------------
// The Stonewaller — classic Pattern Dictionary record.
//
// NEEDS EDITORIAL REVIEW. Long-form classic entry derived from the attached
// long-form markdown ("The Stonewaller — Classic Entry"), following the
// storage and rendering structure of the Classic Self-Abandoner and Avoider
// records (src/data/patterns/strategies/self-abandoner.ts,
// src/data/patterns/strategies/avoider.ts): the full article lives HERE as a
// PatternEntry rendered by PatternDetailPanel, while the short canonical
// description is kept verbatim for cards and search, and the Brutal and
// Recovery guides stay separate destinations resolved through the
// canonical record's guide wiring — never inlined into this entry.
//
// Guide destinations (verified against content-import/pattern-handbooks/
// editorial-status.json; any mismatch is flagged here, never silently
// absorbed):
//   - PUBLISHED wiring (unchanged, ships as before): the canonical
//     stonewaller record resolves to the shared published seed pair that
//     also serves the Avoider — Brutal "The Noble Art of Never Being
//     Reachable" (brutal-avoider) and Recovery "Staying Within Reach"
//     (recovery-avoider), secondary association (patternIds[0] is avoider).
//   - DRAFT companions named by the Classic manuscript (DEV-only, never
//     published, resolved via the draft registry in development):
//     Brutal "The House With No Door" (brutal-stonewaller-house-with-no-door,
//     slug the-house-with-no-door, stage needs-review) and Recovery "A Door,
//     a Pause, a Way Back" (recovery-stonewaller-door-a-pause-a-way-back,
//     slug a-door-a-pause-a-way-back, stage needs-review). Both slugs, titles,
//     and patternIds (stonewaller) match the ledger; no missing or mismatched
//     destinations at the time of authoring.
// The entry names the draft companions as further reading only; it does not
// duplicate their prose.
//
// Deliberately omitted where the source gives no support (per the source
// file's own "What I left out"): no nervous-system profile, no symptom
// listings, no origin story, no scored checklists, no animal-behavior claims
// about Boulder beyond the fictional-tortoise framing. Tone layers (witty,
// brutal) are left empty: no approved tone copy exists for this pattern, and
// the canonical page renders its honest empty states instead of detouring.
// patternVoice and innerMonologue are omitted — the draft's self-talk lines are
// preserved in the serious profile instead — so the inner-voice panel stays
// honestly absent rather than half-rendered (same precedent as the Avoider
// classic). dayInTheLife is
// omitted: the draft's Recognition scene carries no timed structure and none
// is invented; the scene is preserved in full in the serious profile.
// The full Editorial Source Note is preserved as a comment at the bottom of
// this file for reviewers; it is never rendered.
//
// GENRE NOTE: the canonical stonewaller appears in exactly one handbook
// genre (distance-withdrawal, order 1), so this entry carries no
// genreEntryPoints — there is only one door, and the shared canonical page
// already points every browse path at it. If the pattern ever joins a second
// genre, add entry points following src/data/patterns/strategies/
// self-abandoner.ts.
//
// DEV PREVIEW ONLY. This record is registered in src/data/patterns/index.ts
// behind the DEV gate, so the full draft never enters the production bundle.
// The published canonical seed record (stonewaller) is untouched: still
// published, still resolving to the shared published seed pair. This entry
// links BACK to the canonical record through the DEV-gated exact self-link
// in unifiedPatternSystem.
// ---------------------------------------------------------------------------

export const stonewallerPattern: PatternEntry = {
  id: 'stonewaller',
  name: 'The Stonewaller',
  category: 'sub' as const,
  shortDescription: 'A recurring pattern of blocking or discontinuing reciprocal engagement with a shared concern, leaving discussion or decisions without a workable route forward when some form of participation, clarification, or alternative arrangement is feasible.',
  coreBelief: '"If I say what I think, it will make things worse — so saying nothing is the safest answer."',
  protectiveStrategy: 'Going still when a shared concern arrives; answering with non-answers that sound like answers ("I don\'t know", "whatever works", "we\'ll see"); waiting for the issue to disappear on its own; resuming ordinary life while the matter stays unfinished; feeling relief when the other person gives up.',
  emotionalSignature: [
    'Going still — not blank, but still — the moment a shared question arrives.',
    'Relief when the conversation stops, even though nothing is resolved.',
    'Experiencing a second question as pressure and a third as an attack.',
    'Composure while the other person escalates: calm on the surface, unavailable underneath.',
    'Quiet resentment at being pursued over a matter you never actually entered.',
    'Guilt underneath the relief, and staying silent about that too.',
    'Losing track of what you actually think, after so long not saying it.',
    'Ordinary life feeling easier than the unfinished conversation — and choosing ordinary life.',
  ],
  relationshipPattern: 'The Stonewaller builds a shared life with an unfinished basement: everything ordinary works — the coffee, the dinner, the weekend — while the specific decisions rot quietly below. A witness sees someone present but not reachable, calm on the surface and unavailable underneath. The Stonewaller sees a series of moments with no good words, no energy, or no safe way to make things better. The gap between these two views is where the pattern lives.',
  bodyThemes: 'The source material for this pattern explicitly removes body-symptom claims: no nervous-system profile and no symptom listings are asserted here. A blank face does not tell us whether you are calm, overwhelmed, thinking, distracted, angry, or unwilling. If anything physical comes up while reading — tightness, heaviness, fatigue — those are observations, not evidence of a cause. They do not establish one psychological explanation, they do not explain medical symptoms, and persistent or concerning symptoms deserve appropriate professional attention.',
  commonLinkedSymptoms: [
    'Stopping responses to a shared concern without naming a pause or a refusal',
    '"I don\'t know" used as a full stop while every option stays technically open',
    'Waiting for the issue to disappear instead of returning to it',
    'Discussing everything except the thing that needs deciding',
    'Relief when the other person gives up asking',
    'Composure that functions as an argument nobody can answer',
    'Agreements that were never actually agreements, quietly not followed through',
    'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
  ],
  subPatterns: [
    {
      name: 'The Composed Wall',
      summary: 'Calm, polite, present — possibly making eye contact — while the conversation has stopped without being named as stopped. The composure makes the wall harder to see and harder to address.',
    },
    {
      name: 'The Non-Answerer',
      summary: '"I don\'t know." "Whatever you want." "We\'ll see." "Maybe." "I\'ll think about it." Each can be honest; each can also end the exchange while preserving the option to reject whatever happens next.',
    },
    {
      name: 'The Infinite Pauser',
      summary: '"Not now" meant sincerely — and then never returned to. The pause becomes permanent without ever being declared permanent, and the other person waits for a conversation with no scheduled date.',
    },
    {
      name: 'The Selective Participant',
      summary: 'Available for the film, the weather, the delivery, the weekend — unavailable for the shared expense, the broken agreement, the recurring frustration. The contrast is visible: everything works except what needs deciding.',
    },
  ],
  whereItOftenStarts: [
    'Exchanges where answering honestly once led to escalation, so stillness became the cheaper exit.',
    'Repeated practice: the non-answer arriving before any conscious decision, until it runs ahead of intention.',
    'Environments where conflict, criticism, or interrogation made silence the only available response.',
    'Periods of genuine overwhelm, where the question arrived before there was capacity to process it.',
    'Or none of these: no single explanation covers every silence, and different walls have different builders.',
  ],
  howItProtectsYou: 'The wall often does what it is supposed to do in the moment. It stops the conversation. It prevents the argument. It creates space. It protects against a demand that felt unreasonable or a question that felt intrusive — and sometimes against a reaction that felt dangerous.\n\nThere is a capacity underneath worth naming: the ability to stay calm under pressure instead of escalating. Used honestly, composure is participation with steadiness — answering, declining, clarifying, or negotiating without raising the temperature. The problem is only when the steadiness stops being engagement and starts being the wrapper around a refusal that will not be named.',
  howItHurtsYouNow: 'The short-term benefit is purchased with a long-term cost: the accumulation of unfinished matters and the erosion of the other person\'s trust in your willingness to engage. Your partner stops asking — not because the concern resolved, but because asking became too costly — and starts negotiating with the wall instead of with you. The cost is also internal: you begin to experience shared concerns as threats, the wall becomes the first response rather than the last resort, and you may lose track of what you actually think about the matter because you have spent so long not saying it.',
  seriousProfile: [
    'The house has a door. This is the first thing a visitor notices, because the door has been bricked over. The bricks are neat. The mortar is even. Someone has hung a small decorative wreath on the brickwork. Inside, everything is calm: the coffee is fresh, the conversation is pleasant, and the shared expense that needs dividing has been mentioned once and has not been mentioned again. You are the person who stopped mentioning it — not because you do not care, and not because it is resolved, but because the moment the question arrived, something in you went still. Not blank. Still. There is a difference. Blank is when you have nothing to say. Still is when you have something to say and you have decided, in a fraction of a second, that saying it would cost more than not saying it. So you said, "I don\'t know." Then you said nothing else. Boulder, a fictional tortoise, is available for consultation. His office is inside his shell. There is no reception desk. He has been expecting you.',
    'What to look for: stopping responses to a shared concern without naming a pause or a refusal; "I don\'t know" functioning as a full stop while every option stays technically open; waiting for the issue to disappear instead of returning to it; experiencing follow-up as pressure; composure while the other person is not; relief when the other person gives up; discussing everything except the thing that needs deciding. What a witness might observe: a partner who notices the conversation simply stops — not with an argument, but with a non-answer that sounds like an answer — and learns to phrase questions carefully, approaching sideways. A friend who notices you never have a strong opinion about plans but seem quietly resentful when plans go wrong. A coworker who notices you agreed in the meeting and then did not follow through — not from laziness, but because you never actually agreed. What you might be telling yourself: I don\'t know what to say; they\'re making it a bigger deal than it is; I need time; I\'m not going to fight about this; they should already know how I feel; if I say what I think, it will make things worse. A single pause, refusal, or moment of difficulty does not make someone a Stonewaller. The pattern is repeated, semi-automatic, and relationally costly.',
    'One common loop: you and your partner share a household expense and they raise it on a Tuesday evening — "How do you want to handle this?" You feel something you cannot quite name, and you say, "I don\'t know." They offer a suggestion; you say, "Maybe." They propose a split; you do not object; they say, "Okay, so we\'ll do that"; you say, "Sure." Relief: no argument, no number named. That relief is the first brick. Days later the expense comes due and you have not transferred your share. "I\'ll do it soon," you say, and you do not do it soon. When they ask again you stop responding — not dramatically, just unavailable for that topic while dinner and the weekend remain fully discussable. The wall has been rebuilt, and this time the other person can see it. They start negotiating with it: asking more gently, offering to cover the expense, suggesting a different split, trying to find the version of the question that will not trigger the shutdown. You feel guilty, and also resentful — why can\'t they just let it go — and the resentment makes re-entering harder. The sequence underneath: a shared concern is raised, you stop responding or give a non-answer, the other person pursues or accommodates, the concern remains unresolved, ordinary life resumes while the issue hardens, and the next shared concern begins with less trust and less room.',
    'The loop could be interrupted at several points: answering the first question with a bounded honest response ("I don\'t know the answer, but I can give you one by Thursday"); naming the pause instead of disappearing ("I need to stop for a minute. I\'m not refusing — I just need to think"); being honest about a proposed split ("I can agree to that, but I\'m not sure it\'s fair — can we revisit it in a month?"); owning the missed follow-through ("I didn\'t do it. I think I was avoiding the conversation. Let\'s actually talk about the split"); or returning with a real answer, even an interim one ("I know I\'ve been vague. I\'m going to give you an answer now, even if it\'s not the final one"). Each is harder than the wall, because each requires being specific and seen. The wall is easier in the moment, and it is what makes the next moment harder.',
    'The pattern serves real functions: preventing escalation, managing overwhelm, habit, power, refusal — no single explanation is presumed, and one silence can be several of these at once. The pattern is not a pause with a return plan, not a clear refusal, not privacy, not protective disengagement from an unsafe exchange, and not a capacity limitation honestly communicated. The distinctions matter because the responses differ: punitive withholding requires accountability for the use of power; overwhelmed silence requires support and a different format; a boundary requires respect, not responsiveness.',
    'Variants matter. The composed wall looks like nothing is happening. The non-answer variant ends the exchange while preserving every option. The infinite pause is "not now" without a scheduled return. The selective participant is available for everything except what needs deciding. And the lines blur with neighboring patterns: the Avoider defers or softens topics while stonewalling blocks a shared concern without a workable route forward; the Conflict-Avoidant neutralizes disagreement while the Stonewaller blocks the exchange itself; the Silenced One suppresses expression while the Stonewaller stalls reciprocal engagement; the Withdrawn One reduces participation broadly while stonewalling can be specific to conflict; the Self-Abandoner overrides their own stake while the Stonewaller obstructs the exchange. Lookalikes — a named break with a return, a refusal that is actually stated, an honestly communicated inability to speak, ending contact with someone unsafe — are not the pattern. And sometimes the label is simply wrong: silence in response to an hour of escalating demands is a boundary, not a wall.',
    'A note on limits: not every silence is stonewalling. The pattern requires a shared concern, a feasible alternative, and a repeated obstruction. Where the exchange is unsafe — threats, intimidation, coercion, monitoring, boundary violations, attempts to prevent leaving — no workable route is owed, and the work is protection, not responsiveness. Where stating a position has been punished or options are restricted by threat or control, compliance is survival. Where capacity is genuinely absent, a written response, a different format, or an honest acknowledgment may be what is possible — and a limitation that is never addressed may still harden into a wall. Ask instead: was the exchange safe enough to continue? Did a feasible alternative go unused? Was the concern genuinely shared? What room was actually there to choose?',
    'For the full companion work — separate guide destinations, never inlined here: \'A Door, a Pause, a Way Back\' (the practical recovery roadmap for naming capacity, usable pauses, one actual answer, shared plans, and declining or ending clearly) and \'The House With No Door\' (satire on the absurdity of bricking over a doorway and calling it peace).',
  ],
  wittyProfile: {
    paragraphs: [],
  },
  brutalProfile: [],

  resetProtocol: {
    steps: [
      'Notice the moment before the wall goes up: are you about to answer, or are you about to disappear?',
      'Name what is happening out loud: "I\'m going quiet." "I don\'t have an answer right now." "I need to stop." A named pause is not a wall.',
      'Offer one usable thing: a time, a format, a single question you can answer, a clear refusal, or a decision. The opening does not have to be large. It has to be real.',
      'Use the opening script: "I need to pause. Here is what I can offer: [a written answer / a different time / one question I can answer / a clear refusal]."',
      'Follow through or revise: if you said Thursday, answer Thursday. If you cannot, say so before Thursday passes.',
      'Repair specifically: "I stopped answering and did not make clear whether I would return. That left the decision hanging. I am sorry. I can address this part now."',
      'Let the other person decide: they may not accept the opening, or may decide the available participation is not enough. Recognize it without surrendering your limit.',
      'Respect real limits: where the exchange is unsafe or capacity is genuinely absent, safety and support come before any practice.',
    ],
  },
  boundaryPractice: {
    items: [
      'Pause with a route back: "I need twenty minutes. I will come back and finish this." Then come back. A named return is participation, not disappearance.',
      'A stated refusal is information: "I am not willing to discuss that." The other person may dislike it, but they have received an answer.',
      'One usable thing beats total availability: a duration, a format, a single answered question, or an honest no.',
      'Correction script: "I stopped answering and did not make clear whether I would return. That left the decision hanging. I am sorry." Then address one part now.',
      'Privacy withholds the interior; stonewalling leaves a shared concern with no route. Only the second strands the other person.',
      'Where the exchange is unsafe or refusal brings retaliation, planning for safety comes before practicing participation.',
    ],
  },
  journalPrompts: [
    '"What shared concern did I stop engaging with recently? What did I do instead of answering?"',
    '"What was I trying to avoid — conflict, overwhelm, a decision, a demand, a person?"',
    '"Did I give the other person a workable route forward, or did I leave them with a question that had no address?"',
    '"If I had named a pause, a refusal, or a format, what would I have said?"',
    '"What would I have needed — time, information, support, a different setting — to make participation possible?"',
    '"What did the other person have to decide without accurate information?"',
    '"What would it look like to offer one small opening — a written answer, a specific time, a single question I can answer?"',
  ],
  quizAnswerPhrases: [
    'I stop responding to a shared concern without naming a pause.',
    'I say "I don\'t know" when I mean "I don\'t want to decide this now."',
    'I wait for difficult issues to disappear instead of returning to them.',
    'I can discuss everything except the thing that needs deciding.',
    'I feel relieved when the other person gives up asking.',
    'People tell me conversations with me just stop, without an argument.',
    'I stay calm while the other person gets upset, and my calm ends the discussion.',
    'I agree vaguely and then quietly do not follow through.',
    'I experience ordinary follow-up questions as pressure.',
    'I have never told someone I was pausing — I just go quiet.',
  ],
  patternPairings: [
    { pairedPatternId: 'avoidant-one', pairsWith: 'The Avoidant One', looksLike: 'The Avoidant One keeps closeness itself at a distance — plans unclaimed, disclosures weather-reported, exits manufactured. The Stonewaller blocks a specific shared concern mid-exchange, leaving it without a workable route forward. The two can overlap, and either can come first — distance can end in a wall, and a wall can become distance.\n\nOne person can do both. The question is whether the move keeps closeness away, or stops one exchange from finishing.' },
    { pairedPatternId: 'silenced-one', pairsWith: 'The Silenced One', looksLike: 'The Silenced One suppresses relevant self-expression — minimizing, withholding, retracting what they think or feel. The Stonewaller may also withhold, but the defining move is the stalled reciprocal engagement around a shared concern, not the suppression of self-expression in general. A Silenced One can be quiet while still participating.\n\nOne person can do both. The question is whether the loss happened in what was said, or in whether the exchange can move at all.' },
    { pairedPatternId: 'controller', pairsWith: 'The Controller', looksLike: 'The Controller restricts another person\'s choices or imposes terms. The Stonewaller withholds engagement. Withdrawal becomes controlling when it is used to punish or force compliance — making affection or answers conditional on surrender — but not every silence does that.\n\nOne person can do both. The question is whether the stillness is managing your own overwhelm or managing the other person.' },
  ],
  safetyGuardrail: 'Not every silence is stonewalling. If the exchange is unsafe — threats, intimidation, coercion, monitoring, repeated boundary violations, attempts to prevent you from leaving — you do not owe a workable route forward; the work is protection and support, not responsiveness. If stating a position has been punished or your options are restricted by threat or control, your silence is survival. A clear refusal is information, not a wall. Limited capacity is a limitation, not a character flaw — though a limitation that is never addressed may harden into one. Persistent, severe, or concerning symptoms deserve professional evaluation; immediate danger requires safety-oriented action.',
  color: '#9AA3B2',
  glowColor: 'rgba(154, 163, 178, 0.15)',
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'A shared concern arrives that needs an answer: how to split the expense, whether the agreement still stands, what happens next.' },
    { stage: 'belief', label: 'Core Belief', value: 'Saying what you think will make things worse — so saying nothing is the safest answer.' },
    { stage: 'trigger', label: 'Trigger', value: 'A direct question with a costly honest answer: a number, a preference, an admission that you never actually agreed.' },
    { stage: 'thought', label: 'Automatic Thought', value: '"I don\'t know" keeps every option open. The discomfort of being specific never has to arrive.' },
    { stage: 'behavior', label: 'Behavior', value: 'Non-answers that sound like answers — "maybe", "whatever works", "we\'ll figure it out later" — then unavailability on that one topic while ordinary life continues.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Relief: the conversation stopped, no argument happened, no number was named. The first brick is laid.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'The other person starts negotiating with the wall instead of with you — and the next shared concern begins with less trust and less room.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'When stillness works, the reflex arrives faster — until shared concerns feel like threats and the wall is the first response.' },
  ],
  strengths: [
    'A genuine capacity for composure: staying calm under pressure instead of escalating, which can steady a difficult exchange when it stays engaged.',
    'The ability to notice the exact moment of going still — which is also the exact moment a named pause becomes possible.',
    'Steadiness that, turned toward participation, can deliver hard answers without hardening them: specificity without volatility.',
  ],
  whatItIsNot: [
    'It is not a pause with a return plan: "I need twenty minutes. I will come back and finish this" — and coming back — is participation, not a wall.',
    'It is not a stated refusal: "I am not willing to discuss that" gives the other person an answer, even an unwelcome one.',
    'It is not privacy: declining to share your interior is not the same as leaving a shared concern with no route forward.',
    'It is not protective disengagement: leaving or refusing an unsafe exchange — threats, coercion, monitoring — is safety, and no return promise is owed there.',
    'It is not a capacity limitation honestly communicated: being unable to speak in the moment is a limitation; the question is what becomes possible afterward.',
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The Stonewaller may be experienced by a partner as a series of disappearing acts: the conversation is going, and then it is not. The partner learns to phrase questions carefully, to approach sideways, to prepare for the moment when the wall goes up — and over time may stop asking, not because the concern resolved but because asking became too costly.\n\nWhat the partner should notice: are you asking for a decision, or for reassurance? Have you made a specific request that can be answered? Are you pursuing in a way that makes response harder? Do you accept a pause, or treat it as a delay tactic? What the Stonewaller should notice: what information have you actually made available? Have you answered, declined, named a pause, or explained that a decision is no longer shared — or left every possibility open and then faulted them for asking which applies?' },
    { context: 'friendships', title: 'Friendships', description: 'The Stonewaller may be a friend who is present for the good times and unavailable for the difficult ones — never pushing back, never stating a preference, quietly resentful when overruled in a decision never entered. The friendship can become one-sided, not from the friend\'s selfishness but because what is needed was never shown.\n\nWhat the friend should notice: do you know what your friend actually wants, or only what they have agreed to? Have you noticed they never push back? What the Stonewaller should notice: are you giving your friend the information they need to be a good friend to you? What would "I don\'t want to talk about that right now, but I can talk about it tomorrow" cost, said plainly?' },
    { context: 'family', title: 'Family', description: 'In families, the Stonewaller may play a role — the calm one, the reasonable one, the one who never makes a scene. The silence can be a way of managing family dynamics that has gone on so long it looks like personality, and the family may never notice what is not being said.\n\nWhat the family member should notice: do you know what this person actually wants, or only what they have agreed to? Have you assumed their silence means consent? What the Stonewaller should notice: what are you protecting your family from — or yourself from within it? Would saying what you wanted be safe? Would it be worth it — and if not, what alternative is available?' },
    { context: 'work', title: 'Work', description: 'At work, the Stonewaller may agree in meetings and then quietly not follow through — not from laziness, but because silence was taken for consent and no actual agreement was ever given. The coworker sees reliability in some areas and mysterious unavailability in others.\n\nWhat the coworker should notice: do you know what this person actually wants from their job, or only what they have agreed to? Have you checked their workload instead of assuming silence means fine? What the Stonewaller should notice: are you letting others plan around a version of you that isn\'t accurate? What would "I can\'t take that on right now" sound like — not as refusal, but as information?' },
  ],
  recoveryRoadmap: [
    {
      stage: 1,
      title: 'Notice the Moment',
      goal: 'Catch the stillness before it becomes the whole answer.',
      description: 'When a shared question arrives, notice the instant before the wall goes up. Are you about to answer, or are you about to disappear? Nothing is fixed in this stage; the win is only that the reflex stops firing unanswered, and the impulse becomes visible while there is still time to choose differently.',
      practice: 'Before answering one difficult question today, pause and name which version arrived first — the answer or the disappearance.',
    },
    {
      stage: 2,
      title: 'Name What Is Happening',
      goal: 'Turn disappearance into a stated event.',
      description: '"I\'m going quiet." "I don\'t have an answer right now." "I need to stop." A named pause is not a wall: it tells the other person that the exchange has paused rather than leaving them to discover it. Naming is the smallest possible participation, and it keeps the door marked on the map.',
      practice: 'Say one of the three naming sentences out loud the next time you feel yourself going still — even mid-conversation.',
    },
    {
      stage: 3,
      title: 'Offer One Usable Thing',
      goal: 'Leave the other person with a route, not a wall.',
      description: 'A time, a format, a single question you can answer, a clear refusal, a decision. The opening does not have to be large — it has to be real. "I need to pause. Here is what I can offer" turns stillness from an obstruction into a shaped pause the other person can actually use.',
      practice: 'Attach one usable thing — a time, a format, one answered question — to your next pause before you leave the exchange.',
    },
    {
      stage: 4,
      title: 'Follow Through or Revise',
      goal: 'Make your pauses trustworthy.',
      description: 'If you said Thursday, answer Thursday. If you cannot, say so before Thursday passes. A pause that is kept becomes evidence that stillness can be temporary; a pause that silently expires teaches everyone — including you — that "later" means never.',
      practice: 'Keep one stated return this week exactly as named, or revise it explicitly before it lapses.',
    },
    {
      stage: 5,
      title: 'Repair Specifically',
      goal: 'Name the wall that already went up.',
      description: '"I stopped answering and did not make clear whether I would return. That left the decision hanging. I am sorry. I can address this part now." Specific repair names what the silence did — it does not perform a second disappearance dressed as an apology.',
      practice: 'Repair one past disappearance this week with the specific script, then address one part of the stranded concern.',
    },
    {
      stage: 6,
      title: 'Let the Other Person Decide',
      goal: 'Offer the opening without controlling its reception.',
      description: 'They may not accept your opening. They may decide the available participation is not enough. That is their choice, and recognizing it without surrendering your limit is part of the work. Participation offered honestly is complete even when it is declined.',
      practice: 'After your next honest opening, sit with their response for a day before managing it.',
    },
  ],
  originalQuotes: [
    'I don\'t know.',
    'We can figure it out later.',
    'I\'m fine.',
    'I need to pause. Here is what I can offer.',
    'I stopped answering and did not make clear whether I would return. That left the decision hanging. I am sorry.',
  ],
};

/*
 * ===========================================================================
 * EDITORIAL SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved from the source file. Never rendered.
 * ===========================================================================
 *
 * Material from the editorial package (BodySignal_Stonewaller_Editorial_Package.md):
 *
 * - The canonical definition: "a recurring pattern of blocking or
 *   discontinuing reciprocal engagement with a shared concern, leaving
 *   discussion or decisions without a workable route forward when some form
 *   of participation, clarification, or alternative arrangement is feasible."
 * - The framing as an interactional lens, not a judgment about a quiet
 *   person's motives.
 * - The possible functions: overwhelm, limited communication capacity,
 *   habit, resentment, unwillingness, power, distraction, deliberate
 *   pressure — no single explanation.
 * - The distinction from adjacent patterns: Conflict-Avoidant, Silenced One,
 *   Withdrawn One, Avoider, Punitive withholding, Composure, Protective
 *   disengagement/time-out.
 * - The constraints: safety, consent, feasibility, and the other person's
 *   conduct matter.
 * - The recovery principle: feasible reciprocal engagement, clear pauses,
 *   accessible communication, boundaries, and accountable repair.
 * - The animal: Boulder, a fictional tortoise. No animal care instructions
 *   or species-general behavior as human psychological evidence.
 * - The scenes: the house with no door, the bricked doorway, the non-answer
 *   that sounds like an answer, the relief when the other person gives up,
 *   ordinary life resuming while the issue remains unfinished, the small
 *   opening.
 *
 * Editorial decisions:
 *
 * - Kept the opening scene and the loop incident grounded in a concrete
 *   shared decision (a household expense), as requested.
 * - Distinguished recurring deferral from blocking workable participation on
 *   a shared concern, with room for overlap.
 * - Contrasted the pattern with taking a break, naming a return time, and
 *   following through — using the "pause with a route back" as a lookalike.
 * - Left room for overload, refusal, and exits for safety in the legitimate-
 *   silence section.
 * - Kept possible motives separate from observed behavior throughout.
 * - Kept the longer recovery work in the Recovery guide, not in this
 *   article.
 *
 * Scenes invented (illustrative, not sourced — everyday life, no specific
 * person): the specific household expense incident and Tuesday evening
 * question; the follow-up failure to transfer the money; the relationship
 * lenses for friend, family member, and coworker; the journal questions and
 * the opening practice.
 *
 * Proposed connections that need review: the Avoider comparison (effect on
 * a shared decision, overlapping behavior allowed); the largely invented
 * relationship lenses (responsibility stays with the person stonewalling,
 * while coercion and constraint are acknowledged); the opening practice and
 * journal questions (clinical appropriateness); the legitimate-silence
 * section as an editorial expansion of the source's brief mentions.
 *
 * What was left out: nervous-system profile and body-symptom claims (the
 * package explicitly removes them); universal trauma or childhood
 * explanations (no single explanation applies); scored checklists, fake
 * severity ranges, body symptoms as proof, guaranteed abandonment, claims
 * that threats always pass, "it has always been safe"; statements that
 * people who leave never loved the reader; the two-week shell-retreat
 * timetable and blanket assurances; animal care instructions or
 * species-general behavior as psychology; attachment-style claims (the
 * source does not support them).
 *
 * What was preserved: the house with no door and the bricked doorway; the
 * non-answer that sounds like an answer; the relief when the other person
 * gives up; ordinary life resuming while the issue remains unfinished;
 * Boulder the fictional tortoise as comic administrator of the missing
 * doorway; the small opening without presenting it as guaranteed recovery;
 * the legitimate pause/refusal/privacy/safety distinction; constraints and
 * coercion acknowledged; no identity-shaming; no prescribed breakup or
 * loyalty test.
 *
 * For the full recovery work (separate guide destinations, never inlined):
 *
 * - "A Door, a Pause, a Way Back" (recovery-stonewaller-door-a-pause-a-way-
 *   back) — practical roadmap for naming capacity, usable pauses, one
 *   actual answer, shared plans, declining or ending clearly.
 * - "The House With No Door" (brutal-stonewaller-house-with-no-door) —
 *   satire on the absurdity of bricking over a doorway and calling it
 *   peace.
 *
 * ===========================================================================
 * End of entry.
 * ===========================================================================
 */
