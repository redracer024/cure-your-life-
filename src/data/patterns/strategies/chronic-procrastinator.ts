import type { PatternEntry } from '../../../types/patterns';

// ---------------------------------------------------------------------------
// The Chronic Procrastinator — classic Pattern Dictionary record.
//
// NEEDS EDITORIAL REVIEW. Long-form classic entry derived from the attached
// long-form markdown ("The Chronic Procrastinator" draft), following the
// storage and rendering structure of the Classic Stonewaller and Avoider
// records (src/data/patterns/strategies/stonewaller.ts,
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
//     chronic-procrastinator record is published and carries no explicit
//     guide pointers, so it resolves to every published guide naming it —
//     the shared published seed pair that also serves neighboring records.
//     Nothing published changes.
//   - DRAFT companions named by the Classic manuscript (DEV-only, never
//     published, resolved via the draft registry in development):
//     Brutal "Tomorrow Has an Excellent Business Plan"
//     (brutal-procrastinator-excellent-business-plan, slug
//     tomorrow-has-an-excellent-business-plan, stage needs-review) and
//     Recovery "Name the Next Action. Do That Part."
//     (recovery-procrastinator-next-action, slug
//     name-the-next-action-do-that-part, stage needs-review). Both slugs,
//     titles, and patternIds (chronic-procrastinator) match the ledger; no
//     missing or mismatched destinations at the time of authoring.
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
// file's own "What I left out"): no nervous-system explanation, no body
// signatures, no childhood origin story, no universal fear claims, no fake
// scores, no guaranteed outcomes, no attachment-style claims. Tone layers
// (witty, brutal) are left empty: no approved tone copy exists for this
// pattern, and the canonical page renders its honest empty states instead of
// detouring. patternVoice and innerMonologue are omitted — the draft's
// self-talk lines are preserved in the serious profile instead — so the
// inner-voice panel stays honestly absent rather than half-rendered (same
// precedent as the Avoider classic). dayInTheLife is omitted: the draft's
// Recognition scene carries no timed intraday structure and none is
// invented; the scene is preserved in full in the serious profile.
// recoveryRoadmap is omitted per the integration directive: the standalone
// short roadmap stays out of this Classic page so the Recovery guide carries
// the longer sequence. The full Editorial Source Note is preserved as a
// comment at the bottom of this file for reviewers; it is never rendered.
//
// GENRE NOTE: the canonical chronic-procrastinator appears in exactly one
// handbook genre (escape-regulation, order 6), so this entry carries no
// genreEntryPoints — the shared canonical page already points every browse
// path at it. If the pattern ever joins a second genre, add entry points
// following src/data/patterns/strategies/self-abandoner.ts.
//
// DEV PREVIEW ONLY. This record is registered in src/data/patterns/index.ts
// behind the DEV gate, so the full draft never enters the production bundle.
// The published canonical seed record (chronic-procrastinator) is untouched:
// still published, still resolving to the shared published seed pair. This
// entry links BACK to the canonical record through the DEV-gated exact
// self-link in unifiedPatternSystem.
// ---------------------------------------------------------------------------

export const chronicProcrastinatorPattern: PatternEntry = {
  id: 'chronic-procrastinator',
  name: 'The Chronic Procrastinator',
  category: 'sub' as const,
  shortDescription: 'A recurring pattern of repeatedly delaying an intended or necessary task despite anticipating meaningful costs when some feasible action is available, often replacing task progress with preparation, diversion, or repeated promises to begin later.',
  coreBelief: '"Tomorrow has more time, better focus, and no uncomfortable relationship with the present moment — I will begin then."',
  protectiveStrategy: 'Writing "Do taxes" instead of "Find the W-2" so the task is a monument; researching the task instead of doing it; waiting for the right conditions (clean desk, right mood, delivered folder); staying busy with six other tasks; working only under pressure; promising to begin tomorrow — a direction, not a plan.',
  emotionalSignature: [
    'Busyness paired with stuckness: full days, untouched task.',
    'Relief and shame arriving together when the deadline does the starting.',
    'The task feeling heavier the longer it sits — a background hum becoming a foreground roar.',
    'Defensiveness when asked whether you started, with a detailed account of the research instead.',
    'Mystery about the delay: wanting to start, intending to start, the day passing untouched.',
    'Comfort in preparation that feels like progress without producing the result.',
    'Dread maturing into last-minute urgency, then survival rebranded as optimization.',
    'Erosion of trust in your own intentions — and in others\u2019 willingness to rely on them.',
  ],
  relationshipPattern: 'The Chronic Procrastinator builds a life of beautiful preparation: the color-coded list, the researched folder, the clean desk — and the undone thing at the center of all of it. A witness sees someone always about to start and rarely doing so, promises with a flexible relationship to time. The Chronic Procrastinator sees days when the conditions were not quite right, the energy not quite there, the folder not quite arrived. The gap between these two views is where the pattern lives.',
  bodyThemes: 'The source material for this pattern deliberately asserts no body-symptom claims: no nervous-system explanation and no bodily signatures are offered here. If anything physical comes up while reading — heaviness, restlessness, fatigue — those are observations, not evidence of a cause. They do not establish one psychological explanation, they do not explain medical symptoms, and persistent or concerning symptoms deserve appropriate professional attention.',
  commonLinkedSymptoms: [
    'The task framed large enough to justify not starting ("Do taxes" instead of "Find the W-2")',
    'Research replacing action: knowing a great deal about the task, less about having done it',
    'Waiting for the right conditions — clean desk, right mood, delivered folder — treated as prerequisites',
    'Busyness with other tasks providing movement without movement toward the intended one',
    'Delivery under pressure, with the rush doing the work earlier planning might have done',
    '"I\u2019ll start tomorrow" — a real day with no action attached to it',
    'The delay experienced as mysterious: the intention was there, the start was not',
    'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
  ],
  subPatterns: [
    {
      name: 'The Researcher',
      summary: 'Delaying action by learning more about the task. The research may be genuine. It may also be the activity that lets you feel productive without producing the result. The question is whether the research is advancing the task or replacing it.',
    },
    {
      name: 'The Conditional Starter',
      summary: 'Beginning only when conditions are right — clean desk, arrived folder, right mood, next week. The conditions may be real. They may also be the gatekeeper that never grants entry.',
    },
    {
      name: 'The Busy Detourer',
      summary: 'Avoiding the hard task by completing easier tasks. They may genuinely need doing. They have also provided evidence of movement without movement toward the thing you intended.',
    },
    {
      name: 'The Urgency Worker',
      summary: 'Completing the task under pressure. The result may be usable. The question is what the pressure cost — lost review time, rushed decisions, someone else\u2019s labor, avoidable stress — and whether the pattern repeats.',
    },
  ],
  whereItOftenStarts: [
    'Tasks tied to judgment, where beginning risks doing it badly — delay protects against the discomfort of starting.',
    'Unclear tasks where waiting feels safer than starting wrong — and the clarification never gets sought.',
    'A long practice of navigating overwhelming tasks with insufficient conditions, until postponement runs ahead of intention.',
    'Imposed or unfair tasks where delay is also resistance — the task may not genuinely be yours.',
    'Or none of these: no single origin covers every delay, and different postponements have different builders.',
  ],
  howItProtectsYou: 'The delay often does what it is supposed to do in the moment. It avoids the discomfort of beginning — the boring, difficult, or inadequacy-tinged first step. It preserves the possibility of a better attempt later. It postpones a decision that feels difficult or unclear.\n\nThere is a capacity underneath worth naming: the ability to prepare thoroughly, to care about doing the thing well, to sense when conditions genuinely matter. Used honestly, preparation serves the task — the folder ordered AND opened, the research read AND applied, the conditions named AND then begun-within. The problem is only when preparation stops serving the task and starts replacing it.',
  howItHurtsYouNow: 'The short-term benefit is purchased with a long-term cost: unfinished tasks, missed opportunities, and the erosion of your own trust in your intentions. The cost is also relational — people who rely on you learn that promises have a flexible relationship with time. They may stop asking. They may start chasing. Neither is good. And the pressure that finally forces completion gets misread as proof you work best under it, when the pressure was the consequence of the delay, not the method — survival accepted as proof of optimization.',
  seriousProfile: [
    'The to-do list is a work of literature. It has headings. It has subheadings. It has a color-coding system that took an afternoon to design and has not been used since. At the top of the list, in a font chosen for its motivational properties, is the word Taxes. The taxes are not done. The taxes have not been started. The taxes have, however, been researched. You have read three articles about the best way to organize tax documents. You have watched a video about common tax mistakes. You have ordered a folder for the tax documents. The folder has not arrived. The taxes cannot possibly begin until the folder arrives. The folder arrived on Tuesday. The taxes have not begun. You are not lazy. You have been busy. You have reorganized the desk, updated your calendar, researched software that might help you track your expenses, and read a long article about how successful people manage their time. You have done everything except the thing you said you would do. It is now Thursday. You will begin tomorrow. Tomorrow has more time, better focus, and no inconvenient relationship to the current moment. Tomorrow is, in fact, an excellent business plan. Sid, a fictional sloth, is available for consultation. He has been planning a move to the next cartoon branch for years. His relocation documents are beautifully organized. The branch remains unvisited. He has prepared a form for you to fill out. The form is titled Form to Request the Form. You have not filled it out yet. You are waiting for the right pen.',
    'What to look for: the task large enough to justify not starting — "Do taxes," "Get healthy" — monuments that impress and never answer the phone. Research replacing action. Waiting for the right conditions. Busyness with other things. Working best under pressure. Promising to begin tomorrow. Experiencing the delay as mysterious. What a witness might observe: a partner who notices you talk about the task often and do it rarely, and hears research where they asked about beginnings. A friend who notices full plans and short follow-through. A coworker who notices reliability at the last minute and unavailability before it. What you might be telling yourself: I\u2019ll start tomorrow; I need to get organized first; I work better under pressure; I just need the right approach; I don\u2019t know where to begin; I\u2019m not in the right headspace; I\u2019ll do it when things calm down; I\u2019ve been busy. A single delayed task does not make someone a Chronic Procrastinator. The pattern is repeated, semi-automatic, and costly — managing tasks by replacing progress with preparation, diversion, or repeated promises to begin later.',
    'One common loop: you decide to do your taxes. It is February; the deadline is April; there is plenty of time. You sit down, open the laptop, look at the tax software. You do not know which document goes where. You do not have the folder yet. You close the laptop — you will start when you have the folder and a clearer idea, and you order the folder. You have done something: the folder is on its way, the task is in progress, preparation standing in for progress. The folder arrives. You do not open it. You are busy; the taxes are on the list, the list is on the desk, the desk is clean, the taxes are not done. The story shifts: you work better under pressure; you will do them in March, when you have a full day, when the other project finishes. March arrives with researched software, read deductions, a reorganized folder — and no opened form. The weekend arrives with a cleaned apartment, errands, a film. Your partner asks; "Soon," you say; "the deadline is in three weeks"; "I know. I work better under pressure." They have heard this before — last year\u2019s extension, the missed extension, their help. The deadline approaches as a foreground roar; a weekend is cleared; the taxes are done in a rush with a mistake and a redone section, finished at midnight. Survival, accepted as proof of optimization — without comparing against what a less costly process might have produced, or noticing the pressure was the consequence, not the method. The loop could have been interrupted at several points: opening the software and identifying the first question without the folder; treating the folder as useful but not necessary; asking what the pressure cost last time; answering the partner honestly ("No. I\u2019ve been avoiding it. I\u2019m going to open the form now and do the first section"). Each is harder than the delay — tolerating beginning without the right conditions, mood, or folder. The sequence underneath: an intended task is identified, the task is framed as a large project, preparation, research, or conditions replace action, the task remains undone, the deadline or urgency forces completion, the result is attributed to pressure, and the next task begins with the same pattern.',
    'The pattern serves real functions: protecting against the discomfort of beginning, managing uncertainty, preserving the possibility of doing it well, habit, resistance to an imposed task — no single explanation is required, and one delay can be several of these at once. The pattern is not the same as a deliberate decision to wait on a real dependency with a plan; limited capacity from illness, disability, caregiving, or genuinely impossible constraints; a perfectionist standard that makes beginning feel unsafe; broad withdrawal from engagement (the delay here is selective — busy elsewhere, stuck here); diversion that displaces an experience rather than task progress; or overload where the work genuinely cannot fit. And sometimes the label is simply wrong: waiting on a government document that has not arrived, having done what you can, is a dependency — not procrastination. The next action is following up with the agency, not beginning the form.',
    'When delay is legitimate: missing resources — money, equipment, instruction, permission, access — make the next action obtaining the resource, not forcing the task. Illness, disability, or limited capacity make the delay a constraint, not a character flaw; the question is support and accommodation. Unclear requirements make clarifying the next action — the pattern applies where clarification is available and un-sought. Competing priorities can make deferral a reasonable allocation — the pattern applies where the task loses repeatedly to lower-priority activities. Real danger makes delay protective; the work is identifying what safety would look like, not forcing action without it. Ask instead: what is the actual barrier? Is the next action feasible with current resources? Is this a response to a real constraint, or a repeated avoidance of a step I could take? What would make the action possible?',
    'Variants matter. The researcher learns instead of beginning. The conditional starter waits for conditions that never grant entry. The busy detourer completes everything except the thing. The urgency worker lets pressure do the starting. And the lines blur with neighboring patterns: the Perfectionist delays because the standard is too high while this lens centers the delay itself; the Withdrawn One reduces participation broadly while procrastination stays selective; the Overloaded One faces commitments exceeding capacity while this pattern requires a feasible avoided action; the Chronic Escapist diverts from an experience while this lens centers delayed task progress; the Screen Addict\u2019s overrunning use can be one diversion among many. Lookalikes — a genuine decision to wait with a named dependency and a plan, a clear refusal openly stated, a limitation that cannot be overcome, a task that is not yours and gets declined or renegotiated — are not the pattern. Sometimes the label is wrong the other way too: delaying a report for data a colleague has not sent, after following up twice, is a dependency — escalate or revise the timeline rather than beginning without the data.',
    'With a partner, the Chronic Procrastinator may be experienced as unreliable — the task promised, not done, the promises heard before, the asking turning into chasing or self-service. With a friend, full of plans and short on follow-through, busy and stuck, the friendship one-sided without selfishness — need never shown. In families, always about to handle something, the household learning to remind, follow up, or do it themselves. At work, reliable at the last minute and mysterious before it, pressure doing the work planning might have done — costly for everyone. A note on responsibility: if you receive the delay, you can make room, ask clear questions, accept realistic timelines, and set your own limits — but you cannot force someone to act; the choice of the next action is theirs. A note on safety: where delay is punished or choices restricted through threats or control, prioritize safety and support; the pattern requires room to choose, and if that room is not there the work is different.',
    'For the full companion work — separate guide destinations, never inlined here: \u2018Name the Next Action. Do That Part.\u2019 (the practical recovery roadmap for identifying the actual barrier, replacing the project with a next action, making room instead of imagining time, and defining continuation as well as initiation) and \u2018Tomorrow Has an Excellent Business Plan\u2019 (satire — a dry, deliberately exaggerated look at preparing forever for an action scheduled in another century, meant to make you laugh at the pattern so you can see it more clearly).',
  ],
  wittyProfile: {
    paragraphs: [],
  },
  brutalProfile: [],
  resetProtocol: {
    title: 'The next action',
    steps: [
      'Name the project honestly, then shrink it: "The project is [the large task]. The next action is [one concrete step]." Not the monument — the action: "Open the form." "Find the document." "Make the call."',
      'Check whether that action is feasible right now: do you have it, or can you get it? If not, the next action becomes obtaining the resource, requesting support, revising the scope, or honestly declining.',
      'Choose a specific time — not tomorrow, a time: "Tuesday at 10:00." "After lunch." "Before the meeting." Tomorrow is a direction; a time is a plan.',
      'Do the action even if the mood has not arrived and the conditions are imperfect. The action is the point — Sid the sloth never found the right pen, and the form never needed one.',
      'Define the continuation before you stop: what comes next, where will you leave the work, how will you resume? Completion matters alongside initiation.',
      'Update the people affected with the accurate status and one feasible commitment. Do not say nearly done when you have not started — say what is true and what comes next.',
    ],
  },
  boundaryPractice: {
    title: 'Feasible agreements with time',
    items: [
      'Replace "soon" with a time and a part: "I haven\u2019t started. I can do this part tomorrow, and we need to discuss the rest."',
      'Name the actual barrier out loud before negotiating the timeline — a dependency, a missing resource, overwhelm, or avoidance.',
      'Where a dependency is real, attach the follow-up: who you asked, when, and when you will escalate — then revise the timeline openly.',
      'A clear refusal is information: declining openly with accepted consequences is a decision, not procrastination.',
      'Where capacity is genuinely limited — illness, disability, caregiving, impossible constraints — ask for support and accommodation, not self-blame.',
      'Where delay is punished or choices are restricted by threats or control, planning for safety comes before any starting practice.',
    ],
  },
  journalPrompts: [
    '"What task have I been delaying? What is the actual barrier?"',
    '"What is the next concrete action — not the project, the action?"',
    '"What would make that action feasible? Do I have it? Can I get it?"',
    '"If I started, what would I be afraid would happen? What is the evidence for that fear?"',
    '"What did the delay cost me — time, money, opportunity, trust?"',
    '"What did the delay protect me from — conflict, overwhelm, uncertainty, a decision?"',
    '"What would it look like to take one small step today — not the whole task, just the next action?"',
  ],
  quizAnswerPhrases: [
    'I delay tasks I intend to do even when delay will cost me.',
    'I research the task instead of starting it.',
    'I wait for the right conditions before I begin.',
    'I stay busy with other tasks while the important one sits.',
    'I only finish when pressure forces me to.',
    'I promise myself I will start tomorrow, repeatedly.',
    'I frame tasks so largely that starting feels impossible.',
    'I feel relief and shame together when the deadline arrives.',
    'I describe preparation as progress on tasks I have not begun.',
    'People who rely on me have learned my timelines flex.',
  ],
  patternPairings: [
    { pairedPatternId: 'perfectionist', pairsWith: 'The Perfectionist', looksLike: 'The Perfectionist delays because the standard is too high — beginning or finishing feels unsafe unless it can be flawless. The Chronic Procrastinator delays the task itself, which can happen with no demanding standard in sight. The two can overlap: fear of a result not good enough can power the postponement.\n\nOne person can do both. The question is whether the delay would vanish if the standard dropped, or whether the next action would still sit untouched.' },
    { pairedPatternId: 'overloaded-one', pairsWith: 'The Overloaded One', looksLike: 'The Overloaded One has commitments exceeding capacity — the requested work genuinely may not fit. The Chronic Procrastinator has a feasible action available and repeatedly avoids it. Overload can coexist with avoidance, and telling them apart changes the remedy: capacity needs renegotiation, while avoidance needs one concrete beginning.\n\nOne person can do both. The question is whether the work cannot fit, or whether the fitting step is being refused.' },
    { pairedPatternId: 'avoidant-one', pairsWith: 'The Avoidant One', looksLike: 'The Avoidant One keeps closeness itself at a distance — plans unclaimed, disclosures weather-reported, exits manufactured. The Chronic Procrastinator delays a specific task while possibly staying active and engaged everywhere else. Both postpone, but the Avoidant One postpones people and the Procrastinator postpones tasks.\n\nOne person can do both. The question is whether what sits untouched is a relationship or a next action.' },
  ],
  safetyGuardrail: 'Not every delay is procrastination, and starting practice never requires acting in unsafe conditions. Missing resources, illness, disability, genuine limitation, unclear requirements, competing priorities, and real danger each have their own remedies — support, accommodation, clarification, honest refusal, or protection — not self-blame. If delay is punished or choices are restricted through threats or control, prioritize safety and support: the pattern requires room to choose, and where that room is absent the work is different. Persistent, severe, or concerning symptoms deserve professional evaluation; immediate danger requires safety-oriented action.',
  color: '#8FB996',
  glowColor: 'rgba(143, 185, 150, 0.15)',
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'An intended or necessary task is identified: taxes in February, a report, a call — with a real deadline and a feasible first step.' },
    { stage: 'belief', label: 'Core Belief', value: 'Tomorrow has more time, better focus, and no uncomfortable relationship with the present — beginning then will be easier.' },
    { stage: 'trigger', label: 'Trigger', value: 'The first contact with the task: not knowing which document goes where, the folder not yet arrived, the process unclear.' },
    { stage: 'thought', label: 'Automatic Thought', value: '"I need the right conditions first." Preparation, research, or waiting replaces the concrete beginning.' },
    { stage: 'behavior', label: 'Behavior', value: 'Reorganizing, researching, cleaning, promising — everything except the thing: the folder ordered but unopened, the form unbegun.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Discomfort avoided, possibility preserved: the task can still be done well, later, under better conditions.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'The deadline does the starting at maximum cost — rushed work, redone sections, someone else\u2019s labor — and trust in your own intentions erodes.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'Survival is rebranded as optimization — "I work best under pressure" — and the next task begins with the same pattern.' },
  ],
  strengths: [
    'A genuine capacity for preparation: thoroughness, care about quality, and sensitivity to conditions that truly matter.',
    'The ability to sense overwhelm early — the same signal that currently triggers delay can trigger naming the barrier instead.',
    'Follow-through under pressure, which — redirected one week earlier — becomes reliability without the roar.',
  ],
  whatItIsNot: [
    'It is not a deliberate decision to wait: a real dependency, risk, or higher priority chosen with awareness of the cost is a decision, not covert failure to act.',
    'It is not limited capacity: illness, disability, caregiving, or genuinely impossible constraints make delay a response to limitation — the remedy is support, not self-blame.',
    'It is not perfectionism by itself: rigid standards can make starting feel unsafe, but delay can occur without any demanding standard.',
    'It is not broad withdrawal: staying active and engaged elsewhere while one task sits untouched is selective delay, not disengagement.',
    'It is not overload by itself: commitments genuinely exceeding capacity need renegotiation — the pattern additionally requires a feasible action being avoided.',
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The Chronic Procrastinator may be experienced by a partner as unreliable — the task promised, not done, the promises heard before, the partner learning to ask earlier, follow up, or do it themselves.\n\nWhat the partner should notice: are you asking for a status update, or chasing? Have you made a specific request that can be answered? Do you accept a realistic timeline, or treat any delay as failure? What the Chronic Procrastinator should notice: are you telling the truth about progress — or letting them believe it is nearly done when it has not started? What would "I haven\u2019t started. I can do this part tomorrow" cost, said plainly?' },
    { context: 'friendships', title: 'Friendships', description: 'The Chronic Procrastinator may be full of plans and short on follow-through — busy and stuck at once, the friendship becoming one-sided without selfishness, because what is actually happening was never shown.\n\nWhat the friend should notice: do you know what your friend is actually working on, or only what they promised? Have they seemed overwhelmed underneath the "starting soon"? What the Chronic Procrastinator should notice: are you giving your friend the information they need to be a good friend to you? What would "I haven\u2019t started. I\u2019m struggling with this" feel like, said plainly?' },
    { context: 'family', title: 'Family', description: 'In families, the Chronic Procrastinator may be the one always about to handle something — the household learning to remind, follow up, or do it themselves, the pattern becoming a reliable source of tension.\n\nWhat the family member should notice: do you know what this person is actually doing, or only what they promised? Have you made room for their process, or assumed your timeline is the only one? What the Chronic Procrastinator should notice: what are you protecting your family from — or yourself from within it? What would saying what you are actually doing cost — would it be safe, and worth it?' },
    { context: 'work', title: 'Work', description: 'At work, the Chronic Procrastinator may deliver under pressure and stay unavailable before it — mysterious in the weeks before, reliable at the last minute, pressure doing the work earlier planning might have done.\n\nWhat the coworker should notice: do you know what this person is actually working on, or only what they promised? Have they seemed overwhelmed? What the Chronic Procrastinator should notice: are you letting coworkers plan around a version of you that isn\u2019t accurate? What would an honest status plus one feasible next commitment change?' },
  ],
  originalQuotes: [
    'The project is taxes. The next action is opening the form.',
    'Tomorrow is a direction, not a plan — name the time.',
    'I haven\u2019t started. I can do this part tomorrow.',
    'Form to Request the Form — still waiting for the right pen.',
  ],
};

/*
 * ===========================================================================
 * EDITORIAL SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved from the source file. Never rendered.
 * ===========================================================================
 *
 * Material from the editorial package (BodySignal_Chronic_Procrastinator_Editorial_Package.md):
 *
 * - The canonical definition: "Repeatedly delaying an intended or necessary
 *   task despite anticipating meaningful costs, where some feasible action
 *   is available, often replacing task progress with preparation, diversion,
 *   or repeated promises to begin later."
 * - The phrase "feasible action" as the distinguishing condition.
 * - The distinction from adjacent patterns: Perfectionist, Withdrawn One,
 *   Overloaded One, Chronic Escapist, Screen Addict, Deliberate
 *   postponement.
 * - The constraints: missing resources, illness, disability, dependence on
 *   others, unclear requirements, competing priorities, real danger.
 * - The recovery principle: identify the actual barrier, replace the
 *   project with a next action, make room instead of imagining time, define
 *   continuation as well as initiation.
 * - The animal: Sid, a fictional sloth supervising a cartoon
 *   branch-planning office. No claims about sloth metabolism, fear, natural
 *   inactivity, handling, or keeping wildlife.
 * - The scenes: the permanent to-do list, research replacing action,
 *   waiting for an ideal mood, last-minute urgency, Sid's indefinitely
 *   deferred move, the next-branch imagery.
 *
 * Editorial decisions:
 *
 * - Kept the opening scene and the loop incident grounded in a concrete,
 *   relatable task (taxes), as requested.
 * - Preserved the Chronic Procrastinator vs. Avoider boundary as the draft
 *   draws it (topic-sidestep vs. task-delay) without promoting the Avoider
 *   to a primary distinction the package does not make; package neighbors
 *   are Perfectionist, Withdrawn One, Overloaded One, Chronic Escapist,
 *   Screen Addict, Deliberate postponement.
 * - Contrasted the pattern with deliberate postponement as the lookalike.
 * - Left room for overload, refusal, and exits for safety in When Delay Is
 *   Legitimate.
 * - Kept possible motives separate from observed behavior throughout.
 * - Kept the longer recovery work in the Recovery guide, not in this
 *   article.
 * - The standalone short roadmap is deliberately omitted from this Classic
 *   page per the integration directive; the Recovery guide carries the
 *   longer sequence.
 *
 * Scenes invented (illustrative, not sourced — everyday life, no specific
 * person): the specific tax incident and the folder that arrives unopened;
 * the research about tax software and deductions; the partner's question
 * and the missed extension; the relationship lenses for friend, family
 * member, and coworker; the journal questions and the next-action practice.
 *
 * Proposed connections that need review: the relationship lenses (largely
 * invented; responsibility kept with the person delaying while constraints
 * and coercion are acknowledged); the next-action practice and journal
 * questions (clinical appropriateness); the When Delay Is Legitimate
 * section as an editorial expansion of the source's brief mentions on
 * missing resources, illness, disability, and real danger.
 *
 * What was left out: the automatic childhood punishment story; the
 * nervous-system explanation and body-signature claims; universal fear
 * claims; claims that all delayed work is mediocre; guaranteed abandonment;
 * assurances that starting will always be safe; fake scores, thought
 * reading, and unsafe permission to finish badly; attachment-style claims.
 *
 * What was preserved: the permanent to-do list and the grand task; research
 * replacing action; waiting for an ideal mood; last-minute urgency; Sid the
 * fictional sloth and the next-branch imagery; the project vs. next-action
 * distinction; acknowledgement of constraints and legitimate delay;
 * rejection of identity-shaming; rejection of prescribed outcomes.
 *
 * For the full recovery work (separate guide destinations, never inlined):
 *
 * - "Name the Next Action. Do That Part."
 *   (recovery-procrastinator-next-action) — practical roadmap for
 *   identifying the actual barrier, replacing the project with a next
 *   action, making room instead of imagining time, defining continuation as
 *   well as initiation.
 * - "Tomorrow Has an Excellent Business Plan"
 *   (brutal-procrastinator-excellent-business-plan) — satire on preparing
 *   forever for an action scheduled in another century.
 *
 * ===========================================================================
 * End of entry.
 * ===========================================================================
 */
