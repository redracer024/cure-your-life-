import type { PatternEntry } from '../../../types/patterns';

// ---------------------------------------------------------------------------
// The Self-Abandoner — classic Pattern Dictionary record.
//
// NEEDS EDITORIAL REVIEW. Long-form classic entry derived from the attached
// long-form markdown ("The Self-Abandoner — Classic Entry"), following the
// storage and rendering structure of the Classic Chronic Liar record
// (src/data/patterns/strategies/chronic-liar.ts): the full article lives HERE
// as a PatternEntry rendered by PatternDetailPanel, while the short canonical
// description is kept verbatim for cards and search, and the existing
// published Brutal and Recovery guides stay separate destinations resolved
// through the canonical record's guide wiring — never inlined into this
// entry. One shared article serves the Caretaking / Approval, Shame /
// Performance, and Identity / Visibility genres through the genreEntryPoints
// cards below; the genres keep their own views and the guides keep their own
// destinations. The wired guides are the existing published seed pair —
// Brutal "How to Disappear Politely" and Recovery "Coming Back to Yourself"
// — resolved through the canonical record's guide wiring, shared unchanged
// across all three genres; the draft's own handbook titles stay out of the
// entry.
//
// Deliberately omitted where the source gives no support (per the source
// file's own "What I left out"): no nervous-system profile, no symptom
// listings, no origin story, no sub-pattern system beyond the source's own
// three variants. Tone layers (witty, brutal) are left empty: no approved
// tone copy exists for this pattern, and the canonical page renders its
// honest empty states instead of detouring. patternVoice is omitted — the
// draft's self-talk lines are preserved in the serious profile instead — so
// the inner-voice panel stays honestly absent rather than half-rendered.
// The full Editorial Source Note is preserved as a comment at the bottom of
// this file for reviewers; it is never rendered.
//
// DEV PREVIEW ONLY. This record is registered in src/data/patterns/index.ts
// behind the DEV gate, so the full draft never enters the production bundle.
// The published canonical seed record (self-abandoner) is untouched: still
// published, still pointing at the published seed handbook pair.
// ---------------------------------------------------------------------------

export const selfAbandonerPattern: PatternEntry = {
  id: 'self-abandoner',
  name: 'The Self-Abandoner',
  category: 'sub' as const,
  shortDescription: 'A recurring pattern of discounting or overriding one\'s own relevant needs, preferences, values, or judgment in decisions and relationships, often representing unwanted arrangements as acceptable and neglecting feasible self-directed action.',
  coreBelief: '"If I say what I want, it\'ll just create conflict."',
  protectiveStrategy: 'Answering "whatever you want" before checking what you actually want; monitoring the room and adjusting the answer to cause the least trouble; presenting an easy, low-maintenance version of yourself; swallowing your own difficult day to make room for someone else\'s; saying yes while meaning no, then preparing a softer story for later.',
  emotionalSignature: [
    'Exhaustion at the end of a day of small agreements — tired out of proportion to what happened.',
    'Relief when the uncomfortable moment passes, even though nothing is resolved.',
    'A small, sinking feeling after the agreeable yes — the knowledge that it wasn\'t true.',
    'Resentment that puzzles the other person, because you told them you were fine.',
    'Feeling unseen despite being present — participating but not choosing.',
    'A familiar ache of something missing, like the paintbrushes still in the cupboard.',
    'Dread of the plan you agreed to, starting days before it happens.',
    'Saying "I\'m fine" in a tone that suggests you\'re not — and hoping nobody asks twice.',
  ],
  relationshipPattern: 'The Self-Abandoner builds a shared life that reflects the other person\'s preferences almost entirely — the furniture, the schedule, the holidays, the hobbies. The other person may experience them as easygoing, flexible, low-maintenance, and never realize the ease is purchased with a hidden cost. A witness sees someone who is present but not quite there. The Self-Abandoner sees a series of small, reasonable decisions, each justified by not wanting to burden anyone. The gap between these two views is where the pattern lives.',
  bodyThemes: 'The source material for this pattern does not include specific body observations, so none are asserted here. If anything physical comes up while reading — tiredness, heaviness, a sense of going flat — those are observations, not evidence of a cause. They do not establish one psychological explanation, they do not explain medical symptoms, and persistent or concerning symptoms deserve appropriate professional attention.',
  commonLinkedSymptoms: [
    '"Whatever you want" as the default answer, even when a preference exists',
    'Describing your own needs as optional — "I don\'t need much"',
    'Saying yes and meaning no, then feeling resentful later',
    'Listening to others\' difficult days while never mentioning your own',
    'A life that looks like other people\'s preferences: their music, their hobbies, their holidays',
    'Agreeing to plans and then feeling tired or distant when they happen',
    'Losing track of what you actually want until someone asks and you genuinely don\'t know',
    'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
  ],
  subPatterns: [
    {
      name: 'The Peace-Keeper',
      summary: 'Self-override primarily to avoid conflict: saying what keeps the conversation calm, managing someone else\'s emotional state at the cost of honest participation. The person may experience themselves as kind and flexible rather than as abandoning themselves.',
    },
    {
      name: 'The Approval-Seeker',
      summary: 'Self-override primarily to obtain or preserve approval: organizing behavior around what makes them liked, admired, or accepted. The approval may be real, but it is purchased with the suppression of the self that needed it.',
    },
    {
      name: 'The Habit',
      summary: 'Self-override as reflex: the question arrives and the answer that comes out is not the true one but the safest-sounding one, so fast it can feel involuntary — noticed only after the words have left the mouth.',
    },
  ],
  whereItOftenStarts: [
    'Settings where stating a preference was treated as creating a problem, and agreement was the fastest way to keep things calm.',
    'Repeated practice: the agreeable answer arriving before any conscious decision, until it runs ahead of intention.',
    'Present-day roles that reward being easy and low-maintenance — the reliable one who absorbs extra work without comment.',
    'Situations where honesty carried shame or conflict that felt unbearable in the moment, so the yes bought relief.',
    'Or none of these: different overrides can have different motives, and there is no single mandatory origin.',
  ],
  howItProtectsYou: 'The self-override often does what it is supposed to do in the moment. It maintains peace — preventing an argument, avoiding disappointment, keeping the atmosphere calm. It preserves connection — saying yes keeps the relationship intact, even if the yes is not fully true. Sometimes it is habit, a reflex built over years. Sometimes it obtains approval: being easy and low-maintenance is a way of being liked. And sometimes it is a chosen sacrifice — a deliberate decision to prioritize someone else\'s need, made with full awareness of the cost.\n\nIf you are already good at noticing what others need, practice including your own needs in the same decision. You can care about someone else\'s weekend and still say you would rather skip the hike.',
  howItHurtsYouNow: 'The short-term benefit is purchased with a long-term cost. Beyond the accumulation of unwanted plans and unexpressed needs, the deeper cost is the erosion of your own sense of what you want. You begin to lose track of your preferences, your values, your judgment, because you have spent so long setting them aside. You may start to feel like a guest in your own life — present but not participating. And the people around you learn that your yes is not reliable — not because you deceive them, but because you are not telling the truth about what you want — so they stop asking and start planning without you.',
  seriousProfile: [
    'The Self-Abandoner pattern is a recurring pattern of discounting or overriding one\'s own relevant needs, preferences, values, or judgment in decisions and relationships — often representing unwanted arrangements as acceptable and neglecting feasible self-directed action. A single compromise does not make someone a Self-Abandoner. The pattern is repeated, semi-automatic, and relationally costly.',
    'What to look for: "whatever you want" as the default answer, not from genuine indifference but because stating a preference feels like creating a problem. Needs described as optional, even to yourself — "I don\'t need much" said as a virtue. Adapting to others\' preferences until your own disappear from the conversation. Saying yes when you mean no, then feeling resentful in a way that puzzles the other person. Never mentioning your own difficult days. Feeling unseen despite being present. A life — furniture, schedule, hobbies, holidays — that looks like other people\'s preferences.',
    'What a witness might observe: you never seem to have a strong opinion; you agree to plans and then seem tired or distant when they happen; you ask what everyone else wants and go quiet when the question circles back. A partner might notice the "I\'m fine" that sounds otherwise, and learn not to ask twice. What you might be telling yourself: it\'s not a big deal; I don\'t need much; they had a harder day; I\'ll rest tomorrow; I don\'t want to make it a thing; if I say what I want it\'ll just create conflict; I can handle it; other people have it worse; I\'m fine; stop being selfish.',
    'One common loop: your partner suggests a long hike you have no interest in, and "that sounds great" leaves your mouth because no sounds like a problem. They are pleased; you feel warmth at being easy. Two days later you dread Saturday, and the yes quietly becomes a maybe. Friday night: "I\'m not feeling great — I might need to sit this one out." Relief, plus a small sinking feeling — the day off you didn\'t plan, with a partner who thinks you\'re ill. Weeks later you say yes again and go, miserable the whole day. Months later your partner has learned to read your "fine" as a no and started making plans without you. The original issue — you didn\'t want the hike — never changed. It just became invisible, even to you.',
    'The loop could be interrupted at several points: naming the preference at the start ("I don\'t want a long hike, but I\'d love to spend the day together — could we do something else?"); correcting the yes before inventing the excuse ("I know I said yes, but I need to be honest"); noticing the impulse to make the reason sound better than it is; or repairing afterwards. Each is harder than the lie in the moment, and each is what keeps the next moment from getting harder.',
    'The pattern serves real functions: maintaining peace, preserving connection, habit, obtaining approval — and sometimes a genuine chosen sacrifice, made with full awareness of the cost, the purpose, and the limits. It is not the same as sharing interests, being private about a preference, or acting within genuinely limited options. The question is always whether your own experience was considered — and what room you actually had to choose.',
    'Variants matter. The peace-keeper overrides to keep things calm. The approval-seeker overrides to stay liked. The habit overrides before deciding. And the lines blur with neighboring patterns: the Approval Seeker organizes around favorable judgment while the Self-Abandoner drops their own stake in the decision; the Martyr\'s unspoken sacrifice can become an expected debt while self-override stays silent; the Boundary-Less One, the Silenced One, the Conflict Avoidant, and the Withdrawn One each share some surface with this pattern but move differently underneath.',
    'A note on limits: illness, disability, poverty, dependent care, immigration status, or another person\'s control can genuinely restrict what is feasible. If stating a preference has been punished, compliance is survival, not self-abandonment — and the work is about safety and support, not asserting yourself more clearly. Ask what room you actually had to choose, where you had room and used it, and what the smallest feasible action that includes you would be.',
  ],
  wittyProfile: {
    paragraphs: [],
  },
  brutalProfile: [],

  resetProtocol: {
    steps: [
      'Notice the impulse: when a question arrives, catch the moment before you answer — are you about to say what you want, or what keeps the peace?',
      'Find the preference, even privately: if you don\'t know what you want, start small — music, food, one hour — and notice what you enjoyed.',
      'Use the third option instead of yes-or-no: "I need a minute." "I\'m not sure yet." "Let me think about it."',
      'Tell the smaller truth first: "I\'d rather stay home." "I prefer this." Practice being ordinary.',
      'Correct it sooner: "I gave you the wrong impression. Here\'s what I actually want." A preference stated five minutes late beats one never stated.',
      'Ask the two questions: what was I trying to avoid — and what did the other person have to decide without accurate information?',
      'Name the impact where your override changed what someone else chose, as part of the repair rather than a second performance.',
      'Let the consequence exist, and respect real limits: disappointment is not danger — but where disagreement is punished or choices are restricted by threat or control, safety and support come before any correction.',
    ],
  },
  boundaryPractice: {
    items: [
      'Boundary: "I need a minute," "I\'m not sure yet," or "Let me think about it" — room without a yes you don\'t mean.',
      'If you stopped saying "whatever you want" — what would you say instead? Answer it privately first.',
      'Correction script: "I gave you the wrong impression. Here\'s what I actually want." Then pause.',
      'Smaller truth, low stakes: state one ordinary preference today and let it stand without dressing it up.',
      'A stated preference is information, not a demand — and the other person\'s disappointment is something to tolerate, not something you caused.',
      'Where stating a preference could bring retaliation or danger, planning for safety comes before practicing honesty.',
    ],
  },
  journalPrompts: [
    '"What did I want in a recent decision, and did I say so? What happened?"',
    '"What am I currently giving or agreeing to that I did not choose — or that I chose without including myself?"',
    '"If I said what I actually wanted, what would I be afraid would happen? What is the evidence for that fear?"',
    '"When did I first learn that my preferences were a burden? Was that lesson accurate then? Is it accurate now?"',
    '"What would it feel like to be in a decision — not just present for it, but actually in it?"',
    '"What is one thing I stopped doing because someone else didn\'t value it? Do I miss it?"',
    '"If I stopped saying \'whatever you want\' — what would I say instead?"',
  ],
  quizAnswerPhrases: [
    'I answer "whatever you want" even when I have a preference.',
    'I describe my needs as optional, even to myself.',
    'I adapt to others until my own preferences disappear.',
    'I say yes when I mean no, then feel resentful.',
    'I listen to hard days but never mention my own.',
    'I feel unseen even when I am right there participating.',
    'My schedule and habits look like someone else\'s choices.',
    'I agree to plans and dread them before they happen.',
    'I prepare softer excuses instead of correcting the yes.',
    'I can\'t answer when someone asks what I actually want.',
  ],
  patternPairings: [
    { pairedPatternId: 'people-pleaser', pairsWith: 'The People-Pleaser', looksLike: 'The People-Pleaser self-modifies for harmony, belonging, or approval — softening, agreeing, accommodating. The Self-Abandoner drops their own side of the decision entirely. You can do both at once, but the defining move here is the exclusion of your own stake, not the pursuit of approval itself.\n\nOne person can do both. The question is whether your preference was edited for the moment or left out of the decision.' },
    { pairedPatternId: 'martyr', pairsWith: 'The Martyr', looksLike: 'The Martyr over-gives and keeps a ledger, billing silently for sacrifice. The Self-Abandoner leaves their own preference out without sending an invoice. Resentment can show up in either — the distinction is what happens next: an unspoken sacrifice that becomes an expected debt, or a self-override that stays silent.\n\nOne person can do both. The question is whether repayment is expected or the preference simply vanished.' },
    { pairedPatternId: 'silenced-one', pairsWith: 'The Silenced One', looksLike: 'The Silenced One suppresses relevant self-expression. The Self-Abandoner may also go quiet, but the defining move is in the decision — the exclusion of your own needs, preferences, or judgment — not just the silence.\n\nOne person can do both. The question is whether the loss happened in what was said or in what was decided.' },
  ],
  safetyGuardrail: 'Not every constrained choice is self-abandonment. If stating a preference has been punished, if disagreement is met with retaliation, if options are restricted by threat or control — compliance is survival, and the work is about safety, support, and practical steps, not about including yourself in the decision more clearly. Poverty, illness, disability, and dependent care also genuinely limit what is feasible; those constraints are not personal failures. If you are the person receiving the self-override, you can make room and pay attention, but you cannot force someone to tell the truth about what they want — and taking responsibility for their pattern is its own over-functioning. Persistent, severe, or concerning symptoms deserve professional evaluation; immediate danger requires safety-oriented action.',
  color: '#D9A441',
  glowColor: 'rgba(217, 164, 65, 0.15)',
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'A preference becomes inconvenient: the hike is suggested, the report lands on your desk, the holidays come up — and saying what you want feels like creating a problem.' },
    { stage: 'belief', label: 'Core Belief', value: 'If I say what I want, it will just create conflict — so the agreeable answer is the safe one.' },
    { stage: 'trigger', label: 'Trigger', value: 'A direct question with a costly honest answer: what do you want, can you take this on, where should we go.' },
    { stage: 'thought', label: 'Automatic Thought', value: '"Whatever you want" keeps the exit open. The discomfort of refusing never has to arrive.' },
    { stage: 'behavior', label: 'Behavior', value: 'Saying yes while meaning no — the hike, the report, the holidays — then preparing a softer story when the dread arrives.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Relief: the conversation stays calm, they are pleased, nobody is disappointed yet.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'The yes needs defending; resentment builds quietly; the next decision starts with even less of you in it — until others plan around a version of you that isn\'t accurate.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'When the override works, the reflex arrives faster — until the answer leaves your mouth before the preference is even found.' },
  ],
  strengths: [
    'Attention to what others need — usable for including your own needs in the same decision instead of leaving them out.',
    'Capacity to care about someone else\'s weekend and still say you would rather skip the hike: consideration and honesty in the same sentence.',
    'Willingness to correct the record — "I gave you the wrong impression" — which is how trust is rebuilt, with others and with yourself.',
  ],
  whatItIsNot: [
    'It is not a chosen sacrifice: a costly choice made with full awareness of the cost, the purpose, and the limits — and reviewable later — is a deliberate decision, not self-abandonment.',
    'It is not sharing interests: learning to love someone else\'s hobby or compromising after new information is not self-erasure. The question is whether your own experience was considered.',
    'It is not a privacy boundary: "I\'d rather not say" withholds without overriding. Privacy is not the same as self-abandonment.',
    'It is not acting within limited options: illness, disability, poverty, dependent care, or coercion can restrict what is feasible. Consider what room you actually had to choose.',
  ],
  dayInTheLife: [
    { timeLabel: '8:00 AM', title: 'The weekend question', narrative: 'Your partner asks what you would like to do this weekend. There is a hike they have been wanting to try — a long one, eight miles, a ridge with a view. You hate hiking. You have known this about yourself for years. What you say is: "That sounds great."' },
    { timeLabel: '10:30 AM', title: 'The report', narrative: 'A coworker asks if you can take on the quarterly report. It is not your job. It is not even adjacent to your job. You have a full plate already. You say: "Yeah, I can make that work." You will do it. You will not mention the cost.' },
    { timeLabel: '1:00 PM', title: 'The holiday call', narrative: 'Your mother calls to discuss the holidays. She has opinions about where you should go, when you should arrive, and whose house you should visit first. You listen. You agree. You do not mention that you had been hoping for a quiet holiday at home this year — just one, just this once.' },
    { timeLabel: '4:00 PM', title: 'The hard day, swallowed', narrative: 'Your partner comes home from a difficult day and needs to talk. You listen. You make tea. You had a difficult day too — a hard conversation with your manager, a project falling behind, a headache since morning. You do not mention any of this. Their day takes up the space. Yours goes into a waiting room where appointments are never issued.' },
    { timeLabel: '7:00 PM', title: 'The photo', narrative: 'Scrolling your phone, you see a photo from a friend\'s art class. You used to paint. You were good at it. You cannot remember the last time you picked up a brush. You feel a small, familiar ache — the sense of something missing. You close the app. You don\'t mention it to anyone.' },
    { timeLabel: '11:00 PM', title: 'Inventory', narrative: 'Lying in bed, you review the day. You agreed to a hike you don\'t want to take. You accepted a project you have no time for. You consented to holiday plans you didn\'t want. You swallowed your own hard day to make room for someone else\'s. Each time, you had something you wanted to say. Each time, you left it out.' },
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The Self-Abandoner may build a shared life that reflects their partner\'s preferences almost entirely. The partner may experience them as easygoing, flexible, low-maintenance — and never realize the ease is purchased with a hidden cost.\n\nWhat the partner should notice: do you know what your partner actually wants — not what they have agreed to, but what they would choose? Have you made room for the answer? What the Self-Abandoner should notice: are you letting them plan around a version of you that isn\'t accurate? What would happen if you said what you actually wanted — not as a demand, but as information?' },
    { context: 'friendships', title: 'Friendships', description: 'The Self-Abandoner is often a wonderful friend — attentive, generous, always available. But over time the friendship can become one-sided, not because the friend is selfish, but because the Self-Abandoner has never let them see what they need.\n\nWhat the friend should notice: do you only know what they have agreed to? Have you noticed they never ask for anything? What the Self-Abandoner should notice: are you giving your friend the information they need to be a good friend to you? What would it feel like to ask for something without dressing it up as a favor?' },
    { context: 'family', title: 'Family', description: 'In families, the Self-Abandoner may play a role — the easy one, the low-maintenance one, the one who doesn\'t cause trouble. The self-override can be a way of managing family dynamics that has gone on so long it looks like personality.\n\nWhat the family member should notice: do you know what this person actually wants, or only what they have agreed to? Have you assumed their silence means consent? What the Self-Abandoner should notice: what are you protecting your family from — or protecting yourself from within your family? Would it be safe to say what you wanted?' },
    { context: 'work', title: 'Work', description: 'At work, the Self-Abandoner may be the reliable one — taking on tasks nobody asked them to take, never saying no, absorbing extra work without comment. They may be praised as a team player while being overlooked for advancement, too valuable where they are and never having advocated for themselves.\n\nWhat the coworker should notice: do you know what this person actually wants from their job, or only what they have agreed to? What the Self-Abandoner should notice: are you letting others plan around a version of you that isn\'t sustainable? What would "I can\'t take that on right now" sound like — not as refusal, but as information?' },
  ],
  recoveryRoadmap: [
    {
      stage: 1,
      title: 'Notice the Impulse',
      goal: 'Catch the override before the answer leaves your mouth.',
      description: 'When a question arrives, notice the moment before you answer. Are you about to say what you want, or what keeps the peace? Nothing is fixed in this stage; the win is only that the reflex stops firing unanswered, and the impulse becomes visible while there is still time to choose differently.',
      practice: 'Before answering one low-stakes question today, pause and name which version arrived first.',
    },
    {
      stage: 2,
      title: 'Find the Preference',
      goal: 'Recover the ability to know what you want, starting where nothing is at stake.',
      description: 'If you don\'t know what you want, you are not broken — the signal has just gone unused. Start where the cost of choosing is near zero: music, food, how to spend an hour. Notice what you enjoyed, disliked, or felt neutral about. Small, repeated acts of noticing rebuild the channel that years of overriding wore thin.',
      practice: 'Choose one small thing today — a meal, a song, a ten-minute walk — and notice your actual response to it.',
    },
    {
      stage: 3,
      title: 'Use the Third Option',
      goal: 'Stop forcing every question into yes-or-no.',
      description: 'You don\'t have to answer immediately. "I need a minute." "I\'m not sure yet." "Let me think about it." The third option buys the space the reflex used to fill with agreement. It is not a refusal and not a promise — it is room, and room is where a real answer can form instead of the fastest one.',
      practice: 'Replace one instant yes this week with "let me think about it" — then actually think about it.',
    },
    {
      stage: 4,
      title: 'Tell the Smaller Truth',
      goal: 'Say one ordinary preference out loud and let it stand.',
      description: 'Start where the stakes are low: "I\'d rather stay home." "I prefer this." "I don\'t enjoy that." The point is not the content but the repetition — being ordinary, out loud, without apology or decoration. Each small truth makes the next one cheaper, and teaches the people around you that you are someone with preferences.',
      practice: 'State one low-stakes preference today without softening it, explaining it, or taking it back.',
    },
    {
      stage: 5,
      title: 'Correct It Sooner',
      goal: 'Shorten the distance between the override and the correction.',
      description: 'You will still self-abandon sometimes. The goal is not perfection but a shrinking gap: a preference stated five minutes late is better than one never stated at all. "I gave you the wrong impression. Here\'s what I actually want." Then ask the two questions — what was I trying to avoid, and what did they have to decide without accurate information?',
      practice: 'Correct one recent override this week, however small, using the correction script.',
    },
    {
      stage: 6,
      title: 'Let the Consequence Exist',
      goal: 'Tolerate disappointment instead of pre-paying for it with yourself.',
      description: 'The truth has consequences. Someone may be disappointed. Someone may be surprised. The override only postpones those consequences — and usually makes them worse, because the eventual correction arrives with interest. Letting the consequence exist means trusting that a reasonable person can survive your preference, and that you can survive their reaction.',
      practice: 'After one honest answer, sit with any discomfort for ten minutes instead of repairing it with a concession.',
    },
    {
      stage: 7,
      title: 'Rebuild With Boring Consistency',
      goal: 'Become someone whose yes can be relied on — including by you.',
      description: 'Do what you said you would do. Answer the same question the same way tomorrow. Show up. None of this is dramatic, and that is the point: trust — from others and from yourself — is built through repeated consistency, not through a single confession. The people in your life may need time to adjust to a version of you that asks for things. Let them.',
      practice: 'Keep one stated preference consistent across the whole week and notice what the maintenance no longer costs.',
    },
  ],
  originalQuotes: [
    'Whatever you want.',
    'I\'m fine.',
    'I don\'t need much.',
    'I gave you the wrong impression. Here\'s what I actually want.',
  ],
  genreEntryPoints: [
    {
      genreId: 'caretaking-approval',
      genreNumber: 2,
      genreTitle: 'Caretaking & Approval',
      heading: '2 · Caretaking & Approval',
      body: 'Everyone else makes it into the plan. The report gets taken on, the partner\'s hard day gets the whole evening, and your own workload and difficult day never enter the conversation. Start with the Relationship Lenses below — and What It Protects and What It Costs in the Overview.',
      targetSection: 'relationships',
    },
    {
      genreId: 'shame-performance',
      genreNumber: 5,
      genreTitle: 'Shame & Performance',
      heading: '5 · Shame & Performance',
      body: 'Having a preference feels like being difficult, so the self-override becomes active work: monitoring the room, adjusting the answer, performing the version of you that causes the least trouble. Start with The Loop in Life & Inner Experience — and the correction practice in the Recovery Roadmap.',
      targetSection: 'recovery',
    },
    {
      genreId: 'identity-visibility',
      genreNumber: 8,
      genreTitle: 'Identity & Visibility',
      heading: '8 · Identity & Visibility',
      body: 'You have stopped asking yourself what you want. The harder question is whether you miss painting or miss having something you chose. Start with Variants and Lookalikes — and the journal prompts in Reflection and Practice.',
      targetSection: 'subpatterns',
    },
  ],
};

/*
 * ===========================================================================
 * EDITORIAL SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved verbatim from the source file. Never rendered.
 * ===========================================================================
 *
 * Material from the editorial package (BodySignal_Self_Abandoner_Editorial_Package.md):
 *
 * - The canonical definition: "a recurring pattern of discounting or
 *   overriding one's own relevant needs, preferences, values, or judgment in
 *   decisions and relationships, often representing unwanted arrangements as
 *   acceptable and neglecting feasible self-directed action."
 * - The possible functions: maintaining peace, preserving connection, habit,
 *   obtaining approval. No function or origin is presumed.
 * - The distinction from adjacent patterns: Approval Seeker, Boundary-Less
 *   One, Silenced One, Conflict Avoidant, Withdrawn One, Chosen sacrifice,
 *   Coerced accommodation.
 * - The constraints: illness, disability, poverty, dependent care, coercion,
 *   practical obligations may constrain what is possible.
 * - The safety note: the reader is not responsible for another person's
 *   mistreatment; safety is not guaranteed because someone says they love
 *   them.
 * - The recovery principle: self-directed action as well as communication; it
 *   does not require every need to be met by a partner.
 * - The animal: Abandon, the fictional hermit crab. The old-shell/new-shell
 *   image remains, but neither animal's behavior proves fear, self-worth,
 *   growth rejection, or a human relationship decision.
 * - The scenes: the house with someone else's furniture, "whatever you
 *   want," the forgotten Sunday, the low-maintenance performance, the
 *   disappearing hobbies, the one-sided relocation discussion, the withheld
 *   bad day, the private resentment, the shell that no longer fits, the
 *   holiday itinerary, the sand that is "fine."
 * - The correction practice: "I gave you the wrong version. Here's what
 *   happened." with the two follow-up questions.
 *
 * Editorial decisions from the review:
 *
 * - Added Where this shows up after What to look for, with the three
 *   genre-card headings: 2 · Caretaking & Approval, 5 · Shame & Performance,
 *   8 · Identity & Visibility. Each is a potential destination for a genre
 *   card on the same article.
 * - Fixed the contradiction around coercion. Moved constrained-choice
 *   material out of Variants and Lookalikes and into a clear section called
 *   When your options are limited. The key question is "What room did you
 *   actually have to choose?"
 * - Made the attunement language conditional and revised the opening and
 *   Relationship Lenses to distinguish preference, constraint, and coercion.
 * - Kept the Martyr distinction concrete: the Self-Abandoner leaves their
 *   own preference out; the Martyr can turn an unspoken sacrifice into a
 *   debt. Resentment can show up in either.
 * - Kept the house opening, the relocation loop, and the correction practice.
 *
 * Scenes I invented:
 *
 * - The 8:00 AM hike question.
 * - The 10:30 AM quarterly report request.
 * - The 1:00 PM holiday phone call with the mother.
 * - The 4:00 PM partner's difficult day.
 * - The 7:00 PM art class photo.
 * - The 11:00 PM review of the day.
 * - The specific hike incident and the "not feeling well" follow-up.
 * - The three-week and six-month follow-ups with the partner.
 *
 * These scenes are illustrative, not sourced. They are meant to show the
 * pattern in everyday life, not to describe any specific person.
 *
 * Proposed connections that need review:
 *
 * - The distinction between the Self-Abandoner and the Approval Seeker: both
 *   involve self-editing, but the Self-Abandoner's defining move is the
 *   exclusion of one's own stake in the decision, not the pursuit of
 *   approval itself. This distinction is not explicitly made in the source
 *   material and should be reviewed.
 * - The distinction between the Self-Abandoner and the Martyr: the
 *   Self-Abandoner leaves their own preference out; the Martyr can turn an
 *   unspoken sacrifice into a debt. Both can involve resentment. The
 *   proposed distinction concerns what gets left out of a decision and
 *   whether repayment is expected. This distinction is not explicitly made in
 *   the source material and should be reviewed.
 * - The suggestion to include your own needs alongside those you already
 *   notice is an editorial practice, not a claim about how attuned people
 *   with this pattern are. It should be reviewed for accuracy and
 *   appropriateness.
 * - The relationship lenses are largely invented, though they are informed by
 *   the source material's emphasis on different contexts. They should be
 *   reviewed for accuracy and for adherence to the principle of keeping
 *   responsibility with the person doing the self-abandoning, while also
 *   acknowledging coercion and constraint.
 * - The genre-card headings in Where this shows up are based on the review's
 *   specific genre table. The section titles and links should be reviewed for
 *   consistency with the broader genre system.
 *
 * What I left out:
 *
 * - The nervous-system profile from the Classic Martyr entry—the editorial
 *   package says that no function or origin is presumed. I have not asserted
 *   one.
 * - Specific symptom listings—the Self-Abandoner record does not include a
 *   list of common physical symptoms, and I did not invent them.
 * - Origin stories—the editorial package says that no function or origin is
 *   presumed. I have not asserted one.
 * - The sub-patterns from the Classic Martyr entry—the Self-Abandoner record
 *   does not include sub-patterns, and I did not invent them.
 * - The animal biology, care, and psychological claims—the editorial package
 *   explicitly removes these. I have kept the hermit crab as a fictional
 *   metaphor only, without making claims about what the crab's behavior
 *   proves about human psychology.
 *
 * What I preserved from the editorial package:
 *
 * - The scene of the house with someone else's furniture.
 * - The "whatever you want" reflex.
 * - The low-maintenance performance.
 * - The disappearing hobbies.
 * - The one-sided relocation discussion.
 * - The withheld bad day.
 * - The private resentment.
 * - The shell that no longer fits.
 * - The sand that is "fine."
 * - The correction practice.
 * - The distinction between chosen sacrifice and automatic self-override.
 * - The acknowledgement of constraints and coercion.
 * - The rejection of identity-shaming.
 * - The rejection of a prescribed breakup or loyalty test.
 *
 * --- End of entry.
 * ===========================================================================
 */
