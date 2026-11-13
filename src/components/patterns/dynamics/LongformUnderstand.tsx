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
//   - the topic navigation is readable on a desktop and a labelled selector on
//     a phone, it tracks the section in view, and every section keeps its
//     stable id so deep links still land;
//   - every section carries scroll-mt so a jump clears the sticky tab bar, and
//     a jump moves keyboard/AT focus to the section itself (tabIndex -1);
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
import { ArrowUpRight, Link2, PenLine, Quote } from 'lucide-react';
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
  const regionTop = region ? region.getBoundingClientRect().top : 0;
  return Math.max(0, bar.getBoundingClientRect().bottom - regionTop);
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

function BlockStream({ blocks }: { blocks: LongformBlock[] }) {
  const nodes: React.ReactNode[] = [];
  let index = 0;
  let key = 0;

  while (index < blocks.length) {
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
      const level = block.level ?? 3;
      if (level <= 3) {
        nodes.push(
          <h3 key={`h-${key++}`} id={block.id} className="mt-10 text-[21px] text-white first:mt-0 sm:text-[23px]">
            <Inline text={block.text} />
          </h3>,
        );
      } else if (level === 4) {
        nodes.push(
          <h4 key={`h-${key++}`} id={block.id} className="mt-8 text-[19px] text-white sm:text-[20px]">
            <Inline text={block.text} />
          </h4>,
        );
      } else {
        // Comparison subheads ("How it differs from …") are full sentences, not
        // gutter labels: sentence case at reading size, never tiny uppercase.
        nodes.push(
          <h5 key={`h-${key++}`} id={block.id} className="mt-8 text-[16px] font-semibold text-slate-100 sm:text-[17px]">
            <Inline text={block.text} />
          </h5>,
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
      // A labelled value is a definition row, not a form cell: label above the
      // text on phones, a quiet label gutter on wider screens, and no border of
      // its own — spacing carries the structure.
      nodes.push(
        <div key={`field-${key++}`} className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-x-5">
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
  onJump,
}: {
  topics: LongformTopic[];
  activeTopicId: string | null;
  onJump: (id: string) => void;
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[12px] font-mono uppercase tracking-[0.18em] text-slate-300">Contents</h2>
        <p className="text-[13px] text-slate-400" aria-live="polite">
          {topics.length} topics{active ? ` · now reading ${active.title}` : ''}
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
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tone profiles">
        {TONE_KEYS.map((key, index) => {
          const selected = key === tone;
          const available = Boolean(model.tones[key]);
          return (
            <button
              key={key}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(key)}
              onKeyDown={(event) => onKeyDown(event, index)}
              title={available ? `${TONE_LABELS[key]} profile` : `${TONE_LABELS[key]} — not in this manuscript`}
              className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                selected
                  ? 'text-white'
                  : available
                    ? 'border-white/15 text-slate-300 hover:border-white/25 hover:text-white'
                    : 'border-dashed border-white/10 text-slate-500 hover:text-slate-400'
              }`}
              style={selected ? { background: `${color}1f`, borderColor: `${color}66` } : undefined}
            >
              {TONE_LABELS[key]}
            </button>
          );
        })}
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
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Relationship contexts">
        {CONTEXT_ORDER.map((key, index) => {
          const selected = key === context;
          const available = model.relationshipContexts.some((group) => group.key === key);
          return (
            <button
              key={key}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(key)}
              onKeyDown={(event) => onKeyDown(event, index)}
              title={available ? CONTEXT_LABELS[key] : `${CONTEXT_LABELS[key]} — not in this manuscript`}
              className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                selected
                  ? 'text-white'
                  : available
                    ? 'border-white/15 text-slate-300 hover:border-white/25 hover:text-white'
                    : 'border-dashed border-white/10 text-slate-500 hover:text-slate-400'
              }`}
              style={selected ? { background: `${color}1f`, borderColor: `${color}66` } : undefined}
            >
              {CONTEXT_LABELS[key]}
            </button>
          );
        })}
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
      {steps.map((step, index) => (
        <article
          key={`${step.title}-${index}`}
          // A step is one unit of practice: a rule in the margin, a real
          // heading, and air between the labelled parts — not a bordered form.
          className="border-l-2 pl-4 sm:pl-6"
          style={{ borderLeftColor: `${color}55` }}
        >
          <h3 className="text-[19px] leading-[1.25] text-white sm:text-[21px]">{step.title}</h3>
          <div className="mt-4">
            <BlockStream blocks={step.blocks} />
          </div>
        </article>
      ))}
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
  const showSourceHeadings = !SPECIAL_TOPICS.has(topic.id) && topic.sections.length >= 1;
  // Journal prompts are read and chosen side by side, so that one section is a
  // wider worksheet than the prose column. Every other topic keeps the measure.
  const width = topic.id === 'journal' ? 'lg:-mx-24 lg:w-[calc(100%+12rem)]' : '';

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-heading`}
      className={`${SECTION_SCROLL} ${width} space-y-6 rounded-2xl border border-white/10 bg-black/25 px-4 py-5 focus:outline-none sm:px-7 sm:py-7`}
    >
      <header className="space-y-2">
        <p className={META}>
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </p>
        <h2 id={`${id}-heading`} className="text-[26px] leading-[1.1] text-white sm:text-[30px]">
          {topic.title}
        </h2>
      </header>

      {topic.id === 'tones' && (
        <ToneProfiles model={model} color={color} tone={tone} onToneChange={onToneChange} />
      )}
      {topic.id === 'relationships' && (
        <RelationshipContexts model={model} color={color} context={context} onContextChange={onContextChange} />
      )}
      {topic.id === 'roadmap' && <Roadmap blocks={blocks} color={color} />}
      {topic.id === 'journal' && <JournalPrompts model={model} color={color} onWritePrompt={onWritePrompt} />}
      {topic.id === 'lookalikes' && <AdjacentPatternLinks topic={topic} patternId={patternId} onOpenPattern={onOpenPattern} />}
      {!SPECIAL_TOPICS.has(topic.id) &&
        (showSourceHeadings && topic.sections.length > 1 ? (
          topic.sections.map((section) => (
            <div key={section.heading} className="space-y-4">
              <p className={META}>{section.title}</p>
              <BlockStream blocks={section.blocks} />
            </div>
          ))
        ) : (
          <BlockStream blocks={blocks} />
        ))}
    </section>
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
  // position can remember which profile was on screen.
  const [tone, setTone] = useState<LongformToneKey>('serious');
  const [context, setContext] = useState<LongformContextKey>('partnership');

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

  // Jumping clears the sticky tab bar (each section carries scroll-mt) and
  // moves focus to the section, so keyboard and screen-reader users land where
  // sighted readers scroll. preventScroll keeps the focus from fighting the
  // smooth scroll.
  const jumpTo = useCallback((id: string, options: { instant?: boolean } = {}) => {
    const selector = `#${CSS.escape(id)}`;
    const node =
      containerRef.current?.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>(selector);
    if (!node) return;
    node.scrollIntoView({ behavior: options.instant || prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    node.focus({ preventScroll: true });
  }, []);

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
    let currentId: string | null = null;
    let currentTop = 0;
    let currentHeight = 0;
    for (const topic of model.topics) {
      const node = document.getElementById(`longform-${topic.id}`);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      if (rect.top <= anchor) {
        currentId = topic.id;
        currentTop = rect.top;
        currentHeight = rect.height;
      }
    }
    if (!currentId) return null;
    const ratio = currentHeight > 0 ? Math.min(1, Math.max(0, (anchor - currentTop) / currentHeight)) : 0;
    return { topicId: currentId, ratio };
  }, [model.topics]);

  useEffect(() => {
    if (restored.current) return;
    const known = (candidate: string | null): candidate is string =>
      Boolean(candidate) && model.topics.some((topic) => topic.id === candidate);
    const frame = window.requestAnimationFrame(() => {
      // The guard is set inside the frame, not before it: React's development
      // double-mount cancels this frame from the first effect run, and the
      // second run must still be allowed to land.
      if (restored.current) return;
      restored.current = true;
      if (known(initialTopic)) {
        // Deep link: jump immediately (no smooth travel from the header) and
        // move focus, because this was a deliberate navigation.
        reportJump(`longform-${initialTopic}`);
        jumpTo(`longform-${initialTopic}`, { instant: true });
        onTopicChange?.(initialTopic);
        return;
      }
      const saved = loadLongformPosition(owner, patternId);
      if (saved && model.topics.some((topic) => topic.id === saved.topicId)) {
        if (saved.tone) setTone(saved.tone);
        if (saved.context) setContext(saved.context);
        reportJump(`longform-${saved.topicId}`);
        const node = document.getElementById(`longform-${saved.topicId}`);
        const region = scrollRegionFor(containerRef.current);
        if (node && region) {
          const regionTop = region.getBoundingClientRect().top;
          const target = node.getBoundingClientRect().top - regionTop + region.scrollTop - stickyClearance(region) - 8;
          region.scrollTop = Math.max(0, target + saved.offsetRatio * node.offsetHeight);
        }
      }
    });
    return () => window.cancelAnimationFrame(frame);
    // Deliberately once per mount: a later owner resolution must not re-land a
    // reader who has already started reading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!owner) return;
    const onScroll = () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => {
        const position = measurePosition();
        if (!position) return;
        saveLongformPosition(owner, patternId, {
          topicId: position.topicId,
          offsetRatio: position.ratio,
          tone,
          context: context as StoredContextKey,
          updatedAt: new Date().toISOString(),
        });
      }, 400);
    };
    document.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      // Leaving the reader is a stop, not a gap: record it without waiting.
      const position = measurePosition();
      if (position) {
        saveLongformPosition(owner, patternId, {
          topicId: position.topicId,
          offsetRatio: position.ratio,
          tone,
          context: context as StoredContextKey,
          updatedAt: new Date().toISOString(),
        });
      }
    };
  }, [owner, patternId, measurePosition, tone, context]);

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
      <TopicNav topics={model.topics} activeTopicId={activeTopicId} onJump={jumpToTopic} />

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
