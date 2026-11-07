import type { PatternEntry } from '../../../types/patterns';

// ---------------------------------------------------------------------------
// The Chronic Liar — classic Pattern Dictionary record.
//
// NEEDS EDITORIAL REVIEW. Long-form classic entry derived from the attached
// long-form markdown ("The Chronic Liar — Classic Entry"), following the
// storage and rendering structure of the Classic Martyr record
// (src/data/patterns/strategies/martyr.ts): the full article lives HERE as a
// PatternEntry rendered by PatternDetailPanel, while the short canonical
// description is kept verbatim for cards and search, and the Brutal
// ("The Version You Told Last Time") and Recovery ("Echo's Guide to Having
// Only One Version") handbooks stay separate destinations resolved through
// the canonical record's guide wiring — never inlined into this entry.
//
// Deliberately omitted where the source gives no support (per the source
// file's own "What I left out"): no nervous-system profile, no symptom
// listings, no origin story, no Martyr-style sub-patterns. The four
// liar variants below are the source's own "Variants" section structured as
// sub-pattern summaries — not invented categories. Tone layers (witty,
// brutal) are left empty: no approved tone copy exists for this pattern, and
// the canonical page renders its honest empty states instead of detouring.
// The full Editorial Source Note is preserved as a comment at the bottom of
// this file for reviewers; it is never rendered.
// ---------------------------------------------------------------------------

export const chronicLiarPattern: PatternEntry = {
  id: 'chronic-liar',
  name: 'The Chronic Liar',
  category: 'sub' as const,
  shortDescription: 'A repeated pattern of dishonesty, concealment, fabrication, distortion, or story-management that may become habitual or relationally costly. Different lies can serve different purposes, including avoiding consequences, protecting an image, reducing shame or conflict, gaining advantage, or hiding another behavior.',
  coreBelief: '"If I give the version that works, I can get through this moment without the consequence landing."',
  protectiveStrategy: 'Changing details depending on the audience, denying known events, exaggerating, inventing explanations, maintaining different versions of events, correcting the story only when evidence appears, and rehearsing follow-up versions before they are needed.',
  emotionalSignature: [
    'Relief once the immediate question has passed, even when nothing is resolved.',
    'Exhaustion from keeping multiple versions straight across people and days.',
    'A spike of unease when someone asks for details or compares notes.',
    'Rehearsing explanations in advance, sometimes before knowing why.',
    'A low-grade sense of fog from carrying stories that do not match.',
    'Feeling like a fraud while managing a version that does not match the inside.',
    'Dread of being accurately known, paired with tiredness at not being known.',
    'Wanting the truth to fix things immediately once it is finally told.',
  ],
  relationshipPattern: 'The person tells different audiences the versions most likely to be accepted, postpones uncomfortable conversations with placeholders, and replaces the original issue with a story that looks as though there was no choice. Others then make decisions with information that was never accurate. Over time the other person may feel a low-grade unease — living with words that do not reliably match reality — and begin double-checking, asking follow-up questions, and trusting their own observations over what they are told.',
  bodyThemes: 'Some people notice a tightness in the chest or a spike of unease when asked for details, or rehearsing explanations before a conversation has started. These observations do not establish one psychological cause, do not explain medical symptoms, and body sensations are not lie detectors — neither in the person speaking nor in the person listening.',
  commonLinkedSymptoms: [
    'Telling one person one thing and another person something else about the same event',
    'Correcting the story only after evidence appears',
    'Feeling relief once the immediate question has passed',
    'Keeping track of which version belongs to which person',
    'Rehearsing explanations before they are needed',
    'Using a physical excuse to hide an emotional truth',
    'Lying about low-stakes things without deciding to',
    'Feeling exhausted by the maintenance of the stories',
    'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
  ],
  subPatterns: [
    {
      name: 'The Reflexive Liar',
      summary: 'The question arrives and the answer that comes out is not the true one — it is the one that seems safest, easiest, or most likely to be accepted. The reflex can feel involuntary, a deeply ingrained habit reinforced when a quick excuse once worked.',
    },
    {
      name: 'The Strategic Liar',
      summary: 'Chooses the story that will produce the outcome sought — a favor, forgiveness, admiration, an advantage. This is deliberate rather than reflexive, and it can be harder to change precisely because it has worked.',
    },
    {
      name: 'The Image-Manager',
      summary: 'Exaggerates achievements, minimizes failures, and curates the story to match an ideal version of the self. The distortion lives in the gap between the story and the truth, and the person may experience it as presenting their best self rather than as lying.',
    },
    {
      name: 'The Peace-Keeper',
      summary: 'Says whatever keeps the conversation calm and prevents an argument. Where there is a credible threat, safety takes priority — managing someone else’s emotional state at the cost of honesty is sometimes survival, not strategy.',
    },
  ],
  whereItOftenStarts: [
    'A moment when a quick excuse worked and the cost never arrived, so the mind reached for it again.',
    'Relationships or environments where disappointing someone felt dangerous, and agreement felt like the only exit.',
    'Repeated practice: the false version arriving before any conscious decision, until it runs ahead of intention.',
    'Situations where the truth carried shame, conflict, or a consequence that felt unbearable in the moment.',
    'Or none of these: different lies can have different motives, and there is no single mandatory origin.',
  ],
  howItProtectsYou: 'Lying can reduce immediate shame by keeping something unacceptable from being exposed. It can avoid conflict, preserve a connection, or prevent a consequence that feels unbearable. It can protect an image — the version of the self others get to see — or create a sense of control where control feels scarce. A single sentence can serve several of these at once.\n\nIf attention to how words land is already strong, that same attention can deliver difficult information with care. Tact can carry accurate information someone can act on.',
  howItHurtsYouNow: 'The short-term benefit is purchased with a long-term cost. Beyond the risk of being caught, trust erodes — from others and from the self. Keeping versions consistent becomes its own work, and the original problem gains a sequel. Over time it becomes harder to know what is actually thought, felt, and wanted, because so long has been spent telling people what they seem to want to hear.',
  seriousProfile: [
    'The Chronic Liar pattern is repeated misrepresentation that can erode trust or distort other people’s decisions. It can be deliberate, habitual, or a mix of both.',
    'The pattern comes into focus when repeated misrepresentation becomes part of how a situation is managed — not a one-time avoidance, but a system for controlling what others know.',
    'A single lie can serve several purposes at once: avoiding a consequence, protecting an image, reducing shame, avoiding conflict, gaining an advantage, or hiding another behavior.',
    'The sequence underneath runs: a fact becomes inconvenient, a different version buys relief, that version needs defending, and the next conversation starts with more to hide.',
    'Repeated fabrication can occur without gaslighting. Gaslighting involves a pattern of undermining someone’s confidence in their own perception or memory — a false statement is not automatically that.',
    'A witness may only ever see an inconsistency: two incompatible accounts, an overdue notice for a bill said to be paid. From inside the scene the false version can feel justified by the moment. Over time, though, the other person still has to make decisions with the information they were given.',
    'One common loop: Daniel asks for help moving, and not wanting to go becomes “I think I can make that work,” which becomes an invented work conflict the night before, which becomes relief plus a small sinking feeling — and months later, cancellations Daniel has learned to plan around, for a conflict that never happened. The original issue did not change. It became invisible, even to the person hiding it.',
    'The loop can be interrupted at several points: declining directly at the start, correcting the yes before inventing the excuse, noticing the impulse to make the reason sound better than it was, or repairing afterwards — “Work didn’t come up. I backed out and gave you a false reason. I’m sorry I left you scrambling.” Each is harder than the lie, and each is what keeps the next moment from getting harder.',
  ],
  wittyProfile: {
    paragraphs: [],
  },
  brutalProfile: [],

  resetProtocol: {
    steps: [
      'Pause before answering, giving time to separate what happened from what is wished had happened.',
      'Notice what the false version would buy — and what the other person would have to decide without accurate information.',
      'Use an honest boundary when the truth cannot be shared yet: “That’s private” or “I need a minute.”',
      'Correct the account promptly when it is safe: “I gave you the wrong version. Here’s what happened.”',
      'Name the impact where the false account changed what someone else chose or what options they had.',
      'Let the consequence exist rather than improving the confession into another performance.',
      'Accept that trust is rebuilt through repeated consistency, not through a single confession.',
      'Prioritize safety over disclosure where telling the truth could bring retaliation, violence, coercion, or danger.',
    ],
  },
  boundaryPractice: {
    items: [
      'Boundary: “I don’t want to answer,” “That’s private,” or “I need a minute” — room without invention.',
      'Privacy is declining to share the real story; fabrication is offering a false one instead. Only one of these is lying.',
      'Correction script: “I gave you the wrong version. Here’s what happened.” Then pause.',
      'After a correction, ask: what was I trying to avoid — and what did the other person have to decide without accurate information?',
      'Honesty does not control the outcome; the other person may still be skeptical, ask questions, and need time.',
      'Where disclosure could bring retaliation, violence, coercion, stalking, or danger, safety planning comes before confession.',
      'Withholding details of a traumatic event — “I don’t want to talk about my past” — is privacy, not deception, and must never be treated as a lie to atone for.',
    ],
  },
  journalPrompts: [
    '"What am I usually trying to avoid when I change the story? What am I usually trying to gain?"',
    '"If I told the truth in the moment, what would I be afraid would happen? What is the actual evidence for that fear?"',
    '"Who in my life receives a different version of me? What is that version protecting?"',
    '"What would it feel like to be known — accurately known — by someone? What would I have to risk?"',
    '"When did I first learn that the truth was dangerous? Was it actually dangerous, or did it feel dangerous?"',
    '"What is the smallest truth I could tell today? What would happen if I told it?"',
    '"If I stopped managing my story, who would I be?"',
  ],
  quizAnswerPhrases: [
    'I tell different versions of the same event to different people.',
    'I correct myself only after evidence shows up.',
    'I feel relief once a hard question has passed.',
    'I keep track of what I told to whom.',
    'I rehearse explanations before anyone asks.',
    'I use excuses that sound better than the real reason.',
    'I lie about small things without deciding to.',
    'I feel exhausted by keeping my stories straight.',
    'I worry what would happen if someone compared notes.',
    'I find it hard to say “I don’t want to answer” instead of inventing one.',
  ],
  patternPairings: [
    { pairedPatternId: 'people-pleaser', pairsWith: 'The People-Pleaser', looksLike: 'The People-Pleaser self-edits for approval, harmony, or belonging — softening, agreeing, accommodating. The Chronic Liar adds active fabrication to the situation: inventing a work emergency to escape a plan is deception layered onto accommodation.\n\nOne person can do both. The question is whether the story being managed is edited or invented.' },
    { pairedPatternId: 'martyr', pairsWith: 'The Martyr', looksLike: 'The Martyr over-gives and keeps score, billing silently for sacrifice. The Chronic Liar repeatedly misrepresents information for any of several possible reasons.\n\nBoth hide a cost, but the mechanics differ: one tracks unpaid giving, the other manages versions of events. Where false accounts of who asked or what was agreed appear, the Chronic Liar lens helps examine that behavior.' },
    { pairedPatternId: 'avoidant-one', pairsWith: 'The Avoider', looksLike: 'The Avoider leaves the conversation or changes the subject to escape connection. If a false account is given to end the conversation, both lenses may apply.\n\nDistance alone is not deception. The Chronic Liar pattern comes into focus when repeated misrepresentation — not just exit — becomes the management system.' },
  ],
  safetyGuardrail: 'This is a self-reflection tool, not a diagnosis. Forgetting, misremembering, or holding a different recollection is not lying; changing a story on new information is not deception; saying “I don’t want to talk about that” is privacy, not fabrication. Where disclosure could bring retaliation, violence, coercion, stalking, or danger, silence or concealment may be a safety strategy and safety planning comes before any correction. Shaming someone for not disclosing trauma is not accountability. Persistent, severe, or concerning symptoms deserve professional evaluation; immediate danger requires safety-oriented action.',
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'A person learns that disappointing people is dangerous, and that a managed version passes where the truth might not.' },
    { stage: 'belief', label: 'Core Belief', value: 'If I give the version that works, I can get through this moment without the consequence landing.' },
    { stage: 'trigger', label: 'Trigger', value: 'A request that cannot be refused cleanly, a question with a costly answer, or details that would expose the gap.' },
    { stage: 'thought', label: 'Automatic Thought', value: '“Probably” keeps the exit open. I will revise the story later if I have to.' },
    { stage: 'behavior', label: 'Behavior', value: 'Saying yes while meaning no, reporting what was not done as done, inventing the interview, the emergency, the illness — then rehearsing the follow-up.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Relief: the discomfort of the moment dissolves, the person is liked, the argument never starts.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'The version needs defending; the next conversation starts with more to hide. Trust thins, decisions get made on false information, and exhaustion accumulates.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'When the lie works, the mind reaches for it again — until it arrives before any decision, as reflex.' },
  ],
  strengths: [
    'Attention to how words land — usable for delivering difficult information with care instead of invention.',
    'Tact: the same sensitivity that edits stories can state accurate information kindly.',
    'Capacity to track complexity across people and conversations, redirectable toward keeping one consistent account.',
  ],
  whatItIsNot: [
    'It is not a memory error: genuinely not remembering whether something was said is uncertainty, not deception.',
    'It is not an honest correction: changing an answer on learning more is updating, not lying.',
    'It is not a privacy boundary: declining to share — “I’d rather not get into it” — protects without fabricating.',
    'It is not withholding under threat: where telling the truth could be dangerous, concealment may be safety planning.',
    'It is not automatically gaslighting: a false statement is not the same as a pattern of undermining someone’s perception or memory.',
    'It is not proof of manipulation every time: motive matters, and different lies can serve different functions.',
    'It is not a permanent identity.',
  ],
  dayInTheLife: [
    { timeLabel: '6:45 AM', title: 'Rehearsal', narrative: 'The alarm goes off and revision begins before the day does: last night’s “probably” to a friend’s dinner invitation is already being rebuilt into a follow-up about a work thing, an apology, a promise to make it up. The decision to stay home was made quietly; the exit stays open loudly.' },
    { timeLabel: '9:15 AM', title: 'Work', narrative: 'Asked how a presentation went — it went badly, the client said “concerning” twice — the answer is “pretty well, nothing major.” The distortion is small, professional, and total: the listener now holds a different meeting than the one that happened.' },
    { timeLabel: '12:30 PM', title: 'The placeholder', narrative: 'A partner asks whether the electric bill was paid. It was not. “Yes, all set,” buys an afternoon without the conversation. The lie barely registers as one — a postponement wearing the shape of an answer.' },
    { timeLabel: '3:00 PM', title: 'The invented past', narrative: 'A mother asks about a job interview that never existed, invented weeks ago to end a line of questioning. Follow-up questions arrive — which company, what role — and each answer invents the next. The speaker can hear themselves and wonders who is speaking.' },
    { timeLabel: '7:00 PM', title: 'The physical excuse', narrative: 'The friend texts to confirm Saturday. A familiar tightness in the chest. “Not feeling great — might have to play it by ear” is not exactly false, and that is the point: a physical excuse hides an emotional truth, counting on the difference going unnoticed.' },
    { timeLabel: '11:00 PM', title: 'Inventory', narrative: 'Lying in bed, the day is reviewed: the interview that does not exist, the bill said to be paid, the presentation said to be fine. None dramatic. Together a fog — four stories to keep straight, each bought with a little time, all paid for with exhaustion.' },
  ],
  innerMonologue: [
    'It’s not a big deal.',
    'They don’t need to know.',
    'I’ll tell them later.',
    'This is just how you get through the day.',
    'Everyone does this.',
    'If I told the truth, it would just make things worse.',
    'I’m protecting them.',
    'I’m protecting myself.',
  ],
  patternVoice: [
    'I am the one with a version for every audience.',
    'I am the one who corrects the story only when evidence appears.',
    'I am the one rehearsing the follow-up before anyone asks.',
    'I am the one who feels relief when the question passes.',
    'I am the one keeping track of what I told to whom.',
    'I am the one learning to pause, use a boundary, and correct the account while it is still small.',
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The Chronic Liar may tell a partner what they want to hear rather than what is true — reporting a shared bill as paid when it is overdue, so spending decisions get made on a covered bill that is not covered. The partner may feel a low-grade unease, a sense of living with someone whose words do not reliably match reality, and begin double-checking and trusting their own observations over what they are told.\n\nWhat the partner might consider: what information does a shared decision actually need, and when an account conflicts with something verifiable, how does the person respond to that specific discrepancy? What the Chronic Liar should notice: editing before knowing why, rehearsing explanations, a spike of unease at follow-up questions — and what, exactly, is being avoided.' },
    { context: 'friendships', title: 'Friendships', description: 'A friend may enjoy the company and still start questioning what can be relied on. One friend gets a false reason for a cancellation while another hears what actually happened — and if the two compare notes, the cancellation is only part of what they now have to talk about.\n\nWhat the friend should notice: getting different versions of the same person, wondering whether anything can be trusted, being asked to keep secrets that feel uncomfortable. What the Chronic Liar should notice: managing different versions with different people, tracking who was told what, and whether the maintenance itself has become exhausting.' },
    { context: 'family', title: 'Family', description: 'In families the Chronic Liar may play a role — the successful one, the responsible one, the one who has it together — protected by small exclusions, omissions, and reframings. The family may collude by not asking too many questions, because the story is more comfortable than the truth.\n\nWhat the family member should notice: topics that stay off-limits, questions never answered directly, one person’s image protected at honesty’s expense. What the Chronic Liar should notice: what the family is being protected from — or what, inside the family, the protection is really for — and what would happen if the truth were known.' },
    { context: 'work', title: 'Work', description: 'At work the Chronic Liar may be the person who always has an explanation: the project on track until it is not, the deadline met except for the part that was not, the mistake belonging to someone else even when it did not. Any single moment may pass uncaught, but over time the pattern becomes visible in the record.\n\nWhat the coworker might consider: what the project record actually establishes, and clarifying what is outstanding before anyone makes commitments based on a status. What the Chronic Liar should notice: what is being protected — the job, the reputation, the sense of competence — what honesty would actually cost, and whether that cost is as high as feared.' },
  ],
  recoveryRoadmap: [
    {
      stage: 1,
      title: 'Pause Before Answering',
      goal: 'Create a gap between the question and the version so the truth has somewhere to stand.',
      description: 'The false version often arrives before any decision, fastest where it was rehearsed most. A deliberate pause — a breath, a sip of water, “let me think for a second” — separates what happened from what is wished had happened. Nothing is fixed in this stage; the win is only that the reflex stops firing unanswered, and the smallest true thing becomes sayable.',
      practice: 'Before answering one low-stakes question today, pause for five seconds and notice which version arrived first.',
    },
    {
      stage: 2,
      title: 'Use an Honest Boundary',
      goal: 'Decline to share without inventing, keeping privacy distinct from fabrication.',
      description: 'Not every truth must be told to everyone, and “that’s private” or “I need a minute” holds the space a lie used to fill. This is the third option the pattern never offered: neither confession on demand nor invention under pressure. Practicing it where the stakes are low builds the muscle for where they are high, and nobody is owed a performance of openness.',
      practice: 'Replace one soft excuse this week with a clean boundary: “I’d rather not get into it” — then stop there.',
    },
    {
      stage: 3,
      title: 'Correct the Account Promptly',
      goal: 'Give people the accurate information their decisions depended on, while the repair is still small.',
      description: 'Where it is safe, go back with the script: “I gave you the wrong version. Here’s what happened.” Then pause, and ask the two questions — what was being avoided, and what the other person had to decide without accurate information. If the false account changed someone’s choice, name that impact in the repair instead of improving the confession into another performance.',
      practice: 'Correct one small false account today, including what it may have cost the other person.',
    },
    {
      stage: 4,
      title: 'Let Consistency Rebuild Trust',
      goal: 'Accept that credibility returns through repetition, not through a single confession.',
      description: 'The urge after telling the truth is for it to fix things immediately. It may not: the other person may stay skeptical, ask questions, and need time, and none of that can be demanded away. Trust is rebuilt through repeated consistency — the same accurate version, kept across audiences and days — until keeping one version costs less energy than managing many ever did.',
      practice: 'Keep one account consistent across every audience for a week and notice what the maintenance no longer costs.',
    },
  ],
  originalQuotes: [
    'The original problem now has a sequel, and you’re in charge of continuity.',
    'A fact becomes inconvenient → a different version buys relief → that version needs defending → the next conversation starts with more to hide.',
    'I gave you the wrong version. Here’s what happened.',
    'Truth is not a coupon.',
  ],
  color: '#6FA8A0',
  glowColor: 'rgba(111, 168, 160, 0.15)',
};

/*
 * ===========================================================================
 * EDITORIAL SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved verbatim from the source file. Never rendered.
 * ===========================================================================
 *
 * Material from the canonical Chronic Liar record:
 *
 * - The definition: "a repeated pattern of dishonesty, concealment,
 *   fabrication, distortion, or story-management."
 * - The observed behaviors: changing details depending on the audience,
 *   denying known events, exaggerating, inventing explanations, maintaining
 *   different versions, correcting only when evidence appears.
 * - The possible function: "For some people, dishonesty may reduce immediate
 *   discomfort, protect an image, avoid consequences, preserve connection, or
 *   create a sense of control."
 * - The common contexts: friendship, romantic relationships, family, work,
 *   social image, conflict avoidance.
 * - The related patterns: people-pleaser, martyr, avoider.
 *
 * Material from Echo's Guide to Having Only One Version:
 *
 * - The third option: "I don't want to answer," "That's private," "I need a
 *   minute."
 * - The distinction between privacy and fabrication.
 * - The principle of correcting the lie sooner rather than later.
 * - The warning against improving the confession (making it another
 *   performance).
 * - The acknowledgement that trust is not automatically restored by honesty.
 * - The distinction between understanding the origin of a behavior and
 *   excusing its impact.
 * - The suggestion to "let the consequence exist."
 * - The practical script for repair.
 * - The point that honesty does not control the outcome.
 *
 * Material from The Version You Told Last Time:
 *
 * - The distinction between a lie and an honest mistake, memory error,
 *   privacy, or safety strategy.
 * - The distinction between lying and gaslighting.
 * - The point that not every lie is manipulation.
 * - The point that the motive matters—lies can serve different functions.
 * - The reflection questions: changing stories depending on audience,
 *   exaggerating, lying about low-stakes things, inventing explanations,
 *   panic when versions are compared, difficulty saying "I don't want to
 *   answer" or "I don't remember."
 *
 * Editorial decisions from the review:
 *
 * - Distinguished observable discrepancies from private reactions, removed
 *   hesitation as a cue, and made clear that the behavior may be deliberate
 *   or habitual.
 * - Grounded Daniel’s response in cancellations he experienced and shortened
 *   the practice to a pause, a boundary, and a safe correction.
 * - Added a What to look for box after the opening scene, with observable
 *   markers and varied payoffs.
 * - Added the clean loop: A fact becomes inconvenient → a different version
 *   buys relief → that version needs defending → the next conversation starts
 *   with more to hide.
 * - Sharpened the distinctions between the Chronic Liar and the
 *   People-Pleaser, Martyr, and Avoider.
 * - Added the correction practice: "I gave you the wrong version. Here's
 *   what happened." with the two follow-up questions.
 * - Added one dry line: "The original problem now has a sequel, and you're
 *   in charge of continuity."
 * - Left out symptom links and a standard nervous-system profile—no specific
 *   support in the source material.
 * - Clarified "probably" in the opening scene to make clear the person had
 *   already decided not to attend.
 * - Replaced "you're avoidant" with the observable move: "you're using a
 *   physical excuse to hide an emotional truth."
 * - Removed the generalization "You can survive them" from the consequences
 *   section.
 *
 * Scenes I invented:
 *
 * - The 6:47 AM shower rehearsal.
 * - The client presentation that went badly.
 * - The electric bill.
 * - The fictional job interview.
 * - The dinner party with Maya.
 * - The friend Daniel and the moving help.
 * - The coworker who asks follow-up questions.
 *
 * These scenes are illustrative, not sourced. They are meant to show the
 * pattern in everyday life, not to describe any specific person.
 *
 * Proposed connections that need review:
 *
 * - The distinction between the Chronic Liar pattern and the people-pleaser
 *   pattern: both involve self-editing for approval, but the Chronic Liar
 *   involves active fabrication, not just strategic self-presentation. This
 *   distinction is noted in the canonical record and should be reviewed for
 *   clarity.
 * - The distinction between the Chronic Liar pattern and the martyr pattern:
 *   the martyr over-gives and keeps score; the Chronic Liar repeatedly
 *   misrepresents information for any of several possible reasons. Both
 *   involve hidden costs, but the mechanics are different. This distinction
 *   is noted in the canonical record and should be reviewed for clarity.
 * - The tact example is an editorial suggestion. It does not attribute social
 *   intelligence to everyone who uses this pattern.
 * - The relationship lenses are largely invented, though they are informed by
 *   the source material's emphasis on different contexts (friendship,
 *   romantic relationships, family, work). They should be reviewed for
 *   accuracy and for adherence to the principle of keeping responsibility
 *   with the person doing the deception.
 *
 * What I left out:
 *
 * - The nervous-system profile from the Classic Martyr entry—the source
 *   material for the Chronic Liar does not include nervous-system mappings,
 *   and I did not invent them.
 * - Specific symptom listings—the Chronic Liar record does not include a list
 *   of common physical symptoms, and I did not invent them.
 * - Origin stories—the sources say that different lies have different motives
 *   and that there is no universal origin story. I have not asserted one.
 * - The sub-patterns from the Classic Martyr entry—the Chronic Liar record
 *   does not include sub-patterns, and I did not invent them.
 *
 * --- End of entry.
 * ===========================================================================
 */
