import type { GuidedPractice } from '../guidedPractice';
import { practice, step } from './helpers';

export const FLOODING_PRACTICES: GuidedPractice[] = [
  practice({
    id: 'practice-too-activated-to-talk',
    slug: 'too-activated-to-talk',
    title: 'I’m Too Activated to Talk',
    shortTitle: 'Too activated to talk',
    description:
      'For the point where you can tell the conversation is no longer productive. This helps you end the exchange for now without pretending you are fine and without disappearing.',
    category: 'emotional-regulation',
    situations: ['flooded', 'angry', 'reactive-message', 'need-space'],
    attachmentContexts: ['conflict-recent', 'need-for-distance'],
    durationMinutes: 5,
    intensity: 'standard',
    steps: [
      step('tat-1', 'instruction', 'Recognise the state, not a diagnosis. Ask yourself: am I tracking the words, or tracking how fast my body is going?', { prompt: 'Are you tracking the words, or tracking how fast your body is going?' }),
      step('tat-2', 'body-check', 'Notice your jaw, throat, chest, or hands. Notice which of them has sped up. Do not slow them down yet — just identify one.', { durationSeconds: 20 }),
      step('tat-3', 'orientation', 'Orient to the room again — three things you can see, two you can name out loud if you want.', { durationSeconds: 30 }),
      step('tat-4', 'instruction', 'Give yourself a short, deliberate break — not silence, a statement. Name what you need and when you will return. “I need twenty minutes. I will come back to this at 8.” Adjust the numbers so they are true.', { durationSeconds: 40 }),
      step('tat-5', 'choice', 'Choose the option that matches your actual capacity right now. Any of these is honest.', {
        options: [
          'Pause the conversation and say I need time',
          'Stay in the conversation but slow it down',
          'Stop for now and return to it later today',
        ],
      }),
      step('tat-6', 'instruction', 'If you chose to pause, make the pause a message rather than a vanishing act. Say you need space, give an approximate return time, and then actually return when you reasonably can.', { durationSeconds: 30 }),
      step('tat-7', 'closing', 'Taking space is not automatically avoidance. A pause with a return plan is a way to keep the conversation possible, not to escape it.'),
    ],
    safetyNote: 'If you are pausing because of yelling, threats, intimidation, or violence, that is different from ordinary overwhelm. Regulation is not a substitute for safety.',
    closingText: 'You can end the exchange for now and still be someone who shows back up.',
    relatedTools: ['pause', 'safeScripts', 'speakToVoid', 'regulation'],
    keywords: ['flooded', 'too activated', 'stop talking', 'break', 'pause', 'overwhelm', 'cant talk'],
  }),

  practice({
    id: 'practice-two-minute-downshift',
    slug: 'two-minute-downshift',
    title: 'Two-Minute Downshift',
    description:
      'A short, paced drop in intensity for when you have two minutes and cannot leave the situation entirely. Uses a longer exhale as an option, plus contact and orientation.',
    category: 'breathing',
    situations: ['flooded', 'slow-down', 'angry', 'short-reset'],
    attachmentContexts: ['none', 'conflict-recent'],
    durationMinutes: 2,
    intensity: 'gentle',
    steps: [
      step('ds-1', 'breath', 'If comfortable, breathe in through your nose for a comfortable count, then let the exhale be longer than the inhale. Do not strain and do not hold. If this feels worse, breathe normally and skip to the next step.', { durationSeconds: 40 }),
      step('ds-2', 'body-check', 'Feel your feet and the surface beneath you. Notice one place that is already still — a hand on a table, your back against a chair.', { durationSeconds: 20 }),
      step('ds-3', 'instruction', 'Drop your shoulders by a centimetre. Not a big movement. Just enough that your body knows you are not bracing for something.', { durationSeconds: 15 }),
      step('ds-4', 'reflection', 'Check the level, not the goal. Did it come down a little, stay the same, or rise? All three are information, not failure.', { prompt: 'Did the intensity move at all?' }),
      step('ds-5', 'closing', 'You are not required to feel calm. You are giving yourself a slightly lower starting point for the next thing you do.'),
    ],
    safetyNote: 'Paced breathing is not right for everyone in every state. Skip the breath step if it increases distress.',
    closingText: 'Lower by a little is still lower.',
    relatedTools: ['regulation', 'pause'],
    keywords: ['downshift', 'two minutes', 'breathing', 'paced', 'flooded', 'lower intensity'],
  }),

  practice({
    id: 'practice-stop-before-replying',
    slug: 'stop-before-replying',
    title: 'Stop Before Replying',
    description:
      'A short brake between receiving something difficult and answering it. This does not ask you to decide what the message means; it only asks you not to answer from inside the first reaction.',
    category: 'conflict',
    situations: ['reactive-message', 'flooded', 'spiraling', 'angry'],
    attachmentContexts: ['conflict-recent', 'closeness-anxiety'],
    durationMinutes: 4,
    intensity: 'standard',
    steps: [
      step('sbr-1', 'instruction', 'Put the phone down, or move the cursor away from the reply box. Not forever — just for this practice.', { durationSeconds: 15 }),
      step('sbr-2', 'body-check', 'Find where the message landed in your body. Chest, stomach, throat, face. Name the sensation before you name the meaning.', { durationSeconds: 25 }),
      step('sbr-3', 'reframe', 'Separate what the message says from what you think it means. One is text. The other is your reading of it, and readings can be wrong.', { prompt: 'What does it literally say? What are you adding to it?' }),
      step('sbr-4', 'instruction', 'Notice what the reply is trying to achieve. Is it trying to resolve something, or to make the discomfort stop? Both are understandable — they just need different replies.', { durationSeconds: 30 }),
      step('sbr-5', 'choice', 'Choose what this message actually needs right now.', {
        options: [
          'A pause before I reply',
          'A check on what the message may mean',
          'No reply yet — I will decide later',
        ],
      }),
      step('sbr-6', 'closing', 'You do not have to reply from inside the first reaction. Waiting is allowed. If a reply is genuinely time-sensitive, you can still choose your wording deliberately.'),
    ],
    closingText: 'The message will still be there when you are steadier.',
    relatedTools: ['messageLab', 'speakToVoid', 'pause', 'safeScripts'],
    keywords: ['stop', 'before replying', 'reactive', 'message', 'pause', 'conflict', 'impulse'],
  }),

  practice({
    id: 'practice-break-without-disappearing',
    slug: 'break-without-disappearing',
    title: 'I Need a Break Without Disappearing',
    shortTitle: 'Break without disappearing',
    description:
      'Teaches the difference between a pause that keeps the relationship workable and a vanishing act. A healthy pause can include saying you need space, an approximate return time, and actually returning.',
    category: 'space-and-return',
    situations: ['need-space', 'flooded', 'shutdown', 'return-after-space'],
    attachmentContexts: ['need-for-distance', 'conflict-recent', 'after-space'],
    durationMinutes: 6,
    intensity: 'standard',
    steps: [
      step('bwd-1', 'instruction', 'Taking space is not automatically avoidance. It is also not automatically healthy — the difference is usually in whether you communicate it and whether you come back.', { durationSeconds: 20 }),
      step('bwd-2', 'body-check', 'Notice whether you want space to regulate, to avoid a difficult feeling, or to punish. You do not have to judge the answer. Honesty here just helps you choose better wording.', { prompt: 'Regulate, avoid, or send a message?' }),
      step('bwd-3', 'instruction', 'Say you need space. Something plain: “I need some time. I am not ending this.”', { durationSeconds: 20 }),
      step('bwd-4', 'instruction', 'Give an approximate return time, and make it a time you can actually meet. “I will come back to this after work.” An approximate time is better than none.', { durationSeconds: 25 }),
      step('bwd-5', 'instruction', 'Do the space. Use it for something that helps you think — a grounding practice, a walk, a journal note. Watching the clock is not the same as regulating.', { durationSeconds: 30 }),
      step('bwd-6', 'instruction', 'Actually return. If you need longer, say so before the time you named rather than after it. A second message is cheaper than a broken agreement.', { durationSeconds: 25 }),
      step('bwd-7', 'closing', 'Space is not automatically avoidance. But space that is never named and never returned from is a different thing, and it is fair to notice the difference.'),
    ],
    reflectionPrompt: 'When you have asked for space before, did you say when you would return?',
    closingText: 'A communicated pause protects the conversation. A silent exit ends it.',
    relatedTools: ['pause', 'safeScripts', 'regulation', 'journal'],
    keywords: ['space', 'break', 'without disappearing', 'return', 'pause', 'avoidance', 'silence'],
  }),
];
