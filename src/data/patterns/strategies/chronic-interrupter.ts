import type { PatternEntry } from '../../../types/patterns';

// ---------------------------------------------------------------------------
// The Chronic Interrupter — classic Pattern Dictionary record.
//
// NEEDS EDITORIAL REVIEW. Long-form classic entry derived from the attached
// long-form markdown ("The Chronic Interrupter" draft), following the storage
// and rendering structure of the Classic Stonewaller and Avoider records
// (src/data/patterns/strategies/stonewaller.ts,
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
//     the-chronic-interrupter record is draft + unpublished, so the published
//     guide accessors resolve to no published guides (no shared seed pair
//     names this pattern). Nothing published changes.
//   - DRAFT companions named by the Classic manuscript (DEV-only, never
//     published, resolved via the draft registry in development):
//     Brutal "I Know How Your Sentence Ends"
//     (brutal-chronic-interrupter-sentence-ends, slug
//     i-know-how-your-sentence-ends, stage needs-review) and Recovery "Give
//     the Floor Back" (recovery-chronic-interrupter-give-the-floor, slug
//     give-the-floor-back, stage needs-review). Both slugs, titles, and
//     patternIds (the-chronic-interrupter) match the ledger; no missing or
//     mismatched destinations at the time of authoring.
// The entry names the draft companions as further reading only; it does not
// duplicate their prose.
//
// Link/fixture audit (no missing links at authoring): both draft manuscripts
// above resolve via src/lib/patterns/draftSources.ts. The only non-pattern
// media on the rendered page is the panel-wide shared demo fixture
// MediaResourceViewer mediaId "pain-reflects-emotions" — identical for
// every Classic entry, flagged here by name, added by the panel and not by
// this file.
//
// Deliberately omitted where the source gives no support (per the source
// file's own "What I left out"): no nervous-system profile, no symptom
// listings, no origin story, no scored checklists, no animal-behavior claims
// about Chatter beyond the fictional-squirrel framing. Tone layers (witty,
// brutal) are left empty: no approved tone copy exists for this pattern, and
// the canonical page renders its honest empty states instead of detouring.
// patternVoice and innerMonologue are omitted — the draft's self-talk lines
// are preserved in the serious profile instead — so the inner-voice panel
// stays honestly absent rather than half-rendered (same precedent as the
// Avoider classic). dayInTheLife is omitted: the draft's Recognition scene
// carries no timed structure and none is invented; the scene is preserved in
// full in the serious profile. recoveryRoadmap is omitted per the
// integration directive: the standalone short roadmap stays out of this
// Classic page so the Recovery guide carries the longer sequence.
// The full Editorial Source Note is preserved as a comment at the bottom of
// this file for reviewers; it is never rendered.
//
// GENRE NOTE: the canonical the-chronic-interrupter appears in exactly one
// handbook genre (anger-defense-control, order 4), so this entry carries no
// genreEntryPoints — the shared canonical page already points every browse
// path at it. If the pattern ever joins a second genre, add entry points
// following src/data/patterns/strategies/self-abandoner.ts.
//
// DEV PREVIEW ONLY. This record is registered in src/data/patterns/index.ts
// behind the DEV gate, so the full draft never enters the production bundle.
// The published canonical seed record (the-chronic-interrupter) is untouched:
// still draft + unpublished, still resolving to the definitive handbook pair.
// This entry links BACK to the canonical record through the DEV-gated exact
// self-link in unifiedPatternSystem.
// ---------------------------------------------------------------------------

export const chronicInterrupterPattern: PatternEntry = {
  id: 'the-chronic-interrupter',
  name: 'The Chronic Interrupter',
  category: 'sub' as const,
  shortDescription: 'A pattern of recurring cutting off, completing, talking over, or redirecting another person\'s contribution in ways that displace their intended point or usable turn — particularly when the floor is not given back.',
  coreBelief: '"If I don\u2019t say it now, the thought will be lost — and the conversation needs what I have."',
  protectiveStrategy: 'Finishing sentences before they land; treating a pause as the end of a turn; redirecting to your own story when something familiar appears; correcting details before the meaning arrives; outlasting the overlap so the other person yields; apologizing while keeping the turn ("Sorry to interrupt, but—").',
  emotionalSignature: [
    'Enthusiasm arriving faster than the other person\'s sentence.',
    'Certainty about where their sentence is going — sometimes right, sometimes wrong.',
    'Discomfort with pauses: silence feels like an opening that will close.',
    'Fear of losing the thought if it is not spoken immediately.',
    'Warmth and engagement while the other person\'s contribution disappears.',
    'Surprise on learning they had more to say — from where you sat, the point looked complete.',
    'Irritation when asked to wait, quickly covered with apology.',
    'Liveliness in conversation paired with knowing less about the other person than they know about you.',
  ],
  relationshipPattern: 'The Chronic Interrupter builds conversations that are lively and one-sided: present, engaged, enthusiastic — and consistently taking the floor without giving it back. A witness sees someone who is always already answering, and learns to bring the summary instead of the story. The Chronic Interrupter sees a series of moments of interest, helpfulness, or fear of losing a thought. The gap between these two views is where the pattern lives.',
  bodyThemes: 'The source material for this pattern deliberately asserts no body-symptom claims: no nervous-system profile and no symptom listings are offered here. If anything physical comes up while reading — restlessness, urgency, tightness — those are observations, not evidence of a cause. They do not establish one psychological explanation, they do not explain medical symptoms, and persistent or concerning symptoms deserve appropriate professional attention.',
  commonLinkedSymptoms: [
    'Finishing other people\u2019s sentences — sometimes right, sometimes wrong, either way replacing theirs',
    'Treating a pause to think, breathe, or find a word as the end of a turn',
    'Redirecting to your own story before theirs has landed, and never returning to it',
    'Correcting details before the meaning arrives, so the point may not survive',
    'Outlasting the overlap: both begin at once, you keep going, they yield',
    '"Sorry to interrupt, but—" followed by the interruption, not by the floor returning',
    'People shortening their accounts around you, asking for turns explicitly, saving the full version for someone else',
    'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
  ],
  subPatterns: [
    {
      name: 'The Sentence-Finisher',
      summary: 'Completing other people\u2019s sentences. Sometimes right — a small act of connection. Sometimes wrong — and the conversation becomes about your version. The pattern is the repeated completion, not the occasional guess.',
    },
    {
      name: 'The Pause-Filler',
      summary: 'Treating any moment without sound as an available parking space. The pause may be a breath, a thought, a search for a word, or a decision about what matters. You move in. The speaker may not have abandoned the floor.',
    },
    {
      name: 'The Redirector',
      summary: 'Hearing a familiar feature and launching your own account. The connection is real. The replacement is not requested. The original account is not returned to.',
    },
    {
      name: 'The Corrector',
      summary: 'Noticing an error and taking the floor to fix it. The correction may be accurate. It arrives before the meaning and may displace it.',
    },
    {
      name: 'The Outtalker',
      summary: 'Both begin at once. You keep going. The other person yields. Their silence is read as agreement, completion, or proof your contribution was more useful. It may be resignation.',
    },
  ],
  whereItOftenStarts: [
    'Conversations where enthusiasm was rewarded and overlap was normal — a family or community rhythm where the fastest voice got the floor.',
    'Repeated practice: the completion arriving before any conscious decision, until it runs ahead of intention.',
    'Anxiety about losing thoughts, silences, or the exchange itself — speaking as a way of staying in it.',
    'A genuine desire to help: supplying words, moving things along, demonstrating engagement.',
    'Or none of these: no single explanation covers every interruption, and different floors are taken for different reasons.',
  ],
  howItProtectsYou: 'The interruption often does what it is supposed to do in the moment. It keeps the conversation moving. It prevents a thought from being lost. It demonstrates engagement and shared context. It supplies a missing word. It fills a silence that felt uncomfortable.\n\nThere is a capacity underneath worth naming: the ability to be present, enthusiastic, and engaged — to care enough about what someone is saying to have a response ready. Used honestly, that energy builds the point instead of replacing it: encouragement, building, shared excitement that leaves the other person\'s turn intact. The problem is only when the energy stops being participation and starts being the wrapper around a turn that will not be returned.',
  howItHurtsYouNow: 'The short-term benefit is purchased with a long-term cost: the accumulation of unfinished contributions and the erosion of the other person\'s sense that the conversation has room for them. People learn to shorten their accounts, to ask for turns in advance, to save the full version for someone else. You may become a person who is talked to less, without knowing why — and you may feel the loss as them becoming distant, tired, or less interested in talking, without connecting it to the moment their sentence became yours.',
  seriousProfile: [
    'The house is full of conversations. Each room has someone in it who was about to make a point. In the kitchen, your partner is describing a problem with the car. They get as far as "The thing I was worried about was—" and you finish it. You are wrong. You have supplied the wrong worry, and now you are answering the wrong worry, and your partner is standing there holding the correct worry with nowhere to put it. In the living room, a friend is telling you about a difficult week. You recognize one feature of the story — a bad manager, a delayed train, a difficult sibling — and you launch into your own account. Their week becomes a trailer for your week. They had a point. They still have it. They are waiting to see whether the conversation will come back. At the dinner table, your mother pauses to find a word. You fill the pause. She says, "I wasn\u2019t finished." You say, "Sorry, go on." You then add one more thing, because the apology has created a small opening and you have a thought in it. In the meeting, a colleague is making a careful point. You can see where it is going. You help it get there faster. They stop. You continue. Later, someone asks whether the colleague had finished, and you realize you do not know. Chatter, a fictional squirrel, sits on the windowsill with a clipboard titled WHAT I WAS TRYING TO SAY. The clipboard has seventeen unfinished beginnings on it. You have read it twice, both times aloud, over Chatter\u2019s attempt to explain it. You are not trying to silence anyone. You are interested. You are enthusiastic. You have a thought and the room has air. You are also, repeatedly, taking the floor and not giving it back.',
    'What to look for: finishing other people\u2019s sentences — sometimes right, sometimes wrong, either way replacing theirs. Treating a pause as the end of a turn. Redirecting to your own story before theirs lands. Correcting details before the meaning arrives. Outlasting the overlap so the other person yields. Apologizing while keeping the turn. People shortening their accounts around you. Being surprised to learn someone had more to say. What a witness might observe: a partner who begins sentences with the ending because the middle will be taken, and who saves the full version of the day for someone else. A friend who knows a great deal about your life while you know less about theirs. A coworker who notices the meeting moves quickly and some points never arrive. What you might be telling yourself: I was just helping; I knew what they were going to say; they were taking too long; I was excited; I would have forgotten my point; they can jump in if they want to; I didn\u2019t mean anything by it. A single overlap, a single finished sentence, a single enthusiastic jump into a pause does not make someone a Chronic Interrupter. The pattern is repeated, semi-automatic, and costly — a way of participating that consistently displaces another person\'s contribution without reliably returning the floor.',
    'One common loop: your partner comes home and begins to describe a problem at work. They say, "The thing I was worried about was—" You have heard about this workplace. You know the cast of characters. You finish the sentence: "—the meeting with your manager." Your partner stops. That is not what they were worried about — it was a colleague\u2019s comment, a deadline, something you have not thought of. The sentence you finished was plausible. It was not theirs. You have kept the conversation moving and demonstrated engagement; there is warmth in the shared context. "No, it was—" they say, and because you have already begun responding to your version, they must correct you and restart — shorter this time, maybe the summary. Now the conversation is about the correction rather than the concern, and the airtime the concern needed is gone. Your partner may decide the account is not worth the effort: "Never mind, it\u2019s not a big deal." It was a big deal. It has become smaller because the route to saying it has become longer. Over time their accounts get shorter, the full version reserved for someone else, and you may feel them becoming less open without knowing the cause. The loop could have been interrupted at several points: waiting for the end of the sentence instead of predicting it; noting the completion — on paper, in your head — and letting the sentence arrive; asking "Were you done, or still finding the words?"; stopping your response to your version and returning the floor ("I interrupted. What were you going to say?"); letting them finish when they say "Let me finish" instead of explaining the interruption. Each is harder than the completion. Each requires tolerating the discomfort of not knowing the end of a sentence. The completion is easier in the moment. The completion is also what makes the next moment harder. The sequence underneath: a person begins a contribution, you predict, complete, correct, or redirect, their intended point is displaced, you respond to your version, they correct, shorten, or stop, the conversation continues without the original contribution, and the next contribution begins with less room.',
    'The pattern serves real functions: enthusiasm, anxiety management, habit, helpfulness, power — no single explanation is required, and one interruption can be several of these at once. The pattern is not the same as cooperative overlap that builds the point; a necessary interruption with a job (a warning, an essential clarification, time-limited facilitation); requested assistance finishing a word; accessibility needs met with a different format; a limit on a hostile or monopolizing speaker; or a single moment of excitement. And sometimes the label is simply wrong: interrupting a colleague to say the building alarm is going off is necessary, not a failure of turn-taking — the question afterward is whether their point can be returned to.',
    'When interruption is appropriate: cooperative overlap that the other person experiences as participation, with a usable route to finish. Necessary intervention — a warning, a safety concern, an essential clarification — proportionate to the need, with the floor returned afterward. Requested assistance: help that was asked for, not imposed. Accessibility and format: explicit turns, written contributions, captions, questions in chat, a facilitator — a format problem is not a pattern of taking the floor. A hostile or monopolizing speaker: you are allowed to stop a threatening, degrading, or endlessly monopolizing exchange; listening practice never requires tolerating harm or proving politeness before a protective step. Ask instead: was the overlap welcomed, necessary, or disruptive here? Did the other person have a usable route to finish? Did I return the floor after taking it? Was the interruption tied to a job, or to an impulse? What format would give both people usable access?',
    'Variants matter. The sentence-finisher, the pause-filler, the redirector, the corrector, the outtalker — each a different way of taking the floor without returning it. And the lines blur with neighboring patterns: the Emotional Flooder centers overwhelm that disrupts participation while interruption can be calm or enthusiastic; the Angry One centers hostile responses while interruption need not be hostile; the Defensive One protects a position while interruption can occur outside criticism; the Self-Righteous One claims superiority while interruption can happen without it; the Controller imposes authority while this lens centers the displaced contribution; the Deflector redirects the subject while an interruption can stay on-topic and still prevent finishing. Lookalikes — a lively conversation with mutual overlap, a necessary warning, a requested completion, a facilitated turn, a limit on a monopolizing speaker — are not the pattern. Sometimes the label is wrong the other way too: interrupting a friend who has spoken for several minutes without pausing, to bid for shared access, is not a repeated removal of their turn.',
    'With a partner, the Chronic Interrupter may be experienced as someone always already answering; the partner begins sentences with the ending and saves the full version for someone else. With a friend, lively, engaged, and hard to get a word in with — the friend knows your life while you know less of theirs. In families, the one who talks, so long that overlap looks like personality. At work, full of ideas and short on airtime for anyone else\u2019s, often right — with being right become a reason not to wait. A note on responsibility: if you are interrupted, you can ask for a turn, name the behavior, and set a limit — but you cannot force someone to give the floor back; the work of returning it belongs to the person interrupting. A note on safety: where someone punishes your attempts to speak or uses interruption as control, prioritize safety and support; the pattern requires room to choose, and if that room is not there the work is different.',
    'For the full companion work — separate guide destinations, never inlined here: \u2018Give the Floor Back\u2019 (the practical recovery roadmap for noticing which interruption you use, stopping when you catch it, checking whether the person is finished, holding a thought without taking the floor, and agreeing on an accessible format) and \u2018I Know How Your Sentence Ends\u2019 (satire — a dry, deliberately exaggerated look at participating so enthusiastically that nobody else gets a turn, meant to make you laugh at the pattern so you can see it more clearly).',
  ],
  wittyProfile: {
    paragraphs: [],
  },
  brutalProfile: [],
  resetProtocol: {
    title: 'Return the turn',
    steps: [
      'Notice the urge: when the completion, correction, or redirect rises, catch it before you speak — that rising is the moment, not the sentence after it.',
      'Hold the thought without spending it: write it down, put it on a list, or ask for a return to it after the speaker finishes — the thought survives being held.',
      'Check whether they are done: "Were you finished, or still finding the words?" A pause is not always the end.',
      'Return the floor with the script: "You were still speaking. Go ahead." Then wait — do not attach your point to the apology or explain why you interrupted.',
      'If you already took the floor into your own story, hand it back naming what you cut off: "I took that into my own story. What were you going to say?" Then let the sentence arrive.',
      'Ask the two repair questions: What was I trying to do? What did the other person lose when I did it? Naming the displaced contribution is part of the repair.',
    ],
  },
  boundaryPractice: {
    title: 'Turn agreements and usable formats',
    items: [
      'Ask for an explicit turn before you need one: "I want to hear this. Can we give each point room to finish?"',
      'Agree on a cue for "I\u2019m not done yet" — a hand, a word, a note — and honor it without explanation when it appears.',
      'Where turns repeatedly collide, use a format: written contributions, questions in chat, a facilitator, captions — a format problem is not a character verdict.',
      'Correction script: "I interrupted and answered my version. What did I miss?" Short apology, then the floor — not a long explanation.',
      'A stated limit is information: ending an unsafe or endlessly monopolizing exchange is a boundary, not a failure of listening.',
      'Where speaking up has been punished or the exchange is unsafe, planning for safety comes before practicing turns.',
    ],
  },
  journalPrompts: [
    '"What form did my interruption take — completing, correcting, redirecting, outtalking?"',
    '"Did I know what the person was going to say, or did I assume?"',
    '"Did I return the floor after taking it? If not, what happened next?"',
    '"Was the overlap welcomed, necessary, or disruptive in this particular exchange?"',
    '"What did the other person do when I interrupted — correct me, shorten their account, stop?"',
    '"What was I afraid would happen if I waited?"',
    '"What would it look like to let one sentence finish today?"',
  ],
  quizAnswerPhrases: [
    'I finish other people\u2019s sentences before they land.',
    'I treat pauses as the end of someone\u2019s turn.',
    'I turn their story into my story before their point arrives.',
    'I correct details before the meaning comes through.',
    'When we both start at once, I keep going and they yield.',
    'I say "sorry to interrupt, but—" and keep the turn.',
    'People give me the summary instead of the full story.',
    'I am surprised to learn someone had more to say.',
    'I answer the version I predicted instead of the one they meant.',
    'I rarely ask "were you finished?" before responding.',
  ],
  patternPairings: [
    { pairedPatternId: 'controller', pairsWith: 'The Controller', looksLike: 'The Controller restricts another person\'s choices or imposes terms. The Chronic Interrupter takes the floor without returning it. Controlling the floor can overlap with controlling choices — but the defining move here is the displaced contribution and the missing return, not the broader exercise of authority.\n\nOne person can do both. The question is whether the loss happened in what someone may choose, or in whether they could finish saying it.' },
    { pairedPatternId: 'anger-shield', pairsWith: 'The Anger Shield', looksLike: 'The Anger Shield organizes around anger, defense, and control to prevent vulnerability or regain power. Interruption can be part of that — but it can also be calm, eager, or warm. The Chronic Interrupter may be smiling throughout.\n\nOne person can do both. The question is whether the exchange is being driven by hostility, or by a turn that never comes back.' },
    { pairedPatternId: 'silenced-one', pairsWith: 'The Silenced One', looksLike: 'The Silenced One suppresses relevant self-expression — minimizing, withholding, retracting what they think or feel. The Chronic Interrupter displaces another person\'s contribution mid-exchange. One pattern loses the interior; the other loses the turn — and they can meet in the same conversation from opposite sides.\n\nOne person can do both. The question is whether the loss happened in what was said, or in whether the exchange could move at all.' },
  ],
  safetyGuardrail: 'Not every overlap is the pattern, and listening practice never requires tolerating harm. If someone punishes your attempts to speak or uses interruption as part of control, prioritize safety and support — the pattern requires room to choose, and where that room is absent the work is protection, not turn-taking. Accessibility needs, speech pace, processing, hearing, memory, and language differences call for formats that give both people usable access, not for blame. Persistent, severe, or concerning symptoms deserve professional evaluation; immediate danger requires safety-oriented action.',
  color: '#E08A5A',
  glowColor: 'rgba(224, 138, 90, 0.15)',
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'A person begins a contribution: a worry about the car, a difficult week, a careful point in a meeting.' },
    { stage: 'belief', label: 'Core Belief', value: 'If I don\u2019t say it now the thought will be lost — and the conversation needs what I have.' },
    { stage: 'trigger', label: 'Trigger', value: 'A sentence whose ending looks predictable, a pause that feels like an opening, a familiar feature that matches one of your stories.' },
    { stage: 'thought', label: 'Automatic Thought', value: '"I know where this is going." The completion, correction, or redirect arrives before the sentence does.' },
    { stage: 'behavior', label: 'Behavior', value: 'Predicting, completing, correcting, or redirecting — then responding to your version while the original point waits.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Momentum, warmth, usefulness: the conversation moves, the thought is safe, engagement is demonstrated.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'The original contribution is displaced — corrected, shortened, or stopped — and the next one begins with less room.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'When the completion works, the reflex arrives faster — until taking the floor feels like participating itself.' },
  ],
  strengths: [
    'Genuine enthusiasm and engagement: caring enough about the exchange to have a response ready.',
    'Shared context and quick understanding — the raw material of encouragement and building, once the turn survives.',
    'The ability to notice the exact moment of taking the floor, which is also the exact moment a return becomes possible.',
  ],
  whatItIsNot: [
    'It is not cooperative overlap: mutually workable shared talk, encouragement, or building on a point that leaves the contribution available.',
    'It is not a necessary interruption: a warning, an essential clarification, or time-limited facilitation with a job — and the floor returned afterward.',
    'It is not requested assistance: help finishing a word or thought that was actually asked for.',
    'It is not an accessibility format problem: different speech pace, processing, hearing, or communication needs calling for explicit turns or written routes.',
    'It is not a limit on a hostile or monopolizing speaker: stopping a threatening or endlessly one-sided exchange is a boundary, not a turn-taking failure.',
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The Chronic Interrupter may be experienced by a partner as someone always already answering — the partner begins sentences with the ending because the middle will be taken, and saves the full version of the day for someone else.\n\nWhat the partner should notice: are you asking for a turn, or chasing one? Have you named the behavior — "I need to finish my sentence" — or generalized? Do you accept a repair when one is offered? What the Chronic Interrupter should notice: are you letting your partner finish? Do you know what they were going to say, or what you guessed? What would waiting for the end of the sentence feel like?' },
    { context: 'friendships', title: 'Friendships', description: 'The Chronic Interrupter may be lively, engaged, and hard to get a word in with — the friend knows a great deal about your life while you know less about theirs, not from privacy but because their accounts keep becoming yours.\n\nWhat the friend should notice: do you know what your friend is actually saying, or only what you have been able to say around them? Have you stopped beginning the full version? What the Chronic Interrupter should notice: are you giving your friend a usable route to finish? Are you returning to their point after your story? What would "What were you going to say?" — followed by waiting — feel like?' },
    { context: 'family', title: 'Family', description: 'In families, the Chronic Interrupter may be the one who talks — a family rhythm where everyone overlaps and the fastest voice gets the floor, or a long-held role: the storyteller, the connector, the one who keeps things moving.\n\nWhat the family member should notice: do you know what this person is actually saying, or only what you have been able to say around them? Have their accounts gotten shorter? What the Chronic Interrupter should notice: what are you protecting the family from — or yourself from within it? What would letting the pause be a pause feel like — would it be safe, and worth it?' },
    { context: 'work', title: 'Work', description: 'At work, the Chronic Interrupter may be full of ideas and short on airtime for anyone else\u2019s — the meeting moves quickly and some points never arrive, with being right become a reason not to wait.\n\nWhat the coworker should notice: do you know what this person is actually contributing, or only what you have been able to contribute around them? Have you stopped raising points? What the Chronic Interrupter should notice: are you letting colleagues finish? Do you know what the meeting decided, or what you decided while others were still speaking?' },
  ],
  originalQuotes: [
    'You were still speaking. Go ahead.',
    'I took that into my own story. What were you going to say?',
    'Were you finished, or still finding the words?',
    'I interrupted and answered my version. What did I miss?',
  ],
};

/*
 * ===========================================================================
 * EDITORIAL SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved from the source file. Never rendered.
 * ===========================================================================
 *
 * Material from the editorial package (BodySignal_Chronic_Interrupter_Editorial_Package.md):
 *
 * - The canonical definition: "recurring cutting off, completing, talking
 *   over, or redirecting another person's contribution in ways that displace
 *   their intended point or usable turn, particularly when the speaker is not
 *   given the floor back."
 * - The framing as a lens on conversational access, not a diagnosis,
 *   personality, moral identity, or proof of one motive.
 * - The possible functions: helpful, excited, hurried, controlling,
 *   habitual, or unclear — no single explanation required.
 * - The distinction from adjacent patterns: Emotional Flooder, Angry One,
 *   Defensive One, Self-Righteous One, Controller, Deflector, Cooperative
 *   overlap, Necessary interruption or support.
 * - The constraints: conversational styles differ; cooperative overlap,
 *   urgent warnings, relevant clarification, time-limited facilitation,
 *   accessibility needs, and requested help completing words can be
 *   appropriate.
 * - The recovery principle: shared access, checking predictions, feasible
 *   memory supports, real-time repair, and explicit turn agreements. Recovery
 *   must not prescribe permanent silence, shame enthusiasm, diagnose a
 *   condition, or require listening indefinitely to a hostile or monopolizing
 *   speaker.
 * - The animal: Chatter, a fictional squirrel with a clipboard titled "WHAT
 *   I WAS TRYING TO SAY." No claims about squirrel biology, acquisition,
 *   survival, or behavior as proof of human psychology.
 * - The scenes: the house full of conversations with unfinished
 *   contributions, the mistaken inference that silence means agreement,
 *   Chatter's unfinished message.
 *
 * Editorial decisions:
 *
 * - Kept the opening scene and the loop incident grounded in a concrete,
 *   relatable exchange (a partner's account of a work problem), as requested.
 * - Preserved the distinction between the Chronic Interrupter and
 *   cooperative overlap, necessary intervention, requested assistance,
 *   accessibility formats, and limits on a monopolizing speaker.
 * - Contrasted the pattern with taking a break, naming a return time, and
 *   following through — using "return the turn" as the practice.
 * - Left room for overload, refusal, and exits for safety in When
 *   Interruption Is Appropriate.
 * - Kept possible motives separate from observed behavior throughout.
 * - Kept the longer recovery work in the Recovery guide, not in this
 *   article.
 * - Did not introduce a childhood origin story, nervous-system explanation,
 *   bodily signature, or medical prediction. The source explicitly removes
 *   these.
 *
 * Scenes invented (illustrative, not sourced — everyday life, no specific
 * person): the kitchen scene with the partner and the car problem; the
 * living room scene with the friend's difficult week; the dinner table scene
 * with the mother finding a word; the meeting scene with the colleague's
 * careful point; the specific loop incident and the "let me finish"
 * follow-up; the relationship lenses for friend, family member, and
 * coworker; the journal questions and the return-the-turn practice.
 *
 * Proposed connections that need review: the relationship lenses (largely
 * invented, responsibility kept with the person interrupting while
 * accessibility and safety are acknowledged); the return-the-turn practice
 * and journal questions (clinical appropriateness); the When Interruption Is
 * Appropriate section as an editorial expansion of the source's brief
 * mentions; the Interrupter–Deflector distinction (on-topic interruption can
 * still prevent finishing).
 *
 * Source disagreements flagged (followed the editorial package throughout):
 * innocent intent vs. universal childhood deprivation of voice (package:
 * intent may be helpful, excited, hurried, controlling, habitual, unclear);
 * nervous-system speed / bodily tension / eventual illness (package removes);
 * dominance/disrespect exclusions without evidence (package lists functions
 * separately); recovery as prescribed indefinite listening (package: must
 * not require listening indefinitely to a hostile or monopolizing speaker).
 *
 * What was left out: universal childhood deprivation of voice; nervous
 * system / bodily / illness claims; medical predictions, bodily signatures,
 * fake scores, mind-reading, guaranteed outcomes; attachment-style claims;
 * claims that squirrel behavior proves reader history or motives; animal
 * biology, acquisition, survival, or care instructions; diagnosis or
 * clinical inference.
 *
 * What was preserved: the house full of conversations; the mistaken
 * inference that silence means agreement; Chatter the fictional squirrel and
 * the unfinished message; prediction, overlap, and redirection scenes; the
 * cooperative-overlap / necessary-intervention / facilitation / requested-
 * assistance distinction; accessibility needs and the right to limit a
 * hostile or monopolizing speaker; no identity-shaming; no prescribed
 * permanent silence; shared access, prediction-checking, memory supports,
 * real-time repair, explicit turn agreements.
 *
 * For the full recovery work (separate guide destinations, never inlined):
 *
 * - "Give the Floor Back"
 *   (recovery-chronic-interrupter-give-the-floor) — practical roadmap for
 *   noticing which interruption you use, stopping when you catch it,
 *   checking whether the person is finished, holding a thought without
 *   taking the floor, and agreeing on an accessible format.
 * - "I Know How Your Sentence Ends"
 *   (brutal-chronic-interrupter-sentence-ends) — satire on participating so
 *   enthusiastically that nobody else gets a turn.
 *
 * ===========================================================================
 * End of entry.
 * ===========================================================================
 */
