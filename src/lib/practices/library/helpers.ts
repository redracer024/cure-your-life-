// Authoring helpers for the BodySignal practice library.
//
// Keeps the authored content declarative and free of repeated boilerplate so the
// integrity test can focus on meaning (ids, steps, claims, routes) rather than
// on shape.

import type { GuidedPractice, PracticeStep, PracticeStepType } from '../guidedPractice';

export function step(
  id: string,
  type: PracticeStepType,
  text: string,
  extra: Partial<PracticeStep> = {},
): PracticeStep {
  return { id, type, text, ...extra };
}

export function practice(
  input: Omit<GuidedPractice, 'version' | 'published'> & Partial<Pick<GuidedPractice, 'version' | 'published'>>,
): GuidedPractice {
  return { version: 1, published: true, ...input };
}
