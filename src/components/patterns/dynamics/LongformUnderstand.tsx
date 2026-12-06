// The Understand experience for a pattern whose long-form manuscript exists.
//
// One renderer for all sixteen manuscripts. It draws the parsed model from
// src/lib/patterns/longform.ts and adds NOTHING to the copy: every paragraph,
// bullet, numbered prompt, labelled roadmap field and subheading on screen came
// out of content-import/pattern-longforms/.
//
// Layout rules this file is responsible for:
//   - one centered reading column (~46rem) holds the topic heading, the
//     voice/context switcher and the prose, so nothing is a 68ch ribbon pinned
//     to the left of a 1280px panel. Text stays left-aligned inside it;
//   - body prose is 16px on phones and 17.5px from sm up, with 1.75 leading —
//     no line clamps, no max-height, no excerpt limits anywhere;
//   - secondary labels are 12–13px, and the controls a reader uses to navigate
//     (topics, tones, contexts) are sentence-case at 13–14px rather than tiny
//     uppercase mono;
//   - topics are INDEPENDENTLY EXPANDABLE accordion sections: the intro topic
//     opens on first entry, several can be open at once, Expand all/Collapse
//     all are offered, and a topic jump expands its destination before it
//     scrolls and moves focus to the destination's own heading control;
//     collapsed content is unmounted, so nothing hidden is keyboard-reachable;
//   - the topic navigation is readable on a desktop and a labelled selector on
//     a phone, it tracks the section in view, and every section keeps its
//     stable id so deep links still land;
//   - every section carries scroll-mt so a jump clears the sticky tab bar, and
//     a jump moves keyboard/AT focus to the section's heading button;
//   - an isolated `**Label:** …` note is set apart (reading serif, quiet plate)
//     while runs of labelled lines stay plain rows, so the page cannot become a
//     stack of boxes and no paragraph gets a border of its own;
//   - provenance (section counts, word counts, source file) lives in the
//     closed "About this manuscript" disclosure, never in the reading flow;
//   - while the reader is inside the manuscript the phone shell hides its
//     branding/nav/account/footer bands, so reading owns the viewport. Those
//     bands come back the moment the reader scrolls back to the top;
//   - a canonical topic the manuscript genuinely does not carry is named as
//     absent instead of being shown empty or filled in.
//
// Editorial sections ("Not App Copy") are parsed and kept with their source,
// and are deliberately absent from this component's props.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Link2, PenLine, Quote } from 'lucide-react';
import type { LongformBlock, LongformContextKey, LongformTopic, PatternLongform } from '../../../lib/patterns/longform';
import { groupRoadmapSteps } from '../../../lib/patterns/longform';
import { findAdjacentPatternLinks } from '../../../lib/patterns/longformLinks';
import { patternPromptId } from '../../../lib/journal/promptIdentity';
import { useAuth } from '../../../context/AuthContext';
import { resolveListOwner } from '../../../lib/storage/ownerScopedStorage';
import {
  loadLongformPosition,
  saveLongformPosition,
  type LongformContextKey as StoredContextKey,
  type LongformToneKey,
} from '../../../lib/patterns/longformPosition';
import { isBrowserRuntime } from '../../../lib/env';

/** The reading measure every topic is set in. SharedPatternPage centers it. */
const PROSE = 'max-w-[66ch]';
/** A jump clears the sticky tabs (≈56px) with a little air to spare. */
const SECTION_SCROLL = 'scroll-mt-20 sm:scroll-mt-24';
/** Body copy: 16px on phones, 17.5px on anything wider. */
const BODY = 'text-[16px] leading-[1.75] sm:text-[17.5px]';
const META = 'text-[12px] font-mono uppercase tracking-[0.16em] text-slate-400';

export interface LongformUnderstandProps {
  model: PatternLongform;
  color: string;
  patternId: string;
  patternTitle: string;
  /** Opens the existing journal editor for one prompt. */
  onWritePrompt: (prompt: string, opener: HTMLElement | null) => void;
  /** Opens a catalog-verified adjacent pattern (same id contract as pairings). */
  onOpenPattern: (patternId: string) => void;
  /** Reports the topic currently in view, so the sticky bar can name it. */
  onActiveTopic?: (topic: { index: number; total: number; title: string } | null) => void;
  /**
   * Topic named by a deliberate link (`?topic=roadmap`). When present it owns
   * the landing position: a saved reading position never overrides an explicit
   * request to open one topic.
   */
  initialTopic?: string | null;
  /**
   * Reports a deliberate jump so the host can keep the URL honest. `null`
   * clears the parameter — used when a link named a topic this manuscript
   * does not have.
   */
  onTopicChange?: (topicId: string | null) => void;
}

// ---------------------------------------------------------------------------
// Motion, scrolling and small shared helpers
// ---------------------------------------------------------------------------

/** Reduced-motion readers get instant jumps; nothing here animates for them. */
function prefersReducedMotion(): boolean {
  if (!isBrowserRuntime()) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The scroll region the manuscript lives in (the shell's `<main>`). */
function scrollRegionFor(element: HTMLElement | null): HTMLElement | null {
  return element ? (element.closest('main') as HTMLElement | null) : null;
}

/**
 * How much of the scroll region's top the sticky pattern bar covers. Measured
 * from the live bar, so the desktop focus switch, the phone shell collapse and
 * a resize all land on the same number instead of a hard-coded guess.
 */
function stickyClearance(region: HTMLElement | null): number {
  const bar = document.querySelector<HTMLElement>('div[data-current-topic]');
  if (!bar) return 0;
  const rect = bar.getBoundingClientRect();
  const regionTop = region ? region.getBoundingClientRect().top : 0;
  // Before the reader has scrolled, the sticky bar is still in flow far down
  // the page: its POSITION then says nothing about how much it covers, and
  // using it as clearance aimed a jump a whole screen short. Once it is stuck,
  // what it covers is everything from the region's top down to its own bottom —
  // on a phone that includes the gap the scroll container's own padding leaves
  // above it, which is why the bar's height alone was 16px short and a
  // destination could land under the bar's last row.
  if (rect.top - regionTop > rect.height) return rect.height;
  return Math.max(0, rect.bottom - regionTop);
}

/**
 * Keeps a panel whose content just changed on screen.
 *
 * Switching Serious → Witty, or Family → Work, replaces the text under a
 * switcher. Two things can leave the reader away from the copy they chose:
 *
 *   - the new copy is much shorter, so the browser clamps the scroll offset and
 *     the panel's top ends up above the sticky bar (or the panel itself ends up
 *     entirely below the fold);
 *   - the switch lands while a topic jump is still animating toward an offset
 *     that was measured from the OLD panel height. That animation resumes and
 *     finishes by putting the reader where the previous copy ended.
 *
 * So: cancel any in-flight smooth scroll at the current offset, then place the
 * panel under the sticky bar in one step when it is not already in view. A
 * reader who is inside the panel — its top above the bar but its body on screen
 * — keeps their place; nothing here scrolls them to the top of a long profile.
 * The correction is instant rather than animated: it only runs when the reader
 * would otherwise be somewhere they did not choose, and a second animation on
 * top of a cancelled one is how the viewport ends up stranded.
 */
function useKeepPanelInView(ref: React.RefObject<HTMLElement | null>, key: unknown): void {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const region = scrollRegionFor(node);
    // `scrollTo` at the current offset aborts an ongoing smooth scroll.
    if (region) region.scrollTo({ top: region.scrollTop, behavior: 'auto' });
    else window.scrollTo({ top: window.scrollY, behavior: 'auto' });

    const regionTop = region ? region.getBoundingClientRect().top : 0;
    const clear = stickyClearance(region);
    const viewport = region ? region.clientHeight : window.innerHeight;
    const rect = node.getBoundingClientRect();
    const top = rect.top - regionTop;
    const startsBelowFold = rect.top >= regionTop + viewport;
    // Visible and already in the reading area: leave the reader alone.
    if (!startsBelowFold && top >= clear - 1) return;
    const delta = top - clear - 8;
    if (region) region.scrollTop = Math.max(0, region.scrollTop + delta);
    else window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: 'auto' });
  }, [ref, key]);
}

/**
 * Arrow/Home/End movement for the roving-tab controls. A `tab` element with
 * `tabIndex={-1}` is only reachable with arrow keys, so without this the
 * unselected tones and contexts could not be reached from the keyboard at all.
 */
function tabKeyTarget(
  event: React.KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
): number | null {
  if (count === 0) return null;
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (index + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Inline formatting — the source's own **bold**, *italic*, `code`
// ---------------------------------------------------------------------------

const INLINE_PATTERN = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;

function Inline({ text }: { text: string }) {
  const parts = text.split(INLINE_PATTERN);
  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={index} className="font-bold text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={index} className="italic text-slate-300">
              {part.slice(1, -1)}
            </em>
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code key={index} className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.9em] text-slate-100">
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </>
  );
}

function fieldValue(block: LongformBlock): string {
  return block.text.replace(/^(\*{1,2})[^*\n]+:\1\s*/, '');
}

// ---------------------------------------------------------------------------
// One ordered block stream
// ---------------------------------------------------------------------------

type FieldStyle = 'rows' | 'step';

/**
 * An isolated `**Label:** …` line is the editor stepping out of the prose — a
 * scope note, a boundary, an incident-vs-pattern distinction. A RUN of labelled
 * lines (Common Forms' defining feature/example/distinction, the loop's stages)
 * is a structure, not an aside: boxing every row would turn a section into a
 * deck of cards. So the callout treatment is decided by the block's neighbours,
 * not by the label's wording, and the manuscript text is untouched either way.
 */
function isStandaloneNote(blocks: LongformBlock[], index: number): boolean {
  if (blocks[index]?.kind !== 'field') return false;
  return blocks[index - 1]?.kind !== 'field' && blocks[index + 1]?.kind !== 'field';
}

function BlockStream({
  blocks,
  fields = 'rows',
  headingBase = 3,
}: {
  blocks: LongformBlock[];
  /** `step` keeps a roadmap step's labelled fields as plain rows. */
  fields?: FieldStyle;
  /** What the stream's own `###`/`####` become (3 = the page's own depth). */
  headingBase?: number;
}) {
  const nodes: React.ReactNode[] = [];
  let index = 0;
  let key = 0;

  while (index < blocks.length) {
    const at = index;
    const block = blocks[index];

    if (block.kind === 'bullet' || block.kind === 'numbered') {
      const kind = block.kind;
      const run: LongformBlock[] = [];
      while (index < blocks.length && blocks[index].kind === kind) {
        run.push(blocks[index]);
        index += 1;
      }
      const start = kind === 'numbered' ? Number(run[0]?.marker ?? '1') || 1 : undefined;
      const ListTag = kind === 'numbered' ? 'ol' : 'ul';
      nodes.push(
        <ListTag
          key={`list-${key++}`}
          start={ListTag === 'ol' ? start : undefined}
          className={`${PROSE} ${BODY} space-y-2.5 ${ListTag === 'ol' ? 'list-decimal' : 'list-disc'} pl-5 text-slate-200 marker:text-slate-500`}
        >
          {run.map((item, itemIndex) => (
            <li key={itemIndex} className="pl-0.5">
              <Inline text={item.text} />
            </li>
          ))}
        </ListTag>,
      );
      continue;
    }

    index += 1;

    if (block.kind === 'heading') {
      // The page owns h2 (the topic heading), so a source `###` starts at
      // headingBase and everything below it nests under that. Nothing is
      // renamed or reordered — only the tag it is drawn with.
      const depth = Math.min(6, headingBase + Math.max(0, (block.level ?? 3) - 3));
      const Tag = `h${depth}` as 'h3' | 'h4' | 'h5' | 'h6';
      if (depth === 3) {
        nodes.push(
          <Tag key={`h-${key++}`} id={block.id} className="mt-10 text-[21px] text-white first:mt-0 sm:text-[23px]">
            <Inline text={block.text} />
          </Tag>,
        );
      } else if (depth === 4) {
        nodes.push(
          <Tag key={`h-${key++}`} id={block.id} className="mt-8 text-[19px] text-white sm:text-[20px]">
            <Inline text={block.text} />
          </Tag>,
        );
      } else {
        // Comparison subheads ("How it differs from …") are full sentences, not
        // gutter labels: sentence case at reading size, never tiny uppercase.
        nodes.push(
          <Tag key={`h-${key++}`} id={block.id} className="mt-8 text-[16px] font-semibold text-slate-100 sm:text-[17px]">
            <Inline text={block.text} />
          </Tag>,
        );
      }
      continue;
    }

    if (block.kind === 'lead') {
      nodes.push(
        <p key={`lead-${key++}`} className={`${PROSE} mt-6 text-[17px] font-semibold leading-[1.6] text-white sm:text-[19px]`}>
          <Inline text={block.text.replace(/^\*\*|\*\*$/g, '')} />
        </p>,
      );
      continue;
    }

    if (block.kind === 'field') {
      // An isolated note is set apart; a labelled run stays a row. Neither is
      // invented: the label and the value are the manuscript's own words.
      if (fields === 'rows' && isStandaloneNote(blocks, at)) {
        nodes.push(
          <aside key={`note-${key++}`} className="lf-note">
            <p className="lf-note__label">{block.label}</p>
            <p className="lf-note__text">
              <Inline text={fieldValue(block)} />
            </p>
          </aside>,
        );
        continue;
      }
      // A labelled value is a definition row, not a form cell: label above the
      // text on phones, a quiet label gutter on wider screens, and no border of
      // its own — spacing carries the structure.
      nodes.push(
        <div key={`field-${key++}`} className="grid gap-1 sm:grid-cols-[8.5rem_1fr] sm:gap-x-5">
          <p className="pt-0.5 text-[12px] font-mono uppercase tracking-[0.1em] text-slate-400 sm:pt-1.5">
            {block.label}
          </p>
          <p className={`${BODY} text-slate-200`}>
            <Inline text={fieldValue(block)} />
          </p>
        </div>,
      );
      continue;
    }

    nodes.push(
      <p key={`p-${key++}`} className={`${PROSE} ${BODY} text-slate-200`}>
        <Inline text={block.text} />
      </p>,
    );
  }

  return <div className="space-y-5">{nodes}</div>;
}

// ---------------------------------------------------------------------------
// Reading position — which topic is in view, and whether reading has begun
// ---------------------------------------------------------------------------

function useActiveTopic(
  topicIds: readonly string[],
  containerRef: React.RefObject<HTMLDivElement | null>,
): { active: string | null; reportJump: (id: string) => void } {
  const key = topicIds.join('|');
  const [active, setActive] = useState<string | null>(null);
  // A deliberate jump names its destination immediately. Waiting for the
  // smooth scroll's last frame can leave the indicator naming the section the
  // reader just left (browsers coalesce the final scroll event), which reads as
  // "the contents list is wrong" rather than "the scroll is still moving".
  // The last measurement is kept in a ref so a jump can re-run it once the
  // smooth scroll has actually stopped: browsers do not reliably emit a final
  // scroll event at the end of a programmatic scroll, and "the contents list
  // still names the previous topic" is the visible symptom of trusting the
  // events alone.
  const measureRef = useRef<() => void>(() => {});
  const reportJump = useCallback((id: string) => {
    setActive(id);
    window.setTimeout(() => measureRef.current(), 700);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ids = key ? key.split('|') : [];
    const scroller = containerRef.current?.closest('main') as HTMLElement | null;
    let frame = 0;
    const measure = () => {
      frame = 0;
      // The last section whose heading has entered the reading area is the one
      // the reader is inside. Measured from the scroll region, not the viewport,
      // so the shell bands above it do not change the answer, and offset by a
      // fraction of the region rather than a fixed number of pixels: reclaiming
      // the desktop header (or a shorter window) must not make the indicator
      // name the section the reader just left. No section entered yet = the
      // page intro.
      const regionTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const regionHeight = scroller ? scroller.clientHeight : window.innerHeight;
      const readingLine = Math.min(regionHeight * 0.3, 300);
      const threshold = regionTop + stickyClearance(scroller) + readingLine;
      let current: string | null = null;
      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= threshold) current = id;
      }
      setActive((previous) => (previous === current ? previous : current));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measureRef.current = measure;
    measure();
    document.addEventListener('scroll', onScroll, true);
    // `scrollend` is the honest end of a smooth jump; it exists in current
    // Chrome/Safari/Firefox and is simply never fired where it does not.
    document.addEventListener('scrollend' as keyof DocumentEventMap, onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      document.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('scrollend' as keyof DocumentEventMap, onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [key, containerRef]);

  return { active, reportJump };
}

/**
 * On a phone, the shell's branding/nav/account/footer bands are pinned above
 * and below the scroll region, which left ~390px of an 844px screen for the
 * manuscript. While this reader is scrolled into the text, those bands are
 * hidden (data-reading-scrolled on <body>; rules in atlas-theme.css). They
 * return as soon as the reader scrolls back to the top of the page, and the
 * attribute is removed when the reader leaves the manuscript.
 */
function useReadingChrome(containerRef: React.RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const scroller = containerRef.current?.closest('main') as HTMLElement | null;
    let frame = 0;
    let applied: boolean | null = null;
    const measure = () => {
      frame = 0;
      // Any real scroll — including a topic jump — counts as reading. A 12px
      // dead zone keeps a stray wheel tick at the top from flickering the bands.
      const offset = scroller ? scroller.scrollTop : window.scrollY;
      const next = offset > 12;
      if (next === applied) return;
      applied = next;
      document.body.dataset.readingScrolled = next ? 'true' : 'false';
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      delete document.body.dataset.readingScrolled;
    };
  }, [containerRef]);
}

// ---------------------------------------------------------------------------
// Topic navigation
// ---------------------------------------------------------------------------

function TopicNav({
  topics,
  activeTopicId,
  openCount,
  onJump,
  onExpandAll,
  onCollapseAll,
}: {
  topics: LongformTopic[];
  activeTopicId: string | null;
  openCount: number;
  onJump: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
}) {
  // Before the first section passes the sticky tabs nothing is "current" yet;
  // the selector then simply offers the first topic rather than claiming one.
  //
  // The id handed in is the SECTION id (`longform-<topic>`), the same one the
  // scroll measurement reports and the sticky bar names; comparing it against a
  // bare topic id silently marked nothing, so the contents list and the phone
  // selector kept claiming the first topic wherever the reader actually was.
  const active = topics.find((topic) => `longform-${topic.id}` === activeTopicId) ?? null;
  const selected = active ?? topics[0] ?? null;
  return (
    <nav aria-label="Topics in this manuscript" className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-[12px] font-mono uppercase tracking-[0.18em] text-slate-300">Contents</h2>
          {/* Reading controls, not a topic: they never move the reader and
              never steal focus unless the focused panel is being closed. */}
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExpandAll}
              className="min-h-9 rounded px-1 text-[12px] text-slate-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Expand all
            </button>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <button
              type="button"
              onClick={onCollapseAll}
              className="min-h-9 rounded px-1 text-[12px] text-slate-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Collapse all
            </button>
          </span>
        </div>
        <p className="text-[13px] text-slate-400" aria-live="polite">
          {topics.length} topics · {openCount} open{active ? ` · now reading ${active.title}` : ''}
        </p>
      </div>

      {/* Phone: one labelled selector — every topic reachable, one line tall,
          no thirteen-pill wall above the prose. */}
      <label className="mt-3 flex items-center gap-2.5 sm:hidden">
        <span className="shrink-0 text-[13px] text-slate-400">Go to</span>
        <select
          value={selected?.id ?? ''}
          onChange={(event) => onJump(event.target.value)}
          aria-label="Jump to a topic"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/20 bg-black/50 px-2 text-[14px] text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {topics.map((topic, index) => (
            <option key={topic.id} value={topic.id}>
              {`${String(index + 1).padStart(2, '0')} — ${topic.title}`}
            </option>
          ))}
        </select>
      </label>

      {/* Desktop: a two-column contents list at reading size. */}
      <ul className="mt-3 hidden gap-x-6 sm:grid sm:grid-cols-2">
        {topics.map((topic, index) => {
          const isActive = topic.id === active?.id;
          return (
            <li key={topic.id}>
              <button
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => onJump(topic.id)}
                className={`flex w-full items-baseline gap-2.5 rounded-md px-2 py-2 text-left text-[14px] leading-6 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  isActive ? 'bg-white/[0.05] text-white' : 'text-slate-300'
                }`}
              >
                <span className="font-mono text-[12px] tabular-nums text-slate-500">{String(index + 1).padStart(2, '0')}</span>
                <span className={isActive ? 'font-semibold' : undefined}>{topic.title}</span>
                {isActive && <span className="ml-auto self-center text-[11px] font-mono uppercase tracking-widest text-slate-500">here</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Tone profiles
// ---------------------------------------------------------------------------

const TONE_KEYS = ['serious', 'witty', 'brutal'] as const;

const TONE_LABELS: Record<(typeof TONE_KEYS)[number], string> = {
  serious: 'Serious',
  witty: 'Witty',
  brutal: 'Brutal',
};

function ToneProfiles({
  model,
  color,
  tone,
  onToneChange,
}: {
  model: PatternLongform;
  color: string;
  tone: LongformToneKey;
  onToneChange: (tone: LongformToneKey) => void;
}) {
  const active = model.tones[tone];
  const panelRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // A shorter tone must not leave the reader below the content they picked.
  useKeepPanelInView(panelRef, tone);
  const select = (next: LongformToneKey) => onToneChange(next);
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target = tabKeyTarget(event, index, TONE_KEYS.length);
    if (target === null) return;
    event.preventDefault();
    select(TONE_KEYS[target]);
    buttonRefs.current[target]?.focus();
  };
  return (
    <div className="space-y-5">
      {/* A voice switcher, labelled in words and drawn as an underlined rail:
          it must not read as another accordion header or another card. The
          tabs are the manuscript's three profiles, never a filter. */}
      <div className="space-y-2">
        <p className={META}>Voice</p>
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-b border-white/10" role="tablist" aria-label="Tone profiles">
          {TONE_KEYS.map((key, index) => {
            const selected = key === tone;
            const available = Boolean(model.tones[key]);
            return (
              <button
                key={key}
                ref={(node) => {
                  buttonRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(key)}
                onKeyDown={(event) => onKeyDown(event, index)}
                title={available ? `${TONE_LABELS[key]} profile` : `${TONE_LABELS[key]} — not in this manuscript`}
                className={`-mb-px min-h-11 border-b-2 px-0.5 text-[13px] font-mono uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  selected
                    ? 'text-white'
                    : available
                      ? 'border-transparent text-slate-400 hover:text-slate-100'
                      : 'border-dotted border-white/10 text-slate-600 hover:text-slate-500'
                }`}
                style={selected ? { color, borderBottomColor: color } : undefined}
              >
                {TONE_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={panelRef} role="tabpanel" aria-label={`${TONE_LABELS[tone]} tone profile`} className="space-y-4">
        {active ? (
          <>
            <p className="text-[13px] font-mono uppercase tracking-[0.14em]" style={{ color }}>
              {active.heading}
            </p>
            <BlockStream blocks={active.blocks} />
          </>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-[15px] leading-7 text-slate-400">
            This manuscript does not carry a {tone} profile. Nothing is substituted in its place.
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Relationships
// ---------------------------------------------------------------------------

const CONTEXT_LABELS: Record<LongformContextKey, string> = {
  partnership: 'Partnership',
  friendships: 'Friendships',
  family: 'Family',
  work: 'Work',
};

const CONTEXT_ORDER: LongformContextKey[] = ['partnership', 'friendships', 'family', 'work'];

function RelationshipContexts({
  model,
  color,
  context,
  onContextChange,
}: {
  model: PatternLongform;
  color: string;
  context: LongformContextKey;
  onContextChange: (context: LongformContextKey) => void;
}) {
  const current = model.relationshipContexts.find((group) => group.key === context) ?? null;
  const panelRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Four contexts differ in length by thousands of words; switching must keep
  // the reader at the section, not beneath it.
  useKeepPanelInView(panelRef, context);
  const select = (next: LongformContextKey) => onContextChange(next);
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target = tabKeyTarget(event, index, CONTEXT_ORDER.length);
    if (target === null) return;
    event.preventDefault();
    select(CONTEXT_ORDER[target]);
    buttonRefs.current[target]?.focus();
  };

  return (
    <div className="space-y-5">
      {/* The four contexts are a labelled control, not four more topics. */}
      <div className="space-y-2">
        <p className={META}>Relationship context</p>
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-b border-white/10" role="tablist" aria-label="Relationship contexts">
          {CONTEXT_ORDER.map((key, index) => {
            const selected = key === context;
            const available = model.relationshipContexts.some((group) => group.key === key);
            return (
              <button
                key={key}
                ref={(node) => {
                  buttonRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(key)}
                onKeyDown={(event) => onKeyDown(event, index)}
                title={available ? CONTEXT_LABELS[key] : `${CONTEXT_LABELS[key]} — not in this manuscript`}
                className={`-mb-px min-h-11 border-b-2 px-0.5 text-[13px] font-mono uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  selected
                    ? 'text-white'
                    : available
                      ? 'border-transparent text-slate-400 hover:text-slate-100'
                      : 'border-dotted border-white/10 text-slate-600 hover:text-slate-500'
                }`}
                style={selected ? { color, borderBottomColor: color } : undefined}
              >
                {CONTEXT_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={panelRef} role="tabpanel" aria-label={`${CONTEXT_LABELS[context]} relationship context`}>
        {current ? (
          <div className="space-y-4">
            <h3 className="text-[19px] text-white sm:text-[21px]">{current.heading}</h3>
            <BlockStream blocks={current.blocks} />
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-[15px] leading-7 text-slate-400">
            This manuscript does not separate out a {CONTEXT_LABELS[context]} section. The other three contexts and the
            cross-context notes below are the supplied content.
          </p>
        )}
      </div>

      {model.relationshipAcross.length > 0 && (
        <div className="space-y-5 border-t border-white/10 pt-6">
          <p className={META}>Across all four contexts</p>
          {model.relationshipAcross.map((group) => (
            <div key={group.heading} className="space-y-3">
              <h3 className="text-[19px] text-white sm:text-[21px]">{group.heading}</h3>
              <BlockStream blocks={group.blocks} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Practical roadmap
// ---------------------------------------------------------------------------

function Roadmap({ blocks, color }: { blocks: LongformBlock[]; color: string }) {
  const { preamble, steps } = useMemo(() => groupRoadmapSteps(blocks), [blocks]);
  if (steps.length === 0) return <BlockStream blocks={blocks} />;
  return (
    <div className="space-y-8">
      {preamble.length > 0 && <BlockStream blocks={preamble} />}
      {steps.map((step, index) => {
        // The manuscript numbers its own steps ("Step 4: …", "4. …"), so the
        // heading carries the number. A marker is added only for a step the
        // source left unnumbered — never a second, possibly disagreeing figure.
        const printed = /^(?:step\s+)?(\d+)[.:]/i.exec(step.title)?.[1] ?? null;
        return (
          <article
            key={`${step.title}-${index}`}
            data-roadmap-step={index + 1}
            // A step is one unit of practice: a numbered marker, a rule in the
            // margin, a real heading, and air between the labelled parts — not
            // a bordered form.
            className="border-l-2 pl-4 sm:pl-6"
            style={{ borderLeftColor: `${color}55` }}
          >
            <div className="flex items-baseline gap-2.5">
              {printed === null && (
                <span
                  aria-hidden="true"
                  className="font-mono text-[11px] tabular-nums tracking-[0.12em]"
                  style={{ color }}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <h3 className="text-[19px] leading-[1.25] text-white sm:text-[21px]">{step.title}</h3>
            </div>
            <div className="mt-4">
              <BlockStream blocks={step.blocks} fields="step" />
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Journal prompts
// ---------------------------------------------------------------------------

function JournalPrompts({
  model,
  color,
  onWritePrompt,
}: {
  model: PatternLongform;
  color: string;
  onWritePrompt: LongformUnderstandProps['onWritePrompt'];
}) {
  // Walk the section in document order so a group heading (e.g. "Optional
  // deeper reflection") stays directly above its own prompts.
  const rendered: React.ReactNode[] = [];
  let buffer: string[] = [];
  let key = 0;
  const flush = () => {
    if (buffer.length === 0) return;
    const prompts = buffer;
    buffer = [];
    rendered.push(
      <ul key={`prompts-${key++}`} className="grid gap-3 sm:grid-cols-2">
        {prompts.map((prompt) => (
          <li
            key={patternPromptId(prompt)}
            data-prompt-id={patternPromptId(prompt)}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5"
          >
            <p className="flex gap-2.5 text-[16px] italic leading-[1.7] text-slate-200 sm:text-[16.5px]">
              <Quote size={14} aria-hidden="true" className="mt-1.5 shrink-0 text-slate-500" />
              <span>
                <Inline text={prompt} />
              </span>
            </p>
            <button
              type="button"
              onClick={(event) => onWritePrompt(prompt, event.currentTarget)}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-3.5 text-[13px] font-semibold hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              style={{ color }}
              aria-label={`Write about this: ${prompt}`}
            >
              <PenLine size={13} aria-hidden="true" /> Write about this
            </button>
          </li>
        ))}
      </ul>,
    );
  };

  for (const item of model.journalItems) {
    if (item.kind === 'prompt') {
      buffer.push(item.text);
      continue;
    }
    flush();
    const noteKey = `note-${key++}`;
    rendered.push(
      <React.Fragment key={noteKey}>
        <BlockStream blocks={[item.block]} />
      </React.Fragment>,
    );
  }
  flush();

  return <div className="space-y-5">{rendered}</div>;
}

// ---------------------------------------------------------------------------
// Lookalikes — catalog-verified links only
// ---------------------------------------------------------------------------

function AdjacentPatternLinks({ topic, patternId, onOpenPattern }: { topic: LongformTopic; patternId: string; onOpenPattern: (slug: string) => void }) {
  const text = useMemo(
    () => topic.sections.flatMap((section) => section.blocks.map((block) => block.text)).join('\n\n'),
    [topic],
  );
  const links = useMemo(() => findAdjacentPatternLinks(text, { excludePatternId: patternId }), [text, patternId]);
  return (
    <>
      <BlockStream blocks={topic.sections.flatMap((section) => section.blocks)} />
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <p className={META}>Open a pattern named here</p>
        {links.length > 0 ? (
          <>
            <ul className="mt-3 flex flex-wrap gap-2">
              {links.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onOpenPattern(link.id)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-cyan-300/35 px-3.5 text-[13px] text-cyan-100 hover:bg-cyan-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    {link.title}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-1.5 text-[13px] leading-6 text-slate-400">
              <Link2 size={12} aria-hidden="true" /> Every linked name opens that pattern. A name without a link stays
              as text.
            </p>
          </>
        ) : (
          <p className="mt-2 text-[13px] leading-6 text-slate-400">
            No pattern named in this section has its own page yet, so the names above stay as text.
          </p>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// One topic
// ---------------------------------------------------------------------------

const SPECIAL_TOPICS = new Set(['tones', 'relationships', 'journal', 'roadmap', 'lookalikes']);

function TopicSection({
  topic,
  index,
  total,
  open,
  onToggle,
  model,
  color,
  patternId,
  onWritePrompt,
  onOpenPattern,
  tone,
  onToneChange,
  context,
  onContextChange,
}: {
  topic: LongformTopic;
  index: number;
  total: number;
  /** Whether this topic's panel is expanded. Several topics may be open. */
  open: boolean;
  onToggle: (topicId: string) => void;
  model: PatternLongform;
  color: string;
  patternId: string;
  onWritePrompt: LongformUnderstandProps['onWritePrompt'];
  onOpenPattern: (slug: string) => void;
  tone: LongformToneKey;
  onToneChange: (tone: LongformToneKey) => void;
  context: LongformContextKey;
  onContextChange: (context: LongformContextKey) => void;
}) {
  const blocks = topic.sections.flatMap((section) => section.blocks);
  const id = `longform-${topic.id}`;
  const headingId = `${id}-heading`;
  const panelId = `${id}-panel`;
  const showSourceHeadings = !SPECIAL_TOPICS.has(topic.id) && topic.sections.length >= 1;
  // Journal prompts are read and chosen side by side, so that one section is a
  // wider worksheet than the prose column. Every other topic keeps the measure.
  const width = topic.id === 'journal' ? 'lg:-mx-24 lg:w-[calc(100%+12rem)]' : '';
  // One plate for the section being read; the closed rows are a contents spine,
  // not thirteen more boxes. Thirteen equally bordered cards read as a deck of
  // the same card — the sameness this pass is meant to remove — so only the OPEN
  // section carries a border and a surface, and a closed one is just its number,
  // its title and its chevron.
  const shell = open ? 'rounded-2xl border border-white/15 bg-black/30' : 'border-b border-white/[0.07]';

  return (
    // A plain container, not a landmark: thirteen named <section>s would fill a
    // screen reader's landmark list with rows the reader is not in yet. The
    // topic heading stays an <h2> for heading navigation, and the OPEN panel is
    // the one thing that becomes a region — labelled by that heading.
    <div
      id={id}
      data-topic-section={topic.id}
      className={`${SECTION_SCROLL} ${width} transition-colors ${shell}`}
    >
      {/* The heading IS the control: a real button with aria-expanded, its own
          panel named by aria-controls, and a whole-row hit area. Collapsed is
          not "dimmed": the title stays at full reading size, so a closed
          section is still descriptive rather than a teaser. */}
      <h2 id={headingId} className="m-0">
        <button
          type="button"
          data-topic-toggle={topic.id}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => onToggle(topic.id)}
          className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 sm:px-6 sm:py-5 ${
            open ? 'rounded-t-2xl' : 'rounded-lg'
          }`}
        >
          <span aria-hidden="true" className="mt-2 w-9 shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="min-w-0 flex-1 text-[22px] leading-[1.15] text-white sm:text-[26px]">{topic.title}</span>
          {/* Position, for assistive tech only: "Overview — topic 3 of 13". The
              visible row stays the manuscript's own title, nothing else. */}
          <span className="sr-only">{` — topic ${index + 1} of ${total}`}</span>
          <ChevronDown
            size={20}
            aria-hidden="true"
            className={`mt-1 shrink-0 text-slate-400 transition-transform motion-reduce:transition-none ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </h2>

      {/* Unmounted while collapsed: nothing hidden stays in the tab order or in
          the accessibility tree, and there is no display:block utility that
          could resurrect a `hidden` panel. */}
      <div
        id={panelId}
        role="region"
        aria-labelledby={headingId}
        data-topic-panel={topic.id}
        className={open ? 'rounded-b-2xl border-t border-white/10 px-4 pb-5 pt-5 sm:px-6 sm:pb-6 sm:pt-6' : 'hidden'}
      >
        {open && (
          <div className="space-y-6">
            {topic.id === 'tones' && (
              <ToneProfiles model={model} color={color} tone={tone} onToneChange={onToneChange} />
            )}
            {topic.id === 'relationships' && (
              <RelationshipContexts model={model} color={color} context={context} onContextChange={onContextChange} />
            )}
            {topic.id === 'roadmap' && <Roadmap blocks={blocks} color={color} />}
            {topic.id === 'journal' && <JournalPrompts model={model} color={color} onWritePrompt={onWritePrompt} />}
            {topic.id === 'lookalikes' && (
              <AdjacentPatternLinks topic={topic} patternId={patternId} onOpenPattern={onOpenPattern} />
            )}
            {!SPECIAL_TOPICS.has(topic.id) &&
              (showSourceHeadings && topic.sections.length > 1 ? (
                topic.sections.map((section) => (
                  <section key={section.heading} className="space-y-4">
                    <h3
                      className="flex items-center gap-2.5 text-[12px] font-mono uppercase tracking-[0.18em] text-slate-400"
                      style={{ color: `${color}cc` }}
                    >
                      <span aria-hidden="true" className="h-px w-5 shrink-0" style={{ background: `${color}66` }} />
                      <span>{section.title}</span>
                    </h3>
                    <BlockStream blocks={section.blocks} headingBase={4} />
                  </section>
                ))
              ) : (
                <BlockStream blocks={blocks} />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

export function LongformUnderstand({
  model,
  color,
  patternId,
  patternTitle,
  onWritePrompt,
  onOpenPattern,
  onActiveTopic,
  initialTopic = null,
  onTopicChange,
}: LongformUnderstandProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  useReadingChrome(containerRef);
  const auth = useAuth();
  const owner = useMemo(
    () => resolveListOwner(auth.authResolved, auth.authUser),
    [auth.authResolved, auth.authUser],
  );
  // Tone and context are lifted here (not inside their panels) so the reading
  // position can remember which profile was on screen — and so collapsing a
  // topic cannot lose the reader's chosen voice or context.
  const [tone, setTone] = useState<LongformToneKey>('serious');
  const [context, setContext] = useState<LongformContextKey>('partnership');

  // ── Which topics are open ─────────────────────────────────────────────────
  // A SET, not an index: several sections may be open at once, and only the
  // reader's own action closes one. The first topic opens on entry, because a
  // page of thirteen closed rows would hide the manuscript it exists to show.
  const firstTopicId = model.topics[0]?.id ?? null;
  const [openTopics, setOpenTopics] = useState<string[]>(() => (firstTopicId ? [firstTopicId] : []));
  // The save path reads the open set without re-subscribing to it.
  const openTopicsRef = useRef(openTopics);
  openTopicsRef.current = openTopics;
  const openTopicIds = useMemo(() => new Set(openTopics), [openTopics]);

  const openTopic = useCallback((topicId: string) => {
    setOpenTopics((previous) => (previous.includes(topicId) ? previous : [...previous, topicId]));
  }, []);

  const toggleTopic = useCallback((topicId: string) => {
    setOpenTopics((previous) =>
      previous.includes(topicId) ? previous.filter((id) => id !== topicId) : [...previous, topicId],
    );
  }, []);

  /** The heading control is the focus target for a topic: the row a reader sees. */
  const focusTopicToggle = useCallback((topicId: string) => {
    const section = document.getElementById(`longform-${topicId}`);
    section?.querySelector<HTMLElement>('[data-topic-toggle]')?.focus({ preventScroll: true });
  }, []);

  const expandAllTopics = useCallback(() => {
    setOpenTopics(model.topics.map((topic) => topic.id));
  }, [model.topics]);

  // Collapsing everything can unmount the panel the reader's focus is inside.
  // Focus moves to that topic's own heading control in the same frame, so it is
  // never left on a node that no longer exists (or on <body>).
  const collapseAllTopics = useCallback(() => {
    const active = document.activeElement as HTMLElement | null;
    const focusedTopic = active?.closest<HTMLElement>('[data-topic-panel]')?.getAttribute('data-topic-panel') ?? null;
    setOpenTopics([]);
    if (focusedTopic) window.requestAnimationFrame(() => focusTopicToggle(focusedTopic));
  }, [focusTopicToggle]);

  // A different manuscript starts with its own first topic open.
  const manuscriptKey = model.sourceFile;
  useEffect(() => {
    setOpenTopics(model.topics[0] ? [model.topics[0].id] : []);
    // Only a new manuscript resets the accordion; an unrelated re-render of the
    // same model must not close what the reader just opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manuscriptKey]);

  const topicIds = useMemo(() => model.topics.map((topic) => `longform-${topic.id}`), [model.topics]);
  const { active: activeTopicId, reportJump } = useActiveTopic(topicIds, containerRef);
  const activeTopic = model.topics.find((topic) => `longform-${topic.id}` === activeTopicId) ?? null;

  // The sticky tab bar names the current topic, so a reader deep inside a
  // 13,000-word manuscript always knows where they are.
  useEffect(() => {
    if (!onActiveTopic) return;
    const index = activeTopic ? model.topics.indexOf(activeTopic) : -1;
    onActiveTopic(
      index >= 0 && activeTopic ? { index, total: model.topics.length, title: activeTopic.title } : null,
    );
  }, [activeTopic, model.topics, onActiveTopic]);

  // ── Placement after a layout change ──────────────────────────────────────
  // Opening a topic changes the page height, and a scroll measured before that
  // change lands in the wrong place (the panels above may collapse at the same
  // time). So a jump records WHERE it wants to land, and the placement runs in
  // a layout effect after the new open-set is in the DOM — measured against the
  // layout the reader will actually see. No double-frame guessing, no second
  // scroll fighting the smooth one.
  const pendingPlacement = useRef<
    | { kind: 'jump'; id: string; topicId: string; instant: boolean }
    | { kind: 'place'; topicId: string; ratio: number }
    | null
  >(null);

  /**
   * Puts a destination's top where the sticky bar's live bottom says it should
   * be. Runs once a jump has stopped moving: an instant jump corrects at once,
   * a smooth one on `scrollend` (with a timeout for engines that never fire it),
   * so the correction is one step and never an animation of its own.
   */
  const settleDestination = useCallback((node: HTMLElement, instant: boolean) => {
    const correct = () => {
      const region = scrollRegionFor(containerRef.current);
      const clearance = stickyClearance(region) + 8;
      const regionTop = region ? region.getBoundingClientRect().top : 0;
      const delta = node.getBoundingClientRect().top - regionTop - clearance;
      if (Math.abs(delta) < 3) return;
      if (region) region.scrollTop = Math.max(0, region.scrollTop + delta);
      else window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: 'auto' });
    };
    if (instant || prefersReducedMotion()) {
      correct();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.removeEventListener('scrollend', finish, true);
      correct();
    };
    document.addEventListener('scrollend', finish, true);
    window.setTimeout(finish, 900);
  }, []);

  /** Puts the scroll region at a remembered fraction of one topic. */
  const placeAt = useCallback((topicId: string, offsetRatio: number) => {
    const node = document.getElementById(`longform-${topicId}`);
    const region = scrollRegionFor(containerRef.current);
    if (!node || !region) return;
    const regionTop = region.getBoundingClientRect().top;
    const target = node.getBoundingClientRect().top - regionTop + region.scrollTop - stickyClearance(region) - 8;
    region.scrollTop = Math.max(0, target + offsetRatio * node.offsetHeight);
  }, []);

  const applyPlacement = useCallback(() => {
    const pending = pendingPlacement.current;
    if (!pending) return;
    pendingPlacement.current = null;
    if (pending.kind === 'place') {
      placeAt(pending.topicId, pending.ratio);
      return;
    }
    const selector = `#${CSS.escape(pending.id)}`;
    const node =
      containerRef.current?.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>(selector);
    if (!node) return;
    // Measured against the live sticky bar rather than delegated to
    // `scrollIntoView`: scroll-margin is not honoured consistently by every
    // scroll container, and a landing under the bar is the exact failure this
    // has to prevent. The same number the window measurement uses.
    const region = scrollRegionFor(containerRef.current);
    const clearance = stickyClearance(region) + 8;
    const nodeTop = node.getBoundingClientRect().top;
    if (region) {
      const target = nodeTop - region.getBoundingClientRect().top + region.scrollTop - clearance;
      region.scrollTo({ top: Math.max(0, target), behavior: pending.instant ? 'auto' : 'smooth' });
    } else {
      window.scrollTo({ top: Math.max(0, window.scrollY + nodeTop - clearance), behavior: 'auto' });
    }
    // A jump is measured against the bar BEFORE the reader has committed to the
    // scroll, and the bar is not the same shape then: on a phone it grows a
    // current-topic row and the shell bands step aside, both of which change how
    // much it covers. So measure the real thing once the travel has stopped and
    // nudge by whatever is left, rather than trusting the pre-scroll guess.
    settleDestination(node, Boolean(pending.instant));
    // Focus the heading control, not the panel: it is the row the reader sees
    // and the thing they can act on (collapse it, or move on). preventScroll
    // keeps the focus from competing with the scroll above.
    node.querySelector<HTMLElement>('[data-topic-toggle]')?.focus({ preventScroll: true });
  }, [placeAt, settleDestination]);

  useLayoutEffect(() => {
    if (!pendingPlacement.current) return;
    applyPlacement();
  }, [openTopics, applyPlacement]);

  /** Expands a destination, then scrolls to it and focuses its heading. */
  const jumpTo = useCallback(
    (id: string, options: { instant?: boolean } = {}) => {
      const topicId = id.startsWith('longform-') ? id.slice('longform-'.length) : id;
      pendingPlacement.current = {
        kind: 'jump',
        id,
        topicId,
        instant: Boolean(options.instant) || prefersReducedMotion(),
      };
      if (openTopicsRef.current.includes(topicId)) {
        // Already open: no open-set change will fire the layout effect, and the
        // layout is stable right now, so place it directly.
        applyPlacement();
        return;
      }
      openTopic(topicId);
    },
    [applyPlacement, openTopic],
  );

  // The contents list deals in topic ids; the sections themselves live at
  // longform-<id>, so the two never disagree about where a jump lands.
  const jumpToTopic = useCallback(
    (topicId: string) => {
      reportJump(`longform-${topicId}`);
      jumpTo(`longform-${topicId}`);
      onTopicChange?.(topicId);
    },
    [jumpTo, onTopicChange, reportJump],
  );

  const jumpTop = () => {
    const first = model.topics[0]?.id ?? 'definition';
    reportJump(`longform-${first}`);
    jumpTo(`longform-${first}`);
  };

  // ── Reading continuity ────────────────────────────────────────────────────
  // One mount does exactly one of three things:
  //   1. an explicit topic link lands on that topic (it outranks everything);
  //   2. otherwise the remembered place is restored, IF its topic still exists;
  //   3. otherwise the manuscript opens at the top, as supplied.
  // Saving is debounced and only ever records a topic id, a 0–1 offset, and the
  // selected tone/context — never manuscript text or anything personal.
  const restored = useRef(false);
  const saveTimer = useRef<number | null>(null);

  const measurePosition = useCallback(() => {
    const region = scrollRegionFor(containerRef.current);
    const regionTop = region ? region.getBoundingClientRect().top : 0;
    const anchor = regionTop + stickyClearance(region) + 8;
    // A section counts as entered once its heading row reaches the reading
    // line. Sub-pixel scroll rounding can leave a destination a fraction of a
    // pixel BELOW that line right after a jump lands on it, which used to
    // record the section above the one the reader was looking at (and its
    // "100% through" fraction), so a two-pixel tolerance is applied.
    const entered = anchor + 2;
    let currentId: string | null = null;
    let currentTop = 0;
    let currentHeight = 0;
    for (const topic of model.topics) {
      const node = document.getElementById(`longform-${topic.id}`);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      if (rect.top <= entered) {
        currentId = topic.id;
        currentTop = rect.top;
        currentHeight = rect.height;
      }
    }
    if (!currentId) return null;
    const ratio = currentHeight > 0 ? Math.min(1, Math.max(0, (anchor - currentTop) / currentHeight)) : 0;
    return { topicId: currentId, ratio };
  }, [model.topics]);

  // Where the reading region stood when this reader mounted. Restoration waits
  // for the storage owner (auth resolves after the first paint on a reload), and
  // a reader who has already scrolled by then has begun reading: landing them
  // somewhere else at that point is a jump they never asked for.
  const mountOffset = useRef<number | null>(null);
  useEffect(() => {
    const region = scrollRegionFor(containerRef.current);
    mountOffset.current = region ? region.scrollTop : window.scrollY;
  }, []);

  useEffect(() => {
    if (restored.current) return;
    // `owner` is null until auth resolves. Reading storage before then would
    // find nothing and quietly lose the reader's place on every reload, so the
    // restore simply waits — one frame later in practice.
    if (!owner) return;
    const known = (candidate: string | null): candidate is string =>
      Boolean(candidate) && model.topics.some((topic) => topic.id === candidate);
    const frame = window.requestAnimationFrame(() => {
      // The guard is set inside the frame, not before it: React's development
      // double-mount cancels this frame from the first effect run, and the
      // second run must still be allowed to land.
      if (restored.current) return;
      const explicit = known(initialTopic);
      if (!explicit && mountOffset.current !== null) {
        const region = scrollRegionFor(containerRef.current);
        const offset = region ? region.scrollTop : window.scrollY;
        // 24px of tolerance: a stray wheel tick is not "reading elsewhere".
        if (Math.abs(offset - mountOffset.current) > 24) {
          restored.current = true;
          return;
        }
      }
      restored.current = true;
      const saved = loadLongformPosition(owner, patternId);
      if (saved) {
        if (saved.tone) setTone(saved.tone);
        if (saved.context) setContext(saved.context);
      }
      if (known(initialTopic)) {
        // Deep link: open the destination (it may be collapsed), jump without
        // smooth travel from the header, and move focus, because this was a
        // deliberate navigation. The sections the reader already had open come
        // back with it — arriving at one topic should not close the rest of
        // their reading — and the destination is added to that set, so it is
        // always expanded and therefore always visible.
        const open = Array.from(new Set([initialTopic, ...(saved?.openTopicIds ?? [])].filter(known)));
        reportJump(`longform-${initialTopic}`);
        pendingPlacement.current = {
          kind: 'jump',
          id: `longform-${initialTopic}`,
          topicId: initialTopic,
          instant: true,
        };
        const unchanged =
          open.length === openTopicsRef.current.length && open.every((id) => openTopicsRef.current.includes(id));
        if (unchanged) applyPlacement();
        else setOpenTopics(open);
        onTopicChange?.(initialTopic);
        return;
      }
      if (saved && model.topics.some((topic) => topic.id === saved.topicId)) {
        // The sections that were open come back open, and the place itself is
        // always one of them — a remembered position inside a closed panel
        // would restore a scroll offset to nothing.
        const open = Array.from(new Set([saved.topicId, ...(saved.openTopicIds ?? [])].filter(known)));
        reportJump(`longform-${saved.topicId}`);
        // The panels mount with this state change, so the restore is placed by
        // the same layout effect a jump uses — measured in the layout the
        // reader will actually see, not the collapsed one.
        pendingPlacement.current = { kind: 'place', topicId: saved.topicId, ratio: saved.offsetRatio };
        const unchanged =
          open.length === openTopicsRef.current.length && open.every((id) => openTopicsRef.current.includes(id));
        if (unchanged) applyPlacement();
        else setOpenTopics(open);
      }
    });
    return () => window.cancelAnimationFrame(frame);
    // Deliberately keyed on the owner only: the first run that has a storage
    // owner is the one that lands, and nothing after it re-lands the reader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner]);

  /**
   * Writes the current place: topic, fraction into it, voice, context, and the
   * sections that are open. Nothing else — no text, nothing personal.
   */
  const persistPosition = useCallback(() => {
    if (!owner) return;
    const position = measurePosition();
    if (!position) return;
    saveLongformPosition(owner, patternId, {
      topicId: position.topicId,
      offsetRatio: position.ratio,
      tone,
      context: context as StoredContextKey,
      openTopicIds: openTopicsRef.current,
      updatedAt: new Date().toISOString(),
    });
  }, [owner, patternId, measurePosition, tone, context]);

  useEffect(() => {
    if (!owner) return;
    const onScroll = () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(persistPosition, 400);
    };
    document.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      // Leaving the reader is a stop, not a gap: record it without waiting.
      persistPosition();
    };
  }, [owner, persistPosition]);

  // Opening a section, switching voice or switching context changes what the
  // reader is looking at without necessarily scrolling, so each one is saved
  // too — otherwise a reload would restore the old shape of the page. Settled
  // on a short delay so a burst of toggles writes once.
  useEffect(() => {
    if (!restored.current) return;
    const timer = window.setTimeout(persistPosition, 250);
    return () => window.clearTimeout(timer);
  }, [openTopics, tone, context, persistPosition]);

  // A topic link that names nothing in this manuscript is ignored by the page;
  // the manuscript still opens from the top and the bad parameter is dropped
  // so a reload does not repeat the mistake.
  useEffect(() => {
    if (!initialTopic) return;
    if (model.topics.some((topic) => topic.id === initialTopic)) return;
    onTopicChange?.(null);
  }, [initialTopic, model.topics, onTopicChange]);

  return (
    <div ref={containerRef} className="space-y-4">
      <TopicNav
        topics={model.topics}
        activeTopicId={activeTopicId}
        openCount={openTopics.length}
        onJump={jumpToTopic}
        onExpandAll={expandAllTopics}
        onCollapseAll={collapseAllTopics}
      />

      {/* Reader-facing framing only. Counts, word totals and the source file
          live in the closed disclosure at the end of the reading flow. */}
      <p className="px-1 text-[13px] leading-6 text-slate-400">An editorial lens, never a diagnosis.</p>

      <div className="space-y-4">
        {model.topics.map((topic, index) => (
          <React.Fragment key={topic.id}>
            <TopicSection
              topic={topic}
              index={index}
              total={model.topics.length}
              open={openTopicIds.has(topic.id)}
              onToggle={toggleTopic}
              model={model}
              color={color}
              patternId={patternId}
              onWritePrompt={onWritePrompt}
              onOpenPattern={onOpenPattern}
              tone={tone}
              onToneChange={setTone}
              context={context}
              onContextChange={setContext}
            />
          </React.Fragment>
        ))}
      </div>

      {model.absentTopics.length > 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 p-4 sm:p-5">
          <p className="text-[14px] font-semibold text-slate-200">Not in this manuscript</p>
          <p className="mt-1 text-[13px] leading-6 text-slate-400">
            {model.absentTopics.map((topic) => topic.title).join(' · ')}. The supplied manuscript does not contain these
            sections; nothing is filled in on their behalf.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <details className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/[0.015] px-4 py-3">
          <summary className="cursor-pointer text-[13px] text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            About this manuscript
          </summary>
          <div className="mt-2 space-y-1 text-[12px] leading-6 text-slate-400">
            <p>
              {model.counts.readerSections} reader sections · {model.counts.words.toLocaleString()} words
              {model.manuscriptTitle ? ` · “${model.manuscriptTitle}”` : ''}.
            </p>
            <p className="break-words font-mono text-[11px] text-slate-500">Source file: {model.sourceFile}</p>
            <p>Every paragraph is shown as supplied. Editorial notes are held out of the reading flow.</p>
          </div>
        </details>
        <button
          type="button"
          onClick={jumpTop}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3.5 text-[13px] text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          aria-label={`Back to the first topic of ${patternTitle}`}
        >
          Back to the top
        </button>
      </div>
    </div>
  );
}

/** Honest state while the manuscript chunk loads. */
export function LongformLoading({ color }: { color: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-6">
      <p className="text-[15px] text-slate-300">Loading the full manuscript…</p>
      <div className="space-y-2" aria-hidden="true">
        <div className="h-3 w-2/3 rounded bg-white/10" style={{ background: `${color}22` }} />
        <div className="h-3 w-full rounded bg-white/[0.06]" />
        <div className="h-3 w-5/6 rounded bg-white/[0.06]" />
      </div>
    </div>
  );
}

/** Honest state when the chunk fails: never silently fall back to old copy. */
export function LongformError() {
  return (
    <div role="alert" className="rounded-2xl border border-amber-300/30 bg-amber-300/[0.04] p-5">
      <p className="text-[15px] font-semibold text-amber-100">The full manuscript could not be loaded.</p>
      <p className="mt-1 text-[13px] leading-6 text-amber-200/80">
        The handbook and media tabs on this page are unaffected. Reloading the page usually retries the manuscript.
      </p>
    </div>
  );
}
