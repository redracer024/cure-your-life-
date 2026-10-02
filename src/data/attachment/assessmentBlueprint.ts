import type {
  AttachmentAssessmentBandDefinition,
  AttachmentAssessmentBandId,
  AttachmentAssessmentBlueprint,
  AttachmentAssessmentLengthProfile,
} from '../../types/attachment';
import { ATTACHMENT_ITEM_FAMILIES } from './itemFamilies';

/**
 * The production assessment blueprint fixes each band’s purpose and scoring role.
 * Item wording and mode membership are versioned in assessment.ts.
 */

const familiesFor = (dimension: 'anxiety' | 'avoidance' | 'security' | 'activation', scopes: string[]) =>
  ATTACHMENT_ITEM_FAMILIES.filter(
    (family) => family.dimension === dimension && family.scopeCompatibility.some((scope) => scopes.includes(scope)),
  ).map((family) => family.id);

const SECURITY_FAMILY_IDS = ATTACHMENT_ITEM_FAMILIES.filter((family) => family.dimension === 'security').map(
  (family) => family.id,
);

export const ATTACHMENT_ASSESSMENT_BANDS: readonly AttachmentAssessmentBandDefinition[] = [
  {
    id: 'general-romantic',
    label: 'General romantic attachment',
    intent: 'Measures broad anxiety and avoidance tendencies across romantic relationships, independent of any one person.',
    scope: 'general',
    dimensions: ['anxiety', 'avoidance'],
    required: true,
    contributesToScore: true,
    qualifiesInterpretationOnly: false,
    repeatableIndependently: true,
    itemFamilyIds: [
      ...familiesFor('anxiety', ['general']),
      ...familiesFor('avoidance', ['general']),
    ],
    development: false,
  },
  {
    id: 'current-relationship',
    label: 'Current relationship',
    intent: 'Measures anxiety and avoidance toward one specific partner, kept separate from the general tendency.',
    scope: 'current-relationship',
    dimensions: ['anxiety', 'avoidance'],
    required: false,
    contributesToScore: true,
    qualifiesInterpretationOnly: false,
    repeatableIndependently: true,
    itemFamilyIds: [
      ...familiesFor('anxiety', ['current-relationship']),
      ...familiesFor('avoidance', ['current-relationship']),
    ],
    development: false,
  },
  {
    id: 'secure-functioning',
    label: 'Secure functioning',
    intent: 'Measures positive capacities directly, rather than inferring security from low anxiety and avoidance.',
    scope: 'security',
    dimensions: ['security'],
    required: true,
    contributesToScore: true,
    qualifiesInterpretationOnly: false,
    repeatableIndependently: true,
    itemFamilyIds: [...SECURITY_FAMILY_IDS],
    development: false,
  },
  {
    id: 'context-state-check',
    label: 'Context / state check',
    intent: 'Records circumstances (instability, conflict, intoxication, stress) that qualify how the scores may be read. Never scored as attachment.',
    dimensions: [],
    required: true,
    contributesToScore: false,
    qualifiesInterpretationOnly: true,
    repeatableIndependently: true,
    itemFamilyIds: [],
    development: false,
  },
  {
    id: 'recent-interaction',
    label: 'Recent interaction',
    intent: 'Optional state-level reflection on how loaded closeness has felt recently. Never overwrites the trait scores.',
    scope: 'state',
    dimensions: ['activation'],
    required: false,
    contributesToScore: false,
    qualifiesInterpretationOnly: true,
    repeatableIndependently: true,
    itemFamilyIds: familiesFor('activation', ['state']),
    development: false,
  },
];

export const ATTACHMENT_ASSESSMENT_LENGTH_PROFILES: readonly AttachmentAssessmentLengthProfile[] = [
  {
    id: 'quick',
    label: 'Quick check',
    targetScoredItems: [16, 20],
    includesBands: ['general-romantic', 'secure-functioning', 'context-state-check'],
    description:
      'A 20-item short pass covering both dimensions and all nine security capacities, plus required unscored context checks.',
    development: false,
  },
  {
    id: 'deep',
    label: 'Deep assessment',
    targetScoredItems: [36, 48],
    includesBands: ['general-romantic', 'current-relationship', 'secure-functioning', 'context-state-check', 'recent-interaction'],
    description:
      'A 36-item fuller pass, or 46 items when the optional current-relationship band is included, with deeper capacity coverage, required context checks, and optional recent-interaction reflection.',
    development: false,
  },
];

export const ATTACHMENT_ASSESSMENT_BLUEPRINT: AttachmentAssessmentBlueprint = {
  id: 'attachment-dynamics-blueprint',
  version: 'attachment-assessment-blueprint-v1',
  bands: [...ATTACHMENT_ASSESSMENT_BANDS],
  lengthProfiles: [...ATTACHMENT_ASSESSMENT_LENGTH_PROFILES],
  development: false,
};

export function getAttachmentAssessmentBand(id: AttachmentAssessmentBandId): AttachmentAssessmentBandDefinition | undefined {
  return ATTACHMENT_ASSESSMENT_BANDS.find((band) => band.id === id);
}
