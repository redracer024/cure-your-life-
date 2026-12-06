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
  chapterTitle,
  eventCollection,
  handbookCollection,
  handbookPatternLabel,
  kebab,
  parseChapterHeader,
  parseLeadingReference,
  type CollectionKind,
  type DiscoveredSeries,
  type Reference,
} from './series';
import {
  handbookTagOf,
  parseBatchState,
  parseCompletedExport,
  parsePromptsFile,
  type ExportBlock,
  type ExportSketchReference,
  type StateSlot,
} from './importSources';
import { buildPatternIndex, resolvePatternLabel, splitPatternLabels, type PatternIndex } from './patternLabel';
import type {
  CollectionAction,
  CollectionReviewState,
  ImportRowState,
  LocalFileCandidate,
  ReviewDecision,
  SeriesKind,
  SketchStatus,
  SubmissionRelation,
  SubmissionState,
  VideoCatalogState,
  VideoCollection,
  VideoCollectionDecision,
  VideoCollectionSnapshot,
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

export const CATALOG_SCHEMA_VERSION = 3;
export const EVENTS_SERIES_ID = 'series-events';
export const HANDBOOK_SERIES_ID = 'series-handbook';

const EVENT_SERIES = {
  id: EVENTS_SERIES_ID,
  slug: 'events',
  kind: 'event' as const,
  title: 'Event comedy',
  description: 'Ten-second sketches staged at historical events.',
};

const HANDBOOK_SERIES = {
  id: HANDBOOK_SERIES_ID,
  slug: 'handbook',
  kind: 'handbook' as const,
  title: 'Handbook chapters',
  description: 'Ten-second scenes staged from the pattern handbooks. Kept apart from event comedy.',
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
    collectionDecisions: [],
  };
}

/**
 * Fills the fields a catalog written by an older build does not have. It is
 * additive and never rewrites an existing value: `proposedTitle` is seeded from
 * the title the importer wrote, which is the only surviving trace of what the
 * archive said before anyone renamed it. Running it twice is a no-op.
 */
export function upgradeCatalog(state: VideoCatalogState): VideoCatalogState {
  state.schemaVersion = CATALOG_SCHEMA_VERSION;
  state.series ??= [];
  state.collections ??= [];
  state.sketches ??= [];
  state.sketchPatterns ??= [];
  state.sketchCharacters ??= [];
  state.assignmentDecisions ??= [];
  state.prompts ??= [];
  state.batches ??= [];
  state.submissions ??= [];
  state.submissionSketches ??= [];
  state.takes ??= [];
  state.assets ??= [];
  state.reviews ??= [];
  state.selections ??= [];
  state.publications ??= [];
  state.importBatches ??= [];
  state.importRows ??= [];
  state.scans ??= [];
  state.localFiles ??= [];
  state.roles ??= [];
  state.collectionDecisions ??= [];
  for (const collection of state.collections ?? []) {
    collection.kind ??= 'event';
    collection.proposedTitle ??= collection.title;
    collection.proposedKind ??= collection.kind;
    collection.confirmedAt ??= null;
    collection.confirmedBy ??= null;
    collection.mergedIntoId ??= null;
    collection.rejectedAt ??= null;
    collection.rejectedBy ??= null;
    collection.reviewState ??= collection.confirmedAt ? 'confirmed' : 'proposed';
  }
  return state;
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

/** `WHITE KNIGHT` → `White Knight`; `SELF-RIGHTEOUS` and `CHRONIC_PROCRASTINATOR` split too. */
export function titleFromLabel(label: string): string {
  return label
    .toLowerCase()
    .split(/(\s+|-|_)/)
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
  /** `prompts.txt`, used only when no state file survives. */
  promptsText?: string;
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

/**
 * A collection discovered from the evidence. A seeded event (SALEM, TITANIC)
 * is final; anything else is a proposal until a human confirms it in the
 * Studio, because the archive's folder names are not always safely parseable
 * into a public title.
 */
export interface PlannedCollection {
  key: string;
  kind: CollectionKind;
  slug: string;
  title: string;
  subtitle: string | null;
  eventYear: number | null;
  seeded: boolean;
  sourceLabel: string;
  sketches: number;
  submissions: number;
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
    eventBlocks: number;
    handbookBlocks: number;
    chapterBlocks: number;
    stateSlots: number;
    modelledSubmissions: number;
    eventSubmissions: number;
    handbookSubmissions: number;
    chapterSubmissions: number;
    sketches: number;
    sketchesToCreate: number;
    labelParts: number;
    labelPartsConfirmed: number;
    submissionsToCreate: number;
    alreadyImportedSource: boolean;
    skippedBlocks: number;
    collections: number;
    unconfirmedCollections: number;
  };
  collections: PlannedCollection[];
  sketches: PlannedSketch[];
  submissions: {
    number: number;
    taskId: string | null;
    url: string | null;
    state: SubmissionState;
    /** Verbatim prompt text for this slot; the only place the full body is kept. */
    promptBody: string;
    promptSha256: string;
    /** The reference this prompt carried, verbatim (`hypervigilant-one-b01-v01`). */
    tag: string | null;
    kind: CollectionKind;
    /** `primary` leads the block; `repeat` is a second prompt for the same
     * code in this batch; `merged-into-prompt` was glued onto it. */
    sketches: { code: string; relation: SubmissionRelation }[];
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

function chapterNumber(code: string): string {
  const matches = [...code.matchAll(/(\d{1,3})/g)].map((match) => match[1]);
  return matches.length > 0 ? matches[matches.length - 1] : '1';
}

function sketchTitle(reference: Reference, body: string): string {
  if (reference.kind === 'handbook') return chapterTitle(body) ?? `Chapter ${chapterNumber(reference.code)}`;
  if (reference.kind === 'chapter') return chapterTitle(body) ?? `Chapter ${reference.chapter}`;
  const label = reference.label.trim();
  if (label) return titleFromLabel(label);
  return chapterTitle(body) ?? `${titleFromLabel(reference.prefix)} ${chapterNumber(reference.code)}`;
}

function referenceFromSlot(slot: StateSlot | undefined): Reference | null {
  if (!slot || !slot.prompt) return null;
  return parseLeadingReference(slot.prompt) ?? handbookTagOf(slot.prompt) ?? parseChapterHeader(slot.prompt);
}

/**
 * Plans an import from the evidence in one folder.
 *
 * The rule that changed in this version: a prompt with a reference is planned,
 * full stop. The archive's event series are discovered from their codes and the
 * handbook chapters from their tags, so a new event does not need a code change
 * here. A collection the parser has not seen before is created as an
 * unconfirmed draft — private, unpublished, with its own title pending a human's
 * confirmation — instead of the whole block being skipped.
 *
 * A block with no reference at all stays a skipped row with its raw text, and
 * an unrecognised series label is preserved verbatim rather than mapped to a
 * look-alike canonical pattern.
 */
export function buildImportPlan(input: ImportPlanInput, current: VideoCatalogState): ImportPlan {
  const now = input.now ?? new Date().toISOString();
  const exportSha256 = sha256(input.exportText);
  const stateSha256 = sha256(`${JSON.stringify(input.stateRaw ?? {})}:${input.promptsText ?? ''}`);
  const batchId = batchIdFor(input.label);

  const parsed = parseCompletedExport(input.exportText);
  const stateSlots = parseBatchState(input.stateRaw ?? {});
  // A prompt list is a prompt list: with no state file it still proves each
  // prompt exists (and carries its own reference), so its slots are used.
  const slots = stateSlots.length > 0 ? stateSlots : parsePromptsFile(input.promptsText ?? '');
  const slotByNumber = new Map(slots.map((slot) => [slot.submissionNumber, slot]));
  const patterns = buildPatternIndex();

  const alreadyImportedSource = current.importBatches.some(
    (batch) => batch.sourceSha256 === `${exportSha256}:${stateSha256}`,
  );

  const sketchByCode = new Map(current.sketches.map((sketch) => [sketch.code, sketch]));
  const plannedSketches = new Map<string, PlannedSketch>();
  const collections = new Map<string, PlannedCollection>();
  const conflicts: PlannedConflict[] = [];
  const rows: ImportPlan['rows'] = [];
  const submissions: ImportPlan['submissions'] = [];

  // The archive regenerated a lot of chapters: more than one prompt can carry
  // the same code, in one batch or across several. Exactly one of them is the
  // sketch's original; every later one is a repeat render. The claim starts
  // from what other batches already wrote, so a chapter prompted in two folders
  // does not end up with two primaries. Links from this batch are ignored here
  // — the batch is about to be planned below.
  const batchOf = new Map(current.submissions.map((submission) => [submission.id, submission.batchId]));
  const primaryClaims = new Set(
    current.submissionSketches
      .filter((link) => link.relation === 'primary' && batchOf.get(link.submissionId) !== batchId)
      .map((link) => link.sketchId),
  );
  const claimRelation = (code: string): SubmissionRelation => {
    const planned = plannedSketches.get(code);
    const key = planned ? sketchId(planned.collectionSlug, code) : code.toUpperCase();
    if (primaryClaims.has(key)) return 'repeat';
    primaryClaims.add(key);
    return 'primary';
  };

  let labelParts = 0;
  let labelPartsConfirmed = 0;

  const planCollection = (series: DiscoveredSeries): PlannedCollection => {
    const existing = collections.get(series.slug);
    if (existing) return existing;
    const planned: PlannedCollection = {
      key: series.key,
      kind: series.kind,
      slug: series.slug,
      title: series.title,
      subtitle: series.subtitle,
      eventYear: series.eventYear,
      seeded: series.seeded,
      sourceLabel: input.sourceName,
      sketches: 0,
      submissions: 0,
    };
    collections.set(series.slug, planned);
    return planned;
  };

  const planSketch = (
    series: DiscoveredSeries,
    code: string,
    title: string,
    label: string,
    patternLabels: string[],
    body: string,
  ): void => {
    planCollection(series);
    const existing = plannedSketches.get(code);
    const parts = patternLabels.flatMap((entry) => splitPatternLabels(entry)).filter((entry) => entry.length > 0);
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
      plannedSketches.set(code, {
        code,
        collectionSlug: series.slug,
        title: title || titleFromLabel(series.title),
        label: label || title,
        action: sketchByCode.has(code) ? 'exists' : 'create',
        patterns: resolved,
      });
    }

    for (const entry of resolved) {
      if (entry.state === 'ambiguous') {
        conflicts.push({
          kind: 'ambiguous-pattern-label',
          submissionNumber: 0,
          message: `"${entry.label}" matches more than one canonical record: ${entry.candidates.join(', ')}`,
          sketchCodes: [code],
        });
      } else if (entry.state === 'unresolved') {
        conflicts.push({
          kind: 'unresolved-pattern-label',
          submissionNumber: 0,
          message: `"${entry.label}" has no canonical pattern record; kept as a label, not a link`,
          sketchCodes: [code],
        });
      }
    }

    const plannedCollection = collections.get(series.slug)!;
    if (!existing) plannedCollection.sketches += 1;
  };

  for (const block of parsed.blocks) {
    const slot = slotByNumber.get(block.submissionNumber);
    const promptBody = block.body;
    const bodySha = sha256(promptBody);
    const locator = `completed_videos.txt:${block.submissionNumber}`;
    const fromSlot = referenceFromSlot(slot);
    const reference: Reference | null = block.handbook ?? block.events[0] ?? block.chapter ?? fromSlot;

    if (!reference) {
      rows.push({
        locator,
        rawText: block.rawFirstLine.slice(0, 500),
        state: 'skipped',
        reason: block.rawFirstLine
          ? 'the first line carries no event code or handbook tag, and the matching state slot carries none either'
          : 'empty block',
        submissionNumber: block.submissionNumber,
        sketchCodes: [],
      });
      continue;
    }

    if (reference.kind === 'handbook') {
      const patternLabel = handbookPatternLabel(promptBody) || handbookPatternLabel(slot?.prompt ?? '');
      const series = handbookCollection(reference.slug, patternLabel);
      planSketch(
        series,
        reference.code,
        chapterTitle(promptBody) ?? `Chapter ${chapterNumber(reference.code)}`,
        patternLabel ?? titleFromLabel(reference.slug),
        patternLabel ? [patternLabel] : [],
        promptBody,
      );
      collections.get(series.slug)!.submissions += 1;
      submissions.push({
        number: block.submissionNumber,
        taskId: block.taskId ?? slot?.taskId ?? null,
        url: block.url,
        state: stateFromSlot(slot),
        promptBody,
        promptSha256: bodySha,
        tag: reference.tag,
        kind: 'handbook',
        sketches: [{ code: reference.code, relation: claimRelation(reference.code) }],
        conflict: false,
        conflictNote: null,
      });
      rows.push({
        locator,
        rawText: block.rawFirstLine.slice(0, 500),
        state: 'matched',
        reason: null,
        submissionNumber: block.submissionNumber,
        sketchCodes: [reference.code],
      });
      continue;
    }

    if (reference.kind === 'chapter') {
      const series = handbookCollection(kebab(reference.pattern), reference.pattern);
      planSketch(
        series,
        reference.code,
        chapterTitle(promptBody) ?? `Chapter ${reference.chapter}`,
        reference.pattern,
        [reference.pattern],
        promptBody,
      );
      collections.get(series.slug)!.submissions += 1;
      submissions.push({
        number: block.submissionNumber,
        taskId: block.taskId ?? slot?.taskId ?? null,
        url: block.url,
        state: stateFromSlot(slot),
        promptBody,
        promptSha256: bodySha,
        tag: null,
        kind: 'handbook',
        sketches: [{ code: reference.code, relation: claimRelation(reference.code) }],
        conflict: false,
        conflictNote: null,
      });
      rows.push({
        locator,
        rawText: block.rawFirstLine.slice(0, 500),
        state: 'matched',
        reason: null,
        submissionNumber: block.submissionNumber,
        sketchCodes: [reference.code],
      });
      continue;
    }

    const events = block.events.length > 0 ? block.events : reference.kind === 'event' ? [reference] : [];
    for (const event of events) {
      const series = eventCollection(input.sourceName, event.prefix, /^[BR]/.test(event.number));
      planSketch(series, event.code, sketchTitle(event, promptBody), event.label, event.label ? [event.label] : [], promptBody);
      collections.get(series.slug)!.submissions += 1;
    }

    const merged = events.length > 1;
    if (merged) {
      conflicts.push({
        kind: 'merged-prompt',
        submissionNumber: block.submissionNumber,
        message: `One prompt and one task carry ${events.map((event) => event.code).join(' + ')}. Which sketch the render depicts stays unresolved until a human watches it.`,
        sketchCodes: events.map((event) => event.code),
      });
    }

    const exportTask = block.taskId;
    const stateTask = slot?.taskId ?? null;
    if (exportTask && stateTask && exportTask !== stateTask) {
      conflicts.push({
        kind: 'export-state-task-mismatch',
        submissionNumber: block.submissionNumber,
        message: `Export says ${exportTask}; the state file says ${stateTask}.`,
        sketchCodes: events.map((event) => event.code),
      });
    }

    const state = stateFromSlot(slot);
    if (slot && slot.status && slot.status !== 'completed') {
      conflicts.push({
        kind: 'state-status-not-completed',
        submissionNumber: block.submissionNumber,
        message: `State file marks this slot "${slot.status}"; a ${slot.status} task is not a playable clip.`,
        sketchCodes: events.map((event) => event.code),
      });
    }

    const conflictNote = merged
      ? `prompt covers ${events.map((event) => event.code).join(' + ')}; assignment unresolved`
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
      tag: reference.kind === 'event' ? reference.code : null,
      kind: 'event',
      sketches: events.map((event, index) => ({
        code: event.code,
        relation: index === 0 ? claimRelation(event.code) : 'merged-into-prompt',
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
      sketchCodes: events.map((event) => event.code),
    });
  }

  // State slots the export never mentions. A slot is evidence of a prompt and a
  // status, not of a result, so it becomes a submission with no take. Its own
  // text supplies the reference; nothing is inferred from prose that has none.
  const exportNumbers = new Set(parsed.blocks.map((block) => block.submissionNumber));
  for (const slot of slots) {
    if (exportNumbers.has(slot.submissionNumber)) continue;
    const reference = referenceFromSlot(slot);
    if (!reference) {
      if (slot.prompt.trim().length > 0) {
        rows.push({
          locator: `batch_state.json#${slot.submissionNumber}`,
          rawText: slot.prompt.slice(0, 500),
          state: 'skipped',
          reason: 'state slot has no event code or handbook tag in its prompt',
          submissionNumber: slot.submissionNumber,
          sketchCodes: [],
        });
      }
      continue;
    }

    if (reference.kind === 'handbook') {
      const patternLabel = handbookPatternLabel(slot.prompt);
      const series = handbookCollection(reference.slug, patternLabel);
      planSketch(
        series,
        reference.code,
        chapterTitle(slot.prompt) ?? `Chapter ${chapterNumber(reference.code)}`,
        patternLabel ?? titleFromLabel(reference.slug),
        patternLabel ? [patternLabel] : [],
        slot.prompt,
      );
      collections.get(series.slug)!.submissions += 1;
    } else if (reference.kind === 'chapter') {
      const series = handbookCollection(kebab(reference.pattern), reference.pattern);
      planSketch(
        series,
        reference.code,
        chapterTitle(slot.prompt) ?? `Chapter ${reference.chapter}`,
        reference.pattern,
        [reference.pattern],
        slot.prompt,
      );
      collections.get(series.slug)!.submissions += 1;
    } else {
      const series = eventCollection(input.sourceName, reference.prefix, /^[BR]/.test(reference.number));
      planSketch(series, reference.code, sketchTitle(reference, slot.prompt), reference.label, reference.label ? [reference.label] : [], slot.prompt);
      collections.get(series.slug)!.submissions += 1;
    }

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
      reason: `state file slot (${slot.status ?? 'no status'}) with no export block; no file can be played for it yet`,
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
      tag: reference.kind === 'event' ? reference.code : reference.kind === 'handbook' ? reference.tag : null,
      kind: reference.kind === 'event' ? 'event' : 'handbook',
      sketches: [{ code: reference.code, relation: 'primary' }],
      conflict: false,
      conflictNote: null,
    });
  }

  const planned = [...plannedSketches.values()].sort(
    (a, b) => a.collectionSlug.localeCompare(b.collectionSlug) || a.code.localeCompare(b.code, undefined, { numeric: true }),
  );
  const plannedCollections = [...collections.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title));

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
      eventBlocks: parsed.eventBlocks,
      handbookBlocks: parsed.handbookBlocks,
      chapterBlocks: parsed.chapterBlocks,
      stateSlots: slots.length,
      modelledSubmissions: submissions.length,
      eventSubmissions: submissions.filter((submission) => submission.kind === 'event').length,
      handbookSubmissions: submissions.filter((submission) => submission.kind === 'handbook').length,
      chapterSubmissions: submissions.filter((submission) => submission.sketches.some((link) => /-[A-Z]\d{2}$/.test(link.code))).length,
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
      collections: plannedCollections.length,
      unconfirmedCollections: plannedCollections.filter((collection) => !collection.seeded).length,
    },
    collections: plannedCollections,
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

const emptyCounts = () => ({
  sketches: 0,
  collections: 0,
  submissions: 0,
  takes: 0,
  prompts: 0,
  patterns: 0,
  rows: 0,
  links: 0,
});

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
    if (!next.series.some((series) => series.id === HANDBOOK_SERIES.id)) next.series.push({ ...HANDBOOK_SERIES });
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

  // Collections exist for every planned series, always as drafts. A discovered
  // series is written unconfirmed: its title is the parser's best reading of
  // the archive's own words, and the Studio asks a human to confirm or rename it
  // before it can ever be published.
  for (const planned of plan.collections) {
    const existing = next.collections.find((collection) => collection.slug === planned.slug);
    if (existing) {
      if (!existing.kind) existing.kind = planned.kind;
      if (!existing.sourceLabel) existing.sourceLabel = planned.sourceLabel;
      continue;
    }
    next.collections.push({
      id: collectionId(planned.slug),
      seriesId: planned.kind === 'handbook' ? HANDBOOK_SERIES.id : EVENT_SERIES.id,
      slug: planned.slug,
      title: planned.title,
      // The parser's reading is kept beside the editorial title, not replaced
      // by it: a rename must never erase what the archive actually said.
      proposedTitle: planned.title,
      proposedKind: planned.kind,
      reviewState: planned.seeded ? 'confirmed' : 'proposed',
      mergedIntoId: null,
      rejectedAt: null,
      rejectedBy: null,
      subtitle: planned.subtitle,
      description: null,
      eventYear: planned.eventYear,
      kind: planned.kind,
      confirmedAt: planned.seeded ? plan.now : null,
      confirmedBy: planned.seeded ? 'import:seed' : null,
      sourceLabel: planned.sourceLabel,
      state: 'draft',
      publishedAt: null,
      publishedBy: null,
    });
    created.collections = (created.collections ?? 0) + 1;
  }
  // Older collections created before `kind` existed stay events, and every
  // collection carries the proposal it was discovered from.
  for (const collection of next.collections) {
    if (!collection.kind) collection.kind = 'event';
    if (collection.confirmedAt === undefined) collection.confirmedAt = null;
    if (!collection.proposedTitle) collection.proposedTitle = collection.title;
    if (!collection.proposedKind) collection.proposedKind = collection.kind;
    if (!collection.reviewState) collection.reviewState = collection.confirmedAt ? 'confirmed' : 'proposed';
    if (collection.mergedIntoId === undefined) collection.mergedIntoId = null;
    if (collection.rejectedAt === undefined) collection.rejectedAt = null;
    if (collection.rejectedBy === undefined) collection.rejectedBy = null;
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
        orderIndex: Number(chapterNumber(planned.code)),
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
      // The revision this submission was rendered from — a repeat render has
      // its own prompt too, so it is not restricted to the primary link.
      if (!submission.promptRevisionId) submission.promptRevisionId = promptRowId;

      const existingLink = next.submissionSketches.find(
        (entry) => entry.submissionId === subId && entry.sketchId === sketchRowId,
      );
      const assignmentState = planned.conflict ? 'unresolved' : 'confirmed';
      // A folder plan is built from one snapshot of the catalogue, so two
      // batches in the same scan can each believe they are the chapter's
      // original. The second one to be applied defers here: one primary per
      // sketch, decided by the order the batches are written.
      const rivalPrimary = next.submissionSketches.some(
        (entry) => entry.sketchId === sketchRowId && entry.relation === 'primary' && entry.submissionId !== subId,
      );
      const relation: SubmissionRelation = link.relation === 'primary' && rivalPrimary ? 'repeat' : link.relation;
      if (!existingLink) {
        next.submissionSketches.push({
          submissionId: subId,
          sketchId: sketchRowId,
          relation,
          assignmentState,
          note: planned.conflictNote,
        });
        created.links += 1;
      } else if (existingLink.relation !== relation) {
        // A re-import may correct a link the older planner called primary.
        existingLink.relation = relation;
        updated.links += 1;
      }
      if (existingLink && planned.conflict) {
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
  /** The filename's tag verbatim (`hypervigilant-one-b05-v03`). */
  tag: string | null;
  tagKind: CollectionKind | null;
  /** The sketch code the name implies, before evidence is consulted. */
  sketchCode: string | null;
  /** `B01` for a bare `<slug>-b01` chapter file. */
  chapterKey: string | null;
}

export interface FolderScanInput {
  dir: string;
  label: string;
  sourceName: string;
  stateFile: string | null;
  exportFile: string | null;
  promptsFile: string | null;
  stateRaw: unknown | null;
  exportText: string;
  promptsText: string;
  /** Where a borrowed state/export half came from, relative to `dir`. */
  stateFrom: string | null;
  exportFrom: string | null;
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
  /** Folders the depth limit kept out of the walk, named so the gap is visible. */
  skippedDirs: string[];
  inputs: FolderScanInput[];
  files: FolderScanFile[];
}

export interface PlannedLocalFile extends FolderScanFile {
  id: string;
  matchState: VideoLocalFile['matchState'];
  note: string | null;
  submissionId: string | null;
  sketchCodes: string[];
  /** Shortlist for hands-on review; empty once a file is matched. */
  candidates: LocalFileCandidate[];
  duplicateOf: string | null;
}

export interface FolderPlan {
  scan: FolderScan;
  inputs: { input: FolderScanInput; plan: ImportPlan }[];
  files: PlannedLocalFile[];
  collections: FolderPlanCollection[];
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
    manualMatches: number;
    unmatchedFiles: number;
    unmodelledFiles: number;
    ambiguousFiles: number;
    duplicateFiles: number;
    malformedFiles: number;
    skippedBlocks: number;
    alreadyImportedInputs: number;
    truncated: boolean;
    eventFiles: number;
    handbookFiles: number;
    untaggedFiles: number;
    eventSubmissions: number;
    handbookSubmissions: number;
    untaggedBlocks: number;
    collections: number;
    confirmedCollections: number;
  };
}

/** Per-collection totals for the preview, so a scan reads by batch, not by folder. */
export interface FolderPlanCollection {
  slug: string;
  kind: CollectionKind;
  title: string;
  confirmed: boolean;
  sketches: number;
  submissions: number;
  files: number;
  matchedFiles: number;
  unmatchedFiles: number;
  /** The archive folders whose evidence produced this collection. */
  sources: string[];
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
  const slot = slots.find((entry) => entry.submissionNumber === number);
  if (slot) return slot.prompt;
  const prompts = parsePromptsFile(input.promptsText ?? '');
  return prompts.find((entry) => entry.submissionNumber === number)?.prompt ?? null;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function excerpt(text: string, length = 150): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= length ? flat : `${flat.slice(0, length - 1)}…`;
}

export function buildFolderPlan(scan: FolderScan, current: VideoCatalogState): FolderPlan {
  const inputs = scan.inputs.map((input) => ({
    input,
    plan: buildImportPlan(
      {
        label: input.label,
        sourceName: input.sourceName,
        exportText: input.exportText,
        stateRaw: input.stateRaw ?? {},
        promptsText: input.promptsText,
        now: scan.scannedAt,
      },
      current,
    ),
  }));

  type Entry = { input: FolderScanInput; plan: ImportPlan; submission: ImportPlan['submissions'][number] };
  const entries: Entry[] = inputs.flatMap(({ input, plan }) =>
    plan.submissions.map((submission) => ({ input, plan, submission })),
  );

  const push = <K, V>(map: Map<K, V[]>, key: K, value: V) => {
    const list = map.get(key) ?? [];
    list.push(value);
    map.set(key, list);
  };

  const byTask = new Map<string, Entry>();
  const byTag = new Map<string, Entry[]>();
  const byCode = new Map<string, Entry[]>();
  const codeToSlug = new Map<string, string>();
  for (const { plan } of inputs) {
    for (const sketch of plan.sketches) codeToSlug.set(sketch.code.toUpperCase(), sketch.collectionSlug);
  }
  for (const entry of entries) {
    if (entry.submission.taskId) byTask.set(entry.submission.taskId, entry);
    if (entry.submission.tag) push(byTag, entry.submission.tag.toLowerCase(), entry);
    for (const link of entry.submission.sketches) push(byCode, link.code.toUpperCase(), entry);
  }

  // Chapter batches: the export's header names the pattern and chapter, not a
  // code. These plans carry the pattern as the sketch label and a
  // `PATTERN-S01` code; the list keeps submission order for positional matching.
  // Chapter batches: `controller-b01.mp4` is the base guide's chapter 1 and
  // `controller-r03.mp4` the recovery guide's chapter 3. The downloader wrote
  // the guide letter and the chapter number, so the mapping is by that pair —
  // not by file position, which put chapter 2 on prompt 74 while chapter 1 sat
  // on prompt 72.
  const chapterMaps = new Map<string, { baseGuide: string; byGuideChapter: Map<string, { number: number; code: string }> }>();
  for (const { input, plan } of inputs) {
    for (const block of parseCompletedExport(input.exportText).blocks) {
      const chapter = block.chapter ?? parseChapterHeader(block.rawFirstLine);
      if (!chapter) continue;
      const submission = plan.submissions.find((entry) => entry.number === block.submissionNumber);
      const code = submission?.sketches[0]?.code;
      if (!code) continue;
      const sketch = plan.sketches.find((entry) => entry.code === code);
      if (!sketch) continue;
      const key = `${plan.label}|${sketch.collectionSlug}`;
      const entry = chapterMaps.get(key) ?? { baseGuide: chapter.guide.charAt(0).toUpperCase(), byGuideChapter: new Map() };
      entry.byGuideChapter.set(`${chapter.guide.charAt(0).toUpperCase()}${chapter.chapter}`, {
        number: submission!.number,
        code,
      });
      chapterMaps.set(key, entry);
    }
  }

  // A file is enclosed by an evidence folder only if it sits below it. The
  // scanned root encloses only the files directly in it — treating the root as
  // an ancestor of everything made every unmatched file in a nested folder list
  // the root batch's prompts as its candidates.
  const enclosingFor = (relPath: string) =>
    inputs
      .filter(({ input }) => {
        const prefix = relativePath(input.dir, scan.root);
        return prefix === '' ? !relPath.includes('/') : relPath.startsWith(`${prefix}/`);
      })
      .sort((a, b) => b.input.dir.length - a.input.dir.length);

  const submissionIdOf = (entry: Entry) =>
    matchExistingSubmission(current, {
      batchId: entry.plan.batchId,
      number: entry.submission.number,
      taskId: entry.submission.taskId,
      promptSha256: entry.submission.promptSha256,
    })?.id ?? submissionId(entry.plan.batchId, entry.submission.number);

  const pick = (candidates: Entry[] | undefined, enclosing: ReturnType<typeof enclosingFor>): Entry | null => {
    if (!candidates || candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];
    const local = candidates.filter((entry) => enclosing.some(({ input }) => input.dir === entry.input.dir));
    return local.length === 1 ? local[0] : null;
  };

  /**
   * Prompts worth comparing an unresolved file against. A candidate is never a
   * match: it is the shortlist a human reviews before attaching anything.
   */
  const candidatesFor = (file: FolderScanFile, enclosing: ReturnType<typeof enclosingFor>) => {
    const token = normalizeToken(file.slugToken ?? '');
    const scored: { entry: Entry; score: number; reason: string }[] = [];
    for (const entry of entries) {
      let score = 0;
      const reasons: string[] = [];
      if (token.length >= 5) {
        if (entry.submission.sketches.some((link) => normalizeToken(link.code).includes(token))) {
          score += 4;
          reasons.push(`its sketch code names ${file.slugToken}`);
        } else if (normalizeToken(entry.submission.promptBody).includes(token)) {
          score += 3;
          reasons.push(`its prompt text names ${file.slugToken}`);
        }
      }
      // A chapter number is deliberately not scored: chapter 1 exists in every
      // pattern, so matching on it alone is how "emu-b01" collected five
      // unrelated chapter-1 prompts as candidates.
      if (enclosing.some(({ input }) => input.dir === entry.input.dir)) {
        score += 1;
        reasons.push('it sits in the same batch folder');
      }
      if (score === 0) continue;
      scored.push({ entry, score, reason: reasons.join('; ') });
    }
    scored.sort((a, b) => b.score - a.score || a.entry.submission.number - b.entry.submission.number);
    const best = scored.slice(0, 5).map(({ entry, reason }) => ({
      submissionId: submissionIdOf(entry),
      number: entry.submission.number,
      code: entry.submission.sketches[0]?.code ?? '',
      promptExcerpt: excerpt(entry.submission.promptBody),
      reason,
    }));
    if (best.length > 0) return best;

    // Nothing scored: offer the enclosing batch's own first prompts so the file
    // still has something to be compared against.
    const nearest = enclosing[0]?.plan;
    if (!nearest) return [];
    return nearest.submissions.slice(0, 3).map((submission) => ({
      submissionId:
        matchExistingSubmission(current, {
          batchId: nearest.batchId,
          number: submission.number,
          taskId: submission.taskId,
          promptSha256: submission.promptSha256,
        })?.id ?? submissionId(nearest.batchId, submission.number),
      number: submission.number,
      code: submission.sketches[0]?.code ?? '',
      promptExcerpt: excerpt(submission.promptBody),
      reason: 'one of the first prompts in the enclosing batch; no stronger link was found',
    }));
  };

  const files: PlannedLocalFile[] = [];

  for (const file of scan.files) {
    const id = localFileId(file);
    const enclosing = enclosingFor(file.relPath);
    const previous = (current.localFiles ?? []).find((entry) => entry.id === id);

    // A human's attach is a decision, not a hypothesis: a rescan never replaces
    // it with a proposal.
    if (previous?.matchState === 'manual' && previous.submissionId) {
      files.push({
        ...file,
        id,
        matchState: 'manual',
        note: previous.note ?? 'attached by hand in the Studio',
        submissionId: previous.submissionId,
        sketchCodes: previous.sketchCodes,
        candidates: [],
        duplicateOf: null,
      });
      continue;
    }

    let matchState: PlannedLocalFile['matchState'] = 'unmatched';
    let note: string | null = null;
    let submissionIdValue: string | null = null;
    let sketchCodes: string[] = [];

    const tagHit = file.tag ? byTag.get(file.tag.toLowerCase()) : undefined;
    const codeHit = file.sketchCode ? byCode.get(file.sketchCode.toUpperCase()) : undefined;
    const taskHit = file.taskId ? byTask.get(file.taskId) : undefined;

    if (taskHit) {
      matchState = 'task-id';
      submissionIdValue = submissionIdOf(taskHit);
      sketchCodes = taskHit.submission.sketches.map((link) => link.code);
      note = `filename carries task ${file.taskId}, which is prompt #${taskHit.submission.number} in "${taskHit.plan.sourceName}"`;
    } else if ((tagHit || codeHit) && pick(tagHit ?? codeHit, enclosing)) {
      const hit = pick(tagHit ?? codeHit, enclosing)!;
      matchState = 'filename-proposed';
      submissionIdValue = submissionIdOf(hit);
      sketchCodes = hit.submission.sketches.map((link) => link.code);
      note = file.tag
        ? `filename tag "${file.tag}" is exactly the tag of prompt #${hit.submission.number}; watch it before approving`
        : `filename code ${file.sketchCode} is prompt #${hit.submission.number}'s code in "${hit.plan.sourceName}"`;
    } else if (file.chapterKey) {
      const slug = `handbook-${kebab(file.slugToken ?? '')}`;
      // Scoped to the batch that encloses the file: several batches carry
      // `CONTROLLER-S01`, and pooling them made candidates ambiguous.
      const scope = enclosing
        .map(({ input }) => ({ input, map: chapterMaps.get(`${input.label}|${slug}`) }))
        .find((entry) => entry.map !== undefined);
      const tokens = /^([A-Z]+)(\d{1,3})$/.exec(file.chapterKey);
      // `b` is the batch's base guide (Satire in this archive); `r` is the
      // recovery guide. Anything else is matched literally.
      const guide = tokens?.[1] === 'B' ? scope?.map?.baseGuide ?? 'B' : tokens?.[1];
      const hit = tokens && guide ? scope?.map?.byGuideChapter.get(`${guide}${String(Number(tokens[2])).padStart(2, '0')}`) : undefined;
      if (hit) {
        const target = (byCode.get(hit.code.toUpperCase()) ?? []).find((entry) => entry.plan.label === scope?.input.label);
        if (target) {
          matchState = 'filename-proposed';
          submissionIdValue = submissionIdOf(target);
          sketchCodes = target.submission.sketches.map((link) => link.code);
          note = `filename ${file.name} names ${guide === scope?.map?.baseGuide ? 'the base guide' : guide} chapter ${Number(tokens![2])}, which is prompt #${target.submission.number}; watch it before approving`;
        } else {
          note = `filename ${file.name} names chapter ${file.chapterKey}, but the export's prompt for it has no sketch row`;
        }
      } else if (tagHit || codeHit) {
        const pool = tagHit ?? codeHit ?? [];
        matchState = 'ambiguous';
        note = `${file.tag ?? file.sketchCode} appears in ${pool.length} batches (${[...new Set(pool.map((entry) => entry.plan.sourceName))].join(' · ')}); none encloses this file, and the archive has no chapter list for ${file.slugToken}`;
      } else {
        note = `filename is chapter ${file.chapterKey} of ${file.slugToken}, and no export names that pattern`;
      }
    } else if (tagHit || codeHit) {
      const pool = tagHit ?? codeHit ?? [];
      matchState = 'ambiguous';
      note = `${file.tag ?? file.sketchCode} appears in ${pool.length} batches (${[...new Set(pool.map((entry) => entry.plan.sourceName))].join(' · ')}); none encloses this file`;
    } else if (file.promptNumber !== null) {
      const enclosingPlan = enclosing.find(({ plan }) =>
        plan.submissions.some((submission) => submission.number === file.promptNumber),
      );
      if (!enclosingPlan) {
        note = `prompt #${file.promptNumber} in the filename does not match any prompt in an enclosing batch`;
      } else {
        const submission = enclosingPlan.plan.submissions.find((entry) => entry.number === file.promptNumber)!;
        const prompt = promptForSlot(enclosingPlan.input, file.promptNumber);
        const corroborated =
          file.slugToken !== null && prompt !== null && normalizeToken(prompt).includes(normalizeToken(file.slugToken));
        if (corroborated) {
          matchState = 'filename-proposed';
          submissionIdValue =
            matchExistingSubmission(current, {
              batchId: enclosingPlan.plan.batchId,
              number: submission.number,
              promptSha256: prompt === null ? null : sha256(prompt),
            })?.id ?? submissionId(enclosingPlan.plan.batchId, submission.number);
          sketchCodes = submission.sketches.map((link) => link.code);
          note = `filename names prompt #${submission.number} and that prompt's text names ${file.slugToken}; confirm by watching it`;
        } else {
          note = `filename names prompt #${submission.number}, but its text does not name ${file.slugToken ?? 'this sketch'}`;
        }
      }
    } else if (file.sketchCode) {
      note = `code ${file.sketchCode} from the filename appears in no batch that was read`;
    } else if (file.taskId) {
      note = `task ${file.taskId} is not one of the tasks in this folder's evidence`;
    } else {
      note = 'no task id, tag, chapter or prompt number in the filename';
    }

    files.push({
      ...file,
      id,
      matchState,
      note,
      submissionId: submissionIdValue,
      sketchCodes,
      candidates: matchState === 'unmatched' || matchState === 'ambiguous' ? candidatesFor(file, enclosing) : [],
      duplicateOf: null,
    });
  }

  // Identical bytes are one object with several paths. The representative is
  // the most meaningful copy — confirmed evidence beats a proposal, which beats
  // an unresolved file — so the duplicate note always points at the best
  // evidence rather than at whichever file the walk happened to see first.
  const rank = (file: PlannedLocalFile) =>
    file.matchState === 'task-id' || file.matchState === 'manual'
      ? 0
      : file.matchState === 'filename-proposed'
        ? 1
        : file.matchState === 'ambiguous'
          ? 2
          : 3;
  const groups = new Map<string, PlannedLocalFile[]>();
  for (const file of files) {
    if (!file.sha256) continue;
    push(groups, file.sha256, file);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const [original, ...copies] = [...group].sort((a, b) => rank(a) - rank(b) || a.relPath.localeCompare(b.relPath));
    for (const copy of copies) {
      copy.duplicateOf = original.id;
      copy.note = `identical bytes to ${original.relPath}; one registration is enough`;
    }
  }

  // Per-collection totals, including how many of the scanned files landed in
  // each — the number that answers "did this batch actually import?".
  const collections = new Map<string, FolderPlanCollection>();
  for (const { plan } of inputs) {
    for (const planned of plan.collections) {
      const existing =
        collections.get(planned.slug) ??
        {
          slug: planned.slug,
          kind: planned.kind,
          title: planned.title,
          confirmed: planned.seeded,
          sketches: 0,
          submissions: 0,
          files: 0,
          matchedFiles: 0,
          unmatchedFiles: 0,
          sources: [],
        };
      existing.sketches += planned.sketches;
      existing.submissions += planned.submissions;
      if (!existing.sources.includes(plan.sourceName)) existing.sources.push(plan.sourceName);
      collections.set(planned.slug, existing);
    }
  }
  for (const file of files) {
    const slugs = new Set(file.sketchCodes.map((code) => codeToSlug.get(code.toUpperCase())).filter(Boolean) as string[]);
    for (const slug of slugs) {
      const collection = collections.get(slug);
      if (!collection) continue;
      collection.files += 1;
      if (file.matchState === 'filename-proposed' || file.matchState === 'task-id' || file.matchState === 'manual') {
        collection.matchedFiles += 1;
      } else {
        collection.unmatchedFiles += 1;
      }
    }
  }

  return {
    scan,
    inputs,
    files,
    collections: [...collections.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title)),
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
      manualMatches: files.filter((file) => file.matchState === 'manual').length,
      unmatchedFiles: files.filter((file) => file.matchState === 'unmatched').length,
      unmodelledFiles: files.filter((file) => file.matchState === 'unmodelled').length,
      ambiguousFiles: files.filter((file) => file.matchState === 'ambiguous').length,
      duplicateFiles: files.filter((file) => file.duplicateOf !== null).length,
      malformedFiles: files.filter((file) => file.bytes === 0).length,
      skippedBlocks: inputs.reduce((total, { plan }) => total + plan.summary.skippedBlocks, 0),
      alreadyImportedInputs: inputs.filter(({ plan }) => plan.summary.alreadyImportedSource).length,
      truncated: scan.truncated,
      eventFiles: files.filter((file) => file.tagKind === 'event').length,
      handbookFiles: files.filter((file) => file.tagKind === 'handbook').length,
      untaggedFiles: files.filter((file) => file.tagKind === null && file.chapterKey === null).length,
      eventSubmissions: inputs.reduce((total, { plan }) => total + plan.summary.eventSubmissions, 0),
      handbookSubmissions: inputs.reduce((total, { plan }) => total + plan.summary.handbookSubmissions, 0),
      untaggedBlocks: inputs.reduce((total, { plan }) => total + plan.summary.unlabelledBlocks, 0),
      collections: (() => {
        const all = new Set(inputs.flatMap(({ plan }) => plan.collections.map((entry) => entry.slug)));
        return all.size;
      })(),
      confirmedCollections: (() => {
        const all = new Map<string, boolean>();
        for (const { plan } of inputs) for (const entry of plan.collections) all.set(entry.slug, entry.seeded);
        return [...all.values()].filter(Boolean).length;
      })(),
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
    skippedDirs: folderPlan.scan.skippedDirs,
    inputs: folderPlan.inputs.map(({ input }) => ({
      dir: relativePath(input.dir, folderPlan.scan.root),
      stateFile: input.stateFile,
      exportFile: input.exportFile,
      promptsFile: input.promptsFile,
    })),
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
      existing.tag = file.tag;
      existing.kind = file.tagKind;
      existing.candidates = file.candidates;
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
        tag: file.tag,
        kind: file.tagKind,
        candidates: file.candidates,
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
  | { kind: 'register-asset'; takeId: string; actorId: string; now: string; asset: Omit<VideoAssetRecord, 'registeredBy' | 'registeredAt'> }
  /**
   * Editorial review of a discovered collection. Every action appends a
   * decision with the state before and after; nothing overwrites the
   * importer's `proposedTitle`.
   */
  | {
      kind: 'collection-decision';
      collectionId: string;
      action: CollectionAction;
      title?: string;
      collectionKind?: SeriesKind;
      targetCollectionId?: string;
      newSlug?: string;
      newTitle?: string;
      sketchIds?: string[];
      note?: string | null;
      actorId: string;
      now: string;
    }
  | { kind: 'undo-collection-decision'; decisionId: string; actorId: string; now: string };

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

/**
 * A local asset registered from a scanned file names that file in its key:
 * `scan:<scanId>:<relPath>` (see the registration route). Registration has to
 * leave the inventory row pointing at the object it produced — `assetId` is the
 * only column the review screen and the reports count registration from, so a
 * null here reads as “nothing was ever registered”. Hosted (r2) assets carry no
 * inventory key and are left alone.
 */
function linkRegisteredFile(state: VideoCatalogState, key: string, assetId: string) {
  if (!key.startsWith('scan:')) return;
  const [, scanId, ...rest] = key.split(':');
  const relPath = rest.join(':');
  const file = (state.localFiles ?? []).find((entry) => entry.scanId === scanId && entry.relPath === relPath);
  if (file) file.assetId = assetId;
}

export function applyMutation(state: VideoCatalogState, mutation: CatalogMutation): VideoCatalogState {
  const next = cloneCatalog(state);
  const sketch = 'sketchId' in mutation ? next.sketches.find((entry) => entry.id === mutation.sketchId) : undefined;

  switch (mutation.kind) {
    case 'collection-decision': {
      return applyCollectionDecision(next, mutation);
    }
    case 'undo-collection-decision': {
      return applyCollectionUndo(next, mutation.decisionId, mutation.actorId, mutation.now);
    }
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
        linkRegisteredFile(next, mutation.asset.key, duplicate.id);
        return next;
      }
      next.assets.push({ ...mutation.asset, registeredBy: mutation.actorId, registeredAt: mutation.now });
      linkRegisteredFile(next, mutation.asset.key, mutation.asset.id);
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

// ---------------------------------------------------------------------------
// Collection review — confirm, rename, reclassify, merge, split, reject, undo
// ---------------------------------------------------------------------------

export function collectionSnapshot(collection: VideoCollection): VideoCollectionSnapshot {
  return {
    title: collection.title,
    kind: collection.kind,
    seriesId: collection.seriesId,
    subtitle: collection.subtitle,
    confirmedAt: collection.confirmedAt,
    confirmedBy: collection.confirmedBy,
    reviewState: collection.reviewState,
    mergedIntoId: collection.mergedIntoId,
    rejectedAt: collection.rejectedAt,
    rejectedBy: collection.rejectedBy,
    state: collection.state,
    publishedAt: collection.publishedAt,
    publishedBy: collection.publishedBy,
  };
}

function restoreCollection(collection: VideoCollection, snapshot: VideoCollectionSnapshot) {
  collection.title = snapshot.title;
  collection.kind = snapshot.kind;
  collection.seriesId = snapshot.seriesId;
  collection.subtitle = snapshot.subtitle;
  collection.confirmedAt = snapshot.confirmedAt;
  collection.confirmedBy = snapshot.confirmedBy;
  collection.reviewState = snapshot.reviewState;
  collection.mergedIntoId = snapshot.mergedIntoId;
  collection.rejectedAt = snapshot.rejectedAt;
  collection.rejectedBy = snapshot.rejectedBy;
  collection.state = snapshot.state;
  collection.publishedAt = snapshot.publishedAt;
  collection.publishedBy = snapshot.publishedBy;
}

function seriesFor(kind: SeriesKind): string {
  return kind === 'handbook' ? HANDBOOK_SERIES.id : EVENT_SERIES.id;
}

function cleanTitle(value: string | undefined, field: string): string {
  const title = (value ?? '').trim();
  if (!title) throw new CatalogError(`${field} is required`, 400);
  return title.slice(0, 160);
}

/**
 * The single place a collection's review state changes. `next` is already a
 * clone; the function appends the decision and returns it.
 */
export function applyCollectionDecision(
  next: VideoCatalogState,
  mutation: Extract<CatalogMutation, { kind: 'collection-decision' }>,
): VideoCatalogState {
  next.collectionDecisions ??= [];
  const collection = next.collections.find((entry) => entry.id === mutation.collectionId);
  if (!collection) throw new CatalogError('unknown collection', 404);
  if (collection.mergedIntoId) {
    throw new CatalogError('this collection was merged away; undo that decision instead', 409);
  }
  if (collection.state === 'published' && (mutation.action === 'merge' || mutation.action === 'reject')) {
    throw new CatalogError('unpublish the collection before merging or rejecting it', 409);
  }

  const before = collectionSnapshot(collection);
  const movedSketchIds: string[] = [];
  let counterpartId: string | null = null;

  switch (mutation.action) {
    case 'confirm': {
      if (mutation.title !== undefined) collection.title = cleanTitle(mutation.title, 'a collection title');
      if (mutation.collectionKind !== undefined) {
        collection.kind = mutation.collectionKind;
        collection.seriesId = seriesFor(mutation.collectionKind);
      }
      collection.reviewState = 'confirmed';
      collection.confirmedAt = mutation.now;
      collection.confirmedBy = mutation.actorId;
      collection.rejectedAt = null;
      collection.rejectedBy = null;
      break;
    }
    case 'rename': {
      collection.title = cleanTitle(mutation.title, 'a collection title');
      break;
    }
    case 'reclassify': {
      if (!mutation.collectionKind) throw new CatalogError('choose event or handbook', 400);
      collection.kind = mutation.collectionKind;
      collection.seriesId = seriesFor(mutation.collectionKind);
      break;
    }
    case 'reject': {
      collection.reviewState = 'rejected';
      collection.rejectedAt = mutation.now;
      collection.rejectedBy = mutation.actorId;
      break;
    }
    case 'reopen': {
      collection.reviewState = 'proposed';
      collection.confirmedAt = null;
      collection.confirmedBy = null;
      collection.rejectedAt = null;
      collection.rejectedBy = null;
      break;
    }
    case 'merge': {
      const target = next.collections.find((entry) => entry.id === mutation.targetCollectionId);
      if (!target) throw new CatalogError('choose the collection to merge into', 400);
      if (target.id === collection.id) throw new CatalogError('a collection cannot merge into itself', 400);
      if (target.reviewState === 'merged' || target.reviewState === 'rejected') {
        throw new CatalogError('the target collection is not in the review', 409);
      }
      const sourceSketches = next.sketches.filter((sketch) => sketch.collectionId === collection.id);
      const collisions = sourceSketches
        .filter((sketch) => next.sketches.some((other) => other.collectionId === target.id && other.code === sketch.code))
        .map((sketch) => sketch.code);
      if (collisions.length > 0) {
        throw new CatalogError(`these sketch codes already exist in ${target.title}: ${collisions.join(', ')}`, 409);
      }
      for (const sketch of sourceSketches) {
        sketch.collectionId = target.id;
        sketch.updatedAt = mutation.now;
        movedSketchIds.push(sketch.id);
      }
      collection.reviewState = 'merged';
      collection.mergedIntoId = target.id;
      counterpartId = target.id;
      break;
    }
    case 'split': {
      const ids = [...new Set(mutation.sketchIds ?? [])];
      if (ids.length === 0) throw new CatalogError('choose at least one sketch to move', 400);
      const selected = ids.map((id) => next.sketches.find((sketch) => sketch.id === id));
      if (selected.some((sketch) => !sketch || sketch.collectionId !== collection.id)) {
        throw new CatalogError('every sketch must currently belong to this collection', 400);
      }
      const title = cleanTitle(mutation.newTitle, 'a title for the new collection');
      const slug = kebab(mutation.newSlug?.trim() || `${collection.slug}-${barrierWord(title)}-${next.collections.length + 1}`);
      if (next.collections.some((entry) => entry.slug === slug)) {
        throw new CatalogError('a collection already uses that slug', 409);
      }
      const created: VideoCollection = {
        id: collectionId(slug),
        seriesId: collection.seriesId,
        slug,
        title,
        // A split is a human act, so there is no archive proposal to preserve.
        // The source label records where the sketches came from instead.
        proposedTitle: title,
        proposedKind: collection.kind,
        reviewState: 'confirmed',
        mergedIntoId: null,
        rejectedAt: null,
        rejectedBy: null,
        subtitle: null,
        description: null,
        eventYear: collection.eventYear,
        kind: collection.kind,
        confirmedAt: mutation.now,
        confirmedBy: mutation.actorId,
        sourceLabel: `split from ${collection.proposedTitle}`,
        state: 'draft',
        publishedAt: null,
        publishedBy: null,
      };
      next.collections.push(created);
      counterpartId = created.id;
      for (const sketch of selected) {
        if (!sketch) continue;
        sketch.collectionId = created.id;
        sketch.updatedAt = mutation.now;
        movedSketchIds.push(sketch.id);
      }
      break;
    }
    default:
      throw new CatalogError('unknown collection action', 400);
  }

  const decision: VideoCollectionDecision = {
    id: `cd-${mutation.action}-${collection.id}-${next.collectionDecisions.length + 1}`,
    action: mutation.action,
    collectionId: collection.id,
    counterpartId,
    actorId: mutation.actorId,
    decidedAt: mutation.now,
    note: mutation.note?.trim() || null,
    before,
    after: collectionSnapshot(collection),
    movedSketchIds,
    undoneAt: null,
    undoneBy: null,
  };
  next.collectionDecisions.push(decision);
  return next;
}

/** A slug-safe word from the new title, so a split gets a stable, readable id. */
function barrierWord(title: string): string {
  return kebab(title).split('-').slice(0, 3).join('-') || 'part';
}

/**
 * Reverses the most recent open decision for its collection. Undo is a stack:
 * a later decision must be undone first, so the restored snapshot cannot skip
 * over an edit it never saw.
 */
export function applyCollectionUndo(
  next: VideoCatalogState,
  decisionId: string,
  actorId: string,
  now: string,
): VideoCatalogState {
  next.collectionDecisions ??= [];
  const decision = next.collectionDecisions.find((entry) => entry.id === decisionId);
  if (!decision) throw new CatalogError('unknown decision', 404);
  if (decision.undoneAt) throw new CatalogError('that decision was already undone', 409);
  const later = next.collectionDecisions.find(
    (entry) => entry.collectionId === decision.collectionId && !entry.undoneAt && entry.decidedAt > decision.decidedAt,
  );
  if (later) {
    throw new CatalogError(`undo “${later.action}” first — it was decided after this one`, 409);
  }
  const collection = next.collections.find((entry) => entry.id === decision.collectionId);
  if (!collection) throw new CatalogError('the collection no longer exists', 404);

  if (decision.action === 'merge') {
    for (const sketchRowId of decision.movedSketchIds) {
      const sketch = next.sketches.find((entry) => entry.id === sketchRowId);
      if (!sketch) throw new CatalogError('a moved sketch no longer exists', 409);
      if (sketch.collectionId !== decision.counterpartId) {
        throw new CatalogError('a moved sketch has been filed elsewhere since; undo is no longer safe', 409);
      }
      sketch.collectionId = decision.collectionId;
      sketch.updatedAt = now;
    }
  }

  if (decision.action === 'split') {
    const created = next.collections.find((entry) => entry.id === decision.counterpartId);
    if (!created) throw new CatalogError('the split collection no longer exists', 409);
    if (created.state === 'published') throw new CatalogError('unpublish the split collection before undoing the split', 409);
    const remaining = next.sketches.filter((sketch) => sketch.collectionId === created.id);
    if (remaining.some((sketch) => !decision.movedSketchIds.includes(sketch.id))) {
      throw new CatalogError('the split collection has gained sketches since; undo is no longer safe', 409);
    }
    for (const sketch of remaining) {
      sketch.collectionId = decision.collectionId;
      sketch.updatedAt = now;
    }
    next.collections = next.collections.filter((entry) => entry.id !== created.id);
  }

  restoreCollection(collection, decision.before);
  decision.undoneAt = now;
  decision.undoneBy = actorId;
  return next;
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
