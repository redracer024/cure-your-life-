// Shared pattern page — ONE renderer for every pattern.
//
// Nothing in this file is Chronic-Procrastinator-specific. The page reads a
// resolved model (src/lib/patterns/sharedPage.ts) built from the existing
// canonical record, Classic entry, handbooks, media registry and journal
// prompts, plus a per-pattern config entry (src/data/patterns/pageConfig.ts).
// Enabling another pattern is a config entry, not another page.
//
// Layout: a wide shell (max-w-7xl) that uses the available page width, with
// prose capped at a readable measure (~68ch) inside it. The loop and the
// relationship panels get the full width: a numbered grid on desktop, a stack
// on mobile, never a horizontal scroller.
//
// Gates preserved: a section renders only when its model content is
// substantive; a tab renders only when the viewer can fill it; editorial
// preview may show revised tone copy beside the original, never instead of it.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Compass, HeartHandshake, Link2, Maximize2, Minimize2, PenLine, Play, Quote, Users } from 'lucide-react';
import { SplitRevealHeading } from '../../ui/SplitRevealHeading';
import type { BrutalGuide, PatternDefinition, RecoveryGuide } from '../../../lib/patterns/canonicalPattern';
import type { SharedPageModel, SharedTabId } from '../../../lib/patterns/sharedPage';
import { guideChapterText, useReadAloud } from '../../../hooks/useReadAloud';
import { DetailEmptyState, RecoveryTab, SatireTab, type PilotRecoveryIntro } from './PatternDetailTabs';
import { PatternMediaHub } from './PatternMediaHub';
import { ReadAloudButton } from './ReadAloudButton';
import { JournalPromptDialog } from './JournalPromptDialog';
import { LongformError, LongformLoading, LongformUnderstand } from './LongformUnderstand';
import { usePatternLongform } from '../../../hooks/usePatternLongform';
import { clearLongformTopicParam, writeLongformTopicParam } from '../../../lib/navigation/longformTopicUrlState';

const PROSE = 'max-w-[68ch]';

export interface SharedPatternPageProps {
  model: SharedPageModel;
  pattern: PatternDefinition;
  color: string;
  satire: BrutalGuide | null;
  recovery: RecoveryGuide | null;
  satireSharedWith: string[];
  recoverySharedWith: string[];
  practiceIds: string[];
  genres: { genreId: string; genreTitle: string }[];
  initialTab?: SharedTabId;
  /** Reports a top-level tab change so the host can keep the URL honest. */
  onTabChange?: (tab: SharedTabId) => void;
  onOpenSatire: (slug: string, options?: { preview?: boolean }) => void;
  onOpenRecovery: (slug: string, options?: { preview?: boolean }) => void;
  onNavigatePractices: () => void;
  onOpenPattern: (slug: string) => void;
  onOpenGenre?: (genreId: string) => void;
  /** Topic named by a deliberate `?topic=` link (null when the page opened plainly). */
  initialTopic?: string | null;
  /** The Classic reset/boundary sequence shown at the top of Recovery. */
  recoveryIntro?: PilotRecoveryIntro | null;
  /** Editorial preview: revised tone copy with the original one switch away. */
  revisedTones?: { serious?: string[]; witty?: string[]; brutal?: string[]; note?: string } | null;
}

const TAB_META: Record<SharedTabId, { label: string; icon: React.ReactNode }> = {
  understand: { label: 'Understand', icon: <Compass size={14} aria-hidden="true" /> },
  satire: { label: 'Satire', icon: <BookOpen size={14} aria-hidden="true" /> },
  recovery: { label: 'Recovery', icon: <HeartHandshake size={14} aria-hidden="true" /> },
  media: { label: 'Media', icon: <Play size={14} aria-hidden="true" /> },
};

// ---------------------------------------------------------------------------
// Small shared pieces
// ---------------------------------------------------------------------------

function SectionShell({ id, title, children, hint }: { id: string; title: string; children: React.ReactNode; hint?: string }) {
  // Sections are jump targets: tabIndex -1 lets the jump move keyboard/AT
  // focus here (announcing the labelled section) without adding tab stops.
  // Programmatic focus never shows an outline; the activating chip keeps its
  // own visible focus ring.
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-heading`} className="scroll-mt-28 space-y-3 rounded-3xl border border-white/10 bg-black/25 p-5 focus:outline-none sm:p-6">
      <div className="space-y-1">
        <h3 id={`${id}-heading`} className="text-xs font-mono uppercase tracking-[0.2em] text-slate-300">
          {title}
        </h3>
        {hint && <p className="text-[11px] leading-5 text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function FieldBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{label}</p>
      {children}
    </div>
  );
}

function Prose({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`${PROSE} space-y-3 text-sm leading-7 text-slate-200 ${className}`}>{children}</div>;
}

// ---------------------------------------------------------------------------
// Understand
// ---------------------------------------------------------------------------

function NumberedLoop({ stages, color }: { stages: SharedPageModel['loopStages']; color: string }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stages.map((stage, index) => (
        <li
          key={`${stage.label}-${index}`}
          className="relative space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.02] p-4"
          style={{ borderTopColor: `${color}55`, borderTopWidth: 2 }}
        >
          <div className="flex items-center gap-2">
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-mono font-black"
              style={{ background: `${color}22`, color, border: `1px solid ${color}45` }}
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span className="text-[10px] font-mono font-black uppercase tracking-widest" style={{ color }}>
              {stage.label}
            </span>
          </div>
          <p className="text-[13px] leading-6 text-slate-300">{stage.value}</p>
        </li>
      ))}
    </ol>
  );
}

function LensPanels({ lenses, color }: { lenses: SharedPageModel['lenses']; color: string }) {
  const [active, setActive] = useState(lenses[0]?.context ?? '');
  const current = lenses.find((lens) => lens.context === active) ?? lenses[0];
  if (!current) return null;
  const hasExtras = Boolean(current.example || current.impact || current.repair);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Relationship contexts">
        {lenses.map((lens) => {
          const selected = lens.context === current.context;
          return (
            <button
              key={lens.context}
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(lens.context)}
              className={`min-h-10 rounded-full border px-3.5 text-[10px] font-mono font-black uppercase tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                selected ? 'text-white' : 'border-white/10 text-slate-400 hover:text-slate-200'
              }`}
              style={selected ? { background: `${color}1f`, borderColor: `${color}55`, color } : undefined}
            >
              {lens.title}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={`${current.title} relationship lens`} className="space-y-4">
        <div className="flex items-center gap-2">
          <Users size={14} aria-hidden="true" style={{ color }} />
          <span className="text-sm font-black text-white">{current.title}</span>
        </div>
        <Prose>
          {current.description.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </Prose>
        {hasExtras && (
          <div className="grid gap-3 lg:grid-cols-3">
            {current.example && (
              <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Example</p>
                <p className="text-[13px] leading-6 text-slate-300">{current.example}</p>
              </div>
            )}
            {current.impact && (
              <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Impact</p>
                <p className="text-[13px] leading-6 text-slate-300">{current.impact}</p>
              </div>
            )}
            {current.repair && (
              <div className="space-y-1.5 rounded-2xl border p-4" style={{ borderColor: `${color}33`, background: `${color}0f` }}>
                <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
                  Repair agreement
                </p>
                <p className="text-[13px] leading-6 text-slate-200">{current.repair}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TonePanel({
  model,
  color,
  revised,
  openSection,
  openTab,
}: {
  model: SharedPageModel;
  color: string;
  revised: SharedPatternPageProps['revisedTones'];
  openSection: (id: string) => void;
  /** Switch the top-level tab (Understand / Satire / Recovery / Media). */
  openTab: (tab: SharedTabId) => void;
}) {
  const readAloud = useReadAloud();
  const hasWitty = Boolean(model.tones.witty);
  const hasBrutal = model.tones.brutal.length > 0;
  const [tone, setTone] = useState<'serious' | 'witty' | 'brutal'>('serious');
  const [variant, setVariant] = useState<'revised' | 'original'>('revised');
  const revisedAvailable = Boolean(revised && (revised.serious?.length || revised.witty?.length || revised.brutal?.length));
  const showRevised = revisedAvailable && variant === 'revised';
  // Changing what is shown stops what is being read: the reader always hears
  // the currently selected version, never the previous one.
  const selectTone = (next: 'serious' | 'witty' | 'brutal') => {
    readAloud.stop();
    setTone(next);
  };
  const selectVariant = (next: 'revised' | 'original') => {
    readAloud.stop();
    setVariant(next);
  };

  const serious = showRevised && revised?.serious?.length ? revised.serious : model.tones.serious;
  const wittyParagraphs = showRevised && revised?.witty?.length ? revised.witty : (model.tones.witty?.paragraphs ?? []);
  const brutalParagraphs = showRevised && revised?.brutal?.length ? revised.brutal : model.tones.brutal;
  const activeText =
    tone === 'serious' ? serious.join('\n\n') : tone === 'witty' ? wittyParagraphs.join('\n\n') : brutalParagraphs.join('\n\n');
  // Complete-structure visibility: every tone stays selectable; a tone with
  // nothing behind it names exactly what is missing instead of vanishing.
  const wittyExtras = !showRevised && model.tones.witty
    ? [model.tones.witty.mainMetaphor, model.tones.witty.narrativeAnalogy].filter((part) => Boolean(part?.trim())).length
    : 0;
  const toneEmpty = {
    serious: serious.length === 0,
    witty: wittyParagraphs.length === 0 && wittyExtras === 0,
    brutal: brutalParagraphs.length === 0,
  };

  const movedHints: Record<string, string> = {
    overview: 'the core belief, protective strategy, and emotional signature are in Overview',
    loop: 'the loop is in The loop',
    origins: 'triggers and developmental origins are in Origins & triggers',
    forms: 'the four common forms are in Common Forms',
    relationships: 'each relationship context is in Relationships',
  };

  // One centered reading column: the tone switcher, the prose, and the Read
  // aloud control share the readable measure. The wide grids (Overview
  // fields, the loop, Common Forms, Journal) outside this panel are untouched.
  return (
    <div className="mx-auto max-w-[68ch] space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Explanation tone">
          {(['serious', 'witty', 'brutal'] as const).map((option) => {
            const selected = tone === option;
            const available = !toneEmpty[option];
            return (
            <button
              key={option}
              role="tab"
              aria-selected={selected}
              onClick={() => selectTone(option)}
              title={available ? option : `${option} — not added yet`}
                className={`min-h-10 rounded-xl border px-4 text-[11px] font-mono font-black uppercase tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  selected ? 'border-indigo-400/40 bg-white/10 text-white' : available ? 'border-white/10 text-slate-400 hover:text-slate-200' : 'border-dashed border-white/10 text-slate-600 hover:text-slate-400'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {revisedAvailable && (
            <div className="flex gap-1 rounded-xl border border-white/15 p-1" role="group" aria-label="Copy version">
              {(['revised', 'original'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={variant === option}
                  onClick={() => selectVariant(option)}
                  className={`min-h-8 rounded-lg px-2.5 text-[10px] font-mono uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    variant === option ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
          {activeText.trim().length > 0 && (
            <ReadAloudButton state={readAloud} text={activeText} readKey={`tone-${tone}-${showRevised ? 'revised' : 'original'}`} label={`Read ${tone} aloud`} />
          )}
        </div>
      </div>

      {showRevised && revised?.note && (
        <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-3 text-[11px] leading-5 text-amber-200">{revised.note}</p>
      )}

      {tone === 'serious' && toneEmpty.serious && (
        <DetailEmptyState title="Serious profile hasn&apos;t been added yet." body="The long-form account for this pattern is still being authored. What exists on this page is everything so far — nothing is filled in on its behalf." />
      )}

      {tone === 'serious' && !toneEmpty.serious && (
        <div role="tabpanel" aria-label="Serious tone" className="space-y-3">
          <Prose>
            {serious.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </Prose>
          {showRevised && model.tones.serious.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => selectVariant('original')}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-[11px] font-mono font-black uppercase tracking-widest text-slate-100 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Read the full Classic article
              </button>
              <p className="mt-1.5 text-[10px] leading-5 text-slate-500">
                The complete original — tax folder, the February loop, variants, and Sid — nothing removed.
              </p>
            </div>
          )}
          {showRevised && (
            <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Elsewhere on this page</p>
              <div className="flex flex-wrap gap-2">
                {(['overview', 'loop', 'origins', 'forms', 'relationships'] as const).map((id) => {
                  const present = model.sections.some((section) => section.id === id);
                  if (!present) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => openSection(id)}
                      className="min-h-9 rounded-full border border-white/15 px-3 text-[11px] text-cyan-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                      title={movedHints[id]}
                    >
                      {model.sections.find((section) => section.id === id)?.title}
                    </button>
                  );
                })}
                {/* The companion guides live on this page's own Satire and
                    Recovery tabs — jump there instead of treating them as
                    separate destinations. Stopping first keeps the reader from
                    hearing the old tone over the new tab. */}
                {model.tabs.includes('satire') && (
                  <button
                    key="satire-tab"
                    type="button"
                    onClick={() => {
                      readAloud.stop();
                      openTab('satire');
                    }}
                    className="min-h-9 rounded-full border border-amber-300/30 px-3 text-[11px] text-amber-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    title="The satire handbook is on the Satire tab"
                  >
                    Satire handbook
                  </button>
                )}
                {model.tabs.includes('recovery') && (
                  <button
                    key="recovery-tab"
                    type="button"
                    onClick={() => {
                      readAloud.stop();
                      openTab('recovery');
                    }}
                    className="min-h-9 rounded-full border border-emerald-300/30 px-3 text-[11px] text-emerald-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                    title="The recovery guide is on the Recovery tab"
                  >
                    Recovery guide
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tone === 'witty' && toneEmpty.witty && (
        <DetailEmptyState title="Witty profile hasn&apos;t been added yet." body="The tone layer for this pattern is still being authored. Nothing is substituted in its place." />
      )}

      {tone === 'witty' && !toneEmpty.witty && model.tones.witty && (
        <div role="tabpanel" aria-label="Witty tone" className="space-y-3">
          {!showRevised && model.tones.witty.mainMetaphor && (
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Metaphor</p>
              <p className="mt-1 text-lg font-black" style={{ color }}>
                {model.tones.witty.mainMetaphor}
              </p>
            </div>
          )}
          {!showRevised && model.tones.witty.narrativeAnalogy && (
            <p className={`${PROSE} text-sm italic leading-7 text-slate-400`}>{model.tones.witty.narrativeAnalogy}</p>
          )}
          <Prose>
            {wittyParagraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </Prose>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            Tone layer — recognition through emphasis, never a diagnosis and never a description of you.
          </p>
        </div>
      )}

      {tone === 'brutal' && toneEmpty.brutal && (
        <DetailEmptyState title="Brutal profile hasn&apos;t been added yet." body="The blunt account of what this pattern can cost is still being authored. Nothing is substituted in its place." />
      )}

      {tone === 'brutal' && !toneEmpty.brutal && (
        <div role="tabpanel" aria-label="Brutal tone" className="space-y-3">
          <Prose>
            {brutalParagraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </Prose>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            Blunt profile — what it can cost, who carries it, and what you can own. Never a diagnosis and never a description of you.
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Guide chapter read-aloud (prototype): pick a chapter, hear it.
// ---------------------------------------------------------------------------

function GuideChapterReader({ guide, color }: { guide: BrutalGuide | RecoveryGuide; color: string }) {
  const readAloud = useReadAloud();
  const chapters = useMemo(() => guide.sections.filter((section) => (section.level ?? 2) === 2), [guide]);
  const [chapterId, setChapterId] = useState(chapters[0]?.id ?? '');
  const current = chapters.find((chapter) => chapter.id === chapterId) ?? chapters[0];
  if (!current) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
      <label className="flex min-w-0 flex-1 items-center gap-2">
        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Chapter to read</span>
        <select
          value={current.id}
          onChange={(event) => {
            readAloud.stop();
            setChapterId(event.target.value);
          }}
          className="min-h-9 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-2 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {chapters.map((chapter) => (
            <option key={chapter.id} value={chapter.id}>
              {chapter.heading}
            </option>
          ))}
        </select>
      </label>
      <ReadAloudButton
        state={readAloud}
        text={guideChapterText(guide, current.id)}
        readKey={`chapter-${guide.id}-${current.id}`}
        label="Read chapter aloud"
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-mono uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
          readAloud.speakingKey === `chapter-${guide.id}-${current.id}` ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/15 text-slate-300 hover:bg-white/5'
        }`}
      />
      {/* Our code makes no network requests — synthesis runs through the
          browser's own speech engine only. The absolute "nothing is sent"
          claim is unverifiable (the browser may fetch voices itself), so the
          caption says only what we control: playback stays on this device. */}
      <span className="text-[10px] text-slate-600" style={{ color: `${color}88` }}>
        Browser voice · plays on this device
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function SharedPatternPage({
  model,
  pattern,
  color,
  satire,
  recovery,
  satireSharedWith,
  recoverySharedWith,
  practiceIds,
  genres,
  initialTab,
  onTabChange,
  onOpenSatire,
  onOpenRecovery,
  onNavigatePractices,
  onOpenPattern,
  onOpenGenre,
  initialTopic = null,
  recoveryIntro = null,
  revisedTones = null,
}: SharedPatternPageProps) {
  const [tab, setTab] = useState<SharedTabId>(initialTab && model.tabs.includes(initialTab) ? initialTab : (model.tabs[0] ?? 'understand'));
  const activeTab: SharedTabId = model.tabs.includes(tab) ? tab : (model.tabs[0] ?? 'understand');
  // The manuscript reports the topic currently in view; the sticky bar names it
  // so a reader deep inside a long chapter always knows where they are.
  const [activeTopic, setActiveTopic] = useState<{ index: number; total: number; title: string } | null>(null);
  // One selection path, so the host learns about a tab change from the same
  // place the page itself does (top-level tabs and in-page jump links alike).
  const selectTab = (next: SharedTabId) => {
    setTab(next);
    onTabChange?.(next);
  };
  const sectionsRef = useRef<HTMLDivElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  // ── Reading focus ─────────────────────────────────────────────────────────
  // The desktop shell spends ~196px on branding, doors and the account row
  // above the scroll region. Phones already give that space back while the
  // manuscript scrolls; a desktop reader has no such trigger, so this is the
  // explicit version of the same idea: one attribute on <body>, the same shell
  // bands step aside, and the sticky pattern bar (which stays) carries the only
  // control needed to come back. It is scoped to this page: the attribute is
  // removed on unmount, on a tab change, and on Escape.
  const [readingFocus, setReadingFocus] = useState(false);
  const focusAnchor = useRef<{ node: Element; top: number } | null>(null);
  const focusToggleRef = useRef<HTMLButtonElement | null>(null);

  const toggleReadingFocus = useCallback((next: boolean) => {
    // Anchor the sticky bar so the reflow that reclaims the header does not
    // move the line the reader is on. At the very top there is nothing above
    // the bar to keep still, so the clamp to 0 is the honest result.
    const bar = pageRef.current?.querySelector('[data-reading-bar]');
    focusAnchor.current = bar ? { node: bar, top: bar.getBoundingClientRect().top } : null;
    setReadingFocus(next);
  }, []);

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    if (readingFocus) document.body.dataset.readingFocus = 'true';
    else delete document.body.dataset.readingFocus;
    const anchor = focusAnchor.current;
    focusAnchor.current = null;
    const region = pageRef.current?.closest('main') as HTMLElement | null;
    if (!anchor || !region) return;
    const delta = anchor.node.getBoundingClientRect().top - anchor.top;
    if (!delta) return;
    region.scrollTop = Math.max(0, region.scrollTop + delta);
  }, [readingFocus]);

  useEffect(
    () => () => {
      delete document.body.dataset.readingFocus;
    },
    [],
  );

  // Focus belongs to the reading surface only: any other tab is a different
  // reader (or a different page), so the shell comes back — and the topic
  // parameter leaves with the Understand surface rather than sitting in the
  // address of a tab that has no topics.
  useEffect(() => {
    if (activeTab === 'understand') return;
    setReadingFocus(false);
    clearLongformTopicParam();
  }, [activeTab]);

  useEffect(() => {
    if (!readingFocus) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // An open dialog owns Escape; the reader must not lose its focus mode
      // because somebody closed the journal editor.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      setReadingFocus(false);
      focusToggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readingFocus]);

  // A topic jump is a deliberate destination, so it is recorded — with
  // replaceState, never pushState: thirteen topics are not thirteen Back
  // steps away from the catalog. Ordinary scrolling writes nothing.
  const handleTopicChange = useCallback((topicId: string | null) => {
    if (topicId) writeLongformTopicParam(topicId);
    else clearLongformTopicParam();
  }, []);

  // The topic parameter belongs to this reading surface. Switching to another
  // reading tab clears it above; leaving the page entirely is the host's job
  // (PatternDynamics owns the pattern query string), so nothing is torn down
  // here — a per-page unmount cleanup is exactly what a development
  // double-mount would fire too early.

  const [editorPrompt, setEditorPrompt] = useState<{ prompt: string; opener: HTMLElement | null } | null>(null);
  const editorOpenerRef = useRef<HTMLElement | null>(null);
  const openEditor = useCallback((prompt: string, opener: HTMLElement | null) => {
    editorOpenerRef.current = opener;
    setEditorPrompt({ prompt, opener });
  }, []);

  // Section jumps clear the sticky tab bar via the sections' scroll-mt, then
  // move focus to the section (tabIndex -1) so keyboard and screen-reader
  // users land where sighted users scroll — preventScroll avoids a second,
  // competing scroll from the focus itself.
  const jumpToSection = useCallback((id: string) => {
    const node = sectionsRef.current?.querySelector<HTMLElement>(`#${id}`);
    if (!node) return;
    node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    node.focus({ preventScroll: true });
  }, []);

  // Long-form manuscript: when this pattern has one, it IS the Understand
  // column. The compact sections stay for patterns still without a manuscript
  // — same page, same tabs, same journal path.
  const longform = usePatternLongform(pattern.id);
  const { overview, sections } = model;
  // Agreements render only where pageConfig supplied them (lensDetails); the
  // subtitle must not promise a repair agreement the page does not show.
  const hasAgreements = model.lenses.some((lens) => Boolean(lens.repair));

  // Bottom clearance must exceed the fixed mobile Previous/Next strip at
  // every width below lg: sm:/md: paddings would otherwise reset it.
  return (
    <div ref={pageRef} className="mx-auto w-full max-w-7xl space-y-5 p-4 pb-28 sm:p-6 sm:pb-28 md:p-8 md:pb-32 lg:pb-12">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <header className="space-y-3 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.04] via-transparent to-transparent px-5 pb-4 pt-3 sm:px-7 sm:pb-5 sm:pt-4">
        {/* Split-reveal title, as on the dictionary header: the pattern
            title parts on hover to show this pattern's own hero line.
            Patterns without a hero line keep the plain title. The band
            runs full width with room for the headline at 2x plus its
            hover parting. */}
        {model.heroLine ? (
          <div className="relative w-full min-h-[7rem] overflow-hidden md:min-h-[10rem]">
            <SplitRevealHeading title={pattern.title} reveal={model.heroLine} as="h1" className="uppercase split-title--pattern" />
          </div>
        ) : (
          <h1 className="text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">{pattern.title}</h1>
        )}
        {/* One readable block under the title: centered in the full-width
            hero, text left-aligned inside. */}
        <div className="mx-auto w-full max-w-2xl space-y-3 text-left">
          <div className="space-y-2">
            {model.definition && <p className={`${PROSE} text-sm leading-7 text-slate-300 sm:text-base`}>{model.definition}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-start gap-1.5">
            {/* Publication and review are separate facts. The page never hides a
                readable draft, and it never implies approval that has not
                happened — the record's own status is stated here. */}
            {pattern.status !== 'published' && (
              <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-amber-200">
                Not published
              </span>
            )}
            {pattern.status !== 'published' && pattern.status !== 'draft' && (
              <span className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-300">
                {pattern.status === 'needs-review' ? 'Needs review' : pattern.status === 'approved' ? 'Approved' : pattern.status}
              </span>
            )}
            {model.meta.familyLabels.map((label) => (
              <span key={label} className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-300">
                {label}
              </span>
            ))}
            {genres.map((genre) => (
              <button
                key={genre.genreId}
                type="button"
                onClick={() => onOpenGenre?.(genre.genreId)}
                className="rounded-full border border-indigo-300/25 px-2.5 py-1 text-[10px] uppercase tracking-wider text-indigo-200 hover:bg-indigo-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                {genre.genreTitle}
              </button>
            ))}
            {model.meta.animalLine && <span className="text-[10px] uppercase tracking-wider text-slate-500">{model.meta.animalLine}</span>}
          </div>
          {model.contextNote && (
            <p className="rounded-2xl border border-white/10 bg-black/30 p-3.5 text-[11px] leading-5 text-slate-400">
              {model.contextNote}
            </p>
          )}
        </div>
      </header>

      {/* ── Four primary tabs ──────────────────────────────────────────────
          The bar is full-bleed (its backdrop must cover the sticky band) but its
          contents sit on the same centered reading column as the prose below,
          and the current theme chapter is named beside them. */}
      <div
        className="sticky top-0 z-20 -mx-4 -mt-2 bg-[#05070b]/92 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6 md:-mx-8 md:px-8"
        data-current-topic={activeTab === 'understand' && activeTopic ? activeTopic.title : ''}
        data-reading-bar=""
      >
        <div className="mx-auto flex w-full max-w-[46rem] flex-col gap-1.5">
          <div className="flex items-stretch gap-1.5">
            <div role="tablist" aria-label="Pattern sections" className="flex flex-1 flex-wrap gap-1.5">
              {model.tabs.map((id) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={selected}
                    onClick={() => selectTab(id)}
                    className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:min-h-11 sm:px-3.5 ${
                      selected ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {/* On a phone the four labels alone fit one row; the icons
                        return from sm up, where there is room for both. */}
                    <span className="hidden sm:inline-flex">{TAB_META[id].icon}</span>
                    {TAB_META[id].label}
                  </button>
                );
              })}
            </div>
            {activeTab === 'understand' && activeTopic && (
              <p className="hidden max-w-[16rem] shrink-0 items-center truncate pl-2 text-right text-[12px] leading-5 text-slate-400 lg:flex">
                {String(activeTopic.index + 1).padStart(2, '0')} / {String(activeTopic.total).padStart(2, '0')} ·{' '}
                {activeTopic.title}
              </p>
            )}
            {activeTab === 'understand' && longform.status === 'ready' && (
              // Desktop only: below 1024px the shell already steps aside while
              // the manuscript scrolls, so a second switch there would be two
              // mechanisms for one job. This one is always on screen, always
              // keyboard reachable, and is the way back out of focus.
              <button
                ref={focusToggleRef}
                type="button"
                data-reading-focus-toggle=""
                onClick={() => toggleReadingFocus(!readingFocus)}
                aria-pressed={readingFocus}
                aria-label={
                  `${readingFocus ? 'Leave' : 'Enter'} reading focus for ${pattern.title}${readingFocus ? '' : ': hide the site header while you read'}`
                }
                title={readingFocus ? 'Reading focus on — Escape also leaves it' : 'Reading focus: reclaim the header space'}
                className={`hidden min-h-10 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 lg:inline-flex ${
                  readingFocus
                    ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100'
                    : 'border-white/10 text-slate-300 hover:bg-white/5'
                }`}
              >
                {readingFocus ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
                <span className="hidden xl:inline">{readingFocus ? 'Exit focus' : 'Reading focus'}</span>
              </button>
            )}
          </div>
          {activeTab === 'understand' && activeTopic && (
            <p aria-live="polite" className="truncate text-[12px] leading-5 text-slate-400 lg:hidden">
              {activeTopic.title}
            </p>
          )}
        </div>
      </div>

      {activeTab === 'understand' && longform.status !== 'none' && (
        <div role="tabpanel" aria-label="Understand section" className="mx-auto w-full max-w-[46rem] space-y-4">
          {longform.status === 'loading' && <LongformLoading color={color} />}
          {longform.status === 'error' && <LongformError />}
          {longform.status === 'ready' && (
            <LongformUnderstand
              model={longform.model}
              color={color}
              patternId={pattern.id}
              patternTitle={pattern.title}
              onWritePrompt={openEditor}
              onOpenPattern={onOpenPattern}
              onActiveTopic={setActiveTopic}
              initialTopic={initialTopic}
              onTopicChange={handleTopicChange}
            />
          )}
        </div>
      )}

      {activeTab === 'understand' && longform.status === 'none' && (
        <div role="tabpanel" aria-label="Understand section" className="space-y-4">
          {sections.length > 1 && (
            <nav aria-label="On this page" className="rounded-2xl border border-white/10 p-4">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">On this page</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {sections.map((section) => (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => jumpToSection(section.id)}
                      className="min-h-9 rounded-full border border-white/15 px-3 text-[11px] text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      {section.title}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div ref={sectionsRef} className="space-y-4">
            {sections.some((section) => section.id === 'overview') && (
              <SectionShell id="overview" title="Overview" hint="What the pattern is, what it protects, and what it is not.">
                <div className="grid gap-4 lg:grid-cols-2">
                  {overview.coreBelief && (
                    <FieldBlock label="Core belief">
                      <p className={`${PROSE} text-sm leading-7 text-slate-200`}>{overview.coreBelief}</p>
                    </FieldBlock>
                  )}
                  {overview.protectiveStrategy && (
                    <FieldBlock label="Protective strategy">
                      <p className={`${PROSE} text-sm leading-7 text-slate-200`}>{overview.protectiveStrategy}</p>
                    </FieldBlock>
                  )}
                  {overview.emotionalSignature.length > 0 && (
                    <FieldBlock label="Emotional signature">
                      <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-6 text-slate-300">
                        {overview.emotionalSignature.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </FieldBlock>
                  )}
                  {overview.behavioralObservations.length > 0 && (
                    <FieldBlock label="What a witness might notice">
                      <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-6 text-slate-300">
                        {overview.behavioralObservations.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Behavioral observations, not identity claims.</p>
                    </FieldBlock>
                  )}
                </div>

                {(overview.strengths.length > 0 || overview.lookalikes.length > 0) && (
                  <div className="grid gap-3 pt-1 lg:grid-cols-2">
                    {overview.strengths.length > 0 && (
                      <div className="space-y-2 rounded-2xl border p-4" style={{ borderColor: `${color}33`, background: `${color}0d` }}>
                        <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
                          Strengths underneath
                        </p>
                        <ul className="space-y-1.5 text-[13px] leading-6 text-slate-200">
                          {overview.strengths.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {overview.lookalikes.length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                        <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">What this is not</p>
                        <ul className="space-y-1.5 text-[13px] leading-6 text-slate-300">
                          {overview.lookalikes.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-1">
                  <p className="mb-2 text-[10px] font-mono uppercase tracking-widest text-slate-500">Tone</p>
                  <TonePanel model={model} color={color} revised={revisedTones} openSection={jumpToSection} openTab={selectTab} />
                </div>
              </SectionShell>
            )}

            {sections.some((section) => section.id === 'loop') && (
              <SectionShell id="loop" title="The loop" hint="One cycle, in order. Not a verdict — a sequence you can interrupt.">
                <NumberedLoop stages={model.loopStages} color={color} />
              </SectionShell>
            )}

            {sections.some((section) => section.id === 'origins') && (
              <SectionShell id="origins" title="Origins & triggers" hint="What sets it off now, kept separate from where it may have started.">
                <div className="grid gap-4 lg:grid-cols-2">
                  {model.triggers.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Triggers — what sets it off</p>
                      <ul className="space-y-2">
                        {model.triggers.map((item, index) => (
                          <li key={index} className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-[13px] leading-6 text-slate-300">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {model.developmentalOrigins.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Developmental origins — where it may have started</p>
                      <p className="text-[10px] italic leading-5 text-slate-500">Possible contexts, not conclusions about your history.</p>
                      <ul className="space-y-2">
                        {model.developmentalOrigins.map((item, index) => (
                          <li key={index} className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-[13px] leading-6 text-slate-300">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </SectionShell>
            )}

            {sections.some((section) => section.id === 'forms') && (
              <SectionShell id="forms" title="Common Forms" hint="Different versions of this same pattern — not other patterns.">
                <div className="grid gap-3 sm:grid-cols-2">
                  {model.forms.map((form) => (
                    <div key={form.name} className="space-y-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                      <p className="text-sm font-black text-white">{form.name}</p>
                      <p className="text-[13px] leading-6 text-slate-300">{form.summary}</p>
                    </div>
                  ))}
                </div>
              </SectionShell>
            )}

            {sections.some((section) => section.id === 'relationships') && (
              <SectionShell
                id="relationships"
                title="Relationships"
                hint={hasAgreements ? 'What each person sees, what it costs, and one agreement worth making.' : 'What each person sees, and what it costs.'}
              >
                <LensPanels lenses={model.lenses} color={color} />
              </SectionShell>
            )}

            {sections.some((section) => section.id === 'journal') && (
              <SectionShell id="journal" title="Journal prompts" hint="Optional. Nothing saves unless you choose to.">
                <ul className="grid gap-3 sm:grid-cols-2">
                  {model.journalPrompts.map((prompt, index) => (
                    <li key={index} className="space-y-2 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                      <p className="flex gap-2 text-[13px] italic leading-6 text-slate-300">
                        <Quote size={12} aria-hidden="true" className="mt-1.5 shrink-0 text-slate-600" />
                        <span>{prompt}</span>
                      </p>
                      <button
                        type="button"
                        onClick={(event) => openEditor(prompt, event.currentTarget)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-[10px] font-mono font-black uppercase tracking-widest hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                        style={{ color }}
                        aria-label={`Write about this: ${prompt}`}
                      >
                        <PenLine size={12} aria-hidden="true" /> Write about this
                      </button>
                    </li>
                  ))}
                </ul>
              </SectionShell>
            )}

            {model.unresolvedPairings.length > 0 && (
              <div className="rounded-2xl border border-dashed border-rose-300/30 p-4">
                <p className="text-xs font-bold text-rose-200">Link needs fixing — {model.unresolvedPairings.length === 1 ? 'a pairing on this page points' : `${model.unresolvedPairings.length} pairings on this page point`} somewhere the catalog cannot open.</p>
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] uppercase tracking-wider text-slate-500 hover:text-slate-300">Content details</summary>
                  <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-slate-500">
                    {model.unresolvedPairings.map((id) => (
                      <li key={id} className="break-words">paired pattern id: {id}</li>
                    ))}
                  </ul>
                </details>
              </div>
            )}

            {sections.some((section) => section.id === 'pairings') && (
              <SectionShell id="pairings" title="Pairings" hint="Only patterns that resolve in the catalog are linked; the rest are named above." >
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {model.pairings.map((pairing) => (
                    <div key={pairing.id} className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-white">{pairing.title}</p>
                        <button
                          type="button"
                          onClick={() => onOpenPattern(pairing.id)}
                          className="inline-flex min-h-8 items-center gap-1 rounded-full border border-white/15 px-2.5 text-[10px] font-mono uppercase tracking-wider text-cyan-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                        >
                          Open <ArrowRight size={10} aria-hidden="true" />
                        </button>
                      </div>
                      {pairing.summary
                        .split(/\n{2,}/)
                        .filter(Boolean)
                        .map((paragraph, index) => (
                          <p key={index} className="text-[13px] leading-6 text-slate-300">
                            {paragraph}
                          </p>
                        ))}
                    </div>
                  ))}
                </div>
              </SectionShell>
            )}

            {sections.length === 0 && (
              <DetailEmptyState title="Detailed explanation is still being developed" body="The title, definition, and family membership above are the honest current state of this record. Sections arrive as the classic entry and its lenses are authored — nothing is filled in on their behalf." />
            )}

            {model.educationalNote && (
              <p className="rounded-2xl border border-white/10 bg-white/[0.015] p-4 text-[11px] leading-6 text-slate-400">{model.educationalNote}</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'satire' && !satire && (
        <div role="tabpanel" aria-label="Satire section" className="space-y-4">
          <DetailEmptyState title="Satire handbook hasn&apos;t been added yet." body="The exaggerated handbook for this pattern is still being written. Nothing is substituted in its place — no other pattern's book, no generic demo." />
        </div>
      )}

      {activeTab === 'satire' && satire && (
        <div role="tabpanel" aria-label="Satire section" className="space-y-4">
          <SatireTab satire={satire} sharedWithTitles={satireSharedWith} onOpenSatire={onOpenSatire} />
          <GuideChapterReader guide={satire} color={color} />
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-500">
            <Link2 size={10} aria-hidden="true" /> Reading the handbook keeps this pattern in view.
          </p>
        </div>
      )}

      {activeTab === 'recovery' && (
        <div role="tabpanel" aria-label="Recovery section" className="space-y-4">
          <RecoveryTab
            recovery={recovery}
            practiceIds={practiceIds}
            sharedWithTitles={recoverySharedWith}
            onOpenRecovery={onOpenRecovery}
            onNavigatePractices={onNavigatePractices}
            pilotIntro={recoveryIntro}
          />
          {recovery && <GuideChapterReader guide={recovery} color={color} />}
        </div>
      )}

      {activeTab === 'media' && (
        <div role="tabpanel" aria-label="Media section">
          <PatternMediaHub
            pattern={pattern}
            satire={satire}
            recovery={recovery}
            satireSharedWith={satireSharedWith}
            recoverySharedWith={recoverySharedWith}
            practiceIds={practiceIds}
            onOpenSatire={onOpenSatire}
            onOpenRecovery={onOpenRecovery}
            onNavigatePractices={onNavigatePractices}
          />
        </div>
      )}

      <JournalPromptDialog
        open={editorPrompt !== null}
        prompt={editorPrompt?.prompt ?? ''}
        patternId={pattern.id}
        patternTitle={pattern.title}
        onClose={() => setEditorPrompt(null)}
        openerRef={editorOpenerRef}
      />
    </div>
  );
}
