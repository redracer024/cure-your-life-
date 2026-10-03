import type { GuidedPractice } from '../guidedPractice';
import { practice, step } from './helpers';

export const BREATHING_PRACTICES: GuidedPractice[] = [
  practice({
    id: 'practice-paced-breathing-with-an-exit',
    slug: 'paced-breathing-with-an-exit',
    title: 'Paced Breathing With an Exit',
    description:
      'A slower breathing pattern with a longer exhale, offered as an option rather than a rule. Includes an explicit exit at every step, because paced breathing is not right for everyone in every state.',
    category: 'breathing',
    situations: ['slow-down', 'flooded', 'short-reset'],
    attachmentContexts: ['none'],
    durationMinutes: 4,
    intensity: 'gentle',
    steps: [
      step('pbwe-1', 'instruction', 'Before you start: this is optional. If you have a condition where changing your breathing is risky, or if focusing on your breath makes you more anxious, skip this practice and use a grounding one instead.', { durationSeconds: 30 }),
      step('pbwe-2', 'breath', 'Breathe in through your nose for a comfortable count — four if that is easy, fewer if it is not. Do not fill your lungs to the limit.', { durationSeconds: 30 }),
      step('pbwe-3', 'breath', 'Let the exhale be longer than the inhale — six if the inhale was four. The longer exhale is the part that usually helps. Keep it comfortable rather than deep.', { durationSeconds: 40 }),
      step('pbwe-4', 'instruction', 'Continue for a few rounds at whatever pace is comfortable. Do not hold your breath and do not chase a count that strains. If you feel lightheaded, stop and breathe normally.', { durationSeconds: 60 }),
      step('pbwe-5', 'body-check', 'Notice whether anything changed. Slower, unchanged, or more activated are all valid outcomes. If it is more activated, return to your normal breathing and stay with the grounding instead.', { durationSeconds: 30 }),
      step('pbwe-6', 'reflection', 'Notice whether the breathing helped with the state you arrived in, or whether it is the wrong tool today. Both are useful information.', { prompt: 'Did the paced breathing help, or would grounding suit you better today?' }),
      step('pbwe-7', 'closing', 'Paced breathing is one option among several. You are allowed to stop at any point, and you are allowed to never use it again.'),
    ],
    safetyNote: 'Skip paced breathing if you have a respiratory, cardiac, or panic-related condition that makes breath focus difficult, or if it increases your distress. Do not use breath-holding. If you feel faint or lightheaded, stop and breathe normally.',
    closingText: 'Breathing is offered, not prescribed. Stopping is a valid result.',
    relatedTools: ['regulation', 'pause'],
    keywords: ['breathing', 'paced', 'longer exhale', 'slow down', 'optional', 'breath'],
  }),
];

// ---------------------------------------------------------------------------
// Audio development fixture — NEVER published.
// ---------------------------------------------------------------------------
//
// A tiny audio file that exists only so the persistent player can be exercised
// with a real track (play/pause, scrub, speed, transcript, Media Session). It is
// not a guided practice, it is not a recorded meditation, and it must never
// appear in the library. The transcript says so explicitly.
//
// The file lives at tests/fixtures/audio/development-fixture.wav — deliberately
// NOT under public/, so it can never be copied into a production build. The dev
// server serves it at this path only when NODE_ENV=development (see server.ts).
//
// This is why no production practice declares an `audio` object yet: no
// professionally recorded assets exist. See docs/static-audio-architecture.md.

export const AUDIO_FIXTURE_PRACTICE: GuidedPractice = practice({
  id: 'practice-audio-development-fixture',
  slug: 'audio-development-fixture',
  title: 'Audio player development fixture',
  description:
    'Not a practice. A silent development fixture used only to exercise the persistent player with a real audio track.',
  category: 'clarity',
  situations: [],
  attachmentContexts: ['none'],
  durationMinutes: 1,
  intensity: 'gentle',
  steps: [
    step('adf-1', 'instruction', 'This is a development fixture, not a guided practice. It exists so the audio player can be tested with a real file. It is never shown in the library.'),
  ],
  audio: {
    src: '/audio/practices/development-fixture.wav',
    durationSeconds: 3,
    transcript:
      'Development fixture transcript. This file is a short generated tone used to test the BodySignal practice player. It is not a guided practice, not a recorded meditation, and it contains no spoken instruction.',
  },
  published: false,
  relatedTools: [],
  keywords: ['development', 'fixture', 'audio', 'player test'],
});
