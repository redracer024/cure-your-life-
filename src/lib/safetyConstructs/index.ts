// Safety Constructs (Genre 11) — public API surface.
//
// Import from here everywhere outside the domain. NOTE: draft records and
// manuscript prose are intentionally NOT re-exported — they live behind the
// DEV-guarded ./draftRegistry loader so unpublished safety content never
// enters the production bundle.

export type {
  SafetyConstructContentClass,
  SafetyConstructDefinition,
  SafetyConstructDistinction,
  SafetyConstructGuideRef,
  SafetyGuideKind,
} from './types';
export {
  FORBIDDEN_ASSESSMENT_KEYS,
  SAFETY_CONSTRUCT_BADGE,
  SAFETY_CONSTRUCT_CONTENT_CLASS,
  SAFETY_CONSTRUCT_CONTENT_CLASS_LABELS,
  SAFETY_GUIDE_KINDS,
  SAFETY_GUIDE_KIND_LABELS,
  isSafetyConstructContentClass,
  isSafetyGuideKind,
  validateSafetyConstructStructure,
} from './types';

export {
  SAFETY_CONSTRUCTS,
  getSafetyConstruct,
  getSafetyConstructBySlug,
  getSafetyConstructs,
  listPublishedSafetyConstructIds,
  type SafetyConstructQuery,
} from './registry';

export {
  SAFETY_EDITORIAL_STAGES,
  SAFETY_EDITORIAL_STAGE_LABELS,
  deriveSafetyConstructEditorialStage,
  isSafetyPublicationReady,
  type SafetyEditorialStage,
} from './editorial';

export {
  validateSafetyConstruct,
  validateSafetyConstructRegistry,
  type SafetyValidationContext,
  type SafetyValidationIssue,
} from './validation';

export { SAFETY_CONSTRUCT_SEARCH_SUBTITLE, buildSafetyConstructSearchIndex } from './search';

export {
  SAFETY_GUIDE_MARKER_NAMES,
  assembleGuideFile,
  extractMarkedGuideBody,
  guideBeginMarker,
  guideEndMarker,
  hasMarkedGuideBody,
  stripGuideFrontmatter,
} from './guideFormat';
