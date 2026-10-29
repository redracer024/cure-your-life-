// Assessment entitlement (Part VI §41–§42, §60–§63).
//
// One generic check for every assessment family. Access is derived from the
// definition's tier declaration (never hard-coded per card) and from the
// app's existing premium state — there is no checkout, no price, and no
// fake scarcity anywhere in this module.
//
//   Quick → free     always
//   Deep  → premium  requires entitlement
//
// `canAccessDeepAssessment` takes the assessment id so a future policy can be
// per-family without changing call sites; today the policy is uniform: Deep
// means more depth, and it is part of Premium.

import type { AssessmentDefinition, AssessmentFamilyId, AssessmentTierId } from './types';

export interface TierAccessDecision {
  allowed: boolean;
  access: 'free' | 'premium';
  /** Present when access is denied — the UI routes this to the existing paywall. */
  reason: 'free-tier' | 'premium-required' | null;
}

/** Access declared by the definition's tier model. */
export function tierAccessFor(definition: AssessmentDefinition, tier: AssessmentTierId): 'free' | 'premium' {
  return definition.tiers.find((entry) => entry.id === tier)?.access ?? 'premium';
}

export function canAccessAssessmentTier(
  definition: AssessmentDefinition,
  tier: AssessmentTierId,
  isPremium: boolean,
): boolean {
  return decideTierAccess(definition, tier, isPremium).allowed;
}

export function decideTierAccess(
  definition: AssessmentDefinition,
  tier: AssessmentTierId,
  isPremium: boolean,
): TierAccessDecision {
  const access = tierAccessFor(definition, tier);
  if (access === 'free') return { allowed: true, access, reason: 'free-tier' };
  return isPremium
    ? { allowed: true, access, reason: null }
    : { allowed: false, access, reason: 'premium-required' };
}

/** §42's named check: Deep assessments need entitlement. */
export function canAccessDeepAssessment(isPremium: boolean, _assessmentId?: AssessmentFamilyId): boolean {
  return isPremium;
}

/**
 * Honest, non-manipulative framing strings shared by cards and the locked
 * Deep overview (§44, §60–§62). No countdown, no "free answer is wrong".
 */
export const ASSESSMENT_ACCESS_COPY = {
  quickBadge: 'Quick · Free',
  deepBadge: 'Deep · Premium',
  quickSummary: 'A starting point: fewer situations, a concise result.',
  deepSummary: 'More situations and finer distinctions.',
  lockedDeepTitle: 'Deep assessment',
  lockedDeepBody:
    'The Deep pass asks more situations and gives finer distinctions — the Quick pass is still a real starting point, not a broken version of the answer. Deep access is part of Premium.',
  lockedDeepAction: 'View Premium options',
  notDiagnosis: 'Assessments are for finding what to explore next — never a diagnosis, and never a label for someone else.',
} as const;
