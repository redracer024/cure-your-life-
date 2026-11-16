// Parsers for the archive's own evidence sources.
//
// They are read as separate evidence, never merged into "the truth":
//
//   completed_videos.txt  -> a generation task and its result URL exist
//   batch_state.json      -> a prompt slot exists, with a status and maybe a task id
//   prompts.txt           -> the prompt list, when no state file survives
//
// The export can lag the state file, the state file can hold slots the export
// never mentions, and a slot can be `in_progress` (a task) or `pending` (not
// even that). Nothing here decides what a clip *depicts*; that is the review
// queue's job.
//
// A block's identity comes from its first line. Three shapes exist in the
// archive and all three are parsed, because a batch type that is not parsed is
// a batch that silently imports as nothing:
//
//   SALEM-01 WHITE KNIGHT | …        event code plus subject label
//   [hypervigilant-one-b01-v01] …    handbook chapter
//   [HOA_01_CONTROLLER_…] …          event code in bracket form
//
// A block with no reference at all (e.g. `[02_THE_APPLE_MICROMANAGER_10s]`) is
// kept as an unlabelled block with its raw text, never dropped and never given
// an invented series.

import {
  parseBracketTag,
  parseChapterHeader,
  parseEventCode,
  parseEventReferences,
  parseHandbookTag,
  parseLeadingReference,
  type ChapterReference,
  type EventReference,
  type HandbookReference,
  type Reference,
} from './series';

export interface ExportSketchReference {
  series: string;
  code: string;
  number: number;
  label: string;
  /** True when the reference leads the block; false when it is glued mid-body. */
  leading: boolean;
}

export interface ExportBlock {
  submissionNumber: number;
  /** The raw first line, for the import row's `rawText`. */
  rawFirstLine: string;
  body: string;
  taskId: string | null;
  url: string | null;
  /** Every event reference in the block (`SALEM-25` + `TITANIC-01` is two). */
  sketches: ExportSketchReference[];
  /** Event references in their general form, in the order they appear. */
  events: EventReference[];
  /** The block's own leading reference, event or handbook. */
  reference: Reference | null;
  /** A handbook tag anywhere in the block, or the leading one. */
  handbook: HandbookReference | null;
  /** `Pattern / Guide chapter NN`, the code-less chapter batches. */
  chapter: ChapterReference | null;
  /** The verbatim tag, for matching a filename against this block. */
  tag: string | null;
}

export interface StateSlot {
  submissionNumber: number;
  prompt: string;
  taskId: string | null;
  status: string | null;
}

export interface ParsedCompletedExport {
  blocks: ExportBlock[];
  /** Blocks with no reference at all in their first line. */
  unlabelledBlocks: number;
  eventBlocks: number;
  handbookBlocks: number;
  chapterBlocks: number;
}

const BLOCK_HEADER = /^Prompt (\d+):[ \t]?/gm;
const TASK_ID = /Task ID:\s*(\S+)/;
const RESULT_URL = /URL:\s*(\S+)/;

/** The tag a block leads with, verbatim, without its brackets. */
function leadingBracketTag(line: string): string | null {
  const match = /^\s*\[([^\]]{2,160})\]/.exec(line);
  return match ? match[1].trim() : null;
}

/**
 * The handbook tag in a block. Handbook prompts always bracket their tag; the
 * leading bracket is checked first and any later bracket is a fallback, so a
 * handbook block whose first line begins with a sentence still resolves.
 */
export function handbookTagOf(body: string): HandbookReference | null {
  const firstLine = body.split('\n')[0] ?? '';
  const leading = leadingBracketTag(firstLine);
  const leadingParsed = leading ? parseHandbookTag(leading) : null;
  if (leadingParsed) return leadingParsed;
  for (const match of firstLine.matchAll(/\[([^\]]{2,160})\]/g)) {
    const parsed = parseHandbookTag(match[1]);
    if (parsed) return parsed;
  }
  return null;
}

/** The leading reference of a single prompt, event or handbook. */
export function parseLeadingReferenceOf(text: string): Reference | null {
  const leading = parseLeadingReference(text);
  if (leading) return leading;
  const handbook = handbookTagOf(text);
  if (handbook) return handbook;
  return parseChapterHeader(text);
}

export function parseCompletedExport(text: string): ParsedCompletedExport {
  const blocks: ExportBlock[] = [];
  const headers = [...text.matchAll(BLOCK_HEADER)];
  let unlabelledBlocks = 0;
  let eventBlocks = 0;
  let handbookBlocks = 0;
  let chapterBlocks = 0;

  for (let i = 0; i < headers.length; i += 1) {
    const header = headers[i];
    const start = (header.index ?? 0) + header[0].length;
    const end = i + 1 < headers.length ? headers[i + 1].index ?? text.length : text.length;
    const body = text.slice(start, end).trimEnd();
    const firstLine = body.split('\n')[0] ?? '';

    const events = parseEventReferences(firstLine);
    const handbook = handbookTagOf(firstLine);
    const chapter = parseChapterHeader(firstLine);
    const reference: Reference | null = handbook ?? events[0] ?? chapter ?? parseBracketTag(firstLine) ?? null;

    if (events.length === 0 && !handbook && !chapter) unlabelledBlocks += 1;
    if (handbook) handbookBlocks += 1;
    else if (events.length > 0) eventBlocks += 1;
    else if (chapter) chapterBlocks += 1;

    const sketches: ExportSketchReference[] = events.map((event, index) => ({
      series: event.prefix,
      number: Number(event.number.replace(/[^0-9]/g, '')) || 0,
      code: event.code,
      label: event.label,
      leading: index === 0,
    }));

    blocks.push({
      submissionNumber: Number(header[1]),
      rawFirstLine: firstLine.trim(),
      body,
      taskId: TASK_ID.exec(body)?.[1] ?? null,
      url: RESULT_URL.exec(body)?.[1] ?? null,
      sketches,
      events,
      reference,
      handbook,
      chapter,
      tag: handbook?.tag ?? (reference?.kind === 'event' ? reference.code : null),
    });
  }

  return { blocks, unlabelledBlocks, eventBlocks, handbookBlocks, chapterBlocks };
}

/**
 * The reference a piece of text *starts* with, if any. A state-file slot
 * carries the full prompt and no reference field, so this is the only way to
 * learn which sketch a slot describes without inferring from prose.
 */
export function parseLeadingSketchReference(text: string): ExportSketchReference | null {
  const reference = parseLeadingReference(text);
  if (!reference || reference.kind !== 'event') return null;
  return {
    series: reference.prefix,
    number: Number(reference.number.replace(/[^0-9]/g, '')) || 0,
    code: reference.code,
    label: reference.label,
    leading: true,
  };
}

export function parseBatchState(raw: unknown): StateSlot[] {
  if (!raw || typeof raw !== 'object') return [];
  const slots: StateSlot[] = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const number = Number(key);
    if (!Number.isFinite(number)) continue;
    const slot = (value ?? {}) as Record<string, unknown>;
    slots.push({
      submissionNumber: number,
      prompt: typeof slot.prompt === 'string' ? slot.prompt : '',
      taskId: typeof slot.id === 'string' && slot.id.length > 0 ? slot.id : null,
      status: typeof slot.status === 'string' && slot.status.length > 0 ? slot.status : null,
    });
  }
  return slots.sort((a, b) => a.submissionNumber - b.submissionNumber);
}

/**
 * `prompts.txt` is one prompt per line. It is the weakest evidence — it proves
 * a prompt exists, not that it was ever submitted — so its slots carry no task
 * id and no status.
 */
export function parsePromptsFile(text: string): StateSlot[] {
  return text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((prompt, index) => ({ submissionNumber: index + 1, prompt, taskId: null, status: null }));
}

export { parseEventCode, parseHandbookTag };
