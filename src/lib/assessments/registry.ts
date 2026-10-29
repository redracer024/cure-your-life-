// The three-family assessment registry (Part VI §34–§39).
//
// CENTRALIZED NAMES: titles/descriptions live here so editorial naming can
// change without touching engine code or component copy.
//
// Attachment Dynamics is registered as an ADAPTER: the existing engine,
// items, scoring version, snapshots, and Journey storage are used exactly as
// they are — this registry only describes the family for the hub, the tier
// model, and history.
//
// Pattern Profile and Relationship & Conflict are INFRASTRUCTURE only:
// `status: 'development'`, no production question bank, and a DEV-only fixture
// loader. Production cards render "Coming soon · in development" — nothing
// invents production psychology items here (§38, §94).

import {
  ATTACHMENT_ASSESSMENT_ITEM_COUNTS,
  ATTACHMENT_ASSESSMENT_VERSION,
} from '../../data/attachment/assessment';
import { ATTACHMENT_SCORING_VERSION } from '../attachment/scoring';
import type {
  AssessmentDefinition,
  AssessmentFamilyId,
  AssessmentQuestionBank,
  AssessmentTierId,
} from './types';

const DEFAULT_SCORING_MODEL = {
  kind: 'normalized-mean' as const,
  likertMin: 1,
  likertMax: 5,
  primaryThreshold: 0.65,
  secondaryThreshold: 0.45,
};

export const ASSESSMENT_TIER_LABELS: Record<AssessmentTierId, string> = {
  quick: 'Quick',
  deep: 'Deep',
};

/** Free/Premium framing (§60–§61) — never a price, never a countdown. */
export const TIER_ACCESS_COPY = {
  free: 'Free',
  premium: 'Premium',
  deepBenefit: 'More situations and finer distinctions.',
} as const;

const ATTACHMENT_DEFINITION: AssessmentDefinition = {
  id: 'attachment-dynamics',
  title: 'Attachment Dynamics',
  description:
    'Explore how closeness, distance, reassurance, and repair tend to work for you — as dimensions you can read in context, not a type.',
  domain: 'attachment',
  status: 'live',
  implementation: 'attachment',
  currentVersion: { version: ATTACHMENT_ASSESSMENT_VERSION, scoringVersion: ATTACHMENT_SCORING_VERSION },
  versions: [{ version: ATTACHMENT_ASSESSMENT_VERSION, scoringVersion: ATTACHMENT_SCORING_VERSION }],
  tiers: [
    {
      id: 'quick',
      label: 'Quick',
      access: 'free',
      summary: `${ATTACHMENT_ASSESSMENT_ITEM_COUNTS.quick} scored prompts plus required context checks — a starting point.`,
      itemCount: ATTACHMENT_ASSESSMENT_ITEM_COUNTS.quick,
    },
    {
      id: 'deep',
      label: 'Deep',
      access: 'premium',
      summary: `${ATTACHMENT_ASSESSMENT_ITEM_COUNTS.deep} scored prompts with deeper capacity coverage, optional current-relationship material, and recent-context reflection.`,
      itemCount: ATTACHMENT_ASSESSMENT_ITEM_COUNTS.deep,
    },
  ],
  targets: [],
  questionBank: null,
  resultTargets: [],
  scoringModel: DEFAULT_SCORING_MODEL,
};

/**
 * Pattern Profile targets: canonical person-pattern ids (validated against
 * the catalog by tests). Declaring a target is infrastructure — the items
 * that score toward them come from editorial.
 */
const PATTERN_PROFILE_DEFINITION: AssessmentDefinition = {
  id: 'pattern-profile',
  title: 'Pattern Profile',
  description:
    'Surface recurring personal patterns and useful starting points in Pattern Dynamics — several matches, several contexts, and an honest "not enough information" when the answers do not say.',
  domain: 'person-patterns',
  status: 'development',
  implementation: 'generic',
  currentVersion: { version: 'pattern-profile-v0', scoringVersion: 'pattern-profile-scoring-v0' },
  versions: [{ version: 'pattern-profile-v0', scoringVersion: 'pattern-profile-scoring-v0' }],
  tiers: [
    { id: 'quick', label: 'Quick', access: 'free', summary: 'A short starting pass: the patterns most worth opening first.' },
    { id: 'deep', label: 'Deep', access: 'premium', summary: TIER_ACCESS_COPY.deepBenefit },
  ],
  targets: [
    { id: 'pattern-people-pleaser', kind: 'pattern', label: 'People-pleaser', route: { kind: 'pattern', slug: 'people-pleaser' }, contrastWith: 'pattern-self-assertion' },
    { id: 'pattern-self-assertion', kind: 'pattern', label: 'Stating your own position', route: { kind: 'pattern', slug: 'the-defensive-one' } },
    { id: 'pattern-perfectionist', kind: 'pattern', label: 'Perfectionist', route: { kind: 'pattern', slug: 'perfectionist' } },
    { id: 'pattern-over-control', kind: 'pattern', label: 'Controlling the outcome', route: { kind: 'pattern', slug: 'controller' } },
  ],
  questionBank: null,
  resultTargets: ['pattern'],
  scoringModel: DEFAULT_SCORING_MODEL,
};

/**
 * Relationship & Conflict targets: relationship tendencies — how someone
 * tends to respond around disagreement, closeness, pursuit, withdrawal,
 * repair, and control. They are never assigned as a personality identity
 * (§37), and safety-relevant answers only produce the Safety & Harm pointer.
 */
const RELATIONSHIP_CONFLICT_DEFINITION: AssessmentDefinition = {
  id: 'relationship-conflict-profile',
  title: 'Relationship & Conflict Profile',
  description:
    'How you tend to respond around disagreement, closeness, distance, pursuit, withdrawal, repair, responsibility, control, appeasement, expression, and reassurance — as tendencies in situations, not a relationship type.',
  domain: 'relationship-dynamics',
  status: 'development',
  implementation: 'generic',
  currentVersion: { version: 'relationship-conflict-v0', scoringVersion: 'relationship-conflict-scoring-v0' },
  versions: [{ version: 'relationship-conflict-v0', scoringVersion: 'relationship-conflict-scoring-v0' }],
  tiers: [
    { id: 'quick', label: 'Quick', access: 'free', summary: 'A short starting pass over the situations that come up most.' },
    { id: 'deep', label: 'Deep', access: 'premium', summary: TIER_ACCESS_COPY.deepBenefit },
  ],
  targets: [
    { id: 'tendency-appease', kind: 'relationship-tendency', label: 'Appeasing to keep things intact', contrastWith: 'tendency-express' },
    { id: 'tendency-express', kind: 'relationship-tendency', label: 'Saying what you want directly' },
    { id: 'tendency-pursue', kind: 'relationship-tendency', label: 'Moving toward when something feels off', contrastWith: 'tendency-withdraw' },
    { id: 'tendency-withdraw', kind: 'relationship-tendency', label: 'Stepping back when things get heavy' },
    { id: 'tendency-repair', kind: 'relationship-tendency', label: 'Returning to repair after a rupture' },
    { id: 'tendency-reassurance-seeking', kind: 'relationship-tendency', label: 'Looking for reassurance when unsure' },
    { id: 'safety-coercion-overlap', kind: 'safety-context', label: 'Answers that overlap with safety material' },
  ],
  questionBank: null,
  resultTargets: ['relationship-tendency', 'pattern'],
  scoringModel: DEFAULT_SCORING_MODEL,
};

const REGISTRY: Record<AssessmentFamilyId, AssessmentDefinition> = {
  'attachment-dynamics': ATTACHMENT_DEFINITION,
  'pattern-profile': PATTERN_PROFILE_DEFINITION,
  'relationship-conflict-profile': RELATIONSHIP_CONFLICT_DEFINITION,
};

export const ASSESSMENT_FAMILY_IDS = Object.keys(REGISTRY) as AssessmentFamilyId[];

export function getAssessmentDefinition(id: AssessmentFamilyId): AssessmentDefinition {
  return REGISTRY[id];
}

/** Hub card order (§51). */
export function listAssessmentDefinitions(): AssessmentDefinition[] {
  return ASSESSMENT_FAMILY_IDS.map((id) => REGISTRY[id]);
}

export function isAssessmentFamilyId(value: string): value is AssessmentFamilyId {
  return Object.prototype.hasOwnProperty.call(REGISTRY, value);
}

/**
 * Loads a question bank for a definition.
 *
 * Production: only an editorial `questionBank` on the definition can ever be
 * returned. The fixture loaders below sit inside a POSITIVE
 * `import.meta.env.DEV` branch with the dynamic imports written literally in
 * that branch — Vite replaces DEV with false and Rollup drops the branch
 * (and both fixture chunks) from production builds entirely, so draft items
 * cannot ship (§89). Storing the import inside a lambda on the definition
 * defeats that elimination, which is exactly why it lives here instead.
 */
export async function loadAssessmentQuestionBank(
  definition: AssessmentDefinition,
): Promise<AssessmentQuestionBank | null> {
  if (definition.questionBank) return definition.questionBank;
  if (import.meta.env.DEV) {
    try {
      if (definition.id === 'pattern-profile') {
        return (await import('../../data/assessments/devFixtureBanks')).PATTERN_PROFILE_FIXTURE_BANK;
      }
      if (definition.id === 'relationship-conflict-profile') {
        return (await import('../../data/assessments/devFixtureBanks')).RELATIONSHIP_CONFLICT_FIXTURE_BANK;
      }
    } catch {
      return null;
    }
  }
  return null;
}
