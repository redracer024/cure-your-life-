import type { PatternEntry } from '../../../types/patterns';
import { peoplePleaserPattern } from './people-pleaser';

// ---------------------------------------------------------------------------
// The People-Pleaser — EXPANDED Classic preview.
//
// NEEDS EDITORIAL REVIEW. DEV-only expansion of the existing published
// classic entry (src/data/patterns/strategies/people-pleaser.ts) with the
// long-form Classic Entry draft ("The People-Pleaser — Classic Entry").
//
// Wiring (same preview precedent as the Self-Abandoner and Avoider classics):
// this module is registered in src/data/patterns/index.ts behind the DEV
// gate INSTEAD of the base record (same id 'people-pleaser', so no duplicate
// and no map change — the existing exact self-link for people-pleaser keeps
// covering the registry in every build). The base file is untouched and
// ships to production as before; this expanded prose never enters the
// production bundle.
//
// What is kept verbatim from the base record (spread below): id, name,
// category, shortDescription (cards + search), coreBelief,
// protectiveStrategy, emotionalSignature, relationshipPattern, bodyThemes,
// commonLinkedSymptoms, subPatterns, whereItOftenStarts, howItProtectsYou,
// howItHurtsYouNow, wittyProfile, brutalProfile (approved tone copy),
// resetProtocol, boundaryPractice, quizAnswerPhrases, patternPairings, color,
// glowColor, safetyGuardrail. Overridden only where the draft article adds
// reader-facing sections the base does not render: seriousProfile (base
// paragraphs kept first, article paragraphs appended), dayInTheLife,
// patternLoop, relationshipLenses, recoveryRoadmap, whatItIsNot, strengths,
// innerMonologue, originalQuotes, and journalPrompts (the article's seven
// Reflection-and-Practice questions; the base seven remain in the base file
// and in production).
//
// Guide destinations (verified against content-import/pattern-handbooks/
// editorial-status.json; any mismatch is flagged here, never silently
// absorbed):
//   - PUBLISHED wiring (unchanged, ships as before): the canonical
//     people-pleaser record carries no explicit guide pointers, so it
//     resolves to every published guide naming it — the shared published
//     seed pair ALSO serving the Self-Abandoner: Brutal "How to Disappear
//     Politely" (brutal-self-abandoner) and Recovery "Coming Back to
//     Yourself" (recovery-self-abandoner).
//   - DRAFT companions named by the Classic manuscript (DEV-only, never
//     published, resolved via the draft registry in development):
//     Brutal "Sure, Whatever You Want" (brutal-people-pleaser-waffles, slug
//     sure-whatever-you-want, stage approved) and Recovery "Waffles' Guide
//     to Having a Damn Preference"
//     (recovery-people-pleaser-waffles, slug
//     waffles-guide-to-having-a-damn-preference, stage approved). Both
//     slugs, titles, and patternIds (people-pleaser) match the ledger; no
//     missing or mismatched destinations at the time of authoring.
// The entry names the draft companions as further reading only; it does not
// duplicate their prose.
//
// GENRE NOTE: the canonical people-pleaser appears in exactly one handbook
// genre (caretaking-approval, order 2), so this entry carries no
// genreEntryPoints — the shared canonical page already points the browse
// path at it. The draft's "Where this shows up" pointer copy (2 Caretaking
// & Approval, 5 Shame & Performance, 8 Identity & Visibility) is preserved
// as a serious-profile paragraph below rather than as cards, because only
// the caretaking genre names this pattern and cards must name real member
// genres.
//
// Deliberately omitted where the source gives no support (per the source
// file's own "What I left out"): no nervous-system profile, no symptom
// listings, no origin story beyond the base record's own list, no Martyr
// sub-patterns. Waffles the Border Collie is preserved as the fictional
// narrative device from the approved copy; no claims about what the dog's
// behavior proves about human psychology. The full Source Note from the
// draft is preserved as a comment at the bottom of this file for reviewers;
// it is never rendered.
// ---------------------------------------------------------------------------

export const peoplePleaserClassicPattern: PatternEntry = {
  ...peoplePleaserPattern,
  seriousProfile: [
    ...peoplePleaserPattern.seriousProfile,
    'Recognition — a day in the life: the meeting starts in four minutes and you have already read the room. At 9:02 AM your manager asks for concerns about the timeline; you have one, you have done the math, and what you say is "I think it is doable if we stay focused." At 10:30 AM a coworker asks you to review their report — not your job, not adjacent to it — and saying no feels like kicking someone already down, so you say "Yeah, send it over." At 1:00 PM a friend confirms Saturday plans you said yes to three weeks ago while tired; you are exhausted and need the weekend alone, but the thought of her disappointment is too much, so you type "Yes! Can\'t wait!" At 3:30 PM your partner vents about their bad day; you had one too, and yours goes into the waiting room where your needs have been sitting for years, reading old magazines. At 6:00 PM "whatever you\'re in the mood for" arrives before you have checked what you want — because somewhere along the way it stopped being a deflection and became the actual answer. At 11:00 PM the inventory: each time, a split second before the answer when something in you knew what you thought — and each time, edited out before it could reach your mouth.',
    'What to look for: "whatever you want" arriving before you have checked what you want; yes arriving before the question is finished; apologies as punctuation; reading the room before reading yourself; laughing at jokes that sting; feeling responsible for other people\'s emotions; resentment without a traceable cause; no longer knowing what you would choose unwatched. What a witness might observe: no strong opinions, agreement with whoever spoke last, "I\'m fine" in a tone that suggests otherwise, tasks absorbed without pushback, the family shock absorber who never causes trouble. What you might be telling yourself: it\'s not a big deal; I don\'t want to make things awkward; they\'ve had a harder day; I can handle it; it\'s easier to agree; they\'ll be disappointed; I don\'t want to be difficult; I should be grateful; others have it worse; I\'m fine. A single accommodation is not the pattern. The pattern is repeated, semi-automatic self-editing that consistently leaves you out of your own life.',
    'One common loop: a friend asks you to help them move on Saturday — a whole apartment, a third-floor walk-up, a truck at 8 AM — and before you have checked your calendar, your energy, or your desire, "Yeah, of course! Happy to help!" is already out. Their face lights up; the discomfort of the yes is replaced by the comfort of having made someone happy. By Wednesday you dread Saturday and the yes quietly becomes a maybe; Friday night you text "I\'m so sorry — I\'m not feeling great," which is not exactly a lie but is not the reason — the reason is you never wanted to do it, and the new story makes you look less selfish. Relief, plus a small sinking feeling. Three weeks later you say yes to a smaller favor and resent the whole ride; six months later they have stopped asking, because they learned your yes is unreliable — not from deception, but because the truth about what you want was never in it. The sequence underneath: ask arrives, yes before checking, relief, cost surfaces, story changes to make the exit sound better, new story delivered, relief plus guilt, others learn not to trust the yes, the next request begins with less trust.',
    'The loop could be interrupted at several points: a narrower offer at the start ("I can\'t do the whole day, but I could help for a couple of hours in the morning"); correcting the yes before inventing the excuse ("I know I said yes, but I don\'t have the energy for a full day — can I help for part of it?"); noticing the impulse to dress the reason up; or telling the smaller truth late rather than never ("I\'m not feeling well, and also — I don\'t think I want to do the move"). Each is harder than the edited yes, because each requires being seen as someone with limits. The edit is easier in the moment, and it is what makes the next moment harder. The original issue — you did not want to spend Saturday moving — never changed. It became invisible, even to you.',
    'Variants matter. The Automatic Agreer never lets disagreement reach the starting line. The Preemptive Softener hedges every opinion before disapproval can arrive. The Mood-Manager treats another person\'s mood as a personal deliverable. The Approval Auditor replays interactions for signs of disapproval that must be prevented. And the lines blur with neighboring patterns: the Self-Abandoner leaves their own preference out of the decision while the People-Pleaser actively edits for approval; the Martyr\'s unspoken sacrifice can become a debt while people-pleasing stays focused on managing approval; the Invisible One reduces signal ("don\'t notice me") while the People-Pleaser adjusts toward the other ("notice the version of me that will be easiest to keep"); the Over-Responsible One assumes blame while the People-Pleaser self-edits for approval; the Boundary-Less One struggles with limits while the People-Pleaser edits the self to manage approval. One ordinary favor shows all three lenses at once: the People-Pleaser says "Happy to help!" to preserve the friendship, the Self-Abandoner says "Yeah, sure" without consulting themselves at all, the Martyr says "I\'ll be there" as a sacrifice that will later invoice. Lookalikes — going along when you genuinely do not care, a chosen accommodation with known cost, tact as choosing battles — are not the pattern, and the label is wrong wherever the editing is occasional, costless, or consciously chosen.',
    'Where this shows up: 2 · Caretaking & Approval — the report taken on, the mood absorbed, your own workload and hard day never mentioned (see What It Protects and What It Costs and the Relationship Lenses). 5 · Shame & Performance — preference feeling like difficulty, self-editing as active work (see the Loop and Reflection and Practice). 8 · Identity & Visibility — no longer asking what you want, unsure whether the preferences are lost or only unchecked (see Variants and the journal prompts). A note on limits: a chosen accommodation with known cost is a deliberate decision, not self-erasure; where disagreement is punished or options are restricted by threat or control, accommodation is survival and the work is safety and support; illness, poverty, and dependent care genuinely constrain what is feasible. Ask what room you actually had, where you used it, and what the smallest feasible action including you would be.',
    'For the full companion work — separate guide destinations, never inlined here: Brutal \'Sure, Whatever You Want\' (satirical recognition) and Recovery \'Waffles\' Guide to Having a Damn Preference\' (saying no, surviving disappointment, becoming a person again).',
  ],
  dayInTheLife: [
    { timeLabel: '9:02 AM', title: 'The timeline concern', narrative: 'Your manager asks if anyone has concerns about the timeline. You have one. You have done the math. What you say is: "I think it\'s doable if we stay focused." Everyone nods. Your concern becomes a private resident of your chest, where it will live rent-free for three weeks.' },
    { timeLabel: '10:30 AM', title: 'The report', narrative: 'A coworker asks you to review their report. Not your job, not adjacent to it — but they have had a hard week, and saying no feels like kicking someone already down. You say: "Yeah, send it over." You will not mention your own work, your backlog, or the hour that belonged to you.' },
    { timeLabel: '1:00 PM', title: 'The Saturday plan', narrative: 'A friend texts: "Are we still on for Saturday?" You said yes three weeks ago while tired. You are exhausted and need the weekend alone — but the thought of disappointing her, of the small pause you will read as hurt, is too much. You type: "Yes! Can\'t wait!" Present but not fully there by 4 PM; resentful, then guilty for resenting, by 5.' },
    { timeLabel: '3:30 PM', title: 'The hard day, swallowed', narrative: 'Your partner calls, needing to vent about their bad day. You listen, make the right sounds, offer perspective. Your own bad day — the hard conversation, the unvoiced timeline concern, the building headache — goes unmentioned into the waiting room where your needs have sat for years.' },
    { timeLabel: '6:00 PM', title: 'Whatever you want', narrative: 'Your partner asks what you want for dinner. You used to know. Somewhere along the way "whatever you want" became the default answer, then the actual answer, and now finding the preference feels like searching for a stranger. "Whatever you\'re in the mood for." They sigh, tired of choosing.' },
    { timeLabel: '11:00 PM', title: 'Inventory', narrative: 'Lying in bed: the timeline concern unvoiced, the report accepted, the Saturday confirmed, your own day swallowed, yes after yes after whatever-you-want. Each time, the split second before the answer when something in you knew — edited out before it reached your mouth. Very good at being easy to love. Very, very tired.' },
  ],
  patternLoop: [
    { stage: 'origin', label: 'Origin', value: 'A request arrives that costs something real: a Saturday, an hour, a preference, a limit — and answering honestly would risk disappointment.' },
    { stage: 'belief', label: 'Core Belief', value: 'If I keep them happy, maybe everything will be okay — and the edited version of me is easier to love.' },
    { stage: 'trigger', label: 'Trigger', value: 'A direct ask with a hopeful face: can you help, can you take this on, are we still on, what do you want.' },
    { stage: 'thought', label: 'Automatic Thought', value: '"What answer would be easiest?" The room is read, the answer edited, before the preference is even checked.' },
    { stage: 'behavior', label: 'Behavior', value: 'The automatic yes — "Happy to help!", "Totally", "Whatever you want" — then the slow dread and the softer story prepared for the exit.' },
    { stage: 'reward', label: 'Short-Term Reward', value: 'Warmth and relief: they are pleased, no conflict, no disappointment yet. The trade feels worth it.' },
    { stage: 'cost', label: 'Long-Term Cost', value: 'Unwanted plans accumulate, the exit story misleads, others learn the yes is unreliable — and the preference erodes until "what do I want" has no answer.' },
    { stage: 'reinforce', label: 'Reinforced Belief', value: 'When the edit works, the reflex arrives faster — until the unedited version feels like a stranger and ease feels like identity.' },
  ],
  relationshipLenses: [
    { context: 'partnership', title: 'Partnership', description: 'The People-Pleaser can create a relationship that feels harmonious but not fully real: agreeable, easy, always fine — ease purchased with a hidden cost, until the partner feels they live with a version designed to be easy to love rather than the person themselves.\n\nWhat the partner should notice: do you know what your partner actually wants — not what they agreed to, but what they would choose? Have you asked, and made room for the answer? Do you notice "whatever you want" meaning "I don\'t know how to say what I want"? What the People-Pleaser should notice: are you letting them plan around an inaccurate version of you? What would saying what you want — as information, not demand — actually cost, including letting them be disappointed?' },
    { context: 'friendships', title: 'Friendships', description: 'The People-Pleaser is often a wonderful friend — attentive, generous, always available. Over time the friendship can become one-sided, not from the friend\'s selfishness but because need was never shown and struggle never named.\n\nWhat the friend should notice: do you only know what they agreed to? Have you noticed they never ask for anything, deflect with "fine" and "busy", or laugh a little too hard at jokes that sting? What the People-Pleaser should notice: are you giving your friend what they need to be a good friend to you? What would asking for something — support, company, a conversation — feel like without dressing it as a favor?' },
    { context: 'family', title: 'Family', description: 'In families, the People-Pleaser may play a role — the easy one, the peace-keeper, the one who doesn\'t cause trouble — so long that the editing looks like personality. The family may never notice the cost because the smoothing never stops.\n\nWhat the family member should notice: do you know what this person actually wants, or only what they agreed to? Have you assumed silence means consent, or asked what they need? What the People-Pleaser should notice: what are you protecting your family from — or yourself from within it? Would saying what you wanted be safe, and would it be worth it?' },
    { context: 'work', title: 'Work', description: 'At work, the People-Pleaser may be the reliable one — tasks absorbed without complaint, never pushing back, praised as a team player while overlooked for advancement: too valuable where they are, never having advocated for themselves.\n\nWhat the coworker should notice: do you know what they want from their job, or only what they agreed to? Have you checked their workload instead of assuming no complaint means fine? What the People-Pleaser should notice: are you letting others plan around an unsustainable version of you? What would "I can\'t take that on right now" sound like — not as refusal, but as information?' },
  ],
  recoveryRoadmap: [
    {
      stage: 1,
      title: 'Notice the Impulse',
      goal: 'Catch the edit before the answer leaves your mouth.',
      description: 'When a request arrives, notice the moment before you answer. Are you about to say yes, or about to say what you actually want? Nothing is fixed in this stage; the win is only that the reflex stops firing unanswered, and the impulse becomes visible while there is still time to choose differently.',
      practice: 'Before answering one request today, pause and name which version arrived first — the preference or the edit.',
    },
    {
      stage: 2,
      title: 'Find the Preference',
      goal: 'Recover the ability to know what you want, starting where nothing is at stake.',
      description: 'If you don\'t know what you want, start small: music, food, one hour. Notice what you enjoyed, disliked, or felt neutral about. Small, repeated acts of noticing rebuild the channel that years of overriding wore thin.',
      practice: 'Choose one small thing today — a meal, a song, a ten-minute walk — and notice your actual response to it.',
    },
    {
      stage: 3,
      title: 'Use the Third Option',
      goal: 'Stop forcing every question into yes-or-no.',
      description: '"I need a minute." "I\'m not sure yet." "Let me think about it." The third option buys the space the reflex used to fill with agreement. It is not refusal and not promise — it is room, and room is where a real answer can form instead of the fastest one.',
      practice: 'Replace one instant yes this week with "let me think about it" — then actually think about it.',
    },
    {
      stage: 4,
      title: 'Tell the Smaller Truth',
      goal: 'Say one ordinary preference out loud and let it stand.',
      description: '"I\'d rather stay home." "I prefer this." "I don\'t enjoy that." The point is not the content but the repetition — being ordinary, out loud, without apology or decoration. Each small truth makes the next one cheaper.',
      practice: 'State one low-stakes preference today without softening it, explaining it, or taking it back.',
    },
    {
      stage: 5,
      title: 'Make the Narrower Offer',
      goal: 'Turn the automatic yes into a yes with a shape.',
      description: '"I can help for an hour, but I can\'t take the whole thing on." "I can do Saturday morning, but I need the afternoon." A narrower offer is not rejection: it gives accurate information about capacity and a way to participate without disappearing.',
      practice: 'Replace one whole-thing yes this week with a narrower offer that includes your energy and willingness.',
    },
    {
      stage: 6,
      title: 'Correct It Sooner',
      goal: 'Shorten the distance between the edit and the correction.',
      description: 'You will still self-edit sometimes. A preference stated five minutes late beats one never stated: "I gave you the wrong impression. Here\'s what I actually want." Then ask the two questions — what was I trying to avoid, and what did they have to decide without accurate information?',
      practice: 'Correct one recent edit this week, however small, using the correction script.',
    },
    {
      stage: 7,
      title: 'Let the Consequence Exist',
      goal: 'Tolerate disappointment instead of pre-paying for it with yourself.',
      description: 'The truth has consequences: someone may be disappointed or surprised. The edit only postpones those consequences — and usually makes them worse, with interest. Someone may even prefer the edited version; that is useful information about them, not a verdict on you.',
      practice: 'After one honest answer, sit with any discomfort for ten minutes instead of repairing it with a concession.',
    },
    {
      stage: 8,
      title: 'Rebuild With Boring Consistency',
      goal: 'Become someone whose yes can be relied on — including by you.',
      description: 'Do what you said you would do. Answer the same question the same way tomorrow. Show up. Trust — from others and from yourself — is built through repetition, not confession. People used to the agreeing version may need time to adjust to one with preferences; you can only stay honest and let them respond.',
      practice: 'Keep one stated preference consistent across the whole week and notice what the maintenance no longer costs.',
    },
  ],
  whatItIsNot: [
    'It is not a genuine preference for going along: sometimes you really do not care where to eat, and an accommodation that costs nothing is not self-erasure.',
    'It is not a chosen accommodation: knowing what you give up, why, with a review point and a nameable cost is a deliberate decision, not the pattern.',
    'It is not tact: choosing battles and declining to share an opinion that would only create noise is judgment, not erasure — unless the editing becomes the pattern that costs you what you want.',
    'It is not acting within limited options: where disagreement is punished or choices are restricted by threat or control, accommodation is survival, and the work is safety and support. See the legitimate-limits section of the article.',
  ],
  strengths: [
    'Attention to what others need — usable for including your own needs in the same decision instead of leaving them out.',
    'A genuine capacity for kindness, flexibility, and tact: accommodation made by choice, with the self still represented, is a strength.',
    'Willingness to correct the record — "I gave you the wrong impression" — which is how trust is rebuilt, with others and with yourself.',
  ],
  innerMonologue: [
    'It\'s not a big deal.',
    'I don\'t want to make things awkward.',
    'They\'ve had a harder day than me.',
    'I can handle it.',
    'It\'s easier to just agree.',
    'If I say what I want, they\'ll be disappointed.',
    'I don\'t want to be difficult.',
    'I should be grateful.',
    'Other people have it worse.',
    'I\'m fine.',
  ],
  originalQuotes: [
    'Whatever you want.',
    'No, you\'re good.',
    'Totally.',
    'I gave you the wrong impression. Here\'s what I actually want.',
    'Was I still represented in the decision?',
  ],
  journalPrompts: [
    '"What did I want in a recent decision, and did I say so? What happened?"',
    '"What am I currently giving or agreeing to that I did not choose — or that I chose without including myself?"',
    '"If I said what I actually wanted, what would I be afraid would happen? What is the evidence for that fear?"',
    '"When did I first learn that my preferences were a burden? Was that lesson accurate then? Is it accurate now?"',
    '"What would it feel like to be in a decision — not just present for it, but actually in it?"',
    '"What is one thing I stopped doing because someone else didn\'t value it? Do I miss it?"',
    '"If I stopped saying \'whatever you want\' — what would I say instead?"',
  ],
};

/*
 * ===========================================================================
 * SOURCE NOTE — for reviewers. The reader entry ends above.
 * Preserved from the draft Classic Entry. Never rendered.
 * ===========================================================================
 *
 * Material from the canonical record (strategies/people-pleaser.ts) — kept
 * verbatim in the base fields above: the definition (self-editing and
 * accommodation to preserve approval/harmony/belonging); the core belief;
 * the protective strategy; the emotional signature; the room-first
 * relationship pattern; the four sub-patterns; the where-it-often-starts
 * list incl. "no single mandatory origin"; the how-it-protects /
 * how-it-hurts pair; the serious profile core; the Human Customer Service
 * witty profile; the brutal profile ("what answer would be easiest", the
 * hostage negotiation, Waffles the Border Collie and his seventeen
 * preferences); the reset protocol; preference/adjustment/self-erasure
 * boundary practice; the safety guardrail; quiz phrases; pairings
 * (Invisible One, Martyr, Over-Responsible One).
 *
 * Editorial decisions from the review (applied above): kept the "Human
 * Customer Service" metaphor and "whatever you want" reflex; kept the three
 * approved distinctions (Invisible One, Martyr, Over-Responsible One); ADDED
 * the Self-Abandoner distinction (excludes their own stake vs. edits for
 * approval — needs review, not in source); ADDED the Boundary-Less One
 * distinction (needs review); ADDED the "one ordinary favor" three-lens
 * scene and the "narrower offer" practice (editorial proposals, needs
 * review); ADDED the "When accommodation is not self-erasure" section
 * adapted from the Self-Abandoner entry (consistency needs review); kept
 * opening scene, loop, variants, lenses, journal questions; reframed the
 * "making room" implication as conditional.
 *
 * Scenes invented (illustrative, not sourced): the 9:02 AM meeting, 10:30 AM
 * report, 1:00 PM lunch, 3:30 PM partner call, 6:00 PM dinner, 11:00 PM
 * review; the moving-favor incident and "not feeling well" follow-up; the
 * three-week/six-month follow-ups; the "one ordinary favor" scene.
 *
 * Proposed connections that need review: People-Pleaser vs. Self-Abandoner
 * vs. Martyr vs. Over-Responsible One distinctions; the "one ordinary
 * favor" device; the "narrower offer" fit and actionability; the adapted
 * limits section's consistency with the pattern system.
 *
 * What was left out: nervous-system mappings (not in source, not
 * invented); symptom listings (base record carries none beyond the generic
 * guardrail line); origin stories ("no single mandatory origin"); Martyr
 * sub-patterns; animal biology/care/psychology claims (Waffles stays a
 * fictional device); the base record's own journal prompts, reset protocol,
 * boundary practice, pairings, and tone profiles, all preserved verbatim
 * rather than replaced.
 *
 * For the full companion work (separate guide destinations, never inlined):
 *
 * - Brutal "Sure, Whatever You Want"
 *   (brutal-people-pleaser-waffles) — satirical recognition.
 * - Recovery "Waffles' Guide to Having a Damn Preference"
 *   (recovery-people-pleaser-waffles) — saying no, surviving
 *   disappointment, becoming a person again.
 *
 * ===========================================================================
 * End of entry.
 * ===========================================================================
 */
