import type { PatternEntry } from '../../../types/patterns';

// ---------------------------------------------------------------------------
// The Avoider — classic Pattern Dictionary record.
//
// NEEDS EDITORIAL REVIEW. Long-form classic entry derived from the attached
// long-form markdown ("The Avoider" draft), following the storage and
// rendering structure of the Classic Chronic Liar record
// (src/data/patterns/strategies/chronic-liar.ts): the full article lives HERE
// as a PatternEntry rendered by PatternDetailPanel, while the short canonical
// description is kept verbatim for cards and search, and the existing Brutal
// ("The Phantom Exit") and Recovery ("The Door You Can Choose") destinations
// stay separate reads resolved through the canonical record's guide wiring —
// never inlined into this entry.
//
// Deliberately omitted where the source gives no support (per the source
// file's own "What I left out"): no nervous-system profile, no symptom
// listings, no origin story, no body maps, no scored checklists. Tone layers
// (witty, brutal) are left empty: no approved tone copy exists for this
// pattern, and the canonical page renders its honest empty states instead of
// detouring. patternVoice and innerMonologue are omitted — the draft's
// self-talk lines are preserved in the serious profile instead — so the
// inner-voice panel stays honestly absent rather than half-rendered.
//
// Deliberately omitted per the integration directive: "A fictional voice from
// the other side of the door" is NOT part of this Classic entry. That passage
// already lives where it belongs — the Brutal Guide source
// (content-import/pattern-handbooks/the-phantom-exit.md, "Epilogue: A Voice
// From the Other Side of the Door"). Nothing about it is duplicated here.
// The full Editorial Source Note is preserved as a comment at the bottom of
// this file for reviewers; it is never rendered.
//
// GENRE NOTE: the canonical avoider appears in exactly one handbook genre
// (distance-withdrawal, order 1), so this entry carries no genreEntryPoints —
// there is only one door, and the shared canonical page already points every
// browse path at it. If the pattern ever joins a second genre, add entry
// points following src/data/patterns/strategies/self-abandoner.ts.
//
// DEV PREVIEW ONLY. This record is registered in src/data/patterns/index.ts
// behind the DEV gate, so the full draft never enters the production bundle.
// The published canonical seed record (avoider) is untouched: still
// published, still pointing at its published classic ('avoidant-one') and at
// the definitive handbook pair. This entry links BACK to the canonical record
// through the DEV-gated exact self-link in unifiedPatternSystem.
// ---------------------------------------------------------------------------

export const avoiderPattern: PatternEntry = {
  id: 'avoider',
  name: 'The Avoider',
  category: 'sub' as const,
  shortDescription: 'Some people use this strategy when closeness starts to feel like pressure: going busy, flat, or pleasantly vague.',
  coreBelief: '"If I don\'t commit to anything, nothing can trap me — and nobody can leave me."',
  protectiveStrategy: 'Keeping plans unclaimed with "let\'s play it by ear"; answering questions with weather reports instead of disclosures; delaying responses until "later" becomes never; finding something wrong when things are going well; comparing the real person to an unavailable fantasy; asking for space without giving it a shape; declining help and then resenting that none arrives.',
  emotionalSignature: [
    'A tightening in the chest when a future plan is proposed, months away, already feeling like a commitment.',
    'Immediate relief when pressure lifts — the vague answer accepted, the question dropped.',
    'Irritation at ordinary closeness: humming while they cook, a question about your day suddenly too much.',
    'A pang of guilt after the unanswered message, smoothed over with "sorry, been busy".',
    'Relief and loss arriving together when someone finally stops asking.',
    'A vague sense of waiting for something you can\'t name, in a room that feels too clean.',
    'Loneliness after a day spent half-present, without connecting it to your own withdrawal.',
    'Exhaustion from keeping seventeen escape routes open, and no clear memory of which one leads where.',
  ],
  relationshipPattern: 'The Avoider creates a relationship that feels close but not fully real — present, sometimes affectionate, but withholding the interior. Facts are shared, feelings are not. Plans are agreed to, then quietly withdrawn from. "I need space" arrives without a shape, and the other person is left interpreting silence. A witness sees someone warm but unreachable, reliable in practical ways and absent in emotional ones. The Avoider sees a series of reasonable decisions, each justified by not wanting to commit to something uncertain. The gap between these two views is where the pattern lives.',
  bodyThemes: 'The source material for this pattern deliberately rejects body-reading: sensations do not diagnose it, and no specific body observations are asserted here. If anything physical comes up while reading — tightness, restlessness, an urge to switch activities — those are observations, not evidence of a cause. They do not establish one psychological explanation, they do not explain medical symptoms, and persistent or concerning symptoms deserve appropriate professional attention.',
  commonLinkedSymptoms: [
    'Reducing engagement as closeness increases — answering less, initiating less, finding reasons to be busy',
    'Weather reports instead of disclosures: facts without anything felt during the day',
    'Manufacturing exits when things go well — the chewing, the laugh, the emoji becomes enormous',
    'Comparing the real person to a fantasy who never has to show up',
    'Asking for space without giving it a shape, leaving the other person guessing',
    'Declining help, giving nobody a usable way to care — then feeling unseen',
    'Feeling relief and loss at the same time when someone stops asking',
    'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
  ],
  subPatterns: [
    {
      name: 'The Early Exit',
      summary: 'Withdrawing gradually before the other person can leave: fewer initiated plans, shorter answers, affection just often enough that nobody can tell whether the relationship is ending. The withdrawal is preemptive — protection against being the one who is left.',
    },
    {
      name: 'The Weather Reporter',
      summary: 'Sharing information without disclosure: twenty minutes about the day with nothing revealed about what was felt during it. The report is comprehensive and emotionally empty — and may feel like openness, because facts are being shared.',
    },
    {
      name: 'The Ick Factory',
      summary: 'Manufacturing reasons to leave as closeness increases: the way they chew, the laugh, the emoji. The objection becomes enormous — not because it is enormous, but because it justifies distance. It can feel like genuine discernment rather than an exit.',
    },
    {
      name: 'The Phantom Ex',
      summary: 'Keeping one foot in an unavailable fantasy: an ex, a celebrity, a person in another city — someone who cannot ask to work out a Tuesday evening together. The fantasy wins because it never has to show up, and it can feel like comparing options rather than avoiding them.',
    },
  ],
  whereItOftenStarts: [
    'Moments when closeness once meant losing autonomy, and distance restored it.',
    'Repeated practice: the vague answer arriving before any conscious decision, until it runs ahead of intention.',
    'Environments where disappointing someone felt dangerous, and keeping things unclaimed was the only exit.',
    'Periods of overstimulation or depleted capacity, where withdrawal genuinely helped — and then became the default.',
    'Or none of these: no universal childhood or trauma origin is presumed, and different withdrawals have different contributors.',
  ],
  howItProtectsYou: 'The withdrawal often does what it is supposed to do in the moment. It reduces vulnerability — preventing the exposure of something that feels unsafe. It avoids obligation — no yes means nothing to follow through on. It preserves autonomy — closeness can feel like a threat to independence. It manages uncertainty — without a commitment, there is nothing to be wrong about. It can reduce conflict, or simply give an overstimulated system rest. A single withdrawal can serve several of these at once.\n\nThere is a capacity underneath worth naming: the ability to be alone. Knowing how to handle things yourself, how to survive, how to be self-sufficient is a real strength — one that could build a life with connection instead of only isolation. Used honestly, it looks like being alone without being lonely, handling a crisis without falling apart, giving someone space without disappearing, and treating independence and intimacy as compatible rather than opposed.',
  howItHurtsYouNow: 'The short-term benefit is purchased with a long-term cost. Beyond the accumulation of missed connections and unresolved relationships, the deeper cost is the erosion of your own capacity for closeness. You begin to lose track of what you want, because you have spent so long managing distance. You may start to feel like a spectator in your own life — present but not participating, watching relationships end without understanding why. And the people around you stop asking, stop suggesting, stop planning — not because they lost interest first, but because your withdrawal taught them that asking costs more than it returns.',
  seriousProfile: [
    'There is a house inside you with a front door, a back door, and seventeen escape routes. You have checked every one. There is nothing wrong with having exits — a house without exits is a fire-code violation, not a relationship goal. The problem starts when somebody visits and you spend the entire evening checking the hinges. The Avoider pattern is a recurring pattern of reducing emotional availability, disclosure, reliance, or commitment as closeness increases, in ways that repeatedly undermine connection you also want or have agreed to participate in. A single refusal, breakup, delayed reply, or need for space does not establish the pattern. The pattern is repeated, semi-automatic, and relationally costly.',
    'What to look for: engagement dropping as closeness grows — the easy early phase giving way to shorter answers and manufactured busyness. Weather reports in place of disclosure. Exits manufactured from small irritations. A fantasy — an ex, a celebrity, someone far away — who wins every comparison by never having to show up. "I need space" with no shape. Help declined, then its absence resented. Relief and loss arriving together when someone stops asking. What a witness might observe: warmth that increases distance when things get serious; a friend who is wonderful when present but often absent; a coworker who is pleasant, surface-level, and never seems to need anything. What you might be telling yourself: I just need space; I\'m not ready; I can\'t give them what they need; they\'re too much; I\'m fine on my own; this isn\'t working; I\'ll deal with this later.',
    'One common loop: your partner mentions a concert in October — a band they love, a weekend away — and your chest tightens, because October implies a future and a future implies choosing. "Maybe. Let\'s see how things look closer to the time." Relief: no commitment made, every door still open. Over the following weeks the issue quietly changes — from your fear of committing into a story about their demands: they\'re pushing too hard, moving too fast, more invested than you. When they finally ask directly, you feel cornered: "I\'m not asking about our whole future. I\'m asking about a concert." Three months later the concert has come and gone without you; they have stopped suggesting things. Six months later the relationship has faded, and their last honest sentence is: "I never knew what you wanted. I still don\'t." The original issue — fear of committing to a future — never changed. It became invisible, even to you.',
    'The loop could be interrupted at several points: naming the hesitation at the start ("I don\'t know if I can commit to October yet — can we talk about what\'s making me hesitant?"); noticing the tightening and asking what you are actually afraid of; checking the facts when the story becomes "they\'re demanding" (are they, or is any commitment uncomfortable?); or answering the direct question with the actual fear instead of another vague holding pattern: "I\'m scared of committing to something months away. I don\'t want to say yes and then let you down." Each is harder than the vague answer, because each requires being seen as someone uncertain and afraid. The vague answer is easier in the moment, and it is what makes the next moment harder. The sequence underneath: a connection opportunity arises → discomfort (fear, pressure, uncertainty) → withdrawal (vague answer, changed subject, delayed response) → immediate relief → the other person seeks clarity → further withdrawal or reframing → disengagement → loss that never gets connected to the withdrawal.',
    'The pattern serves real functions: reducing vulnerability, avoiding obligation, preserving autonomy, managing uncertainty, reducing conflict, recovering from overstimulation. None of these is presumed — different withdrawals have different contributors. The capacity underneath, the ability to be alone without falling apart, is genuine; the problem is only that it has been turned toward isolation instead of chosen connection. And the pattern is not the same as solitude genuinely preferred, a boundary honestly communicated, incompatibility correctly read, or a single evening alone. The question is always whether the distance is undermining connection you also want.',
    'Variants matter. The early exit withdraws before being left. The weather reporter shares facts without disclosure. The Ick Factory manufactures exits from small irritations. The phantom ex keeps an unavailable fantasy on hand. And the lines blur with neighboring patterns: the Anxious Clinger escalates pursuit where the Avoider reduces engagement (one person can alternate between both); the Conflict Avoider evades disagreement while the Avoider reduces engagement as closeness develops; emotional unavailability, hyper-independence, perfectionist fault-finding, people-pleasing accommodation, and controlling terms each share surface with this pattern but move differently underneath. Aversion is information — it deserves attention and context, not automatic obedience and not dismissal either.',
    'A note on limits: not every withdrawal is avoidance. Pulling back from threat, coercion, monitoring, or boundary violations is safety, and the work there is protection, not presence. Genuine incompatibility is a signal, not a pattern — a relationship can be ended honestly without becoming a case study. Sensory needs, health conditions, disabilities, caregiving, and ordinary capacity limits genuinely constrain connection; those constraints are not failures of attachment. Ask instead: was this distance a choice, a necessity, or a habit? Did I communicate what I needed, where it was safe? Am I withdrawing from connection I want — or connection I don\'t? If you are receiving the withdrawal, you can ask for clarity and decide what you need, but you cannot force someone to answer. If you are withdrawing, the work is yours: no one else can give the distance a shape.',
  ],
  wittyProfile: {
    paragraphs: [],
  },
  brutalProfile: [],

  resetProtocol: {
    steps: [
      'Notice the impulse: when closeness increases, catch the moment before you withdraw — the vague answer, the subject change, the disappearance.',
      'Check the actual situation: is this distance protective, chosen, or habitual? Are you withdrawing from connection you want — or connection you don\'t?',
      'Give the space a shape: "I need tonight alone. I\'ll check in tomorrow." A duration and a return turn distance into something usable.',
      'Name what is happening instead of smoothing it: "I\'m feeling overwhelmed and I\'m pulling back. It\'s not about you."',
      'Practice one small disclosure where the stakes are low: disappointment, enjoyment, nervousness. Let yourself be known in miniature.',
      'Revisit the ick with context: ask what changed, what evidence you are using, and whether aversion is informing you or deciding for you.',
      'Repair the withdrawal you can: "I disappeared. I was overwhelmed. I should have told you. I\'m sorry." Then offer the relevant truth.',
      'Let the consequence exist, and respect real limits: where closeness is unsafe, protection comes before presence — always.',
    ],
  },
  boundaryPractice: {
    items: [
      'Boundary with a shape: "I need tonight alone," "I need a week to think," "I need to end this" — each is kinder than an open-ended maybe.',
      'A communicated pause is not avoidance: say what the pause means, when it ends, and what happens next.',
      'Privacy is declining to share the interior; disappearance is leaving without an account. Only one of these is withdrawal.',
      'Correction script: "I need space, and here\'s what it means: [a duration, a return plan, a clarification]." Then keep the plan.',
      'Honesty about hesitation beats reassurance you don\'t mean: "I\'m scared of committing to something months away" is information the other person can use.',
      'Where stating a need has been punished or closeness is used as control, planning for safety comes before practicing presence.',
      'Aversion deserves attention but not obedience: examine the ick before letting it end something you chose.',
    ],
  },
  journalPrompts: [
    '"What did I want in a recent situation where I withdrew? What did I actually do?"',
    '"If I had stayed present, what would I have been afraid would happen? What is the evidence for that fear?"',
    '"What am I usually trying to avoid when I say \'I need space\'? What am I trying to preserve?"',
    '"Who in my life has asked for more clarity from me? What did I tell them — and what did I withhold?"',
    '"What is one connection I have withdrawn from that I actually wanted? What would it take to re-engage?"',
    '"When did I first learn that closeness was dangerous? Was it actually dangerous, or did it feel dangerous?"',
    '"If I stopped disappearing, who would I be?"',
  ],
  quizAnswerPhrases: [
    'I pull back as a relationship gets closer or more serious.',
    'I talk about my day without revealing anything I felt.',
    'I find something wrong with someone right when things go well.',
    'I compare real people to someone unavailable.',
    'I say I need space without saying what that means.',
    'I turn down help and then feel hurt nobody offers.',
    'I feel relieved and sad at the same time when someone stops asking.',
    'I delay replies until later becomes never.',
    'I agree vaguely instead of saying what I actually want.',
    'I disappear without explanation and return as if nothing happened.',
  ],
  patternPairings: [
    { pairedPatternId: 'people-pleaser', pairsWith: 'The People-Pleaser', looksLike: 'The People-Pleaser accommodates at the expense of expressed preferences — softening, agreeing, staying close. The Avoider reduces engagement as closeness increases. Agreeing to closeness and then disappearing can combine both: accommodation first, withdrawal after.\\n\\nOne person can do both. The question is whether the move keeps you close at a cost, or keeps you distant at a cost.' },
    { pairedPatternId: 'martyr', pairsWith: 'The Martyr', looksLike: 'The Martyr over-gives and keeps score, billing silently for sacrifice. The Avoider reduces engagement as closeness increases and keeps no ledger — only distance. Resentment can show up in either; the difference is where it goes: toward an expected repayment, or toward the person who kept asking for clarity.\\n\\nOne person can do both. The question is whether closeness is being purchased or postponed.' },
    { pairedPatternId: 'controller', pairsWith: 'The Controller', looksLike: 'The Controller restricts another person\'s choices or imposes terms. The Avoider withholds engagement. Withdrawal becomes controlling when it is used to punish, force compliance, or make affection conditional — but not every pause does that.\\n\\nOne person can do both. The question is whether distance is managing your own discomfort or managing the other person.' },
  ],
  safetyGuardrail: 'Not every withdrawal is avoidance. If you are pulling back from someone who has threatened, coerced, monitored, or violated your boundaries, your distance is safety — you do not owe access to someone who uses it against you, and the work is about protection and support, not about learning to stay closer. Genuine incompatibility, sensory and capacity differences, illness, disability, and caregiving also genuinely limit what is feasible; those constraints are not failures of attachment. If you are the person receiving the withdrawal, you can ask for clarity, set boundaries, and decide what you need — but you cannot force someone to answer, and chasing is its own over-functioning. Persistent, severe, or concerning symptoms deserve professional evaluation; immediate danger requires safety-oriented action.',
  color: '#6E8CA8',
  glowColor: 'rgba(110, 140, 168, 0.15)',
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'A connection opportunity arises that implies a future: a concert in October, a weekend question, a friend asking to get together.' },
    { stage: 'belief', label: 'Core Belief', value: 'If nothing is committed to, nothing can trap you — and nobody can leave you.' },
    { stage: 'trigger', label: 'Trigger', value: 'Closeness increasing: a plan months away, a direct question, warmth that starts to feel like an expectation.' },
    { stage: 'thought', label: 'Automatic Thought', value: '"Maybe" keeps every door open. The discomfort of choosing never has to arrive.' },
    { stage: 'behavior', label: 'Behavior', value: 'Vague answers, changed subjects, delayed responses — "let\'s play it by ear" instead of yes or no.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Relief: the pressure lifts, no commitment made, every exit still open.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'The other person seeks clarity, meets more vagueness, and eventually stops asking — and the loss never gets connected to the withdrawal.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'When the vague answer works, the reflex arrives faster — until distance is the default response to closeness itself.' },
  ],
  strengths: [
    'A genuine capacity for solitude: being alone without falling apart, handling difficulty without needing rescue.',
    'Self-sufficiency that can support connection instead of replacing it — independence and intimacy as compatible.',
    'The ability to notice the exact moment of withdrawal, which is also the exact moment choice becomes possible.',
  ],
  whatItIsNot: [
    'It is not a genuine preference for solitude: a quiet life with a small circle, chosen and content, is a preference — the pattern applies when distance undermines connection you also want.',
    'It is not protective withdrawal: pulling back from threat, coercion, or boundary violations is safety, and unreachable explanations in danger are honest, not evasion.',
    'It is not incompatibility: discovering a relationship is wrong for you and ending it honestly is discernment, not avoidance.',
    'It is not a single need for space: one evening alone, one difficult conversation paused, is a boundary — not a system for keeping connection at arm\'s length.',
  ],
  dayInTheLife: [
    { timeLabel: '8:00 AM', title: 'The weekend question', narrative: 'Your partner asks what you would like to do this weekend. You have no plans and no particular desire to make any. You say, "Let\'s play it by ear." Genuinely, you don\'t know what you will want on Saturday. Underneath, you also know that "play it by ear" keeps the weekend unclaimed — and uncommitted means you can still leave.' },
    { timeLabel: '10:30 AM', title: 'The weather report', narrative: 'A coworker asks how your weekend was. You give the forecast: traffic was bad, weather was nice, you got some things done. You do not mention that you spent most of Sunday alone, relieved and lonely at once, in a mix you have not sorted out. The coworker nods. This is the extent of what you offer.' },
    { timeLabel: '1:00 PM', title: 'The unread text', narrative: 'A friend texts about getting together. Warmth flickers — you do want to see them — and dread flickers with it, because seeing them means committing to a time, showing up, being present. You don\'t respond. You will respond later. Later becomes tomorrow. Tomorrow becomes next week.' },
    { timeLabel: '3:00 PM', title: 'The concert', narrative: 'Your partner mentions a concert in October. They are excited — a band they love, a venue they have wanted to visit, a weekend away. Your chest tightens. October is months away. October implies a future, a commitment, a version of your life with plans and someone else\'s expectations. "Maybe. Let\'s see how things look closer to the time." Their face falls, slightly. You pretend not to notice.' },
    { timeLabel: '6:00 PM', title: 'The irritation', narrative: 'Your partner is making dinner. You notice the way they hum while they cook, the way they ask about your day — and instead of warmth, you feel irritation. Too loud. Too much. You answer briefly and retreat to the other room. You tell yourself you just need a minute.' },
    { timeLabel: '9:00 PM', title: 'The apology that isn\'t one', narrative: 'Scrolling your phone, you see the friend\'s follow-up: is everything okay? Guilt pangs. You type: "Sorry, been busy. Let\'s catch up soon." You know you probably won\'t. The message is not a lie exactly — but it is not the truth either. The truth is that you want connection and find it exhausting, and you don\'t know what is wrong with you.' },
    { timeLabel: '11:00 PM', title: 'Inventory', narrative: 'Lying in bed, the room feels too clean — you straightened up earlier, not because it needed it but because you needed something to do with your hands. Your partner is asleep. Relief that the day is over. Loneliness at having spent it half-present. And a vague sense of waiting for something you can\'t name. You are not a bad person. You are a person with seventeen escape routes and no clear memory of which one leads where.' },
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The Avoider may create a relationship that feels close but not fully real — present, even affectionate, but withholding the interior. "I need space" arrives without a shape, and the partner lives with someone always halfway out the door.\\n\\nWhat the partner should notice: does the distance increase as things get more serious? Are you always the one asking for clarity — or competing with a fantasy who never has to show up? What the Avoider should notice: are you giving the space a shape — a duration, a meaning, a return? What would happen if you said "I\'m scared" instead of "I need space"?' },
    { context: 'friendships', title: 'Friendships', description: 'The Avoider can be a wonderful friend in the moment — warm, funny, generous with their time. Over time the friendship becomes unreliable: canceled plans, unanswered messages, disappearances without explanation, returns without acknowledgment.\\n\\nWhat the friend should notice: do you know where you stand? Have you said how the unreliability affects you — and did they listen? What the Avoider should notice: are you giving your friend what they need to be your friend? What would "I\'ve been overwhelmed, I\'ve been avoiding you, and I\'m sorry" cost, said plainly?' },
    { context: 'family', title: 'Family', description: 'In families, the Avoider may show up for the practical obligations but not the emotional ones — present at dinners, absent in substance. Nobody asks for help, nobody offers the interior, and after decades it looks like personality.\\n\\nWhat the family member should notice: do you know what this person actually thinks and feels, or only what they have chosen to share? Have you made room for vulnerability? What the Avoider should notice: what are you protecting your family from — or yourself from within it? Would one true thing about your day be safe? Would it be worth it?' },
    { context: 'work', title: 'Work', description: 'At work, the Avoider may be reliable but unknown — competent, drama-free, liked yet never really known. Invitations beyond the structure of work get declined, not from dislike but because unstructured connection feels like too much effort.\\n\\nWhat the coworker should notice: do you know anything about this person beyond their job? Have they been invited into anything human? What the Avoider should notice: is the professional distance protecting you or isolating you? Is there one small connection — a coffee, an honest moment — that wouldn\'t feel like too much?' },
  ],
  recoveryRoadmap: [
    {
      stage: 1,
      title: 'Notice the Impulse',
      goal: 'Catch the withdrawal before the vague answer leaves your mouth.',
      description: 'When closeness increases, notice the moment before you withdraw. Are you about to give a vague answer, change the subject, or disappear? Nothing is fixed in this stage; the win is only that the reflex stops firing unanswered, and the impulse becomes visible while there is still time to choose differently.',
      practice: 'Before answering one closeness-raising question today, pause and name which version arrived first — the honest one or the vague one.',
    },
    {
      stage: 2,
      title: 'Check the Actual Situation',
      goal: 'Tell protective, chosen, and habitual distance apart.',
      description: 'Not every withdrawal is the pattern. Is this distance protective (threat, coercion, violation), chosen (genuine incompatibility, a real limit), or habitual (the reflex firing on connection you actually want)? The question is not whether to withdraw — it is whether this withdrawal fits this situation.',
      practice: 'For one recent withdrawal, answer honestly: choice, necessity, or habit? Write the answer down.',
    },
    {
      stage: 3,
      title: 'Give the Space a Shape',
      goal: 'Turn distance into something the other person can understand.',
      description: '"I need space" without a shape leaves the other person interpreting silence. A duration and a return — "tonight alone, I\'ll check in tomorrow" — make the same need usable. You do not owe unlimited access to your mind. You do owe an honest account of the agreement.',
      practice: 'The next time you need space, attach a duration and a return to it before you leave the conversation.',
    },
    {
      stage: 4,
      title: 'Practice Small Disclosure',
      goal: 'Be known in miniature, where the stakes are low.',
      description: '"I was disappointed." "I liked being with you." "I\'m nervous about this." Small, true, out loud. The point is not the content but the repetition — each disclosure teaches your system that being seen does not automatically cost you everything.',
      practice: 'State one small true thing today that you would normally smooth over.',
    },
    {
      stage: 5,
      title: 'Revisit the Ick Without Obeying It',
      goal: 'Treat aversion as information, not a verdict.',
      description: 'The sudden enormous objection deserves attention — and context. Ask what changed, what evidence you are actually using, and whether the ick is informing you about incompatibility or deciding for you about closeness. A complaint is not proof that you are manufacturing an exit; it is also not proof that you should leave.',
      practice: 'Take one recent ick and write down the evidence for and against it taking the whole relationship down.',
    },
    {
      stage: 6,
      title: 'Repair the Withdrawal You Can',
      goal: 'Go back with the truth while the repair is still small.',
      description: '"I disappeared. I was overwhelmed. I should have told you. I\'m sorry." Then offer the relevant truth — what you were avoiding, what you actually want. Repair is not guaranteed to restore anything; the other person may still leave. Repair is how you stop making the next moment harder.',
      practice: 'Repair one disappearance this week, however small, with acknowledgment and the relevant truth.',
    },
    {
      stage: 7,
      title: 'Let the Consequence Exist',
      goal: 'Stay present for what honesty brings instead of pre-paying with distance.',
      description: 'The truth has consequences. Someone may be hurt. Someone may leave. The withdrawal only postpones those consequences — and usually makes them worse, because the eventual reckoning arrives with interest. Staying present for the consequence is how closeness becomes something you can survive — and eventually, something you can want.',
      practice: 'After one honest answer, resist the urge to manage the other person\'s reaction for 24 hours.',
    },
  ],
  originalQuotes: [
    'Let\'s play it by ear.',
    'Maybe. Let\'s see how things look closer to the time.',
    'I need space, and here\'s what it means.',
    'Sorry, been busy. Let\'s catch up soon.',
  ],
};

/*
 * ===========================================================================
 * EDITORIAL SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved from the source file. Never rendered.
 * ===========================================================================
 *
 * Material from the editorial package (BodySignal_Avoider_Editorial_Package.md):
 *
 * - The canonical pattern center: "a recurring pattern of reducing emotional
 *   availability, disclosure, reliance, or commitment as closeness increases,
 *   in ways that repeatedly undermine connection the person also wants or has
 *   agreed to participate in."
 * - The distinguishing feature: relational distancing, not solitude itself. A
 *   single refusal, breakup, delayed reply, or need for space does not
 *   establish the pattern.
 * - The possible functions: reducing vulnerability, obligation, conflict,
 *   uncertainty, overstimulation, unwanted dependence. No function or origin
 *   is presumed.
 * - The distinction from adjacent patterns: Anxious Clinger, Conflict
 *   Avoider, Emotionally Unavailable, Hyper-Independent, Perfectionist,
 *   People-Pleaser, Controller, Protective withdrawal.
 * - The scenes: the house with seventeen escape routes, the weather report,
 *   the over-cleaned room, the early retirement from asking, independence as
 *   a job, the Ick Factory, the phantom ex, the concert blood pact, the
 *   porch, Evasion the fictional opossum.
 * - The correction practice: giving space a shape; naming the distance;
 *   repairing the withdrawal.
 * - The safety note: protective withdrawal is not avoidance; you do not owe
 *   access to someone who uses it against you.
 * - The rejection of universal childhood explanations, diagnostic scoring,
 *   body-reading, and guaranteed loneliness.
 *
 * Editorial decisions from the review:
 *
 * - Preserved the house with seventeen escape routes, the weather report, the
 *   over-cleaned room, the Ick Factory, the phantom ex, the concert blood
 *   pact, the porch, and Evasion.
 * - Reframed childhood explanations as possibilities, not certainties.
 * - Reframed self-sufficiency as a strength that can become rigid, not a
 *   pathology.
 * - Reframed relationship consequences as contingent, not guaranteed.
 * - Reframed aversion as information requiring context, not a verdict.
 * - Reframed silence as behavior with several possible functions, not a
 *   diagnosis.
 * - Added the section *When distance is not avoidance* to distinguish
 *   protective withdrawal, genuine incompatibility, and
 *   sensory/capacity differences from the pattern.
 * - Replaced "Stay when the ick arrives" with a more careful treatment of
 *   aversion as information requiring context.
 * - Removed the claim that "the people who love you are not trying to trap
 *   you." Love claims do not establish safety.
 * - Retained the imagined partner's voice as explicitly fictional, describing
 *   specific consequences rather than universal truths.
 * - Kept the distinction between the Avoider and the Martyr concrete: the
 *   Avoider reduces engagement as closeness increases; the Martyr over-gives
 *   and keeps score. Resentment can show up in either; the difference is
 *   where it goes.
 *
 * Scenes I invented:
 *
 * - The 8:00 AM weekend question.
 * - The 10:30 AM weather report to a coworker.
 * - The 1:00 PM friend text that goes unanswered.
 * - The 3:00 PM concert conversation.
 * - The 6:00 PM irritation at the partner's humming.
 * - The 9:00 PM "sorry, been busy" message.
 * - The 11:00 PM over-cleaned room and mixed feelings.
 * - The specific concert incident and the weeks of ambiguity that follow.
 * - The three-month and six-month follow-ups.
 *
 * These scenes are illustrative, not sourced. They are meant to show the
 * pattern in everyday life, not to describe any specific person.
 *
 * Proposed connections that need review:
 *
 * - The distinction between the Avoider and the Anxious Clinger: pursuit and
 *   withdrawal can alternate within one person. This distinction is noted in
 *   the editorial package and should be reviewed for clarity.
 * - The distinction between the Avoider and the Conflict Avoider: the
 *   Avoider reduces engagement as closeness develops; the Conflict Avoider
 *   evades disagreement. These can overlap but are not the same. This
 *   distinction is noted in the editorial package and should be reviewed for
 *   clarity.
 * - The "capacity underneath" section—the idea that the Avoider may have a
 *   genuine capacity for solitude that can be turned toward chosen
 *   connection—is an editorial interpretation, not a claim from the source
 *   material. It should be reviewed for accuracy and appropriateness.
 * - The relationship lenses are largely invented, though they are informed by
 *   the source material's emphasis on different contexts (partner, friend,
 *   family, coworker). They should be reviewed for accuracy and for adherence
 *   to the principle of keeping responsibility with the person doing the
 *   withdrawing, while also acknowledging protective withdrawal and genuine
 *   incompatibility.
 * - The fictional voice from the other side of the door is drawn from the
 *   Brutal Guide's epilogue. It should be reviewed for tone and for whether
 *   it adequately signals its fictional status.
 *
 * What I left out:
 *
 * - The nervous-system profile from the Classic Martyr entry—the source
 *   material for the Avoider does not include nervous-system mappings, and I
 *   did not invent them.
 * - Specific symptom listings—the Avoider record does not include a list of
 *   common physical symptoms, and I did not invent them.
 * - Origin stories—the editorial package says that childhood explanations are
 *   possibilities, not certainties. I have not asserted one.
 * - The sub-patterns from the Classic Martyr entry—the Avoider record does
 *   not include sub-patterns, and I did not invent them.
 * - The animal biology, care, and psychological claims—the editorial package
 *   explicitly removes these. I have kept Evasion as a fictional metaphor
 *   only, without making claims about what the opossum's behavior proves
 *   about human psychology.
 * - The scored checklists, severity ranges, body posture as personality
 *   signature, and tables claiming to reveal what others are thinking—the
 *   editorial package explicitly removes these.
 *
 * INTEGRATION OMISSION (not from the source file — added at import):
 *
 * - "A fictional voice from the other side of the door" is intentionally NOT
 *   part of this Classic entry. It already lives where it belongs: the
 *   Brutal Guide source (content-import/pattern-handbooks/the-phantom-exit.md,
 *   "Epilogue: A Voice From the Other Side of the Door"). Nothing about it is
 *   duplicated here.
 *
 * What I preserved from the editorial package:
 *
 * - The house with seventeen escape routes.
 * - The weather report in place of emotional disclosure.
 * - The immaculate room that feels over-cleaned.
 * - The early retirement from asking.
 * - The claim that independence can become a job.
 * - The Ick Factory.
 * - The phantom ex.
 * - The concert blood pact.
 * - The porch.
 * - The over-cleaned room.
 * - The imagined partner epilogue, reframed as explicitly fictional.
 *   (Kept in the Brutal Guide source only — see INTEGRATION OMISSION above.)
 * - The distinction between protective withdrawal and the pattern.
 * - The acknowledgement of genuine incompatibility and sensory/capacity
 *   differences.
 * - The rejection of guaranteed loneliness.
 * - The rejection of "you are already lost" as an authoritative verdict.
 * - The rejection of "the people who love you are not trying to trap you."
 *
 * --- End of entry.
 * ===========================================================================
 */
