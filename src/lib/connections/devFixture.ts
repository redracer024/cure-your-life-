// DEV connection fixture — deterministic canned candidates for tests and
// editorial preview (Connected Exploration Parts XI, XIV, LV).
//
// No live AI is called: the fixture maps simple observable signals (body
// labels, answered question ids, source page) to REAL registry ids, so the
// whole chips → validate → dismiss → navigate path is testable without a
// vendor, a key, or network flakiness. Everything here is inert in
// production: only the DEV runtime can request it, and the snapshot it
// produces is labeled `model: "dev-fixture"`.

import type { ConnectionCandidate } from '../../types/journal';

export const DEV_FIXTURE_MODEL = 'dev-fixture';

export interface DevConnectionInput {
  /** Free text / note attached to the observation, if any. */
  text?: string;
  /** Question ids + answers captured in the observation. */
  questions?: { id: string; answer: unknown }[];
  /** Body signal labels captured in the observation. */
  bodyLabels?: string[];
  /** Source page the observation came from. */
  source?: { type?: string; id?: string };
}

/**
 * Returns a deterministic candidate list (possibly EMPTY — a valid
 * "nothing worth suggesting" result; never padded with filler).
 */
export function getDevConnectionCandidates(input: DevConnectionInput): ConnectionCandidate[] {
  const candidates: ConnectionCandidate[] = [];
  const bodyLabels = (input.bodyLabels ?? []).map((label) => label.toLowerCase());
  const text = (input.text ?? '').toLowerCase();

  if (bodyLabels.some((label) => label.includes('jaw'))) {
    candidates.push({
      targetType: 'symptom',
      targetId: 'tension-headaches',
      reason: 'You noted jaw or face tension. BodySignal has a page about tension patterns.',
      certainty: 'explicitly-mentioned',
    });
  }
  if (bodyLabels.some((label) => label.includes('tired') || label.includes('heavy')) || text.includes('sleep')) {
    candidates.push({
      targetType: 'symptom',
      targetId: 'insomnia',
      reason: 'You noted tiredness or sleep coming up. Worth comparing with the sleep page.',
      certainty: 'possible',
    });
  }

  const answeredQuestionIds = new Set((input.questions ?? []).map((question) => question.id));
  const patternSource = input.source?.type === 'pattern' ? input.source.id : undefined;

  if (patternSource === 'people-pleaser' && answeredQuestionIds.size > 0) {
    candidates.push({
      targetType: 'pattern',
      targetId: 'martyr',
      reason: 'Over-giving and preference-softening often travel together. Worth comparing, not a verdict.',
      certainty: 'worth-comparing',
    });
    candidates.push({
      targetType: 'practice',
      targetId: 'practice-60-second-orientation',
      reason: 'A short practice you can open alongside this reflection.',
      certainty: 'possible',
    });
  }

  if (text.includes('message') || answeredQuestionIds.has('pp-hidden-preference')) {
    candidates.push({
      targetType: 'script',
      targetId: 'reassurance-soft',
      reason: 'A soft script, if you want wording to try.',
      certainty: 'possible',
    });
  }

  return candidates;
}
