// BodySignal practice library.
//
// Every published practice here is BodySignal-authored, adult, specific, and
// free of generic wellness filler. The development audio fixture is exported
// separately and is never published.

import type { GuidedPractice } from '../guidedPractice';
import { GROUNDING_PRACTICES } from './grounding';
import { BREATHING_PRACTICES, AUDIO_FIXTURE_PRACTICE } from './breathing';
import { FLOODING_PRACTICES } from './flooding';
import { ATTACHMENT_ANXIETY_PRACTICES } from './attachmentAnxiety';
import { ATTACHMENT_AVOIDANCE_PRACTICES } from './attachmentAvoidance';
import { ANGER_PRACTICES } from './anger';
import { BOUNDARY_PRACTICES } from './boundaries';
import { REPAIR_PRACTICES } from './repair';
import { SPACE_AND_RETURN_PRACTICES, HIGH_ANXIETY_HIGH_AVOIDANCE_PRACTICES } from './spaceAndReturn';
import { RECEIVING_CARE_PRACTICES } from './receivingCare';
import { SYMPTOM_STRESS_PRACTICES } from './symptomStress';

export { AUDIO_FIXTURE_PRACTICE } from './breathing';

/**
 * The published library. Order is authored order: grounding and breathing
 * first, then the relationship-specific sets.
 */
export const PRACTICE_LIBRARY: GuidedPractice[] = [
  ...GROUNDING_PRACTICES,
  ...BREATHING_PRACTICES,
  ...FLOODING_PRACTICES,
  ...ATTACHMENT_ANXIETY_PRACTICES,
  ...ATTACHMENT_AVOIDANCE_PRACTICES,
  ...HIGH_ANXIETY_HIGH_AVOIDANCE_PRACTICES,
  ...ANGER_PRACTICES,
  ...BOUNDARY_PRACTICES,
  ...REPAIR_PRACTICES,
  ...SPACE_AND_RETURN_PRACTICES,
  ...RECEIVING_CARE_PRACTICES,
  ...SYMPTOM_STRESS_PRACTICES,
];

/** Everything the app knows about, including unpublished fixtures. */
export const ALL_PRACTICES: GuidedPractice[] = [...PRACTICE_LIBRARY, AUDIO_FIXTURE_PRACTICE];

export {
  GROUNDING_PRACTICES,
  BREATHING_PRACTICES,
  FLOODING_PRACTICES,
  ATTACHMENT_ANXIETY_PRACTICES,
  ATTACHMENT_AVOIDANCE_PRACTICES,
  HIGH_ANXIETY_HIGH_AVOIDANCE_PRACTICES,
  ANGER_PRACTICES,
  BOUNDARY_PRACTICES,
  REPAIR_PRACTICES,
  SPACE_AND_RETURN_PRACTICES,
  RECEIVING_CARE_PRACTICES,
  SYMPTOM_STRESS_PRACTICES,
};

export function getLibraryPracticeBySlug(slug: string): GuidedPractice | undefined {
  return PRACTICE_LIBRARY.find((practice) => practice.slug === slug);
}

export function getLibraryPracticeById(id: string): GuidedPractice | undefined {
  return ALL_PRACTICES.find((practice) => practice.id === id);
}
