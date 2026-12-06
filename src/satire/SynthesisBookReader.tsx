// The facing-page edition of the Annotated Edition.
//
// Same manuscript, same chapter, same edition file as `/satire/synthesis` — a
// second *setting* of the same text, kept beside it so the two can be read and
// compared. Nothing here authors prose.
//
// What is different from the single-column edition, and why:
//
//   • Pages are real. A chapter is measured block by block and packed into
//     pages by `bookPagination`, so a long manuscript turns pages instead of
//     becoming one tall sheet, and a paragraph split across a page break is cut
//     at a sentence end, never mid-word.
//   • The place is stored as (chapter, unit), not as a page number. Page
//     numbers are a property of the current type size and page geometry; the
//     unit is a property of the manuscript.
//   • The edition's notes are footnotes on the page that carries their anchor.
//     A facing page has no room for a side register at a readable measure, and
//     a footnote is the more honest form for editorial voice.
//   • The chapter spine is compact and expands over the desk, so the spread
//     keeps the width it needs for a 58–68 character measure.
//   • A handbook clip is a motion plate, never a chapter page: it prints on a
//     wide leaf ahead of the chapter, so the chapter still opens on its own
//     heading and its own first text.
//
// Deliberate limits, stated in the reader itself: an unpublished manuscript is
// readable in every build from the draft registry, and its real editorial
// stage is printed beside it; the notes are the edition's voice, not the
// manuscript's; the gauge is drawn, not measured.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Book } from '../compare/twoBooks';
import type { ManuscriptChapter } from '../compare/compareData';
import type { ChapterUnit } from './satireReader';
import { ChapterDrawer, ChapterList } from './ChapterNav';
import { ReadingControls, ReaderState } from './ReadingControls';
import {
  chapterLabel,
  chapterUnits,
  isCue,
  isSpoken,
  railNumeral,
  targetChapterIndex,
  useLibraryBook,
  useSatireBook,
} from './satireReader';
import { argumentFor, editionFor, normalizeQuotes } from './synthesisEdition';
import { ChapterFilm } from './ChapterFilm';
import { filmForCardKey } from './chapterFilms';
import {
  chapterVideoForCardKey,
} from './handbookChapterVideos';
import { HandbookChapterVideo } from '../components/media/ChapterVideo';
import { balloonSet, BodyUnit, insertMap, noteMap, type NoteEntry } from './synthesisBlocks';
import { ManuscriptTable } from './ManuscriptTable';
import { paginate, textByUnit, type PagePlan, type PlanBlock } from './bookPagination';
import { READING_SCALE, readPlace, writePlace, useBookPreferences, storageScopeForGuide, type BookStorageScope } from './bookPrefs';
import { REVIEW_PENDING_STAGE_LABELS } from '../lib/patterns/editorialPromotion';
import './synthesis.css';
import './synthesis-book.css';

const SKIN = 'sat-book';
/** The text setting is the edition's own, so the two settings share markup. */
const TEXT = 'sat-syn';

type Mode = 'spread' | 'single' | 'mobile';

type Role = 'para' | 'spoken' | 'bullet' | 'cue' | 'subhead' | 'balloon' | 'insert' | 'table';

interface BlockSpec {
  key: string;
  unit: number;
  role: Role;
  /** Present only when the block may be split across a page break. */
  text: string | null;
  /**
   * Prose that is set whole: a paragraph carrying a footnote, which pagination
   * keeps atomic so that the note can stay on the page with its anchor. It is
   * still a paragraph — with a drop cap, and with its marker on the last line —
   * not an artifact rendered through `node`.
   */
  wholeText?: string | null;
  node: React.ReactNode;
  keepWithNext: boolean;
  note: { body: string; kind: string; number: number } | null;
  /** First prose block of the chapter: it carries the drop cap. */
  lead: boolean;
  side?: 'left' | 'right';
  /** Table blocks only: head and body rows, in manuscript order. */
  table?: { head: string[]; rows: string[][] };
}

interface Leaf {
  key: string;
  /**
   * `blank` is a guard leaf: a page of the book that is never printed, used
   * only where a composition needs the next leaf to start a fresh sheet.
   */
  kind: 'opening' | 'plan' | 'blank';
  plan: PagePlan | null;
  number: number;
}

/* ------------------------------------------------------------------ modes */

/** The nearest scrolling ancestor of the reader: the room it is printed in, or
 *  the document itself when the reader is a page of its own. */
function readerScroller(node: HTMLElement | null): HTMLElement | null {
  let element = node?.parentElement ?? null;
  while (element && element !== document.body) {
    const overflowY = window.getComputedStyle(element).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') return element;
    element = element.parentElement;
  }
  return null;
}

/** A page smaller than this is a slip, not a leaf. */
const MIN_TYPE_H = 296;
/** Taller windows get more desk around the book, not taller pages. */
const MAX_TYPE_H = 680;
/** Runhead, folio and the page's own padding: the page minus its type area. */
const PAGE_CHROME = 64;

/**
 * Set the page to the desk the reader actually has.
 *
 * `--book-type-h` used to be `100dvh - 246px`, which is the arithmetic of a
 * standalone route: inside the app shell the window also carries the site
 * header, the section strip and the footer, and inside the Handbook Library it
 * carries the room's own back-and-switch bar as well. The page was therefore
 * ~230px taller than the space it was painted into, so its foot — folio,
 * imprint, and the page turner under it — sat below the fold on a 1366×768
 * laptop and the reader had to scroll to turn a page.
 *
 * This measures the space between the top of the reader and the bottom of the
 * scrolling room (scroll-independent: both rects move together, so the room's
 * `scrollTop` is added back), takes out the reader's own chrome, and gives the
 * rest to the page. Resizing the window, switching view or opening another
 * chapter re-measures; the result feeds pagination, so the text is still packed
 * against the height it is actually printed at.
 */
function useFittedTypeHeight(
  rootRef: React.RefObject<HTMLDivElement | null>,
  mode: Mode,
  /** False while the reader is still a loading or missing-book state: the desk
   *  it will measure does not exist yet, and the ref is empty. */
  mounted: boolean,
): number | null {
  const [height, setHeight] = useState<number | null>(null);

  React.useLayoutEffect(() => {
    if (!mounted) return;
    if (mode === 'mobile') {
      setHeight(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const node = rootRef.current;
      if (!node) return;
      const scroller = readerScroller(node);
      const roomHeight = scroller ? scroller.clientHeight : window.innerHeight;
      const roomTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const scrolled = scroller ? scroller.scrollTop : window.scrollY;
      // Everything above the reader inside the room: the back-and-switch bar.
      const headSpace = node.getBoundingClientRect().top - roomTop + scrolled;
      const masthead = node.querySelector<HTMLElement>('.sat-book__masthead');
      const desk = node.querySelector<HTMLElement>('.sat-book__desk');
      const turner = node.querySelector<HTMLElement>('.sat-book__turner');
      const stage = node.querySelector<HTMLElement>('.sat-book__stage');
      const deskPad = desk
        ? (parseFloat(window.getComputedStyle(desk).paddingTop) || 0) +
          (parseFloat(window.getComputedStyle(desk).paddingBottom) || 0)
        : 0;
      const gaps = (stage ? parseFloat(window.getComputedStyle(stage).rowGap) || 0 : 0) * 2;
      const chrome =
        headSpace + (masthead?.offsetHeight ?? 0) + deskPad + (turner?.offsetHeight ?? 40) + gaps;
      const next = Math.round(
        Math.min(MAX_TYPE_H, Math.max(MIN_TYPE_H, roomHeight - chrome - PAGE_CHROME)),
      );
      setHeight((current) => (current === next ? current : next));
    };
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    // The first measurement runs before paint: the page is never painted at one
    // height and then re-set at another.
    measure();
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    const scroller = readerScroller(rootRef.current);
    if (observer && rootRef.current) {
      observer.observe(rootRef.current);
      if (scroller) observer.observe(scroller);
    }
    return () => {
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [mode, rootRef, mounted]);

  return height;
}

function useReaderMode(): Mode {
  const [mode, setMode] = useState<Mode>('spread');

  useEffect(() => {
    // The facing spread IS Book view. From 1024px the desk holds two leaves
    // (the shell caps the book at ~944px, so a 1280 laptop gets 466px a side);
    // a desktop reader is never quietly downgraded to one page. Narrower
    // windows show the same leaves one at a time — a single page is not a
    // different setting — and a phone gets the continuous column.
    const spread = window.matchMedia('(min-width: 1024px)');
    const single = window.matchMedia('(min-width: 700px)');
    const sync = () => setMode(spread.matches ? 'spread' : single.matches ? 'single' : 'mobile');
    sync();
    spread.addEventListener('change', sync);
    single.addEventListener('change', sync);
    return () => {
      spread.removeEventListener('change', sync);
      single.removeEventListener('change', sync);
    };
  }, []);

  return mode;
}

/* ----------------------------------------------------------------- blocks */

/**
 * One chapter as blocks, in manuscript order. The edition's inserts are blocks
 * of their own so the paginator can keep them whole; the notes are not blocks,
 * they are footnotes attached to a unit.
 */
function buildBlocks(
  units: readonly ChapterUnit[],
  edition: ReturnType<typeof editionFor>,
  chapter: ManuscriptChapter | null,
  draft: boolean,
  tone: 'satire' | 'recovery',
): BlockSpec[] {
  const notes = noteMap(units, edition);
  const inserts = insertMap(units, edition);
  const balloons = balloonSet(edition);
  const blocks: BlockSpec[] = [];
  let balloonsSeen = 0;
  let lead = true;

  // Footnote numbers follow the chapter's own reading order, so a note keeps
  // its number even when a different type size repaginates the chapter.
  const numbering = new Map<number, number>();
  let nextNote = 0;
  for (let index = 0; index < units.length; index += 1) {
    if (notes.has(index)) {
      nextNote += 1;
      numbering.set(index, nextNote);
    }
  }

  const noteFor = (unit: number): BlockSpec['note'] => {
    const entry: NoteEntry | undefined = notes.get(unit);
    const number = numbering.get(unit);
    if (!entry || !number) return null;
    return { body: entry.body, kind: entry.kind, number };
  };

  units.forEach((unit, index) => {
    const spoken = isSpoken(unit.text) && balloons.has(normalizeQuotes(unit.text));
    const side: 'left' | 'right' = balloonsSeen % 2 === 0 ? 'left' : 'right';
    if (spoken) balloonsSeen += 1;

    const key = `u${index}`;
    const note = noteFor(index);

    if (unit.kind === 'table') {
      // A table is never split by a page break inside a row: the packer moves
      // whole rows and repeats the header on the page that continues it, so
      // the three columns stay three columns.
      const rows = unit.rows ?? [];
      const head = rows[0] ?? [];
      blocks.push({
        key,
        unit: index,
        role: 'table',
        text: null,
        table: { head, rows: rows.slice(1) },
        node: <ManuscriptTable skin={TEXT} head={head} rows={rows.slice(1)} measureKey={key} />,
        keepWithNext: false,
        note,
        lead: false,
      });
    } else if (unit.kind === 'subhead') {
      blocks.push({
        key,
        unit: index,
        role: 'subhead',
        text: null,
        node: <BodyUnit skin={TEXT} unit={unit} balloon={false} side={side} terse={false} subheadLevel={2} />,
        keepWithNext: true,
        note,
        lead: false,
      });
    } else if (spoken) {
      blocks.push({
        key,
        unit: index,
        role: 'balloon',
        text: null,
        node: (
          <BodyUnit
            skin={TEXT}
            unit={unit}
            balloon
            side={side}
            terse={normalizeQuotes(unit.text).length <= 14}
          />
        ),
        keepWithNext: false,
        note,
        lead: false,
        side,
      });
    } else if (isCue(unit.text)) {
      blocks.push({
        key,
        unit: index,
        role: 'cue',
        text: null,
        node: <BodyUnit skin={TEXT} unit={unit} balloon={false} side={side} terse={false} />,
        keepWithNext: true,
        note,
        lead: false,
      });
    } else {
      // Bullets are short by construction; a split inside one would read as a
      // new list item, so only paragraphs and spoken lines may be split. A
      // block carrying a footnote is also kept whole: the note is set at the
      // foot of the page that carries its anchor, and splitting the block could
      // separate the two.
      const splittable = unit.kind === 'paragraph' && !isSpoken(unit.text) && !note;
      const role: Role = unit.kind === 'bullet' ? 'bullet' : 'para';
      blocks.push({
        key,
        unit: index,
        role,
        text: splittable ? unit.text : null,
        wholeText: !splittable && unit.kind === 'paragraph' && !isSpoken(unit.text) ? unit.text : null,
        node: <BodyUnit skin={TEXT} unit={unit} balloon={false} side={side} terse={false} />,
        keepWithNext: false,
        note,
        lead: lead && unit.kind === 'paragraph',
      });
      // The drop cap belongs to the chapter's OPENING passage, and only to it:
      // the first unit consumes the claim whatever it is, so a chapter that
      // opens with a table never drops a capital on its closing line.
      lead = false;
    }

    for (const [slot, node] of (inserts.get(index) ?? []).entries()) {
      blocks.push({
        key: `i${index}-${slot}`,
        unit: index,
        role: 'insert',
        text: null,
        node,
        keepWithNext: false,
        note: null,
        lead: false,
      });
    }
  });

  // The chapter's end is packed like any other block, so it shares the last
  // text leaf when there is room for it and takes a leaf of its own only when
  // there is not — never a forced blank page. Unit -1 marks blocks that are
  // the edition's, not the manuscript's: they carry no footnote and never
  // enter the integrity stream.
  if (chapter) {
    blocks.push({
      key: 'z-colophon',
      unit: -1,
      role: 'insert',
      text: null,
      node: <ChapterColophon chapter={chapter} edition={edition} draft={draft} tone={tone} />,
      keepWithNext: false,
      note: null,
      lead: false,
    });
  }

  // The edition's argument and its device open the first text leaf, ahead of
  // the manuscript. They are measured and packed like any other block, so a
  // tall window gives the text the room they leave and a short one turns the
  // page — while the opening leaf itself stays a title page: numeral, plate,
  // imprint. Unit -1 marks blocks that are the edition's, not the
  // manuscript's: they carry no footnote and never enter the integrity stream.
  if (edition && (edition.argument || edition.openingArtifact)) {
    const head: BlockSpec[] = [];
    if (edition.argument) {
      head.push({
        key: 'a-argument',
        unit: -1,
        role: 'para',
        text: null,
        node: (
          <p className={`${SKIN}__argument`}>
            <span>The edition’s argument</span>
            {edition.argument}
          </p>
        ),
        keepWithNext: true,
        note: null,
        lead: false,
      });
    }
    if (edition.openingArtifact) {
      head.push({
        key: 'a-artifact',
        unit: -1,
        role: 'insert',
        text: null,
        node: edition.openingArtifact,
        keepWithNext: false,
        note: null,
        lead: false,
      });
    }
    blocks.unshift(...head);
  }

  return blocks;
}

/** A paragraph fragment, with its manuscript attributes and any footnote marker. */
function ProsePiece({
  block,
  text,
  continued,
  marker,
}: {
  block: BlockSpec;
  text: string;
  continued: boolean;
  marker: React.ReactNode;
}) {
  const className = `${TEXT}__${block.role === 'spoken' ? 'spoken' : 'para'}`;
  return (
    <p
      className={`${className} ${SKIN}__piece${continued ? ` ${SKIN}__piece--continued` : ''}${
        block.lead && !continued ? ` ${SKIN}__piece--lead` : ''
      }`}
      data-ms-text={text}
      data-book-unit={block.unit}
    >
      {text}
      {marker}
    </p>
  );
}

/**
 * A block that prints in one piece. Prose prints as prose, with its reference
 * inline on the last line; anything else keeps its own markup, and its reference
 * hangs in the block's lower margin.
 */
function WholeBlock({ block, marker }: { block: BlockSpec; marker: React.ReactNode }) {
  if (block.wholeText) {
    return <ProsePiece block={block} text={block.wholeText} continued={false} marker={marker} />;
  }
  // A passage that fitted on its page is still a passage: printing its raw
  // node here dropped the piece wrapper, and with it the chapter's drop cap and
  // the paragraph's own spacing. Prose goes through the prose component whether
  // it took one piece or three.
  if (block.text !== null && block.role === 'para') {
    return <ProsePiece block={block} text={block.text} continued={false} marker={marker} />;
  }
  if (!marker) return <>{block.node}</>;
  return (
    <div className={`${SKIN}__anchor`} data-anchor={block.role} data-side={block.side}>
      {block.node}
      <span className={`${SKIN}__ref-hang`}>{marker}</span>
    </div>
  );
}

/* ------------------------------------------------------------ pagination */

interface Plan {
  leaves: PagePlan[];
  overflow: string[];
  ready: boolean;
  integrity: string;
  /**
   * The chapter this plan was packed from. A plan is never shown for a chapter
   * it was not measured against: between a chapter change and the re-pack, the
   * old pages are gone rather than briefly standing under the new title, so a
   * page turn can never be resolved against the previous chapter's geometry.
   */
  forChapter: string;
}

const EMPTY_PLAN: Plan = { leaves: [], overflow: [], ready: false, integrity: 'pending', forChapter: '' };

/**
 * What the reader is looking at, stored as manuscript position, never as a page.
 *
 * `block` is the manuscript block the page opens with, and `part` is which piece
 * of it. Both are properties of the manuscript, not of the page geometry, so a
 * re-set keeps the place. They are also both necessary: a unit can print as a
 * passage *and* as the edition's insert for that passage, and a paragraph can be
 * split across a page break — with only the unit, a page that continues a
 * passage, or a page that begins with an insert, resolves back to where the
 * passage started.
 */
type Place =
  | { kind: 'plate' | 'opening' | 'end' }
  | { kind: 'unit'; unit: number; block: string; part: number };

/**
 * Measure once, pack once.
 *
 * The measuring stage is a hidden copy of the type area at the same width and
 * the same type setting, so a height here is the height the block will take on
 * a page. It is measured after webfonts settle and on resize, because both
 * change every height on the page.
 */
function useBookPagination(
  blocks: readonly BlockSpec[],
  notes: readonly { unit: number }[],
  enabled: boolean,
  signature: string,
  chapterKey: string,
) {
  const measureRef = useRef<HTMLDivElement | null>(null);
  const probeRef = useRef<HTMLDivElement | null>(null);
  const noteProbeRef = useRef<HTMLDivElement | null>(null);
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN);
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    document.fonts?.ready.then(() => {
      if (live) setEpoch((value) => value + 1);
    });
    const onResize = () => setEpoch((value) => value + 1);
    window.addEventListener('resize', onResize);
    return () => {
      live = false;
      window.removeEventListener('resize', onResize);
    };
  }, [enabled]);

  useEffect(() => {
    setPlan((current) => ({ ...current, ready: false }));
  }, [signature]);

  useEffect(() => {
    if (!enabled) {
      setPlan(EMPTY_PLAN);
      return;
    }
    const host = measureRef.current;
    const probe = probeRef.current;
    const noteProbe = noteProbeRef.current;
    if (!host || !probe || !noteProbe) return;
    const pageHeight = probe.clientHeight;
    if (pageHeight < 120) return;

    // Footnotes are measured at the width of the band they will be set in, so
    // the space reserved for one is the space it actually takes.
    const noteHeights = new Map<number, number>();
    for (const note of notes) {
      const node = noteProbe.querySelector<HTMLElement>(`[data-note-unit="${note.unit}"]`);
      if (!node) return;
      const style = window.getComputedStyle(node);
      noteHeights.set(
        note.unit,
        node.getBoundingClientRect().height + (parseFloat(style.marginBottom) || 0),
      );
    }

    // The stage is measured as a sequence of advances, not as a bag of heights:
    // the distance from one block's top to the next already contains the margin
    // that actually survives the collapse between them, which is exactly what
    // the page will spend. Measuring each box plus both of its margins would
    // count that margin twice and under-pack every page.
    const measured = new Map<string, number>();
    // Each block's own top margin, charged only when it opens a page (see
    // bookPagination's `leadIn`).
    const leadIns = new Map<string, number>();
    const nodes: HTMLElement[] = [];
    for (const block of blocks) {
      const wrapper = host.querySelector<HTMLElement>(`[data-mkey="${block.key}"]`);
      if (!wrapper) continue;
      nodes.push((wrapper.firstElementChild as HTMLElement | null) ?? wrapper);
    }
    if (nodes.length !== blocks.length) return;
    for (let index = 0; index < blocks.length; index += 1) {
      const block = blocks[index] as BlockSpec;
      const node = nodes[index] as HTMLElement;
      const box = node.getBoundingClientRect();
      const next = nodes[index + 1];
      const advance = next ? next.getBoundingClientRect().top - box.top : box.height;
      measured.set(block.key, Math.max(advance, 0));
      leadIns.set(block.key, parseFloat(window.getComputedStyle(node).marginTop) || 0);
    }

    // A table's own geometry is read off its rows in the same stage, so a
    // continuation page can be filled by counting rows instead of guessing at
    // fractions of a table.
    const tableMetrics = (block: BlockSpec): { headHeight: number; rowHeights: number[]; tail: number } | null => {
      if (!block.table) return null;
      const figure = host.querySelector<HTMLElement>(`[data-measure-table="${block.key}"]`);
      if (!figure) return null;
      const box = figure.getBoundingClientRect();
      const head = figure.querySelector('thead');
      const bodyRows: HTMLElement[] = Array.from(figure.querySelectorAll('tbody tr')).filter(
        (node): node is HTMLElement => node instanceof HTMLElement,
      );
      const headEnd = head ? head.getBoundingClientRect().bottom : box.top;
      const lastBottom = bodyRows.length > 0 ? (bodyRows[bodyRows.length - 1] as HTMLElement).getBoundingClientRect().bottom : headEnd;
      return {
        headHeight: headEnd - box.top,
        rowHeights: bodyRows.map((row) => row.getBoundingClientRect().height),
        tail: Math.max(0, box.bottom - lastBottom),
      };
    };

    const specs: PlanBlock[] = blocks.map((block) => {
      const metrics = tableMetrics(block);
      return {
        key: block.key,
        unit: block.unit,
        height: measured.get(block.key) ?? 0,
        atomic: block.text === null,
        keepWithNext: block.keepWithNext,
        leadIn: leadIns.get(block.key) ?? 0,
        text: block.text,
        noteHeight: block.note ? (noteHeights.get(block.unit) ?? 0) : 0,
        ...(block.table && metrics ? { table: { ...block.table, ...metrics } } : {}),
      };
    });

    // The probe measures a text prefix in the page's own type, so a cut lands
    // where the page actually ends rather than at an estimated character count.
    const p = document.createElement('p');
    p.className = `${TEXT}__para ${SKIN}__measure-line`;
    host.appendChild(p);
    const measure = (_block: PlanBlock, text: string) => {
      p.textContent = text;
      const style = window.getComputedStyle(p);
      return p.getBoundingClientRect().height + (parseFloat(style.marginBottom) || 0);
    };

    // The packer's "leave at least three lines" rule is counted in real lines
    // at the reader's current type size, not in a guess: a large setting has
    // taller lines and therefore fewer of them to the page.
    const sample = host.querySelector<HTMLElement>(`.${TEXT}__para, .${TEXT}__spoken`);
    const lineHeight = sample ? parseFloat(window.getComputedStyle(sample).lineHeight) : 32;

    // Four pixels of slack: sub-pixel line heights must never push the last
    // line of a page out of frame.
    const result = paginate(specs, {
      pageHeight: pageHeight - 4,
      gap: 0,
      lineHeight: Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight : 32,
      minLines: 3,
      // The note band's rule and lead-in, which the page takes out of the type
      // area on exactly the pages that carry a note.
      noteChrome: 10,
      measure,
    });
    p.remove();

    // The packer's own output must reproduce every unit exactly once, in order.
    const byUnit = textByUnit(result.pages, specs);
    let integrity = 'ok';
    for (const block of blocks) {
      if (block.text === null) continue;
      if ((byUnit.get(block.unit) ?? '') !== block.text) {
        integrity = `mismatch:${block.key}`;
        break;
      }
    }

    // A table is carried as rows, not text: the pieces must add back up to the
    // rows the manuscript printed, in the same order, with none missing.
    if (integrity === 'ok') {
      const rowsByBlock = new Map<string, string[][]>();
      for (const page of result.pages) {
        for (const fragment of page.fragments) {
          if (!fragment.rows) continue;
          rowsByBlock.set(fragment.block, [...(rowsByBlock.get(fragment.block) ?? []), ...fragment.rows]);
        }
      }
      for (const block of blocks) {
        if (!block.table) continue;
        const printed = rowsByBlock.get(block.key) ?? [];
        const expected = block.table.rows.map((row) => row.join(' · '));
        if (printed.length !== expected.length || printed.some((row, index) => row.join(' · ') !== expected[index])) {
          integrity = `table-mismatch:${block.key}`;
          break;
        }
      }
    }

    setPlan({ leaves: result.pages, overflow: result.overflow, ready: true, integrity, forChapter: chapterKey });
  }, [blocks, chapterKey, enabled, epoch, notes, signature]);

  return { plan, measureRef, probeRef, noteProbeRef };
}

/* ------------------------------------------------------------------ views */

function NoteMarker({ number }: { number: number }) {
  return (
    <sup className={`${SKIN}__ref`}>
      <a href={`#${SKIN}-note-${number}`} aria-label={`Note ${number}`}>
        {number}
      </a>
    </sup>
  );
}

interface PageViewProps {
  leaf: Leaf;
  side: 'verso' | 'recto' | 'solo' | 'plate';
  chapter: ManuscriptChapter;
  index: number;
  pageCount: number;
  byKey: Map<string, BlockSpec>;
  notePages: Map<number, number>;
  chapterNotes: { unit: number; block: string; number: number; body: string; kind: string }[];
  guideTitle: string;
  draft: boolean;
  /** Martyr-only apparatus gates, threaded from the reader config. */
  editionEnabled: boolean;
  filmsEnabled: boolean;
  /** The handbook whose chapter clips the opening's motion plate resolves. */
  videoGuideId: string;
  /** Names the chapter in the reader's own tone (a satire notice is not a recovery note). */
  tone: 'satire' | 'recovery';
  /** The edition line printed on a chapter's title page, as the masthead names it. */
  imprint: string;
  pageRef?: React.Ref<HTMLElement>;
}

function PageView({
  leaf,
  side,
  chapter,
  index,
  pageCount,
  byKey,
  notePages,
  chapterNotes,
  guideTitle,
  draft,
  editionEnabled,
  filmsEnabled,
  videoGuideId,
  tone,
  imprint,
  pageRef,
}: PageViewProps) {
  if (leaf.kind === 'blank') {
    return <div className={`${SKIN}__page ${SKIN}__page--blank`} aria-hidden="true" />;
  }

  const label = chapterLabel(chapter, tone);
  const title = chapter.title;
  const notesOnPage = chapterNotes.filter((note) => notePages.get(note.unit) === index);
  // The note band's own rule and lead-in, which the reserve does not include
  // because it is measured on the notes alone.
  const NOTE_BAND_CHROME = 10;
  const reserve = Math.round(leaf.plan?.reserved ?? 0);
  const band = reserve > 0 ? reserve + NOTE_BAND_CHROME : 0;    const content = (() => {
    if (leaf.kind === 'opening') return null;
    const plan = leaf.plan;
    if (!plan) return null;
    return plan.fragments.map((fragment) => {
      const block = byKey.get(fragment.block);
      if (!block) return null;
      const note = block.note;
      // The reference belongs to the passage that carries the note, on the page
      // where that passage ends — never to the edition's insert, which shares
      // the unit but has no footnote of its own.
      const isLastOfUnit = note !== null && notePages.get(block.unit) === index;
      const marker = isLastOfUnit && note ? <NoteMarker number={note.number} /> : null;

      if (fragment.rows) {
        return (
          <React.Fragment key={`${fragment.block}-${fragment.part}`}>
            <ManuscriptTable skin={TEXT} head={block.table?.head ?? []} rows={fragment.rows} />
            {marker}
          </React.Fragment>
        );
      }

      if (fragment.text !== null) {
        // A key on a project component is not accepted by this tsconfig's JSX
        // setup (no @types/react), so keys go on fragments, as elsewhere here.
        return (
          <React.Fragment key={`${fragment.block}-${fragment.part}`}>
            <ProsePiece block={block} text={fragment.text} continued={fragment.part > 0} marker={marker} />
          </React.Fragment>
        );
      }

      return (
        <React.Fragment key={`${fragment.block}-${fragment.part}`}>
          <WholeBlock block={block} marker={marker} />
        </React.Fragment>
      );
    });
  })();

  return (
    <article
      ref={pageRef}
      className={`${SKIN}__page ${SKIN}__page--${side}`}
      data-leaf-number={leaf.number}
      data-leaf-kind={leaf.kind}
      data-page-side={side}
      data-note-count={notesOnPage.length}
      data-note-reserve={reserve}
      tabIndex={-1}
      aria-label={`${label}, page ${leaf.number} of ${pageCount}`}
      style={
        {
          ['--book-note-reserve' as string]: `${reserve}px`,
          ['--book-note-band' as string]: `${band}px`,
        } as React.CSSProperties
      }
    >
      <span className={`${SKIN}__page-frame`} aria-hidden="true" />

      <header className={`${SKIN}__runhead`}>
        <span>{leaf.kind === 'opening' ? guideTitle : title}</span>
        {/* The draft mark lives in the masthead imprint and beside the turner
            in full; the running head keeps a one-word flag so the chapter
            title — the wayfinding — is what the line has room for. */}
        <span>{draft ? 'Draft' : 'The annotated edition'}</span>
      </header>

      <div className={`${SKIN}__type`}>
        {leaf.kind === 'opening' ? (
          <ChapterOpening
            chapter={chapter}
            edition={editionEnabled ? editionFor(chapter.cardKey) : null}
            editionEnabled={editionEnabled}
            filmsEnabled={filmsEnabled}
            draft={draft}
            tone={tone}
            imprint={imprint}
            videoGuideId={videoGuideId}
          />
        ) : (
          <div className={`${SKIN}__column`}>{content}</div>
        )}
      </div>

      {notesOnPage.length > 0 && (
        <ol className={`${SKIN}__notes`} aria-label="Editorial notes on this page">
          {notesOnPage.map((note) => (
            <li key={note.unit} id={`${SKIN}-note-${note.number}`} className={`${SKIN}__note`}>
              <span className={`${SKIN}__note-num`} aria-hidden="true">
                {note.number}
              </span>
              <span className={`${SKIN}__note-body`}>
                {note.body}
                <span className={`${SKIN}__note-kind`}>{note.kind} · the edition</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      <span className={`${SKIN}__folio`} aria-hidden="true">
        {leaf.number}
      </span>
    </article>
  );
}

/**
 * The chapter's motion plate, printed ON the chapter opening.
 *
 * Every handbook carries the slot at every numbered chapter: the player when a
 * clip is recorded, and one honest line when the clip does not exist yet. Most
 * manuscripts have no clips at all, so this block is where a reader learns
 * that — the same four states the continuous column has, never an empty frame
 * and never a silent page.
 *
 * It used to sit on its own leaf ahead of the chapter, which cost a page turn
 * before the reader had even reached the heading and meant a handbook with no
 * clips had no video affordance anywhere.
 */
function ChapterMotionPlate({ chapter, guideId }: { chapter: ManuscriptChapter; guideId: string }) {
  // The number the plate speaks about is the MANUSCRIPT's own (`## Chapter N`),
  // whether or not a clip exists for it: a numbered chapter with no clip must
  // still say so here, or the reader meets an empty frame instead of a reason.
  // Unnumbered matter (the satire notice, an opening note, an appendix) has no
  // number to judge, so it only keeps the plate when it has no text either.
  const clip = chapterVideoForCardKey(guideId, chapter.cardKey);
  const chapterNumber = clip?.chapter ?? chapter.number;
  if (chapterNumber === null && chapter.words > 0) return null;
  return (
    <div className={`${SKIN}__open-media`} data-chapter-media-slot={chapterNumber ?? 'unnumbered'}>
      <p className={`${SKIN}__open-media-kicker`}>
        <span>Motion plate</span>
        <span>{clip ? clip.label : 'Chapter video'}</span>
      </p>
      <HandbookChapterVideo guideId={guideId} chapter={chapterNumber} hasBody={chapter.words > 0} />
    </div>
  );
}

function ChapterOpening({
  chapter,
  edition,
  editionEnabled,
  filmsEnabled,
  draft,
  tone,
  imprint,
  videoGuideId,
}: {
  chapter: ManuscriptChapter;
  edition: ReturnType<typeof editionFor>;
  editionEnabled: boolean;
  filmsEnabled: boolean;
  draft: boolean;
  tone: 'satire' | 'recovery';
  imprint: string;
  /** The handbook whose clips this chapter's motion plate resolves. */
  videoGuideId: string;
}) {
  const argument = editionEnabled ? argumentFor(chapter) : null;
  const film = filmsEnabled ? filmForCardKey(chapter.cardKey) : null;
  return (
    // A title page is composed, not packed: the number and the title open the
    // leaf, the edition's device holds the optical centre, and the register
    // (chapter, extent, imprint) closes the leaf on its floor. Without the
    // register the composition was one corner of type on an otherwise blank
    // leaf, which read as a page that had failed to set rather than as a title
    // page facing its own first text.
    <div className={`${SKIN}__open`} data-title-page="1">
      <div className={`${SKIN}__open-head`}>
        <span className={`${SKIN}__numeral`} aria-hidden="true">
          {railNumeral(chapter)}
        </span>
        <h1 className={`${SKIN}__title`}>{chapter.title}</h1>
        <span className={`${SKIN}__open-rule`} aria-hidden="true">
          <svg viewBox="0 0 240 12" fill="none" aria-hidden="true">
            <path d="M0 6h108M132 6h108" stroke="currentColor" strokeWidth="1" />
            <path d="M120 1.4 126 6l-6 4.6L114 6z" stroke="currentColor" strokeWidth="1" fill="none" />
          </svg>
        </span>
      </div>

      {edition && (
        <figure className={`${SKIN}__plate`}>
          <div className={`${SKIN}__plate-label`}>
            <span>Plate {railNumeral(chapter)}</span>
            <span>The edition</span>
          </div>
          <div className={`${SKIN}__plate-stage`}>
            <edition.plate className={`${SKIN}__plate-art`} />
          </div>
          <figcaption>{edition.plateCaption}</figcaption>
        </figure>
      )}

      <div className={`${SKIN}__open-copy`}>
        {/* An annotated chapter carries its argument on the first text leaf,
            packed ahead of the plate's device, because a title page that also
            held a plate would not fit a short window. A chapter the edition
            leaves unillustrated has the room, so its argument belongs here,
            under the title — never a note about what the edition failed to
            add. */}
        {!edition && argument && (
          <p className={`${SKIN}__argument`}>
            <span>The edition’s argument</span>
            {argument}
          </p>
        )}
        {/* The chapter's own clip, printed on the opening itself. Every
            handbook carries the slot: a player where a clip is recorded, and
            one honest line where it is not — never an empty frame, and never
            a silent omission that leaves a video-less book looking like a
            book without video. */}
        <ChapterMotionPlate chapter={chapter} guideId={videoGuideId} />
        {/* The chapter's film plays here when the chapter has one, beneath the
            heading and the argument: chapters without a film render nothing,
            so their openings keep their composed shape. */}
        {film && <ChapterFilm film={film} title={chapter.title} />}
      </div>

      {/* The device in the middle of the leaf: the same fleuron the colophon
          closes with, so the white space above the register reads as the title
          page's pause rather than as an unfinished page. */}
      <span className={`${SKIN}__open-device`} aria-hidden="true">
        <svg viewBox="0 0 120 24" fill="none" aria-hidden="true">
          <path d="M0 12h32M88 12h32" stroke="currentColor" strokeWidth="1" />
          <path d="M60 4c8 4 12 8 12 8s-4 4-12 8c-8-4-12-8-12-8s4-4 12-8Z" stroke="currentColor" strokeWidth="1" />
        </svg>
      </span>

      <div className={`${SKIN}__open-foot`}>
        <p className={`${SKIN}__byline`}>
          {chapterLabel(chapter, tone)} · {chapter.sections.length}{' '}
          {chapter.sections.length === 1 ? 'section' : 'sections'} · {chapter.words.toLocaleString()} words
          {draft ? ' · draft' : ''}
        </p>
        <p className={`${SKIN}__open-imprint`}>{imprint}</p>
      </div>
    </div>
  );
}

function ChapterColophon({
  chapter,
  edition,
  draft,
  tone,
}: {
  chapter: ManuscriptChapter;
  edition: ReturnType<typeof editionFor>;
  draft: boolean;
  tone: 'satire' | 'recovery';
}) {
  return (
    <div className={`${SKIN}__colophon`}>
      <span className={`${SKIN}__colophon-mark`} aria-hidden="true">
        <svg viewBox="0 0 120 24" fill="none" aria-hidden="true">
          <path d="M0 12h44M76 12h44" stroke="currentColor" strokeWidth="1" />
          <path d="M60 4c8 4 12 8 12 8s-4 4-12 8c-8-4-12-8-12-8s4-4 12-8Z" stroke="currentColor" strokeWidth="1" />
        </svg>
      </span>
      <p className={`${SKIN}__colophon-line`}>{edition?.colophon ?? `End of ${chapterLabel(chapter, tone)}.`}</p>
      {draft && (
        <p className={`${SKIN}__colophon-small`}>
          Draft manuscript · editorial review required.
        </p>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- reader */

/**
 * What one handbook needs from the shared reader. The Martyr satire keeps the
 * original behavior (edition plates, chapter films, satire-room links); every
 * other handbook reuses the same pages with its own storage, voice, and
 * companion links — never a copied reader.
 */
export interface HandbookReaderLink {
  label: string;
  /** URL fallback (experimental worktree rooms). Preferred in-app: `onOpen`. */
  href: string;
  /** In-app navigation; when set the link renders as a button. */
  onOpen?: () => void;
}

export interface HandbookReaderConfig {
  contentType: 'brutal-guide' | 'recovery-guide';
  guideId: string;
  tone: 'satire' | 'recovery';
  /** Martyr-only apparatus: edition plates, arguments, colophons. */
  editionEnabled: boolean;
  /** Martyr-only chapter films. Card keys alone would leak them into any
   * handbook whose chapter numbers match. */
  filmsEnabled: boolean;
  /** Editorial stage label for an unpublished manuscript's marks (Draft /
   * Needs review / Approved). Ignored for published guides. */
  stageLabel?: string;
  backHref: string;
  /** In-app back navigation; when set the reader backs via callback. */
  onBack?: () => void;
  /** False for published handbooks: the missing-book state drops the
   * unpublished kicker. Defaults to true (draft presentation). */
  draft?: boolean;
  imprint: string;
  footerNote: string;
  links: HandbookReaderLink[];
  companion: HandbookReaderLink | null;
}

export const MARTYR_SATIRE_CONFIG: HandbookReaderConfig = {
  contentType: 'brutal-guide',
  guideId: 'brutal-martyr-ledger',
  tone: 'satire',
  editionEnabled: true,
  filmsEnabled: true,
  backHref: '/satire',
  imprint: 'Facing-page edition · annotated · draft',
  footerNote:
    'Same text as the single-page edition, set into pages. The edition’s notes are printed as footnotes on the page that carries the passage they answer; the gauge and the invoice are drawn for the edition and are not measurements of the reader.',
  links: [
    { href: '/satire/synthesis', label: 'Single page, same text' },
    { href: '/satire', label: 'Comparison' },
    { href: '/compare/atlas', label: 'Atlas, unchanged' },
  ],
  companion: null,
};

/** Recovery-voice footer for handbooks that teach instead of tease. */
export function recoveryFooterNote(title: string): string {
  return `The ${title} manuscript, set into pages. Practical guidance in a direct voice: state the terms, keep your part, and change what is actually unfair. Nothing here is satire.`;
}

/** The Martyr satire keeps its original loader; every other handbook loads
 * published-first, then draft. Both hooks run unconditionally and the config
 * picks the result. */
function useReaderBook(config: HandbookReaderConfig) {
  // The Martyr pair resolves through its own two-book loader in every build —
  // readability is not approval, and the reader states the stage.
  const isDevMartyr =
    config.contentType === 'brutal-guide' && config.guideId === MARTYR_SATIRE_CONFIG.guideId;
  const martyr = useSatireBook();
  const generic = useLibraryBook(config.contentType, config.guideId, !isDevMartyr);
  if (isDevMartyr) return martyr;
  return generic;
}

/**
 * Resets the surface the book is actually printed on.
 *
 * The reader used to call `window.scrollTo`, which was correct when the window
 * was the scroller. Inside the app shell the content region is fixed-height and
 * clipped, so the room around the book owns the scroll and the window never
 * moves. Reset the nearest scrolling ancestor, and keep the window call as the
 * fallback for the standalone/lab renders where the document does scroll.
 */
function resetDeskScroll(node: HTMLElement | null): void {
  let element = node?.parentElement ?? null;
  while (element && element !== document.body) {
    const overflowY = window.getComputedStyle(element).overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && element.scrollHeight > element.clientHeight) {
      element.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    element = element.parentElement;
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function SynthesisBookReader({ config }: { config: HandbookReaderConfig }) {
  const state = useReaderBook(config);
  const book: Book | null = state.status === 'ready' ? state.book : null;
  const chapters = useMemo(() => book?.chapters ?? [], [book]);
  const storageScope = useMemo(() => storageScopeForGuide(config.guideId), [config.guideId]);
  // Publication gate for every draft stamp in this reader: `false` means a
  // published handbook (no draft marks anywhere); anything else keeps the
  // lab's draft presentation.
  const isDraft = config.draft !== false;
  const stageLabel = isDraft ? (config.stageLabel ?? 'Draft') : 'Published';
  const reviewPending = isDraft && REVIEW_PENDING_STAGE_LABELS.has(stageLabel);
  const { size, lamp, setSize, setLamp } = useBookPreferences(storageScope);
  const mode = useReaderMode();
  const [contents, setContents] = useState(false);
  const [spineOpen, setSpineOpen] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  // The place is a manuscript position, not a page: page numbers are re-derived
  // after every re-set, so a change of type size cannot lose the reader's place.
  const [place, setPlace] = useState<Place>({ kind: 'opening' });
  const [announcement, setAnnouncement] = useState('');
  const restored = useRef(false);
  const pageRef = useRef<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  // The page is set to the desk it is actually printed on (see the hook).
  const fittedTypeHeight = useFittedTypeHeight(rootRef, mode, state.status === 'ready');

  // One restore, after the book arrives.
  useEffect(() => {
    if (chapters.length === 0 || restored.current) return;
    restored.current = true;
    const stored = readPlace(storageScope);
    const found = stored ? chapters.findIndex((entry) => entry.key === stored.chapterKey) : -1;
    if (found >= 0 && stored) {
      setChapterIndex(found);
      setPlace(
        stored.at === 'plate'
          ? { kind: 'plate' }
          : stored.at === 'opening'
            ? { kind: 'opening' }
            : stored.at === 'end'
              ? { kind: 'end' }
              : { kind: 'unit', unit: stored.unit, block: stored.block ?? '', part: stored.part ?? 0 },
      );
      return;
    }
    setChapterIndex(targetChapterIndex(chapters));
    setPlace({ kind: 'opening' });
  }, [chapters]);

  const chapter = chapters[chapterIndex] ?? null;
  const edition = useMemo(
    () => (config.editionEnabled ? editionFor(chapter?.cardKey) : null),
    [chapter, config.editionEnabled],
  );
  const units = useMemo(() => (chapter ? chapterUnits(chapter) : []), [chapter]);
  const blocks = useMemo(
    () => (chapter ? buildBlocks(units, edition, chapter, isDraft, config.tone) : []),
    [chapter, units, edition, isDraft, config.tone],
  );

  const chapterNotes = useMemo(
    () =>
      blocks
        .filter((block) => block.note !== null)
        .map((block) => ({
          unit: block.unit,
          block: block.key,
          number: block.note?.number ?? 0,
          body: block.note?.body ?? '',
          kind: block.note?.kind ?? 'Marginal note',
        }))
        .sort((a, b) => a.number - b.number),
    [blocks],
  );

  // The fitted height is part of the signature: a new page height is a new
  // measurement of every block, so the chapter must be packed again.
  const signature = `${chapter?.key ?? 'none'}|${size}|${mode}|${fittedTypeHeight ?? 'auto'}`;
  const packed = useBookPagination(
    blocks,
    chapterNotes,
    Boolean(chapter) && mode !== 'mobile',
    signature,
    chapter?.key ?? '',
  );
  // A plan packed for another chapter is not this chapter's plan.
  const plan = chapter && packed.plan.forChapter === chapter.key ? packed.plan : EMPTY_PLAN;
  const { measureRef, probeRef, noteProbeRef } = packed;

  const byKey = useMemo(() => new Map(blocks.map((block) => [block.key, block])), [blocks]);

  const leaves: Leaf[] = useMemo(() => {
    if (!chapter) return [];
    if (mode === 'mobile') {
      // One continuous column, so the "leaves" are only a place-keeping device.
      return [{ key: `${chapter.key}-mobile`, kind: 'plan', plan: { fragments: [], used: 0 }, number: 1 }];
    }
    if (!plan.ready) return [];
    const list: Leaf[] = [];
    // The chapter opens on its own leaf — title, motion plate, register — and
    // the manuscript's first text leaf faces it. No separate media leaf: the
    // clip belongs on the opening the reader lands on, not one turn ahead.
    list.push({ key: `${chapter.key}-open`, kind: 'opening', plan: null, number: 1 });
    plan.leaves.forEach((page, index) => {
      list.push({ key: `${chapter.key}-${index}`, kind: 'plan', plan: page, number: index + 2 });
    });
    return list;
  }, [chapter, mode, plan]);

  // Which leaf a note's ANCHOR block ends on. The unit alone is not enough: the
  // edition's insert shares its anchor's unit, so a unit-keyed lookup can put a
  // footnote on the insert's page — where the packer reserved nothing for it,
  // and the note band has no room.
  const notePages = useMemo(() => {
    const map = new Map<number, number>();
    const anchors = new Map<string, number>(chapterNotes.map((note) => [note.block, note.unit] as const));
    leaves.forEach((leaf, index) => {
      for (const fragment of leaf.plan?.fragments ?? []) {
        const unit = anchors.get(fragment.block);
        if (unit !== undefined) map.set(unit, index);
      }
    });
    return map;
  }, [leaves, chapterNotes]);

  // Which leaf a unit first appears on, and which leaf a unit's last fragment
  // lands on (used for place-keeping, never for notes).
  const unitLeaf = useMemo(() => {
    const map = new Map<number, number>();
    const last = new Map<number, number>();
    leaves.forEach((leaf, index) => {
      for (const fragment of leaf.plan?.fragments ?? []) {
        if (!map.has(fragment.unit)) map.set(fragment.unit, index);
        last.set(fragment.unit, index);
      }
    });
    return { first: map, last };
  }, [leaves]);

  // The page shown is derived from the place, never stored: after a re-set the
  // same manuscript unit simply lands on whatever page now carries it.
  const leafIndex = useMemo(() => {
    if (leaves.length === 0) return 0;
    // The plate is the front of the chapter; the title page is a leaf of its
    // own, one sheet in, so the two places never resolve to the same leaf.
    if (place.kind === 'plate') return 0;
    if (place.kind === 'opening') {
      const opening = leaves.findIndex((leaf) => leaf.kind === 'opening');
      return opening >= 0 ? opening : 0;
    }
    if (place.kind === 'end') return leaves.length - 1;
    // The exact piece first: a paragraph split across a page break has one page
    // opening the passage and another continuing it, and the reader must be able
    // to stand on either.
    const exactPiece = leaves.findIndex((leaf) =>
      (leaf.plan?.fragments ?? []).some(
        (fragment) => fragment.block === place.block && fragment.part === place.part,
      ),
    );
    if (exactPiece >= 0) return exactPiece;
    // The chapter has been re-set and this block no longer splits the same way:
    // return to the page where the block begins, not to the front of the chapter.
    const blockStart = leaves.findIndex((leaf) =>
      (leaf.plan?.fragments ?? []).some((fragment) => fragment.block === place.block),
    );
    if (blockStart >= 0) return blockStart;
    const exact = unitLeaf.first.get(place.unit);
    if (exact !== undefined) return exact;
    // The chapter has been re-set since the place was written and the unit no
    // longer starts a page: fall back to the nearest preceding passage, never to
    // the front of the chapter.
    let nearest = 0;
    for (const [unit, index] of unitLeaf.first) {
      if (unit <= place.unit && index > nearest) nearest = index;
    }
    return nearest;
  }, [leaves, place, unitLeaf]);

  // A spread shows two leaves at once, so the reader moves a sheet at a time.
  const perSheet = mode === 'spread' ? 2 : 1;
  const sheetStart = mode === 'spread' ? leafIndex - (leafIndex % 2) : leafIndex;
  const shownCount = perSheet;
  const shownFrom = Math.min(sheetStart, leaves.length - 1) + 1;
  const shownTo = Math.min(leaves.length, sheetStart + shownCount);

  const placeFor = useCallback(
    (index: number): Place => {
      const leaf = leaves[index];
      if (!leaf || leaf.kind === 'opening') return { kind: 'opening' };
      const first = leaf.plan?.fragments.find((fragment) => fragment.unit >= 0);
      if (first !== undefined) return { kind: 'unit', unit: first.unit, block: first.block, part: first.part };
      // A leaf of pure apparatus — the end mark alone on the last leaf, when
      // it did not fit on the last text page. The chapter's end resolves back
      // to this same last leaf, so the reader can stand on it; without this
      // the place resolves to the opening and the last page turns back to the
      // front of the chapter.
      const mark = leaf.plan?.fragments.find((fragment) => fragment.block === 'z-colophon');
      if (mark !== undefined) return { kind: 'end' };
      // The first text leaf of an annotated chapter can be apparatus alone:
      // the argument and the plate's device fill it before the manuscript
      // begins. Anchor to that apparatus so the turn lands on this leaf
      // instead of falling back to the title page, which reads as a dead
      // Next button and a keyboard that does nothing.
      const head = leaf.plan?.fragments[0];
      if (head !== undefined) return { kind: 'unit', unit: head.unit, block: head.block, part: head.part };
      return { kind: 'opening' };
    },
    [leaves],
  );
  const commitPlace = useCallback(
    (nextChapter: number, nextLeaf: number) => {
      const nextKey = chapters[nextChapter]?.key;
      if (!nextKey) return;
      const next = placeFor(nextLeaf);
      // The stored record keeps the anchor block with the unit, so a page of
      // pure apparatus (unit -1) still resolves back to this same leaf after
      // a reload — the block match finds it whatever page it lands on.
      writePlace(
        {
          chapterKey: nextKey,
          unit: next.kind === 'unit' ? next.unit : 0,
          block: next.kind === 'unit' ? next.block : undefined,
          part: next.kind === 'unit' ? next.part : undefined,
          at: next.kind === 'unit' ? undefined : next.kind,
        },
        storageScope,
      );
      setPlace(next);
    },
    [chapters, placeFor, storageScope],
  );

  const goToChapter = useCallback(
    (next: number, position: 'first' | 'last' = 'first') => {
      if (next < 0 || next >= chapters.length) return;
      const nextKey = chapters[next]?.key;
      if (!nextKey) return;
      // A chapter chosen from the contents opens on its title page — the leaf
      // that now carries the chapter's motion plate as well as its heading.
      const target: Place = position === 'last' ? { kind: 'end' } : { kind: 'opening' };
      setChapterIndex(next);
      setPlace(target);
      writePlace({ chapterKey: nextKey, unit: 0, at: target.kind }, storageScope);
      setAnnouncement(`Chapter ${next + 1} of ${chapters.length}: ${chapters[next]?.title ?? ''}`);
      resetDeskScroll(pageRef.current);
    },
    [chapters, storageScope],
  );

  const turn = useCallback(
    (delta: 1 | -1) => {
      if (leaves.length === 0) return;
      const next = sheetStart + delta * perSheet;
      if (next >= leaves.length) {
        goToChapter(chapterIndex + 1, 'first');
        return;
      }
      if (next < 0) {
        goToChapter(chapterIndex - 1, 'last');
        return;
      }
      commitPlace(chapterIndex, next);
      const count = perSheet;
      const to = Math.min(leaves.length, next + count);
      const span = count === 1 ? `page ${next + 1}` : `pages ${next + 1}–${to}`;
      const edge = leaves[next]?.kind === 'opening'
        ? ' Chapter opening.'
        : (leaves[next]?.plan?.fragments ?? []).some((fragment) => fragment.block === 'z-colophon')
          ? ' End of chapter.'
          : '';
      setAnnouncement(`${chapter ? chapterLabel(chapter, config.tone) : ''}, ${span} of ${leaves.length}.${edge}`.trim());
    },
    [chapter, chapterIndex, commitPlace, config.tone, goToChapter, leaves, mode, perSheet, sheetStart],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // A keydown's target is not always an element — a synthetic press lands
      // on the document, which has no closest — so narrow before touching it.
      const target = event.target instanceof Element ? event.target : null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      // A video's own keys are its own: arrows seek the film when it has
      // focus, and the page must not turn under them.
      if (target?.closest('video, audio, [role="dialog"]')) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Escape') {
        // The expanded spine is dismissed the same way the phone's drawer is.
        setSpineOpen(false);
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        turn(1);
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        turn(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        commitPlace(chapterIndex, 0);
      } else if (event.key === 'End') {
        event.preventDefault();
        commitPlace(chapterIndex, leaves.length - 1);
      }
    },
    [chapterIndex, commitPlace, leaves.length, turn],
  );

  // The page is a reading surface, not a form: the arrow keys turn it wherever
  // focus sits on the route, except inside a field or an open dialog.
  useEffect(() => {
    if (mode === 'mobile') return;
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mode, onKeyDown]);

  // Move focus to the new page so the keyboard reader starts at the top of it,
  // and announce the turn for a screen reader that is not following the DOM.
  useEffect(() => {
    if (mode === 'mobile') return;
    pageRef.current?.focus({ preventScroll: true });
  }, [leafIndex, mode, chapterIndex]);

  // Keep the desk at its top when the setting changes: the turner must stay
  // reachable without scrolling past a page.
  useEffect(() => {
    if (mode === 'mobile') return;
    resetDeskScroll(pageRef.current);
  }, [mode, signature]);    if (state.status !== 'ready' || !book || !chapter) {
    return (
      <div className={`${SKIN} ${SKIN}--state`}>
        <ReaderState
          skin={SKIN}
          back={config.backHref}
          onBack={config.onBack}
          kicker={!isDraft ? 'The handbook shelf' : undefined}
          title={state.status === 'error' ? 'The manuscript could not be set' : 'No manuscript is printed here'}
          message={
            state.status === 'error'
              ? state.message
              : state.status === 'empty'
                ? state.message
                : isDraft
                  ? 'Reading the manuscript registry and setting the chapter into pages.'
                  : 'Setting the chapter into pages.'
          }
        />
      </div>
    );
  }

  const sheets: (Leaf | null)[][] = [];
  for (let index = 0; index < leaves.length; index += perSheet) {
    const sheet = leaves.slice(index, index + perSheet);
    while (sheet.length < perSheet) sheet.push(null);
    sheets.push(sheet);
  }

  const overflow = plan.overflow;
  const annotated = config.editionEnabled
    ? chapters.filter((entry) => editionFor(entry.cardKey)).map((entry) => railNumeral(entry))
    : [];
  const annotatedList =
    annotated.length === 0
      ? 'no chapter yet'
      : annotated.length > 1
        ? `${annotated.slice(0, -1).join(', ')} and ${annotated[annotated.length - 1]}`
        : annotated[0];

  const nextChapter = chapters[chapterIndex + 1] ?? null;
  const previousChapter = chapters[chapterIndex - 1] ?? null;
  const atStart = sheetStart === 0;
  const atEnd = sheetStart + perSheet >= leaves.length;
  const placeText =
    shownFrom === shownTo ? `page ${shownFrom} of ${leaves.length}` : `pages ${shownFrom}–${shownTo} of ${leaves.length}`;

  // The links out of the book: the room's own doors and the companion volume.
  const elsewhere = (
    <nav className={`${SKIN}__where`} aria-label="Elsewhere">
      {config.links.map((link) =>
        link.onOpen ? (
          <button key={link.label} type="button" onClick={link.onOpen}>
            {link.label}
          </button>
        ) : (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ),
      )}
      {config.companion &&
        (config.companion.onOpen ? (
          <button type="button" onClick={config.companion.onOpen}>
            {config.companion.label}
          </button>
        ) : (
          <a href={config.companion.href}>{config.companion.label}</a>
        ))}
    </nav>
  );

  return (
    <div
      ref={rootRef}
      className={`${SKIN} ${TEXT}${config.tone === 'recovery' ? ` ${SKIN}--recovery` : ''}`}
      data-lamp={lamp}
      data-mode={mode}
      data-tone={config.tone}
      data-fitted={fittedTypeHeight ? 'viewport' : 'natural'}
      style={
        {
          ['--read-scale' as string]: READING_SCALE[size],
          ...(fittedTypeHeight ? { ['--book-type-h' as string]: `${fittedTypeHeight}px` } : {}),
        } as React.CSSProperties
      }
    >
      {/* There is no reader masthead: the room above already names the book and
          carries Back, and the reading controls have a home in the turner (a
          desk) or the status bar (a phone). A second header cost 41px of desk
          and repeated navigation the reader could already see. */}

      <div className={`${SKIN}__desk`}>
        {/* The expanded spine covers the verso page, so it carries a backdrop:
            the book is dimmed rather than half-read, and a click anywhere
            outside the panel closes it. It sits below the panel and below the
            masthead, so neither is dimmed. */}
        {spineOpen && (
          <div
            className={`${SKIN}__scrim ${SKIN}__scrim--spine`}
            onClick={() => setSpineOpen(false)}
            aria-hidden="true"
          />
        )}
        <nav className={`${SKIN}__spine`} data-open={spineOpen || undefined} aria-label="Chapters">
          <button
            type="button"
            className={`${SKIN}__spine-toggle`}
            aria-expanded={spineOpen}
            aria-controls="book-chapters"
            onClick={() => setSpineOpen((open) => !open)}
            onBlur={(event) => {
              if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node | null)) setSpineOpen(false);
            }}
          >
            <span aria-hidden="true">{spineOpen ? '‹' : '›'}</span>
            <span className={`${SKIN}__spine-word`}>Contents</span>
          </button>

          <ol className={`${SKIN}__numerals`}>
            {chapters.map((entry, index) => (
              <li key={entry.key}>
                <button
                  type="button"
                  className={`${SKIN}__numeral-btn`}
                  aria-current={index === chapterIndex ? 'page' : undefined}
                  aria-label={`${chapterLabel(entry, config.tone)}: ${entry.title}`}
                  title={entry.title}
                  data-chapter-key={entry.key}
                  onClick={() => goToChapter(index)}
                >
                  <span className={`${SKIN}__numeral-rail`} aria-hidden="true">
                    {railNumeral(entry)}
                  </span>
                  <span className={`${SKIN}__numeral-title`}>{entry.title}</span>
                </button>
              </li>
            ))}
          </ol>

          {/* The manuscript's own status, printed on the rail that is always on
              screen beside the book: an unpublished manuscript is readable AND
              says so, in full. It used to ride the masthead; with the masthead
              gone, the rail is the permanent place for it and it costs the page
              no height. */}
          {isDraft && (
            <p className={`${SKIN}__spine-mark`} data-spine-stage={stageLabel}>
              {stageLabel}
              {reviewPending ? ' · editorial review required' : ''} · not published
            </p>
          )}

          <div className={`${SKIN}__spine-body`} id="book-chapters" hidden={!spineOpen}>
            <p className={`${SKIN}__spine-kicker`}>The satirical book</p>
            <p className={`${SKIN}__spine-title`}>{book.title}</p>
            <p className={`${SKIN}__spine-meta`}>
              {book.chapterCount} {book.chapterCount === 1 ? 'chapter' : 'chapters'} ·{' '}
              {book.words.toLocaleString()} words{isDraft ? ' · draft' : ''}
            </p>
            <ChapterList
              skin={SKIN}
              chapters={chapters}
              index={chapterIndex}
              onSelect={(next) => {
                goToChapter(next);
                // The panel covers the page it just sent the reader to.
                setSpineOpen(false);
              }}
            />
            <p className={`${SKIN}__spine-note`}>
              {config.editionEnabled ? (
                <>
                  Plates, notes and balloons are printed for chapters {annotatedList} only. Every other chapter is
                  set plain.
                </>
              ) : (
                <>Set plain from the manuscript: no plates, no marginalia — the chapters speak for themselves.</>
              )}
            </p>
          </div>
        </nav>

        <main className={`${SKIN}__stage`} aria-label="The book">
          {mode === 'mobile' && (
          <div className={`${SKIN}__statusbar`}>
            <p className={`${SKIN}__place`}>
              {chapterLabel(chapter, config.tone)}
              {leaves.length > 0 ? ` · ${placeText}` : ''}
            </p>
            <ReadingControls skin={SKIN} size={size} lamp={lamp} onSize={setSize} onLamp={setLamp} />
            {plan.integrity !== 'ok' && plan.integrity !== 'pending' && (
              <p className={`${SKIN}__devnote`} role="status">
                Text integrity: {plan.integrity}
              </p>
            )}
            {overflow.length > 0 && (
              <p className={`${SKIN}__devnote`} role="status">
                Pagination overflow: {overflow.join(', ')}
              </p>
            )}
            {isDraft && (
              <span className={`${SKIN}__draftmark`}>
                {stageLabel}{reviewPending ? ' · editorial review required' : ''} · not published
              </span>
            )}
          </div>
          )}

          <button type="button" className={`${SKIN}__contents`} onClick={() => setContents(true)}>
            <span aria-hidden="true">☰</span> Contents
            <span className={`${SKIN}__contents-now`}>
              {chapterLabel(chapter, config.tone)} · {chapter.title}
            </span>
          </button>

          {/* The measuring stage: same width and type as a page, never shown. */}
          <div className={`${SKIN}__measure`} aria-hidden="true" data-measure="1" ref={measureRef}>
            {blocks.map((block) => (
              <div key={block.key} data-mkey={block.key} className={`${SKIN}__measure-block`}>
                {block.text === null ? (
                  <WholeBlock block={block} marker={null} />
                ) : (
                  <ProsePiece block={block} text={block.text} continued={false} marker={null} />
                )}
              </div>
            ))}
          </div>
          <div className={`${SKIN}__page-probe`} aria-hidden="true" ref={probeRef} />

          {/* Footnote probe: each note measured at the width of the band that
              will carry it, so its reserve is the height it actually takes. */}
          <div className={`${SKIN}__note-probe`} aria-hidden="true" ref={noteProbeRef}>
            <ol className={`${SKIN}__notes`}>
              {chapterNotes.map((note) => (
                <li key={note.unit} data-note-unit={note.unit} className={`${SKIN}__note`}>
                  <span className={`${SKIN}__note-num`} aria-hidden="true">
                    {note.number}
                  </span>
                  <span className={`${SKIN}__note-body`}>
                    {note.body}
                    <span className={`${SKIN}__note-kind`}>{note.kind} · the edition</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {mode === 'mobile' ? (
            <MobileColumn
              blocks={blocks}
              chapterNotes={chapterNotes}
              chapter={chapter}
              edition={edition}
              editionEnabled={config.editionEnabled}
              filmsEnabled={config.filmsEnabled}
              videoGuideId={config.guideId}
              draft={isDraft}
              tone={config.tone}
              imprint={config.imprint}
            />
          ) : leaves.length === 0 ? (
            <div className={`${SKIN}__spread ${SKIN}__spread--loading`} aria-busy="true">
              <p className={`${SKIN}__loading`}>Setting the chapter into pages…</p>
            </div>
      ) : (
        <div className={`${SKIN}__book`} data-pages={perSheet} data-chapter={chapter.key}>
              {sheets.map((sheet, sheetIndex) => {
                const first = sheetIndex * perSheet;
                const active = leafIndex >= first && leafIndex < first + perSheet;
                return (
                  <div
                    key={`sheet-${sheetIndex}`}
                    className={`${SKIN}__spread`}
                    data-active={active}
                    hidden={!active}
                    data-sheet={sheetIndex + 1}
                  >
                    {sheet.map((leaf, slot) => {
                      if (!leaf) {
                        return (
                          <div key={`blank-${slot}`} className={`${SKIN}__page ${SKIN}__page--blank`} aria-hidden="true" />
                        );
                      }
                      const side = perSheet === 2 ? (slot === 0 ? 'verso' : 'recto') : 'solo';
                      return (
                        <React.Fragment key={leaf.key}>
                          <PageView
                            leaf={leaf}
                            side={side}
                            chapter={chapter}
                            index={first + slot}
                            pageCount={leaves.length}
                            byKey={byKey}
                            notePages={notePages}
                            chapterNotes={chapterNotes}
                            guideTitle={book.title}
                            draft={isDraft}
                            editionEnabled={config.editionEnabled}
                            filmsEnabled={config.filmsEnabled}
                            videoGuideId={config.guideId}
                            tone={config.tone}
                            imprint={config.imprint}
                            pageRef={active && slot === 0 ? pageRef : undefined}
                          />
                        </React.Fragment>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          <nav className={`${SKIN}__turner`} aria-label="Pages">
            <button
              type="button"
              className={`${SKIN}__turn-btn`}
              onClick={() => turn(-1)}
              disabled={atStart && !previousChapter}
            >
              <span aria-hidden="true">←</span>
              <span className={`${SKIN}__turn-label`}>
                {atStart ? (previousChapter ? chapterLabel(previousChapter, config.tone) : 'Start of the book') : 'Previous page'}
              </span>
            </button>
            <span className={`${SKIN}__turn-pos`}>
              {leaves.length === 0 ? '—' : shownFrom === shownTo ? `${shownFrom} / ${leaves.length}` : `${shownFrom}–${shownTo} / ${leaves.length}`}
            </span>
            {mode !== 'mobile' && (
              <span className={`${SKIN}__turn-mid`}>
                <span className={`${SKIN}__place`}>
                  {chapterLabel(chapter, config.tone)}
                  {leaves.length > 0 ? ` · ${placeText}` : ''}
                </span>
                {plan.integrity !== 'ok' && plan.integrity !== 'pending' && (
                  <span className={`${SKIN}__devnote`} role="status">
                    Text integrity: {plan.integrity}
                  </span>
                )}
                {overflow.length > 0 && (
                  <span className={`${SKIN}__devnote`} role="status">
                    Pagination overflow: {overflow.join(', ')}
                  </span>
                )}
                {isDraft && (
                  <span className={`${SKIN}__draftmark`}>
                    {stageLabel}{reviewPending ? ' · editorial review required' : ''} · not published
                  </span>
                )}
              </span>
            )}
            {mode !== 'mobile' && (
              <ReadingControls skin={SKIN} size={size} lamp={lamp} onSize={setSize} onLamp={setLamp} />
            )}
            <button
              type="button"
              className={`${SKIN}__turn-btn`}
              onClick={() => turn(1)}
              disabled={atEnd && !nextChapter}
            >
              <span className={`${SKIN}__turn-label`}>
                {atEnd ? (nextChapter ? chapterLabel(nextChapter, config.tone) : 'End of the book') : 'Next page'}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          </nav>

          <p className={`${SKIN}__sr`} role="status" aria-live="polite">
            {announcement}
          </p>
        </main>
      </div>

      <footer className={`${SKIN}__foot`}>
        <p>{config.footerNote}</p>
        <p className={`${SKIN}__foot-small`}>
          {isDraft ? `${stageLabel} manuscript · unpublished · ` : ''}Keyboard: ← and → turn the page, Home and End go to
          the ends of the chapter.
        </p>
        {elsewhere}
      </footer>

      <ChapterDrawer
        skin={SKIN}
        open={contents}
        onClose={() => setContents(false)}
        heading="Contents"
        subheading={isDraft ? `${book.title} · draft` : book.title}
        chapters={chapters}
        index={chapterIndex}
        onSelect={goToChapter}
      />
    </div>
  );
}

/**
 * Phones get one column and inline annotations: a footnote implies a page, and
 * a phone has a scroll. The text is the same blocks in the same order.
 */
function MobileColumn({
  blocks,
  chapterNotes,
  chapter,
  edition,
  editionEnabled,
  filmsEnabled,
  videoGuideId,
  draft,
  tone,
  imprint,
}: {
  blocks: readonly BlockSpec[];
  chapterNotes: { unit: number; block: string; number: number; body: string; kind: string }[];
  chapter: ManuscriptChapter;
  edition: ReturnType<typeof editionFor>;
  editionEnabled: boolean;
  filmsEnabled: boolean;
  videoGuideId: string;
  draft: boolean;
  tone: 'satire' | 'recovery';
  imprint: string;
}) {
  const notesByUnit = new Map(chapterNotes.map((note) => [note.unit, note]));
  return (
    <div className={`${SKIN}__mobile`}>
      {/* One column has no leaf: the opening prints its own motion plate, so a
          phone gets the same clip in the same place as the paged book. */}
      <div className={`${SKIN}__mobile-open`}>
        <ChapterOpening
          chapter={chapter}
          edition={edition}
          editionEnabled={editionEnabled}
          filmsEnabled={filmsEnabled}
          draft={draft}
          tone={tone}
          imprint={imprint}
          videoGuideId={videoGuideId}
        />
      </div>
      <div className={`${SKIN}__column ${SKIN}__column--mobile`}>
        {blocks.map((block) => {
          // The end mark is packed into the paged leaves; the phone column
          // prints its own colophon below, so it skips the packed one.
          if (block.key === 'z-colophon') return null;
          const note = notesByUnit.get(block.unit);
          return (
            <React.Fragment key={block.key}>
              {block.text === null ? (
                <WholeBlock block={block} marker={null} />
              ) : (
                <ProsePiece block={block} text={block.text} continued={false} marker={null} />
              )}
              {note && block.role !== 'insert' && (
                <aside className={`${SKIN}__inline-note`} aria-label={`Editorial note ${note.number}`}>
                  <span className={`${SKIN}__note-num`} aria-hidden="true">
                    {note.number}
                  </span>
                  <span className={`${SKIN}__note-body`}>
                    {note.body}
                    <span className={`${SKIN}__note-kind`}>{note.kind} · the edition</span>
                  </span>
                </aside>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <ChapterColophon chapter={chapter} edition={edition} draft={draft} tone={tone} />
    </div>
  );
}

export default SynthesisBookReader;
