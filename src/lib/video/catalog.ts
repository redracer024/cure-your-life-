// Shared video catalog — state, import planning, and the availability ladder.
//
// One rule orders everything here: **each step is its own fact**. A prompt is
// not a task; a task is not a result; a result is not a file; a file is not a
// reviewed take; a reviewed take is not a selection; a selection is not a
// publication. Every query below answers from those facts separately, which is
// why a sketch with a completed task and no downloaded file can never be played,
// and why selecting a take changes nothing public.
//
// Imports are a *plan* first and an *apply* second. The plan is pure: it reads
// the two evidence sources, says what it would create and what it could not
// resolve, and writes nothing. Applying the same plan twice is a no-op, because
// ids are derived from the evidence (batch + submission number, collection +
// sketch code, submission for the take) instead of generated.

import { createHash } from 'node:crypto';
import {
  isModelledSeries,
  parseBatchState,
  parseCompletedExport,
  parseLeadingSketchReference,
  SERIES_COLLECTIONS,
  type ExportBlock,
  type ExportSketchReference,
  type StateSlot,
} from './importSources';
import { buildPatternIndex, resolvePatternLabel, splitPatternLabels, type PatternIndex } from './patternLabel';
import type {
  ImportRowState,
  ReviewDecision,
  SketchStatus,
  SubmissionState,
  VideoCatalogState,
  VideoImportBatch,
  VideoImportRow,
  VideoLocalFile,
  VideoScan,
  VideoSketch,
  VideoSketchCharacter,
  VideoSketchPattern,
  VideoSubmission,
  VideoTake,
} from './types';

export const CATALOG_SCHEMA_VERSION = 1;
export const EVENTS_SERIES_ID = 'series-events';

const EVENT_SERIES = {
  id: EVENTS_SERIES_ID,
  slug: 'events',
  kind: 'event' as const,
  title: 'Event comedy',
  description: 'Ten-second sketches staged at historical events.',
};

export function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

export function emptyCatalog(): VideoCatalogState {
  return {
    schemaVersion: CATALOG_SCHEMA_VERSION,
    series: [],
    collections: [],
    sketches: [],
    sketchPatterns: [],
    sketchCharacters: [],
    assignmentDecisions: [],
    prompts: [],
    batches: [],
    submissions: [],
    submissionSketches: [],
    takes: [],
    assets: [],
    reviews: [],
    selections: [],
    publications: [],
    importBatches: [],
    importRows: [],
    scans: [],
    localFiles: [],
    roles: [],
  };
}

function cloneCatalog(state: VideoCatalogState): VideoCatalogState {
  return JSON.parse(JSON.stringify(state)) as VideoCatalogState;
}

// ---------------------------------------------------------------------------
// Stable ids — derived from evidence, so a re-import cannot create a twin.
// ---------------------------------------------------------------------------

export const collectionId = (slug: string) => `col-${slug}`;
export const sketchId = (collectionSlug: string, code: string) => `sk-${collectionSlug}-${code.toLowerCase()}`;
export const submissionId = (batchId: string, number: number) => `sub-${batchId}-${number}`;
export const takeId = (subId: string) => `take-${subId}`;
export const promptId = (sketch: string, bodySha: string) => `pr-${sketch}-${bodySha.slice(0, 12)}`;
export const batchIdFor = (label: string) => `batch-${label}`;

// ---------------------------------------------------------------------------
// Labels and titles
// ---------------------------------------------------------------------------

/** `WHITE KNIGHT` → `White Knight`; `SELF-RIGHTEOUS` → `Self-Righteous`. */
export function titleFromLabel(label: string): string {
  return label
    .toLowerCase()
    .split(/(\s+|-)/)
    .map((part) => (/^[a-z]/.test(part) ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join('');
}

// ---------------------------------------------------------------------------
// Import plan
// ---------------------------------------------------------------------------

/**
 * Finds the submission a planned row already describes, if any.
 *
 * An import batch is named after the folder it came from, so scanning the same
 * archive through a differently named folder must not mint a second copy of all
 * 49 submissions. Identity is evidence first — the exact generator task id, or
 * the immutable prompt text hash — and only then the same batch + number.
 */
export function matchExistingSubmission(
  state: VideoCatalogState,
  criteria: { batchId: string; number: number; taskId?: string | null; promptSha256?: string | null },
): VideoSubmission | undefined {
  if (criteria.taskId) {
    const byTask = state.submissions.find((entry) => entry.taskId === criteria.taskId);
    if (byTask) return byTask;
  }
  if (criteria.promptSha256) {
    const byPrompt = state.submissions.find((entry) =>
      state.prompts.some((prompt) => prompt.id === entry.promptRevisionId && prompt.sha256 === criteria.promptSha256),
    );
    if (byPrompt) return byPrompt;
  }
  return state.submissions.find((entry) => entry.batchId === criteria.batchId && entry.number === criteria.number);
}

export interface ImportPlanInput {
  /** Batch label, e.g. `salem-titanic`. Stable for a given archive folder. */
  label: string;
  /** The archive folder's own name, preserved verbatim. */
  sourceName: string;
  exportText: string;
  stateRaw: unknown;
  now?: string;
}

export interface PlannedSketch {
  code: string;
  collectionSlug: string;
  title: string;
  label: string;
  action: 'create' | 'exists';
  patterns: {
    label: string;
    role: 'primary' | 'secondary';
    state: 'confirmed' | 'unresolved' | 'ambiguous';
    patternId: string | null;
    candidates: string[];
    reason: string | null;
  }[];
}

export interface PlannedConflict {
  kind:
    | 'merged-prompt'
    | 'ambiguous-pattern-label'
    | 'unresolved-pattern-label'
    | 'export-state-task-mismatch'
    | 'state-status-not-completed'
    | 'state-only-slot';
  submissionNumber: number;
  message: string;
  sketchCodes: string[];
}

export interface ImportPlan {
  label: string;
  sourceName: string;
  exportSha256: string;
  stateSha256: string;
  batchId: string;
  now: string;
  summary: {
    exportBlocks: number;
    unlabelledBlocks: number;
    stateSlots: number;
    modelledSubmissions: number;
    sketches: number;
    sketchesToCreate: number;
    labelParts: number;
    labelPartsConfirmed: number;
    submissionsToCreate: number;
    alreadyImportedSource: boolean;
    skippedBlocks: number;
  };
  sketches: PlannedSketch[];
  submissions: {
    number: number;
    taskId: string | null;
    url: string | null;
    state: SubmissionState;
    /** Verbatim prompt text for this slot; the only place the full body is kept. */
    promptBody: string;
    promptSha256: string;
    /** `primary` leads the block; `merged-into-prompt` was glued onto it. */
    sketches: { code: string; relation: 'primary' | 'merged-into-prompt' }[];
    conflict: boolean;
    conflictNote: string | null;
  }[];
  conflicts: PlannedConflict[];
  /** Rows kept for the Studio review queue — never dropped, never guessed. */
  rows: {
    locator: string;
    rawText: string;
    state: ImportRowState;
    reason: string | null;
    submissionNumber: number | null;
    sketchCodes: string[];
  }[];
}

function stateFromSlot(slot: StateSlot | undefined): SubmissionState {
  if (!slot) return 'unknown';
  switch (slot.status) {
    case 'completed':
      return 'completed';
    case 'in_progress':
      return 'in_progress';
    case 'pending':
      return 'pending';
    case 'failed':
      return 'failed';
    default:
      return 'unknown';
  }
}

function collectionForSeries(series: string) {
  return isModelledSeries(series) ? SERIES_COLLECTIONS[series] : null;
}

export function buildImportPlan(input: ImportPlanInput, current: VideoCatalogState): ImportPlan {
  const now = input.now ?? new Date().toISOString();
  const exportSha256 = sha256(input.exportText);
  const stateSha256 = sha256(JSON.stringify(input.stateRaw ?? {}));
  const batchId = batchIdFor(input.label);

  const parsed = parseCompletedExport(input.exportText);
  const slots = parseBatchState(input.stateRaw ?? {});
  const slotByNumber = new Map(slots.map((slot) => [slot.submissionNumber, slot]));
  const patterns = buildPatternIndex();

  const alreadyImportedSource = current.importBatches.some(
    (batch) => batch.sourceSha256 === `${exportSha256}:${stateSha256}`,
  );

  const sketchByCode = new Map(current.sketches.map((sketch) => [sketch.code, sketch]));
  const plannedSketches = new Map<string, PlannedSketch>();
  const conflicts: PlannedConflict[] = [];
  const rows: ImportPlan['rows'] = [];
  const submissions: ImportPlan['submissions'] = [];

  let labelParts = 0;
  let labelPartsConfirmed = 0;

  const planSketch = (reference: ExportSketchReference, collectionSlug: string) => {
    const existing = plannedSketches.get(reference.code);
    const parts = splitPatternLabels(reference.label);
    const resolved = parts.map((part, index) => {
      labelParts += 1;
      const result = resolvePatternLabel(part, patterns);
      if (result.state === 'confirmed') labelPartsConfirmed += 1;
      return {
        label: part,
        role: (index === 0 ? 'primary' : 'secondary') as 'primary' | 'secondary',
        state: result.state,
        patternId: result.patternId,
        candidates: result.candidates,
        reason: result.reason,
      };
    });

    if (existing) {
      for (const entry of resolved) {
        if (!existing.patterns.some((pattern) => pattern.label === entry.label)) existing.patterns.push(entry);
      }
    } else {
      plannedSketches.set(reference.code, {
        code: reference.code,
        collectionSlug,
        title: titleFromLabel(parts[0] ?? reference.label),
        label: reference.label,
        action: sketchByCode.has(reference.code) ? 'exists' : 'create',
        patterns: resolved,
      });
    }

    for (const entry of resolved) {
      if (entry.state === 'ambiguous') {
        conflicts.push({
          kind: 'ambiguous-pattern-label',
          submissionNumber: 0,
          message: `"${entry.label}" matches more than one canonical record: ${entry.candidates.join(', ')}`,
          sketchCodes: [reference.code],
        });
      } else if (entry.state === 'unresolved') {
        conflicts.push({
          kind: 'unresolved-pattern-label',
          submissionNumber: 0,
          message: `"${entry.label}" has no canonical pattern record`,
          sketchCodes: [reference.code],
        });
      }
    }
  };

  for (const block of parsed.blocks) {
    const modelled = block.sketches.filter((reference) => collectionForSeries(reference.series) !== null);
    const slot = slotByNumber.get(block.submissionNumber);
    const promptBody = block.body;
    const bodySha = sha256(promptBody);
    const locator = `completed_videos.txt:${block.submissionNumber}`;

    if (modelled.length === 0) {
      rows.push({
        locator,
        rawText: block.rawFirstLine.slice(0, 500),
        state: 'skipped',
        reason: block.sketches.length === 0 ? 'no sketch reference in this block' : 'series is not modelled yet',
        submissionNumber: block.submissionNumber,
        sketchCodes: block.sketches.map((reference) => reference.code),
      });
      continue;
    }

    const merged = modelled.length > 1;
    for (const reference of modelled) {
      planSketch(reference, collectionForSeries(reference.series)!.slug);
    }

    if (merged) {
      conflicts.push({
        kind: 'merged-prompt',
        submissionNumber: block.submissionNumber,
        message: `One prompt and one task carry ${modelled.map((reference) => reference.code).join(' + ')}. Which sketch the render depicts stays unresolved until a human watches it.`,
        sketchCodes: modelled.map((reference) => reference.code),
      });
    }

    const exportTask = block.taskId;
    const stateTask = slot?.taskId ?? null;
    if (exportTask && stateTask && exportTask !== stateTask) {
      conflicts.push({
        kind: 'export-state-task-mismatch',
        submissionNumber: block.submissionNumber,
        message: `Export says ${exportTask}; the state file says ${stateTask}.`,
        sketchCodes: modelled.map((reference) => reference.code),
      });
    }

    const state = stateFromSlot(slot);
    if (slot && slot.status && slot.status !== 'completed') {
      conflicts.push({
        kind: 'state-status-not-completed',
        submissionNumber: block.submissionNumber,
        message: `State file marks this slot "${slot.status}"; a ${slot.status} task is not a playable clip.`,
        sketchCodes: modelled.map((reference) => reference.code),
      });
    }

    const conflictNote = merged
      ? `prompt covers ${modelled.map((reference) => reference.code).join(' + ')}; assignment unresolved`
      : exportTask !== null && stateTask !== null && exportTask !== stateTask
        ? 'export and state file disagree about the task id'
        : null;

    submissions.push({
      number: block.submissionNumber,
      taskId: exportTask ?? stateTask,
      url: block.url,
      state,
      promptBody,
      promptSha256: bodySha,
      sketches: modelled.map((reference) => ({
        code: reference.code,
        relation: (reference.leading ? 'primary' : 'merged-into-prompt') as 'primary' | 'merged-into-prompt',
      })),
      conflict: conflictNote !== null,
      conflictNote,
    });

    rows.push({
      locator,
      rawText: block.rawFirstLine.slice(0, 500),
      state: merged ? 'conflict' : 'matched',
      reason: merged ? 'one prompt covers two sketches; assignment unresolved' : null,
      submissionNumber: block.submissionNumber,
      sketchCodes: modelled.map((reference) => reference.code),
    });
  }

  // State slots inside the modelled series that the export never mentions. A
  // slot is evidence of a prompt and a status, not of a result, so it becomes a
  // submission with no take. If its own text leads with a sketch reference the
  // sketch is created too — never inferred from prose that has no code.
  const exportNumbers = new Set(parsed.blocks.map((block) => block.submissionNumber));
  for (const slot of slots) {
    if (exportNumbers.has(slot.submissionNumber)) continue;
    const reference = parseLeadingSketchReference(slot.prompt);
    if (!reference || !collectionForSeries(reference.series)) continue;

    planSketch(reference, collectionForSeries(reference.series)!.slug);
    conflicts.push({
      kind: 'state-only-slot',
      submissionNumber: slot.submissionNumber,
      message: `The state file has slot #${slot.submissionNumber} (${slot.status ?? 'no status'}) and the export has no result block for it.`,
      sketchCodes: [reference.code],
    });
    rows.push({
      locator: `batch_state.json#${slot.submissionNumber}`,
      rawText: slot.prompt.slice(0, 500),
      state: 'unmatched',
      reason: `state file slot (${slot.status ?? 'no status'}) with no export block`,
      submissionNumber: slot.submissionNumber,
      sketchCodes: [reference.code],
    });

    submissions.push({
      number: slot.submissionNumber,
      taskId: slot.taskId,
      url: null,
      state: stateFromSlot(slot),
      promptBody: slot.prompt,
      promptSha256: sha256(slot.prompt),
      sketches: [{ code: reference.code, relation: 'primary' }],
      conflict: false,
      conflictNote: null,
    });
  }

  const planned = [...plannedSketches.values()].sort(
    (a, b) => a.collectionSlug.localeCompare(b.collectionSlug) || a.code.localeCompare(b.code, undefined, { numeric: true }),
  );

  return {
    label: input.label,
    sourceName: input.sourceName,
    exportSha256,
    stateSha256,
    batchId,
    now,
    summary: {
      exportBlocks: parsed.blocks.length,
      unlabelledBlocks: parsed.unlabelledBlocks,
      stateSlots: slots.length,
      modelledSubmissions: submissions.length,
      sketches: planned.length,
      sketchesToCreate: planned.filter((sketch) => sketch.action === 'create').length,
      labelParts,
      labelPartsConfirmed,
      submissionsToCreate: submissions.filter(
        (submission) =>
          !matchExistingSubmission(current, {
            batchId,
            number: submission.number,
            taskId: submission.taskId,
            promptSha256: submission.promptSha256,
          }),
      ).length,
      alreadyImportedSource,
      skippedBlocks: rows.filter((row) => row.state === 'skipped').length,
    },
    sketches: planned,
    submissions,
    conflicts,
    rows,
  };
}

export interface ImportApplyResult {
  plan: ImportPlan;
  /** True when this exact source pair was already imported; nothing was written. */
  reused: boolean;
  created: Record<string, number>;
  updated: Record<string, number>;
}

const emptyCounts = () => ({ sketches: 0, submissions: 0, takes: 0, prompts: 0, patterns: 0, rows: 0 });

/**
 * Applies a plan to a copy of the catalog. The input state is never mutated.
 * Re-applying the same source is a no-op (same source hash → reused).
 */
export function applyImportPlan(
  current: VideoCatalogState,
  plan: ImportPlan,
  actorId: string,
): { state: VideoCatalogState; result: ImportApplyResult } {
  if (plan.summary.alreadyImportedSource) {
    return {
      state: current,
      result: { plan, reused: true, created: {}, updated: {} },
    };
  }

  const next = cloneCatalog(current);
  const created = emptyCounts();
  const updated = emptyCounts();

  const ensureSeries = () => {
    if (!next.series.some((series) => series.id === EVENT_SERIES.id)) next.series.push({ ...EVENT_SERIES });
  };
  ensureSeries();

  if (!next.batches.some((batch) => batch.id === plan.batchId)) {
    next.batches.push({
      id: plan.batchId,
      label: plan.label,
      sourceName: plan.sourceName,
      notes: `export sha ${plan.exportSha256.slice(0, 12)} · state sha ${plan.stateSha256.slice(0, 12)}`,
    });
  }

  // Collections exist for every planned sketch's series, always as drafts.
  const collectionSlugs = new Set(plan.sketches.map((sketch) => sketch.collectionSlug));
  for (const slug of collectionSlugs) {
    if (next.collections.some((collection) => collection.slug === slug)) continue;
    const meta = Object.values(SERIES_COLLECTIONS).find((entry) => entry.slug === slug);
    next.collections.push({
      id: collectionId(slug),
      seriesId: EVENT_SERIES.id,
      slug,
      title: meta?.title ?? titleFromLabel(slug.replace(/-/g, ' ')),
      subtitle: meta?.subtitle ?? null,
      description: null,
      eventYear: meta?.eventYear ?? null,
      state: 'draft',
      publishedAt: null,
      publishedBy: null,
    });
  }

  // Sketches, their pattern labels and their prompt revisions.
  for (const planned of plan.sketches) {
    const id = sketchId(planned.collectionSlug, planned.code);
    const collection = next.collections.find((entry) => entry.slug === planned.collectionSlug)!;
    const existing = next.sketches.find((sketch) => sketch.id === id);
    let sketch: VideoSketch;

    if (!existing) {
      sketch = {
        id,
        collectionId: collection.id,
        code: planned.code,
        title: planned.title,
        premise: null,
        explanation: null,
        orderIndex: Number(planned.code.split('-')[1] ?? 0),
        status: 'needs-review',
        needsReviewNote: null,
        createdAt: plan.now,
        updatedAt: plan.now,
      };
      next.sketches.push(sketch);
      created.sketches += 1;
    } else {
      sketch = existing;
    }

    for (const pattern of planned.patterns) {
      const key = (entry: VideoSketchPattern) => entry.sketchId === id && entry.label === pattern.label;
      const row: VideoSketchPattern = {
        sketchId: id,
        patternId: pattern.patternId,
        label: pattern.label,
        role: pattern.role,
        matchState: pattern.state,
        matchedVia: 'prompt-label',
        candidates: pattern.candidates,
      };
      const existingRow = next.sketchPatterns.find(key);
      if (!existingRow) {
        next.sketchPatterns.push(row);
        created.patterns += 1;
      } else if (existingRow.matchState === 'confirmed' && pattern.state !== 'confirmed') {
        // A human confirmed it; an import never downgrades a confirmed link.
        continue;
      } else if (existingRow.patternId !== row.patternId || existingRow.matchState !== row.matchState) {
        Object.assign(existingRow, row);
        updated.patterns += 1;
      }
    }
  }

  // Submissions, prompt revisions, takes and their sketch links.
  for (const planned of plan.submissions) {
    const matched = matchExistingSubmission(next, {
      batchId: plan.batchId,
      number: planned.number,
      taskId: planned.taskId,
      promptSha256: planned.promptSha256,
    });
    const subId = matched?.id ?? submissionId(plan.batchId, planned.number);
    let submission = matched ?? null;
    if (!submission) {
      submission = {
        id: subId,
        batchId: plan.batchId,
        number: planned.number,
        taskId: planned.taskId,
        state: planned.state,
        sourceUrl: planned.url,
        promptRevisionId: null,
      };
      next.submissions.push(submission);
      created.submissions += 1;
    } else {
      if (submission.taskId !== planned.taskId) {
        submission.taskId = planned.taskId;
        updated.submissions += 1;
      }
      if (submission.state !== planned.state) {
        submission.state = planned.state;
        updated.submissions += 1;
      }
      if (submission.sourceUrl !== planned.url) {
        submission.sourceUrl = planned.url;
        updated.submissions += 1;
      }
    }

    // One prompt revision per (sketch, exact text). Immutable: re-importing the
    // same bytes finds the same row; an edited prompt would add a new revision.
    for (const link of planned.sketches) {
      const sketchRowId = sketchId(
        plan.sketches.find((entry) => entry.code === link.code)?.collectionSlug ?? 'salem-witch-trials',
        link.code,
      );
      const promptRowId = promptId(sketchRowId, planned.promptSha256);
      if (!next.prompts.some((prompt) => prompt.id === promptRowId)) {
        next.prompts.push({
          id: promptRowId,
          sketchId: sketchRowId,
          body: planned.promptBody,
          sha256: planned.promptSha256,
          source: 'completed-export',
          createdAt: plan.now,
        });
        created.prompts += 1;
      }
      if (link.relation === 'primary' && !submission.promptRevisionId) submission.promptRevisionId = promptRowId;

      const existingLink = next.submissionSketches.find(
        (entry) => entry.submissionId === subId && entry.sketchId === sketchRowId,
      );
      const assignmentState = planned.conflict ? 'unresolved' : 'confirmed';
      if (!existingLink) {
        next.submissionSketches.push({
          submissionId: subId,
          sketchId: sketchRowId,
          relation: link.relation,
          assignmentState,
          note: planned.conflictNote,
        });
      } else if (planned.conflict) {
        // An import never re-confirms an assignment a human has not resolved,
        // and never silently confirms one the evidence does not settle.
        existingLink.assignmentState = 'unresolved';
        existingLink.note = planned.conflictNote;
      }

      const sketchRow = next.sketches.find((entry) => entry.id === sketchRowId);
      if (sketchRow && planned.conflict && !sketchRow.needsReviewNote) {
        sketchRow.needsReviewNote = planned.conflictNote;
      }
    }

    // A take exists only when a result exists. A task id with no result URL is
    // a submission, not a clip: `in_progress` and `pending` can never be played.
    if (planned.url) {
      const takeRowId = takeId(subId);
      const existingTake = next.takes.find((entry) => entry.id === takeRowId);
      if (!existingTake) {
        next.takes.push({
          id: takeRowId,
          submissionId: subId,
          taskId: planned.taskId ?? takeRowId,
          provider: null,
          model: null,
          width: null,
          height: null,
          durationSeconds: null,
          orientation: null,
          state: 'generated',
          sourceUrl: planned.url,
          createdAt: plan.now,
        });
        created.takes += 1;
      } else if (existingTake.sourceUrl !== planned.url) {
        existingTake.sourceUrl = planned.url;
        updated.takes += 1;
      }
    }
  }

  return finalize(next, plan, actorId, created, updated);
}

function finalize(
  next: VideoCatalogState,
  plan: ImportPlan,
  actorId: string,
  created: Record<string, number>,
  updated: Record<string, number>,
): { state: VideoCatalogState; result: ImportApplyResult } {
  const importBatch: VideoImportBatch = {
    id: `imp-${plan.batchId}-${plan.exportSha256.slice(0, 8)}`,
    sourceKind: 'combined',
    sourceName: plan.sourceName,
    sourceSha256: `${plan.exportSha256}:${plan.stateSha256}`,
    importedAt: plan.now,
    importedBy: actorId,
    rowsTotal: plan.rows.length,
    rowsMatched: plan.rows.filter((row) => row.state === 'matched').length,
    rowsUnresolved: plan.rows.filter((row) => row.state === 'conflict' || row.state === 'unmatched' || row.state === 'ambiguous').length,
    rowsSkipped: plan.rows.filter((row) => row.state === 'skipped').length,
  };
  next.importBatches.push(importBatch);

  for (const row of plan.rows) {
    const importRow: VideoImportRow = {
      id: `row-${importBatch.id}-${row.locator.replace(/[^a-z0-9]+/gi, '-')}`,
      batchId: importBatch.id,
      locator: row.locator,
      rawText: row.rawText,
      state: row.state,
      reason: row.reason,
      submissionId: row.submissionNumber === null ? null : submissionId(plan.batchId, row.submissionNumber),
      sketchCodes: row.sketchCodes,
    };
    next.importRows.push(importRow);
    created.rows += 1;
  }

  return {
    state: next,
    result: { plan, reused: false, created, updated },
  };
}

// ---------------------------------------------------------------------------
// Folder scans: downloaded files as their own evidence
// ---------------------------------------------------------------------------

/** What a filesystem walk found. Paths are relative to the chosen root. */
export interface FolderScanFile {
  relPath: string;
  name: string;
  bytes: number;
  sha256: string | null;
  modifiedAt: string;
  /** Ten-second generator task id embedded in the filename, when present. */
  taskId: string | null;
  /** `batch4__prompt-125__…` → 125; `prompt-9__…` → 9. */
  promptNumber: number | null;
  batchNumber: number | null;
  /** The slug token in the name, without its `-bNN-vNN` suffix. */
  slugToken: string | null;
}

export interface FolderScanInput {
  dir: string;
  label: string;
  sourceName: string;
  stateFile: string | null;
  exportFile: string | null;
  stateRaw: unknown | null;
  exportText: string;
  /** Unreadable inputs, kept visible instead of silently treated as empty. */
  problems: string[];
}

export interface FolderScan {
  root: string;
  rootName: string;
  depth: number;
  scannedAt: string;
  dirsVisited: number;
  truncated: boolean;
  inputs: FolderScanInput[];
  files: FolderScanFile[];
}

export interface PlannedLocalFile extends FolderScanFile {
  id: string;
  matchState: VideoLocalFile['matchState'];
  note: string | null;
  submissionId: string | null;
  sketchCodes: string[];
  duplicateOf: string | null;
}

export interface FolderPlan {
  scan: FolderScan;
  inputs: { input: FolderScanInput; plan: ImportPlan }[];
  files: PlannedLocalFile[];
  summary: {
    inputs: number;
    modelledInputs: number;
    newSketches: number;
    newSubmissions: number;
    conflicts: number;
    files: number;
    filesHashed: number;
    taskIdMatches: number;
    filenameProposals: number;
    unmatchedFiles: number;
    unmodelledFiles: number;
    duplicateFiles: number;
    skippedBlocks: number;
    alreadyImportedInputs: number;
    truncated: boolean;
  };
}

/** Stable per-file id: same bytes at the same relative path is the same row. */
export function localFileId(file: { relPath: string; sha256: string | null; bytes: number }): string {
  return `lf-${sha256(`${file.relPath}:${file.sha256 ?? `size-${file.bytes}`}`).slice(0, 16)}`;
}

/** A batch label that keeps two same-named folders apart. */
export function scanInputLabel(dir: string, root: string): string {
  const relative = dir === root ? 'root' : relativePath(dir, root);
  const slug = relative
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'root';
  return `${slug}-${sha256(`${root}:${dir}`).slice(0, 8)}`;
}

function relativePath(dir: string, root: string): string {
  if (dir === root) return '';
  return dir.startsWith(`${root}/`) ? dir.slice(root.length + 1) : dir;
}

function promptForSlot(input: FolderScanInput, number: number): string | null {
  const slots = parseBatchState(input.stateRaw ?? {});
  return slots.find((slot) => slot.submissionNumber === number)?.prompt ?? null;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * Pure: pairs a scan with the catalog and the import plans it would produce.
 * Filenames never create a sketch and a hash never assigns one — a file is
 * matched only by an exact task id, or by a prompt number corroborated by the
 * prompt text naming the same slug, and even then the match stays a proposal.
 */
export function buildFolderPlan(scan: FolderScan, current: VideoCatalogState): FolderPlan {
  const inputs = scan.inputs.map((input) => ({
    input,
    plan: buildImportPlan(
      {
        label: input.label,
        sourceName: input.sourceName,
        exportText: input.exportText,
        stateRaw: input.stateRaw ?? {},
        now: scan.scannedAt,
      },
      current,
    ),
  }));

  const byTask = new Map<string, { plan: ImportPlan; number: number; codes: string[] }>();
  for (const { plan } of inputs) {
    for (const submission of plan.submissions) {
      if (submission.taskId) byTask.set(submission.taskId, { plan, number: submission.number, codes: submission.sketches.map((link) => link.code) });
    }
  }

  const files: PlannedLocalFile[] = [];

  for (const file of scan.files) {
    const id = localFileId(file);
    let matchState: VideoLocalFile['matchState'] = 'unmatched';
    let note: string | null = null;
    let submissionIdValue: string | null = null;
    let sketchCodes: string[] = [];

    if (file.taskId && byTask.has(file.taskId)) {
      const hit = byTask.get(file.taskId)!;
      matchState = 'task-id';
      submissionIdValue =
        matchExistingSubmission(current, { batchId: hit.plan.batchId, number: hit.number, taskId: file.taskId })?.id ??
        submissionId(hit.plan.batchId, hit.number);
      sketchCodes = hit.codes;
      note = `filename carries task ${file.taskId}, which is submission #${hit.number} in this catalog`;
    } else if (file.promptNumber !== null) {
      // The nearest scanned input whose folder contains the file. A generator's
      // `batch4__prompt-N` number is namespaced by the folder it sits under, so
      // the same number in another folder is a different prompt.
      const enclosing = inputs
        .filter(({ input }) => input.dir === scan.root || file.relPath.startsWith(`${relativePath(input.dir, scan.root)}/`))
        .sort((a, b) => b.input.dir.length - a.input.dir.length)
        .find(({ plan }) => plan.submissions.some((submission) => submission.number === file.promptNumber));
      if (!enclosing) {
        note = `prompt #${file.promptNumber} in the filename does not match any submission in an enclosing batch`;
      } else {
        const submission = enclosing.plan.submissions.find((entry) => entry.number === file.promptNumber)!;
        const prompt = promptForSlot(enclosing.input, file.promptNumber);
        const corroborated =
          file.slugToken !== null && prompt !== null && normalizeToken(prompt).includes(normalizeToken(file.slugToken));
        if (submission.sketches.length === 0) {
          matchState = 'unmodelled';
          note = `prompt #${submission.number} belongs to a series this catalog does not model yet; the file is kept, not attached`;
        } else if (corroborated) {
          matchState = 'filename-proposed';
          submissionIdValue =
            matchExistingSubmission(current, {
              batchId: enclosing.plan.batchId,
              number: submission.number,
              promptSha256: prompt === null ? null : sha256(prompt),
            })?.id ?? submissionId(enclosing.plan.batchId, submission.number);
          sketchCodes = submission.sketches.map((link) => link.code);
          note = `filename names prompt #${submission.number} and that prompt's text names ${file.slugToken}; confirm by watching it`;
        } else {
          note = `filename names prompt #${submission.number}, but its text does not name ${file.slugToken ?? 'this sketch'}`;
        }
      }
    } else if (file.taskId) {
      note = `task ${file.taskId} is not one of the tasks in this folder's evidence`;
    } else {
      note = 'no task id or structured prompt number in the filename';
    }

    files.push({ ...file, id, matchState, note, submissionId: submissionIdValue, sketchCodes, duplicateOf: null });
  }

  // Identical bytes are one object with several paths. The representative is
  // the most meaningful copy — a task-id match beats a filename proposal, which
  // beats an ad-hoc name — so the duplicate note always points at the best
  // evidence rather than at whichever file the walk happened to see first.
  const rank = (file: PlannedLocalFile) =>
    file.matchState === 'task-id' ? 0 : file.matchState === 'filename-proposed' ? 1 : 2;
  const groups = new Map<string, PlannedLocalFile[]>();
  for (const file of files) {
    if (!file.sha256) continue;
    const group = groups.get(file.sha256) ?? [];
    group.push(file);
    groups.set(file.sha256, group);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const [original, ...copies] = [...group].sort((a, b) => rank(a) - rank(b) || a.relPath.localeCompare(b.relPath));
    for (const copy of copies) {
      copy.duplicateOf = original.id;
      copy.note = `identical bytes to ${original.relPath}; one registration is enough`;
    }
  }

  return {
    scan,
    inputs,
    files,
    summary: {
      inputs: inputs.length,
      modelledInputs: inputs.filter(({ plan }) => plan.submissions.length > 0).length,
      newSketches: inputs.reduce((total, { plan }) => total + plan.summary.sketchesToCreate, 0),
      newSubmissions: inputs.reduce((total, { plan }) => total + plan.summary.submissionsToCreate, 0),
      conflicts: inputs.reduce((total, { plan }) => total + plan.conflicts.length, 0),
      files: files.length,
      filesHashed: scan.files.filter((file) => file.sha256 !== null).length,
      taskIdMatches: files.filter((file) => file.matchState === 'task-id').length,
      filenameProposals: files.filter((file) => file.matchState === 'filename-proposed').length,
      unmatchedFiles: files.filter((file) => file.matchState === 'unmatched').length,
      unmodelledFiles: files.filter((file) => file.matchState === 'unmodelled').length,
      duplicateFiles: files.filter((file) => file.duplicateOf !== null).length,
      skippedBlocks: inputs.reduce((total, { plan }) => total + plan.summary.skippedBlocks, 0),
      alreadyImportedInputs: inputs.filter(({ plan }) => plan.summary.alreadyImportedSource).length,
      truncated: scan.truncated,
    },
  };
}

export interface FolderApplyResult {
  plan: FolderPlan;
  scan: VideoScan;
  created: Record<string, number>;
  updated: Record<string, number>;
  reusedInputs: number;
  newFiles: number;
  seenFiles: number;
}

/** Applies the import plans, then records the file inventory. Never moves bytes. */
export function applyFolderPlan(
  current: VideoCatalogState,
  folderPlan: FolderPlan,
  actorId: string,
): { state: VideoCatalogState; result: FolderApplyResult } {
  let next = cloneCatalog(current);
  const created = emptyCounts();
  const updated = emptyCounts();
  let reusedInputs = 0;

  for (const { plan } of folderPlan.inputs) {
    const applied = applyImportPlan(next, plan, actorId);
    next = applied.state;
    if (applied.result.reused) reusedInputs += 1;
    for (const key of Object.keys(created) as (keyof typeof created)[]) {
      created[key] += applied.result.created[key] ?? 0;
      updated[key] += applied.result.updated[key] ?? 0;
    }
  }

  const scanId = `scan-${sha256(`${folderPlan.scan.root}:${folderPlan.scan.scannedAt}`).slice(0, 16)}`;
  const scan: VideoScan = {
    id: scanId,
    root: folderPlan.scan.root,
    rootName: folderPlan.scan.rootName,
    depth: folderPlan.scan.depth,
    scannedAt: folderPlan.scan.scannedAt,
    scannedBy: actorId,
    dirsVisited: folderPlan.scan.dirsVisited,
    filesTotal: folderPlan.files.length,
    filesHashed: folderPlan.summary.filesHashed,
    truncated: folderPlan.scan.truncated,
    inputs: folderPlan.scan.inputs.map((input) => ({ dir: relativePath(input.dir, folderPlan.scan.root), stateFile: input.stateFile, exportFile: input.exportFile })),
  };

  next.scans ??= [];
  next.localFiles ??= [];
  next.scans.push(scan);
  if (next.scans.length > 40) next.scans = next.scans.slice(-40);

  let newFiles = 0;
  let seenFiles = 0;
  for (const file of folderPlan.files) {
    const existing = next.localFiles.find((entry) => entry.id === file.id);
    if (existing) {
      seenFiles += 1;
      existing.lastSeenAt = folderPlan.scan.scannedAt;
      existing.scanId = scanId;
      existing.matchState = file.matchState;
      existing.note = file.note;
      existing.submissionId = file.submissionId;
      existing.sketchCodes = file.sketchCodes;
      existing.duplicateOf = file.duplicateOf;
    } else {
      newFiles += 1;
      next.localFiles.push({
        id: file.id,
        scanId,
        relPath: file.relPath,
        name: file.name,
        bytes: file.bytes,
        sha256: file.sha256,
        modifiedAt: file.modifiedAt,
        matchState: file.matchState,
        note: file.note,
        submissionId: file.submissionId,
        sketchCodes: file.sketchCodes,
        duplicateOf: file.duplicateOf,
        assetId: null,
        firstSeenAt: folderPlan.scan.scannedAt,
        lastSeenAt: folderPlan.scan.scannedAt,
      });
    }
  }

  return {
    state: next,
    result: { plan: folderPlan, scan, created, updated, reusedInputs, newFiles, seenFiles },
  };
}

// ---------------------------------------------------------------------------
// Reads: the availability ladder
// ---------------------------------------------------------------------------

export type Availability =
  | 'playable'
  | 'no-take'
  | 'take-without-file'
  | 'selected-missing-asset'
  | 'unreviewed'
  | 'not-selected';

export interface TakeView {
  id: string;
  taskId: string;
  state: VideoTake['state'];
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  orientation: VideoTake['orientation'];
  sourceUrl: string | null;
  asset: {
    id: string;
    url: string;
    storage: string;
    bytes: number | null;
    sha256: string | null;
    verified: boolean;
  } | null;
  /** True only for a hosted object (`r2`); a dev fixture is local-only. */
  hosted: boolean;
  /** A file found by a folder scan for this take's submission, not yet registered. */
  localFile: { id: string; name: string; relPath: string; bytes: number; sha256: string | null } | null;
  review: ReviewDecision;
  selected: boolean;
}

export interface SketchView {
  id: string;
  code: string;
  title: string;
  collectionSlug: string;
  status: SketchStatus;
  needsReviewNote: string | null;
  explanation: string | null;
  patterns: { label: string; patternId: string | null; state: string; candidates: string[]; role: string }[];
  characters: VideoSketchCharacter[];
  takes: TakeView[];
  selectedTakeId: string | null;
  review: ReviewDecision;
  publication: 'draft' | 'published' | 'unpublished';
  availability: Availability;
  /** Which sketch the submission's render is believed to depict is resolved. */
  assignmentResolved: boolean;
  assignmentNote: string | null;
  canSelect: boolean;
  canPublish: boolean;
  publishBlockers: string[];
  submissionNumbers: number[];
}

function latestReview(state: VideoCatalogState, sketchIdValue: string, take: string | null): VideoReviewLike {
  const rows = state.reviews.filter((review) => review.sketchId === sketchIdValue && review.takeId === take);
  const last = rows[rows.length - 1];
  return (last?.decision ?? 'unreviewed') as VideoReviewLike;
}

type VideoReviewLike = ReviewDecision;

export function takesForSketch(state: VideoCatalogState, sketch: VideoSketch): VideoTake[] {
  // A render that was reviewed and assigned to a sibling sketch is not this
  // sketch's take, even though the submission is still linked to both.
  const links = state.submissionSketches.filter(
    (link) => link.sketchId === sketch.id && link.assignmentState !== 'not-depicted',
  );
  const submissions = links
    .map((link) => state.submissions.find((submission) => submission.id === link.submissionId))
    .filter((submission): submission is NonNullable<typeof submission> => Boolean(submission));
  return state.takes.filter((take) => submissions.some((submission) => submission.id === take.submissionId));
}

export function currentSelection(state: VideoCatalogState, sketchIdValue: string) {
  return state.selections.find((selection) => selection.sketchId === sketchIdValue && selection.current) ?? null;
}

export function publicationState(state: VideoCatalogState, subjectType: 'sketch' | 'collection', subjectId: string) {
  const rows = state.publications.filter((row) => row.subjectType === subjectType && row.subjectId === subjectId);
  return rows.length > 0 ? rows[rows.length - 1].state : 'draft';
}

export function sketchView(state: VideoCatalogState, sketch: VideoSketch): SketchView {
  const collection = state.collections.find((entry) => entry.id === sketch.collectionId);
  const takes = takesForSketch(state, sketch);
  const selection = currentSelection(state, sketch.id);
  const links = state.submissionSketches.filter((link) => link.sketchId === sketch.id);
  // Resolved means every link has been decided — one sketch is confirmed as the
  // depicted one, and any sibling is explicitly `not-depicted`. A link that is
  // still `unresolved` keeps the whole sketch out of selection.
  // `not-depicted` is a decision, not an open question: the render was reviewed
  // and belongs to a sibling sketch. Only `unresolved` keeps the gate closed.
  const assignmentResolved = links.length > 0 && links.every((link) => link.assignmentState !== 'unresolved');
  const assignmentNote =
    links.find((link) => link.assignmentState === 'unresolved')?.note ??
    links.find((link) => link.assignmentState === 'not-depicted')?.note ??
    null;

  const takeViews: TakeView[] = takes.map((take) => {
    const asset = state.assets.find((entry) => entry.takeId === take.id && entry.kind === 'original') ?? null;
    const local = (state.localFiles ?? []).find(
      (file) => file.submissionId === take.submissionId && !file.duplicateOf,
    );
    return {
      id: take.id,
      taskId: take.taskId,
      state: take.state,
      width: take.width,
      height: take.height,
      durationSeconds: take.durationSeconds,
      orientation: take.orientation,
      sourceUrl: take.sourceUrl,
      asset: asset
        ? {
            id: asset.id,
            url: asset.url,
            storage: asset.storage,
            bytes: asset.bytes,
            sha256: asset.sha256,
            // A digest is only "verified" when this server measured it. A HEAD
            // request never reads the bytes it is vouching for.
            verified: asset.hashSource === 'measured',
          }
        : null,
      hosted: asset?.storage === 'r2',
      localFile: local
        ? { id: local.id, name: local.name, relPath: local.relPath, bytes: local.bytes, sha256: local.sha256 }
        : null,
      review: latestReview(state, sketch.id, take.id),
      selected: selection?.takeId === take.id,
    };
  });

  const selectedTake = takeViews.find((take) => take.selected) ?? null;
  let availability: Availability;
  if (takeViews.length === 0) availability = 'no-take';
  else if (!selectedTake) availability = takeViews.some((take) => take.asset || take.localFile) ? 'not-selected' : 'take-without-file';
  else if (!selectedTake.asset) availability = 'selected-missing-asset';
  else if (selectedTake.review !== 'approved') availability = 'unreviewed';
  else availability = 'playable';

  const publishBlockers: string[] = [];
  if (!assignmentResolved) publishBlockers.push('the render’s sketch assignment is unresolved');
  if (!selectedTake) publishBlockers.push('no take has been selected');
  else {
    if (!selectedTake.asset) publishBlockers.push('the selected take has no registered file');
    if (selectedTake.review !== 'approved') publishBlockers.push('the selected take is not approved');
  }
  if (!sketch.explanation || sketch.explanation.trim().length === 0) publishBlockers.push('no public explanation has been written');

  return {
    id: sketch.id,
    code: sketch.code,
    title: sketch.title,
    collectionSlug: collection?.slug ?? '',
    status: sketch.status,
    needsReviewNote: sketch.needsReviewNote,
    explanation: sketch.explanation,
    patterns: state.sketchPatterns
      .filter((pattern) => pattern.sketchId === sketch.id)
      .map((pattern) => ({
        label: pattern.label,
        patternId: pattern.patternId,
        state: pattern.matchState,
        candidates: pattern.candidates,
        role: pattern.role,
      })),
    characters: state.sketchCharacters.filter((character) => character.sketchId === sketch.id),
    takes: takeViews,
    selectedTakeId: selectedTake?.id ?? null,
    review: latestReview(state, sketch.id, selection?.takeId ?? null),
    publication: publicationState(state, 'sketch', sketch.id),
    availability,
    assignmentResolved,
    assignmentNote,
    canSelect: assignmentResolved,
    canPublish: publishBlockers.length === 0,
    publishBlockers,
    submissionNumbers: links
      .map((link) => state.submissions.find((submission) => submission.id === link.submissionId)?.number ?? null)
      .filter((value): value is number => value !== null),
  };
}

// ---------------------------------------------------------------------------
// Mutations that the Studio performs — each one appends, never overwrites.
// ---------------------------------------------------------------------------

export type CatalogMutation =
  | { kind: 'review'; sketchId: string; takeId: string | null; decision: ReviewDecision; note: string | null; actorId: string; now: string }
  | { kind: 'select'; sketchId: string; takeId: string; reason: string | null; actorId: string; now: string }
  | { kind: 'publish'; subjectType: 'sketch' | 'collection'; subjectId: string; state: 'published' | 'unpublished'; actorId: string; now: string }
  | {
      kind: 'correct';
      sketchId: string;
      title?: string;
      premise?: string | null;
      explanation?: string | null;
      orderIndex?: number;
      status?: SketchStatus;
      needsReviewNote?: string | null;
      actorId: string;
      now: string;
    }
  | { kind: 'pattern'; sketchId: string; label: string; patternId: string | null; actorId: string; now: string }
  | {
      kind: 'character';
      sketchId: string;
      characterId: string | null;
      label: string;
      role: VideoSketchCharacter['role'];
      depictedBehavior: string | null;
      mascotState: VideoSketchCharacter['mascotState'];
      note: string | null;
      actorId: string;
      now: string;
    }
  | { kind: 'confirm-character'; characterRowId: string; actorId: string; now: string }
  /**
   * A human watched the render and named the one sketch it depicts. The other
   * sketches linked to the same submission become `not-depicted` — explicitly,
   * never by deleting the link, so the evidence trail survives.
   */
  | {
      kind: 'assign';
      submissionId: string;
      depictsSketchId: string;
      note: string | null;
      actorId: string;
      now: string;
    }
  | { kind: 'register-asset'; takeId: string; actorId: string; now: string; asset: Omit<VideoAssetRecord, 'registeredBy' | 'registeredAt'> };

export interface VideoAssetRecord {
  id: string;
  takeId: string;
  kind: 'original' | 'poster' | 'caption';
  storage: 'r2' | 'local-fixture';
  key: string;
  url: string;
  sha256: string | null;
  /** `measured` = this server hashed the file; `supplied` = operator's claim. */
  hashSource: 'measured' | 'supplied' | null;
  bytes: number | null;
  mime: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  verifiedAt: string | null;
  registeredBy: string | null;
  registeredAt: string;
}

export class CatalogError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function applyMutation(state: VideoCatalogState, mutation: CatalogMutation): VideoCatalogState {
  const next = cloneCatalog(state);
  const sketch = 'sketchId' in mutation ? next.sketches.find((entry) => entry.id === mutation.sketchId) : undefined;

  switch (mutation.kind) {
    case 'review': {
      if (!sketch) throw new CatalogError('unknown sketch', 404);
      next.reviews.push({
        id: `rev-${next.reviews.length + 1}-${sketch.id}`,
        sketchId: sketch.id,
        takeId: mutation.takeId,
        decision: mutation.decision,
        note: mutation.note,
        reviewerId: mutation.actorId,
        createdAt: mutation.now,
      });
      return next;
    }
    case 'select': {
      if (!sketch) throw new CatalogError('unknown sketch', 404);
      const view = sketchView(next, sketch);
      if (!view.assignmentResolved) {
        throw new CatalogError('this submission’s sketch assignment is unresolved; review the render first', 409);
      }
      if (!next.takes.some((take) => take.id === mutation.takeId)) throw new CatalogError('unknown take', 404);
      for (const selection of next.selections) {
        if (selection.sketchId === sketch.id) selection.current = false;
      }
      const existing = next.selections.find((selection) => selection.sketchId === sketch.id && selection.takeId === mutation.takeId);
      if (existing) {
        existing.current = true;
        existing.selectedBy = mutation.actorId;
        existing.selectedAt = mutation.now;
        existing.reason = mutation.reason;
      } else {
        next.selections.push({
          id: `sel-${sketch.id}-${next.selections.length + 1}`,
          sketchId: sketch.id,
          takeId: mutation.takeId,
          current: true,
          selectedBy: mutation.actorId,
          selectedAt: mutation.now,
          reason: mutation.reason,
        });
      }
      return next;
    }
    case 'publish': {
      if (mutation.state === 'published') {
        if (mutation.subjectType === 'sketch') {
          const subject = next.sketches.find((entry) => entry.id === mutation.subjectId);
          if (!subject) throw new CatalogError('unknown sketch', 404);
          const view = sketchView(next, subject);
          if (!view.canPublish) throw new CatalogError(`cannot publish: ${view.publishBlockers.join('; ')}`, 409);
        } else {
          const collection = next.collections.find((entry) => entry.id === mutation.subjectId);
          if (!collection) throw new CatalogError('unknown collection', 404);
        }
      }
      next.publications.push({
        id: `pub-${mutation.subjectType}-${mutation.subjectId}-${next.publications.length + 1}`,
        subjectType: mutation.subjectType,
        subjectId: mutation.subjectId,
        state: mutation.state,
        actorId: mutation.actorId,
        at: mutation.now,
      });
      return next;
    }
    case 'correct': {
      if (!sketch) throw new CatalogError('unknown sketch', 404);
      if (mutation.title !== undefined) sketch.title = mutation.title;
      if (mutation.premise !== undefined) sketch.premise = mutation.premise;
      if (mutation.explanation !== undefined) sketch.explanation = mutation.explanation;
      if (mutation.orderIndex !== undefined) sketch.orderIndex = mutation.orderIndex;
      if (mutation.status !== undefined) sketch.status = mutation.status;
      if (mutation.needsReviewNote !== undefined) sketch.needsReviewNote = mutation.needsReviewNote;
      sketch.updatedAt = mutation.now;
      return next;
    }
    case 'pattern': {
      if (!sketch) throw new CatalogError('unknown sketch', 404);
      const existing = next.sketchPatterns.find((entry) => entry.sketchId === sketch.id && entry.label === mutation.label);
      if (existing) {
        existing.patternId = mutation.patternId;
        existing.matchState = mutation.patternId ? 'confirmed' : 'unresolved';
        existing.matchedVia = 'manual';
        existing.candidates = [];
      } else {
        next.sketchPatterns.push({
          sketchId: sketch.id,
          label: mutation.label,
          patternId: mutation.patternId,
          role: 'primary',
          matchState: mutation.patternId ? 'confirmed' : 'unresolved',
          matchedVia: 'manual',
          candidates: [],
        });
      }
      return next;
    }
    case 'character': {
      if (!sketch) throw new CatalogError('unknown sketch', 404);
      const row: VideoSketchCharacter = {
        id: `chr-${sketch.id}-${next.sketchCharacters.length + 1}`,
        sketchId: sketch.id,
        characterId: mutation.characterId,
        label: mutation.label,
        role: mutation.role,
        depictedBehavior: mutation.depictedBehavior,
        mascotState: mutation.mascotState,
        confirmedBy: mutation.mascotState === 'visually-confirmed' ? mutation.actorId : null,
        confirmedAt: mutation.mascotState === 'visually-confirmed' ? mutation.now : null,
        note: mutation.note,
      };
      next.sketchCharacters.push(row);
      return next;
    }
    case 'confirm-character': {
      const row = next.sketchCharacters.find((entry) => entry.id === mutation.characterRowId);
      if (!row) throw new CatalogError('unknown character row', 404);
      row.mascotState = 'visually-confirmed';
      row.confirmedBy = mutation.actorId;
      row.confirmedAt = mutation.now;
      return next;
    }
    case 'assign': {
      const submission = next.submissions.find((entry) => entry.id === mutation.submissionId);
      if (!submission) throw new CatalogError('unknown submission', 404);
      const submissionLinks = next.submissionSketches.filter((entry) => entry.submissionId === submission.id);
      if (submissionLinks.length === 0) throw new CatalogError('this submission is not linked to a sketch', 400);
      if (!submissionLinks.some((link) => link.sketchId === mutation.depictsSketchId)) {
        throw new CatalogError('that sketch is not linked to this submission', 400);
      }
      // The note is the human's account of what they watched. Without it the
      // decision would be indistinguishable from an automatic guess.
      const note = mutation.note?.trim();
      if (!note) throw new CatalogError('record what the render shows before assigning it', 400);

      const oldNotes = new Map(submissionLinks.map((link) => [link.sketchId, link.note]));
      // Older catalog files predate this list; a missing field must not make the
      // first assignment write fail.
      next.assignmentDecisions ??= [];
      next.assignmentDecisions.push({
        id: `asg-${submission.id}-${next.assignmentDecisions.length + 1}`,
        submissionId: submission.id,
        depictsSketchId: mutation.depictsSketchId,
        note,
        actorId: mutation.actorId,
        decidedAt: mutation.now,
      });
      for (const link of submissionLinks) {
        link.assignmentState = link.sketchId === mutation.depictsSketchId ? 'confirmed' : 'not-depicted';
        link.note = note;
      }
      // Clear the import's "assignment unresolved" note from the sketch that now
      // owns the render; the sibling keeps a note naming where the render went.
      for (const [sketchRowId, oldNote] of oldNotes) {
        const row = next.sketches.find((entry) => entry.id === sketchRowId);
        if (!row) continue;
        if (oldNote && row.needsReviewNote === oldNote) row.needsReviewNote = null;
        if (sketchRowId !== mutation.depictsSketchId && !row.needsReviewNote) {
          row.needsReviewNote = `submission #${submission.number} was reviewed and depicts another sketch`;
        }
        row.updatedAt = mutation.now;
      }
      return next;
    }
    case 'register-asset': {
      const take = next.takes.find((entry) => entry.id === mutation.takeId);
      if (!take) throw new CatalogError('unknown take', 404);
      // Only a digest this server computed is evidence that two files are the
      // same bytes. Matching an operator-supplied digest would let a typo merge
      // two unrelated takes onto one object.
      const duplicate =
        mutation.asset.hashSource === 'measured'
          ? next.assets.find(
              (asset) =>
                asset.hashSource === 'measured' && asset.sha256 && asset.sha256 === mutation.asset.sha256 && asset.kind === 'original',
            )
          : undefined;
      if (duplicate) {
        // Same bytes are the same object. Point the take at it instead of
        // registering a second copy.
        take.state = 'verified';
        return next;
      }
      next.assets.push({ ...mutation.asset, registeredBy: mutation.actorId, registeredAt: mutation.now });
      take.state = 'verified';
      take.width = mutation.asset.width ?? take.width;
      take.height = mutation.asset.height ?? take.height;
      take.durationSeconds = mutation.asset.durationSeconds ?? take.durationSeconds;
      take.orientation = orientationFor(mutation.asset.width, mutation.asset.height) ?? take.orientation;
      return next;
    }
    default:
      return next;
  }
}

export function orientationFor(width: number | null, height: number | null): 'landscape' | 'portrait' | 'square' | null {
  if (!width || !height) return null;
  if (width === height) return 'square';
  return width > height ? 'landscape' : 'portrait';
}

// ---------------------------------------------------------------------------
// Public projection
// ---------------------------------------------------------------------------

export interface PublicSketch {
  code: string;
  title: string;
  explanation: string | null;
  durationSeconds: number | null;
  width: number;
  height: number;
  orientation: 'landscape' | 'portrait' | 'square';
  videoUrl: string;
  patterns: { name: string; patternId: string | null; href: string | null; status: string | null }[];
  characters: { label: string; behavior: string | null; confirmed: boolean }[];
}

export interface PublicCollection {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  eventYear: number | null;
  sketches: PublicSketch[];
}

/**
 * The only shape the public API may return. Diagnostics — task ids, submission
 * numbers, prompt text, review notes, asset keys, unresolved counters — have no
 * field here, so they cannot leak by being added later to a record.
 */
export function publicCollection(
  state: VideoCatalogState,
  collectionSlug: string,
  linkForPattern: (patternId: string) => { href: string; status: string } | null,
  /** Local files are a development convenience; production serves hosted only. */
  options: { allowLocalAssets?: boolean } = {},
): PublicCollection | null {
  const collection = state.collections.find((entry) => entry.slug === collectionSlug);
  if (!collection) return null;
  if (publicationState(state, 'collection', collection.id) !== 'published') return null;

  const sketches = state.sketches
    .filter((sketch) => sketch.collectionId === collection.id)
    .filter((sketch) => publicationState(state, 'sketch', sketch.id) === 'published')
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((sketch) => {
      const view = sketchView(state, sketch);
      if (view.availability !== 'playable') return null;
      const take = view.takes.find((entry) => entry.selected)!;
      const asset = take.asset!;
      // A local-only file is not reachable by a public reader, so it is never
      // advertised as public outside a development session.
      if (!options.allowLocalAssets && !take.hosted) return null;
      // The file's own dimensions decide the frame; a record without measured
      // dimensions is not shown because the player could not reserve a shape.
      const width = take.width ?? 0;
      const height = take.height ?? 0;
      if (!width || !height) return null;

      return {
        code: sketch.code,
        title: sketch.title,
        explanation: sketch.explanation,
        durationSeconds: take.durationSeconds,
        width,
        height,
        orientation: orientationFor(width, height) ?? 'landscape',
        videoUrl: asset.url,
        patterns: view.patterns
          .filter((pattern) => pattern.state === 'confirmed' && pattern.patternId)
          .map((pattern) => {
            const link = linkForPattern(pattern.patternId!);
            return {
              name: titleFromLabel(pattern.label),
              patternId: pattern.patternId,
              href: link?.href ?? null,
              status: link?.status ?? null,
            };
          }),
        characters: view.characters
          .filter((character) => character.mascotState === 'visually-confirmed')
          .map((character): PublicSketch['characters'][number] => ({
            label: character.label,
            behavior: character.depictedBehavior,
            confirmed: true,
          })),
      } satisfies PublicSketch;
    })
    .filter((sketch): sketch is PublicSketch => sketch !== null);

  return {
    slug: collection.slug,
    title: collection.title,
    subtitle: collection.subtitle,
    description: collection.description,
    eventYear: collection.eventYear,
    sketches,
  };
}

/** Collections with at least one published, playable sketch. */
export function publicCollections(
  state: VideoCatalogState,
  linkForPattern: (patternId: string) => { href: string; status: string } | null,
  options: { allowLocalAssets?: boolean } = {},
): { slug: string; title: string; subtitle: string | null; eventYear: number | null; count: number; posterUrl: string | null }[] {
  return state.collections
    .map((collection) => {
      const projected = publicCollection(state, collection.slug, linkForPattern, options);
      if (!projected || projected.sketches.length === 0) return null;
      return {
        slug: projected.slug,
        title: projected.title,
        subtitle: projected.subtitle,
        eventYear: projected.eventYear,
        count: projected.sketches.length,
        posterUrl: null,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
}

export const __testing = { parseCompletedExport, parseBatchState, cloneCatalog, resolvePatternLabel };

export type { ExportBlock, PatternIndex };
