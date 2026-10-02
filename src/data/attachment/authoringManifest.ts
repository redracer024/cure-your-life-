import type {
  AttachmentAuthoringManifest,
  AttachmentAuthoringTarget,
} from '../../types/attachment';

/**
 * AUTHORING MANIFEST — the machine-readable list of every final content target.
 *
 * A later authoring pass works through it systematically and completion can be
 * measured against it. Most targets remain development scaffolds at status
 * `development` with `development: true`. A target that has real authored copy
 * moves to `production` and sets `development: false` — a production target must
 * never still carry a development marker (see tests/attachment-content-system.ts
 * and tests/attachment-authored-content.ts). Production batches so far:
 *  - batch 1 (foundations): `overview`, `development-and-origins`,
 *    `working-models`, `anxiety-and-avoidance`;
 *  - batch 2 (relationships): `relationships`, `space-and-independence`,
 *    `conflict`, `communication`, `repair-and-reconnection`;
 *  - batch 3 (relationships, continued): `reassurance-and-pursuit`,
 *    `digital-communication`, `sex-and-intimacy`, `receiving-care`,
 *    `separation-and-breakups`;
 *  - batch 4 (body / state / context): `body-and-nervous-system`,
 *    `context-and-activation`, `substance-state`, `attachment-or-context`;
 *  - batch 5 (reflection / change): `secure-functioning`,
 *    `toward-greater-security`, `attachment-event-reflection`,
 *    `journal-reflection`, `perspectives`;
 *  - batch 6 (pairings): dimensional interaction-pattern module, with no
 *    compatibility ranking or outcome prediction;
 * *  - batch 7 (results and journey): dimensional result interpretation and
 *    longitudinal reflection modules.
 *
 * `digital-communication`, `sex-and-intimacy`, and `separation-and-breakups`
 * are production modules whose RESEARCH coverage is still thin or absent. They
 * are shipped only because every statement that is not covered by a registered
 * source is framed as BodySignal contextual synthesis and their claim strength
 * is lowered accordingly; their coverage gaps stay open.
 */

type AuthoringTargetSeed = Omit<AttachmentAuthoringTarget, 'development'> & {
  /** Defaults to true (development scaffold) when omitted. */
  development?: boolean;
};

const target = (entry: AuthoringTargetSeed): AttachmentAuthoringTarget => ({
  development: true,
  ...entry,
});

export const ATTACHMENT_AUTHORING_TARGETS: readonly AttachmentAuthoringTarget[] = [
  target({
    id: 'overview',
    sectionId: 'overview',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: ['closeness-seeking-leaning', 'self-reliant-leaning'],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    // Re-homed out of `overview` into its own tab in the Body / State / Context
    // cluster so the four anti-over-attribution modules read in sequence; the
    // interactive Overview panel is unchanged and this is a move, not a copy.
    id: 'attachment-or-context',
    sectionId: 'attachment-or-context',
    mode: 'contextual',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    // Authored as explicit BodySignal contextual synthesis on a high-sensitivity
    // target; `gap-coercion-violence-context` stays open.
    status: 'production',
    development: false,
  }),
  target({
    id: 'development-and-origins',
    sectionId: 'origins',
    mode: 'educational',
    requiredDepth: 'deep',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'working-models',
    sectionId: 'origins',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'anxiety-and-avoidance',
    // Kept in the `origins` section so the foundations progression reads
    // overview → development-and-origins → working-models → anxiety-and-avoidance.
    sectionId: 'origins',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: ['closeness-seeking-leaning', 'self-reliant-leaning'],
    assessmentRelevance: true,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'secure-functioning',
    sectionId: 'toward-security',
    mode: 'educational',
    requiredDepth: 'deep',
    requiredSourceTier: 2,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: false,
    // Production as an evidence-supported synthesis of the security-capacity
    // literature; `gap-receiving-care-dyadic` stays open and readiness is NOT
    // promoted just because production copy now exists.
    status: 'production',
    development: false,
  }),
  target({
    id: 'relationships',
    sectionId: 'relationships',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: ['closeness-seeking-leaning', 'self-reliant-leaning'],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'reassurance-and-pursuit',
    sectionId: 'reassurance',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: ['closeness-seeking-leaning', 'entangled-one'],
    assessmentRelevance: true,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    id: 'space-and-independence',
    sectionId: 'space-and-independence',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: ['self-reliant-leaning'],
    assessmentRelevance: true,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    id: 'conflict',
    sectionId: 'conflict',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: ['controller'],
    assessmentRelevance: false,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    id: 'communication',
    sectionId: 'communication',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'digital-communication',
    sectionId: 'communication',
    mode: 'educational',
    requiredDepth: 'brief',
    requiredSourceTier: 2,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    // Production as an explicitly evidence-limited BodySignal contextual module;
    // `gap-digital-communication` stays open.
    status: 'production',
    development: false,
  }),
  target({
    id: 'sex-and-intimacy',
    sectionId: 'sex-and-intimacy',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 2,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    // Production as an evidence-limited module; `gap-sex-intimacy` stays open.
    status: 'production',
    development: false,
  }),
  target({
    id: 'receiving-care',
    sectionId: 'receiving-care',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: ['over-responsible-one', 'rescuer'],
    assessmentRelevance: true,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'separation-and-breakups',
    sectionId: 'separation',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: true,
    // Production as an evidence-limited module; `gap-separation-breakups` stays open.
    status: 'production',
    development: false,
  }),
  target({
    id: 'repair-and-reconnection',
    sectionId: 'repair',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    id: 'body-and-nervous-system',
    sectionId: 'body-and-nervous-system',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    // Production as an explicitly evidence-limited module: the physiology
    // research is heterogeneous and confounded, so `gap-attachment-physiology`
    // and the avoidant-decoupling / pain / autonomic / inflammation / partner-
    // support gaps stay open and source readiness is NOT promoted.
    status: 'production',
    development: false,
  }),
  target({
    // Re-homed out of `body-and-nervous-system` into its own Reflection / Change
    // section so the interactive event-trace shell sits beneath the authored
    // event-reflection explanation instead of under unrelated body copy. This is
    // a move, not a copy. Production as a BodySignal-created reflective structure
    // (it is not a validated clinical instrument).
    id: 'attachment-event-reflection',
    sectionId: 'attachment-event-reflection',
    mode: 'reflective',
    requiredDepth: 'brief',
    requiredSourceTier: 4,
    claimSensitivity: 'low',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    // Its own section so the Body / State / Context cluster keeps the
    // Body → Context → Substance → Attachment-or-Context reading order.
    id: 'context-and-activation',
    sectionId: 'context-and-activation',
    mode: 'contextual',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    // Production as explicit state-vs-trait contextual synthesis; its substance
    // interaction and physiology gaps stay open and readiness is NOT promoted.
    status: 'production',
    development: false,
  }),
  target({
    id: 'substance-state',
    sectionId: 'substances-and-state',
    mode: 'educational',
    requiredDepth: 'standard',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: true,
    // Production as a state module that never feeds the trait score; the acute
    // intoxication, withdrawal, stimulant, craving, avoidant-pathway and
    // partner-intoxication gaps stay open and readiness is NOT promoted.
    status: 'production',
    development: false,
  }),
  target({
    // Production as explicitly separated interpretive content: every
    // non-scientific perspective stays separateFromScience and is never presented
    // as the mechanism of attachment.
    id: 'perspectives',
    sectionId: 'perspectives',
    mode: 'perspective',
    requiredDepth: 'brief',
    requiredSourceTier: 4,
    claimSensitivity: 'low',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'toward-greater-security',
    sectionId: 'toward-security',
    mode: 'reflective',
    requiredDepth: 'standard',
    requiredSourceTier: 2,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: false,
    // Production as a reflective change module; `gap-earned-security-change`
    // stays open and readiness is NOT promoted by production status.
    status: 'production',
    development: false,
  }),
  target({
    // Production as a BodySignal-created reflective tool; the copy does not claim
    // journaling itself is a validated attachment treatment.
    id: 'journal-reflection',
    sectionId: 'journal',
    mode: 'reflective',
    requiredDepth: 'brief',
    requiredSourceTier: 4,
    claimSensitivity: 'low',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'pairings',
    sectionId: 'pairings',
    mode: 'educational',
    requiredDepth: 'deep',
    requiredSourceTier: 2,
    claimSensitivity: 'moderate',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: false,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    id: 'journey-across-time',
    sectionId: 'journey-across-time',
    mode: 'reflective',
    requiredDepth: 'brief',
    requiredSourceTier: 4,
    claimSensitivity: 'low',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: false,
    status: 'production',
    development: false,
  }),
  target({
    id: 'assessment',
    sectionId: 'assessment',
    mode: 'assessment',
    requiredDepth: 'deep',
    requiredSourceTier: 1,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
  target({
    id: 'results-comparison',
    sectionId: 'assessment',
    mode: 'contextual',
    requiredDepth: 'standard',
    requiredSourceTier: 2,
    claimSensitivity: 'high',
    userFacing: true,
    requiredRelatedConstructs: [],
    assessmentRelevance: true,
    contextRelevance: true,
    status: 'production',
    development: false,
  }),
];

export const ATTACHMENT_AUTHORING_MANIFEST: AttachmentAuthoringManifest = {
  version: '1.0.0-attachment-assessment-results-journey',
  targets: [...ATTACHMENT_AUTHORING_TARGETS],
  development: false,
};

/** Section ids that must have at least one authoring target. */
export const ATTACHMENT_REQUIRED_AUTHORING_SECTIONS = [
  'overview',
  'origins',
  'relationships',
  'conflict',
  'communication',
  'reassurance',
  'space-and-independence',
  'sex-and-intimacy',
  'receiving-care',
  'separation',
  'repair',
  'body-and-nervous-system',
  'context-and-activation',
  'substances-and-state',
  'attachment-or-context',
  'perspectives',
  'toward-security',
  'attachment-event-reflection',
  'journal',
  'pairings',
  'journey-across-time',
  'assessment',
] as const;

export function getAttachmentAuthoringTarget(id: string): AttachmentAuthoringTarget | undefined {
  return ATTACHMENT_AUTHORING_TARGETS.find((entry) => entry.id === id);
}
