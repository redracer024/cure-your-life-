// DEV-ONLY pilot voice drafts: Witty + Brutal profiles for the two pilots
// (the-chronic-interrupter, chronic-procrastinator).
//
// The reviewable source of truth is content-review/pattern-voices/*.md —
// editors review those files. This module mirrors them paragraph-for-paragraph
// so the vite-dev preview can render the draft voices honestly labeled.
// DO NOT edit copy here: edit the review file, then mirror it, and keep
// tests/pattern-pilot-voices.ts green (it asserts the mirror matches the
// review files word-for-word).
//
// Production safety: this module is consulted ONLY behind a positive
// `import.meta.env.DEV` guard (see PatternDynamicsDetail), the same precedent
// as the DEV-only preview classics in ./index. In production builds the calls
// fold away and the copy is tree-shaken out — the pilot-voices test scans
// dist/ for these needles after a build and fails loudly on any leak.

import type { PatternProfile } from '../../types/patterns';

export interface DevVoiceDraft {
  witty: PatternProfile;
  brutal: string[];
}

export const DEV_VOICE_DRAFTS: Record<string, DevVoiceDraft> = {
  'the-chronic-interrupter': {
    witty: {
      paragraphs: [
        '"So Tuesday—" and you\'re off. Not your Tuesday. Theirs. They\'re three words into what happened Tuesday and you\'ve already delivered a competing Tuesday, with its own cast, its own consequences, and a moral. Their Tuesday never got to the verb.',
        'It\'s not that you don\'t care. You care so much you can\'t let their sentence finish without improving it. Someone pauses to breathe and you treat it like a foreclosure: the floor looks available, you\'ll be taking it. Someone says "the thing I was worried about was—" and you supply the worry, answer it, and move on, leaving them standing there holding the actual worry with nowhere to put it.',
        'Your friends have adapted. They give you the short version now, the trailer instead of the film. "Never mind, it\'s not a big deal." It was a big deal. It just wasn\'t going to survive the telling.',
        'The floor is not a timeshare. Let one Tuesday finish before you pitch yours.',
      ],
    },
    brutal: [
      'You don\'t listen. That\'s the behavior, stated plainly: people talk, you take the floor, and the floor doesn\'t come back. The people around you have noticed, and they\'ve adjusted around it in ways you may never hear — because telling you the full story is too much damn work.',
      'Here is what it costs. Your partner gives you the short version, the ending without the middle, because the middle kept getting taken. The detail that would have told you what they actually needed gets lost. Your friends save the full version for someone else, and you may have mistaken that for them being private people. At work, colleagues bring you conclusions instead of reasoning, because your help arrives before their point does. Faster meetings, worse information.',
      'Here is what they carry: fighting for turns that should be given. Correcting your wrong completions. Restarting shorter after you answered your own version. Asked-for help, a facilitator\'s turn, a warning — none of that is this.',
      'Own one thing today. The next time you catch the completion rising, stop and name where you cut them off: "I interrupted. You were saying the thing you were worried about was—" Then give the floor back and shut up. No attached point. No explanation of why. Let them finish the sentence you almost spent for them.',
    ],
  },
  'chronic-procrastinator': {
    witty: {
      paragraphs: [
        'The car still makes that noise. But the mechanic comparison spreadsheet has conditional formatting, so who\'s to say nothing got done.',
        'This is your whole operation: the task sits in the middle of the room like furniture, and you build an entire civilization around it. You research the thing instead of doing the thing. You write "Do taxes" on the list — not "find the W-2," but "Do taxes," a monument. You wait for the folder. It arrives. You wait for the right mood. The mood never arrives on schedule.',
        'Meanwhile: the desk is reorganized. You\'ve read three articles about time management — a beautiful way to spend time without managing any of it. The calendar is color-coded. The list has subheadings. The only thing without a system is the thing itself, undone, humming in the background like the car.',
        'Tomorrow has more time, better focus, and no inconvenient relationship to the current moment. You\'ve been saying so since February. Lovely plan. Conditional formatting.',
      ],
    },
    brutal: [
      'Your delay doesn\'t stay yours. That\'s the part nobody says to your face: the task you keep not doing becomes someone else\'s last-minute problem, and they pay for your preparation phase with their weekend.',
      'Look at the costs. Your partner clears a Saturday because "soon" ran out of road, and the rush produces a mistake that costs another evening. A coworker rearranges their day around your ETA, then stops asking and plans without you. Friends learn your promises have a flexible relationship to time: full plans, short follow-through. They stop relying on you and start routing around you. That erosion is the real bill. Not the late fee. The people who used to count on you, counting you out.',
      'Others carry two things: the labor — the chasing, the reminding, the midnight fix — and the uncertainty of never knowing whether "tomorrow" means anything this time.',
      'One distinction decides what you owe today. Some tasks genuinely can\'t start: no money, no document, you\'re sick, no information coming. That\'s a constraint — name it and get support. But the folder that arrived Tuesday and sits unopened is not a constraint. "Do taxes" is a monument you built so the next action could hide behind it.',
      'Take the task you\'ve been circling and ask whether the next action is feasible. If it is, say so — "I\'ve been avoiding it. I\'m opening the form now and doing the first section" — then do that part. Not the project. The part.',
    ],
  },
};

/** Draft voice copy for a pilot pattern in development only. Always null in production builds. */
export function getDevVoiceDraft(patternId: string): DevVoiceDraft | null {
  if (!import.meta.env.DEV) return null;
  return DEV_VOICE_DRAFTS[patternId] ?? null;
}
