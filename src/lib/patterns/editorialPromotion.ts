// Editorial lifecycle for Pattern Dynamics — DEVELOPMENT/EDITORIAL domain.
//
// Lifecycle: draft → needs-review → approved → published → archived
// (optional rollback: needs-review→draft, approved→needs-review).
//
// Architecture (source of truth):
//   - content-import/pattern-handbooks/*.md  = editorial SOURCE OF TRUTH.
//     Their frontmatter stays at import defaults (contentStatus: draft,
//     published: false, provenance: draft-import) forever — the importer
//     rejects anything else, so promotion never rewrites prose and never
//     breaks re-import.
//   - content-import/pattern-handbooks/editorial-status.json = the
//     source-controlled EDITORIAL LEDGER: which stage each guide id has
//     reached through the explicit, validated promotion tool. Raw source
//     files that were never promoted have no entry and are draft by default.
//
// Responsibilities stay separate:
//   IMPORTER      raw source → validated draft (forced draft, rejects claims)
//   PROMOTION     draft → needs-review → approved (explicit tool, validation)
//   PUBLISHER     the build/runtime catalog itself: only approved+published
//                 source ever enters the shipped runtime catalog (by
//                 construction today: the seed catalog is hand-curated and
//                 verified by tests against the ledger).
//
// This module is pure: no fs, no mutation, no CLI. `scripts/promote-pattern-handbook.ts`
// reads/writes the ledger file atomically and calls validateGuideForPromotion
// before any transition. Invalid jumps are rejected; state never changes on
// rejection.

import { PATTERN_CONTENT_STATUSES, type PatternContentStatus } from './canonicalPattern';

// ---------------------------------------------------------------------------
// Transition model
// ---------------------------------------------------------------------------

/** Forward lifecycle + explicit rollback edges only. No shortcuts. */
export const ALLOWED_PROMOTION_TRANSITIONS: Readonly<Record<PatternContentStatus, readonly PatternContentStatus[]>> = {
  'draft': ['needs-review'],
  'needs-review': ['approved', 'draft'],
  'approved': ['published', 'needs-review'],
  'published': ['archived'],
  'archived': [],
};

export function canPromote(from: PatternContentStatus, to: PatternContentStatus): boolean {
  return (ALLOWED_PROMOTION_TRANSITIONS[from] ?? []).includes(to);
}

/**
 * Ledger stage recorded for a validated transition. Publication is a runtime
 * event, not an editorial stage: the ledger keeps the approval decision as
 * its stage (approval != publication), so the build gate's "no ledger entry
 * claims published stage" holds after release and rollback stays available
 * for post-release corrections. Archival is unchanged.
 */
export function nextLedgerStage(currentStage: PatternContentStatus, targetStatus: PatternContentStatus): PatternContentStatus {
  if (targetStatus === 'published') return currentStage;
  return targetStatus;
}

/** Human-readable next steps for CLI errors. */
export function allowedNextStatuses(from: PatternStatus): readonly PatternContentStatus[] {
  return ALLOWED_PROMOTION_TRANSITIONS[from] ?? [];
}

// Backwards-compatible alias for the domain type used across modules.
type PatternStatus = PatternContentStatus;

// ---------------------------------------------------------------------------
// Editorial ledger (source-controlled sidecar state)
// ---------------------------------------------------------------------------

export const EDITORIAL_STATUS_FILE = 'content-import/pattern-handbooks/editorial-status.json';

export interface EditorialStatusEntry {
  /** Stable guide id (e.g. brutal-martyr-ledger). */
  guideId: string;
  contentType: 'brutal-guide' | 'recovery-guide';
  sourceFile: string;
  /** Highest lifecycle stage reached through the explicit promotion tool. */
  stage: PatternContentStatus;
  /** ISO timestamp of the last validated transition. */
  promotedAt: string;
  /** Ordered stage history for auditability. */
  history: { stage: PatternContentStatus; at: string; note?: string }[];
  /**
   * Review metadata. Import registration and legacy bare `editorialPass`
   * flags are NOT review evidence (see validateReviewEvidence): approval
   * and publication require a recorded human-editorial decision tied to
   * the exact revision reviewed (reviewer + timestamp + contentFingerprint).
   */
  review: {
    editorialPass: boolean;
    reviewedBy?: string;
    reviewedAt?: string;
    note?: string;
    /**
     * How this review record was produced. `import-validation` marks an
     * automated intake registration; `registration` marks a rollback reset.
     * Only `human-editorial` counts as an editorial decision.
     */
    reviewKind?: 'human-editorial' | 'import-validation' | 'registration';
    /**
     * Fingerprint of the exact source revision reviewed (see
     * reviewFingerprintFor in ./handbookHash, node-only). A manuscript edit
     * after approval changes the fingerprint and invalidates the approval.
     */
    contentFingerprint?: string;
  };
  /**
   * Canonical pattern ↔ guide backlink, established ONLY through explicit
   * promotion at BACKLINK_ESTABLISHMENT_STAGE and only when the pattern id is
   * already in guide.patternIds (import-validated). The RUNTIME field
   * pattern.brutalGuideId stays unset until publication, when the guide
   * actually enters the runtime catalog — a runtime backlink to a guide that
   * is not in the catalog would be a dead link. The ledger is the editorial
   * authority; publication wiring is the runtime authority.
   *
   * `candidate: true` marks a CANDIDATE backlink: it records the editorial
   * pairing that promotion validated, while the canonical's production slot
   * still points at an established (published) different guide. A candidate
   * backlink never removes, replaces, or re-points the published slot and
   * never elevates the guide toward approval; approval requires the slot
   * hand-off to be completed through the runtime wiring step first.
   */
  canonicalBacklink?: { patternId: string; guideId: string; establishedAt: string; candidate?: true };
}

export interface EditorialStatusLedger {
  version: 1;
  /** Comment field: documentation only, never machine-read semantics. */
  description: string;
  entries: EditorialStatusEntry[];
}

export const REVIEW_REQUIRED_FIELDS = ['editorialPass', 'reviewedBy', 'reviewedAt', 'reviewKind', 'contentFingerprint'] as const;

/** Source-controlled default: nothing is promoted until the tool says so. */
export function emptyEditorialStatusLedger(): EditorialStatusLedger {
  return {
    version: 1,
    description:
      'Editorial lifecycle ledger for imported handbooks. Written ONLY by scripts/promote-pattern-handbook.ts after full validation. Stage reflects the highest validated editorial transition; the .md source files stay at import defaults (draft, not published) — promotion never rewrites prose.',
    entries: [],
  };
}

// NOTE: the discriminant is a string literal, not a boolean — this project
// compiles without strictNullChecks, under which boolean-literal unions do
// not narrow. Match the HandbookParseResult idiom ('valid' | 'invalid').
export type LedgerParseResult =
  | { status: 'ok'; ledger: EditorialStatusLedger }
  | { status: 'invalid'; errors: string[] };

/** Strict parse of the ledger file. Missing file = empty default. */
export function parseEditorialStatusLedger(raw: string | null): LedgerParseResult {
  if (raw === null) return { status: 'ok', ledger: emptyEditorialStatusLedger() };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: 'invalid', errors: ['editorial-status.json is not valid JSON'] };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { status: 'invalid', errors: ['editorial-status.json must be a JSON object'] };
  }
  const errors: string[] = [];
  const obj = data as Record<string, unknown>;
  if (obj.version !== 1) errors.push('ledger version must be 1');
  if (!Array.isArray(obj.entries)) {
    return { status: 'invalid', errors: [...errors, 'ledger entries must be an array'] };
  }
  const entries: EditorialStatusEntry[] = [];
  const seen = new Set<string>();
  for (const rawEntry of obj.entries) {
    if (typeof rawEntry !== 'object' || rawEntry === null) {
      errors.push('ledger entry must be an object');
      continue;
    }
    const e = rawEntry as Record<string, unknown>;
    const guideId = typeof e.guideId === 'string' ? e.guideId : '';
    if (!guideId) {
      errors.push('ledger entry missing guideId');
      continue;
    }
    if (seen.has(guideId)) {
      errors.push(`duplicate ledger entry for ${guideId}`);
      continue;
    }
    seen.add(guideId);
    if (e.contentType !== 'brutal-guide' && e.contentType !== 'recovery-guide') {
      errors.push(`${guideId}: contentType must be brutal-guide or recovery-guide`);
    }
    if (typeof e.sourceFile !== 'string' || e.sourceFile.length === 0) {
      errors.push(`${guideId}: sourceFile required`);
    }
    if (!isValidLedgerStage(e.stage)) {
      errors.push(`${guideId}: invalid stage "${String(e.stage)}"`);
    }
    if (typeof e.promotedAt !== 'string' || Number.isNaN(Date.parse(e.promotedAt))) {
      errors.push(`${guideId}: promotedAt must be an ISO timestamp`);
    }
    if (!Array.isArray(e.history) || e.history.length === 0) {
      errors.push(`${guideId}: history must be a non-empty array`);
    }
    const review = e.review;
    if (typeof review !== 'object' || review === null) {
      errors.push(`${guideId}: review object required`);
    }
    let canonicalBacklink: EditorialStatusEntry['canonicalBacklink'];
    const rawBacklink = e.canonicalBacklink;
    if (rawBacklink !== undefined) {
      if (typeof rawBacklink !== 'object' || rawBacklink === null) {
        errors.push(`${guideId}: canonicalBacklink must be an object`);
      } else {
        const link = rawBacklink as Record<string, unknown>;
        if (link.guideId !== guideId) errors.push(`${guideId}: canonicalBacklink.guideId must match the entry's guide id`);
        if (typeof link.patternId !== 'string' || link.patternId.length === 0) errors.push(`${guideId}: canonicalBacklink.patternId required`);
        if (typeof link.establishedAt !== 'string' || Number.isNaN(Date.parse(link.establishedAt))) errors.push(`${guideId}: canonicalBacklink.establishedAt must be an ISO timestamp`);
        if (link.candidate !== undefined && link.candidate !== true) errors.push(`${guideId}: canonicalBacklink.candidate must be true when present`);
        if (errors.every((message) => !message.startsWith(`${guideId}: canonicalBacklink`))) {
          canonicalBacklink = link.candidate === true
            ? { patternId: link.patternId as string, guideId: guideId, establishedAt: link.establishedAt as string, candidate: true }
            : { patternId: link.patternId as string, guideId: guideId, establishedAt: link.establishedAt as string };
        }
      }
    }
    // Review evidence fields are allowlisted explicitly: unknown keys are
    // dropped, and a bare legacy `editorialPass: true` parses fine but is
    // NOT sufficient evidence (see validateReviewEvidence).
    const reviewObj = (typeof review === 'object' && review !== null ? review : {}) as Record<string, unknown>;
    const reviewKind = reviewObj.reviewKind;
    entries.push({
      guideId,
      contentType: e.contentType as EditorialStatusEntry['contentType'],
      sourceFile: e.sourceFile as string,
      stage: e.stage as PatternContentStatus,
      promotedAt: e.promotedAt as string,
      history: Array.isArray(e.history) ? (e.history as EditorialStatusEntry['history']) : [],
      review: {
        editorialPass: reviewObj.editorialPass === true,
        ...(typeof reviewObj.reviewedBy === 'string' ? { reviewedBy: reviewObj.reviewedBy } : {}),
        ...(typeof reviewObj.reviewedAt === 'string' ? { reviewedAt: reviewObj.reviewedAt } : {}),
        ...(typeof reviewObj.note === 'string' ? { note: reviewObj.note } : {}),
        ...(reviewKind === 'human-editorial' || reviewKind === 'import-validation' || reviewKind === 'registration' ? { reviewKind } : {}),
        ...(typeof reviewObj.contentFingerprint === 'string' ? { contentFingerprint: reviewObj.contentFingerprint } : {}),
      },
      ...(canonicalBacklink ? { canonicalBacklink } : {}),
    });
  }
  if (errors.length > 0) return { status: 'invalid', errors };
  return { status: 'ok', ledger: { version: 1, description: typeof obj.description === 'string' ? obj.description : '', entries } };
}

function isValidLedgerStage(value: unknown): value is PatternContentStatus {
  return isPatternContentStatus(value);
}

/** Public type guard for CLI/input boundaries. */
export function isPatternContentStatus(value: unknown): value is PatternContentStatus {
  return typeof value === 'string' && (PATTERN_CONTENT_STATUSES as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Source-file metadata rewriting (prose is NEVER touched)
// ---------------------------------------------------------------------------

/**
 * One frontmatter metadata field of a handbook source file. Exactly these
 * fields may be rewritten by the promotion tool; everything else (especially
 * the body) is byte-preserved.
 */
export const PROMOTABLE_FRONTMATTER_FIELDS = ['contentStatus', 'published', 'provenance'] as const;

/**
 * Rewrites ONLY the named frontmatter metadata lines of a handbook source,
 * leaving the body and every other byte untouched. Line-oriented by design:
 * no markdown parsing, no prose serialization, no reflow. A field that is not
 * present in the frontmatter is left absent (the promotion tool must refuse
 * to promote a file whose metadata it cannot find, rather than append new
 * fields by guessing).
 */
export function buildUpdatedHandbookSource(input: {
  source: string;
  updates: Partial<Record<(typeof PROMOTABLE_FRONTMATTER_FIELDS)[number], string>>;
}): { source: string; updatedFields: string[] } | { error: string } {
  const frontmatterMatch = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n)?/.exec(input.source);
  if (!frontmatterMatch) return { error: 'source has no frontmatter block' };
  const lines = frontmatterMatch[1].split(/\r?\n/);
  const updatedFields: string[] = [];
  const rewritten = lines.map((line) => {
    const colon = line.indexOf(':');
    if (colon === -1) return line;
    const key = line.slice(0, colon).trim();
    if (!(key in input.updates)) return line;
    const value = input.updates[key as keyof typeof input.updates];
    if (value === undefined) return line;
    updatedFields.push(key);
    return `${key}: ${value}`;
  });
  const missing = Object.keys(input.updates).filter((key) => !updatedFields.includes(key));
  if (missing.length > 0) return { error: `frontmatter field(s) not found: ${missing.join(', ')}` };
  const replacement = `---\n${rewritten.join('\n')}\n---${frontmatterMatch[2] ?? '\n'}`;
  return { source: input.source.slice(0, frontmatterMatch.index) + replacement + input.source.slice(frontmatterMatch.index + frontmatterMatch[0].length), updatedFields };
}

/** Ledger entry for a guide id, or null when never promoted (draft). */
export function getEditorialStatus(ledger: EditorialStatusLedger, guideId: string): EditorialStatusEntry | null {
  return ledger.entries.find((entry) => entry.guideId === guideId) ?? null;
}

/** Editorial stage of a guide: ledger entry or draft (raw source default). */
export function editorialStageOf(ledger: EditorialStatusLedger, guideId: string): PatternContentStatus {
  return getEditorialStatus(ledger, guideId)?.stage ?? 'draft';
}

// ---------------------------------------------------------------------------
// Stage requirements
// ---------------------------------------------------------------------------

/** Human-readable stage labels for preview badges. */
export const EDITORIAL_STAGE_LABELS: Record<PatternContentStatus, string> = {
  'draft': 'Draft',
  'needs-review': 'Needs review',
  'approved': 'Approved',
  'published': 'Published',
  'archived': 'Archived',
};

/**
 * Display rule for editorial preview badges: the "editorial review required"
 * marker is truthful only while review is genuinely still pending. Once the
 * ledger stage reaches approved, showing it next to "Approved" would expose
 * confusing implementation semantics (the record-level
 * editorialReviewRequired import invariant stays true for imported handbooks
 * — only the human-facing badge is stage-gated).
 */
export const REVIEW_PENDING_STAGES: ReadonlySet<PatternContentStatus> = new Set<PatternContentStatus>(['draft', 'needs-review']);

/** The same set as display labels, so a caller holding only a label (the
 * readers pass `stageLabel` strings) can ask the central rule instead of
 * reimplementing it. */
export const REVIEW_PENDING_STAGE_LABELS: ReadonlySet<string> = new Set(
  [...REVIEW_PENDING_STAGES].map((stage) => EDITORIAL_STAGE_LABELS[stage]),
);

/**
 * Resolved human-facing display status for a guide record (reader badges,
 * preview overlays, any future surface). ONE central rule:
 *
 *  - Runtime publication ALWAYS outranks record metadata: a guide with
 *    published:true displays as Published even when a legacy/seed record
 *    still carries contentStatus:'draft' + editorialReviewRequired:true —
 *    a stale import marker must never contradict shipped runtime state.
 *  - Unpublished records display their editorial stage — the ledger stage
 *    when the caller knows it, else the record's own contentStatus — plus
 *    "Not published"; review-pending language only while the stage is
 *    draft/needs-review.
 *  - Archived surfaces as Archived if ever displayed in editorial tooling.
 */
export interface GuideDisplayStatus {
  /** Human-facing stage label (Draft / Needs review / Approved / Published / Archived). */
  stageLabel: string;
  /** True only while human editorial review is genuinely still pending. */
  reviewPending: boolean;
  /** True for any not-published record (drives the "Not published" badge). */
  unpublished: boolean;
}

export function resolveGuideDisplayStatus(input: {
  published: boolean;
  contentStatus: PatternContentStatus;
  /** Ledger stage for editorial-preview records; omit for runtime records. */
  editorialStage?: PatternContentStatus;
}): GuideDisplayStatus {
  if (input.published) {
    return { stageLabel: EDITORIAL_STAGE_LABELS.published, reviewPending: false, unpublished: false };
  }
  const stage: PatternContentStatus = input.editorialStage ?? input.contentStatus;
  return {
    stageLabel: EDITORIAL_STAGE_LABELS[stage] ?? stage,
    reviewPending: REVIEW_PENDING_STAGES.has(stage),
    unpublished: true,
  };
}

/**
 * needs-review requires a recorded human editorial pass (the file was
 * substantively reviewed); review metadata is captured in the ledger at that
 * transition. Nothing below approved touches publication.
 */
export function meetsStageRequirements(entry: Pick<EditorialStatusEntry, 'stage' | 'review'>, stage: PatternContentStatus): boolean {
  if (stage === 'needs-review') return entry.review.editorialPass === true;
  return true;
}

// ---------------------------------------------------------------------------
// Review evidence gate (approval and publication)
// ---------------------------------------------------------------------------

/**
 * A recorded editorial decision is sufficient evidence to release a guide
 * only when ALL of these hold:
 *   - the entry is at the approved stage (approval and publication both
 *     require a completed, non-withdrawn approval),
 *   - editorialPass is true AND the record was produced by a human
 *     editorial decision (import-validation intake and rollback
 *     registrations never count, and neither does a legacy bare
 *     editorialPass flag with no decision attached),
 *   - the reviewer and timestamp are recorded,
 *   - the content fingerprint matches the exact source revision being
 *     released (any manuscript edit after approval invalidates it).
 *
 * This is pure string comparison: the caller computes the fingerprint with
 * reviewFingerprintFor (node-only ./handbookHash) so this module stays
 * browser-safe.
 */
export interface ReviewEvidenceIssue {
  code: string;
  detail: string;
}

export function validateReviewEvidence(input: {
  entry: Pick<EditorialStatusEntry, 'guideId' | 'stage' | 'review'>;
  /** Fingerprint of the exact source revision being released. */
  sourceFingerprint: string;
}): ReviewEvidenceIssue[] {
  const issues: ReviewEvidenceIssue[] = [];
  const review = input.entry.review;
  if (input.entry.stage !== 'approved') {
    issues.push({ code: 'review-stage-not-approved', detail: `guide ${input.entry.guideId} is at stage "${input.entry.stage}", not approved; release requires a completed approval` });
  }
  if (review.editorialPass !== true) {
    issues.push({ code: 'review-not-passed', detail: `guide ${input.entry.guideId} has no recorded editorial pass (import validation is not a review)` });
  }
  if (review.reviewKind !== 'human-editorial') {
    issues.push({
      code: 'review-not-human-editorial',
      detail: `guide ${input.entry.guideId} carries no human editorial decision (kind is "${review.reviewKind ?? 'unset'}"); imported content and legacy bare editorialPass flags do not count as proof of review`,
    });
  }
  if (!review.reviewedBy || review.reviewedBy.trim().length === 0) {
    issues.push({ code: 'review-missing-reviewer', detail: `guide ${input.entry.guideId} records no reviewer` });
  }
  if (!review.reviewedAt || Number.isNaN(Date.parse(review.reviewedAt))) {
    issues.push({ code: 'review-missing-timestamp', detail: `guide ${input.entry.guideId} records no valid review timestamp` });
  }
  if (!review.contentFingerprint) {
    issues.push({
      code: 'review-missing-fingerprint',
      detail: `guide ${input.entry.guideId} was approved without a recorded content fingerprint (legacy or restored approval); the decision must be re-recorded against the exact revision being released`,
    });
  } else if (review.contentFingerprint !== input.sourceFingerprint) {
    issues.push({
      code: 'review-content-changed',
      detail: `guide ${input.entry.guideId} manuscript changed since editorial approval (fingerprint mismatch); the prior approval is invalid — re-approval of the current revision is required`,
    });
  }
  return issues;
}

/** True only when the recorded decision suffices to release the exact revision. */
export function hasSufficientReviewEvidence(input: {
  entry: Pick<EditorialStatusEntry, 'guideId' | 'stage' | 'review'>;
  sourceFingerprint: string;
}): boolean {
  return validateReviewEvidence(input).length === 0;
}

// ---------------------------------------------------------------------------
// Eligibility (runtime / generator contract)
// ---------------------------------------------------------------------------

/**
 * Runtime-publication eligibility: the ONLY state that may enter the shipped
 * runtime catalog is stage published + published flag true. Approval is
 * explicitly NOT publication; approved-but-unpublished guides stay out of the
 * runtime catalog, browse, search, and the production bundle.
 */
export function isRuntimeEligible(guide: { published: boolean; contentStatus: PatternContentStatus }, stage: PatternContentStatus): boolean {
  return stage === 'published' && guide.published === true && guide.contentStatus === 'published';
}

/** Backlink establishment rule: explicit, earliest-safe stage = needs-review. */
export const BACKLINK_ESTABLISHMENT_STAGE: PatternContentStatus = 'needs-review';

/**
 * Validate the ledger's canonical pattern ↔ guide backlink. Exact-ID matching
 * only: the pattern id must already be in guide.patternIds (import-validated),
 * never title-matched, never dangling. Returns issues; empty = valid.
 */
export function validateCanonicalBacklink(input: {
  entry: Pick<EditorialStatusEntry, 'guideId' | 'canonicalBacklink' | 'stage'>;
  guide: { id: string; patternIds: string[] };
  knownPatternIds: ReadonlySet<string>;
  canonicalPattern?: { id: string; brutalGuideId?: string };
}): PromotionValidationIssue[] {
  const issues: PromotionValidationIssue[] = [];
  const link = input.entry.canonicalBacklink;
  if (!link) {
    // needs-review or beyond without an established backlink: the pairing
    // must be recorded once the guide has reached the backlink stage.
    if (input.entry.stage !== 'draft') {
      issues.push({ code: 'missing-canonical-backlink', detail: `guide ${input.entry.guideId} has reached ${input.entry.stage} without an established canonical backlink` });
    }
    return issues;
  }
  if (link.guideId !== input.entry.guideId || link.guideId !== input.guide.id) {
    issues.push({ code: 'backlink-guide-mismatch', detail: `backlink names ${link.guideId}, entry/source is ${input.entry.guideId}/${input.guide.id}` });
  }
  if (!input.guide.patternIds.includes(link.patternId)) {
    issues.push({ code: 'backlink-pattern-not-in-guide', detail: `pattern "${link.patternId}" is not in guide.patternIds (${input.guide.patternIds.join(', ')}) — exact-ID matching only, no title matching` });
  }
  if (!input.knownPatternIds.has(link.patternId)) {
    issues.push({ code: 'backlink-unknown-pattern', detail: link.patternId });
  }
  if (input.canonicalPattern && input.canonicalPattern.id !== link.patternId) {
    issues.push({ code: 'backlink-pattern-mismatch', detail: `canonical record ${input.canonicalPattern.id} does not own this backlink` });
  }
  // A candidate backlink records the pairing while the canonical's production
  // slot still points at an established published guide. It satisfies the
  // needs-review registration requirement; it must NEVER carry a guide past
  // needs-review — approval requires the human slot hand-off first.
  if (link.candidate === true && ['approved', 'published', 'archived'].includes(input.entry.stage)) {
    issues.push({ code: 'candidate-backlink-past-needs-review', detail: `guide ${input.entry.guideId} cannot reach ${input.entry.stage} on a candidate backlink — complete the production slot hand-off first` });
  }
  if (link.candidate !== true && ['approved', 'published', 'archived'].includes(input.entry.stage)) {
    // Non-candidate backlinks established while the current production slot
    // is owned by a different (published) guide id are validated by the CLI's
    // own slot guard before the ledger write; nothing extra here.
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Guide validation for promotion
// ---------------------------------------------------------------------------

export interface PromotionValidationContext {
  knownPatternIds: ReadonlySet<string>;
  knownAnimalIds?: ReadonlySet<string>;
  knownPracticeIds?: ReadonlySet<string>;
  /** All guide ids in the runtime catalog (duplicate detection). */
  catalogGuideIds: ReadonlySet<string>;
  /** Provenance of the built guide record (must be the proper satire/recovery one). */
  expectedProvenance?: string;
}

export interface PromotionValidationIssue {
  code: string;
  detail: string;
}

/**
 * Full content validation before ANY promotion transition. Reuses the import
 * parser result plus integrity scanners; everything that could make a guide
 * unsafe to review or publish fails here. Returns every issue, not just the
 * first; a non-empty list means the promotion must be refused and the source
 * left untouched.
 */
export function validateGuideForPromotion(input: {
  parse: {
    status: 'valid' | 'invalid';
    errors: readonly { code: string; detail: string }[];
    warnings?: readonly { code: string; detail: string }[];
    record?: { guide: { id: string; slug: string; patternIds: string[]; animalId?: string; provenance: string; contentStatus: string; published: boolean; editorialReviewRequired?: boolean; sections: unknown[] }; sourceNote?: string; relatedGuideIds: string[] };
  };
  targetStage: PatternContentStatus;
  context: PromotionValidationContext;
}): PromotionValidationIssue[] {
  const issues: PromotionValidationIssue[] = [];
  const guide = input.parse.record?.guide;

  if (input.parse.status !== 'valid' || !guide) {
    for (const error of input.parse.errors) issues.push({ code: `parse:${error.code}`, detail: error.detail });
    if (input.parse.errors.length === 0) issues.push({ code: 'parse:unknown', detail: 'Source did not parse into a record.' });
    return issues;
  }

  // Runtime invariants: imports/records stay draft + not published; promotion
  // changes only the ledger, never these flags.
  if (guide.published !== false) issues.push({ code: 'record-published', detail: 'Guide record claims published=true; promotion never sets publication.' });
  if (guide.contentStatus !== 'draft') issues.push({ code: 'record-not-draft', detail: `Guide record contentStatus is "${guide.contentStatus}"; the source record stays draft; promotion lives in the editorial ledger.` });
  if (guide.editorialReviewRequired !== true) issues.push({ code: 'record-review-required', detail: 'editorialReviewRequired must stay true for imported handbooks.' });

  // Pattern ids must resolve against the known catalog set.
  for (const patternId of guide.patternIds) {
    if (!input.context.knownPatternIds.has(patternId)) {
      issues.push({ code: 'unknown-pattern-id', detail: `guide ${guide.id} references unknown pattern "${patternId}"` });
    }
  }
  // Related practice/tool/animal ids resolve where provided.
  if (input.context.knownAnimalIds && guide.animalId && !input.context.knownAnimalIds.has(guide.animalId)) {
    issues.push({ code: 'unknown-animal-id', detail: guide.animalId });
  }
  if (input.context.knownPracticeIds) {
    const record = input.parse.record!;
    const relatedPracticeIds = (record as unknown as { guide: { relatedPracticeIds?: string[] } }).guide.relatedPracticeIds;
    for (const practiceId of relatedPracticeIds ?? []) {
      if (!input.context.knownPracticeIds.has(practiceId)) issues.push({ code: 'unknown-practice-id', detail: practiceId });
    }
  }

  // Provenance must be the proper satire/recovery provenance (draft-import is
  // the source-file marker; the built record carries the real one).
  if (input.context.expectedProvenance && guide.provenance !== input.context.expectedProvenance) {
    issues.push({ code: 'invalid-provenance', detail: `expected ${input.context.expectedProvenance}, got ${guide.provenance}` });
  }

  // Duplicate guide id against the runtime catalog (ledger duplicates are
  // caught by the strict ledger parser itself).
  if (input.context.catalogGuideIds.has(guide.id)) {
    issues.push({ code: 'duplicate-guide-id-in-catalog', detail: guide.id });
  }

  // Parse warnings that must not survive promotion: the pairing warning is
  // expected pre-backlink; everything else is a real problem.
  for (const warning of input.parse.warnings ?? []) {
    if (warning.code === 'pairing-backlink-unverified') continue;
    if (warning.code === 'unresolved-related-guide') {
      // A related-guide pointer that never resolved blocks promotion: it would
      // dangle forever once published. (A handbook whose planned counterpart
      // does not exist yet must leave the pointer out of relatedGuideIds, not
      // carry a dangling one.)
      issues.push({ code: 'unresolved-related-guide', detail: warning.detail });
      continue;
    }
    if (warning.code === 'no-satire-label') {
      issues.push({ code: 'no-satire-label', detail: warning.detail });
    }
    if (warning.code === 'preamble-not-section') {
      issues.push({ code: 'preamble-not-section', detail: warning.detail });
    }
  }

  return issues;
}
