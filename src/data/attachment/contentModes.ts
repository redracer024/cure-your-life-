import type {
  AttachmentClaimStrength,
  AttachmentContentMode,
  AttachmentContentStatus,
  AttachmentSourceTier,
  AttachmentSourceTierDefinition,
} from '../../types/attachment';

/**
 * CONTENT GOVERNANCE REGISTRIES — DEVELOPMENT SCAFFOLD.
 *
 * These describe what kind of thing a piece of content is, how strongly it may
 * claim to be supported, what level of source it needs, and how far through
 * review it is. They are authoring/governance metadata; they do not author final
 * content.
 */

export interface AttachmentContentModeDefinition {
  id: AttachmentContentMode;
  label: string;
  purpose: string;
  /** True when the mode may carry structured item responses. */
  assessmentBearing: boolean;
}

export const ATTACHMENT_CONTENT_MODES: readonly AttachmentContentModeDefinition[] = [
  { id: 'educational', label: 'Educational', purpose: 'Teaches theory and evidence.', assessmentBearing: false },
  { id: 'reflective', label: 'Reflective', purpose: 'Helps the reader observe their own experience.', assessmentBearing: false },
  { id: 'assessment', label: 'Assessment', purpose: 'Contributes structured item responses.', assessmentBearing: true },
  { id: 'contextual', label: 'Contextual', purpose: 'Clarifies whether behaviour may reflect circumstances.', assessmentBearing: false },
  { id: 'practice', label: 'Practice', purpose: 'Offers exercises or behaviour experiments.', assessmentBearing: false },
  { id: 'perspective', label: 'Perspective', purpose: 'Optional interpretive lens, kept separate from science.', assessmentBearing: false },
];

export const ATTACHMENT_CONTENT_STATUSES: readonly AttachmentContentStatus[] = [
  'development',
  'draft',
  'research-reviewed',
  'editorial-reviewed',
  'production',
];

/** Status values that mean content is finished and must carry no dev markers. */
export const ATTACHMENT_PRODUCTION_STATUSES: readonly AttachmentContentStatus[] = ['production'];

export interface AttachmentClaimStrengthDefinition {
  id: AttachmentClaimStrength;
  label: string;
  /** How the claim may be phrased in user-facing copy. */
  phrasing: string;
  /** True when the claim needs Tier 1/2 support before production. */
  needsStrongSource: boolean;
}

export const ATTACHMENT_CLAIM_STRENGTHS: readonly AttachmentClaimStrengthDefinition[] = [
  { id: 'well-supported', label: 'Well supported', phrasing: 'Research consistently finds…', needsStrongSource: true },
  { id: 'plausible', label: 'Plausible', phrasing: 'Evidence suggests…', needsStrongSource: true },
  { id: 'interpretive', label: 'Interpretive', phrasing: 'One possible reading is…', needsStrongSource: false },
  { id: 'uncertain', label: 'Uncertain', phrasing: 'This is not well established yet…', needsStrongSource: false },
];

export const ATTACHMENT_SOURCE_TIERS: readonly AttachmentSourceTierDefinition[] = [
  {
    tier: 1,
    label: 'Foundational peer-reviewed',
    description: 'Core attachment theory and evidence (e.g. Bowlby, Ainsworth, Mikulincer & Shaver), meta-analyses, systematic reviews, and validated measures.',
    bodySignalCreated: false,
  },
  {
    tier: 2,
    label: 'High-quality secondary / clinical',
    description: 'Reputable attachment researchers, major clinical frameworks, and rigorous textbooks.',
    bodySignalCreated: false,
  },
  {
    tier: 3,
    label: 'Practical / popular',
    description: 'Workbooks and practitioner material that summarise the field but are not primary evidence.',
    bodySignalCreated: false,
  },
  {
    tier: 4,
    label: 'BodySignal-created synthesis',
    description: 'Interpretation, exercises, and reflection frameworks created by BodySignal. Never presented as settled evidence.',
    bodySignalCreated: true,
  },
];

export function getAttachmentSourceTier(tier: AttachmentSourceTier): AttachmentSourceTierDefinition | undefined {
  return ATTACHMENT_SOURCE_TIERS.find((entry) => entry.tier === tier);
}

export function getAttachmentContentMode(id: AttachmentContentMode): AttachmentContentModeDefinition | undefined {
  return ATTACHMENT_CONTENT_MODES.find((mode) => mode.id === id);
}
