// Facing-page pagination, as a pure packer.
//
// The Atlas splits one chapter once, at a block boundary near the middle, and
// lets the spread grow as tall as the chapter needs. That is the rule this file
// keeps — never break inside a sentence if a sentence boundary can be used
// instead — and extends from two pages to as many pages as the chapter takes.
//
// Nothing here measures anything or touches the DOM. The caller supplies the
// measured height of each block and a function that measures a text prefix;
// that keeps the packing decisions testable and keeps every measurement in one
// place. The contract the caller must honour:
//
//   • a block is placed whole whenever it fits;
//   • an atomic block (plate, note, balloon, stamp, invoice, opening, colophon)
//     is never split, ever;
//   • a heading is never the last thing on a page;
//   • a paragraph longer than the space left is split at a sentence end, then
//     at a word, then (only if unavoidable) is left to overflow and reported;
//   • a table is split between ROWS, never inside one, and its header row is
//     printed again on the page that continues it. A comparison table that
//     cannot fit a leaf is not a reason to clip three columns into one.

export interface PlanBlock {
  key: string;
  /** Manuscript unit this block prints, or -1 for the chapter's own apparatus. */
  unit: number;
  /** Measured height in CSS pixels, margins included by the caller. */
  height: number;
  atomic: boolean;
  keepWithNext: boolean;
  /**
   * The block's own top margin, measured on the real page. It is already
   * included in the advance from the previous block, but a block that starts a
   * page has no previous block to collapse against, so the page must pay it
   * itself. Charging it only at the top of a page keeps packing exact in the
   * middle of a page and stops a section head (2.3em of air) from being the
   * thing that pushes the page over its measured height.
   */
  leadIn?: number;
  /** Prose kinds only: a string that may be split. */
  text: string | null;
  /**
   * Table kinds only: the header row and the body rows. A table is never split
   * inside a row; rows move to the next page whole and the head comes with
   * them.
   *
   * The three heights are measured once, on the real page, by the caller:
   * `headHeight` (top padding, border and the header row), one height per body
   * row, and `tail` (the table's bottom padding and border). A continuation is
   * then the head plus a run of rows, counted, not guessed.
   */
  table?: { head: string[]; rows: string[][]; headHeight: number; rowHeights: number[]; tail: number };
  /**
   * Height of the footnote this block carries, if any. It is taken out of the
   * page's type area and returned to the note band at the foot of the page, so
   * the anchor and its note can never be on different pages and the page itself
   * is the same height whether or not it carries apparatus.
   */
  noteHeight?: number;
}

export interface FragmentRef {
  block: string;
  unit: number;
  /** 0 for a whole block, then 1, 2… for successive pieces of a split block. */
  part: number;
  /** Set only when the block was split. */
  text: string | null;
  /** Body rows this piece of a table carries, when the block is a table. */
  rows?: string[][];
}

export interface PagePlan {
  fragments: FragmentRef[];
  /** Height used by text, for diagnostics. */
  used: number;
  /** Height handed to the note band at the foot of this page. */
  reserved: number;
}

export interface PackOptions {
  pageHeight: number;
  /** Gap added after every block. */
  gap: number;
  lineHeight: number;
  /** Do not split a paragraph if fewer lines than this would be left behind. */
  minLines: number;
  /**
   * Space the note band costs beyond the notes themselves (its rule and
   * lead-in). Charged once on any page that carries a note, because the type
   * area is shortened by the same amount on that page.
   */
  noteChrome?: number;
  /** Height of `text` rendered as fragment `block`. */
  measure: (block: PlanBlock, text: string) => number;
}

export interface PackResult {
  pages: PagePlan[];
  /** Blocks that could not be made to fit; empty in a healthy build. */
  overflow: string[];
  /** Blocks that were split across a page boundary. */
  splits: { block: string; part: number; at: number }[];
}

/** Sentence ends, then word ends, ascending. Both keep the separator in the head. */
export function breakCandidates(text: string): { sentence: number[]; word: number[] } {
  const sentence: number[] = [];
  const sentencePattern = /[.!?]+["”’')\]]*\s+/g;
  for (let match = sentencePattern.exec(text); match; match = sentencePattern.exec(text)) {
    sentence.push(match.index + match[0].length);
  }
  const trimmed = text.trimEnd().length;
  if (trimmed > 0) sentence.push(trimmed);

  const word: number[] = [];
  const wordPattern = /\s+/g;
  for (let match = wordPattern.exec(text); match; match = wordPattern.exec(text)) {
    word.push(match.index + match[0].length);
  }
  if (trimmed > 0 && word[word.length - 1] !== trimmed) word.push(trimmed);

  return { sentence: dedupe(sentence), word: dedupe(word) };
}

function dedupe(values: number[]): number[] {
  const out: number[] = [];
  for (const value of values) {
    if (value > 0 && out[out.length - 1] !== value) out.push(value);
  }
  return out;
}

/** Largest candidate not above `limit`, by binary search. */
function largestAtMost(candidates: readonly number[], text: string, measure: (t: string) => number, limit: number): number {
  let low = 0;
  let high = candidates.length - 1;
  let best = 0;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const cut = candidates[mid];
    if (measure(text.slice(0, cut)) <= limit) {
      best = cut;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

/**
 * The longest piece of `text` that fits in `limit`, preferring a sentence end.
 * A sentence end is used when it fills at least half the space offered, so a
 * split does not leave a page mostly empty; otherwise the last word boundary is
 * used. Returns 0 when not even one word fits.
 */
export function fitPrefix(
  text: string,
  limit: number,
  measure: (t: string) => number,
  candidates = breakCandidates(text),
): number {
  if (limit <= 0) return 0;
  const sentenceCut = largestAtMost(candidates.sentence, text, measure, limit);
  if (sentenceCut >= limit * 0.5) return sentenceCut;
  const wordCut = largestAtMost(candidates.word, text, measure, limit);
  return wordCut;
}

export function paginate(source: readonly PlanBlock[], options: PackOptions): PackResult {
  const pages: PagePlan[] = [];
  const overflow: string[] = [];
  const splits: { block: string; part: number; at: number }[] = [];
  // The queue grows when a paragraph is split: the remainder is queued behind
  // the block it came from, so order is never disturbed.
  const blocks: PlanBlock[] = [...source];

  let current: PagePlan = { fragments: [], used: 0, reserved: 0 };
  pages.push(current);

  const parts = new Map<string, number>();
  const nextPart = (key: string): number => {
    const value = parts.get(key) ?? 0;
    parts.set(key, value + 1);
    return value;
  };

  const push = (block: PlanBlock, text: string | null): number => {
    const part = text === null ? 0 : nextPart(block.key);
    const height = text === null ? block.height : options.measure(block, text);
    // A block that opens a page pays its own top margin; one that follows a
    // block has already had it folded into the advance.
    const opening = current.fragments.length === 0;
    current.fragments.push({
      block: block.key,
      unit: block.unit,
      part,
      text,
      // A table placed whole is still carried as rows, so the integrity stream
      // sees the same cells whether it took one page or three.
      ...(block.table && text === null ? { rows: block.table.rows } : {}),
    });
    current.used += height + options.gap + (opening ? (block.leadIn ?? 0) : 0);
    current.reserved += block.noteHeight ?? 0;
    return part;
  };

  /**
   * A block printed whole. It still carries its OWN text: a remainder queued by
   * a split is a block of its own, and printing it through the block's node
   * (which knows only the manuscript unit) would print the whole passage a
   * second time on the next page.
   */
  const pushWhole = (block: PlanBlock): number => {
    const part = nextPart(block.key);
    const opening = current.fragments.length === 0;
    current.fragments.push({
      block: block.key,
      unit: block.unit,
      part,
      text: block.text,
      ...(block.table ? { rows: block.table.rows } : {}),
    });
    current.used += block.height + options.gap + (opening ? (block.leadIn ?? 0) : 0);
    current.reserved += block.noteHeight ?? 0;
    return part;
  };

  /**
   * Height of a table piece: the head (repeated on a continuation page) plus
   * the rows it carries, plus the table's own bottom edge.
   */
  const tableHeight = (block: PlanBlock, rowCount: number): number => {
    const table = block.table;
    if (!table) return block.height;
    let height = table.headHeight + table.tail;
    for (let row = 0; row < Math.min(rowCount, table.rowHeights.length); row += 1) {
      height += table.rowHeights[row] ?? 0;
    }
    // No per-row metrics (a caller that only supplied a total): scale the
    // measured total by the share of rows being set, which is the honest
    // approximation available.
    if (table.rowHeights.length === 0 && table.rows.length > 0) {
      return (block.height * Math.min(rowCount + 1, table.rows.length + 1)) / (table.rows.length + 1);
    }
    return height;
  };

  /** A piece of a table: its head comes from the block, its body is a slice. */
  const pushTable = (block: PlanBlock, rows: string[][]): number => {
    const part = nextPart(block.key);
    const height = tableHeight(block, rows.length);
    const opening = current.fragments.length === 0;
    current.fragments.push({ block: block.key, unit: block.unit, part, text: null, rows });
    current.used += height + options.gap + (opening ? (block.leadIn ?? 0) : 0);
    current.reserved += block.noteHeight ?? 0;
    return part;
  };

  const remaining = () =>
    options.pageHeight -
    current.used -
    current.reserved -
    (current.reserved > 0 ? (options.noteChrome ?? 0) : 0);
  const pageEmpty = () => current.fragments.length === 0;
  const newPage = () => {
    current = { fragments: [], used: 0, reserved: 0 };
    pages.push(current);
  };

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index] as PlanBlock;
    const leadIn = pageEmpty() ? (block.leadIn ?? 0) : 0;
    const needed = block.height + leadIn + options.gap + (block.noteHeight ?? 0);

    // A heading must not be orphaned: look one block ahead.
    if (block.keepWithNext && !pageEmpty() && remaining() < needed) {
      newPage();
    }
    if (block.keepWithNext) {
      const next = blocks[index + 1];
      if (next) {
        const pair =
          needed +
          Math.min(
            next.height + options.gap + (next.noteHeight ?? 0),
            options.lineHeight * options.minLines + (next.noteHeight ?? 0),
          );
        if (!pageEmpty() && remaining() < pair) newPage();
      }
    }

    if (needed <= remaining()) {
      pushWhole(block);
      continue;
    }

    // A table that does not fit is continued by rows. The header row is
    // printed again with them, so the continuation is readable on its own.
    if (block.table && block.table.rows.length > 0) {
      const table = block.table;
      let fit = 0;
      let low = 0;
      let high = table.rows.length;
      while (low <= high) {
        const mid = (low + high) >> 1;
        if (tableHeight(block, mid) + options.gap + (block.noteHeight ?? 0) <= remaining()) {
          fit = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      if (fit === 0) {
        if (pageEmpty()) {
          // Not even the head and one row fit an empty page. Print one row and
          // report it: cutting three columns is worse than a long page.
          fit = 1;
          overflow.push(block.key);
        } else {
          newPage();
          index -= 1;
          continue;
        }
      }
      pushTable(block, table.rows.slice(0, fit));
      const rest = table.rows.slice(fit);
      if (rest.length > 0) {
        newPage();
        blocks.splice(index + 1, 0, {
          ...block,
          table: {
            head: table.head,
            rows: rest,
            headHeight: table.headHeight,
            rowHeights: table.rowHeights.slice(fit),
            tail: table.tail,
          },
        });
      }
      continue;
    }

    if (block.atomic || !block.text) {
      if (pageEmpty()) {
        // Taller than any page: nothing can be done without splitting it, and
        // splitting a plate or a stamp is worse than a page that overruns.
        pushWhole(block);
        overflow.push(block.key);
        newPage();
        continue;
      }
      newPage();
      index -= 1;
      continue;
    }

    const text = block.text;
    const limitLines = options.minLines * options.lineHeight;
    const canSplitHere = !pageEmpty() && remaining() >= limitLines;

    if (!canSplitHere) {
      if (pageEmpty()) {
        // The paragraph alone is taller than a page: split it regardless.
        const limit = options.pageHeight - options.gap - (block.noteHeight ?? 0);
        let cut = fitPrefix(text, limit, (t) => options.measure(block, t));
        if (cut <= 0) cut = firstWord(text);
        if (cut <= 0) {
          push(block, text);
          overflow.push(block.key);
          newPage();
          continue;
        }
        if (cut >= text.length) {
          // The probe says the whole text fits in the space the block
          // measurement said it did not: the two instruments disagree by a
          // hair. Set it whole — re-queueing the empty remainder would print
          // the block again on the next page, whole, beside its first piece.
          pushWhole(block);
          continue;
        }
        const part = push(block, text.slice(0, cut));
        splits.push({ block: block.key, part, at: cut });
        newPage();
        // Re-queue the rest as its own block, measured whole here and split on
        // the next pass if it is still too tall.
        const rest = text.slice(cut);
        const restBlock: PlanBlock = { ...block, key: block.key, height: options.measure(block, rest), text: rest, leadIn: 0 };
        blocks.splice(index + 1, 0, restBlock);
        continue;
      }
      newPage();
      index -= 1;
      continue;
    }

    const limit = remaining() - options.gap;
    const cut = fitPrefix(text, limit, (t) => options.measure(block, t));
    if (cut <= 0) {
      newPage();
      index -= 1;
      continue;
    }
    if (cut >= text.length) {
      // As above: the instruments disagree by a hair, so the text that fits
      // is the whole text. Setting it whole keeps every unit exactly once.
      pushWhole(block);
      continue;
    }
    const piece = push(block, text.slice(0, cut));
    splits.push({ block: block.key, part: piece, at: cut });
    newPage();
    const rest = text.slice(cut);
    const restBlock: PlanBlock = { ...block, key: block.key, height: options.measure(block, rest), text: rest, leadIn: 0 };
    blocks.splice(index + 1, 0, restBlock);
  }

  // A trailing empty page is not a page.
  while (pages.length > 1 && pages[pages.length - 1].fragments.length === 0) pages.pop();

  return { pages, overflow, splits };
}

function firstWord(text: string): number {
  const match = /\S+\s*/.exec(text);
  return match ? match[0].length : 0;
}

/** Every page's text for one unit, in page order — the integrity check's input. */
export function textByUnit(pages: readonly PagePlan[], blocks: readonly PlanBlock[]): Map<number, string> {
  const byKey = new Map(blocks.map((block) => [block.key, block]));
  const out = new Map<number, string>();
  for (const page of pages) {
    for (const fragment of page.fragments) {
      const block = byKey.get(fragment.block);
      if (!block || block.unit < 0) continue;
      // A table prints as cells, not as a text run: its contribution to the
      // integrity stream is the serialization of the rows on this page.
      const piece = fragment.rows
        ? fragment.rows.map((row) => row.join(' · ')).join(' | ')
        : (fragment.text ?? block.text ?? '');
      out.set(fragment.unit, (out.get(fragment.unit) ?? '') + piece);
    }
  }
  return out;
}
