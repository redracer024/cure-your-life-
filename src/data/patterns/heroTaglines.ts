// Shared pattern hero taglines — one line per canonical pattern id.
//
// Source: supplied editorial TSV (pattern_id, hero_tagline). Keyed by the
// CANONICAL pattern id (src/lib/patterns/catalog.ts), not by title or slug,
// so renames never detach a tagline.
//
// Rules held by this file:
//   - Data only: the split-title effect and responsive sizing live in CSS
//     (src/index.css `.split-title--pattern`) and are untouched by adding
//     entries here.
//   - Rollout is unchanged: the shared renderer still engages only where
//     pageConfig + a registered Classic record resolve (see
//     PatternDynamicsDetail `isSharedPage`). Adding a tagline here does NOT
//     enable a shared page, publish anything, or alter preview gating — the
//     copy is simply ready when a pattern moves over.
//   - Editorial copy is verbatim from the TSV (uppercase, terminal period
//     included where supplied). The renderer uppercases; absence renders no
//     strip.
export const HERO_TAGLINES: Record<string, string> = {
  'anxious-clinger': 'ARE WE OKAY? HOW ABOUT NOW?',
  'avoider': 'I MISS YOU FROM OVER HERE.',
  'chronic-comparer': 'SOMEHOW THEIR WIN IS MY SCORE.',
  'chronic-procrastinator': 'READY TO START. ANY DAY NOW.',
  'emotional-flooder': 'ONE FEELING TOOK THE WHOLE ROOM.',
  'fearful-avoidant': 'COME CLOSER. WAIT, TOO CLOSE.',
  'intellectualizer': 'I CAN EXPLAIN THE FEELING.',
  'perfectionist': 'ALMOST GOOD ENOUGH TO BEGIN.',
  'self-abandoner': 'I WAS THERE. I LEFT MYSELF OUT.',
  'shame-bearer': 'ONE MISTAKE, A WHOLE IDENTITY.',
  'stonewaller': "THE ROOM WENT QUIET. THE ISSUE DIDN'T.",
  'chronic-liar': 'THE STORY HAS A NEW VERSION.',
  'martyr': 'I BROUGHT HELP. AND A RECEIPT.',
  'people-pleaser': 'KEEP THEM HAPPY, STAY OKAY.',
  'the-observer': 'I SAW IT ALL FROM THE SIDELINES.',
  'the-oversharer': 'YOU ASKED HOW MY DAY WAS.',
  'the-pollyanna': 'LOOK ON THE BRIGHT SIDE. ONLY THERE.',
  'approval-seeker': 'DID THAT COME OFF OKAY?',
  'chaotic-one': 'EVERYTHING IS URGENT AGAIN.',
  'chronic-binger': 'IT WAS GOING TO BE JUST ONE.',
  'chronic-dater': 'ANOTHER FIRST DATE. ANOTHER RESET.',
  'chronic-rescuer': 'I CAN SAVE YOU. WHAT WAS THE QUESTION?',
  'commitment-phobe': 'FOREVER SOUNDS GREAT FROM HERE.',
  'controller': 'I MADE YOU A CHOICE.',
  'cynic': 'I CAN ALREADY TELL HOW THIS ENDS.',
  'emotional-manipulator': 'I CHANGED THE STAKES MID-CONVERSATION.',
  'energy-vampire': 'QUICK VENT. HOPE YOU CLEARED YOUR DAY.',
  'guilt-tripper': "AFTER ALL I'VE DONE FOR YOU?",
  'hypervigilant-one': 'YOUR TONE CHANGED. I NOTICED.',
  'hypochondriac': 'ONE SENSATION, SEVENTEEN OPEN TABS.',
  'im-not-angry-one': "I'M FINE. ASK THE CABINET DOOR.",
  'invisible-one': 'I WAS HERE. DID ANYONE NOTICE?',
  'negative-nelly': 'GOOD NEWS. I FOUND THE CATCH.',
  'over-responsible-one': "IF I DON'T HANDLE IT, WHO WILL?",
  'overloaded-one': 'I CAN FIT IT IN. WHERE, EXACTLY?',
  'persecutor': 'SOMEONE HAS TO BE THE PROBLEM.',
  'self-righteous-one': 'I BROUGHT THE MORAL HIGH GROUND.',
  'self-saboteur': 'I PULLED THE PLUG BEFORE IT WORKED.',
  'serial-fixer': 'YOU VENTED. I MADE A REPAIR PLAN.',
  'serial-monogamist': "SINGLE? I'LL CHECK MY CALENDAR.",
  'the-angry-one': 'MY VOLUME GOT THERE FIRST.',
  'the-avoidant-anxious-pendulum': 'I CHASED. YOU CAME. I RAN.',
  'the-boundary-less-one': 'YOUR LIMIT? I THOUGHT IT WAS A HINT.',
  'the-chronic-apologizer': 'SORRY FOR THE APOLOGY.',
  'the-chronic-escapist': 'ANYWHERE BUT WITH THIS RIGHT NOW.',
  'the-chronic-insomniac': "IT'S BEDTIME. MY BRAIN HAS THE FLOOR.",
  'the-chronic-interrupter': 'FINISHING YOUR SENTENCE BEFORE YOU DO.',
  'the-chronic-rescuer-of-strays': 'WE WENT OUT FOR ONE BAG OF KIBBLE.',
  'the-chronic-withholder': "I KNOW. I'M KEEPING IT TO MYSELF.",
  'the-compulsive-caretaker': 'I CHECKED ON YOU. THEN I CHECKED AGAIN.',
  'the-conflict-avoidant': 'WE AGREED TO CALL IT WEATHER.',
  'the-defensive-one': "BEFORE YOU FINISH, HERE'S MY DEFENSE.",
  'the-deflector': "GREAT QUESTION. HERE'S ANOTHER ONE.",
  'the-doom-spiraler': 'ONE BAD MINUTE, A RUINED FUTURE.',
  'the-enabler': 'I MADE THE FALLOUT DISAPPEAR.',
  'the-envious-one': 'THEIR GOOD NEWS HIT A SORE SPOT.',
  'the-fantasy-prone-one': "I'VE ALREADY LIVED THE IMAGINED VERSION.",
  'the-handbook-collector': 'I HAVE A GUIDE FOR THAT. UNOPENED.',
  'the-handbook-writer': 'I DOCUMENTED THE CHANGE. STILL PENDING.',
  'the-jealous-one': 'WHO WAS THAT, EXACTLY?',
  'the-mask': 'I WORE THE VERSION THAT FIT THE ROOM.',
  'the-naive-one': 'I TOOK THEIR WORD FOR IT. AGAIN.',
  'the-over-exerciser': 'MY REST DAY HAS REPS.',
  'the-over-explainer': 'QUICK ANSWER. FIRST, SOME BACKGROUND.',
  'the-passive-aggressive-one': 'I SAID FINE. THE SIGH WAS EXTRA.',
  'the-performer': 'THE ROOM GOT THE REHEARSED VERSION.',
  'the-resentful-one': "I SAID YES. I'VE BEEN KEEPING SCORE.",
  'the-restrictor': "I FEEL BETTER WHEN THERE'S LESS.",
  'the-saboteur': 'THINGS WERE GOING WELL. I MADE SURE.',
  'the-self-silencer': 'I HAD SOMETHING TO SAY. HAD.',
  'the-spiritual-bypasser': 'I FORGAVE IT BEFORE I FELT IT.',
  'the-undersharer': "THERE'S MORE. I USUALLY STOP THERE.",
  'the-unheld-one': 'I NEEDED SOMEONE. I LEARNED TO WAIT.',
  'the-user': 'I CALL WHEN I NEED SOMETHING.',
  'the-white-knight': 'I CAME TO HELP. I BROUGHT A CAPE.',
  'the-withdrawn-one': "I'LL REPLY WHEN I HAVE THE ENERGY.",
  'the-workaholic': "I'LL CLOCK OUT AFTER ONE MORE THING.",
};

/** All taglined pattern ids (used by tests and rollout tooling). */
export function listHeroTaglineIds(): string[] {
  return Object.keys(HERO_TAGLINES).sort();
}

/** Tagline for one canonical pattern id, or null when unmapped. */
export function getHeroTagline(patternId: string): string | null {
  const line = HERO_TAGLINES[patternId];
  return typeof line === 'string' && line.trim().length > 0 ? line : null;
}
