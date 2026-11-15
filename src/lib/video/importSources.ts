// Parsers for the two archive evidence sources.
//
// They are read as separate evidence, never merged into "the truth":
//
//   completed_videos.txt  -> a generation task and its result URL exist
//   batch_state.json      -> a prompt slot exists, with a status and maybe a task id
//
// The export can lag the state file, the state file can hold slots the export
// never mentions, and a slot can be `in_progress` (a task) or `pending` (not
// even that). Nothing here decides what a clip *depicts*; that is the review
// queue's job.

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
  sketches: ExportSketchReference[];
}

export interface StateSlot {
  submissionNumber: number;
  prompt: string;
  taskId: string | null;
  status: string | null;
}

export interface ParsedCompletedExport {
  blocks: ExportBlock[];
  /** Blocks whose first line is not a `SERIES-NN LABEL | …` sketch at all. */
  unlabelledBlocks: number;
}

const BLOCK_HEADER = /^Prompt (\d+):[ \t]?/gm;
const TASK_ID = /Task ID:\s*(\S+)/;
const RESULT_URL = /URL:\s*(\S+)/;

// `SALEM-01 WHITE KNIGHT |`, `TITANIC-12 OVER RESPONSIBLE |`, and the merged
// `…flies awayTITANIC-01 WHITE KNIGHT |` that #54 contains. The series token is
// two or more uppercase letters, the number is at least two digits, and the
// label runs up to the first pipe. No label in the archive contains a pipe.
//
// The reference may be glued to the previous word (`awayTITANIC-01`, no space
// and therefore no word boundary), so the left guard is a lookbehind on an
// uppercase/digit character rather than `\b`. `\b` is why a first pass found
// only the leading reference and silently dropped #54's second sketch.
const SKETCH_REFERENCE = /(?<![A-Z0-9])([A-Z][A-Z ]{2,30}?)-(\d{2,3})\s+([A-Z][A-Z0-9 &'\-]{1,60}?)\s*\|/g;

export function parseCompletedExport(text: string): ParsedCompletedExport {
  const blocks: ExportBlock[] = [];
  const headers = [...text.matchAll(BLOCK_HEADER)];
  let unlabelledBlocks = 0;

  for (let i = 0; i < headers.length; i += 1) {
    const header = headers[i];
    const start = (header.index ?? 0) + header[0].length;
    const end = i + 1 < headers.length ? headers[i + 1].index ?? text.length : text.length;
    const body = text.slice(start, end).trimEnd();
    const referenceStart = start;
    const sketches: ExportSketchReference[] = [];

    SKETCH_REFERENCE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = SKETCH_REFERENCE.exec(body)) !== null) {
      const rawSeries = match[1].trim().toUpperCase();
      const leading = match.index <= 1 && referenceStart >= 0;
      sketches.push({
        series: rawSeries,
        number: Number(match[2]),
        code: `${rawSeries}-${match[2]}`,
        label: match[3].trim().replace(/\s+/g, ' '),
        leading,
      });
    }

    const firstLine = body.split('\n')[0] ?? '';
    if (sketches.length === 0) unlabelledBlocks += 1;

    blocks.push({
      submissionNumber: Number(header[1]),
      rawFirstLine: firstLine.trim(),
      body,
      taskId: TASK_ID.exec(body)?.[1] ?? null,
      url: RESULT_URL.exec(body)?.[1] ?? null,
      sketches,
    });
  }

  return { blocks, unlabelledBlocks };
}

/**
 * The sketch reference a piece of text *starts* with, if any. A state-file slot
 * carries the full prompt and no sketch field, so this is the only way to learn
 * which sketch a slot describes without inferring from prose.
 */
export function parseLeadingSketchReference(text: string): ExportSketchReference | null {
  const trimmed = text.trimStart();
  const re = new RegExp(SKETCH_REFERENCE.source, 'g');
  const match = re.exec(trimmed);
  if (!match || match.index !== 0) return null;
  const series = match[1].trim().toUpperCase();
  return {
    series,
    number: Number(match[2]),
    code: `${series}-${match[2]}`,
    label: match[3].trim().replace(/\s+/g, ' '),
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

/** Series prefix → the collection it belongs to, when this slice models it. */
export const SERIES_COLLECTIONS: Record<string, { slug: string; title: string; subtitle: string; eventYear: number }> = {
  SALEM: {
    slug: 'salem-witch-trials',
    title: 'The Salem Witch Trials',
    subtitle: 'Twenty-five sketches, one gallows',
    eventYear: 1692,
  },
  TITANIC: {
    slug: 'sinking-of-the-titanic',
    title: 'The Sinking of the Titanic',
    subtitle: 'Twenty-five sketches, one iceberg',
    eventYear: 1912,
  },
};

export function isModelledSeries(series: string): boolean {
  return Object.prototype.hasOwnProperty.call(SERIES_COLLECTIONS, series);
}
