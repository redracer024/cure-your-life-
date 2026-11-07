// Pattern Detail Architecture 2.0 (Phase 3 §3–§14, §23–§28).
//
// A consistent tabbed section structure for the canonical detail page:
//   Understand | Witty | Brutal | Recovery | Practice | Related
//
// Rules held here:
//   - only MEANINGFUL sections render; unavailable content gets a short
//     honest editorial empty state — never invented filler
//   - OBSERVABLE / POSSIBLE FUNCTION / REFLECTION stay visually separate
//     epistemics (§8); "may/middle" language is never fused into factual
//     certainty
//   - typed relations render grouped; up to 6 top relations then "View all"
//   - the Pattern Map is a lightweight grouped-card view (no canvas library)
//   - tabs wrap responsively (flex-wrap) so nothing goes horizontally
//     unusable on mobile; no sideways scrolling anywhere
import React, { useState } from 'react';
import { ArrowRight, BookOpen, Compass, Eye, HeartHandshake, HelpCircle, Map, Play, Skull, Wrench } from 'lucide-react';
import { ReflectionQuestionSlot } from '../../journal/ReflectionPrompt';
import type { PatternDefinition } from '../../../lib/patterns/canonicalPattern';
import type { PatternProfile } from '../../../types/patterns';
import type { BrutalGuide, RecoveryGuide } from '../../../lib/patterns/canonicalPattern';
import {
  type RelatedPatternRef,
  summariseGroupedRelations,
  RELATION_GROUP_LABELS,
} from '../../../lib/patterns/relationshipGraph';
import type { PatternCompleteness } from '../../../lib/patterns/contentCompleteness';
import { isSeedFixtureGuide } from '../../../lib/patterns/catalog';
import { LensChip } from '../../common/LensChip';
import { isFilledLensChip, lensChipKindForRelation } from '../../../lib/patterns/lensChips';
import { PracticeLinkList, resolvePracticeLinks } from './PracticeLinks';

export type PatternDetailTab = 'understand' | 'witty' | 'brutal' | 'recovery' | 'practice' | 'related' | 'media';

export const PATTERN_DETAIL_TABS: { id: PatternDetailTab; label: string; icon: React.ReactNode }[] = [
  { id: 'understand', label: 'Understand', icon: <HelpCircle size={14} aria-hidden="true" /> },
  { id: 'witty', label: 'Witty', icon: <Compass size={14} aria-hidden="true" /> },
  { id: 'brutal', label: 'Brutal', icon: <Skull size={14} aria-hidden="true" /> },
  { id: 'recovery', label: 'Recovery', icon: <HeartHandshake size={14} aria-hidden="true" /> },
  { id: 'practice', label: 'Practice', icon: <BookOpen size={14} aria-hidden="true" /> },
  { id: 'related', label: 'Related', icon: <Map size={14} aria-hidden="true" /> },
  { id: 'media', label: 'Watch & listen', icon: <Play size={14} aria-hidden="true" /> },
];

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

export function DetailEmptyState({ title, body }: { title: string; body: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-white/15 p-4 text-xs leading-relaxed text-slate-400">
      <strong className="block text-slate-300">{title}</strong>
      {body}
    </p>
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
}

export function UnderstandTab({ pattern, classicCrosslinkLabel, onOpenClassic }: UnderstandTabProps) {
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

export function WittyTab({ witty, hasClassic, onOpenClassic }: { witty: PatternProfile | null; hasClassic: boolean; onOpenClassic: () => void }) {
  const paragraphs = witty?.paragraphs ?? [];
  const hasCopy = Boolean(witty && (witty.mainMetaphor || witty.narrativeAnalogy || paragraphs.length > 0));
  if (hasCopy && witty) {
    return (
      <div className="space-y-4">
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
  return <DetailEmptyState title="Witty profile is still being written." body="No filler is generated here — the tone layer arrives with its approved editorial entry." />;
}

// ---------------------------------------------------------------------------
// BRUTAL tab — distinguishes the pattern-page Brutal tone vs the full guide.
// ---------------------------------------------------------------------------

export interface BrutalTabProps {
  brutal: BrutalGuide | null;
  hasClassicBrutalTone: boolean;
  onOpenBrutal: (slug: string, options?: { preview?: boolean }) => void;
  onOpenClassic: () => void;
}

export function BrutalTab({ brutal, hasClassicBrutalTone, onOpenBrutal, onOpenClassic }: BrutalTabProps) {
  const brutalIsDemo = brutal ? isSeedFixtureGuide(brutal) : false;
  return (
    <div className="space-y-3">
      {brutal && (
        <button
          type="button"
          onClick={() => onOpenBrutal(brutal.slug, { preview: !brutal.published })}
          className="min-h-24 w-full rounded-2xl border border-amber-300/25 bg-amber-300/[0.04] p-4 text-left hover:bg-amber-300/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300"><Skull size={14} aria-hidden="true" /> {brutalIsDemo ? 'Demo Brutal Guide · satire' : 'Full Brutal Guide · satire'}</span>
          <strong className="mt-1 block text-sm text-white">{brutal.title}</strong>
          {brutal.subtitle && <span className="block text-xs text-slate-400">{brutal.subtitle}</span>}
          {/* The imported handbook is real content, so it opens here even while
              it is still unpublished — honestly labeled, never hidden. Seed
              fixtures are short demos: the full handbook arrives with review. */}
          {brutalIsDemo && <span className="mt-2 inline-block rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Demo fixture — the full handbook is in editorial review</span>}
          {!brutal.published && !brutalIsDemo && <span className="mt-2 inline-block rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Draft — editorial review pending</span>}
        </button>
      )}
      {brutal && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:library-book-open', { detail: brutal.id }))}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <BookOpen size={14} aria-hidden="true" /> Read as a paged book — the same {brutalIsDemo ? 'short demo, set into pages' : 'manuscript, set into pages'}
        </button>
      )}
      {hasClassicBrutalTone && (
        <button type="button" onClick={onOpenClassic} className="min-h-12 w-full rounded-2xl border border-white/10 p-4 text-left hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          <strong className="text-sm text-white">Brutal tone profile (pattern page)</strong>
          <span className="block text-xs text-slate-400">Lives in the classic Pattern Dictionary entry</span>
        </button>
      )}
      {!brutal && !hasClassicBrutalTone && (
        <DetailEmptyState title="Brutal profile is still being written." body="The full Brutal Guide and its pattern-page tone both arrive with approved editorial work. It is satire when it comes — never medical guidance." />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// RECOVERY tab
// ---------------------------------------------------------------------------

export interface RecoveryTabProps {
  recovery: RecoveryGuide | null;
  practiceIds: string[];
  onOpenRecovery: (slug: string, options?: { preview?: boolean }) => void;
  onNavigatePractices: () => void;
}

export function RecoveryTab({ recovery, practiceIds, onOpenRecovery, onNavigatePractices }: RecoveryTabProps) {
  const recoveryIsDemo = recovery ? isSeedFixtureGuide(recovery) : false;
  return (
    <div className="space-y-3">
      {recovery && (
        <button type="button" onClick={() => onOpenRecovery(recovery.slug, { preview: !recovery.published })} className="min-h-24 w-full rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.04] p-4 text-left hover:bg-emerald-300/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
          <span className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-emerald-300"><HeartHandshake size={14} aria-hidden="true" /> {recoveryIsDemo ? 'Demo recovery guide' : 'Recovery guide'}</span>
          <strong className="mt-1 block text-sm text-white">{recovery.title}</strong>
          <span className="block text-xs text-slate-400">{recovery.coreTheme}</span>
          {recoveryIsDemo && <span className="mt-2 inline-block rounded-full border border-emerald-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald-200">Demo fixture — the full guide is in editorial review</span>}
          {!recovery.published && !recoveryIsDemo && <span className="mt-2 inline-block rounded-full border border-emerald-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald-200">Draft — editorial review pending</span>}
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

/** Compact editorial DEV-only status banner for draft records (§34). */
export function PatternDraftStatusBanner({ pattern, completeness }: { pattern: PatternDefinition; completeness: PatternCompleteness }) {
  if (pattern.published) return null;
  return (
    <p className="rounded border border-dashed border-amber-300/40 bg-amber-300/[0.04] px-3 py-2 text-[10px] text-amber-200" role="note">
      Draft pattern · editorial review required · content completeness: {completeness.aggregate}% — editorial metadata only, this describes the page, not the person.
    </p>
  );
}
