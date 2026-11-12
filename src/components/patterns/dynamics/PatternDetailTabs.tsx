// Pattern Detail Architecture 2.0 (Phase 3 §3–§14, §23–§28).
//
// A consistent tabbed section structure for the canonical detail page:
//   Understand | Witty | Brutal | Satire | Recovery | Practice | Related
//
// Complete-structure visibility: every planned tab renders in every build.
// A tab the pattern cannot fill yet names exactly what is missing (an honest
// empty state) instead of vanishing — the plan stays visible. Recovery keeps
// its practices handoff, so it stays available as long as a guide or
// practice links exist.
//
// Rules held here:
//   - every planned tab renders; unavailable content gets a short honest
//     editorial empty state — never invented filler, never another pattern's
//     content posed as this pattern's
//   - OBSERVABLE / POSSIBLE FUNCTION / REFLECTION stay visually separate
//     epistemics (§8); "may/middle" language is never fused into factual
//     certainty
//   - typed relations render grouped; up to 6 top relations then "View all"
//   - the Pattern Map is a lightweight grouped-card view (no canvas library)
//   - tabs wrap responsively (flex-wrap) so nothing goes horizontally
//     unusable on mobile; no sideways scrolling anywhere
import React, { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Compass, Eye, HeartHandshake, HelpCircle, Map, Play, Skull, Wrench } from 'lucide-react';
import { ReflectionQuestionSlot } from '../../journal/ReflectionPrompt';
import { PatternLoopFlow } from '../PatternLoopFlow';
import { RelationshipLensTabs, splitParagraphs } from '../RelationshipLensTabs';
import { StrengthsPanel } from '../StrengthsPanel';
import type { PatternDefinition } from '../../../lib/patterns/canonicalPattern';
import type { PatternEntry, PatternProfile } from '../../../types/patterns';
import type { BrutalGuide, RecoveryGuide } from '../../../lib/patterns/canonicalPattern';
import {
  type RelatedPatternRef,
  summariseGroupedRelations,
  RELATION_GROUP_LABELS,
} from '../../../lib/patterns/relationshipGraph';
import { isSeedFixtureGuide } from '../../../lib/patterns/catalog';
import { LensChip } from '../../common/LensChip';
import { isFilledLensChip, lensChipKindForRelation } from '../../../lib/patterns/lensChips';
import { PracticeLinkList, resolvePracticeLinks } from './PracticeLinks';

export type PatternDetailTab = 'understand' | 'witty' | 'brutal' | 'satire' | 'recovery' | 'practice' | 'related' | 'media';

export const PATTERN_DETAIL_TABS: { id: PatternDetailTab; label: string; icon: React.ReactNode }[] = [
  { id: 'understand', label: 'Understand', icon: <HelpCircle size={14} aria-hidden="true" /> },
  { id: 'witty', label: 'Witty', icon: <Compass size={14} aria-hidden="true" /> },
  { id: 'brutal', label: 'Brutal', icon: <Skull size={14} aria-hidden="true" /> },
  { id: 'satire', label: 'Satire', icon: <BookOpen size={14} aria-hidden="true" /> },
  { id: 'recovery', label: 'Recovery', icon: <HeartHandshake size={14} aria-hidden="true" /> },
  { id: 'practice', label: 'Practice', icon: <BookOpen size={14} aria-hidden="true" /> },
  { id: 'related', label: 'Related', icon: <Map size={14} aria-hidden="true" /> },
  { id: 'media', label: 'Watch & listen', icon: <Play size={14} aria-hidden="true" /> },
];

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

export function DetailEmptyState({ title, body, details }: { title: string; body: string; details?: string | null }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 p-4 text-xs leading-relaxed text-slate-400">
      <strong className="block text-slate-300">{title}</strong>
      <p>{body}</p>
      {details && (
        <details className="mt-2">
          <summary className="cursor-pointer text-[10px] uppercase tracking-wider text-slate-500 hover:text-slate-300">Content details</summary>
          <p className="mt-1 break-words font-mono text-[11px] text-slate-500">{details}</p>
        </details>
      )}
    </div>
  );
}

function SectionHeading({ id, children }: { id?: string; children: React.ReactNode }) {
  return <h3 id={id} className="text-xs font-mono uppercase tracking-widest text-slate-400">{children}</h3>;
}

// ---------------------------------------------------------------------------
// UNDERSTAND tab
// ---------------------------------------------------------------------------

export interface UnderstandTabProps {
  pattern: PatternDefinition;
  classicCrosslinkLabel?: string | null;
  onOpenClassic: () => void;
  /**
   * The full Classic long-form article (seriousProfile paragraphs) when a
   * classic record is registered for this pattern in the current
   * environment. Rendered inline so the reader never has to hunt for it
   * inside another page. Null when no classic record is available — the
   * short canonical overview above is then the honest whole.
   */
  seriousParagraphs?: string[] | null;
}

export function UnderstandTab({ pattern, classicCrosslinkLabel, onOpenClassic, seriousParagraphs }: UnderstandTabProps) {
  const obs = pattern.observed;
  const hasLooks = (obs?.looksLike?.length ?? 0) > 0;
  const hasFn = Boolean(obs?.possibleFunction);
  const hasContexts = (obs?.commonContexts?.length ?? 0) > 0;
  const hasDistinctions = (pattern.notAutomatically?.length ?? 0) > 0;
  const hasNotes = (pattern.contextNotes?.length ?? 0) > 0;
  const hasReflection = (pattern.reflectionPrompts?.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      {pattern.description && (
        <section aria-labelledby="u-overview" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
          <SectionHeading id="u-overview">What this pattern describes</SectionHeading>
          <p className="text-sm leading-relaxed text-slate-200">{pattern.description}</p>
        </section>
      )}

      {/* Registry questions placed after the intro (Part XXVI). Optional,
          save-on-answer into the shared journal observation (Part VIII). */}
      <ReflectionQuestionSlot sourceType="pattern" sourceId={pattern.id} placement="after-intro" sourceTitle={pattern.title} />

      {hasLooks && (
        <section aria-labelledby="u-observed" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
          <SectionHeading id="u-observed">How it can show up <span className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-[9px] normal-case tracking-normal text-slate-400">observable</span></SectionHeading>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
            {obs?.looksLike?.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Recognition examples, not identity claims.</p>
        </section>
      )}

      {hasFn && (
        <section aria-labelledby="u-function" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
          <SectionHeading id="u-function">What it may be trying to accomplish <span className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-[9px] normal-case tracking-normal text-slate-400">possible function</span></SectionHeading>
          <p className="text-sm leading-relaxed text-slate-300">{obs?.possibleFunction}</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">One possible function among several — never a hidden truth or proven cause.</p>
        </section>
      )}

      {hasContexts && (
        <section aria-labelledby="u-contexts" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
          <SectionHeading id="u-contexts">Where it tends to appear</SectionHeading>
          <ul className="flex flex-wrap gap-2">
            {obs?.commonContexts?.map((context, index) => <li key={index} className="rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300">{context}</li>)}
          </ul>
        </section>
      )}

      {hasDistinctions && (
        <section aria-labelledby="u-distinctions" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
          <SectionHeading id="u-distinctions">What it is NOT automatically</SectionHeading>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
            {pattern.notAutomatically?.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Similar-looking behavior can have very different causes.</p>
        </section>
      )}

      {!hasLooks && !hasFn && !hasContexts && !hasDistinctions && (
        <DetailEmptyState title="Detailed explanation is still being developed" body="The family membership, aliases, and status above are the honest current state of this record." />
      )}

      {hasNotes && (
        <section aria-labelledby="u-notes" className="space-y-2 rounded-2xl border border-amber-300/20 bg-amber-300/[0.03] p-5">
          <SectionHeading id="u-notes">Context matters</SectionHeading>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
            {pattern.contextNotes?.map((note, index) => <li key={index}>· {note}</li>)}
          </ul>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Context is context, not an excuse — impact still matters.</p>
        </section>
      )}

      {(seriousParagraphs?.length ?? 0) > 0 && (
        <section aria-labelledby="u-classic-article" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <SectionHeading id="u-classic-article">The full classic article</SectionHeading>
          {(seriousParagraphs ?? []).map((paragraph, index) => (
            <p key={index} className="text-sm leading-relaxed text-slate-200">{paragraph}</p>
          ))}
          <p className="text-[10px] uppercase tracking-wider text-slate-500">The long-form Classic entry, inline — recognition scenes, incident loops, distinctions, and relationship examples included.</p>
        </section>
      )}

      {hasReflection && (
        <section aria-labelledby="u-reflection" className="space-y-2 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] p-5">
          <SectionHeading id="u-reflection">Reflection questions</SectionHeading>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
            {pattern.reflectionPrompts?.map((prompt, index) => <li key={index}>{prompt}</li>)}
          </ul>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Open questions for your own exploration — nothing here is scored or saved.</p>
        </section>
      )}

      {classicCrosslinkLabel && (
        <section aria-labelledby="u-classic" className="rounded-2xl border border-white/10 p-4">
          <SectionHeading id="u-classic">Classic Pattern Dictionary</SectionHeading>
          <p className="mb-2 mt-1 text-xs text-slate-400">An approved classic-length entry exists for this pattern.</p>
          <button type="button" onClick={onOpenClassic} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Open classic pattern entry <ArrowRight size={12} aria-hidden="true" />
          </button>
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// WITTY tab — the authored tone layer renders HERE.
//
// The witty profile is part of the pattern's own classic record, so opening the
// Witty tab used to be a detour: it only said the copy lived "in the classic
// Pattern Dictionary entry" and handed the reader off to another surface. The
// authored metaphor / analogy / paragraphs now render inside the tab; a quiet
// secondary link to the classic entry remains for the rest of that entry. When
// nothing is authored for this pattern the honest empty state stays (and no
// hand-off is offered, because there is nothing to hand off to).
// ---------------------------------------------------------------------------

export function WittyTab({ witty, hasClassic, onOpenClassic, draftNote }: { witty: PatternProfile | null; hasClassic: boolean; onOpenClassic: () => void; draftNote?: string | null }) {
  const paragraphs = witty?.paragraphs ?? [];
  const hasCopy = Boolean(witty && (witty.mainMetaphor || witty.narrativeAnalogy || paragraphs.length > 0));
  // Complete-structure visibility: the tab always renders — without copy it
  // names exactly what is missing instead of vanishing.
  if (!hasCopy || !witty) {
    return (
      <div className="space-y-3">
        <DetailEmptyState title="Witty profile hasn&apos;t been added yet." body="The tone layer for this pattern is still being authored. Nothing is substituted in its place." />
        {hasClassic && (
          <button type="button" onClick={onOpenClassic} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            More on this pattern in the classic entry <ArrowRight size={12} aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {draftNote && (
        <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-3 text-[11px] uppercase tracking-wider text-amber-200">{draftNote}</p>
      )}
      {witty.mainMetaphor && (
        <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Metaphor</span>
          <p className="mt-1 text-lg font-black text-white">{witty.mainMetaphor}</p>
        </div>
      )}
      {witty.narrativeAnalogy && (
        <p className="text-sm italic leading-relaxed text-slate-400">{witty.narrativeAnalogy}</p>
      )}
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="text-sm leading-relaxed text-slate-300">{paragraph}</p>
      ))}
      <p className="text-[10px] uppercase tracking-wider text-slate-500">Tone layer — recognition through emphasis, never a diagnosis and never a description of you.</p>
      {hasClassic && (
        <button type="button" onClick={onOpenClassic} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          More on this pattern in the classic entry <ArrowRight size={12} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// BRUTAL tab — the blunt profile copy, rendered inline.
//
// This is the direct account of what the behavior can cost: the copy lives in
// the pattern's own classic record (brutalProfile paragraphs) and renders
// here, the same way the Witty tab renders its layer. The satirical handbook
// lives under the Satire tab — never in this one.
// ---------------------------------------------------------------------------

export function BrutalProfileTab({ paragraphs, hasClassic, onOpenClassic, draftNote }: { paragraphs: string[]; hasClassic: boolean; onOpenClassic: () => void; draftNote?: string | null }) {
  // Complete-structure visibility: the tab always renders — without copy it
  // names exactly what is missing instead of vanishing.
  if (paragraphs.length === 0) {
    return (
      <div className="space-y-3">
        <DetailEmptyState title="Brutal profile hasn&apos;t been added yet." body="The blunt account of what this pattern can cost is still being authored. Nothing is substituted in its place." />
        {hasClassic && (
          <button type="button" onClick={onOpenClassic} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            More on this pattern in the classic entry <ArrowRight size={12} aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {draftNote && (
        <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-3 text-[11px] uppercase tracking-wider text-amber-200">{draftNote}</p>
      )}
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="text-sm leading-relaxed text-slate-200">{paragraph}</p>
      ))}
      <p className="text-[10px] uppercase tracking-wider text-slate-500">Blunt profile — what it can cost, who carries it, and what you can own. Never a diagnosis and never a description of you.</p>
      {hasClassic && (
        <button type="button" onClick={onOpenClassic} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          More on this pattern in the classic entry <ArrowRight size={12} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// UNIFIED PILOT (Chronic Procrastinator only, local): Understand carries the
// full Classic article plus Tone Profiles (Serious/Witty/Brutal) and the
// Classic accordions; top-level Witty/Brutal tabs are hidden for the pilot.
// Serious contains the Classic seriousProfile verbatim. Witty/Brutal render
// only when substantive copy exists in this environment (Classic copy wins,
// DEV draft voice fills a registered-but-empty Classic profile); draft copy
// stays gated + visibly labeled via draftNote. Interactions preserved by
// reusing the real PatternLoopFlow / RelationshipLensTabs / StrengthsPanel.
// ---------------------------------------------------------------------------

export function isUnifiedPilotPattern(patternId: string): boolean {
  return patternId === 'chronic-procrastinator';
}

export function scrollToPilotSection(sectionId: string): void {
  if (typeof document === 'undefined') return;
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function PilotAccordion({ id, title, children, defaultOpen = false, open: controlledOpen, onToggle }: { id: string; title: string; children: React.ReactNode; defaultOpen?: boolean; open?: boolean; onToggle?: (next: boolean) => void }) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean | ((value: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? (next as (value: boolean) => boolean)(open) : next;
    if (onToggle) onToggle(resolved);
    else setInternalOpen(resolved);
  };
  return (
    <section aria-labelledby={`${id}-heading`} id={id} className="scroll-mt-28 space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={`${id}-body`}
        id={`${id}-heading`}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        <span className="text-xs font-mono uppercase tracking-widest text-slate-300">{title}</span>
        <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div id={`${id}-body`} role="region" aria-labelledby={`${id}-heading`} className="space-y-3 pt-1">{children}</div>}
    </section>
  );
}

function isCompanionParagraph(paragraph: string): boolean {
  return /^For the full companion work/i.test(paragraph.trim());
}

function PilotToneContent({ classic, witty, brutalParagraphs, draftNote, color, onSelectSatire, onSelectRecovery }: { classic: PatternEntry; witty: PatternProfile | null; brutalParagraphs: string[]; draftNote?: string | null; color: string; onSelectSatire?: () => void; onSelectRecovery?: () => void }) {
  const hasWitty = Boolean(witty && (witty.mainMetaphor || witty.narrativeAnalogy || (witty.paragraphs?.length ?? 0) > 0));
  const hasBrutal = brutalParagraphs.length > 0;
  const [tone, setTone] = useState<'serious' | 'witty' | 'brutal'>('serious');
  const active: 'serious' | 'witty' | 'brutal' = tone === 'witty' && !hasWitty ? 'serious' : tone === 'brutal' && !hasBrutal ? 'serious' : tone;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Explanation tone">
        {(['serious', 'witty', 'brutal'] as const).map((option) => {
          if (option === 'witty' && !hasWitty) return null;
          if (option === 'brutal' && !hasBrutal) return null;
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={active === option}
              onClick={() => setTone(option)}
              className={`inline-flex min-h-11 items-center px-4 text-[11px] font-mono font-black uppercase tracking-widest rounded-lg transition-all ${active === option ? 'bg-white/10 text-white border border-indigo-400/40' : 'text-slate-400 hover:text-slate-200 border border-white/10'}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {draftNote && active !== 'serious' && (
        <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-3 text-[11px] uppercase tracking-wider text-amber-200">{draftNote}</p>
      )}
      {active === 'serious' && (
        <div className="space-y-3" role="tabpanel" aria-label="Serious tone">
          {classic.seriousProfile.map((paragraph, index) =>
            isCompanionParagraph(paragraph) ? (
              <div key={index} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                <p className="text-sm leading-relaxed text-slate-200">
                  For the full companion work on this page: <em>Tomorrow Has an Excellent Business Plan</em> (satire) and <em>Name the Next Action. Do That Part.</em> (the practical recovery roadmap).
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={onSelectSatire} className="min-h-9 rounded-full border border-white/15 px-3 text-[11px] text-cyan-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Open Satire on this page</button>
                  <button type="button" onClick={onSelectRecovery} className="min-h-9 rounded-full border border-white/15 px-3 text-[11px] text-cyan-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Open Recovery on this page</button>
                </div>
              </div>
            ) : (
              <p key={index} className="text-sm leading-relaxed text-slate-200">{paragraph}</p>
            ),
          )}
          <p className="text-[10px] uppercase tracking-wider text-slate-500">The full Classic article, in one place — recognition scenes, incident loops, distinctions, and relationship examples included.</p>
        </div>
      )}
      {active === 'witty' && witty && (
        <div className="space-y-3" role="tabpanel" aria-label="Witty tone">
          {witty.mainMetaphor && (
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Metaphor</span>
              <p className="mt-1 text-lg font-black text-white" style={{ color }}>{witty.mainMetaphor}</p>
            </div>
          )}
          {witty.narrativeAnalogy && <p className="text-sm italic leading-relaxed text-slate-400">{witty.narrativeAnalogy}</p>}
          {(witty.paragraphs ?? []).map((paragraph, index) => (
            <p key={index} className="text-sm leading-relaxed text-slate-300">{paragraph}</p>
          ))}
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Tone layer — recognition through emphasis, never a diagnosis and never a description of you.</p>
        </div>
      )}
      {active === 'brutal' && (
        <div className="space-y-3" role="tabpanel" aria-label="Brutal tone">
          {brutalParagraphs.map((paragraph, index) => (
            <p key={index} className="text-sm leading-relaxed text-slate-200">{paragraph}</p>
          ))}
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Blunt profile — what it can cost, who carries it, and what you can own. Never a diagnosis and never a description of you.</p>
        </div>
      )}
    </div>
  );
}

export interface PilotUnderstandProps {
  pattern: PatternDefinition;
  classic: PatternEntry;
  witty: PatternProfile | null;
  brutalParagraphs: string[];
  draftNote?: string | null;
  onSelectSatire?: () => void;
  onSelectRecovery?: () => void;
}

const PILOT_SHORTCUTS: { target: string; label: string }[] = [
  { target: 'pilot-overview', label: 'Overview' },
  { target: 'pilot-tones', label: 'Tone Profiles' },
  { target: 'pilot-life', label: 'Life & Inner Experience' },
  { target: 'pilot-origins', label: 'Origins' },
  { target: 'pilot-subpatterns', label: 'Sub-Patterns' },
  { target: 'pilot-relationships', label: 'Relationships' },
  { target: 'pilot-body', label: 'Body & Nervous System' },
  { target: 'pilot-journal', label: 'Journal' },
  { target: 'pilot-pairings', label: 'Pairings' },
];

export function PilotUnderstandTab({ pattern, classic, witty, brutalParagraphs, draftNote, onSelectSatire, onSelectRecovery }: PilotUnderstandProps) {
  const color = classic.color;
  const hasLoop = (classic.patternLoop?.length ?? 0) > 0;
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    'pilot-overview': true,
    'pilot-tones': false,
    'pilot-life': true,
    'pilot-origins': false,
    'pilot-subpatterns': false,
    'pilot-relationships': false,
    'pilot-body': false,
    'pilot-journal': false,
    'pilot-pairings': false,
  });
  const openAndScroll = (target: string) => {
    setOpenSections((prev) => (prev[target] ? prev : { ...prev, [target]: true }));
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    });
  };
  const setSection = (target: string) => (next: boolean) =>
    setOpenSections((prev) => ({ ...prev, [target]: next }));
  return (
    <div className="space-y-4">
      <PilotAccordion id="pilot-overview" title="Overview" defaultOpen open={openSections['pilot-overview']} onToggle={setSection('pilot-overview')}>
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Core belief</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{classic.coreBelief}</p>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Protective strategy</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{classic.protectiveStrategy}</p>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Emotional signature</p>
            <ul className="mt-1 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
              {classic.emotionalSignature.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>
        </div>
      </PilotAccordion>
      <ReflectionQuestionSlot sourceType="pattern" sourceId={pattern.id} placement="after-intro" sourceTitle={pattern.title} />
      <nav aria-label="On this page" className="rounded-2xl border border-white/10 p-4">
        <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">On this page</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {PILOT_SHORTCUTS.map(({ target, label }) => (
            <li key={target}>
              <button type="button" onClick={() => openAndScroll(target)} className="min-h-9 rounded-full border border-white/15 px-3 text-[11px] text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <PilotAccordion id="pilot-tones" title="Tone Profiles" defaultOpen={false} open={openSections['pilot-tones']} onToggle={setSection('pilot-tones')}>
        <PilotToneContent classic={classic} witty={witty} brutalParagraphs={brutalParagraphs} draftNote={draftNote} color={color} onSelectSatire={onSelectSatire} onSelectRecovery={onSelectRecovery} />
      </PilotAccordion>
      <PilotAccordion id="pilot-life" title="Life & Inner Experience" defaultOpen open={openSections['pilot-life']} onToggle={setSection('pilot-life')}>
        {hasLoop && classic.patternLoop ? (
          <PatternLoopFlow stages={classic.patternLoop} color={color} />
        ) : (
          <DetailEmptyState title="No life-experience material in the source." body="The Classic source records no day-in-the-life, inner monologue, or loop for this pattern." />
        )}
      </PilotAccordion>
      <PilotAccordion id="pilot-origins" title="Origins" open={openSections['pilot-origins']} onToggle={setSection('pilot-origins')}>
        <div className="space-y-2">
          <p className="text-[10px] italic leading-relaxed text-slate-500">Possible contexts, not conclusions about your history.</p>
          {(classic.whereItOftenStarts ?? []).map((origin, index) => (
            <div key={index} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <p className="text-sm font-light leading-7 text-slate-300">{origin}</p>
            </div>
          ))}
        </div>
      </PilotAccordion>
      <PilotAccordion id="pilot-subpatterns" title="Sub-Patterns" open={openSections['pilot-subpatterns']} onToggle={setSection('pilot-subpatterns')}>
        <p className="text-[10px] italic leading-relaxed text-slate-500">Different versions of this same pattern — not other patterns.</p>
        <div className="space-y-2">
          {(classic.subPatterns ?? []).map((sub, index) => (
            <div key={index} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <p className="text-xs font-black text-white">{sub.name}</p>
              <p className="mt-0.5 text-[11px] font-light leading-5 text-slate-400">{sub.summary ?? sub.description}</p>
            </div>
          ))}
        </div>
      </PilotAccordion>
      <PilotAccordion id="pilot-relationships" title="Relationships" open={openSections['pilot-relationships']} onToggle={setSection('pilot-relationships')}>
        <RelationshipLensTabs lenses={classic.relationshipLenses ?? []} color={color} />
        {(classic.strengths?.length ?? 0) > 0 && (
          <div className="pt-2">
            <StrengthsPanel strengths={classic.strengths ?? []} whatItIsNot={classic.whatItIsNot} color={color} />
          </div>
        )}
      </PilotAccordion>
      <PilotAccordion id="pilot-body" title="Body & Nervous System" open={openSections['pilot-body']} onToggle={setSection('pilot-body')}>
        <p className="text-sm font-light leading-7 text-slate-300">{classic.bodyThemes}</p>
        {(classic.commonLinkedSymptoms?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-2">
            {(classic.commonLinkedSymptoms ?? []).map((symptom, index) => (
              <span key={index} className="rounded-lg border border-white/5 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-slate-400">{symptom}</span>
            ))}
          </div>
        )}
        <p className="text-[9px] italic text-slate-600">Common experiences, not a diagnosis. Persistent symptoms should be medically evaluated.</p>
      </PilotAccordion>
      <PilotAccordion id="pilot-journal" title="Journal Prompts" open={openSections['pilot-journal']} onToggle={setSection('pilot-journal')}>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
          {(classic.journalPrompts ?? []).map((prompt, index) => <li key={index}>{prompt}</li>)}
        </ul>
      </PilotAccordion>
      <PilotAccordion id="pilot-pairings" title="Pattern Pairings" open={openSections['pilot-pairings']} onToggle={setSection('pilot-pairings')}>
        <div className="space-y-2">
          {(classic.patternPairings ?? []).map((pairing, index) => (
            <div key={index} className="space-y-1 rounded-2xl border border-white/10 bg-black/25 p-4">
              <p className="text-xs font-bold text-white">{pairing.pairsWith}</p>
              {pairing.looksLike.split(/\n{2,}/).map((para, paraIndex) => (
                <p key={paraIndex} className="text-xs leading-relaxed text-slate-300">{para}</p>
              ))}
            </div>
          ))}
        </div>
      </PilotAccordion>
      {classic.safetyGuardrail && (
        <p className="rounded-2xl border border-white/10 p-4 text-xs leading-relaxed text-slate-400">{classic.safetyGuardrail}</p>
      )}
    </div>
  );
}

export interface PilotRecoveryIntro {
  resetTitle: string;
  resetSteps: string[];
  boundaryTitle: string;
  boundaryItems: string[];
}

// ---------------------------------------------------------------------------
// SATIRE tab — the exaggerated animal handbook for this pattern.
//
// Labeled Satire (its book title and data IDs are unchanged), with the same
// disclaimer, chapter structure, demo labels, and editorial status the
// readers enforce. The tab renders only when a handbook resolves; a shared
// seed demo names the patterns it is shared with instead of posing as this
// pattern's full book.
// ---------------------------------------------------------------------------

export interface SatireTabProps {
  satire: BrutalGuide | null;
  /** Titles of the OTHER patterns this handbook is also published under. */
  sharedWithTitles: string[];
  onOpenSatire: (slug: string, options?: { preview?: boolean }) => void;
}

export function SatireTab({ satire, sharedWithTitles, onOpenSatire }: SatireTabProps) {
  // Complete-structure visibility: the tab always renders — without a
  // handbook it names exactly what is missing instead of vanishing.
  if (!satire) {
    return <DetailEmptyState title="Satire handbook hasn&apos;t been added yet." body="The exaggerated handbook for this pattern is still being written. Nothing is substituted in its place — no other pattern's book, no generic demo." />;
  }
  const satireIsDemo = isSeedFixtureGuide(satire);
  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => onOpenSatire(satire.slug, { preview: !satire.published })}
        className="min-h-24 w-full rounded-2xl border border-amber-300/25 bg-amber-300/[0.04] p-4 text-left hover:bg-amber-300/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300"><Skull size={14} aria-hidden="true" /> {satireIsDemo ? 'Demo Satire Guide · satire' : 'Full Satire Guide · satire'}</span>
        <strong className="mt-1 block text-sm text-white">{satire.title}</strong>
        {satire.subtitle && <span className="block text-xs text-slate-400">{satire.subtitle}</span>}
        {/* The imported handbook is real content, so it opens here even while
            it is still unpublished — honestly labeled, never hidden. Seed
            fixtures are short demos: the full handbook arrives with review. */}
        {satireIsDemo && <span className="mt-2 inline-block rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Demo fixture — the full handbook is in editorial review</span>}
        {!satire.published && !satireIsDemo && <span className="mt-2 inline-block rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Draft — editorial review pending</span>}
        {sharedWithTitles.length > 0 && (
          <span className="mt-2 block text-[11px] leading-relaxed text-slate-400">Shared demo — also published as {sharedWithTitles.join(' · ')}'s book. It is not this pattern's full book.</span>
        )}
      </button>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:library-book-open', { detail: satire.id }))}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        <BookOpen size={14} aria-hidden="true" /> Read as a paged book — the same {satireIsDemo ? 'short demo, set into pages' : 'manuscript, set into pages'}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RECOVERY tab
// ---------------------------------------------------------------------------

export interface RecoveryTabProps {
  recovery: RecoveryGuide | null;
  practiceIds: string[];
  /** Titles of the OTHER patterns this handbook is also published under. */
  sharedWithTitles?: string[];
  onOpenRecovery: (slug: string, options?: { preview?: boolean }) => void;
  onNavigatePractices: () => void;
  /** Unified pilot: Classic reset + boundaries render first on the Recovery tab. */
  pilotIntro?: PilotRecoveryIntro | null;
}

export function RecoveryTab({ recovery, practiceIds, sharedWithTitles = [], onOpenRecovery, onNavigatePractices, pilotIntro = null }: RecoveryTabProps) {
  const recoveryIsDemo = recovery ? isSeedFixtureGuide(recovery) : false;
  return (
    <div className="space-y-3">
      {pilotIntro && (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400">Start here — the original Classic sequence</h3>
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-white">{pilotIntro.resetTitle}</h4>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
              {pilotIntro.resetSteps.map((step, index) => <li key={index}>{step}</li>)}
            </ol>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-white">{pilotIntro.boundaryTitle}</h4>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
              {pilotIntro.boundaryItems.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>
        </div>
      )}
      {recovery && (
        <button type="button" onClick={() => onOpenRecovery(recovery.slug, { preview: !recovery.published })} className="min-h-24 w-full rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.04] p-4 text-left hover:bg-emerald-300/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
          <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-emerald-300"><HeartHandshake size={14} aria-hidden="true" /> {recoveryIsDemo ? 'Demo recovery guide' : 'Recovery guide'}</span>
          <strong className="mt-1 block text-sm text-white">{recovery.title}</strong>
          <span className="block text-xs text-slate-400">{recovery.coreTheme}</span>
          {recoveryIsDemo && <span className="mt-2 inline-block rounded-full border border-emerald-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald-200">Demo fixture — the full guide is in editorial review</span>}
          {!recovery.published && !recoveryIsDemo && <span className="mt-2 inline-block rounded-full border border-emerald-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald-200">Draft — editorial review pending</span>}
          {sharedWithTitles.length > 0 && (
            <span className="mt-2 block text-[11px] leading-relaxed text-slate-400">Shared demo — also published as {sharedWithTitles.join(' · ')}'s book. It is not this pattern's full book.</span>
          )}
        </button>
      )}
      {recovery && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:library-book-open', { detail: recovery.id }))}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <BookOpen size={14} aria-hidden="true" /> Read as a paged book — the same manuscript, set into pages
        </button>
      )}
      {/* Real practice links: each stable id resolves to its library record and
          opens that exact practice. Nothing starts automatically. */}
      <PracticeLinkList
        practiceIds={practiceIds}
        title="Practices that pair with this"
        description="Each opens its own practice in Guided Practices — you choose the moment."
        headingId="recovery-practice-links-heading"
        onBrowseAll={onNavigatePractices}
      />
      {!recovery && resolvePracticeLinks(practiceIds).length === 0 && (
        <DetailEmptyState title="Recovery content has not been written yet for this pattern." body="No generic advice is pre-fabricated here. What exists is available from the library index above." />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// PRACTICE tab
// ---------------------------------------------------------------------------

export function PracticeTab({ practiceIds, onNavigatePractices }: { practiceIds: string[]; onNavigatePractices: () => void }) {
  if (resolvePracticeLinks(practiceIds).length === 0) {
    return <DetailEmptyState title="Practices for this pattern are still being connected." body="Matching Guided Practices appear here once the pairing is approved. Nothing auto-starts." />;
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400">Practices matched to this pattern. Opening one opens that practice — never a practice you did not choose.</p>
      <PracticeLinkList
        practiceIds={practiceIds}
        title="Practices matched to this pattern"
        headingId="practice-links-heading"
        onBrowseAll={onNavigatePractices}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// RELATED tab — grouped typed relations + lightweight PATTERN MAP.
// ---------------------------------------------------------------------------

const MAX_PRIMARY_RELATIONS = 6;

export interface RelatedTabProps {
  refs: RelatedPatternRef[];
  families: { id: string; label: string }[];
  onOpenPattern: (slug: string) => void;
}

export function RelatedTab({ refs, families, onOpenPattern }: RelatedTabProps) {
  const [showAll, setShowAll] = useState(false);
  const groups = summariseGroupedRelations(refs);
  // Flatten in group order into a stable list; primary = first N, rest behind
  // "View all related patterns" so the page never overwhelms.
  const flat: (RelatedPatternRef & { groupLabel: string })[] = groups.flatMap((group) => group.items.map((ref) => ({ ...ref, groupLabel: group.label })));
  const primary = flat.slice(0, MAX_PRIMARY_RELATIONS);
  const rest = flat.slice(MAX_PRIMARY_RELATIONS);

  return (
    <div className="space-y-5">
      <section aria-labelledby="rel-map" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
        <h3 id="rel-map" className="flex items-center gap-2 text-base font-bold text-white"><Eye size={15} aria-hidden="true" /> Pattern map</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <SectionHeading>Families</SectionHeading>
            {families.length > 0 ? (
              <ul className="space-y-1">
                {families.map((family) => <li key={family.id} className="text-xs text-slate-300">· {family.label}</li>)}
              </ul>
            ) : <p className="text-xs text-slate-500">Not classified.</p>}
          </div>
          {groups.slice(0, 3).map((group) => (
            <div key={group.type} className="space-y-2">
              <SectionHeading>{group.label}</SectionHeading>
              <ul className="space-y-1.5">
                {group.items.slice(0, 4).map((ref) => (
                  <li key={`${ref.relation.id}-${ref.pattern.id}`}>
                    <LensChip kind={lensChipKindForRelation(ref.relation.type)} onClick={() => onOpenPattern(ref.pattern.slug)}>
                      {ref.pattern.title}
                    </LensChip>
                  </li>
                ))}
                {group.items.length > 4 && <li className="text-[10px] text-slate-500">+{group.items.length - 4} more below</li>}
              </ul>
            </div>
          ))}
        </div>
        <p className="text-[10px] uppercase tracking-wider text-slate-500">Relations are lenses, not genealogy — nothing here asserts cause, stages, or shared wounds.</p>
      </section>

      {flat.length === 0 ? (
        <DetailEmptyState title="Typed relationships have not been seeded for this pattern yet." body="Relations appear as they are reviewed — none are auto-generated." />
      ) : (
        <section aria-labelledby="rel-groups" className="space-y-4">
          <h3 id="rel-groups" className="text-base font-bold text-white">Related patterns</h3>
          {primary.map((ref) => (
            <div key={`${ref.relation.id}-row`} className="space-y-1.5 rounded-2xl border border-white/10 bg-black/25 p-4">
              <p className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                <Wrench size={11} aria-hidden="true" /> {ref.groupLabel}
              </p>
              <button
                type="button"
                onClick={() => onOpenPattern(ref.pattern.slug)}
                className={`min-h-10 rounded-xl border px-3 text-sm hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  isFilledLensChip(lensChipKindForRelation(ref.relation.type))
                    ? 'border-cyan-300/40 bg-cyan-300/15 text-cyan-50'
                    : 'border-white/25 text-slate-100'
                }`}
              >
                {ref.pattern.title} <ArrowRight size={11} aria-hidden="true" className="inline" />
              </button>
              {ref.relation.summary && <p className="text-xs leading-relaxed text-slate-300">{ref.relation.summary}</p>}
            </div>
          ))}
          {rest.length > 0 && !showAll && (
            <button type="button" onClick={() => setShowAll(true)} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              View all related patterns ({rest.length})
            </button>
          )}
          {showAll && rest.length > 0 && (
            <div className="space-y-3">
              {Object.entries(RELATION_GROUP_LABELS).map(([, label]) => {
                const restGroup = rest.filter((ref) => ref.groupLabel === label);
                if (restGroup.length === 0) return null;
                return (
                  <div key={label} className="space-y-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">{label}</p>
                    <ul className="flex flex-wrap gap-2">
                      {restGroup.map((ref) => (
                        <li key={`${ref.relation.id}-rest`}>
                          <LensChip kind={lensChipKindForRelation(ref.relation.type)} onClick={() => onOpenPattern(ref.pattern.slug)}>
                            {ref.pattern.title}
                          </LensChip>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Responsive tab bar — wraps instead of scrolling sideways (§41).
// ---------------------------------------------------------------------------

export interface TabBarProps {
  tabs: { id: PatternDetailTab; label: string; icon: React.ReactNode }[];
  active: PatternDetailTab;
  onChange: (tab: PatternDetailTab) => void;
}

export function PatternDetailTabBar({ tabs, active, onChange }: TabBarProps) {
  return (
    <div role="tablist" aria-label="Pattern detail sections" className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${active === tab.id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Compact editorial DEV-only status banner for draft records (§34).
 *
 * Editorial status only: the aggregate completeness score is page metadata and
 * lives in the editorial surfaces, so the reading view names the review state
 * without putting an import statistic above the manuscript.
 */
export function PatternDraftStatusBanner({ pattern }: { pattern: PatternDefinition }) {
  if (pattern.published) return null;
  return (
    <p className="rounded border border-dashed border-amber-300/40 bg-amber-300/[0.04] px-3 py-2 text-[10px] text-amber-200" role="note">
      Draft pattern · editorial review required. This describes the page's editorial status, not the person.
    </p>
  );
}
