// The Understand experience for a pattern whose long-form manuscript exists.
//
// One renderer for all sixteen manuscripts. It draws the parsed model from
// src/lib/patterns/longform.ts and adds NOTHING to the copy: every paragraph,
// bullet, numbered prompt, labelled roadmap field and subheading on screen came
// out of content-import/pattern-longforms/.
//
// Layout rules this file is responsible for:
//   - prose is capped at a readable measure (~68ch) and set at 15px/1.9 — no
//     line clamps, no max-height, no excerpt limits anywhere;
//   - one topic navigation at the top, and every section carries scroll-mt-28
//     so a jump clears the page's sticky tab bar;
//   - a jump moves keyboard/AT focus to the section itself (tabIndex -1), the
//     same contract the compact page already used;
//   - a canonical topic the manuscript genuinely does not carry is named as
//     absent instead of being shown empty or filled in.
//
// Editorial sections ("Not App Copy") are parsed and kept with their source,
// and are deliberately absent from this component's props.

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Link2, PenLine, Quote } from 'lucide-react';
import type { LongformBlock, LongformContextKey, LongformTopic, PatternLongform } from '../../../lib/patterns/longform';
import { groupRoadmapSteps } from '../../../lib/patterns/longform';
import { findAdjacentPatternLinks } from '../../../lib/patterns/longformLinks';
import { patternPromptId } from '../../../lib/journal/promptIdentity';

const PROSE = 'max-w-[68ch]';
const SECTION_SCROLL = 'scroll-mt-28';

export interface LongformUnderstandProps {
  model: PatternLongform;
  color: string;
  patternId: string;
  patternTitle: string;
  /** Opens the existing journal editor for one prompt. */
  onWritePrompt: (prompt: string, opener: HTMLElement | null) => void;
  /** Opens a catalog-verified adjacent pattern (same id contract as pairings). */
  onOpenPattern: (patternId: string) => void;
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
          className={`${PROSE} space-y-2 ${ListTag === 'ol' ? 'list-decimal' : 'list-disc'} pl-5 text-[15px] leading-8 text-slate-200 marker:text-slate-500`}
        >
          {run.map((item, itemIndex) => (
            <li key={itemIndex}>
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
          <h3 key={`h-${key++}`} id={block.id} className="mt-8 text-lg font-black leading-7 text-white first:mt-0">
            <Inline text={block.text} />
          </h3>,
        );
      } else if (level === 4) {
        nodes.push(
          <h4 key={`h-${key++}`} id={block.id} className="mt-6 text-base font-bold leading-6 text-white">
            <Inline text={block.text} />
          </h4>,
        );
      } else {
        nodes.push(
          <h5 key={`h-${key++}`} id={block.id} className="mt-5 text-sm font-bold uppercase tracking-wider text-slate-200">
            <Inline text={block.text} />
          </h5>,
        );
      }
      continue;
    }

    if (block.kind === 'lead') {
      nodes.push(
        <p key={`lead-${key++}`} className={`${PROSE} mt-6 text-base font-black leading-7 text-white`}>
          <Inline text={block.text.replace(/^\*\*|\*\*$/g, '')} />
        </p>,
      );
      continue;
    }

    if (block.kind === 'field') {
      nodes.push(
        <div
          key={`field-${key++}`}
          className="grid gap-1 rounded-xl border border-white/5 bg-white/[0.02] p-3 sm:grid-cols-[7.5rem_1fr] sm:gap-3"
        >
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{block.label}</p>
          <p className="text-[14px] leading-7 text-slate-200">
            <Inline text={fieldValue(block)} />
          </p>
        </div>,
      );
      continue;
    }

    nodes.push(
      <p key={`p-${key++}`} className={`${PROSE} text-[15px] leading-8 text-slate-200`}>
        <Inline text={block.text} />
      </p>,
    );
  }

  return <div className="space-y-4">{nodes}</div>;
}

// ---------------------------------------------------------------------------
// Topic navigation
// ---------------------------------------------------------------------------

function TopicNav({ topics, onJump }: { topics: LongformTopic[]; onJump: (id: string) => void }) {
  return (
    <nav aria-label="Topics in this manuscript" className="rounded-2xl border border-white/10 bg-white/[0.015] p-4">
      <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">On this page</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {topics.map((topic, index) => (
          <li key={topic.id}>
            <button
              type="button"
              onClick={() => onJump(`longform-${topic.id}`)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[11px] text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <span className="font-mono text-[9px] text-slate-500">{String(index + 1).padStart(2, '0')}</span>
              {topic.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Tone profiles
// ---------------------------------------------------------------------------

const TONE_KEYS = ['serious', 'witty', 'brutal'] as const;

function ToneProfiles({ model, color }: { model: PatternLongform; color: string }) {
  const [tone, setTone] = useState<(typeof TONE_KEYS)[number]>('serious');
  const active = model.tones[tone];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Tone profiles">
        {TONE_KEYS.map((key) => {
          const selected = key === tone;
          const available = Boolean(model.tones[key]);
          return (
            <button
              key={key}
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTone(key)}
              title={available ? `${key} profile` : `${key} — not in this manuscript`}
              className={`min-h-10 rounded-xl border px-4 text-[11px] font-mono font-black uppercase tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                selected
                  ? 'text-white'
                  : available
                    ? 'border-white/10 text-slate-400 hover:text-slate-200'
                    : 'border-dashed border-white/10 text-slate-600 hover:text-slate-400'
              }`}
              style={selected ? { background: `${color}1f`, borderColor: `${color}55` } : undefined}
            >
              {key}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={`${tone} tone profile`} className="space-y-4">
        {active ? (
          <>
            <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
              {active.heading}
            </p>
            <BlockStream blocks={active.blocks} />
          </>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm leading-6 text-slate-400">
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

function RelationshipContexts({ model, color }: { model: PatternLongform; color: string }) {
  const [context, setContext] = useState<LongformContextKey>('partnership');
  const current = model.relationshipContexts.find((group) => group.key === context) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Relationship contexts">
        {CONTEXT_ORDER.map((key) => {
          const selected = key === context;
          const available = model.relationshipContexts.some((group) => group.key === key);
          return (
            <button
              key={key}
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setContext(key)}
              title={available ? CONTEXT_LABELS[key] : `${CONTEXT_LABELS[key]} — not in this manuscript`}
              className={`min-h-10 rounded-full border px-3.5 text-[10px] font-mono font-black uppercase tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                selected
                  ? 'text-white'
                  : available
                    ? 'border-white/10 text-slate-400 hover:text-slate-200'
                    : 'border-dashed border-white/10 text-slate-600 hover:text-slate-400'
              }`}
              style={selected ? { background: `${color}1f`, borderColor: `${color}55`, color } : undefined}
            >
              {CONTEXT_LABELS[key]}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={`${CONTEXT_LABELS[context]} relationship context`}>
        {current ? (
          <div className="space-y-4">
            <p className="text-sm font-black text-white">{current.heading}</p>
            <BlockStream blocks={current.blocks} />
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm leading-6 text-slate-400">
            This manuscript does not separate out a {CONTEXT_LABELS[context]} section. The other three contexts and the
            cross-context notes below are the supplied content.
          </p>
        )}
      </div>

      {model.relationshipAcross.length > 0 && (
        <div className="space-y-4 border-t border-white/10 pt-4">
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Across all four contexts</p>
          {model.relationshipAcross.map((group) => (
            <div key={group.heading} className="space-y-3">
              <h3 className="text-base font-bold leading-6 text-white">{group.heading}</h3>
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
    <div className="space-y-3">
      {preamble.length > 0 && <BlockStream blocks={preamble} />}
      {steps.map((step, index) => (
        <article
          key={`${step.title}-${index}`}
          className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5"
          style={{ borderLeftColor: `${color}66`, borderLeftWidth: 3 }}
        >
          <h3 className="text-base font-black leading-6 text-white">{step.title}</h3>
          <BlockStream blocks={step.blocks} />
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
            className="flex flex-col justify-between gap-2 rounded-2xl border border-white/5 bg-white/[0.02] p-4"
          >
            <p className={`${PROSE} flex gap-2 text-[14px] italic leading-7 text-slate-200`}>
              <Quote size={12} aria-hidden="true" className="mt-2 shrink-0 text-slate-600" />
              <span>
                <Inline text={prompt} />
              </span>
            </p>
            <button
              type="button"
              onClick={(event) => onWritePrompt(prompt, event.currentTarget)}
              className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-[10px] font-mono font-black uppercase tracking-widest hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              style={{ color }}
              aria-label={`Write about this: ${prompt}`}
            >
              <PenLine size={12} aria-hidden="true" /> Write about this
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

  return <div className="space-y-4">{rendered}</div>;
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
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Open a pattern named here</p>
        {links.length > 0 ? (
          <>
            <ul className="mt-2 flex flex-wrap gap-2">
              {links.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onOpenPattern(link.id)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-cyan-300/30 px-3 text-[11px] text-cyan-100 hover:bg-cyan-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    {link.title}
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-center gap-1.5 text-[10px] leading-5 text-slate-500">
              <Link2 size={10} aria-hidden="true" /> Every link above resolves in the catalog. Names without a link are
              left as text rather than pointed at a pattern that may not match.
            </p>
          </>
        ) : (
          <p className="mt-2 text-[11px] leading-5 text-slate-500">
            No catalog pattern is named verbatim in this section, so nothing here is linked. The names above stay as
            text.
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
}: {
  topic: LongformTopic;
  index: number;
  total: number;
  model: PatternLongform;
  color: string;
  patternId: string;
  onWritePrompt: LongformUnderstandProps['onWritePrompt'];
  onOpenPattern: (slug: string) => void;
}) {
  const blocks = topic.sections.flatMap((section) => section.blocks);
  const id = `longform-${topic.id}`;
  const showSourceHeadings = !SPECIAL_TOPICS.has(topic.id) && topic.sections.length >= 1;

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-heading`}
      className={`${SECTION_SCROLL} space-y-4 rounded-3xl border border-white/10 bg-black/25 p-5 focus:outline-none sm:p-6`}
    >
      <header className="space-y-1">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </p>
        <h2 id={`${id}-heading`} className="text-xl font-black leading-7 text-white sm:text-2xl">
          {topic.title}
        </h2>
      </header>

      {topic.id === 'tones' && <ToneProfiles model={model} color={color} />}
      {topic.id === 'relationships' && <RelationshipContexts model={model} color={color} />}
      {topic.id === 'roadmap' && <Roadmap blocks={blocks} color={color} />}
      {topic.id === 'journal' && <JournalPrompts model={model} color={color} onWritePrompt={onWritePrompt} />}
      {topic.id === 'lookalikes' && <AdjacentPatternLinks topic={topic} patternId={patternId} onOpenPattern={onOpenPattern} />}
      {!SPECIAL_TOPICS.has(topic.id) &&
        (showSourceHeadings && topic.sections.length > 1 ? (
          topic.sections.map((section) => (
            <div key={section.heading} className="space-y-3">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{section.title}</p>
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

export function LongformUnderstand({ model, color, patternId, patternTitle, onWritePrompt, onOpenPattern }: LongformUnderstandProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Jumping clears the sticky tab bar (each section carries scroll-mt-28) and
  // moves focus to the section, so keyboard and screen-reader users land where
  // sighted readers scroll. preventScroll keeps the focus from fighting the
  // smooth scroll.
  const jumpTo = useCallback((id: string) => {
    const node = containerRef.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!node) return;
    node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    node.focus({ preventScroll: true });
  }, []);

  const jumpTop = () => jumpTo(`longform-${model.topics[0]?.id ?? 'definition'}`);

  return (
    <div ref={containerRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.015] px-4 py-3">
        <p className="text-[11px] leading-5 text-slate-400">
          <span className="font-mono uppercase tracking-widest text-slate-500">Full manuscript</span>{' '}
          {model.counts.readerSections} reader sections · {model.counts.words.toLocaleString()} words, complete as supplied.
          {model.manuscriptTitle && <> Source: “{model.manuscriptTitle}”.</>}
        </p>
        <p className="text-[10px] uppercase tracking-wider text-slate-500">An editorial lens, never a diagnosis</p>
      </div>

      <TopicNav topics={model.topics} onJump={jumpTo} />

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
          />
          </React.Fragment>
        ))}
      </div>

      {model.absentTopics.length > 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 p-4">
          <p className="text-xs font-bold text-slate-300">Not in this manuscript</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            {model.absentTopics.map((topic) => topic.title).join(' · ')}. The supplied manuscript does not contain
            these sections; nothing is filled in on their behalf.
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={jumpTop}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[10px] font-mono uppercase tracking-widest text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          aria-label={`Back to the first topic of ${patternTitle}`}
        >
          Back to the top of the manuscript
        </button>
      </div>
    </div>
  );
}

/** Honest state while the manuscript chunk loads. */
export function LongformLoading({ color }: { color: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3 rounded-3xl border border-white/10 bg-black/25 p-6">
      <p className="text-sm text-slate-300">Loading the full manuscript…</p>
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
    <div role="alert" className="rounded-3xl border border-amber-300/30 bg-amber-300/[0.04] p-5">
      <p className="text-sm font-bold text-amber-100">The full manuscript could not be loaded.</p>
      <p className="mt-1 text-[12px] leading-6 text-amber-200/80">
        The handbook and media tabs on this page are unaffected. Reloading the page usually retries the manuscript.
      </p>
    </div>
  );
}
