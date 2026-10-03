// Practice recommendations — deterministic, local, authored-tag matching.
//
// This is a lookup, not a judgment. It never infers a hidden psychological
// state, never produces a score, and never labels a person. The input is what
// the person explicitly chose; the output is practices the authors tagged for
// that choice. "Help me pick" is a filter, not an assessment.

import type { GuidedPractice, PracticeDurationBand, PracticeSituationId, PracticeAttachmentContext } from './guidedPractice';
import { practiceDurationBand } from './guidedPractice';

export interface PracticeRecommendationInput {
  /** The state the person selected. */
  situation?: PracticeSituationId;
  /** Optional explicit context they selected. */
  attachmentContext?: PracticeAttachmentContext;
  /** Optional time they have. */
  durationBand?: PracticeDurationBand;
  /** Optional category filter. */
  category?: GuidedPractice['category'];
  limit?: number;
}

export interface PracticeRecommendation {
  practice: GuidedPractice;
  /** Why it matched, in plain language. No diagnosis, no inference. */
  reasons: string[];
}

const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 8;

function clampLimit(limit: number | undefined): number {
  if (!Number.isFinite(limit ?? NaN)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(limit as number)));
}

/**
 * Rank practices for an explicit selection. Order is deterministic:
 * situation match, then context match, then duration fit, then category fit,
 * then a stable title tiebreak. Only published practices are returned.
 */
export function recommendPractices(
  practices: readonly GuidedPractice[],
  input: PracticeRecommendationInput,
): PracticeRecommendation[] {
  const limit = clampLimit(input.limit);
  const scored: Array<{ practice: GuidedPractice; score: number; reasons: string[] }> = [];

  for (const practice of practices) {
    if (!practice.published) continue;
    let score = 0;
    const reasons: string[] = [];

    if (input.situation) {
      if (practice.situations.includes(input.situation)) {
        score += 100;
        reasons.push('Matched the state you selected');
      } else {
        // A situation mismatch is disqualifying only when no other filter is set.
        if (!input.category && !input.attachmentContext) continue;
      }
    }

    if (input.attachmentContext && input.attachmentContext !== 'none') {
      if (practice.attachmentContexts.includes(input.attachmentContext)) {
        score += 40;
        reasons.push('Matched the context you selected');
      }
    }

    if (input.durationBand) {
      if (practiceDurationBand(practice) === input.durationBand) {
        score += 25;
        reasons.push('Fits the time you have');
      }
    }

    if (input.category) {
      if (practice.category === input.category) {
        score += 20;
        reasons.push('In the category you chose');
      } else {
        continue;
      }
    }

    if (score === 0) continue;
    scored.push({ practice, score, reasons });
  }

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.practice.durationMinutes !== b.practice.durationMinutes) {
        return a.practice.durationMinutes - b.practice.durationMinutes;
      }
      return a.practice.title.localeCompare(b.practice.title);
    })
    .slice(0, limit)
    .map(({ practice, reasons }) => ({ practice, reasons }));
}

/**
 * The chooser's own suggestion list: 2–4 practices, always leaving room for
 * "browse everything". Falls back to the shortest gentle practices when the
 * selection matches nothing, rather than inventing a match.
 */
export function pickPractices(
  practices: readonly GuidedPractice[],
  input: PracticeRecommendationInput,
): PracticeRecommendation[] {
  const matches = recommendPractices(practices, { ...input, limit: 4 });
  if (matches.length > 0) return matches;

  return practices
    .filter((practice) => practice.published)
    .sort((a, b) => {
      if (a.durationMinutes !== b.durationMinutes) return a.durationMinutes - b.durationMinutes;
      return a.title.localeCompare(b.title);
    })
    .slice(0, 3)
    .map((practice) => ({ practice, reasons: ['A short starting point'] }));
}

/** Practices sharing a category with the given practice, excluding itself. */
export function relatedPractices(
  practices: readonly GuidedPractice[],
  practice: GuidedPractice,
  limit = 3,
): GuidedPractice[] {
  return practices
    .filter((candidate) => candidate.published && candidate.id !== practice.id)
    .map((candidate) => ({
      candidate,
      overlap: candidate.situations.filter((situation) => practice.situations.includes(situation)).length,
      sameCategory: candidate.category === practice.category ? 1 : 0,
    }))
    .filter((entry) => entry.overlap > 0 || entry.sameCategory > 0)
    .sort((a, b) => {
      const aScore = a.overlap * 2 + a.sameCategory;
      const bScore = b.overlap * 2 + b.sameCategory;
      if (bScore !== aScore) return bScore - aScore;
      return a.candidate.title.localeCompare(b.candidate.title);
    })
    .slice(0, limit)
    .map((entry) => entry.candidate);
}
