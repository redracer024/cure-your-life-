// Attachment Dynamics data barrel.
//
// Attachment Dynamics data combines production-authored educational modules
// and assessment items with separately marked development research scaffolds.
// Their contracts live in src/types/attachment.ts.

export { ATTACHMENT_DEVELOPMENT_NOTICE, ATTACHMENT_MEASUREMENT_CAVEAT, DEVELOPMENT_TAG } from './common';
export { ATTACHMENT_SECTIONS, ATTACHMENT_SECTION_GROUPS, getAttachmentSection } from './sections';
export { ATTACHMENT_CONTEXTS, getAttachmentContext } from './contexts';
export { ATTACHMENT_SOURCES, getAttachmentSource } from './sources';
export { ATTACHMENT_CONSTRUCTS, getAttachmentConstruct } from './constructs';
export { ATTACHMENT_ASSESSMENT_DEFINITION, ATTACHMENT_ASSESSMENT_VERSION, ATTACHMENT_ASSESSMENT_ITEM_COUNTS, ATTACHMENT_ASSESSMENT_NOTICE, ATTACHMENT_BASELINE_GUIDANCE, getAttachmentAssessmentDefinition, getAttachmentAssessmentItems } from './assessment';
export { ATTACHMENT_PAIRINGS, getAttachmentPairing, getAttachmentPairingPositionLabel, getAttachmentPairingTitle, canonicalizeAttachmentPairing } from './pairings';
export {
  ATTACHMENT_EVENT_STAGE_LABELS,
  ATTACHMENT_EVENT_STAGE_ORDER,
  ATTACHMENT_EVENT_EXAMPLE,
  createEmptyAttachmentEvent,
} from './events';
export { ATTACHMENT_OR_CONTEXT_CASES, getAttachmentOrContextCase } from './orContext';
export {
  ATTACHMENT_RELATIONSHIP_TARGETS,
  getAttachmentRelationshipTargetOption,
} from './targets';
export { ATTACHMENT_SECURITY_CAPACITIES, getAttachmentSecurityCapacity } from './security';
export { ATTACHMENT_SUBSTANCE_STATES, getAttachmentSubstanceState } from './substances';
export { ATTACHMENT_SPACE_SIGNALS, ATTACHMENT_SPACE_NOTICE, getAttachmentSpaceSignal } from './withdrawal';
export {
  ATTACHMENT_DEVELOPMENT_INFLUENCES,
  getAttachmentDevelopmentInfluence,
} from './development';
export {
  ATTACHMENT_CONTENT_MODES,
  ATTACHMENT_CONTENT_STATUSES,
  ATTACHMENT_PRODUCTION_STATUSES,
  ATTACHMENT_CLAIM_STRENGTHS,
  ATTACHMENT_SOURCE_TIERS,
  getAttachmentContentMode,
  getAttachmentSourceTier,
} from './contentModes';
export { ATTACHMENT_PERSPECTIVE_FRAMES, getAttachmentPerspectiveFrame } from './perspectives';
export {
  ATTACHMENT_INTERPRETATION_HEURISTICS,
  ATTACHMENT_READINESS_LABELS,
  ATTACHMENT_READINESS_NOTICE,
} from './readiness';
export { ATTACHMENT_SECURITY_COMPOSITES, getAttachmentSecurityComposite } from './securityComposites';
export { ATTACHMENT_ITEM_FAMILIES, getAttachmentItemFamily, getAttachmentItemFamiliesForBand } from './itemFamilies';
export {
  ATTACHMENT_ASSESSMENT_BANDS,
  ATTACHMENT_ASSESSMENT_BLUEPRINT,
  ATTACHMENT_ASSESSMENT_LENGTH_PROFILES,
  getAttachmentAssessmentBand,
} from './assessmentBlueprint';
export {
  ATTACHMENT_AUTHORING_MANIFEST,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_REQUIRED_AUTHORING_SECTIONS,
  getAttachmentAuthoringTarget,
} from './authoringManifest';
export {
  ATTACHMENT_AUTHORED_MODULES,
  ATTACHMENT_AUTHORED_MODULE_SEQUENCE,
  ATTACHMENT_RESULTS_JOURNEY_SEQUENCE,
  ATTACHMENT_FOUNDATIONS_SEQUENCE,
  ATTACHMENT_RELATIONSHIP_SEQUENCE,
  ATTACHMENT_STATE_CONTEXT_SEQUENCE,
  ATTACHMENT_REFLECTION_SEQUENCE,
  ATTACHMENT_PAIRINGS_SEQUENCE,
  getAttachmentContentModule,
  getAttachmentAuthoredModulesForSection,
} from './contentModules';
export { ATTACHMENT_SOURCE_COVERAGE, getAttachmentSourceCoverage } from './sourceCoverage';
export { ATTACHMENT_RESEARCH_GAPS, getAttachmentResearchGap } from './researchGaps';
export { ATTACHMENT_SOURCE_CONFLICTS, getAttachmentSourceConflict } from './sourceConflicts';
export { ATTACHMENT_CLAIM_PROHIBITIONS, getAttachmentClaimProhibition } from './claimProhibitions';
export { summarizeAttachmentAuthoringReadiness } from './sourceReadiness';
