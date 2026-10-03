import type { GuidedPractice } from '../guidedPractice';
import { practice, step } from './helpers';

export const RECEIVING_CARE_PRACTICES: GuidedPractice[] = [
  practice({
    id: 'practice-let-the-nice-thing-land',
    slug: 'let-the-nice-thing-land',
    title: 'Let the Nice Thing Land',
    description:
      'For the reflex that blocks good things from registering — brushing off a compliment, deflecting praise, or immediately finding the flaw in something kind. This addresses the capacity to receive, not a deficit.',
    category: 'self-compassion',
    situations: ['receiving-care', 'numb-disconnected'],
    attachmentContexts: ['receiving-care'],
    durationMinutes: 5,
    intensity: 'gentle',
    steps: [
      step('ltntl-1', 'instruction', 'Some people can give care easily and receive it poorly. Receiving is a separate capacity, and it can be practised. Nothing here is a diagnosis.', { durationSeconds: 30 }),
      step('ltntl-2', 'instruction', 'Think of something kind someone said or did recently that you brushed off. Notice how quickly the brush-off happened.', { durationSeconds: 35 }),
      step('ltntl-3', 'instruction', 'Say the kind thing again, to yourself, as it was said. Do not add a caveat, do not undercut it, do not immediately name why it is not entirely true.', { durationSeconds: 40 }),
      step('ltntl-4', 'body-check', 'Notice where receiving sits in your body. Tightness, heat, an urge to change the subject. Let it be there for a moment without acting on it.', { durationSeconds: 35 }),
      step('ltntl-5', 'reflection', 'Notice what made the kind thing hard to accept. Often it is not the content but the exposure of being seen positively.', { prompt: 'What made it hard to let that land?' }),
      step('ltntl-6', 'closing', 'You do not have to believe the nice thing to let it land. You only have to stop pushing it away, which is a skill you can build.'),
    ],
    closingText: 'Receiving is a capacity. It can grow, and it does not have to be perfect today.',
    relatedTools: ['journal', 'regulation'],
    keywords: ['receiving care', 'compliment', 'let it land', 'deflect', 'praise', 'self-compassion'],
  }),

  practice({
    id: 'practice-receive-help-without-immediately-repaying',
    slug: 'receive-help-without-immediately-repaying',
    title: 'Receive Help Without Immediately Repaying It',
    description:
      'For the reflex to balance the books the moment someone helps. Repayment is often a way to make receiving stop; this practises letting help exist without a debt.',
    category: 'self-compassion',
    situations: ['receiving-care', 'spiraling'],
    attachmentContexts: ['receiving-care'],
    durationMinutes: 5,
    intensity: 'gentle',
    steps: [
      step('rhwir-1', 'instruction', 'Repaying help immediately is often less about generosity and more about not wanting to owe anything. Both can be true, and the second one is worth noticing.', { durationSeconds: 35 }),
      step('rhwir-2', 'instruction', 'Recall a recent time someone helped you and you immediately did something back, offered something, or minimised the help. Notice the speed of it.', { durationSeconds: 35 }),
      step('rhwir-3', 'instruction', 'Try this in your mind: accept the help and say only “thank you, that helped.” Nothing else. No counter-offer, no justification, no immediate return.', { durationSeconds: 40 }),
      step('rhwir-4', 'body-check', 'Notice the discomfort of the unsettled balance. It is the feeling of a debt you are choosing not to clear right away.', { durationSeconds: 30 }),
      step('rhwir-5', 'reflection', 'Notice what you believe would happen if you let help stay one-sided for a while. Usually the fear is about being a burden or being owed something later.', { prompt: 'What does it mean to you to owe someone something?' }),
      step('rhwir-6', 'closing', 'Healthy relationships are not balanced at every moment. Sometimes you receive for a while, sometimes you give. The long-run balance matters more than the immediate one.'),
    ],
    closingText: 'Letting help exist without repaying it is part of being able to be close.',
    relatedTools: ['journal', 'regulation'],
    keywords: ['help', 'repay', 'receiving', 'debt', 'burden', 'balance', 'support'],
  }),

  practice({
    id: 'practice-notice-the-urge-to-minimise',
    slug: 'notice-the-urge-to-minimise',
    title: 'Notice the Urge to Minimise',
    description:
      'Catches the automatic “it is not a big deal” that turns every good thing into nothing. This does not ask you to overstate — it asks you to stop understating by reflex.',
    category: 'self-compassion',
    situations: ['receiving-care', 'numb-disconnected', 'spiraling'],
    attachmentContexts: ['receiving-care'],
    durationMinutes: 5,
    intensity: 'gentle',
    steps: [
      step('ntutm-1', 'instruction', 'Minimising is not modesty. It is a habit of shrinking anything good so it cannot be taken away or used against you. That habit usually came from somewhere.', { durationSeconds: 35 }),
      step('ntutm-2', 'instruction', 'Find one recent good thing you described as “not a big deal” — praise, progress, care, an achievement. Say what it actually was, without the shrink.', { durationSeconds: 40 }),
      step('ntutm-3', 'instruction', 'Notice the impulse to add “but” — “it was nice, but it was not that hard.” Do not argue with the impulse. Just do not add the but this time.', { durationSeconds: 30 }),
      step('ntutm-4', 'body-check', 'Notice where the discomfort of not minimising sits. Letting something be good can feel like standing in the open.', { durationSeconds: 30 }),
      step('ntutm-5', 'reflection', 'Notice whether minimising protects you from disappointment. If good things are never quite real, losing them hurts less — and they also never count.', { prompt: 'What does the minimising protect me from?' }),
      step('ntutm-6', 'closing', 'Letting one good thing be exactly the size it is does not make you arrogant. It makes your account of your own life accurate.'),
    ],
    closingText: 'You do not have to inflate anything. You only have to stop deflating it.',
    relatedTools: ['journal', 'regulation'],
    keywords: ['minimise', 'not a big deal', 'receiving', 'good things', 'self-compassion', 'shrink'],
  }),

  practice({
    id: 'practice-stay-present-with-affection',
    slug: 'stay-present-with-affection',
    title: 'Stay Present With Affection',
    description:
      'For staying in the room while someone is affectionate, rather than checking out, joking, or waiting for it to be over. Presence with care is a capacity that can be built in small amounts.',
    category: 'vulnerability',
    situations: ['receiving-care', 'numb-disconnected'],
    attachmentContexts: ['receiving-care', 'closeness-anxiety'],
    durationMinutes: 6,
    intensity: 'standard',
    steps: [
      step('spwa-1', 'instruction', 'Affection can be more exposing than conflict for some people. Staying present with it, even briefly, is the practice.', { durationSeconds: 30 }),
      step('spwa-2', 'body-check', 'Notice what happens in your body when someone is warm toward you. Checking out, going flat, an urge to joke, an urge to move. All are ways of leaving.', { durationSeconds: 35 }),
      step('spwa-3', 'instruction', 'Choose one small way to stay. Keep eye contact for a moment longer. Do not deflect. Let the affection be there without managing it.', { durationSeconds: 40 }),
      step('spwa-4', 'instruction', 'If you do check out, come back. You do not have to be perfectly present. Coming back after leaving is itself the skill, and it counts.', { durationSeconds: 35 }),
      step('spwa-5', 'reflection', 'Notice how long you were able to stay before leaving. Next time it may be a little longer. That is the whole measure, and it is not a competition.', { prompt: 'How long could you stay, and what made it hard?' }),
      step('spwa-6', 'closing', 'Presence with affection is built the same way presence with conflict is — in small doses, repeated, without requiring perfection.'),
    ],
    closingText: 'You do not have to be comfortable receiving warmth to practise staying for a moment of it.',
    relatedTools: ['journal', 'regulation', 'messageLab'],
    keywords: ['affection', 'present', 'receiving care', 'warmth', 'checking out', 'vulnerability'],
  }),
];
