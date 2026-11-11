// Revised tone copy for the shared pattern page — EDITORIAL PREVIEW ONLY.
//
// The shared page splits the old long-form article across Overview, The loop,
// Origins & triggers, Common Forms, Relationships, Pairings and the journal.
// Keeping the original article verbatim inside Serious would say everything
// twice, so this file holds supplied draft copy per tone: the same ideas,
// restructured, with the moved ones replaced by where they now live.
//
// Rules:
//   - resolved ONLY when the caller explicitly asks for editorial preview
//     (never in the production/default path);
//   - the original Classic article is always rendered alongside — this file
//     never replaces it, it offers a comparison, and the full original
//     Classic Serious stays one obvious control away ("Read the full Classic
//     article") inside Serious;
//   - draft copy below is reproduced verbatim as supplied for review — it is
//     not derived from the Classic source and must not ship without sign-off.
//   - see docs/content-qa/pattern-page-content-map.md for the idea-by-idea map.

export interface RevisedTones {
  serious?: string[];
  witty?: string[];
  brutal?: string[];
  /** Shown above the revised copy, in editorial preview only. */
  note?: string;
}

const PATTERN_TONE_REVISIONS: Record<string, RevisedTones> = {
  'chronic-procrastinator': {
    note:
      'Editorial preview — supplied draft copy for Serious, Witty and Brutal. The full original Classic article (tax folder, Sid, and all) is one control away; nothing has been deleted.',
    serious: [
      'You sit down to do your taxes and get as far as the first screen. It asks for a document, and you\u2019re unsure which one it means. You close the laptop and decide you\u2019ll come back when you have everything organized. For the moment, that feels better. The question is gone, and you still get to imagine doing the job properly later.',
      'That relief can help explain why the pattern repeats. The next time you hit uncertainty, you already have a move that worked in the short term. You can research software, put the documents in order, or finish an easier errand. Some of that work might be useful. The question is what it makes possible. If sorting the paperwork tells you which number to enter, it moved the job forward. If you keep sorting because opening the form brings back the same uncomfortable question, the preparation may be helping you postpone it.',
      'The deadline changes what you\u2019re willing to tolerate. With two weeks left, it seems reasonable to wait for an uninterrupted afternoon. With two hours left, you\u2019ll open the form in a noisy kitchen and look up the first thing you don\u2019t understand. You finish and remember how focused you were. It\u2019s easier to forget what it cost to get that focus: the evening you gave up, the mistake you had to fix, or the person who kept checking whether you needed help. When you remember the finish more clearly than the cost, the next delay can feel like a strategy that\u2019s worked before.',
      'Sometimes waiting is exactly right. If the document hasn\u2019t arrived and there\u2019s genuinely nothing else you can do, name what you\u2019re waiting for and when you\u2019ll check again. If the barrier is that you don\u2019t know which document the form wants, finding out can be the next action. Capacity, access, and safety also affect what\u2019s possible. A useful first question is \u201cWhat would have to change for me to take the next step?\u201d The answer might be help, an answer from someone else, a smaller step, or a different agreement about the task.',
      'One unfinished task tells you very little. Look for the recurring sequence. You intend to act, a feasible step keeps getting replaced by something easier to face, and the delay starts costing you or someone else. Catch it at the moment you\u2019re about to switch tasks. Ask what the new activity will help you do next. If you can name that step, you have a way back into the work.',
    ],
    witty: [
      'The car still makes that noise. But the mechanic comparison spreadsheet has conditional formatting, so who\u2019s to say nothing got done?',
      'On Monday you looked up \u201crattle when accelerating.\u201d By Wednesday you could identify three kinds of heat shield from a photograph. On Thursday you explained to a friend why the shop down the road was probably overcharging for a repair you hadn\u2019t asked them to quote.',
      'The spreadsheet now has a column for whether each shop offers a courtesy ride. The car has started offering percussion.',
      'Some of the research actually helped. You found two shops that can look at it this week and learned what they charge to inspect it. That was enough to make a call. Then you noticed one of them had a four-star review from a man named Dennis who said the waiting room was cold. Obviously we need to hear both sides.',
      'Calling introduces complications the spreadsheet has so far managed to avoid. Someone might ask what the noise sounds like, and you\u2019ll have to say \u201ckinda like a fork in a dryer\u201d to a professional. They might tell you the inspection costs more than you have. They might offer you Tuesday, which means you\u2019ll have to ask someone for a ride. Every new column gives you ten more minutes before any of that becomes your problem.',
      'So you wait for a quiet afternoon. A quiet afternoon arrives, and you use it to clear out the trunk so the mechanic won\u2019t think you live like this. You find a bag of things you meant to return. The receipt expires tomorrow. At last, a task with leadership.',
      'On Friday your friend asks if you booked it. You say, \u201cI\u2019ve narrowed it down,\u201d with the quiet pride of someone announcing a shortlist for the Supreme Court.',
      'On Monday you finally call. The shop you wanted is booked until next week. The other one can take it tomorrow, but now you have to rearrange your morning. You pull it off and tell yourself you work best under pressure. The spreadsheet has no column for the week you could\u2019ve saved.',
      'If the money\u2019s tight, the useful question is what the inspection costs. If you need a ride, ask while people still have room in their schedules. If you\u2019re just dreading the call, \u201cMy car rattles when I accelerate. When can you look at it?\u201d is a complete sentence.',
      'Dennis can bring a sweater.',
    ],
    brutal: [
      'You said you\u2019d book the appointment. Your partner reminded you twice, called on their lunch break, and took the only slot left. Then you said, \u201cSee? It worked out.\u201d',
      'Yeah, because they fucking did it.',
      'You saw a fifteen-minute phone call. They spent a week remembering the appointment, checking whether you\u2019d called, and deciding how long they could afford to wait. They also had to decide whether asking again was worth getting called a nag. By the time they took over, you\u2019d already handed them most of the job.',
      'Do that often enough and people build plans around the assumption that your part might fall through. A friend books the trip without waiting for your answer. Your sister stops asking you to help coordinate the family dinner and gives the job to someone else. A coworker gives you a deadline two days before the real one so there\u2019s still time to review your work. At home, \u201cI\u2019ll handle it\u201d starts sounding like \u201cCheck on me Thursday.\u201d',
      'And then you might get pissed because nobody asks you anymore. From your side, it feels like they decided you\u2019re incapable. From theirs, they\u2019ve tried trusting the promise and had to cover for it often enough that making a backup feels like common sense. If you want them to hand you something that matters again, give them a reason based on what you do this week.',
      'First, be honest about what you agreed to. If you said yes because you wanted to end an awkward conversation, say so and renegotiate. If you\u2019re waiting on a document, short on money, or too sick to make the commitment, name the actual limit and say what you can realistically do. If you could have made the call and kept putting it off, say that plainly. Each situation calls for a different response. Leaving somebody with \u201csoon\u201d makes them guess which one they\u2019re dealing with.',
      'If they already picked up the slack, start there. \u201cI said I\u2019d call Monday and I didn\u2019t. You had to use your lunch break. I can take care of the paperwork and arrange the ride. I\u2019ll text you Thursday at noon with what\u2019s confirmed.\u201d',
      'Then give the update Thursday at noon, even if the answer is still no. If you see the deadline slipping on Wednesday, tell them Wednesday. And if they\u2019re still skeptical after you follow through once, give them time. They learned to expect the delay through repetition. Give them something different to learn through repetition, too.',
    ],
  },
};

export function getRevisedTones(patternId: string): RevisedTones | null {
  return PATTERN_TONE_REVISIONS[patternId] ?? null;
}

export function hasRevisedTones(patternId: string): boolean {
  const revised = PATTERN_TONE_REVISIONS[patternId];
  return Boolean(revised && (revised.serious?.length || revised.witty?.length || revised.brutal?.length));
}
