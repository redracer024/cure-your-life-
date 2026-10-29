// HANDBOOK PRODUCTION PLAN — EDITORIAL PLANNING DATA ONLY.
//
// This module is NOT part of the production runtime graph. It is imported
// only by:
//   - the DEV-only Handbook Production board (via a DEV-guarded dynamic
//     import, mirroring draftSources.ts — the module is tree-shaken out of
//     every production build)
//   - node-side editorial tooling and tests (tsx)
//
// It never mutates canonical data, never publishes anything, never approves
// anything, and contains no handbook prose. Editorial chat writes the books;
// this file only manages the factory.
//
// Terminology (editorial direction, no schema renames):
//   The long-form humorous handbook layer is treated editorially as the
//   SATIRICAL GUIDE. Existing internal identifiers (brutalGuide, brutal-*,
//   'brutal-guide' contentType, BrutalGuide type) are stable compatibility
//   names and are NOT renamed. Reader-facing labels ("Brutal" tab,
//   "Full Brutal Guide") are also untouched; only DEV/editorial-facing
//   labels prefer "Satirical Guide".

// ---------------------------------------------------------------------------
// Production status model (§17) — production WORKFLOW metadata only.
// Never overloaded onto canonical publication state; derivation happens in
// handbookProductionBoard.ts.
// ---------------------------------------------------------------------------

export const HANDBOOK_PRODUCTION_STATUSES = [
  'not-started',
  'raw-source',
  'editorial-in-progress',
  'satirical-ready',
  'recovery-ready',
  'pair-ready',
  'imported-needs-review',
  'approved-unpublished',
  'published',
  'blocked-taxonomy',
  'blocked-source',
  'superseded',
  // Genre 10 (Relationship Dynamics) dispositions — the person-pair columns
  // cannot represent them: a crossover-only dynamic is carried by existing
  // person-pattern canonicals, and a safety-class construct has no pair at
  // all. Added under the authorized Genre 10 implementation pass; Genres 1–9
  // behavior is unchanged.
  'crossover-only',
  'safety-class',
  // Genre 11 (Sensitive Title Review) taxonomy-ruling states — documented
  // schema extension from docs/BodySignal-genre11-sensitive-title-taxonomy.md
  // (Part X): a ruled row is either queued for its editorial rewrite
  // ('taxonomy-resolved'), folded into an existing canonical
  // ('merged-existing'), or no longer carried at all ('retired'). Genres 1–10
  // values are unchanged.
  'taxonomy-resolved',
  'merged-existing',
  'retired',
] as const;

export type HandbookProductionStatus = (typeof HANDBOOK_PRODUCTION_STATUSES)[number];

export const HANDBOOK_PRODUCTION_STATUS_LABELS: Record<HandbookProductionStatus, string> = {
  'not-started': 'Not started',
  'raw-source': 'Raw source present',
  'editorial-in-progress': 'Editorial in progress',
  'satirical-ready': 'Satirical ready (Recovery missing)',
  'recovery-ready': 'Recovery ready (Satirical missing)',
  'pair-ready': 'Pair ready (not imported)',
  'imported-needs-review': 'Imported — needs review',
  'approved-unpublished': 'Approved — unpublished',
  published: 'Published',
  'blocked-taxonomy': 'Blocked — taxonomy review',
  'blocked-source': 'Blocked — source problem',
  superseded: 'Superseded',
  'crossover-only': 'Crossover-only (retired as a dynamic)',
  'safety-class': 'Moved to safety (safety-class construct)',
  'taxonomy-resolved': 'Taxonomy resolved — editorial rewrite needed',
  'merged-existing': 'Merged — existing canonical carries it',
  retired: 'Retired — concept not carried',
};

// ---------------------------------------------------------------------------
// Recovery voice direction (§4) — EDITORIAL VOICE RULE, documentation only.
// No existing Recovery manuscript is bulk-edited; new/updated Recovery work
// is held to this direction at human editorial review.
// ---------------------------------------------------------------------------

export const RECOVERY_VOICE_DIRECTION = {
  summary:
    'Recovery voice: direct, blunt, adult, unsentimental, practical, occasionally profane; willing to call out excuses and rationalizations; accountable without inventing motives; context-aware without sugarcoating; safety-aware without drowning every chapter in disclaimers.',
  coreEnergy: [
    'Here is what you\'re doing.',
    'Here is what it costs.',
    'Here is what part is yours.',
    'Here is what is not yours.',
    'Here is the bullshit excuse to stop using.',
    'Here is the next move.',
  ],
  constraints: [
    'Editorial voice rule only — no bulk rewrites of existing Recovery manuscripts.',
    'Accountable without inventing motives; context-aware without sugarcoating.',
    'Safety-aware without drowning every chapter in disclaimers.',
  ],
} as const;

// ---------------------------------------------------------------------------
// Recovery voice audit placeholder (§35) — editorial-only field.
// Values are seeded MANUALLY where an explicit human decision exists in the
// repository. Nothing is auto-classified; every imported Recovery guide
// currently defaults to 'not-reviewed'. No bulk labels.
// ---------------------------------------------------------------------------

export const RECOVERY_VOICE_REVIEW_VALUES = ['not-reviewed', 'legacy-soft', 'direct-pass-needed', 'direct-approved'] as const;
export type RecoveryVoiceReview = (typeof RECOVERY_VOICE_REVIEW_VALUES)[number];

/**
 * Manual, evidence-backed voice-review state per imported Recovery guide.
 * Only entries with an explicit prior human decision in the repository may
 * deviate from 'not-reviewed'. Today: none — the ledger records editorial
 * PASS/REVIEW events but no voice-direction ruling, so everything is
 * 'not-reviewed'. Kept as a map (not an auto-derived field) on purpose.
 */
export const RECOVERY_VOICE_REVIEW: Record<string, RecoveryVoiceReview> = {
  'recovery-people-pleaser-waffles': 'not-reviewed',
  'recovery-chronic-liar-echo': 'not-reviewed',
  'recovery-invisible-one-claude': 'not-reviewed',
  'recovery-avoider-door-you-can-choose': 'not-reviewed',
};

// ---------------------------------------------------------------------------
// Editorial reference kinds.
// A plan entry is either a real canonical pattern id ('canonical'), an
// established canonical alias ('alias-of' — resolved to its canonical
// target), a legacy classic-dictionary id ('legacy'), a planned concept
// ('planned' — NOT a canonical id, never invented), or a relationship
// dynamic ('relationship-dynamic' — never a person-pattern canonical).
// ---------------------------------------------------------------------------

export type HandbookPlanRefKind = 'canonical' | 'alias-of' | 'legacy' | 'planned' | 'relationship-dynamic';

// ---------------------------------------------------------------------------
// Genre 10 (Relationship Dynamics) plan fields — the documented schema
// extension from the Genre 10 model ruling (Part XI). Optional and additive:
// only relationship-dynamic refs carry them; Genres 1–9 refs never do.
// ---------------------------------------------------------------------------

export const RELATIONSHIP_DYNAMIC_DISPOSITIONS = [
  'active-loop-await-package', // roster-ruled loop dynamic, no package yet
  'imported-needs-review', // package imported verbatim, awaiting human review
  'approved-unpublished', // human-approved, publication still gated
  'published', // published record
  'crossover-only', // retired as a dynamic; person-pattern canonicals carry it
  'safety-class-await-rewrite', // moved to safety; Genre 11 taxonomy ruled — awaits safety-module rewrite + human review
  'safety-construct-implemented', // safety construct IMPORTED into the dedicated Safety Constructs registry (needs-review, unpublished)
] as const;

export type RelationshipDynamicDisposition = (typeof RELATIONSHIP_DYNAMIC_DISPOSITIONS)[number];

export const RELATIONSHIP_DYNAMIC_DISPOSITION_LABELS: Record<RelationshipDynamicDisposition, string> = {
  'active-loop-await-package': 'Active loop — await source package',
  'imported-needs-review': 'Imported — needs review',
  'approved-unpublished': 'Approved — unpublished',
  published: 'Published',
  'crossover-only': 'Retired to crossover-only',
  'safety-class-await-rewrite': 'Moved to safety — Genre 11 ruled, rewrite queued',
  'safety-construct-implemented': 'Safety construct implemented — imported, needs review',
};

export type RelationshipDynamicPlanContentClass = 'interaction-loop' | 'role-loop' | 'safety-construct';

// ---------------------------------------------------------------------------
// Genre 11 (Sensitive Title Review) plan fields — the documented schema
// extension from the Genre 11 taxonomy ruling
// (docs/BodySignal-genre11-sensitive-title-taxonomy.md, Parts IV–V, X).
// Optional and additive: only sensitive-title refs carry them; Genres 1–10
// refs never do. Dispositions are the §4 vocabulary recorded in full — rows
// currently use 6 of the 11. These fields gate production states; they never
// publish, promote, or create canonicals.
// Title policy (Part XVI correction pass): recognizable title first, precise
// behavioral definition underneath — taxonomyFinalName is the user-facing
// title (kept when recognizable), taxonomyTarget carries the internal
// teaching center / owning surface.
// ---------------------------------------------------------------------------

export const TAXONOMY_DISPOSITIONS = [
  'keep-as-person-pattern', // pattern survives under its source title
  'keep-but-rename', // person pattern survives under a behavioral final name
  'merge-into-existing-canonical', // an existing canonical already carries the center
  'convert-to-relationship-dynamic', // ruled to live as an interaction loop (never used so far)
  'move-to-safety', // safety construct — asymmetric, human review gated
  'move-to-attachment', // routed to Attachment Dynamics education, no own canonical
  'move-to-clinical-reality', // routed to Medical / Psychological Reality
  'cross-module-concept', // cross-module teaching label only
  'non-canonical-teaching-label', // appears in teaching, never as a canon record
  'retire', // concept not carried
  'defer-source-review', // ruling complete, outcome needs approved sources
] as const;

export type TaxonomyDisposition = (typeof TAXONOMY_DISPOSITIONS)[number];

export const TAXONOMY_DISPOSITION_LABELS: Record<TaxonomyDisposition, string> = {
  'keep-as-person-pattern': 'Keep as person pattern',
  'keep-but-rename': 'Keep but rename (behavioral final name)',
  'merge-into-existing-canonical': 'Merge into existing canonical',
  'convert-to-relationship-dynamic': 'Convert to relationship dynamic',
  'move-to-safety': 'Move to safety (safety construct)',
  'move-to-attachment': 'Move to attachment education',
  'move-to-clinical-reality': 'Move to clinical / psychological reality',
  'cross-module-concept': 'Cross-module concept',
  'non-canonical-teaching-label': 'Non-canonical teaching label',
  retire: 'Retire / remove',
  'defer-source-review': 'Defer for source review',
};

export interface HandbookPlanRef {
  /** Editorial name as used in the production order. */
  ref: string;
  kind: HandbookPlanRefKind;
  /** Canonical pattern id this entry resolves to (canonical / alias-of). */
  targetPatternId?: string;
  /** Legacy classic-dictionary id (kind 'legacy'). */
  legacyId?: string;
  note?: string;
  /** Genre 10 only: roster disposition for a relationship-dynamic ref. */
  dynamicDisposition?: RelationshipDynamicDisposition;
  /** Genre 10 only: content class from the model ruling. */
  dynamicContentClass?: RelationshipDynamicPlanContentClass;
  /** Genre 10 only: honest module-state summary (never a pair state). */
  dynamicModuleState?: string;
  /** Genre 11 only: definitive §4 taxonomy disposition for a sensitive title. */
  taxonomyDisposition?: TaxonomyDisposition;
  /** Genre 11 only: ruled teaching/canonical final name (retire/merge rows omit). */
  taxonomyFinalName?: string;
  /** Genre 11 only: merge target canonical id, or the owning content surface. */
  taxonomyTarget?: string;
  /**
   * Genre 11 only: approved-source-location editorial package filename when
   * one exists (drives the taxonomy-resolved vs blocked-source board state).
   * The Trauma-Bonder and Predator companions are now CONSUMED by the Genre 11
   * safety-construct import (content-import/safety-constructs/), so both rows
   * carry their package filename as provenance.
   */
  sourcePackage?: string;
  /**
   * Safety-construct rows (Genre 10's Trauma Bond row + Genre 11's
   * move-to-safety rows): the id of the record in the dedicated Safety
   * Constructs registry (src/lib/safetyConstructs/). Its presence flips the
   * board state from the terminal 'safety-class' marker to
   * 'imported-needs-review' — the construct exists, is unpublished, and waits
   * on human safety review. Set ONLY by an actual import; never by a ruling.
   */
  safetyConstructId?: string;
}

/**
 * 'blocked-taxonomy' = the genre's taxonomy review has not happened yet.
 * 'taxonomy-ruled' = the review happened; every row carries a definitive
 * Genre 11 disposition and its production state derives from that ruling
 * (docs/BodySignal-genre11-sensitive-title-taxonomy.md). Both statuses host
 * sensitive-title rows — sensitiveTitleRefs() selects either.
 */
export type HandbookGenreStatus = 'active' | 'reserved' | 'blocked-taxonomy' | 'taxonomy-ruled';

export interface HandbookGenre {
  genreId: string;
  genreTitle: string;
  genreDescription: string;
  /** 1-based editorial production order. */
  order: number;
  /** Priority-ordered editorial references. */
  refs: HandbookPlanRef[];
  notes?: string;
  status: HandbookGenreStatus;
}

// ---------------------------------------------------------------------------
// Genres (§5–§16). Only ids that exist in the repository are marked
// canonical; everything else stays an explicitly-typed editorial reference.
// Sensitive titles are NEVER production-ready canonicals. Relationship
// dynamics are NEVER person-pattern canonicals.
// ---------------------------------------------------------------------------

export const HANDBOOK_GENRES: readonly HandbookGenre[] = [
  {
    genreId: 'distance-withdrawal',
    genreTitle: 'Distance / Withdrawal',
    genreDescription: 'Patterns that create space, go quiet, or leave the room — the current primary production genre.',
    order: 1,
    status: 'active',
    notes: 'Current primary production sequence (§31). Already-imported pairs appear as completed, not restarted.',
    refs: [
      { ref: 'Avoider', kind: 'canonical', targetPatternId: 'avoider' },
      { ref: 'Invisible One', kind: 'canonical', targetPatternId: 'invisible-one' },
      { ref: 'Silenced One / Self-Silencer', kind: 'canonical', targetPatternId: 'the-self-silencer', note: 'legacy classic dictionary also has silenced-one; canonical dynamics record is the-self-silencer' },
      { ref: 'Withdrawn One', kind: 'canonical', targetPatternId: 'the-withdrawn-one' },
      { ref: 'Conflict-Avoidant', kind: 'canonical', targetPatternId: 'the-conflict-avoidant' },
      { ref: 'Stonewaller', kind: 'canonical', targetPatternId: 'stonewaller' },
      { ref: 'Chronic Withholder', kind: 'canonical', targetPatternId: 'the-chronic-withholder' },
      { ref: 'Undersharer', kind: 'canonical', targetPatternId: 'the-undersharer' },
      { ref: 'Deflector', kind: 'canonical', targetPatternId: 'the-deflector' },
      { ref: 'Commitment-Phobe', kind: 'canonical', targetPatternId: 'commitment-phobe', note: 'planned concept promoted to canonical under the authorized Genre 1 closeout; one canonical shared with Genre 9 as the plan note required' },
      { ref: 'Chronic Escapist', kind: 'canonical', targetPatternId: 'the-chronic-escapist' },
      { ref: 'Avoidant/Anxious Pendulum', kind: 'canonical', targetPatternId: 'the-avoidant-anxious-pendulum' },
    ],
  },
  {
    genreId: 'caretaking-approval',
    genreTitle: 'Caretaking / Approval',
    genreDescription: 'Patterns organized around earning safety through service, agreement, or approval.',
    order: 2,
    status: 'active',
    notes: 'EDITORIALLY COMPLETE: all 14 intended patterns have definitive Satirical/Recovery sources imported as needs-review pairs. The generic Chronic Rescuer was promoted from raw #111 under the authorized final closeout once its definitive editorial package arrived; publication remains independently gated.',
    refs: [
      { ref: 'People-Pleaser', kind: 'canonical', targetPatternId: 'people-pleaser' },
      { ref: 'Martyr', kind: 'canonical', targetPatternId: 'martyr' },
      { ref: 'Over-Responsible One', kind: 'canonical', targetPatternId: 'over-responsible-one', note: 'planned legacy concept promoted under the authorized Genre 2 batch; legacy classic-library record unchanged' },
      { ref: 'Compulsive Caretaker', kind: 'canonical', targetPatternId: 'the-compulsive-caretaker' },
      { ref: 'Enabler', kind: 'canonical', targetPatternId: 'the-enabler' },
      { ref: 'White Knight', kind: 'canonical', targetPatternId: 'the-white-knight' },
      { ref: 'Boundary-Less One', kind: 'canonical', targetPatternId: 'the-boundary-less-one' },
      { ref: 'Overloaded One', kind: 'canonical', targetPatternId: 'overloaded-one', note: 'planned legacy concept promoted under the authorized Genre 2 batch; legacy classic-library record unchanged' },
      { ref: 'Self-Abandoner', kind: 'canonical', targetPatternId: 'self-abandoner' },
      { ref: 'Approval Seeker', kind: 'canonical', targetPatternId: 'approval-seeker', note: 'promoted from the seed-era alias under the authorized Genre 2 batch (distinct center from People-Pleaser); the alias relationship survives as an overlap edge and distinction' },
      { ref: 'Chronic Apologizer', kind: 'canonical', targetPatternId: 'the-chronic-apologizer' },
      { ref: 'Chronic Rescuer', kind: 'canonical', targetPatternId: 'chronic-rescuer', note: 'planned concept promoted under the authorized Genre 2 FINAL closeout (raw #111, definitive editorial package supplied from the approved source location); distinct from the-chronic-rescuer-of-strays (raw #72), whose canonical is unchanged' },
      { ref: 'Serial Fixer', kind: 'canonical', targetPatternId: 'serial-fixer', note: 'planned concept promoted under the authorized Genre 2 batch (raw #112 supplied by the approved package)' },
      { ref: 'Chronic Rescuer of Strays', kind: 'canonical', targetPatternId: 'the-chronic-rescuer-of-strays' },
    ],
  },
  {
    genreId: 'pursuit-reassurance',
    genreTitle: 'Pursuit / Reassurance',
    genreDescription: 'Patterns that move toward others for regulation — contact, checking, reassurance.',
    order: 3,
    status: 'active',
    notes: 'EDITORIALLY COMPLETE (corrected closeout): all 10 user-defined editorial members accounted for — 8 definitive pairs imported verbatim (Anxious Clinger, Unheld One, Chronic Comparer, Jealous One, Envious One, Resentful One, Emotional Flooder, Fearful-Avoidant Dynamics) plus 2 existing definitive crossovers (Approval Seeker from Genre 2, Pendulum from Genre 1). Many-to-many membership: Fearful-Avoidant also resolves once in Genre 9, Emotional Flooder carries a Genre 6 (Escape / Regulation) teaching lens, and the Resentful One stays Genre 4 primary with this genre as a teaching/boundary anchor. The earlier differentiation pass omitted Emotional Flooder from its working roster; its package is the source of truth and the member count is 10, not 5, 7, or 9.',
    refs: [
      { ref: 'Anxious Clinger', kind: 'canonical', targetPatternId: 'anxious-clinger' },
      { ref: 'Unheld One', kind: 'canonical', targetPatternId: 'the-unheld-one' },
      { ref: 'Approval Seeker', kind: 'canonical', targetPatternId: 'approval-seeker', note: 'own canonical since the Genre 2 batch (distinct center from People-Pleaser); crossover lens in this genre' },
      { ref: 'Chronic Comparer', kind: 'canonical', targetPatternId: 'chronic-comparer' },
      { ref: 'Jealous One', kind: 'canonical', targetPatternId: 'the-jealous-one' },
      { ref: 'Envious One', kind: 'canonical', targetPatternId: 'the-envious-one' },
      { ref: 'Resentful One', kind: 'canonical', targetPatternId: 'the-resentful-one', note: 'cross-genre definitive pair: Genre 4 primary, Genre 3 teaching/boundary anchor; ONE canonical, ONE pair, no duplication' },
      { ref: 'Emotional Flooder', kind: 'canonical', targetPatternId: 'emotional-flooder', note: 'MANDATORY reconciliation: omitted from the earlier Genre 3 differentiation working roster; the completed package is authoritative and this genre lists it as a full member (its Genre 6 Escape/Regulation ref is a teaching crossover, not exclusive ownership)' },
      { ref: 'Fearful-Avoidant', kind: 'canonical', targetPatternId: 'fearful-avoidant', note: 'ledger candidate backlink (seed canonical stays published); dual home confirmed only between Genre 3 and Genre 9 — not proprietary to Genre 3' },
      { ref: 'Avoidant/Anxious Pendulum', kind: 'canonical', targetPatternId: 'the-avoidant-anxious-pendulum', note: 'existing Genre 1 pair is the definitive source; also a Genre 9 ref' },
    ],
  },
  {
    genreId: 'anger-defense-control',
    genreTitle: 'Anger / Defense / Control',
    genreDescription: 'Patterns that use anger, defense, or control to prevent vulnerability or regain power.',
    order: 4,
    status: 'active',
    notes: 'EDITORIALLY COMPLETE: all 14 authoritative members accounted for — 13 definitive pairs imported verbatim (26 manuscripts, needs-review) plus 1 existing cross-genre definitive pair (Resentful One: Genre 3 package, Genre 4 primary production ownership; ONE canonical, ONE pair, no duplication). Six promotions came from the authorized closeout (I\'m Not Angry One, Guilt-Tripper, Persecutor, Self-Righteous One, Negative Nelly, Cynic) with their centers derived from the definitive packages; Persecutor stays distinct from the Genre 10 triangle role (interaction loop, not a person-pattern canonical). Publication remains separately gated.',
    refs: [
      { ref: 'Angry One', kind: 'canonical', targetPatternId: 'the-angry-one' },
      { ref: 'Defensive One', kind: 'canonical', targetPatternId: 'the-defensive-one' },
      { ref: 'Passive-Aggressive One', kind: 'canonical', targetPatternId: 'the-passive-aggressive-one' },
      { ref: "I'm Not Angry One", kind: 'canonical', targetPatternId: 'im-not-angry-one', note: 'canonical promoted from planned under the authorized Genre 4 closeout; center derived from the definitive editorial package; editorial alias anger denial' },
      { ref: 'Controller', kind: 'canonical', targetPatternId: 'controller' },
      { ref: 'Hypervigilant One', kind: 'canonical', targetPatternId: 'hypervigilant-one' },
      { ref: 'Guilt-Tripper', kind: 'canonical', targetPatternId: 'guilt-tripper', note: 'canonical promoted from planned under the authorized Genre 4 closeout; center derived from the definitive editorial package' },
      { ref: 'Persecutor', kind: 'canonical', targetPatternId: 'persecutor', note: 'person-pattern canonical promoted from planned under the authorized Genre 4 closeout (distinct center from the triangle role: punitive blaming beyond supported responsibility); the Persecutor/Victim/Rescuer triangle remains an interaction loop under Relationship Dynamics (Genre 10) and is never this canonical' },
      { ref: 'Self-Righteous One', kind: 'canonical', targetPatternId: 'self-righteous-one', note: 'canonical promoted from planned under the authorized Genre 4 closeout; center derived from the definitive editorial package' },
      { ref: 'Chronic Interrupter', kind: 'canonical', targetPatternId: 'the-chronic-interrupter' },
      { ref: 'Over-Explainer', kind: 'canonical', targetPatternId: 'the-over-explainer' },
      { ref: 'Negative Nelly', kind: 'canonical', targetPatternId: 'negative-nelly', note: 'canonical promoted from planned under the authorized Genre 4 closeout; center: habitual negative weighting with overcertain pessimistic forecasting — deliberately distinct from the Cynic (motive distrust)' },
      { ref: 'Cynic', kind: 'canonical', targetPatternId: 'cynic', note: 'canonical promoted from planned under the authorized Genre 4 closeout; center: default discrediting of motives with resistance to contrary evidence — deliberately distinct from Negative Nelly (outcome forecasting)' },
      { ref: 'Resentful One', kind: 'canonical', targetPatternId: 'the-resentful-one', note: 'existing definitive pair imported during the Genre 3 closeout; Genre 4 is the primary editorial/production home — cross-genre membership, ONE canonical, ONE pair, no duplication' },
    ],
  },
  {
    genreId: 'shame-performance',
    genreTitle: 'Shame / Performance',
    genreDescription: 'Patterns organized around shame management and performed selves.',
    order: 5,
    status: 'active',
    refs: [
      { ref: 'Perfectionist', kind: 'canonical', targetPatternId: 'perfectionist' },
      { ref: 'Shame Bearer', kind: 'canonical', targetPatternId: 'shame-bearer' },
      { ref: 'Chronic Comparer', kind: 'canonical', targetPatternId: 'chronic-comparer' },
      { ref: 'Approval Seeker', kind: 'canonical', targetPatternId: 'approval-seeker', note: 'own canonical since the Genre 2 batch' },
      { ref: 'Self-Abandoner', kind: 'canonical', targetPatternId: 'self-abandoner' },
      { ref: 'Performer', kind: 'canonical', targetPatternId: 'the-performer' },
      { ref: 'Mask', kind: 'canonical', targetPatternId: 'the-mask' },
    ],
  },
  {
    genreId: 'escape-regulation',
    genreTitle: 'Escape / Regulation',
    genreDescription: 'Patterns that regulate state through escape, avoidance of feeling, or behavioral extremes.',
    order: 6,
    status: 'active',
    notes: 'EDITORIALLY COMPLETE: all 11 intended members accounted for — 9 definitive pairs imported verbatim (18 manuscripts, needs-review) plus 2 existing cross-genre definitive pairs (Chronic Escapist: Genre 1 pair, audit-only; Emotional Flooder: Genre 3 primary, this genre as a teaching crossover — ONE canonical, ONE pair each, no duplication). Two promotions came from the authorized closeout (Chronic Binger from raw #32, Self-Saboteur from raw #93) with centers derived from the definitive packages; the chronic-binger / the-saboteur merge-candidate review stays open for a human ruling and no merge happened. Publication remains separately gated.',
    refs: [
      { ref: 'Workaholic', kind: 'canonical', targetPatternId: 'the-workaholic' },
      { ref: 'Chronic Procrastinator', kind: 'canonical', targetPatternId: 'chronic-procrastinator' },
      { ref: 'Chronic Binger', kind: 'canonical', targetPatternId: 'chronic-binger', note: 'canonical promoted from planned under the authorized Genre 6 closeout; center derived from the definitive editorial package; broad behavioral companion, not a domain diagnosis; compulsion-term rename review stays with the human taxonomy ruling (raw #32)' },
      { ref: 'Chronic Escapist', kind: 'canonical', targetPatternId: 'the-chronic-escapist', note: 'existing definitive pair imported during the Genre 1 closeout; audit-only in this batch — no re-import, no re-registration' },
      { ref: 'Doom-Spiraler', kind: 'canonical', targetPatternId: 'the-doom-spiraler' },
      { ref: 'Restrictor', kind: 'canonical', targetPatternId: 'the-restrictor' },
      { ref: 'Over-Exerciser', kind: 'canonical', targetPatternId: 'the-over-exerciser' },
      { ref: 'Saboteur', kind: 'canonical', targetPatternId: 'the-saboteur' },
      { ref: 'Self-Saboteur', kind: 'canonical', targetPatternId: 'self-saboteur', note: 'canonical promoted from planned under the authorized Genre 6 closeout; center derived from the definitive editorial package; deliberately kept separate from the-saboteur — the recorded merge-candidate review stays open for a human ruling and no merge happened without it (raw #93)' },
      { ref: 'Emotional Flooder', kind: 'canonical', targetPatternId: 'emotional-flooder', note: 'Genre 3 primary production ownership; this genre carries the teaching crossover lens — ONE canonical, ONE pair, no duplication; audit-only in this batch' },
      { ref: 'Chronic Insomniac', kind: 'canonical', targetPatternId: 'the-chronic-insomniac' },
    ],
  },
  {
    genreId: 'identity-visibility',
    genreTitle: 'Identity / Visibility',
    genreDescription: 'Patterns about taking up space, being seen, and keeping a self present.',
    order: 7,
    status: 'active',
    notes: 'EDITORIALLY COMPLETE: all 8 intended members accounted for — 6 pre-existing definitive pairs (Invisible One, Self-Abandoner, Approval Seeker, Chronic Comparer, Mask, Performer) audited unchanged in the Genre 7 batch, plus 2 pairs imported verbatim in that same batch: The Naive One (its completed package) and The Fantasy-Prone One (its companion-format package, same marked-body contract) — 16 manuscripts in total, all needs-review and unpublished. Both canonicals were reused, never duplicated; package mascots Fawna and Uma were registered in the animal registry, never in the pattern-definition array. Publication remains separately gated.',
    refs: [
      { ref: 'Invisible One', kind: 'canonical', targetPatternId: 'invisible-one' },
      { ref: 'Self-Abandoner', kind: 'canonical', targetPatternId: 'self-abandoner' },
      { ref: 'Approval Seeker', kind: 'canonical', targetPatternId: 'approval-seeker', note: 'own canonical since the Genre 2 batch' },
      { ref: 'Chronic Comparer', kind: 'canonical', targetPatternId: 'chronic-comparer' },
      { ref: 'Naive One', kind: 'canonical', targetPatternId: 'the-naive-one', note: 'Genre 7 batch: definitive package (BodySignal_Naive_One_Editorial_Package.md) located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; package sets the canonical center, neighbor distinctions, and context limits; mascot Fawna registered in the animal registry (not in the pattern array)' },
      { ref: 'Fantasy-Prone One', kind: 'canonical', targetPatternId: 'the-fantasy-prone-one', note: 'Genre 7 batch: companion-format definitive package (BodySignal_Fantasy_Prone_Companion_Editorial_Package.md) located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; package supplies the teaching center, neighbor table, and context limits; mascot Uma registered in the animal registry (not in the pattern array)' },
      { ref: 'Mask', kind: 'canonical', targetPatternId: 'the-mask' },
      { ref: 'Performer', kind: 'canonical', targetPatternId: 'the-performer' },
    ],
  },
  {
    genreId: 'meta-intellectualization',
    genreTitle: 'Meta / Intellectualization',
    genreDescription: 'Patterns that manage experience through analysis, abstraction, or meta-commentary.',
    order: 8,
    status: 'active',
    notes: 'IN PROGRESS — 8/9 accounted: 4 new definitive pairs imported verbatim in the authorized Genre 8 batch (8 manuscripts, needs-review, unpublished) plus 4 existing definitive crossovers audited unchanged (ONE canonical and ONE pair each, no duplication) — 1 AWAIT SOURCE: The Pollyanna (raw #70, written-thin; no package located in the approved source location; no manuscript may be fabricated). All four batch canonicals were reused, never promoted or duplicated; mascots Ophelia, Appendix, and Serenity were registered in the animal registry (Handbook Writer intentionally carries none — its package sets animal_name: null). Publication remains separately gated.',
    refs: [
      { ref: 'Intellectualizer', kind: 'canonical', targetPatternId: 'intellectualizer', note: 'Genre 8 batch: definitive package (BodySignal_Intellectualizer_Editorial_Package.md) located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; the package re-centers the existing seed canonical and supplies the distinction metadata; mascot Ophelia registered in the animal registry (not in the pattern array)' },
      { ref: 'Handbook Collector', kind: 'canonical', targetPatternId: 'the-handbook-collector', note: 'Genre 8 batch: definitive package (BodySignal_Handbook_Collector_Editorial_Package.md) located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; consolidates raw #98/#101; named tarantula mascot Appendix registered in the animal registry (the raw hamster source-animal metaphor is unchanged)' },
      { ref: 'Handbook Writer', kind: 'canonical', targetPatternId: 'the-handbook-writer', note: 'Genre 8 batch: definitive package (BodySignal_Handbook_Writer_Editorial_Package.md) located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; the package sets animal_name: null (unnamed keyboard cat retained) so the pair carries no animalId and no mascot is registered' },
      { ref: 'Over-Explainer', kind: 'canonical', targetPatternId: 'the-over-explainer', note: 'existing definitive Genre 4 pair is the source; audit-only in this batch — no re-import, no re-registration' },
      { ref: 'Doom-Spiraler', kind: 'canonical', targetPatternId: 'the-doom-spiraler', note: 'existing definitive Genre 6 pair is the source; audit-only in this batch — no re-import, no re-registration' },
      { ref: 'Pollyanna', kind: 'canonical', targetPatternId: 'the-pollyanna', note: 'AWAIT SOURCE: no package or package text located in the approved source location after exhaustive search (raw #70, written-thin); no manuscript may be fabricated and this row is never removed to make the roster look complete' },
      { ref: 'Spiritual Bypasser', kind: 'canonical', targetPatternId: 'the-spiritual-bypasser', note: 'Genre 8 batch: definitive package (BodySignal_Spiritual_Bypasser_Editorial_Package.md, established nested-metadata format variant — body-derived chapter counts) located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; sourceMaterialStatus upgraded written-thin → written; mascot Serenity registered in the animal registry (not in the pattern array)' },
      { ref: 'Naive One', kind: 'canonical', targetPatternId: 'the-naive-one', note: 'existing definitive Genre 7 pair is the source; audit-only in this batch — no re-import, no re-registration' },
      { ref: 'Fantasy-Prone One', kind: 'canonical', targetPatternId: 'the-fantasy-prone-one', note: 'existing definitive Genre 7 pair (companion-format package) is the source; audit-only in this batch — no re-import, no re-registration' },
    ],
  },
  {
    genreId: 'dating-commitment',
    genreTitle: 'Dating / Commitment',
    genreDescription: 'Patterns that show up specifically in dating, exclusivity, and commitment decisions.',
    order: 9,
    status: 'active',
    notes: 'EDITORIALLY COMPLETE: all 6 intended members accounted for — 3 new definitive pairs imported verbatim in the authorized Genre 9 batch (6 manuscripts, needs-review, unpublished) plus 3 existing definitive crossovers audited unchanged (ONE canonical and ONE pair each, no duplication) — 0 missing, 0 blockers. The three planned concepts (Chronic Dater, Serial Monogamist, The Chaotic One) were promoted to draft canonicals after exhaustive alias/catalog search found no equivalent; centers, neighbor distinctions, context limits, and mascots derive verbatim from the definitive packages. Dating behavior stays separate from relationship morality: frequency, relationship count, exclusivity, monogamy, marriage, and duration are never themselves the pattern. Publication remains separately gated.',
    refs: [
      { ref: 'Commitment-Phobe', kind: 'canonical', targetPatternId: 'commitment-phobe', note: 'same canonical as Genre 1 (resolved once); promoted under the authorized Genre 1 closeout; audit-only in this batch — existing definitive Genre 1 pair is the source, no re-import' },
      { ref: 'Fearful-Avoidant', kind: 'canonical', targetPatternId: 'fearful-avoidant', note: 'cross-genre definitive pair: Genre 3 is the teaching collection; Genre 9 keeps the dating/commitment lens. ONE pair, no duplication; audit-only in this batch' },
      { ref: 'Chronic Dater', kind: 'canonical', targetPatternId: 'chronic-dater', note: 'Genre 9 batch: planned concept promoted to canonical under the authorized closeout (raw #29); definitive package located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; package sets the canonical center, neighbor distinctions, and context limits; mascot Buzz registered in the animal registry (not in the pattern array)' },
      { ref: 'Serial Monogamist', kind: 'canonical', targetPatternId: 'serial-monogamist', note: 'Genre 9 batch: planned concept promoted to canonical under the authorized closeout (raw #30); definitive package located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; precise teaching label Rapid Merger and Replacement — successive monogamy itself is not a problem; the package mascot (unnamed Hermit Crab) is registered in the animal registry (not in the pattern array)' },
      { ref: 'Chaotic One', kind: 'canonical', targetPatternId: 'chaotic-one', note: 'Genre 9 batch: planned concept promoted to canonical under the authorized closeout (raw #39 + #83 duplicate cluster, Flight + Disorganized Attachment); definitive package located, gate-verified, and imported verbatim as the 2-manuscript needs-review pair; package sets the center (avoidable disruption with unaddressed effects) — deliberately not a "Pendulum but messier" record; mascot Bandit registered in the animal registry' },
      { ref: 'Avoidant/Anxious Pendulum', kind: 'canonical', targetPatternId: 'the-avoidant-anxious-pendulum', note: 'same canonical as Genre 1 (resolved once); existing Genre 1 pair is the source; audit-only in this batch — center remains the repeated approach–distance–return reversal' },
    ],
  },
  {
    genreId: 'relationship-dynamics',
    genreTitle: 'Relationship Dynamics',
    genreDescription: 'Interaction-level dynamics between people — editorial planning category, NOT person-pattern canonicals.',
    order: 10,
    status: 'active',
    notes: 'Never create person-pattern canonicals for these; they are relational structures, not individual patterns. PHASE 1 IMPLEMENTED (docs/BodySignal-genre10-relationship-dynamics-model.md): a dedicated RelationshipDynamic registry (src/lib/relationshipDynamics/) with flexible safety-cored modules replaced the pair pipeline. The three approved dynamic packages were imported verbatim (27 reader modules, all needs-review, published:false) through a mechanics-only importer into content-import/relationship-dynamics/. Roster: 3 active loop-dynamics imported-needs-review + 1 crossover-only retired row + 1 safety-construct row now IMPLEMENTED as the Safety Construct **Trauma Bonder** (src/lib/safetyConstructs/, imported-needs-review, unpublished — Genre 11 reconciliation done; human safety review still pending). Unit of editorial completeness is required-module completeness for dynamics and the Satirical/Recovery pair for safety constructs. Publication remains separately gated and human.',
    refs: [
      { ref: 'Demand-Withdraw', kind: 'relationship-dynamic', dynamicDisposition: 'imported-needs-review', dynamicContentClass: 'interaction-loop', dynamicModuleState: '9/9 modules imported (6 required + 3 optional), all needs-review, unpublished', note: 'interaction loop, not a person pattern; contentClass interaction-loop, provenance established-psychology (Christensen & Heavey 1990; Schrodt et al. 2014 meta-analysis); approved package (BodySignal_Demand_Withdraw_Relationship_Dynamic_Package.md) imported verbatim in the Genre 10 implementation pass; satire permitted only as myth/loop-targeted (imported, needs-review)' },
      { ref: 'Pursuer-Distancer', kind: 'relationship-dynamic', dynamicDisposition: 'imported-needs-review', dynamicContentClass: 'interaction-loop', dynamicModuleState: '9/9 modules imported (6 required + 3 optional), all needs-review, unpublished', note: 'interaction loop, not a person pattern; contentClass interaction-loop, provenance tradition-or-school (family-therapy formulation, Fogarty); KEPT DISTINCT from Demand-Withdraw with a mandatory commonly-confused cross-reference; approved package imported verbatim in the Genre 10 implementation pass' },
      { ref: 'Persecutor/Victim/Rescuer Triangle', kind: 'relationship-dynamic', dynamicDisposition: 'imported-needs-review', dynamicContentClass: 'role-loop', dynamicModuleState: '9/9 modules imported (6 required + 3 optional), all needs-review, unpublished', note: 'role triangle, not a person pattern; contentClass role-loop, provenance named-model (Karpman 1968, Transactional Analysis Bulletin); dual-label role naming (display labels lead with position function, Karpman names preserved) plus the mandatory actual-victimization guardrail (imported verbatim in its SAFETY body); the Persecutor person-pattern canonical (Genre 4) is never this role; approved package imported verbatim in the Genre 10 implementation pass' },
      { ref: 'Enabler/Martyr Combo', kind: 'relationship-dynamic', dynamicDisposition: 'crossover-only', dynamicModuleState: 'n/a — no dynamic record, no modules, no mascot', note: 'paired dynamic of two existing canonicals; not a new person pattern; RETIRED TO CROSSOVER-ONLY by the Genre 10 model ruling: the title names one person performing two person-pattern functions, not a dyadic interaction loop; no dynamic record, no package, no mascot; the the-enabler and Martyr canonicals carry the education; a genuine future dyad would need its own new name and package' },
      { ref: 'Trauma Bonder', kind: 'relationship-dynamic', dynamicDisposition: 'safety-construct-implemented', dynamicContentClass: 'safety-construct', dynamicModuleState: '2/2 guides imported verbatim (Satirical + Recovery, needs-review, unpublished) + 6 unscored reflection prompts + 6 distinctions — safety-construct registry (src/lib/safetyConstructs/): NO RelationshipDynamicDefinition record, no loop, no positions', safetyConstructId: 'trauma-bonder', note: 'SAFETY CONSTRUCT (asymmetric bond in power-imbalanced abusive relationships; Dutton & Painter traumatic-bonding lineage 1981/1993 is a descriptive concept, never a DSM/ICD diagnosis). IMPLEMENTED under the fixed product ruling: visible title **Trauma Bonder**, content class safety-construct, dedicated registry src/lib/safetyConstructs/ + import content-import/safety-constructs/ — deliberately NOT a RelationshipDynamicDefinition: no loop map, no positions, no mutual-responsibility framing toward the harmed person; responsibility stays with the person choosing the conduct; unscored reflection; no diagnosis, no score, no person canonical. Satire, the Moth narrator, and the Satirical + Recovery pair are RETAINED per the source-first editorial audit, which withdrew the earlier blanket no-satire/no-mascot prescriptions (content class does not dictate tone). State: imported-needs-review, published:false, humanSafetyReviewRequired:true. See also sensitive-title-review (Trauma-Bonder) for the same construct\'s Genre 11 row.' },
    ],
  },
  {
    genreId: 'sensitive-title-review',
    genreTitle: 'Sensitive Title Review',
    genreDescription: 'Taxonomy-ruled sensitive titles: every row carries a definitive Genre 11 disposition (docs/BodySignal-genre11-sensitive-title-taxonomy.md). No canonicals, books, or imports without the editorial work each disposition names.',
    order: 11,
    status: 'taxonomy-ruled',
    notes: 'TAXONOMY RULING COMPLETE — all 12 rows carry taxonomyDisposition/taxonomyFinalName/taxonomyTarget. The 4 package-backed retained-title rows are CANONICAL + IMPORTED (draft, unpublished, needs-review) under the authorized Genre 11 retained-title batch, and the 2 move-to-safety rows are now IMPLEMENTED as Safety Constructs (Trauma Bonder + Predator, imported-needs-review, unpublished, human safety review required) under the fixed product ruling; the remaining 6 rows derive per the ruling (merged-existing / retired / blocked-source). Still no approvals here: dispositions gate production, they never publish anything. Row notes preserve the original raw-inventory flags after each ruling.',
    refs: [
      { ref: 'Narcissist', kind: 'planned', taxonomyDisposition: 'move-to-clinical-reality', taxonomyFinalName: 'Narcissist?', taxonomyTarget: 'medical-psychological-reality', note: 'GENRE 11 RULING, CORRECTED (move-to-clinical-reality): the recognizable word is NOT banned — user-facing recognition entry "Narcissist?" (what people usually mean, what NPD actually is, what behaviors to look at instead) lives on the Medical/Psychological Reality surface, with "narcissistic behaviors" as an alias. Never a person identity, never NPD-by-vibe: behavior ≠ diagnosis; NPD is a diagnosis made by clinicians. BLOCKED ON SOURCE: clinical sources required (raw #12 written-rewrite; raw §25 honored — no canonical diagnostic identity, no record created). Satire: no. Package: none (E). Original raw flags: rename-required, diagnostic-sounding, identity-essentializing.' },
      { ref: 'Gaslighter', kind: 'planned', taxonomyDisposition: 'keep-as-person-pattern', taxonomyFinalName: 'Gaslighter', note: 'GENRE 11 RULING, CORRECTED (keep-as-person-pattern): recognizable user-facing title **Gaslighter** retained — a behavior label, never a diagnosis. Subtitle: repeated reality-undermining — distinct from lying, denial, defensiveness, memory conflict, and ordinary reframing; motive never diagnosed from one disagreement. Center: repeated undermining of another person’s confidence in their own perception/memory/account while controlling the account of what happened. BLOCKED ON SOURCE: no package in the approved source location (raw #15 written; manuscript unlocated) — if source material supports a defensible package, the title ships as a user-facing teaching label. Satire: no pending source. Package: none (E). Original raw flags: rename-required, diagnostic-sounding, identity-essentializing.' },
      { ref: 'Hypochondriac', kind: 'canonical', targetPatternId: 'hypochondriac', taxonomyDisposition: 'keep-as-person-pattern', taxonomyFinalName: 'Hypochondriac', taxonomyTarget: 'health-anxiety-loop', sourcePackage: 'BodySignal_Hypochondriac_Editorial_Package.md', note: 'GENRE 11 RULING, CORRECTED (keep-as-person-pattern): user-facing title **Hypochondriac** retained — the package itself kept it for recognition. Precision subtitle: the health-anxiety loop — checking, reassurance, temporary relief, repeat. Teaching center (internal): health-anxiety checking–reassurance loop; aliases: health anxiety, illness anxiety, health reassurance loop (Health-Anxiety Pattern demoted to alias). Guardrails retained: real symptoms are real, medical uncertainty exists, prior medical dismissal matters, evaluation can be appropriate, not every concern is hypochondria, never triage or delay care. Package BodySignal_Hypochondriac_Editorial_Package.md salvage A. Satire: target-restricted (certainty-demand loop only). Status: IMPORTED under the authorized Genre 11 retained-title batch — canonical promoted from planned (id hypochondriac, draft/unpublished/needs-review), pair imported verbatim; publication remains separately gated.' },
      { ref: 'Trauma-Bonder', kind: 'planned', taxonomyDisposition: 'move-to-safety', taxonomyFinalName: 'Trauma Bonder', taxonomyTarget: 'safety-construct', sourcePackage: 'BodySignal_Trauma_Bonder_Companion_Editorial_Package.md', safetyConstructId: 'trauma-bonder', note: 'GENRE 11 RULING (move-to-safety), NOW IMPLEMENTED: visible title **Trauma Bonder** (fixed product ruling — the recognizable title is kept; precision/aliases such as "trauma bond" and "traumatic bonding" live underneath, never as the only visible title). SAFETY CONSTRUCT, content class safety-construct: no person canonical, no role, no Relationship Dynamic record, no score, no diagnosis; asymmetric responsibility — responsibility for abusive conduct stays with the person choosing it. The companion package is CONSUMED: Satirical + Recovery manuscripts imported verbatim into content-import/safety-constructs/ (needs-review, published:false) with the unscored reflection, Moth character metadata, and the package distinctions. Satire + Moth RETAINED per the source-first audit (the earlier blanket no-satire/no-mascot prescription was withdrawn). Human safety review required before publication. Original raw flags: person-shaped title for a relational dynamic (raw #38/#85/#110).' },
      { ref: 'Love Addict', kind: 'planned', taxonomyDisposition: 'move-to-attachment', taxonomyFinalName: 'Love Addict', taxonomyTarget: 'attachment-dynamics', note: 'GENRE 11 RULING, CORRECTED (move-to-attachment): user-facing recognition label **Love Addict** retained on the Attachment Dynamics surface — subtitle: compulsive romantic pursuit as regulation, an attachment loop, not a substance-use diagnosis. What stays banned is the literal addiction MECHANISM (chemistry, withdrawal, fixed timelines), not the word. No own canonical — duplicate avoidance vs Anxious Clinger/Pendulum/dating rows, not politeness (raw #37 written-redo, unlocated). BLOCKED ON SOURCE for any new teaching content. Satire: no. Package: none (E). Original raw flags: rename-required, substance-or-compulsion-term.' },
      { ref: 'Avoidant Addict', kind: 'planned', taxonomyDisposition: 'merge-into-existing-canonical', taxonomyTarget: 'the-avoidant-anxious-pendulum', note: 'GENRE 11 RULING (merge-into-existing-canonical): the center is verbatim the existing Pendulum canonical — repeated approach–distance–return reversal with craving during distance. Title retired; the Pendulum’s existing definitive pair carries the education; an Attachment Dynamics cross-link records the avoidant-distance-craving reading. No new book, no new canonical, no duplicate (raw #33 unwritten). Satire: n/a (no new content). Original raw flags: substance-or-compulsion-term.' },
      { ref: 'Emotional Manipulator', kind: 'canonical', targetPatternId: 'emotional-manipulator', taxonomyDisposition: 'keep-as-person-pattern', taxonomyFinalName: 'The Emotional Manipulator', taxonomyTarget: 'concern-reversal', sourcePackage: 'BodySignal_Emotional_Manipulator_Editorial_Package.md', note: 'GENRE 11 RULING, CORRECTED (keep-as-person-pattern): user-facing title **The Emotional Manipulator** retained — blunt, familiar, and an action word (self-examinable); not sanitized for comfort. Subtitle: when concern, guilt, fear, hurt, or vulnerability gets converted into obligation. Teaching center (internal): concealed-pressure steering / concern-reversal maneuvers — the package’s tight definition. NOT-manipulation list mandatory: expressing emotion, asking for reassurance, being hurt, and influencing are NOT manipulation; genuine distress is never a finding. Package BodySignal_Emotional_Manipulator_Editorial_Package.md salvage A. Satire: target-restricted (the maneuver inventory only). Status: IMPORTED under the authorized Genre 11 retained-title batch — canonical promoted from planned (id emotional-manipulator, draft/unpublished/needs-review), pair imported verbatim; publication remains separately gated. Original raw flags: identity-essentializing (raw #113).' },
      { ref: 'Energy Vampire', kind: 'canonical', targetPatternId: 'energy-vampire', taxonomyDisposition: 'keep-as-person-pattern', taxonomyFinalName: 'Energy Vampire', taxonomyTarget: 'one-sided-support-demands', sourcePackage: 'BodySignal_Energy_Vampire_Editorial_Package.md', note: 'GENRE 11 RULING, CORRECTED (keep-as-person-pattern): user-facing title **Energy Vampire** retained — recognizable comic metaphor; title = metaphor, body = behavior (no literal energy transfer, no pseudoscience). Precision subtitle: when someone treats your time, attention, labor, bandwidth like a renewable public utility. Teaching center (internal): one-sided support demands. Mandatory distinctions: crisis, disability, caregiving, grief, mutually agreed support, temporary dependency are NEVER the pattern. Package BodySignal_Energy_Vampire_Editorial_Package.md salvage A. Satire: target-restricted (assumed access, ignored limits only). Status: IMPORTED under the authorized Genre 11 retained-title batch — canonical promoted from planned (id energy-vampire, draft/unpublished/needs-review), pair imported verbatim; publication remains separately gated. Original raw flags: identity-essentializing metaphor (raw #114).' },
      { ref: 'Soul Eater', kind: 'planned', taxonomyDisposition: 'retire', note: 'GENRE 11 RULING (retire): dehumanizing metaphor with no distinct observable process — "empty shell / permanent depletion" claims are expressly rejected by the packages integrating the same source material. No book, no canonical, no satire. Cross-links where the real content lives: Self-Abandoner (person-side self-erosion), Enabler (concealment/sustaining), safety architecture (coercion). Package: none (E). Original raw flags: identity-essentializing metaphor (raw #115).' },
      { ref: 'Predator', kind: 'planned', taxonomyDisposition: 'move-to-safety', taxonomyFinalName: 'Predator', taxonomyTarget: 'safety-construct', sourcePackage: 'BodySignal_Predator_Companion_Editorial_Package.md', safetyConstructId: 'predatory-exploitation', note: 'GENRE 11 RULING, CORRECTED (move-to-safety), NOW IMPLEMENTED: user-facing recognition label **Predator** RETAINED on the safety surface — decided on accuracy + safety, not politeness. Precision subtitle: Deceptive Intimacy and Coercive Exploitation; internal teaching center: predatory exploitation (package teaching title kept in metadata, never as the only visible title). Asymmetric SAFETY CONSTRUCT — representing intimacy/care to conceal relevant intentions or terms, then exploiting trust, disclosures, dependence, or practical access and restricting freedom to choose. Person canonical NO; the label attaches to defined ACTS: the body defines the conduct, no motive-reading, attraction/intensity/speed alone ≠ predator, not every bad partner. The companion package is CONSUMED: Satirical + Recovery manuscripts imported verbatim into content-import/safety-constructs/ (needs-review, published:false) with the unscored reflection, Angler character metadata, and the package distinctions. Satire + Angler RETAINED per the source-first audit (the earlier "Angler satire book removed / Satire: no" ruling was withdrawn by the audit). Human safety review required before publication. Original raw flags: identity-essentializing, safety-sensitive (raw #117).' },
      { ref: 'User', kind: 'canonical', targetPatternId: 'the-user', taxonomyDisposition: 'keep-as-person-pattern', taxonomyFinalName: 'The User', taxonomyTarget: 'resource-exploitation', sourcePackage: 'BodySignal_User_Editorial_Package.md', note: 'GENRE 11 RULING, CORRECTED (keep-as-person-pattern): user-facing title **The User** retained — one-word recognition title; the package itself says "User is a source label for conduct, not a permanent identity verdict." Subtitle: using people as resources — misleading terms, taken resources, evaded obligations. Teaching center (internal): resource exploitation. Poverty, dependence, disability, and asking for help are NEVER the pattern; a borrower unable to repay is not automatically dishonest. Package BodySignal_User_Editorial_Package.md salvage A. Satire: target-restricted (misleading terms/scope creep only). Status: IMPORTED under the authorized Genre 11 retained-title batch — canonical promoted from planned (id the-user, draft/unpublished/needs-review), pair imported verbatim; publication remains separately gated. Original raw flags: identity-essentializing (raw #116).' },
      { ref: 'Hollow One', kind: 'planned', taxonomyDisposition: 'move-to-clinical-reality', taxonomyTarget: 'medical-psychological-reality', note: 'GENRE 11 RULING (move-to-clinical-reality): felt emptiness/absence-of-self is not a recurring observable person behavior, and the honest differential (depression/anhedonia/dissociation) is clinical terrain requiring medical sources — no canonical, no book under this title. Cross-links: Mask (performed self), Invisible One (not-seen). BLOCKED ON SOURCE until clinical sources exist (raw #118 unwritten). Satire: no. Package: none (E). Original raw flags: identity-essentializing (raw #118).' },
    ],
  },
  {
    genreId: 'experimental-meta',
    genreTitle: 'Experimental / Meta',
    genreDescription: 'Reserved for meta-editorial experiments (e.g. the Handbook Writer / Handbook Collector angle).',
    order: 12,
    status: 'reserved',
    notes: 'No assigned members yet. Members must be canonical ids or explicit planned refs; nothing auto-created.',
    refs: [
      { ref: 'Handbook Writer', kind: 'canonical', targetPatternId: 'the-handbook-writer', note: 'candidate member; production not started' },
      { ref: 'Handbook Collector', kind: 'canonical', targetPatternId: 'the-handbook-collector', note: 'candidate member; production not started' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Derived helpers (pure).
// ---------------------------------------------------------------------------

export function getHandbookGenre(genreId: string): HandbookGenre | null {
  return HANDBOOK_GENRES.find((genre) => genre.genreId === genreId) ?? null;
}

/** Every canonical pattern id referenced by the plan (deduped). */
export function planCanonicalPatternIds(): string[] {
  const ids = new Set<string>();
  for (const genre of HANDBOOK_GENRES) {
    for (const entry of genre.refs) {
      if ((entry.kind === 'canonical' || entry.kind === 'alias-of') && entry.targetPatternId) ids.add(entry.targetPatternId);
    }
  }
  return [...ids];
}

/** Explicitly planned (not-yet-canonical) concepts across all genres. */
export function planUnresolvedRefs(): { genreId: string; entry: HandbookPlanRef }[] {
  const out: { genreId: string; entry: HandbookPlanRef }[] = [];
  for (const genre of HANDBOOK_GENRES) {
    for (const entry of genre.refs) {
      if (entry.kind === 'planned') out.push({ genreId: genre.genreId, entry });
    }
  }
  return out;
}

/**
 * Sensitive-title entries (the Genre 11 roster). Genres with status
 * 'blocked-taxonomy' (review not yet done) or 'taxonomy-ruled' (review done;
 * rows carry definitive dispositions) both hold sensitive-title rows — this
 * accessor is the roster, not a "still-blocked" filter. Rows stay blocked from
 * production through their derived production states, never by omission.
 */
export function sensitiveTitleRefs(): { genreId: string; entry: HandbookPlanRef }[] {
  return HANDBOOK_GENRES.filter((genre) => genre.status === 'blocked-taxonomy' || genre.status === 'taxonomy-ruled').flatMap((genre) =>
    genre.refs.map((entry) => ({ genreId: genre.genreId, entry })),
  );
}
