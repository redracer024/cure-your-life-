// Relationship Dynamics (Genre 10) — public API surface.
//
// Import from here everywhere outside the domain. NOTE: draft records and
// module prose are intentionally NOT re-exported — they live behind the
// DEV-guarded ./draftRegistry loader so unpublished content never enters the
// production bundle.

export type {
  DynamicContentClass,
  DynamicModuleKind,
  DynamicModuleRef,
  DynamicPosition,
  DynamicProvenanceLevel,
  RelationshipDynamicDefinition,
} from './types';
export {
  DYNAMIC_CONTENT_CLASSES,
  DYNAMIC_CONTENT_CLASS_LABELS,
  DYNAMIC_MODULE_KINDS,
  DYNAMIC_MODULE_KIND_LABELS,
  DYNAMIC_PROVENANCE_LEVELS,
  FORBIDDEN_DYNAMIC_MODULES,
  REQUIRED_DYNAMIC_MODULES,
  isDynamicContentClass,
  validateRelationshipDynamicStructure,
} from './types';

export {
  ACTUAL_VICTIMIZATION_GUARDRAIL,
  ASYMMETRY_STATEMENT,
  COERCION_CHECK_CONTEXT_PREFIX,
  COERCION_CHECK_NOTE,
  FORBIDDEN_SYMMETRY_PHRASES,
  SAFETY_BANNER_LABEL,
  hasActualVictimizationGuardrail,
  hasCoercionCheck,
  hasSafetyOverrideNote,
  scanForSymmetryPhrases,
  validateDynamicSafety,
} from './safetyRules';

export {
  RELATIONSHIP_DYNAMICS,
  getRelationshipDynamic,
  getRelationshipDynamicBySlug,
  getRelationshipDynamics,
  listPublishedRelationshipDynamicIds,
  type RelationshipDynamicQuery,
} from './registry';

export {
  DYNAMIC_EDITORIAL_STAGES,
  DYNAMIC_EDITORIAL_STAGE_LABELS,
  deriveDynamicEditorialStage,
  isPublicationReady,
  moduleCompleteness,
  type DynamicEditorialStage,
  type DynamicModuleCompleteness,
} from './editorial';

export {
  moduleKinds,
  validateRelationshipDynamic,
  validateRelationshipDynamicRegistry,
  type DynamicValidationContext,
  type DynamicValidationIssue,
} from './validation';

export { RELATIONSHIP_DYNAMIC_SEARCH_SUBTITLE, buildRelationshipDynamicSearchIndex } from './search';
