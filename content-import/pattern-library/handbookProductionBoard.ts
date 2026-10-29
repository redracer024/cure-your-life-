// HANDBOOK PRODUCTION BOARD — derivation engine (editorial tooling).
//
// NOT part of the production runtime graph: imported only by the DEV-only
// Handbook Production dashboard (via a DEV-guarded dynamic import, mirroring
// draftSources.ts) and by node-side editorial tooling/tests.
//
// Pure and input-injected: the engine never imports the browser catalog or
// touches the filesystem. Callers pass the canonical registry, guide
// instances (seed + imported), the editorial ledger, and (node-side only)
// discovered-but-unregistered sources. Derives production statuses, queue
// groups, next actions, and pair-completeness results. NEVER mutates
// canonical data and NEVER derives publication: 'published' production
// status only reflects an already-published guide record's own flag.
//
// Derivation vs hand-maintained:
//   derived — guide presence/stage/pairing, production status, queue, next action
//   hand-maintained (handbook-production-plan.ts) — genre, priority order,
//   planned concepts, editorial notes, blocked taxonomy

import type { PatternDefinition, PatternContentStatus } from '../../src/lib/patterns/canonicalPattern';
import type { EditorialStatusLedger } from '../../src/lib/patterns/editorialPromotion';
import { editorialStageOf, REVIEW_PENDING_STAGES } from '../../src/lib/patterns/editorialPromotion';
import {
  HANDBOOK_GENRES,
  type HandbookGenre,
  type HandbookPlanRef,
  type HandbookProductionStatus,
  type RelationshipDynamicDisposition,
  type RelationshipDynamicPlanContentClass,
  type TaxonomyDisposition,
} from './handbook-production-plan';

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

/** Normalized guide record — one shape for shipped (seed) and imported guides. */
export interface BoardGuideInput {
  contentType: 'brutal-guide' | 'recovery-guide';
  origin: 'seed' | 'imported';
  id: string;
  slug: string;
  title: string;
  published: boolean;
  patternIds: readonly string[];
  animalId?: string;
  /** Imported records only; seed guides carry no tracked source path. */
  sourceFile?: string;
  sourceHash?: string;
  /** Seed guides: their own canonical contentStatus (ledger may not track them). */
  seedContentStatus?: PatternContentStatus;
}

/** A source file discovered but NOT yet imported (node-side discovery only). */
export interface UnregisteredSource {
  fileName: string;
  relativePath: string;
  /** 'satirical' covers both brutal/satirical marker terminology. */
  kind: 'satirical' | 'recovery' | 'unknown';
  metadataValid: boolean;
  inferredPatternId: string | null;
  bodyMarkersComplete: boolean;
}

export interface HandbookBoardInput {
  patterns: readonly PatternDefinition[];
  /** Shipped catalog guides (seed architecture). */
  seedGuides: readonly BoardGuideInput[];
  /** Parsed imported draft records (DEV/ledger-backed). */
  importedGuides: readonly BoardGuideInput[];
  ledger: EditorialStatusLedger;
  /** Known animal ids for metadata validation. */
  knownAnimalIds: ReadonlySet<string>;
  /** Discovered-but-not-imported sources (empty in the browser dashboard). */
  unregisteredSources?: readonly UnregisteredSource[];
  /** Source parse failures — any present blocks affected patterns. */
  parseErrors?: readonly string[];
}

// ---------------------------------------------------------------------------
// Normalized guide instance (stage-resolved)
// ---------------------------------------------------------------------------

export interface GuideInstance {
  kind: 'satirical' | 'recovery';
  origin: 'seed' | 'imported';
  contentType: 'brutal-guide' | 'recovery-guide';
  id: string;
  slug: string;
  title: string;
  stage: PatternContentStatus;
  published: boolean;
  patternIds: readonly string[];
  animalId?: string;
  sourceFile?: string;
  sourceHash?: string;
}

function stageOfGuide(guide: BoardGuideInput, ledger: EditorialStatusLedger): PatternContentStatus {
  const stage = editorialStageOf(ledger, guide.id);
  // Seed guides are usually not ledger-tracked; editorialStageOf defaults to
  // 'draft' for them. Use the seed record's own contentStatus when present so
  // the board reflects the seed-architecture state, not the import default.
  if (guide.origin === 'seed' && guide.seedContentStatus && stage === 'draft') return guide.seedContentStatus;
  return stage;
}

function instanceOf(guide: BoardGuideInput, ledger: EditorialStatusLedger): GuideInstance {
  return {
    kind: guide.contentType === 'brutal-guide' ? 'satirical' : 'recovery',
    origin: guide.origin,
    contentType: guide.contentType,
    id: guide.id,
    slug: guide.slug,
    title: guide.title,
    stage: stageOfGuide(guide, ledger),
    published: guide.published,
    patternIds: guide.patternIds,
    animalId: guide.animalId,
    sourceFile: guide.sourceFile,
    sourceHash: guide.sourceHash,
  };
}

// ---------------------------------------------------------------------------
// Per-pattern board rows
// ---------------------------------------------------------------------------

export type BoardRowKind = 'canonical' | 'alias-of' | 'legacy' | 'planned' | 'relationship-dynamic';

export interface BoardPatternRow {
  /** Canonical pattern id, or null for planned/legacy/relationship-dynamic refs. */
  patternId: string | null;
  /** Editorial display name (pattern title or the plan's editorial ref). */
  title: string;
  kind: BoardRowKind;
  genreId: string;
  /** 1-based priority position within the genre. */
  priority: number;
  canonicalStatus?: { status: PatternContentStatus; published: boolean };
  sourceStatus: string;
  satirical?: GuideInstance;
  recovery?: GuideInstance;
  /** Seed-architecture coverage behind the same pattern (secondary to imported). */
  seedCoverage: { satirical: boolean; recovery: boolean };
  /** Derived coexistence marker: the canonical is published on legacy slot guides while a full imported candidate pair is registered needs-review (candidate backlinks). The published pair remains what production serves. */
  publishedLegacyPair?: boolean;
  productionStatus: HandbookProductionStatus;
  nextAction: string;
  pairIssues: string[];
  animal?: { guideAnimalId?: string; canonicalAnimalIds: readonly string[] };
  notes?: string;
  // Genre 10 (relationship-dynamic rows only): the person-pair columns cannot
  // represent this content class, so the row carries its own model fields.
  dynamicDisposition?: RelationshipDynamicDisposition;
  dynamicContentClass?: RelationshipDynamicPlanContentClass;
  dynamicModuleState?: string;
  // Genre 11 (sensitive-title rows only): the definitive taxonomy ruling from
  // docs/BodySignal-genre11-sensitive-title-taxonomy.md. The production status
  // of these rows derives from taxonomyDisposition (+ approved-source package
  // presence), never from pair columns.
  taxonomyDisposition?: TaxonomyDisposition;
  taxonomyFinalName?: string;
  taxonomyTarget?: string;
  // Genre 11 (move-to-safety rows only): the record id in the dedicated
  // Safety Constructs registry. Present only after an actual import.
  safetyConstructId?: string;
}

/** Genre 10 aggregate view over relationship-dynamic plan rows. */
export interface RelationshipDynamicsBoardView {
  total: number;
  importedNeedsReview: number;
  approvedUnpublished: number;
  published: number;
  crossoverOnly: number;
  safetyClassPending: number;
  /** Safety-construct rows whose dedicated registry record exists (imported). */
  safetyConstructImplemented: number;
  awaitPackage: number;
}

export interface GenreBoardView {
  genre: HandbookGenre;
  rows: BoardPatternRow[];
  progress: { done: number; inProgress: number; blocked: number; notStarted: number; total: number };
}

export interface QueueGroups {
  readyToImport: { source: UnregisteredSource; targetPatternId: string | null }[];
  needsRecovery: BoardPatternRow[];
  needsSatirical: BoardPatternRow[];
  needsEditorialReview: BoardPatternRow[];
  approvedUnpublished: BoardPatternRow[];
  blocked: BoardPatternRow[];
  done: BoardPatternRow[];
}

export interface HandbookBoardCounts {
  totalCanonicalPatterns: number;
  totalSatiricalGuides: number; // full long-form satirical (brutal) guide records
  totalRecoveryGuides: number;
  completePairs: number; // imported complete pairs
  seedPublishedPairs: number;
  pairReadyNotImported: number;
  needsReviewPairs: number;
  approvedUnpublishedPairs: number;
  publishedPairs: number;
  satiricalOnly: number;
  recoveryOnly: number;
  noGuides: number;
  blockedTaxonomy: number;
}

export interface HandbookBoard {
  rows: BoardPatternRow[]; // one row per plan reference (genres may repeat canonicals)
  genres: GenreBoardView[];
  queue: QueueGroups;
  counts: HandbookBoardCounts;
  relationshipDynamics: RelationshipDynamicsBoardView;
  nextActions: string[]; // next 20 handbook actions, §30 ordering
}

// ---------------------------------------------------------------------------
// Pair validation (§24)
// ---------------------------------------------------------------------------

export interface PairValidationResult {
  patternId: string;
  complete: boolean;
  issues: string[];
  notes: string[];
}

/**
 * Pair-level validation for one pattern. A complete handbook pair requires:
 * canonical pattern exists; exactly one Satirical + one Recovery record;
 * same canonical target; source path (imported records); consistent
 * lifecycle/publication; no cross-pairing; no duplicate authoritative
 * source; valid animal metadata where present.
 *
 * Seed-architecture pairs are structurally complete but carry no tracked
 * source path/hash — reported as notes, never fake data.
 */
export function validateHandbookPair(input: {
  pattern: PatternDefinition;
  satirical?: GuideInstance;
  recovery?: GuideInstance;
  knownAnimalIds: ReadonlySet<string>;
  allImported: readonly BoardGuideInput[];
}): PairValidationResult {
  const issues: string[] = [];
  const notes: string[] = [];
  const { pattern, satirical, recovery, knownAnimalIds, allImported } = input;

  if (!satirical || !recovery) {
    issues.push(satirical ? 'missing recovery guide' : satirical || recovery ? 'missing satirical guide' : 'no guides');
  }
  if (satirical && !satirical.patternIds.includes(pattern.id)) issues.push(`satirical guide ${satirical.id} does not target ${pattern.id}`);
  if (recovery && !recovery.patternIds.includes(pattern.id)) issues.push(`recovery guide ${recovery.id} does not target ${pattern.id}`);
  if (satirical && recovery && !satirical.patternIds.some((id) => recovery.patternIds.includes(id))) {
    issues.push('cross-pairing: satirical and recovery targets do not overlap');
  }
  if (satirical?.origin === 'imported' && !satirical.sourceFile) issues.push(`satirical guide ${satirical.id} missing source path`);
  if (recovery?.origin === 'imported' && !recovery.sourceFile) issues.push(`recovery guide ${recovery.id} missing source path`);
  for (const guide of [satirical, recovery]) {
    if (!guide) continue;
    // published-while-pending is an IMPORT-contract check: the known seed
    // architecture ships guides as published:true seed-architecture drafts,
    // so this lifecycle issue applies to imported records only.
    if (guide.origin === 'imported' && guide.published && REVIEW_PENDING_STAGES.has(guide.stage)) {
      issues.push(`${guide.id}: published while editorial stage is '${guide.stage}'`);
    }
    if (guide.animalId && !knownAnimalIds.has(guide.animalId)) issues.push(`${guide.id}: unknown animal id ${guide.animalId}`);
  }
  // duplicate authoritative source: same kind, same target, from the same origin layer
  const importedSatirical = allImported.filter((g) => g.contentType === 'brutal-guide' && g.patternIds.includes(pattern.id));
  const importedRecovery = allImported.filter((g) => g.contentType === 'recovery-guide' && g.patternIds.includes(pattern.id));
  if (importedSatirical.length > 1) issues.push(`duplicate satirical sources for ${pattern.id}: ${importedSatirical.map((g) => g.id).join(', ')}`);
  if (importedRecovery.length > 1) issues.push(`duplicate recovery sources for ${pattern.id}: ${importedRecovery.map((g) => g.id).join(', ')}`);
  if (satirical?.origin === 'seed' && recovery?.origin === 'seed') {
    notes.push('seed-architecture pair: source path/hash not tracked (seed records are canonical-linked, not file-imported)');
  }
  return { patternId: pattern.id, complete: issues.length === 0 && Boolean(satirical && recovery), issues, notes };
}

// ---------------------------------------------------------------------------
// Next action (§23) — derived, no AI generation
// ---------------------------------------------------------------------------

function nextActionFor(row: Omit<BoardPatternRow, 'nextAction'>): string {
  if (row.kind === 'planned' || row.kind === 'legacy') {
    // Genre 11 ruled rows carry their own honest action (derived from the
    // taxonomy disposition); unruled planned refs keep the original prompt.
    switch (row.taxonomyDisposition) {
      case 'keep-but-rename':
        return row.productionStatus === 'blocked-source'
          ? 'Source review — approved package required'
          : `Rewrite under final name — ${row.taxonomyFinalName ?? 'ruled final name'}`;
      case 'keep-as-person-pattern':
        return row.productionStatus === 'blocked-source'
          ? 'Source review — approved package required'
          : `Package under retained title — ${row.taxonomyFinalName ?? 'retained title'}`;
      case 'convert-to-relationship-dynamic':
        return row.productionStatus === 'blocked-source'
          ? 'Source review — approved package required'
          : 'Editorial package as Relationship Dynamic (Genre 10 rules)';
      case 'move-to-safety':
        return row.safetyConstructId
          ? 'Review safety construct + human safety review (Safety Constructs registry)'
          : 'Await safety-module rewrite + human safety review';
      case 'move-to-attachment':
        return row.productionStatus === 'blocked-source'
          ? 'Source review — attachment content needs approved source'
          : 'Route to Attachment Dynamics + editorial link pass';
      case 'move-to-clinical-reality':
        return row.productionStatus === 'blocked-source'
          ? 'Source review — clinical sources required'
          : 'Route to Medical / Psychological Reality';
      case 'cross-module-concept':
      case 'non-canonical-teaching-label':
        return 'No reader-facing module — teaching label only';
      case 'merge-into-existing-canonical':
        return `No action — carried by ${row.taxonomyTarget ?? 'existing canonical'}`;
      case 'retire':
        return 'No action — retired per Genre 11 ruling';
      case 'defer-source-review':
        return 'Source review — ruling outcome needs approved sources';
      default:
        return 'Resolve taxonomy';
    }
  }
  if (row.kind === 'relationship-dynamic') {
    switch (row.dynamicDisposition) {
      case 'imported-needs-review': return 'Review dynamic package modules';
      case 'approved-unpublished': return 'Publication decision (dynamic)';
      case 'published': return 'Published';
      case 'crossover-only': return 'No action — carried by person-pattern canonicals';
      case 'safety-class-await-rewrite': return 'Await safety-module rewrite + human safety review (Genre 11 ruling complete)';
      case 'safety-construct-implemented': return 'Review safety construct + human safety review (Safety Constructs registry)';
      default: return 'Await source';
    }
  }
  const sat = row.satirical;
  const rec = row.recovery;
  if (sat && rec) {
    if (sat.published && rec.published) return 'Published';
    if (!REVIEW_PENDING_STAGES.has(sat.stage) && !REVIEW_PENDING_STAGES.has(rec.stage)) return 'Approved — publication decision pending';
    return 'Review pair';
  }
  if (sat) return 'Write Recovery';
  if (rec) return 'Write Satirical Guide';
  if (row.seedCoverage.satirical && row.seedCoverage.recovery) return 'Published';
  if (row.seedCoverage.satirical) return 'Write Recovery';
  if (row.seedCoverage.recovery) return 'Write Satirical Guide';
  return 'Await source';
}

// ---------------------------------------------------------------------------
// Board builder
// ---------------------------------------------------------------------------

export function buildHandbookBoard(input: HandbookBoardInput): HandbookBoard {
  const { patterns, seedGuides, importedGuides, ledger, knownAnimalIds, unregisteredSources = [], parseErrors = [] } = input;
  const patternById = new Map(patterns.map((pattern) => [pattern.id, pattern]));
  const allImported = importedGuides;

  const instances = {
    importedSat: importedGuides.filter((g) => g.contentType === 'brutal-guide').map((g) => instanceOf(g, ledger)),
    importedRec: importedGuides.filter((g) => g.contentType === 'recovery-guide').map((g) => instanceOf(g, ledger)),
    seedSat: seedGuides.filter((g) => g.contentType === 'brutal-guide').map((g) => instanceOf(g, ledger)),
    seedRec: seedGuides.filter((g) => g.contentType === 'recovery-guide').map((g) => instanceOf(g, ledger)),
  };

  const rows: BoardPatternRow[] = [];
  for (const genre of HANDBOOK_GENRES) {
    genre.refs.forEach((entry: HandbookPlanRef, index: number) => {
      const base: Omit<BoardPatternRow, 'nextAction'> = {
        patternId: null,
        title: entry.ref,
        kind: entry.kind,
        genreId: genre.genreId,
        priority: index + 1,
        sourceStatus: 'unknown',
        seedCoverage: { satirical: false, recovery: false },
        productionStatus: 'not-started',
        pairIssues: [],
        notes: entry.note,
        ...(entry.taxonomyDisposition ? { taxonomyDisposition: entry.taxonomyDisposition } : {}),
        ...(entry.taxonomyFinalName ? { taxonomyFinalName: entry.taxonomyFinalName } : {}),
        ...(entry.taxonomyTarget ? { taxonomyTarget: entry.taxonomyTarget } : {}),
        ...(entry.safetyConstructId ? { safetyConstructId: entry.safetyConstructId } : {}),
      };

      if (entry.kind === 'relationship-dynamic') {
        // Genre 10: state derives from the model-ruled disposition fields, not
        // from pair columns. The unit of completeness is module completeness
        // (see dynamicModuleState on the plan ref), never a Satirical/Recovery
        // pair. 'imported-needs-review' is the honest post-import state until
        // a human editorial review + publication decision happens.
        const disposition = entry.dynamicDisposition ?? 'active-loop-await-package';
        const dynamicStatus: HandbookProductionStatus =
          disposition === 'imported-needs-review' ? 'imported-needs-review'
          : disposition === 'approved-unpublished' ? 'approved-unpublished'
          : disposition === 'published' ? 'published'
          : disposition === 'crossover-only' ? 'crossover-only'
          : disposition === 'safety-class-await-rewrite' ? 'safety-class'
          : disposition === 'safety-construct-implemented' ? 'imported-needs-review'
          : 'not-started';
        const dynamicRow: Omit<BoardPatternRow, 'nextAction'> = {
          ...base,
          productionStatus: dynamicStatus,
          dynamicDisposition: disposition,
          ...(entry.dynamicContentClass ? { dynamicContentClass: entry.dynamicContentClass } : {}),
          ...(entry.dynamicModuleState ? { dynamicModuleState: entry.dynamicModuleState } : {}),
        };
        rows.push({ ...dynamicRow, nextAction: nextActionFor(dynamicRow) });
        return;
      }
      if (entry.kind === 'planned' || entry.kind === 'legacy') {
        if (entry.taxonomyDisposition) {
          // Genre 11 ruled row: production state derives mechanically from the
          // disposition (+ approved-source package presence) per the taxonomy
          // ruling (docs/BodySignal-genre11-sensitive-title-taxonomy.md X.4).
          const taxonomyStatus: HandbookProductionStatus =
            entry.taxonomyDisposition === 'merge-into-existing-canonical' ? 'merged-existing'
            : entry.taxonomyDisposition === 'retire' || entry.taxonomyDisposition === 'non-canonical-teaching-label' ? 'retired'
            : entry.taxonomyDisposition === 'move-to-safety' ? (entry.safetyConstructId ? 'imported-needs-review' : 'safety-class')
            : entry.taxonomyDisposition === 'defer-source-review' ? 'blocked-source'
            : entry.sourcePackage ? 'taxonomy-resolved'
            : 'blocked-source';
          const taxonomyRow: Omit<BoardPatternRow, 'nextAction'> = { ...base, productionStatus: taxonomyStatus };
          rows.push({ ...taxonomyRow, nextAction: nextActionFor(taxonomyRow) });
          return;
        }
        // Unruled planned refs: sensitive-title genres stay explicitly blocked
        // from production until their own taxonomy review happens.
        const blockedTaxonomy = genre.status === 'blocked-taxonomy';
        rows.push({ ...base, productionStatus: blockedTaxonomy ? 'blocked-taxonomy' : 'not-started', nextAction: 'Resolve taxonomy' });
        return;
      }

      const pattern = entry.targetPatternId ? patternById.get(entry.targetPatternId) : undefined;
      if (!pattern) {
        rows.push({
          ...base,
          productionStatus: 'blocked-source',
          pairIssues: [`canonical target '${entry.targetPatternId}' not found in registry`],
          nextAction: 'Resolve taxonomy',
        });
        return;
      }

      const sat = instances.importedSat.find((g) => g.patternIds.includes(pattern.id));
      const rec = instances.importedRec.find((g) => g.patternIds.includes(pattern.id));
      const seedSat = instances.seedSat.find((g) => g.patternIds.includes(pattern.id));
      const seedRec = instances.seedRec.find((g) => g.patternIds.includes(pattern.id));

      const row: Omit<BoardPatternRow, 'nextAction'> = {
        ...base,
        patternId: pattern.id,
        title: pattern.title,
        canonicalStatus: { status: pattern.status, published: pattern.published },
        sourceStatus: pattern.sourceMaterialStatus ?? 'unknown',
        // Narrow derived coexistence marker (candidate-backlink architecture):
        // true when the canonical record is published, its production slots
        // still point at established guide ids (the legacy published pair),
        // and a full imported candidate pair is registered whose guide ids
        // differ from the slot owners. Production keeps serving the legacy
        // pair until a human publication decision re-points the slots.
        publishedLegacyPair:
          pattern.published
          && Boolean(pattern.brutalGuideId || pattern.recoveryGuideId)
          && Boolean(sat && rec)
          && sat.id !== pattern.brutalGuideId
          && sat.id !== pattern.recoveryGuideId
          && rec.id !== pattern.brutalGuideId
          && rec.id !== pattern.recoveryGuideId,
        satirical: sat ?? undefined,
        recovery: rec ?? undefined,
        seedCoverage: { satirical: Boolean(seedSat), recovery: Boolean(seedRec) },
        animal: {
          guideAnimalId: (sat ?? rec)?.animalId,
          canonicalAnimalIds: pattern.animals,
        },
      };

      // Production status derivation (§18).
      const parseBlocked = parseErrors.some((error) => error.includes(pattern.id));
      if (parseBlocked) row.productionStatus = 'blocked-source';
      else if (sat && rec) {
        if (sat.published && rec.published) row.productionStatus = 'published';
        else if (!REVIEW_PENDING_STAGES.has(sat.stage) && !REVIEW_PENDING_STAGES.has(rec.stage)) row.productionStatus = 'approved-unpublished';
        else row.productionStatus = 'imported-needs-review';
      } else if (sat || rec) {
        row.productionStatus = sat ? 'satirical-ready' : 'recovery-ready';
      } else {
        const unregistered = unregisteredSources.filter((source) => source.inferredPatternId === pattern.id);
        if (unregistered.some((source) => !source.metadataValid || !source.bodyMarkersComplete && source.kind !== 'unknown')) {
          row.productionStatus = 'blocked-source';
        } else if (unregistered.length > 0) {
          row.productionStatus = 'raw-source';
        } else if (row.seedCoverage.satirical && row.seedCoverage.recovery) {
          row.productionStatus = 'published'; // seed-architecture pair
        } else if (row.seedCoverage.satirical) {
          row.productionStatus = 'satirical-ready';
        } else if (row.seedCoverage.recovery) {
          row.productionStatus = 'recovery-ready';
        } else {
          row.productionStatus = 'not-started';
        }
      }

      // Pair validation (§24) for patterns with any guide presence.
      if (sat || rec || (row.seedCoverage.satirical && row.seedCoverage.recovery)) {
        const validation = validateHandbookPair({
          pattern,
          satirical: sat ?? seedSat,
          recovery: rec ?? seedRec,
          knownAnimalIds,
          allImported,
        });
        row.pairIssues = validation.issues;
      }

      const fullRow: BoardPatternRow = { ...row, nextAction: nextActionFor(row) };
      rows.push(fullRow);
    });
  }

  // Genre views.
  const genres: GenreBoardView[] = HANDBOOK_GENRES.map((genre) => {
    const genreRows = rows.filter((row) => row.genreId === genre.genreId).sort((a, b) => a.priority - b.priority);
    // 'done' = nothing left to do (published; a retired-to-crossover row whose
    // education is carried by existing canonicals; or a Genre 11 row ruled
    // merged or retired). 'blocked' includes the safety-class rows now
    // awaiting their safety-module rewrite + human review (the Genre 11
    // taxonomy ruling itself is complete).
    const isDone = (row: BoardPatternRow) =>
      row.productionStatus === 'published'
      || row.productionStatus === 'crossover-only'
      || row.productionStatus === 'merged-existing'
      || row.productionStatus === 'retired';
    const isBlocked = (row: BoardPatternRow) => row.productionStatus.startsWith('blocked') || row.productionStatus === 'superseded' || row.productionStatus === 'safety-class';
    const inProgress = genreRows.filter((row) => !isDone(row) && !isBlocked(row) && row.productionStatus !== 'not-started').length;
    return {
      genre,
      rows: genreRows,
      progress: {
        done: genreRows.filter(isDone).length,
        inProgress,
        blocked: genreRows.filter(isBlocked).length,
        notStarted: genreRows.filter((row) => row.productionStatus === 'not-started').length,
        total: genreRows.length,
      },
    };
  });

  // Queue groups (§22). One row can appear in at most one primary queue.
  // Plan references repeat canonicals across genres — dedupe queues per
  // pattern (first genre-ordered occurrence wins; planned refs stay unique).
  const dedupe = (candidates: BoardPatternRow[]): BoardPatternRow[] => {
    const seen = new Set<string>();
    return candidates.filter((row) => {
      const key = row.patternId ?? `ref:${row.title}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  const queue: QueueGroups = {
    readyToImport: unregisteredSources
      .filter((source) => source.metadataValid)
      .map((source) => ({ source, targetPatternId: source.inferredPatternId })),
    needsRecovery: dedupe(rows.filter((row) => row.productionStatus === 'satirical-ready')),
    needsSatirical: dedupe(rows.filter((row) => row.productionStatus === 'recovery-ready')),

    // Pair queues stay person-pair-only: relationship-dynamic rows and
    // safety-construct rows carry their own dispositions and never enter the
    // Satirical/Recovery pair queues (the pair rule does not exist for
    // Genre 10, and safety constructs are reviewed through their own gate).
    needsEditorialReview: dedupe(rows.filter((row) => row.productionStatus === 'imported-needs-review' && row.kind !== 'relationship-dynamic' && !row.safetyConstructId)),
    approvedUnpublished: dedupe(rows.filter((row) => row.productionStatus === 'approved-unpublished')),
    blocked: rows.filter(
      (row) => row.productionStatus === 'blocked-source' || row.productionStatus === 'blocked-taxonomy',
    ),
    done: dedupe(rows.filter((row) => row.productionStatus === 'published')),
  };

  // Counts (§29 aggregates; unique canonical patterns, not plan references).
  const canonicalRows = new Map<string, BoardPatternRow>();
  for (const row of rows) {
    if (row.patternId && (!canonicalRows.has(row.patternId) || row.satirical || row.recovery)) canonicalRows.set(row.patternId, row);
  }
  const uniqueCanonical = [...canonicalRows.values()];
  const counts: HandbookBoardCounts = {
    totalCanonicalPatterns: patterns.length,
    totalSatiricalGuides: instances.importedSat.length + instances.seedSat.length,
    totalRecoveryGuides: instances.importedRec.length + instances.seedRec.length,
    completePairs: queue.approvedUnpublished.concat(queue.needsEditorialReview, queue.done).filter(
      (row) => row.satirical && row.recovery && row.satirical.origin === 'imported' && row.recovery.origin === 'imported',
    ).length,
    seedPublishedPairs: queue.done.filter((row) => row.seedCoverage.satirical && row.seedCoverage.recovery && !(row.satirical && row.recovery)).length,
    pairReadyNotImported: queue.readyToImport.filter(({ source }) => source.kind === 'satirical' || source.kind === 'recovery').length,
    needsReviewPairs: queue.needsEditorialReview.filter((row) => row.satirical && row.recovery).length,
    approvedUnpublishedPairs: queue.approvedUnpublished.filter((row) => row.satirical && row.recovery).length,
    publishedPairs: queue.done.length,
    satiricalOnly: uniqueCanonical.filter((row) => (row.satirical && !row.recovery) || (!row.satirical && !row.recovery && row.seedCoverage.satirical && !row.seedCoverage.recovery)).length,
    recoveryOnly: uniqueCanonical.filter((row) => (row.recovery && !row.satirical) || (!row.satirical && !row.recovery && row.seedCoverage.recovery && !row.seedCoverage.satirical)).length,
    noGuides: uniqueCanonical.filter((row) => !row.satirical && !row.recovery && !row.seedCoverage.satirical && !row.seedCoverage.recovery).length,
    blockedTaxonomy: rows.filter((row) => row.productionStatus === 'blocked-taxonomy').length,
  };

  // Next 20 actions (§30): import finished packages → half-pairs (Martyr
  // first) → review → publication decisions → genre-ordered remaining.
  const genreOrderOf = (row: BoardPatternRow) => HANDBOOK_GENRES.findIndex((genre) => genre.genreId === row.genreId);
  const martyrFirst = (a: BoardPatternRow, b: BoardPatternRow) =>
    (a.patternId === 'martyr' ? 0 : 1) - (b.patternId === 'martyr' ? 0 : 1) || genreOrderOf(a) - genreOrderOf(b) || a.priority - b.priority;
  const actionRows: BoardPatternRow[] = [
    ...queue.needsRecovery.slice().sort(martyrFirst),
    ...queue.needsSatirical.slice().sort(martyrFirst),
    ...queue.needsEditorialReview,
    ...queue.approvedUnpublished,
    ...rows
      .filter((row) => row.productionStatus === 'not-started' && row.kind === 'canonical')
      .sort((a, b) => genreOrderOf(a) - genreOrderOf(b) || a.priority - b.priority),
  ];
  const seen = new Set<string>();
  const nextActions: string[] = [];
  for (const row of actionRows) {
    const key = `${row.patternId ?? row.title}:${row.nextAction}`;
    if (seen.has(key)) continue;
    seen.add(key);
    nextActions.push(`${row.nextAction} — ${row.title}${row.patternId ? ` (${row.patternId})` : ''}`);
    if (nextActions.length >= 20) break;
  }

  // Genre 10 aggregate (relationship-dynamic rows only, deduped by title —
  // these refs never repeat across genres).
  const dynamicRows = rows.filter((row) => row.kind === 'relationship-dynamic');
  const relationshipDynamics: RelationshipDynamicsBoardView = {
    total: dynamicRows.length,
    importedNeedsReview: dynamicRows.filter((row) => row.dynamicDisposition === 'imported-needs-review').length,
    approvedUnpublished: dynamicRows.filter((row) => row.dynamicDisposition === 'approved-unpublished').length,
    published: dynamicRows.filter((row) => row.dynamicDisposition === 'published').length,
    crossoverOnly: dynamicRows.filter((row) => row.dynamicDisposition === 'crossover-only').length,
    safetyClassPending: dynamicRows.filter((row) => row.dynamicDisposition === 'safety-class-await-rewrite').length,
    safetyConstructImplemented: dynamicRows.filter((row) => row.dynamicDisposition === 'safety-construct-implemented').length,
    awaitPackage: dynamicRows.filter((row) => row.dynamicDisposition === 'active-loop-await-package').length,
  };

  return { rows, genres, queue, counts, relationshipDynamics, nextActions };
}
