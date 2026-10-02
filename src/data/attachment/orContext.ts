import type { AttachmentOrContextCase } from '../../types/attachment';

/**
 * "ATTACHMENT OR A REASONABLE REACTION?" — ARCHITECTURE ONLY.
 *
 * Each case keeps TWO readings live at once: an attachment-pattern reading and
 * a context/reasonable-reaction reading. The purpose is to slow interpretation
 * down, never to pick a winner or to imply the reader is overreacting.
 *
 * This is the structural counterweight to attachment over-attribution: a
 * hostile, coercive, intoxicated, or exhausted context can fully explain a
 * reaction, and in those cases an attachment interpretation is premature.
 */
export const ATTACHMENT_OR_CONTEXT_CASES: readonly AttachmentOrContextCase[] = [
  {
    id: 'needing-reassurance',
    title: `Needing a lot of reassurance`,
    patternReading: `A possible attachment reading: uncertainty about availability pulls attention toward reassurance-seeking.`,
    reasonableReaction: `A reasonable-reaction reading: the relationship really is inconsistent, so the reassurance need is responding to genuine instability.`,
    contextIds: ['relationship-instability', 'ordinary-separation'],
    discriminationQuestion: `Is the other person actually unreliable, or is the need present even when they are steady?`,
    development: true,
  },
  {
    id: 'pulling-away-after-conflict',
    title: `Pulling away after a fight`,
    patternReading: `A possible attachment reading: distance regulates an overloaded nervous system.`,
    reasonableReaction: `A reasonable-reaction reading: the conflict involved yelling, so stepping back is protection from hostility.`,
    contextIds: ['hostility-yelling', 'overstimulation', 'fatigue'],
    discriminationQuestion: `Was the distance about closeness itself, or about what was happening in the room?`,
    development: true,
  },
  {
    id: 'distance-after-substances',
    title: `Distance the morning after drinking`,
    patternReading: `A possible attachment reading: avoidance shows up when intimacy feels risky.`,
    reasonableReaction: `A reasonable-reaction reading: a comedown or hangover state lowers capacity and can look like withdrawal.`,
    contextIds: ['user-intoxicated', 'partner-intoxicated', 'both-intoxicated', 'withdrawal-comedown'],
    discriminationQuestion: `Does the same distance appear when no substance is involved?`,
    development: true,
  },
  {
    id: 'withdrawing-under-pressure',
    title: `Withdrawing under pressure`,
    patternReading: `A possible attachment reading: self-reliance as a way to avoid needing anyone.`,
    reasonableReaction: `A reasonable-reaction reading: acute stress and fatigue narrow capacity, so withdrawal reflects load rather than the bond.`,
    contextIds: ['acute-stress', 'fatigue', 'overstimulation'],
    discriminationQuestion: `Would this have happened the same way in a calm week?`,
    development: true,
  },
  {
    id: 'distrust-after-betrayal',
    title: `Distrust after a betrayal`,
    patternReading: `A possible attachment reading: hypervigilance keeps checking for the next sign of distance.`,
    reasonableReaction: `A reasonable-reaction reading: after a real breach of trust, watchfulness is a proportionate response to what happened.`,
    contextIds: ['betrayal'],
    discriminationQuestion: `Is the vigilance tracking something that actually occurred, or scanning regardless of evidence?`,
    development: true,
  },
  {
    id: 'going-quiet-in-coercion',
    title: `Going quiet when pushed`,
    patternReading: `A possible attachment reading: shutting down is a learned deactivation strategy.`,
    reasonableReaction: `A reasonable-reaction reading: under coercion or threat, quiet is a protective act and not a pattern to interpret.`,
    contextIds: ['coercion-threat', 'repeated-interruption'],
    discriminationQuestion: `Is the other person safe to speak up to right now?`,
    development: true,
  },
];

export function getAttachmentOrContextCase(id: string): AttachmentOrContextCase | undefined {
  return ATTACHMENT_OR_CONTEXT_CASES.find((entry) => entry.id === id);
}
